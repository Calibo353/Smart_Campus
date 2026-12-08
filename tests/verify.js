import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEST_DB = path.resolve(__dirname, '../data/verify_test.db');

if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
process.env.DB_PATH = TEST_DB;

const { createApp } = await import('../src/server.js');
const { closeDb } = await import('../src/db/database.js');

const app = createApp();
const server = app.listen(0);
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

async function req(urlPath, { method = 'GET', token = null, body = null } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, data: json };
}

try {
  console.log('1. Checking frontend HTML & API health...');
  const htmlRes = await fetch(`${baseUrl}/`);
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.ok(html.includes('Smart Campus'));

  const health = await req('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  console.log('2. Testing JWT authentication across roles...');
  const badLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@smartcampus.edu', password: 'wrong' }
  });
  assert.equal(badLogin.status, 401);

  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@smartcampus.edu', password: 'campus123' }
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;
  assert.ok(adminToken);

  const studentLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { email: 'aarav.sharma@smartcampus.edu', password: 'campus123' }
  });
  assert.equal(studentLogin.status, 200);
  const studentToken = studentLogin.data.token;

  console.log('3. Verifying dashboard & trained ML models...');
  const dash = await req('/api/dashboard', { token: adminToken });
  assert.equal(dash.status, 200);
  assert.equal(dash.data.summary.totalStudents, 10);
  assert.ok(dash.data.models.attendanceRiskModel.trainingAccuracyPct >= 80);
  assert.ok(dash.data.models.performancePredictor.r2Score > 0.8);
  assert.ok(dash.data.anomalies.length >= 1);

  console.log('4. Testing Student RBAC & CRUD...');
  const forbiddenCreate = await req('/api/students', {
    method: 'POST',
    token: studentToken,
    body: { firstName: 'Test', lastName: 'User', email: 't@smartcampus.edu', department: 'CSE', year: 2, rollNumber: '25CSE999' }
  });
  assert.equal(forbiddenCreate.status, 403);

  const createStu = await req('/api/students', {
    method: 'POST',
    token: adminToken,
    body: {
      firstName: 'Kiran',
      lastName: 'Mehta',
      email: 'kiran.mehta@smartcampus.edu',
      department: 'CSE',
      year: 2,
      rollNumber: '25CSE099'
    }
  });
  assert.equal(createStu.status, 201);
  const newStudentId = createStu.data.student.student_id;

  console.log('5. Testing attendance marking & ML alert trigger...');
  const attMark = await req('/api/attendance/mark', {
    method: 'POST',
    token: adminToken,
    body: {
      courseId: 1,
      date: '2026-12-03',
      records: [{ studentId: newStudentId, status: 'Present' }]
    }
  });
  assert.equal(attMark.status, 200);
  assert.equal(attMark.data.updatedCount, 1);

  console.log('6. Testing exam result recording & auto-grading...');
  const resPost = await req('/api/results', {
    method: 'POST',
    token: adminToken,
    body: { studentId: newStudentId, examId: 1, marksObtained: 91 }
  });
  assert.equal(resPost.status, 200);
  assert.equal(resPost.data.result.grade, 'O');

  console.log('7. Testing smart facility booking & payment ref...');
  const bookRes = await req('/api/bookings', {
    method: 'POST',
    token: studentToken,
    body: { resourceId: 6, bookingDate: '2026-12-08', timeSlot: '10:00 AM - 12:00 PM' }
  });
  assert.equal(bookRes.status, 201);
  assert.ok(bookRes.data.booking.payment_ref.startsWith('TXN-SC-'));

  console.log('8. Testing ML What-If simulator & Cosine Recommender...');
  const sim = await req('/api/ml/simulate', {
    method: 'POST',
    token: studentToken,
    body: { attendancePct: 52, recent5Pct: 40, avgScorePct: 48, xpPoints: 280, totalCredits: 11 }
  });
  assert.equal(sim.status, 200);
  assert.equal(sim.data.riskPrediction.riskTier, 'High');

  const recs = await req(`/api/ml/recommendations/${newStudentId}`, { token: adminToken });
  assert.equal(recs.status, 200);
  assert.ok(recs.data.recommendedResources.length > 0);
  assert.ok(recs.data.gamifiedQuests.length > 0);

  console.log('9. Testing AI Campus Copilot across high, average, and high-risk students...');
  const aiStudyHigh = await req('/api/ai/chat', {
    method: 'POST',
    token: adminToken,
    body: { studentId: 2, prompt: 'Generate a personalized study plan' } // Diya Patel (High performer)
  });
  assert.equal(aiStudyHigh.status, 200);
  assert.ok(aiStudyHigh.data.reply.includes('Personalized AI Study'));
  assert.ok(aiStudyHigh.data.reply.includes('currently strong'));
  assert.ok(!aiStudyHigh.data.reply.includes('consecutive'));

  const aiStudyAvg = await req('/api/ai/chat', {
    method: 'POST',
    token: adminToken,
    body: { studentId: 9, prompt: 'Generate a personalized study plan' } // Siddharth Gupta (Average)
  });
  assert.equal(aiStudyAvg.status, 200);
  assert.ok(aiStudyAvg.data.reply.includes('solid base'));

  const aiStudyRisk = await req('/api/ai/chat', {
    method: 'POST',
    token: adminToken,
    body: { studentId: 3, prompt: 'Generate a personalized study plan' } // Rohan Verma (High risk)
  });
  assert.equal(aiStudyRisk.status, 200);
  assert.ok(aiStudyRisk.data.reply.includes('high-support zone'));
  assert.ok(aiStudyRisk.data.reply.includes('classes'));
  assert.notEqual(aiStudyHigh.data.reply, aiStudyRisk.data.reply);

  const aiRisk = await req('/api/ai/chat', {
    method: 'POST',
    token: adminToken,
    body: { prompt: 'Identify at-risk students and recommend academic support' }
  });
  assert.equal(aiRisk.status, 200);
  assert.ok(aiRisk.data.reply.includes('High-Risk Students'));

  console.log('10. Testing Campus Orders & Payments, Student Self Check-In, and Reports...');
  const orderCatalogRes = await req('/api/orders', { token: studentToken });
  assert.equal(orderCatalogRes.status, 200);
  assert.ok(orderCatalogRes.data.catalog.length >= 6);

  const placeOrderRes = await req('/api/orders', {
    method: 'POST',
    token: studentToken,
    body: { itemId: orderCatalogRes.data.catalog[0].item_id, quantity: 1, paymentMethod: 'UPI', notes: 'Test order' }
  });
  assert.equal(placeOrderRes.status, 201);
  assert.ok(placeOrderRes.data.order.payment_ref.startsWith('TXN-SC-ORD'));

  const statusUpdateRes = await req(`/api/orders/${placeOrderRes.data.order.order_id}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { orderStatus: 'Ready' }
  });
  assert.equal(statusUpdateRes.status, 200);
  assert.equal(statusUpdateRes.data.order.order_status, 'Ready');

  const checkinRes = await req('/api/attendance/checkin', {
    method: 'POST',
    token: studentToken,
    body: { courseId: 1, date: '2026-12-05' }
  });
  assert.equal(checkinRes.status, 200);
  assert.equal(checkinRes.data.status, 'Present');

  const reportRes = await req('/api/reports/finance', { token: adminToken });
  assert.equal(reportRes.status, 200);
  assert.equal(reportRes.data.projectTitle, 'Smart Campus');
  assert.ok(reportRes.data.rows.length > 0);

  console.log('11. Testing Create Account (/api/auth/register)...');
  const regBlockedAdmin = await req('/api/auth/register', {
    method: 'POST',
    body: {
      role: 'admin',
      firstName: 'Hack',
      lastName: 'Admin',
      email: 'hack@smartcampus.edu',
      department: 'CSE',
      password: 'password123'
    }
  });
  assert.equal(regBlockedAdmin.status, 403);

  const regStudent = await req('/api/auth/register', {
    method: 'POST',
    body: {
      role: 'student',
      firstName: 'Neha',
      lastName: 'Kapoor',
      email: 'neha.kapoor@smartcampus.edu',
      department: 'AI & DS',
      year: 2,
      rollNumber: '26AID101',
      password: 'password123'
    }
  });
  assert.equal(regStudent.status, 201);
  assert.ok(regStudent.data.token);
  assert.equal(regStudent.data.user.role, 'student');

  const regDup = await req('/api/auth/register', {
    method: 'POST',
    body: {
      role: 'student',
      firstName: 'Neha',
      lastName: 'Kapoor',
      email: 'neha.kapoor@smartcampus.edu',
      department: 'AI & DS',
      year: 2,
      rollNumber: '26AID102',
      password: 'password123'
    }
  });
  assert.equal(regDup.status, 409);

  const regFaculty = await req('/api/auth/register', {
    method: 'POST',
    body: {
      role: 'faculty',
      firstName: 'Kavya',
      lastName: 'Nair',
      email: 'kavya.nair@smartcampus.edu',
      department: 'IT',
      designation: 'Assistant Professor',
      password: 'password123'
    }
  });
  assert.equal(regFaculty.status, 201);
  assert.equal(regFaculty.data.user.role, 'faculty');
  assert.ok(regFaculty.data.token);

  // Student self-enrollment & strict order/booking scoping
  const selfEnroll = await req('/api/enrollments', {
    method: 'POST',
    token: regStudent.data.token,
    body: { courseId: 4 }
  });
  assert.equal(selfEnroll.status, 201);

  const otherEnroll = await req('/api/enrollments', {
    method: 'POST',
    token: regStudent.data.token,
    body: { studentId: 1, courseId: 4 }
  });
  assert.equal(otherEnroll.status, 403);

  const newStuOrders = await req('/api/orders', { token: regStudent.data.token });
  assert.equal(newStuOrders.status, 200);
  assert.equal(newStuOrders.data.orders.length, 0);

  console.log('12. Cleaning up created test students...');
  const delStu = await req(`/api/students/${newStudentId}`, { method: 'DELETE', token: adminToken });
  assert.equal(delStu.status, 200);
  const delRegStu = await req(`/api/students/${regStudent.data.user.student.student_id}`, {
    method: 'DELETE',
    token: adminToken
  });
  assert.equal(delRegStu.status, 200);

  console.log('ALL VERIFICATION CHECKS PASSED SUCCESSFULLY!');
} finally {
  server.close();
  closeDb();
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
}
