const jwt  = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async (req, res, next) => {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try {
    const d = jwt.verify(h.split(' ')[1], process.env.JWT_SECRET);
    req.user = await User.findById(d.id).select('-password');
    if (!req.user) return res.status(401).json({ error: 'User not found' });
    // Update last active
    await User.findByIdAndUpdate(d.id, { lastActive: new Date() });
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
};
