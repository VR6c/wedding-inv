# Khmer Traditional Digital Wedding Invitation & Admin Dashboard

A production-ready, culturally authentic Cambodian royal wedding invitation web application built with **React + Vite + TypeScript**, **Tailwind CSS**, **Framer Motion**, **Lucide React**, and **Neon Postgres** (data + uploaded media), backed by a secure Vercel Function API.

---

## Key Features

### Public Personalized Wedding Invitation (`/invite/:token`)
- **Personalized Guest Access (No Login Required)**: Every guest receives a unique, non-guessable token link (e.g. `https://yourdomain.com/invite/KHM8F2P9Q4R7`). Supports individual, couple, family, and company guests. Handles invalid, disabled, and missing links gracefully without exposing the guest database.
- **Curtain Opening**: A silent, four-second curtain clip plays before the cover. Guests who prefer reduced motion proceed directly to the cover.
- **Page 01 — Traditional Invitation Cover**: Symmetrical Cambodian royal layout with Angkor Wat architectural SVG illustration, *Kbach Khmer* corner ornaments, Khmer `Moul`/`Moulpali` headings, couple names, personalized guest frame, wedding date (`១២ ធ្នូ ២០២៦`), and `បើកសំបុត្រ` CTA. Main content remains hidden until opened.
- **Page 02 — Main Wedding Invitation (9 Exact Sections)**: Opens when the guest taps `បើកសំបុត្រ` on the cover.
  1. Wedding Hero
  2. Bride & Groom Portraits (`កូនប្រុស` & `កូនស្រី` in ornamental frames)
  3. Cordial Invitation Message (Khmer + English) & optional Attendance Confirmation (RSVP)
  4. Wedding Photo Gallery (responsive editorial layout + mobile swipe lightbox)
  5. Save the Date (`Asia/Phnom_Penh` countdown to Dec 12, 2026 at 07:00 AM + `.ics` & Google Calendar export)
  6. Wedding Program (6-ceremony vertical golden timeline with SVG icons & scroll animations)
  7. Wedding Venue & Location (*Sokha Phnom Penh Hotel — Grand Ballroom*, Google Maps embed/buttons configurable in Admin)
  8. Optional Wedding Gift & KHQR (gentle blessing message; payment card rendered only when configured)
  9. Thank You & Traditional Angkor Wat Royal Footer
- **Background Music Controller**: Background music starts when the guest opens the invitation, with floating Play/Pause and Mute controls.

### Secure Admin Dashboard (`/admin`)
- Protected by server-side password verification and a signed, HTTP-only, same-site admin session cookie.
- 9 management modules: **Dashboard**, **Guest Management** (CSV/Excel import & export, bulk link generation, Telegram/WhatsApp sharing, Opens vs RSVP tracking), **Wedding Information**, **Photo Gallery** (auto WebP compression + reorder), **Wedding Program**, **Venue & Location**, **Wedding Gift / KHQR**, **Background Music**, and **Website Settings**.

---

## Local Development

```bash
npm install
npm run dev
```

When `.env` is not configured, the app runs in **Local Demo Mode** using `localStorage` so you can immediately test:
- Valid Personalized Invitation: `/invite/GUEST001`
- Disabled Invitation State: `/invite/DISABLED001`
- Invalid Invitation State: `/invite/INVALID-TOKEN`
- Admin Dashboard: `/admin` (via `/admin/login`)

To test the database locally, run `neon deploy` (pulls `DATABASE_URL` into `.env.local`), add the admin and session secrets from `.env.example`, and run the project through Vercel's local runtime:

```bash
npx vercel dev
```

This serves both the Vite frontend and the `/api` function. Plain `npm run dev` intentionally stays in browser-only demo mode unless `VITE_MONGODB_API_URL` is set.

---

## Production Setup (Neon + Vercel)

### 1. Neon Database
The Neon project is declared in `neon.ts` (`neon deploy` provisions it and writes `DATABASE_URL` to `.env.local`). The API creates its tables and the initial admin on its first request. Load the default wedding content once with `npm run seed` (it reads `DATABASE_URL` from `.env.local` and never overwrites existing rows). Uploaded media is stored in the `wedding_uploads` table.

The media endpoint accepts files up to 4 MB so requests and responses stay inside the standard Vercel Function payload limit. Images are compressed to WebP in the browser. Optimize optional audio files before uploading, or connect dedicated object storage for larger media.

### 2. Configure the Initial Administrator
Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD`. On first startup, the API creates the account with a salted scrypt password hash. After creation, changing the environment password does not silently reset the database account.

### 3. Configure Environment Variables
Copy `.env.example` to `.env` for local full-stack development, or add these values in Vercel Project Settings:
```env
VITE_MONGODB_API_URL=/api
DATABASE_URL=postgresql://...@...-pooler.../neondb?sslmode=require
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=a-long-unique-password
SESSION_SECRET=at-least-32-random-characters
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
```

Only `VITE_MONGODB_API_URL` is browser-visible. Never prefix the database URL, admin password, or session secret with `VITE_`.

For optional Telegram alerts, set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in the server environment. Start the bot in the destination chat first. Keep both values out of browser code and Git. A new wish sends the guest's display name and message after saving. Edits and deletions do not send alerts. Delivery failures leave the wish saved.

For local testing, put the same two values in `.env.local` and restart `npm run dev`. Local demo alerts work on localhost. A deployed site needs the MongoDB API and the two Telegram variables configured in Vercel.

### 4. Deploy to Vercel
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in **Vercel** (Framework Preset: **Vite**).
3. Add all variables shown above in **Vercel Project Settings → Environment Variables**.
4. Deploy. SPA routing is preconfigured in [`vercel.json`](vercel.json).

### 5. Pre-Launch Content Checklist
Log in to `/admin` and replace the clearly labeled placeholders with:
- Real Groom & Bride Khmer/English names and portraits
- Real pre-wedding gallery photographs
- Khmer traditional instrumental MP3/M4A track (optional)
- Exact street address, coordinates, and Google Maps links for *Sokha Phnom Penh Hotel*
- Optional KHQR image and bank details (if enabling payment display)
