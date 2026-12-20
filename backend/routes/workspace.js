import express from 'express';
import mongoose from 'mongoose';
import Problem from '../models/Problem.js';
import User from '../models/User.js';
import ProblemNote from '../models/ProblemNote.js';
import { authenticateToken } from '../middleware/auth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';

// Problem-solving workspace helpers: private notes, bookmarks, per-user state, prev/next.
const router = express.Router();
const MAX_NOTE = 20000;
const validId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

// Validates :problemId, loads the (published) problem or answers 400/404.
async function loadProblem(req, res) {
  const { problemId } = req.params;
  if (!validId(problemId)) {
    res.status(400).json({ message: 'Invalid problem id' });
    return null;
  }
  const problem = await Problem.findOne({ _id: problemId }).select('_id title isPublished').lean();
  if (!problem) {
    res.status(404).json({ message: 'Problem not found' });
    return null;
  }
  return problem;
}

const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error('Workspace route error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ---------- notes ----------
router.get('/notes', authenticateToken, wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
  const filter = { user: req.user._id };
  const [notes, total] = await Promise.all([
    ProblemNote.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('problem', 'title difficulty serialNumber')
      .lean(),
    ProblemNote.countDocuments(filter)
  ]);
  res.json({
    notes: notes.map((n) => ({ _id: n._id, problem: n.problem, content: n.content, updatedAt: n.updatedAt, createdAt: n.createdAt })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  });
}));

router.get('/notes/:problemId', authenticateToken, wrap(async (req, res) => {
  if (!validId(req.params.problemId)) return res.status(400).json({ message: 'Invalid problem id' });
  const note = await ProblemNote.findOne({ user: req.user._id, problem: req.params.problemId }).select('content updatedAt').lean();
  res.json({ content: note?.content || '', updatedAt: note?.updatedAt || null });
}));

router.put('/notes/:problemId', authenticateToken, wrap(async (req, res) => {
  const problem = await loadProblem(req, res);
  if (!problem) return;
  const content = req.body?.content;
  if (typeof content !== 'string') return res.status(400).json({ message: 'content must be a string' });
  if (content.length > MAX_NOTE) return res.status(400).json({ message: `Note is too long (max ${MAX_NOTE} characters)` });
  if (!content.trim()) {
    await ProblemNote.deleteOne({ user: req.user._id, problem: problem._id });
    return res.json({ content: '', updatedAt: null });
  }
  const note = await ProblemNote.findOneAndUpdate(
    { user: req.user._id, problem: problem._id },
    { $set: { content } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).select('content updatedAt').lean();
  res.json({ content: note.content, updatedAt: note.updatedAt });
}));

router.delete('/notes/:problemId', authenticateToken, wrap(async (req, res) => {
  if (!validId(req.params.problemId)) return res.status(400).json({ message: 'Invalid problem id' });
  await ProblemNote.deleteOne({ user: req.user._id, problem: req.params.problemId });
  res.json({ message: 'Note deleted' });
}));

// ---------- bookmarks ----------
router.put('/bookmarks/:problemId', authenticateToken, wrap(async (req, res) => {
  const problem = await loadProblem(req, res);
  if (!problem) return;
  await User.updateOne({ _id: req.user._id }, { $addToSet: { bookmarkedProblems: problem._id } });
  res.json({ bookmarked: true });
}));

router.delete('/bookmarks/:problemId', authenticateToken, wrap(async (req, res) => {
  const problem = await loadProblem(req, res);
  if (!problem) return;
  await User.updateOne({ _id: req.user._id }, { $pull: { bookmarkedProblems: problem._id } });
  res.json({ bookmarked: false });
}));

// ---------- per-user state ----------
router.get('/state/:problemId', authenticateToken, wrap(async (req, res) => {
  const problem = await loadProblem(req, res);
  if (!problem) return;
  const pid = String(problem._id);
  const [user, note] = await Promise.all([
    User.findById(req.user._id).select('bookmarkedProblems solvedProblems submissions.problem submissions.status submissions.date').lean(),
    ProblemNote.exists({ user: req.user._id, problem: problem._id })
  ]);
  const mine = (user?.submissions || []).filter((s) => String(s.problem) === pid);
  const solved =
    (user?.solvedProblems || []).some((p) => String(p) === pid) || mine.some((s) => s.status === 'accepted');
  const last = mine.reduce((m, s) => (s.date && (!m || new Date(s.date) > m) ? new Date(s.date) : m), null);
  res.json({
    bookmarked: (user?.bookmarkedProblems || []).some((p) => String(p) === pid),
    hasNote: !!note,
    solved,
    attempts: mine.length,
    lastSubmittedAt: last
  });
}));

// ---------- prev / next (public) ----------
router.get('/neighbors/:problemId', optionalAuth, wrap(async (req, res) => {
  if (!validId(req.params.problemId)) return res.status(400).json({ message: 'Invalid problem id' });
  const cur = await Problem.findById(req.params.problemId).select('serialNumber').lean();
  if (!cur) return res.status(404).json({ message: 'Problem not found' });
  if (typeof cur.serialNumber !== 'number') return res.json({ prev: null, next: null });
  const [prev, next] = await Promise.all([
    Problem.findOne({ isPublished: true, serialNumber: { $lt: cur.serialNumber } }).sort({ serialNumber: -1 }).select('_id title serialNumber').lean(),
    Problem.findOne({ isPublished: true, serialNumber: { $gt: cur.serialNumber } }).sort({ serialNumber: 1 }).select('_id title serialNumber').lean()
  ]);
  res.json({ prev: prev || null, next: next || null });
}));

export default router;
