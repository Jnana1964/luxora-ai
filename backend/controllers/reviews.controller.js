const pool = require('../config/db');

exports.listForHotel = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT reviews.*, users.full_name FROM reviews
       JOIN users ON users.id = reviews.user_id
       WHERE hotel_id = ? ORDER BY reviews.created_at DESC`,
      [req.params.hotelId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { hotelId, rating, title, comment } = req.body;
    if (!hotelId || !rating) return res.status(400).json({ error: 'hotelId and rating are required' });
    const [result] = await pool.query(
      'INSERT INTO reviews (user_id, hotel_id, rating, title, comment) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, hotelId, rating, title || null, comment || null]
    );
    const [[agg]] = await pool.query('SELECT AVG(rating) as avgRating, COUNT(*) as cnt FROM reviews WHERE hotel_id = ?', [hotelId]);
    await pool.query('UPDATE hotels SET rating = ?, review_count = ? WHERE id = ?', [agg.avgRating, agg.cnt, hotelId]);
    res.status(201).json({ id: result.insertId, success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
