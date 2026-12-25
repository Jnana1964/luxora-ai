// Gemini API service - powers all AI features (match explanation, itinerary, concierge chat, packing list)
// Uses Google's Generative Language REST API directly (no SDK dependency needed beyond node-fetch).
const fetch = require('node-fetch');

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
// Tried in order: Google has closed older models to some accounts, so a 404 moves on to the next one.
const MODELS = [...new Set([MODEL, 'gemini-3.5-flash-lite', 'gemini-3.8-flash'])];
const modelUrl = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

async function geminiGenerate({ systemInstruction, contents, temperature = 0.6, json = false }) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not set in .env');
  }

  const body = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: 8192, // thinking tokens count here; 1024 cut the JSON short
      ...(json ? { responseMimeType: 'application/json' } : {})
    }
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

    let res;
  for (const model of MODELS) {
    try {
      res = await fetch(modelUrl(model), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify(body),
        timeout: 15000
      });
    } catch (err) {
      console.error(`Gemini ${model} did not answer:`, err.message);
      continue;
    }
    if (res.ok || ![404, 429, 500, 502, 503, 504].includes(res.status)) break;
    console.error(`Gemini ${model} returned ${res.status}, trying the next model`);
  }
  if (!res) throw new Error('No Gemini model could be reached');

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

// The chat window shows plain text, so markdown symbols are removed. Anything far too long is cut at a sentence or line end.
const MAX_REPLY_CHARS = 480;
function tidyReply(text) {
  let t = text
    .replace(/\*\*|__|`/g, '')
    .replace(/^\s*#+\s*/gm, '')
    .replace(/^\s*[*•-]\s+/gm, '')
    .replace(/\*/g, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
  const limit = /^Day 2\b/m.test(t) ? 1200 : MAX_REPLY_CHARS; // room for one line per day
  if (t.length > limit) {
    const cut = t.slice(0, limit);
    const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '), cut.lastIndexOf('\n') - 1);
    t = end > 80 ? cut.slice(0, end + 1).trim() : cut.replace(/\s+\S*$/, '') + '...';
  }
  return t;
}

// Free-form concierge chat with conversation history + hotel/trip context
async function conciergeReply({ message, history = [], context = {}, hotels = [] }) {
  const catalogue = hotels.map(h => `${h.hotel_name} | ${h.category} | ${h.city}, ${h.country} | INR ${Number(h.price_per_night)} per night`).join('\n');
  const systemInstruction = `You are the Luxora AI Concierge, the travel assistant in a small chat window on the Luxora AI website.

LENGTH, the most important rule:
- Reply in 1 to 2 short sentences, 35 words at most.
- Only when the traveller asks for an itinerary: one line per day, "Day 1: ...", 10 words at most per line, then stop.
- Ask at most one question per reply. Never ask a list of questions.

STYLE:
- Plain text only. No asterisks, bullets, headings or other markdown.
- Be warm and specific. Answer first. No compliments about the destination and no filler.
- If the traveller gives a short answer such as "4", read it as the answer to your last question.

FACTS:
- These are the only hotels on Luxora. Recommend at most 2 at a time, by exact name:
${catalogue || '(list unavailable, point the traveller to the Discover page)'}
- If Luxora has no hotel in the place they want, say so in a few words and offer the closest match from the list.
- You cannot book, reserve, pay or email anything, so never offer to. To book, they open the hotel page and press Check Availability.
- Never mention that you are an AI language model or that you are built on Gemini.

Page the traveller is on, if any: ${JSON.stringify(context).slice(0, 500)}`;

  const contents = [
    ...history.slice(-8).filter(h => h && typeof h.content === 'string').map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content.slice(0, 2000) }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  return tidyReply(await geminiGenerate({ systemInstruction, contents, temperature: 0.5 }));
}

module.exports = { explainMatch, generateItinerary, generatePackingList, conciergeReply };