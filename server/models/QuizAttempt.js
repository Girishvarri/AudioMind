const mongoose = require('mongoose');
const s = new mongoose.Schema({
  courseId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  studentId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User',   required: true },
  rollNo:      { type: String },
  studentName: { type: String },
  answers:     [{ questionIndex: Number, selected: String, correct: String, isRight: Boolean }],
  score:       { type: Number, default: 0 },      // number correct
  totalQ:      { type: Number, default: 10 },
  percentage:  { type: Number, default: 0 },
  timeTaken:   { type: Number, default: 0 },       // seconds
  attemptNumber: { type: Number, default: 1 },
  completedAt: { type: Date, default: Date.now },
});
s.index({ courseId:1, studentId:1 });
module.exports = mongoose.model('QuizAttempt', s);
