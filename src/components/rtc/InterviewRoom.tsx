import React, { useCallback, useEffect, useRef, useState } from "react"
import type { Socket } from "socket.io-client"
import { Camera, CameraOff, Copy, MonitorUp, MonitorOff, Mic, MicOff, LogOut, Maximize2, Users } from "lucide-react"
import { PeerLink, LocalMedia, getIceServers, describeConnState, type RemoteMedia } from "../../lib/webrtc"
import VideoTile from "./VideoTile"

type Role = "none" | "host" | "candidate"
interface Candidate { socketId: string; username: string; media: RemoteMedia; state: string }

const InterviewRoom: React.FC<{ socket: Socket }> = ({ socket }) => {
  const [role, setRole] = useState<Role>("none")
  const [roomId, setRoomId] = useState("")
  const [joinCode, setJoinCode] = useState("")
  const [error, setError] = useState("")
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [spot, setSpot] = useState<string | null>(null)
  const [hostMedia, setHostMedia] = useState<RemoteMedia>({ camera: null, screen: null }) // candidate's view of host
  const [camStream, setCamStream] = useState<MediaStream | null>(null)
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null)
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)
  const [connState, setConnState] = useState("")

  const links = useRef(new Map<string, PeerLink>())
  const mediaRef = useRef<LocalMedia | null>(null)
  const roleRef = useRef<Role>("none")
  roleRef.current = role

  const syncLocal = useCallback(() => {
    const m = mediaRef.current
    if (!m) return
    setCamStream(m.camera)
    setScreenStream(m.screen)
    links.current.forEach((l) => l.setLocal(m.camera, m.screen))
  }, [])
  if (!mediaRef.current) mediaRef.current = new LocalMedia(syncLocal)

  const patch = (id: string, p: Partial<Candidate>) =>
    setCandidates((cs) => cs.map((c) => (c.socketId === id ? { ...c, ...p } : c)))

  const makeLink = useCallback(
    async (remoteId: string, polite: boolean, onRemote: (m: RemoteMedia) => void, onState: (s: string) => void) => {
      links.current.get(remoteId)?.close()
      const iceServers = await getIceServers(socket)
      const link = new PeerLink({ socket, remoteId, polite, iceServers, onRemote, onState })
      links.current.set(remoteId, link)
      return link
    },
    [socket]
  )

  const closeAll = () => {
    links.current.forEach((l) => l.close())
    links.current.clear()
  }

  useEffect(() => {
    const onJoined = async (c: { socketId: string; username: string }) => {
      if (roleRef.current !== "host") return
      setCandidates((cs) => (cs.some((x) => x.socketId === c.socketId) ? cs : [...cs, { ...c, media: { camera: null, screen: null }, state: "connecting" }]))
      // host is the polite peer; candidate initiates
      const link = await makeLink(c.socketId, true, (media) => patch(c.socketId, { media }), (state) => patch(c.socketId, { state }))
      const m = mediaRef.current!
      if (m.camera) link.setLocal(m.camera, m.screen)
    }
    const onLeft = ({ socketId }: { socketId: string }) => {
      links.current.get(socketId)?.close()
      links.current.delete(socketId)
      setCandidates((cs) => cs.filter((c) => c.socketId !== socketId))
      setSpot((s) => (s === socketId ? null : s))
    }
    const onClosed = () => {
      if (roleRef.current === "candidate") {
        setError("The interviewer closed the room.")
        reset()
      }
    }
    const onSignal = ({ from, data }: { from: string; data: any }) => links.current.get(from)?.handleSignal(data)
    socket.on("interview:member-joined", onJoined)
    socket.on("interview:member-left", onLeft)
    socket.on("interview:closed", onClosed)
    socket.on("rtc:signal", onSignal)
    return () => {
      socket.off("interview:member-joined", onJoined)
      socket.off("interview:member-left", onLeft)
      socket.off("interview:closed", onClosed)
      socket.off("rtc:signal", onSignal)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, makeLink])

  useEffect(() => {
    const media = mediaRef.current
    return () => {
      socket.emit("interview:leave")
      closeAll()
      media?.stopAll()
    }
  }, [socket])

  const reset = () => {
    closeAll()
    mediaRef.current?.stopAll()
    syncLocal()
    setRole("none")
    setRoomId("")
    setCandidates([])
    setHostMedia({ camera: null, screen: null })
    setConnState("")
    setSpot(null)
  }

  const leave = () => {
    socket.emit("interview:leave")
    reset()
  }

  const createRoom = () => {
    setError("")
    socket.emit("interview:create", {}, (res: { ok: boolean; roomId: string }) => {
      if (res?.ok) { setRoomId(res.roomId); setRole("host") }
      else setError("Could not create the room.")
    })
  }

  const joinRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    const m = mediaRef.current!
    // The screen share prompt must be triggered by this click, so ask first.
    const sharing = await m.startScreen()
    if (!sharing) { setError("You must share your screen (any window/tab/platform) so the interviewer can see your work."); return }
    await m.startCamera() // optional
    socket.emit("interview:join", { roomId: joinCode }, async (res: { ok: boolean; error?: string; roomId: string; host: { socketId: string } }) => {
      if (!res?.ok) { setError(res?.error || "Could not join"); m.stopAll(); syncLocal(); return }
      setRoomId(res.roomId)
      setRole("candidate")
      const link = await makeLink(res.host.socketId, false, setHostMedia, setConnState)
      link.setLocal(m.camera, m.screen)
    })
  }

  const toggleHostCam = async () => {
    const m = mediaRef.current!
    if (!m.camera) { await m.startCamera(); setCamOn(true); setMicOn(true) } else m.stopCamera()
  }
  const toggleScreen = async () => {
    const m = mediaRef.current!
    if (m.screen) m.stopScreen(); else await m.startScreen()
  }
  const btn = "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
  const ctrl = (active: boolean) => `${btn} ${active ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600"}`
  const card = "rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800"

  if (role === "none") {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <Users className="mb-2 h-8 w-8 text-purple-500" />
          <h2 className="mb-1 text-lg font-semibold text-gray-900 dark:text-white">I'm the interviewer</h2>
          <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">Create a room and share the code. You'll see every candidate's screen live — whichever platform they use for the interview.</p>
          <button onClick={createRoom} className={`${btn} bg-purple-600 text-white hover:bg-purple-700`}>Create room</button>
        </div>
        <form onSubmit={joinRoom} className={card}>
          <MonitorUp className="mb-2 h-8 w-8 text-blue-500" />
          <h2 className="mb-1 text-lg font-semibold text-gray-900 dark:text-white">I'm a candidate</h2>
          <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">Enter the room code. You'll be asked to share your screen (and optionally camera/mic). Only the interviewer sees it.</p>
          <input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={6}
            placeholder="ROOM CODE"
            className="mb-3 w-full rounded border border-gray-300 bg-white px-3 py-2 font-mono tracking-widest dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />
          <button disabled={joinCode.trim().length < 4} className={`${btn} bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50`}>Join &amp; share screen</button>
        </form>
        {error && <p className="text-sm text-red-500 md:col-span-2" role="alert">{error}</p>}
      </div>
    )
  }

  if (role === "candidate") {
    return (
      <div className={`${card} mx-auto max-w-3xl`}>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Room {roomId}</h2>
            <p className={`text-sm ${connState === "connected" ? "text-green-500" : "text-amber-500"}`}>
              {connState === "connected" ? "● Interviewer can see you" : connState === "failed" ? "Connection failed" : "Connecting to interviewer…"}
            </p>
            {describeConnState(connState).help && <p className="mt-1 text-xs text-amber-600">{describeConnState(connState).help}</p>}
          </div>
          <button onClick={leave} className={`${btn} bg-red-600 text-white hover:bg-red-700`}><LogOut className="h-4 w-4" /> Leave</button>
        </div>
        {error && <p className="mb-2 text-sm text-red-500" role="alert">{error}</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          <VideoTile stream={screenStream} label="Your shared screen" muted contain className="aspect-video" placeholder="Not sharing" />
          <VideoTile stream={hostMedia.camera} label="Interviewer" className="aspect-video" placeholder="Interviewer camera off" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={toggleScreen} className={ctrl(!!screenStream)}>{screenStream ? <MonitorOff className="h-4 w-4" /> : <MonitorUp className="h-4 w-4" />} {screenStream ? "Stop sharing" : "Share screen"}</button>
          <button onClick={() => { const m = mediaRef.current!; if (!m.camera) m.startCamera(); else { m.setCam(!camOn); setCamOn(!camOn) } }} className={ctrl(!!camStream && camOn)}>{camStream && camOn ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />} Camera</button>
          <button onClick={() => { const m = mediaRef.current!; m.setMic(!micOn); setMicOn(!micOn) }} className={ctrl(!!camStream && micOn)}>{camStream && micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />} Mic</button>
        </div>
        <p className="mt-3 text-xs text-gray-500">Open your interview platform in another window/tab and share that — the interviewer sees what you share.</p>
      </div>
    )
  }

  // host
  const spotted = candidates.find((c) => c.socketId === spot)
  return (
    <div className="space-y-4">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3 !p-4`}>
        <div>
          <div className="text-xs text-gray-500">Room code — share with candidates</div>
          <button
            onClick={() => navigator.clipboard?.writeText(roomId)}
            className="flex items-center gap-2 font-mono text-2xl font-bold tracking-widest text-gray-900 dark:text-white"
            title="Copy"
          >
            {roomId} <Copy className="h-4 w-4 text-gray-400" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={toggleHostCam} className={ctrl(!!camStream)}>{camStream ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />} {camStream ? "Camera on" : "Start camera/mic"}</button>
          {camStream && <button onClick={() => { mediaRef.current!.setMic(!micOn); setMicOn(!micOn) }} className={ctrl(micOn)}>{micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />} Mic</button>}
          <button onClick={leave} className={`${btn} bg-red-600 text-white hover:bg-red-700`}><LogOut className="h-4 w-4" /> Close room</button>
        </div>
      </div>

      {spotted ? (
        <div className={`${card} !p-3`}>
          <div className="mb-2 flex items-center justify-between">
            <b className="text-gray-900 dark:text-white">{spotted.username}</b>
            <button onClick={() => setSpot(null)} className={ctrl(false)}>Back to grid</button>
          </div>
          <VideoTile stream={spotted.media.screen} contain className="aspect-video max-h-[70vh] w-full" placeholder="Candidate is not sharing a screen" />
        </div>
      ) : candidates.length === 0 ? (
        <div className={`${card} text-center text-gray-600 dark:text-gray-300`}>Waiting for candidates to join with code <b>{roomId}</b>…</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {candidates.map((c) => (
            <div key={c.socketId} className="rounded-xl border border-gray-200 bg-white p-2 dark:border-gray-700 dark:bg-gray-800">
              <div className="relative">
                <VideoTile stream={c.media.screen} contain className="aspect-video" placeholder={c.state === "connected" ? "Not sharing a screen" : "Connecting…"} />
                {c.media.camera && <VideoTile stream={c.media.camera} className="absolute bottom-2 right-2 h-20 w-32 border border-white/30" />}
                <button onClick={() => setSpot(c.socketId)} className="absolute right-2 top-2 rounded bg-black/60 p-1 text-white hover:bg-black/80" aria-label={`Enlarge ${c.username}`}><Maximize2 className="h-4 w-4" /></button>
              </div>
              <div className="mt-1 flex items-center justify-between px-1 text-sm">
                <span className="font-medium text-gray-900 dark:text-white">{c.username}</span>
                <span className={c.state === "connected" ? "text-green-500" : "text-amber-500"}>{c.state === "connected" ? "● live" : describeConnState(c.state).text}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default InterviewRoom
