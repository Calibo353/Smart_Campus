/**
 * Lightweight zero-dependency SVG charts for Smart Campus analytics.
 */

export function renderTrendLineChart(points = []) {
  if (!points.length) return '<p class="muted">No attendance trend data yet.</p>';
  const w = 520;
  const h = 190;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const coords = points.map((p, idx) => {
    const x = padL + (points.length === 1 ? plotW / 2 : (idx / (points.length - 1)) * plotW);
    const y = padT + plotH - (Math.max(0, Math.min(100, p.attendance_rate)) / 100) * plotH;
    return { x, y, label: p.date.slice(5), value: p.attendance_rate };
  });

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;">
      <defs>
        <linearGradient id="trendGrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="#2563eb" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#2563eb" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      ${[0, 25, 50, 75, 100]
        .map((tick) => {
          const ty = padT + plotH - (tick / 100) * plotH;
          return `
            <line x1="${padL}" y1="${ty}" x2="${w - padR}" y2="${ty}" stroke="#e2e8f0" stroke-dasharray="3 3"/>
            <text x="${padL - 6}" y="${ty + 4}" text-anchor="end" font-size="10" fill="#64748b">${tick}%</text>
          `;
        })
        .join('')}
      <path d="${areaD}" fill="url(#trendGrad)" />
      <path d="${pathD}" fill="none" stroke="#2563eb" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      ${coords
        .map(
          (c, i) => `
          <circle cx="${c.x}" cy="${c.y}" r="3.6" fill="#2563eb" stroke="#fff" stroke-width="1.5">
            <title>${c.label}: ${c.value}%</title>
          </circle>
          ${i % 2 === 0 || i === coords.length - 1 ? `<text x="${c.x}" y="${h - 8}" text-anchor="middle" font-size="9.5" fill="#64748b">${c.label}</text>` : ''}
        `
        )
        .join('')}
    </svg>
  `;
}

export function renderDeptBarChart(deptStats = []) {
  if (!deptStats.length) return '<p class="muted">No department data.</p>';
  return `
    <div style="display:flex;flex-direction:column;gap:12px;">
      ${deptStats
        .map(
          (d) => `
        <div>
          <div class="row-between" style="font-size:0.84rem;margin-bottom:4px;">
            <strong>${d.department} (${d.studentCount} students)</strong>
            <span class="muted">Att: ${d.avgAttendancePct}% · Score: ${d.avgScorePct}%</span>
          </div>
          <div class="progress-track" style="height:10px;">
            <div class="progress-fill" style="width:${d.avgScorePct}%;background:linear-gradient(90deg,#2563eb,#7c3aed);"></div>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

export function renderRiskDonut({ low = 0, moderate = 0, high = 0 }) {
  const total = low + moderate + high || 1;
  const r = 46;
  const circ = 2 * Math.PI * r;
  const lowLen = (low / total) * circ;
  const modLen = (moderate / total) * circ;
  const highLen = (high / total) * circ;

  return `
    <div class="row" style="gap:20px;align-items:center;">
      <svg width="124" height="124" viewBox="0 0 124 124">
        <circle cx="62" cy="62" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="16" />
        <circle cx="62" cy="62" r="${r}" fill="none" stroke="#059669" stroke-width="16"
          stroke-dasharray="${lowLen} ${circ}" transform="rotate(-90 62 62)" />
        <circle cx="62" cy="62" r="${r}" fill="none" stroke="#d97706" stroke-width="16"
          stroke-dasharray="${modLen} ${circ}" stroke-dashoffset="${-lowLen}" transform="rotate(-90 62 62)" />
        <circle cx="62" cy="62" r="${r}" fill="none" stroke="#dc2626" stroke-width="16"
          stroke-dasharray="${highLen} ${circ}" stroke-dashoffset="${-(lowLen + modLen)}" transform="rotate(-90 62 62)" />
        <text x="62" y="60" text-anchor="middle" font-size="18" font-weight="800" fill="#0f172a">${total}</text>
        <text x="62" y="75" text-anchor="middle" font-size="9.5" fill="#64748b">Students</text>
      </svg>
      <div style="display:flex;flex-direction:column;gap:8px;font-size:0.86rem;">
        <div><span class="badge badge-low">Low Risk</span> <strong>${low}</strong> (${Math.round((low / total) * 100)}%)</div>
        <div><span class="badge badge-moderate">Moderate</span> <strong>${moderate}</strong> (${Math.round((moderate / total) * 100)}%)</div>
        <div><span class="badge badge-high">High Risk</span> <strong>${high}</strong> (${Math.round((high / total) * 100)}%)</div>
      </div>
    </div>
  `;
}
