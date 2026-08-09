const pool = require('../config/db');

exports.list = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT hotels.* FROM favorites JOIN hotels ON hotels.id = favorites.hotel_id
       WHERE favorites.user_id = ? ORDER BY favorites.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.add = async (req, res) => {
  try {
    const { hotelId } = req.body;
    await pool.query(
      'INSERT IGNORE INTO favorites (user_id, hotel_id) VALUES (?, ?)',
      [req.user.id, hotelId]
    );
    res.status(201).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await pool.query('DELETE FROM favorites WHERE user_id = ? AND hotel_id = ?', [req.user.id, req.params.hotelId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
