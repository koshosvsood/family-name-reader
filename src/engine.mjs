// Runs in a worker thread: phonetics, voice (Piper "siwis"), card reading (Tesseract).
import { parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
import * as N from './names.mjs'; import { parseCard, segments, findLabels, findMarks, ORDINANCES, tidy } from './card.mjs'; import { LANGS, soundsLike, tokens, voiceText } from './sounds.mjs'; import { speller } from './pronounce.mjs'; import { guesser } from './lang.mjs';
const require = createRequire(import.meta.url), root = workerData.root;
let ort, ocr;
const SOUNDS = path.join(root, 'data/sounds'); let sayer, guess; const say = (w, l) => (sayer ||= speller(SOUNDS))(w, l), guessAll = a => (guess ||= guesser(SOUNDS)).guess(a);
// Voices load the first time a language is played. Two stay in memory.
const voices = new Map();
async function voice(l) {
  const f = LANGS[l].voice; if (voices.has(f)) { const v = voices.get(f); voices.delete(f); voices.set(f, v); return v; }
  const p = (async () => { if (!ort) { ort = require('onnxruntime-web'); ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error'; }
    const cfg = JSON.parse(fs.readFileSync(path.join(root, 'models', f + '.onnx.json'), 'utf8')); return { cfg, sess: await ort.InferenceSession.create(new Uint8Array(fs.readFileSync(path.join(root, 'models', f + '.onnx'))), { executionProviders: ['wasm'] }) }; })();
  voices.set(f, p); p.catch(() => voices.delete(f)); while (voices.size > 2) { const [k, old] = voices.entries().next().value; voices.delete(k); old.then(o => o.sess.release?.()).catch(() => { }); } return p;
}
async function speakRun(items, slow) {
  const l = items[0].lang, { cfg, sess } = await voice(l), map = cfg.phoneme_id_map, one = k => [].concat(map[k]), id = [...one('^'), ...one('_')], unknown = [];
  const text = items.map(x => voiceText(x.ipa, l)).join(' ') + '.'; for (const c of l === 'fr' ? text : text.normalize('NFD').replace(/c\u0327/g, 'ç')) { if (map[c]) id.push(...one(c), ...one('_')); else unknown.push(c); } id.push(...one('$'));
  const T = ort.Tensor, feed = { input: new T('int64', BigInt64Array.from(id.map(BigInt)), [1, id.length]), input_lengths: new T('int64', BigInt64Array.from([BigInt(id.length)]), [1]), scales: new T('float32', Float32Array.from([0.333, (slow ? 1.6 : 1.12) * (cfg.inference?.length_scale || 1), 0.333]), [3]) }; if (sess.inputNames.includes('sid')) feed.sid = new T('int64', BigInt64Array.from([BigInt(l === 'is' ? 1 : 0)]), [1]);
  const r = await sess.run(feed), a = r[sess.outputNames[0]].data; let mx = .01; for (const v of a) mx = Math.max(mx, Math.abs(v)); let b = 0, e = a.length; while (b < e && Math.abs(a[b]) < mx * .01) b++; while (e > b && Math.abs(a[e - 1]) < mx * .01) e--; b = Math.max(0, b - 400); e = Math.min(a.length, e + 1500); return { a: Float32Array.from(a.subarray(b, e), v => v / mx * .89), sr: cfg.audio.sample_rate, unknown };
}
// A name can mix languages, so each stretch is spoken by its own voice.
async function speak(items, slow) {
  const runs = []; for (const x of items) { const p = runs.at(-1); p && LANGS[p[0].lang].voice === LANGS[x.lang].voice && p[0].lang === x.lang ? p.push(x) : runs.push([x]); }
  const out = []; for (const r of runs) out.push(await speakRun(r, slow)); const sr = out[0].sr, gap = Math.round(sr * (slow ? .16 : .07)), lead = Math.round(sr * .08), tail = Math.round(sr * .15), n = out.reduce((t, o) => t + o.a.length, 0) + gap * (out.length - 1) + lead + tail, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let at = lead; for (const o of out) { for (let i = 0; i < o.a.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, o.a[i])) * 32767), 44 + (at + i) * 2); at += o.a.length + gap; } return { wav: new Uint8Array(b), unknown: out.flatMap(o => o.unknown) };
}
async function reader() {
  if (!ocr) ocr = (async () => { const T = require('tesseract.js'); return T.createWorker(['fra', 'eng'], 1, { langPath: path.join(root, 'models'), gzip: false, cacheMethod: 'none' }); })();
  return ocr;
}
// Letters such as ř, ø, ß and Cyrillic need the reader's pack for that language, loaded only when a card calls for it.
const PACK = { de: 'deu', nl: 'nld', es: 'spa', it: 'ita', pt: 'por', pl: 'pol', cs: 'ces', hu: 'hun', cy: 'cym', sv: 'swe', no: 'nor', da: 'dan', is: 'isl', fi: 'fin', ru: 'rus' }; let extra = null;
async function localWords(buf, l, rectangle) { if (extra?.l !== l) { const old = extra; extra = { l, w: require('tesseract.js').createWorker(l === 'ru' ? ['rus', 'eng'] : [PACK[l]], 1, { langPath: path.join(root, 'models'), gzip: false, cacheMethod: 'none' }) }; if (old) old.w.then(w => w.terminate()).catch(() => { }); } const w = await extra.w; await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }); const { data } = await w.recognize(Buffer.from(buf), { rectangle }, { blocks: true }); return (data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words.map(x => ({ text: x.text, conf: x.confidence }))))); }
const steps = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
async function reread(r, image, W, H) {
  const cells = r.people.flatMap(p => p.cells || []); if (!cells.length) return; const g = guessAll({ people: r.people.map(p => { const w = N.splitName(p.name); return { words: w, roles: N.guessRoles(w), place: r.events.find(e => e.place)?.place }; }), places: r.events.map(e => e.place).filter(Boolean), parents: r.details.parents || [] }), l = g.local, bad = cells.some(c => !letters(c.text)); if (!PACK[l]) return;
  for (const c of cells) { const m = Math.max(4, Math.round(c.box.h * H * .06)), rect = { left: Math.round(c.box.x * W + m), top: Math.round(c.box.y * H + m), width: Math.round(c.box.w * W - 2 * m), height: Math.round(c.box.h * H - 2 * m) }; if (rect.width < 20 || rect.height < 12) continue; const w = (await localWords(image, l, rect)).filter(q => q.conf > 30), t = tidy(w.map(q => q.text).join(' ')), conf = w.reduce((a, q) => a + q.conf, 0) / (w.length || 1); if (!letters(t)) continue;
    const a = N.plain(c.text), b = N.plain(t), cyr = /[а-яё]/i.test(t); if (t !== c.text && (cyr ? l === 'ru' && conf > 55 : Math.abs(a.length - b.length) < 2 && conf > 60 && steps(a, b) <= Math.max(1, a.length * .25))) c.text = t; }
  for (const p of r.people) if (p.cells) p.name = p.cells.map(c => c.text).join(' ');
}
const median = b => { const l = b.filter(x => x.len > 0).sort((a, c) => a.a - c.a), t = l.reduce((a, x) => a + x.len, 0); let k = 0; for (const x of l) { k += x.len; if (k >= t / 2) return Math.abs(x.a) < 20 ? x.a : 0; } return 0; };
const letters = s => (s.match(/\p{L}{3,}/gu) || []).join('').length;
async function ocrWords(buf, psm = '11', rectangle) {
  const w = await reader(); await w.setParameters({ tessedit_pageseg_mode: psm, preserve_interword_spaces: '1' });
  const { data } = await w.recognize(Buffer.from(buf), rectangle ? { rectangle } : {}, { blocks: true, text: true }); const words = [], base = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) { if (l.baseline && l.confidence > 60 && l.words.length > 1) base.push({ len: l.baseline.x1 - l.baseline.x0, a: Math.atan2(l.baseline.y1 - l.baseline.y0, l.baseline.x1 - l.baseline.x0) * 180 / Math.PI }); for (const x of l.words) words.push({ text: x.text, conf: x.confidence, x0: x.bbox.x0, y0: x.bbox.y0, x1: x.bbox.x1, y1: x.bbox.y1 }); }
  return { words, base, text: data.text || '' };
}
function toBmp(g, W, H) {
  const row = (W * 3 + 3) & ~3, b = Buffer.alloc(54 + row * H); b.write('BM'); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(54, 10); b.writeUInt32LE(40, 14); b.writeInt32LE(W, 18); b.writeInt32LE(H, 22); b.writeUInt16LE(1, 26); b.writeUInt16LE(24, 28); b.writeUInt32LE(row * H, 34);
  for (let y = 0; y < H; y++) for (let x = 0, p = 54 + (H - 1 - y) * row; x < W; x++) { const q = g[y * W + x]; b[p++] = q; b[p++] = q; b[p++] = q; }
  return b;
}
function shrink(g, W, H, f) { const w = Math.floor(W / f), h = Math.floor(H / f), o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0, n = 0; for (let j = Math.floor(y * f); j < (y + 1) * f && j < H; j++) for (let i = Math.floor(x * f); i < (x + 1) * f && i < W; i++) { t += g[j * W + i]; n++; } o[y * w + x] = t / n; } return { g: o, w, h }; }
// Boxes with no readable labels: remove the long lines, read the words, and keep the box edges as dividers.
function withoutLines(gray, W, H) {
  const g = Uint8Array.from(gray), D = i => gray[i] < 150, wipe = [], minH = Math.round(W * .13), minV = Math.round(Math.min(W * .1, H * .35)), v = new Uint16Array(W), hz = new Uint8Array(H + 1);
  for (let y = 0; y < H; y++) { let s = -1; for (let x = 0; x <= W; x++) { const d = x < W && D(y * W + x); if (d && s < 0) s = x; if (!d && s >= 0) { if (x - s >= minH) { wipe.push([s, y, x, y + 1]); hz[y] = 1; } s = -1; } } }
  const ends = y => { if (y < 6 || y > H - 7) return true; for (let k = -5; k <= 5; k++) if (hz[y + k]) return true; return false; }; // a box line ends at the picture edge or at another line; a letter stem does not
  for (let x = 0; x < W; x++) { let s = -1; for (let y = 0; y <= H; y++) { const d = y < H && D(y * W + x); if (d && s < 0) s = y; if (!d && s >= 0) { if (y - s >= minV && ends(s) && ends(y - 1)) { wipe.push([x, s, x + 1, y]); v[x] = 1; } s = -1; } } }
  for (const [a, b, c, d] of wipe) for (let y = Math.max(0, b - 2); y < Math.min(H, d + 2); y++) for (let x = Math.max(0, a - 2); x < Math.min(W, c + 2); x++) g[y * W + x] = 255;
  const edges = []; for (let x = 0; x < W; x++) if (v[x] && (!edges.length || x - edges.at(-1) > W * .02)) edges.push(x);
  const P = 30, w = W + 2 * P, h = H + 2 * P, o = new Uint8Array(w * h).fill(255); for (let y = 0; y < H; y++) o.set(g.subarray(y * W, (y + 1) * W), (y + P) * w + P);
  return { bmp: toBmp(o, w, h), edges: edges.map(e => e + P), w };
}
// Follow the printed lines around a labeled box. gray: one byte per pixel, dark ink on a light background.
function cellUnder(label, gray, W, H) {
  const dark = (x, y) => x >= 0 && y >= 0 && x < W && y < H && gray[y * W + x] < 140, near = (x, y, v) => v ? dark(x, y) || dark(x - 1, y) || dark(x + 1, y) || dark(x - 2, y) || dark(x + 2, y) : dark(x, y) || dark(x, y - 1) || dark(x, y + 1) || dark(x, y - 2) || dark(x, y + 2);
  const x0 = Math.round(label.x0), span = Math.round(Math.max(label.x1 - label.x0, label.h * 4)), hline = y => { let n = 0; for (let x = x0; x < x0 + span; x++) if (near(x, y)) n++; return n > span * .93; };
  let y = Math.round(label.y1), top = -1, bot = -1; const lim = Math.min(H - 3, y + label.h * 14);
  for (; y < label.y1 + label.h * 3; y++) if (hline(y)) { top = y; break; } if (top < 0) return null; while (hline(y) && y < lim) y++; const inT = y; for (y += Math.round(label.h); y < lim; y++) if (hline(y)) { bot = y; break; } if (bot < 0) return null;
  const vline = x => { let n = 0; for (let k = inT; k < bot; k++) if (near(x, k, 1)) n++; return n > (bot - inT) * .93; };
  let l = -1, r = -1; for (let x = x0 + 2; x > x0 - label.h * 5 && x > 0; x--) if (vline(x)) { l = x; break; } for (let x = x0 + Math.round(label.h); x < W - 2; x++) if (vline(x)) { r = x; break; }
  return l < 0 || r < 0 ? null : { x0: l, y0: inT, x1: r, y1: bot };
}
// In a small picture the tiny labels over the name boxes can't be read, but the boxes can still be seen.
function nameBoxes(gray, W, H, dark = 165) {
  if (H / W < .55 || H / W > .78) return []; const D = (x, y) => gray[y * W + x] < dark, lines = [];
  for (let y = Math.round(H * .04); y < H * .42; y++) { let s = -1, gap = 0, end = 0; for (let x = 0; x <= W; x++) { const d = x < W && D(x, y); if (d) { if (s < 0) s = x; end = x; gap = 0; } else if (s >= 0 && (++gap > W * .004 || x === W)) { if (end - s > W * .16) lines.push({ y, a: s, b: end }); s = -1; gap = 0; } } }
  const rows = []; for (const l of lines) { const r = rows.find(r => l.y - r.y1 <= 2 && Math.abs(l.a - r.a) < W * .02); if (r) { r.y1 = l.y; r.a = Math.min(r.a, l.a); r.b = Math.max(r.b, l.b); } else rows.push({ y0: l.y, y1: l.y, a: l.a, b: l.b }); }
  for (const t of rows) for (const b of rows) { const h = b.y0 - t.y1; if (h < W * .05 || h > W * .17 || Math.abs(t.a - b.a) > W * .02 || t.a > W * .16) continue; const right = Math.min(t.b, b.b), v = []; for (let x = Math.round(t.a); x <= right + W * .01 && x < W; x++) { let n = 0; for (let y = t.y1; y <= b.y0; y++) if (D(x, y) || D(Math.min(W - 1, x + 1), y)) n++; if (n > (h + 1) * .93 && (!v.length || x - v.at(-1).b > W * .01)) v.push({ a: x, b: x }); else if (n > (h + 1) * .93) v.at(-1).b = x; }
    const cells = v.slice(0, -1).map((e, i) => ({ x0: e.b + 1, x1: v[i + 1].a - 1, y0: t.y1 + 1, y1: b.y0 - 1 })).filter(c => c.x1 - c.x0 > W * .05); if (cells.length && cells.length < 5) return cells; }
  return dark < 200 ? nameBoxes(gray, W, H, 218) : []; // thin lines turn pale gray in a small picture
}
const api = {
  // pick a language for every name part, then work out how it sounds
  async guess(a) { return guessAll(a); },
  async sound({ word, lang }) { return { ...say(word, lang), lang, given: N.GIVEN.has(N.plain(word)) }; },
  async split({ name }) { const words = N.splitName(name); return { words, roles: N.guessRoles(words) }; },
  async like({ ipa, lang = 'fr' }) { if (lang === 'fr') { const c = N.cleanIpa(ipa); return { ipa: c, like: N.soundsLike(c) }; } const c = ipa.replace(/[/[\]\s]/g, '').replace(/g/g, 'ɡ').normalize('NFC'); return { ipa: c, like: soundsLike(tokens(c, lang), lang) }; },
  async speak({ items, slow }) { return speak(items, slow); },
  // four small copies are read to find which way is up
  async orient({ thumbs }) { const s = [], sk = []; for (const t of thumbs) { const { words, base } = await ocrWords(t); s.push(words.reduce((a, x) => a + (x.conf > 55 ? letters(x.text) * x.conf : 0), 0)); sk.push(base); }
    const best = s.indexOf(Math.max(...s)); return { turn: best, skew: median(sk[best]) }; },
  // HEIC and TIFF pictures, which the window cannot open by itself
  async decode({ bytes, kind }) { const { h, U } = require('./lib/decoders.cjs');
    if (kind === 'heic') { const r = await h({ buffer: Buffer.from(bytes) }); return [{ w: r.width, h: r.height, rgba: new Uint8Array(r.data) }]; }
    const b = Uint8Array.from(bytes).buffer, f = U.decode(b), out = []; for (const i of f.slice(0, 60)) { U.decodeImage(b, i); if (i.width > 200) out.push({ w: i.width, h: i.height, rgba: new Uint8Array(U.toRGBA8(i)) }); } if (!out.length) throw new Error('That TIFF has no picture in it.'); return out; },
  // text: words taken straight from a PDF, so nothing has to be read from the picture
  async read({ image, side, sideInv, gray, W, H, small, text }) {
    if (text) { const segs = segments(text.words), boxed = []; for (const l of findLabels(segs)) { const c = cellUnder(l, gray, W, H); if (!c) continue; const w = text.words.filter(w => { const x = (w.x0 + w.x1) / 2, y = (w.y0 + w.y1) / 2; return x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1; }).sort((a, b) => Math.abs(a.y0 - b.y0) > (a.y1 - a.y0) * .6 ? a.y0 - b.y0 : a.x0 - b.x0); boxed.push({ kind: l.kind, text: w.map(w => w.text).join(' '), box: { x: c.x0 / W, y: c.y0 / H, w: (c.x1 - c.x0) / W, h: (c.y1 - c.y0) / H } }); }
      return finish({ ...parseCard(segs, { boxed, W, side: text.side }), skew: 0, marks: [] }, W, H); }
    const { words, base } = await ocrWords(image); let segs = segments(words), labels = findLabels(segs), boxed = [];
    for (const l of labels) { const c = cellUnder(l, gray, W, H); if (!c) continue; const m = Math.max(4, Math.round((c.y1 - c.y0) * .05)), rect = { left: Math.round(c.x0 + m), top: Math.round(c.y0 + m), width: Math.round(c.x1 - c.x0 - 2 * m), height: Math.round(c.y1 - c.y0 - 2 * m) };
      if (rect.width < 20 || rect.height < 12) continue; const r = await ocrWords(image, '6', rect); boxed.push({ kind: l.kind, text: tidy(r.words.filter(w => w.conf > 25).map(w => w.text).join(' ')), box: { x: c.x0 / W, y: c.y0 / H, w: (c.x1 - c.x0) / W, h: (c.y1 - c.y0) / H } }); }
    let drawn = false; if (!boxed.length && !small) { const nb = nameBoxes(gray, W, H), n = nb.length, got = []; for (const c of nb) { const m = Math.max(3, Math.round((c.y1 - c.y0) * .06)), r = await ocrWords(image, '6', { left: c.x0 + m, top: c.y0 + m, width: c.x1 - c.x0 - 2 * m, height: c.y1 - c.y0 - 2 * m }); got.push({ box: { x: c.x0 / W, y: c.y0 / H, w: (c.x1 - c.x0) / W, h: (c.y1 - c.y0) / H }, text: tidy(r.words.filter(w => w.conf > 20 && /\p{L}/u.test(w.text)).map(w => w.text.replace(/[|[\]{}_=]/g, '')).join(' ')) }); }
      if (n && got.filter(g => letters(g.text)).length) { const suf = /^(jr|sr|junior|senior|fils|p[eè]re|i{2,3}|iv)\.?$/i, kinds = n === 1 ? ['name'] : n === 2 ? ['given', 'surname'] : n === 3 ? (suf.test(got[2].text) ? ['given', 'surname', 'suffix'] : ['title', 'given', 'surname']) : ['title', 'given', 'surname', 'suffix']; boxed = got.map((g, i) => ({ kind: kinds[i], ...g })).filter(g => g.text); drawn = true; } }
    const isCard = drawn || labels.length || segs.some(s => /expires/i.test(s.text)), join = r => r.words.map(w => w.text).join(' ');
    // the card format is fixed, so its left column and dark sidebar can be read as regions of their own
    let sideText = ''; if (side && isCard) { sideText = join(await ocrWords(side)); if (sideInv) sideText += ' ' + join(await ocrWords(sideInv, '11', { left: Math.round(H * .33), top: Math.round(W * .02), width: Math.round(H * .62), height: Math.round(W * .075) })); }
    let r = parseCard(segs, { boxed, W, side: sideText });
    if (isCard && !small) { const qr = w => { const x = (w.x0 + w.x1) / 2 / W, y = (w.y0 + w.y1) / 2 / H; return x > .848 && y > .355 && y < .62 || (r.details.hasNumber || r.details.ordinances.length) && w.y1 - w.y0 > W * .08; }; if (words.some(qr)) { words.splice(0, words.length, ...words.filter(w => !qr(w))); segs = segments(words); r = parseCard(segs, { boxed, W, side: sideText }); } } // stray letters read out of the QR code or the parents bracket
    // each printed area of the card, read by itself so neighbors cannot run together
    if (isCard && !small) { const area = async (x0, y0, x1, y1, psm) => { const a = { left: Math.round(W * x0), top: Math.round(H * y0), width: Math.round(W * (x1 - x0)), height: Math.round(H * (y1 - y0)) }, o = (await ocrWords(image, psm, a)).words; return { o, swap: () => segments([...words.filter(w => { const x = (w.x0 + w.x1) / 2, y = (w.y0 + w.y1) / 2; return x < a.left || x > a.left + a.width || y < a.top || y > a.top + a.height; }), ...o]) }; };
      const upd = (a, better) => { const s2 = a.swap(), z = parseCard(s2, { boxed, W, side: sideText }); if (better(z, r)) { segs = s2; r = z; words.splice(0, words.length, ...s2.flatMap(s => s.w)); } }, len = x => x.events.reduce((t, e) => t + (e.date ? 8 : 0) + letters(e.place), 0) + (x.people[0]?.id ? 20 : 0) + (x.details.number ? 20 : 0) + (x.reserver ? 10 : 0);
      if (boxed.length) { upd(await area(.455, .375, .845, .68, '4'), (z, q) => len(z) > len(q)); upd(await area(.613, .085, .985, .33, '6'), (z, q) => letters(z.details.parents.join('')) > letters(q.details.parents.join('')) && z.people.length); }
      if (!r.details.expires) for (const psm of ['6', '11', '7']) { upd(await area(.52, .008, .985, .09, psm), z => z.details.expires); if (r.details.expires) break; }
      if (!boxed.length && !r.details.ordinances.length) upd(await area(.135, .82, .45, .985, '6'), z => z.details.ordinances.length); }
    const score = d => d.ordinances.length + 10 * d.ordinances.filter(o => o.date).length;
    if (isCard && !small && (labels.length || r.details.ordinances.length)) { const a = { left: Math.round(W * .125), top: Math.round(H * .34), width: Math.round(W * .33), height: Math.round(H * .6) }, o = await ocrWords(image, '4', a);
      const keep = words.filter(w => { const x = (w.x0 + w.x1) / 2, y = (w.y0 + w.y1) / 2; return x < a.left || x > a.left + a.width || y < a.top || y > a.top + a.height; }), s2 = segments([...keep, ...o.words]), z = parseCard(s2, { boxed, W, side: sideText }); if (score(z.details) > score(r.details) && z.people.length >= r.people.length) { segs = s2; r = z; } }
    if (labels.length && r.details.ordinances.length) for (const t of boxed.length ? ORDINANCES.slice(0, 5) : []) if (!r.details.ordinances.some(o => o.type === t)) r.details.ordinances.push({ type: t, date: '', temple: '' });
    r.details.ordinances.sort((x, y) => ORDINANCES.indexOf(x.type) - ORDINANCES.indexOf(y.type));
    if (isCard && !small) for (const o of r.details.ordinances) if (!o.date) { // look again right under each ordinance label
      const key = o.type.toLowerCase().replace(/\s/g, ''), l = segs.find(s => s.x0 < W * .3 && s.text.toLowerCase().replace(/[^a-z]/g, '').startsWith(key)); if (!l) continue; const rect = { left: Math.max(0, Math.round(l.x0 - W * .004)), top: Math.round(l.y1 + H * .008), width: Math.round(W * .3), height: Math.round(H * .062) }; if (rect.top + rect.height > H) continue;
      const t = (await ocrWords(image, '7', rect)).words.map(w => w.text).join(' '), m = t.match(/(\d{1,2})\s*([A-Z][a-zé]{2,9})\s*(20\d{2}|1[89]\d{2})\s*([A-Z]{3,6})?/); if (m) { o.date = `${m[1]} ${m[2]} ${m[3]}`; o.temple = m[4] || ''; } }
    const wholeish = H / W > .55 && H / W < .78 && (drawn || !!r.details.hasNumber || r.details.ordinances.length > 1 || segs.some(s => /view completed|check the box|familysearch/i.test(s.text)));
    // a close-up of just the names: the letters are huge, so read a smaller copy
    if (!small && !wholeish && !r.people.some(p => p.id) && !r.details.expires) { const q = shrink(gray, W, H, W / 800), z = await api.read({ image: toBmp(q.g, q.w, q.h), gray: q.g, W: q.w, H: q.h, small: true }), n = x => x.people.reduce((a, p) => a + letters(p.name), 0); if (n(z) >= n(r)) return { ...z, whole: false }; }
    if (!wholeish && (!r.people.length || !r.people.some(p => p.id || p.cells))) { const { bmp, edges: ed, w: pw } = withoutLines(gray, W, H), o = await ocrWords(bmp, '11'), S2 = segments(o.words), big = Math.max(0, ...o.words.filter(w => w.conf > 40 && letters(w.text) && /^\p{L}/u.test(w.text)).map(w => w.y1 - w.y0));
      const nm = o.words.filter(w => w.conf > 25 && w.y1 - w.y0 > big * .55 && /\p{L}/u.test(w.text)).sort((a, b) => a.x0 - b.x0), row = nm.length ? nm.filter(w => Math.abs((w.y0 + w.y1) / 2 - (nm[0].y0 + nm[0].y1) / 2) < big * .8) : [], edges = [0, ...ed, pw].filter((e, i, a) => !i || e - a[i - 1] > pw * .05), rooms = edges.slice(0, -1).map((e, i) => row.filter(w => (w.x0 + w.x1) / 2 > e && (w.x0 + w.x1) / 2 < edges[i + 1])).filter(q => q.length);
      const L2 = findLabels(S2); if (rooms.length === 2 || L2.length && rooms.length === L2.length && rooms.length > 1) { const kinds = L2.length === rooms.length ? L2.map(l => l.kind) : ['given', 'surname']; r = parseCard(S2, { W, side: '', boxed: rooms.map((q, i) => ({ kind: kinds[i], text: tidy(q.map(w => w.text).join(' ')), box: { x: 0, y: 0, w: 1, h: 1 } })) }); r.whole = false; }
      else { const z = parseCard(S2, { W }); if (z.people.length && (!r.people.length || z.people[0].name.length > r.people[0].name.length)) r = z; } }
    if (!small && wholeish && (drawn || !r.people.some(p => p.id))) await faint(r, image, gray, drawn ? boxed : null, W, H);
    if (!small && boxed.length) try { await reread(r, image, W, H); } catch { }
    return finish({ ...r, skew: median(base), marks: findMarks(segs, W, H) }, W, H);
  }
};
// A small or blurry whole card: read each block of print by itself and keep only what looks right.
async function faint(r, image, gray, boxes, W, H) {
  const lines = async (x0, y0, x1, y1, min = 30, psm = '6') => { const a = { left: Math.max(0, Math.round(W * x0)), top: Math.max(0, Math.round(H * y0)), width: 0, height: 0 }; a.width = Math.min(W - a.left, Math.round(W * (x1 - x0))); a.height = Math.min(H - a.top, Math.round(H * (y1 - y0))); return segments((await ocrWords(image, psm, a)).words.filter(w => w.conf > min)); }, D = r.details;
  if (boxes) { // the parents sit to the right of a bracket; copy that block onto clean white without the bracket
    const b = boxes.at(-1).box, bw = Math.round(b.h * H), right = Math.round((b.x + b.w) * W), top = Math.max(0, Math.round(b.y * H - bw * .3)), bot = Math.min(H, Math.round(b.y * H + bw * 1.78)); let bar = right + Math.round(W * .02), most = 0;
    for (let x = right + Math.round(W * .008); x < right + W * .06 && x < W; x++) { let n = 0; for (let y = top; y < bot; y++) if (gray[y * W + x] < 190) n++; if (n >= most && n > bw * .4) { most = n; bar = x; } }
    const x0 = bar + 5, x1 = Math.round(W * .982), pad = 40, w = x1 - x0 + 2 * pad, h = bot - top + 2 * pad, o = new Uint8Array(w * h).fill(255); for (let y = top; y < bot; y++) for (let x = x0; x < x1; x++) o[(y - top + pad) * w + x - x0 + pad] = gray[y * W + x];
    // wipe the bracket's two short arms: thin marks joined to the left edge
    for (let y = pad; y < h - pad; y++) { let x = pad, n = 0; while (x < w && o[y * w + x] < 215) { x++; n++; } if (n > 6 && n < W * .03) { let up = 0, dn = 0; const m = x - 3; while (up < 12 && o[(y - up) * w + pad + 3] < 215) up++; while (dn < 12 && o[(y + dn) * w + pad + 3] < 215) dn++; if (up + dn < W * .008) for (let k = pad; k < x; k++) o[y * w + k] = 255; } }
    for (let i = 0; i < o.length; i++) o[i] = Math.max(0, Math.min(255, (o[i] - 60) * 1.9)); // enlarged print is soft, so firm it up
    const L = segments((await ocrWords(toBmp(o, w, h), '6')).words.filter(q => q.conf > 25)).filter(l => letters(l.text) && l.h > bw * .13 && !/expires|check|duplicate/i.test(l.text)).sort((p, q) => p.y0 - q.y0), mid = pad + b.y * H - top + bw / 2, P = [[], []]; for (const l of L) P[(l.y0 + l.y1) / 2 < mid ? 0 : 1].push(l.text.replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, '')); D.parents = P.map(p => tidy(p.join(' '))).filter(t => letters(t) > 3).map(t => { const own = (boxes.find(q => q.kind === 'surname')?.text || '').trim(), w = t.split(' '), k = w.length - 1, a = N.plain(own), b = N.plain(w[k]); if (a.length > 4 && a !== b && Math.abs(a.length - b.length) < 2 && (a.endsWith(b) || a.startsWith(b) || a.length === b.length && [...a].filter((c, i) => c !== b[i]).length === 1)) w[k] = own; return w.join(' '); }).map(t => t.replace(/^\p{Ll}/u, c => c.toUpperCase())); }
  if (boxes) r.events = r.events.filter(e => e.sure);
  const blk = boxes ? await lines(.46, boxes[0].box.y + boxes[0].box.h * 1.6, .84, .78) : await lines(.46, .46, .86, .78), txt = blk.sort((a, b) => a.y0 - b.y0).map(l => l.text), sure = blk.map(l => l.conf > 68), fix = s => s.toUpperCase().replace(/\s/g, '');
  if (boxes) { for (const t of txt) { const m = fix(t).match(/([A-Z0-9]{4})[-–—]([A-Z0-9]{3,4})(?![\d-])/); if (m && /\d/.test(m[0]) && /[A-Z]/.test(m[0])) { r.people[0].id = `${m[1]}-${m[2]}`; break; } } const i = txt.findIndex(t => /^(birth|death|baptism|burial|marriage|christening)\b/i.test(t)); if (i >= 0 && !r.events.length) { const type = { christening: 'Baptism' }[txt[i].match(/^\w+/)[0].toLowerCase()] || txt[i].match(/^\w+/)[0].replace(/^./, c => c.toUpperCase()), date = txt[i].replace(/^\w+\W*/, '').trim(), pl = []; for (const [j, t] of txt.slice(i + 1).entries()) { if (!sure[i + 1 + j]) { pl.length = 0; break; } if (/\d{3,}/.test(t) || !/[,\p{Ll}]/u.test(t) || pl.length > 2 || pl.length && !/[,-]$/.test(pl.at(-1)) && !/,/.test(t)) break; pl.push(t); } const y = +(date.match(/\b1\d{3}|20\d{2}\b/)?.[0] || 0) || null; if (y || pl.length) r.events.push({ type, who: 0, date, year: y, place: pl.join(' ').replace(/- (?=\p{Lu})/gu, '-') }); } }
  else for (const [k, l] of (await lines(.12, .1, .75, .45)).entries()) { const m = fix(l.text).match(/^([A-Z0-9]{4})[-–—]([A-Z0-9]{3,4})$/); if (m) { const p = r.people.find(p => !p.id); if (p) p.id = m[0].replace(/[–—]/, '-'); } }
  if (r.people.length > 1) r.people = r.people.filter((p, i, a) => a.length === 1 || p.id || /\p{Lu}\p{L}{2,}.*\p{L}{3,}/u.test(p.name));
  const half = blk.findIndex(l => /^\d[-–.]?\d{4}[-–.]/.test(l.text.replace(/\s/g, ''))); if (!D.number && half >= 0 && txt[half].replace(/\D/g, '').length < 17) for (const s of [1, 2, 3]) { const l = blk[half], u = l.y1 - l.y0, X0 = Math.max(0, Math.round(l.x0 - u * .6)), X1 = Math.min(W, Math.round(W * .84)), Y0 = Math.max(0, Math.round(l.y0 - u * .5)), Y1 = Math.min(H, Math.round(l.y1 + u * .5)), w = X1 - X0, h = Y1 - Y0, o = new Uint8Array(w * h); for (let y = 0; y < h; y++) o.set(gray.subarray((y + Y0) * W + X0, (y + Y0) * W + X1), y * w); const z = shrink(o, w, h, s), t = (await ocrWords(toBmp(z.g, z.w, z.h), '7')).words.map(q => q.text).join('').replace(/\s/g, ''); if (t.replace(/\D/g, '').length === 17) { txt[half] = t; break; } } // a gap split the number
  if (!D.number) { const num = t => { const m = t.replace(/\s/g, '').match(/^\D?(\d)([-–.:]?)(\d{4})([-–.:]?)(\d{4})([-–.:]?)(\d{4})([-–.:]?)(\d{4})\D?$/); return m && [2, 4, 6, 8].filter(i => m[i]).length > 1 ? [1, 3, 5, 7, 9].map(i => m[i]).join('-') : null; }, at = txt.findIndex(num), t = at >= 0 ? num(txt[at]) : null; if (t) { D.number = t; D.hasNumber = true; const i = at; if (i > 0 && !r.reserver && /^\p{Lu}[\p{L}.]+( \p{Lu}[\p{L}.]*)+$/u.test(txt[i - 1])) r.reserver = txt[i - 1]; } }
}
function finish(r, W, H) {
    for (const p of r.people) { if (p.cells) { p.words = []; p.roles = []; for (const c of p.cells) for (const w of N.splitName(c.text)) { p.words.push(w); p.roles.push(c.kind === 'surname' ? 'surname' : c.kind === 'given' || c.kind === 'name' ? 'given' : 'other'); if (p.cells.some(c => c.kind === 'name')) p.roles = N.guessRoles(p.words); } p.cells = p.cells.map(({ kind, text, box }) => ({ kind, text, box, n: N.splitName(text).length })); } delete p.box; if (p.at) p.at = { x: p.at.x / W, y: p.at.y / H, w: p.at.w / W, h: p.at.h / H }; }
    return r;
}
let q = Promise.resolve();
parentPort.on('message', ({ n, fn, arg }) => { q = q.then(async () => { try { parentPort.postMessage({ n, ok: await api[fn](arg) }); } catch (e) { parentPort.postMessage({ n, err: String(e?.message || e) }); } }); });
