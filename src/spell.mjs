// Spelling to sound, learned from reference pronunciations. One small model per language (data/sounds/*.g2p).
import fs from 'node:fs';
export function loadModel(file) {
  const b = fs.readFileSync(file), nl = b.indexOf(10), h = JSON.parse(b.subarray(0, nl).toString('utf8')), n = h.n, buf = b.buffer.slice(b.byteOffset + nl + 1, b.byteOffset + b.length);
  const ch = new Uint32Array(buf, 0, n + 1), sym = new Uint16Array(buf, 4 * (n + 1), n), pr = new Uint16Array(buf, 4 * (n + 1) + 2 * n, n), bo = new Int16Array(buf, 4 * (n + 1) + 4 * n, n);
  const kid = (p, s) => { let a = ch[p], z = ch[p + 1] - 1; while (a <= z) { const m = (a + z) >> 1, v = sym[m]; if (v === s) return m; v < s ? a = m + 1 : z = m - 1; } return 0; }, find = g => { let p = 0; for (const s of g) if (!(p = kid(p, s))) return 0; return p; };
  const by = new Map(), id = new Map(h.v.map((v, i) => [v, i])); h.v.forEach((v, i) => { const c = v.indexOf('}'); if (c < 0) return; const g = v.slice(0, c).replaceAll('|', ''), p = v.slice(c + 1); if (!by.has(g)) by.set(g, []); by.get(g).push({ i, p: p === '_' ? [] : p.split('|') }); });
  const S = id.get('<s>'), E = id.get('</s>'), O = 6;
  const step = (ctx, s) => { let c = ctx, cost = 0; for (;;) { const p = find([...c, s]); if (p && pr[p] < 60000) { cost += pr[p]; const nx = [...c, s]; return { cost, ctx: nx.slice(-(O - 1)) }; } if (!c.length) return { cost: cost + 45000, ctx: [s] }; const q = find(c); if (q) cost -= bo[q]; c = c.slice(1); } };
  return { letters: new Set([...by.keys()].join('')), say(word, k = 1, beam = 40) { const w = [...word]; let at = Array.from({ length: w.length + 1 }, () => new Map()); at[0].set('', { cost: 0, ctx: [S], out: [] });
    for (let i = 0; i < w.length; i++) { const L = [...at[i].values()].sort((a, b) => a.cost - b.cost).slice(0, beam); for (const st of L) for (let n = 1; n <= 2 && i + n <= w.length; n++) for (const u of by.get(w.slice(i, i + n).join('')) || []) { const r = step(st.ctx, u.i), cost = st.cost + r.cost, key = r.ctx.join(), m = at[i + n], o = m.get(key); if (!o || o.cost > cost) m.set(key, { cost, ctx: r.ctx, out: [...st.out, ...u.p] }); }
      if (!L.length) continue; if (![1, 2].some(n => i + n <= w.length && by.has(w.slice(i, i + n).join('')))) for (const st of L) at[i + 1].set(st.ctx.join(), { ...st, cost: st.cost + 60000 }); }
    const fin = [...at[w.length].values()].map(st => ({ cost: st.cost + step(st.ctx, E).cost, out: st.out })).sort((a, b) => a.cost - b.cost); return k === 1 ? fin[0]?.out || [] : fin.slice(0, k).map(f => ({ ...f, cost: f.cost / 5000 })); } };
}
