# FleetPro Waitlist (Node.js + MongoDB + vanilla JS)

## Run on Windows
1. Install Node.js 18+ (nodejs.org).
2. Double-click `start.bat`. First run creates `.env` and opens it: fill `MONGO_URI` (MongoDB Atlas string, same one as the app, new database name is fine) and `ADMIN_KEY` (your secret). Save, run `start.bat` again.
3. Site: http://localhost:3000   Admin: http://localhost:3000/admin (enter your ADMIN_KEY). Export CSV from the admin page.

## Put it online (Render)
New Web Service from your GitHub repo, Build `npm install`, Start `npm start`, add env vars MONGO_URI and ADMIN_KEY. In Atlas allow 0.0.0.0/0. Share the Render link (or connect your own domain under Settings > Custom Domains).

## What it captures
Name, WhatsApp, email, country, town, role, company, business types, vehicle and driver counts, current tool, top problems, wanted features, price range, payment methods, device, beta interest, source, notes, consent, referral code and who referred them.
Protection: honeypot, rate limit (10 per hour per IP), duplicate email check, admin key, CSV formula-injection guard.
