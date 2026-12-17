const { Schema, model } = require('mongoose');
const opts = { timestamps: true };
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r, required: true });
exports.User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' }
}, opts));
exports.Destination = model('Destination', new Schema({
  name: { type: String, required: true, unique: true }, description: String, image: String,
  duration: String, price: { type: Number, required: true, min: 0 }, availableDates: [String]
}, opts));
exports.Booking = model('Booking', new Schema({
  bookingId: { type: String, unique: true }, user: ref('User'), destination: ref('Destination'),
  customerName: String, email: String, destinationName: String, travelDate: String,
  persons: Number, pricePerPerson: Number, totalAmount: Number,
  bookingStatus: { type: String, enum: ['Pending', 'Booked', 'Rejected', 'Trip Finished'], default: 'Pending' },
  paymentStatus: { type: String, enum: ['Unpaid', 'Paid (Simulated)'], default: 'Unpaid' }
}, opts));
exports.Payment = model('Payment', new Schema({
  paymentId: { type: String, unique: true }, booking: ref('Booking'), method: String,
  amount: Number, transactionRef: String, status: String
}, opts));
