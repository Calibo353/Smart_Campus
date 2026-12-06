import { computeGrade } from '../db/seed.js';

/**
 * Multiple Linear Regression Model for Upcoming Exam Score & Grade Forecasting.
 * Features: [attendanceRate, pastScoreRate, xpNormalized, creditsNormalized]
 */

function extractRegressorFeatures(sample) {
  return [
    Math.max(0, Math.min(1, (sample.attendance_pct ?? 80) / 100)),
    Math.max(0, Math.min(1, (sample.avg_score_pct ?? 70) / 100)),
    Math.max(0, Math.min(1, (sample.xp_points ?? 500) / 1000)),
    Math.max(0, Math.min(1, (sample.total_credits ?? 11) / 16))
  ];
}

const BASELINE_REGRESSION = [
  { attendance_pct: 98, avg_score_pct: 94, xp_points: 950, total_credits: 11, target: 95 },
  { attendance_pct: 90, avg_score_pct: 86, xp_points: 830, total_credits: 12, target: 88 },
  { attendance_pct: 80, avg_score_pct: 74, xp_points: 650, total_credits: 11, target: 76 },
  { attendance_pct: 68, avg_score_pct: 58, xp_points: 420, total_credits: 11, target: 60 },
  { attendance_pct: 52, avg_score_pct: 46, xp_points: 310, total_credits: 11, target: 47 },
  { attendance_pct: 36, avg_score_pct: 38, xp_points: 250, total_credits: 11, target: 39 }
];

export class PerformancePredictor {
  constructor() {
    this.weights = [22, 58, 12, 2];
    this.bias = 4;
    this.r2Score = 0;
    this.mae = 0;
    this.trainedSamples = 0;
  }

  train(liveStudents = []) {
    const liveData = liveStudents
      .filter((s) => s.avg_score_pct > 0)
      .map((s) => ({
        attendance_pct: s.attendance_pct,
        avg_score_pct: s.avg_score_pct,
        xp_points: s.xp_points,
        total_credits: s.total_credits || 11,
        // Target captures attendance-momentum adjusted expected score
        target: Math.max(
          20,
          Math.min(99, 0.72 * s.avg_score_pct + 0.22 * s.attendance_pct + 0.06 * (s.xp_points / 10))
        )
      }));

    const dataset = [...BASELINE_REGRESSION, ...liveData];
    const X = dataset.map(extractRegressorFeatures);
    const y = dataset.map((d) => d.target);

    let w = [18, 52, 10, 2];
    let b = 6;
    const lr = 0.25;
    const epochs = 800;
    const n = dataset.length;

    for (let epoch = 0; epoch < epochs; epoch++) {
      const dw = [0, 0, 0, 0];
      let db = 0;

      for (let i = 0; i < n; i++) {
        const pred = X[i].reduce((sum, xj, j) => sum + w[j] * xj, b);
        const err = pred - y[i];
        for (let j = 0; j < 4; j++) {
          dw[j] += err * X[i][j];
        }
        db += err;
      }

      for (let j = 0; j < 4; j++) {
        w[j] -= lr * (dw[j] / n);
      }
      b -= lr * (db / n);
    }

    this.weights = w.map((v) => Number(v.toFixed(3)));
    this.bias = Number(b.toFixed(3));
    this.trainedSamples = n;

    const meanY = y.reduce((a, c) => a + c, 0) / n;
    let ssRes = 0;
    let ssTot = 0;
    let absErr = 0;

    for (let i = 0; i < n; i++) {
      const pred = X[i].reduce((sum, xj, j) => sum + this.weights[j] * xj, this.bias);
      ssRes += (y[i] - pred) ** 2;
      ssTot += (y[i] - meanY) ** 2;
      absErr += Math.abs(y[i] - pred);
    }

    this.r2Score = ssTot > 0 ? Number((1 - ssRes / ssTot).toFixed(4)) : 1;
    this.mae = Number((absErr / n).toFixed(2));
    return this.getMetadata();
  }

  predict(sample) {
    const x = extractRegressorFeatures(sample);
    const raw = x.reduce((sum, xj, j) => sum + this.weights[j] * xj, this.bias);
    const predictedScore = Number(Math.max(15, Math.min(99, raw)).toFixed(1));
    const predictedGrade = computeGrade(predictedScore, 100);
    const delta = Number((predictedScore - (sample.avg_score_pct ?? predictedScore)).toFixed(1));

    return {
      predictedScore,
      predictedGrade,
      confidenceInterval: `±${Math.max(2.5, this.mae + 1.5).toFixed(1)} pts`,
      projectedDelta: delta
    };
  }

  getMetadata() {
    return {
      modelName: 'Multiple Linear Regression Score Forecaster',
      algorithm: 'Ordinary Least Squares via Gradient Descent',
      trainedSamples: this.trainedSamples,
      r2Score: this.r2Score,
      meanAbsoluteError: this.mae,
      coefficients: {
        attendanceWeight: this.weights[0],
        historicalScoreWeight: this.weights[1],
        engagementXpWeight: this.weights[2],
        creditLoadWeight: this.weights[3],
        intercept: this.bias
      }
    };
  }
}
