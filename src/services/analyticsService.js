import { studentDao } from '../dao/studentDao.js';
import { staffDao } from '../dao/staffDao.js';
import { courseDao } from '../dao/courseDao.js';
import { attendanceDao } from '../dao/attendanceDao.js';
import { examDao } from '../dao/examDao.js';
import { resourceDao } from '../dao/resourceDao.js';
import { aiLogDao } from '../dao/aiLogDao.js';
import { AttendanceRiskModel } from '../ml/attendanceRiskModel.js';
import { PerformancePredictor } from '../ml/performancePredictor.js';
import { detectAnomalies } from '../ml/anomalyDetector.js';
import { generateRecommendations } from '../ml/recommenderEngine.js';

function computeRecent5Rate(studentId) {
  const recent = attendanceDao.getRecentByStudent(studentId, 5);
  if (!recent.length) return 100;
  const score = recent.reduce((acc, r) => {
    if (r.status === 'Present') return acc + 1;
    if (r.status === 'Late') return acc + 0.5;
    return acc;
  }, 0);
  return Number(((score / recent.length) * 100).toFixed(1));
}

export const analyticsService = {
  runFullMlPipeline() {
    const rawStudents = studentDao.findAll();
    const studentsWithRecent = rawStudents.map((s) => ({
      ...s,
      recent_5_pct: computeRecent5Rate(s.student_id)
    }));

    const riskModel = new AttendanceRiskModel();
    const riskMeta = riskModel.train(studentsWithRecent);

    const perfModel = new PerformancePredictor();
    const perfMeta = perfModel.train(studentsWithRecent);

    const enrichedStudents = studentsWithRecent.map((s) => {
      const risk = riskModel.predict(s);
      const perf = perfModel.predict(s);
      return {
        ...s,
        ml: {
          ...risk,
          ...perf
        }
      };
    });

    const anomalyReport = detectAnomalies(studentsWithRecent);

    const highRiskCount = enrichedStudents.filter((s) => s.ml.riskTier === 'High').length;
    const moderateRiskCount = enrichedStudents.filter((s) => s.ml.riskTier === 'Moderate').length;
    const lowRiskCount = enrichedStudents.filter((s) => s.ml.riskTier === 'Low').length;

    const avgAttendancePct = enrichedStudents.length
      ? Number(
          (
            enrichedStudents.reduce((a, s) => a + s.attendance_pct, 0) /
            enrichedStudents.length
          ).toFixed(1)
        )
      : 0;

    const avgScorePct = enrichedStudents.length
      ? Number(
          (
            enrichedStudents.reduce((a, s) => a + s.avg_score_pct, 0) /
            enrichedStudents.length
          ).toFixed(1)
        )
      : 0;

    // Department breakdown
    const deptMap = {};
    for (const s of enrichedStudents) {
      if (!deptMap[s.department]) {
        deptMap[s.department] = { department: s.department, count: 0, attSum: 0, scoreSum: 0, riskSum: 0 };
      }
      deptMap[s.department].count += 1;
      deptMap[s.department].attSum += s.attendance_pct;
      deptMap[s.department].scoreSum += s.avg_score_pct;
      deptMap[s.department].riskSum += s.ml.riskProbability;
    }
    const departmentStats = Object.values(deptMap).map((d) => ({
      department: d.department,
      studentCount: d.count,
      avgAttendancePct: Number((d.attSum / d.count).toFixed(1)),
      avgScorePct: Number((d.scoreSum / d.count).toFixed(1)),
      avgRiskPct: Number((d.riskSum / d.count).toFixed(1))
    }));

    const courses = courseDao.findAll();
    const staff = staffDao.findAll();
    const bookings = resourceDao.findBookings();
    const resources = resourceDao.findAll();
    const exams = examDao.findAllExams();
    const dailyTrend = attendanceDao.getDailyTrend();

    return {
      summary: {
        totalStudents: enrichedStudents.length,
        totalStaff: staff.length,
        totalCourses: courses.length,
        totalExams: exams.length,
        totalResources: resources.length,
        totalBookings: bookings.length,
        avgAttendancePct,
        avgScorePct,
        highRiskCount,
        moderateRiskCount,
        lowRiskCount,
        anomalyCount: anomalyReport.anomalies.length
      },
      models: {
        attendanceRiskModel: riskMeta,
        performancePredictor: perfMeta,
        recommenderEngine: {
          modelName: 'Cosine-Similarity Content & Collaborative Recommender',
          algorithm: 'Department + Risk-State + Academic-Need Feature Vector Similarity',
          catalogItems: resources.length
        },
        anomalyDetector: {
          modelName: 'Z-Score Statistical Anomaly Detector',
          algorithm: 'Cohort Standard Deviation Z-Score + Rolling 5-Session Drop Detection',
          cohortStats: anomalyReport.cohortStats
        }
      },
      students: enrichedStudents,
      anomalies: anomalyReport.anomalies,
      departmentStats,
      dailyTrend,
      leaderboard: [...enrichedStudents].sort((a, b) => b.xp_points - a.xp_points).slice(0, 5),
      recentAiLogs: aiLogDao.findRecent(10)
    };
  },

  simulateWhatIf({ attendancePct, recent5Pct, avgScorePct, xpPoints, totalCredits }) {
    const rawStudents = studentDao.findAll().map((s) => ({
      ...s,
      recent_5_pct: computeRecent5Rate(s.student_id)
    }));

    const riskModel = new AttendanceRiskModel();
    riskModel.train(rawStudents);
    const perfModel = new PerformancePredictor();
    perfModel.train(rawStudents);

    const sample = {
      attendance_pct: Number(attendancePct ?? 80),
      recent_5_pct: Number(recent5Pct ?? attendancePct ?? 80),
      avg_score_pct: Number(avgScorePct ?? 75),
      xp_points: Number(xpPoints ?? 600),
      total_credits: Number(totalCredits ?? 11)
    };

    return {
      input: sample,
      riskPrediction: riskModel.predict(sample),
      performancePrediction: perfModel.predict(sample)
    };
  },

  getStudentRecommendations(studentId) {
    const pipeline = this.runFullMlPipeline();
    const student = pipeline.students.find((s) => s.student_id === Number(studentId));
    if (!student) return null;
    const courses = courseDao.findByStudent(student.student_id);
    const results = examDao.findResults({ studentId: student.student_id });
    const resources = resourceDao.findAll();
    const anomaly = pipeline.anomalies.find((a) => a.student_id === student.student_id) || null;

    return {
      student,
      ...generateRecommendations({
        student,
        courses,
        results,
        resources,
        riskPrediction: student.ml,
        anomaly
      })
    };
  }
};
