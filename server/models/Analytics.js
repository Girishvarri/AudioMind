const mongoose = require('mongoose');
// Every open of any content type creates ONE document here
const s = new mongoose.Schema({
  courseId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  studentId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User',   required: true },
  rollNo:      { type: String },
  studentName: { type: String },
  studentDbId: { type: String },
  type:        { type: String, enum:['summary','documentation','podcast','flashcards','quiz','checksheet'], required: true },
  sessionDuration: { type: Number, default: 0 }, // seconds spent
  openedAt:    { type: Date, default: Date.now },
});
s.index({ courseId:1, studentId:1, type:1 });
s.index({ openedAt: -1 });
module.exports = mongoose.model('Analytics', s);
