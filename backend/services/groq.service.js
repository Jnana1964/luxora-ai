// Groq API service - powers all AI features (match explanation, itinerary, concierge chat, packing list)
// Uses the OpenAI-compatible Groq chat completions endpoint.
const fetch = require('node-fetch');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

async function groqChat(messages, { temperature = 0.6, json = false } = {}) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not set in .env');
  }
  const body = {
    model: MODEL,
    messages,
    temperature,
    max_tokens: 1024
  };
  if (json) body.response_format = { type: 'json_object' };

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Groq API error ${res.status}: ${errText}`);
  }
  const data = await res.json();
  return data.choices[0].message.content;
}

// Why this hotel fits the traveller - returns { score, reason }
async function explainMatch(hotel, preferences) {
  const prompt = `You are Luxora AI, a luxury travel concierge. A traveller has these preferences: ${JSON.stringify(preferences)}.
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

  const content = await groqChat(
    [
      { role: 'system', content: 'You output strict JSON only, no markdown fences.' },
      { role: 'user', content: prompt }
    ],
    { json: true, temperature: 0.4 }
  );
  return JSON.parse(content);
}

// Multi-day itinerary for a stay
async function generateItinerary({ hotelName, city, country, days, purpose }) {
  const prompt = `Create a ${days}-day luxury travel itinerary for a stay at "${hotelName}" in ${city}, ${country}.
Trip purpose: ${purpose || 'general leisure'}.
Return ONLY JSON: {"itinerary": [{"day": 1, "title": "short theme", "activities": ["activity 1", "activity 2", "activity 3"]}, ...]}
Keep each activity under 12 words. Make it specific to the destination and hotel category.`;

  const content = await groqChat(
    [
      { role: 'system', content: 'You output strict JSON only, no markdown fences.' },
      { role: 'user', content: prompt }
    ],
    { json: true, temperature: 0.7 }
  );
  return JSON.parse(content);
}

// Packing checklist
async function generatePackingList({ city, climate, days, purpose }) {
  const prompt = `Generate a packing checklist for a ${days}-day luxury trip to ${city} (climate: ${climate}), trip purpose: ${purpose || 'leisure'}.
Return ONLY JSON: {"categories": [{"name": "Clothing", "items": ["item1","item2"]}, {"name":"Essentials","items":[...]}, {"name":"Extras","items":[...]}]}`;

  const content = await groqChat(
    [
      { role: 'system', content: 'You output strict JSON only, no markdown fences.' },
      { role: 'user', content: prompt }
    ],
    { json: true, temperature: 0.5 }
  );
  return JSON.parse(content);
}

// Free-form concierge chat with conversation history + hotel/trip context
async function conciergeReply({ message, history = [], context = {} }) {
  const systemPrompt = `You are the Luxora AI Concierge, a warm and knowledgeable luxury travel assistant embedded in the Luxora AI platform.
You help travellers plan trips, choose hotels, build itineraries, suggest restaurants and attractions, adjust plans for weather, and answer packing questions.
Be concise, specific, and confident. Never mention that you are an AI language model. Context about the current trip/hotel if any: ${JSON.stringify(context)}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-8).map(h => ({ role: h.role, content: h.content })),
    { role: 'user', content: message }
  ];

  return groqChat(messages, { temperature: 0.75 });
}

module.exports = { explainMatch, generateItinerary, generatePackingList, conciergeReply };
