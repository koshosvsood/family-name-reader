// Built-in pronunciations: standard French of France (Paris). One entry per name part.
const RAW = `
Achille aʃil;Adèle adɛl;Adélaïde adelaid;Adrien adʁijɛ̃;Adrienne adʁijɛn;Agathe aɡat;Agnès aɲɛs;Aimé ɛme;Aimée ɛme;Alain alɛ̃;Albert albɛʁ;Alexandre alɛksɑ̃dʁ;Alexis alɛksi;Alphonse alfɔ̃s;Amable amabl;Ambroise ɑ̃bʁwaz;Amélie ameli;Anatole anatɔl;André ɑ̃dʁe;Andrée ɑ̃dʁe;Angélique ɑ̃ʒelik;Anne an;Antoine ɑ̃twan;Antoinette ɑ̃twanɛt;Armand aʁmɑ̃;Arnaud aʁno;Arsène aʁsɛn;Arthur aʁtyʁ;Aubin obɛ̃;Auguste oɡyst;Augustin oɡystɛ̃;Augustine oɡystin;Aurélie oʁeli;Baptiste batist;Barbe baʁb;Barthélemy baʁtelemi;Bastien bastjɛ̃;Béatrice beatʁis;Benoît bənwa;Benoit bənwa;Bernard bɛʁnaʁ;Bernadette bɛʁnadɛt;Berthe bɛʁt;Bertrand bɛʁtʁɑ̃;Blaise blɛz;Blanche blɑ̃ʃ;Brigitte bʁiʒit;Camille kamij;Catherine katʁin;Cécile sesil;Célestin selɛstɛ̃;Céleste selɛst;Céline selin;Charles ʃaʁl;Charlotte ʃaʁlɔt;Christian kʁistjɑ̃;Christine kʁistin;Christophe kʁistɔf;Claire klɛʁ;Claude klod;Claudine klodin;Clémence klemɑ̃s;Clément klemɑ̃;Clotilde klɔtild;Colette kɔlɛt;Colin kɔlɛ̃;Constance kɔ̃stɑ̃s;Corentin kɔʁɑ̃tɛ̃;Cyprien sipʁijɛ̃;Daniel danjɛl;Danielle danjɛl;David david;Delphine dɛlfin;Denis dəni;Denise dəniz;Désiré deziʁe;Didier didje;Dominique dɔminik;Edmond ɛdmɔ̃;Édouard edwaʁ;Edouard edwaʁ;Éléonore eleɔnɔʁ;Élie eli;Élisabeth elizabɛt;Elisabeth elizabɛt;Élise eliz;Éloi elwa;Émile emil;Emile emil;Émilie emili;Emmanuel emanɥɛl;Ernest ɛʁnɛst;Estelle ɛstɛl;Étienne etjɛn;Etienne etjɛn;Eugène øʒɛn;Eugénie øʒeni;Eulalie ølali;Eustache østaʃ;Fabien fabjɛ̃;Félicité felisite;Félix feliks;Ferdinand fɛʁdinɑ̃;Fernand fɛʁnɑ̃;Fleurie flœʁi;Florence flɔʁɑ̃s;Florent flɔʁɑ̃;Francis fʁɑ̃sis;François fʁɑ̃swa;Francois fʁɑ̃swa;Françoise fʁɑ̃swaz;Francoise fʁɑ̃swaz;Frédéric fʁedeʁik;Gabriel ɡabʁijɛl;Gabrielle ɡabʁijɛl;Gaspard ɡaspaʁ;Gaston ɡastɔ̃;Gautier ɡotje;Geneviève ʒənvjɛv;Genevieve ʒənvjɛv;Geoffroy ʒɔfʁwa;Georges ʒɔʁʒ;Gérard ʒeʁaʁ;Germain ʒɛʁmɛ̃;Germaine ʒɛʁmɛn;Gervais ʒɛʁvɛ;Gilbert ʒilbɛʁ;Gilles ʒil;Gisèle ʒizɛl;Grégoire ɡʁeɡwaʁ;Guillaume ɡijom;Gustave ɡystav;Guy ɡi;Hélène elɛn;Helene elɛn;Henri ɑ̃ʁi;Henry ɑ̃ʁi;Henriette ɑ̃ʁjɛt;Hervé ɛʁve;Hippolyte ipɔlit;Honoré ɔnɔʁe;Hubert ybɛʁ;Hugues yɡ;Ignace iɲas;Irène iʁɛn;Isaac izak;Isabelle izabɛl;Jacob ʒakɔb;Jacqueline ʒaklin;Jacques ʒak;Jaques ʒak;Jean ʒɑ̃;Jehan ʒɑ̃;Jeanne ʒan;Jehanne ʒan;Jeannine ʒanin;Jérôme ʒeʁom;Joachim ʒɔaʃɛ̃;Joseph ʒozɛf;Joséphine ʒozefin;Josephine ʒozefin;Jules ʒyl;Julie ʒyli;Julien ʒyljɛ̃;Julienne ʒyljɛn;Justin ʒystɛ̃;Justine ʒystin;Lambert lɑ̃bɛʁ;Laure lɔʁ;Laurence lɔʁɑ̃s;Laurent lɔʁɑ̃;Laurette lɔʁɛt;Lazare lazaʁ;Léger leʒe;Léon leɔ̃;Léonard leɔnaʁ;Léonie leɔni;Léopold leɔpɔl;Louis lwi;Louise lwiz;Luc lyk;Lucie lysi;Lucien lysjɛ̃;Lucienne lysjɛn;Madeleine madlɛn;Magdeleine madlɛn;Marc maʁk;Marcel maʁsɛl;Marcelle maʁsɛl;Marguerite maʁɡəʁit;Marie maʁi;Marin maʁɛ̃;Marine maʁin;Marthe maʁt;Martial maʁsjal;Martin maʁtɛ̃;Martine maʁtin;Mathieu matjø;Matthieu matjø;Mathilde matild;Mathurin matyʁɛ̃;Mathurine matyʁin;Maurice mɔʁis;Maximilien maksimiljɛ̃;Médard medaʁ;Michel miʃɛl;Michèle miʃɛl;Michelle miʃɛl;Monique mɔnik;Narcisse naʁsis;Nathalie natali;Nicolas nikɔla;Nicole nikɔl;Noël nɔɛl;Noel nɔɛl;Octave ɔktav;Odette ɔdɛt;Odile ɔdil;Olivier ɔlivje;Pascal paskal;Patrice patʁis;Paul pɔl;Paule pol;Pauline polin;Perrette pɛʁɛt;Perrine pɛʁin;Philibert filibɛʁ;Philippe filip;Pierre pjɛʁ;Pierrette pjɛʁɛt;Prosper pʁɔspɛʁ;Quentin kɑ̃tɛ̃;Raoul ʁaul;Raymond ʁɛmɔ̃;Rémi ʁemi;Rémy ʁemi;Renaud ʁəno;René ʁəne;Rene ʁəne;Renée ʁəne;Renee ʁəne;Robert ʁɔbɛʁ;Roch ʁɔk;Roger ʁɔʒe;Roland ʁɔlɑ̃;Romain ʁɔmɛ̃;Rosalie ʁɔzali;Rose ʁoz;Sébastien sebastjɛ̃;Séverin sevʁɛ̃;Simon simɔ̃;Simone simɔn;Solange sɔlɑ̃ʒ;Sophie sɔfi;Stanislas stanislas;Stéphane stefan;Suzanne syzan;Sylvain silvɛ̃;Sylvie silvi;Thérèse teʁɛz;Therese teʁɛz;Théodore teɔdɔʁ;Théophile teɔfil;Thibault tibo;Thierry tjɛʁi;Thomas tɔma;Toussaint tusɛ̃;Urbain yʁbɛ̃;Ursule yʁsyl;Valentin valɑ̃tɛ̃;Valérie valeʁi;Véronique veʁɔnik;Victoire viktwaʁ;Victor viktɔʁ;Vincent vɛ̃sɑ̃;Virginie viʁʒini;Vivien vivjɛ̃;Xavier ɡzavje;Yves iv;Yvette ivɛt;Yvon ivɔ̃;Yvonne ivɔn;Zacharie zakaʁi;Zoé zɔe
Sanson sɑ̃sɔ̃;Samson sɑ̃sɔ̃;Maisnier mɛnje;Mesnier mɛnje;Meisnier mɛnje;Guillard ɡijaʁ;Lefebvre ləfɛvʁ;Lefèvre ləfɛvʁ;Lefevre ləfɛvʁ;Dubois dybwa;Moreau mɔʁo;Girard ʒiʁaʁ;Lefort ləfɔʁ;Leroy ləʁwa;Roux ʁu;Fournier fuʁnje;Morel mɔʁɛl;Mercier mɛʁsje;Dupont dypɔ̃;Bonnet bɔnɛ;Garnier ɡaʁnje;Faure fɔʁ;Rousseau ʁuso;Gauthier ɡotje;Perrin pɛʁɛ̃;Robin ʁɔbɛ̃;Masson masɔ̃;Boyer bwaje;Chevalier ʃəvalje;Gérin ʒeʁɛ̃;Dumont dymɔ̃;Fontaine fɔ̃tɛn;Rivière ʁivjɛʁ;Picard pikaʁ;Lemoine ləmwan;Lemaire ləmɛʁ;Duval dyval;Bourgeois buʁʒwa;Deschamps deʃɑ̃;Descamps dekɑ̃;Desjardins deʒaʁdɛ̃;Desmarais demaʁɛ;Desmoulins demulɛ̃;Desrosiers deʁozje;Dufresne dyfʁɛn;Duchesne dyʃɛn;Duquesne dykɛn;Beauchesne boʃɛn;Quesnel kɛnɛl;Chesnay ʃɛnɛ;Hugo yɡo;Hébert ebɛʁ;Hebert ebɛʁ;Benoist bənwa;Renault ʁəno;Boucher buʃe;Tremblay tʁɑ̃blɛ;Gagnon ɡaɲɔ̃;Pelletier pɛltje;Bouchard buʃaʁ;Beaulieu boljø;Beaumont bomɔ̃;Montaigne mɔ̃tɛɲ;Lyon ljɔ̃;Saint sɛ̃;Sainte sɛ̃t;Meunier mønje;Marchand maʁʃɑ̃;Leblanc ləblɑ̃;Legrand ləɡʁɑ̃;Lebrun ləbʁɛ̃;Brun bʁɛ̃;Petit pəti;Durand dyʁɑ̃;Richard ʁiʃaʁ;Vidal vidal;Colas kɔla;Caron kaʁɔ̃;Noailles nɔaj;Broglie bʁœj;Castries kastʁ;Aubert obɛʁ;Prévost pʁevo;Prevost pʁevo;Prudhomme pʁydɔm;Guerin ɡeʁɛ̃;Guérin ɡeʁɛ̃;Gosselin ɡɔslɛ̃;Langlois lɑ̃ɡlwa;Lemesle ləmɛl;Lesné lene;Rosnay ʁonɛ;Lasnier lanje;Asselin aslɛ̃;Marques maʁk;Pirot piʁo;Lesueur ləsyœʁ
de də;du dy;des de;la la;le lə;les le;d’ d;l’ l;von fɔn;dit di;dite dit`;
const FIRST = RAW.trim().split('\n')[0];
const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const DICT = new Map();
export const GIVEN = new Set();
for (const line of RAW.trim().split('\n')) for (const e of line.split(';')) { const i = e.indexOf(' '); if (i < 0) continue; DICT.set(e.slice(0, i).toLowerCase(), e.slice(i + 1)); }
for (const e of FIRST.split(';')) GIVEN.add(strip(e.split(' ')[0]));
export const plain = strip;
export function lookup(w) {
  const k = w.toLowerCase().replace(/'/g, '’');
  if (DICT.has(k)) return DICT.get(k);
  // all-caps cards drop accents; accept only when unaccented spelling is unambiguous
  if (k === strip(k)) { const hits = new Set([...DICT].filter(([n]) => strip(n) === k).map(([, v]) => v)); if (hits.size === 1) return [...hits][0]; }
  return null;
}
// Old spellings espeak does not know: silent s before a consonant, Des- compounds, Lefebvre-type bv.
export function respell(w) {
  let s = w.toLowerCase(), notes = [];
  const r = (re, to, n) => { const t = s.replace(re, to); if (t !== s) { s = t; notes.push(n); } };
  r(/^des(?=[bcdfgjlmnpqrtv][a-zéèêâîôû]{2,})/, 'dé', 'The s in Des- is silent before a consonant.');
  r(/(ai|ei|e|a|o|u|i)s(?=n[a-zéèê])/g, (m, v) => ({ e: 'è', a: 'a', o: 'ô', ai: 'ai', ei: 'ei', u: 'u', i: 'i' })[v], 'The old-spelling s before n is silent.');
  r(/([aeèê])s(?=l[eé]$)/g, (m, v) => ({ e: 'è' })[v] || v, 'The old-spelling s before l is silent.');
  r(/^mes(?=l|m)/, 'mé', 'The s in Mes- is silent here.');
  r(/ebv/g, 'èv', 'The b in -ebv- is silent.');
  r(/oist$/, 'oit', 'The s in -oist is silent.');
  return { text: s, notes };
}
const KEEP = /[abdefijklmnopstuvwyzøœɑɔəɛɡɲŋɥʁʃʒ\u0303]/u;
export function cleanIpa(s) { return [...s.normalize('NFD').replace(/r|ʀ|ɹ/g, 'ʁ').replace(/g/g, 'ɡ')].filter(c => KEEP.test(c)).join('').normalize('NFC'); }
// Rough English "sounds like" line, for readers who do not know IPA.
export function soundsLike(ipa) {
  const V = { 'ɑ̃': 'ahⁿ', 'ɔ̃': 'ohⁿ', 'ɛ̃': 'aⁿ', 'œ̃': 'uhⁿ', a: 'ah', ɑ: 'ah', e: 'ay', ɛ: 'eh', i: 'ee', o: 'oh', ɔ: 'o', u: 'oo', y: 'ew', ø: 'uh', œ: 'uh', ə: 'uh' };
  const C = { ʒ: 'zh', ʃ: 'sh', ɲ: 'ny', j: 'y', ɥ: 'w', ʁ: 'r', ɡ: 'g', ŋ: 'ng' };
  const p = ipa.normalize('NFD').match(/.\u0303?/gu) || []; const v = x => V[x.normalize('NFC')] ?? V[x];
  const syl = []; let on = '';
  const units = p.map(x => ({ x, v: v(x), c: C[x] ?? x }));
  const GL = 'jwɥ', LQ = 'ʁl', ST = 'pbtdkɡfv';
  let i = 0, cur = null;
  while (i < units.length) {
    if (units[i].v) { cur = { on, v: units[i].v, co: '' }; syl.push(cur); on = ''; i++; continue; }
    let j = i; while (j < units.length && !units[j].v) j++;
    const cl = units.slice(i, j);
    if (j === units.length) { if (cur) cur.co = cl.map(c => c.c).join(''); else on = cl.map(c => c.c).join(''); if (!cur) syl.push({ on, v: '', co: '' }); break; }
    let k = cl.length - 1; if (k < 0) k = 0;
    if (k > 0 && GL.includes(cl[k].x)) k--;
    if (k > 0 && LQ.includes(cl[k].x) && ST.includes(cl[k - 1].x)) k--;
    if (!cur) k = 0;
    if (cur) cur.co = cl.slice(0, k).map(c => c.c).join('');
    on = cl.slice(k).map(c => c.c).join(''); i = j;
  }
  return syl.map((s, n) => { let t = s.on + s.v + s.co; if (/ah[^ⁿ]/.test(t) && s.co) t = t.replace('ah', 'a' + (s.co === 'r' ? 'h' : '')); return n === syl.length - 1 && !(syl.length === 1 && /ə$/.test(ipa)) ? t.toUpperCase().replace(/ⁿ/g, 'ⁿ') : t; }).join('-');
}
const PART = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'd’', 'l’', 'dit', 'dite', 'von', 'van']);
export const isParticle = w => PART.has(w.toLowerCase().replace(/'/g, '’'));
export function splitName(full) {
  return full.replace(/'/g, '’').replace(/\b([dl])’\s*/gi, '$1’ ').split(/[\s\-–]+/).filter(x => /\p{L}/u.test(x))
    .map(w => (w === w.toUpperCase() && w.length > 2 ? w[0] + w.slice(1).toLowerCase() : w));
}
export function guessRoles(words) { // last word (plus any particle before it) = surname
  const roles = words.map(() => 'given'); let i = words.length - 1; if (i <= 0) return roles; roles[i] = 'surname';
  while (i - 1 > 0 && isParticle(words[i - 1])) roles[--i] = 'surname';
  return roles;
}
