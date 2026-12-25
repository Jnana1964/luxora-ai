<div align="center">

# 🏝️ Luxora AI

**AI Powered Luxury Travel Platform**

Discover → AI Match → Itinerary → Room Selection → Checkout → Concierge

<img src="https://img.shields.io/badge/status-deployed-brightgreen?style=flat-square" />
<img src="https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black" />
<img src="https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=nodedotjs&logoColor=white" />
<img src="https://img.shields.io/badge/MySQL-TiDB%20Cloud-4479A1?style=flat-square&logo=mysql&logoColor=white" />
<img src="https://img.shields.io/badge/Gemini-API-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" />
<img src="https://img.shields.io/badge/Auth-JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white" />
<img src="https://img.shields.io/badge/Hosted%20on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" />

**Discover boldly. Match intelligently. Travel beautifully.**

**Live:** [luxora-ai-travel.vercel.app](https://luxora-ai-travel.vercel.app) · **API:** [luxora-ai-travel.vercel.app/api](https://luxora-ai-travel.vercel.app/api/health)

<sub>Every property is fictional and no real payment is taken. AI answers use a free model quota, so each visitor has a daily allowance.</sub>

</div>

---

## 🔑 Two ways to try it

| | Link | What you get |
|---|---|---|
| **Just look around** | [Browse the stays](https://luxora-ai-travel.vercel.app/discover.html) | No account needed. Search all 16 properties, see AI match scores, generate an itinerary and packing list, and chat with the concierge. |
| **Your own account** | [Create an account](https://luxora-ai-travel.vercel.app/login.html) | Confirm a booking, save favourites, write reviews and see your trips and total spend in the Control Center. |

---

## 🏨 The stays

| Nautilus Abyss Retreat | Maharaja's Crown Palace |
|:---:|:---:|
| ![Nautilus Abyss Retreat](frontend/LUXORA%20UPLOADS/HOTEL%201/COVER%201.jpeg) | ![Maharaja's Crown Palace](frontend/LUXORA%20UPLOADS/HOTEL%203/COVER%203.jpeg) |
| **Aurora Glass Domes** | **Meridian Aegean Palace** |
| ![Aurora Glass Domes](frontend/LUXORA%20UPLOADS/HOTEL%206/COVER%206.jpeg) | ![Meridian Aegean Palace](frontend/LUXORA%20UPLOADS/HOTEL%2014/COVER%2014.jpeg) |

---

## ✨ What it does

| Feature | What actually happens |
|---|---|
| **AI match scoring** | Gemini reads the property against the traveller's preferences and explains the fit in one plain sentence, not just a number |
| **Itinerary generation** | A day by day plan for the chosen property, trip length and purpose |
| **Packing list** | Written for the destination, its climate and the length of the stay |
| **Concierge chat** | Short answers that recommend only real Luxora stays, and say so when there is none in the place you asked for |
| **Booking flow** | Room selection, checkout and confirmation, all saved. Logging in halfway brings you back to the same booking with your details still filled in |
| **Control Center** | Trips, total spend and favourites for each user |

---

## 🛟 It keeps working when the AI does not

A product that dies when its model provider is unavailable is not a product. So there are three layers:

| Layer | What it does |
|---|---|
| **Backup models** | If the first Gemini model is busy or closed, the request moves on to the next one |
| **Prepared content** | Match scores, itineraries and packing lists fall back to written content, and the concierge says it is unavailable |
| **Daily allowance** | Visitors get 15 AI requests a day and members get 50, with match scores counted separately, so one person cannot use up the quota for everyone |

---

## 🏗️ Architecture

```
Browser
   │
   ▼
Vercel ──── frontend/        static pages and photos, served from the CDN
   │
   └─────── api/index.js     the whole Express API, running as one function
                 │
                 ├── TiDB Cloud     MySQL compatible database, over TLS
                 └── Gemini API     match, itinerary, packing list, concierge
```

```
luxora-ai/
├── api/index.js                        Vercel entry point
├── backend/
│   ├── controllers/                    auth, hotels, bookings, favorites, reviews, ai
│   ├── routes/                         Express routers
│   ├── middleware/                     JWT guard, daily AI allowance
│   ├── services/gemini.service.js      Every AI prompt lives here
│   ├── database/                       schema.sql and seed.sql
│   ├── scripts/setup-db.js             Creates the tables and loads the hotels
│   └── server.js
├── frontend/                           Plain HTML, CSS and JavaScript
│   ├── index.html  discover.html  hotel-details.html
│   ├── rooms.html  booking.html  confirmation.html
│   ├── dashboard.html  login.html
│   └── assets/                         One script per page, plus api.js and concierge.js
└── vercel.json
```

### 🔌 The AI boundary

Controllers call four functions and never the provider directly:

```js
explainMatch(), generateItinerary(), generatePackingList(), conciergeReply()
```

Swapping Gemini for another provider touches two files: the service itself and one `require` line in `ai.controller.js`. A model provider is a dependency you should expect to replace.

---

## 🔌 API

| Method | Endpoint | Login | Purpose |
|---|---|:---:|---|
| `POST` | `/api/auth/register` | No | Create an account |
| `POST` | `/api/auth/login` | No | Log in and receive a token |
| `GET` | `/api/auth/me` | Yes | Current user |
| `GET` | `/api/hotels` | No | List, search, filter and sort |
| `GET` | `/api/hotels/categories` | No | Categories with starting prices |
| `GET` | `/api/hotels/:slug` | No | One hotel with its rooms and reviews |
| `POST` | `/api/bookings` | Yes | Confirm a booking |
| `GET` | `/api/bookings/mine` | Yes | Your bookings |
| `GET` | `/api/bookings/:ref` | Yes | One of your own bookings |
| `GET` `POST` `DELETE` | `/api/favorites` | Yes | View, save and remove favourites |
| `POST` | `/api/reviews` | Yes | Write a review |
| `POST` | `/api/ai/match` | No | Match score with a reason |
| `POST` | `/api/ai/itinerary` | No | Day by day plan |
| `POST` | `/api/ai/packing-list` | No | Packing list |
| `POST` | `/api/ai/concierge` | No | Concierge chat |

---

## 🔒 Security

| Area | How it is handled |
|---|---|
| **Passwords** | Hashed with bcrypt, never stored as text |
| **Sessions** | Signed JWT tokens that expire |
| **Bookings** | Only the person who made a booking can open it |
| **Database** | Parameterised queries for every user input, over TLS in production |
| **User content** | Reviews and AI text are escaped before they reach the page |
| **Secrets** | Kept in environment variables, never in this repository |

---

## 🚀 Running it

**You need** Node 18 or newer and MySQL 8. A Gemini API key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) is optional.

Copy `backend/.env.example` to `backend/.env`, add your MySQL password and a `JWT_SECRET`, then:

```bash
cd backend
npm install
npm run setup
npm start
```

Open `http://localhost:5000`. The backend serves the website too, so there is no second command.

`npm run setup` creates the tables and loads the 16 hotels. It is safe to run again: if hotels already exist, it changes nothing.

| Variable | Notes |
|---|---|
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` | MySQL connection |
| `DB_SSL` | `true` for hosted MySQL such as TiDB Cloud, empty locally |
| `JWT_SECRET` | Any long random string |
| `JWT_EXPIRES_IN` | How long a login lasts, for example `7d` |
| `GEMINI_API_KEY` | Optional. Without it, the AI features use prepared content |
| `GEMINI_MODEL` | Defaults to `gemini-2.5-flash` |
| `CLIENT_ORIGIN` | Only needed if the frontend runs on a different address |

### ☁️ Deploying

Import the repository into Vercel, keep the root directory at `./`, choose the **Other** preset and add the variables above. `vercel.json` does the rest.

---

## 🗺️ Hotel catalogue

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

Every name, description and price is original and fictional. No real property or brand is referenced.

---

## ⚠️ Honest scope

**Works end to end:** sign up and login, search and filters, room selection, booking, favourites, reviews, the Control Center and all four AI features.

**Not included:**

1. **Real payments.** A booking is marked as paid immediately. A processor such as Stripe or Razorpay would be needed first.
2. **Cancelling or editing a booking.** Bookings can be made and viewed only.
3. **Room availability.** The same room can be booked twice for the same dates.
4. **An admin panel.** The data for revenue and occupancy is stored, but there is no screen for it.

This section exists because a README that only lists what works is a sales page, not documentation.

---

## 👩‍💻 Author

**Bollu Jnana Keerthana** · B.Tech Computer Science and Engineering, SRM Institute of Science and Technology

[github.com/Jnana1964](https://github.com/Jnana1964) · [jnana1964.github.io](https://jnana1964.github.io)

## 📄 License

MIT
