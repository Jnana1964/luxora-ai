// Luxora AI - shared API client
// Change API_BASE to your deployed backend URL (e.g. https://your-app.onrender.com/api)
const API_BASE = window.LUXORA_API_BASE || 'http://localhost:5000/api';

const Auth = {
  getToken: () => localStorage.getItem('luxora_token'),
  setSession: (token, user) => {
    localStorage.setItem('luxora_token', token);
    localStorage.setItem('luxora_user', JSON.stringify(user));
  },
  getUser: () => {
    try { return JSON.parse(localStorage.getItem('luxora_user')); } catch { return null; }
  },
  isLoggedIn: () => !!localStorage.getItem('luxora_token'),
  logout: () => {
    localStorage.removeItem('luxora_token');
    localStorage.removeItem('luxora_user');
    window.location.href = 'login.html';
  }
};

async function apiRequest(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = Auth.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const HotelsAPI = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/hotels${qs ? '?' + qs : ''}`);
  },
  categories: () => apiRequest('/hotels/categories'),
  getBySlug: (slug) => apiRequest(`/hotels/${slug}`),
  similar: (slug) => apiRequest(`/hotels/${slug}/similar`)
};

const AuthAPI = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  me: () => apiRequest('/auth/me', { auth: true })
};

const BookingsAPI = {
  create: (payload) => apiRequest('/bookings', { method: 'POST', body: payload, auth: true }),
  mine: () => apiRequest('/bookings/mine', { auth: true }),
  getByRef: (ref) => apiRequest(`/bookings/${ref}`)
};

const FavoritesAPI = {
  list: () => apiRequest('/favorites', { auth: true }),
  add: (hotelId) => apiRequest('/favorites', { method: 'POST', body: { hotelId }, auth: true }),
  remove: (hotelId) => apiRequest(`/favorites/${hotelId}`, { method: 'DELETE', auth: true })
};

const AIAPI = {
  match: (hotelId, preferences) => apiRequest('/ai/match', { method: 'POST', body: { hotelId, preferences } }),
  itinerary: (hotelId, days, purpose) => apiRequest('/ai/itinerary', { method: 'POST', body: { hotelId, days, purpose } }),
  packingList: (hotelId, days, purpose) => apiRequest('/ai/packing-list', { method: 'POST', body: { hotelId, days, purpose } }),
  concierge: (message, history, context) => apiRequest('/ai/concierge', { method: 'POST', body: { message, history, context } })
};

function money(amount, currency = 'INR') {
  const symbol = currency === 'INR' ? '₹' : currency + ' ';
  return symbol + Number(amount).toLocaleString('en-IN');
}

function qs(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function placeholderOnError(img, size = '400x300') {
  img.onerror = null;
  img.src = `https://placehold.co/${size}/16140f/d4af6a?text=Luxora+AI`;
}

// Hotel photo paths come from the "LUXORA UPLOADS/HOTEL {n}/..." folder and contain
// spaces (e.g. "LUXORA UPLOADS/HOTEL 3/COVER 3.jpeg"). Browsers need those encoded,
// but the filenames themselves must never be changed - encode each path segment only.
function encodeImgPath(path) {
  if (!path) return path;
  return path.split('/').map(encodeURIComponent).join('/');
}
function getPrefs() {
  try { return JSON.parse(localStorage.getItem('luxora_prefs') || 'null'); } catch { return null; }
}

let __aiLiveCallCount = 0;
const AI_LIVE_CALL_LIMIT = 5;

function applyRealAIMatch(hotels) {
  const prefs = getPrefs();
  if (!prefs) return;

  hotels.forEach(async (h) => {
    const badge = document.getElementById(`badge-${h.id}`);
    if (!badge) return;

    const cached = getCachedMatch(h.id, prefs);
    if (cached) {
      badge.textContent = `${cached.score}% AI Match`;
      badge.title = cached.reason;
      return;
    }

    if (__aiLiveCallCount >= AI_LIVE_CALL_LIMIT) return;
    __aiLiveCallCount++;

    badge.textContent = 'AI thinking...';
    try {
      const r = await AIAPI.match(h.id, prefs);
      setCachedMatch(h.id, prefs, r);
      badge.textContent = `${r.score}% AI Match`;
      badge.title = r.reason;
    } catch (err) {
      badge.textContent = `${h.ai_match_score}% AI Match`;
    }
  });
}
function getCachedMatch(hotelId, prefs) {
  const sig = JSON.stringify(prefs);
  const raw = localStorage.getItem('luxora_ai_cache');
  if (!raw) return null;
  try {
    const cache = JSON.parse(raw);
    const entry = cache[hotelId];
    if (entry && entry.sig === sig) return entry;
  } catch {}
  return null;
}

function setCachedMatch(hotelId, prefs, result) {
  const sig = JSON.stringify(prefs);
  const raw = localStorage.getItem('luxora_ai_cache');
  let cache = {};
  try { cache = raw ? JSON.parse(raw) : {}; } catch {}
  cache[hotelId] = { ...result, sig };
  localStorage.setItem('luxora_ai_cache', JSON.stringify(cache));
}