import mongoose from 'mongoose';

const reviewItemSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
  stage: { type: Number, min: 0, max: 6, default: 0 },
  dueAt: { type: Date, required: true },
  lastReviewedAt: { type: Date, default: null },
  lastRating: { type: String, enum: ['again', 'hard', 'good', 'easy', null], default: null },
  reviewCount: { type: Number, default: 0 },
  lapses: { type: Number, default: 0 },
  suspended: { type: Boolean, default: false }
}, { timestamps: true });

reviewItemSchema.index({ user: 1, problem: 1 }, { unique: true });
reviewItemSchema.index({ user: 1, dueAt: 1 });

export default mongoose.models.ReviewItem || mongoose.model('ReviewItem', reviewItemSchema);
