// Gemini API service - powers all AI features (match explanation, itinerary, concierge chat, packing list)
// Uses Google's Generative Language REST API directly (no SDK dependency needed beyond node-fetch).
const fetch = require('node-fetch');

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const BASE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

async function geminiGenerate({ systemInstruction, contents, temperature = 0.6, json = false }) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not set in .env');
  }

  const body = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: 1024,
      ...(json ? { responseMimeType: 'application/json' } : {})
    }
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const res = await fetch(`${BASE_URL}?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${errText}`);
  }
  const data = await res.json();
  const candidate = data.candidates && data.candidates[0];
  const text = candidate && candidate.content && candidate.content.parts
    ? candidate.content.parts.map(p => p.text || '').join('')
    : '';
  if (!text) throw new Error('Gemini returned an empty response (likely rate-limited or blocked)');
  return text;
}

// Why this hotel fits the traveller - returns { score, reason }
async function explainMatch(hotel, preferences) {
  const prompt = `A traveller has these preferences: ${JSON.stringify(preferences)}.
Here is a candidate hotel: ${JSON.stringify({
    name: hotel.hotel_name,
    category: hotel.category,
    city: hotel.city,
    country: hotel.country,
    price_per_night: hotel.price_per_night,
    amenities: hotel.amenities,
    travel_style: hotel.travel_style,
    luxury_level: hotel.luxury_level,
    best_season: hotel.best_season
  })}.
Return ONLY a JSON object: {"score": <integer 0-100 match score>, "reason": "<one persuasive sentence, max 30 words, explaining why this hotel fits this traveller>"}`;

  const content = await geminiGenerate({
    systemInstruction: 'You are Luxora AI, a luxury travel concierge. You output strict JSON only, no markdown fences.',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    json: true,
    temperature: 0.4
  });
  return JSON.parse(content);
}

// Multi-day itinerary for a stay
async function generateItinerary({ hotelName, city, country, days, purpose }) {
  const prompt = `Create a ${days}-day luxury travel itinerary for a stay at "${hotelName}" in ${city}, ${country}.
Trip purpose: ${purpose || 'general leisure'}.
Return ONLY JSON: {"itinerary": [{"day": 1, "title": "short theme", "activities": ["activity 1", "activity 2", "activity 3"]}, ...]}
Keep each activity under 12 words. Make it specific to the destination and hotel category.`;

  const content = await geminiGenerate({
    systemInstruction: 'You are Luxora AI, a luxury travel concierge. You output strict JSON only, no markdown fences.',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    json: true,
    temperature: 0.7
  });
  return JSON.parse(content);
}

// Packing checklist
async function generatePackingList({ city, climate, days, purpose }) {
  const prompt = `Generate a packing checklist for a ${days}-day luxury trip to ${city} (climate: ${climate}), trip purpose: ${purpose || 'leisure'}.
Return ONLY JSON: {"categories": [{"name": "Clothing", "items": ["item1","item2"]}, {"name":"Essentials","items":[...]}, {"name":"Extras","items":[...]}]}`;

  const content = await geminiGenerate({
    systemInstruction: 'You are Luxora AI, a luxury travel concierge. You output strict JSON only, no markdown fences.',
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    json: true,
    temperature: 0.5
  });
  return JSON.parse(content);
}

// Free-form concierge chat with conversation history + hotel/trip context
async function conciergeReply({ message, history = [], context = {} }) {
  const systemInstruction = `You are the Luxora AI Concierge, a warm and knowledgeable luxury travel assistant embedded in the Luxora AI platform.
You help travellers plan trips, choose hotels, build itineraries, suggest restaurants and attractions, adjust plans for weather, and answer packing questions.
Be concise, specific, and confident. Never mention that you are an AI language model or that you are built on Gemini. Context about the current trip/hotel if any: ${JSON.stringify(context)}`;

  const contents = [
    ...history.slice(-8).map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  return geminiGenerate({ systemInstruction, contents, temperature: 0.8 });
}

module.exports = { explainMatch, generateItinerary, generatePackingList, conciergeReply };
