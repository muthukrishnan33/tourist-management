const router = require('express').Router();
const { randomBytes } = require('crypto');
const { isValidObjectId } = require('mongoose');
const { Destination, Booking } = require('../models');
const { auth } = require('../middleware/auth');
router.get('/destinations', async (req, res) => res.json(await Destination.find()));
router.get('/my/bookings', auth, async (req, res) =>
  res.json(await Booking.find({ user: req.user._id }).sort({ createdAt: -1 })));
router.post('/bookings', auth, async (req, res) => {
  const { destinationId, travelDate } = req.body, persons = Number(req.body.persons);
  const d = isValidObjectId(destinationId) && await Destination.findById(destinationId);
  const today = new Date().toISOString().slice(0, 10);
  if (!d || !d.availableDates.includes(travelDate) || travelDate <= today ||
      !Number.isInteger(persons) || persons < 1 || persons > 500)
    return res.status(400).json({ message: 'Choose an available date and 1 to 500 travellers.' });
  const b = await Booking.create({
    bookingId: 'TRV' + randomBytes(5).toString('hex').toUpperCase(),
    user: req.user._id, customerName: req.user.name, email: req.user.email,
    destination: d._id, destinationName: d.name, travelDate, persons,
    pricePerPerson: d.price, totalAmount: d.price * persons });
  res.status(201).json(b);
});
module.exports = router;
