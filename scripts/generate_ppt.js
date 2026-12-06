import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PptxGenJS from 'pptxgenjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, '../Smart_Campus_AI_ML_Presentation.pptx');

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_16x9';
pptx.author = 'Smart Campus Engineering';
pptx.title = 'Smart Campus: AI & ML Powered Campus Management Platform';
pptx.subject = 'Full-Stack Web Application, Machine Learning Models & Generative AI Integration';

const C = {
  navy: '0F172A',
  slate: '1E293B',
  blue: '2563EB',
  violet: '7C3AED',
  teal: '059669',
  amber: 'D97706',
  red: 'DC2626',
  bg: 'F8FAFC',
  white: 'FFFFFF',
  border: 'E2E8F0',
  text: '0F172A',
  muted: '475569'
};

function addHeader(slide, title, subtitle, slideNum) {
  slide.background = { color: C.bg };
  slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.95, fill: { color: C.navy } });
  slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0.95, w: 10, h: 0.05, fill: { color: C.blue } });
  slide.addText(title, {
    x: 0.5, y: 0.14, w: 8.4, h: 0.42,
    fontSize: 21, bold: true, color: C.white, fontFace: 'Calibri'
  });
  slide.addText(subtitle, {
    x: 0.5, y: 0.54, w: 8.4, h: 0.3,
    fontSize: 11.5, color: 'CBD5E1', fontFace: 'Calibri'
  });
  slide.addText(`Slide ${slideNum}`, {
    x: 8.8, y: 5.28, w: 0.85, h: 0.25,
    fontSize: 9.5, color: C.muted, align: 'right', fontFace: 'Calibri'
  });
  slide.addText('Smart Campus · AI & ML Platform', {
    x: 0.5, y: 5.28, w: 4.5, h: 0.25,
    fontSize: 9.5, color: C.muted, fontFace: 'Calibri'
  });
}

function addCard(slide, { x, y, w, h, title, body, accent = C.blue, fill = C.white }) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h, rectRadius: 0.08,
    fill: { color: fill },
    line: { color: C.border, width: 1 }
  });
  slide.addShape(pptx.ShapeType.rect, {
    x, y, w: 0.08, h, fill: { color: accent }
  });
  slide.addText(title, {
    x: x + 0.2, y: y + 0.12, w: w - 0.32, h: 0.32,
    fontSize: 13.5, bold: true, color: C.text, fontFace: 'Calibri'
  });
  slide.addText(body, {
    x: x + 0.2, y: y + 0.46, w: w - 0.32, h: h - 0.56,
    fontSize: 11, color: C.muted, valign: 'top', fontFace: 'Calibri', lineSpacingMultiple: 1.18
  });
}

// SLIDE 1: Title Slide
{
  const s = pptx.addSlide();
  s.background = { color: C.navy };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.22, h: 5.625, fill: { color: C.blue } });
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.75, y: 0.9, w: 3.4, h: 0.38, rectRadius: 0.18,
    fill: { color: C.slate }, line: { color: C.blue, width: 1 }
  });
  s.addText('FULL-STACK AI & ML CAPSTONE PROJECT', {
    x: 0.85, y: 0.96, w: 3.2, h: 0.26,
    fontSize: 10, bold: true, color: '93C5FD', align: 'center', fontFace: 'Calibri'
  });
  s.addText('Smart Campus\nAI & ML Management Platform', {
    x: 0.75, y: 1.5, w: 8.6, h: 1.45,
    fontSize: 36, bold: true, color: C.white, fontFace: 'Calibri'
  });
  s.addText(
    'Automated Academic Operations, Predictive Machine Learning Models, Personalized Recommendations & Multi-LLM Copilot (Gemini / Claude / ChatGPT Ready)',
    { x: 0.75, y: 3.05, w: 8.4, h: 0.75, fontSize: 15, color: 'CBD5E1', fontFace: 'Calibri' }
  );

  const pills = [
    ['Frontend', 'HTML5 · CSS3 · ES6+ SPA'],
    ['Backend', 'Node.js v22 · Express · JWT'],
    ['Database', 'SQLite + Supabase Schema'],
    ['ML & AI', '4 ML Models + Gemini AI']
  ];
  pills.forEach(([k, v], idx) => {
    const px = 0.75 + idx * 2.22;
    s.addShape(pptx.ShapeType.roundRect, {
      x: px, y: 4.15, w: 2.05, h: 0.85, rectRadius: 0.08,
      fill: { color: C.slate }, line: { color: '334155', width: 1 }
    });
    s.addText(k, { x: px + 0.14, y: 4.24, w: 1.8, h: 0.24, fontSize: 10.5, bold: true, color: '60A5FA' });
    s.addText(v, { x: px + 0.14, y: 4.5, w: 1.8, h: 0.38, fontSize: 10.5, color: C.white });
  });
}

// SLIDE 2: Problem Statement & Scope
{
  const s = pptx.addSlide();
  addHeader(s, 'Problem Statement, Objectives & Scope', 'Transforming manual campus administration into an intelligent real-time platform', 2);

  addCard(s, {
    x: 0.5, y: 1.2, w: 4.35, h: 1.85, accent: C.red,
    title: 'Challenges in Existing Manual Systems',
    body: '• Paper attendance registers & scattered Excel sheets cause delays and data errors.\n• Lack of real-time visibility into student attendance trends and exam performance.\n• Reactive administration: at-risk students are noticed only after exam failure.\n• Static notice boards fail to deliver targeted, timely alerts.'
  });
  addCard(s, {
    x: 5.15, y: 1.2, w: 4.35, h: 1.85, accent: C.teal,
    title: 'Proposed Smart Campus Solution',
    body: '• Unified full-stack web platform with role-based portals (Admin, Faculty, Student).\n• Real-time relational database tracking attendance, exams, resources & bookings.\n• 4 integrated ML models predicting dropout risk, exam scores, anomalies & study matches.\n• Multi-LLM AI Copilot & gamified XP engagement.'
  });
  addCard(s, {
    x: 0.5, y: 3.25, w: 4.35, h: 1.85, accent: C.blue,
    title: 'Core Objectives & Included Scope',
    body: '• Management: Student, faculty, course & enrollment CRUD.\n• Automation: Bulk attendance marking, auto-grading & facility booking payments.\n• Prediction: Attendance-risk classification & score forecasting.\n• Communication: Automated early-warning alerts & notifications.'
  });
  addCard(s, {
    x: 5.15, y: 3.25, w: 4.35, h: 1.85, accent: C.amber,
    title: 'Defined Project Boundaries (Excluded)',
    body: '• Hardware IoT sensors and physical RFID/biometric devices.\n• Physical campus CCTV / security gate access control.\n• Multi-campus federation (focused on single-campus unified operations).\n• Enables pure software deployment on standard cloud/local servers.'
  });
}

// SLIDE 3: Languages & Technology Stack Chosen
{
  const s = pptx.addSlide();
  addHeader(s, 'Languages & Technology Stack Chosen', 'Why each language, framework, and library was selected for reliability and speed', 3);

  const rows = [
    [
      { text: 'Layer', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Languages / Tools', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Why Chosen & Engineering Benefit', options: { bold: true, color: C.white, fill: C.navy } }
    ],
    ['Frontend UI', 'HTML5, CSS3, Modern JavaScript (ES6+ Modules), Custom SVG Charts', 'Zero external CDN fragility; works 100% offline/online with fast SPA rendering and responsive dashboard charts.'],
    ['Backend API', 'Node.js v22 (JavaScript ESM), Express.js, JWT, bcryptjs', 'Unified JavaScript stack across client and server; clean REST endpoints with stateless JWT & role-based access control.'],
    ['Database', 'SQL (SQLite via Node.js DatabaseSync) + PostgreSQL/Supabase SQL', 'Zero-setup relational persistence locally with full ACID foreign keys plus drop-in Supabase migration script.'],
    ['Machine Learning', 'Pure JavaScript Numerical ML Engine (Gradient Descent & Statistics)', 'Trains directly on live SQLite cohorts with zero heavy Python runtime conflicts; sub-millisecond What-If inference.'],
    ['Generative AI', 'Google Gemini API + Claude & ChatGPT Adapters + Local AI Engine', 'Model-agnostic LLM architecture supporting Gemini 2.5 Flash/Pro, Claude 3.5, GPT-4o-mini & offline grounded AI.'],
    ['Presentation', 'PptxGenJS (Node.js)', 'Programmatically generates structured executive PowerPoint decks directly from the project workspace.']
  ];

  s.addTable(rows, {
    x: 0.5, y: 1.22, w: 9.0, h: 3.85,
    colW: [1.55, 3.1, 4.35],
    border: { type: 'solid', color: C.border, pt: 1 },
    fontSize: 10.5, fontFace: 'Calibri', color: C.text,
    fill: { color: C.white }, valign: 'middle'
  });
}

// SLIDE 4: System Architecture
{
  const s = pptx.addSlide();
  addHeader(s, 'Layered System Architecture', 'Clean separation of concerns: Presentation -> Controller -> Service -> ML/AI -> DAO -> Database', 4);

  const layers = [
    ['1. Frontend Web Portal (public/)', 'Role-based SPA (Admin, Faculty, Student), SVG Analytics, ML Simulator & AI Chat', C.blue],
    ['2. Controller / REST Router (src/routes/api.js)', 'Express endpoints, JWT verification, RBAC middleware & request validation', C.violet],
    ['3. Service & ML/AI Layer (src/services/ + src/ml/)', 'Business rules, XP gamification, 4 ML models & Gemini/Claude/ChatGPT Copilot', C.teal],
    ['4. DAO Layer (src/dao/)', '10 dedicated Data Access Objects isolating parameterized SQL CRUD queries', C.amber],
    ['5. Relational Database (src/db/)', 'SQLite DatabaseSync (14 tables) + Supabase PostgreSQL migration schema', C.navy]
  ];

  layers.forEach(([title, desc, col], i) => {
    const ly = 1.2 + i * 0.78;
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.8, y: ly, w: 8.4, h: 0.62, rectRadius: 0.08,
      fill: { color: C.white }, line: { color: col, width: 1.6 }
    });
    s.addShape(pptx.ShapeType.rect, { x: 0.8, y: ly, w: 0.14, h: 0.62, fill: { color: col } });
    s.addText(title, { x: 1.08, y: ly + 0.07, w: 7.9, h: 0.24, fontSize: 12.5, bold: true, color: C.text });
    s.addText(desc, { x: 1.08, y: ly + 0.32, w: 7.9, h: 0.24, fontSize: 10.5, color: C.muted });
  });
}

// SLIDE 5: Database Design
{
  const s = pptx.addSlide();
  addHeader(s, 'Relational Database Design (14 Tables)', 'Normalized schema implementing the Smart Campus ER diagram + Orders, AI & Booking modules', 5);

  addCard(s, {
    x: 0.5, y: 1.2, w: 4.35, h: 3.9, accent: C.blue,
    title: 'Core Academic Entities',
    body: '• users: Authentication credentials, bcrypt password hashes, role (student/faculty/admin).\n• students: Profile, department, year, roll_number, xp_points, streak_days, badge.\n• staff: Faculty profile, department, designation.\n• courses: course_code, credits, assigned faculty.\n• enrollments: Many-to-many student-course links.\n• attendance: Daily Present/Late/Absent ledger.\n• exams & results: Scheduled tests, marks & auto-grades.'
  });
  addCard(s, {
    x: 5.15, y: 1.2, w: 4.35, h: 3.9, accent: C.violet,
    title: 'Smart Operations, Orders & AI Entities',
    body: '• resources & bookings: Study packs, lab/hall reservations, fees & payment refs (TXN-SC-xxxx).\n• campus_items & orders: Lab kits, canteen combos, print packs, payment method & status lifecycle.\n• notifications: Role-targeted announcements & ML-triggered risk alerts.\n• ai_logs: Tracks every AI Copilot interaction, feature name, model used & summary.\n\nSupabase Ready:\n• Includes src/db/supabase_schema.sql for instant PostgreSQL cloud deployment.'
  });
}

// SLIDE 6: ML Models Part 1
{
  const s = pptx.addSlide();
  addHeader(s, 'Machine Learning Models (1 & 2): Prediction & Classification', 'Trained live on SQLite student cohorts for early intervention and score forecasting', 6);

  addCard(s, {
    x: 0.5, y: 1.22, w: 4.35, h: 3.85, accent: C.red,
    title: 'Model 1: Logistic Regression Risk Classifier',
    body: '• File: src/ml/attendanceRiskModel.js\n• Algorithm: Sigmoid Binary Classifier trained with Batch Gradient Descent (600 epochs) + L2 Regularization.\n• Input Features:\n  1. Overall Attendance Rate\n  2. Recent 5-Session Attendance Trend\n  3. Past Exam Average Score\n  4. Engagement XP Normalized\n• Outputs: Risk Probability (0–100%), Tier (Low / Moderate / High), and explainable risk factors.\n• Training Accuracy: >= 88% on cohort + baseline.'
  });
  addCard(s, {
    x: 5.15, y: 1.22, w: 4.35, h: 3.85, accent: C.teal,
    title: 'Model 2: Multiple Linear Regression Forecaster',
    body: '• File: src/ml/performancePredictor.js\n• Algorithm: Ordinary Least Squares via Gradient Descent (800 epochs).\n• Input Features:\n  1. Attendance Percentage\n  2. Historical Exam Average\n  3. Gamification XP Engagement\n  4. Course Credit Load\n• Outputs: Predicted Next Exam Score (0–100), Projected Letter Grade (O to F), Confidence Interval (±MAE), and R² metric (> 0.90).'
  });
}

// SLIDE 7: ML Models Part 2
{
  const s = pptx.addSlide();
  addHeader(s, 'Machine Learning Models (3 & 4): Recommendations & Anomalies', 'Personalized learning pathways and statistical cohort monitoring', 7);

  addCard(s, {
    x: 0.5, y: 1.22, w: 4.35, h: 3.85, accent: C.violet,
    title: 'Model 3: Cosine-Similarity Recommender',
    body: '• File: src/ml/recommenderEngine.js\n• Algorithm: Multi-dimensional feature vector Cosine Similarity + course gap analysis.\n• How it works:\n  - Encodes student department, year, academic need & high-achiever signals.\n  - Ranks study workbooks & smart labs by similarity score (0%–100%).\n  - Flags weak courses (<78% attendance or <65% marks) with concrete next steps.\n  - Generates Gamified XP Quests (+80 to +150 XP).'
  });
  addCard(s, {
    x: 5.15, y: 1.22, w: 4.35, h: 3.85, accent: C.amber,
    title: 'Model 4: Z-Score Statistical Anomaly Detector',
    body: '• File: src/ml/anomalyDetector.js\n• Algorithm: Cohort Mean/StdDev Z-Score + Rolling 5-Session Drop Detection.\n• Trigger Thresholds:\n  - Attendance Z-score <= -1.15\n  - Recent 5-class attendance drop >= 10%\n  - Exam Score Z-score <= -1.20\n• Impact: Automatically surfaces Critical/Medium outliers on the Dashboard and triggers faculty early-warning alerts.'
  });
}

// SLIDE 8: Generative AI Models & Features
{
  const s = pptx.addSlide();
  addHeader(s, 'Generative AI Models & AI Features Built', 'Multi-LLM integration supporting Google Gemini, Anthropic Claude & OpenAI ChatGPT', 8);

  addCard(s, {
    x: 0.5, y: 1.2, w: 4.35, h: 3.9, accent: C.blue,
    title: 'LLM Models & Hybrid AI Architecture',
    body: '• Primary Cloud LLM: Google Gemini API (gemini-2.5-flash / gemini-2.5-pro) via native REST integration.\n• Multi-Model Adapters: Built-in provider support for Anthropic Claude (claude-3-5-sonnet) & OpenAI ChatGPT (gpt-4o-mini).\n• Always-On Local Fallback: Smart Campus ML-Grounded AI Engine grounded in live SQLite metrics & ML predictions—ensuring 100% uptime even offline without API keys.'
  });
  addCard(s, {
    x: 5.15, y: 1.2, w: 4.35, h: 3.9, accent: C.violet,
    title: '4 Live AI Features in the Platform',
    body: '1. AI Campus Copilot Chat: Answers natural-language questions about attendance, grades, and cohorts.\n2. Personalized AI Study Roadmap: Synthesizes weak courses, Cosine resource matches & ML forecast.\n3. AI Alert Composer: Drafts professional faculty warning messages for High-Risk students.\n4. Executive Campus Brief: Summarizes KPIs, top performers & anomaly diagnostics—logged in ai_logs.'
  });
}

// SLIDE 9: Complete Web Application Modules
{
  const s = pptx.addSlide();
  addHeader(s, 'What I Built: Complete Full-Stack Web Modules', '11 interactive views tailored for Admin, Faculty, and Student workflows', 9);

  const cards = [
    ['Executive Dashboard', 'Live KPIs, SVG attendance trend curve, Risk Donut chart, Dept bars, XP Leaderboard & Anomaly table.', C.blue],
    ['Students, Staff & Courses', 'Full CRUD directories, instant search, course enrollment & modal ML Profile with predicted grades.', C.teal],
    ['Attendance & Self Check-In', 'Faculty bulk marking + Student self check-in (+10 XP) that auto-runs ML risk checks & fires alerts.', C.amber],
    ['Exams & Auto-Grading', 'Schedule exams, record marks & auto-compute grades (O, A+, A, B+, B, C, F) + XP bonuses.', C.violet],
    ['Bookings, Orders & Payments', 'Reserve Smart Labs & order campus kits/meals/prints with UPI/Card/Wallet & TXN-SC receipts.', C.teal],
    ['Reports & Notifications', 'Generate Attendance, Academic, ML Risk & Finance reports (CSV/Print PDF) + role alerts.', C.red]
  ];

  cards.forEach(([title, body, col], i) => {
    const colIdx = i % 3;
    const rowIdx = Math.floor(i / 3);
    addCard(s, {
      x: 0.5 + colIdx * 3.08,
      y: 1.22 + rowIdx * 1.98,
      w: 2.86,
      h: 1.82,
      title,
      body,
      accent: col
    });
  });
}

// SLIDE 10: Interactive ML Lab & What-If Simulator
{
  const s = pptx.addSlide();
  addHeader(s, 'Interactive ML Lab & What-If Simulator', 'Empowering students and faculty to simulate outcomes before exams', 10);

  addCard(s, {
    x: 0.5, y: 1.25, w: 4.35, h: 3.8, accent: C.blue,
    title: 'Live "What-If" Simulation Sliders',
    body: '• Interactive controls in the ML Lab tab:\n  - Overall Attendance % (25% – 100%)\n  - Recent 5-Class Trend % (20% – 100%)\n  - Past Exam Average % (25% – 100%)\n  - Gamification Engagement XP (100 – 1000)\n• Sends real-time POST /api/ml/simulate requests to both trained regression models.\n• Immediately updates Risk Probability %, Risk Tier, Predicted Score & Projected Grade.'
  });
  addCard(s, {
    x: 5.15, y: 1.25, w: 4.35, h: 3.8, accent: C.teal,
    title: 'Gamified Student Engagement Loop',
    body: '• Attendance & Self Check-In: +10 XP per Present session.\n• Smart Lab Bookings & Orders: +25 XP per slot, +15 to +50 XP per campus order.\n• Exam Excellence: +15 to +35 XP for >=60% / >=80% scores.\n• AI Quests: Tailored weekly recovery & peer-study challenges.\n• Live Campus Leaderboard drives healthy student participation and measurable academic lift.'
  });
}

// SLIDE 11: Verification & Test Results
{
  const s = pptx.addSlide();
  addHeader(s, 'Verification, Testing & Observed Results', 'Automated 11-step end-to-end test suite validating API, DB, ML & AI workflows', 11);

  const testRows = [
    [
      { text: 'Verification Check', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Scope Tested', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Result', options: { bold: true, color: C.white, fill: C.navy } }
    ],
    ['1. Frontend & Health', 'GET / (SPA HTML) & GET /api/health', 'PASSED (200 OK)'],
    ['2. Auth & RBAC', 'JWT login across Admin/Student + 401/403 enforcement', 'PASSED'],
    ['3. ML Training Pipeline', '10 seeded students -> Logistic Risk Acc & Linear R² > 0.8', 'PASSED'],
    ['4. Attendance & Check-In', 'Bulk faculty mark + student self check-in & ML risk alerts', 'PASSED'],
    ['5. Exams & Auto-Grade', 'Marks 91/100 automatically graded as O', 'PASSED'],
    ['6. Bookings, Orders & Pay', 'Facility booking & store order + TXN-SC receipts & status', 'PASSED'],
    ['7. What-If & Recommender', 'POST /api/ml/simulate (High Risk test) & Cosine matches', 'PASSED'],
    ['8. AI Copilot & Reports', 'POST /api/ai/chat study/risk plans & GET /api/reports/finance', 'PASSED']
  ];

  s.addTable(testRows, {
    x: 0.5, y: 1.22, w: 9.0, h: 3.85,
    colW: [2.4, 4.8, 1.8],
    border: { type: 'solid', color: C.border, pt: 1 },
    fontSize: 10.5, fontFace: 'Calibri', color: C.text,
    fill: { color: C.white }, valign: 'middle'
  });
}

// SLIDE 12: Conclusion & Future Enhancements
{
  const s = pptx.addSlide();
  addHeader(s, 'Conclusion & Future Roadmap', 'A complete, production-structured AI & ML Smart Campus platform', 12);

  addCard(s, {
    x: 0.5, y: 1.25, w: 4.35, h: 3.75, accent: C.teal,
    title: 'Key Achievements Summary',
    body: '• Built a complete full-stack web platform (Frontend + Express Backend + Relational SQLite DB).\n• Implemented clean Controller -> Service -> DAO -> Database architecture.\n• Trained 4 real ML models (Risk Classifier, Score Forecaster, Cosine Recommender, Z-Score Anomaly Detector).\n• Integrated Gemini / Claude / ChatGPT-ready AI Copilot with offline ML-grounded fallback.'
  });
  addCard(s, {
    x: 5.15, y: 1.25, w: 4.35, h: 3.75, accent: C.blue,
    title: 'Future Enhancements',
    body: '• One-click cloud deployment with Supabase PostgreSQL using included supabase_schema.sql.\n• Progressive Web App (PWA) & mobile notifications for instant attendance alerts.\n• Campus SSO / OAuth2 integration and automated PDF report-card exports.\n• Deep-learning sequence models as multi-semester historical datasets grow.'
  });
}

await pptx.writeFile({ fileName: OUTPUT_PATH });
console.log(`Generated PowerPoint presentation at: ${OUTPUT_PATH}`);
