# Smart Campus — AI & ML Powered Campus Management Platform

## 1. Abstract

In modern educational institutions, managing student records, attendance, academic performance, facility bookings, campus orders, payments, and student engagement manually leads to administrative delays, data fragmentation, and missed early interventions.

**Smart Campus** is a full-stack digital platform that automates academic and campus operations using a clean **Layered Architecture (`Presentation -> Controller -> Service & ML/AI -> DAO -> Relational Database`)**. It combines role-based portals (`Admin`, `Faculty`, `Student`), real-time SQLite persistence (with a Supabase PostgreSQL migration schema), **4 live Machine Learning models**, **gamified XP engagement**, **campus order & payment processing**, **CSV/PDF reporting**, and a **Multi-Model Generative AI Campus Copilot** (Google Gemini, OpenAI ChatGPT, Anthropic Claude, plus a built-in offline ML-grounded fallback engine).

---

## 2. Introduction

- **Background:** Traditional campus tools rely on paper attendance registers, disconnected spreadsheets, and static notice boards that lack predictive intelligence.
- **Motivation:** Build an intelligent, unified platform that simplifies daily academic workflows while delivering proactive risk detection, score forecasting, personalized recommendations, and transparent communication.
- **Key Objectives:**
  - **Management:** Centralized CRUD for students, faculty, courses, enrollments, exams, and resources.
  - **Automation:** Bulk attendance marking, student self check-in, automatic exam grading (`O` to `F`), payment receipt generation (`TXN-SC-...`), and automated risk alerts.
  - **Prediction:** Real-time Logistic Regression attendance-risk classification, Multiple Linear Regression exam score forecasting, Cosine-Similarity resource recommendations, and Z-Score anomaly detection.
  - **Communication & Engagement:** Targeted campus notifications, AI-assisted alert drafting, and gamified XP quests and leaderboards.

---

## 3. Problem Statement

Campuses relying on manual or semi-digital workflows struggle with delayed attendance tracking, scattered student records, and reactive academic support—identifying struggling students only after exam failure. Furthermore, resource reservations, campus orders, and institutional reporting often run in separate silos. Smart Campus solves these challenges by unifying operations, automating tracking, and embedding predictive ML/AI directly into everyday workflows.

---

## 4. Scope of the Project

### Included
- Role-based authentication & authorization (`Admin`, `Faculty`, `Student`) via JWT and `bcryptjs`.
- Student, faculty, course, and enrollment management.
- Faculty bulk attendance marking, student self check-in (`+10 XP`), and automated ML risk alerts.
- Exam scheduling, marks entry, and automatic grade computation (`O`, `A+`, `A`, `B+`, `B`, `C`, `F`).
- Academic study materials, smart facility bookings, and campus store orders with payment tracking (`UPI`, `Campus Wallet`, `Card`, `TXN-SC-...` receipts) and order status lifecycle (`Placed` → `Preparing` → `Ready` → `Completed` / `Cancelled`).
- Executive analytics dashboard with SVG charts, gamified XP leaderboard, and Z-score anomaly watchlist.
- Interactive ML Lab with What-If simulator sliders and Cosine-Similarity recommender.
- Multi-LLM AI Campus Copilot (`Gemini`, `OpenAI`, `Claude` + offline ML-grounded fallback) with audit logging (`ai_logs`).
- Institutional Reports Center supporting live preview, CSV export, and printable PDF layout.
- Dual access via Web Single-Page Application (SPA) and terminal CLI (`src/cli.js`).

### Excluded
- Hardware IoT sensor integration and physical RFID/biometric devices.
- Physical campus security and CCTV systems.
- Multi-campus federation.

---

## 5. System Requirements

### Functional Requirements
1. **User Authentication & RBAC:** Secure sign-in and role enforcement across Admin, Faculty, and Student accounts.
2. **Student, Faculty & Course Tracking:** Create, inspect, search, enroll, and update academic entities.
3. **Attendance Monitoring:** Faculty bulk attendance marking, student self check-in, and trend visualization.
4. **Exam & Performance Management:** Exam scheduling, marks entry, automatic grading, and grade forecasting.
5. **Resource Allocation, Orders & Payments:** Facility slot booking, campus item ordering, stock decrement, payment receipt generation, and fulfillment updates.
6. **Notifications & Reporting:** Targeted alerts, read tracking, and downloadable CSV / printable PDF reports.
7. **AI & ML Insights:** Real-time risk scoring, anomaly detection, study recommendations, and conversational AI assistance.

### Non-Functional Requirements
- **Security:** Password hashing with `bcryptjs`, stateless JWT authentication, parameterized SQL queries, and role middleware (`requireAuth`, `requireRole`).
- **Maintainability & Scalability:** Strict separation of concerns across Presentation, Controller, Service, ML/AI, DAO, and Database layers, with drop-in PostgreSQL migration support (`src/db/supabase_schema.sql`).
- **Usability & Availability:** Responsive web SPA with zero external frontend dependencies, interactive CLI mode, and offline-capable ML/AI execution.

---

## 6. System Analysis (Existing vs. Proposed)

| Aspect | Existing Manual / Semi-Digital System | Proposed Smart Campus Platform |
| :--- | :--- | :--- |
| **Attendance** | Paper registers & delayed spreadsheets | Real-time bulk marking + Student self check-in + auto ML risk alerts |
| **Performance Tracking** | Manual grade sheets after exams | Auto-grading (`O`–`F`) + Multiple Linear Regression score forecasting |
| **Resource & Order Handling** | Manual logs & physical slips | Online lab booking & campus store orders with `TXN-SC` receipts & status tracking |
| **Notifications** | Physical notice boards & manual emails | Role-targeted real-time notification center + AI-drafted warning alerts |
| **Reporting** | Manual compilation across files | One-click Reports Center (ML Risk, Attendance, Performance, Finance) with CSV & Print PDF |

---

## 7. System Architecture

```text
User (Browser SPA / Terminal CLI)
        │
        ▼
Controller Layer        ── src/routes/api.js, src/middleware/auth.js, src/cli.js
        │
        ▼
Service & ML/AI Layer   ── src/services/ (authService, campusService, analyticsService)
        │                  src/ml/ (4 ML models + aiService)
        ▼
DAO Layer               ── src/dao/ (10 Data Access Objects)
        │
        ▼
Database Layer          ── SQLite via node:sqlite (14 tables) + src/db/supabase_schema.sql
```

### Layer Responsibilities
- **Presentation (`public/` & `src/cli.js`):** Responsive Vanilla ES6+ SPA with 11 interactive tabs and custom SVG charts (`charts.js`), plus an interactive CLI menu.
- **Controller (`src/routes/api.js`):** Parses REST requests, enforces JWT & role guards, and delegates to services/DAOs.
- **Service & ML/AI (`src/services/`, `src/ml/`):** Executes business rules, XP gamification, live model training/inference, and LLM orchestration.
- **DAO (`src/dao/`):** 10 dedicated modules (`userDao`, `studentDao`, `staffDao`, `courseDao`, `attendanceDao`, `examDao`, `resourceDao`, `orderDao`, `notificationDao`, `aiLogDao`) isolating SQL queries.
- **Database (`src/db/`):** Local relational SQLite database (`data/smart_campus.db`) with foreign keys enabled, plus PostgreSQL-compatible `supabase_schema.sql`.

---

## 8. Relational Database Design (14 Tables)

1. **`users`**: `user_id`, `name`, `email`, `password_hash`, `role` (`student` | `faculty` | `admin`), `created_at`
2. **`students`**: `student_id`, `user_id`, `first_name`, `last_name`, `email`, `phone`, `department`, `year`, `roll_number`, `xp_points`, `streak_days`, `badge`
3. **`staff`**: `staff_id`, `user_id`, `first_name`, `last_name`, `email`, `phone`, `department`, `role`
4. **`courses`**: `course_id`, `course_name`, `course_code`, `department`, `credits`, `staff_id`
5. **`enrollments`**: `enrollment_id`, `student_id`, `course_id`, `enrolled_on`
6. **`attendance`**: `attendance_id`, `student_id`, `course_id`, `date`, `status` (`Present` | `Absent` | `Late`)
7. **`exams`**: `exam_id`, `course_id`, `exam_name`, `exam_date`, `total_marks`
8. **`results`**: `result_id`, `student_id`, `exam_id`, `marks_obtained`, `grade`
9. **`resources`**: `resource_id`, `title`, `category`, `department`, `file_path`, `description`, `uploaded_by`, `upload_date`, `is_bookable`, `booking_fee`
10. **`bookings`**: `booking_id`, `student_id`, `resource_id`, `booking_date`, `time_slot`, `status`, `fee_amount`, `payment_status`, `payment_ref`, `created_at`
11. **`campus_items`**: `item_id`, `name`, `category`, `description`, `price`, `stock`, `is_available`
12. **`orders`**: `order_id`, `student_id`, `item_id`, `quantity`, `total_amount`, `payment_method`, `payment_status`, `payment_ref`, `order_status`, `notes`, `created_at`
13. **`notifications`**: `notification_id`, `recipient_role`, `recipient_user_id`, `title`, `message`, `type`, `is_read`, `created_at`
14. **`ai_logs`**: `log_id`, `user_id`, `feature`, `model_used`, `prompt_summary`, `response_summary`, `created_at`

---

## 9. Machine Learning & Generative AI Specification

1. **Logistic Regression Attendance-Risk Classifier (`src/ml/attendanceRiskModel.js`)**
   - Sigmoid binary classifier trained via Batch Gradient Descent (`600` epochs, L2 regularization `0.005`) on `[attendanceRate, recent5Rate, avgScoreRate, xpNormalized]`.
   - Outputs risk probability (`0–100%`), tier (`Low`, `Moderate`, `High`), and human-readable risk factors.
2. **Multiple Linear Regression Score Forecaster (`src/ml/performancePredictor.js`)**
   - Ordinary Least Squares via Gradient Descent (`800` epochs) on `[attendanceRate, pastScoreRate, xpNormalized, creditsNormalized]`.
   - Outputs predicted next exam score, projected grade (`O`–`F`), confidence interval (`±MAE`), and `R²` score.
3. **Cosine-Similarity Recommender (`src/ml/recommenderEngine.js`)**
   - Ranks study resources and smart labs via multi-dimensional vector cosine similarity, flags weak courses (`< 78%` attendance or `< 65%` score), and generates gamified XP quests.
4. **Z-Score Statistical Anomaly Detector (`src/ml/anomalyDetector.js`)**
   - Computes cohort mean and standard deviation to flag outliers (`attendanceZ <= -1.15`, `scoreZ <= -1.2`, or 5-session drop `>= 10%`).
5. **Multi-Model AI Campus Copilot (`src/ml/aiService.js`)**
   - Supports **Google Gemini** (`gemini-2.5-flash` / `gemini-2.5-pro`), **OpenAI** (`gpt-4o-mini`), and **Anthropic Claude** (`claude-3-5-sonnet-latest`), with automatic fallback to a deterministic **ML-Grounded AI Engine** and full audit logging in `ai_logs`.

---

## 10. Web Application Modules (11 Tabs)

1. **Executive Dashboard** — KPI cards, SVG charts, XP leaderboard, and anomaly watchlist.
2. **Students & Staff** — Searchable directory, student onboarding, and modal ML Profile viewer.
3. **Courses & Enrollments** — Curriculum catalog, course creation, and student enrollment.
4. **Attendance Tracker** — Faculty bulk marking (`+10 XP`) with ML risk alerts, plus Student Self Check-In.
5. **Exams & Results** — Exam scheduling and marks entry with auto-grading (`O`–`F`) and XP bonuses.
6. **Resources & Bookings** — Study packs and smart lab bookings with `TXN-SC` payment receipts (`+25 XP`).
7. **Orders & Payments** — Campus store catalog, UPI/Card/Wallet checkout (`+15`/`+50 XP`), and order status workflow.
8. **ML Lab & Recommender** — Live model metrics, interactive What-If sliders, and Cosine recommendations.
9. **AI Campus Copilot** — Prompt studio for study plans, risk diagnostics, alert drafts, and executive briefs.
10. **Reports Center** — Live report generation (`ML Risk`, `Attendance`, `Performance`, `Finance`), CSV download, and print-ready PDF view.
11. **Notifications** — Role-based inbox, read tracking, and campus-wide alert broadcasts.

---

## 11. Verification & Expected Outcomes

Automated end-to-end verification is implemented in `tests/verify.js` (`npm test`), validating:
1. Frontend HTML delivery and `/api/health`.
2. JWT authentication and role-based access control (`401` / `403` checks).
3. Live ML model training metrics (`attendanceRiskModel`, `performancePredictor`, `anomalies`).
4. Student CRUD and enrollment flow.
5. Bulk attendance marking and ML high-risk flagging.
6. Exam result recording and auto-grading (`91/100 -> O`).
7. Smart facility booking and `TXN-SC-` payment receipt generation.
8. ML What-If simulator (`High` risk verification) and Cosine-Similarity recommendations.
9. AI Campus Copilot study plan and risk diagnostic generation.
10. Campus Orders & Payments (`TXN-SC-ORD` + status update), Student Self Check-In, and Reports generation.

---

## 12. Future Enhancements & Conclusion

### Future Enhancements
- Production cloud deployment on PostgreSQL/Supabase using `src/db/supabase_schema.sql`.
- Progressive Web App (PWA) support with mobile push notifications.
- Institutional Single Sign-On (SSO / OAuth2) and integration with hostel and library systems.

### Conclusion
Smart Campus delivers a complete, layered, AI- and ML-driven campus management platform accessible via both a modern web portal and a CLI. By automating attendance, exams, bookings, orders, payments, reporting, and predictive student analytics, it eliminates manual inefficiencies and enables proactive academic support.
