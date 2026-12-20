import express from 'express';
import mongoose from 'mongoose';
import ProblemList from '../models/ProblemList.js';
import Problem from '../models/Problem.js';
import User from '../models/User.js';
import { authenticateToken } from '../middleware/auth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import { getSolvedSet, VISIBLE_PROBLEM_FILTER, PROBLEM_CARD_FIELDS } from '../services/studyPlans.js';

const router = express.Router();
const MAX_LISTS = 50;
const MAX_PROBLEMS = 500;
const isId = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);

function badId(res, what = 'id') { return res.status(400).json({ message: `Invalid ${what}` }); }

function cleanName(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, ' ');
  return s.length >= 1 && s.length <= 60 ? s : null;
}

/** Visible, published problems in the given order, annotated with `solved`. */
async function hydrate(ids, solved) {
  if (!ids.length) return [];
  const docs = await Problem.find({ _id: { $in: ids }, ...VISIBLE_PROBLEM_FILTER }).select(PROBLEM_CARD_FIELDS).lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  const out = [];
  for (const id of ids) {
    const d = byId.get(String(id));
    if (d) out.push({ ...d, solved: solved.has(String(d._id)) });
  }
  return out;
}

async function visibleCounts(idLists, solved) {
  const all = [...new Set(idLists.flat().map(String))];
  const ok = new Set((await Problem.find({ _id: { $in: all }, ...VISIBLE_PROBLEM_FILTER }).select('_id').lean()).map((d) => String(d._id)));
  return idLists.map((ids) => {
    const vis = ids.map(String).filter((i) => ok.has(i));
    return { count: vis.length, solvedCount: vis.filter((i) => solved.has(i)).length };
  });
}

// ---------- my lists
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [lists, me, solved] = await Promise.all([
      ProblemList.find({ owner: req.user._id }).sort({ updatedAt: -1 }).limit(MAX_LISTS).lean(),
      User.findById(req.user._id).select('bookmarkedProblems').lean(),
      getSolvedSet(req.user._id)
    ]);
    const favIds = (me?.bookmarkedProblems || []).map(String);
    const counts = await visibleCounts([...lists.map((l) => l.problems.map((p) => p.problem)), favIds], solved);
    res.json({
      lists: lists.map((l, i) => ({ _id: l._id, name: l.name, description: l.description, isPublic: l.isPublic, count: counts[i].count, solvedCount: counts[i].solvedCount, updatedAt: l.updatedAt, forkedFrom: l.forkedFrom || null })),
      favorites: counts[counts.length - 1],
      limit: MAX_LISTS
    });
  } catch (e) { console.error('lists GET /', e); res.status(500).json({ message: 'Server error' }); }
});

router.post('/', authenticateToken, async (req, res) => {
  try {
    const name = cleanName(req.body?.name);
    if (!name) return res.status(400).json({ message: 'Name is required (1-60 characters)' });
    const description = req.body?.description == null ? '' : String(req.body.description).trim();
    if (description.length > 500) return res.status(400).json({ message: 'Description must be 500 characters or fewer' });
    if ((await ProblemList.countDocuments({ owner: req.user._id })) >= MAX_LISTS) {
      return res.status(400).json({ message: `You can have at most ${MAX_LISTS} lists` });
    }
    const list = await ProblemList.create({ owner: req.user._id, name, description, isPublic: req.body?.isPublic === true });
    res.status(201).json({ _id: list._id, name: list.name, description: list.description, isPublic: list.isPublic, count: 0, solvedCount: 0, updatedAt: list.updatedAt });
  } catch (e) { console.error('lists POST /', e); res.status(500).json({ message: 'Server error' }); }
});

// ---------- favorites (User.bookmarkedProblems)
router.get('/favorites', authenticateToken, async (req, res) => {
  try {
    const [me, solved] = await Promise.all([User.findById(req.user._id).select('bookmarkedProblems').lean(), getSolvedSet(req.user._id)]);
    const ids = [...(me?.bookmarkedProblems || [])].reverse();
    const problems = await hydrate(ids, solved);
    res.json({ name: 'Favorites', count: problems.length, solvedCount: problems.filter((p) => p.solved).length, problems });
  } catch (e) { console.error('favorites GET', e); res.status(500).json({ message: 'Server error' }); }
});

router.put('/favorites/:problemId', authenticateToken, async (req, res) => {
  try {
    if (!isId(req.params.problemId)) return badId(res, 'problem id');
    if (!(await Problem.exists({ _id: req.params.problemId, ...VISIBLE_PROBLEM_FILTER }))) return res.status(404).json({ message: 'Problem not found' });
    await User.updateOne({ _id: req.user._id }, { $addToSet: { bookmarkedProblems: req.params.problemId } });
    res.json({ favorited: true });
  } catch (e) { console.error('favorites PUT', e); res.status(500).json({ message: 'Server error' }); }
});

router.delete('/favorites/:problemId', authenticateToken, async (req, res) => {
  try {
    if (!isId(req.params.problemId)) return badId(res, 'problem id');
    await User.updateOne({ _id: req.user._id }, { $pull: { bookmarkedProblems: req.params.problemId } });
    res.json({ favorited: false });
  } catch (e) { console.error('favorites DELETE', e); res.status(500).json({ message: 'Server error' }); }
});

router.get('/containing/:problemId', authenticateToken, async (req, res) => {
  try {
    if (!isId(req.params.problemId)) return badId(res, 'problem id');
    const pid = req.params.problemId;
    const [me, lists] = await Promise.all([
      User.findById(req.user._id).select('bookmarkedProblems').lean(),
      ProblemList.find({ owner: req.user._id }).sort({ updatedAt: -1 }).limit(MAX_LISTS).select('name problems.problem').lean()
    ]);
    res.json({
      favorited: (me?.bookmarkedProblems || []).some((b) => String(b) === pid),
      lists: lists.map((l) => ({ _id: l._id, name: l.name, contains: l.problems.some((p) => String(p.problem) === pid) })),
      canCreate: lists.length < MAX_LISTS
    });
  } catch (e) { console.error('containing', e); res.status(500).json({ message: 'Server error' }); }
});

// ---------- single list
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    if (!isId(req.params.id)) return badId(res);
    const list = await ProblemList.findById(req.params.id).populate('owner', 'username avatar').lean();
    const viewerId = req.user ? String(req.user._id) : null;
    const isOwner = !!(list && viewerId && String(list.owner?._id) === viewerId);
    if (!list || (!list.isPublic && !isOwner)) return res.status(404).json({ message: 'List not found' });
    const solved = await getSolvedSet(viewerId);
    const problems = await hydrate(list.problems.map((p) => p.problem), solved);
    res.json({
      _id: list._id, name: list.name, description: list.description, isPublic: list.isPublic,
      createdAt: list.createdAt, updatedAt: list.updatedAt, forkedFrom: list.forkedFrom || null,
      owner: { username: list.owner?.username || 'Unknown', avatar: list.owner?.avatar || null },
      isOwner, count: problems.length, solvedCount: problems.filter((p) => p.solved).length, problems
    });
  } catch (e) { console.error('lists GET /:id', e); res.status(500).json({ message: 'Server error' }); }
});

async function ownedList(req, res) {
  if (!isId(req.params.id)) { badId(res); return null; }
  const list = await ProblemList.findById(req.params.id);
  if (!list) { res.status(404).json({ message: 'List not found' }); return null; }
  if (String(list.owner) !== String(req.user._id)) {
    // don't reveal private lists of others
    res.status(list.isPublic ? 403 : 404).json({ message: list.isPublic ? 'Only the owner can modify this list' : 'List not found' });
    return null;
  }
  return list;
}

router.patch('/:id', authenticateToken, async (req, res) => {
  try {
    const list = await ownedList(req, res); if (!list) return;
    const { name, description, isPublic } = req.body || {};
    if (name !== undefined) {
      const n = cleanName(name);
      if (!n) return res.status(400).json({ message: 'Name must be 1-60 characters' });
      list.name = n;
    }
    if (description !== undefined) {
      const d = String(description ?? '').trim();
      if (d.length > 500) return res.status(400).json({ message: 'Description must be 500 characters or fewer' });
      list.description = d;
    }
    if (isPublic !== undefined) {
      if (typeof isPublic !== 'boolean') return res.status(400).json({ message: 'isPublic must be a boolean' });
      list.isPublic = isPublic;
    }
    await list.save();
    res.json({ _id: list._id, name: list.name, description: list.description, isPublic: list.isPublic, count: list.problems.length, updatedAt: list.updatedAt });
  } catch (e) { console.error('lists PATCH', e); res.status(500).json({ message: 'Server error' }); }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const list = await ownedList(req, res); if (!list) return;
    await list.deleteOne();
    res.json({ message: 'List deleted' });
  } catch (e) { console.error('lists DELETE', e); res.status(500).json({ message: 'Server error' }); }
});

router.post('/:id/problems', authenticateToken, async (req, res) => {
  try {
    const list = await ownedList(req, res); if (!list) return;
    const { problemId } = req.body || {};
    if (!isId(problemId)) return badId(res, 'problem id');
    if (!(await Problem.exists({ _id: problemId, ...VISIBLE_PROBLEM_FILTER }))) return res.status(404).json({ message: 'Problem not found' });
    if (list.problems.some((p) => String(p.problem) === problemId)) return res.json({ added: false, count: list.problems.length });
    if (list.problems.length >= MAX_PROBLEMS) return res.status(400).json({ message: `A list can hold at most ${MAX_PROBLEMS} problems` });
    // atomic + idempotent under concurrency
    const r = await ProblemList.updateOne(
      { _id: list._id, 'problems.problem': { $ne: problemId }, [`problems.${MAX_PROBLEMS - 1}`]: { $exists: false } },
      { $push: { problems: { problem: problemId, addedAt: new Date() } } }
    );
    const fresh = await ProblemList.findById(list._id).select('problems').lean();
    res.status(r.modifiedCount ? 201 : 200).json({ added: r.modifiedCount > 0, count: fresh?.problems.length ?? 0 });
  } catch (e) { console.error('lists add problem', e); res.status(500).json({ message: 'Server error' }); }
});

router.delete('/:id/problems/:problemId', authenticateToken, async (req, res) => {
  try {
    const list = await ownedList(req, res); if (!list) return;
    if (!isId(req.params.problemId)) return badId(res, 'problem id');
    await ProblemList.updateOne({ _id: list._id }, { $pull: { problems: { problem: req.params.problemId } } });
    res.json({ removed: true });
  } catch (e) { console.error('lists remove problem', e); res.status(500).json({ message: 'Server error' }); }
});

router.patch('/:id/order', authenticateToken, async (req, res) => {
  try {
    const list = await ownedList(req, res); if (!list) return;
    const ids = req.body?.problemIds;
    if (!Array.isArray(ids) || ids.length > MAX_PROBLEMS || !ids.every(isId)) return badId(res, 'problemIds');
    const byId = new Map(list.problems.map((p) => [String(p.problem), p]));
    const seen = new Set();
    const next = [];
    for (const id of ids) { if (byId.has(id) && !seen.has(id)) { seen.add(id); next.push(byId.get(id)); } }
    for (const p of list.problems) if (!seen.has(String(p.problem))) next.push(p); // unlisted (e.g. hidden) ones stay at the end
    list.problems = next;
    await list.save();
    res.json({ count: next.length });
  } catch (e) { console.error('lists order', e); res.status(500).json({ message: 'Server error' }); }
});

router.post('/:id/fork', authenticateToken, async (req, res) => {
  try {
    if (!isId(req.params.id)) return badId(res);
    const src = await ProblemList.findById(req.params.id).lean();
    const isOwner = src && String(src.owner) === String(req.user._id);
    if (!src || (!src.isPublic && !isOwner)) return res.status(404).json({ message: 'List not found' });
    if ((await ProblemList.countDocuments({ owner: req.user._id })) >= MAX_LISTS) return res.status(400).json({ message: `You can have at most ${MAX_LISTS} lists` });
    const ids = src.problems.map((p) => p.problem);
    const ok = new Set((await Problem.find({ _id: { $in: ids }, ...VISIBLE_PROBLEM_FILTER }).select('_id').lean()).map((d) => String(d._id)));
    const copy = await ProblemList.create({
      owner: req.user._id,
      name: (isOwner ? `${src.name} (copy)` : src.name).slice(0, 60),
      description: src.description,
      isPublic: false,
      problems: ids.filter((i) => ok.has(String(i))).map((problem) => ({ problem, addedAt: new Date() })),
      forkedFrom: src._id
    });
    res.status(201).json({ _id: copy._id, name: copy.name, count: copy.problems.length });
  } catch (e) { console.error('lists fork', e); res.status(500).json({ message: 'Server error' }); }
});

export default router;
