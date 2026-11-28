import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import type { Socket } from "socket.io-client"
import { Camera, CameraOff, Mic, MicOff, MonitorUp, MonitorOff, SkipForward, Shuffle, X, Send } from "lucide-react"
import { PeerLink, LocalMedia, getIceServers, describeConnState, type RemoteMedia } from "../../lib/webrtc"
import VideoTile from "./VideoTile"

interface MatchProblem {
  _id: string
  title: string
  difficulty: string
  description: string
  constraints?: string
  tags: string[]
  examples: { input: string; output: string; explanation?: string }[]
  builtin?: boolean
}
interface ChatMsg { from: string; text: string; mine?: boolean }

const diffColor: Record<string, string> = { Easy: "text-green-500", Medium: "text-yellow-500", Hard: "text-red-500" }

const RandomMatch: React.FC<{ socket: Socket }> = ({ socket }) => {
  const [phase, setPhase] = useState<"idle" | "searching" | "matched">("idle")
  const [difficulty, setDifficulty] = useState("")
  const [problem, setProblem] = useState<MatchProblem | null>(null)
  const [peerName, setPeerName] = useState("")
  const [remote, setRemote] = useState<RemoteMedia>({ camera: null, screen: null })
  const [connState, setConnState] = useState("")
  const [camStream, setCamStream] = useState<MediaStream | null>(null)
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null)
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)
  const [code, setCode] = useState("")
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [chatText, setChatText] = useState("")
  const [notice, setNotice] = useState("")
  const [queueSize, setQueueSize] = useState(0)
  const [autoNext, setAutoNext] = useState(true)
  const autoNextRef = useRef(autoNext)
  autoNextRef.current = autoNext
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const caretRef = useRef<{ start: number; end: number } | null>(null)
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingCode = useRef<string | null>(null)

  const linkRef = useRef<PeerLink | null>(null)
  const mediaRef = useRef<LocalMedia | null>(null)
  const phaseRef = useRef(phase)
  const difficultyRef = useRef(difficulty)
  phaseRef.current = phase
  difficultyRef.current = difficulty

  const syncLocal = useCallback(() => {
    const m = mediaRef.current
    if (!m) return
    setCamStream(m.camera)
    setScreenStream(m.screen)
    linkRef.current?.setLocal(m.camera, m.screen)
  }, [])

  if (!mediaRef.current) mediaRef.current = new LocalMedia(syncLocal)

  const closeLink = () => {
    linkRef.current?.close()
    linkRef.current = null
    setRemote({ camera: null, screen: null })
    setConnState("")
  }

  const search = useCallback(() => {
    closeLink()
    setProblem(null)
    setMessages([])
    setCode("")
    setNotice("")
    setPhase("searching")
    socket.emit("match:join", { difficulty: difficultyRef.current || undefined }, (res: any) => {
      if (res && !res.ok) { setNotice(res.error || "Could not start matching"); setPhase("idle") }
      if (res?.waiting) setQueueSize(res.waiting)
    })
  }, [socket])

  const start = async () => {
    await mediaRef.current!.startCamera() // optional – user may decline and still match
    search()
  }

  const next = () => {
    socket.emit("match:leave")
    search()
  }

  const stop = () => {
    socket.emit("match:cancel")
    socket.emit("match:leave")
    closeLink()
    mediaRef.current?.stopAll()
    syncLocal()
    setPhase("idle")
    setProblem(null)
  }

  useEffect(() => {
    const onFound = async (d: { roomId: string; problem: MatchProblem | null; polite: boolean; peer: { socketId: string; username: string } }) => {
      closeLink()
      pendingCode.current = null // don't leak an unsent edit from the previous match
      setProblem(d.problem)
      setPeerName(d.peer.username)
      setPhase("matched")
      setMessages([])
      setCode("")
      const iceServers = await getIceServers(socket)
      if (phaseRef.current !== "matched") return
      const link = new PeerLink({
        socket,
        remoteId: d.peer.socketId,
        polite: d.polite,
        iceServers,
        onRemote: setRemote,
        onState: setConnState,
      })
      linkRef.current = link
      const m = mediaRef.current!
      link.setLocal(m.camera, m.screen)
    }
    const onSignal = ({ from, data }: { from: string; data: any }) => linkRef.current?.remoteId === from && linkRef.current.handleSignal(data)
    const onPeerLeft = () => {
      closeLink()
      if (autoNextRef.current) {
        search()
        setNotice(`${peerName || "Your partner"} left — finding you someone new…`)
      } else {
        setNotice(`${peerName || "Your partner"} left.`)
        setPhase("idle")
      }
    }
    const onCode = (p: { code: string }) => {
      // remember the caret so a remote edit doesn't throw the local cursor to the end
      const el = editorRef.current
      if (el && document.activeElement === el) caretRef.current = { start: el.selectionStart, end: el.selectionEnd }
      setCode(p.code)
    }
    const onQueue = (p: { waiting: number }) => setQueueSize(p.waiting)
    const onChat = (p: ChatMsg) => setMessages((m) => [...m.slice(-100), p])
    socket.on("match:found", onFound)
    socket.on("rtc:signal", onSignal)
    socket.on("match:peer-left", onPeerLeft)
    socket.on("match:code", onCode)
    socket.on("match:chat", onChat)
    socket.on("match:queue", onQueue)
    return () => {
      socket.off("match:queue", onQueue)
      socket.off("match:found", onFound)
      socket.off("rtc:signal", onSignal)
      socket.off("match:peer-left", onPeerLeft)
      socket.off("match:code", onCode)
      socket.off("match:chat", onChat)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, peerName, search])

  useLayoutEffect(() => {
    const el = editorRef.current
    const c = caretRef.current
    if (el && c) {
      el.selectionStart = Math.min(c.start, el.value.length)
      el.selectionEnd = Math.min(c.end, el.value.length)
      caretRef.current = null
    }
  }, [code])

  // leave everything on unmount
  useEffect(() => {
    const media = mediaRef.current
    return () => {
      socket.emit("match:cancel")
      socket.emit("match:leave")
      linkRef.current?.close()
      media?.stopAll()
    }
  }, [socket])

  const toggleScreen = async () => {
    const m = mediaRef.current!
    if (m.screen) m.stopScreen()
    else if (!(await m.startScreen())) setNotice("Screen share was cancelled or is not supported by this browser.")
  }
  const toggleCamera = async () => {
    const m = mediaRef.current!
    if (!m.camera) { await m.startCamera(); setCamOn(true); setMicOn(true) }
    else { const on = !camOn; m.setCam(on); setCamOn(on) }
  }
  const toggleMic = async () => {
    const m = mediaRef.current!
    if (!m.camera) { await m.startCamera(); return }
    const on = !micOn
    m.setMic(on)
    setMicOn(on)
  }
  // throttle outgoing edits so fast typing doesn't flood the socket
  const onCodeChange = (v: string) => {
    setCode(v)
    pendingCode.current = v
    if (sendTimer.current) return
    sendTimer.current = setTimeout(() => {
      sendTimer.current = null
      if (pendingCode.current !== null) socket.emit("match:code", { code: pendingCode.current })
      pendingCode.current = null
    }, 120)
  }
  const sendChat = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatText.trim()) return
    socket.emit("match:chat", { text: chatText })
    setMessages((m) => [...m, { from: "You", text: chatText, mine: true }])
    setChatText("")
  }

  const btn = "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
  const ctrl = (active: boolean) => `${btn} ${active ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600"}`

  if (phase === "idle" || phase === "searching") {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
        <Shuffle className="mx-auto mb-3 h-10 w-10 text-blue-500" />
        <h2 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">Random coding partner</h2>
        <p className="mb-5 text-sm text-gray-600 dark:text-gray-300">
          Get matched with a random coder, share camera and screen, and solve a random problem together.
        </p>
        {notice && <p className="mb-3 text-sm text-amber-600" role="alert">{notice}</p>}
        {phase === "idle" ? (
          <>
            <label className="mb-4 block text-sm text-gray-700 dark:text-gray-200">
              Difficulty{" "}
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="ml-2 rounded border border-gray-300 bg-white px-2 py-1 dark:border-gray-600 dark:bg-gray-700"
              >
                <option value="">Any</option>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
            <button onClick={start} className={`${btn} bg-blue-600 px-6 text-white hover:bg-blue-700`}>
              <Shuffle className="h-4 w-4" /> Find a partner
            </button>
            <p className="mt-3 text-xs text-gray-500">Your browser will ask for camera/microphone access. Be kind — partners can see your camera and screen.</p>
          </>
        ) : (
          <>
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
            <p className="mb-1 text-gray-700 dark:text-gray-200">Looking for someone to code with…</p>
            <p className="mb-4 text-xs text-gray-500">
              {queueSize > 1 ? `${queueSize} people are searching right now` : "You're first in the queue — ask a friend to open Meet → Random Match"}
              {difficulty ? ` · difficulty: ${difficulty}` : ""}
            </p>
            <button onClick={stop} className={`${btn} bg-gray-200 hover:bg-gray-300 dark:bg-gray-700`}><X className="h-4 w-4" /> Cancel</button>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      {/* left: problem + shared editor */}
      <div className="space-y-4">
        <div className="max-h-[40vh] overflow-auto rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          {problem ? (
            <>
              <div className="mb-1 flex items-center gap-2">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{problem.title}</h3>
                <span className={`text-sm font-medium ${diffColor[problem.difficulty] || ""}`}>{problem.difficulty}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{problem.description.replace(/<[^>]+>/g, "")}</p>
              {problem.examples.slice(0, 2).map((e, i) => (
                <pre key={i} className="mt-2 whitespace-pre-wrap rounded bg-gray-100 p-2 text-xs dark:bg-gray-900 dark:text-gray-200">Input: {e.input}{"\n"}Output: {e.output}</pre>
              ))}
              {!problem.builtin && (
                <a href={`/problems/${problem._id}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-blue-500 hover:underline">
                  Open full problem in editor ↗
                </a>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-500">No problems are available yet — chat and think out loud together!</p>
          )}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-1 text-xs font-medium text-gray-500">Shared scratchpad (live-synced with {peerName})</div>
          <textarea
            ref={editorRef}
            value={code}
            onChange={(e) => onCodeChange(e.target.value)}
            spellCheck={false}
            onKeyDown={(e) => {
              if (e.key === "Tab") {
                e.preventDefault()
                const t = e.currentTarget
                const s = t.selectionStart
                const v = t.value.slice(0, s) + "    " + t.value.slice(t.selectionEnd)
                onCodeChange(v)
                requestAnimationFrame(() => (t.selectionStart = t.selectionEnd = s + 4))
              }
            }}
            className="h-56 w-full resize-y rounded bg-gray-950 p-2 font-mono text-sm text-green-200 outline-none"
            placeholder="Write code or pseudo-code together…"
          />
        </div>
      </div>

      {/* right: video + chat */}
      <div className="space-y-4">
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-gray-900 dark:text-white">Partner: {peerName}</span>
            <span className={describeConnState(connState).ok ? "text-green-500" : "text-amber-500"}>
              {describeConnState(connState).text}
            </span>
          </div>
          {describeConnState(connState).help && (
            <p className="mb-2 rounded bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-200" role="alert">
              {describeConnState(connState).help}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <VideoTile stream={remote.screen} label={`${peerName}'s screen`} contain className="aspect-video" placeholder="Partner is not sharing a screen" />
            <VideoTile stream={remote.camera} label={`${peerName}'s camera`} className="aspect-video" placeholder="Partner camera off" />
            <VideoTile stream={screenStream} label="Your screen" muted contain className="aspect-video" placeholder="You are not sharing a screen" />
            <VideoTile stream={camStream} label="You" muted mirror className="aspect-video" placeholder="Camera off" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={toggleMic} className={ctrl(micOn && !!camStream)}>{micOn && camStream ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />} Mic</button>
            <button onClick={toggleCamera} className={ctrl(camOn && !!camStream)}>{camOn && camStream ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />} Camera</button>
            <button onClick={toggleScreen} className={ctrl(!!screenStream)}>{screenStream ? <MonitorOff className="h-4 w-4" /> : <MonitorUp className="h-4 w-4" />} {screenStream ? "Stop sharing" : "Share screen"}</button>
            <button onClick={next} className={`${btn} bg-purple-600 text-white hover:bg-purple-700`}><SkipForward className="h-4 w-4" /> Next</button>
            <button onClick={stop} className={`${btn} bg-red-600 text-white hover:bg-red-700`}><X className="h-4 w-4" /> Leave</button>
          </div>
          <label className="mt-2 flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
            <input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} />
            Automatically find a new partner if this one leaves
          </label>
          {notice && <p className="mt-2 text-sm text-amber-600" role="alert">{notice}</p>}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-2 h-28 space-y-1 overflow-auto text-sm">
            {messages.length === 0 && <p className="text-gray-500">Say hi 👋</p>}
            {messages.map((m, i) => (
              <p key={i} className={m.mine ? "text-blue-500" : "text-gray-800 dark:text-gray-200"}><b>{m.from}:</b> {m.text}</p>
            ))}
          </div>
          <form onSubmit={sendChat} className="flex gap-2">
            <input value={chatText} onChange={(e) => setChatText(e.target.value)} maxLength={500} placeholder="Message…" className="flex-1 rounded border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white" />
            <button className={`${btn} bg-blue-600 text-white`} aria-label="Send"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default RandomMatch
