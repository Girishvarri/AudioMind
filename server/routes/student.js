const express = require('express');
const r       = express.Router();
const auth    = require('../middleware/auth');
const sc      = require('../controllers/studentController');
const cc      = require('../controllers/contentController');

r.use(auth);
r.get('/courses',                          sc.getMyCourses);
r.get('/courses/:id',                      sc.getCourse);
r.get('/courses/:courseId/my-analytics',   sc.getMyAnalytics);
r.post('/generate',                        cc.generate);
r.post('/submit-quiz',                     cc.submitQuiz);
r.get('/quiz-results/:courseId',           cc.getMyQuizResults);
module.exports = r;
