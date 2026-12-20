import express from 'express';
import ReviewItem from '../models/ReviewItem.js';
import Problem from '../models/Problem.js';
import User from '../models/User.js';
import { authenticateToken } from '../middleware/auth.js';
import { VISIBLE_PROBLEM_FILTER } from '../services/studyPlans.js';

const router = express.Router();
const DAY = 86400000;
const BACKLOG_PER_DAY = 5;
export const INTERVALS = [1, 3, 7, 16, 35, 90, 180];
const RATINGS = ['again', 'hard', 'good', 'easy'];
const isId = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);
const CARD = 'title difficulty serialNumber tags';

/** Next stage and interval (days) for a rating. */
export function schedule(stage, rating) {
  if (rating === 'again') return { stage: 0, days: 1 };
  if (rating === 'hard') return { stage, days: Math.max(1, Math.round(INTERVALS[stage] * 0.6)) };
  const next = Math.min(6, stage + (rating === 'easy' ? 2 : 1));
  return { stage: next, days: INTERVALS[next] };
}

/**
 * Lazily create ReviewItems for solved problems that have none (bulk upsert).
 * Backlog (solved more than a day ago, or unknown date) is spread so at most BACKLOG_PER_DAY new
 * items become due per day: oldest first, dueAt = max(firstAccepted + 1d, startOfToday + floor(k/5) d).
 * Problems solved within the last day keep firstAccepted + 1 day.
 */
async function syncItems(userId) {
  const u = await User.findById(userId).select('solvedProblems submissions.problem submissions.status submissions.date').lean();
  if (!u) return;
  const firstAccepted = new Map();
  for (const s of u.submissions || []) {
    if (s.status !== 'accepted' || !s.problem) continue;
    const k = String(s.problem); const t = new Date(s.date).getTime();
    if (!Number.isNaN(t) && (!firstAccepted.has(k) || t < firstAccepted.get(k))) firstAccepted.set(k, t);
  }
  const solved = new Set((u.solvedProblems || []).map(String));
  for (const k of firstAccepted.keys()) solved.add(k);
  if (!solved.size) return;
  const have = new Set((await ReviewItem.find({ user: userId }).select('problem').lean()).map((r) => String(r.problem)));
  const missing = [...solved].filter((id) => !have.has(id));
  if (!missing.length) return;
  const valid = new Set((await Problem.find({ _id: { $in: missing }, ...VISIBLE_PROBLEM_FILTER }).select('_id').lean()).map((d) => String(d._id)));
  const now = Date.now();
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const fresh = []; const backlog = [];
  for (const id of missing.filter((i) => valid.has(i))) {
    const t = firstAccepted.get(id);
    if (t != null && t > now - DAY) fresh.push({ id, due: t + DAY });
    else backlog.push({ id, t: t ?? 0 });
  }
  backlog.sort((a, b) => a.t - b.t);
  backlog.forEach((b, k) => fresh.push({ id: b.id, due: Math.max(b.t + DAY, startOfToday.getTime() + Math.floor(k / BACKLOG_PER_DAY) * DAY) }));
  const ops = fresh.map(({ id, due }) => ({
    updateOne: {
      filter: { user: userId, problem: id },
      update: { $setOnInsert: { user: userId, problem: id, stage: 0, dueAt: new Date(due), reviewCount: 0, lapses: 0, suspended: false } },
      upsert: true
    }
  }));
  if (ops.length) await ReviewItem.bulkWrite(ops, { ordered: false });
}

const shape = (it, p) => ({
  _id: it._id, problem: p, stage: it.stage, dueAt: it.dueAt, lastReviewedAt: it.lastReviewedAt, lastRating: it.lastRating,
  reviewCount: it.reviewCount, lapses: it.lapses, suspended: it.suspended,
  nextIntervals: Object.fromEntries(RATINGS.map((r) => [r, schedule(it.stage, r).days]))
});

router.get('/count', authenticateToken, async (req, res) => {
  try {
    await syncItems(req.user._id);
    const due = await ReviewItem.countDocuments({ user: req.user._id, suspended: false, dueAt: { $lte: new Date() } });
    res.json({ due });
  } catch (e) { console.error('review count', e); res.status(500).json({ message: 'Server error' }); }
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const uid = req.user._id;
    await syncItems(uid);
    const now = new Date();
    const horizon = new Date(now.getTime() + 14 * DAY);
    const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
    const [active, suspendedItems, reviewedToday] = await Promise.all([
      ReviewItem.find({ user: uid, suspended: false }).sort({ dueAt: 1 }).lean(),
      ReviewItem.find({ user: uid, suspended: true }).sort({ dueAt: 1 }).lean(),
      ReviewItem.countDocuments({ user: uid, lastReviewedAt: { $gte: startOfDay } })
    ]);
    const ids = [...active, ...suspendedItems].map((i) => i.problem);
    const probs = await Problem.find({ _id: { $in: ids }, ...VISIBLE_PROBLEM_FILTER }).select(CARD).lean();
    const pm = new Map(probs.map((p) => [String(p._id), p]));
    const mk = (it) => shape(it, pm.get(String(it.problem)));
    const visible = active.filter((i) => pm.has(String(i.problem)));
    const visSusp = suspendedItems.filter((i) => pm.has(String(i.problem)));
    const due = visible.filter((i) => i.dueAt <= now).map(mk);
    const upcoming = visible.filter((i) => i.dueAt > now && i.dueAt <= horizon).map(mk);
    const forecast = [];
    for (let d = 0; d < 14; d++) {
      const from = new Date(startOfDay.getTime() + d * DAY); const to = new Date(from.getTime() + DAY);
      forecast.push({ date: from.toISOString(), count: visible.filter((i) => (d === 0 ? i.dueAt < to : i.dueAt >= from && i.dueAt < to)).length });
    }
    res.json({
      due, upcoming, suspended: visSusp.map(mk),
      stats: { due: due.length, scheduled: visible.length, mastered: visible.filter((i) => i.stage >= 5).length, reviewedToday, suspended: visSusp.length },
      forecast
    });
  } catch (e) { console.error('review GET /', e); res.status(500).json({ message: 'Server error' }); }
});

router.post('/:problemId', authenticateToken, async (req, res) => {
  try {
    if (!isId(req.params.problemId)) return res.status(400).json({ message: 'Invalid problem id' });
    const rating = req.body?.rating;
    if (!RATINGS.includes(rating)) return res.status(400).json({ message: `rating must be one of ${RATINGS.join(', ')}` });
    await syncItems(req.user._id);
    const item = await ReviewItem.findOne({ user: req.user._id, problem: req.params.problemId }).lean();
    if (!item) return res.status(404).json({ message: 'This problem is not in your review queue. Solve it first.' });
    const { stage, days } = schedule(item.stage, rating);
    const now = new Date();
    const upd = await ReviewItem.findOneAndUpdate(
      { _id: item._id, stage: item.stage, reviewCount: item.reviewCount }, // guards against double-submit races
      { $set: { stage, dueAt: new Date(now.getTime() + days * DAY), lastReviewedAt: now, lastRating: rating }, $inc: { reviewCount: 1, lapses: rating === 'again' ? 1 : 0 } },
      { new: true }
    ).lean();
    if (!upd) return res.status(409).json({ message: 'This item was just reviewed from another tab' });
    const p = await Problem.findById(upd.problem).select(CARD).lean();
    res.json(shape(upd, p));
  } catch (e) { console.error('review rate', e); res.status(500).json({ message: 'Server error' }); }
});

router.post('/:problemId/suspend', authenticateToken, async (req, res) => {
  try {
    if (!isId(req.params.problemId)) return res.status(400).json({ message: 'Invalid problem id' });
    const item = await ReviewItem.findOne({ user: req.user._id, problem: req.params.problemId });
    if (!item) return res.status(404).json({ message: 'Review item not found' });
    item.suspended = !item.suspended;
    await item.save();
    const p = await Problem.findById(item.problem).select(CARD).lean();
    res.json(shape(item.toObject(), p));
  } catch (e) { console.error('review suspend', e); res.status(500).json({ message: 'Server error' }); }
});

export default router;
