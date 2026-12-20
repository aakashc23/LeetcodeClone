import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Follow from '../models/Follow.js';
import Discussion from '../models/Discussion.js';
import Problem from '../models/Problem.js';
import Contest from '../models/Contest.js';
import { authenticateToken } from '../middleware/auth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import { notify } from '../services/notify.js';

const router = express.Router();

const FEED_DAYS = 60;
const MAX_FOLLOWING_IN_FEED = 500;
const ACCEPTED = ['Accepted', 'accepted'];

const findByUsername = (username, fields = 'username profile.avatar profile.bio') => {
  if (typeof username !== 'string' || !username || username.length > 60) return null;
  return User.findOne({ username }).collation({ locale: 'en', strength: 2 }).select(fields).lean();
};
const avatarOf = (u) => u?.profile?.avatar || '';
const actorOf = (u) => ({ username: u.username, avatar: avatarOf(u) });

// ---------- follow / unfollow ----------
router.post('/follow/:username', authenticateToken, async (req, res) => {
  try {
    const target = await findByUsername(req.params.username, 'username');
    if (!target) return res.status(404).json({ message: 'User not found' });
    if (String(target._id) === String(req.user._id)) {
      return res.status(400).json({ message: "You can't follow yourself" });
    }
    const r = await Follow.updateOne(
      { follower: req.user._id, following: target._id },
      { $setOnInsert: { follower: req.user._id, following: target._id } },
      { upsert: true }
    );
    if (r.upsertedCount) {
      notify({
        recipient: target._id, actor: req.user._id, type: 'follow',
        message: `${req.user.username} started following you`,
        link: `/profile/${req.user.username}`
      });
    }
    const followers = await Follow.countDocuments({ following: target._id });
    res.json({ following: true, followers });
  } catch (err) {
    if (err?.code === 11000) return res.json({ following: true });
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/follow/:username', authenticateToken, async (req, res) => {
  try {
    const target = await findByUsername(req.params.username, 'username');
    if (!target) return res.status(404).json({ message: 'User not found' });
    if (String(target._id) === String(req.user._id)) {
      return res.status(400).json({ message: "You can't unfollow yourself" });
    }
    await Follow.deleteOne({ follower: req.user._id, following: target._id });
    const followers = await Follow.countDocuments({ following: target._id });
    res.json({ following: false, followers });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// ---------- suggestions (declared before /:username routes) ----------
router.get('/suggestions', authenticateToken, async (req, res) => {
  try {
    const mine = await Follow.find({ follower: req.user._id }).select('following').limit(2000).lean();
    const exclude = [req.user._id, ...mine.map(f => f.following)];
    const users = await User.find({ _id: { $nin: exclude }, isBanned: { $ne: true }, role: { $ne: 'admin' } })
      .sort({ 'stats.problemsSolved.total': -1, 'ratings.contestRating': -1 })
      .limit(8)
      .select('username profile.avatar profile.bio stats.problemsSolved.total ratings.contestRating')
      .lean();
    res.json({
      users: users.map(u => ({
        username: u.username,
        avatar: avatarOf(u),
        bio: u.profile?.bio || '',
        problemsSolved: u.stats?.problemsSolved?.total || 0,
        rating: u.ratings?.contestRating || 1200,
        isFollowing: false
      }))
    });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// ---------- feed ----------
router.get('/feed', authenticateToken, async (req, res) => {
  try {
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit) || 20));
    const now = Date.now();
    const floor = new Date(now - FEED_DAYS * 86400000);
    let before = new Date(now + 1000);
    if (req.query.cursor) {
      before = new Date(req.query.cursor);
      if (isNaN(before.getTime())) return res.status(400).json({ message: 'Invalid cursor' });
    }
    const range = { $gte: floor, $lt: before };

    const rels = await Follow.find({ follower: req.user._id }).select('following').limit(MAX_FOLLOWING_IN_FEED).lean();
    if (!rels.length) return res.json({ items: [], nextCursor: null, followingCount: 0 });
    const ids = rels.map(r => r.following);
    const perSource = limit * 2 + 1;

    const [solveRows, gameRows, contestRows, discussions] = await Promise.all([
      // first accepted solve per (user, problem), only those inside the window
      User.aggregate([
        { $match: { _id: { $in: ids }, isBanned: { $ne: true } } },
        { $project: { username: 1, avatar: '$profile.avatar', submissions: { $filter: {
            input: { $ifNull: ['$submissions', []] }, as: 's',
            cond: { $in: ['$$s.status', ACCEPTED] } } } } },
        { $unwind: '$submissions' },
        { $group: { _id: { u: '$_id', p: '$submissions.problem' }, date: { $min: '$submissions.date' },
            username: { $first: '$username' }, avatar: { $first: '$avatar' } } },
        { $match: { date: range, '_id.p': { $ne: null } } },
        { $sort: { date: -1 } },
        { $limit: perSource }
      ]),
      User.aggregate([
        { $match: { _id: { $in: ids }, isBanned: { $ne: true } } },
        { $project: { username: 1, avatar: '$profile.avatar', g: { $filter: {
            input: { $ifNull: ['$gameHistory', []] }, as: 'g',
            cond: { $and: [{ $eq: ['$$g.result', 'win'] }, { $gte: ['$$g.date', floor] }, { $lt: ['$$g.date', before] }] } } } } },
        { $unwind: '$g' },
        { $sort: { 'g.date': -1 } },
        { $limit: perSource }
      ]),
      User.aggregate([
        { $match: { _id: { $in: ids }, isBanned: { $ne: true } } },
        { $project: { username: 1, avatar: '$profile.avatar', c: { $filter: {
            input: { $ifNull: ['$contestHistory', []] }, as: 'c',
            cond: { $and: [{ $gte: ['$$c.date', floor] }, { $lt: ['$$c.date', before] }] } } } } },
        { $unwind: '$c' },
        { $sort: { 'c.date': -1 } },
        { $limit: perSource }
      ]),
      Discussion.find({ author: { $in: ids }, createdAt: range })
        .sort({ createdAt: -1 }).limit(perSource)
        .select('title author createdAt tags').populate('author', 'username profile.avatar').lean()
    ]);

    const problemIds = new Set(), contestIds = new Set(), oppIds = new Set();
    solveRows.forEach(r => problemIds.add(String(r._id.p)));
    gameRows.forEach(r => { if (r.g.problem) problemIds.add(String(r.g.problem)); if (r.g.opponent) oppIds.add(String(r.g.opponent)); });
    contestRows.forEach(r => r.c.contest && contestIds.add(String(r.c.contest)));

    const [problems, contests, opps] = await Promise.all([
      problemIds.size ? Problem.find({ _id: { $in: [...problemIds] }, isPublished: true }).select('title difficulty').lean() : [],
      contestIds.size ? Contest.find({ _id: { $in: [...contestIds] } }).select('name').lean() : [],
      oppIds.size ? User.find({ _id: { $in: [...oppIds] } }).select('username').lean() : []
    ]);
    const pMap = new Map(problems.map(p => [String(p._id), p]));
    const cMap = new Map(contests.map(c => [String(c._id), c]));
    const oMap = new Map(opps.map(o => [String(o._id), o]));

    const items = [];
    for (const r of solveRows) {
      const p = pMap.get(String(r._id.p));
      if (!p) continue;
      items.push({
        type: 'solve', date: r.date, actor: { username: r.username, avatar: r.avatar || '' },
        problem: { _id: p._id, title: p.title, difficulty: p.difficulty }, link: `/problems/${p._id}`
      });
    }
    for (const d of discussions) {
      if (!d.author) continue;
      items.push({
        type: 'discussion', date: d.createdAt, actor: actorOf(d.author),
        discussion: { _id: d._id, title: d.title, tags: (d.tags || []).slice(0, 3) }, link: `/top/${d._id}`
      });
    }
    for (const r of contestRows) {
      const c = cMap.get(String(r.c.contest));
      items.push({
        type: 'contest', date: r.c.date, actor: { username: r.username, avatar: r.avatar || '' },
        contest: { _id: r.c.contest, name: c?.name || 'a contest' },
        rank: r.c.rank, ratingChange: r.c.ratingChange || 0, problemsSolved: r.c.problemsSolved || 0,
        link: '/contest/leaderboard'
      });
    }
    for (const r of gameRows) {
      const p = r.g.problem ? pMap.get(String(r.g.problem)) : null;
      items.push({
        type: 'battle', date: r.g.date, actor: { username: r.username, avatar: r.avatar || '' },
        opponent: oMap.get(String(r.g.opponent))?.username || null,
        ratingChange: r.g.ratingChange || 0, problem: p ? { _id: p._id, title: p.title } : null,
        link: `/profile/${r.username}`
      });
    }

    items.sort((a, b) => new Date(b.date) - new Date(a.date));
    const hasMore = items.length > limit;
    const page = items.slice(0, limit);
    res.json({
      items: page,
      nextCursor: hasMore ? new Date(page[page.length - 1].date).toISOString() : null,
      followingCount: ids.length
    });
  } catch (err) {
    console.error('feed error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ---------- per-user ----------
router.get('/:username/summary', optionalAuth, async (req, res) => {
  try {
    const u = await findByUsername(req.params.username, 'username');
    if (!u) return res.status(404).json({ message: 'User not found' });
    const me = req.user?._id;
    const [followers, following, rel, back] = await Promise.all([
      Follow.countDocuments({ following: u._id }),
      Follow.countDocuments({ follower: u._id }),
      me ? Follow.exists({ follower: me, following: u._id }) : null,
      me ? Follow.exists({ follower: u._id, following: me }) : null
    ]);
    res.json({ followers, following, isFollowing: !!rel, followsYou: !!back });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

const listHandler = (dir) => async (req, res) => {
  try {
    const u = await findByUsername(req.params.username, 'username');
    if (!u) return res.status(404).json({ message: 'User not found' });
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const [mine, other] = dir === 'followers' ? ['following', 'follower'] : ['follower', 'following'];
    const filter = { [mine]: u._id };
    const [total, rows] = await Promise.all([
      Follow.countDocuments(filter),
      Follow.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)
        .populate(other, 'username profile.avatar profile.bio').lean()
    ]);
    const users = rows.map(r => r[other]).filter(Boolean);
    let followingSet = new Set();
    if (req.user && users.length) {
      const f = await Follow.find({ follower: req.user._id, following: { $in: users.map(x => x._id) } }).select('following').lean();
      followingSet = new Set(f.map(x => String(x.following)));
    }
    res.json({
      users: users.map(x => ({
        username: x.username, avatar: avatarOf(x), bio: x.profile?.bio || '',
        isFollowing: followingSet.has(String(x._id)),
        isMe: !!req.user && String(req.user._id) === String(x._id)
      })),
      total, page, hasMore: page * limit < total
    });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
};
router.get('/:username/followers', optionalAuth, listHandler('followers'));
router.get('/:username/following', optionalAuth, listHandler('following'));

export default router;
