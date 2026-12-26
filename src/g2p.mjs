// French spelling -> IPA, written for personal and family names (standard French of France, Paris).
const V = 'aeiouyàâäéèêëîïôöûùüœæ12', C = 'bcçdfghjklmnpqrstvwxz';
const NAS = `(?=[^${V}hnm]|$)`; // vowel + n/m is nasal unless a vowel, h, n or m follows
// Whole names or endings that ignore the general rules.
const WHOLE = { aix: 'ɛks', regnault: 'ʁəno', regnauld: 'ʁəno', regnaut: 'ʁəno', regnier: 'ʁeɲe', magnus: 'maɡnys', amiens: 'amjɛ̃', fils: 'fis', ii: 'dø', iii: 'tʁwa', iv: 'katʁ', william: 'wiljam', mrs: 'misiz', mr: 'mɛʁsjø', maes: 'mas', schneider: 'ʃnɛdɛʁ', muller: 'mylɛʁ', müller: 'mylɛʁ', meyer: 'mɛjɛʁ', mayer: 'majɛʁ', weber: 'vebɛʁ', wagner: 'vaɡnɛʁ', keller: 'kelɛʁ', becker: 'bekɛʁ', miller: 'milɛʁ', kessler: 'kɛslɛʁ', offenbach: 'ɔfɛnbak', puech: 'pɥɛʃ', desle: 'dɛl', schmitt: 'ʃmit', koch: 'kɔk', bloch: 'blɔk', owen: 'ɔwɛn', penhouet: 'pɛnwɛt', caen: 'kɑ̃', rouen: 'ʁwɑ̃', ouen: 'wɑ̃', laon: 'lɑ̃', adam: 'adɑ̃', rodez: 'ʁɔdɛz', forez: 'fɔʁe', berlioz: 'bɛʁljoz', genest: 'ʒənɛ', provost: 'pʁovo', leprovost: 'ləpʁovo', leprévost: 'ləpʁevo', forest: 'fɔʁɛ', laforest: 'lafɔʁɛ', delaforest: 'dəlafɔʁɛ', lens: 'lɑ̃s', reims: 'ʁɛ̃s', gers: 'ʒɛʁ', cher: 'ʃɛʁ', leclerc: 'ləklɛʁ', clerc: 'klɛʁ', leclercq: 'ləklɛʁ', clercq: 'klɛʁ', leduc: 'lədyk', camus: 'kamy', lecamus: 'ləkamy', dumas: 'dyma', boileau: 'bwalo', villon: 'vijɔ̃', guise: 'ɡɥiz', lautrec: 'lotʁɛk', descartes: 'dekaʁt', maupassant: 'mopasɑ̃', philippe: 'filip', longchamp: 'lɔ̃ʃɑ̃', montfort: 'mɔ̃fɔʁ', montpellier: 'mɔ̃pəlje', metz: 'mɛs', auxerre: 'osɛʁ', bruxelles: 'bʁysɛl', yves: 'iv', saens: 'sɑ̃s', staël: 'stal', 'penhoët': 'pɛnwɛt', lasalle: 'lasal', broglie: 'bʁœj', lille: 'lil', delille: 'dəlil', lucq: 'lyk', dreyfus: 'dʁɛfys', cocq: 'kɔk', lecocq: 'ləkɔk', 'joffre': 'ʒɔfʁ', huet: 'ɥɛ', david: 'david', ruiz: 'ʁɥiz', 'cinq-mars': 'sɛ̃maʁ' };
const SOUND_S = /(?:i|n|gn|m|r|t|l|d|c|p|h|b)us$/; const SILENT_US = /^(?:.{0,3}camus|.*(?:cus|dus|plus|jus|clus|bus|lus))$/;
export function frenchIpa(word) {
  let w = word.toLowerCase().replace(/[’'.]/g, '').normalize('NFC'); if (WHOLE[w]) return WHOLE[w];
  const glued = w.match(/^(le|la|du)(s[aeiouéèê].{2,})$/); if (glued && !/^(lesl|lase)/.test(w)) return { le: 'lə', la: 'la', du: 'dy' }[glued[1]] + frenchIpa(glued[2]); // Lesueur = Le Sueur, so the s keeps its s sound
  // ---- endings ----
  let tail = '', open = false; // tail = sound already decided; open = word now ends in a sounded vowel after a dropped letter
  const cut = (re, t = '', o = false) => { const m = w.match(re); if (!m) return false; w = w.slice(0, m.index) + (m[1] ?? '') + (t ? (/^[yt]/.test(t) ? '2' : '1') : '·'); tail = t; open = o; return true; };
  const syl = (w.match(new RegExp(`[${V}]+`, 'g')) || []).length;
  if (/(?:marti|ferna|herna|jime|gime|ordo|do?mi|mi?n|gu?ti|be)(?:nez|ndez|ñez)$|(?:lop|per|gom|sanch|rodrigu|vasqu|vazqu|alvar|suar|ramir|gutierr|velasqu|velazqu|marqu|domingu|gonzal|benit)ez$/.test(w)) cut(/ez$/, 'ɛz');
  else if (/[aeo]u?x$|oix$|aix$|eux$|aux$/.test(w) && /[uiy]x$/.test(w)) cut(/([uiy])x$/, '', true);
  else if (/[ea]z$/.test(w) && syl > 1) { if (/ez$/.test(w)) cut(/ez$/, 'e'); else cut(/(a)z$/, '', true); }
  else if (/oz$/.test(w)) cut(/(o)z$/, '', true);
  else if (/(?:n|r|l)?tz$/.test(w)) cut(/tz$/, 'ts');
  else if (/iers$/.test(w)) cut(/iers$/, 'je'); else if (/gers$|chers$/.test(w) && syl > 1) cut(/ers$/, 'e'); else if (/ers$/.test(w)) cut(/ers$/, 'ɛʁ');
  else if (/s$/.test(w) && !/ss$/.test(w)) { if (/us$/.test(w) && SOUND_S.test(w) && !SILENT_US.test(w) && syl > 1) cut(/us$/, 'ys'); else if (/ens$/.test(w) && syl > 1 && !/[iy]ens$/.test(w)) cut(/ens$/, 'ɛ̃s'); else if (/ies$/.test(w)) w = w.slice(0, -1); else if (/[^aeiouyéèêéà]es$/.test(w) && syl > 1 || /ues$/.test(w)) w = w.slice(0, -1); else cut(/([^s])s$/, '', true); }
  if (!tail) { const had = w.endsWith('·'); if (had) w = w.slice(0, -1);
    if (/(?:th|c|l|n|m|x)$/.test(w) && /th$/.test(w)) { }
    else if (/[eo]rc$/.test(w)) cut(/(r)c$/); else if (/nc$/.test(w)) cut(/(n)c$/); else if (/rg$/.test(w)) cut(/(r)g$/); else if (/[aeo]ng$/.test(w)) cut(/(n)g$/); else if (/mb$/.test(w)) cut(/(m)b$/); else if (/mps?$|mpt$/.test(w)) cut(/(m)pt?$/);
    else if (/(?:ou|o|a)p$/.test(w)) cut(/(u|o|a)p$/, '', true);
    else if (/[ao]ul[td]$/.test(w)) cut(/(u)l[td]$/, '', true); else if (/[^s]ost$/.test(w) && /[pv]ost$/.test(w)) cut(/(o)st$/, '', true); else if (/oist$/.test(w)) cut(/(oi)st$/, '', true);
    else if (/(?:ght|cht|ct|st|lt|pt|tt|ft|xt)$/.test(w)) { }
    else if (/[nr][td]$/.test(w)) cut(/([nr])[td]$/); else if (new RegExp(`[${V}]t$`).test(w)) cut(new RegExp(`([${V}])t$`), '', true); else if (/(?:au|ou|o|u|œu)d$/.test(w)) cut(/([ou])d$/, '', true);
    if (had && !w.endsWith('·')) w += '·';
  }
  // ---- er / e at the end ----
  if (!tail) {
    if (/ier$/.test(w)) { const pre = w.slice(0, -3); if (/[bcdfgptv][lr]$/.test(pre)) cut(/ier$/, 'ije'); else cut(/ier$/, 'je'); }
    else if (/(?:sch|w|ff|rn|nn|ck|hl|tz|ld)er$/.test(w) || (/[^y]er$/.test(w) && syl === 1)) cut(/er$/, 'ɛʁ');
    else if (/fer$/.test(w)) cut(/er$/, 'ɛʁ'); else if (/er$/.test(w)) cut(/er$/, 'e');
    else if (/[bcdfghjklmnpqrstvxz]en$/.test(w)) cut(/en$/, 'ɛn');
  }
  // ---- left to right ----
  const R = [
    [/^ex(?=[aeiouyéèh])/, 'ɛɡz'], [/^x/, 'ɡz'], [/^ch(?=[rl])/, 'k'], [/^chris/, 'kʁis'], [/^saint(?=[a-z])/, 'sɛ̃'], [/^mont(?=[bcdfgjlmnpqrstv])/, 'mɔ̃'], [/^pont(?=[bcdfgjlmnpqstv])/, 'pɔ̃'],
    [/guay$/, 'ɡɛ'], [/bach$/, 'bak'], [/rch$/, 'ʁk'], [/^scho/, 'skɔ'], [/^gros(?=[bcdgjlmt])/, 'ɡʁo'], [/jean(?!n)/, 'ʒɑ̃'], [/jeann/, 'ʒan'], [/^bapt/, 'bat'], [/ech$/, 'ɛk'], [/ie$/, 'i'], [/(?:gu|qu)e$/, m => m.s[0] === 'g' ? 'ɡ' : 'k'], [/ue$/, 'y'], [/oyen$/, 'wajɛ̃'], [/ien(?=[^aeiouyéèhn·])/, 'jɛ̃'], [/ien·$/, 'jɛ̃'], [/au(?=r)/, 'ɔ'], [/eaux?/, 'o'], [/ouill/, 'uj'], [/euill?|ueill?|œill?|oeill?/, 'œj'], [/aill/, 'aj'], [/ail$/, 'aj'], [/eill?(?=[aeéioôu]|$)/, 'ɛj'],
    [/guy$/, 'ɡi'], [/guy(?=[aeioué])/, 'ɡɥij'], [/gu(?=[eéèêiîy1])/, 'ɡ'], [/ge(?=[aoâôu])/, 'ʒ'], [/gn/, 'ɲ'],
    [/oin(?=[^aeiouyéèn]|$)/, 'wɛ̃'], [/ouin(?=[^aeiouyéèn]|$)/, 'wɛ̃'], [/ouen$/, 'wɛ̃'],
    [/oy(?=[aeiouéèêâ1])/, 'waj'], [/oy|oi|oî/, 'wa'], [/uy(?=[aeiouéèê1])/, 'ɥij'], [/uy|uî|ui/, 'ɥi'],
    [/ay(?=[aeouéèê1])/, 'ɛj'], [/ey(?=[aeouéèê1])/, 'ɛj'], [/ay|ey/, 'ɛ'],
    [new RegExp('(?:ain|aim|ein|eim)' + NAS), 'ɛ̃'], [new RegExp('[iïy]en' + '(?=$|s$)'), 'jɛ̃'], [new RegExp('éen' + NAS), 'eɛ̃'],
    [/aô|aon(?=$)/, 'ɑ̃'], [/au|aù/, 'o'], [/eû|œu|oeu|eu/, 'EU'], [/oû|où|oü|ou(?=[aeéèêiîoy])/, m => m.s === 'ou' ? 'w' : 'u'], [/ou/, 'u'], [/oo/, 'o'],
    [/ae(?=[^aeiou]|$)/, 'a'], [/aë/, 'aɛ'], [/oë/, 'ɔɛ'], [/ai|aî|ei|eî/, 'ɛ'], [/é/, 'e'], [/è|ê|ë/, 'ɛ'],
    [new RegExp('(?:in|im|yn|ym|în)' + NAS), 'ɛ̃'], [new RegExp('(?:un|um)(?=[^aeiouyéèhnm12]|$)'), 'ɛ̃'], [/am$/, 'am'], [/em$/, 'ɛm'], [new RegExp('(?:an|am|ân|en|em)' + NAS), 'ɑ̃'], [new RegExp('(?:on|om|ôn)' + NAS), 'ɔ̃'],
    [/^e(?=nn|mm)/, 'ɛ'], [/e(?=nn|mm)/, 'ɛ'], [/ô/, 'o'], [/o/, 'O'], [/â|à|a/, 'a'], [/û|ü|ù/, 'y'], [/ï|î/, 'i'],
    [/ill(?=[aeéioôu])/, 'ILL'], [/[iy](?=[aeouéèêâôO1])/, 'YOD'], [/i|y/, 'i'], [/u(?=[aeiéèêo])/, 'ɥ'], [/u/, 'y'], [/œ/, 'œ'], [/æ/, 'e'],
    [/e$/, ''], [/e(?=·$)/, m => 'E'], [/e/, 'E'],
    [/sch|sh/, 'ʃ'], [/ch(?=[rnl])/, 'k'], [/ch/, 'ʃ'], [/ph/, 'f'], [/th/, 't'], [/cqu|cq|qu|q|ck|cc(?=[^eiyé1])|cch/, 'k'], [/cc(?=[eiyé1])/, 'ks'], [/sc(?=[eiyéè1])/, 's'], [/c(?=[eiyéèêî1])|ç/, 's'], [/c/, 'k'],
    [/g(?=[eiyéèêî1])/, 'ʒ'], [/gg|g/, 'ɡ'], [/j/, 'ʒ'], [/h/, ''], [/ss/, 's'], [/s/, 'S'], [/tt/, 't'], [/t(?=ion|ien$|ius|ia)/, 'T'], [/x/, 'ks'], [/w/, 'v'], [/rr|r/, 'ʁ'], [/([bdfklmnpvz])\1/, m => m.s[0]], [/[bdfklmnptvz]/, m => m.s]];
  let out = [], i = 0; const isC = x => x && C.includes(x);
  while (i < w.length) {
    let hit = null; for (const [re, to] of R) { if (re.source[0] === '^' && i) continue; const y = new RegExp(re.source.replace(/^\^/, ''), 'y'); y.lastIndex = i; const m = y.exec(w); if (m && m[0].length) { hit = [m[0], typeof to === 'function' ? to({ s: m[0], next: w[i + m[0].length] }) : to]; break; } }
    if (!hit) { i++; continue; } const [s, t] = hit, rest = w.slice(i + s.length), prev = w[i - 1], last = out.join('');
    let p = t;
    const closed = /^[bcçdfghjklmnpqrstvwxz]+(?:e)?·?$/.test(rest);
    if (t === 'E') { // plain e: open eh before doubled/clustered consonants or a final sounded consonant, else schwa
      const m = rest.match(/^[bcçdfghjklmnpqrstvwxz]+/)?.[0] || ''; const units = m.replace(/ch|ph|th|gn|qu|sh/g, 'K');
      if (!rest) p = ''; else if (/^·/.test(rest)) p = open ? 'ɛ' : ''; else if (closed) p = 'ɛ'; else if (/^x/.test(rest)) p = 'ɛ'; else if (units.length >= 2 && !/^[bcdfgptvK][lr]$/.test(units)) p = 'ɛ'; else if (!m && !rest) p = ''; else p = !m ? '' : 'ə';
    } else if (t === 'O') { p = !rest || /^·/.test(rest) ? 'o' : /^s(?=[aeiouyé])|^z|^t?ion/.test(rest) ? 'o' : 'ɔ'; }
    else if (t === 'EU') p = (closed && !/^[tsz]/.test(rest)) || /^(?:r|ill|l|v|f|n)/.test(rest) && closed ? 'œ' : 'ø';
    else if (t === 'YOD') p = /[pbtdkɡfv][ʁl]$/.test(last) ? 'ij' : 'j';
    else if (t === 'ILL') p = /(?:^|[^a-z]|)v$/.test(w.slice(0, i)) || /(?:^|)m$/.test(w.slice(0, i)) ? 'il' : 'ij';
    else if (t === 'S') p = prev && V.includes(prev) && rest && V.includes(rest[0]) ? 'z' : /^[bdgv]/.test(rest) && rest ? 'z' : 's';
    else if (t === 'T') p = prev === 's' ? 't' : 's';
    if (i === 0 && s === 'e' && t === 'E' && p === 'ə') p = 'e';
    out.push(p); i += s.length;
  }
  let r = out.join('') + tail; if (/^ILL|EU/.test(r)) r = r.replace(/EU/g, 'ø');
  r = r.replace(/([pbtdkɡfv][ʁl])j/g, '$1ij');
  return r.replace(/([aeiouyøœɑɔɛ]\u0303?[bdfklmnpstvzʃʒʁɡɲ])ə(?=[bdfklmnpstvzʃʒʁɡ][ʁljwɥ]?[aeiouyøœɑɔɛ])/gu, '$1').replace(/([bdfklmnpstvzʃʒʁɡ])\1/g, '$1').replace(/jj/g, 'j').normalize('NFC');
}
