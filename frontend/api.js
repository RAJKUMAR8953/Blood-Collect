// ── api.js ── All API calls to backend ──

const API_BASE = 'http://localhost:5000/api';

// Get stored token
const getToken = () => localStorage.getItem('bc_token');
const getUser  = () => JSON.parse(localStorage.getItem('bc_user') || 'null');

// Auth headers
const authHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getToken()}`
});

// ── AUTH ──
const API = {

 

  async register(data) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.message || 'Register failed');
  }

  return result;
},


  async login(data) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.message || 'Login failed');
  }

  return result;
},

  async adminLogin(data) {
    const res = await fetch(`${API_BASE}/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async getProfile() {
    const res = await fetch(`${API_BASE}/users/profile`, { headers: authHeaders() });
    return res.json();
  },

  // ── DONORS ──
  async searchDonors(bloodGroup, city) {
    const params = new URLSearchParams();
    if (bloodGroup) params.set('bloodGroup', bloodGroup);
    if (city)       params.set('city', city);
    const res = await fetch(`${API_BASE}/donors/search?${params}`);
    return res.json();
  },

  // ── EMERGENCY ──
  async submitEmergency(data) {
    const res = await fetch(`${API_BASE}/emergency`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // ── CONTACT ──
  async submitContact(data) {
    const res = await fetch(`${API_BASE}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // ── ADMIN ──
  async adminGetUsers() {
    const res = await fetch(`${API_BASE}/admin/users`, { headers: authHeaders() });
    return res.json();
  },

  async adminGetEmergency() {
    const res = await fetch(`${API_BASE}/admin/emergency`, { headers: authHeaders() });
    return res.json();
  },

  async adminGetContacts() {
    const res = await fetch(`${API_BASE}/admin/contacts`, { headers: authHeaders() });
    return res.json();
  },

  // ── UPDATE PROFILE ──
  async updateAvailability(status) {
    const res = await fetch(`${API_BASE}/users/availability`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ availability: status })
    });
    return res.json();
  }
};

// ── UI HELPERS ──
function showAlert(id, msg, type = 'error') {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `alert alert-${type} show`;
  el.innerHTML = `<span>${type === 'success' ? '✅' : type === 'info' ? 'ℹ️' : '❌'}</span> ${msg}`;
  setTimeout(() => el.classList.remove('show'), 5000);
}

function setLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  if (loading) {
    btn.dataset.text = btn.innerHTML;
    btn.innerHTML = '<span class="loading"></span> Please wait...';
    btn.disabled = true;
  } else {
    btn.innerHTML = btn.dataset.text || 'Submit';
    btn.disabled = false;
  }
}

// Protect pages that need auth
function requireAuth() {
  if (!getToken()) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

// Redirect if already logged in
function redirectIfLoggedIn(page = 'dashboard.html') {
  if (getToken()) window.location.href = page;
}

function logout() {
  localStorage.removeItem('bc_token');
  localStorage.removeItem('bc_user');
  window.location.href = 'index.html';
}