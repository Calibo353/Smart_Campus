# Title: Smart Campus

## 1. Abstract
In modern educational campuses, managing student activities, attendance, resource allocation, and engagement can be time-consuming and prone to inefficiencies. Traditional manual systems often fail to provide real-time updates, personalized tracking, and interactive experiences, leading to administrative delays and reduced student participation.

The Smart Campus project proposes a comprehensive digital platform that automates campus management by integrating modules for attendance tracking, resource booking, order management, payments, and gamified student engagement. By leveraging real-time databases, interactive dashboards, and intelligent tracking, the system ensures efficient operations, transparency, and active participation. This solution enhances campus productivity, reduces administrative overhead, and provides a futuristic, engaging, and interactive environment for students and faculty alike.

## 2. Introduction
- **Background of the Domain:** A Smart Campus leverages Artificial Intelligence (AI) and Machine Learning (ML) to enhance the efficiency of academic and administrative processes. Traditional systems rely on manual work and static platforms, which are time-consuming and lack intelligence. Smart Campus introduces AI-driven automation, prediction, and personalization to improve the overall campus experience.
- **Motivation for the Project:** To create an AI-powered platform that simplifies daily campus activities, provides intelligent insights, and ensures smarter decision-making for students, faculty, and administration.
- **Key Objectives:**
  - Management
  - Automation
  - Prediction
  - Communication

## 3. Problem Statement
Currently, campuses rely on manual or semi-digital systems for managing academic schedules, student records, attendance, and administrative tasks. This often results in errors, delays, and fragmented data. Students, faculty, and administrators face difficulties in accessing real-time information, tracking performance, and making data-driven decisions.

Moreover, the lack of automation and intelligent insights prevents proactive management of campus activities, such as predicting student performance, monitoring attendance trends, and optimizing resource allocation. This project develops an AI-powered Smart Campus system that automates core processes, integrates data across departments, and provides intelligent insights for better decision-making.

## 4. Scope of the Project
**Include:**
- Attendance management
- Student records management
- Performance tracking
- Notifications to students and faculty
- AI-based insights and suggestions

**Exclude:**
- IoT integration
- Hardware devices
- Campus security systems
- Multi-campus support

## 5. System Requirements
**Functional Requirements:**
- Student tracking
- Attendance monitoring
- Resource allocation
- Event notifications
- Academic performance analysis

**Non-Functional Requirements:**
- Security of student data (JWT + bcrypt password hashing + role-based access control)
- Scalability (layered architecture supporting growing student and course datasets)
- Usability (both interactive Web interface and CLI interface)

## 6. System Analysis
**Existing System:**
- Manual attendance registers
- Excel sheets for student and resource management
- Notifications via notice boards or emails

**Proposed System:**
- Automated Smart Campus system with relational database + ML/AI integration
- AI-powered attendance tracking, risk prediction, and resource allocation
- Real-time notifications and performance insights

**Advantages:**
- Reduces manual errors
- Saves time for staff and students
- Provides accurate tracking of attendance and campus resources
- Offers analytical insights into student performance
- Enables proactive management of campus events and facilities

## 7. Database Design
- **Users:** `user_id`, `name`, `email`, `password_hash`, `role`, `created_at`
- **Students:** `student_id`, `user_id`, `first_name`, `last_name`, `email`, `phone`, `department`, `year`, `roll_number`, `xp_points`, `streak_days`, `badge`
- **Staff:** `staff_id`, `user_id`, `first_name`, `last_name`, `email`, `phone`, `department`, `role`
- **Courses:** `course_id`, `course_name`, `course_code`, `department`, `credits`, `staff_id`
- **Enrollments:** `enrollment_id`, `student_id`, `course_id`, `enrolled_on`
- **Attendance:** `attendance_id`, `student_id`, `course_id`, `date`, `status`
- **Exams:** `exam_id`, `course_id`, `exam_name`, `exam_date`, `total_marks`
- **Results:** `result_id`, `student_id`, `exam_id`, `marks_obtained`, `grade`
- **Resources & Bookings:** `resources`, `bookings` (facility slots, payment status & references)
- **Notifications & AI Logs:** `notifications`, `ai_logs`

## 8. System Architecture
```
User (Web Portal or CLI)
       ↓
Controller Layer (Express REST API / CLI Router)
       ↓
Service Layer + ML & AI Engine
       ↓
DAO Layer (Data Access Objects)
       ↓
Database (SQLite + Supabase PostgreSQL Schema)
```

## 9. Expected Outcomes
- Efficient Student and Staff Management
- Course and Enrollment Tracking
- Attendance Monitoring with Automated Risk Alerts
- Exam Scheduling and Auto-Graded Results Management
- Dual Web GUI and CLI Operations
- Reliable Relational Data Storage with Separation of Concerns

## 10. Future Enhancements
- Cloud deployment using the included Supabase PostgreSQL schema (`src/db/supabase_schema.sql`)
- Mobile application integration with push notifications
- Institutional Single Sign-On (SSO) and PDF report-card exports
- Integration with external library, hostel, and mess services

## 11. Conclusion
The Smart Campus project provides an efficient, AI- and ML-powered system to manage academic and administrative campus operations. By implementing a clean layered architecture (Controller, Service, ML/AI, DAO, Database) accessible through both a modern web portal and a CLI interface, the platform eliminates manual errors, delivers predictive student analytics, and improves campus-wide productivity and engagement.
