require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const path = require('path');
if (!process.env.JWT_SECRET || !process.env.MONGO_URI) throw new Error('Create backend/.env from .env.example');
const app = express();
// Picture uploads need a bigger limit than other requests
app.use('/api/admin/destinations', express.json({ limit: '2mb' }));
app.use(express.json({ limit: '10kb' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/bookings'));
app.use('/api', require('./routes/payments'));
app.use('/api/admin', require('./routes/admin'));
// Only frontend folders are public, never backend/
for (const dir of ['sign up', 'login', 'home', 'Booking', 'payment', 'receipt', 'admin', 'shared'])
  app.use('/' + encodeURI(dir), express.static(path.join(__dirname, '..', dir)));
app.get('/', (req, res) => res.redirect('/login/index.html'));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: 'Something went wrong.' });
});
require('./config/db')()
  .then(() => app.listen(process.env.PORT || 5000, () => console.log(`Open http://localhost:${process.env.PORT || 5000}`)))
  .catch((e) => { console.error('Database connection failed:', e.message); process.exit(1); });
