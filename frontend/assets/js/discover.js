let currentHotels = [];

async function loadHotels() {
  const grid = document.getElementById('discover-grid');
  const countEl = document.getElementById('results-count');
  grid.innerHTML = '<div class="loader">Loading luxury stays...</div>';

  const params = {};
  const category = document.getElementById('filter-category').value;
  const sort = document.getElementById('filter-sort').value;
  const q = document.getElementById('filter-search').value;
  if (category) params.category = category;
  if (sort) params.sort = sort;
  if (q) params.q = q;

  try {
    const { hotels, count } = await HotelsAPI.list(params);
    currentHotels = hotels;
    countEl.textContent = `${count} luxury stays found`;
    renderGrid(hotels);

    const prefs = getPrefs();
    if (prefs && !sort) {
      await personalizeAndResort(hotels);
    }
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">Could not load hotels. (${err.message})</div>`;
  }
}

function renderGrid(hotels) {
  const grid = document.getElementById('discover-grid');
  grid.innerHTML = hotels.map(h => `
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
    </a>`).join('') || '<div class="empty-state">No stays match these filters yet.</div>';
}

async function personalizeAndResort(hotels) {
  const prefs = getPrefs();
  const MAX_LIVE_CALLS = 5;

  hotels.forEach(h => {
    const cached = getCachedMatch(h.id, prefs);
    const badge = document.getElementById(`badge-${h.id}`);
    if (badge && !cached) badge.textContent = 'AI thinking...';
  });

  const toScoreLive = [];
  const scoreById = {};

  for (const h of hotels) {
    const cached = getCachedMatch(h.id, prefs);
    if (cached) {
      scoreById[h.id] = cached;
    } else if (toScoreLive.length < MAX_LIVE_CALLS) {
      toScoreLive.push(h);
    }
  }

  const results = await Promise.allSettled(
    toScoreLive.map(async h => {
      const r = await AIAPI.match(h.id, prefs);
      setCachedMatch(h.id, prefs, r);
      return { id: h.id, ...r };
    })
  );
  results.forEach(r => {
    if (r.status === 'fulfilled') scoreById[r.value.id] = r.value;
  });

  const resorted = [...hotels].sort((a, b) => {
    const sa = scoreById[a.id] ? scoreById[a.id].score : a.ai_match_score;
    const sb = scoreById[b.id] ? scoreById[b.id].score : b.ai_match_score;
    return sb - sa;
  });

  renderGrid(resorted);
  resorted.forEach(h => {
    const badge = document.getElementById(`badge-${h.id}`);
    if (!badge) return;
    const result = scoreById[h.id];
    if (result) {
      badge.textContent = `${result.score}% AI Match`;
      badge.title = result.reason;
    } else {
      badge.textContent = `${h.ai_match_score}% AI Match`;
    }
  });
}

async function loadCategoryOptions() {
  const select = document.getElementById('filter-category');
  try {
    const categories = await HotelsAPI.categories();
    select.innerHTML = '<option value="">All Categories</option>' +
      categories.map(c => `<option value="${c.category}">${c.category}</option>`).join('');
  } catch (err) { /* ignore */ }
}

document.addEventListener('DOMContentLoaded', () => {
  const initialQ = qs('q');
  if (initialQ) document.getElementById('filter-search').value = initialQ;
  loadCategoryOptions().then(loadHotels);

  document.getElementById('filter-category').addEventListener('change', loadHotels);
  document.getElementById('filter-sort').addEventListener('change', loadHotels);
  document.getElementById('filter-search-btn').addEventListener('click', loadHotels);
});