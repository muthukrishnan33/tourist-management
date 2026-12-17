# Tourist Management and Booking Website

A full-stack website where customers browse destinations and book trips, and an admin manages bookings and places.

> Payments are **simulated**. No money is collected and no real card or UPI details should be entered.

## Features

**Customer**
- Sign up, log in and log out
- Browse and search destinations
- Pick a travel date and number of travellers, with an automatic total
- Simulated payment (UPI, card, net banking, wallet)
- Downloadable PDF receipt
- My Bookings page and profile panel

**Admin**
- Dashboard with booking, customer and simulated revenue totals
- Search and filter bookings, and update their status
- View customers and their booking history
- Add and edit destinations, with image upload and a date picker

## Tech Stack

- **Frontend:** HTML, CSS, vanilla JavaScript
- **Backend:** Node.js, Express
- **Database:** MongoDB, Mongoose
- **Security:** JWT in HTTP-only cookies, bcrypt password hashing, role-based access, login rate limiting
- **PDF:** PDFKit

## Getting Started

You need [Node.js](https://nodejs.org) (20.19 or newer) and [MongoDB Community Server](https://www.mongodb.com/try/download/community).

```bash
git clone https://github.com/muthukrishnan33/tourist-management.git
cd tourist-management/backend
npm install
cp .env.example .env    # on Windows: copy .env.example .env
```

Edit `.env`:

| Variable | Purpose |
|---|---|
| `PORT` | Server port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | A long random string |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Admin password (8+ characters) |

Then run:

```bash
npm run create-admin
npm start
```

Open `http://localhost:5000`.

## Project Structure

```
backend/     API, database models, authentication
sign up/     Sign up page
login/       Login page
home/        Destinations, My Bookings, info page
Booking/     Booking page
payment/     Simulated payment page
receipt/     Receipt page
admin/       Admin dashboard
shared/      Shared scripts and mobile styles
```

## Limitations

- No real payment gateway or refunds
- No password reset or social sign-in

## Author

**S. Muthukrishnan**
[Portfolio](https://portfolio-jade-psi-41.vercel.app/) · [GitHub](https://github.com/muthukrishnan33)
