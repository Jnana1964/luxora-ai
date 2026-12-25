const pool = require('../config/db');

function generateBookingRef() {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `LXAI-${rand}`;
}

exports.create = async (req, res) => {
  try {
    const { hotelId, roomId, check_in, check_out, guests, payment_method } = req.body;
    const iso = /^\d{4}-\d{2}-\d{2}$/;
    if (!iso.test(check_in) || !iso.test(check_out)) return res.status(400).json({ error: 'Please select check-in and check-out dates' });
    if (check_out <= check_in) return res.status(400).json({ error: 'Check-out must be after check-in' });
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10); // allows for time zones
    if (check_in < yesterday) return res.status(400).json({ error: 'Check-in cannot be in the past' });
    const [[hotel]] = await pool.query('SELECT * FROM hotels WHERE id = ?', [hotelId]);
    if (!hotel) return res.status(404).json({ error: 'Hotel not found' });

    let nightlyRate = hotel.price_per_night;
    if (roomId) {
      const [[room]] = await pool.query('SELECT * FROM rooms WHERE id = ? AND hotel_id = ?', [roomId, hotelId]);
      if (!room) return res.status(400).json({ error: 'That room is not part of this hotel' });
      if (guests > room.max_guests) return res.status(400).json({ error: `This room sleeps up to ${room.max_guests} guests` });
      nightlyRate = room.price_per_night;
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
       WHERE booking_ref = ? AND bookings.user_id = ?`,
      [req.params.ref, req.user.id]
    );
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
