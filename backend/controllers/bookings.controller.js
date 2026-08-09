const pool = require('../config/db');

function generateBookingRef() {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `LXAI-${rand}`;
}

exports.create = async (req, res) => {
  try {
    const { hotelId, roomId, check_in, check_out, guests, payment_method } = req.body;
    const [[hotel]] = await pool.query('SELECT * FROM hotels WHERE id = ?', [hotelId]);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });

    let nightlyRate = hotel.price_per_night;
    if (roomId) {
      const [[room]] = await pool.query('SELECT * FROM rooms WHERE id = ?', [roomId]);
      if (room) nightlyRate = room.price_per_night;
    }

    const nights = Math.max(1, Math.round((new Date(check_out) - new Date(check_in)) / 86400000));
    const room_charges = nightlyRate * nights;
    const taxes_fees = Math.round(room_charges * 0.12);
    const total_amount = room_charges + taxes_fees;
    const booking_ref = generateBookingRef();

    const [result] = await pool.query(
      `INSERT INTO bookings (booking_ref, user_id, hotel_id, room_id, check_in, check_out, guests, room_charges, taxes_fees, total_amount, payment_method, payment_status, booking_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', 'confirmed')`,
      [booking_ref, req.user.id, hotelId, roomId || null, check_in, check_out, guests || 1, room_charges, taxes_fees, total_amount, payment_method || 'card']
    );

    res.status(201).json({
      id: result.insertId, booking_ref, hotel_id: hotelId, room_id: roomId || null,
      check_in, check_out, guests: guests || 1, room_charges, taxes_fees, total_amount,
      hotel_name: hotel.hotel_name, city: hotel.city, country: hotel.country
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.myBookings = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT bookings.*, hotels.hotel_name, hotels.city, hotels.country, hotels.cover_image
       FROM bookings JOIN hotels ON hotels.id = bookings.hotel_id
       WHERE bookings.user_id = ? ORDER BY bookings.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getByRef = async (req, res) => {
  try {
    const [[booking]] = await pool.query(
      `SELECT bookings.*, hotels.hotel_name, hotels.city, hotels.country, hotels.cover_image
       FROM bookings JOIN hotels ON hotels.id = bookings.hotel_id
       WHERE booking_ref = ?`,
      [req.params.ref]
    );
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
