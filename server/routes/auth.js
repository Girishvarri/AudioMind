// routes/auth.js
const express = require('express');
const r = express.Router();
const c = require('../controllers/authController');
r.post('/admin-login',   c.adminLogin);
r.post('/student-login', c.studentLogin);
module.exports = r;
