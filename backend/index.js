import "./loadenv.js" // <-- This must be first
import axios from "axios"
import User from "./models/User.js";
import Contest from "./models/Contest.js";
import express from "express"
import mongoose from "mongoose"
import cors from "cors"
import { createServer } from "http"
import path from "path"
import { fileURLToPath } from "url"
import { Server } from "socket.io"
import authRoutes from "./routes/auth.js"
import problemRoutes from "./routes/problems.js"
import discussionRoutes from "./routes/discussion.js"
import contestRoutes from "./routes/contest.js"
import gameRoutes from "./routes/game.js"
import rapidfireRoutes from "./routes/rapidfire.js"
import mcqRoutes from "./routes/mcq.js"
import profileRoutes from "./routes/profile.js"
import interviewRoutes from "./routes/interview.js"
import potdRoutes from "./routes/potd.js"
import redeemRoutes from "./routes/redeem.js"
import { setupGameSocket } from "./socket/game.js"
import { setupChatSocket } from "./socket/chat.js" // ✅ CRITICAL: Import chat socket
import { setupRapidFireSocket } from "./socket/rapidfire.js"
import geminiRoutes from "./routes/gemini.js"
import hintsRoutes from "./routes/hints.js"
import demoDataRoutes from "./routes/demoData.js"
import { setupWebRTCSocket } from "./socket/webrtc.js"
import cron from "node-cron";
import POTDService from "./services/POTDService.js";
import chatsRoutes from "./routes/chats.js"
import chatRoutes from "./routes/chat.js"
import announcementsRouter from "./routes/announcements.js"
import certificatesRouter from "./routes/certificates.js"
import usersRouter from "./routes/users.js";
import { updateContestStatusesAndRatings } from "./routes/contest-status-updater.js";
console.log("🚀 Starting backend server...")
import statsRouter from "./routes/stats.js"
import documentRoutes from "./routes/documents.js"
import workspaceRoutes from "./routes/workspace.js"
import listsRoutes from "./routes/lists.js"
import studyPlanRoutes from "./routes/studyPlans.js"
import reviewRoutes from "./routes/review.js"
import notificationRoutes from "./routes/notifications.js"
import socialRoutes from "./routes/social.js"
import reportRoutes from "./routes/reports.js"
import accountRoutes from "./routes/account.js"
import cardRoutes from "./routes/card.js"

// Load environment variables
console.log("✅ Environment variables loaded")
console.log("📊 Environment check:")
console.log("- NODE_ENV:", process.env.NODE_ENV)
console.log("- PORT:", process.env.PORT)
console.log("- MONGODB_URI exists:", !!process.env.MONGODB_URI)
console.log("- JWT_SECRET exists:", !!process.env.JWT_SECRET)

const app = express()
const server = createServer(app)

// ✅ Enhanced Socket.IO configuration with better error handling
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "https://codethrone.netlify.app"],
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["websocket", "polling"],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000,
  upgradeTimeout: 30000,
  maxHttpBufferSize: 1e6,
})

console.log("🌐 Express app and Socket.IO server created with enhanced configuration")

// Middleware
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "https://codethrone.netlify.app"],
    credentials: true,
  }),
)
console.log("✅ CORS middleware enabled")

app.use(express.json())
console.log("✅ JSON middleware enabled")

// Connect to MongoDB
console.log("🔌 Attempting to connect to MongoDB...")
console.log("📍 MongoDB URI (masked):", process.env.MONGODB_URI?.replace(/\/\/.*@/, "//***:***@"))

// Keep trying to connect: a single failed attempt at boot used to leave the app permanently without a DB,
// which made register / login / Google login fail with "buffering timed out" errors.
let lastDbError = null
const sanitizeDbError = (err) =>
  `${err?.name || "Error"}: ${String(err?.message || err).replace(/mongodb(\+srv)?:\/\/\S+/gi, "[uri]").slice(0, 300)}`

const connectWithRetry = async (attempt = 1) => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/codearena", {
      serverSelectionTimeoutMS: 15000,
    })
    lastDbError = null
    console.log("✅ Connected to MongoDB successfully!")
    console.log("- Database name:", mongoose.connection.name)
  } catch (err) {
    lastDbError = sanitizeDbError(err)
    const delay = Math.min(30000, 3000 * attempt)
    console.error(`❌ MongoDB connection failed (attempt ${attempt}): ${lastDbError}. Retrying in ${delay / 1000}s`)
    console.log("🔍 Check: MONGODB_URI is correct, Atlas Network Access allows 0.0.0.0/0 (Render IPs change), and the cluster is not paused.")
    setTimeout(() => connectWithRetry(attempt + 1), delay)
  }
}
mongoose.connection.on("disconnected", () => console.warn("⚠️ MongoDB disconnected (mongoose will auto-reconnect)"))
mongoose.connection.on("reconnected", () => { lastDbError = null; console.log("✅ MongoDB reconnected") })
mongoose.connection.on("error", (err) => { lastDbError = sanitizeDbError(err); console.error("❌ MongoDB error:", lastDbError) })
connectWithRetry()

// Fail fast with a clear message instead of hanging 10s and returning a generic "Server error"
app.use("/api", (req, res, next) => {
  // Google OAuth routes handle DB errors themselves by redirecting back to /login with a message
  if (req.path === "/health" || req.path.startsWith("/auth/google") || mongoose.connection.readyState === 1) return next()
  return res.status(503).json({
    message: "Database is temporarily unavailable. Please try again in a minute.",
  })
})

// Routes
console.log("🛣️ Setting up routes...")

app.use("/api/auth", authRoutes)
console.log("✅ Auth routes mounted at /api/auth")

app.use("/api/problems", problemRoutes)
console.log("✅ Problem routes mounted at /api/problems")

app.use("/api/discussion", discussionRoutes)
console.log("✅ Discussion routes mounted at /api/discussion")

app.use("/api/contests", contestRoutes)
console.log("✅ Contest routes mounted at /api/contests")

app.use("/api/game", gameRoutes)
console.log("✅ Game routes mounted at /api/game")

app.use("/api/rapidfire", rapidfireRoutes)
console.log("✅ Rapid Fire routes mounted at /api/rapidfire")

app.use("/api/mcq", mcqRoutes)
console.log("✅ MCQ routes mounted at /api/mcq")

app.use("/api/profile", profileRoutes)
console.log("✅ Profile routes mounted at /api/profile")

app.use("/api/potd", potdRoutes)
console.log("✅ POTD routes mounted at /api/potd")

app.use("/api/redeem", redeemRoutes)
console.log("✅ Redeem routes mounted at /api/redeem")

app.use("/api/chats", chatsRoutes)
console.log("✅ Chats routes mounted at /api/chats")

app.use("/api/interview", interviewRoutes)
console.log("✅ Interview routes mounted at /api/interview")

app.use("/api/announcements", announcementsRouter)
console.log("✅ Announcements routes mounted at /api/announcements")

app.use('/api/users', usersRouter);
console.log("✅ User routes mounted at /api/users")

app.use("/api/certificates", certificatesRouter)
console.log("✅ Certificate routes mounted at /api/certificates")

app.use("/api/gemini", geminiRoutes)
console.log("✅ Gemini routes mounted at /api/gemini")
app.use("/api/hints", hintsRoutes)
console.log("✅ Guarded hint routes mounted at /api/hints")
app.use("/api/admin/demo-data", demoDataRoutes)

app.use("/api/chat", chatRoutes)
console.log("✅ Chat routes mounted at /api/chat")

app.use("/api/stats", statsRouter)
console.log("✅ Stats routes mounted at /api/stats")

app.use("/api/documents", documentRoutes)

// v2: workspace (notes), lists & study plans, revision queue, social, moderation, account, profile card
app.use("/api/workspace", workspaceRoutes)
app.use("/api/lists", listsRoutes)
app.use("/api/study-plans", studyPlanRoutes)
app.use("/api/review", reviewRoutes)
app.use("/api/notifications", notificationRoutes)
app.use("/api/social", socialRoutes)
app.use("/api/reports", reportRoutes)
app.use("/api/account", accountRoutes)
app.use("/api/card", cardRoutes)
console.log("✅ Document routes mounted at /api/documents")

// Health check endpoint
app.get("/api/health", (req, res) => {
  console.log("🏥 Health check requested")
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    ...(mongoose.connection.readyState === 1 ? {} : { databaseError: lastDbError }),
    socketio: "enabled",
  })
})

// Debug endpoint to list files on server
app.get("/api/debug-files", (req, res) => {
  import("fs").then(fs => {
    try {
      const rootFiles = fs.readdirSync(process.cwd());
      let distFiles = [];
      try {
        distFiles = fs.readdirSync(path.join(process.cwd(), 'dist'));
      } catch (e) {
        distFiles = ['Error reading dist: ' + e.message];
      }
      res.json({ 
        cwd: process.cwd(), 
        rootFiles, 
        distFiles
      });
    } catch(e) {
      res.status(500).json({ error: e.toString() });
    }
  });
});

// ✅ CRITICAL FIX: Make io instance available to routes
app.set("io", io)
console.log("✅ Socket.IO instance made available to routes")

// Socket.io setup with comprehensive logging
console.log("🔌 Setting up Socket.IO handlers...")

// ✅ Setup both game and chat sockets
setupGameSocket(io)
console.log("✅ Socket.IO game handlers configured")

setupChatSocket(io) // ✅ CRITICAL: Initialize chat socket
console.log("✅ Socket.IO chat handlers configured")

setupRapidFireSocket(io)
setupWebRTCSocket(io) // WebRTC signalling (must come after chat auth middleware)
console.log("✅ Socket.IO WebRTC handlers configured")
console.log("✅ Socket.IO rapid fire handlers configured")

// ✅ Add connection monitoring
io.on("connection", (socket) => {
  console.log(`🔌 New socket connection: ${socket.id}`)

  socket.on("disconnect", (reason) => {
    console.log(`🔌 Socket disconnected: ${socket.id}, reason: ${reason}`)
  })

  socket.on("error", (error) => {
    console.error(`🔌 Socket error: ${socket.id}`, error)
  })
})

// Serve frontend static files
import fs from "fs";
const distPath = path.resolve(process.cwd(), "frontend-build");

app.use(express.static(distPath));
app.get("*", (req, res) => {
  const indexPath = path.join(distPath, "index.html");
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath, (err) => {
      if (err) {
        res.status(500).send(`Error serving index.html: ${err.message}`);
      }
    });
  } else {
    res.status(404).send(`Frontend not built. dist/index.html is missing at ${indexPath}`);
  }
});

const PORT = process.env.PORT || 5000
const SELF_URL = (process.env.SELF_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "")
server.listen(PORT, async () => {
  console.log("🎉 Server is running successfully!")
  console.log(`📍 Server URL: ${SELF_URL || `http://localhost:${PORT}`}`)
  console.log(`🏥 Health check: ${SELF_URL || `http://localhost:${PORT}`}/api/health`)
  console.log("📡 Socket.IO enabled for real-time features")
  console.log("🔥 Ready to accept requests!")
  console.log("🔌 Socket.IO transports: websocket, polling")
  console.log("🔌 Socket.IO CORS origins: localhost:5173, codethrone.netlify.app")

  // Initialize contest status and rating updates
  console.log("🏆 Initializing contest rating system...")
  await updateContestStatusesAndRatings();
  console.log("✅ Contest rating system initialized")
})

// Keep-alive: stops Render's free plan from sleeping the service, which keeps a live MongoDB connection
// (and the per-minute contest job's queries) going so the free Atlas cluster never looks inactive.
// RENDER_EXTERNAL_URL is set automatically by Render; SELF_URL can override it elsewhere.
if (SELF_URL) {
  setInterval(async () => {
    try {
      const res = await axios.get(`${SELF_URL}/api/health`, { timeout: 30000 })
      console.log(`🔄 Self-ping at ${new Date().toISOString()} | db: ${res.data.database}`)
    } catch (error) {
      console.error("⚠️ Self-ping failed:", error.message)
    }
  }, 4 * 60 * 1000) // every 4 minutes
}

// Set up automatic contest status and rating updates every minute
setInterval(async () => {
  console.log('⏰ Running automatic contest status and rating updates...');
  await updateContestStatusesAndRatings();
}, 60 * 1000); // Every minute

// Automatically generate a random Problem of the Day (POTD) every day at midnight UTC
cron.schedule('0 0 * * *', async () => {
  console.log('⏰ Running daily POTD generation cron job...');
  try {
    await POTDService.generateNewPOTD();
    console.log('✅ Daily POTD generated successfully by cron job');
  } catch (error) {
    console.error('❌ Error in daily POTD cron job:', error);
  }
}, {
  scheduled: true,
  timezone: "UTC"
});

// Legacy backfill system - kept for manual maintenance
async function backfillContestHistory() {
  try {
    const contests = await Contest.find({});
    let updatedCount = 0;
    for (const contest of contests) {
      // Gather all participants for Elo calculation
      const participantIds = contest.participants.map(p => p.user);
      const users = await User.find({ _id: { $in: participantIds } });
      // Prepare ratings map
      const ratingsMap = {};
      users.forEach(u => {
        ratingsMap[u._id] = u.ratings?.contestRating || 1200;
      });
      // Elo calculation
      const K = 40;
      for (const participant of contest.participants) {
        const user = users.find(u => u._id.toString() === participant.user.toString());
        if (!user) continue;
        let historyEntry = user.contestHistory.find(
          (entry) => entry.contest && entry.contest.toString() === contest._id.toString()
        );
        if (!historyEntry) {
          historyEntry = {
            contest: contest._id,
            rank: participant.rank || 0,
            score: participant.score || 0,
            ratingChange: 0,
            problemsSolved: participant.problemsSolved || 0,
            totalProblems: Array.isArray(contest.problems) ? contest.problems.length : 0,
            date: contest.endTime || contest.startTime,
          };
          user.contestHistory.push(historyEntry);
          updatedCount++;
        }
        // If score is 0 or rank is 0, no rating change
        let ratingChange = 0;
        if ((participant.score || 0) === 0 || (participant.rank || 0) === 0) {
          ratingChange = 0;
        } else {
          for (const opponent of contest.participants) {
            if (opponent.user.toString() === participant.user.toString()) continue;
            const userRating = ratingsMap[participant.user] || 1200;
            const oppRating = ratingsMap[opponent.user] || 1200;
            const S = (participant.rank < opponent.rank) ? 1 : (participant.rank === opponent.rank ? 0.5 : 0);
            const EA = 1 / (1 + Math.pow(10, (oppRating - userRating) / 400));
            ratingChange += Math.round(K * (S - EA));
          }
          if (contest.participants.length > 1) {
            ratingChange = Math.round(ratingChange / (contest.participants.length - 1));
          }
        }
        historyEntry.ratingChange = ratingChange;
        ratingsMap[participant.user] += ratingChange;
      }
      for (const user of users) {
        const initialRating = 1200;
        const totalRatingChange = user.contestHistory.reduce((acc, entry) => acc + (entry.ratingChange || 0), 0);
        user.ratings.contestRating = initialRating + totalRatingChange;
        await user.save();
      }
    }
    console.log(`📚 Legacy backfill complete. Updated ${updatedCount} contestHistory entries and contest ratings with Elo calculation.`);
  } catch (err) {
    console.error('❌ Error in legacy contest history backfill:', err.message);
  }
}

// Legacy backfill - can be called manually if needed
// backfillContestHistory();

// If you have any config for Render, comment it out or remove it
// Example: const BASE_URL = 'https://your-app.onrender.com';
// Change to:
const BASE_URL = 'http://localhost:5000';
