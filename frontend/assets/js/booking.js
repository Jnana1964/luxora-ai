let bookingHotel = null;
let bookingRoom = null;

function computeNights() {
  const ci = document.getElementById('check-in').value;
  const co = document.getElementById('check-out').value;
  if (!ci || !co) return 0;
  const nights = Math.round((new Date(co) - new Date(ci)) / 86400000);
  return nights > 0 ? nights : 0;
}

function updateSummary() {
  if (!bookingHotel) return;
  const rate = bookingRoom ? bookingRoom.price_per_night : bookingHotel.price_per_night;
  const nights = computeNights() || 1;
  const roomCharges = rate * nights;
  const taxes = Math.round(roomCharges * 0.12);
  const total = roomCharges + taxes;

  document.getElementById('sum-nights').textContent = `${money(rate, bookingHotel.currency)} × ${nights} nights`;
  document.getElementById('sum-room-charges').textContent = money(roomCharges, bookingHotel.currency);
  document.getElementById('sum-taxes').textContent = money(taxes, bookingHotel.currency);
  document.getElementById('sum-total').textContent = money(total, bookingHotel.currency);
}

// Keeps what the visitor typed while they log in. Lives in this tab only and is cleared after booking.
const DRAFT_KEY = 'luxora_booking_draft';
const DRAFT_FIELDS = ['check-in', 'check-out', 'guests', 'guest-name', 'guest-email', 'guest-phone'];

function saveDraft() {
  const draft = { payment: document.querySelector('input[name="payment_method"]:checked').value };
  DRAFT_FIELDS.forEach(id => { draft[id] = document.getElementById(id).value; });
  try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch {}
}

function restoreDraft() {
  let draft = {};
  try { draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY)) || {}; } catch {}
  DRAFT_FIELDS.forEach(id => { if (draft[id]) document.getElementById(id).value = draft[id]; });
  const pay = document.querySelector(`input[name="payment_method"][value="${draft.payment || 'card'}"]`);
  if (pay) pay.checked = true;

  const user = Auth.isLoggedIn() && Auth.getUser();
  if (user) {
    const name = document.getElementById('guest-name');
    const email = document.getElementById('guest-email');
    if (!name.value) name.value = user.full_name || '';
    if (!email.value) email.value = user.email || '';
  }
}

async function loadBookingContext() {
  const hotelId = qs('hotelId');
  const roomId = qs('roomId');
  try {
    const { hotels } = await HotelsAPI.list();
    bookingHotel = hotels.find(h => String(h.id) === String(hotelId));
    if (!bookingHotel) throw new Error('Hotel not found');

    document.getElementById('sum-hotel-name').textContent = bookingHotel.hotel_name;
    document.getElementById('sum-hotel-location').textContent = `${bookingHotel.city}, ${bookingHotel.country}`;
    document.getElementById('sum-hotel-image').src = encodeImgPath(bookingHotel.cover_image);
    document.getElementById('sum-hotel-image').onerror = function () { placeholderOnError(this, '160x120'); };

    if (roomId) {
      const full = await HotelsAPI.getBySlug(bookingHotel.slug);
      bookingRoom = full.rooms.find(r => String(r.id) === String(roomId));
      if (bookingRoom) document.getElementById('sum-room-name').textContent = bookingRoom.room_name;
    }
    updateSummary();
  } catch (err) {
    document.getElementById('booking-root').innerHTML = `<div class="empty-state">Could not load booking details. (${err.message})</div>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  restoreDraft();
  loadBookingContext();
  document.getElementById('booking-form').addEventListener('input', saveDraft);
  document.getElementById('check-in').addEventListener('change', updateSummary);
  document.getElementById('check-out').addEventListener('change', updateSummary);

  if (!Auth.isLoggedIn()) {
    document.getElementById('guest-name').closest('form').insertAdjacentHTML('afterbegin',
      `<div class="ai-panel"><p>You'll need to <a href="login.html" style="color:var(--gold)">log in</a> before confirming this booking.</p></div>`);
  }

  document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('booking-error');
    errEl.textContent = '';

    if (!Auth.isLoggedIn()) { saveDraft(); Auth.goLogin(); return; }

    const check_in = document.getElementById('check-in').value;
    const check_out = document.getElementById('check-out').value;
    const guests = parseInt(document.getElementById('guests').value, 10) || 1;
    const payment_method = document.querySelector('input[name="payment_method"]:checked').value;

    if (!check_in || !check_out) { errEl.textContent = 'Please select check-in and check-out dates.'; return; }

    try {
      const payload = {
        hotelId: bookingHotel.id,
        roomId: bookingRoom ? bookingRoom.id : null,
        check_in, check_out, guests, payment_method
      };
      const booking = await BookingsAPI.create(payload);
      try { sessionStorage.removeItem(DRAFT_KEY); } catch {}
      window.location.href = `confirmation.html?ref=${booking.booking_ref}`;
    } catch (err) {
      if (!Auth.isLoggedIn()) { saveDraft(); Auth.goLogin(); return; }
      errEl.textContent = err.message;
    }
  });
});