// WebRTC signaling: (1) interviewer rooms, (2) random matchmaking ("Omegle for coders").
// Media never touches the server – it only relays SDP/ICE and small app messages.
import Problem from "../models/Problem.js"

const interviewRooms = new Map() // roomId -> { hostSocketId, hostUserId, hostName, members: Map(socketId -> {userId, username}) }
const matchRooms = new Map() // roomId -> { a: socketId, b: socketId, problem }
let waiting = [] // [{ socketId, userId, username, difficulty }]
const socketRoom = new Map() // socketId -> { type: 'interview'|'match', roomId }

const rid = () => Math.random().toString(36).slice(2, 8).toUpperCase()
const ICE = () => {
  const servers = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }]
  if (process.env.TURN_URL) {
    servers.push({
      urls: process.env.TURN_URL.split(","),
      username: process.env.TURN_USERNAME || "",
      credential: process.env.TURN_CREDENTIAL || "",
    })
  }
  return servers
}

const publicProblem = (p) => ({
  _id: String(p._id),
  title: p.title,
  difficulty: p.difficulty,
  description: p.description,
  constraints: p.constraints,
  tags: p.tags || [],
  examples: (p.examples || []).map((e) => ({ input: e.input, output: e.output, explanation: e.explanation })),
})

async function pickProblem(difficulty) {
  const filter = { isPublished: true, visibility: "public" }
  if (["Easy", "Medium", "Hard"].includes(difficulty)) filter.difficulty = difficulty
  let [p] = await Problem.aggregate([{ $match: filter }, { $sample: { size: 1 } }])
  if (!p) [p] = await Problem.aggregate([{ $sample: { size: 1 } }]) // fall back to anything
  return p ? publicProblem(p) : null
}

export function setupWebRTCSocket(io) {
  io.on("connection", (socket) => {
    if (!socket.user) return // authenticated sockets only (auth middleware lives in chat.js)
    const me = () => ({ socketId: socket.id, userId: socket.userId, username: socket.user.username })

    socket.on("rtc:ice-config", (cb) => typeof cb === "function" && cb({ iceServers: ICE() }))

    /* ---------- generic signalling relay (only between members of the same room) ---------- */
    const sameRoom = (otherId) => {
      const mine = socketRoom.get(socket.id)
      const theirs = socketRoom.get(otherId)
      return !!mine && !!theirs && mine.type === theirs.type && mine.roomId === theirs.roomId
    }
    socket.on("rtc:signal", ({ to, data } = {}) => {
      if (typeof to !== "string" || !sameRoom(to)) return
      io.to(to).emit("rtc:signal", { from: socket.id, data })
    })

    /* ---------- interview rooms ---------- */
    socket.on("interview:create", (_p, cb) => {
      leaveAll(socket)
      let roomId = rid()
      while (interviewRooms.has(roomId)) roomId = rid()
      interviewRooms.set(roomId, {
        hostSocketId: socket.id,
        hostUserId: socket.userId,
        hostName: socket.user.username,
        members: new Map(),
      })
      socketRoom.set(socket.id, { type: "interview", roomId })
      socket.join(`interview:${roomId}`)
      cb?.({ ok: true, roomId })
    })

    socket.on("interview:join", ({ roomId } = {}, cb) => {
      const id = String(roomId || "").trim().toUpperCase()
      const room = interviewRooms.get(id)
      if (!room) return cb?.({ ok: false, error: "Room not found. Check the code." })
      if (room.hostSocketId === socket.id) return cb?.({ ok: false, error: "You are the host of this room." })
      if (room.members.size >= 12) return cb?.({ ok: false, error: "Room is full (12 candidates max)." })
      leaveAll(socket)
      room.members.set(socket.id, { userId: socket.userId, username: socket.user.username })
      socketRoom.set(socket.id, { type: "interview", roomId: id })
      socket.join(`interview:${id}`)
      io.to(room.hostSocketId).emit("interview:member-joined", me())
      cb?.({ ok: true, roomId: id, host: { socketId: room.hostSocketId, username: room.hostName } })
    })

    socket.on("interview:leave", () => leaveAll(socket))

    /* ---------- random matchmaking ---------- */
    socket.on("match:join", async ({ difficulty } = {}, cb) => {
      leaveAll(socket)
      // find a compatible partner (not myself, not the same account)
      const idx = waiting.findIndex(
        (w) => w.userId !== socket.userId && (!w.difficulty || !difficulty || w.difficulty === difficulty)
      )
      if (idx === -1) {
        waiting.push({ ...me(), difficulty: difficulty || null })
        return cb?.({ ok: true, status: "waiting" })
      }
      const [partner] = waiting.splice(idx, 1)
      const roomId = rid() + rid()
      try {
        const problem = await pickProblem(difficulty || partner.difficulty)
        matchRooms.set(roomId, { a: partner.socketId, b: socket.id, problem })
        socketRoom.set(partner.socketId, { type: "match", roomId })
        socketRoom.set(socket.id, { type: "match", roomId })
        io.sockets.sockets.get(partner.socketId)?.join(`match:${roomId}`)
        socket.join(`match:${roomId}`)
        // partner waited first -> they are the "polite" peer; the newcomer is the impolite initiator
        io.to(partner.socketId).emit("match:found", {
          roomId, problem, polite: true, peer: { socketId: socket.id, username: socket.user.username },
        })
        socket.emit("match:found", {
          roomId, problem, polite: false, peer: { socketId: partner.socketId, username: partner.username },
        })
        cb?.({ ok: true, status: "matched" })
      } catch (e) {
        console.error("match error", e.message)
        cb?.({ ok: false, error: "Could not create match" })
      }
    })

    socket.on("match:cancel", () => { waiting = waiting.filter((w) => w.socketId !== socket.id) })
    socket.on("match:leave", () => leaveAll(socket))

    // shared editor / chat inside a match
    const relayToPeer = (event) => (payload) => {
      const r = socketRoom.get(socket.id)
      if (!r || r.type !== "match") return
      const room = matchRooms.get(r.roomId)
      if (!room) return
      const other = room.a === socket.id ? room.b : room.a
      io.to(other).emit(event, payload)
    }
    socket.on("match:code", (p) => {
      if (p && typeof p.code === "string" && p.code.length <= 50000) relayToPeer("match:code")({ code: p.code, language: p.language })
    })
    socket.on("match:chat", (p) => {
      if (p && typeof p.text === "string" && p.text.trim())
        relayToPeer("match:chat")({ text: p.text.slice(0, 500), from: socket.user.username, at: Date.now() })
    })

    socket.on("disconnect", () => leaveAll(socket))

    function leaveAll(s) {
      waiting = waiting.filter((w) => w.socketId !== s.id)
      const r = socketRoom.get(s.id)
      if (!r) return
      socketRoom.delete(s.id)
      if (r.type === "interview") {
        const room = interviewRooms.get(r.roomId)
        s.leave(`interview:${r.roomId}`)
        if (!room) return
        if (room.hostSocketId === s.id) {
          io.to(`interview:${r.roomId}`).emit("interview:closed")
          for (const mid of room.members.keys()) socketRoom.delete(mid)
          interviewRooms.delete(r.roomId)
        } else {
          room.members.delete(s.id)
          io.to(room.hostSocketId).emit("interview:member-left", { socketId: s.id })
        }
      } else {
        const room = matchRooms.get(r.roomId)
        s.leave(`match:${r.roomId}`)
        if (!room) return
        const other = room.a === s.id ? room.b : room.a
        matchRooms.delete(r.roomId)
        socketRoom.delete(other)
        io.sockets.sockets.get(other)?.leave(`match:${r.roomId}`)
        io.to(other).emit("match:peer-left")
      }
    }
  })
}
