const mongoose   = require('mongoose');
const Analytics  = require('../models/Analytics');
const QuizAttempt= require('../models/QuizAttempt');
const Course     = require('../models/Course');
const User       = require('../models/User');

const OID = id => mongoose.Types.ObjectId.createFromHexString(id.toString());
const TYPES = ['summary','documentation','podcast','flashcards','quiz','checksheet'];

// ── DASHBOARD ──────────────────────────────────────────────────────────────
exports.getDashboard = async (req, res) => {
  try {
    const now  = new Date();
    const week = new Date(now - 7*24*60*60*1000);

    const [totalStudents, totalCourses, activeStudents] = await Promise.all([
      User.countDocuments({ role:'student' }),
      Course.countDocuments({ createdBy: req.user._id }),
      User.countDocuments({ role:'student', lastActive: { $gte: week } }),
    ]);

    // Global type totals
    const courses = await Course.find({ createdBy: req.user._id }).select('_id').lean();
    const cids = courses.map(c => c._id);
    const typeAgg = await Analytics.aggregate([
      { $match: { courseId: { $in: cids } } },
      { $group: { _id: '$type', total: { $sum:1 }, unique: { $addToSet:'$studentId' } } }
    ]);
    const typeStats = {};
    TYPES.forEach(t => typeStats[t] = { total:0, unique:0 });
    typeAgg.forEach(a => typeStats[a._id] = { total: a.total, unique: a.unique.length });

    // Daily activity last 7 days
    const dailyAgg = await Analytics.aggregate([
      { $match: { courseId: { $in: cids }, openedAt: { $gte: week } } },
      { $group: { _id: { $dateToString:{ format:'%Y-%m-%d', date:'$openedAt' } }, count:{ $sum:1 }, unique:{ $addToSet:'$studentId' } } },
      { $sort: { _id: 1 } }
    ]);

    const totalOpens = Object.values(typeStats).reduce((s,v)=>s+v.total,0);
    const avgTimePerUser = totalStudents > 0 ? Math.round(totalOpens * 38 / totalStudents) : 0; // estimate

    res.json({ totalStudents, totalCourses, activeStudents, typeStats, dailyAgg, totalOpens, avgTimePerUser });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ── STUDENT ENGAGEMENT ─────────────────────────────────────────────────────
exports.getStudentEngagement = async (req, res) => {
  try {
    const { courseId } = req.query;
    const courses = await Course.find({ createdBy: req.user._id }).select('_id').lean();
    const cids = courseId ? [OID(courseId)] : courses.map(c => c._id);

    const typeAgg = await Analytics.aggregate([
      { $match: { courseId: { $in: cids } } },
      { $group: { _id: '$type', total:{$sum:1}, unique:{$addToSet:'$studentId'} } }
    ]);
    const typeStats = {};
    TYPES.forEach(t => typeStats[t] = { total:0, unique:0, pct:0 });
    const totalUniq = new Set();
    const tempUniq = {};
    typeAgg.forEach(a => { tempUniq[a._id] = a.unique; a.unique.forEach(u=>totalUniq.add(u.toString())); });
    const uniqTotal = totalUniq.size || 1;
    typeAgg.forEach(a => {
      typeStats[a._id] = { total: a.total, unique: a.unique.length, pct: Math.round(a.unique.length/uniqTotal*100*100)/100 };
    });

    // Weekly streak buckets (simulate from analytics)
    const week1 = new Date(Date.now()-7*86400000);
    const week2 = new Date(Date.now()-14*86400000);
    const week3 = new Date(Date.now()-21*86400000);
    const week4 = new Date(Date.now()-28*86400000);
    const [w1, w2, w3, w4] = await Promise.all([
      Analytics.distinct('studentId', { courseId:{$in:cids}, openedAt:{$gte:week1} }),
      Analytics.distinct('studentId', { courseId:{$in:cids}, openedAt:{$gte:week2,$lt:week1} }),
      Analytics.distinct('studentId', { courseId:{$in:cids}, openedAt:{$gte:week3,$lt:week2} }),
      Analytics.distinct('studentId', { courseId:{$in:cids}, openedAt:{$gte:week4,$lt:week3} }),
    ]);

    // Session metrics
    const totalSessions = await Analytics.countDocuments({ courseId:{$in:cids} });
    const totalStudents = await User.countDocuments({ role:'student' });
    const avgSessions = totalStudents > 0 ? (totalSessions/totalStudents).toFixed(2) : 0;

    res.json({ typeStats, weeklyStreak:{ w1:w1.length, w2:w2.length, w3:w3.length, w4:w4.length }, avgSessions, totalStudents });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ── LEARNING BEHAVIOR ──────────────────────────────────────────────────────
exports.getLearningBehavior = async (req, res) => {
  try {
    const courses = await Course.find({ createdBy: req.user._id }).select('_id').lean();
    const cids = courses.map(c=>c._id);

    // Learn = summary,documentation,podcast | Revise = flashcards,checksheet | Practice = quiz
    const typeAgg = await Analytics.aggregate([
      { $match: { courseId:{$in:cids} } },
      { $group: { _id:'$type', total:{$sum:1} } }
    ]);
    const tm = {}; typeAgg.forEach(a=>tm[a._id]=a.total);
    const learn    = (tm.summary||0)+(tm.documentation||0)+(tm.podcast||0);
    const revise   = (tm.flashcards||0)+(tm.checksheet||0);
    const practice = (tm.quiz||0);
    const total    = learn+revise+practice||1;

    // Study time distribution (buckets)
    const studyTime = await Analytics.aggregate([
      { $match: { courseId:{$in:cids} } },
      { $group: { _id:'$studentId', totalSec:{$sum:'$sessionDuration'} } },
      { $project: { hrs: { $divide:['$totalSec',3600] } } },
      { $bucket: { groupBy:'$hrs', boundaries:[0,2,5,10,10000], default:'10+', output:{count:{$sum:1}} } }
    ]);

    // Total institution hours
    const totalSecAgg = await Analytics.aggregate([
      { $match: { courseId:{$in:cids} } },
      { $group: { _id:null, total:{$sum:'$sessionDuration'} } }
    ]);
    const totalHrs = totalSecAgg[0] ? Math.round(totalSecAgg[0].total/3600*10)/10 : 0;

    res.json({ learn, revise, practice, total, typeMap:tm, studyTime, totalHrs });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ── CONTENT UTILIZATION ────────────────────────────────────────────────────
exports.getContentUtilization = async (req, res) => {
  try {
    const courses = await Course.find({ createdBy: req.user._id }).lean();
    const cids = courses.map(c=>c._id);
    const totalStudents = await User.countDocuments({ role:'student' });

    // Per course usage
    const courseUsage = await Analytics.aggregate([
      { $match: { courseId:{$in:cids} } },
      { $group: { _id:{ courseId:'$courseId', type:'$type' }, unique:{$addToSet:'$studentId'} } }
    ]);
    const usageMap = {};
    courseUsage.forEach(u => {
      const cid = u._id.courseId.toString();
      if (!usageMap[cid]) usageMap[cid]={};
      usageMap[cid][u._id.type] = u.unique.length;
    });

    const courseData = courses.map(c => ({
      _id: c._id, name: c.name, subject: c.subject,
      enrolled: c.enrolledRollNos?.length||0,
      usage: TYPES.reduce((acc,t) => {
        const enrolled = Math.max(c.enrolledRollNos?.length||1,1);
        acc[t] = { count: usageMap[c._id?.toString()]?.[t]||0, pct: Math.round((usageMap[c._id?.toString()]?.[t]||0)/enrolled*100) };
        return acc;
      }, {})
    }));

    res.json({ courseData, totalStudents });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ── ASSESSMENT PERFORMANCE ────────────────────────────────────────────────
exports.getAssessmentPerformance = async (req, res) => {
  try {
    const courses = await Course.find({ createdBy: req.user._id }).lean();
    const cids = courses.map(c=>c._id);
    const totalStudents = await User.countDocuments({ role:'student' });

    const [allAttempts, uniqueStudents] = await Promise.all([
      QuizAttempt.countDocuments({ courseId:{$in:cids} }),
      QuizAttempt.distinct('studentId', { courseId:{$in:cids} }),
    ]);

    // Score distribution
    const scoreBuckets = await QuizAttempt.aggregate([
      { $match: { courseId:{$in:cids} } },
      { $bucket: { groupBy:'$percentage', boundaries:[0,40,60,80,101], default:'other', output:{count:{$sum:1}} } }
    ]);

    // Avg score
    const avgAgg = await QuizAttempt.aggregate([
      { $match: { courseId:{$in:cids} } },
      { $group: { _id:null, avg:{$avg:'$percentage'}, total:{$sum:1} } }
    ]);
    const avgScore = avgAgg[0] ? Math.round(avgAgg[0].avg) : 0;

    // Per course stats
    const courseStats = await QuizAttempt.aggregate([
      { $match: { courseId:{$in:cids} } },
      { $group: {
          _id: '$courseId',
          attempts:{$sum:1},
          uniqueStudents:{$addToSet:'$studentId'},
          avgPct:{$avg:'$percentage'},
          maxPct:{$max:'$percentage'},
          passCount:{$sum:{$cond:[{$gte:['$percentage',60]},1,0]}}
        }
      }
    ]);
    const statsMap = {};
    courseStats.forEach(s => {
      statsMap[s._id.toString()] = {
        attempts: s.attempts,
        unique: s.uniqueStudents.length,
        avg: Math.round(s.avgPct),
        max: Math.round(s.maxPct),
        passRate: Math.round(s.passCount/s.attempts*100)
      };
    });

    const courseData = courses.map(c=>({ ...c, stats: statsMap[c._id.toString()]||{ attempts:0,unique:0,avg:0,max:0,passRate:0 } }));

    res.json({ allAttempts, uniqueStudents: uniqueStudents.length, totalStudents, avgScore,
      participation: totalStudents>0?Math.round(uniqueStudents.length/totalStudents*100):0,
      scoreBuckets, courseData });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ── AT-RISK STUDENTS ───────────────────────────────────────────────────────
exports.getAtRiskStudents = async (req, res) => {
  try {
    const courses = await Course.find({ createdBy: req.user._id }).lean();
    const cids = courses.map(c=>c._id);
    const students = await User.find({ role:'student' }).select('-password').lean();
    const now = new Date();
    const days14 = new Date(now-14*86400000);
    const days21 = new Date(now-21*86400000);

    // Get last activity per student
    const lastActivity = await Analytics.aggregate([
      { $match: { courseId:{$in:cids} } },
      { $group: { _id:'$studentId', last:{$max:'$openedAt'}, total:{$sum:1} } }
    ]);
    const actMap = {};
    lastActivity.forEach(a => actMap[a._id.toString()] = { last: a.last, total: a.total });

    // Get quiz avg per student
    const quizAvg = await QuizAttempt.aggregate([
      { $match: { courseId:{$in:cids} } },
      { $group: { _id:'$studentId', avg:{$avg:'$percentage'}, count:{$sum:1} } }
    ]);
    const quizMap = {};
    quizAvg.forEach(q => quizMap[q._id.toString()] = { avg:Math.round(q.avg), count:q.count });

    // Score each student
    const scored = students.map(s => {
      const sid = s._id.toString();
      const act = actMap[sid];
      const quiz = quizMap[sid];
      let score = 0, risks = [];

      if (!act || new Date(act.last) < days21) { score += 35; risks.push('No activity (3+ weeks)'); }
      else if (new Date(act.last) < days14)    { score += 20; risks.push('Low activity'); }
      if (quiz && quiz.avg < 30)              { score += 30; risks.push('Quiz scores <30%'); }
      if (!act || act.total < 3)              { score += 15; risks.push('No progress (3+ weeks)'); }

      const category = score >= 60 ? 'critical' : score >= 40 ? 'high' : score >= 20 ? 'medium' : 'low';
      return { ...s, riskScore: score, riskCategory: category, primaryRisk: risks[0]||'Engaged',
        lastActive: act?.last||null, quizAvg: quiz?.avg||null };
    });

    const distribution = { low:0, medium:0, high:0, critical:0 };
    scored.forEach(s => distribution[s.riskCategory]++);

    res.json({ students: scored.sort((a,b)=>b.riskScore-a.riskScore), distribution });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

// ── PER COURSE DETAILED ANALYTICS ─────────────────────────────────────────
exports.getCourseAnalytics = async (req, res) => {
  try {
    const courseId = OID(req.params.id);

    const typeAgg = await Analytics.aggregate([
      { $match: { courseId } },
      { $group: { _id:'$type', total:{$sum:1}, unique:{$addToSet:'$studentId'} } }
    ]);
    const typeStats = {};
    TYPES.forEach(t=>typeStats[t]={total:0,unique:0});
    typeAgg.forEach(a=>typeStats[a._id]={total:a.total,unique:a.unique.length});

    // Per student with all timestamps per type
    const perStudent = await Analytics.aggregate([
      { $match: { courseId } },
      { $group: {
          _id: { studentId:'$studentId', type:'$type' },
          rollNo:{$first:'$rollNo'}, studentName:{$first:'$studentName'}, studentDbId:{$first:'$studentDbId'},
          count:{$sum:1}, times:{$push:'$openedAt'}
        }
      },
      { $group: {
          _id:'$_id.studentId',
          rollNo:{$first:'$rollNo'}, studentName:{$first:'$studentName'}, studentDbId:{$first:'$studentDbId'},
          byType:{$push:{type:'$_id.type',count:'$count',times:'$times'}}
        }
      },
      { $sort: { rollNo:1 } }
    ]);

    // Quiz attempts for this course
    const quizAttempts = await QuizAttempt.find({ courseId })
      .sort({ completedAt:-1 }).lean();

    const recentLog = await Analytics.find({ courseId })
      .sort({ openedAt:-1 }).limit(50)
      .select('rollNo studentName studentDbId type openedAt')
      .lean();

    res.json({ typeStats, perStudent, quizAttempts, recentLog });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
