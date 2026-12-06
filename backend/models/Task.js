const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['bar', 'pie', 'line'], index: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], index: true },
    qtype: { type: String, index: true }, // max | min | count_above
    params: Object, // seed, labels, values, threshold
    question: String,
    groundTruth: String,
    imageFile: String, // file name inside /uploads
    imageSha: String,
    fingerprint: { type: String, unique: true }, // dedupe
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
