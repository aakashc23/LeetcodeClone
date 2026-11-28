import type { Socket } from "socket.io-client"

export interface RemoteMedia {
  camera: MediaStream | null
  screen: MediaStream | null
}

interface LinkOptions {
  socket: Socket
  remoteId: string
  polite: boolean
  iceServers: RTCIceServer[]
  onRemote: (media: RemoteMedia) => void
  onState?: (state: RTCPeerConnectionState) => void
}

/**
 * One RTCPeerConnection to one remote socket, using the "perfect negotiation" pattern so that
 * either side can add/remove tracks (camera, screen share) at any time without glare problems.
 * Signalling goes through the socket.io event `rtc:signal`.
 */
export class PeerLink {
  readonly pc: RTCPeerConnection
  private makingOffer = false
  private ignoreOffer = false
  private senders: RTCRtpSender[] = []
  private remoteStreams = new Map<string, MediaStream>()
  private meta: { camera: string | null; screen: string | null } = { camera: null, screen: null }
  private localMeta: { camera: string | null; screen: string | null } = { camera: null, screen: null }
  private pendingCandidates: RTCIceCandidateInit[] = []
  private closed = false
  private restarted = false

  get remoteId() { return this.opts.remoteId }

  constructor(private opts: LinkOptions) {
    this.pc = new RTCPeerConnection({ iceServers: opts.iceServers })
    const { socket, remoteId } = opts

    this.pc.onicecandidate = ({ candidate }) => {
      if (candidate) socket.emit("rtc:signal", { to: remoteId, data: { candidate } })
    }
    this.pc.onconnectionstatechange = () => {
      const st = this.pc.connectionState
      // One automatic ICE restart (e.g. after a network change) before reporting failure.
      if (st === "failed" && !this.restarted) {
        this.restarted = true
        try { this.pc.restartIce() } catch { /* older browsers */ }
      }
      opts.onState?.(st)
    }
    this.pc.ontrack = (ev) => {
      const stream = ev.streams[0] || new MediaStream([ev.track])
      this.remoteStreams.set(stream.id, stream)
      // tidy up when the track goes away (remote stopped sharing)
      ev.track.onended = () => this.emitRemote()
      stream.onremovetrack = () => this.emitRemote()
      this.emitRemote()
    }
    this.pc.onnegotiationneeded = async () => {
      try {
        this.makingOffer = true
        await this.pc.setLocalDescription()
        socket.emit("rtc:signal", { to: remoteId, data: { description: this.pc.localDescription } })
      } catch (e) {
        console.error("negotiation error", e)
      } finally {
        this.makingOffer = false
      }
    }
  }

  private emitRemote() {
    if (this.closed) return
    const live = [...this.remoteStreams.values()].filter((s) => s.getTracks().some((t) => t.readyState === "live"))
    let screen = (this.meta.screen && this.remoteStreams.get(this.meta.screen)) || null
    let camera = (this.meta.camera && this.remoteStreams.get(this.meta.camera)) || null
    if (!this.meta.screen && !this.meta.camera) camera = live[0] || null // no metadata yet
    if (screen && !screen.getTracks().some((t) => t.readyState === "live")) screen = null
    if (camera && !camera.getTracks().some((t) => t.readyState === "live")) camera = null
    this.opts.onRemote({ camera, screen })
  }

  /** Replace everything we send with the given streams (null = not sending that one). */
  setLocal(camera: MediaStream | null, screen: MediaStream | null) {
    if (this.closed) return
    const wanted = new Set<MediaStreamTrack>([...(camera?.getTracks() || []), ...(screen?.getTracks() || [])])
    // remove stale senders
    this.senders = this.senders.filter((s) => {
      if (s.track && wanted.has(s.track)) return true
      try { this.pc.removeTrack(s) } catch { /* already gone */ }
      return false
    })
    const have = new Set(this.senders.map((s) => s.track))
    for (const [stream] of [[camera], [screen]] as [MediaStream | null][]) {
      if (!stream) continue
      for (const t of stream.getTracks()) if (!have.has(t)) this.senders.push(this.pc.addTrack(t, stream))
    }
    this.localMeta = { camera: camera?.id ?? null, screen: screen?.id ?? null }
    this.opts.socket.emit("rtc:signal", { to: this.opts.remoteId, data: { meta: this.localMeta } })
  }

  async handleSignal(data: any) {
    if (this.closed || !data) return
    const { pc } = this
    try {
      if (data.meta) {
        this.meta = data.meta
        this.emitRemote()
      }
      if (data.description) {
        const desc: RTCSessionDescriptionInit = data.description
        const collision = desc.type === "offer" && (this.makingOffer || pc.signalingState !== "stable")
        this.ignoreOffer = !this.opts.polite && collision
        if (this.ignoreOffer) return
        await pc.setRemoteDescription(desc)
        for (const c of this.pendingCandidates.splice(0)) await pc.addIceCandidate(c).catch(() => {})
        if (desc.type === "offer") {
          await pc.setLocalDescription()
          this.opts.socket.emit("rtc:signal", { to: this.opts.remoteId, data: { description: pc.localDescription } })
          // our meta may have been sent before the remote link existed – resend
          this.opts.socket.emit("rtc:signal", { to: this.opts.remoteId, data: { meta: this.localMeta } })
        }
      } else if (data.candidate) {
        if (!pc.remoteDescription) this.pendingCandidates.push(data.candidate)
        else await pc.addIceCandidate(data.candidate).catch((e) => { if (!this.ignoreOffer) throw e })
      }
    } catch (e) {
      console.error("signal error", e)
    }
  }

  close() {
    this.closed = true
    this.pc.onicecandidate = null
    this.pc.ontrack = null
    this.pc.onnegotiationneeded = null
    this.pc.close()
  }
}

export const getIceServers = (socket: Socket): Promise<RTCIceServer[]> =>
  new Promise((resolve) => {
    const fallback = [{ urls: "stun:stun.l.google.com:19302" }]
    const t = setTimeout(() => resolve(fallback), 3000)
    socket.emit("rtc:ice-config", (res: { iceServers?: RTCIceServer[] }) => {
      clearTimeout(t)
      resolve(res?.iceServers?.length ? res.iceServers : fallback)
    })
  })

/** Local camera / screen capture helper. Each getter returns null (and never throws) if the user declines. */
export class LocalMedia {
  camera: MediaStream | null = null
  screen: MediaStream | null = null
  constructor(private onChange: () => void) {}

  async startCamera(): Promise<boolean> {
    if (this.camera) return true
    try {
      this.camera = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 360 }, audio: true })
    } catch {
      try {
        this.camera = await navigator.mediaDevices.getUserMedia({ audio: true }) // mic only
      } catch { this.camera = null }
    }
    this.onChange()
    return !!this.camera
  }
  stopCamera() {
    this.camera?.getTracks().forEach((t) => t.stop())
    this.camera = null
    this.onChange()
  }
  async startScreen(): Promise<boolean> {
    if (this.screen) return true
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      s.getVideoTracks()[0].addEventListener("ended", () => this.stopScreen()) // browser "Stop sharing" bar
      this.screen = s
    } catch { this.screen = null }
    this.onChange()
    return !!this.screen
  }
  stopScreen() {
    this.screen?.getTracks().forEach((t) => t.stop())
    this.screen = null
    this.onChange()
  }
  setMic(on: boolean) { this.camera?.getAudioTracks().forEach((t) => (t.enabled = on)) }
  setCam(on: boolean) { this.camera?.getVideoTracks().forEach((t) => (t.enabled = on)) }
  stopAll() {
    this.camera?.getTracks().forEach((t) => t.stop())
    this.screen?.getTracks().forEach((t) => t.stop())
    this.camera = null
    this.screen = null
  }
}

/** Human-readable connection status, with guidance when networks block a direct connection. */
export const describeConnState = (state: string): { text: string; ok: boolean; help?: string } => {
  if (state === "connected") return { text: "● connected", ok: true }
  if (state === "failed")
    return {
      text: "connection failed",
      ok: false,
      help:
        "Your networks blocked a direct video connection (common on mobile data, office/college Wi-Fi or strict routers). The site admin needs to configure a TURN relay server. Meanwhile, try both users on the same Wi-Fi or a different network.",
    }
  if (state === "disconnected") return { text: "reconnecting…", ok: false }
  return { text: "connecting…", ok: false }
}
