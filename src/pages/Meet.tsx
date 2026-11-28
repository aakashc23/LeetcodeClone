import React, { useEffect, useState } from "react"
import { io, type Socket } from "socket.io-client"
import { useAuth } from "../contexts/AuthContext"
import { SOCKET_URL } from "../config/api"
import RandomMatch from "../components/rtc/RandomMatch"
import InterviewRoom from "../components/rtc/InterviewRoom"

const Meet: React.FC = () => {
  const { token } = useAuth()
  const [socket, setSocket] = useState<Socket | null>(null)
  const [status, setStatus] = useState<"connecting" | "connected" | "error">("connecting")
  const [tab, setTab] = useState<"match" | "interview">("match")

  useEffect(() => {
    if (!token) return
    const s = io(SOCKET_URL, { auth: { token }, transports: ["websocket", "polling"], forceNew: true })
    s.on("connect", () => { setSocket(s); setStatus("connected") })
    s.on("connect_error", () => setStatus("error"))
    s.on("disconnect", () => setStatus("connecting"))
    return () => { s.disconnect(); setSocket(null) }
  }, [token])

  const supported = typeof RTCPeerConnection !== "undefined" && !!navigator.mediaDevices
  const tabCls = (on: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-medium ${on ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-100"}`

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-1 text-2xl font-bold text-gray-900 dark:text-white">Live Meet</h1>
      <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">Peer-to-peer video &amp; screen sharing (WebRTC).</p>
      {!supported && <p className="mb-4 text-red-500">Your browser (or an insecure http page) does not support WebRTC camera/screen sharing. Use HTTPS or localhost in a modern browser.</p>}
      <div className="mb-5 flex gap-2">
        <button className={tabCls(tab === "match")} onClick={() => setTab("match")}>🎲 Random Match</button>
        <button className={tabCls(tab === "interview")} onClick={() => setTab("interview")}>🧑‍💼 Interview Room</button>
        <span className={`ml-auto self-center text-xs ${status === "connected" ? "text-green-500" : status === "error" ? "text-red-500" : "text-amber-500"}`}>
          {status === "connected" ? "● online" : status === "error" ? "connection failed" : "connecting…"}
        </span>
      </div>
      {socket && status === "connected" ? (
        // key forces a clean teardown/setup when switching tabs
        tab === "match" ? <RandomMatch key="m" socket={socket} /> : <InterviewRoom key="i" socket={socket} />
      ) : (
        <p className="text-gray-500">{status === "error" ? "Could not reach the server. Please retry." : "Connecting to server…"}</p>
      )}
    </div>
  )
}

export default Meet
