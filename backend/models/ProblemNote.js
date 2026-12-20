import mongoose from 'mongoose';

const problemNoteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    content: { type: String, required: true, maxlength: 20000 }
  },
  { timestamps: true }
);

problemNoteSchema.index({ user: 1, problem: 1 }, { unique: true });
problemNoteSchema.index({ user: 1, updatedAt: -1 });

export default mongoose.models.ProblemNote || mongoose.model('ProblemNote', problemNoteSchema);
