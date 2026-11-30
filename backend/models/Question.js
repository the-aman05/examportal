const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    options: {
      type: [String],
      validate: { validator: (v) => v.length >= 2 && v.length <= 6, message: 'A question needs 2–6 options' },
    },
    correctIndex: { type: Number, required: true, min: 0 },
    marks: { type: Number, default: 1, min: 0 },
    subject: { type: String, trim: true, default: 'General' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

questionSchema.pre('validate', function (next) {
  if (this.options && this.correctIndex >= this.options.length) {
    this.invalidate('correctIndex', 'correctIndex must point to one of the options');
  }
  next();
});

module.exports = mongoose.model('Question', questionSchema);
