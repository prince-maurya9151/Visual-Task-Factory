const mongoose = require('mongoose');


const RunSchema = new mongoose.Schema(
  {
    requested: Number,
    generated: Number,
    rejected: Number,
    duplicates: Number,
    rejectReasons: Object,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Run', RunSchema);
