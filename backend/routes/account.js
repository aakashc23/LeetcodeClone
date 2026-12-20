import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import User from '../models/User.js';
import Problem from '../models/Problem.js';
import Discussion from '../models/Discussion.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticateToken);

const LANGS = ['cpp', 'java', 'python', 'c'];
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
const USERNAME_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isStr = (v) => typeof v === 'string';

// Collections owned by other features: [collection, [fields that reference the user]]
const RELATED = [
  ['problemnotes', ['user']],
  ['problemlists', ['owner']],
  ['reviewitems', ['user']],
  ['studyplanenrollments', ['user']],
  ['follows', ['follower', 'following']],
  ['notifications', ['recipient', 'actor']],
  ['reports', ['reporter']],
];

const relatedFilter = (fields, id) => (fields.length === 1 ? { [fields[0]]: id } : { $or: fields.map((f) => ({ [f]: id })) });

async function collectionExists(name) {
  const cols = await mongoose.connection.db.listCollections({ name }, { nameOnly: true }).toArray();
  return cols.length > 0;
}

const settingsView = (u) => ({
  username: u.username,
  email: u.email,
  hasPassword: !!u.password,
  isGoogle: !!u.googleId,
  profile: u.profile || {},
  preferences: {
    preferredLanguage: u.preferences?.preferredLanguage ?? 'cpp',
    editorFontSize: u.preferences?.editorFontSize ?? 14,
    darkMode: u.preferences?.darkMode ?? true,
    notifications: u.preferences?.notifications ?? true,
  },
  usernameChangedAt: u.usernameChangedAt || null,
  nextUsernameChangeAt: u.usernameChangedAt ? new Date(new Date(u.usernameChangedAt).getTime() + USERNAME_COOLDOWN_MS) : null,
  createdAt: u.createdAt,
});

router.get('/', async (req, res) => {
  try {
    const u = await User.findById(req.user._id)
      .select('username email password googleId profile preferences createdAt usernameChangedAt')
      .lean();
    if (!u) return res.status(404).json({ message: 'User not found' });
    res.json(settingsView(u));
  } catch (e) {
    console.error('account GET error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/preferences', async (req, res) => {
  try {
    const b = req.body || {};
    const set = {};
    if (b.preferredLanguage !== undefined) {
      if (!isStr(b.preferredLanguage) || !LANGS.includes(b.preferredLanguage)) {
        return res.status(400).json({ message: `preferredLanguage must be one of ${LANGS.join(', ')}` });
      }
      set['preferences.preferredLanguage'] = b.preferredLanguage;
    }
    if (b.editorFontSize !== undefined) {
      const n = b.editorFontSize;
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 10 || n > 24) {
        return res.status(400).json({ message: 'editorFontSize must be an integer between 10 and 24' });
      }
      set['preferences.editorFontSize'] = n;
    }
    for (const k of ['darkMode', 'notifications']) {
      if (b[k] !== undefined) {
        if (typeof b[k] !== 'boolean') return res.status(400).json({ message: `${k} must be a boolean` });
        set[`preferences.${k}`] = b[k];
      }
    }
    if (!Object.keys(set).length) return res.status(400).json({ message: 'No valid preferences supplied' });
    const u = await User.findByIdAndUpdate(req.user._id, { $set: set }, { new: true }).select('preferences').lean();
    res.json({ message: 'Preferences saved', preferences: settingsView({ preferences: u.preferences }).preferences });
  } catch (e) {
    console.error('account preferences error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!isStr(newPassword) || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    if (newPassword.length > 128) return res.status(400).json({ message: 'New password is too long' });
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.password) {
      if (!isStr(currentPassword) || !currentPassword) {
        return res.status(400).json({ message: 'Current password is required' });
      }
      if (!(await bcrypt.compare(currentPassword, user.password))) {
        return res.status(401).json({ message: 'Current password is incorrect' });
      }
      if (await bcrypt.compare(newPassword, user.password)) {
        return res.status(400).json({ message: 'New password must be different from the current one' });
      }
    }
    user.password = newPassword; // hashed by pre-save hook
    await user.save();
    res.json({ message: user.googleId && !currentPassword ? 'Password set' : 'Password updated' });
  } catch (e) {
    console.error('account password error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/username', async (req, res) => {
  try {
    const raw = req.body?.username;
    if (!isStr(raw)) return res.status(400).json({ message: 'Username is required' });
    const username = raw.trim();
    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({ message: 'Username must be 3-20 characters: letters, numbers and underscores only' });
    }
    const me = await User.findById(req.user._id).select('username usernameChangedAt').lean();
    if (!me) return res.status(404).json({ message: 'User not found' });
    if (me.username === username) return res.status(400).json({ message: 'That is already your username' });
    if (me.usernameChangedAt) {
      const next = new Date(me.usernameChangedAt).getTime() + USERNAME_COOLDOWN_MS;
      if (Date.now() < next) {
        return res.status(429).json({
          message: `You can change your username again on ${new Date(next).toISOString().slice(0, 10)}`,
          nextUsernameChangeAt: new Date(next),
        });
      }
    }
    const taken = await User.findOne({
      username: new RegExp(`^${escapeRe(username)}$`, 'i'),
      _id: { $ne: req.user._id },
    }).select('_id').lean();
    if (taken) return res.status(409).json({ message: 'That username is already taken' });
    try {
      await User.updateOne(
        { _id: req.user._id },
        { $set: { username, usernameChangedAt: new Date() } },
        { strict: false }
      );
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ message: 'That username is already taken' });
      throw e;
    }
    // Keep a default letter avatar in sync with the new name
    await User.updateOne(
      { _id: req.user._id, 'profile.avatar': { $regex: /^default:/ } },
      { $set: { 'profile.avatar': `default:${username.charAt(0).toUpperCase()}` } }
    );
    res.json({ message: 'Username updated', username });
  } catch (e) {
    console.error('account username error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/export', async (req, res) => {
  try {
    const id = req.user._id;
    const user = await User.findById(id).select('-password -googleId').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const [discussions, commented] = await Promise.all([
      Discussion.find({ author: id }).lean(),
      Discussion.find({ 'comments.author': id }).select('title comments').lean(),
    ]);
    const comments = [];
    for (const d of commented) {
      for (const c of d.comments || []) {
        if (String(c.author) === String(id)) {
          comments.push({ discussionId: d._id, discussionTitle: d.title, commentId: c._id, content: c.content, createdAt: c.createdAt });
        }
      }
    }
    const related = {};
    await Promise.all(
      RELATED.map(async ([name, fields]) => {
        try {
          related[name] = (await collectionExists(name))
            ? await mongoose.connection.collection(name).find(relatedFilter(fields, id)).limit(20000).toArray()
            : [];
        } catch {
          related[name] = [];
        }
      })
    );
    const payload = { exportedAt: new Date().toISOString(), user, discussions, comments, ...related };
    const safeName = String(user.username).replace(/[^a-zA-Z0-9_-]/g, '_');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="codethrone-${safeName}-export.json"`);
    res.send(JSON.stringify(payload, null, 2));
  } catch (e) {
    console.error('account export error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/', async (req, res) => {
  try {
    const { password, confirmUsername } = req.body || {};
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.password) {
      if (!isStr(password) || !password) return res.status(400).json({ message: 'Password is required' });
      if (!(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: 'Incorrect password' });
      }
    } else if (confirmUsername !== user.username) {
      return res.status(400).json({ message: 'Type your username to confirm' });
    }

    if (user.role === 'admin') {
      const otherAdmins = await User.countDocuments({ role: 'admin', _id: { $ne: user._id } });
      if (otherAdmins === 0) return res.status(400).json({ message: 'You are the last admin and cannot delete your account' });
    }

    const id = user._id;
    await Discussion.deleteMany({ author: id });
    await Discussion.updateMany({ 'comments.author': id }, { $pull: { comments: { author: id } } });
    await Discussion.updateMany({ upvotes: id }, { $pull: { upvotes: id } });
    await Discussion.updateMany({ downvotes: id }, { $pull: { downvotes: id } });
    await Discussion.updateMany(
      { $or: [{ 'comments.upvotes': id }, { 'comments.downvotes': id }] },
      { $pull: { 'comments.$[].upvotes': id, 'comments.$[].downvotes': id } }
    );
    await Problem.updateMany({ solvedBy: id }, { $pull: { solvedBy: id } });
    for (const [name, fields] of RELATED) {
      try {
        if (await collectionExists(name)) {
          await mongoose.connection.collection(name).deleteMany(relatedFilter(fields, id));
        }
      } catch (e) {
        console.error(`account delete: cleanup of ${name} failed`, e.message);
      }
    }
    // Anonymise instead of removing the document: past games, contests, chats and leaderboards
    // reference this _id, and a dangling reference would break those pages for other people.
    // Everything personal is wiped; the record can never sign in or be listed again.
    const tag = crypto.randomBytes(4).toString('hex');
    await User.collection.updateOne({ _id: id }, {
      $set: {
        username: `deleted_${tag}`,
        email: `deleted-${id}@deleted.invalid`,
        password: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10),
        profile: {},
        bookmarkedProblems: [], solvedProblems: [], submissions: [], recentActivities: [], solvedPOTD: [],
        badges: [], topicProgress: [], coins: 0,
        isDeleted: true, deletedAt: new Date(), isBanned: true, role: 'user',
      },
      $unset: { googleId: '' },
    });
    res.json({ message: 'Your account and data have been permanently deleted' });
  } catch (e) {
    console.error('account delete error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
