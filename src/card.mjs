// Turns the text found on a card into an editable draft. Everything here is shown to the user for checking.
const ID = /\b([A-Z0-9]{4})\s?[-–—]\s?([A-Z0-9]{3,4})\b/;
const LIFE = /^(birth|born|christening|death|died|burial|marriage|married|naissance|bapt[êe]me|d[ée]c[èe]s|mariage|s[ée]pulture|census|residence)\b\s*[:.;]?\s*/i;
const TYPE = [[/^(birth|born|naiss)/i, 'Birth'], [/^(christ|bapt)/i, 'Baptism'], [/^(death|died|d[ée]c)/i, 'Death'], [/^(burial|s[ée]p)/i, 'Burial'], [/^mar/i, 'Marriage'], [/^(census|resid)/i, 'Residence']];
export const ORDINANCES = ['Baptism', 'Confirmation', 'Initiatory', 'Endowment', 'Sealing to Parents', 'Sealing to Spouse'];
const MON = 'jan\\w*|feb\\w*|f[ée]v\\w*|mar\\w*|apr\\w*|avr\\w*|may|mai|june?|juin|jul\\w*|juil\\w*|aug\\w*|ao[ûu]t|sep\\w*|oct\\w*|nov\\w*|d[ée]c\\w*';
const DATE = new RegExp(`(?:(about|abt\\.?|circa|ca?\\.|before|bef\\.?|after|aft\\.?|from|between|environ|vers|avant|apr[èe]s|entre|de)\\s+)?(?:(\\d{1,2})(?:er)?\\s*)?(?:((?:${MON})(?:\\s+(?:to|and|à|et)\\s+(?:${MON}))?)\\.?\\s*)?(1[0-9]\\d{2}|20\\d{2})(?:\\s*(?:to|and|et|à|[-–])\\s*(?:\\d{1,2}\\s+)?(?:(?:${MON})\\.?\\s+)?(?:1[0-9]\\d{2}|20\\d{2}))?\\b`, 'i');
const SKIP = /^(printed|expires|couple|male|female|husband|wife|man|woman|proxy|family|ordinance|temple|assigned|sealing|endowment|initiatory|confirmation|baptism|page|for\b|given|sur-?names?|last name|title|prefix|suffix|view\b|check\b|recorded|completed)/i;
const nameish = s => { const w = s.replace(/[^\p{L}'’\-\s.]/gu, '').trim(), p = w.split(/\s+/); return w.length > 3 && /^\p{Lu}/u.test(w) && p.length >= 2 && p.length <= 8 && !/\d/.test(s) && p.some(x => x.length > 2); };
export const tidy = s => s.replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, '').replace(/\s+/g, ' ').trim();
const tidyPlace = s => tidy(s.split(',').map(x => x.trim()).filter(x => /\p{L}/u.test(x)).join(', '));
export function parsePlaceDate(s) {
  const m = s.match(DATE); let date = '', year = null, place = s;
  if (m) { date = m[0].replace(/(\d)(\p{L})/u, '$1 $2').replace(/(\p{L})(\d)/u, '$1 $2').trim(); year = +m[4]; place = s.slice(0, m.index) + s.slice(m.index + m[0].length); }
  return { date, year, place: tidyPlace(place.replace(/^[\s,;:.\-]+/, '')) };
}
// Break OCR output into runs of words that sit together, so columns are never mixed.
export function segments(words) {
  const out = [], W = words.filter(w => w.text.trim() && w.conf > 20 && (w.y1 - w.y0) / Math.max(1, (w.x1 - w.x0) / w.text.trim().length) < 5).sort((a, b) => a.x0 - b.x0);
  for (const w of W) { const h = w.y1 - w.y0, mid = (w.y0 + w.y1) / 2; let best = null;
    for (const s of out) { const sh = Math.max(s.h, h); if (!(w.exact && Math.abs(w.y0 - s.last.y0) > h * .06) && Math.abs((s.last.y0 + s.last.y1) / 2 - mid) < sh * .6 && w.x0 - s.x1 < sh * 1.5 && w.x0 - s.x1 > -sh * .4 && (!best || s.x1 > best.x1)) best = s; }
    if (best) { best.w.push(w); best.x1 = Math.max(best.x1, w.x1); best.y0 = Math.min(best.y0, w.y0); best.y1 = Math.max(best.y1, w.y1); best.h = Math.max(best.h, Math.min(h, best.h * 1.6)); best.last = w; } else out.push({ w: [w], x0: w.x0, x1: w.x1, y0: w.y0, y1: w.y1, h, last: w }); }
  return out.map(s => ({ w: s.w, text: s.w.map(w => w.text).join(' '), conf: s.w.reduce((a, w) => a + w.conf, 0) / s.w.length, x0: s.x0, x1: s.x1, y0: s.y0, y1: s.y1, h: s.y1 - s.y0 })).sort((a, b) => a.y0 - b.y0);
}
const BOX = [['title', /^(title|prefix)\b/i], ['given', /^g[il]ven\s*na?m|^first\s*name/i], ['name', /^(full\s*)?name\b/i], ['surname', /^sur-?\s*na?m|^(last|family)\s*name/i], ['suffix', /^suffix\b/i]];
// Printed words whose position never changes from card to card. Used to flatten a photo taken at an angle.
const MARKS = [['given', /^g[il]ven\s*na?m/i], ['expires', /^expires/i], ['baptism', /^baptism$/i], ['confirmation', /^confirmation$/i], ['initiatory', /^initiatory$/i], ['endowment', /^endowment$/i], ['sealing', /^sealing to parents/i], ['view', /^view completed ordinances in/i], ['check', /^check the box if you need/i], ['recorded', /^recorded/i], ['spouse', /^sealing to spouse/i], ['marriage', /^marriage\s*:?$/i], ['recorded2', /^is recorded/i]];
export function findMarks(S, W, H) { const o = []; for (const [k, re] of MARKS) { const s = S.find(s => re.test(s.text.trim())); if (!s) continue; const y = (s.y0 + s.y1) / 2 / H; if (k !== 'expires') o.push({ k, x: s.x0 / W, y }); else continue; if (k === 'view' && /search$/i.test(s.text.trim()) || k === 'check' && /it is$/i.test(s.text.trim())) o.push({ k: k + 'R', x: s.x1 / W, y }); } return o; }
export function findLabels(S) { const l = []; for (const s of S) { const k = BOX.find(b => b[1].test(s.text.replace(/^[^\p{L}]+/u, ''))); if (k && s.text.length < 24) l.push({ kind: k[0], ...s }); }
  const base = l.find(x => x.kind === 'surname') || l.find(x => x.kind === 'given') || l.find(x => x.kind === 'name'); return base ? l.filter(x => Math.abs(x.y0 - base.y0) < base.h * 1.5).sort((a, b) => a.x0 - b.x0) : []; }
// boxed: [{kind, text, box}] read from inside the labeled boxes, when the card has them
export function parseCard(S0, { boxed = [], W = 1, side = '' } = {}) {
  const S = S0.filter(l => l.conf > 30), used = new Set(), people = [], events = [], details = { expires: '', sex: '', printed: '', number: '', ordinances: [] }; let reserver = '';
  const below = (l, reach = 2.6) => S.filter(o => o !== l && o.y0 > l.y0 + l.h * .5 && o.y0 - l.y1 < (reach > 3 ? Math.max(l.h * reach, W * .042) : Math.max(l.h * reach, W * .02)) && Math.abs(o.x0 - l.x0) < W * .03).sort((a, b) => a.y0 - b.y0)[0];
  const idOf = l => { const m = l.text.replace(/\//g, '7').match(ID); return m && /[A-Z]/.test(m[0]) && (/\d/.test(m[0]) || !/[AEIOU]/.test(m[0])) && l.text.replace(/\s/g, '').length <= 11 ? `${m[1]}-${m[2]}` : ''; };
  for (const l of S0) { // number and reserver, printed date, expiration
    if (/^\W*\d{1,2}\W?-\W?\d{3,4}-[\w-]{6,}/.test(l.text.replace(/\s/g, ''))) { const up = S0.filter(o => o.y1 <= l.y0 + l.h * .5 && l.y0 - o.y1 < l.h * 2 && Math.abs(o.x0 - l.x0) < W * .03).sort((a, b) => b.y0 - a.y0)[0]; { const n = l.text.replace(/\s/g, '').match(/\d{1,2}(?:-\d{4}){3,4}/); details.number = n ? n[0] : ''; details.hasNumber = true; } used.add(l); if (up && nameish(up.text)) { reserver = tidy(up.text); used.add(up); } }
    const e = l.text.match(/expires?\s*[:.;]?\s*(.*)/i); if (e) { details.expires = parsePlaceDate(e[1]).date; used.add(l); }
  }
  const s = side.match(/(re)?printed\W*(\d{1,2}\s*\p{L}+\s*\d{4}(?:\s+\d{1,2}[:.]\d{2})?)/iu); if (s) details.printed = s[2].replace(/\s+/g, ' ') + (s[1] ? ' (reprint)' : '');
  details.sex = /female/i.test(side) ? 'Female' : /\bmale/i.test(side) ? 'Male' : /couple/i.test(side) ? 'Couple' : '';
  for (const name of ORDINANCES) { const key = name.toLowerCase().replace(/\s/g, ''), l = S.find(l => !used.has(l) && l.text.toLowerCase().replace(/[^a-z]/g, '').startsWith(key) && !/\d{4}/.test(l.text)); if (!l) continue; used.add(l);
    const b = below(l, 3.4), o = { type: name, date: '', temple: '' }; if (b && !ORDINANCES.some(n => b.text.toLowerCase().startsWith(n.toLowerCase().slice(0, 7)))) { const p = b.text.match(DATE); if (p) { o.date = parsePlaceDate(b.text).date; o.temple = (b.text.slice(p.index + p[0].length).match(/[A-Z]{3,6}/) || [''])[0]; used.add(b); } } details.ordinances.push(o); }
  const ids = S.filter(l => !used.has(l) && idOf(l));
  if (boxed.some(b => b.text)) {
    const get = k => boxed.filter(b => b.kind === k && b.text), all = [...get('title'), ...get('name'), ...get('given'), ...get('surname'), ...get('suffix')];
    people.push({ name: all.map(b => b.text).join(' '), id: ids[0] ? idOf(ids[0]) : '', cells: all }); ids.forEach(l => used.add(l));
  } else for (const l of ids) { // cards without boxes: the name is the line right above the ID
    const up = S.filter(o => !used.has(o) && o.y0 < l.y0 && l.y0 - o.y1 < l.h * 3 && nameish(o.text) && !SKIP.test(o.text)).sort((a, b) => b.y0 - a.y0)[0]; if (up) { people.push({ name: tidy(up.text), id: idOf(l), box: up }); used.add(up); used.add(l); } }
  const parents = []; if (people[0]?.cells) for (const l of S.filter(l => !used.has(l) && l.x0 > W * .58 && l.x0 < W * .7 && l.y0 < W * .215 && l.conf > 55 && l.h > W * .015 && !/expires|duplicate|^(suffix|title|prefix|(given|sur)\s*names?)$/i.test(l.text) && (l.text.trim().match(/\p{L}{2,}/gu) || []).length >= (l.conf > 80 && /\p{L}{4}/u.test(l.text) ? 1 : 2)).sort((a, b) => a.y0 - b.y0)) { used.add(l); const q = parents.at(-1), t = l.text.replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, ''); if (q && l.y0 - q.y1 < l.h * .28) { q.t += ' ' + t; q.y1 = l.y1; } else parents.push({ t, y0: l.y0, y1: l.y1 }); } while (parents.length > 2) { let k = 1; for (let i = 2; i < parents.length; i++) if (parents[i].y0 - parents[i - 1].y1 < parents[k].y0 - parents[k - 1].y1) k = i; const [q] = parents.splice(k, 1); parents[k - 1].t += ' ' + q.t; parents[k - 1].y1 = q.y1; } details.parents = parents.map(p => p.t);
  if (!people.length) { // a picture of just the names
    const c = S.filter(l => !used.has(l) && !SKIP.test(l.text) && !LIFE.test(l.text) && !/[,\d]/.test(l.text) && tidy(l.text).length > 2 && /^\p{Lu}/u.test(tidy(l.text))), big = Math.max(0, ...c.map(x => x.h));
    const top = c.filter(x => x.h >= big * .7), rows = []; for (const x of top) { const r = rows.find(r => Math.abs((r[0].y0 + r[0].y1) / 2 - (x.y0 + x.y1) / 2) < x.h * .6); r ? r.push(x) : rows.push([x]); }
    for (const r of rows.slice(0, 4)) { r.sort((a, b) => a.x0 - b.x0); const n = r.map(x => tidy(x.text)).join(' '); if (n.length > 2 && !SKIP.test(n)) { people.push({ name: n, id: '', box: r[0] }); r.forEach(x => used.add(x)); } }
    if (people.length > 1 && people.some(p => p.name.includes(' '))) people.splice(0, people.length, ...people.filter(p => p.name.includes(' ')));
  }
  for (const l of S) { if (used.has(l)) continue; const m = l.text.match(LIFE); if (!m) continue; used.add(l);
    const type = TYPE.find(t => t[0].test(m[1]))[1], e = parsePlaceDate(l.text.slice(m[0].length)), more = []; let cur = l;
    for (let n = 0; n < 4; n++) { const b = S.filter(o => !used.has(o) && o.y0 > cur.y0 + cur.h * .4 && o.y0 - cur.y1 < W * .019 && Math.abs(o.x0 - l.x0) < W * .03).sort((a, b) => a.y0 - b.y0)[0]; if (!b || LIFE.test(b.text) || idOf(b) || SKIP.test(b.text) || tidy(b.text) === reserver) break; more.push(b); used.add(b); cur = b; }
    if (more.length && !e.date) { const p = parsePlaceDate(more[0].text); if (p.date) { e.date = p.date; e.year = p.year; more.shift(); if (p.place) e.place = p.place; } }
    if (more.length) e.place = tidyPlace([e.place, more.map(b => b.text).join(' ').replace(/- (?=\p{Lu})/gu, '-')].filter(Boolean).join(', '));
    let who = -1; if (type !== 'Marriage') { if (people.length === 1) who = 0; else people.forEach((p, i) => { if (p.box && p.box.y0 < l.y0) who = i; }); } if (e.date || e.place) events.push({ type, who, ...e }); }
  const txt = S0.map(l => l.text).join(' ');
  // a whole card shows the name boxes, the expiration date, the ID, the ordinance list and the check box note
  const core = !!details.expires && !!details.hasNumber && /view completed|check the box|after it is/i.test(txt);
  const whole = (boxed.some(b => b.kind === 'surname') && boxed.some(b => b.kind === 'given') || boxed.some(b => b.kind === 'name')) && core && !!people[0]?.id && details.ordinances.length >= 4 || core && people.length > 1 && people.every(p => p.id) && (details.sex === 'Couple' || events.some(e => e.type === 'Marriage') || details.ordinances.some(o => /spouse/i.test(o.type)));
  for (const p of people) if (p.box) p.at = { x: p.box.x0, y: p.box.y0, w: p.box.x1 - p.box.x0, h: p.box.y1 - p.box.y0 };
  return { people, events, reserver, details, whole };
}
