/**
 * Z-Score Statistical Anomaly Detector for Attendance Drops & Performance Outliers.
 */

function meanAndStd(values) {
  if (!values.length) return { mean: 0, std: 1 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return { mean, std: Math.sqrt(variance) || 1 };
}

export function detectAnomalies(studentsWithRecent = []) {
  if (!studentsWithRecent.length) return { anomalies: [], cohortStats: {} };

  const attStats = meanAndStd(studentsWithRecent.map((s) => s.attendance_pct));
  const scoreStats = meanAndStd(studentsWithRecent.map((s) => s.avg_score_pct));

  const anomalies = [];

  for (const s of studentsWithRecent) {
    const attZ = (s.attendance_pct - attStats.mean) / attStats.std;
    const scoreZ = (s.avg_score_pct - scoreStats.mean) / scoreStats.std;
    const recentDrop = Number(((s.recent_5_pct ?? s.attendance_pct) - s.attendance_pct).toFixed(1));

    if (attZ <= -1.15 || recentDrop <= -10 || scoreZ <= -1.2) {
      let severity = 'Medium';
      if (attZ <= -1.5 || s.attendance_pct < 60) severity = 'Critical';

      const reasons = [];
      if (attZ <= -1.15) reasons.push(`Attendance Z-score = ${attZ.toFixed(2)} (${s.attendance_pct}% vs cohort ${attStats.mean.toFixed(1)}%)`);
      if (recentDrop <= -10) reasons.push(`Sudden recent drop of ${Math.abs(recentDrop)}% in last 5 sessions`);
      if (scoreZ <= -1.2) reasons.push(`Exam score Z-score = ${scoreZ.toFixed(2)} (${s.avg_score_pct}% vs cohort ${scoreStats.mean.toFixed(1)}%)`);

      anomalies.push({
        student_id: s.student_id,
        name: `${s.first_name} ${s.last_name}`,
        roll_number: s.roll_number,
        department: s.department,
        severity,
        attendanceZ: Number(attZ.toFixed(2)),
        scoreZ: Number(scoreZ.toFixed(2)),
        recentDropPct: recentDrop,
        reasons
      });
    }
  }

  return {
    cohortStats: {
      meanAttendancePct: Number(attStats.mean.toFixed(1)),
      stdAttendancePct: Number(attStats.std.toFixed(1)),
      meanScorePct: Number(scoreStats.mean.toFixed(1)),
      stdScorePct: Number(scoreStats.std.toFixed(1))
    },
    anomalies
  };
}
