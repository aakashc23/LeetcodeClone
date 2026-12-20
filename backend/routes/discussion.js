import express from 'express';
import mongoose from 'mongoose';
import Discussion from '../models/Discussion.js';
import Problem from '../models/Problem.js';
import { invalidateInsights } from '../services/insightService.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { notifyNewComment, notifyUpvote } from '../services/notify.js';

const router = express.Router();

const AUTHOR_FIELDS = 'username ratings.contestRating';

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Hot score: votes + engagement, decayed by age (HN-style gravity)
const hotScore = (score, commentCount, createdAt) => {
  const ageHours = Math.max(0, (Date.now() - new Date(createdAt).getTime()) / 36e5);
  return (score + 2 * commentCount + 1) / Math.pow(ageHours + 2, 1.4);
};

// GET popular tags (used for the category pills)
router.get('/tags', async (req, res) => {
  try {
    const tags = await Discussion.aggregate([
      { $unwind: '$tags' },
      { $match: { tags: { $ne: '' } } },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 30 },
      { $project: { _id: 0, tag: '$_id', count: 1 } }
    ]);
    res.json({ tags });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET all discussions with filters and sort
// Query: page, limit, tag, problem, q (search), sort = hot | new | top | comments
// (legacy: sortBy = recent | popular still works)
router.get('/', async (req, res) => {
  try {
    const { tag, sortBy = 'recent', problem, q } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limitInt = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const sort = req.query.sort || (sortBy === 'popular' ? 'top' : 'new');
    const query = {};

    if (tag) {
      query.tags = tag;
    }

    if (problem) {
      if (!mongoose.Types.ObjectId.isValid(problem)) {
        return res.status(400).json({ message: 'Invalid problem id' });
      }
      query.problem = problem;
    }

    if (q && String(q).trim()) {
      const rx = new RegExp(escapeRegex(String(q).trim().slice(0, 100)), 'i');
      query.$or = [{ title: rx }, { content: rx }, { tags: rx }];
    }

    const raw = await Discussion.find(query)
      .populate('author', AUTHOR_FIELDS)
      .populate('problem', 'title difficulty')
      .lean();

    let discussions = raw.map(d => {
      const commentCount = d.comments?.length || 0;
      const score = (d.upvotes?.length || 0) - (d.downvotes?.length || 0);
      const content = d.content || '';
      return {
        ...d,
        // keep `comments.length` working for older clients without shipping every comment body
        comments: (d.comments || []).map(c => ({ _id: c._id })),
        commentCount,
        score,
        excerpt: content.length > 320 ? content.slice(0, 320) : content,
        content: content.length > 2000 ? content.slice(0, 2000) : content,
        hotScore: hotScore(score, commentCount, d.createdAt)
      };
    });

    const ts = (d) => new Date(d.createdAt).getTime();
    const comparators = {
      hot: (a, b) => b.hotScore - a.hotScore || ts(b) - ts(a),
      new: (a, b) => ts(b) - ts(a),
      top: (a, b) => b.score - a.score || ts(b) - ts(a),
      comments: (a, b) => b.commentCount - a.commentCount || ts(b) - ts(a)
    };
    const cmp = comparators[sort] || comparators.new;
    discussions.sort((a, b) => (Number(!!b.isPinned) - Number(!!a.isPinned)) || cmp(a, b));

    const total = discussions.length;
    discussions = discussions.slice((page - 1) * limitInt, page * limitInt);

    res.json({
      discussions,
      totalPages: Math.ceil(total / limitInt),
      currentPage: page,
      total,
      sort
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET discussion by ID
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Discussion not found' });
    }
    const discussion = await Discussion.findById(req.params.id)
      .populate('author', AUTHOR_FIELDS)
      .populate('comments.author', AUTHOR_FIELDS)
      .populate('problem', 'title difficulty');

    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    res.json(discussion);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST create discussion
router.post('/', authenticateToken, async (req, res) => {
  try {
    // Whitelist client-controllable fields (no votes/comments/isPinned/isLocked injection)
    const body = {};
    for (const k of ['title', 'content', 'tags']) {
      if (req.body[k] !== undefined) body[k] = req.body[k];
    }
    body.problem = req.body.problem;
    if (req.user.role === 'admin') {
      for (const k of ['isPinned', 'isLocked']) if (req.body[k] !== undefined) body[k] = req.body[k];
    }
    if (body.problem !== undefined && body.problem !== null && body.problem !== '') {
      if (!mongoose.Types.ObjectId.isValid(body.problem) || !(await Problem.exists({ _id: body.problem }))) {
        return res.status(400).json({ message: 'Invalid problem' });
      }
    } else {
      delete body.problem;
    }
    const discussion = new Discussion({
      ...body,
      author: req.user._id
    });

    await discussion.save();
    await discussion.populate('author', AUTHOR_FIELDS);
    invalidateInsights();

    res.status(201).json(discussion);
  } catch (error) {
    if (error.name === 'ValidationError') return res.status(400).json({ message: error.message });
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST add comment
router.post('/:id/comments', authenticateToken, async (req, res) => {
  try {
    const discussion = await Discussion.findById(req.params.id);

    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    if (discussion.isLocked) {
      return res.status(403).json({ message: 'Discussion is locked' });
    }

    if (typeof req.body.content !== 'string' || !req.body.content.trim()) {
      return res.status(400).json({ message: 'Comment content is required' });
    }
    const comment = {
      content: req.body.content,
      author: req.user._id,
      createdAt: new Date()
    };

    discussion.comments.push(comment);
    await discussion.save();
    invalidateInsights();

    await discussion.populate('comments.author', AUTHOR_FIELDS);

    const created = discussion.comments[discussion.comments.length - 1];
    notifyNewComment({ discussion, comment: created, actor: req.user }); // fire-and-forget

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST vote on discussion
router.post('/:id/vote', authenticateToken, async (req, res) => {
  try {
    const { type } = req.body;
    const discussion = await Discussion.findById(req.params.id);

    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    const userId = req.user._id;
    
    // Check if user already voted this way
    const hasUpvoted = discussion.upvotes.some(id => id.equals(userId));
    const hasDownvoted = discussion.downvotes.some(id => id.equals(userId));

    // Remove any existing votes
    discussion.upvotes = discussion.upvotes.filter(id => !id.equals(userId));
    discussion.downvotes = discussion.downvotes.filter(id => !id.equals(userId));

    // If user clicks the same vote type, just remove it (toggle off)
    // If user clicks different vote type, add the new vote
    if (type === 'up' && !hasUpvoted) {
      discussion.upvotes.push(userId);
    } else if (type === 'down' && !hasDownvoted) {
      discussion.downvotes.push(userId);
    }

    await discussion.save();

    if (type === 'up' && !hasUpvoted) notifyUpvote({ discussion, actor: req.user }); // fire-and-forget

    res.json({
      upvotes: discussion.upvotes.length,
      downvotes: discussion.downvotes.length,
      userUpvoted: discussion.upvotes.some(id => id.equals(userId)),
      userDownvoted: discussion.downvotes.some(id => id.equals(userId))
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST vote on comment
router.post('/:id/comments/:commentId/vote', authenticateToken, async (req, res) => {
  try {
    const { type } = req.body;
    const discussion = await Discussion.findById(req.params.id);

    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    const comment = discussion.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const userId = req.user._id;
    
    // Check if user already voted this way
    const hasUpvoted = comment.upvotes.some(id => id.equals(userId));
    const hasDownvoted = comment.downvotes.some(id => id.equals(userId));

    // Remove any existing votes
    comment.upvotes = comment.upvotes.filter(id => !id.equals(userId));
    comment.downvotes = comment.downvotes.filter(id => !id.equals(userId));

    // If user clicks the same vote type, just remove it (toggle off)
    // If user clicks different vote type, add the new vote
    if (type === 'up' && !hasUpvoted) {
      comment.upvotes.push(userId);
    } else if (type === 'down' && !hasDownvoted) {
      comment.downvotes.push(userId);
    }

    await discussion.save();

    if (type === 'up' && !hasUpvoted) notifyUpvote({ discussion, comment, actor: req.user }); // fire-and-forget

    res.json({
      upvotes: comment.upvotes.length,
      downvotes: comment.downvotes.length,
      userUpvoted: comment.upvotes.some(id => id.equals(userId)),
      userDownvoted: comment.downvotes.some(id => id.equals(userId))
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE discussion (admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const discussion = await Discussion.findByIdAndDelete(req.params.id);

    if (!discussion) {
      return res.status(404).json({ message: 'Discussion not found' });
    }

    res.json({ message: 'Discussion deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;
