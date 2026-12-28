'use strict';
// The timing diagrams, drawn with the page's own colours so they follow light and dark. Words are HTML, never in the drawing.
const drift = require('./drift.json'); // points taken from APEX's own correction on a simulated lap counter, 0.3 % fast
const line = (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${c}"/>`;
const dot = (x, y, c) => `<i class="pt ${c}" style="left:${x}%;top:${y}%"></i>`;
const plot = (inner, dots = '') => `<div class="plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${inner}</svg>${dots}</div>`;
const dec = (T, s) => (T.lang === 'en' ? s : s.replace(/(\d)\.(\d)/g, '$1,$2'));

const clocks = (T) => { const t = T.timing, row = (n, v, s, c) => `<div class="cl-row"><b>${n}</b><span class="cl-track"><i class="${c}" style="width:${v}%"></i></span><span class="num">${s}</span></div>`;
  return `<div class="clocks">${row(t.clockA, 100, '18 s', 'raw')}${row(t.clockB, 1, dec(T, '0.18 s'), 'ok')}</div>`; };

const messages = (T) => { const t = T.timing, e = [[6, 7, 0], [22, 2.2, 1], [40, 10, 0], [57, 5, 0], [73, 2.4, 1], [87, 8.5, 0]];
  const s = line(0, 8, 100, 8, 'raw') + line(0, 92, 100, 92, 'ok') + e.map(([x, d, q]) => line(x, 8, x + d, 92, q ? 'good' : 'late')).join('');
  return `<div class="msg"><p class="ax raw-t">${t.msgA}</p>${plot(s, e.map(([x, d, q]) => dot(x, 8, 'raw') + dot(x + d, 92, 'ok') + (q ? dot(x + d / 2, 50, 'good') : '')).join(''))}<p class="ax ok-t">${t.msgB}</p><p class="key"><i class="pt good"></i>${t.msgUse}</p></div>`; };

const grid = (ys) => ys.map((y) => line(0, y, 100, y, 'grid')).join('');
const chart = (title, ys, xs, body, x, key) => `<figure class="chart"><figcaption>${title}</figcaption><div class="ch-in"><div class="ch-y">${ys.map((v) => `<span>${v}</span>`).join('')}</div>${body}</div><div class="ch-x">${xs.map((v) => `<span>${v}</span>`).join('')}</div><p class="ch-l">${x}</p>${key || ''}</figure>`;
const charts = (T) => { const t = T.timing;
  const a = chart(t.chA, [dec(T, '2.0'), dec(T, '1.5'), dec(T, '1.0'), dec(T, '0.5'), '0'], [0, 2, 4, 6, 8, 10], plot(grid([0, 25, 50, 75, 100]) + line(0, 100, 100, 10, 'raw'), dot(100, 10, 'raw') + `<span class="ch-tag">${t.chEnd}</span>`), t.chX);
  const b = chart(t.chB, [10, 5, 0], [0, 10, 20, 30], plot(grid([0, 50, 100]), `<div class="cloud">${drift.all.map(([m, v]) => dot((m / 30 * 100).toFixed(1), (100 - v * 10).toFixed(1), 'late s')).join('')}${drift.quick.map(([m, v]) => dot((m / 30 * 100).toFixed(1), (100 - v * 10).toFixed(1), 'good s2')).join('')}</div>`), t.chX, `<p class="key"><i class="pt late"></i>${t.chEvery} <i class="pt good"></i>${t.chQuick}</p>`);
  return `<div class="grid2">${a}${b}</div>`; };

const same = (T) => { const t = T.timing;
  const s = line(0, 12, 100, 12, 'raw') + line(0, 88, 100, 88, 'ok') + line(12, 12, 14, 88, 'late') + line(76, 12, 85, 88, 'late');
  return `<div class="same"><p class="ax raw-t"><b>${t.smStamp}</b> ${t.smA}</p>${plot(s, dot(12, 12, 'raw') + dot(76, 12, 'raw') + dot(14, 88, 'ok') + dot(85, 88, 'ok') + `<span class="sm-l" style="left:16%">${t.smLate1}</span><span class="sm-l r" style="right:22%">${t.smLate2}</span>`)}<p class="ax ok-t"><b>${t.smArr}</b> ${t.smB}</p><p class="use">${t.smUse}</p></div>`; };

// The Pi's own Wi-Fi: the Pi in the middle, what joins it around it
const hotspot = (T) => { const w = T.home.wL, ic = {
  pi: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h4v4H7zM15 6V4M18 6V4M12 6V4M15 10h3M15 13h3"/>',
  tv: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>', lap: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 20h20"/>',
  ph: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>', two: '<rect x="2" y="3" width="13" height="9" rx="1.5"/><rect x="9" y="11" width="13" height="9" rx="1.5"/>' };
  const n = (k, i) => `<li class="hs-${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic[k]}</svg><span>${w[i]}</span></li>`;
  return `<div class="hotspot"><div class="hs-core"><svg viewBox="0 0 24 24" aria-hidden="true">${ic.pi}</svg><b>${w[0]}</b><span>${T.home.wNet}</span></div><ul>${n('tv', 1)}${n('lap', 2)}${n('ph', 3)}${n('two', 4)}</ul></div>`; };
module.exports = { clocks, messages, charts, same, hotspot };
