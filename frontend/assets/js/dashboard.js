async function loadDashboard() {
  if (!Auth.isLoggedIn()) { window.location.href = 'login.html'; return; }
  const user = Auth.getUser();
  document.getElementById('dash-username').textContent = user.full_name;

  try {
    const bookings = await BookingsAPI.mine();
    document.getElementById('stat-trips').textContent = bookings.length;
    const upcoming = bookings.filter(b => new Date(b.check_in) >= new Date());
    document.getElementById('stat-upcoming').textContent = upcoming.length;
    const spent = bookings.reduce((s, b) => s + Number(b.total_amount), 0);
    document.getElementById('stat-spent').textContent = money(spent);

    const list = document.getElementById('bookings-list');
    list.innerHTML = bookings.length ? bookings.map(b => `
      <div class="room-card">
        <img src="${encodeImgPath(b.cover_image)}" onerror="placeholderOnError(this,'160x120')" />
        <div class="room-info">
          <h4>${b.hotel_name}</h4>
          <div class="room-tags">
            <span>${b.city}, ${b.country}</span>
            <span>${new Date(b.check_in).toLocaleDateString()} - ${new Date(b.check_out).toLocaleDateString()}</span>
          </div>
          <p class="text-muted" style="font-size:12px">Ref: ${b.booking_ref} · ${b.booking_status}</p>
        </div>
        <div class="room-price"><div class="amount">${money(b.total_amount)}</div></div>
      </div>`).join('') : '<div class="empty-state">No trips booked yet. Start exploring the collections.</div>';
  } catch (err) {
    document.getElementById('bookings-list').innerHTML = `<div class="empty-state">${err.message}</div>`;
  }

  try {
    const favorites = await FavoritesAPI.list();
    document.getElementById('stat-favorites').textContent = favorites.length;
    const favList = document.getElementById('favorites-list');
    favList.innerHTML = favorites.length ? favorites.map(h => `
      <a class="card" href="hotel-details.html?slug=${h.slug}">
        <div class="card-image-wrap"><img src="${encodeImgPath(h.cover_image)}" onerror="placeholderOnError(this)" /></div>
        <div class="card-body"><h3>${h.hotel_name}</h3><div class="location">${h.city}, ${h.country}</div></div>
      </a>`).join('') : '<div class="empty-state">No favorites saved yet.</div>';
  } catch (err) { /* ignore */ }
}

document.addEventListener('DOMContentLoaded', loadDashboard);
