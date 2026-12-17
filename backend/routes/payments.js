const router = require('express').Router();
const { randomBytes } = require('crypto');
const PDF = require('pdfkit');
const { Booking, Payment } = require('../models');
const { auth } = require('../middleware/auth');
// A customer can only reach their own bookings
const find = async (req) => {
  const booking = await Booking.findOne({ bookingId: req.params.id, user: req.user._id }).populate('destination');
  return { booking, payment: booking && await Payment.findOne({ booking: booking._id }) };
};
const missing = (res) => res.status(404).json({ message: 'Booking not found.' });
router.get('/bookings/:id', auth, async (req, res) => {
  const data = await find(req);
  data.booking ? res.json(data) : missing(res);
});
// SIMULATED payment: no gateway, no money, no card or UPI details received
router.post('/bookings/:id/pay', auth, async (req, res) => {
  const { method } = req.body;
  if (!['UPI', 'Card', 'Net Banking', 'Wallet'].includes(method))
    return res.status(400).json({ message: 'Choose a payment method.' });
  const b = await Booking.findOneAndUpdate(
    { bookingId: req.params.id, user: req.user._id, paymentStatus: 'Unpaid', bookingStatus: 'Pending' },
    { paymentStatus: 'Paid (Simulated)', bookingStatus: 'Booked' }, { returnDocument: 'after' });
  if (!b) return res.status(409).json({ message: 'This booking is already paid or cannot be paid.' });
  const id = randomBytes(6).toString('hex').toUpperCase();
  await Payment.create({ paymentId: 'PAY' + id, booking: b._id, method, amount: b.totalAmount,
    transactionRef: 'SIM-' + id, status: 'Simulated' });
  res.status(201).json({ bookingId: b.bookingId });
});
router.get('/bookings/:id/receipt.pdf', auth, async (req, res) => {
  const { booking: b, payment: p } = await find(req);
  if (!p) return missing(res);
  const doc = new PDF({ margin: 50 });
  res.attachment(`receipt-${b.bookingId}.pdf`);
  doc.pipe(res);
  doc.fontSize(20).text('Booking Receipt').fontSize(11).fillColor('red')
    .text('SIMULATED PAYMENT - no money was collected').fillColor('black').moveDown();
  for (const [k, v] of Object.entries({ 'Booking ID': b.bookingId, 'Payment ID': p.paymentId,
    Reference: p.transactionRef, Customer: b.customerName, Email: b.email, Destination: b.destinationName,
    'Travel date': b.travelDate, Persons: b.persons, Method: p.method, 'Booking status': b.bookingStatus,
    'Total amount': `Rs. ${b.totalAmount.toLocaleString('en-IN')}` })) doc.fontSize(12).text(`${k}: ${v}`);
  doc.end();
});
module.exports = router;
