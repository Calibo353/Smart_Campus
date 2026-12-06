import { aiLogDao } from '../dao/aiLogDao.js';

/**
 * Multi-Model Generative AI Service.
 * Supports:
 * 1. Google Gemini API (gemini-2.5-flash, gemini-2.5-pro)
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
      generationConfig: { temperature: 0.4, maxOutputTokens: 900 }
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
      temperature: 0.4,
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
              `- **${s.first_name} ${s.last_name} (${s.roll_number}, ${s.department})** — Risk: **${s.ml.riskProbability}% (${s.ml.riskTier})** | Attendance: ${s.attendance_pct}% | Avg Score: ${s.avg_score_pct}%`
          )
          .join('\n')
      : '- No high-risk students detected right now.';

    const modText = modRiskList.length
      ? modRiskList.map((s) => `- ${s.first_name} ${s.last_name} (${s.roll_number}): ${s.ml.riskProbability}% risk`).join('\n')
      : '- None';

    return {
      text: `### ML Early-Warning & Risk Diagnostic Report
**High-Risk Students Requiring Immediate Faculty Support (${highRiskList.length}):**
${listText}

**Moderate-Risk Watchlist (${modRiskList.length}):**
${modText}

**Z-Score Anomaly Insights:**
${anomalies.length ? anomalies.map((a) => `- **${a.name}** [${a.severity}]: ${a.reasons.join('; ')}`).join('\n') : '- No statistical Z-score outliers detected.'}

**Recommended Intervention:** Send an automated academic support alert from the Notifications panel and assign targeted study workbooks to bring attendance above 75%.`,
      modelUsed: 'Smart Campus ML-Grounded AI Engine (Gemini-Ready)'
    };
  }

  if (q.includes('draft') || q.includes('compose') || q.includes('notification') || q.includes('message')) {
    const names = highRiskList.map((s) => s.first_name).join(', ') || 'students below 75% attendance';
    return {
      text: `### AI-Drafted Campus Alert (Ready to Broadcast)
**Subject:** Action Required: Attendance & Academic Support Check-In
**Target Audience:** Faculty Advisors & Flagged Students (${names})

"Dear Student, our Smart Campus predictive analytics indicate your recent attendance trend has dipped below the 75% threshold, which may impact your upcoming exam readiness. Please review your personalized study resources in the Smart Campus portal and schedule a 15-minute faculty office-hours check-in this week. Consistent attendance over the next 5 sessions will boost your projected grade and earn +120 Recovery XP."`,
      modelUsed: 'Smart Campus ML-Grounded AI Engine (Gemini-Ready)'
    };
  }

  if (q.includes('study plan') || q.includes('recommend') || q.includes('improve') || q.includes('my ')) {
    const target = selectedStudent || students[0];
    const recs = recommendations || { recommendedResources: [], weakCourses: [], gamifiedQuests: [] };
    const weakText = recs.weakCourses.length
      ? recs.weakCourses.map((w) => `- **${w.course_code} (${w.course_name})**: Attendance ${w.attendance_pct}%, Avg ${w.avg_score_pct}%. Action: ${w.action}`).join('\n')
      : '- All enrolled courses are currently on track (>=78% attendance & >=65% score). Focus on stretch lab projects.';
    const matText = recs.recommendedResources
      .slice(0, 3)
      .map((r) => `- **${r.title}** (${r.category}, Cosine Match ${(r.similarityScore * 100).toFixed(0)}%) — ${r.reason}`)
      .join('\n');

    return {
      text: `### Personalized AI Study & Action Plan for ${target.first_name} ${target.last_name} (${target.roll_number})
- **Current Standing:** Attendance **${target.attendance_pct}%** | Exam Average **${target.avg_score_pct}%** | Gamification **${target.xp_points} XP**
- **ML Forecast:** Predicted Next Exam Score **${target.ml.predictedScore}/100 (Grade ${target.ml.predictedGrade})** | Attendance Risk: **${target.ml.riskTier} (${target.ml.riskProbability}%)**

**Priority Course Focus:**
${weakText}

**Cosine-Similarity Recommended Resources:**
${matText}

**Weekly Execution Cadence:**
1. Lock in 100% attendance across your next 5 scheduled lectures to shift your Logistic Regression risk score downward.
2. Spend 45 minutes/day on the top-matched study workbook above.
3. Reserve a 2-hour smart lab session via Resources & Bookings to earn +80 XP.`,
      modelUsed: 'Smart Campus ML-Grounded AI Engine (Gemini-Ready)'
    };
  }

  return {
    text: `### Smart Campus AI Executive Brief (Signed in as ${user.name} · ${user.role.toUpperCase()})
- **Campus Snapshot:** **${summary.totalStudents} Students**, **${summary.totalCourses} Courses**, **${summary.totalStaff} Faculty**, **${summary.totalBookings} Smart Facility Bookings**.
- **Cohort Averages:** Mean Attendance **${summary.avgAttendancePct}%** | Mean Exam Score **${summary.avgScorePct}%**.
- **ML Risk Breakdown:** **${highRiskList.length} High-Risk**, **${modRiskList.length} Moderate-Risk**, **${summary.lowRiskCount} Low-Risk**.
- **Top Academic Leaders:** ${topPerformers.map((t) => `${t.first_name} ${t.last_name} (${t.avg_score_pct}%)`).join(', ')}.

Ask me to *"Generate a study plan"*, *"Analyze at-risk students"*, or *"Draft a faculty warning alert"* — or connect your **Google Gemini API Key** in AI Settings for open-ended LLM reasoning!`,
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

  const systemPrompt = `You are Smart Campus AI Copilot, an intelligent academic assistant integrated with live SQLite campus records and trained ML models (Logistic Regression Attendance-Risk Classifier, Multiple Linear Regression Score Predictor, Cosine-Similarity Recommender, Z-Score Anomaly Detector).
Keep responses accurate, concise, structured with markdown bullets, and grounded ONLY in the live campus metrics provided below.
Signed-in User: ${user.name} (${user.role}).
Campus Summary: ${JSON.stringify(context.summary)}
Students ML Snapshot: ${JSON.stringify(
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
