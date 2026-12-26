// The card log: Data/card-log.jsonl, one line of text per card. The newest line for an id wins; the file is tidied now and then.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const ORD = ['Baptism', 'Confirmation', 'Initiatory', 'Endowment', 'Sealing to Parents', 'Sealing to Spouse'];
module.exports = dir => {
  const file = path.join(dir, 'card-log.jsonl'); let map = null, lines = 0;
  const load = () => { if (map) return map; map = new Map(); let t = ''; try { t = fs.readFileSync(file, 'utf8'); } catch { } for (const l of t.split('\n')) { if (!l) continue; lines++; try { const e = JSON.parse(l); if (e.gone) map.delete(e.id); else map.set(e.id, e); } catch { } } return map; };
  const add = o => { fs.appendFileSync(file, JSON.stringify(o) + '\n'); lines++; if (lines > 200 && lines > load().size * 3) { fs.writeFileSync(file + '.tmp', [...map.values()].map(e => JSON.stringify(e)).join('\n') + '\n'); fs.renameSync(file + '.tmp', file); lines = map.size; } };
  // The same card picture, even if the file was renamed, resized or converted. Cards share one layout and look alike,
  // so the number, IDs and print date must agree too. With none of those readable, the pictures must match almost exactly.
  const apart = (a, b) => { if (!a || !b || a.length !== b.length) return 1; let n = 0; for (let i = 0; i < a.length; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { n += x & 1; x >>= 1; } } return n / (a.length * 4); };
  const key = e => [e.number || '', ...(e.ids || [])].filter(Boolean).join('|'), dig = s => String(s || '').replace(/\W+/g, ' ').trim().toLowerCase();
  const same = (x, e) => { const a = key(x), b = key(e), d = apart(x.fingerprint, e.fingerprint); if (a && b) return a === b && (!x.printed || !e.printed || dig(x.printed) === dig(e.printed)) && d < .2; return dig(x.title) === dig(e.title) && d < .012; };
  const api = {
    all: () => [...load().values()].sort((a, b) => (b.loaded || '').localeCompare(a.loaded || '')),
    put(e) { const m = load(), now = new Date().toISOString(); let old = e.id && m.get(e.id), dup = null;
      if (!old && e.fingerprint) for (const x of m.values()) if (x.fingerprint && same(x, e)) { dup = x; break; }
      if (dup) { const before = dup.loadedAgain?.at(-1)?.at || dup.loaded; dup.loadedAgain = [...(dup.loadedAgain || []), { at: now, file: e.file }].slice(-50); add(dup); return { id: dup.id, duplicate: { first: dup.loaded, last: before, file: dup.file, times: dup.loadedAgain.length + 1, title: dup.title } }; }
      const n = { ...(old || {}), ...e, id: old ? old.id : crypto.randomBytes(6).toString('hex'), loaded: old?.loaded || now, updated: now }; m.set(n.id, n); add(n); return { id: n.id }; },
    seen(id) { const e = load().get(id); if (e) { e.updated = new Date().toISOString(); add(e); } return true; },
    remove(id) { const m = load(); if (m.delete(id)) add({ id, gone: 1 }); return true; },
    csv() { const c = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, ev = (e, t, k) => (e.events || []).filter(x => x.type === t).map(x => x[k]).filter(Boolean).join('; '), T = ['Birth', 'Baptism', 'Marriage', 'Death', 'Burial', 'Residence'], or = (e, t, k) => (e.ordinances || []).find(o => o.type === t)?.[k] || '';
      const head = ['Name', 'Given names', 'Surnames', 'Languages', 'Phonetics', 'Sounds like', 'Person IDs', 'Card type', ...T.flatMap(t => [t + ' date', t + ' place']), 'Parent 1', 'Parent 2', 'Expires', 'Printed', 'Reserved by', 'Reservation number', ...ORD.flatMap(o => [o + ' date', o + ' temple']), 'QR code text', 'Whole card', 'File', 'Page or picture', 'First loaded', 'Loaded again', 'Last changed'];
      const rows = api.all().map(e => { const P = (e.people || []).flatMap(p => p.parts || []), pick = (r, k) => (e.people || []).map(p => (p.parts || []).filter(x => !r || (r === 'surname' ? x.role === 'surname' : x.role !== 'surname')).map(x => x[k]).join(' ')).filter(Boolean).join(' & '); return [e.title, pick('given', 'word'), pick('surname', 'word'), [...new Set(P.map(x => x.language))].filter(Boolean).join(', '), pick('', 'ipa'), pick('', 'like'), (e.ids || []).join('; '), e.type, ...T.flatMap(t => [ev(e, t, 'date'), ev(e, t, 'place')]), e.parents?.[0], e.parents?.[1], e.expires, e.printed, e.reserver, e.number, ...ORD.flatMap(o => [or(e, o, 'date'), or(e, o, 'temple')]), e.qr, e.whole ? 'Yes' : 'No', e.file, e.label, e.loaded, (e.loadedAgain || []).map(x => x.at).join('; '), e.updated]; });
      return '\ufeff' + [head, ...rows].map(r => r.map(c).join(',')).join('\r\n') + '\r\n'; }
  };
  return api;
};
