const jwt = require('jsonwebtoken');
const { User } = require('../models');
exports.auth = async (req, res, next) => {
  try {
    const token = (req.headers.cookie || '').match(/(?:^|; )token=([^;]+)/)[1];
    req.user = await User.findById(jwt.verify(token, process.env.JWT_SECRET).id);
    if (!req.user) throw new Error();
  } catch { return res.status(401).json({ message: 'Please log in.' }); }
  next();
};
exports.admin = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Admin access only.' });
