import express from 'express';
import mongoose from 'mongoose';
import Report from '../models/Report.js';
import Discussion from '../models/Discussion.js';
import User from '../models/User.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { notify } from '../services/notify.js';

const router = express.Router();
const isId = (v) => typeof v === 'string' && mongoose.Types.ObjectId.isValid(v) && String(new mongoose.Types.ObjectId(v)) === v;
const REASONS = ['spam', 'abuse', 'off-topic', 'plagiarism', 'other'];
const RATE_LIMIT = 10; // reports per hour per user
const preview = (s, n = 200) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

// POST /api/reports
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { targetType, discussionId, commentId, username, reason } = req.body || {};
    const details = typeof req.body?.details === 'string' ? req.body.details.trim() : '';
    if (!['discussion', 'comment', 'user'].includes(targetType)) return res.status(400).json({ message: 'Invalid targetType' });
    if (!REASONS.includes(reason)) return res.status(400).json({ message: 'Invalid reason' });
    if (details.length > 500) return res.status(400).json({ message: 'Details must be 500 characters or fewer' });

    const since = new Date(Date.now() - 3600000);
    if (await Report.countDocuments({ reporter: req.user._id, createdAt: { $gte: since } }) >= RATE_LIMIT) {
      return res.status(429).json({ message: 'Too many reports. Please try again later.' });
    }

    const doc = { reporter: req.user._id, targetType, reason, details };
    const dupFilter = { reporter: req.user._id, targetType, status: 'open' };

    if (targetType === 'user') {
      if (typeof username !== 'string' || !username) return res.status(400).json({ message: 'username is required' });
      const t = await User.findOne({ username }).collation({ locale: 'en', strength: 2 }).select('_id').lean();
      if (!t) return res.status(404).json({ message: 'User not found' });
      if (String(t._id) === String(req.user._id)) return res.status(400).json({ message: "You can't report yourself" });
      doc.targetUser = t._id; dupFilter.targetUser = t._id;
    } else {
      if (!isId(discussionId)) return res.status(400).json({ message: 'Invalid discussionId' });
      const d = await Discussion.findById(discussionId).select('author comments._id comments.author').lean();
      if (!d) return res.status(404).json({ message: 'Discussion not found' });
      doc.discussion = d._id; dupFilter.discussion = d._id;
      if (targetType === 'discussion') {
        if (String(d.author) === String(req.user._id)) return res.status(400).json({ message: "You can't report your own content" });
        dupFilter.commentId = { $exists: false };
        doc.targetUser = d.author;
      } else {
        if (!isId(commentId)) return res.status(400).json({ message: 'Invalid commentId' });
        const c = (d.comments || []).find(x => String(x._id) === commentId);
        if (!c) return res.status(404).json({ message: 'Comment not found' });
        if (String(c.author) === String(req.user._id)) return res.status(400).json({ message: "You can't report your own content" });
        doc.commentId = c._id; dupFilter.commentId = c._id;
        doc.targetUser = c.author;
      }
    }

    if (await Report.exists(dupFilter)) {
      return res.status(409).json({ message: 'You have already reported this' });
    }
    const report = await Report.create(doc);
    res.status(201).json({ message: 'Report submitted. Thank you for helping keep the community safe.', _id: report._id });
  } catch (err) {
    console.error('report create error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/reports/stats (admin)
router.get('/stats', authenticateToken, requireAdmin, async (_req, res) => {
  try {
    res.json({ open: await Report.countDocuments({ status: 'open' }) });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/reports?status=open&page=&limit= (admin)
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const status = ['open', 'resolved', 'dismissed'].includes(req.query.status) ? req.query.status : 'open';
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const filter = { status };
    const [total, rows] = await Promise.all([
      Report.countDocuments(filter),
      Report.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
        .populate('reporter', 'username profile.avatar')
        .populate('targetUser', 'username profile.avatar')
        .populate('resolvedBy', 'username')
        .lean()
    ]);

    const dIds = [...new Set(rows.filter(r => r.discussion).map(r => String(r.discussion)))];
    const discs = dIds.length
      ? await Discussion.find({ _id: { $in: dIds } }).select('title content isLocked author comments').populate('author', 'username').lean()
      : [];
    const dMap = new Map(discs.map(d => [String(d._id), d]));
    // How many open reports each target has (for ordering context)
    const items = rows.map(r => {
      const d = r.discussion ? dMap.get(String(r.discussion)) : null;
      let content = null;
      if (r.targetType === 'discussion') {
        content = d ? { exists: true, title: d.title, preview: preview(d.content), author: d.author?.username || null, isLocked: !!d.isLocked } : { exists: false };
      } else if (r.targetType === 'comment') {
        const c = d?.comments?.find(x => String(x._id) === String(r.commentId));
        content = c ? { exists: true, title: d.title, preview: preview(c.content), author: null, isLocked: !!d.isLocked } : { exists: false };
      }
      return {
        _id: r._id, targetType: r.targetType, reason: r.reason, details: r.details, status: r.status,
        createdAt: r.createdAt, resolvedAt: r.resolvedAt, resolution: r.resolution,
        resolvedBy: r.resolvedBy?.username || null,
        reporter: r.reporter ? { username: r.reporter.username, avatar: r.reporter.profile?.avatar || '' } : null,
        targetUser: r.targetUser ? { username: r.targetUser.username, avatar: r.targetUser.profile?.avatar || '' } : null,
        discussionId: r.discussion || null, commentId: r.commentId || null,
        content,
        link: r.targetType === 'user' ? `/profile/${r.targetUser?.username || ''}`
          : `/top/${r.discussion}${r.commentId ? `#comment-${r.commentId}` : ''}`
      };
    });
    res.json({ items, total, page, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('report list error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/reports/:id (admin)
router.patch('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const { status, action = 'none' } = req.body || {};
    const resolution = typeof req.body?.resolution === 'string' ? req.body.resolution.trim().slice(0, 500) : '';
    if (!['resolved', 'dismissed'].includes(status)) return res.status(400).json({ message: 'status must be resolved or dismissed' });
    if (!['none', 'delete_content', 'lock_discussion'].includes(action)) return res.status(400).json({ message: 'Invalid action' });

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (report.status !== 'open') return res.status(409).json({ message: 'Report is already closed' });
    if (action !== 'none' && report.targetType === 'user') return res.status(400).json({ message: 'That action does not apply to user reports' });

    let actionNote = '';
    if (action === 'delete_content') {
      if (report.targetType === 'discussion') {
        const del = await Discussion.findByIdAndDelete(report.discussion);
        actionNote = del ? 'Content deleted.' : 'Content was already removed.';
      } else {
        const r = await Discussion.updateOne({ _id: report.discussion }, { $pull: { comments: { _id: report.commentId } } });
        actionNote = r.modifiedCount ? 'Comment deleted.' : 'Content was already removed.';
      }
    } else if (action === 'lock_discussion') {
      const r = await Discussion.updateOne({ _id: report.discussion }, { $set: { isLocked: true } });
      actionNote = r.matchedCount ? 'Discussion locked.' : 'Discussion no longer exists.';
    }

    const now = new Date();
    const finalResolution = resolution || actionNote;
    const targetFilter = { status: 'open', targetType: report.targetType };
    if (report.targetType === 'user') targetFilter.targetUser = report.targetUser;
    else { targetFilter.discussion = report.discussion; targetFilter.commentId = report.commentId ? report.commentId : { $exists: false }; }
    // For discussion-level actions that remove/lock the whole thread, close all reports on that thread.
    const sameTarget = await Report.find(targetFilter).select('_id reporter').lean();
    await Report.updateMany(
      { _id: { $in: sameTarget.map(r => r._id) } },
      { $set: { status, resolvedBy: req.user._id, resolution: finalResolution, resolvedAt: now } }
    );

    const msg = status === 'resolved'
      ? `Thanks for your report: we reviewed it and took action.${action === 'none' ? '' : ' ' + actionNote}`.trim()
      : 'Thanks for your report: we reviewed it and found no violation.';
    for (const r of sameTarget) {
      notify({ recipient: r.reporter, actor: req.user._id, type: 'report_resolved', message: msg, link: '' });
    }

    res.json({ message: 'Report updated', closed: sameTarget.length, action: actionNote });
  } catch (err) {
    console.error('report patch error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
