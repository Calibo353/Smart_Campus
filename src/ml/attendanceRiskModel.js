/**
 * Logistic Regression Classifier for Student Attendance & Academic Dropout Risk.
 * Features: [attendanceRate, recent5Rate, avgScoreRate, xpNormalized]
 */

function sigmoid(z) {
  const clamped = Math.max(-20, Math.min(20, z));
  return 1 / (1 + Math.exp(-clamped));
}

function extractFeatures(sample) {
  const attendanceRate = Math.max(0, Math.min(1, (sample.attendance_pct ?? 80) / 100));
  const recentRate = Math.max(0, Math.min(1, (sample.recent_5_pct ?? sample.attendance_pct ?? 80) / 100));
  const scoreRate = Math.max(0, Math.min(1, (sample.avg_score_pct ?? 70) / 100));
  const xpNorm = Math.max(0, Math.min(1, (sample.xp_points ?? 500) / 1000));
  return [attendanceRate, recentRate, scoreRate, xpNorm];
}

// Foundational baseline training samples blended with live database records
const BASELINE_SAMPLES = [
  { attendance_pct: 95, recent_5_pct: 96, avg_score_pct: 91, xp_points: 920, label: 0 },
  { attendance_pct: 88, recent_5_pct: 90, avg_score_pct: 82, xp_points: 780, label: 0 },
  { attendance_pct: 81, recent_5_pct: 80, avg_score_pct: 75, xp_points: 650, label: 0 },
  { attendance_pct: 77, recent_5_pct: 78, avg_score_pct: 69, xp_points: 560, label: 0 },
  { attendance_pct: 70, recent_5_pct: 60, avg_score_pct: 58, xp_points: 410, label: 1 },
  { attendance_pct: 62, recent_5_pct: 50, avg_score_pct: 51, xp_points: 340, label: 1 },
  { attendance_pct: 48, recent_5_pct: 30, avg_score_pct: 41, xp_points: 250, label: 1 },
  { attendance_pct: 35, recent_5_pct: 20, avg_score_pct: 34, xp_points: 180, label: 1 }
];

export class AttendanceRiskModel {
  constructor() {
    this.weights = [0, 0, 0, 0];
    this.bias = 0;
    this.accuracy = 0;
    this.trainedSamples = 0;
  }

  train(liveStudents = []) {
    const liveDataset = liveStudents.map((st) => ({
      attendance_pct: st.attendance_pct,
      recent_5_pct: st.recent_5_pct ?? st.attendance_pct,
      avg_score_pct: st.avg_score_pct,
      xp_points: st.xp_points,
      label: st.attendance_pct < 75 || st.avg_score_pct < 55 ? 1 : 0
    }));

    const dataset = [...BASELINE_SAMPLES, ...liveDataset];
    const X = dataset.map(extractFeatures);
    const y = dataset.map((d) => d.label);

    let w = [0, 0, 0, 0];
    let b = 0;
    const lr = 0.6;
    const l2 = 0.005;
    const epochs = 600;
    const n = dataset.length;

    for (let epoch = 0; epoch < epochs; epoch++) {
      const dw = [0, 0, 0, 0];
      let db = 0;

      for (let i = 0; i < n; i++) {
        const z = X[i].reduce((sum, xj, j) => sum + w[j] * xj, b);
        const pred = sigmoid(z);
        const err = pred - y[i];
        for (let j = 0; j < 4; j++) {
          dw[j] += err * X[i][j];
        }
        db += err;
      }

      for (let j = 0; j < 4; j++) {
        w[j] -= lr * (dw[j] / n + l2 * w[j]);
      }
      b -= lr * (db / n);
    }

    this.weights = w.map((val) => Number(val.toFixed(4)));
    this.bias = Number(b.toFixed(4));
    this.trainedSamples = n;

    let correct = 0;
    for (let i = 0; i < n; i++) {
      const p = sigmoid(X[i].reduce((sum, xj, j) => sum + this.weights[j] * xj, this.bias));
      const predLabel = p >= 0.5 ? 1 : 0;
      if (predLabel === y[i]) correct++;
    }
    this.accuracy = Number(((correct / n) * 100).toFixed(1));
    return this.getMetadata();
  }

  predict(sample) {
    const x = extractFeatures(sample);
    const z = x.reduce((sum, xj, j) => sum + this.weights[j] * xj, this.bias);
    const prob = sigmoid(z);
    const riskPct = Number((prob * 100).toFixed(1));

    let riskTier = 'Low';
    if (riskPct >= 65) riskTier = 'High';
    else if (riskPct >= 35) riskTier = 'Moderate';

    const factors = [];
    if ((sample.attendance_pct ?? 100) < 75) {
      factors.push(`Overall attendance (${sample.attendance_pct}%) is below the 75% requirement`);
    }
    if ((sample.recent_5_pct ?? 100) < (sample.attendance_pct ?? 100) - 8) {
      factors.push(`Recent 5-session attendance (${sample.recent_5_pct}%) shows a downward trend`);
    }
    if ((sample.avg_score_pct ?? 100) < 60) {
      factors.push(`Exam average (${sample.avg_score_pct}%) indicates academic support is needed`);
    }
    if ((sample.xp_points ?? 500) < 400) {
      factors.push(`Low platform engagement (${sample.xp_points} XP)`);
    }
    if (factors.length === 0) {
      factors.push('Strong attendance consistency and healthy exam performance');
    }

    return {
      riskProbability: riskPct,
      riskTier,
      factors
    };
  }

  getMetadata() {
    return {
      modelName: 'Logistic Regression Attendance-Risk Classifier',
      algorithm: 'Batch Gradient Descent + L2 Regularization (Sigmoid)',
      trainedSamples: this.trainedSamples,
      trainingAccuracyPct: this.accuracy,
      weights: {
        attendanceRate: this.weights[0],
        recentTrendRate: this.weights[1],
        examScoreRate: this.weights[2],
        engagementXp: this.weights[3],
        bias: this.bias
      }
    };
  }
}
