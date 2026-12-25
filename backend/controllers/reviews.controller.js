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
    if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ error: 'rating must be between 1 and 5' });
    const [result] = await pool.query(
      'INSERT INTO reviews (user_id, hotel_id, rating, title, comment) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, hotelId, rating, title || null, comment || null]
    );
    // Blend into the seeded rating, so the first review does not reset a hotel from 612 reviews to 1.
    await pool.query(
      'UPDATE hotels SET rating = (rating * review_count + ?) / (review_count + 1), review_count = review_count + 1 WHERE id = ?',
      [rating, hotelId]
    );
    res.status(201).json({ id: result.insertId, success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
