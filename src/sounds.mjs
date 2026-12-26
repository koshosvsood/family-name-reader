// Languages: how each one's sounds are shown, spelled out for English readers, and handed to its voice.
export const LANGS = {
  fr: { name: 'French', voice: 'fr_FR-siwis-medium', like: 'Paris', wiki: 'fr', dic: 'French', iso: '250 056 756 442 492' },
  en_US: { name: 'English (American)', short: 'English', voice: 'en_US', like: 'American', wiki: 'en', dic: 'English', iso: '840 124' }, en_GB: { name: 'English (British)', short: 'English', voice: 'en_GB', like: 'British', wiki: 'en', dic: 'English', iso: '826 372 036 554 710' },
  de: { name: 'German', voice: 'de', like: 'standard German', wiki: 'de', dic: 'German|Low German|German Low German', iso: '276 040 756 438 442' }, nl: { name: 'Dutch', voice: 'nl', like: 'Dutch', wiki: 'nl', dic: 'Dutch|West Frisian|Afrikaans', iso: '528 056 740' },
  es: { name: 'Spanish (Spain)', short: 'Spanish', voice: 'es', like: 'Castilian', wiki: 'es', dic: 'Spanish|Catalan|Galician|Asturian|Basque', iso: '724' }, es_LA: { name: 'Spanish (Latin America)', short: 'Spanish', voice: 'es', like: 'Latin American', wiki: 'es', dic: 'Spanish', iso: '484 032 170 152 604 862 218 068 600 858 320 340 222 558 188 591 192 214 630' },
  it: { name: 'Italian', voice: 'it', like: 'standard Italian', wiki: 'it', dic: 'Italian|Sicilian|Venetan|Venetian|Neapolitan|Lombard|Piedmontese', iso: '380 674 756' }, pt: { name: 'Portuguese (Portugal)', short: 'Portuguese', voice: 'pt', like: 'European', wiki: 'pt', dic: 'Portuguese|Galician', iso: '620' }, pt_BR: { name: 'Portuguese (Brazil)', short: 'Portuguese', voice: 'pt_BR', like: 'Brazilian', wiki: 'pt', dic: 'Portuguese', iso: '076' },
  pl: { name: 'Polish', voice: 'pl', like: 'standard Polish', wiki: 'pl', dic: 'Polish|Silesian|Kashubian', iso: '616' }, cs: { name: 'Czech', voice: 'cs', like: 'standard Czech', wiki: 'cs', dic: 'Czech|Slovak', iso: '203 703' }, hu: { name: 'Hungarian', voice: 'hu', like: 'standard Hungarian', wiki: 'hu', dic: 'Hungarian', iso: '348' },
  cy: { name: 'Welsh', voice: 'cy', like: 'Welsh', wiki: 'cy', dic: 'Welsh', iso: '' }, sv: { name: 'Swedish', voice: 'sv', like: 'standard Swedish', wiki: 'sv', dic: 'Swedish', iso: '752' }, no: { name: 'Norwegian', voice: 'no', like: 'Eastern Norwegian', wiki: 'no', dic: 'Norwegian Bokmål|Norwegian Nynorsk|Norwegian', iso: '578' },
  da: { name: 'Danish', voice: 'da', like: 'Copenhagen', wiki: 'da', dic: 'Danish|Faroese', iso: '208' }, is: { name: 'Icelandic', voice: 'is', like: 'Icelandic', wiki: 'is', dic: 'Icelandic', iso: '352' }, fi: { name: 'Finnish', voice: 'fi', like: 'standard Finnish', wiki: 'fi', dic: 'Finnish', iso: '246' }, ru: { name: 'Russian', voice: 'ru', like: 'Moscow', wiki: 'ru', dic: 'Russian|Ukrainian|Belarusian', iso: '643 112 804' }
};
const VOW = 'aeiouyøœæɑɒɔəɛɜɪɨɵʉʊʌʏɐɯɤɘɚɝäɞɶᵻ', NON = '\u032f', SYL = '\u0329', base = t => t.normalize('NFD').replace(/^ˈ/, '')[0];
export const isV = t => { const s = t.normalize('NFD').replace(/^ˈ/, ''); return VOW.includes(s[0]) && !(s.includes(NON) && [...s].filter(c => VOW.includes(c)).length < 2) || s.includes(SYL); };
export function tokens(ipa, lang = '') { // a written IPA word -> sounds, with the stress mark carried by its vowel
  const s = [...ipa.normalize('NFD').replace(/[ˌ.\s/[\]]/g, '')], o = []; let st = false;
  for (let i = 0; i < s.length;) { if (s[i] === 'ˈ' || s[i] === "'") { st = true; i++; continue; } let c = s[i++]; while (i < s.length && (/\p{M}/u.test(s[i]) || 'ːˑʰʲʷˀˤ'.includes(s[i]))) { c += s[i++]; if ('\u0361\u035c'.includes(c.at(-1)) && i < s.length) c += s[i++]; } c = c.normalize('NFC'); if (st && isV(c)) { c = 'ˈ' + c; st = false; } o.push(c); }
  // rejoin sounds that are written with two letters
  const j = []; for (const x of o) { const p = j.at(-1), k = p === undefined ? '' : p + x.replace(/ː$/, ''); if (/^(tʃ|dʒ|tʂ|dʐ|tɕ|dʑ|pf)ʲ?$/.test(k) || /^(ts|dz)ʲ?$/.test(k) && !/^(en|es|no|sv|da|is|fi)/.test(lang)) j[j.length - 1] = p + '\u0361' + x; else j.push(x); } return j;
}
// Two-letter vowels that act as one, by language, so they stay in one syllable.
const DIP = { en_US: 'aɪ eɪ ɔɪ oʊ aʊ', en_GB: 'aɪ eɪ ɔɪ əʊ aʊ ɪə eə ʊə', de: 'aɪ aʊ ɔʏ ɔɪ', nl: 'ɛi œy ʌu ɔu ɑu ei', it: 'ai ei au ɔi oi', es: 'ai ei oi au eu ou', pt: 'aj ej oj', cy: 'ai ei ɔi au ɛu ɪu ʊi əɨ aɨ ɑɨ aʊ əu ɔɨ uɨ iu', fi: 'ai ei oi ui yi æi øi au eu iu ou ey iy æy øy ie uo yø', cs: 'ou au ɛu', is: 'ei ou ai au øi œi œy ʏi ɔi', da: 'aj ɑj ʌj ɑw ɔw ew iw', no: 'æɪ œʏ æʉ ɑɪ ɔʏ ʉɪ', sv: 'aʊ', ru: '', pl: '', hu: 'au', fr: '' }; DIP.pt_BR = DIP.pt; DIP.es_LA = DIP.es;
const PAIR = /^[pbtdkɡfvθxsʃcɟɸβðɣ][lrɾʁɹɻjwɥʋvɫʎr̝]/u, GERM = new Set(['en_US', 'en_GB', 'de', 'nl', 'sv', 'no', 'da', 'is']), LAX = /^[ɛæɪɒʌʊɔaɑʏœɵ]$/;
export function syllables(t, lang, spoken) {
  const D = new Set((DIP[lang] || '').split(' ')), clean = x => x.normalize('NFC').replace(/^ˈ/, '').replace(/[ːˀˑ]/g, '').normalize('NFD').replace(/\u032f/g, '').normalize('NFC'), n = []; let cur = null, cons = [];
  t.forEach((x, i) => { const glide = x.normalize('NFD').includes(NON) && !isV(x); if (glide && cur && !cons.length) { cur.v.push(x); return; } if (glide) { cons.push(x); return; }
    if (isV(x)) { const p = cur && !cons.length && x[0] !== 'ˈ' && cur.v.length === 1 && !cur.v[0].includes('ː') && D.has(clean(cur.v[0]) + clean(x)); if (p) { cur.v.push(x); return; } if (cur) { let k = cons.length - 1; if (cons.length > 1 && (PAIR.test(cons[k - 1][0] + cons[k][0]) && !(cons[k - 1][0] === cons[k][0]))) k--; if (k > 0 && 'sʃ'.includes(cons[k - 1][0]) && 'ptk'.includes(cons[k][0]) && GERM.has(lang) && !spoken) k--; if (cons.length === 1 && spoken && GERM.has(lang) && LAX.test(clean(cur.v[0])) && cur.v.length === 1 && !cur.v[0].includes('ː') && cur.st) k = 1; if (/[ːˑ]/.test(cons[0] || '') && cons.length === 1) { cur.co = [cons[0].replace(/[ːˑ]/, '')]; cons = [cons[0].replace(/[ːˑ]/, '')]; } else { cur.co = cons.slice(0, Math.max(0, k)); cons = cons.slice(Math.max(0, k)); } }
      cur = { on: cons, v: [x], co: [], st: x[0] === 'ˈ' }; cons = []; n.push(cur); } else cons.push(x); }); if (cur) cur.co = cons; else n.push({ on: cons, v: [], co: [], st: false }); return n;
}
export function show(t, lang) { const s = syllables(t, lang), one = s.length < 2; return s.map(y => (y.st && !one ? 'ˈ' : '') + [...y.on, ...y.v, ...y.co].join('').replace('ˈ', '')).join('').normalize('NFD').replace(/\u032f|\u0361|\u035c/g, '').replace(/\u031e/g, '').normalize('NFC').replace(/ɔ̝|ɔ̞/g, 'ɔ').replace(/g/g, 'ɡ'); }
export function oneStress(t, lang) { const at = t.flatMap((x, i) => x[0] === 'ˈ' ? [i] : []), v = t.flatMap((x, i) => isV(x) ? [i] : []); if (!v.length) return t; let k = at.length ? at[0] : -1; if (at.length > 1 && /^(es|pt|it|pl|cy)/.test(lang)) k = at.at(-1);
  if (k < 0) k = /^(es|pt|it|pl|cy|ru)/.test(lang) ? v.at(-2) ?? v[0] : v[0]; if (/^(cs|hu|fi|is)$/.test(lang)) k = v[0]; if (lang === 'pl') k = v.at(-2) ?? v[0]; return t.map((x, i) => (i === k ? 'ˈ' : '') + x.replace('ˈ', '')); }

/* ---------- "sounds like" ---------- */
const VS = { a: 'ah', ɑ: 'ah', ä: 'ah', æ: 'a', ɐ: 'uh', ʌ: 'uh', ə: 'uh', ɜ: 'ur', ɝ: 'ur', ɚ: 'er', e: 'ay', ɛ: 'eh', ɪ: 'ih', i: 'ee', ɨ: 'ih', y: 'ew', ʏ: 'ew', ø: 'eu', œ: 'eu', ɵ: 'eu', ʉ: 'oo', o: 'oh', ɔ: 'aw', ɒ: 'o', u: 'oo', ʊ: 'oo', ɘ: 'uh' };
const DS = { aɪ: 'y', eɪ: 'ay', ɔɪ: 'oy', oʊ: 'oh', əʊ: 'oh', aʊ: 'ow', ɪə: 'eer', eə: 'air', ʊə: 'oor', ai: 'y', ɑi: 'y', ɔʏ: 'oy', ɛi: 'ay', ei: 'ay', œy: 'ow', ʌu: 'ow', ɔu: 'ow', ɑu: 'ow', au: 'ow', ɔi: 'oy', oi: 'oy', ou: 'oh', aj: 'y', ɑj: 'y', ʌj: 'oy', ej: 'ay', oj: 'oy', ɑw: 'ow', æɪ: 'ay', æʉ: 'ow', œʏ: 'oy', ɑɪ: 'y', øi: 'uh-ee', œi: 'uh-ee', aɨ: 'y', aʊ̯: 'ow', æi: 'y', ui: 'oo-ee', ʊi: 'oo-ee', eu: 'ay-oo', ɛu: 'ehw', ɪu: 'yoo', iu: 'yoo', ie: 'ee-eh', uo: 'oo-oh', yø: 'ew-uh', øy: 'uh-ew', æy: 'a-ew', ey: 'ay-ew', yi: 'ew-ee', ʏi: 'ew-ee', iy: 'ee-ew' };
const CS = { b: 'b', β: 'b', c: 'ky', d: 'd', ð: 'th', ɖ: 'd', d͡ʒ: 'j', d͡ʑ: 'j', d͡ʐ: 'j', d͡z: 'dz', f: 'f', ɡ: 'g', g: 'g', ɣ: 'g', ɟ: 'dj', h: 'h', ɦ: 'h', ħ: 'h', ç: 'kh', x: 'kh', χ: 'kh', j: 'y', ʝ: 'y', k: 'k', l: 'l', ɫ: 'l', ɭ: 'l', ʎ: 'ly', ɬ: 'hl', m: 'm', ɱ: 'm', n: 'n', ɳ: 'n', ɲ: 'ny', ŋ: 'ng', p: 'p', p͡f: 'pf', r: 'r', ɾ: 'r', ʁ: 'r', ʀ: 'r', ɹ: 'r', ɻ: 'r', ɽ: 'r', s: 's', ʂ: 'sh', ʃ: 'sh', ɕ: 'sh', ɧ: 'hw', t: 't', ʈ: 't', t͡ʃ: 'ch', t͡ɕ: 'ch', t͡ʂ: 'ch', t͡s: 'ts', θ: 'th', v: 'v', ʋ: 'v', w: 'w', z: 'z', ʒ: 'zh', ʐ: 'zh', ʑ: 'zh', ʔ: '' };
export function soundsLike(t, lang) {
  if (/^en/.test(lang)) t = t.filter(x => x); const syl = syllables(t, lang, true), en = /^en/.test(lang);
  const con = (x, next, end) => { let s = x.normalize('NFD').replace(/^ˈ/, ''); if (/^c\u0327/.test(s)) return lang === 'no' ? 'sh' : 'kh'; const pal = s.includes('ʲ'), rz = /^r\u031d/.test(s); s = s.replace(/[ːˑʰʲʷˀˤ]/g, '').replace(/[\u0300-\u0360\u0362-\u036f]/g, ''); if (s === 'c' && !(lang === 'cs' || lang === 'hu')) s = 'k'; if (rz) return 'rzh'; if (s === 'c') return end ? 'ty' : 'ty'; if (s === 'ŋ' && next && 'kɡ'.includes(next[0])) return next[0] === 'k' ? 'n' : 'ng'; if (s === 'i') return 'y'; if (s === 'u') return 'w'; return (CS[s] ?? s) + (pal && !end && next === 'V' && !soft ? 'y' : ''); };
  let soft = false; return syl.map((y, n) => {
    soft = /^ˈ?[iɪeɛɨ]/.test(y.v[0] || '');
    const vb = y.v.map(x => x.normalize('NFD').replace(/^ˈ/, '')), nas = vb.some(x => x.includes('\u0303')), long = vb.some(x => x.includes('ː')), cl = x => x.replace(/[ːˀˑ]/g, '').replace(/[\u0300-\u0360\u0362-\u036f]/g, ''); let v = vb.map(cl).join('');
    if (/^pt/.test(lang) && y.co[0] && /^[wj]\u0303/.test(y.co[0].normalize('NFD'))) { v = y.co[0][0] === 'w' ? '~ow' : '~y'; y.co = y.co.slice(1); }
    let on = y.on.map((x, i) => con(x, y.on[i + 1] || 'V')).join('').replace(/yy/g, 'y'), cs = y.co.filter(x => !(nas && /^[nmŋ]/.test(x) && 0)), co = cs.map((x, i) => con(x, cs[i + 1], true)).join('').replace(/(.)\1+/g, '$1');
    if (vb[0]?.includes(SYL)) { v = 'uh'; const m = con(vb[0].replace(SYL, ''), '', true); co = m + co; } else {
      const k = v; v = k[0] === '~' ? (k === '~y' ? (on ? 'y' : 'eye') : 'ow') : DS[k] ?? ([...k].length > 1 ? [...k].map(c => VS[c] ?? CS[c] ?? '').join('') : VS[k] ?? '');
      if ([...k].length === 1) { const closed = !!co; if (closed) { if (k === 'ɛ' || k === 'e' && !long && !/^(de|nl|sv|no)$/.test(lang)) v = 'e'; else if ((k === 'ɪ' || k === 'i') && co === 'y') { v = 'ee'; co = ''; } else if (k === 'ɪ' || k === 'ɨ') v = 'i'; else if (k === 'æ') v = 'a'; else if (k === 'ʌ') v = 'u'; else if (k === 'ʊ' && en) v = 'uu'; else if (k === 'ɒ' && en) v = 'o'; else if (k === 'ɔ' && !long && !en) v = 'o'; else if (!en && (k === 'a' || k === 'ɑ') && !long && co[0] !== 'r') v = 'ah'; else if (k === 'ə' && /^[lnmr]$/.test(co)) v = co === 'r' ? 'e' : 'u'; } if (k === 'ɚ') v = 'er'; }
      if (k === 'aɪ' || k === 'ai' || k === 'ɑi' || k === 'aj' || k === 'ɑj' || k === 'ɑɪ' || k === 'aɨ' || k === 'æi') { if (!on) v = 'eye'; else if (co) { v = 'y'; } if (/y$/.test(on)) v = 'eye'; } if ((k === 'ɪə' || k === 'eə' || k === 'ʊə') && co[0] === 'r') co = co.slice(1); }
    if (nas) v += 'ⁿ'; const s = on + v + co; return y.st && syl.length > 1 || syl.length === 1 ? s.toUpperCase().replace(/ⁿ/gi, 'ⁿ') : s;
  }).join('-');
}

/* ---------- what each voice expects ---------- */
const GEM = [/([pbtdkɡfvszʃʒmnlrɾɲŋjcɟ])\1/g, '$1ː'], NOLONG = [/([pbtdkɡfvszʃʒmnlrɾɲŋjhcɟʈʂɖɳɭ])ː/g, '$1'], V = '[aeiouyøœæɑɒɔəɛɜɪɨɵʉʊʌʏɐ]';
const R = (s, f = 'gu') => new RegExp(s.replaceAll('[%', '[' + V.slice(1, -1)).replaceAll('%', V), f), MAP = {
  de: [[/n̩/g, 'ən'], [/l̩/g, 'əl'], [/m̩/g, 'əm'], [/ŋ̩/g, 'ən'], [/ɔʏ/g, 'ɔø'], [R('((?:aʊ|aɪ|ɔø))ɐ'), '$1ɜ'], [R('(%ː?)ɐ'), '$1ɾ'], [/ɐ/g, 'ɜ'], [/^ʁ|^ˈʁ/g, 'r'], [/ʁ/g, 'ɾ'], [/aː/g, 'ɑː'], [/ɡ$/g, 'k'], [/i(?![ː])(?=$|[^ː]*ˈ)/g, 'iː']],
  nl: [[/ɛi/g, 'ɛɪ'], [/ɔu|ʌu|ɑu/g, 'ʌʊ'], [/ʏ/g, 'ɵ'], [/ɦ/g, 'h'], [/uː/g, 'u'], [/iː/g, 'i'], [/yː/g, 'y'], [/ɡ/g, 'ɣ']],
  en_US: [[/oʊ/g, 'oʊ'], [/ɑ/g, 'ɑː'], [/ɔ(?!ɪ)/g, 'ɔː'], [/ɝ/g, 'ɜː'], [/u/g, 'uː'], [/i(?!$)/g, 'iː']], en_GB: [[/uː/g, 'uː'], [/ə$/g, 'ɐ']],
  es: [[R('(?<=[%ɾrs]ˈ?)b'), 'β'], [R('(?<=[%ɾrs]ˈ?)d(?!ʒ)'), 'ð'], [R('(?<=[%ɾrsl]ˈ?)ɡ'), 'ɣ'], [/n(?=ˈ?[kɡxɣ])/g, 'ŋ'], [/ei/g, 'eɪ'], [/ai/g, 'aɪ'], [/oi/g, 'oɪ'], [/au/g, 'aʊ'], [/eu/g, 'eʊ'], [R('e(?=[nrlmŋ](?!%))'), 'ɛ']],
  it: [GEM, [/ddz/g, 'dzː'], [/n(?=ˈ?[kɡ])/g, 'ŋ']], pt: [[/w̃/g, 'ʊ̃'], [/j̃/g, 'ɨ'], [R('(?<=%)j(?!%)'), 'ɪ'], [/(?<!ˈ)u(?!̃)/g, 'ʊ'], [/tʃ/g, 'tʃ']], pt_BR: [[/ʁ/g, 'x'], [/ɻ/g, 'ɾ'], [/w̃/g, 'ʊ̃'], [/j̃/g, 'ŋ'], [/ʎ/g, 'lj'], [/(?<!ˈ)o$/g, 'ʊ'], [/(?<!ˈ)ɐ$/g, 'æ'], [R('(?<=%)w'), 'ʊ']],
  pl: [[/ʂ/g, 'ʃ'], [/ʐ/g, 'ʒ'], [/ɔw̃/g, 'ɔ̃'], [/ɛw̃/g, 'ɛ̃'], [/w̃/g, 'ŋ'], [/kj/g, 'kʲ'], [/ɡj/g, 'ɡʲ']], cs: [[/ɛ/g, 'e'], [/ɪ/g, 'i'], [/ɦ/g, 'h'], [/r̝̊/g, 'r̝'], [/ou/g, 'oʊ'], [/au/g, 'aʊ'], [/m̩/g, 'm']],
  hu: [[/ɒː/g, 'ɑː'], [/ɒ/g, 'ɑ'], [/ɦ/g, 'h'], [/ŋ/g, 'n'], NOLONG], cy: [[/χ/g, 'x'], [/r̥/g, 'hr'], [/ŋ̊/g, 'ŋ'], [/m̥/g, 'm'], [/n̥/g, 'n'], [/ɛu/g, 'eʊ'], [/ai/g, 'aɪ'], [/ei/g, 'əɪ'], [/au/g, 'aʊ'], [/aː/g, 'ɑː'], [/ɨ̞/g, 'ø'], [/(?<=ˈ)ə/g, 'ʌ'], [/o(?!ː)/g, 'oː'], [/ɪ/g, 'ɨ'], [/e(?!ː)/g, 'ɛ']],
  fi: [[/ɑ/g, 'a'], [/ʋ/g, 'v'], [/([^ˈ])i(?=$|[^ːaeouyøæi])/g, '$1ɪ'], NOLONG_(/([lnsmŋr])ː/g)], da: [[/ˀ/g, ''], [/ɔ/g, 'ɒ'], [/ø/g, 'œ'], [/ɕ/g, 'ʃ'], [/ˈ([aeiouyœɑɒɛʌ])(?!ː)/g, 'ˈʔ$1'], [/ː/g, ''], [/ɛ/g, 'ε'], [/εː/g, 'ε']],
  sv: [[/ɧ/g, 'x'], [/ʏ/g, 'y'], [/ʊ/g, 'uː'], [/ʈ/g, 't'], [/ɖ/g, 'd'], [/ɳ/g, 'n'], [/ɭ/g, 'l'], [/ä/g, 'ə'], [/([fsmnlrŋbdɡp])ː/g, '$1'], [/(?<!ˈ)ɛ(n|r|l)?$/g, 'ə$1'], [/ʂː/g, 'ʂ']], no: [[/ʋ/g, 'v'], [/ʂ/g, 'ʃ'], [/ɭ/g, 'l'], [/ʏ/g, 'y'], [/ʈ/g, 't'], [/ɖ/g, 'd'], [/ɳ/g, 'n'], [/ç/g, 'ʃ'], [/ʊ/g, 'uː'], [/n̩/g, 'ən'], [/l̩/g, 'əl'], [/ɽ/g, 'l'], [/ɾ/g, 'r'], [/([fsmnlrŋbdɡptk])ː/g, '$1']],
  is: [[/pʰ/g, 'P'], [/tʰ/g, 'T'], [/kʰ/g, 'K'], [/cʰ/g, 'C'], [/p/g, 'b'], [/t/g, 'd'], [/k/g, 'ɡ'], [/c/g, 'ɟ'], [/P/g, 'p'], [/T/g, 't'], [/K/g, 'k'], [/C/g, 'c'], [/ʏ/g, 'y'], [/ou/g, 'oʊ'], [/au/g, 'aʊ'], [/ai/g, 'aɪ'], [/ei/g, 'eɪ'], [/(?<![oa])uː?/g, 'uː'], [/[\u0325\u030a]/g, ''], NOLONG],
  ru: [[/ɐ|ə/g, 'ʌ'], [/ˈa/g, 'ˈɑ'], [/æ/g, 'ɑ'], [/ɪ/g, 'i'], [/ʊ|ʉ/g, 'u'], [/ɨ/g, 'y'], [/ɫ/g, 'ɭ'], [/lʲ/g, 'ɭʲ'], [/ʂ/g, 'ʃ'], [/ʐ/g, 'ʒ'], [/tɕː?/g, 'tʃʲ'], [/ɕː/g, 'ɕ'], [/zʲ/g, 'ʑ'], [/xʲ/g, 'x'], [/([a-zɭʃ])ː/g, '$1']], fr: []
};
function NOLONG_(re) { return [re, '$1']; } MAP.es_LA = MAP.es;
export function voiceText(ipa, lang) {
  if (lang === 'fr') { const c = [...ipa.replace(/ˈ/g, '').normalize('NFD')]; let k = -1; c.forEach((x, i) => { if (/[aeiouyøœɑɔɛə]/u.test(x)) k = i; }); if (k >= 0) c.splice(k, 0, 'ˈ'); return c.join(''); }
  let t = tokens(ipa, lang); if (!t.some(x => x[0] === 'ˈ')) { const i = t.findIndex(isV); if (i >= 0) t[i] = 'ˈ' + t[i]; }
  let s = t.join('').normalize('NFD').replace(/[\u032f\u0361\u035c]/g, '').normalize('NFC'); for (const [a, b] of MAP[lang] || []) s = s.replace(a, b); return s.normalize('NFD').replace(/c\u0327/g, 'ç');
}
// American sounds -> British accent: r is dropped unless a vowel follows, and several vowels shift.
export function british(t, w) {
  const v = x => !!x && isV(x), o = [], n = t.length; w = w.toLowerCase();
  for (let i = 0; i < n; i++) { const x = t[i], st = x[0] === 'ˈ' ? 'ˈ' : '', b = x.replace('ˈ', ''), nx = t[i + 1], af = t[i + 2], rc = nx === 'ɹ' && !v(af);
    if (b === 'ɹ' && !v(nx)) continue; if (b === 'ɚ') { o.push(st + 'ə'); if (v(nx)) o.push('ɹ'); continue; } if (b === 'ɝ') { if (v(nx)) o.push(st + 'ʌ', 'ɹ'); else o.push(st + 'ɜː'); continue; }
    let m = { i: !st && i === n - 1 ? 'i' : 'iː', u: 'uː', 'oʊ̯': 'əʊ̯', ɔ: 'ɔː', ɑ: /o|wa/.test(w) ? 'ɒ' : 'ɑː' }[b] ?? b; if (rc) m = { ɑ: 'ɑː', ɔ: 'ɔː', ɛ: 'eə̯', ɪ: 'ɪə̯', ʊ: 'ɔː', i: 'ɪə̯' }[b] ?? m; else if (nx === 'ɹ' && b === 'ɔ') m = /or/.test(w) && !/or[ya]$/.test(w) ? 'ɒ' : 'ɔː'; o.push(st + m); }
  return o;
}
