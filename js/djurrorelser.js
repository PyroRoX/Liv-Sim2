'use strict';
// ============================================================================================
// Djurens gång (hundar och katter), samma för 2D (drawPet i pets.js) och 3D (fp3pet.js).
// Tassarna står still i marken medan de bär, och takten följer hur långt djuret flyttar sig
// (som människornas gång i rorelser.js). Katter skrittar, hundar travar, och båda galopperar när de
// springer. Allt läge finns bara i minnet, inget sparas.
// ============================================================================================
// A: halva steget (djurets enheter), stod: andel av varvet en tass bär, fas: när varje ben sätts i
// [vänster bak, vänster fram, höger bak, höger fram], lyft: tassen i luften, guppa: kroppen upp och ner,
// nick: huvudet, tipp: kroppen lutar fram och bak (galopp)
const DJUR_GANG = {
  skritt: { A: 3.2, stod: .62, fas: [0, .25, .5, .75], lyft: 2.2, guppa: .4, nick: .6, tipp: 0 },
  trav: { A: 4, stod: .5, fas: [0, .5, .5, 0], lyft: 2.8, guppa: .8, nick: .4, tipp: 0 },
  galopp: { A: 6, stod: .38, fas: [0, .55, .08, .62], lyft: 3.8, guppa: 1.8, nick: 1.1, tipp: .12 }
};
const DJ = { st: new WeakMap(), ut: { ben: [0, 1, 2, 3].map(() => ({ dx: 0, lyft: 0 })), guppa: 0, nick: 0, tipp: 0, w: 0 } };
const djMjuk = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
// gången just nu för ett djur (still = porträtt och bilder: står still)
function djurGang(p, still) {
  const U = DJ.ut;
  if (still) { U.w = 0; for (const b of U.ben) { b.dx = 0; b.lyft = 0; } U.guppa = U.nick = U.tipp = 0; return U; }
  const now = typeof R !== 'undefined' ? R.time : 0, cat = p.kind === 'katt', run = !!(p.act && p.act.run), gar = p.anim === 'walk' || p.anim === 'stryka';
  const P = DJUR_GANG[run ? 'galopp' : cat ? 'skritt' : 'trav'];
  let st = DJ.st.get(p); if (!st) { st = { fas: (p.id || 0) * .37 % 1, lx: p.x, ly: p.y, t: now, w: 0 }; DJ.st.set(p, st); }
  if (st.t !== now) {
    const dt = Math.max(0, Math.min(.25, now - st.t)), d = Math.hypot(p.x - st.lx, p.y - st.ly);
    const sz = (typeof PET_STAGES !== 'undefined' && PET_STAGES[p.stage] ? PET_STAGES[p.stage].s : 1) * (p.size || 1);
    // ett varv = 2A / stod enheter framåt; en ruta är ca 45 enheter (djuret skalas med sz)
    if (gar && d > 0 && d < 1.5) st.fas += d * 45 / sz / (2 * P.A / P.stod);
    else if (gar && dt > 0 && d === 0) st.fas += dt * (run ? 2.6 : 1.7);       // kopior och paus: i lugn takt
    st.fas %= 1; st.w += ((gar ? 1 : 0) - st.w) * Math.min(1, dt * 6);
    st.lx = p.x; st.ly = p.y; st.t = now;
  }
  const w = st.w, f = st.fas; U.w = w;
  for (let i = 0; i < 4; i++) {
    const u = (f + P.fas[i]) % 1, b = U.ben[i];
    if (u < P.stod) { const q = u / P.stod; b.dx = P.A * (1 - 2 * q) * w; b.lyft = 0; }
    else { const q = (u - P.stod) / (1 - P.stod); b.dx = P.A * (2 * djMjuk(q) - 1) * w; b.lyft = P.lyft * Math.sin(Math.PI * q) * w; }
  }
  U.guppa = P.guppa * w * (.5 - .5 * Math.cos(f * Math.PI * (run ? 2 : 4)));
  U.nick = P.nick * w * Math.sin(f * Math.PI * (run ? 2 : 4));
  U.tipp = P.tipp * w * Math.sin(f * Math.PI * 2);
  return U;
}
// ett ben i 2D med två delar: höften (hx, hy), tassen (tx, ty), längderna a och b, böj = åt vilket håll knät pekar
function djurBen2D(hx, hy, tx, ty, a, b, boj) {
  let dx = tx - hx, dy = ty - hy, d = Math.hypot(dx, dy) || 1e-6;
  if (d > a + b - .01) { const k = (a + b - .01) / d; dx *= k; dy *= k; d = a + b - .01; }
  const ca = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), sa = Math.sqrt(1 - ca * ca), ux = dx / d, uy = dy / d;
  // vinkelrätt mot höft→tass, åt böjens håll (framåt = +x)
  const px = -uy * boj, py = ux * boj;
  return [hx + a * (ca * ux + sa * px), hy + a * (ca * uy + sa * py), hx + dx, hy + dy];
}
