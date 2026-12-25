const pool = require('../config/db');
const ai = require('../services/gemini.service');

async function fallback(res, computed, err) {
  console.error('Gemini AI error, using fallback:', err.message);
  return res.json({ ...computed, ai_generated: false });
}

// These endpoints are public, so keep a request from asking for a huge plan.
const clampDays = (d) => Math.min(14, Math.max(1, parseInt(d, 10) || 3));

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
  const { hotelId } = req.body;
  const days = clampDays(req.body.days);
  const purpose = String(req.body.purpose || 'leisure').slice(0, 60);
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
  const { hotelId } = req.body;
  const days = clampDays(req.body.days);
  const purpose = String(req.body.purpose || 'leisure').slice(0, 60);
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
  const { context = {} } = req.body;
  const message = String(req.body.message || '').slice(0, 2000);
  if (!message) return res.status(400).json({ error: 'message is required' });
  try {
    const [hotels] = await pool.query('SELECT hotel_name, category, city, country, price_per_night FROM hotels');
    const reply = await ai.conciergeReply({ message, hotels, history: Array.isArray(req.body.history) ? req.body.history.slice(0, -1) : [], context });   
    res.json({ reply, ai_generated: true });
  } catch (err) {
    console.error('Concierge AI error:', err.message);
    res.json({
      reply: "I'm having trouble reaching the AI service right now. Please try again in a minute. Meanwhile, the Discover page lists every stay.",
      ai_generated: false
    });
  }
};
