import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { authService } from '../services/authService.js';
import { analyticsService } from '../services/analyticsService.js';
import { campusService } from '../services/campusService.js';
import { studentDao } from '../dao/studentDao.js';
import { staffDao } from '../dao/staffDao.js';
import { courseDao } from '../dao/courseDao.js';
import { attendanceDao } from '../dao/attendanceDao.js';
import { examDao } from '../dao/examDao.js';
import { resourceDao } from '../dao/resourceDao.js';
import { orderDao } from '../dao/orderDao.js';
import { notificationDao } from '../dao/notificationDao.js';
import { generateAiResponse } from '../ml/aiService.js';

const router = express.Router();

// Health check
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Smart Campus AI & ML Platform', timestamp: new Date().toISOString() });
});

// Authentication
router.post('/auth/login', (req, res, next) => {
  try {
    const { email, password } = req.body;
    const session = authService.login(email, password);
    res.json(session);
  } catch (err) {
    next(err);
  }
});

router.post('/auth/register', (req, res, next) => {
  try {
    const session = authService.register(req.body);
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: authService.getUserProfile(req.user) });
});

// Dashboard & Full ML Analytics
router.get('/dashboard', requireAuth, (req, res) => {
  authService.getUserProfile(req.user);
  const data = analyticsService.runFullMlPipeline();
  res.json(data);
});

// Students
router.get('/students', requireAuth, (_req, res) => {
  const pipeline = analyticsService.runFullMlPipeline();
  res.json({ students: pipeline.students });
});

router.get('/students/:id', requireAuth, (req, res) => {
  authService.getUserProfile(req.user);
  const pipeline = analyticsService.runFullMlPipeline();
  const student = pipeline.students.find((s) => s.student_id === Number(req.params.id));
  if (!student) return res.status(404).json({ error: 'Student not found' });
  const courses = courseDao.findByStudent(student.student_id);
  const results = examDao.findResults({ studentId: student.student_id });
  const recs = analyticsService.getStudentRecommendations(student.student_id);
  res.json({ student, courses, results, recommendations: recs });
});

router.post('/students', requireAuth, requireRole('admin', 'faculty'), (req, res, next) => {
  try {
    const created = campusService.createStudent(req.body);
    res.status(201).json({ student: created });
  } catch (err) {
    next(err);
  }
});

router.put('/students/:id', requireAuth, requireRole('admin', 'faculty'), (req, res) => {
  const updated = studentDao.update(Number(req.params.id), req.body);
  if (!updated) return res.status(404).json({ error: 'Student not found' });
  res.json({ student: updated });
});

router.delete('/students/:id', requireAuth, requireRole('admin'), (req, res) => {
  const deleted = studentDao.remove(Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Student not found' });
  res.json({ deleted: true });
});

// Staff
router.get('/staff', requireAuth, (_req, res) => {
  res.json({ staff: staffDao.findAll() });
});

router.post('/staff', requireAuth, requireRole('admin'), (req, res, next) => {
  try {
    const created = campusService.createStaffMember(req.body);
    res.status(201).json({ staff: created });
  } catch (err) {
    next(err);
  }
});

// Courses & Enrollments
router.get('/courses', requireAuth, (_req, res) => {
  res.json({ courses: courseDao.findAll() });
});

router.post('/courses', requireAuth, requireRole('admin', 'faculty'), (req, res) => {
  const created = courseDao.create(req.body);
  res.status(201).json({ course: created });
});

router.get('/courses/:id/students', requireAuth, (req, res) => {
  res.json({ students: courseDao.getEnrolledStudents(Number(req.params.id)) });
});

router.post('/enrollments', requireAuth, (req, res, next) => {
  try {
    const profile = authService.getUserProfile(req.user);
    const isStaff = ['admin', 'faculty'].includes(req.user.role);
    const targetStudentId = isStaff ? Number(req.body.studentId) : profile.student?.student_id;
    if (!targetStudentId || !req.body.courseId) {
      return res.status(400).json({ error: 'studentId and courseId are required' });
    }
    if (!isStaff && req.body.studentId && Number(req.body.studentId) !== profile.student?.student_id) {
      return res.status(403).json({ error: 'Students can only enroll themselves' });
    }
    const enrollment = courseDao.enrollStudent(targetStudentId, Number(req.body.courseId));
    res.status(201).json({ enrollment });
  } catch (err) {
    next(err);
  }
});

// Attendance
router.get('/attendance', requireAuth, (req, res) => {
  const records = attendanceDao.findAll({
    courseId: req.query.courseId,
    studentId: req.query.studentId,
    date: req.query.date
  });
  res.json({ records, trend: attendanceDao.getDailyTrend() });
});

router.post('/attendance/mark', requireAuth, requireRole('admin', 'faculty'), (req, res, next) => {
  try {
    const outcome = campusService.markAttendanceBulk(req.body);
    res.json(outcome);
  } catch (err) {
    next(err);
  }
});

router.post('/attendance/checkin', requireAuth, (req, res, next) => {
  try {
    const profile = authService.getUserProfile(req.user);
    const studentId = profile.student?.student_id || req.body.studentId;
    if (!studentId) {
      return res.status(400).json({ error: 'Student profile required for self check-in.' });
    }
    const result = campusService.studentSelfCheckIn({
      studentId,
      courseId: req.body.courseId,
      date: req.body.date
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Exams & Results
router.get('/exams', requireAuth, (_req, res) => {
  res.json({ exams: examDao.findAllExams() });
});

router.post('/exams', requireAuth, requireRole('admin', 'faculty'), (req, res) => {
  const exam = examDao.createExam(req.body);
  res.status(201).json({ exam });
});

router.get('/results', requireAuth, (req, res) => {
  const results = examDao.findResults({
    studentId: req.query.studentId,
    examId: req.query.examId
  });
  res.json({ results });
});

router.post('/results', requireAuth, requireRole('admin', 'faculty'), (req, res, next) => {
  try {
    const result = campusService.recordExamResult(req.body);
    res.json({ result });
  } catch (err) {
    next(err);
  }
});

// Resources, Smart Bookings & Payments
router.get('/resources', requireAuth, (req, res) => {
  const resources = resourceDao.findAll();
  const profile = authService.getUserProfile(req.user);
  const bookings =
    req.user.role === 'student'
      ? profile.student
        ? resourceDao.findBookings(profile.student.student_id)
        : []
      : resourceDao.findBookings();
  res.json({ resources, bookings });
});

router.post('/resources', requireAuth, requireRole('admin', 'faculty'), (req, res) => {
  const resource = resourceDao.create({
    ...req.body,
    uploadedBy: req.user.user_id
  });
  res.status(201).json({ resource });
});

router.post('/bookings', requireAuth, (req, res, next) => {
  try {
    const profile = authService.getUserProfile(req.user);
    const studentId = req.user.role === 'student'
      ? profile.student?.student_id
      : (req.body.studentId || profile.student?.student_id);
    if (!studentId) {
      return res.status(400).json({ error: 'Please select a student for this booking.' });
    }
    const booking = campusService.bookResource({
      studentId,
      resourceId: req.body.resourceId,
      bookingDate: req.body.bookingDate,
      timeSlot: req.body.timeSlot
    });
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

// Campus Orders & Payments
router.get('/orders', requireAuth, (req, res) => {
  const catalog = orderDao.findCatalog();
  const profile = authService.getUserProfile(req.user);
  const orders =
    req.user.role === 'student'
      ? profile.student
        ? orderDao.findOrders(profile.student.student_id)
        : []
      : orderDao.findOrders();
  res.json({ catalog, orders });
});

router.post('/orders', requireAuth, (req, res, next) => {
  try {
    const profile = authService.getUserProfile(req.user);
    const studentId = req.user.role === 'student'
      ? profile.student?.student_id
      : (req.body.studentId || profile.student?.student_id);
    if (!studentId) {
      return res.status(400).json({ error: 'Please select a student for this order.' });
    }
    const result = campusService.placeOrder({
      studentId,
      itemId: req.body.itemId,
      quantity: req.body.quantity,
      paymentMethod: req.body.paymentMethod,
      notes: req.body.notes
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id/status', requireAuth, requireRole('admin', 'faculty'), (req, res, next) => {
  try {
    const order = campusService.updateOrderStatus({
      orderId: req.params.id,
      orderStatus: req.body.orderStatus
    });
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

// Institutional & Student Reports
router.get('/reports/:type', requireAuth, (req, res) => {
  const profile = authService.getUserProfile(req.user);
  const report = campusService.generateCampusReport(req.params.type, profile);
  res.json(report);
});

// Notifications
router.get('/notifications', requireAuth, (req, res) => {
  authService.getUserProfile(req.user);
  res.json({ notifications: notificationDao.findForUser(req.user) });
});

router.post('/notifications', requireAuth, requireRole('admin', 'faculty'), (req, res) => {
  const notification = notificationDao.create(req.body);
  res.status(201).json({ notification });
});

router.patch('/notifications/:id/read', requireAuth, (req, res) => {
  res.json(notificationDao.markRead(req.params.id));
});

// ML Lab Endpoints
router.get('/ml/overview', requireAuth, (_req, res) => {
  const pipeline = analyticsService.runFullMlPipeline();
  res.json({
    models: pipeline.models,
    anomalies: pipeline.anomalies,
    students: pipeline.students,
    departmentStats: pipeline.departmentStats
  });
});

router.post('/ml/simulate', requireAuth, (req, res) => {
  const result = analyticsService.simulateWhatIf(req.body);
  res.json(result);
});

router.get('/ml/recommendations/:studentId', requireAuth, (req, res) => {
  const recs = analyticsService.getStudentRecommendations(req.params.studentId);
  if (!recs) return res.status(404).json({ error: 'Student not found' });
  res.json(recs);
});

// Generative AI Campus Copilot (Gemini / Claude / ChatGPT adapter + ML-grounded fallback)
router.post('/ai/chat', requireAuth, async (req, res, next) => {
  try {
    const { prompt, feature, provider, model, apiKey, studentId } = req.body;
    const pipeline = analyticsService.runFullMlPipeline();
    const profile = authService.getUserProfile(req.user);
    const targetStudentId = studentId || profile.student?.student_id || pipeline.students[0]?.student_id;
    const recBundle = targetStudentId ? analyticsService.getStudentRecommendations(targetStudentId) : null;

    const output = await generateAiResponse({
      user: req.user,
      prompt,
      feature: feature || 'campus_copilot',
      provider: provider || 'auto',
      model: model || '',
      apiKey: apiKey || '',
      context: {
        summary: pipeline.summary,
        students: pipeline.students,
        anomalies: pipeline.anomalies,
        selectedStudent: recBundle?.student,
        recommendations: recBundle
      }
    });

    res.json(output);
  } catch (err) {
    next(err);
  }
});

export default router;
