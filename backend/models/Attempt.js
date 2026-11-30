const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    selected: { type: Number, default: null }, // null = unanswered
    isCorrect: { type: Boolean, default: false },
    marksAwarded: { type: Number, default: 0 },
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    questionOrder: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }], // randomised per student
    answers: [answerSchema],
    status: { type: String, enum: ['in-progress', 'submitted'], default: 'in-progress' },
    score: { type: Number, default: 0 },
    totalMarks: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    startedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date },
    autoSubmitted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// one attempt per student per exam
attemptSchema.index({ exam: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Attempt', attemptSchema);
