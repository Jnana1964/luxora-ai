<div align="center">

# 🏝️ Luxora AI

### Luxury Travel Operating System

**Discover → AI Match → Itinerary → Rooms → Checkout → Concierge**

![status](https://img.shields.io/badge/status-runs%20locally-orange)
![Node.js](https://img.shields.io/badge/Node.js-Express-5FA04E?logo=node.js&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-schema%20%2B%20seed-4479A1?logo=mysql&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-2.5%20Flash-8E75B2)
![Auth](https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-000000)
![Frontend](https://img.shields.io/badge/Frontend-vanilla%20JS-F7DF1E?logo=javascript&logoColor=black)

**Sixteen curated properties. One AI that knows why each one fits you.**

Not deployed. Clone it and it runs in about five minutes. [Jump to Quick start](#quick-start).

</div>

---

<!-- SCREENSHOTS: when you have them, save six PNGs into docs/screenshots/
     named home.png discover.png hotel-details.png concierge.png rooms.png dashboard.png
     then delete this comment and the two marker lines around the block below. -->
<!-- SCREENSHOT BLOCK START

## 📸 What it looks like

| Home | Discover |
|:---:|:---:|
| ![Home](docs/screenshots/home.png) | ![Discover](docs/screenshots/discover.png) |
| Luxury Collections landing page | Full browser with filters |

| Hotel details | AI concierge |
|:---:|:---:|
| ![Hotel details](docs/screenshots/hotel-details.png) | ![Concierge](docs/screenshots/concierge.png) |
| Gallery, amenities, AI match, itinerary, reviews | Floating chat, present on every page |

| Rooms and checkout | Dashboard |
|:---:|:---:|
| ![Rooms](docs/screenshots/rooms.png) | ![Dashboard](docs/screenshots/dashboard.png) |
| Room selection through to confirmation | Trips, spend stats, favourites |

---

SCREENSHOT BLOCK END -->

## What it does

A booking platform for sixteen luxury properties, one per category, where the AI does more than answer questions.

| Feature | What actually happens |
|---|---|
| **AI match scoring** | Gemini reads the property against the traveller's stated preferences and explains the fit in plain language, rather than returning a number with no reasoning |
| **Itinerary generation** | A day by day plan produced for the specific property and stay length |
| **Packing list** | Generated against the destination, the season and the planned activities |
| **Concierge chat** | A floating assistant on every page, aware of the property being viewed |
| **Booking flow** | Room selection, checkout, confirmation, all persisted |
| **Dashboard** | Trips, spend statistics and favourites per user |

### Graceful degradation

Every AI endpoint falls back to deterministic pre written content when `GEMINI_API_KEY` is absent or the free tier rate limit is reached. The site stays usable and never errors out. The AI output simply reads generic until the limit resets. This is deliberate: a product that dies when its model provider is unavailable is not a product.

---

## Architecture

```
luxora-ai/
├── backend/                            Node + Express API
│   ├── database/
│   │   ├── schema.sql                  users, hotels, rooms, bookings, favorites, reviews, ai_itineraries
│   │   └── seed.sql                    16 hotels, 3 rooms each, fully populated
│   ├── controllers/                    auth, hotels, bookings, favorites, reviews, ai
│   ├── routes/                         Express routers
│   ├── services/gemini.service.js      Every AI prompt lives here, nowhere else
│   ├── middleware/                     JWT guard, Multer upload config
│   └── server.js
├── frontend/                           Static HTML, CSS, JS. No build step.
│   ├── index.html                      Home, Luxury Collections
│   ├── discover.html                   Hotel browser with filters
│   ├── hotel-details.html              Gallery, amenities, AI match, itinerary, packing, reviews
│   ├── rooms.html  booking.html  confirmation.html
│   ├── dashboard.html                  Trips, spend stats, favourites
│   ├── login.html
│   └── assets/css/style.css            Dark and gold design system
│       assets/js/                      One file per page, plus shared api.js and concierge.js
└── scripts/hotels_index.json           Machine readable slug and category index
```

### The AI boundary

Every controller calls a four function interface, never the provider directly:

```js
explainMatch(), generateItinerary(), generatePackingList(), conciergeReply()
```

Swapping Gemini for another provider touches exactly two files: `gemini.service.js` and one `require` line in `ai.controller.js`. That boundary was drawn on purpose, because a model provider is a dependency you should expect to replace.

---

## Quick start

**Requires:** Node 18 or newer, MySQL 8, and a Gemini API key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (optional, the app runs without one).

### 1. Database

```bash
mysql -u root -p < backend/database/schema.sql
mysql -u root -p < backend/database/seed.sql
```

No hotels exist until `seed.sql` runs.

> On Windows PowerShell the `<` redirect does not work. Use:
> `cmd /c "mysql -u root -p luxora_ai < backend\database\schema.sql"`

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

| Variable | Notes |
|---|---|
| `DB_HOST` `DB_USER` `DB_PASSWORD` `DB_NAME` | MySQL credentials |
| `JWT_SECRET` | Any long random string |
| `GEMINI_API_KEY` | Optional. Without it, AI endpoints serve fallback content |
| `GEMINI_MODEL` | Defaults to `gemini-2.5-flash` |
| `CLIENT_ORIGIN` | The exact URL the frontend is served from, for CORS |

Health check: `http://localhost:5000/api/health`

> `CLIENT_ORIGIN` must match the frontend origin exactly, port included. A mismatch here is the cause of almost every "Failed to fetch" on signup.

### 3. Frontend

No build step. Serve the folder:

```bash
npx serve frontend
```

Then set the API base near the bottom of each page:

```html
<script>window.LUXORA_API_BASE = 'http://localhost:5000/api';</script>
```

---

## Hotel catalogue

| # | Property | Category |
|---|---|---|
| 1 | Nautilus Abyss Retreat | Underwater |
| 2 | Canopy Verde Sanctuary | Treehouse |
| 3 | Maharaja's Crown Palace | Royal Palace |
| 4 | Ember Rim Volcano Lodge | Volcano Edge |
| 5 | Mirage Dunes Oasis | Desert Oasis |
| 6 | Aurora Glass Domes | Glass Igloo |
| 7 | Emerald Canopy Eco Reserve | Rainforest Eco |
| 8 | Solitude Private Island | Private Island |
| 9 | Stoneglow Cave Sanctuary | Cave Luxury |
| 10 | Alpenglow Chalet Reserve | Swiss Alpine |
| 11 | Kokoro Zen Ryokan | Japanese Ryokan |
| 12 | Caldera Whitecliff Villas | Santorini Cliff |
| 13 | Serengeti Horizon Lodge | Safari Lodge |
| 14 | Meridian Aegean Palace | Greek Coastal |
| 15 | Celestia Atacama Domes | Stargazing Dome |
| 16 | Floating Lotus Sanctuary | Floating Lake |

Every name, description, price and location is original and fictional. No real property or brand is referenced.

---

## Honest scope

**Working end to end:** database schema and seed, full CRUD across six resource groups, JWT authentication with bcrypt hashed passwords, image upload handling, the complete booking flow, favourites, reviews, and all four Gemini features with deterministic fallbacks.

**Not included:** real payment processing. The booking flow marks a payment as paid immediately and a processor such as Stripe or Razorpay would need wiring before this went anywhere near a real transaction. There is no admin analytics interface either, though the bookings table supports deriving revenue, bookings and occupancy.

This section exists because a README that only lists what works is a sales page, not documentation.

---

## Author

**Bollu Jnana Keerthana** · B.Tech Computer Science and Engineering, SRM Institute of Science and Technology

[github.com/Jnana1964](https://github.com/Jnana1964) · [jnana1964.github.io](https://jnana1964.github.io)

## License

MIT
