import bcrypt from 'bcryptjs';
import { userDao } from '../dao/userDao.js';
import { studentDao } from '../dao/studentDao.js';
import { staffDao } from '../dao/staffDao.js';
import { courseDao } from '../dao/courseDao.js';
import { attendanceDao } from '../dao/attendanceDao.js';
import { examDao } from '../dao/examDao.js';
import { resourceDao } from '../dao/resourceDao.js';
import { orderDao } from '../dao/orderDao.js';
import { notificationDao } from '../dao/notificationDao.js';
import { analyticsService } from './analyticsService.js';

export const campusService = {
  createStudent(payload) {
    const { firstName, lastName, email, phone, department, year, rollNumber, password } = payload;
    if (!firstName || !lastName || !email || !department || !year || !rollNumber) {
      throw Object.assign(new Error('Missing required student fields'), { status: 400 });
    }
    if (userDao.findByEmail(email)) {
      throw Object.assign(new Error('Email already registered'), { status: 409 });
    }
    if (studentDao.findByRollNumber(rollNumber)) {
      throw Object.assign(new Error('Roll number already registered'), { status: 409 });
    }
    const passwordHash = bcrypt.hashSync(password || 'campus123', 10);
    const user = userDao.create({
      name: `${firstName} ${lastName}`,
      email,
      passwordHash,
      role: 'student'
    });
    const student = studentDao.create({
      userId: user.user_id,
      firstName,
      lastName,
      email,
      phone,
      department,
      year,
      rollNumber
    });

    // Auto-enroll in up to 2 department courses if available
    const deptCourses = courseDao.findAll().filter((c) => c.department === department).slice(0, 2);
    for (const c of deptCourses) {
      courseDao.enrollStudent(student.student_id, c.course_id);
    }

    notificationDao.create({
      recipientRole: 'student',
      recipientUserId: user.user_id,
      title: 'Welcome to Smart Campus AI',
      message: `Hello ${firstName}! Your academic profile (${rollNumber}) is active with +150 Starter XP.`,
      type: 'success'
    });

    return studentDao.findById(student.student_id);
  },

  markAttendanceBulk({ courseId, date, records }) {
    if (!courseId || !date || !Array.isArray(records) || !records.length) {
      throw Object.assign(new Error('courseId, date, and records[] are required'), { status: 400 });
    }
    for (const rec of records) {
      attendanceDao.upsertRecord({
        studentId: rec.studentId,
        courseId,
        date,
        status: rec.status
      });
      if (rec.status === 'Present') {
        studentDao.addXp(rec.studentId, 10);
      }
    }

    // Re-run ML pipeline to detect newly at-risk students and trigger proactive alerts
    const ml = analyticsService.runFullMlPipeline();
    const flagged = ml.students.filter(
      (s) => records.some((r) => Number(r.studentId) === s.student_id) && s.ml.riskTier === 'High'
    );

    for (const st of flagged) {
      notificationDao.create({
        recipientRole: 'faculty',
        recipientUserId: st.user_id,
        title: `ML Attendance Alert: ${st.first_name} ${st.last_name}`,
        message: `${st.first_name} ${st.last_name} (${st.roll_number}) is flagged High Risk (${st.ml.riskProbability}%) with ${st.attendance_pct}% attendance.`,
        type: 'warning'
      });
    }

    return {
      updatedCount: records.length,
      flaggedHighRisk: flagged.map((f) => ({
        student_id: f.student_id,
        name: `${f.first_name} ${f.last_name}`,
        riskProbability: f.ml.riskProbability
      }))
    };
  },

  recordExamResult({ studentId, examId, marksObtained }) {
    const result = examDao.upsertResult({ studentId, examId, marksObtained });
    if (marksObtained >= 80) {
      studentDao.addXp(studentId, 35);
    } else if (marksObtained >= 60) {
      studentDao.addXp(studentId, 15);
    }
    return result;
  },

  bookResource({ studentId, resourceId, bookingDate, timeSlot }) {
    const resource = resourceDao.findById(Number(resourceId));
    if (!resource) {
      throw Object.assign(new Error('Resource not found'), { status: 404 });
    }
    if (!resource.is_bookable) {
      throw Object.assign(new Error('This resource is a downloadable material, not a bookable facility'), { status: 400 });
    }
    const fee = Number(resource.booking_fee || 0);
    const paymentStatus = fee > 0 ? 'Paid' : 'Free (Student Quota)';
    const booking = resourceDao.createBooking({
      studentId,
      resourceId,
      bookingDate,
      timeSlot,
      feeAmount: fee,
      paymentStatus
    });
    studentDao.addXp(studentId, 25);

    const st = studentDao.findById(Number(studentId));
    if (st) {
      notificationDao.create({
        recipientRole: 'student',
        recipientUserId: st.user_id,
        title: `Facility Booking Confirmed: ${resource.title}`,
        message: `Booked for ${bookingDate} (${timeSlot}). Ref: ${booking.payment_ref}. +25 Engagement XP awarded!`,
        type: 'success'
      });
    }
    return booking;
  },

  createStaffMember(payload) {
    const { firstName, lastName, email, phone, department, role, password } = payload;
    if (!firstName || !lastName || !email || !department || !role) {
      throw Object.assign(new Error('Missing required staff fields'), { status: 400 });
    }
    if (userDao.findByEmail(email)) {
      throw Object.assign(new Error('Email already registered'), { status: 409 });
    }
    const passwordHash = bcrypt.hashSync(password || 'campus123', 10);
    const user = userDao.create({
      name: `${firstName} ${lastName}`,
      email,
      passwordHash,
      role: 'faculty'
    });
    return staffDao.create({
      userId: user.user_id,
      firstName,
      lastName,
      email,
      phone,
      department,
      role
    });
  },

  studentSelfCheckIn({ studentId, courseId, date }) {
    if (!studentId || !courseId) {
      throw Object.assign(new Error('studentId and courseId are required'), { status: 400 });
    }
    const enrolled = courseDao.findByStudent(Number(studentId));
    const course = enrolled.find((c) => c.course_id === Number(courseId));
    if (!course) {
      throw Object.assign(new Error('You are not enrolled in the selected course'), { status: 403 });
    }
    const sessionDate = date || new Date().toISOString().slice(0, 10);
    attendanceDao.upsertRecord({
      studentId: Number(studentId),
      courseId: Number(courseId),
      date: sessionDate,
      status: 'Present'
    });
    studentDao.addXp(Number(studentId), 10);

    const updatedCourse = courseDao.findByStudent(Number(studentId)).find((c) => c.course_id === Number(courseId));
    return {
      courseCode: course.course_code,
      courseName: course.course_name,
      date: sessionDate,
      status: 'Present',
      xpAwarded: 10,
      courseAttendancePct: updatedCourse?.course_attendance_pct ?? course.course_attendance_pct
    };
  },

  placeOrder({ studentId, itemId, quantity = 1, paymentMethod = 'UPI', notes = '' }) {
    const qty = Math.max(1, Math.min(20, Number(quantity) || 1));
    const item = orderDao.findItemById(Number(itemId));
    if (!item || !item.is_available) {
      throw Object.assign(new Error('Catalog item not found or unavailable'), { status: 404 });
    }
    if (item.stock < qty) {
      throw Object.assign(new Error(`Insufficient stock for ${item.name} (${item.stock} remaining)`), { status: 400 });
    }
    const totalAmount = Number((item.price * qty).toFixed(2));
    const order = orderDao.createOrder({
      studentId: Number(studentId),
      itemId: item.item_id,
      quantity: qty,
      totalAmount,
      paymentMethod,
      paymentStatus: 'Paid',
      notes
    });
    orderDao.decrementStock(item.item_id, qty);
    const xpEarned = item.category === 'Events' ? 50 : 15;
    studentDao.addXp(Number(studentId), xpEarned);

    const st = studentDao.findById(Number(studentId));
    if (st) {
      notificationDao.create({
        recipientRole: 'student',
        recipientUserId: st.user_id,
        title: `Order Confirmed: ${item.name}`,
        message: `Qty ${qty} · Paid ₹${totalAmount} via ${paymentMethod} (Ref: ${order.payment_ref}). +${xpEarned} Engagement XP awarded!`,
        type: 'success'
      });
    }
    return { order, xpEarned };
  },

  updateOrderStatus({ orderId, orderStatus }) {
    const allowed = ['Placed', 'Preparing', 'Ready', 'Completed', 'Cancelled'];
    if (!allowed.includes(orderStatus)) {
      throw Object.assign(new Error('Invalid order status'), { status: 400 });
    }
    const existing = orderDao.findOrderById(Number(orderId));
    if (!existing) {
      throw Object.assign(new Error('Order not found'), { status: 404 });
    }
    const updated = orderDao.updateOrderStatus(Number(orderId), orderStatus);
    if (existing.user_id && ['Ready', 'Completed'].includes(orderStatus)) {
      notificationDao.create({
        recipientRole: 'student',
        recipientUserId: existing.user_id,
        title: `Order ${orderStatus}: ${existing.item_name}`,
        message: `Your campus order (${existing.payment_ref}) is now ${orderStatus}.`,
        type: 'info'
      });
    }
    return updated;
  },

  generateCampusReport(type, userProfile) {
    const pipeline = analyticsService.runFullMlPipeline();
    const isScopedStudent = userProfile?.user?.role === 'student' && userProfile?.student;
    const studentId = isScopedStudent ? userProfile.student.student_id : null;

    const meta = {
      projectTitle: 'Smart Campus',
      generatedAt: new Date().toISOString(),
      generatedBy: userProfile?.user?.name || 'System',
      role: userProfile?.user?.role || 'admin',
      reportType: type
    };

    if (type === 'attendance') {
      const students = studentId
        ? pipeline.students.filter((s) => s.student_id === studentId)
        : pipeline.students;
      return {
        ...meta,
        title: 'Attendance Compliance & Trend Report',
        columns: ['Roll No', 'Student Name', 'Department', 'Year', 'Attendance %', 'Recent 5 %', 'ML Risk Tier'],
        rows: students.map((s) => [
          s.roll_number,
          `${s.first_name} ${s.last_name}`,
          s.department,
          s.year,
          `${s.attendance_pct}%`,
          `${s.recent_attendance_pct}%`,
          `${s.ml.riskTier} (${s.ml.riskProbability}%)`
        ])
      };
    }

    if (type === 'performance') {
      const results = examDao.findResults(studentId ? { studentId } : {});
      return {
        ...meta,
        title: 'Academic Exams & Grade Performance Report',
        columns: ['Roll No', 'Student Name', 'Course', 'Exam', 'Marks', 'Total', 'Grade'],
        rows: results.map((r) => [
          r.roll_number,
          r.student_name,
          r.course_code,
          r.exam_name,
          r.marks_obtained,
          r.total_marks,
          r.grade
        ])
      };
    }

    if (type === 'finance') {
      const bookings = resourceDao.findBookings(studentId);
      const orders = orderDao.findOrders(studentId);
      const rows = [
        ...bookings.map((b) => [
          'Facility Booking',
          b.payment_ref,
          b.student_name,
          b.resource_title,
          `${b.booking_date} (${b.time_slot})`,
          `₹${b.fee_amount}`,
          b.payment_status
        ]),
        ...orders.map((o) => [
          'Campus Order',
          o.payment_ref,
          o.student_name,
          `${o.item_name} x${o.quantity}`,
          o.order_status,
          `₹${o.total_amount}`,
          `${o.payment_status} (${o.payment_method})`
        ])
      ];
      return {
        ...meta,
        title: 'Campus Bookings, Orders & Payments Ledger',
        columns: ['Type', 'Payment Ref', 'Student', 'Item / Facility', 'Status / Slot', 'Amount', 'Payment'],
        rows
      };
    }

    // Default: ml_risk / executive
    const students = studentId
      ? pipeline.students.filter((s) => s.student_id === studentId)
      : pipeline.students;
    return {
      ...meta,
      title: 'Executive ML Risk & Intervention Report',
      columns: ['Roll No', 'Student', 'Dept', 'Attendance %', 'Avg Score %', 'Predicted Score', 'Risk Tier', 'XP'],
      rows: students.map((s) => [
        s.roll_number,
        `${s.first_name} ${s.last_name}`,
        s.department,
        `${s.attendance_pct}%`,
        `${s.avg_score_pct}%`,
        `${s.ml.predictedScore} (${s.ml.predictedGrade})`,
        `${s.ml.riskTier} (${s.ml.riskProbability}%)`,
        s.xp_points
      ])
    };
  }
};
