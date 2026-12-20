import mongoose from 'mongoose';

const problemListSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 1, maxlength: 60 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  isPublic: { type: Boolean, default: false },
  problems: [{
    _id: false,
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    addedAt: { type: Date, default: Date.now }
  }],
  forkedFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'ProblemList', default: null }
}, { timestamps: true });

problemListSchema.index({ owner: 1, updatedAt: -1 });

export default mongoose.models.ProblemList || mongoose.model('ProblemList', problemListSchema);
