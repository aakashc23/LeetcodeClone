import express from "express"
import { authenticateToken } from "../middleware/auth.js"
import Problem from "../models/Problem.js"
import { generateHint } from "../services/hintService.js"

const router = express.Router()
const lastCall = new Map() // userId -> timestamp (simple rate limit)
const MIN_GAP_MS = 3000

router.post("/", authenticateToken, async (req, res) => {
  try {
    const { problemId, code, language, level, previousHints } = req.body || {}
    if (!problemId) return res.status(400).json({ message: "problemId is required" })

    const uid = String(req.user._id)
    const now = Date.now()
    if (now - (lastCall.get(uid) || 0) < MIN_GAP_MS) {
      return res.status(429).json({ message: "Slow down — wait a few seconds between hints." })
    }
    lastCall.set(uid, now)

    // Deliberately NOT selecting referenceSolution / testCases / editorial: the model must never see them.
    const problem = await Problem.findById(problemId)
      .select("title description difficulty tags constraints examples codeTemplates")
      .lean()
    if (!problem) return res.status(404).json({ message: "Problem not found" })

    const lang = ["cpp", "java", "python", "c"].includes(language) ? language : "cpp"
    const prev = Array.isArray(previousHints) ? previousHints.slice(-5).map((h) => String(h).slice(0, 500)) : []
    const result = await generateHint({ problem, code: String(code || ""), language: lang, level, previousHints: prev })
    res.json(result)
  } catch (err) {
    console.error("❌ Hint error:", err.message)
    res.status(500).json({ message: "Could not generate a hint right now." })
  }
})

export default router
