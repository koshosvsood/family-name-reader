import { jsQR } from './qrlib.js';
// Straightens, cleans and re-lays a card picture, and finds blank space for the phonetic lines.
export function trimBox(bmp) { // ink on a plain white page: return the inked area, else null
  const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data;
  let light = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) light++; if (light / (w * h) < .6) return null;
  const rows = new Uint16Array(h), cols = new Uint16Array(w); for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) if (d[(y * w + X) * 4] < 185) { rows[y]++; cols[X]++; }
  const lo = a => a.findIndex(v => v > 1), hi = a => a.length - 1 - [...a].reverse().findIndex(v => v > 1); if (lo(rows) < 0 || lo(cols) < 0) return null;
  const m = 3, x0 = Math.max(0, lo(cols) - m), y0 = Math.max(0, lo(rows) - m), x1 = Math.min(w, hi(cols) + 1 + m), y1 = Math.min(h, hi(rows) + 1 + m); return { x: x0 / w, y: y0 / h, w: (x1 - x0) / w, h: (y1 - y0) / h, page: true };
}
// The card format: 4.84 x 3.16 inches between the cut lines, three to a letter page.
export const CARD = { w: 4.84, h: 3.16, left: 2.9475, top: .5 }, RATIO = CARD.h / CARD.w;
const qrAt = (x, y) => ({ q0: [x, y], q1: [x + .1033, y], q2: [x + .1033, y + .1582], q3: [x, y + .1582] });
// Where fixed print sits on a card, as fractions of its width and height.
const REF = { single: { given: [.0487, .0839], baptism: [.1321, .3848], confirmation: [.1316, .5004], initiatory: [.1312, .6219], endowment: [.1321, .7378], sealing: [.1312, .859], view: [.4773, .809], viewR: [.8516, .809], recorded: [.4786, .9092], ...qrAt(.858, .38) }, couple: { view: [.4773, .8049], viewR: [.8516, .8049], spouse: [.1549, .8684], recorded2: [.4786, .9061], ...qrAt(.8518, .4241) } };
export function readQr(c) { try { const x = c.getContext('2d').getImageData(0, 0, c.width, c.height), q = jsQR(x.data, c.width, c.height, { inversionAttempts: 'dontInvert' }); if (!q) return null; const l = q.location; return { text: q.data, at: [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner].map((p, i) => ({ k: 'q' + i, x: p.x / c.width, y: p.y / c.height })) }; } catch { return null; } }
function solve(M, n) { for (let i = 0; i < n; i++) { let b = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[b][i])) b = r; [M[i], M[b]] = [M[b], M[i]]; if (Math.abs(M[i][i]) < 1e-12) return null; for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let k = i; k <= n; k++) M[r][k] -= f * M[i][k]; } } return M.map((r, i) => r[n] / r[i]); }
// Work out where the cut lines are in the original picture from the fixed print. flat: a scan, which only needs scaling and leveling.
export function frame(bmp, v, marks, flat) {
  const ref = marks.some(m => /given|baptism|initiatory/.test(m.k)) ? REF.single : REF.couple, P = marks.filter(m => ref[m.k]); if (P.length < (flat ? 4 : 7) || !P.some(m => /viewR|q1/.test(m.k))) return null;
  const c = v.crop || { x: 0, y: 0, w: 1, h: 1 }, sw = c.w * bmp.width, sh = c.h * bmp.height, a = (v.skew || 0) * Math.PI / 180, W = v.turn % 2 ? sh : sw, H = v.turn % 2 ? sw : sh;
  const toBmp = (u, w) => { let x = u * W - W / 2, y = w * H - H / 2; [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; for (let i = 0; i < v.turn; i++) [x, y] = [y, -x]; return [c.x * bmp.width + x + sw / 2, c.y * bmp.height + y + sh / 2]; };
  const K = Math.max(bmp.width, bmp.height), n = flat ? 4 : 8, M = Array.from({ length: n }, () => new Float64Array(n + 1)), add = (r, b) => { for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] += r[i] * r[j]; M[i][n] += r[i] * b; } };
  const Q = P.map(m => ({ u: ref[m.k][0], w: ref[m.k][1], p: toBmp(m.x, m.y).map(z => z / K) }));
  for (const { u, w, p } of Q) if (flat) { const t = w * RATIO; add([u, -t, 1, 0], p[0]); add([t, u, 0, 1], p[1]); } else { add([u, w, 1, 0, 0, 0, -u * p[0], -w * p[0]], p[0]); add([0, 0, 0, u, w, 1, -u * p[1], -w * p[1]], p[1]); }
  let h = solve(M, n); if (!h) return null; if (flat) h = [h[0], -h[1] * RATIO, h[2], h[1], h[0] * RATIO, h[3], 0, 0];
  const at = (u, w) => { const d = h[6] * u + h[7] * w + 1; return [(h[0] * u + h[1] * w + h[2]) / d, (h[3] * u + h[4] * w + h[5]) / d]; }, size = Math.hypot(at(1, 0)[0] - at(0, 0)[0], at(1, 0)[1] - at(0, 0)[1]);
  const err = Math.max(...Q.map(({ u, w, p }) => { const q = at(u, w); return Math.hypot(q[0] - p[0], q[1] - p[1]); })); if (!(err < size * .025)) return null; // the print is not where this card format puts it
  const dev = (flat ? .03 : .012) * size, cut = [[0, 0], [1, 0], [1, 1], [0, 1]].some(([u, w]) => { const [x, y] = at(u, w); return x < -dev || y < -dev || x * K > bmp.width + dev * K || y * K > bmp.height + dev * K; });
  return { h, K, cut, flat };
}
// Move a box measured on the picture that was read onto the card frame.
export function toFrame(bmp, v, warp, b) { const c = v.crop || { x: 0, y: 0, w: 1, h: 1 }, sw = c.w * bmp.width, sh = c.h * bmp.height, a = (v.skew || 0) * Math.PI / 180, W = v.turn % 2 ? sh : sw, H = v.turn % 2 ? sw : sh, [A, B, C, D, E, F] = warp.h, det = A * E - B * D;
  const go = (u, w) => { let x = u * W - W / 2, y = w * H - H / 2; [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; for (let i = 0; i < v.turn; i++) [x, y] = [y, -x]; const X = (c.x * bmp.width + x + sw / 2) / warp.K - C, Y = (c.y * bmp.height + y + sh / 2) / warp.K - F; return [(E * X - B * Y) / det, (A * Y - D * X) / det]; }, p = go(b.x, b.y), q = go(b.x + b.w, b.y + b.h); return { x: p[0], y: p[1], w: q[0] - p[0], h: q[1] - p[1] }; }
function leveled(bmp, { h, K }, max) { const W = max, H = Math.round(max * RATIO), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; const [A, B, C, D, E, F] = h.map(v => v * K), det = A * E - B * D; x.setTransform(E / det * W, -D / det * H, -B / det * W, A / det * H, (B * F - C * E) / det * W, (C * D - A * F) / det * H); x.drawImage(bmp, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); return c; }
function warped(bmp, { h, K }, max) {
  const W = max, H = Math.round(max * RATIO), s = document.createElement('canvas'); s.width = bmp.width; s.height = bmp.height; const sx = s.getContext('2d', { willReadFrequently: true }); sx.drawImage(bmp, 0, 0); const sd = sx.getImageData(0, 0, s.width, s.height).data, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), o = x.createImageData(W, H), d = o.data;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = (i + .5) / W, w = (j + .5) / H, q = h[6] * u + h[7] * w + 1, X = (h[0] * u + h[1] * w + h[2]) / q * K - .5, Y = (h[3] * u + h[4] * w + h[5]) / q * K - .5, a = Math.floor(X), b = Math.floor(Y), p = (j * W + i) * 4; d[p + 3] = 255; if (a < 0 || b < 0 || a >= s.width - 1 || b >= s.height - 1) { d[p] = d[p + 1] = d[p + 2] = 255; continue; } const f = X - a, g = Y - b, t = (b * s.width + a) * 4, r = t + s.width * 4; for (let k = 0; k < 3; k++) d[p + k] = (sd[t + k] * (1 - f) + sd[t + 4 + k] * f) * (1 - g) + (sd[r + k] * (1 - f) + sd[r + 4 + k] * f) * g; }
  x.putImageData(o, 0, 0); return c;
}
export function render(bmp, { turn = 0, crop = null, skew = 0, warp = null }, max, up = false) {
  if (warp) return (warp.flat ? leveled : warped)(bmp, warp, max);
  const c0 = crop || { x: 0, y: 0, w: 1, h: 1 }, sx = c0.x * bmp.width, sy = c0.y * bmp.height, sw = c0.w * bmp.width, sh = c0.h * bmp.height, k = Math.min(up ? 7 : 1, max / Math.max(sw, sh)), w = Math.round(sw * k), h = Math.round(sh * k), c = document.createElement('canvas'); [c.width, c.height] = turn % 2 ? [h, w] : [w, h];
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.translate(c.width / 2, c.height / 2); if (skew) x.rotate(-skew * Math.PI / 180); x.rotate(turn * Math.PI / 2); x.drawImage(bmp, sx, sy, sw, sh, -w / 2, -h / 2, w, h); return c;
}
export function grayOf(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8; return g; }
export function isPhoto(g) { let mid = 0; for (let i = 0; i < g.length; i += 7) if (g[i] > 60 && g[i] < 235) mid++; return mid / (g.length / 7) > .25; }
export function clean(c, soft = false) { // divide out shadows and paper color, so a photo prints as black on white
  const W = c.width, H = c.height, g = grayOf(c), S = Math.max(8, Math.round(W / 90)), bw = Math.ceil(W / S), bh = Math.ceil(H / S); let b = new Float32Array(bw * bh);
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { let m = 0; for (let y = j * S; y < Math.min(H, (j + 1) * S); y += 2) for (let x = i * S; x < Math.min(W, (i + 1) * S); x += 2) m = Math.max(m, g[y * W + x]); b[j * bw + i] = m; }
  const pass = (f, r) => { for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(b.length); for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { const v = []; for (let k = -r; k <= r; k++) { const a = i + k * dx, e = j + k * dy; if (a >= 0 && e >= 0 && a < bw && e < bh) v.push(b[e * bw + a]); } o[j * bw + i] = f(v); } b = o; } };
  pass(v => Math.max(...v), 7); pass(v => v.reduce((a, x) => a + x, 0) / v.length, 6);
  const x = c.getContext('2d'), im = x.getImageData(0, 0, W, H); for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const fx = Math.min(bw - 1.001, Math.max(0, X / S - .5)), fy = Math.min(bh - 1.001, Math.max(0, y / S - .5)), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, B = (b[j * bw + i] * (1 - u) + b[j * bw + i + 1] * u) * (1 - v) + (b[(j + 1) * bw + i] * (1 - u) + b[(j + 1) * bw + i + 1] * u) * v, t = Math.max(0, Math.min(1, (g[y * W + X] / Math.max(40, B) - (soft ? .1 : .42)) / (soft ? .85 : .4))); const p = (y * W + X) * 4; im.data[p] = im.data[p + 1] = im.data[p + 2] = Math.round(t * 255); }
  x.putImageData(im, 0, 0); return c;
}
const meas = document.createElement('canvas').getContext('2d'); const wide = (t, px, f) => { meas.font = `${px}px ${f}`; return meas.measureText(t).width; };
export const IPAF = 'Gentium, serif', LIKEF = '"Segoe UI", "Open Sans", system-ui, sans-serif';
// items: [{ipa, like, box:{x,y,w,h}, boxed}] in fractions of the card. Sizes are fractions of the card width.
export function place(g, W, H, items, { ipa = true, like = true }) {
  const I = new Uint32Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let r = 0; for (let x = 0; x < W; x++) { if (g[y * W + x] < 170) r++; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + r; } }
  const ink = (x, y, w, h) => { const a = Math.max(0, x | 0), b = Math.max(0, y | 0), c = Math.min(W, Math.ceil(x + w)), d = Math.min(H, Math.ceil(y + h)); return x < 0 || y < 0 || x + w > W * .985 || y + h > H * .985 ? 1e9 : I[d * (W + 1) + c] - I[b * (W + 1) + c] - I[d * (W + 1) + a] + I[b * (W + 1) + a]; }, taken = [], out = [];
  for (const it of items) { let best = null; const bx = it.box.x * W, by = it.box.y * H, bw = it.box.w * W, bh = it.box.h * H;
    for (const k of [1, .9, .8, .7, .6]) { const fi = W * .031 * k, fl = W * .0215 * k, w = Math.max(ipa ? wide(it.ipa, fi, IPAF) : 0, like ? wide(it.like, fl, LIKEF) : 0) + W * .006, h = (ipa ? fi * 1.22 : 0) + (like ? fl * 1.3 : 0), pad = W * .004;
      for (let y = by + bh + pad; y < by + bh + W * .16 && !best; y += 3) for (let x = bx + (it.boxed ? W * .008 : 0); x < (it.boxed ? bx + Math.max(4, bw * .3) : W - w); x += 6) if (!ink(x - pad, y - pad, w + 2 * pad, h + pad) && !taken.some(t => x < t.x + t.w + pad && x + w + pad > t.x && y < t.y + t.h && y + h > t.y)) { best = { x, y, w, h, fi, fl }; break; }
      if (best) break; }
    if (best) { taken.push(best); out.push({ ...it, x: best.x / W, y: best.y / W, fi: best.fi / W, fl: best.fl / W }); } else out.push({ ...it, x: null }); }
  return out;
}
export function cardHtml({ src, ratio, spots, ipa, like }, w, unit) { // w: card width in the given unit
  const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), u = v => (v * w).toFixed(4) + unit, lines = (s, a, b) => (ipa ? `<div style="font:${u(a)}/1.22 ${IPAF.replace(/"/g, "'")}">${e(s.ipa)}</div>` : '') + (like ? `<div style="font:${u(b)}/1.3 ${LIKEF.replace(/"/g, "'")}">${e(s.like)}</div>` : ''), left = spots.filter(s => s.x == null);
  return `<div style="position:relative;width:${u(1)};color:#000;background:#fff"><img src="${src}" alt="" style="display:block;width:${u(1)};height:${u(ratio)}">${spots.filter(s => s.x != null).map(s => `<div style="position:absolute;left:${u(s.x)};top:${u(s.y)};white-space:nowrap">${lines(s, s.fi, s.fl)}</div>`).join('')}${left.length ? `<div style="display:flex;flex-wrap:wrap;gap:0 ${u(.05)};padding:${u(.01)} ${u(.04)}">${left.map(s => `<div><div style="font:600 ${u(.02)}/1.3 ${LIKEF.replace(/"/g, "'")}">${e(s.name)}</div>${lines(s, .031, .0215)}</div>`).join('')}</div>` : ''}</div>`;
}
// Fresh cut lines over the pictured ones, so every edge prints evenly.
function cuts(n, k, unit) { const w = CARD.w, h = CARD.h * n, L = Array.from({ length: n + 1 }, (_, i) => `M0 ${i * CARD.h}H${w}`).join('') + `M0 0V${h}M${w} 0V${h}`; return `<svg viewBox="-.05 -.05 ${w + .1} ${h + .1}" style="position:absolute;left:${((CARD.left - .05) * k).toFixed(4)}${unit};top:${((CARD.top - .05) * k).toFixed(4)}${unit};width:${((w + .1) * k).toFixed(4)}${unit};height:${((h + .1) * k).toFixed(4)}${unit}" fill="none"><path d="${L}" stroke="#fff" stroke-width=".055"/><path d="${L}" stroke="#000" stroke-width=".012" stroke-dasharray=".04 .03"/></svg>`; }
// Pages laid out like the printed sheet: standard letter paper, three cards down the right side at actual size.
export function pagesHtml(cards, k, unit) { // k: how many units make an inch
  const u = v => (v * k).toFixed(4) + unit, f = (px, w = 400) => `font:${w} ${u(px / 72)}/1.35 'Segoe UI','Open Sans',sans-serif`, li = t => `<div style="padding-left:${u(.16)};text-indent:-${u(.12)};margin-bottom:${u(.04)}">\u2022 ${t}</div>`, out = [];
  for (let i = 0; i < cards.length; i += 3) { const g = cards.slice(i, i + 3).filter(Boolean); // blank spaces are allowed when each family starts a new page
    out.push(`<div class="page" style="position:relative;width:${u(8.5)};height:${u(11)};background:#fff;color:#000;overflow:hidden"><div style="position:absolute;left:${u(.5)};top:${u(.5)};width:${u(2.1)};${f(9)}"><div style="${f(15, 700)}">Print</div>${li('White paper, portrait')}${li('Actual size (100%)')}<div style="${f(15, 700)};margin-top:${u(.16)}">Prepare</div>${li('Cut on the dotted lines')}${li('Finished card: 3\u215b by 4\u215e in. (80 by 123 mm)')}${li('Keep the QR code on the card')}</div>${g.map((c, j) => `<div style="position:absolute;left:${u(CARD.left)};top:${u(CARD.top + j * CARD.h)};width:${u(CARD.w)};height:${u(CARD.h)}">${cardHtml(c, CARD.w * k, unit)}</div>`).join('')}${cuts(g.length, k, unit)}</div>`); }
  return out;
}
