# 🎓 Smart Campus – AI & ML Powered Campus Management Platform

An intelligent, full-stack campus management platform that integrates **Machine Learning, Generative AI, and data-driven analytics** to simplify academic management and improve student outcomes.

Smart Campus provides role-based access for Admins, Faculty, and Students, with intelligent features such as attendance-risk prediction, academic performance forecasting, personalized study recommendations, anomaly detection, and an AI-powered Campus Copilot.

---

## 🚀 Key Features

### 1. Role-Based Authentication
- Secure login and authentication using JWT.
- Password hashing with bcryptjs.
- Separate dashboards for Admin, Faculty, and Students.
- Role-based access control.

### 2. Machine Learning Integration

| ML Model | Algorithm | Purpose |
|---|---|---|
| Attendance Risk Prediction | Logistic Regression | Identifies students at risk due to low attendance |
| Performance Prediction | Multiple Linear Regression | Predicts examination scores based on academic factors |
| Study Recommendations | Cosine Similarity | Recommends relevant study resources |
| Anomaly Detection | Z-Score | Detects unusual attendance and grade patterns |

### 3. AI Campus Copilot
An intelligent AI assistant that helps users understand campus-related information and academic insights.

**Supported AI Providers:**
- Google Gemini (Gemini 2.5 Flash / Pro)
- OpenAI ChatGPT
- Anthropic Claude
- Built-in ML-grounded fallback engine

The fallback engine allows the Copilot to provide responses without requiring an external LLM API key.

### 4. Interactive Dashboard
- Student academic performance overview.
- Attendance analytics.
- ML-based risk insights.
- Visual reports and statistics.
- Responsive SVG-based charts.

### 5. Academic Insights
- Attendance monitoring.
- Student performance analysis.
- Risk identification.
- Personalized study recommendations.
- Statistical anomaly detection.

---

## 🏗️ System Architecture

The application follows a **Layered Architecture** to maintain separation of concerns, modularity, and scalability.

```text
             FRONTEND
       HTML | CSS | JavaScript
                  |
                  v
          CONTROLLER LAYER
       Handles HTTP Requests
                  |
                  v
           SERVICE LAYER
       Business Logic & AI/ML
                  |
                  v
             DAO LAYER
        Database Operations
                  |
                  v
             DATABASE
          SQLite / Supabase
```

### Architecture Responsibilities

- **Controller:** Handles API requests and responses.
- **Service:** Implements business logic and coordinates ML/AI operations.
- **DAO:** Manages database queries and data access.
- **Database:** Stores student, faculty, attendance, and academic records.
- **ML Layer:** Generates predictions, recommendations, and anomaly insights.
- **AI Layer:** Provides intelligent responses through external LLMs or the local fallback engine.

---

## 🧠 Machine Learning Modules

### Attendance Risk Classifier
Uses Logistic Regression to classify students based on attendance-related risk factors.

### Exam Performance Predictor
Uses Multiple Linear Regression to estimate examination scores based on academic performance indicators.

### Resource Recommendation Engine
Uses Cosine Similarity to identify and recommend relevant learning resources based on student interests and academic needs.

### Anomaly Detection
Uses Z-Score statistical analysis to identify unusual patterns in attendance and academic grades.

---

## 📂 Project Structure

```text
Smart-Campus/
│
├── src/
│   ├── controllers/
│   ├── services/
│   ├── dao/
│   ├── db/
│   │   └── supabase_schema.sql
│   │
│   ├── ml/
│   │   ├── attendanceRiskModel.js
│   │   ├── performancePredictor.js
│   │   ├── recommenderEngine.js
│   │   ├── anomalyDetector.js
│   │   └── aiService.js
│   │
│   └── ...
│
├── public/
│   ├── HTML files
│   ├── CSS files
│   ├── JavaScript files
│   └── ...
│
├── .env.example
├── package.json
├── README.md
└── ...
```

*Note: The structure above highlights the main application layers and modules.*

---

## ⚙️ Installation & Setup

### Prerequisites

- Node.js v22 or later
- npm
- Web browser

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Navigate to the Project

```bash
cd Smart-Campus
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Start the Application

```bash
npm start
```

### Step 5: Open in Browser

```text
http://localhost:3000
```

---

## 🔐 Demo Login Credentials

All demo accounts use the following password:

**Password:** `campus123`

| Role | Email |
|---|---|
| Admin | admin@smartcampus.edu |
| Faculty | vikram.menon@smartcampus.edu |
| Student | aarav.sharma@smartcampus.edu |

---

## 🤖 Configure Generative AI (Optional)

The application supports external LLM providers.

To enable live AI responses:

1. Copy `.env.example` to `.env`.
2. Add your API key.

Example:

```env
GEMINI_API_KEY=your_gemini_api_key
```

3. Restart the application.

You can also configure an API key directly through the **AI Campus Copilot** panel in the application.

**Note:** External API configuration is optional. The built-in ML-grounded fallback engine is available without an external API key.

Never commit your `.env` file or expose API keys in your GitHub repository.

---

## 🧪 Testing & Verification

Run automated tests:

```bash
npm test
```

Regenerate the PowerPoint presentation:

```bash
npm run ppt
```

---

## 🔮 Future Enhancements

- Streamlit-based analytics and reporting interface.
- Advanced student performance analytics.
- Personalized AI-powered learning paths.
- Real-time academic notifications.
- Enhanced predictive analytics.
- Integration with additional campus services.

---

## 🎯 Project Objective

The main objective of Smart Campus is to transform traditional campus management into an intelligent, data-driven ecosystem.

By combining full-stack development, machine learning, statistical analysis, and Generative AI, the platform aims to:

- Improve academic monitoring.
- Identify students who may need academic support.
- Support data-driven decision-making.
- Provide personalized learning recommendations.
- Simplify campus information access through AI.

---

## 👩‍💻 Project Information

**Project Name:** Smart Campus – AI & ML Powered Campus Management Platform

**Project Domain:** Full-Stack Development | Artificial Intelligence | Machine Learning

**Core Concepts:** Layered Architecture, Predictive Analytics, Recommendation Systems, Anomaly Detection, Generative AI.

---

⭐ If you find this project interesting, consider giving the repository a star!

**Built with a vision to make campus management smarter through AI and Machine Learning.**
