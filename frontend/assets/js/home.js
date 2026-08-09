async function loadCategories() {
  const grid = document.getElementById('collections-grid');
  try {
    const categories = await HotelsAPI.categories();
    const { hotels } = await HotelsAPI.list({ featured: 'true' });
    const coverByCategory = {};
    hotels.forEach(h => { if (!coverByCategory[h.category]) coverByCategory[h.category] = h; });

    const missing = categories.filter(c => !coverByCategory[c.category]);
    if (missing.length) {
      const { hotels: all } = await HotelsAPI.list();
      all.forEach(h => { if (!coverByCategory[h.category]) coverByCategory[h.category] = h; });
    }

    const covers = [];
    grid.innerHTML = categories.map(c => {
      const cover = coverByCategory[c.category];
      if (!cover) return '';
      covers.push(cover);
      return `
        <a class="card" href="hotel-details.html?slug=${cover.slug}">
          <div class="card-image-wrap">
            <img src="${encodeImgPath(cover.cover_image)}" alt="${c.category}" onerror="placeholderOnError(this)" />
            <span class="badge" id="badge-${cover.id}">${cover.ai_match_score}% AI Match</span>
          </div>
          <div class="card-body">
            <div class="category">${c.category}</div>
            <h3>${cover.hotel_name}</h3>
            <div class="location">${cover.city}, ${cover.country}</div>
            <div class="card-footer">
              <div class="price"><span class="amount">${money(c.from_price, cover.currency)}</span> <span class="unit">/ night from</span></div>
              <span class="text-secondary" style="font-size:12px">${c.count} ${c.count === 1 ? 'stay' : 'stays'}</span>
            </div>
          </div>
        </a>`;
    }).join('');

    applyRealAIMatch(covers);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">Could not load collections. Is the backend running? (${err.message})</div>`;
  }
}

async function loadTrending() {
  const grid = document.getElementById('trending-grid');
  if (!grid) return;
  try {
    const { hotels } = await HotelsAPI.list({ trending: 'true' });
    const top = hotels.slice(0, 4);
    grid.innerHTML = top.map(hotelCardHTML).join('');
    applyRealAIMatch(top);
  } catch (err) {
    grid.innerHTML = '';
  }
}

function hotelCardHTML(h) {
  return `
    <a class="card" href="hotel-details.html?slug=${h.slug}">
      <div class="card-image-wrap">
        <img src="${encodeImgPath(h.cover_image)}" alt="${h.hotel_name}" onerror="placeholderOnError(this)" />
        <span class="badge" id="badge-${h.id}">${h.ai_match_score}% AI Match</span>
      </div>
      <div class="card-body">
        <div class="category">${h.category}</div>
        <h3>${h.hotel_name}</h3>
        <div class="location">${h.city}, ${h.country}</div>
        <div class="card-footer">
          <div class="price"><span class="amount">${money(h.price_per_night, h.currency)}</span> <span class="unit">/ night</span></div>
          <div class="rating"><span class="star">★</span> ${h.rating}</div>
        </div>
      </div>
    </a>`;
}

document.addEventListener('DOMContentLoaded', () => {
  loadCategories();
  loadTrending();

  const searchBtn = document.getElementById('design-journey-btn');
  if (searchBtn) {
    searchBtn.addEventListener('click', () => {
      const dest = document.getElementById('search-destination').value;
      const purpose = document.getElementById('search-purpose').value;
      const guests = document.getElementById('search-guests').value;
      localStorage.setItem('luxora_prefs', JSON.stringify({ purpose, guests, destination: dest || null }));
      window.location.href = `discover.html${dest ? '?q=' + encodeURIComponent(dest) : ''}`;
    });
  }
});