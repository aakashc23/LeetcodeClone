import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

const MAX_MENTIONS = 5;
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

/**
 * Create (or aggregate) a notification. Never throws.
 * Returns the notification doc or null when skipped.
 */
export async function notify({ recipient, actor, type, discussion, commentId, problem, contest, message = '', link = '' }) {
  try {
    if (!recipient || !type) return null;
    if (actor && String(actor) === String(recipient)) return null;

    if (type !== 'system') {
      const r = await User.findById(recipient).select('preferences.notifications isBanned').lean();
      if (!r || r.preferences?.notifications === false) return null;
    }

    if (type === 'upvote') {
      const filter = { recipient, type: 'upvote', read: false, discussion: discussion || null, commentId: commentId || null };
      const existing = await Notification.findOne(filter).select('_id actor');
      if (existing) {
        // Same voter toggling again must not inflate the count
        const bumped = await Notification.findOneAndUpdate(
          { _id: existing._id, read: false, actors: { $ne: actor } },
          { $inc: { count: 1 }, $addToSet: { actors: actor }, $set: { actor, message: clip(message, 300), link } },
          { new: true }
        );
        return bumped || existing;
      }
      return await Notification.create({
        recipient, actor, type, discussion, commentId, message: clip(message, 300), link, actors: [actor]
      });
    }

    return await Notification.create({
      recipient, actor, type, discussion, commentId, problem, contest,
      message: clip(message, 300), link
    });
  } catch (err) {
    console.error('notify failed:', err.message);
    return null;
  }
}

const MENTION_RX = /(^|[^\w@])@([A-Za-z0-9_.-]{2,30})/g;

export function extractMentions(text) {
  const out = new Set();
  let m;
  const s = String(text || '');
  MENTION_RX.lastIndex = 0;
  while ((m = MENTION_RX.exec(s)) && out.size < 20) out.add(m[2].replace(/[.-]+$/, ''));
  return [...out];
}

/** Notify post author about a new comment + mentioned users. Fire-and-forget safe. */
export async function notifyNewComment({ discussion, comment, actor }) {
  try {
    const link = `/top/${discussion._id}#comment-${comment._id}`;
    const title = clip(discussion.title, 80);
    const handled = new Set([String(actor._id)]);

    const names = extractMentions(comment.content).slice(0, MAX_MENTIONS * 2);
    if (names.length) {
      const users = await User.find({ username: { $in: names } }).select('_id').limit(MAX_MENTIONS).lean();
      for (const u of users) {
        if (handled.has(String(u._id))) continue;
        handled.add(String(u._id));
        await notify({
          recipient: u._id, actor: actor._id, type: 'mention',
          discussion: discussion._id, commentId: comment._id,
          message: `${actor.username} mentioned you in "${title}"`, link
        });
      }
    }
    if (!handled.has(String(discussion.author))) {
      await notify({
        recipient: discussion.author, actor: actor._id, type: 'comment',
        discussion: discussion._id, commentId: comment._id,
        message: `${actor.username} commented on your post "${title}"`, link
      });
    }
  } catch (err) {
    console.error('notifyNewComment failed:', err.message);
  }
}

export async function notifyUpvote({ discussion, comment, actor }) {
  try {
    const target = comment || discussion;
    const link = comment ? `/top/${discussion._id}#comment-${comment._id}` : `/top/${discussion._id}`;
    const title = clip(discussion.title, 80);
    const what = comment ? `your comment on "${title}"` : `your post "${title}"`;
    await notify({
      recipient: target.author, actor: actor._id, type: 'upvote',
      discussion: discussion._id, commentId: comment?._id,
      message: `${actor.username} upvoted ${what}`, link
    });
  } catch (err) {
    console.error('notifyUpvote failed:', err.message);
  }
}

/** Message text for an aggregated upvote notification (used at read time). */
export function aggregateMessage(n, actorName) {
  if (n.type !== 'upvote' || !n.count || n.count <= 1) return n.message;
  if (/^\S+ and \d+ others? upvoted /.test(n.message)) return n.message;
  const rest = n.count - 1;
  const base = n.message.replace(/^\S+ upvoted /, '');
  return `${actorName || 'Someone'} and ${rest} other${rest === 1 ? '' : 's'} upvoted ${base}`;
}

export const isId = (v) => mongoose.Types.ObjectId.isValid(v);
