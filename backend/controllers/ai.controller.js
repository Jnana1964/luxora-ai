const pool = require('../config/db');
const ai = require('../services/gemini.service');

async function fallback(res, computed, err) {
  console.error('Gemini AI error, using fallback:', err.message);
  return res.json({ ...computed, ai_generated: false });
}

exports.matchExplanation = async (req, res) => {
  const { hotelId, preferences = {} } = req.body;
  try {
    const [[hotel]] = await pool.query('SELECT * FROM hotels WHERE id = ?', [hotelId]);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    try {
      const result = await ai.explainMatch(hotel, preferences);
      return res.json({ ...result, ai_generated: true });
    } catch (err) {
      return fallback(res, { score: hotel.ai_match_score, reason: hotel.ai_match_reason }, err);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.itinerary = async (req, res) => {
  const { hotelId, days = 3, purpose = 'leisure' } = req.body;
  try {
    const [[hotel]] = await pool.query('SELECT * FROM hotels WHERE id = ?', [hotelId]);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    try {
      const result = await ai.generateItinerary({
        hotelName: hotel.hotel_name, city: hotel.city, country: hotel.country, days, purpose
      });
      return res.json({ ...result, ai_generated: true });
    } catch (err) {
      const generic = {
        itinerary: Array.from({ length: days }, (_, i) => ({
          day: i + 1,
          title: i === 0 ? 'Arrival and settling in' : i === days - 1 ? 'Farewell and departure' : 'Exploration day',
          activities: ['Breakfast at the hotel', `Explore ${hotel.nearest_attraction}`, 'Sunset by the pool']
        }))
      };
      return fallback(res, generic, err);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.packingList = async (req, res) => {
  const { hotelId, days = 3, purpose = 'leisure' } = req.body;
  try {
    const [[hotel]] = await pool.query('SELECT * FROM hotels WHERE id = ?', [hotelId]);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    try {
      const result = await ai.generatePackingList({ city: hotel.city, climate: hotel.climate, days, purpose });
      return res.json({ ...result, ai_generated: true });
    } catch (err) {
      const generic = { categories: [
        { name: 'Clothing', items: ['Comfortable travel wear', 'Weather-appropriate layers', 'Swimwear'] },
        { name: 'Essentials', items: ['Passport & ID', 'Chargers & adapters', 'Sunscreen'] },
        { name: 'Extras', items: ['Camera', 'Reading material', 'Light daypack'] }
      ]};
      return fallback(res, generic, err);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.concierge = async (req, res) => {
  const { message, history = [], context = {} } = req.body;
  if (!message) return res.status(400).json({ error: 'message is required' });
  try {
    const reply = await ai.conciergeReply({ message, history, context });
    res.json({ reply, ai_generated: true });
  } catch (err) {
    console.error('Concierge AI error:', err.message);
    res.json({
      reply: "I'm having trouble reaching the AI service right now. Please check that GEMINI_API_KEY is set in the backend .env file, or try again shortly.",
      ai_generated: false
    });
  }
};
