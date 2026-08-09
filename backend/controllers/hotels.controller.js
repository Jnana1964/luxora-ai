const pool = require('../config/db');

exports.list = async (req, res) => {
  try {
    const { category, country, minPrice, maxPrice, family_friendly, adults_only, pet_friendly, featured, trending, sort, q } = req.query;
    const where = [];
    const params = [];

    if (category) { where.push('category = ?'); params.push(category); }
    if (country) { where.push('country = ?'); params.push(country); }
    if (minPrice) { where.push('price_per_night >= ?'); params.push(minPrice); }
    if (maxPrice) { where.push('price_per_night <= ?'); params.push(maxPrice); }
    if (family_friendly) { where.push('family_friendly = ?'); params.push(family_friendly === 'true' ? 1 : 0); }
    if (adults_only) { where.push('adults_only = ?'); params.push(adults_only === 'true' ? 1 : 0); }
    if (pet_friendly) { where.push('pet_friendly = ?'); params.push(pet_friendly === 'true' ? 1 : 0); }
    if (featured) { where.push('featured = ?'); params.push(featured === 'true' ? 1 : 0); }
    if (trending) { where.push('trending = ?'); params.push(trending === 'true' ? 1 : 0); }
    if (q) { where.push('(hotel_name LIKE ? OR city LIKE ? OR country LIKE ? OR category LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }

    let orderBy = 'ai_match_score DESC';
    if (sort === 'price_asc') orderBy = 'price_per_night ASC';
    if (sort === 'price_desc') orderBy = 'price_per_night DESC';
    if (sort === 'rating') orderBy = 'rating DESC';
    if (sort === 'newest') orderBy = 'created_at DESC';

    const sql = `SELECT * FROM hotels ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${orderBy}`;
    const [rows] = await pool.query(sql, params);
    res.json({ count: rows.length, hotels: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.categories = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT category, COUNT(*) as count, MIN(price_per_night) as from_price
       FROM hotels GROUP BY category ORDER BY category`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBySlug = async (req, res) => {
  try {
    const [[hotel]] = await pool.query('SELECT * FROM hotels WHERE slug = ?', [req.params.slug]);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });

    const [rooms] = await pool.query('SELECT * FROM rooms WHERE hotel_id = ?', [hotel.id]);
    const [reviews] = await pool.query(
      `SELECT reviews.id, rating, title, comment, reviews.created_at, users.full_name
       FROM reviews JOIN users ON users.id = reviews.user_id
       WHERE hotel_id = ? ORDER BY reviews.created_at DESC LIMIT 20`,
      [hotel.id]
    );
    res.json({ ...hotel, rooms, reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.similar = async (req, res) => {
  try {
    const [[hotel]] = await pool.query('SELECT * FROM hotels WHERE slug = ?', [req.params.slug]);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
    const [rows] = await pool.query(
      'SELECT * FROM hotels WHERE category = ? AND id != ? ORDER BY ai_match_score DESC LIMIT 4',
      [hotel.category, hotel.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
