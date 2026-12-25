<div align="center">

# 🏝️ Luxora AI

### A Luxury Travel Operating System

Discover → AI Match → Itinerary → Rooms → **Checkout** → Concierge

![status](https://img.shields.io/badge/status-running-3FB950)
![live](https://img.shields.io/badge/live-luxora--ai--travel.vercel.app-000000?logo=vercel&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-5FA04E?logo=nodedotjs&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-7%20tables-4479A1?logo=mysql&logoColor=white)
![TiDB](https://img.shields.io/badge/TiDB-Cloud-DD0031?logo=tidb&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-API-8E75B2?logo=googlegemini&logoColor=white)
![Auth](https://img.shields.io/badge/Auth-JWT%20%2B%20bcrypt-000000?logo=jsonwebtokens&logoColor=white)
![Frontend](https://img.shields.io/badge/Frontend-vanilla%20JS-F7DF1E?logo=javascript&logoColor=black)
![offline](https://img.shields.io/badge/runs%20without-an%20API%20key-5EEAD4)

**Sixteen curated properties. One AI that explains why each one fits you.**

🌐 **[Try it live](https://luxora-ai-travel.vercel.app)** · 🏨 [Browse the stays](https://luxora-ai-travel.vercel.app/discover.html) · 🚀 [Run it yourself](#-running-it) · 🧭 [Architecture](#%EF%B8%8F-architecture)

*Most booking sites show you a list. This one tells you why a place suits you, then plans the trip around it.*

</div>

---

## 🌐 Live

**[luxora-ai-travel.vercel.app](https://luxora-ai-travel.vercel.app)**

Browse, search, get AI match scores and chat with the concierge without an account. Sign up only when you want to confirm a booking, save a favourite or write a review.

Two honest notes about the hosted copy.

No real payment is taken. Every booking is a demo booking, and every property is fictional.

It answers from a free model quota, so each visitor has a daily AI allowance. When it runs out, the site says so plainly and everything else keeps working.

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
| **Daily allowance** | Visitors get 15 AI requests a day and members get 50, counted in the database, so one person cannot use up the quota for everyone |

---

## 🏗️ Architecture

```
Browser
   │
   ▼
Vercel ──── frontend/        static pages and photos, served from the CDN
   │
   └─────── api/index.js     the
