async function loadRooms() {
  const slug = qs('slug');
  const list = document.getElementById('rooms-list');
  try {
    const hotel = await HotelsAPI.getBySlug(slug);
    document.getElementById('rooms-hotel-name').textContent = hotel.hotel_name;
    document.getElementById('rooms-hotel-location').textContent = `${hotel.city}, ${hotel.country}`;

    list.innerHTML = hotel.rooms.map(r => `
      <div class="room-card">
        <img src="${encodeImgPath(r.image)}" alt="${r.room_name}" onerror="placeholderOnError(this, '300x220')" />
        <div class="room-info">
          <h4>${r.room_name}</h4>
          <div class="room-tags">
            <span>🛏 ${r.bed_type}</span>
            <span>👥 ${r.max_guests} Guests</span>
            <span>📐 ${r.size_sqm} m²</span>
          </div>
          <p class="text-muted" style="font-size:13px">${r.description}</p>
        </div>
        <div class="room-price">
          <div class="amount">${money(r.price_per_night, hotel.currency)}</div>
          <div class="unit text-muted" style="font-size:12px">/ night</div>
          <button class="btn btn-gold" style="margin-top:10px" onclick="selectRoom(${hotel.id}, ${r.id})">Select</button>
        </div>
      </div>`).join('');
  } catch (err) {
    list.innerHTML = `<div class="empty-state">Could not load rooms. (${err.message})</div>`;
  }
}

function selectRoom(hotelId, roomId) {
  window.location.href = `booking.html?hotelId=${hotelId}&roomId=${roomId}`;
}

document.addEventListener('DOMContentLoaded', loadRooms);
