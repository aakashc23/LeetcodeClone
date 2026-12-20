import express from "express";
import { authenticateToken, requireAdmin } from "../middleware/auth.js";
import { seedDemoData, removeDemoData, getDemoDataStatus } from "../services/demoData.js";

const router = express.Router();
router.use(authenticateToken, requireAdmin);

// Simple in-process lock so two clicks / two admins cannot run seed/remove concurrently.
let running = false;
async function exclusive(res, fn) {
  if (running) return res.status(409).json({ message: "A demo data operation is already running. Please wait." });
  running = true;
  try {
    return await fn();
  } catch (err) {
    console.error("Demo data operation failed:", err);
    return res.status(500).json({ message: "Demo data operation failed. Check the server logs for details." });
  } finally {
    running = false;
  }
}

router.get("/", async (req, res) => {
  try {
    res.json(await getDemoDataStatus());
  } catch (err) {
    console.error("Demo data status failed:", err);
    res.status(500).json({ message: "Could not read demo data status." });
  }
});

router.post("/", (req, res) =>
  exclusive(res, async () => {
    const summary = await seedDemoData({ includeDemoAdmin: false, ownerId: req.user._id, log: () => {} });
    res.json({ message: "Demo data loaded.", summary });
  })
);

router.delete("/", (req, res) =>
  exclusive(res, async () => {
    const removed = await removeDemoData({ log: () => {} });
    res.json({ message: "Demo data removed.", removed });
  })
);

export default router;
