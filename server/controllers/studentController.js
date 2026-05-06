const Course = require('../models/Course');
const Analytics = require('../models/Analytics');
const QuizAttempt = require('../models/QuizAttempt');

exports.getMyCourses = async (req, res) => {
  try {
    const courses = await Course.find({ enrolledRollNos: req.user.rollNo }).lean();
    res.json(courses);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getCourse = async (req, res) => {
  try {
    const c = await Course.findById(req.params.id).lean();
    if (!c) return res.status(404).json({ error:'Not found' });
    if (!c.enrolledRollNos.includes(req.user.rollNo))
      return res.status(403).json({ error:'Not enrolled' });
    res.json(c);
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getMyAnalytics = async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const agg = await Analytics.aggregate([
      { $match: { courseId: require('mongoose').Types.ObjectId.createFromHexString(courseId), studentId: req.user._id } },
      { $group: { _id:'$type', count:{$sum:1}, times:{$push:'$openedAt'} } }
    ]);
    const map = {};
    agg.forEach(a => map[a._id] = { count:a.count, times:a.times.sort((a,b)=>new Date(b)-new Date(a)) });

    const quizAttempts = await QuizAttempt.find({ courseId, studentId:req.user._id }).sort({ completedAt:-1 }).lean();
    res.json({ contentStats: map, quizAttempts });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
