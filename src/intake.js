// Turns whatever the person adds (PDF, Word, Google Doc, pictures) into single cards.
import { unzipSync, strFromU8 } from './lib/unzip.js'; import { CARD, readQr, trimBox, grayOf } from './reprint.js'; import { segments } from './card.mjs';
const A = window.app, ext = f => (f.name || '').toLowerCase().split('.').pop(), W0 = 2200;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const cut = (s, x, y, w, h, k = 1) => { const c = canvas(w * k, h * k), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(s, x, y, w, h, 0, 0, c.width, c.height); return c; };
const toBlob = c => new Promise(r => c.toBlob(r, 'image/png'));
export const ACCEPT = '.pdf,.docx,.gdoc,.jpg,.jpeg,.jfif,.png,.webp,.bmp,.heic,.heif,.tif,.tiff,.gif,.avif,application/pdf,image/*';
async function decode(bytes, kind) { // formats the browser engine cannot open by itself
  const pages = await A.engine('decode', { bytes, kind }); return pages.map(p => { const c = canvas(p.w, p.h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.rgba), p.w, p.h), 0, 0); return c; });
}
async function pictures(file) {
  const e = ext(file), t = file.type || ''; if (/hei[cf]/.test(e + t)) return decode(new Uint8Array(await file.arrayBuffer()), 'heic'); if (/tif/.test(e + t)) return decode(new Uint8Array(await file.arrayBuffer()), 'tiff');
  try { return [await createImageBitmap(file)]; } catch { throw new Error('That file isn’t a picture this program can open.'); }
}
// Find each card on a picture by its QR code, since a sheet or a document can hold several.
function splitPicture(src) {
  const W = src.width, H = src.height, found = [], add = (q, k, ox, oy) => { const [a, b, , d] = q.at.map(p => ({ x: ox + p.x * k.w, y: oy + p.y * k.h })), ex = { x: (b.x - a.x) / .1033, y: (b.y - a.y) / .1033 }, ey = { x: (d.x - a.x) / .1582, y: (d.y - a.y) / .1582 }, o = { x: a.x - .858 * ex.x - .4 * ey.x, y: a.y - .858 * ex.y - .4 * ey.y }; if (found.some(f => f.text === q.text || Math.hypot(f.a.x - a.x, f.a.y - a.y) < Math.hypot(ex.x, ex.y) * .1)) return false; found.push({ text: q.text, a, ex, ey, o }); return true; };
  const look = (x, y, w, h, max) => { const k = Math.min(1, max / Math.max(w, h)), c = cut(src, x, y, w, h, k), g = c.getContext('2d'); for (let n = 0; n < 14; n++) { const q = readQr(c); if (!q) break; const p = q.at.map(p => [p.x * c.width, p.y * c.height]), xs = p.map(v => v[0]), ys = p.map(v => v[1]), m = 6; if (!add(q, { w, h }, x, y)) { if (n > 3) break; } g.fillStyle = '#fff'; g.fillRect(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) - Math.min(...xs) + 2 * m, Math.max(...ys) - Math.min(...ys) + 2 * m); } };
  look(0, 0, W, H, 2000); const tall = H / W > 1.15 && H / W < 1.6; const side = W / H > 1.2 && W / H < 1.46; if ((tall || side) && found.length < 3) for (let i = 0; i < 3; i++) tall ? look(0, H * i * .29, W, H * .42, 2000) : look(W * i * .29, 0, W * .42, H, 2000);
  if (found.length < 2) return null; const D = found[0].ey, L = Math.hypot(D.x, D.y), down = f => (f.o.x * D.x + f.o.y * D.y) / L, over = f => (f.o.x * D.y - f.o.y * D.x) / L; found.sort((a, b) => Math.abs(down(a) - down(b)) > L * .4 ? down(a) - down(b) : over(a) - over(b)); // reading order, whichever way the page is turned
  return found.map(f => { const P = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => [f.o.x + u * f.ex.x + v * f.ey.x, f.o.y + u * f.ex.y + v * f.ey.y]), xs = P.map(p => p[0]), ys = P.map(p => p[1]), m = Math.hypot(f.ex.x, f.ex.y) * .035, x0 = Math.max(0, Math.min(...xs) - m), y0 = Math.max(0, Math.min(...ys) - m), x1 = Math.min(W, Math.max(...xs) + m), y1 = Math.min(H, Math.max(...ys) + m), t = Math.atan2(f.ex.y, f.ex.x) * 180 / Math.PI; return { c: cut(src, x0, y0, x1 - x0, y1 - y0), turn: ((-Math.round(t / 90) % 4) + 4) % 4 }; });
}
async function fromPicture(src, label) { const many = splitPicture(src); if (many) return Promise.all(many.map(async (m, i) => ({ label: `${label}, card ${i + 1}`, blob: await toBlob(m.c), turn: m.turn, sheet: true }))); const c = src instanceof HTMLCanvasElement ? src : cut(src, 0, 0, src.width, src.height); return [{ label, blob: await toBlob(c) }]; }

/* ---------- PDF ---------- */
let pdfjs; async function getPdf() { if (!pdfjs) { pdfjs = await import('./lib/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('./lib/pdf.worker.min.mjs', import.meta.url).href; } return pdfjs; }
function pageWords(items, vp) { // text runs -> words, measured in inches from the top left of the page
  const words = [], side = []; for (const it of items) { if (!it.str || !it.str.trim()) continue; const [a, b, , , x, y] = it.transform, size = Math.hypot(a, b) / 72, X = x / 72, Y = (vp.height - y) / 72, w = it.width / 72; if (Math.abs(b) > Math.abs(a)) { side.push({ text: it.str, x: X, y: Y }); continue; }
    const n = it.str.length; let i = 0; for (const m of it.str.matchAll(/\S+/g)) { i = m.index; const d = /[gjpqyçQ,;]/.test(m[0]); words.push({ text: m[0], conf: 99, exact: true, x0: X + w * i / n, x1: X + w * (i + m[0].length) / n, y0: Y - size * .73, y1: Y + (d ? size * .2 : 0) }); } }
  return { words, side };
}
async function* fromPdf(file, say) {
  const lib = await getPdf(); let doc, job; try { job = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, useSystemFonts: true, verbosity: 0 }); doc = await job.promise; } catch (e) { throw new Error(/password/i.test(e?.name + e?.message) ? 'That PDF needs a password. Save a copy without one and try again.' : 'That PDF could not be opened.'); }
  for (let n = 1; n <= doc.numPages; n++) { say(`Opening page ${n} of ${doc.numPages}`); const page = await doc.getPage(n), v1 = page.getViewport({ scale: 1 }), { words, side } = pageWords((await page.getTextContent()).items, v1), segs = segments(words.map(w => ({ ...w, x0: w.x0 * 400, x1: w.x1 * 400, y0: w.y0 * 400, y1: w.y1 * 400 })));
    const marks = segs.filter(s => /^view completed ordinances in familysearch/i.test(s.text)).map(s => { const k = (s.x1 - s.x0) / 400 / (.3743 * CARD.w); let x = s.x0 / 400 - .4773 * CARD.w * k, y = (s.y0 + s.y1) / 800 - .808 * CARD.h * k, kk = k; if (Math.abs(k - 1) < .03) { kk = 1; const sx = CARD.left, i = Math.round((y - CARD.top) / CARD.h), sy = CARD.top + i * CARD.h; x = s.x0 / 400 - .4773 * CARD.w; y = (s.y0 + s.y1) / 800 - .808 * CARD.h; if (Math.abs(x - sx) < .06 && Math.abs(y - sy) < .08) { x = sx; y = sy; } } return { x, y, k: kk }; }).sort((a, b) => a.y - b.y || a.x - b.x);
    const dpi = marks.length ? Math.min(600, 540 / marks[0].k) : 300, vp = page.getViewport({ scale: dpi / 72 }), c = canvas(vp.width, vp.height); await page.render({ canvas: c, canvasContext: c.getContext('2d', { willReadFrequently: true }), viewport: vp }).promise;
    if (marks.length) { let i = 0; for (const m of marks) { i++; const w = CARD.w * m.k, h = CARD.h * m.k, q = W0 / w, inside = o => (o.x0 + o.x1) / 2 > m.x && (o.x0 + o.x1) / 2 < m.x + w && (o.y0 + o.y1) / 2 > m.y && (o.y0 + o.y1) / 2 < m.y + h;
      yield { label: doc.numPages > 1 ? `Page ${n}, card ${i}` : `Card ${i}`, blob: await toBlob(cut(c, m.x * dpi, m.y * dpi, w * dpi, h * dpi)), exact: true, words: words.filter(inside).map(o => ({ ...o, x0: (o.x0 - m.x) * q, x1: (o.x1 - m.x) * q, y0: (o.y0 - m.y) * q, y1: (o.y1 - m.y) * q })), side: side.filter(o => o.x > m.x - .02 && o.x < m.x + w * .14 && o.y > m.y && o.y < m.y + h).map(o => o.text).join(' ') }; } }
    else { const g = grayOf(cut(c, 0, 0, c.width, c.height, .2)); let ink = 0; for (const v of g) if (v < 170) ink++; if (ink / g.length > .002) for (const x of await fromPicture(c, doc.numPages > 1 ? `Page ${n}` : 'Card')) yield x; }
    c.width = 1; page.cleanup(); }
  job.destroy();
}
/* ---------- Word ---------- */
async function* fromWord(bytes, say) {
  let z; try { z = unzipSync(bytes); } catch { throw new Error('That Word file could not be opened. If it’s an older .doc file, save it as .docx first.'); } const doc = z['word/document.xml']; if (!doc) throw new Error('That isn’t a Word document.');
  const xml = s => new DOMParser().parseFromString(strFromU8(s), 'application/xml'), rels = Object.fromEntries([...xml(z['word/_rels/document.xml.rels'] || new Uint8Array()).getElementsByTagName('Relationship')].map(r => [r.getAttribute('Id'), r.getAttribute('Target')])), list = []; let skipped = 0;
  for (const b of [...xml(doc).getElementsByTagNameNS('*', 'blip'), ...xml(doc).getElementsByTagNameNS('*', 'imagedata')]) { const id = [...b.attributes].find(a => /:(embed|id)$/.test(a.name))?.value, t = rels[id]; if (!t) continue; const name = t.startsWith('/') ? t.slice(1) : 'word/' + t.replace(/^\.\//, ''), r = b.parentNode?.getElementsByTagNameNS('*', 'srcRect')[0], v = k => (+r?.getAttribute(k) || 0) / 1e5; if (z[name]) list.push({ name, r: { l: v('l'), t: v('t'), r: v('r'), b: v('b') } }); }
  let n = 0; for (const { name, r } of list) { n++; say(`Opening picture ${n} of ${list.length}`); const e = name.split('.').pop().toLowerCase(); let pics; try { pics = await pictures(new File([z[name]], name, { type: { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', tif: 'image/tiff', tiff: 'image/tiff', heic: 'image/heic' }[e] || '' })); } catch { skipped++; continue; }
    for (let p of pics) { if (r.l || r.t || r.r || r.b) p = cut(p, p.width * r.l, p.height * r.t, p.width * (1 - r.l - r.r), p.height * (1 - r.t - r.b)); if (p.width < 240 || p.height < 60) continue; yield* await fromPicture(p, list.length > 1 ? `Picture ${n}` : 'Picture'); } }
  if (skipped) say('', `${skipped} picture${skipped > 1 ? 's' : ''} in the document could not be opened.`);
}
export async function* cardsFrom(file, say = () => { }) {
  const e = ext(file), t = file.type || '';
  if (e === 'gdoc') { let j; try { j = JSON.parse(await file.text()); } catch { } const id = j?.doc_id || (j?.url || '').match(/\/d\/([\w-]+)/)?.[1] || (j?.resource_id || '').split(':')[1]; if (!id) throw new Error('That Google Docs shortcut could not be read. Paste the document’s link instead.'); return yield* fromLink('https://docs.google.com/document/d/' + id, say); }
  if (e === 'doc') throw new Error('That’s an older Word file. Save it as .docx first, then add it again.');
  if (e === 'pdf' || t === 'application/pdf') return yield* fromPdf(file, say); if (e === 'docx' || /wordprocessingml/.test(t)) return yield* fromWord(new Uint8Array(await file.arrayBuffer()), say);
  let n = 0; const pics = await pictures(file); for (const p of pics) { n++; yield* await fromPicture(p, pics.length > 1 ? `Page ${n}` : (file.name || 'Pasted picture').replace(/\.\w+$/, '')); }
}
export async function* fromLink(url, say = () => { }) { say('Getting the document from Google'); const r = await A.googleFile(url); if (r.kind === 'pdf') yield* fromPdf(new File([r.bytes], 'Google file.pdf', { type: 'application/pdf' }), say); else if (r.kind === 'docx') yield* fromWord(r.bytes, say); else yield* cardsFrom(new File([r.bytes], 'Google picture', { type: r.type }), say); }
