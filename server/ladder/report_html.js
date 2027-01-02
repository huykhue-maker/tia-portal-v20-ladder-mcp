'use strict';
// Self-contained, print-ready FAT/SAT HTML Acceptance Report with inline SVG scan-cycle waveforms.
// Zero external dependencies — renders completely offline / air-gapped.

const { formatDifference } = require('./project_compare');

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtVal(value) {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (value === null || value === undefined) return '—';
  if (typeof value === 'number' && !Number.isInteger(value)) {
    return Number(value.toFixed(4)).toString();
  }
  return String(value);
}

function isBinarySeries(points) {
  return points.every(p => p.v === 0 || p.v === 1 || p.v === true || p.v === false);
}

function toNum(v) {
  if (typeof v === 'boolean') return v ? 1 : 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function buildSignalSeries(result, maxSignals = 16) {
  const keys = [];
  const addKey = k => {
    if (k && !keys.includes(k)) keys.push(k);
  };
  for (const k of Object.keys(result.initial || {})) addKey(k);
  for (const ev of (result.timeline || [])) addKey(ev.key);
  for (const k of Object.keys(result.final || {})) addKey(k);

  const selected = keys.slice(0, maxSignals);
  const totalTime = Math.max(result.time || 0, result.scanMs || 10, 1);

  return selected.map(key => {
    const events = (result.timeline || []).filter(ev => ev.key === key);
    let initVal;
    if (result.initial && Object.hasOwn(result.initial, key)) initVal = result.initial[key];
    else if (events.length) initVal = events[0].from;
    else if (result.final && Object.hasOwn(result.final, key)) initVal = result.final[key];
    else initVal = 0;

    const points = [{ t: 0, v: initVal }];
    for (const ev of events) {
      const t = Math.max(0, Math.min(totalTime, ev.t));
      points.push({ t, v: ev.to });
    }
    const finalVal = (result.final && Object.hasOwn(result.final, key))
      ? result.final[key]
      : points[points.length - 1].v;
    points.push({ t: totalTime, v: finalVal });
    return { key, points, binary: isBinarySeries(points) };
  });
}

function renderWaveformSvg(result, comparisonCase, signals) {
  // Text labels have no numeric amplitude. Show them in the assertion table.
  const series = signals.filter(s => s.points.every(p => typeof p.v !== 'string'));
  if (!series.length) return '';

  const totalTime = Math.max(result.time || 0, result.scanMs || 10, 1);
  const labelW = 190;
  const plotW = 690;
  const padR = 24;
  const width = labelW + plotW + padR;
  const topAxis = 28;
  const laneH = 38;
  const padB = 22;
  const height = topAxis + series.length * laneH + padB;

  const xOf = t => labelW + (Math.max(0, Math.min(totalTime, t)) / totalTime) * plotW;

  const parts = [];
  parts.push(`<svg class="wave-svg" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Scan-cycle timing waveform">`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff" rx="6"/>`);

  // Grid & time ticks
  const tickCount = 5;
  for (let i = 0; i <= tickCount; i++) {
    const t = Math.round((totalTime * i) / tickCount);
    const x = xOf(t).toFixed(1);
    parts.push(`<line x1="${x}" y1="${topAxis}" x2="${x}" y2="${height - padB}" stroke="#e2e8f0" stroke-width="1"/>`);
    parts.push(`<text x="${x}" y="18" text-anchor="${i === tickCount ? 'end' : (i === 0 ? 'start' : 'middle')}" font-size="10" fill="#64748b" font-family="ui-monospace,Consolas,monospace">${t} ms</text>`);
  }

  // Signal lanes
  series.forEach((sig, idx) => {
    const y0 = topAxis + idx * laneH;
    const yHigh = y0 + 8;
    const yLow = y0 + laneH - 8;
    if (idx % 2 === 1) {
      parts.push(`<rect x="0" y="${y0}" width="${width}" height="${laneH}" fill="#f8fafc"/>`);
    }
    parts.push(`<line x1="0" y1="${y0 + laneH}" x2="${width}" y2="${y0 + laneH}" stroke="#f1f5f9" stroke-width="1"/>`);
    const shortLabel = sig.key.length > 24 ? sig.key.slice(0, 23) + '…' : sig.key;
    parts.push(`<text x="10" y="${y0 + laneH / 2 + 4}" font-size="11" font-weight="600" fill="#1e293b" font-family="ui-monospace,Consolas,monospace"><title>${esc(sig.key)}</title>${esc(shortLabel)}</text>`);

    if (sig.binary) {
      // Digital square wave with translucent green fill on HIGH segments
      let d = '';
      for (let i = 0; i < sig.points.length - 1; i++) {
        const p1 = sig.points[i];
        const p2 = sig.points[i + 1];
        const x1 = xOf(p1.t);
        const x2 = xOf(p2.t);
        const high = toNum(p1.v) !== 0;
        const y = high ? yHigh : yLow;
        if (i === 0) d += `M ${x1.toFixed(1)} ${y.toFixed(1)}`;
        else d += ` L ${x1.toFixed(1)} ${y.toFixed(1)}`;
        d += ` L ${x2.toFixed(1)} ${y.toFixed(1)}`;
        if (high && x2 > x1) {
          parts.push(`<rect x="${x1.toFixed(1)}" y="${yHigh}" width="${(x2 - x1).toFixed(1)}" height="${(yLow - yHigh).toFixed(1)}" fill="#10b981" fill-opacity="0.16"/>`);
        }
      }
      parts.push(`<path d="${d}" fill="none" stroke="#059669" stroke-width="2" stroke-linejoin="miter"/>`);
    } else {
      // Numeric/analog step trace
      const nums = sig.points.map(p => toNum(p.v));
      const minV = Math.min(...nums);
      const maxV = Math.max(...nums);
      const span = maxV - minV || 1;
      const yFor = val => {
        if (maxV === minV) return (yHigh + yLow) / 2;
        return yLow - ((toNum(val) - minV) / span) * (yLow - yHigh);
      };
      let d = '';
      let lastLabelX = -100;
      for (let i = 0; i < sig.points.length - 1; i++) {
        const p1 = sig.points[i];
        const p2 = sig.points[i + 1];
        const x1 = xOf(p1.t);
        const x2 = xOf(p2.t);
        const y = yFor(p1.v);
        if (i === 0) d += `M ${x1.toFixed(1)} ${y.toFixed(1)}`;
        else d += ` L ${x1.toFixed(1)} ${y.toFixed(1)}`;
        d += ` L ${x2.toFixed(1)} ${y.toFixed(1)}`;
        if (x1 - lastLabelX >= 48 && (i === 0 || toNum(p1.v) !== toNum(sig.points[i - 1].v))) {
          parts.push(`<text x="${(x1 + 3).toFixed(1)}" y="${(y - 3 < y0 + 10 ? y0 + 11 : y - 3).toFixed(1)}" font-size="9" fill="#1d4ed8" font-family="ui-monospace,Consolas,monospace">${esc(fmtVal(p1.v))}</text>`);
          lastLabelX = x1;
        }
      }
      parts.push(`<path d="${d}" fill="none" stroke="#2563eb" stroke-width="2" stroke-linejoin="miter"/>`);
    }
  });

  // Assertion checkpoint markers
  for (const ex of (result.expects || [])) {
    const x = xOf(ex.t).toFixed(1);
    const color = ex.ok ? '#059669' : '#dc2626';
    parts.push(`<line x1="${x}" y1="${topAxis}" x2="${x}" y2="${height - padB}" stroke="${color}" stroke-width="1" stroke-dasharray="2,3" opacity="0.65"/>`);
    parts.push(`<circle cx="${x}" cy="${height - padB + 9}" r="3.5" fill="${color}"><title>Step ${ex.step} @${ex.t}ms: ${esc(ex.key)} expected ${esc(fmtVal(ex.expected))}, got ${esc(fmtVal(ex.actual))}</title></circle>`);
  }

  // Baseline divergence marker if present
  const diff = comparisonCase?.firstDifference;
  if (diff && Number.isFinite(diff.time)) {
    const x = xOf(diff.time).toFixed(1);
    parts.push(`<line x1="${x}" y1="${topAxis}" x2="${x}" y2="${height - padB}" stroke="#dc2626" stroke-width="2" stroke-dasharray="5,3"/>`);
    parts.push(`<text x="${Math.min(width - 6, Number(x) + 4).toFixed(1)}" y="${topAxis + 11}" text-anchor="${Number(x) > width - 130 ? 'end' : 'start'}" font-size="10" font-weight="700" fill="#dc2626" font-family="ui-monospace,Consolas,monospace">DIFF @${diff.time}ms</text>`);
  }

  parts.push('</svg>');
  return parts.join('\n');
}

function statusBadge(status) {
  const s = String(status || 'unknown').toLowerCase();
  const cls = (s === 'passed' || s === 'pass' || s === 'matched') ? 'badge-pass'
    : (s === 'failed' || s === 'fail' || s === 'error' || s === 'different') ? 'badge-fail'
    : 'badge-warn';
  return `<span class="badge ${cls}">${esc(s.toUpperCase())}</span>`;
}

function formatHtmlReport(report, options = {}) {
  const title = options.title || 'TIA Portal LAD Acceptance & FAT Verification Report';
  const generatedAt = options.generatedAt || new Date().toISOString();
  const verdict = report.selection ? 'AFFECTED ONLY' : (report.ok ? 'PASS' : 'FAIL');
  const verdictClass = report.selection ? 'badge-warn' : (report.ok ? 'badge-pass' : 'badge-fail');
  const passedCases = report.cases.filter(c => c.status === 'passed').length;
  const summary = report.analysis?.summary || { error: 0, warning: 0, info: 0 };

  const compByName = new Map((report.comparison?.cases || []).map(c => [c.name, c]));

  const reqSection = report.coverage ? `
  <section class="card">
    <h2>1. Requirements Traceability Matrix</h2>
    <p class="meta">Passed: <strong>${report.coverage.counts.passed}/${report.coverage.counts.total}</strong> · Failed: <strong>${report.coverage.counts.failed}</strong> · Unverified: <strong>${report.coverage.counts.unverified}</strong> · Untested: <strong>${report.coverage.counts.untested}</strong></p>
    <div class="table-wrap"><table>
      <thead><tr><th>Requirement ID</th><th>Description</th><th>Linked Cases</th><th>Status</th></tr></thead>
      <tbody>
        ${report.coverage.items.map(item => `
        <tr>
          <td class="mono"><strong>${esc(item.id)}</strong></td>
          <td>${esc(item.description)}</td>
          <td>${item.cases.length ? item.cases.map(c => `<span class="chip">${esc(c.name)} (${esc(c.status)})</span>`).join(' ') : '<span class="muted">None</span>'}</td>
          <td>${statusBadge(item.status)}</td>
        </tr>`).join('')}
      </tbody>
    </table></div>
  </section>` : '';

  const findings = report.analysis?.findings || [];
  const staticSection = `
  <section class="card">
    <h2>Static Verification Findings</h2>
    <p class="meta">Errors: <strong>${summary.error}</strong> · Warnings: <strong>${summary.warning}</strong> · Info: <strong>${summary.info}</strong></p>
    ${findings.length ? `
    <div class="table-wrap"><table>
      <thead><tr><th>Level</th><th>Code</th><th>Location</th><th>Message</th></tr></thead>
      <tbody>
        ${findings.map(f => `
        <tr>
          <td>${statusBadge(f.level === 'error' ? 'failed' : f.level)}</td>
          <td class="mono">${esc(f.code)}</td>
          <td class="mono">${esc(f.block || '')}${f.nw ? ' NW' + f.nw : ''}</td>
          <td>${esc(f.message)}</td>
        </tr>`).join('')}
      </tbody>
    </table></div>` : '<p class="clean-note">0 errors, 0 warnings — Static Ladder verification passed cleanly.</p>'}
  </section>`;

  const comparisonSection = report.comparison ? `
  <section class="card">
    <h2>Baseline Regression Comparison</h2>
    <p class="meta">Baseline: <span class="mono">${esc(report.comparison.baselineBlockDir)}</span> · Tolerance: <span class="mono">${esc(report.comparison.tolerance)}</span> · Verdict: ${statusBadge(report.comparison.ok ? 'matched' : 'different')}</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Case</th><th>Baseline</th><th>Candidate</th><th>Comparison</th><th>First Divergence</th></tr></thead>
      <tbody>
        ${report.comparison.cases.map(c => `
        <tr>
          <td><strong>${esc(c.name)}</strong></td>
          <td>${statusBadge(c.baselineStatus)}</td>
          <td>${statusBadge(c.candidateStatus)}</td>
          <td>${statusBadge(c.status)}</td>
          <td class="mono">${c.firstDifference ? esc(formatDifference(c.firstDifference)) : '<span class="muted">None (exact match)</span>'}</td>
        </tr>`).join('')}
      </tbody>
    </table></div>
  </section>` : '';

  const casesHtml = report.cases.map((c, idx) => {
    const comp = compByName.get(c.name);
    const r = c.result;
    const reqChips = (c.requirementIds || []).map(id => `<span class="chip mono">${esc(id)}</span>`).join(' ');
    const signals = r && !r.timelineTruncated ? buildSignalSeries(r) : [];
    const waveform = renderWaveformSvg(r, comp, signals);
    const expectsRows = (r?.expects || []).map(e => `
      <tr class="${e.ok ? '' : 'row-fail'}">
        <td class="mono">${e.step}</td>
        <td class="mono">${e.t} ms${e.kind === 'eachScan' ? '<br>' + esc(e.note) : ''}</td>
        <td class="mono">${esc(e.key)}</td>
        <td class="mono">${esc(fmtVal(e.expected))}</td>
        <td class="mono">${esc(fmtVal(e.actual))}</td>
        <td>${statusBadge(e.ok ? 'passed' : 'failed')}</td>
      </tr>`).join('');
    const warningsHtml = (r?.warnings || []).length
      ? `<div class="warn-box"><strong>Warnings:</strong> ${r.warnings.map(w => esc(w)).join(' | ')}</div>`
      : '';
    return `
    <article class="case-block">
      <div class="case-head">
        <div>
          <h3>Case ${idx + 1}: ${esc(c.name)}</h3>
          <div class="meta">Entry: <span class="mono">${esc(c.entry)}</span>${r ? ` · ${r.scans} scans · ${r.time} ms (scanMs=${r.scanMs} ms)` : ''} ${reqChips ? ' · ' + reqChips : ''}</div>
        </div>
        <div>${statusBadge(c.status)}</div>
      </div>
      ${c.message ? `<div class="err-box mono">${esc(c.message)}</div>` : ''}
      ${warningsHtml}
      ${r?.outputEvidence ? `<h4>Required output checks</h4><div class="table-wrap"><table>
        <thead><tr><th>Output</th><th>State</th><th>Checked at</th><th>Last LAD write</th></tr></thead>
        <tbody>${r.outputEvidence.map(({ key, value, witness }) => `<tr class="${witness ? '' : 'row-fail'}">
          <td class="mono">${esc(key)}</td><td>${fmtVal(value)}</td>
          <td>${witness ? 'Step ' + witness.step + ', scan ' + witness.scan : 'Missing'}</td>
          <td>${witness ? esc(witness.lastWrite.block) + ' NW' + witness.lastWrite.network + ', scan ' + witness.lastWrite.scan : '—'}</td>
        </tr>`).join('')}</tbody></table></div>` : ''}
      ${signals.some(s => s.points.some(p => typeof p.v === 'string'))
        ? '<p class="meta">Text signals omitted from waveform. See assertions or JSON.</p>' : ''}
      ${r?.timelineTruncated ? '<div class="warn-box">Timeline truncated. Waveform omitted.</div>' : ''}
      ${waveform ? `<div class="wave-wrap"><div class="wave-caption">Scan-Cycle Timing Waveform (green = digital HIGH / assertion pass, blue = numeric/analog, red = failure / divergence)</div>${waveform}</div>` : ''}
      ${expectsRows ? `
      <div class="table-wrap"><table>
        <thead><tr><th>Step</th><th>Time</th><th>Symbol</th><th>Expected</th><th>Actual</th><th>Result</th></tr></thead>
        <tbody>${expectsRows}</tbody>
      </table></div>` : ''}
    </article>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
  :root { --bg:#f8fafc; --card:#ffffff; --ink:#0f172a; --muted:#64748b; --border:#e2e8f0; --pass:#059669; --fail:#dc2626; --warn:#d97706; }
  * { box-sizing:border-box; }
  body { margin:0; padding:24px; background:var(--bg); color:var(--ink); font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; font-size:14px; line-height:1.5; }
  .wrap { max-width:1040px; margin:0 auto; }
  header.hero { background:#0f172a; color:#f8fafc; padding:22px 26px; border-radius:10px; display:flex; justify-content:space-between; align-items:flex-start; gap:16px; margin-bottom:18px; }
  header.hero h1 { margin:0 0 6px; font-size:20px; letter-spacing:-0.01em; }
  header.hero .sub { color:#cbd5e1; font-size:12.5px; }
  .hero-actions { display:flex; flex-direction:column; align-items:flex-end; gap:8px; }
  .print-btn { background:#334155; color:#fff; border:1px solid #475569; border-radius:6px; padding:6px 12px; font-size:12px; cursor:pointer; }
  .print-btn:hover { background:#475569; }
  .kpi-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:12px; margin-bottom:18px; }
  .kpi { background:var(--card); border:1px solid var(--border); border-radius:8px; padding:12px 14px; }
  .kpi .k-label { font-size:11.5px; text-transform:uppercase; color:var(--muted); letter-spacing:0.04em; }
  .kpi .k-val { font-size:20px; font-weight:700; margin-top:2px; }
  .card { background:var(--card); border:1px solid var(--border); border-radius:8px; padding:18px 20px; margin-bottom:16px; }
  .card h2 { margin:0 0 8px; font-size:16px; border-bottom:1px solid var(--border); padding-bottom:6px; }
  .case-block { border:1px solid var(--border); border-radius:8px; padding:14px 16px; margin-bottom:14px; background:#fff; break-inside:avoid; }
  .case-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:10px; }
  .case-head h3 { margin:0 0 3px; font-size:14.5px; }
  .meta { color:var(--muted); font-size:12.5px; margin:0 0 10px; }
  .mono { font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:12.5px; }
  .badge { display:inline-block; padding:3px 9px; border-radius:999px; font-size:11px; font-weight:700; letter-spacing:0.04em; }
  .badge-pass { background:#dcfce7; color:#166534; }
  .badge-fail { background:#fee2e2; color:#991b1b; }
  .badge-warn { background:#fef3c7; color:#92400e; }
  .chip { display:inline-block; background:#f1f5f9; border:1px solid var(--border); border-radius:4px; padding:1px 6px; font-size:11.5px; margin:1px 2px; }
  table { width:100%; border-collapse:collapse; margin-top:8px; font-size:13px; }
  th, td { text-align:left; padding:7px 9px; border-bottom:1px solid var(--border); vertical-align:top; }
  th { background:#f8fafc; font-size:11.5px; text-transform:uppercase; color:var(--muted); letter-spacing:0.03em; }
  tr.row-fail td { background:#fef2f2; }
  .wave-wrap { margin:10px 0 12px; border:1px solid var(--border); border-radius:6px; padding:8px; background:#fcfcfd; overflow-x:auto; }
  .wave-caption { font-size:11px; color:var(--muted); margin-bottom:4px; }
  .wave-svg { width:100%; height:auto; display:block; }
  .clean-note { background:#f0fdf4; border:1px solid #bbf7d0; color:#166534; padding:8px 12px; border-radius:6px; margin:0; font-size:13px; }
  .err-box { background:#fef2f2; border:1px solid #fecaca; color:#991b1b; padding:8px 12px; border-radius:6px; margin:8px 0; white-space:pre-wrap; }
  .warn-box { background:#fffbeb; border:1px solid #fde68a; color:#92400e; padding:8px 12px; border-radius:6px; margin:8px 0; font-size:12.5px; }
  footer { margin-top:20px; font-size:11.5px; color:var(--muted); border-top:1px solid var(--border); padding-top:12px; }
  @media screen {
    .table-wrap { overflow-x:auto; }
    .wave-svg { min-width:720px; }
    .wrap { overflow-wrap:anywhere; }
    th,td { overflow-wrap:normal; }
  }
  @media screen and (max-width:640px) {
    body { padding:10px; }
    .kpi-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
    .kpi { padding:10px; }
    .kpi .k-label { font-size:10px; }
    .kpi .k-val { font-size:17px; }
    header.hero, .case-head { flex-direction:column; gap:8px; }
    .hero-actions { width:100%; flex-direction:row; align-items:center; justify-content:space-between; }
    .card, .case-block, header.hero { padding:12px; }
    .table-wrap table { min-width:480px; }
    .table-wrap::before, .wave-wrap::before { content:"Scroll horizontally to inspect →"; color:var(--muted); font-size:11px; }
  }
  @media print {
    body { background:#fff; padding:0; }
    .print-btn { display:none; }
    header.hero { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    .badge, .wave-svg { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  }
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <div>
      <h1>${esc(title)}</h1>
      <div class="sub">Generated: <span class="mono">${esc(generatedAt)}</span> · Source: <span class="mono">${esc(report.source || 'Offline SimaticML XML')}</span> · Blocks (${report.blocks.length}): <span class="mono">${esc(report.blocks.join(', '))}</span></div>
    </div>
    <div class="hero-actions">
      <span class="badge ${verdictClass}" style="font-size:13px;padding:5px 14px;">${esc(verdict)}</span>
      <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
    </div>
  </header>

  <div class="kpi-grid">
    <div class="kpi"><div class="k-label">Acceptance Cases</div><div class="k-val">${passedCases} / ${report.cases.length}</div></div>
    <div class="kpi"><div class="k-label">Requirements Covered</div><div class="k-val">${report.coverage ? `${report.coverage.counts.passed} / ${report.coverage.counts.total}` : 'N/A'}</div></div>
    <div class="kpi"><div class="k-label">Static Findings (E/W/I)</div><div class="k-val">${summary.error} / ${summary.warning} / ${summary.info}</div></div>
    <div class="kpi"><div class="k-label">Baseline Diff</div><div class="k-val">${report.comparison ? (report.comparison.ok ? 'MATCHED' : 'DIVERGED') : 'None'}</div></div>
  </div>

  <div class="warn-box">Offline simulation only. Execution does not establish path coverage or acceptance on a PLC.
    ${report.execution?.unexecutedBlocks.length ? '<br>Blocks not exercised in completed cases — ' + esc(report.execution.unexecutedBlocks.join(', ')) : ''}
    ${report.execution?.blocksWithoutSubsequentCheck.length ? '<br>Blocks without a later check — ' + esc(report.execution.blocksWithoutSubsequentCheck.join(', ')) : ''}
  </div>
  ${reqSection}
  ${staticSection}
  ${comparisonSection}

  <section class="card">
    <h2>Acceptance Cases &amp; Scan-Cycle Waveforms</h2>
    ${casesHtml}
  </section>

  <footer>
    Generated by <strong>tia-portal-v20-ladder-mcp</strong> offline scan-cycle verification engine. Independent third-party engineering tool; not affiliated with or endorsed by Siemens AG. Offline verification does not replace hardware safety validation, functional safety engineering, or on-site commissioning by a qualified PLC engineer.
  </footer>
</div>
</body>
</html>`;
}

module.exports = { formatHtmlReport };
