import bcrypt from 'bcryptjs';
import { getDb } from './database.js';

export function computeGrade(marks, total = 100) {
  const pct = total > 0 ? (marks / total) * 100 : 0;
  if (pct >= 90) return 'O';
  if (pct >= 80) return 'A+';
  if (pct >= 70) return 'A';
  if (pct >= 60) return 'B+';
  if (pct >= 50) return 'B';
  if (pct >= 40) return 'C';
  return 'F';
}

export function seedOrdersCatalog(db = getDb()) {
  const itemCount = db.prepare('SELECT COUNT(*) AS count FROM campus_items').get().count;
  if (itemCount > 0) return;

  const insertItem = db.prepare(
    `INSERT INTO campus_items (name, category, description, price, stock, is_available)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const items = [
    ['Smart Campus Lab Kit (Sensors & Breadboard)', 'Lab Equipment', 'Complete prototyping kit for embedded systems & IoT simulation labs.', 350, 30, 1],
    ['Printed DBMS & ML Lab Manual Pack', 'Print & Books', 'Bound semester workbook with ER worksheets and ML formula sheets.', 120, 60, 1],
    ['Campus Café Power Meal Combo', 'Canteen', 'Pre-ordered nutritious lunch bowl + fresh juice pickup from Block A Café.', 95, 80, 1],
    ['3D Printer Filament & Maker Token (2 hrs)', 'Maker Lab', 'PLA filament spool allocation and supervised maker-bay run.', 180, 20, 1],
    ['Applied GenAI & Cloud Workshop Pass', 'Events', 'Hands-on weekend bootcamp ticket with certificate and +50 bonus XP.', 200, 45, 1],
    ['Express Thesis Print & Spiral Binding', 'Print & Books', 'High-resolution color project report print & binding pickup.', 150, 50, 1]
  ];
  const itemIds = items.map((it) => Number(insertItem.run(...it).lastInsertRowid));

  const students = db.prepare('SELECT student_id FROM students ORDER BY student_id ASC LIMIT 4').all();
  if (students.length >= 3) {
    const insertOrder = db.prepare(
      `INSERT INTO orders (student_id, item_id, quantity, total_amount, payment_method, payment_status, payment_ref, order_status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertOrder.run(students[0].student_id, itemIds[1], 1, 120, 'UPI', 'Paid', 'TXN-SC-ORD101', 'Completed', 'Collected at Library Print Desk');
    insertOrder.run(students[1].student_id, itemIds[4], 1, 200, 'Campus Wallet', 'Paid', 'TXN-SC-ORD102', 'Ready', 'Seat confirmed in Hall A-101');
    insertOrder.run(students[2].student_id, itemIds[2], 2, 190, 'Card', 'Paid', 'TXN-SC-ORD103', 'Preparing', 'Pickup at 1:00 PM break');
  }
}

/**
 * Seeds realistic campus records idempotently when database is empty.
 */
export function seedDatabase(db = getDb(), force = false) {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount > 0 && !force) {
    seedOrdersCatalog(db);
    return { seeded: false, message: 'Database already contains records.' };
  }

  if (force) {
    db.exec(`
      DELETE FROM orders;
      DELETE FROM campus_items;
      DELETE FROM ai_logs;
      DELETE FROM notifications;
      DELETE FROM bookings;
      DELETE FROM resources;
      DELETE FROM results;
      DELETE FROM exams;
      DELETE FROM attendance;
      DELETE FROM enrollments;
      DELETE FROM courses;
      DELETE FROM staff;
      DELETE FROM students;
      DELETE FROM users;
    `);
  }

  const defaultPassHash = bcrypt.hashSync('campus123', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  );
  const insertStudent = db.prepare(
    `INSERT INTO students (user_id, first_name, last_name, email, phone, department, year, roll_number, xp_points, streak_days, badge)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertStaff = db.prepare(
    `INSERT INTO staff (user_id, first_name, last_name, email, phone, department, role)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertCourse = db.prepare(
    `INSERT INTO courses (course_name, course_code, department, credits, staff_id)
     VALUES (?, ?, ?, ?, ?)`
  );
  const insertEnrollment = db.prepare(
    'INSERT INTO enrollments (student_id, course_id, enrolled_on) VALUES (?, ?, ?)'
  );
  const insertAttendance = db.prepare(
    'INSERT INTO attendance (student_id, course_id, date, status) VALUES (?, ?, ?, ?)'
  );
  const insertExam = db.prepare(
    'INSERT INTO exams (course_id, exam_name, exam_date, total_marks) VALUES (?, ?, ?, ?)'
  );
  const insertResult = db.prepare(
    'INSERT INTO results (student_id, exam_id, marks_obtained, grade) VALUES (?, ?, ?, ?)'
  );
  const insertResource = db.prepare(
    `INSERT INTO resources (title, category, department, file_path, description, uploaded_by, upload_date, is_bookable, booking_fee)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertBooking = db.prepare(
    `INSERT INTO bookings (student_id, resource_id, booking_date, time_slot, status, fee_amount, payment_status, payment_ref)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertNotification = db.prepare(
    `INSERT INTO notifications (recipient_role, recipient_user_id, title, message, type, is_read)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  // Admin account
  const adminUser = insertUser.run('Campus Administrator', 'admin@smartcampus.edu', defaultPassHash, 'admin');
  const adminUserId = Number(adminUser.lastInsertRowid);

  // Faculty accounts
  const facultySeed = [
    ['Ananya', 'Rao', 'ananya.rao@smartcampus.edu', '+91-98450-11001', 'CSE', 'Associate Professor'],
    ['Vikram', 'Menon', 'vikram.menon@smartcampus.edu', '+91-98450-11002', 'AI & DS', 'Professor & AI Lead'],
    ['Priya', 'Nair', 'priya.nair@smartcampus.edu', '+91-98450-11003', 'ECE', 'Assistant Professor'],
    ['Suresh', 'Iyer', 'suresh.iyer@smartcampus.edu', '+91-98450-11004', 'IT', 'Senior Lecturer']
  ];

  const staffIds = [];
  for (const f of facultySeed) {
    const u = insertUser.run(`${f[0]} ${f[1]}`, f[2], defaultPassHash, 'faculty');
    const s = insertStaff.run(Number(u.lastInsertRowid), ...f);
    staffIds.push(Number(s.lastInsertRowid));
  }

  // Student accounts (10 diverse profiles for ML training & analytics)
  const studentSeed = [
    ['Aarav', 'Sharma', 'aarav.sharma@smartcampus.edu', '+91-98765-20001', 'CSE', 3, '24CSE001', 940, 18, 'Academic Ace'],
    ['Diya', 'Patel', 'diya.patel@smartcampus.edu', '+91-98765-20002', 'AI & DS', 3, '24AID002', 880, 14, 'ML Innovator'],
    ['Rohan', 'Verma', 'rohan.verma@smartcampus.edu', '+91-98765-20003', 'CSE', 3, '24CSE003', 310, 2, 'Needs Boost'],
    ['Sneha', 'Reddy', 'sneha.reddy@smartcampus.edu', '+91-98765-20004', 'ECE', 2, '25ECE004', 790, 11, 'Lab Pioneer'],
    ['Kabir', 'Khan', 'kabir.khan@smartcampus.edu', '+91-98765-20005', 'AI & DS', 2, '25AID005', 420, 3, 'Rising Learner'],
    ['Meera', 'Joshi', 'meera.joshi@smartcampus.edu', '+91-98765-20006', 'IT', 4, '23IT006', 970, 22, 'Campus Legend'],
    ['Arjun', 'Das', 'arjun.das@smartcampus.edu', '+91-98765-20007', 'CSE', 2, '25CSE007', 260, 1, 'At-Risk Alert'],
    ['Nandini', 'Kulkarni', 'nandini.k@smartcampus.edu', '+91-98765-20008', 'ECE', 3, '24ECE008', 830, 12, 'Consistent Star'],
    ['Siddharth', 'Gupta', 'siddharth.g@smartcampus.edu', '+91-98765-20009', 'IT', 3, '24IT009', 640, 6, 'Steady Climber'],
    ['Tanvi', 'Bhat', 'tanvi.bhat@smartcampus.edu', '+91-98765-20010', 'AI & DS', 4, '23AID010', 915, 16, 'Research Scholar']
  ];

  const studentIds = [];
  for (const st of studentSeed) {
    const u = insertUser.run(`${st[0]} ${st[1]}`, st[2], defaultPassHash, 'student');
    const s = insertStudent.run(Number(u.lastInsertRowid), ...st);
    studentIds.push(Number(s.lastInsertRowid));
  }

  // Courses
  const courseSeed = [
    ['Machine Learning & Predictive Systems', 'CS401', 'AI & DS', 4, staffIds[1]],
    ['Full-Stack Web Engineering', 'CS302', 'CSE', 4, staffIds[0]],
    ['Database Management Systems', 'CS305', 'CSE', 3, staffIds[0]],
    ['Embedded & Signal Systems', 'EC301', 'ECE', 4, staffIds[2]],
    ['Cloud & Distributed Computing', 'IT402', 'IT', 3, staffIds[3]],
    ['Applied Generative AI', 'AI405', 'AI & DS', 4, staffIds[1]]
  ];

  const courseIds = [];
  for (const c of courseSeed) {
    const res = insertCourse.run(...c);
    courseIds.push(Number(res.lastInsertRowid));
  }

  // Enrollments (every student enrolled in 3 courses)
  const enrollmentMap = [
    [0, [0, 1, 2]],
    [1, [0, 2, 5]],
    [2, [0, 1, 2]],
    [3, [2, 3, 4]],
    [4, [0, 4, 5]],
    [5, [1, 2, 4]],
    [6, [0, 1, 2]],
    [7, [2, 3, 5]],
    [8, [1, 2, 4]],
    [9, [0, 4, 5]]
  ];

  for (const [sIdx, cList] of enrollmentMap) {
    for (const cIdx of cList) {
      insertEnrollment.run(studentIds[sIdx], courseIds[cIdx], '2026-08-01');
    }
  }

  // Attendance history (12 class dates for realistic trend + anomaly detection)
  const dates = [
    '2026-11-02', '2026-11-05', '2026-11-09', '2026-11-12',
    '2026-11-16', '2026-11-19', '2026-11-23', '2026-11-25',
    '2026-11-27', '2026-11-29', '2026-12-01', '2026-12-02'
  ];

  // Attendance profiles per student index (0..9)
  const studentAttendanceProfiles = {
    0: ['Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present'],
    1: ['Present', 'Present', 'Present', 'Late', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present'],
    2: ['Present', 'Present', 'Absent', 'Present', 'Absent', 'Absent', 'Absent', 'Late', 'Absent', 'Absent', 'Absent', 'Absent'], // Sudden drop -> At-Risk!
    3: ['Present', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Present', 'Present', 'Late', 'Present', 'Present', 'Present'],
    4: ['Present', 'Present', 'Absent', 'Present', 'Absent', 'Present', 'Absent', 'Absent', 'Present', 'Absent', 'Absent', 'Late'], // Moderate/High risk
    5: ['Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present'],
    6: ['Absent', 'Present', 'Absent', 'Absent', 'Absent', 'Late', 'Absent', 'Absent', 'Absent', 'Absent', 'Absent', 'Absent'], // Severe risk!
    7: ['Present', 'Present', 'Late', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Absent', 'Present', 'Present'],
    8: ['Present', 'Absent', 'Present', 'Present', 'Late', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Late', 'Present'],
    9: ['Present', 'Present', 'Present', 'Present', 'Present', 'Late', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present']
  };

  for (const [sIdx, cList] of enrollmentMap) {
    const profile = studentAttendanceProfiles[sIdx];
    cList.forEach((cIdx, offset) => {
      dates.forEach((d, dIdx) => {
        // Slight variation across courses while preserving overall student pattern
        let status = profile[dIdx];
        if (offset === 1 && dIdx === 4 && status === 'Present' && sIdx % 2 === 1) {
          status = 'Late';
        }
        insertAttendance.run(studentIds[sIdx], courseIds[cIdx], d, status);
      });
    });
  }

  // Exams (2 per course = 12 exams)
  const examIdsByCourse = {};
  courseIds.forEach((cid, idx) => {
    const e1 = insertExam.run(cid, 'Mid-Term Assessment', '2026-10-18', 100);
    const e2 = insertExam.run(cid, 'Lab & Practical Evaluation', '2026-11-20', 100);
    examIdsByCourse[cid] = [Number(e1.lastInsertRowid), Number(e2.lastInsertRowid)];
  });

  // Realistic base score correlation with attendance & engagement for ML training
  const baseScores = [92, 87, 46, 81, 58, 95, 38, 84, 71, 90];
  for (const [sIdx, cList] of enrollmentMap) {
    const base = baseScores[sIdx];
    cList.forEach((cIdx, pos) => {
      const [e1, e2] = examIdsByCourse[courseIds[cIdx]];
      const score1 = Math.max(22, Math.min(99, base + (pos === 0 ? 2 : pos === 1 ? -3 : 1)));
      const score2 = Math.max(20, Math.min(99, base + (pos === 0 ? 4 : pos === 1 ? -1 : -2)));
      insertResult.run(studentIds[sIdx], e1, score1, computeGrade(score1, 100));
      insertResult.run(studentIds[sIdx], e2, score2, computeGrade(score2, 100));
    });
  }

  // Resources (study materials + bookable smart campus facilities)
  const resourceSeed = [
    ['Neural Networks & Gradient Descent Workbook', 'Study Material', 'AI & DS', '/materials/ml-workbook.pdf', 'Step-by-step ML math, logistic regression, and feature engineering exercises.', adminUserId, '2026-11-10', 0, 0],
    ['DBMS Normalization & SQL Query Lab Pack', 'Study Material', 'CSE', '/materials/dbms-lab.pdf', 'Complete ER diagrams, 3NF practice problems, and indexing benchmarks.', adminUserId, '2026-11-12', 0, 0],
    ['Full-Stack REST API Architecture Blueprint', 'Study Material', 'CSE', '/materials/fullstack-api.pdf', 'Layered Controller-Service-DAO patterns and JWT authentication templates.', adminUserId, '2026-11-14', 0, 0],
    ['Signal Processing & Embedded Systems Notes', 'Study Material', 'ECE', '/materials/ece-signals.pdf', 'Fourier transforms, Z-domain filters, and lab schematics.', adminUserId, '2026-11-15', 0, 0],
    ['Distributed Cloud Systems Case Studies', 'Study Material', 'IT', '/materials/cloud-cases.pdf', 'CAP theorem, microservices scaling, and Kubernetes deployment labs.', adminUserId, '2026-11-18', 0, 0],
    ['AI & GPU Compute Innovation Lab (Room B-204)', 'Smart Facility', 'AI & DS', 'Block B, 2nd Floor', '32-seat GPU workstation lab equipped for ML model training and AI hackathons.', adminUserId, '2026-10-01', 1, 0],
    ['Smart Auditorium & Seminar Pod (Hall A-101)', 'Smart Facility', 'CSE', 'Block A, Ground Floor', 'Interactive 120-seat presentation hall with 4K projector and live streaming.', adminUserId, '2026-10-01', 1, 150],
    ['Robotics & Prototyping Maker Studio (Lab C-108)', 'Smart Facility', 'ECE', 'Block C, 1st Floor', 'High-precision soldering stations, oscilloscopes, and 3D printing bay.', adminUserId, '2026-10-01', 1, 100]
  ];

  const resourceIds = [];
  for (const r of resourceSeed) {
    const res = insertResource.run(...r);
    resourceIds.push(Number(res.lastInsertRowid));
  }

  // Sample Bookings & Payments
  insertBooking.run(studentIds[0], resourceIds[5], '2026-12-04', '10:00 AM - 12:00 PM', 'Confirmed', 0, 'Free (Student Quota)', 'TXN-SC-1001');
  insertBooking.run(studentIds[1], resourceIds[6], '2026-12-05', '02:00 PM - 04:00 PM', 'Confirmed', 150, 'Paid', 'TXN-SC-1002');
  insertBooking.run(studentIds[3], resourceIds[7], '2026-12-06', '11:00 AM - 01:00 PM', 'Confirmed', 100, 'Paid', 'TXN-SC-1003');

  // Initial Notifications
  insertNotification.run('all', null, 'End-Semester Exam Schedule Published', 'Final theory & practical exam timetable for Fall 2026 is now live under Exams & Results.', 'info', 0);
  insertNotification.run('student', null, 'AI Study Boost Week Active', 'Complete 2 recommended study modules and maintain >=85% attendance to earn +150 Gamification XP.', 'success', 0);
  insertNotification.run('faculty', null, 'ML Early-Warning Report Ready', '2 students in CSE & AI & DS crossed the High Attendance-Risk threshold. Review ML Lab for interventions.', 'warning', 0);

  seedOrdersCatalog(db);

  return { seeded: true, students: studentIds.length, courses: courseIds.length };
}

// Allow running directly via `npm run seed`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const res = seedDatabase(getDb(), true);
  console.log('Smart Campus database seeded:', res);
}
