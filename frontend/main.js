// ── main.js ── Page logic for Blood Connect ──

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  updateNavAuth();
  initHamburger();

  if (page === 'register') initRegister();
  if (page === 'login')    initLogin();
  if (page === 'dashboard') initDashboard();
  if (page === 'search')   initSearch();
  if (page === 'contact')  initContact();
  if (page === 'emergency') initEmergency();
  if (page === 'admin')    initAdmin();
});

// ── NAV AUTH STATE ──
function updateNavAuth() {
  const token = localStorage.getItem('bc_token');
  const user  = JSON.parse(localStorage.getItem('bc_user') || 'null');
  const guestLinks = document.querySelectorAll('.nav-guest');
  const authLinks  = document.querySelectorAll('.nav-auth');

  guestLinks.forEach(el => el.style.display = token ? 'none' : '');
  authLinks.forEach(el  => el.style.display = token ? '' : 'none');

  const nameEl = document.querySelectorAll('.nav-user-name');
  nameEl.forEach(el => { if (user) el.textContent = user.name?.split(' ')[0] || 'User'; });
}

// ── HAMBURGER ──
function initHamburger() {
  const btn  = document.getElementById('hamburger');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;
  btn.addEventListener('click', () => menu.classList.toggle('open'));
}

// ── REGISTER ──
function initRegister() {
  redirectIfLoggedIn('dashboard.html');
  const form = document.getElementById('registerForm');
  if (!form) return;

  

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setLoading('registerBtn', true);

    const data = {
      name:         form.name.value.trim(),
      email:        form.email.value.trim(),
      password:     form.password.value,
      mobile:       form.mobile.value.trim(),
      bloodGroup:   form.bloodGroup.value,
      age:          Number(form.age.value),
      gender:       form.gender.value,
      city:         form.city.value.trim(),
      address:      form.address.value.trim(),
      availability: form.availability.value,
    };

    if (!data.name || !data.email || !data.password || !data.bloodGroup || !data.city) {
      showAlert('registerAlert', 'Please fill in all required fields.');
      setLoading('registerBtn', false);
      return;
    }

    if (data.password.length < 6) {
      showAlert('registerAlert', 'Password must be at least 6 characters.');
      setLoading('registerBtn', false);
      return;
    }

    try {
      const res = await API.register(data);
      if (res.success) {
        showAlert('registerAlert', 'Registration successful! Redirecting to login...', 'success');
        setTimeout(() => window.location.href = 'login.html', 2000);
      } else {
        showAlert('registerAlert', res.message || 'Registration failed. Try again.');
      }
    } catch {
      showAlert('registerAlert', 'Server error. Please try again later.');
    }

    setLoading('registerBtn', false);
  });
}

// ── LOGIN ──
function initLogin() {
  redirectIfLoggedIn('dashboard.html');
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setLoading('loginBtn', true);

    const data = {
      email:    form.email.value.trim(),
      password: form.password.value,
    };

    try {
      const res = await API.login(data);
      if (res.success) {
        localStorage.setItem('bc_token', res.token);
        localStorage.setItem('bc_user', JSON.stringify(res.user));
        showAlert('loginAlert', 'Login successful! Redirecting...', 'success');
        setTimeout(() => window.location.href = 'dashboard.html', 1200);
      } else {
        showAlert('loginAlert', res.message || 'Invalid email or password.');
      }
    } catch {
      showAlert('loginAlert', 'Server error. Please try again later.');
    }

    setLoading('loginBtn', false);
  });
}

// ── DASHBOARD ──
async function initDashboard() {
  if (!requireAuth()) return;
  const user = JSON.parse(localStorage.getItem('bc_user') || 'null');
  if (!user) return;

  // Greet
  const greet = document.getElementById('dashGreet');
  if (greet) greet.textContent = `Welcome back, ${user.name?.split(' ')[0] || 'Donor'}! 👋`;

  // Fill profile
  const fields = ['name','email','mobile','bloodGroup','age','gender','city','address'];
  fields.forEach(f => {
    const el = document.getElementById(`prof_${f}`);
    if (el) el.textContent = user[f] || '—';
  });

  // Blood badge
  const bg = document.getElementById('prof_bloodBadge');
  if (bg) bg.textContent = user.bloodGroup || '—';

  // Availability badge
  const avail = document.getElementById('prof_availability');
  if (avail) {
    avail.className = `status-badge ${user.availability === 'Available' ? 'status-available' : 'status-unavailable'}`;
    avail.textContent = user.availability || 'Available';
  }

  // Toggle availability
  const toggleBtn = document.getElementById('toggleAvailability');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', async () => {
      const cur = user.availability === 'Available' ? 'Not Available' : 'Available';
      try {
        const res = await API.updateAvailability(cur);
        if (res.success) {
          user.availability = cur;
          localStorage.setItem('bc_user', JSON.stringify(user));
          if (avail) {
            avail.className = `status-badge ${cur === 'Available' ? 'status-available' : 'status-unavailable'}`;
            avail.textContent = cur;
          }
          toggleBtn.textContent = cur === 'Available' ? 'Mark Unavailable' : 'Mark Available';
        }
      } catch { /* silent */ }
    });
    toggleBtn.textContent = user.availability === 'Available' ? 'Mark Unavailable' : 'Mark Available';
  }
}

// ── SEARCH ──
async function initSearch() {
  const form = document.getElementById('searchForm');
  const results = document.getElementById('searchResults');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setLoading('searchBtn', true);

    const bg   = form.bloodGroup.value;
    const city = form.city.value.trim();

    if (!bg && !city) {
      showAlert('searchAlert', 'Please enter a blood group or city to search.', 'info');
      setLoading('searchBtn', false);
      return;
    }

    try {
      const res = await API.searchDonors(bg, city);
      if (res.success) {
        renderDonors(res.donors || [], results);
      } else {
        results.innerHTML = '<p class="no-results"><span class="icon">🔍</span><br>No donors found.</p>';
      }
    } catch {
      showAlert('searchAlert', 'Error fetching donors. Check if server is running.');
    }

    setLoading('searchBtn', false);
  });
}

function renderDonors(donors, container) {
  if (!donors.length) {
    container.innerHTML = `
      <div class="no-results">
        <div class="icon">🩸</div>
        <p>No donors found for your search criteria.</p>
        <p style="font-size:.85rem; margin-top:.5rem;">Try a different blood group or city.</p>
      </div>`;
    return;
  }

  container.innerHTML = donors.map(d => `
    <div class="donor-card">
      <div class="donor-top">
        <div>
          <div class="donor-name">${d.name}</div>
          <div class="donor-city">📍 ${d.city}</div>
        </div>
        <div class="blood-badge">${d.bloodGroup}</div>
      </div>
      <span class="status-badge ${d.availability === 'Available' ? 'status-available' : 'status-unavailable'}">
        ${d.availability || 'Available'}
      </span>
      <div class="donor-details">
        <span class="detail-chip">👤 ${d.gender || '—'}</span>
        <span class="detail-chip">🎂 ${d.age || '—'} yrs</span>
        <span class="detail-chip">📱 ${d.mobile || '—'}</span>
      </div>
    </div>`).join('');
}

// ── CONTACT ──
function initContact() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setLoading('contactBtn', true);

    const data = {
      name:    form.name.value.trim(),
      email:   form.email.value.trim(),
      subject: form.subject.value.trim(),
      message: form.message.value.trim(),
    };

    if (!data.name || !data.email || !data.message) {
      showAlert('contactAlert', 'Please fill in all required fields.');
      setLoading('contactBtn', false);
      return;
    }

    try {
      const res = await API.submitContact(data);
      if (res.success) {
        showAlert('contactAlert', 'Message sent successfully! We\'ll get back to you soon.', 'success');
        form.reset();
      } else {
        showAlert('contactAlert', res.message || 'Failed to send message.');
      }
    } catch {
      showAlert('contactAlert', 'Server error. Please try again.');
    }

    setLoading('contactBtn', false);
  });
}

// ── EMERGENCY ──
function initEmergency() {
  console.log("🔥 initEmergency CALLED");

  const form = document.getElementById('emergencyForm');
  if (!form) return;
  form.addEventListener('submit', (e) => {
  e.preventDefault();

  console.log("🔥 FORM SUBMIT TRIGGERED");

  console.log("contactName:", form.contactName.value);
  console.log("contactPhone:", form.contactPhone.value);
  console.log("city:", form.city.value);
});

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setLoading('emergencyBtn', true);

    const data = {
      // patientName: form.patientName.value.trim(),
      // bloodGroup:  form.bloodGroup.value,
      // units:       Number(form.units.value),
      // hospital:    form.hospital.value.trim(),
      // city:        form.city.value.trim(),
      // contactName: form.contactName.value.trim(),
      // contactPhone: form.contactPhone.value.trim(),
      // message:     form.message.value.trim(),

       patientName: form.querySelector('[name="patientName"]').value.trim(),
    bloodGroup: form.querySelector('[name="bloodGroup"]').value,
    units: Number(form.querySelector('[name="units"]').value),
    hospital: form.querySelector('[name="hospital"]').value.trim(),
    city: form.querySelector('[name="city"]').value.trim(),
    contactName: form.querySelector('[name="contactName"]').value.trim(),
    contactPhone: form.querySelector('[name="contactPhone"]').value.trim(),
    message: form.querySelector('[name="message"]').value.trim(),
    };

   

    if (!data.patientName || !data.bloodGroup || !data.hospital || !data.contactPhone) {
      showAlert('emergencyAlert', 'Please fill in all required fields.');
      setLoading('emergencyBtn', false);
      return;
    }

    try {
      const res = await API.submitEmergency(data);
      if (res.success) {
        showAlert('emergencyAlert', '🚨 Emergency request submitted! Donors will be notified.', 'success');
        form.reset();
      } else {
        showAlert('emergencyAlert', res.message || 'Failed to submit request.');
      }
    } catch {
      showAlert('emergencyAlert', 'Server error. Please try again.');
    }

    setLoading('emergencyBtn', false);
  });
}

// ── ADMIN ──
async function initAdmin() {
  const token = localStorage.getItem('bc_token');
  const user  = JSON.parse(localStorage.getItem('bc_user') || 'null');
  if (!token || user?.role !== 'admin') {
    window.location.href = 'login.html';
    return;
  }

  // Load initial tab
  loadAdminTab('users');

  document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      loadAdminTab(tab.dataset.tab);
    });
  });
}

async function loadAdminTab(tab) {
  const body = document.getElementById('adminTableBody');
  const head = document.getElementById('adminTableHead');
  const count = document.getElementById('adminCount');
  if (!body || !head) return;

  body.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted)"><span class="loading"></span></td></tr>';

  try {
    let res, rows = '', headers = '';

    if (tab === 'users') {
      res = await API.adminGetUsers();
      headers = '<th>Name</th><th>Email</th><th>Blood</th><th>City</th><th>Mobile</th><th>Age</th><th>Status</th>';
      rows = (res.users || []).map(u => `
        <tr>
          <td>${u.name}</td>
          <td>${u.email}</td>
          <td><span class="blood-badge" style="font-size:.8rem;padding:.2rem .6rem">${u.bloodGroup}</span></td>
          <td>${u.city}</td>
          <td>${u.mobile}</td>
          <td>${u.age}</td>
          <td><span class="status-badge ${u.availability === 'Available' ? 'status-available' : 'status-unavailable'}">${u.availability}</span></td>
        </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--text-muted)">No users yet</td></tr>';
      if (count) count.textContent = `${res.users?.length || 0} users`;
    }

    if (tab === 'emergency') {
      res = await API.adminGetEmergency();
      headers = '<th>Patient</th><th>Blood</th><th>Units</th><th>Hospital</th><th>City</th><th>Contact</th><th>Date</th>';
      rows = (res.requests || []).map(r => `
        <tr>
          <td>${r.patientName}</td>
          <td><span class="blood-badge" style="font-size:.8rem;padding:.2rem .6rem">${r.bloodGroup}</span></td>
          <td>${r.units}</td>
          <td>${r.hospital}</td>
          <td>${r.city}</td>
          <td>${r.contactPhone}</td>
          <td>${new Date(r.createdAt).toLocaleDateString()}</td>
        </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--text-muted)">No requests yet</td></tr>';
      if (count) count.textContent = `${res.requests?.length || 0} requests`;
    }

    if (tab === 'contacts') {
      res = await API.adminGetContacts();
      headers = '<th>Name</th><th>Email</th><th>Subject</th><th>Message</th><th>Date</th><th></th><th></th>';
      rows = (res.messages || []).map(m => `
        <tr>
          <td>${m.name}</td>
          <td>${m.email}</td>
          <td>${m.subject || '—'}</td>
          <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${m.message}</td>
          <td>${new Date(m.createdAt).toLocaleDateString()}</td>
          <td></td><td></td>
        </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--text-muted)">No messages yet</td></tr>';
      if (count) count.textContent = `${res.messages?.length || 0} messages`;
    }

    head.innerHTML = headers;
    body.innerHTML = rows;

  } catch {
    body.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted)">Error loading data</td></tr>';
  }
}