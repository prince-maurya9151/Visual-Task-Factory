const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['bar', 'pie', 'line'], index: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], index: true },
    qtype: { type: String, index: true }, 
    params: Object, 
    question: String,
    groundTruth: String,
    imageData: { type: Buffer, select: false }, 
    imageSha: String,
    fingerprint: { type: String, unique: true },
    verified: Boolean,
    results: [
      {
        model: String,
        raw: String,
        answer: String,
        correct: Boolean,
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', TaskSchema);