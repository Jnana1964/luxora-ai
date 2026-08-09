let currentHotel = null;

function imgTag(src, alt) {
  return `<img src="${encodeImgPath(src)}" alt="${alt}" onerror="placeholderOnError(this)" />`;
}

async function loadHotel() {
  const slug = qs('slug');
  const root = document.getElementById('detail-root');
  if (!slug) { root.innerHTML = '<div class="empty-state">No hotel specified.</div>'; return; }

  try {
    const hotel = await HotelsAPI.getBySlug(slug);
    currentHotel = hotel;
    window.LUXORA_PAGE_CONTEXT = { hotel: hotel.hotel_name, city: hotel.city, category: hotel.category };
    renderHotel(hotel);
    loadAIMatch(hotel);
  } catch (err) {
    root.innerHTML = `<div class="empty-state">Could not load this hotel. (${err.message})</div>`;
  }
}

function renderHotel(h) {
  document.title = `${h.hotel_name} — Luxora AI`;

  document.getElementById('gallery').innerHTML = `
    <div class="g-main">${imgTag(h.cover_image, h.hotel_name)}</div>
    ${imgTag(h.lobby_image, 'Lobby')}
    ${imgTag(h.room_image, 'Room')}
    ${imgTag(h.pool_image, 'Pool')}
    ${imgTag(h.restaurant_image, 'Restaurant')}
  `;

  document.getElementById('hotel-category').textContent = h.category;
  document.getElementById('hotel-name').textContent = h.hotel_name;
  document.getElementById('hotel-location').textContent = `${h.city}, ${h.country}`;
  document.getElementById('hotel-rating').textContent = `★ ${h.rating} (${h.review_count} reviews)`;
  document.getElementById('hotel-price').textContent = money(h.price_per_night, h.currency);
  document.getElementById('hotel-about').textContent = h.long_description;

  const amenities = Array.isArray(h.amenities) ? h.amenities : JSON.parse(h.amenities || '[]');
  document.getElementById('amenity-grid').innerHTML = amenities.map(a => `<div class="amenity-item">✦ ${a}</div>`).join('');

  document.getElementById('info-airport').textContent = h.nearest_airport;
  document.getElementById('info-attraction').textContent = h.nearest_attraction;
  document.getElementById('info-season').textContent = h.best_season;
  document.getElementById('info-checkin').textContent = h.check_in;
  document.getElementById('info-checkout').textContent = h.check_out;
  document.getElementById('info-cancellation').textContent = h.cancellation_policy;

  document.getElementById('cta-rooms').href = `rooms.html?slug=${h.slug}`;

  const reviewsEl = document.getElementById('reviews-list');
  reviewsEl.innerHTML = (h.reviews || []).length
    ? h.reviews.map(r => `
        <div class="room-card" style="align-items:flex-start">
          <div class="room-info">
            <h4>${r.full_name} <span class="text-muted" style="font-weight:400;font-size:12px">★ ${r.rating}</span></h4>
            <p class="text-secondary" style="font-size:13px">${r.comment || ''}</p>
          </div>
        </div>`).join('')
    : '<p class="text-muted">No reviews yet — be the first to stay and share your experience.</p>';
}

async function loadAIMatch(hotel) {
  const panel = document.getElementById('ai-match-text');
  try {
    const prefs = JSON.parse(localStorage.getItem('luxora_prefs') || '{}');
    const { score, reason } = await AIAPI.match(hotel.id, prefs);
    panel.textContent = reason;
    document.getElementById('match-score-pill').textContent = `${score}% AI Match`;
  } catch (err) {
    panel.textContent = hotel.ai_match_reason;
  }
}

async function generateItinerary() {
  const box = document.getElementById('itinerary-output');
  box.innerHTML = '<div class="loader">Building your itinerary...</div>';
  try {
    const days = parseInt(document.getElementById('itinerary-days').value, 10) || 3;
    const purpose = document.getElementById('itinerary-purpose').value;
    const { itinerary } = await AIAPI.itinerary(currentHotel.id, days, purpose);
    box.innerHTML = itinerary.map(d => `
      <div class="room-card" style="align-items:flex-start">
        <div class="room-info">
          <h4>Day ${d.day}: ${d.title}</h4>
          <ul style="padding-left:18px;color:var(--text-secondary);font-size:13px;line-height:1.8">
            ${d.activities.map(a => `<li>${a}</li>`).join('')}
          </ul>
        </div>
      </div>`).join('');
  } catch (err) {
    box.innerHTML = `<div class="empty-state">Could not generate itinerary. (${err.message})</div>`;
  }
}

async function generatePacking() {
  const box = document.getElementById('packing-output');
  box.innerHTML = '<div class="loader">Building your packing list...</div>';
  try {
    const days = parseInt(document.getElementById('itinerary-days').value, 10) || 3;
    const { categories } = await AIAPI.packingList(currentHotel.id, days);
    box.innerHTML = categories.map(c => `
      <div class="room-card" style="align-items:flex-start">
        <div class="room-info">
          <h4>${c.name}</h4>
          <ul style="padding-left:18px;color:var(--text-secondary);font-size:13px;line-height:1.8">
            ${c.items.map(i => `<li>${i}</li>`).join('')}
          </ul>
        </div>
      </div>`).join('');
  } catch (err) {
    box.innerHTML = `<div class="empty-state">Could not generate packing list. (${err.message})</div>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadHotel();
  document.getElementById('gen-itinerary-btn').addEventListener('click', generateItinerary);
  document.getElementById('gen-packing-btn').addEventListener('click', generatePacking);
});
