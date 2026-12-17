const router = require('express').Router();
const { isValidObjectId } = require('mongoose');
const { User, Booking, Payment, Destination } = require('../models');
const { auth, admin } = require('../middleware/auth');
router.use(auth, admin);
const like = (v) => new RegExp(String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
router.get('/stats', async (req, res) => {
  const count = (q) => Booking.countDocuments(q);
  const [total, customers, booked, rejected, finished, money] = await Promise.all([
    count({}), User.countDocuments({ role: 'customer' }), count({ bookingStatus: 'Booked' }),
    count({ bookingStatus: 'Rejected' }), count({ bookingStatus: 'Trip Finished' }),
    // No gateway yet, so this total is simulated money. Rejected bookings are left out.
    Payment.aggregate([
      { $lookup: { from: 'bookings', localField: 'booking', foreignField: '_id', as: 'b' } },
      { $match: { 'b.bookingStatus': { $ne: 'Rejected' } } },
      { $group: { _id: null, sum: { $sum: '$amount' } } }])
  ]);
  res.json({ total, customers, booked, rejected, finished, revenue: money[0]?.sum || 0 });
});
router.get('/bookings', async (req, res) => {
  const { destination, date, email, status, user } = req.query, q = {};
  if (destination) q.destinationName = like(destination);
  if (email) q.email = like(email);
  if (date) q.travelDate = String(date);
  if (status) q.bookingStatus = String(status);
  if (isValidObjectId(user)) q.user = user;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const [rows, total] = await Promise.all([
    Booking.find(q).sort({ createdAt: -1 }).skip((page - 1) * 10).limit(10), Booking.countDocuments(q)]);
  res.json({ rows, page, pages: Math.max(1, Math.ceil(total / 10)) });
});
router.post('/bookings/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!['Booked', 'Rejected', 'Trip Finished'].includes(status))
    return res.status(400).json({ message: 'Invalid status.' });
  const q = { bookingId: req.params.id };
  if (status !== 'Rejected') q.paymentStatus = 'Paid (Simulated)';
  const b = await Booking.findOneAndUpdate(q, { bookingStatus: status }, { returnDocument: 'after' });
  b ? res.json(b) : res.status(409).json({ message: 'Booking not found or not paid yet.' });
});
router.get('/customers', async (req, res) =>
  res.json(await User.find({ role: 'customer' }).sort({ createdAt: -1 })));
// Add (no id) or edit (with id) a destination card
router.post(['/destinations', '/destinations/:id'], async (req, res) => {
  const t = (v) => String(v || '').trim();
  const data = { name: t(req.body.name), description: t(req.body.description), duration: t(req.body.duration),
    image: t(req.body.image), price: Number(req.body.price),
    availableDates: [...new Set(t(req.body.dates).split(/[\s,]+/).filter(Boolean))].sort() };
  const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
  if (!data.name || !data.description || !data.duration || !(data.price > 0) ||
      !/^(https:\/\/|data:image\/(jpeg|png|webp|avif);base64,)/.test(data.image) ||
      !data.availableDates.length || !data.availableDates.every(validDate))
    return res.status(400).json({ message: 'Fill every field. Image: https link or a picture file. Dates: YYYY-MM-DD.' });
  const { id } = req.params;
  if (id && !isValidObjectId(id)) return res.status(404).json({ message: 'Place not found.' });
  try {
    const d = id ? await Destination.findByIdAndUpdate(id, data, { returnDocument: 'after' }) : await Destination.create(data);
    d ? res.json(d) : res.status(404).json({ message: 'Place not found.' });
  } catch (e) {
    if (e.code !== 11000) throw e;
    res.status(409).json({ message: 'A place with this name already exists.' });
  }
});
module.exports = router;
