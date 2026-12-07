import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DB_DIR = path.resolve(__dirname, '../../data');
const DEFAULT_DB_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), 'smart_campus.db')
  : path.join(DEFAULT_DB_DIR, 'smart_campus.db');

let dbInstance = null;

/**
 * Initialize or return the singleton SQLite DatabaseSync connection.
 */
export function getDb(customPath) {
  if (dbInstance) return dbInstance;
  const dbPath = customPath || process.env.DB_PATH || DEFAULT_DB_PATH;
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  dbInstance = db;
  return dbInstance;
}

export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

/**
 * Create all relational tables matching the Smart Campus ER & Database Design.
 */
export function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student', 'faculty', 'admin')),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS students (
      student_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      department TEXT NOT NULL,
      year INTEGER NOT NULL CHECK (year BETWEEN 1 AND 4),
      roll_number TEXT UNIQUE NOT NULL,
      xp_points INTEGER DEFAULT 100,
      streak_days INTEGER DEFAULT 1,
      badge TEXT DEFAULT 'Campus Explorer'
    );

    CREATE TABLE IF NOT EXISTS staff (
      staff_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      department TEXT NOT NULL,
      role TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      course_id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_name TEXT NOT NULL,
      course_code TEXT UNIQUE NOT NULL,
      department TEXT NOT NULL,
      credits INTEGER NOT NULL DEFAULT 3,
      staff_id INTEGER REFERENCES staff(staff_id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      enrollment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
      enrolled_on TEXT DEFAULT (date('now')),
      UNIQUE(student_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS attendance (
      attendance_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('Present', 'Absent', 'Late')),
      UNIQUE(student_id, course_id, date)
    );

    CREATE TABLE IF NOT EXISTS exams (
      exam_id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
      exam_name TEXT NOT NULL,
      exam_date TEXT NOT NULL,
      total_marks INTEGER NOT NULL DEFAULT 100
    );

    CREATE TABLE IF NOT EXISTS results (
      result_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
      exam_id INTEGER NOT NULL REFERENCES exams(exam_id) ON DELETE CASCADE,
      marks_obtained REAL NOT NULL,
      grade TEXT NOT NULL,
      UNIQUE(student_id, exam_id)
    );

    CREATE TABLE IF NOT EXISTS resources (
      resource_id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      department TEXT NOT NULL,
      file_path TEXT,
      description TEXT,
      uploaded_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
      upload_date TEXT DEFAULT (date('now')),
      is_bookable INTEGER DEFAULT 0,
      booking_fee REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS bookings (
      booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
      resource_id INTEGER NOT NULL REFERENCES resources(resource_id) ON DELETE CASCADE,
      booking_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      status TEXT DEFAULT 'Confirmed',
      fee_amount REAL DEFAULT 0,
      payment_status TEXT DEFAULT 'Paid',
      payment_ref TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient_role TEXT DEFAULT 'all',
      recipient_user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT DEFAULT 'info',
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_logs (
      log_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
      feature TEXT NOT NULL,
      model_used TEXT NOT NULL,
      prompt_summary TEXT,
      response_summary TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS campus_items (
      item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 25,
      is_available INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS orders (
      order_id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
      item_id INTEGER NOT NULL REFERENCES campus_items(item_id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      total_amount REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      payment_status TEXT NOT NULL DEFAULT 'Paid',
      payment_ref TEXT NOT NULL,
      order_status TEXT NOT NULL DEFAULT 'Placed' CHECK (order_status IN ('Placed', 'Preparing', 'Ready', 'Completed', 'Cancelled')),
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}
