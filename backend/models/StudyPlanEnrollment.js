import mongoose from 'mongoose';

const enrollmentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  slug: { type: String, required: true, trim: true, maxlength: 80 },
  startedAt: { type: Date, default: Date.now }
}, { timestamps: true });

enrollmentSchema.index({ user: 1, slug: 1 }, { unique: true });

export default mongoose.models.StudyPlanEnrollment || mongoose.model('StudyPlanEnrollment', enrollmentSchema);
