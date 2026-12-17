require('dotenv').config({ path: __dirname + '/../.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
(async () => {
  const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+) in .env');
  await mongoose.connect(MONGO_URI);
  await User.findOneAndUpdate({ email: ADMIN_EMAIL.toLowerCase() },
    { name: 'Admin', role: 'admin', password: await bcrypt.hash(ADMIN_PASSWORD, 12) }, { upsert: true });
  console.log('Admin ready.');
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
