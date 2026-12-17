const mongoose = require('mongoose');
const { Destination } = require('../models');
module.exports = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  if (await Destination.countDocuments()) return;
  // Sample dates: one every 7 days for the next 12 weeks
  const availableDates = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.now() + (i + 1) * 7 * 864e5).toISOString().slice(0, 10));
  const img = (id) => `https://images.unsplash.com/photo-${id}`;
  await Destination.insertMany([
    ['Kodaikanal', 'Peaceful hills, cool climate and scenic views.', img('1464822759023-fed622ff2c3b')],
    ['Kanniyakumari', 'Sunrise and sunset where three seas meet.', img('1500530855697-b586d89ba3ee')],
    ['Kochi', 'Historic port city with backwaters and beaches.', img('1500375592092-40eb2168fd21')]
  ].map(([name, description, image]) =>
    ({ name, description, image, duration: 'Two days One night', price: 999, availableDates })));
};
