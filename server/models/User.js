const mongoose = require('mongoose');
const s = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String },
  rollNo:   { type: String, unique: true, sparse: true },
  password: { type: String, required: true },
  role:     { type: String, enum: ['admin','student'], default: 'student' },
  lastActive: { type: Date, default: Date.now },
}, { timestamps: true });
module.exports = mongoose.model('User', s);
