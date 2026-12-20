import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: {
    type: String,
    enum: ['comment', 'mention', 'upvote', 'follow', 'contest', 'report_resolved', 'system'],
    required: true
  },
  discussion: { type: mongoose.Schema.Types.ObjectId, ref: 'Discussion' },
  commentId: { type: mongoose.Schema.Types.ObjectId },
  problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem' },
  contest: { type: mongoose.Schema.Types.ObjectId, ref: 'Contest' },
  message: { type: String, maxlength: 300, default: '' },
  link: { type: String, maxlength: 300, default: '' },
  actors: { type: [{ type: mongoose.Schema.Types.ObjectId }], select: false, default: undefined },
  count: { type: Number, default: 1 },
  read: { type: Boolean, default: false }
}, { timestamps: true });

notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, createdAt: -1 });
// Expire after ~120 days
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 120 * 24 * 3600 });

export default mongoose.model('Notification', notificationSchema);
