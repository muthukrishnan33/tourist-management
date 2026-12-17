const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const rateLimit = require('express-rate-limit');
// 10 failed tries per 15 minutes for each address
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true,
  message: { message: 'Too many attempts. Try again in 15 minutes.' } });
const { auth } = require('../middleware/auth');
const text = (v) => (typeof v === 'string' ? v.trim() : '');
router.post('/signup', limit, async (req, res) => {
  const name = text(req.body.name), email = text(req.body.email).toLowerCase(), password = req.body.password;
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length < 8)
    return res.status(400).json({ message: 'Enter your name, a valid email and a password of 8+ characters.' });
  if (await User.exists({ email })) return res.status(409).json({ message: 'Email already registered.' });
  await User.create({ name, email, password: await bcrypt.hash(password, 12) });
  res.status(201).json({ message: 'Account created.' });
});
router.post('/login', limit, async (req, res) => {
  const user = await User.findOne({ email: text(req.body.email).toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password)))
    return res.status(401).json({ message: 'Incorrect email or password.' });
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.cookie('token', token, { httpOnly: true, sameSite: 'strict', maxAge: 864e5,
    secure: process.env.NODE_ENV === 'production' });
  res.json({ role: user.role });
});
router.post('/logout', (req, res) => res.clearCookie('token').json({ message: 'Logged out.' }));
router.get('/me', auth, (req, res) => res.json({ name: req.user.name, email: req.user.email, role: req.user.role }));
module.exports = router;
