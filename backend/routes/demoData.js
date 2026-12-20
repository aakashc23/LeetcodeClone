import express from "express";
import { authenticateToken, requireAdmin } from "../middleware/auth.js";
import { seedDemoData, removeDemoData, getDemoDataStatus } from "../services/demoData.js";

const router = express.Router();
router.use(authenticateToken, requireAdmin);

// Loading or removing demo data can take minutes against a hosted database, longer than the
// hosting proxy keeps a request open (about 100 s on Render). So the work runs as a background job
// in this process: POST/DELETE start it and return 202, GET reports its progress.
// Only one job at a time; the last job's outcome stays readable until the next one starts.
let job = null;

const publicJob = (j) => j && {
  op: j.op, state: j.state, startedAt: j.startedAt, finishedAt: j.finishedAt,
  step: j.steps[j.steps.length - 1] || "", steps: j.steps, error: j.error, result: j.result,
};

function startJob(op, run) {
  if (job && job.state === "running") return null;
  const j = { op, state: "running", startedAt: new Date(), finishedAt: null, steps: [], error: "", result: null };
  job = j;
  const log = (msg) => {
    j.steps.push(String(msg).trim());
    if (j.steps.length > 40) j.steps.shift();
  };
  run(log)
    .then((result) => { j.result = result; j.state = "done"; })
    .catch((err) => {
      console.error(`Demo data ${op} failed:`, err);
      j.error = String(err?.message || err).slice(0, 300);
      j.state = "failed";
    })
    .finally(() => { j.finishedAt = new Date(); });
  return j;
}

router.get("/", async (req, res) => {
  try {
    res.json({ ...(await getDemoDataStatus()), job: publicJob(job) });
  } catch (err) {
    console.error("Demo data status failed:", err);
    res.status(500).json({ message: "Could not read demo data status.", job: publicJob(job) });
  }
});

const busy = (res) => res.status(409).json({ message: "A demo data operation is already running. Please wait.", job: publicJob(job) });

router.post("/", (req, res) => {
  const ownerId = req.user._id;
  const j = startJob("load", (log) => seedDemoData({ includeDemoAdmin: false, ownerId, log }));
  if (!j) return busy(res);
  res.status(202).json({ message: "Loading demo data...", job: publicJob(j) });
});

router.delete("/", (req, res) => {
  const j = startJob("remove", (log) => removeDemoData({ log }).then((removed) => ({ removed })));
  if (!j) return busy(res);
  res.status(202).json({ message: "Removing demo data...", job: publicJob(j) });
});

export default router;
