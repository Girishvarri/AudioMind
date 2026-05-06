const express = require('express');
const multer  = require('multer');
const path    = require('path');
const r       = express.Router();
const auth    = require('../middleware/auth');
const c       = require('../controllers/adminController');
const anl     = require('../controllers/analyticsController');

const only = (req,res,next) => req.user?.role==='admin'?next():res.status(403).json({error:'Admin only'});
const storage = multer.diskStorage({
  destination:(req,f,cb)=>cb(null,path.join(__dirname,'../uploads')),
  filename:(req,f,cb)=>cb(null,Date.now()+path.extname(f.originalname))
});
const upload = multer({ storage, limits:{ fileSize: 200*1024*1024 } });

r.use(auth, only);

// Courses
r.get('/courses',                    c.getCourses);
r.post('/courses',                   c.createCourse);
r.put('/courses/:id',                c.updateCourse);
r.delete('/courses/:id',             c.deleteCourse);
r.post('/courses/:id/upload-audio',  upload.single('audio'), c.uploadAudio);
r.put('/courses/:id/enroll',         c.enrollStudents);

// Students
r.get('/students',                   c.getStudents);
r.post('/students',                  c.createStudent);
r.delete('/students/:id',            c.deleteStudent);

// Analytics
r.get('/analytics/dashboard',        anl.getDashboard);
r.get('/analytics/engagement',       anl.getStudentEngagement);
r.get('/analytics/behavior',         anl.getLearningBehavior);
r.get('/analytics/utilization',      anl.getContentUtilization);
r.get('/analytics/assessment',       anl.getAssessmentPerformance);
r.get('/analytics/at-risk',          anl.getAtRiskStudents);
r.get('/analytics/course/:id',       anl.getCourseAnalytics);

module.exports = r;
