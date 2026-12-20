import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['discussion', 'comment', 'user'], required: true },
  discussion: { type: mongoose.Schema.Types.ObjectId, ref: 'Discussion' },
  commentId: { type: mongoose.Schema.Types.ObjectId },
  targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reason: { type: String, enum: ['spam', 'abuse', 'off-topic', 'plagiarism', 'other'], required: true },
  details: { type: String, maxlength: 500, default: '' },
  status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolution: { type: String, maxlength: 500, default: '' },
  resolvedAt: Date
}, { timestamps: true });

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporter: 1, status: 1, createdAt: -1 });
reportSchema.index({ discussion: 1, commentId: 1, status: 1 });

export default mongoose.model('Report', reportSchema);
