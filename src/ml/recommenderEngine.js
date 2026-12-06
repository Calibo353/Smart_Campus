/**
 * Content-Based Cosine Similarity & Rule-Guided Academic Recommendation Engine.
 */

function cosineSimilarity(vecA, vecB) {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    magA += vecA[i] * vecA[i];
    magB += vecB[i] * vecB[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

const DEPARTMENTS = ['CSE', 'AI & DS', 'ECE', 'IT'];

function buildDeptVector(dept, isLab, needsBoost, highAchiever) {
  const deptBits = DEPARTMENTS.map((d) => (d === dept ? 1.0 : 0.15));
  return [
    ...deptBits,
    isLab ? 0.9 : 0.2,
    needsBoost ? 1.0 : 0.35,
    highAchiever ? 0.9 : 0.3
  ];
}

export function generateRecommendations({ student, courses = [], results = [], resources = [], riskPrediction }) {
  const isAtRisk = riskPrediction.riskTier !== 'Low';
  const highAchiever = student.avg_score_pct >= 85;

  const studentVec = buildDeptVector(
    student.department,
    student.year >= 3,
    isAtRisk,
    highAchiever
  );

  // Rank study resources & bookable labs using cosine similarity
  const scoredResources = resources.map((res) => {
    const isLab = Boolean(res.is_bookable);
    const isMaterial = res.category === 'Study Material';
    const resVec = buildDeptVector(
      res.department,
      isLab,
      isMaterial,
      isLab || res.department === 'AI & DS'
    );
    const sim = cosineSimilarity(studentVec, resVec);
    const deptMatch = res.department === student.department;
    let reason = deptMatch
      ? `Matches your ${student.department} curriculum`
      : `Cross-disciplinary boost for ${res.department}`;

    if (isAtRisk && isMaterial) {
      reason = `Priority study material to lift ${student.avg_score_pct}% average & reduce academic risk`;
    } else if (isLab && highAchiever) {
      reason = `Recommended smart facility for advanced hands-on project work`;
    }

    return {
      resource_id: res.resource_id,
      title: res.title,
      category: res.category,
      department: res.department,
      is_bookable: Boolean(res.is_bookable),
      booking_fee: res.booking_fee,
      similarityScore: Number(sim.toFixed(3)),
      reason
    };
  });

  scoredResources.sort((a, b) => b.similarityScore - a.similarityScore);

  // Course-level actionable insights
  const weakCourses = [];
  for (const c of courses) {
    const courseResults = results.filter((r) => r.course_id === c.course_id);
    const avgCourseScore = courseResults.length
      ? courseResults.reduce((sum, r) => sum + (100 * r.marks_obtained) / r.total_marks, 0) / courseResults.length
      : student.avg_score_pct;

    if (c.course_attendance_pct < 78 || avgCourseScore < 65) {
      weakCourses.push({
        course_code: c.course_code,
        course_name: c.course_name,
        attendance_pct: c.course_attendance_pct,
        avg_score_pct: Number(avgCourseScore.toFixed(1)),
        action:
          c.course_attendance_pct < 75
            ? `Attend the next 4 consecutive ${c.course_code} sessions to cross 75% eligibility.`
            : `Review ${c.course_code} practice workbook and book a faculty doubt-clearing slot.`
      });
    }
  }

  // Optimal study & XP quests
  const quests = [];
  if (student.attendance_pct < 85) {
    quests.push({
      title: 'Attendance Recovery Streak',
      xpReward: 120,
      description: 'Maintain 100% attendance for the next 5 sessions to reduce ML risk tier.'
    });
  }
  quests.push({
    title: `Book ${scoredResources.find((r) => r.is_bookable)?.title || 'AI Innovation Lab'}`,
    xpReward: 80,
    description: 'Reserve a 2-hour smart lab session for collaborative project practice.'
  });
  if (weakCourses.length > 0) {
    quests.push({
      title: `Focus Sprint: ${weakCourses[0].course_code}`,
      xpReward: 100,
      description: weakCourses[0].action
    });
  } else {
    quests.push({
      title: 'Peer Study Pod Challenge',
      xpReward: 150,
      description: 'Your predicted grade is strong! Assist a peer study pod or publish lab notes.'
    });
  }

  return {
    recommendedResources: scoredResources.slice(0, 4),
    weakCourses,
    gamifiedQuests: quests
  };
}
