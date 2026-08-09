# Luxora AI — Luxury Travel Operating System

An AI-powered luxury travel platform: 16 curated luxury hotel categories, AI match scoring,
AI-generated itineraries and packing lists, and a Gemini-powered concierge chat — built on
Node.js/Express, MySQL, and a vanilla HTML/CSS/JS frontend.

## What's inside

```
luxora-ai/
├── backend/                  Node/Express API
│   ├── database/
│   │   ├── schema.sql        Full table definitions (users, hotels, rooms, bookings, favorites, reviews, ai_itineraries)
│   │   └── seed.sql          16 hotels (one per luxury category) + 3 rooms each, fully populated
│   ├── controllers/          Route handlers (auth, hotels, bookings, favorites, reviews, ai)
│   ├── routes/                Express routers
│   ├── services/gemini.service.js  All Gemini API calls (match scoring, itinerary, packing list, concierge chat)
│   ├── middleware/            JWT auth guard + Multer upload config
│   ├── server.js
│   └── .env.example
├── frontend/                  Static HTML/CSS/JS (no build step)
│   ├── index.html             Home — Luxury Collections (hero photo: assets/images/hero.jpg)
│   ├── discover.html          Full hotel browser with filters
│   ├── hotel-details.html     Gallery, amenities, AI match, AI itinerary/packing, reviews
│   ├── rooms.html             Room selection
│   ├── booking.html           Checkout
│   ├── confirmation.html
│   ├── dashboard.html         User's trips, spend stats, favorites
│   ├── login.html             Login / sign up
│   ├── "LUXORA UPLOADS"/      Drop your real hotel photos here (see section 4)
│   └── assets/
│       ├── css/style.css      Dark + gold luxury design system
│       ├── js/                One file per page + shared api.js + concierge.js (floating AI chat, on every page)
│       └── images/hero.jpg    Landing page hero photo
└── scripts/
    └── hotels_index.json      Machine-readable list of hotel slugs/categories/numbers
```

## 1. Set up the database

1. Create a MySQL database (locally, or on Aiven/PlanetScale/etc).
2. Run the schema, then the seed data:
   ```
   mysql -u root -p < backend/database/schema.sql
   mysql -u root -p < backend/database/seed.sql
   ```
   This creates all tables and inserts the 16 hotels + rooms. No hotels exist until you run seed.sql.

## 2. Configure and run the backend

```
cd backend
cp .env.example .env
```
Edit `.env`:
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` — your MySQL credentials
- `JWT_SECRET` — any long random string
- `GEMINI_API_KEY` — your Gemini API key (from aistudio.google.com/apikey). Required for AI
  match scoring, itinerary generation, packing lists, and the concierge chat. If missing, those
  endpoints fall back to static pre-written content instead of erroring out, so the site still
  works without it.
- `GEMINI_MODEL` — defaults to `gemini-2.5-flash`. Change if you want a different model
  (check your Google AI Studio console for what's currently available on your account).
- `CLIENT_ORIGIN` — the URL your frontend is served from (for CORS)

```
npm install
npm run dev        # or: npm start
```
Backend runs on `http://localhost:5000` by default. Check `http://localhost:5000/api/health`.

**A note on the free tier**: Gemini's free tier rate limits are tighter than some alternatives
(roughly 10 requests/minute depending on your project — check your AI Studio console for the
exact current number). Every hotel-details page can fire 1-3 AI calls (match score, and if
clicked, itinerary/packing/concierge). If you're demoing this live and clicking around fast,
you can hit the limit — the app degrades gracefully to static fallback text when that happens,
it won't crash, but the AI output will look generic until the limit resets.

## 3. Run the frontend

The frontend is plain static files — no build step. Easiest options:
- VS Code "Live Server" extension on the `frontend/` folder
- `npx serve frontend`
- Or just open `frontend/index.html` directly in a browser (file:// also works since it calls the API over fetch)

Each HTML page has this line near the bottom:
```html
<script>window.LUXORA_API_BASE = 'http://localhost:5000/api';</script>
```
Change this to your deployed backend URL when you go live (e.g. your Render URL + `/api`).

## 4. Adding your real hotel photos

Inside `frontend/"LUXORA UPLOADS"/` there are 16 folders, `HOTEL 1` through `HOTEL 16`, matching
your original mapping exactly. Each folder has a `README.txt` listing its 5 expected filenames.
Drop your real photos in using **these exact filenames** — nothing else needs to change, the
database already points at these paths:

```
LUXORA UPLOADS/HOTEL {n}/COVER {n}.jpeg
LUXORA UPLOADS/HOTEL {n}/LOBBY {n}.jpeg
LUXORA UPLOADS/HOTEL {n}/ROOM {n}.jpeg
LUXORA UPLOADS/HOTEL {n}/POOL {n}.jpeg
LUXORA UPLOADS/HOTEL {n}/RESTAURANT {n}.jpeg
```

No images are generated or included in this build for these slots — the folders are empty and
waiting for your real photos, exactly as you asked. The filenames contain spaces on purpose
(matching your original naming); the frontend JS URL-encodes them automatically when building
`<img>` tags, so you don't need to rename anything.

The landing page hero photo (`frontend/assets/images/hero.jpg`) is already wired in from the
image you provided — replace that file directly if you want to swap it later.

## 5. Hotel → folder mapping

| Folder | Hotel name | Category |
|---|---|---|
| HOTEL 1 | Nautilus Abyss Retreat | Underwater Hotel |
| HOTEL 2 | Canopy Verde Sanctuary | Treehouse Resort |
| HOTEL 3 | Maharaja's Crown Palace | Royal Palace Hotel |
| HOTEL 4 | Ember Rim Volcano Lodge | Volcano Edge Resort |
| HOTEL 5 | Mirage Dunes Oasis | Desert Oasis Resort |
| HOTEL 6 | Aurora Glass Domes | Glass Igloo Resort |
| HOTEL 7 | Emerald Canopy Eco Reserve | Rainforest Eco Resort |
| HOTEL 8 | Solitude Private Island | Private Island Resort |
| HOTEL 9 | Stoneglow Cave Sanctuary | Cave Luxury Hotel |
| HOTEL 10 | Alpenglow Chalet Reserve | Swiss Alpine Chalet Resort |
| HOTEL 11 | Kokoro Zen Ryokan | Japanese Zen Ryokan |
| HOTEL 12 | Caldera Whitecliff Villas | Santorini Cliff Villas |
| HOTEL 13 | Serengeti Horizon Lodge | Safari Luxury Lodge |
| HOTEL 14 | Meridian Aegean Palace | Ancient Greek Coastal Palace Resort |
| HOTEL 15 | Celestia Atacama Domes | Stargazing Desert Dome Resort |
| HOTEL 16 | Floating Lotus Sanctuary | Floating Lotus Lake Resort |

All names, descriptions, prices, and locations are fictional/original — no real property or
brand is referenced, so there's no copyright or trademark risk in the seed data itself.

## 6. What's stubbed vs. real

- **Real and working**: database schema, all CRUD endpoints, JWT auth (bcrypt-hashed passwords),
  full booking flow, favorites, reviews, and all Gemini AI calls (match explanation, itinerary,
  packing list, concierge chat) — as long as `GEMINI_API_KEY` is set.
- **Not included**: real payment processing (the booking flow marks payments as "paid"
  immediately — wire in Stripe/Razorpay before going live), an admin analytics dashboard (the
  schema supports it — revenue/bookings/occupancy can be derived from the `bookings` table — but
  no admin UI was built in this pass), and hotel photography (you're supplying this — see
  section 4).

## 7. Extending the AI further

`backend/services/gemini.service.js` is the single place all AI prompts live. To change the
concierge's tone, the itinerary format, or add a new AI feature (e.g. weather-based itinerary
adjustment, as described in the original brief), add a new function there and a matching route
in `ai.controller.js` / `ai.routes.js`. If you ever want to switch providers again, this is the
only file (plus `ai.controller.js`'s one `require` line) that needs to change — every controller
calls a stable four-function interface (`explainMatch`, `generateItinerary`,
`generatePackingList`, `conciergeReply`), not the provider directly.
