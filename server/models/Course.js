const mongoose = require('mongoose');
const s = new mongoose.Schema({
  name:        { type: String, required: true },
  subject:     { type: String, required: true },
  description: { type: String, default: '' },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  enrolledRollNos: [String],
  audioFile:   { originalName: String, path: String, size: Number, uploadedAt: Date },
  transcript:  { type: String, default: '' },
  transcriptStatus: { type: String, enum:['none','processing','done','failed'], default:'none' },
}, { timestamps: true });
module.exports = mongoose.model('Course', s);
