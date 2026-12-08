/**
 * Content-Based Cosine Similarity & Personalized Academic Recommendation Engine.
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

export function classifyStudentTier(student, riskPrediction) {
  const att = student.attendance_pct ?? 0;
  const avg = student.avg_score_pct ?? 0;
  const riskTier = riskPrediction?.riskTier || 'Low';

  if (riskTier === 'High' || att < 75 || (avg > 0 && avg < 60)) {
    return 'low_or_risk';
  }
  if (riskTier === 'Low' && att >= 82 && avg >= 80) {
    return 'high';
  }
  return 'average';
}

function classifyResourceType(res) {
  if (!res.is_bookable) return 'Study Material';
  const titleLower = String(res.title || '').toLowerCase();
  if (titleLower.includes('auditorium') || titleLower.includes('seminar')) {
    return 'Campus Facility';
  }
  return 'Practical Lab';
}

function classesNeededFor75(present, late, conducted) {
  if (!conducted || conducted <= 0) return 0;
  const weighted = present + 0.5 * late;
  const currentPct = (weighted / conducted) * 100;
  if (currentPct >= 75) return 0;
  return Math.max(1, Math.ceil((0.75 * conducted - weighted) / 0.25));
}

function hasKeyword(text, kw) {
  return new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text);
}

function matchBestCourseForResource(res, courses) {
  const text = `${res.title} ${res.description}`.toLowerCase();
  const scored = courses.map((c) => {
    const cText = `${c.course_name} ${c.course_code}`.toLowerCase();
    let score = c.department === res.department ? 2 : 0;
    const keywords = [
      ['dbms', 'sql', 'database', 'normalization', '3nf'],
      ['full-stack', 'rest', 'api', 'web', 'jwt'],
      ['neural', 'machine learning', 'gradient', 'generative ai'],
      ['cloud', 'distributed', 'kubernetes', 'microservices'],
      ['signal', 'embedded', 'fourier', 'robotics', 'prototyping']
    ];
    for (const group of keywords) {
      const resHits = group.some((kw) => hasKeyword(text, kw));
      const courseHits = group.some((kw) => hasKeyword(cText, kw));
      if (resHits && courseHits) score += 5;
    }
    return { course: c, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.score > 0 ? scored[0].course : null;
}

function buildCourseAction({ course, attendancePct, avgCourseScore, gradedCount, conducted, classesNeeded, tier }) {
  const code = course.course_code;
  const nameLower = String(course.course_name || '').toLowerCase();

  if (classesNeeded > 0) {
    const scorePart = gradedCount > 0 && avgCourseScore < 65
      ? ` and review core ${code} concepts with ${course.faculty_name || 'your instructor'}`
      : '';
    return `Attend ${classesNeeded} consecutive ${code} classes (${course.sessions_present}/${conducted} present so far) to cross 75% eligibility${scorePart}.`;
  }

  if (gradedCount > 0 && avgCourseScore < 60) {
    if (nameLower.includes('database') || nameLower.includes('dbms')) {
      return `Complete two SQL normalization and ER modeling exercises this week, then check solutions with ${course.faculty_name || 'faculty'}.`;
    }
    if (nameLower.includes('machine learning') || nameLower.includes('ai')) {
      return `Rework gradient descent and model evaluation problems step by step, and book a short faculty review session.`;
    }
    if (nameLower.includes('web') || nameLower.includes('full-stack')) {
      return `Rebuild one small CRUD route and frontend form end-to-end to solidify REST API fundamentals.`;
    }
    return `Spend 30 minutes daily on ${code} fundamentals and past quiz mistakes, and schedule a brief faculty check-in.`;
  }

  if (attendancePct < 78 && conducted > 0) {
    const extraNote = gradedCount > 0 && avgCourseScore < 72
      ? ' and solve one practice set to push your score above 75%'
      : '';
    return `Keep attending upcoming ${code} lectures consistently (${attendancePct}% is right on the 75% margin)${extraNote}.`;
  }

  if (gradedCount > 0 && avgCourseScore < 75) {
    if (nameLower.includes('database') || nameLower.includes('dbms')) {
      return `Work through indexing benchmarks and 3NF query exercises in ${code} to push your score above 80%.`;
    }
    if (nameLower.includes('machine learning') || nameLower.includes('ai')) {
      return `Compare model accuracy and feature weights on a sample dataset to strengthen applied ${code} exam readiness.`;
    }
    return `Review recent ${code} assessment gaps and complete timed practice problems to move from ${avgCourseScore}% into the 80%+ band.`;
  }

  if (tier === 'high' || (avgCourseScore >= 82 && attendancePct >= 85)) {
    if (nameLower.includes('generative ai') || nameLower.includes('ai405')) {
      return `On track—build a small prompt-evaluation or RAG prototype applying ${course.course_name}.`;
    }
    if (nameLower.includes('machine learning') || nameLower.includes('cs401')) {
      return `On track—run an ablation or hyperparameter experiment on a real dataset beyond class labs.`;
    }
    if (nameLower.includes('database') || nameLower.includes('dbms')) {
      return `On track—challenge yourself by profiling and indexing slow SQL queries on a larger schema.`;
    }
    if (nameLower.includes('web') || nameLower.includes('cloud')) {
      return `On track—ship a small portfolio feature or containerized microservice endpoint beyond coursework.`;
    }
    return `Performing strongly in ${code}; extend what you learned through a practical mini-project.`;
  }

  return `On track in ${code}—keep up steady class participation and weekly revision.`;
}

function buildResourceExplanation({ res, resourceType, matchedCourse, student, tier }) {
  const titleLower = String(res.title || '').toLowerCase();
  const desc = String(res.description || '').trim();
  const courseRef = matchedCourse ? `${matchedCourse.course_code} (${matchedCourse.course_name})` : `${res.department} coursework`;

  let whyMatch = '';
  if (matchedCourse && (matchedCourse.status === 'critical' || matchedCourse.status === 'needs_attention')) {
    whyMatch = resourceType === 'Practical Lab'
      ? `Gives you guided practical exposure for ${courseRef}.`
      : `Directly targets gaps in ${courseRef} (${matchedCourse.avg_score_pct}% avg).`;
  } else if (matchedCourse) {
    whyMatch = resourceType === 'Practical Lab'
      ? `Lets you apply concepts from ${courseRef} in a hands-on workspace.`
      : `Builds deeper mastery alongside ${courseRef}.`;
  } else {
    whyMatch = `Supports your ${student.department} curriculum (${res.department} focus).`;
  }

  const whatYouWillLearn = desc || `Targeted ${res.category.toLowerCase()} exercises for ${res.department}.`;

  let expectedImpact = '';
  if (resourceType === 'Practical Lab') {
    if (titleLower.includes('gpu') || titleLower.includes('ai')) {
      expectedImpact = 'Lets you run hands-on model training experiments and build portfolio-ready ML prototypes.';
    } else if (titleLower.includes('robotics') || titleLower.includes('maker')) {
      expectedImpact = 'Gives you bench access to test circuits, oscilloscopes, and physical prototypes practically.';
    } else {
      expectedImpact = 'Turns classroom concepts into hands-on implementation practice.';
    }
  } else if (titleLower.includes('dbms') || titleLower.includes('sql')) {
    expectedImpact = 'Sharpens schema normalization and query indexing speed for practical and theory exams.';
  } else if (titleLower.includes('rest') || titleLower.includes('full-stack')) {
    expectedImpact = 'Clarifies backend API structure and authentication flow so full-stack lab tasks feel straightforward.';
  } else if (titleLower.includes('neural') || titleLower.includes('gradient')) {
    expectedImpact = tier === 'high'
      ? 'Deepens your grasp of ML optimization and feature engineering beyond standard exam questions.'
      : 'Breaks down core ML math and logistic regression step by step to improve exam accuracy.';
  } else if (titleLower.includes('cloud') || titleLower.includes('distributed')) {
    expectedImpact = 'Connects distributed systems theory with real microservices and deployment patterns.';
  } else if (titleLower.includes('signal') || titleLower.includes('embedded')) {
    expectedImpact = 'Strengthens transform analysis and filter design before lab evaluations.';
  } else {
    expectedImpact = 'Provides structured problem practice to reinforce core concepts.';
  }

  return {
    whyMatch,
    whatYouWillLearn,
    expectedImpact,
    reason: `${whyMatch} ${expectedImpact}`
  };
}

export function generateRecommendations({ student, courses = [], results = [], resources = [], riskPrediction, anomaly = null }) {
  const tier = classifyStudentTier(student, riskPrediction);
  const isAtRisk = tier !== 'high';
  const highAchiever = tier === 'high';

  // 1. Analyze every enrolled course individually using real attendance & exam data
  const courseAnalyses = courses.map((c) => {
    const conducted = Number(c.sessions_conducted ?? 0);
    const present = Number(c.sessions_present ?? 0);
    const late = Number(c.sessions_late ?? 0);
    const absent = Number(c.sessions_absent ?? 0);
    const attendancePct = Number(c.course_attendance_pct ?? 100);

    const courseResults = results.filter((r) => r.course_id === c.course_id);
    const gradedCount = courseResults.length;
    const avgCourseScore = gradedCount
      ? Number((courseResults.reduce((sum, r) => sum + (100 * r.marks_obtained) / r.total_marks, 0) / gradedCount).toFixed(1))
      : Number(student.avg_score_pct ?? 0);

    const classesNeeded = conducted > 0 ? classesNeededFor75(present, late, conducted) : 0;
    const attendanceSatisfactory = conducted === 0 || attendancePct >= 75;
    const academicSatisfactory = gradedCount === 0 || avgCourseScore >= 65;

    let status = 'on_track';
    if (!attendanceSatisfactory || (gradedCount > 0 && avgCourseScore < 55)) {
      status = 'critical';
    } else if (!academicSatisfactory || (conducted > 0 && attendancePct < 78) || (gradedCount > 0 && avgCourseScore < 72)) {
      status = 'needs_attention';
    } else if (attendancePct >= 88 && avgCourseScore >= 82) {
      status = 'excelling';
    }

    const diagnosisParts = [];
    if (conducted > 0) {
      diagnosisParts.push(
        attendanceSatisfactory
          ? `Attendance is satisfactory (${attendancePct}%, ${present}/${conducted} classes present).`
          : `Attendance is below 75% (${attendancePct}%, ${present} present and ${absent} absent out of ${conducted} classes).`
      );
    } else {
      diagnosisParts.push('No attendance sessions recorded yet.');
    }

    if (gradedCount > 0) {
      diagnosisParts.push(
        academicSatisfactory
          ? `Exam performance is ${avgCourseScore >= 80 ? 'strong' : 'satisfactory'} at ${avgCourseScore}% across ${gradedCount} exam${gradedCount > 1 ? 's' : ''}.`
          : `Exam average is ${avgCourseScore}% across ${gradedCount} exam${gradedCount > 1 ? 's' : ''}, showing room to rebuild core concepts.`
      );
    }

    const action = buildCourseAction({
      course: c,
      attendancePct,
      avgCourseScore,
      gradedCount,
      conducted,
      classesNeeded,
      tier
    });

    return {
      course_id: c.course_id,
      course_code: c.course_code,
      course_name: c.course_name,
      department: c.department,
      faculty_name: c.faculty_name || 'Faculty Advisor',
      attendance_pct: attendancePct,
      sessions_conducted: conducted,
      sessions_present: present,
      sessions_late: late,
      sessions_absent: absent,
      classes_needed_for_75: classesNeeded,
      avg_score_pct: avgCourseScore,
      graded_count: gradedCount,
      attendanceSatisfactory,
      academicSatisfactory,
      status,
      diagnosis: diagnosisParts.join(' '),
      action
    };
  });

  const weakCourses = courseAnalyses.filter((ca) => ca.status === 'critical' || ca.status === 'needs_attention');
  const enrolledDepts = new Set(courses.map((c) => c.department));
  enrolledDepts.add(student.department);

  // 2. Cosine Similarity resource ranking (exclude non-academic Campus Facilities like Auditorium)
  const studentVec = buildDeptVector(
    student.department,
    student.year >= 3 || tier === 'high',
    isAtRisk,
    highAchiever
  );

  const candidateResources = resources
    .map((res) => {
      const resourceType = classifyResourceType(res);
      if (resourceType === 'Campus Facility') return null;

      const isLab = resourceType === 'Practical Lab';
      const isMaterial = resourceType === 'Study Material';
      const resVec = buildDeptVector(
        res.department,
        isLab,
        isMaterial,
        isLab || res.department === 'AI & DS'
      );
      const sim = cosineSimilarity(studentVec, resVec);
      const matchedCourse = matchBestCourseForResource(res, courseAnalyses);

      if (!enrolledDepts.has(res.department) && !matchedCourse) return null;

      let rankBoost = 0;
      if (matchedCourse) rankBoost += 0.12;
      if (matchedCourse && (matchedCourse.status === 'critical' || matchedCourse.status === 'needs_attention') && isMaterial) rankBoost += 0.14;
      if (res.department === student.department) rankBoost += 0.08;
      if (tier === 'low_or_risk' && isLab) rankBoost -= 0.14;
      if (tier === 'high' && isLab) rankBoost += 0.08;

      const explanation = buildResourceExplanation({
        res,
        resourceType,
        matchedCourse,
        student,
        tier
      });

      return {
        resource_id: res.resource_id,
        title: res.title,
        category: res.category,
        resourceType,
        department: res.department,
        description: res.description,
        matchedCourseCode: matchedCourse?.course_code || null,
        is_bookable: Boolean(res.is_bookable),
        booking_fee: res.booking_fee,
        similarityScore: Number(sim.toFixed(3)),
        _rankScore: sim + rankBoost,
        ...explanation
      };
    })
    .filter(Boolean);

  candidateResources.sort((a, b) => b._rankScore - a._rankScore);
  const recommendedResources = candidateResources.slice(0, 3).map(({ _rankScore, ...rest }) => rest);

  // 3. Condition-specific weekly quests / goals
  const quests = [];
  if (tier === 'low_or_risk') {
    const topRecoveryCourse = weakCourses.find((w) => w.classes_needed_for_75 > 0) || weakCourses[0];
    if (topRecoveryCourse && topRecoveryCourse.classes_needed_for_75 > 0) {
      quests.push({
        title: `Recover ${topRecoveryCourse.course_code} Attendance`,
        xpReward: 120,
        description: `Attend your next ${Math.min(5, topRecoveryCourse.classes_needed_for_75)} ${topRecoveryCourse.course_code} classes consistently (${topRecoveryCourse.classes_needed_for_75} total needed to reach 75%).`
      });
    }
    const mat = recommendedResources.find((r) => r.resourceType === 'Study Material');
    if (mat) {
      quests.push({
        title: `Workbook Sprint: ${mat.title.split(' ').slice(0, 4).join(' ')}`,
        xpReward: 100,
        description: mat.expectedImpact
      });
    }
    if (weakCourses.length) {
      quests.push({
        title: `Faculty Check-In (${weakCourses[0].course_code})`,
        xpReward: 90,
        description: `Meet ${weakCourses[0].faculty_name} for a 15-minute review of weak topics in ${weakCourses[0].course_name}.`
      });
    }
  } else if (tier === 'average') {
    if (weakCourses.length) {
      quests.push({
        title: `Lift ${weakCourses[0].course_code} Standing`,
        xpReward: 110,
        description: weakCourses[0].action
      });
    }
    const topMat = recommendedResources.find((r) => r.resourceType === 'Study Material');
    if (topMat) {
      quests.push({
        title: `Guided Study Practice`,
        xpReward: 90,
        description: `Work through ${topMat.title}. ${topMat.expectedImpact}`
      });
    }
    const topLab = recommendedResources.find((r) => r.resourceType === 'Practical Lab');
    if (topLab) {
      quests.push({
        title: `Hands-On Lab Session`,
        xpReward: 80,
        description: `Book a practical session in ${topLab.title} to reinforce theory with hands-on practice.`
      });
    }
  } else {
    const topLab = recommendedResources.find((r) => r.resourceType === 'Practical Lab');
    if (topLab) {
      quests.push({
        title: `Applied Experiment in ${topLab.title.split('(')[0].trim()}`,
        xpReward: 120,
        description: `Run a small hands-on experiment or benchmark in ${topLab.title} beyond regular class labs.`
      });
    }
    quests.push({
      title: `Build a ${student.department} Mini-Project`,
      xpReward: 150,
      description: `Apply concepts from ${courses[0]?.course_name || student.department} to build an end-to-end portfolio prototype or research brief.`
    });
    quests.push({
      title: 'Lead a Peer Study Session',
      xpReward: 100,
      description: 'Share notes or mentor classmates in a weaker topic to deepen your own mastery.'
    });
  }

  return {
    performanceTier: tier,
    anomaly,
    courseAnalyses,
    recommendedResources,
    weakCourses,
    gamifiedQuests: quests
  };
}
