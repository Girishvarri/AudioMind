const fs      = require('fs');
const path    = require('path');
const bcrypt  = require('bcryptjs');
const Groq    = require('groq-sdk');
const User    = require('../models/User');
const Course  = require('../models/Course');
const GenContent = require('../models/GeneratedContent');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ── Courses ────────────────────────────────────────────────────────────────
exports.getCourses = async (req, res) => {
  try { res.json(await Course.find({ createdBy: req.user._id }).sort({ createdAt:-1 }).lean()); }
  catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createCourse = async (req, res) => {
  try {
    const c = await Course.create({ ...req.body, createdBy: req.user._id });
    res.json(c);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.updateCourse = async (req, res) => {
  try { res.json(await Course.findByIdAndUpdate(req.params.id, req.body, { new: true })); }
  catch (e) { res.status(500).json({ error: e.message }); }
};

exports.deleteCourse = async (req, res) => {
  try {
    const c = await Course.findById(req.params.id);
    if (c?.audioFile?.path) fs.unlink(c.audioFile.path, () => {});
    await Course.findByIdAndDelete(req.params.id);
    await GenContent.deleteMany({ courseId: req.params.id });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.uploadAudio = async (req, res) => {
  let fp = null;
  try {
    const c = await Course.findById(req.params.id);
    if (!c) return res.status(404).json({ error: 'Course not found' });
    if (!req.file) return res.status(400).json({ error: 'No file' });
    fp = req.file.path;
    if (c.audioFile?.path) fs.unlink(c.audioFile.path, () => {});
    await GenContent.deleteMany({ courseId: c._id });
    c.audioFile = { originalName: req.file.originalname, path: fp, size: req.file.size, uploadedAt: new Date() };
    c.transcriptStatus = 'processing';
    await c.save();
    // Transcribe
    const t = await groq.audio.transcriptions.create({
      file: fs.createReadStream(fp), model: 'whisper-large-v3', response_format: 'text'
    });
    c.transcript = t.toString().trim();
    c.transcriptStatus = 'done';
    await c.save();
    res.json({ success: true, wordCount: c.transcript.split(' ').length });
  } catch (e) {
    if (fp) { try { const c2=await Course.findById(req.params.id); if(c2){c2.transcriptStatus='failed';await c2.save();} } catch{} }
    res.status(500).json({ error: e.message });
  }
};

exports.enrollStudents = async (req, res) => {
  try {
    const c = await Course.findByIdAndUpdate(req.params.id, { enrolledRollNos: req.body.rollNos }, { new: true });
    res.json({ success: true, enrolled: c.enrolledRollNos.length });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ── Students ───────────────────────────────────────────────────────────────
exports.getStudents = async (req, res) => {
  try { res.json(await User.find({ role:'student' }).select('-password').sort({ createdAt:-1 }).lean()); }
  catch (e) { res.status(500).json({ error: e.message }); }
};

exports.createStudent = async (req, res) => {
  try {
    const { name, rollNo, password } = req.body;
    if (await User.findOne({ rollNo })) return res.status(400).json({ error: 'Roll number already exists' });
    const s = await User.create({ name, rollNo, password: await bcrypt.hash(password||rollNo, 10), role:'student' });
    res.json({ _id: s._id, name: s.name, rollNo: s.rollNo, createdAt: s.createdAt });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.deleteStudent = async (req, res) => {
  try { await User.findByIdAndDelete(req.params.id); res.json({ success: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
};
