import { aiLogDao } from '../dao/aiLogDao.js';

/**
 * Multi-Model Generative AI Service.
 * Supports:
 * 1. Google Gemini API (gemini-2.5-flash, gemini-2.5-pro) — primary external LLM
 * 2. OpenAI ChatGPT API (gpt-4o-mini, gpt-4o) - adapter ready
 * 3. Anthropic Claude API (claude-3-5-sonnet) - adapter ready
 * 4. Built-in Smart Campus ML-Grounded AI Engine (always-available offline/demo mode)
 */

async function callGeminiApi({ apiKey, model, systemPrompt, userPrompt }) {
  const modelId = model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.45, maxOutputTokens: 900 }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') || '';
  if (!text) throw new Error('Empty response from Gemini API');
  return { text, modelUsed: `Google Gemini (${modelId})` };
}

async function callOpenAiApi({ apiKey, model, systemPrompt, userPrompt }) {
  const modelId = model || 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: modelId,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.45,
      max_tokens: 900
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }
  const data = await res.json();
  return {
    text: data?.choices?.[0]?.message?.content || '',
    modelUsed: `OpenAI (${modelId})`
  };
}

async function callClaudeApi({ apiKey, model, systemPrompt, userPrompt }) {
  const modelId = model || 'claude-3-5-sonnet-latest';
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: modelId,
      max_tokens: 900,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Anthropic API HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }
  const data = await res.json();
  const text = data?.content?.map((c) => c.text).join('\n') || '';
  return { text, modelUsed: `Anthropic (${modelId})` };
}

function formatCourseNote(course) {
  const parts = [];
  if (course.sessions_conducted > 0) {
    parts.push(`${course.attendance_pct}% attendance (${course.sessions_present}/${course.sessions_conducted} classes)`);
  }
  if (course.graded_count > 0) {
    parts.push(`${course.avg_score_pct}% exam avg`);
  }
  const metrics = parts.length ? ` (${parts.join(', ')})` : '';
  return `- ${course.course_code} — ${course.course_name}${metrics}: ${course.action}`;
}

function buildWeeklyActionItems({ target, tier, courseAnalyses, recommendedResources, anomaly }) {
  const items = [];
  const studyMat = recommendedResources.find((r) => r.resourceType === 'Study Material');
  const secondMat = recommendedResources.find((r) => r.resourceType === 'Study Material' && r.resource_id !== studyMat?.resource_id);
  const practicalLab = recommendedResources.find((r) => r.resourceType === 'Practical Lab');
  const weakCourses = courseAnalyses.filter((c) => c.status === 'critical' || c.status === 'needs_attention');
  const primaryCourse = weakCourses[0] || courseAnalyses[0];

  if (tier === 'high') {
    if (studyMat) {
      items.push(
        `1. Deepen your ${studyMat.department} foundation: Work through "${studyMat.title}" (${studyMat.whatYouWillLearn}) to move beyond standard lecture problems.`
      );
    }
    if (practicalLab) {
      items.push(
        `2. Hands-on lab practice: Reserve a slot at ${practicalLab.title} to test concepts practically and run a small experiment.`
      );
    } else if (secondMat) {
      items.push(
        `2. Cross-skill growth: Explore "${secondMat.title}" to connect ideas across your ${target.department} courses.`
      );
    }
    if (primaryCourse) {
      const nameLower = primaryCourse.course_name.toLowerCase();
      if (nameLower.includes('machine learning') || nameLower.includes('ai')) {
        items.push(
          `3. Mini-project goal: Build and evaluate a small ML or AI prototype based on ${primaryCourse.course_name} to add practical portfolio depth.`
        );
      } else if (nameLower.includes('database') || nameLower.includes('web') || nameLower.includes('cloud')) {
        items.push(
          `3. Build beyond coursework: Extend a lab in ${primaryCourse.course_name} into a small end-to-end feature or explore a related research topic.`
        );
      } else {
        items.push(
          `3. Next-level challenge: Complete a mini-project or explore an internship-style problem applying ${primaryCourse.course_name}.`
        );
      }
    }
    return items;
  }

  if (tier === 'average') {
    const attCourse = weakCourses.find((c) => c.classes_needed_for_75 > 0) || weakCourses.find((c) => !c.attendanceSatisfactory || c.attendance_pct < 78);
    if (attCourse) {
      items.push(
        `1. Stay above the 75% line in ${attCourse.course_code}: Do not skip upcoming ${attCourse.course_code} lectures this week so your ${attCourse.attendance_pct}% buffer grows.`
      );
    } else if (weakCourses[0]) {
      items.push(
        `1. Targeted revision in ${weakCourses[0].course_code}: ${weakCourses[0].action}`
      );
    }

    if (studyMat) {
      items.push(
        `${items.length + 1}. Guided practice: Work through "${studyMat.title}" (${studyMat.whatYouWillLearn}) to address gaps in ${studyMat.matchedCourseCode || studyMat.department}.`
      );
    }

    const secondaryCourse = weakCourses.find((c) => c.course_code !== attCourse?.course_code) || primaryCourse;
    if (practicalLab && (!weakCourses.length || target.attendance_pct >= 75)) {
      items.push(
        `${items.length + 1}. Applied reinforcement: Use ${practicalLab.title} or complete one timed practice set for ${secondaryCourse ? secondaryCourse.course_name : target.department} to push past your ${target.ml.predictedScore}/100 forecast.`
      );
    } else if (secondaryCourse) {
      items.push(
        `${items.length + 1}. Weekly goal: Complete one focused practice set in ${secondaryCourse.course_name} and check any difficult questions during faculty office hours.`
      );
    }
    return items;
  }

  // Low-performing or high-risk student: supportive, small manageable steps
  const recoveryCourse = weakCourses.find((c) => c.classes_needed_for_75 > 0) || weakCourses[0];
  if (recoveryCourse && recoveryCourse.classes_needed_for_75 > 0) {
    items.push(
      `1. Stabilize attendance step by step: Start by attending your next 3 to 5 classes in ${recoveryCourse.course_code} (${recoveryCourse.sessions_present} of ${recoveryCourse.sessions_conducted} attended so far; ${recoveryCourse.classes_needed_for_75} consecutive present sessions will bring you back to 75%).`
    );
  } else if (anomaly && anomaly.recentDropPct <= -10) {
    items.push(
      `1. Break the recent dip: Your last 5 classes showed a ${Math.abs(anomaly.recentDropPct)}% attendance drop, so focus first on showing up to your next 3 scheduled sessions without worrying about catching up everything at once.`
    );
  } else {
    items.push(
      `1. Build a steady routine: Commit to attending all scheduled lectures this week so your risk score starts moving down.`
    );
  }

  if (studyMat) {
    items.push(
      `2. Start with manageable practice: Spend 25–30 minutes a few times this week on "${studyMat.title}" (${studyMat.whatYouWillLearn}) to rebuild fundamentals in ${weakCourses[0]?.course_code || studyMat.department}.`
    );
  }

  const mentorCourse = weakCourses.find((c) => c.graded_count > 0 && c.avg_score_pct < 65) || weakCourses[0] || primaryCourse;
  if (mentorCourse) {
    items.push(
      `3. Ask for early faculty support: Book a brief 15-minute check-in with ${mentorCourse.faculty_name} for ${mentorCourse.course_code} (${mentorCourse.course_name}) to prioritize the most important exam topics first.`
    );
  }

  return items;
}

function buildPersonalizedStudyPlan({ target, recs }) {
  const firstName = target.first_name;
  const tier = recs.performanceTier || 'average';
  const courseAnalyses = recs.courseAnalyses || [];
  const recommendedResources = recs.recommendedResources || [];
  const anomaly = recs.anomaly;
  const weakCourses = courseAnalyses.filter((c) => c.status === 'critical' || c.status === 'needs_attention');
  const strongCourses = courseAnalyses.filter((c) => c.status === 'excelling' || c.status === 'on_track');

  // 1. Natural mentor opening interpreting the student's actual condition
  let opening = '';
  if (tier === 'high') {
    const scoreNote = target.avg_score_pct > 0
      ? `Your attendance is ${target.attendance_pct}%, and your exam average is ${target.avg_score_pct}%. `
      : `Your attendance is strong at ${target.attendance_pct}%. `;
    opening = `${firstName}, your academic performance is currently strong. ${scoreNote}Our Linear Regression model forecasts ${target.ml.predictedScore}/100 (Grade ${target.ml.predictedGrade}) with only ${target.ml.riskProbability}% attendance risk, so you are well on track.\n\nRather than focusing on basic attendance recovery, your next goal should be to stretch your practical skills and apply what you are learning beyond regular coursework.`;
  } else if (tier === 'average') {
    const formatList = (codes) => {
      if (codes.length <= 1) return codes[0] || '';
      if (codes.length === 2) return `${codes[0]} and ${codes[1]}`;
      return `${codes.slice(0, -1).join(', ')}, and ${codes[codes.length - 1]}`;
    };
    const highlightWeak = weakCourses.length
      ? `while ${formatList(weakCourses.map((w) => w.course_code))} ${weakCourses.length > 1 ? 'need' : 'needs'} closer attention`
      : 'though there is room to turn steady grades into stronger exam scores';
    const recentNote = anomaly && anomaly.recentDropPct <= -10
      ? ` Recent attendance has slipped by ${Math.abs(anomaly.recentDropPct)}% over your last 5 sessions, so staying consistent this week will make a real difference.`
      : '';
    opening = `${firstName}, you have a solid base to build on, with ${target.attendance_pct}% overall attendance and a ${target.avg_score_pct}% exam average, ${highlightWeak}. Your ML forecast points to ${target.ml.predictedScore}/100 (Grade ${target.ml.predictedGrade}) with ${target.ml.riskTier} risk (${target.ml.riskProbability}%).${recentNote}`;
  } else {
    const mainIssues = [];
    if (target.attendance_pct < 75) {
      mainIssues.push(`your overall attendance (${target.attendance_pct}%) has fallen below the 75% threshold`);
    }
    if (target.avg_score_pct > 0 && target.avg_score_pct < 60) {
      mainIssues.push(`your exam average (${target.avg_score_pct}%) shows some core topics need reinforcement`);
    }
    if (!mainIssues.length && anomaly) {
      mainIssues.push('your recent attendance trend dipped sharply over the past few sessions');
    }
    const issueText = mainIssues.length
      ? mainIssues.join(' and ')
      : 'your current risk indicators show you could use extra academic support right now';

    opening = `${firstName}, you are currently in a high-support zone (${target.ml.riskProbability}% risk, predicted ${target.ml.predictedScore}/100) mainly because ${issueText}. That does not mean you cannot turn this around—consistent small steps over the next couple of weeks can lift both your eligibility and your exam confidence.`;
  }

  // 2. Course-by-course breakdown (only what matters, no generic fluff)
  let courseSection = '';
  if (courseAnalyses.length) {
    if (tier === 'high') {
      const courseNotes = courseAnalyses.slice(0, 3).map(formatCourseNote).join('\n');
      courseSection = `\n\n**Course Snapshot:**\n${courseNotes}`;
    } else {
      const prioritized = [
        ...weakCourses,
        ...strongCourses.slice(0, Math.max(0, 3 - weakCourses.length))
      ];
      courseSection = `\n\n**Course-by-Course Focus:**\n${prioritized.map(formatCourseNote).join('\n')}`;
    }
  }

  // 3. Weekly action plan tailored to condition
  const actionItems = buildWeeklyActionItems({
    target,
    tier,
    courseAnalyses,
    recommendedResources,
    anomaly
  });
  const weeklySection = actionItems.length
    ? `\n\n**What you should focus on this week:**\n${actionItems.join('\n')}`
    : '';

  // 4. Resource distinction (Study Materials vs Practical Labs)
  let resourceSection = '';
  if (recommendedResources.length) {
    const resourceLines = recommendedResources.map((r) => {
      const feeNote = r.is_bookable ? (r.booking_fee > 0 ? ` — bookable facility, ₹${r.booking_fee}` : ' — free bookable lab') : '';
      return `- [${r.resourceType}] ${r.title}${feeNote}: ${r.whyMatch} ${r.expectedImpact}`;
    });
    resourceSection = `\n\n**Matched Learning Resources:**\n${resourceLines.join('\n')}`;
  }

  // 5. Supportive closing
  let closing = '';
  if (tier === 'high') {
    closing = `\n\nYour current standing (${target.xp_points} XP) gives you room to focus on practical projects, challenging exercises, or research topics that prepare you for internships.`;
  } else if (tier === 'average') {
    closing = `\n\nKeep a realistic weekly pace—closing the small gaps in your priority course now will steadily raise both your exam average and confidence.`;
  } else {
    closing = `\n\nTake this one class and one study session at a time. Reaching out early to your faculty advisor and rebuilding attendance is the fastest way to lower your risk.`;
  }

  return `**Personalized AI Study & Action Plan — ${target.first_name} ${target.last_name}**\n\n${opening}${courseSection}${weeklySection}${resourceSection}${closing}`;
}

/**
 * Deterministic, live-data-grounded AI response engine when external API keys are not set.
 */
function buildGroundedLocalResponse({ prompt, user, context }) {
  const q = (prompt || '').toLowerCase();
  const { summary, students, anomalies, selectedStudent, recommendations } = context;

  const highRiskList = students.filter((s) => s.ml.riskTier === 'High');
  const modRiskList = students.filter((s) => s.ml.riskTier === 'Moderate');
  const topPerformers = [...students].sort((a, b) => b.avg_score_pct - a.avg_score_pct).slice(0, 3);

  if (q.includes('risk') || q.includes('dropout') || q.includes('early-warning') || q.includes('at-risk')) {
    const listText = highRiskList.length
      ? highRiskList
          .map(
            (s) =>
              `- **${s.first_name} ${s.last_name} (${s.roll_number}, ${s.department})** — ${s.ml.riskProbability}% High risk; attendance is ${s.attendance_pct}% with a ${s.avg_score_pct}% exam average.`
          )
          .join('\n')
      : '- No high-risk students detected right now.';

    const modText = modRiskList.length
      ? modRiskList.map((s) => `- ${s.first_name} ${s.last_name} (${s.roll_number}): ${s.ml.riskProbability}% risk (${s.attendance_pct}% attendance, ${s.avg_score_pct}% avg)`).join('\n')
      : '- None';

    return {
      text: `**ML Early-Warning & Risk Diagnostic Report**\n\n**High-Risk Students Needing Early Support (${highRiskList.length}):**\n${listText}\n\n**Moderate-Risk Watchlist (${modRiskList.length}):**\n${modText}\n\n**Z-Score Anomaly Signals:**\n${anomalies.length ? anomalies.map((a) => `- ${a.name} (${a.severity}): ${a.reasons.join('; ')}`).join('\n') : '- No statistical Z-score outliers detected.'}\n\n**Recommended Next Step:** Reach out individually to the flagged students for a short advising check-in and pair them with foundational study materials before upcoming assessments.`,
      modelUsed: 'Smart Campus ML-Grounded AI Engine (Gemini-Ready)'
    };
  }

  if (q.includes('draft') || q.includes('compose') || q.includes('notification') || q.includes('message')) {
    const names = highRiskList.map((s) => `${s.first_name} (${s.attendance_pct}%)`).join(', ') || 'students below 75% attendance';
    return {
      text: `**AI-Drafted Campus Alert (Ready to Broadcast)**\n\n**Subject:** Academic Check-In & Support Resources\n**Target Audience:** Faculty Advisors & Flagged Students (${names})\n\n"Hi there, we noticed your recent attendance has dipped below the 75% requirement, and we want to help you stay on track before upcoming exams. Please check your Personalized AI Study Plan in the Smart Campus portal for recommended study materials, and stop by faculty office hours this week for a quick 15-minute review. Attending your upcoming classes consistently will quickly improve both your standing and exam readiness."`,
      modelUsed: 'Smart Campus ML-Grounded AI Engine (Gemini-Ready)'
    };
  }

  if (q.includes('study plan') || q.includes('recommend') || q.includes('improve') || q.includes('plan') || q.includes('my ')) {
    const target = selectedStudent || students[0];
    const recs = recommendations || {
      performanceTier: 'average',
      courseAnalyses: [],
      recommendedResources: [],
      weakCourses: [],
      gamifiedQuests: [],
      anomaly: null
    };
    return {
      text: buildPersonalizedStudyPlan({ target, recs }),
      modelUsed: 'Smart Campus ML-Grounded AI Engine (Gemini-Ready)'
    };
  }

  return {
    text: `**Smart Campus Executive Brief** (${user.name} · ${user.role.toUpperCase()})\n\nAcross ${summary.totalStudents} students and ${summary.totalCourses} active courses, mean attendance is ${summary.avgAttendancePct}% and mean exam performance is ${summary.avgScorePct}%. Our Logistic Regression model currently classifies ${summary.lowRiskCount} students as Low risk, ${modRiskList.length} as Moderate risk, and ${highRiskList.length} as High risk.\n\n**Top Academic Performers:** ${topPerformers.map((t) => `${t.first_name} ${t.last_name} (${t.avg_score_pct}%)`).join(', ')}.\n\nSelect any student in the Studio panel and ask for a *"Personalized study plan"*, *"At-risk diagnostics"*, or *"Draft a warning alert"*—or add a Google Gemini API key for open-ended LLM mentoring.`,
    modelUsed: 'Smart Campus ML-Grounded AI Engine (Gemini-Ready)'
  };
}

export async function generateAiResponse({
  user,
  prompt,
  feature = 'campus_copilot',
  provider = 'auto',
  model = '',
  apiKey = '',
  context
}) {
  const effectiveGeminiKey = apiKey && provider === 'gemini' ? apiKey : process.env.GEMINI_API_KEY;
  const effectiveOpenAiKey = apiKey && provider === 'openai' ? apiKey : process.env.OPENAI_API_KEY;
  const effectiveClaudeKey = apiKey && provider === 'claude' ? apiKey : process.env.ANTHROPIC_API_KEY;

  const target = context.selectedStudent;
  const recs = context.recommendations;

  const focusedStudentContext = target
    ? {
        name: `${target.first_name} ${target.last_name}`,
        rollNumber: target.roll_number,
        department: target.department,
        year: target.year,
        performanceTier: recs?.performanceTier || 'average',
        attendancePct: target.attendance_pct,
        recent5AttendancePct: target.recent_5_pct,
        examAvgPct: target.avg_score_pct,
        xpPoints: target.xp_points,
        mlRisk: {
          riskProbabilityPct: target.ml?.riskProbability,
          riskTier: target.ml?.riskTier,
          factors: target.ml?.factors
        },
        mlPerformanceForecast: {
          predictedScore: target.ml?.predictedScore,
          predictedGrade: target.ml?.predictedGrade,
          confidenceInterval: target.ml?.confidenceInterval
        },
        zScoreAnomaly: recs?.anomaly || null,
        enrolledCourses: (recs?.courseAnalyses || []).map((c) => ({
          code: c.course_code,
          name: c.course_name,
          faculty: c.faculty_name,
          attendancePct: c.attendance_pct,
          sessionsConducted: c.sessions_conducted,
          sessionsPresent: c.sessions_present,
          sessionsAbsent: c.sessions_absent,
          classesNeededFor75Pct: c.classes_needed_for_75,
          avgScorePct: c.avg_score_pct,
          gradedExams: c.graded_count,
          status: c.status,
          diagnosis: c.diagnosis,
          recommendedAction: c.action
        })),
        cosineRecommendedResources: (recs?.recommendedResources || []).map((r) => ({
          title: r.title,
          resourceType: r.resourceType,
          department: r.department,
          similarityPct: Math.round(r.similarityScore * 100),
          description: r.description,
          whyMatch: r.whyMatch,
          expectedImpact: r.expectedImpact
        }))
      }
    : null;

  const systemPrompt = `You are a knowledgeable, supportive academic mentor in the Smart Campus platform.
Your job is to interpret live SQLite records and outputs from the existing ML models (Logistic Regression attendance-risk, Multiple Linear Regression exam score forecast, Cosine-Similarity recommendations, and Z-score anomaly detection) to give genuinely personalized, clear guidance.

Mentor Tone & Writing Rules:
- Write in simple, natural, encouraging English. Sound like a thoughtful academic mentor—never robotic or repetitive.
- Interpret what the student's metrics mean instead of repeating the same numbers in multiple sections.
- Avoid excessive headings, emojis, and long walls of text.
- Never invent student facts, course names, attendance counts, or resources not present in the context.
- Clearly distinguish between Study Materials, Practical Labs, and Campus Facilities, and explain WHY each recommended item helps.

Tailoring Rules by performanceTier:
- "high": Acknowledge strong performance naturally. Do NOT give unnecessary attendance recovery instructions. Suggest advanced practical exercises, mini-projects, research ideas, or internships, and practical labs/materials that stretch skills beyond regular coursework.
- "average": Highlight specific courses that need improvement vs those on track, suggest realistic weekly study activities, and match specific study materials with achievable weekly goals.
- "low_or_risk": Use warm, supportive, non-blaming language. Prioritize attendance recovery (using exact sessionsPresent/sessionsConducted and classesNeededFor75Pct where available) and the weakest courses, broken into small, manageable weekly steps plus faculty office-hours support.

Signed-in User: ${user.name} (${user.role})
Selected Student Context: ${JSON.stringify(focusedStudentContext)}
Campus Summary: ${JSON.stringify(context.summary)}
Cohort Snapshot: ${JSON.stringify(
    context.students.map((s) => ({
      name: `${s.first_name} ${s.last_name}`,
      roll: s.roll_number,
      dept: s.department,
      att: s.attendance_pct,
      avgScore: s.avg_score_pct,
      xp: s.xp_points,
      ml: s.ml
    }))
  )}
Anomalies: ${JSON.stringify(context.anomalies)}`;

  let result = null;
  let fallbackNote = null;

  try {
    if ((provider === 'gemini' || provider === 'auto') && effectiveGeminiKey) {
      result = await callGeminiApi({ apiKey: effectiveGeminiKey, model, systemPrompt, userPrompt: prompt });
    } else if (provider === 'openai' && effectiveOpenAiKey) {
      result = await callOpenAiApi({ apiKey: effectiveOpenAiKey, model, systemPrompt, userPrompt: prompt });
    } else if (provider === 'claude' && effectiveClaudeKey) {
      result = await callClaudeApi({ apiKey: effectiveClaudeKey, model, systemPrompt, userPrompt: prompt });
    }
  } catch (err) {
    fallbackNote = `Live external LLM request failed (${err.message}); served via local ML-grounded AI engine.`;
  }

  if (!result) {
    result = buildGroundedLocalResponse({ prompt, user, context });
  }

  aiLogDao.create({
    userId: user.user_id,
    feature,
    modelUsed: result.modelUsed,
    promptSummary: String(prompt || '').slice(0, 140),
    responseSummary: result.text.slice(0, 180)
  });

  return {
    reply: result.text,
    modelUsed: result.modelUsed,
    fallbackNote
  };
}
