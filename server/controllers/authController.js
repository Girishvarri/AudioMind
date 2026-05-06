const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const User   = require('../models/User');

const sign = u => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const u = await User.findOne({ email, role: 'admin' });
    if (!u || !(await bcrypt.compare(password, u.password)))
      return res.status(400).json({ error: 'Invalid credentials' });
    res.json({ token: sign(u), user: { id: u._id, name: u.name, email: u.email, role: u.role } });
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.studentLogin = async (req, res) => {
  try {
    const { rollNo, password } = req.body;
    const u = await User.findOne({ rollNo, role: 'student' });
    if (!u || !(await bcrypt.compare(password, u.password)))
      return res.status(400).json({ error: 'Invalid Roll No or password' });
    res.json({ token: sign(u), user: { id: u._id, name: u.name, rollNo: u.rollNo, role: u.role } });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
