const mongoose = require('mongoose');
const s = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  type:     { type: String, enum:['summary','documentation','podcast','flashcards','quiz','checksheet'], required: true },
  content:  { type: mongoose.Schema.Types.Mixed, required: true },
}, { timestamps: true });
s.index({ courseId:1, type:1 }, { unique: true });
module.exports = mongoose.model('GeneratedContent', s);
