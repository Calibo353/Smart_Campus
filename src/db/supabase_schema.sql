-- Smart Campus Relational Schema (Supabase / PostgreSQL Compatible)

CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('student', 'faculty', 'admin')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS students (
  student_id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(30),
  department VARCHAR(80) NOT NULL,
  year INTEGER NOT NULL CHECK (year BETWEEN 1 AND 4),
  roll_number VARCHAR(40) UNIQUE NOT NULL,
  xp_points INTEGER DEFAULT 100,
  streak_days INTEGER DEFAULT 1,
  badge VARCHAR(60) DEFAULT 'Campus Explorer'
);

CREATE TABLE IF NOT EXISTS staff (
  staff_id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(30),
  department VARCHAR(80) NOT NULL,
  role VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS courses (
  course_id SERIAL PRIMARY KEY,
  course_name VARCHAR(140) NOT NULL,
  course_code VARCHAR(30) UNIQUE NOT NULL,
  department VARCHAR(80) NOT NULL,
  credits INTEGER NOT NULL DEFAULT 3,
  staff_id INTEGER REFERENCES staff(staff_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS enrollments (
  enrollment_id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
  enrolled_on DATE DEFAULT CURRENT_DATE,
  UNIQUE(student_id, course_id)
);

CREATE TABLE IF NOT EXISTS attendance (
  attendance_id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('Present', 'Absent', 'Late')),
  UNIQUE(student_id, course_id, date)
);

CREATE TABLE IF NOT EXISTS exams (
  exam_id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
  exam_name VARCHAR(140) NOT NULL,
  exam_date DATE NOT NULL,
  total_marks INTEGER NOT NULL DEFAULT 100
);

CREATE TABLE IF NOT EXISTS results (
  result_id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
  exam_id INTEGER NOT NULL REFERENCES exams(exam_id) ON DELETE CASCADE,
  marks_obtained REAL NOT NULL,
  grade VARCHAR(10) NOT NULL,
  UNIQUE(student_id, exam_id)
);

CREATE TABLE IF NOT EXISTS resources (
  resource_id SERIAL PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(60) NOT NULL,
  department VARCHAR(80) NOT NULL,
  file_path TEXT,
  description TEXT,
  uploaded_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  upload_date DATE DEFAULT CURRENT_DATE,
  is_bookable BOOLEAN DEFAULT FALSE,
  booking_fee REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS bookings (
  booking_id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
  resource_id INTEGER NOT NULL REFERENCES resources(resource_id) ON DELETE CASCADE,
  booking_date DATE NOT NULL,
  time_slot VARCHAR(60) NOT NULL,
  status VARCHAR(30) DEFAULT 'Confirmed',
  fee_amount REAL DEFAULT 0,
  payment_status VARCHAR(30) DEFAULT 'Paid',
  payment_ref VARCHAR(80),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
  notification_id SERIAL PRIMARY KEY,
  recipient_role VARCHAR(20) DEFAULT 'all',
  recipient_user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(40) DEFAULT 'info',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_logs (
  log_id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  feature VARCHAR(80) NOT NULL,
  model_used VARCHAR(80) NOT NULL,
  prompt_summary TEXT,
  response_summary TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS campus_items (
  item_id SERIAL PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  category VARCHAR(60) NOT NULL,
  description TEXT,
  price REAL NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 25,
  is_available BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS orders (
  order_id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
  item_id INTEGER NOT NULL REFERENCES campus_items(item_id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  total_amount REAL NOT NULL DEFAULT 0,
  payment_method VARCHAR(40) NOT NULL DEFAULT 'UPI',
  payment_status VARCHAR(30) NOT NULL DEFAULT 'Paid',
  payment_ref VARCHAR(80) NOT NULL,
  order_status VARCHAR(30) NOT NULL DEFAULT 'Placed' CHECK (order_status IN ('Placed', 'Preparing', 'Ready', 'Completed', 'Cancelled')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
