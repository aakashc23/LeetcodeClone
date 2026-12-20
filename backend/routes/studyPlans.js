import express from 'express';
import StudyPlanEnrollment from '../models/StudyPlanEnrollment.js';
import { authenticateToken } from '../middleware/auth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import { getResolvedPlans, getSolvedSet } from '../services/studyPlans.js';

const router = express.Router();
const DAY = 86400000;

function progressOf(plan, solved) {
  const total = plan.problemCount;
  const done = plan.sections.reduce((n, s) => n + s.problems.filter((p) => solved.has(String(p._id))).length, 0);
  return { solvedCount: done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

router.get('/', optionalAuth, async (req, res) => {
  try {
    const plans = await getResolvedPlans();
    const uid = req.user?._id;
    const [solved, enrolls] = await Promise.all([
      getSolvedSet(uid),
      uid ? StudyPlanEnrollment.find({ user: uid }).select('slug startedAt').lean() : []
    ]);
    const enrolled = new Set(enrolls.map((e) => e.slug));
    res.json({
      plans: plans.map(({ sections, ...p }) => {
        if (!uid) return p;
        return { ...p, solvedCount: progressOf({ ...p, sections }, solved).solvedCount, enrolled: enrolled.has(p.slug) };
      })
    });
  } catch (e) { console.error('plans GET /', e); res.status(500).json({ message: 'Server error' }); }
});

router.get('/:slug', optionalAuth, async (req, res) => {
  try {
    const plan = (await getResolvedPlans()).find((p) => p.slug === req.params.slug);
    if (!plan) return res.status(404).json({ message: 'Study plan not found' });
    const uid = req.user?._id;
    const solved = await getSolvedSet(uid);
    const enrollment = uid ? await StudyPlanEnrollment.findOne({ user: uid, slug: plan.slug }).lean() : null;
    const sections = plan.sections.map((s) => ({
      title: s.title,
      problems: s.problems.map((p) => ({ ...p, solved: solved.has(String(p._id)) }))
    }));
    const out = { ...plan, sections, progress: progressOf(plan, solved), enrolled: !!enrollment };
    if (enrollment) {
      const startedAt = enrollment.startedAt;
      let dayNumber = null; let today = [];
      if (plan.daily) {
        dayNumber = Math.min(sections.length, Math.floor((Date.now() - new Date(startedAt).getTime()) / DAY) + 1);
        today = sections[dayNumber - 1]?.problems || [];
      } else {
        today = sections.flatMap((s) => s.problems).filter((p) => !p.solved).slice(0, 2);
      }
      out.enrollment = { startedAt, dayNumber, totalDays: sections.length, today };
    }
    res.json(out);
  } catch (e) { console.error('plans GET /:slug', e); res.status(500).json({ message: 'Server error' }); }
});

router.post('/:slug/enroll', authenticateToken, async (req, res) => {
  try {
    const plan = (await getResolvedPlans()).find((p) => p.slug === req.params.slug);
    if (!plan) return res.status(404).json({ message: 'Study plan not found' });
    const e = await StudyPlanEnrollment.findOneAndUpdate(
      { user: req.user._id, slug: plan.slug },
      { $setOnInsert: { startedAt: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();
    res.status(201).json({ enrolled: true, startedAt: e.startedAt });
  } catch (e) {
    if (e?.code === 11000) return res.json({ enrolled: true });
    console.error('plans enroll', e); res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:slug/enroll', authenticateToken, async (req, res) => {
  try {
    await StudyPlanEnrollment.deleteOne({ user: req.user._id, slug: String(req.params.slug).slice(0, 80) });
    res.json({ enrolled: false });
  } catch (e) { console.error('plans leave', e); res.status(500).json({ message: 'Server error' }); }
});

export default router;
