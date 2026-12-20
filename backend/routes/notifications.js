import express from 'express';
import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { authenticateToken } from '../middleware/auth.js';
import { aggregateMessage } from '../services/notify.js';

const router = express.Router();
router.use(authenticateToken);

const isId = (v) => mongoose.Types.ObjectId.isValid(v) && String(new mongoose.Types.ObjectId(v)) === String(v);

const shape = (n) => ({
  _id: n._id,
  type: n.type,
  message: aggregateMessage(n, n.actor?.username),
  link: n.link || '',
  read: !!n.read,
  count: n.count || 1,
  createdAt: n.createdAt,
  actor: n.actor ? { username: n.actor.username, avatar: n.actor.profile?.avatar || '' } : null
});

// GET /api/notifications?cursor=<iso>&limit=&unread=1
router.get('/', async (req, res) => {
  try {
    const limit = Math.min(30, Math.max(1, parseInt(req.query.limit) || 20));
    const query = { recipient: req.user._id };
    if (req.query.unread === '1' || req.query.unread === 'true') query.read = false;
    if (req.query.cursor) {
      const d = new Date(req.query.cursor);
      if (isNaN(d.getTime())) return res.status(400).json({ message: 'Invalid cursor' });
      query.createdAt = { $lt: d };
    }
    const [rows, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).limit(limit + 1)
        .populate('actor', 'username profile.avatar').lean(),
      Notification.countDocuments({ recipient: req.user._id, read: false })
    ]);
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    res.json({
      items: page.map(shape),
      unreadCount,
      nextCursor: hasMore ? page[page.length - 1].createdAt.toISOString() : null
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/unread-count', async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, read: false });
    res.json({ unreadCount });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/notifications/read { ids } | { all: true }
router.post('/read', async (req, res) => {
  try {
    const { ids, all } = req.body || {};
    const filter = { recipient: req.user._id, read: false };
    if (all === true) {
      // mark everything
    } else if (Array.isArray(ids)) {
      if (ids.length > 100 || !ids.every(isId)) return res.status(400).json({ message: 'Invalid ids' });
      filter._id = { $in: ids };
    } else {
      return res.status(400).json({ message: 'Provide ids or all: true' });
    }
    const r = await Notification.updateMany(filter, { $set: { read: true } });
    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, read: false });
    res.json({ updated: r.modifiedCount, unreadCount });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const r = await Notification.deleteOne({ _id: req.params.id, recipient: req.user._id });
    if (!r.deletedCount) return res.status(404).json({ message: 'Notification not found' });
    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, read: false });
    res.json({ message: 'Deleted', unreadCount });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
