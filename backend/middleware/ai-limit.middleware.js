// Daily AI allowance per visitor, so one person cannot use up the whole free Gemini quota.
// Counted in MySQL, because hosted functions do not share memory.
const crypto = require('crypto');
const pool = require('../config/db');

const LIMITS = {
  match: { guest: 30, user: 60 }, // scores load by themselves while browsing
  chat: { guest: 15, user: 50 }   // concierge, itinerary and packing list
};

let tableReady = null;
function ensureTable() {
  if (!tableReady) {
    tableReady = pool.query(
      `CREATE TABLE IF NOT EXISTS ai_usage (
        visitor CHAR(64) NOT NULL,
        day DATE NOT NULL,
        calls INT NOT NULL DEFAULT 0,
        PRIMARY KEY (visitor, day)
      )`
    ).catch((err) => { tableReady = null; throw err; });
  }
  return tableReady;
}

const aiLimit = (kind) => async (req, res, next) => {
  try {
    await ensureTable();
    const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.ip).split(',')[0].trim();
    const who = req.user ? `user:${req.user.id}` : `guest:${ip}`;
    // Hashed, so no IP address is stored
    const visitor = crypto.createHmac('sha256', process.env.JWT_SECRET || 'luxora').update(`${kind}:${who}`).digest('hex');
    const day = new Date().toISOString().slice(0, 10);

    await pool.query(
      'INSERT INTO ai_usage (visitor, day, calls) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE calls = calls + 1',
      [visitor, day]
    );
    const [[row]] = await pool.query('SELECT calls FROM ai_usage WHERE visitor = ? AND day = ?', [visitor, day]);

    if (row.calls > LIMITS[kind][req.user ? 'user' : 'guest']) {
      const text = req.user
        ? "You have reached today's AI limit. Please come back tomorrow."
        : "You have reached today's free AI limit. Log in to continue.";
      // The chat shows a reply, the other features show the error text
      return req.path === '/concierge'
        ? res.json({ reply: text, ai_generated: false })
        : res.status(429).json({ error: text });
    }
  } catch (err) {
    console.error('AI limit skipped:', err.message);
  }
  next();
};

module.exports = aiLimit;