import { apiRequest, clearStoredSession, getStoredSession, setStoredSession } from './api.js';
import { renderDeptBarChart, renderRiskDonut, renderTrendLineChart } from './charts.js';

const state = {
  session: getStoredSession(),
  authMode: 'login',
  registerRole: 'student',
  tab: 'dashboard',
  dashboard: null,
  courses: [],
  staff: [],
  attendanceRecords: [],
  exams: [],
  results: [],
  resources: [],
  bookings: [],
  catalog: [],
  orders: [],
  studentCourses: [],
  activeReport: null,
  reportType: 'ml_risk',
  notifications: [],
  selectedStudentId: null,
  studentRecs: null,
  whatIf: { attendancePct: 82, recent5Pct: 80, avgScorePct: 76, xpPoints: 650, totalCredits: 11 },
  whatIfResult: null,
  aiChat: [
    {
      role: 'assistant',
      text: 'Welcome to Smart Campus AI Copilot! Ask me for a personalized study plan, at-risk student diagnostics, or an executive campus report.',
      modelUsed: 'Smart Campus ML-Grounded AI Engine'
    }
  ],
  aiSettings: {
    provider: 'auto',
    model: 'gemini-2.5-flash',
    apiKey: ''
  },
  modal: null,
  sidebarOpen: false
};

const appEl = document.getElementById('app');

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function isStaffOrAdmin() {
  return ['admin', 'faculty'].includes(state.session?.user?.role);
}

async function loadAllData() {
  if (!state.session) return;
  try {
    const meRes = await apiRequest('/auth/me');
    if (meRes?.user) {
      state.session.user = meRes.user;
      setStoredSession(state.session.token, meRes.user);
    }
    const [dash, coursesRes, staffRes, attRes, examsRes, resultsRes, resData, ordersData, notifRes] = await Promise.all([
      apiRequest('/dashboard'),
      apiRequest('/courses'),
      apiRequest('/staff'),
      apiRequest('/attendance'),
      apiRequest('/exams'),
      apiRequest('/results'),
      apiRequest('/resources'),
      apiRequest('/orders'),
      apiRequest('/notifications')
    ]);
    state.dashboard = dash;
    state.courses = coursesRes.courses;
    state.staff = staffRes.staff;
    state.attendanceRecords = attRes.records;
    state.exams = examsRes.exams;
    state.results = resultsRes.results;
    state.resources = resData.resources;
    state.bookings = resData.bookings;
    state.catalog = ordersData.catalog;
    state.orders = ordersData.orders;
    state.notifications = notifRes.notifications;

    if (!state.selectedStudentId && dash.students.length) {
      state.selectedStudentId =
        state.session.user.student?.student_id || dash.students[0].student_id;
    }
    if (state.session.user.student?.student_id) {
      const stuDetail = await apiRequest(`/students/${state.session.user.student.student_id}`);
      state.studentCourses = stuDetail.courses || [];
    } else {
      state.studentCourses = [];
    }
    if (!state.activeReport) {
      state.activeReport = await apiRequest(`/reports/${state.reportType}`);
    }
    if (state.selectedStudentId) {
      state.studentRecs = await apiRequest(`/ml/recommendations/${state.selectedStudentId}`);
    }
    if (!state.whatIfResult) {
      state.whatIfResult = await apiRequest('/ml/simulate', {
        method: 'POST',
        body: JSON.stringify(state.whatIf)
      });
    }
  } catch (err) {
    toast(err.message, 'error');
    if (!getStoredSession()) {
      state.session = null;
    }
  }
  render();
}

async function handleLogin(email, password) {
  const errEl = document.getElementById('login-error');
  if (errEl) {
    errEl.style.display = 'none';
    errEl.textContent = '';
  }
  try {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setStoredSession(res.token, res.user);
    state.session = { token: res.token, user: res.user };
    state.selectedStudentId = res.user.student?.student_id || null;
    state.activeReport = null;
    state.tab = 'dashboard';
    toast(`Signed in as ${res.user.name} (${res.user.role})`);
    await loadAllData();
  } catch (err) {
    if (errEl) {
      errEl.textContent = err.message;
      errEl.style.display = 'block';
    }
    toast(err.message, 'error');
  }
}

async function handleRegister(payload) {
  const errEl = document.getElementById('login-error');
  if (errEl) {
    errEl.style.display = 'none';
    errEl.textContent = '';
  }
  if (payload.password !== payload.confirmPassword) {
    const msg = 'Passwords do not match';
    if (errEl) {
      errEl.textContent = msg;
      errEl.style.display = 'block';
    }
    toast(msg, 'error');
    return;
  }
  try {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    setStoredSession(res.token, res.user);
    state.session = { token: res.token, user: res.user };
    state.selectedStudentId = res.user.student?.student_id || null;
    state.activeReport = null;
    state.authMode = 'login';
    state.tab = 'dashboard';
    toast(`Account created! Welcome, ${res.user.name}`);
    await loadAllData();
  } catch (err) {
    if (errEl) {
      errEl.textContent = err.message;
      errEl.style.display = 'block';
    }
    toast(err.message, 'error');
  }
}

function renderAuth() {
  const isRegister = state.authMode === 'register';
  const isStudentReg = state.registerRole === 'student';

  appEl.innerHTML = `
    <div class="site-page">
      <header class="site-nav">
        <div class="site-nav-inner">
          <a href="#top" class="site-brand">
            <div class="logo-badge">SC</div>
            <div>
              <strong>Smart Campus</strong>
              <small>AI &amp; ML Campus Platform</small>
            </div>
          </a>
          <nav class="site-links">
            <a href="#features">Modules</a>
            <a href="#ml-suite">ML &amp; AI</a>
            <a href="#auth-panel">Portal Access</a>
          </nav>
          <div class="site-nav-actions">
            <button type="button" class="btn btn-outline btn-sm" data-auth-mode="login">Sign In</button>
            <button type="button" class="btn btn-primary btn-sm" data-auth-mode="register">Create Account</button>
          </div>
        </div>
      </header>

      <div class="auth-shell" id="top">
        <section class="auth-hero">
          <div class="brand-pill">Smart Campus · AI &amp; ML University Platform</div>
          <h1>Intelligent Campus Operations, <span class="hero-gradient-text">Predictive Analytics</span> &amp; AI Copilot</h1>
          <p>
            A full-stack digital campus platform uniting student records, real-time attendance tracking,
            auto-graded exams, smart facility bookings, campus store orders &amp; payments, and 4 live Machine Learning models.
          </p>
          <div class="hero-cta-row">
            <button type="button" class="btn btn-primary" data-auth-mode="register">Get Started — Create Account</button>
            <button type="button" class="btn btn-outline" data-demo="admin@smartcampus.edu">Launch Live Admin Demo</button>
          </div>
          <div class="hero-feature-grid" id="ml-suite">
            <div class="hero-feature">
              <strong>4 Trained ML Models</strong>
              <span>Logistic Regression Risk, Linear Regression Forecast, Cosine Recommender &amp; Z-Score Anomalies</span>
            </div>
            <div class="hero-feature">
              <strong>Multi-Model AI Copilot</strong>
              <span>Google Gemini, Claude &amp; ChatGPT ready + Live ML-Grounded Fallback Engine</span>
            </div>
            <div class="hero-feature">
              <strong>Orders, Bookings &amp; Payments</strong>
              <span>Smart lab reservations, campus store orders, UPI/Card receipts &amp; CSV/PDF Reports</span>
            </div>
            <div class="hero-feature">
              <strong>Role-Based Portals</strong>
              <span>Dedicated Admin, Faculty &amp; Student workflows with Gamified XP</span>
            </div>
          </div>
          <div class="muted" style="font-size:0.84rem;">
            Seeded demo password: <code>campus123</code>
          </div>
        </section>

        <section class="auth-card-wrap" id="auth-panel">
          <div class="auth-card">
          <div class="auth-tabs">
            <button type="button" class="auth-tab ${!isRegister ? 'active' : ''}" data-auth-mode="login">Sign In</button>
            <button type="button" class="auth-tab ${isRegister ? 'active' : ''}" data-auth-mode="register">Create Account</button>
          </div>
          <h2>${isRegister ? 'Create Smart Campus Account' : 'Sign In to Smart Campus'}</h2>
          <p class="muted">${isRegister ? 'Register a new Student or Faculty account to get started.' : 'Enter credentials or use a one-click role demo account below.'}</p>
          <div id="login-error" style="display:none;margin-bottom:14px;padding:10px 12px;border-radius:8px;background:var(--danger-soft);color:var(--danger);border:1px solid #fecaca;font-size:0.86rem;"></div>
          ${
            !isRegister
              ? `
            <form id="login-form">
              <div class="form-group">
                <label>Campus Email</label>
                <input class="input" type="email" name="email" placeholder="admin@smartcampus.edu" required />
              </div>
              <div class="form-group">
                <label>Password</label>
                <input class="input" type="password" name="password" placeholder="campus123" required />
              </div>
              <button class="btn btn-primary" style="width:100%;" type="submit">Sign In</button>
            </form>

            <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
              <div class="muted" style="font-size:0.8rem;margin-bottom:8px;">One-Click Demo Access:</div>
              <div class="demo-login-grid">
                <button class="btn btn-outline btn-sm" data-demo="admin@smartcampus.edu">Admin</button>
                <button class="btn btn-outline btn-sm" data-demo="vikram.menon@smartcampus.edu">Faculty</button>
                <button class="btn btn-outline btn-sm" data-demo="aarav.sharma@smartcampus.edu">Student</button>
              </div>
            </div>
          `
              : `
            <form id="register-form">
              <div class="form-group">
                <label>Account Role</label>
                <select name="role" id="reg-role-select">
                  <option value="student" ${isStudentReg ? 'selected' : ''}>Student</option>
                  <option value="faculty" ${!isStudentReg ? 'selected' : ''}>Faculty</option>
                </select>
              </div>
              <div class="grid-2" style="margin-bottom:0;">
                <div class="form-group">
                  <label>First Name</label>
                  <input class="input" name="firstName" placeholder="Ananya" required />
                </div>
                <div class="form-group">
                  <label>Last Name</label>
                  <input class="input" name="lastName" placeholder="Verma" required />
                </div>
              </div>
              <div class="form-group">
                <label>Campus Email</label>
                <input class="input" type="email" name="email" placeholder="you@smartcampus.edu" required />
              </div>
              <div class="grid-2" style="margin-bottom:0;">
                <div class="form-group">
                  <label>Department</label>
                  <select name="department">
                    <option value="CSE">CSE</option>
                    <option value="AI & DS">AI &amp; DS</option>
                    <option value="ECE">ECE</option>
                    <option value="IT">IT</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Phone (Optional)</label>
                  <input class="input" name="phone" placeholder="+91-98..." />
                </div>
              </div>
              ${
                isStudentReg
                  ? `
                <div class="grid-2" style="margin-bottom:0;">
                  <div class="form-group">
                    <label>Roll Number</label>
                    <input class="input" name="rollNumber" placeholder="26CSE101" required />
                  </div>
                  <div class="form-group">
                    <label>Year</label>
                    <select name="year">
                      <option value="1">Year 1</option>
                      <option value="2">Year 2</option>
                      <option value="3" selected>Year 3</option>
                      <option value="4">Year 4</option>
                    </select>
                  </div>
                </div>
              `
                  : `
                <div class="form-group">
                  <label>Designation</label>
                  <input class="input" name="designation" value="Assistant Professor" placeholder="Associate Professor" required />
                </div>
              `
              }
              <div class="grid-2" style="margin-bottom:0;">
                <div class="form-group">
                  <label>Password (min 6)</label>
                  <input class="input" type="password" name="password" minlength="6" placeholder="••••••" required />
                </div>
                <div class="form-group">
                  <label>Confirm Password</label>
                  <input class="input" type="password" name="confirmPassword" minlength="6" placeholder="••••••" required />
                </div>
              </div>
              <button class="btn btn-primary" style="width:100%;" type="submit">Create Account</button>
            </form>
          `
          }
          </div>
        </section>
      </div>

      <section class="site-section" id="features">
        <div class="stats-strip">
          <div class="stat-tile"><strong>4</strong><span>Trained ML Engines</span></div>
          <div class="stat-tile"><strong>11</strong><span>Interactive Campus Modules</span></div>
          <div class="stat-tile"><strong>3</strong><span>Role-Based Portals</span></div>
          <div class="stat-tile"><strong>14</strong><span>Relational Database Tables</span></div>
        </div>

        <div class="section-head">
          <h2>Everything Your Smart Campus Needs</h2>
          <p>Built on a clean Controller → Service → DAO → Database architecture for real-time academic tracking and campus operations.</p>
        </div>

        <div class="showcase-grid">
          <div class="showcase-card">
            <span class="badge badge-info">Academics</span>
            <h3>Attendance &amp; Self Check-In</h3>
            <p>Faculty bulk marking plus one-click student check-in (+10 XP) with automatic ML high-risk notifications.</p>
          </div>
          <div class="showcase-card">
            <span class="badge badge-success">Assessments</span>
            <h3>Exams &amp; Auto-Grading</h3>
            <p>Schedule assessments, record marks, compute letter grades (O–F) automatically, and forecast upcoming scores.</p>
          </div>
          <div class="showcase-card">
            <span class="badge badge-ai">Commerce</span>
            <h3>Bookings, Orders &amp; Payments</h3>
            <p>Reserve smart labs and order lab kits, canteen meals, and prints with UPI/Wallet/Card and TXN-SC receipts.</p>
          </div>
          <div class="showcase-card">
            <span class="badge badge-info">Predictions</span>
            <h3>Interactive ML What-If Lab</h3>
            <p>Test how attendance, recent trend, and XP changes impact predicted grades and dropout risk in real time.</p>
          </div>
          <div class="showcase-card">
            <span class="badge badge-ai">Generative AI</span>
            <h3>Multi-LLM Campus Copilot</h3>
            <p>Generate study plans, risk diagnostics, and alert drafts using Gemini, ChatGPT, Claude, or offline ML AI.</p>
          </div>
          <div class="showcase-card">
            <span class="badge badge-warning">Administration</span>
            <h3>Reports &amp; Notifications Center</h3>
            <p>Export CSV or printable PDF reports for attendance, grades, ML risks, and payments alongside targeted alerts.</p>
          </div>
        </div>
      </section>

      <footer class="site-footer">
        Smart Campus · AI &amp; ML Campus Management Website · Sign in above or create a Student/Faculty account to explore all modules.
      </footer>
    </div>
  `;

  document.querySelectorAll('[data-auth-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.authMode = btn.dataset.authMode;
      renderAuth();
      document.getElementById('auth-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  document.getElementById('reg-role-select')?.addEventListener('change', (e) => {
    state.registerRole = e.target.value;
    renderAuth();
  });

  document.getElementById('login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    handleLogin(fd.get('email'), fd.get('password'));
  });

  document.getElementById('register-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    handleRegister(payload);
  });

  document.querySelectorAll('[data-demo]').forEach((btn) => {
    btn.addEventListener('click', () => handleLogin(btn.dataset.demo, 'campus123'));
  });
}

function renderDashboardTab() {
  const d = state.dashboard;
  if (!d) return '<div class="card">Loading campus telemetry...</div>';
  const s = d.summary;

  return `
    <div class="kpi-grid">
      <div class="card kpi-card">
        <div class="kpi-label">Total Enrolled Students</div>
        <div class="kpi-value">${s.totalStudents}</div>
        <div class="kpi-sub">Across ${d.departmentStats.length} departments · ${s.totalCourses} active courses</div>
      </div>
      <div class="card kpi-card">
        <div class="kpi-label">Mean Campus Attendance</div>
        <div class="kpi-value" style="color:var(--primary);">${s.avgAttendancePct}%</div>
        <div class="kpi-sub">Tracked across ${d.dailyTrend.length} recent class dates</div>
      </div>
      <div class="card kpi-card">
        <div class="kpi-label">Mean Exam Performance</div>
        <div class="kpi-value" style="color:var(--success);">${s.avgScorePct}%</div>
        <div class="kpi-sub">ML R² Forecaster: ${d.models.performancePredictor.r2Score}</div>
      </div>
      <div class="card kpi-card">
        <div class="kpi-label">ML High-Risk Alerts</div>
        <div class="kpi-value" style="color:var(--danger);">${s.highRiskCount}</div>
        <div class="kpi-sub">${s.moderateRiskCount} Moderate · ${s.anomalyCount} Statistical Anomalies</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Campus Attendance Trend</h3>
          <span class="badge badge-info">Real-Time SQLite</span>
        </div>
        ${renderTrendLineChart(d.dailyTrend)}
      </div>
      <div class="card">
        <div class="card-header">
          <h3>ML Risk Classification Breakdown</h3>
          <span class="badge badge-ai">Logistic Regression (${d.models.attendanceRiskModel.trainingAccuracyPct}% Acc)</span>
        </div>
        ${renderRiskDonut({ low: s.lowRiskCount, moderate: s.moderateRiskCount, high: s.highRiskCount })}
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Department Performance Overview</h3>
        </div>
        ${renderDeptBarChart(d.departmentStats)}
      </div>
      <div class="card">
        <div class="card-header">
          <h3>Gamified Student Leaderboard</h3>
          <span class="badge badge-success">Engagement XP</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>#</th><th>Student</th><th>Dept</th><th>XP</th><th>Badge</th></tr></thead>
            <tbody>
              ${d.leaderboard
                .map(
                  (st, i) => `
                <tr>
                  <td><strong>${i + 1}</strong></td>
                  <td>${esc(st.first_name)} ${esc(st.last_name)}</td>
                  <td>${esc(st.department)}</td>
                  <td><strong>${st.xp_points} XP</strong></td>
                  <td><span class="badge badge-info">${esc(st.badge)}</span></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Z-Score Anomaly &amp; Early-Warning Watchlist</h3>
        <button class="btn btn-accent btn-sm" id="btn-goto-ai">Ask AI Copilot to Draft Alerts</button>
      </div>
      ${
        d.anomalies.length
          ? `<div class="table-wrap"><table>
              <thead><tr><th>Student</th><th>Dept</th><th>Severity</th><th>Attendance Z</th><th>Detected Signals</th></tr></thead>
              <tbody>
                ${d.anomalies
                  .map(
                    (a) => `
                  <tr>
                    <td><strong>${esc(a.name)}</strong> (${esc(a.roll_number)})</td>
                    <td>${esc(a.department)}</td>
                    <td><span class="badge ${a.severity === 'Critical' ? 'badge-high' : 'badge-moderate'}">${esc(a.severity)}</span></td>
                    <td>${a.attendanceZ}</td>
                    <td>${a.reasons.map((r) => esc(r)).join(' · ')}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table></div>`
          : '<p class="muted">No statistical anomalies detected.</p>'
      }
    </div>
  `;
}

function renderStudentsTab() {
  const students = state.dashboard?.students || [];
  return `
    <div class="card" style="margin-bottom:18px;">
      <div class="card-header">
        <h3>Student Directory &amp; ML Predictions (${students.length})</h3>
        <div class="row">
          <input class="input" id="student-search" placeholder="Search name, roll no, dept..." style="width:230px;" />
          ${isStaffOrAdmin() ? '<button class="btn btn-primary" id="btn-open-add-student">+ Add Student</button>' : ''}
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Roll No</th><th>Name</th><th>Dept / Year</th><th>Attendance</th>
              <th>Avg Score</th><th>Predicted Next</th><th>ML Risk</th><th>XP</th><th>Action</th>
            </tr>
          </thead>
          <tbody id="students-tbody">
            ${students
              .map(
                (s) => `
              <tr data-search="${esc(`${s.first_name} ${s.last_name} ${s.roll_number} ${s.department}`.toLowerCase())}">
                <td><strong>${esc(s.roll_number)}</strong></td>
                <td>${esc(s.first_name)} ${esc(s.last_name)}<br><small class="muted">${esc(s.email)}</small></td>
                <td>${esc(s.department)} · Yr ${s.year}</td>
                <td><strong>${s.attendance_pct}%</strong></td>
                <td>${s.avg_score_pct}%</td>
                <td><strong>${s.ml.predictedScore}</strong> (${esc(s.ml.predictedGrade)})</td>
                <td><span class="badge badge-${s.ml.riskTier.toLowerCase()}">${esc(s.ml.riskTier)} (${s.ml.riskProbability}%)</span></td>
                <td>${s.xp_points}</td>
                <td><button class="btn btn-outline btn-sm" data-inspect-student="${s.student_id}">ML Profile</button></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Faculty &amp; Staff Directory (${state.staff.length})</h3>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Department</th><th>Role</th><th>Courses Assigned</th></tr></thead>
          <tbody>
            ${state.staff
              .map(
                (f) => `
              <tr>
                <td><strong>${esc(f.first_name)} ${esc(f.last_name)}</strong></td>
                <td>${esc(f.email)}</td>
                <td>${esc(f.department)}</td>
                <td><span class="badge badge-info">${esc(f.role)}</span></td>
                <td>${f.course_count}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderCoursesTab() {
  const students = state.dashboard?.students || [];
  const enrolledIds = new Set(state.studentCourses.map((c) => c.course_id));
  const availableCourses = state.courses.filter((c) => !enrolledIds.has(c.course_id));

  return `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Courses Catalog (${state.courses.length})</h3>
          ${isStaffOrAdmin() ? '<button class="btn btn-primary btn-sm" id="btn-open-add-course">+ Add Course</button>' : ''}
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Code</th><th>Course Name</th><th>Dept</th><th>Credits</th><th>Faculty</th><th>Enrolled</th></tr></thead>
            <tbody>
              ${state.courses
                .map(
                  (c) => `
                <tr>
                  <td><strong>${esc(c.course_code)}</strong></td>
                  <td>${esc(c.course_name)}</td>
                  <td>${esc(c.department)}</td>
                  <td>${c.credits}</td>
                  <td>${esc(c.faculty_name || 'TBA')}</td>
                  <td><span class="badge badge-info">${c.enrolled_count}</span></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>${isStaffOrAdmin() ? 'Enroll Student in Course' : `My Enrolled Courses (${state.studentCourses.length})`}</h3>
        </div>
        ${
          isStaffOrAdmin()
            ? `
          <form id="enroll-form">
            <div class="form-group">
              <label>Select Student</label>
              <select name="studentId" required>
                ${students.map((s) => `<option value="${s.student_id}">${esc(s.roll_number)} — ${esc(s.first_name)} ${esc(s.last_name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Select Course</label>
              <select name="courseId" required>
                ${state.courses.map((c) => `<option value="${c.course_id}">${esc(c.course_code)} — ${esc(c.course_name)}</option>`).join('')}
              </select>
            </div>
            <button class="btn btn-primary" type="submit">Enroll Student</button>
          </form>
        `
            : `
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
            ${
              state.studentCourses.length
                ? state.studentCourses
                    .map(
                      (c) => `
                  <div style="padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-alt);" class="row-between">
                    <div>
                      <strong>${esc(c.course_code)} — ${esc(c.course_name)}</strong>
                      <div class="muted" style="font-size:0.8rem;">Faculty: ${esc(c.faculty_name || 'TBA')} · ${c.credits} Credits</div>
                    </div>
                    <span class="badge ${c.course_attendance_pct >= 75 ? 'badge-success' : 'badge-danger'}">${c.course_attendance_pct}% Att</span>
                  </div>
                `
                    )
                    .join('')
                : '<p class="muted">You are not enrolled in any courses yet. Enroll below!</p>'
            }
          </div>
          ${
            availableCourses.length
              ? `
            <form id="enroll-form">
              <div class="form-group">
                <label>Self-Enroll in Another Course</label>
                <select name="courseId" required>
                  ${availableCourses.map((c) => `<option value="${c.course_id}">${esc(c.course_code)} — ${esc(c.course_name)}</option>`).join('')}
                </select>
              </div>
              <button class="btn btn-primary" type="submit">Enroll in Course</button>
            </form>
          `
              : '<span class="badge badge-success">Enrolled in all available courses!</span>'
          }
        `
        }
      </div>
    </div>
  `;
}

function renderAttendanceTab() {
  const today = new Date().toISOString().slice(0, 10);
  const firstCourseId = state.courses[0]?.course_id || '';
  const myStudentId = state.session?.user?.student?.student_id;
  const visibleRecords = myStudentId
    ? state.attendanceRecords.filter((r) => r.student_id === myStudentId)
    : state.attendanceRecords;

  return `
    ${
      myStudentId
        ? `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <h3>Student Self Check-In &amp; Course Attendance</h3>
          <span class="badge badge-ai">+10 Engagement XP per Check-In</span>
        </div>
        <div class="grid-3" style="margin-bottom:0;">
          ${
            state.studentCourses.length
              ? state.studentCourses
                  .map(
                    (c) => `
            <div style="border:1px solid var(--border);border-radius:12px;padding:14px;background:var(--surface-alt);">
              <div class="row-between" style="margin-bottom:6px;">
                <strong>${esc(c.course_code)}</strong>
                <span class="badge ${c.course_attendance_pct >= 75 ? 'badge-success' : 'badge-danger'}">${c.course_attendance_pct}%</span>
              </div>
              <div style="font-weight:600;font-size:0.92rem;margin-bottom:4px;">${esc(c.course_name)}</div>
              <small class="muted" style="display:block;margin-bottom:10px;">Faculty: ${esc(c.faculty_name || 'TBA')}</small>
              <button class="btn btn-primary btn-sm" data-checkin-course="${c.course_id}" style="width:100%;">Mark Today Present (${esc(today)})</button>
            </div>
          `
                  )
                  .join('')
              : `<p class="muted">No enrolled courses found yet. Go to <strong>Courses &amp; Enrollments</strong> to enroll in your classes.</p>`
          }
        </div>
      </div>
    `
        : ''
    }
    ${
      isStaffOrAdmin()
        ? `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <h3>Mark Course Attendance (Auto-Triggers ML Risk Alerts)</h3>
          <span class="badge badge-ai">+10 XP per Present</span>
        </div>
        <div class="row" style="margin-bottom:14px;flex-wrap:wrap;">
          <div style="flex:1;min-width:220px;">
            <label style="font-size:0.8rem;font-weight:600;">Course</label>
            <select id="att-course-select">
              ${state.courses.map((c) => `<option value="${c.course_id}" ${c.course_id === firstCourseId ? 'selected' : ''}>${esc(c.course_code)} — ${esc(c.course_name)}</option>`).join('')}
            </select>
          </div>
          <div style="width:180px;">
            <label style="font-size:0.8rem;font-weight:600;">Session Date</label>
            <input class="input" type="date" id="att-date-input" value="${today}" />
          </div>
          <div style="align-self:flex-end;">
            <button class="btn btn-outline" id="btn-load-roster">Load Enrolled Roster</button>
          </div>
        </div>
        <div id="att-roster-wrap">
          <p class="muted">Click "Load Enrolled Roster" to mark attendance for the selected course and date.</p>
        </div>
      </div>
    `
        : ''
    }

    <div class="card">
      <div class="card-header">
        <h3>${myStudentId ? 'My Attendance Ledger' : 'Recent Attendance Ledger'} (${visibleRecords.length} records)</h3>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Course</th><th>Roll No</th><th>Student</th><th>Status</th></tr></thead>
          <tbody>
            ${visibleRecords
              .slice(0, 45)
              .map(
                (r) => `
              <tr>
                <td>${esc(r.date)}</td>
                <td><strong>${esc(r.course_code)}</strong></td>
                <td>${esc(r.roll_number)}</td>
                <td>${esc(r.student_name)}</td>
                <td><span class="badge ${r.status === 'Present' ? 'badge-success' : r.status === 'Late' ? 'badge-warning' : 'badge-danger'}">${esc(r.status)}</span></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderExamsTab() {
  const students = state.dashboard?.students || [];
  const myStudentId = state.session?.user?.student?.student_id;
  const myStudentObj = myStudentId ? students.find((s) => s.student_id === myStudentId) : null;
  const visibleResults = myStudentId
    ? state.results.filter((r) => r.student_id === myStudentId)
    : state.results;

  return `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Scheduled Exams (${state.exams.length})</h3>
          ${isStaffOrAdmin() ? '<button class="btn btn-primary btn-sm" id="btn-open-add-exam">+ Schedule Exam</button>' : ''}
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Course</th><th>Exam Name</th><th>Date</th><th>Max</th><th>Class Avg</th></tr></thead>
            <tbody>
              ${state.exams
                .map(
                  (e) => `
                <tr>
                  <td><strong>${esc(e.course_code)}</strong></td>
                  <td>${esc(e.exam_name)}</td>
                  <td>${esc(e.exam_date)}</td>
                  <td>${e.total_marks}</td>
                  <td>${e.avg_marks ?? '—'}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>${isStaffOrAdmin() ? 'Record / Update Student Marks' : 'My Academic Performance & ML Forecast'}</h3>
        </div>
        ${
          isStaffOrAdmin()
            ? `
          <form id="result-form">
            <div class="form-group">
              <label>Student</label>
              <select name="studentId" required>
                ${students.map((s) => `<option value="${s.student_id}">${esc(s.roll_number)} — ${esc(s.first_name)} ${esc(s.last_name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Exam</label>
              <select name="examId" required>
                ${state.exams.map((e) => `<option value="${e.exam_id}">${esc(e.course_code)} · ${esc(e.exam_name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Marks Obtained (0 - 100)</label>
              <input class="input" type="number" name="marksObtained" min="0" max="100" value="84" required />
            </div>
            <button class="btn btn-primary" type="submit">Save Result &amp; Recompute Grade</button>
          </form>
        `
            : myStudentObj
            ? `
          <div class="grid-2" style="margin-bottom:12px;">
            <div style="padding:14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);">
              <div class="muted">Current Exam Avg</div>
              <div style="font-size:1.55rem;font-weight:800;">${myStudentObj.avg_score_pct}%</div>
              <small class="muted">${visibleResults.length} graded exams</small>
            </div>
            <div style="padding:14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--border);">
              <div class="muted">ML Predicted Next</div>
              <div style="font-size:1.55rem;font-weight:800;color:var(--primary);">${myStudentObj.ml.predictedScore}/100</div>
              <span class="badge badge-success">Projected Grade ${esc(myStudentObj.ml.predictedGrade)}</span>
            </div>
          </div>
          <div style="padding:12px 14px;border-radius:10px;background:var(--primary-soft);font-size:0.86rem;">
            <strong>Attendance:</strong> ${myStudentObj.attendance_pct}% ·
            <strong>Risk Tier:</strong> ${esc(myStudentObj.ml.riskTier)} (${myStudentObj.ml.riskProbability}%) ·
            <strong>XP:</strong> ${myStudentObj.xp_points}
          </div>
        `
            : '<p class="muted">Your academic performance summary will appear once exams are graded.</p>'
        }
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3>${myStudentId ? 'My Exam Results' : 'Student Exam Results'} (${visibleResults.length})</h3></div>
      ${
        visibleResults.length
          ? `<div class="table-wrap">
              <table>
                <thead><tr><th>Student</th><th>Roll No</th><th>Course</th><th>Exam</th><th>Marks</th><th>Grade</th></tr></thead>
                <tbody>
                  ${visibleResults
                    .slice(0, 50)
                    .map(
                      (r) => `
                    <tr>
                      <td><strong>${esc(r.student_name)}</strong></td>
                      <td>${esc(r.roll_number)}</td>
                      <td>${esc(r.course_code)}</td>
                      <td>${esc(r.exam_name)}</td>
                      <td>${r.marks_obtained} / ${r.total_marks}</td>
                      <td><span class="badge ${r.grade === 'F' ? 'badge-danger' : 'badge-success'}">${esc(r.grade)}</span></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
          : '<p class="muted">No exam results recorded yet.</p>'
      }
    </div>
  `;
}

function renderResourcesTab() {
  const bookables = state.resources.filter((r) => r.is_bookable);
  const materials = state.resources.filter((r) => !r.is_bookable);
  const students = state.dashboard?.students || [];
  const defaultDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  return `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Book Smart Campus Facility (+25 XP)</h3>
          <span class="badge badge-info">Instant Confirmation</span>
        </div>
        <form id="booking-form">
          ${
            isStaffOrAdmin()
              ? `<div class="form-group">
                  <label>Book For Student</label>
                  <select name="studentId">
                    ${students.map((s) => `<option value="${s.student_id}">${esc(s.roll_number)} — ${esc(s.first_name)} ${esc(s.last_name)}</option>`).join('')}
                  </select>
                </div>`
              : ''
          }
          <div class="form-group">
            <label>Smart Facility / Lab</label>
            <select name="resourceId" required>
              ${bookables.map((r) => `<option value="${r.resource_id}">${esc(r.title)} (${r.booking_fee > 0 ? `₹${r.booking_fee}` : 'Free'})</option>`).join('')}
            </select>
          </div>
          <div class="grid-2" style="margin-bottom:0;">
            <div class="form-group">
              <label>Date</label>
              <input class="input" type="date" name="bookingDate" value="${defaultDate}" required />
            </div>
            <div class="form-group">
              <label>Time Slot</label>
              <select name="timeSlot">
                <option>09:00 AM - 11:00 AM</option>
                <option>11:00 AM - 01:00 PM</option>
                <option>02:00 PM - 04:00 PM</option>
                <option>04:00 PM - 06:00 PM</option>
              </select>
            </div>
          </div>
          <button class="btn btn-primary" type="submit">Confirm Booking &amp; Process Fee</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Bookings &amp; Payment Receipts (${state.bookings.length})</h3>
          ${isStaffOrAdmin() ? '<button class="btn btn-outline btn-sm" id="btn-open-add-resource">+ Upload Resource</button>' : ''}
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Facility</th><th>Student</th><th>Slot</th><th>Payment</th><th>Ref</th></tr></thead>
            <tbody>
              ${state.bookings
                .map(
                  (b) => `
                <tr>
                  <td><strong>${esc(b.resource_title)}</strong></td>
                  <td>${esc(b.student_name)}</td>
                  <td>${esc(b.booking_date)}<br><small class="muted">${esc(b.time_slot)}</small></td>
                  <td><span class="badge badge-success">${esc(b.payment_status)}</span>${b.fee_amount > 0 ? ` ₹${b.fee_amount}` : ''}</td>
                  <td><code>${esc(b.payment_ref)}</code></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3>Academic Study Materials &amp; Lab Packs (${materials.length})</h3></div>
      <div class="grid-3" style="margin-bottom:0;">
        ${materials
          .map(
            (m) => `
          <div style="border:1px solid var(--border);border-radius:12px;padding:16px;background:var(--surface-alt);">
            <span class="badge badge-info">${esc(m.department)}</span>
            <h4 style="margin:8px 0 6px;">${esc(m.title)}</h4>
            <p class="muted" style="margin:0 0 10px;font-size:0.83rem;">${esc(m.description)}</p>
            <small class="muted">Path: <code>${esc(m.file_path)}</code></small>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderMlLabTab() {
  const d = state.dashboard;
  if (!d) return '';
  const m = d.models;
  const students = d.students;
  const sim = state.whatIfResult;
  const recs = state.studentRecs;

  return `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Trained Machine Learning Suite</h3>
          <span class="badge badge-ai">Live SQLite Training</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;font-size:0.87rem;">
          <div style="padding:12px;border:1px solid var(--border);border-radius:10px;">
            <strong>1. ${esc(m.attendanceRiskModel.modelName)}</strong>
            <div class="muted">${esc(m.attendanceRiskModel.algorithm)}</div>
            <div style="margin-top:6px;">
              <span class="badge badge-success">Accuracy: ${m.attendanceRiskModel.trainingAccuracyPct}%</span>
              <span class="badge badge-info">Samples: ${m.attendanceRiskModel.trainedSamples}</span>
            </div>
          </div>
          <div style="padding:12px;border:1px solid var(--border);border-radius:10px;">
            <strong>2. ${esc(m.performancePredictor.modelName)}</strong>
            <div class="muted">${esc(m.performancePredictor.algorithm)}</div>
            <div style="margin-top:6px;">
              <span class="badge badge-success">R²: ${m.performancePredictor.r2Score}</span>
              <span class="badge badge-info">MAE: ±${m.performancePredictor.meanAbsoluteError} pts</span>
            </div>
          </div>
          <div style="padding:12px;border:1px solid var(--border);border-radius:10px;">
            <strong>3. ${esc(m.recommenderEngine.modelName)}</strong>
            <div class="muted">${esc(m.recommenderEngine.algorithm)}</div>
          </div>
          <div style="padding:12px;border:1px solid var(--border);border-radius:10px;">
            <strong>4. ${esc(m.anomalyDetector.modelName)}</strong>
            <div class="muted">${esc(m.anomalyDetector.algorithm)}</div>
            <div style="margin-top:6px;">
              <span class="badge badge-info">Cohort Att: ${m.anomalyDetector.cohortStats.meanAttendancePct}% (±${m.anomalyDetector.cohortStats.stdAttendancePct}%)</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Interactive "What-If" ML Predictor Simulator</h3>
          <span class="badge badge-info">Real-Time Inference</span>
        </div>
        <div class="form-group">
          <label>Overall Attendance %: <strong id="lbl-att">${state.whatIf.attendancePct}%</strong></label>
          <input type="range" min="25" max="100" value="${state.whatIf.attendancePct}" id="sim-att" style="width:100%;" />
        </div>
        <div class="form-group">
          <label>Recent 5-Class Attendance %: <strong id="lbl-rec">${state.whatIf.recent5Pct}%</strong></label>
          <input type="range" min="20" max="100" value="${state.whatIf.recent5Pct}" id="sim-rec" style="width:100%;" />
        </div>
        <div class="form-group">
          <label>Past Exam Average %: <strong id="lbl-score">${state.whatIf.avgScorePct}%</strong></label>
          <input type="range" min="25" max="100" value="${state.whatIf.avgScorePct}" id="sim-score" style="width:100%;" />
        </div>
        <div class="form-group">
          <label>Engagement XP: <strong id="lbl-xp">${state.whatIf.xpPoints} XP</strong></label>
          <input type="range" min="100" max="1000" step="20" value="${state.whatIf.xpPoints}" id="sim-xp" style="width:100%;" />
        </div>
        <button class="btn btn-primary" id="btn-run-sim" style="width:100%;margin-bottom:14px;">Run ML Prediction</button>

        ${
          sim
            ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:14px;background:var(--surface-alt);border-radius:10px;border:1px solid var(--border);">
                <div>
                  <div class="muted">Dropout / Risk Prob.</div>
                  <div style="font-size:1.45rem;font-weight:800;">${sim.riskPrediction.riskProbability}%</div>
                  <span class="badge badge-${sim.riskPrediction.riskTier.toLowerCase()}">${sim.riskPrediction.riskTier} Risk</span>
                </div>
                <div>
                  <div class="muted">Predicted Exam Score</div>
                  <div style="font-size:1.45rem;font-weight:800;">${sim.performancePrediction.predictedScore}/100</div>
                  <span class="badge badge-success">Grade ${sim.performancePrediction.predictedGrade} (${sim.performancePrediction.confidenceInterval})</span>
                </div>
              </div>`
            : ''
        }
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Personalized Cosine-Similarity AI Recommendations</h3>
        <select id="rec-student-select" style="width:280px;">
          ${students.map((s) => `<option value="${s.student_id}" ${Number(state.selectedStudentId) === s.student_id ? 'selected' : ''}>${esc(s.roll_number)} — ${esc(s.first_name)} ${esc(s.last_name)} (${s.ml.riskTier} Risk)</option>`).join('')}
        </select>
      </div>
      ${
        recs
          ? `
        <div class="grid-3" style="margin-bottom:0;">
          <div>
            <h4>Top Resource Matches</h4>
            ${recs.recommendedResources
              .map(
                (r) => `
              <div style="padding:10px;border:1px solid var(--border);border-radius:10px;margin-bottom:8px;">
                <div class="row-between">
                  <strong>${esc(r.title)}</strong>
                  <span class="badge badge-ai">${Math.round(r.similarityScore * 100)}% Match</span>
                </div>
                <div class="muted" style="font-size:0.8rem;margin-top:4px;">${esc(r.reason)}</div>
              </div>
            `
              )
              .join('')}
          </div>
          <div>
            <h4>Course Focus Areas</h4>
            ${
              recs.weakCourses.length
                ? recs.weakCourses
                    .map(
                      (w) => `
                  <div style="padding:10px;border:1px solid #fecaca;background:var(--danger-soft);border-radius:10px;margin-bottom:8px;">
                    <strong>${esc(w.course_code)}: ${esc(w.course_name)}</strong>
                    <div style="font-size:0.8rem;margin-top:4px;">Att: ${w.attendance_pct}% · Avg: ${w.avg_score_pct}%</div>
                    <div style="font-size:0.82rem;margin-top:4px;">${esc(w.action)}</div>
                  </div>
                `
                    )
                    .join('')
                : '<p class="muted">All enrolled courses are performing well above target thresholds.</p>'
            }
          </div>
          <div>
            <h4>Gamified XP Quests</h4>
            ${recs.gamifiedQuests
              .map(
                (q) => `
              <div style="padding:10px;border:1px solid #bbf7d0;background:var(--success-soft);border-radius:10px;margin-bottom:8px;">
                <div class="row-between">
                  <strong>${esc(q.title)}</strong>
                  <span class="badge badge-success">+${q.xpReward} XP</span>
                </div>
                <div style="font-size:0.8rem;margin-top:4px;">${esc(q.description)}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }
    </div>
  `;
}

function renderAiCopilotTab() {
  const students = state.dashboard?.students || [];
  return `
    <div class="chat-layout">
      <div class="card">
        <div class="card-header">
          <h3>AI Campus Copilot</h3>
          <span class="badge badge-ai">Multi-LLM + Live SQLite Context</span>
        </div>

        <div class="quick-prompts">
          <button class="btn btn-outline btn-sm" data-quick="Generate a personalized study plan for the selected student">Study Plan</button>
          <button class="btn btn-outline btn-sm" data-quick="Identify at-risk students and recommend academic support interventions">At-Risk Diagnostics</button>
          <button class="btn btn-outline btn-sm" data-quick="Draft a professional warning notification for low-attendance students">Draft Alert</button>
          <button class="btn btn-outline btn-sm" data-quick="Summarize the Smart Campus executive analytics report">Executive Brief</button>
        </div>

        <div class="chat-box" id="ai-chat-box">
          ${state.aiChat
            .map(
              (m) => `
            <div class="chat-msg ${m.role}">
              <div>${esc(m.text)}</div>
              ${m.modelUsed ? `<div class="chat-meta">Model: ${esc(m.modelUsed)}</div>` : ''}
            </div>
          `
            )
            .join('')}
        </div>

        <form id="ai-chat-form" class="row">
          <input class="input" id="ai-prompt-input" placeholder="Ask Gemini / Campus AI about attendance, grades, study plans, or alerts..." required />
          <button class="btn btn-accent" type="submit">Send</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>AI Model &amp; Provider Studio</h3>
        </div>
        <div class="form-group">
          <label>Target Student Context</label>
          <select id="ai-student-select">
            ${students.map((s) => `<option value="${s.student_id}" ${Number(state.selectedStudentId) === s.student_id ? 'selected' : ''}>${esc(s.roll_number)} — ${esc(s.first_name)} ${esc(s.last_name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>LLM Provider</label>
          <select id="ai-provider-select">
            <option value="auto" ${state.aiSettings.provider === 'auto' ? 'selected' : ''}>Auto (Gemini env key or Local ML AI)</option>
            <option value="gemini" ${state.aiSettings.provider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
            <option value="openai" ${state.aiSettings.provider === 'openai' ? 'selected' : ''}>OpenAI ChatGPT API</option>
            <option value="claude" ${state.aiSettings.provider === 'claude' ? 'selected' : ''}>Anthropic Claude API</option>
          </select>
        </div>
        <div class="form-group">
          <label>Model Version</label>
          <input class="input" id="ai-model-input" value="${esc(state.aiSettings.model)}" placeholder="gemini-2.5-flash / gpt-4o-mini / claude-3-5-sonnet-latest" />
        </div>
        <div class="form-group">
          <label>Optional API Key (Session Only)</label>
          <input class="input" type="password" id="ai-key-input" value="${esc(state.aiSettings.apiKey)}" placeholder="Leave blank to use Built-in ML-Grounded AI" />
        </div>
        <p class="muted" style="font-size:0.8rem;">
          When no external API key is supplied, the backend uses our Built-in ML-Grounded AI Engine connected to live SQLite &amp; ML predictions so every feature works offline.
        </p>
      </div>
    </div>
  `;
}

function renderOrdersTab() {
  const students = state.dashboard?.students || [];
  const totalSpent = state.orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const statuses = ['Placed', 'Preparing', 'Ready', 'Completed', 'Cancelled'];

  return `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>Place Campus Order &amp; Payment</h3>
          <span class="badge badge-ai">+15 to +50 XP</span>
        </div>
        <form id="order-form">
          ${
            isStaffOrAdmin()
              ? `<div class="form-group">
                  <label>Order For Student</label>
                  <select name="studentId">
                    ${students.map((s) => `<option value="${s.student_id}">${esc(s.roll_number)} — ${esc(s.first_name)} ${esc(s.last_name)}</option>`).join('')}
                  </select>
                </div>`
              : ''
          }
          <div class="form-group">
            <label>Campus Item / Service</label>
            <select name="itemId" required>
              ${state.catalog.map((it) => `<option value="${it.item_id}">${esc(it.name)} — ₹${it.price} (${it.stock} in stock)</option>`).join('')}
            </select>
          </div>
          <div class="grid-2" style="margin-bottom:0;">
            <div class="form-group">
              <label>Quantity</label>
              <input class="input" type="number" name="quantity" min="1" max="10" value="1" required />
            </div>
            <div class="form-group">
              <label>Payment Method</label>
              <select name="paymentMethod">
                <option value="UPI">UPI Instant Pay</option>
                <option value="Campus Wallet">Campus Smart Wallet</option>
                <option value="Card">Debit / Credit Card</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Pickup / Order Notes</label>
            <input class="input" name="notes" placeholder="e.g., Pickup at 1:30 PM lab break" />
          </div>
          <button class="btn btn-primary" type="submit">Pay &amp; Place Order</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Campus Store &amp; Services Catalog (${state.catalog.length})</h3>
          <span class="badge badge-success">Total Volume: ₹${totalSpent}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;max-height:360px;overflow:auto;">
          ${state.catalog
            .map(
              (it) => `
            <div style="padding:12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-alt);">
              <div class="row-between">
                <div>
                  <span class="badge badge-info">${esc(it.category)}</span>
                  <strong style="margin-left:6px;">${esc(it.name)}</strong>
                </div>
                <strong>₹${it.price}</strong>
              </div>
              <p class="muted" style="margin:6px 0 4px;font-size:0.82rem;">${esc(it.description)}</p>
              <small class="muted">Available Stock: ${it.stock}</small>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Orders &amp; Payment Receipts (${state.orders.length})</h3>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Order</th><th>Student</th><th>Qty</th><th>Amount</th><th>Method &amp; Ref</th><th>Status</th>${isStaffOrAdmin() ? '<th>Fulfillment</th>' : ''}</tr></thead>
          <tbody>
            ${state.orders
              .map(
                (o) => `
              <tr>
                <td><strong>${esc(o.item_name)}</strong><br><small class="muted">${esc(o.notes || o.item_category)}</small></td>
                <td>${esc(o.student_name)}<br><small class="muted">${esc(o.roll_number)}</small></td>
                <td>${o.quantity}</td>
                <td><strong>₹${o.total_amount}</strong></td>
                <td><span class="badge badge-success">${esc(o.payment_status)}</span> ${esc(o.payment_method)}<br><code>${esc(o.payment_ref)}</code></td>
                <td><span class="badge ${o.order_status === 'Completed' || o.order_status === 'Ready' ? 'badge-success' : o.order_status === 'Cancelled' ? 'badge-danger' : 'badge-warning'}">${esc(o.order_status)}</span></td>
                ${
                  isStaffOrAdmin()
                    ? `<td>
                        <select data-order-status="${o.order_id}" style="width:130px;">
                          ${statuses.map((st) => `<option value="${st}" ${o.order_status === st ? 'selected' : ''}>${st}</option>`).join('')}
                        </select>
                      </td>`
                    : ''
                }
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderReportsTab() {
  const r = state.activeReport;
  const types = [
    { id: 'ml_risk', label: 'Executive ML Risk & Intervention Report' },
    { id: 'attendance', label: 'Attendance Compliance Report' },
    { id: 'performance', label: 'Academic Exams & Grades Report' },
    { id: 'finance', label: 'Bookings, Orders & Payments Ledger' }
  ];

  return `
    <div class="card" style="margin-bottom:18px;">
      <div class="card-header">
        <h3>Generate Smart Campus Reports</h3>
        <span class="badge badge-info">CSV &amp; Print Ready</span>
      </div>
      <div class="row" style="flex-wrap:wrap;">
        <div style="flex:1;min-width:260px;">
          <select id="report-type-select">
            ${types.map((t) => `<option value="${t.id}" ${state.reportType === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary" id="btn-generate-report">Generate Report</button>
        <button class="btn btn-outline" id="btn-download-csv">Export CSV</button>
        <button class="btn btn-accent" id="btn-print-report">Print / Save PDF</button>
      </div>
    </div>

    ${
      r
        ? `
      <div class="card" id="printable-report">
        <div class="card-header">
          <div>
            <h3 style="margin:0;">${esc(r.title)}</h3>
            <small class="muted">Project: ${esc(r.projectTitle)} · Generated by ${esc(r.generatedBy)} (${esc(r.role)}) on ${esc(r.generatedAt.slice(0, 19).replace('T', ' '))}</small>
          </div>
          <span class="badge badge-success">${r.rows.length} rows</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr>${r.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
            <tbody>
              ${r.rows.map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `
        : '<div class="card">Select a report type and click Generate Report.</div>'
    }
  `;
}

function renderNotificationsTab() {
  const feedHtml = `
    <div class="card">
      <div class="card-header">
        <h3>Campus Notifications &amp; Alerts (${state.notifications.length})</h3>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${state.notifications
          .map(
            (n) => `
          <div style="padding:12px 14px;border:1px solid var(--border);border-radius:10px;background:${n.is_read ? '#fff' : '#f8fafc'};">
            <div class="row-between">
              <div>
                <span class="badge badge-${n.type === 'warning' ? 'warning' : n.type === 'success' ? 'success' : 'info'}">${esc(n.recipient_role)}</span>
                <strong style="margin-left:6px;">${esc(n.title)}</strong>
              </div>
              ${!n.is_read ? `<button class="btn btn-outline btn-sm" data-read-notif="${n.notification_id}">Mark Read</button>` : '<small class="muted">Read</small>'}
            </div>
            <p style="margin:6px 0 4px;font-size:0.88rem;">${esc(n.message)}</p>
            <small class="muted">${esc(n.created_at)}</small>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  if (!isStaffOrAdmin()) {
    return feedHtml;
  }

  return `
    <div class="grid-2">
      ${feedHtml}
      <div class="card">
        <div class="card-header"><h3>Broadcast Campus Notification</h3></div>
        <form id="notif-form">
          <div class="form-group">
            <label>Audience</label>
            <select name="recipientRole">
              <option value="all">All Campus Users</option>
              <option value="student">Students Only</option>
              <option value="faculty">Faculty Only</option>
            </select>
          </div>
          <div class="form-group">
            <label>Alert Type</label>
            <select name="type">
              <option value="info">Announcement (Info)</option>
              <option value="warning">Early Warning</option>
              <option value="success">Achievement / Event</option>
            </select>
          </div>
          <div class="form-group">
            <label>Title</label>
            <input class="input" name="title" placeholder="e.g., AI Hackathon Registrations Open" required />
          </div>
          <div class="form-group">
            <label>Message</label>
            <textarea name="message" rows="4" placeholder="Write the campus announcement..." required></textarea>
          </div>
          <button class="btn btn-primary" type="submit">Send Notification</button>
        </form>
      </div>
    </div>
  `;
}

function renderModal() {
  if (!state.modal) return '';
  if (state.modal.type === 'add-student') {
    return `
      <div class="modal-backdrop" id="modal-close-bg">
        <div class="modal">
          <div class="row-between" style="margin-bottom:14px;">
            <h3 style="margin:0;">Enroll New Student</h3>
            <button class="btn btn-outline btn-sm" id="btn-close-modal">Close</button>
          </div>
          <form id="add-student-form">
            <div class="grid-2" style="margin-bottom:0;">
              <div class="form-group"><label>First Name</label><input class="input" name="firstName" required /></div>
              <div class="form-group"><label>Last Name</label><input class="input" name="lastName" required /></div>
            </div>
            <div class="grid-2" style="margin-bottom:0;">
              <div class="form-group"><label>Email</label><input class="input" type="email" name="email" required /></div>
              <div class="form-group"><label>Roll Number</label><input class="input" name="rollNumber" placeholder="25CSE011" required /></div>
            </div>
            <div class="grid-2" style="margin-bottom:0;">
              <div class="form-group"><label>Department</label>
                <select name="department">
                  <option>CSE</option><option>AI &amp; DS</option><option>ECE</option><option>IT</option>
                </select>
              </div>
              <div class="form-group"><label>Year</label>
                <select name="year"><option>1</option><option>2</option><option selected>3</option><option>4</option></select>
              </div>
            </div>
            <div class="form-group"><label>Phone</label><input class="input" name="phone" placeholder="+91-98..." /></div>
            <button class="btn btn-primary" type="submit">Create Student Account</button>
          </form>
        </div>
      </div>
    `;
  }

  if (state.modal.type === 'add-course') {
    return `
      <div class="modal-backdrop" id="modal-close-bg">
        <div class="modal">
          <div class="row-between" style="margin-bottom:14px;">
            <h3 style="margin:0;">Create New Course</h3>
            <button class="btn btn-outline btn-sm" id="btn-close-modal">Close</button>
          </div>
          <form id="add-course-form">
            <div class="form-group"><label>Course Name</label><input class="input" name="courseName" required /></div>
            <div class="grid-2" style="margin-bottom:0;">
              <div class="form-group"><label>Course Code</label><input class="input" name="courseCode" placeholder="CS410" required /></div>
              <div class="form-group"><label>Credits</label><input class="input" type="number" name="credits" value="4" min="1" max="6" /></div>
            </div>
            <div class="grid-2" style="margin-bottom:0;">
              <div class="form-group"><label>Department</label>
                <select name="department"><option>CSE</option><option>AI &amp; DS</option><option>ECE</option><option>IT</option></select>
              </div>
              <div class="form-group"><label>Faculty</label>
                <select name="staffId">
                  ${state.staff.map((f) => `<option value="${f.staff_id}">${esc(f.first_name)} ${esc(f.last_name)}</option>`).join('')}
                </select>
              </div>
            </div>
            <button class="btn btn-primary" type="submit">Save Course</button>
          </form>
        </div>
      </div>
    `;
  }

  if (state.modal.type === 'add-exam') {
    return `
      <div class="modal-backdrop" id="modal-close-bg">
        <div class="modal">
          <div class="row-between" style="margin-bottom:14px;">
            <h3 style="margin:0;">Schedule New Exam</h3>
            <button class="btn btn-outline btn-sm" id="btn-close-modal">Close</button>
          </div>
          <form id="add-exam-form">
            <div class="form-group"><label>Course</label>
              <select name="courseId">
                ${state.courses.map((c) => `<option value="${c.course_id}">${esc(c.course_code)} — ${esc(c.course_name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group"><label>Exam Name</label><input class="input" name="examName" placeholder="End-Semester Theory" required /></div>
            <div class="grid-2" style="margin-bottom:0;">
              <div class="form-group"><label>Exam Date</label><input class="input" type="date" name="examDate" required /></div>
              <div class="form-group"><label>Total Marks</label><input class="input" type="number" name="totalMarks" value="100" required /></div>
            </div>
            <button class="btn btn-primary" type="submit">Create Exam</button>
          </form>
        </div>
      </div>
    `;
  }

  if (state.modal.type === 'add-resource') {
    return `
      <div class="modal-backdrop" id="modal-close-bg">
        <div class="modal">
          <div class="row-between" style="margin-bottom:14px;">
            <h3 style="margin:0;">Add Study Resource or Facility</h3>
            <button class="btn btn-outline btn-sm" id="btn-close-modal">Close</button>
          </div>
          <form id="add-resource-form">
            <div class="form-group"><label>Title</label><input class="input" name="title" required /></div>
            <div class="grid-2" style="margin-bottom:0;">
              <div class="form-group"><label>Category</label>
                <select name="category"><option>Study Material</option><option>Smart Facility</option></select>
              </div>
              <div class="form-group"><label>Department</label>
                <select name="department"><option>CSE</option><option>AI &amp; DS</option><option>ECE</option><option>IT</option></select>
              </div>
            </div>
            <div class="form-group"><label>File Path / Room Location</label><input class="input" name="filePath" placeholder="/materials/notes.pdf" /></div>
            <div class="form-group"><label>Description</label><textarea name="description" rows="2"></textarea></div>
            <div class="grid-2" style="margin-bottom:0;">
              <div class="form-group"><label>Bookable Facility?</label>
                <select name="isBookable"><option value="0">No (Study Material)</option><option value="1">Yes (Bookable)</option></select>
              </div>
              <div class="form-group"><label>Booking Fee (₹)</label><input class="input" type="number" name="bookingFee" value="0" /></div>
            </div>
            <button class="btn btn-primary" type="submit">Publish Resource</button>
          </form>
        </div>
      </div>
    `;
  }

  if (state.modal.type === 'student-profile' && state.modal.data) {
    const { student, courses, results } = state.modal.data;
    return `
      <div class="modal-backdrop" id="modal-close-bg">
        <div class="modal">
          <div class="row-between" style="margin-bottom:14px;">
            <div>
              <h3 style="margin:0;">${esc(student.first_name)} ${esc(student.last_name)}</h3>
              <small class="muted">${esc(student.roll_number)} · ${esc(student.department)} · Year ${student.year}</small>
            </div>
            <button class="btn btn-outline btn-sm" id="btn-close-modal">Close</button>
          </div>
          <div class="grid-2" style="margin-bottom:14px;">
            <div style="padding:12px;background:var(--surface-alt);border-radius:10px;">
              <div class="muted">ML Risk Probability</div>
              <strong style="font-size:1.3rem;">${student.ml.riskProbability}% (${esc(student.ml.riskTier)})</strong>
              <div class="muted" style="font-size:0.78rem;margin-top:4px;">${student.ml.factors.map((f) => esc(f)).join(' · ')}</div>
            </div>
            <div style="padding:12px;background:var(--surface-alt);border-radius:10px;">
              <div class="muted">Predicted Next Exam</div>
              <strong style="font-size:1.3rem;">${student.ml.predictedScore}/100 (Grade ${esc(student.ml.predictedGrade)})</strong>
              <div class="muted" style="font-size:0.78rem;margin-top:4px;">XP: ${student.xp_points} · Streak: ${student.streak_days} days</div>
            </div>
          </div>
          <h4>Enrolled Courses (${courses.length})</h4>
          <ul style="padding-left:18px;font-size:0.88rem;">
            ${courses.map((c) => `<li><strong>${esc(c.course_code)}</strong> — ${esc(c.course_name)} (Attendance: ${c.course_attendance_pct}%)</li>`).join('')}
          </ul>
          <h4>Recent Results (${results.length})</h4>
          <ul style="padding-left:18px;font-size:0.88rem;">
            ${results.map((r) => `<li>${esc(r.course_code)} · ${esc(r.exam_name)}: <strong>${r.marks_obtained}/${r.total_marks}</strong> (${esc(r.grade)})</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
  }
  return '';
}

function render() {
  if (!state.session) {
    renderAuth();
    return;
  }

  const unreadCount = state.notifications.filter((n) => !n.is_read).length;
  const navItems = [
    { id: 'dashboard', label: 'Executive Dashboard' },
    { id: 'students', label: 'Students & Staff' },
    { id: 'courses', label: 'Courses & Enrollments' },
    { id: 'attendance', label: 'Attendance Tracker' },
    { id: 'exams', label: 'Exams & Results' },
    { id: 'resources', label: 'Resources & Bookings' },
    { id: 'orders', label: 'Orders & Payments' },
    { id: 'mllab', label: 'ML Lab & Recommender' },
    { id: 'copilot', label: 'AI Campus Copilot' },
    { id: 'reports', label: 'Reports Center' },
    { id: 'notifications', label: 'Notifications', badge: unreadCount }
  ];

  const titles = {
    dashboard: ['Executive Dashboard', 'Live academic KPIs, ML predictions, and statistical anomalies'],
    students: ['Students & Faculty Directory', 'Manage profiles, inspect ML risk scores, and view cohorts'],
    courses: ['Courses & Enrollments', 'Manage curriculum catalog and student course registrations'],
    attendance: ['Attendance Tracker', 'Mark daily sessions, student check-in, and real-time ML early warnings'],
    exams: ['Exams & Results', 'Schedule assessments and record grades automatically'],
    resources: ['Resources & Smart Bookings', 'Access study packs and reserve smart labs with payments'],
    orders: ['Campus Orders & Payments', 'Order lab kits, canteen meals, print packs & track payment receipts'],
    mllab: ['ML Lab & Recommendation Engine', 'Logistic Regression, Linear Regression, Cosine Recommender & Z-Score'],
    copilot: ['AI Campus Copilot', 'Gemini / Claude / ChatGPT-ready academic advisor grounded in live data'],
    reports: ['Reports Center', 'Generate, preview, print & export institutional Smart Campus reports'],
    notifications: ['Notifications Center', 'Campus broadcasts, ML risk alerts, and activity updates']
  };

  let bodyHtml = '';
  if (state.tab === 'dashboard') bodyHtml = renderDashboardTab();
  else if (state.tab === 'students') bodyHtml = renderStudentsTab();
  else if (state.tab === 'courses') bodyHtml = renderCoursesTab();
  else if (state.tab === 'attendance') bodyHtml = renderAttendanceTab();
  else if (state.tab === 'exams') bodyHtml = renderExamsTab();
  else if (state.tab === 'resources') bodyHtml = renderResourcesTab();
  else if (state.tab === 'orders') bodyHtml = renderOrdersTab();
  else if (state.tab === 'mllab') bodyHtml = renderMlLabTab();
  else if (state.tab === 'copilot') bodyHtml = renderAiCopilotTab();
  else if (state.tab === 'reports') bodyHtml = renderReportsTab();
  else if (state.tab === 'notifications') bodyHtml = renderNotificationsTab();

  appEl.innerHTML = `
    <div class="layout">
      <aside class="sidebar ${state.sidebarOpen ? 'open' : ''}">
        <div class="sidebar-logo">
          <div class="logo-badge">SC</div>
          <div>
            <h3>Smart Campus</h3>
            <small>AI &amp; ML Platform</small>
          </div>
        </div>
        <nav class="nav-list">
          ${navItems
            .map(
              (item) => `
            <button class="nav-item ${state.tab === item.id ? 'active' : ''}" data-tab="${item.id}">
              <span class="nav-item-left">${esc(item.label)}</span>
              ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
            </button>
          `
            )
            .join('')}
        </nav>
        <div class="sidebar-footer">
          <div class="user-chip">
            <div>
              <strong>${esc(state.session.user.name)}</strong>
              <span>${esc(state.session.user.role)}</span>
            </div>
          </div>
          <button class="btn btn-outline btn-sm" id="btn-logout" style="width:100%;">Sign Out</button>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <div class="row">
            <button class="btn btn-outline btn-sm mobile-menu-btn" id="btn-toggle-sidebar">Menu</button>
            <div class="topbar-title">
              <h1>${titles[state.tab][0]}</h1>
              <p>${titles[state.tab][1]}</p>
            </div>
          </div>
          <div class="topbar-actions">
            <button class="btn btn-outline btn-sm" id="btn-refresh">Refresh Data</button>
            <button class="btn btn-accent btn-sm" id="btn-quick-ai">AI Copilot</button>
          </div>
        </header>
        <main class="content">${bodyHtml}</main>
      </div>
    </div>
    ${renderModal()}
  `;

  bindEvents();
}

function bindEvents() {
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      state.sidebarOpen = false;
      render();
    });
  });

  document.getElementById('btn-toggle-sidebar')?.addEventListener('click', () => {
    state.sidebarOpen = !state.sidebarOpen;
    render();
  });

  document.getElementById('btn-logout')?.addEventListener('click', () => {
    clearStoredSession();
    state.session = null;
    state.selectedStudentId = null;
    state.studentCourses = [];
    state.activeReport = null;
    render();
  });

  document.getElementById('btn-refresh')?.addEventListener('click', loadAllData);
  document.getElementById('btn-quick-ai')?.addEventListener('click', () => {
    state.tab = 'copilot';
    render();
  });
  document.getElementById('btn-goto-ai')?.addEventListener('click', () => {
    state.tab = 'copilot';
    render();
  });

  // Search filter in Students tab
  document.getElementById('student-search')?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('#students-tbody tr').forEach((row) => {
      row.style.display = row.dataset.search.includes(q) ? '' : 'none';
    });
  });

  // Inspect Student ML Profile
  document.querySelectorAll('[data-inspect-student]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const data = await apiRequest(`/students/${btn.dataset.inspectStudent}`);
        state.modal = { type: 'student-profile', data };
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  // Modals open/close
  document.getElementById('btn-open-add-student')?.addEventListener('click', () => {
    state.modal = { type: 'add-student' };
    render();
  });
  document.getElementById('btn-open-add-course')?.addEventListener('click', () => {
    state.modal = { type: 'add-course' };
    render();
  });
  document.getElementById('btn-open-add-exam')?.addEventListener('click', () => {
    state.modal = { type: 'add-exam' };
    render();
  });
  document.getElementById('btn-open-add-resource')?.addEventListener('click', () => {
    state.modal = { type: 'add-resource' };
    render();
  });
  document.getElementById('btn-close-modal')?.addEventListener('click', () => {
    state.modal = null;
    render();
  });
  document.getElementById('modal-close-bg')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-close-bg') {
      state.modal = null;
      render();
    }
  });

  // Add Student
  document.getElementById('add-student-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiRequest('/students', { method: 'POST', body: JSON.stringify(payload) });
      state.modal = null;
      toast('Student enrolled & ML pipeline updated');
      await loadAllData();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Add Course
  document.getElementById('add-course-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiRequest('/courses', { method: 'POST', body: JSON.stringify(payload) });
      state.modal = null;
      toast('Course created');
      await loadAllData();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Enroll Student
  document.getElementById('enroll-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiRequest('/enrollments', { method: 'POST', body: JSON.stringify(payload) });
      toast('Student enrolled in course');
      await loadAllData();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Attendance Roster Loader
  document.getElementById('btn-load-roster')?.addEventListener('click', async () => {
    const courseId = document.getElementById('att-course-select').value;
    const date = document.getElementById('att-date-input').value;
    try {
      const { students } = await apiRequest(`/courses/${courseId}/students`);
      const wrap = document.getElementById('att-roster-wrap');
      if (!students.length) {
        wrap.innerHTML = '<p class="muted">No students enrolled in this course yet.</p>';
        return;
      }
      wrap.innerHTML = `
        <form id="bulk-att-form">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Roll No</th><th>Student Name</th><th>Department</th><th>Status</th></tr></thead>
              <tbody>
                ${students
                  .map(
                    (s) => `
                  <tr>
                    <td><strong>${esc(s.roll_number)}</strong></td>
                    <td>${esc(s.first_name)} ${esc(s.last_name)}</td>
                    <td>${esc(s.department)}</td>
                    <td>
                      <select data-att-student="${s.student_id}" style="width:140px;">
                        <option value="Present">Present</option>
                        <option value="Late">Late</option>
                        <option value="Absent">Absent</option>
                      </select>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          <button class="btn btn-primary" type="submit" style="margin-top:12px;">Submit Attendance for ${esc(date)}</button>
        </form>
      `;

      document.getElementById('bulk-att-form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const records = [...document.querySelectorAll('[data-att-student]')].map((sel) => ({
          studentId: Number(sel.dataset.attStudent),
          status: sel.value
        }));
        try {
          const out = await apiRequest('/attendance/mark', {
            method: 'POST',
            body: JSON.stringify({ courseId: Number(courseId), date, records })
          });
          toast(
            `Marked ${out.updatedCount} students. ${
              out.flaggedHighRisk.length ? `ML Flagged ${out.flaggedHighRisk.length} High-Risk!` : ''
            }`
          );
          await loadAllData();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Schedule Exam
  document.getElementById('add-exam-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiRequest('/exams', { method: 'POST', body: JSON.stringify(payload) });
      state.modal = null;
      toast('Exam scheduled');
      await loadAllData();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Record Exam Marks
  document.getElementById('result-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await apiRequest('/results', { method: 'POST', body: JSON.stringify(payload) });
      toast(`Marks saved! Computed Grade: ${res.result.grade}`);
      await loadAllData();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Add Resource
  document.getElementById('add-resource-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    fd.isBookable = fd.isBookable === '1';
    try {
      await apiRequest('/resources', { method: 'POST', body: JSON.stringify(fd) });
      state.modal = null;
      toast('Resource published');
      await loadAllData();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Book Facility
  document.getElementById('booking-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await apiRequest('/bookings', { method: 'POST', body: JSON.stringify(payload) });
      toast(`Booking confirmed (${res.booking.payment_ref})! +25 XP awarded`);
      await loadAllData();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Student Self Check-In
  document.querySelectorAll('[data-checkin-course]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await apiRequest('/attendance/checkin', {
          method: 'POST',
          body: JSON.stringify({ courseId: Number(btn.dataset.checkinCourse) })
        });
        toast(`Checked in Present for ${res.courseCode}! +${res.xpAwarded} XP awarded`);
        await loadAllData();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  // Campus Orders & Payments
  document.getElementById('order-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await apiRequest('/orders', { method: 'POST', body: JSON.stringify(payload) });
      toast(`Order confirmed (${res.order.payment_ref})! +${res.xpEarned} XP awarded`);
      await loadAllData();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.querySelectorAll('[data-order-status]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      try {
        await apiRequest(`/orders/${sel.dataset.orderStatus}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ orderStatus: sel.value })
        });
        toast(`Order updated to ${sel.value}`);
        await loadAllData();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  // Reports Center
  document.getElementById('btn-generate-report')?.addEventListener('click', async () => {
    const sel = document.getElementById('report-type-select');
    if (!sel) return;
    state.reportType = sel.value;
    try {
      state.activeReport = await apiRequest(`/reports/${state.reportType}`);
      toast(`Generated: ${state.activeReport.title}`);
      render();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('btn-download-csv')?.addEventListener('click', () => {
    const r = state.activeReport;
    if (!r) return;
    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [r.columns.map(csvEscape).join(','), ...r.rows.map((row) => row.map(csvEscape).join(','))];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-campus-${r.reportType}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('CSV report downloaded');
  });

  document.getElementById('btn-print-report')?.addEventListener('click', () => {
    window.print();
  });

  // ML Lab Sliders & Recommender selector
  const syncSlider = (id, lblId, key, suffix) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      state.whatIf[key] = Number(el.value);
      document.getElementById(lblId).textContent = `${el.value}${suffix}`;
    });
  };
  syncSlider('sim-att', 'lbl-att', 'attendancePct', '%');
  syncSlider('sim-rec', 'lbl-rec', 'recent5Pct', '%');
  syncSlider('sim-score', 'lbl-score', 'avgScorePct', '%');
  syncSlider('sim-xp', 'lbl-xp', 'xpPoints', ' XP');

  document.getElementById('btn-run-sim')?.addEventListener('click', async () => {
    try {
      state.whatIfResult = await apiRequest('/ml/simulate', {
        method: 'POST',
        body: JSON.stringify(state.whatIf)
      });
      render();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('rec-student-select')?.addEventListener('change', async (e) => {
    state.selectedStudentId = Number(e.target.value);
    state.studentRecs = await apiRequest(`/ml/recommendations/${state.selectedStudentId}`);
    render();
  });

  // AI Copilot Events
  document.getElementById('ai-student-select')?.addEventListener('change', (e) => {
    state.selectedStudentId = Number(e.target.value);
  });
  document.getElementById('ai-provider-select')?.addEventListener('change', (e) => {
    state.aiSettings.provider = e.target.value;
  });
  document.getElementById('ai-model-input')?.addEventListener('input', (e) => {
    state.aiSettings.model = e.target.value;
  });
  document.getElementById('ai-key-input')?.addEventListener('input', (e) => {
    state.aiSettings.apiKey = e.target.value;
  });

  async function sendAiPrompt(promptText) {
    if (!promptText.trim()) return;
    state.aiChat.push({ role: 'user', text: promptText });
    render();
    try {
      const res = await apiRequest('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          prompt: promptText,
          studentId: state.selectedStudentId,
          provider: state.aiSettings.provider,
          model: state.aiSettings.model,
          apiKey: state.aiSettings.apiKey
        })
      });
      const note = res.fallbackNote ? `\n\n[Note: ${res.fallbackNote}]` : '';
      state.aiChat.push({
        role: 'assistant',
        text: `${res.reply}${note}`,
        modelUsed: res.modelUsed
      });
      render();
      const box = document.getElementById('ai-chat-box');
      if (box) box.scrollTop = box.scrollHeight;
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  document.getElementById('ai-chat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('ai-prompt-input');
    sendAiPrompt(input.value);
  });

  document.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.addEventListener('click', () => sendAiPrompt(btn.dataset.quick));
  });

  // Notifications
  document.querySelectorAll('[data-read-notif]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiRequest(`/notifications/${btn.dataset.readNotif}/read`, { method: 'PATCH' });
      await loadAllData();
    });
  });

  document.getElementById('notif-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiRequest('/notifications', { method: 'POST', body: JSON.stringify(payload) });
      toast('Notification broadcast sent');
      await loadAllData();
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

// Initialize app
if (state.session) {
  loadAllData();
} else {
  render();
}
