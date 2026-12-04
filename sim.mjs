import fs from 'node:fs';
globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: false }), addEventListener() {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
let src = fs.readFileSync('src/.bundle.debug.js', 'utf8');
src = src.slice(0, src.lastIndexOf('ja();')) + '\nexport { Pt, Tt, ye, Mt, G, q, _, W, X, fe, ae };\n';
fs.writeFileSync('/tmp/simbundle.mjs', src);
const M = await import('/tmp/simbundle.mjs?' + Date.now());
const { Pt, Tt, ye, Mt, G, fe } = M;
const pick = (troop, stars) => G.find((h) => h.troop === troop && h.stars === stars) ?? G.find((h) => h.troop === troop);
export function team(L, stars, opts = {}) {
  const lay = opts.lay ?? ['infantry', 'cavalry', 'barbarian', 'priest', 'archer', 'crossbow'];
  const heroes = lay.map((t, i) => ({ uid: 'h' + i, defId: pick(t, Array.isArray(stars) ? stars[i] : stars).id, level: L,
    weapon: Math.min(10, Math.floor(L * (opts.eq ?? 0.5))), armor: Math.min(10, Math.floor(L * (opts.eq ?? 0.5))), trinket: Math.min(10, Math.floor(L * (opts.eq ?? 0.5) * 0.6)),
    drill: Math.min(10, opts.drill ?? 0), extra: opts.extra ?? 0 }));
  return { heroes, formation: heroes.map((h) => h.uid) };
}
export function fight(save, stage, auto = true) {
  const b = Pt(save, stage);
  let t = 0;
  while (!b.result && t < 200) {
    Tt(b, 1 / 30); t += 1 / 30;
    if (auto) for (const s of b.squads) if (s.side === 'player' && s.morale >= 100) ye(b, s.id);
  }
  return b.result === 'win';
}
export function winRate(save, stage, n = 12) { let w = 0; for (let i = 0; i < n; i++) w += fight(save, stage); return w / n; }
export { M };
if (process.argv[2] === 'curve') {
  const stars = JSON.parse(process.argv[3] ?? '3');
  for (const st of M.Mt) {
    let need = null;
    for (let L = 1; L <= 20; L++) { if (winRate(team(L, stars), st, 10) >= 0.6) { need = L; break; } }
    console.log(st.id, st.name, 'need L', need);
  }
}
if (process.argv[2] === 'curve2') {
  const stars = JSON.parse(process.argv[3]);
  const from = Number(process.argv[4] ?? 1);
  let L0 = 1;
  for (const st of M.Mt.filter((s) => s.id >= from)) {
    let need = null;
    for (let L = L0; L <= 20; L++) { if (winRate(team(L, stars, { drill: Math.floor(L / 2), extra: Math.floor(L / 6) }), st, 16) >= 0.6) { need = L; break; } }
    console.log(st.id, st.name, 'need L', need);
    if (need) L0 = Math.max(1, need - 2);
  }
}
