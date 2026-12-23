'use strict';
// ============================================================================================
// De nya figurerna (stil B, förlagan och måtten i tools/karaktarer/). Ritar alla utom bebisar.
//   js/figur.js       mått, skelett, kroppen, armar och ben, poser och saker i händerna
//   js/figurhuvud.js  huvudet: ansikte, uttryck, smink, glasögon, frisyr, hatt, skägg
//   js/figurklader.js överkroppen och kläderna
// Storleken är B: 12 % högre än de gamla figurerna och huvudet 10 % större än det.
// Formerna mäts i förlagans enheter (fötterna på y = 0, uppåt minus) och skalas med FIG.k till spelet.
// Skelettet är rörelsernas (rorelser.js) med figurens egna mått (rorKropp).
// ============================================================================================
const FIG = {
  k: 61 / 164.7 * 1.12, hu: 1.1,
  OUT: '#33253d', MORK: '#2a1a4a', LJUS: '#fff6e6',
  T: 3.5,          // ansiktet är lite vänt åt höger (huvudets enheter)
  H: 72,           // figurens höjd med hår vid S = 1 (pratbubblor, paraply, namnskylt, gränser)
  DETALJ: 90       // under så här många bildpunkters höjd: ögon, bryn, mun och hår, inga små linjer
};

// kroppstyper: m = man, k = kvinna, t = tonåring och n = barn (neutrala kroppar). Måtten följer förlagan:
// L längd, huv huvuden (huvudet = 170 / huv), ch hakans läge, bredder (axlar, midja, höft, bröst, hals),
// armar och ben (bredd uppifrån och ner), hand = handens storlek.
const FIG_KONF = {
  m: { L: 170, huv: 5.6, ch: .038, ax: 22, mid: 15.5, hof: 15.5, brost: 19, hals: 7.4, hal: 7.5, urr: .072, arm: [11.5, 10, 8], ben: [15.5, 13.6, 12, 11.4], bar: [13, 11.5, 9.5, 8], hand: 1.12 },
  k: { L: 162.35, huv: 5.6, ch: .046, ax: 17.5, mid: 11.8, hof: 17, brost: 17.2, hals: 5, hal: 8, urr: .1, arm: [9, 7.6, 6.2], ben: [15, 12.4, 10, 8.4], bar: [13, 11, 8.8, 6.2], hand: .94 },
  t: { L: 166, huv: 5.2, ch: .042, ax: 18.5, mid: 13.2, hof: 14.6, brost: 16, hals: 5.8, hal: 7.2, urr: .075, arm: [9.6, 8.2, 6.8], ben: [14, 12, 10.4, 9.2], bar: [12.2, 10.4, 8.8, 7.2], hand: 1 },
  n: { L: 170, huv: 4.5, ch: .042, ax: 18, mid: 15, hof: 15, brost: 16.5, hals: 6.4, hal: 7.4, urr: .07, arm: [10, 9, 8], ben: [14.5, 13, 12, 11], bar: [13, 11.5, 10.5, 9.5], hand: 1.05 }
};
const FIG_FORM = { smal: { w: .93, mid: .9, hof: .94, br: .95, lem: .9 }, mellan: { w: 1, mid: 1, hof: 1, br: 1, lem: 1 }, rund: { w: 1.07, mid: 1.32, hof: 1.16, br: 1.12, lem: 1.15 } };
const figNy = s => !!s && !!s.stage && s.stage !== 'bebis';
const figKon = s => s.stage === 'barn' ? 'n' : s.stage === 'tonaring' ? 't' : s.g === 'k' ? 'k' : 'm';
// måtten för en kroppstyp: höjderna räknas från förlagans andelar (Y(f) = Yt + f · Bk)
const FIG_M = {};
function figMatt(kon) {
  if (FIG_M[kon]) return FIG_M[kon];
  const K = FIG_KONF[kon], hh = 170 / K.huv, Bk = K.L - hh;
  return FIG_M[kon] = { ...K, kon, hh, Bk, Yt: -Bk, hip: Bk * .56, pelvis: K.hof * .5, thigh: Bk * .26, shin: Bk * .265, ankle: Bk * .035, armY: Bk * .312, shx: K.ax - 2.2,
    upper: Bk * .157, fore: Bk * .15, neck: Bk * .38, head: Bk * (.06 - K.ch) + hh / 2 };
}
const FIG_K = {};
function figKropp(kon) {
  if (FIG_K[kon]) return FIG_K[kon];
  const M = figMatt(kon), B = { n: 'fig' + kon };
  for (const q of ['hip', 'pelvis', 'thigh', 'shin', 'ankle', 'armY', 'shx', 'upper', 'fore', 'neck', 'head']) B[q] = M[q] * FIG.k;
  B.hr = M.hh * FIG.k * FIG.hu * .46;
  B.halv = body => M.brost * (FIG_FORM[body] || FIG_FORM.mellan).br * FIG.k * .95;   // halva bröstets bredd (kramen)          // huvudets djup (kyssen: hur långt ansiktena ska fram)
  return FIG_K[kon] = B;
}
// kyss: de nya huvudena är större och ansiktet sitter längre fram, så de står närmare varandra
{ const f0 = rorNara; rorNara = (an, a, b, d) => { if (an !== 'kiss' || !figNy(a) || !figNy(b)) return f0(an, a, b, d); const D = ROR_NARA.kiss; ROR_NARA.kiss = D * FIG_KYSS; try { return f0(an, a, b, d); } finally { ROR_NARA.kiss = D; } }; }
const FIG_KYSS = .6;
{ const f0 = rorKropp; rorKropp = s => figNy(s) ? figKropp(figKon(s)) : f0(s); }

// ---- färger och former ------------------------------------------------------------------------------
const FIG_FC = new Map();
function figMix(a, b, t) { const k = a + b + t; let v = FIG_FC.get(k); if (!v) { v = mix(a, b, t); if (FIG_FC.size > 4000) FIG_FC.clear(); FIG_FC.set(k, v); } return v; }
const fDk = (c, t = .2) => figMix(c, FIG.MORK, t), fLt = (c, t = .25) => figMix(c, FIG.LJUS, t);
// mjuk kurva genom punkterna (Catmull-Rom). En punkt med tredje värdet 1 blir ett hörn.
function figKurva(p, stangd = true, P = new Path2D()) {
  const N = p.length, at = i => stangd ? p[(i + N) % N] : p[i < 0 ? 0 : i >= N ? N - 1 : i];
  P.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (stangd ? N : N - 1); i++) {
    const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2);
    P.bezierCurveTo(b[2] ? b[0] : b[0] + (d[0] - a[0]) / 6, b[2] ? b[1] : b[1] + (d[1] - a[1]) / 6, d[2] ? d[0] : d[0] - (e[0] - b[0]) / 6, d[2] ? d[1] : d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
  if (stangd) P.closePath(); return P;
}
const figSpegla = p => p.concat([...p].reverse().map(([x, y, h]) => [-x, y, h]));
const figFlytt = (p, x, y = 0) => p.map(([a, b, h]) => [a + x, b + y, h]);
// fyllning, detaljer klippta till formen, kontur överst. P = null: den aktuella banan.
function figForm(c, P, fill, lw, inne) {
  c.fillStyle = fill; if (P) c.fill(P); else c.fill();
  if (inne) { c.save(); if (P) c.clip(P); else c.clip(); inne(); c.restore(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = FIG.OUT; c.lineJoin = 'round'; if (P) c.stroke(P); else c.stroke(); }
}
function figYta(c, P, fill, a = 1) { if (a < 1) c.globalAlpha = a; c.fillStyle = fill; if (P) c.fill(P); else c.fill(); if (a < 1) c.globalAlpha = 1; }
function figLinje(c, P, col, w, a = 1) { if (a < 1) c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; if (P) c.stroke(P); else c.stroke(); if (a < 1) c.globalAlpha = 1; }
// en lem med egen bredd i varje punkt: konturens punkter
function figLem(p, w) {
  const v = [], h = [];
  for (let i = 0; i < p.length; i++) {
    const q = p[i], a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    v.push([q[0] - dy / l * w[i] / 2, q[1] + dx / l * w[i] / 2]); h.unshift([q[0] + dy / l * w[i] / 2, q[1] - dx / l * w[i] / 2]);
  }
  v[v.length - 1][2] = 1; h[0][2] = 1; return v.concat(h);
}
// lem med skugga på högra sidan (ljuset från vänster). Små figurer: utan skugga.
function figLemRita(c, pts, w, col, lw, sk = .24, enkel = false, ned = false) {
  const L = figLem(pts, w), P = figKurva(L);
  if (enkel) { figForm(c, P, col, lw); return; }
  c.fillStyle = col; c.fill(P);
  // skuggan: en remsa längs den högra kanten (samma som formen flyttad åt höger och klippt, men utan klippning)
  const n0 = pts[0], n1 = pts[pts.length - 1], dx = n1[0] - n0[0], dy = n1[1] - n0[1], l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l, ny = dx / l; if (ned ? ny < 0 : nx < 0) { nx = -nx; ny = -ny; }
  const f = ned ? ny : nx, R = [], W = [];       // f: hur mycket av flytten som går tvärs över lemmen
  for (let i = 0; i < pts.length; i++) { const o = w[i] * .28 * f; R.push([pts[i][0] + o * nx, pts[i][1] + o * ny]); W.push(w[i] * .44 * f + .001); }
  c.fillStyle = fDk(col, sk); c.fill(figKurva(figLem(R, W)));
  c.lineWidth = lw; c.strokeStyle = FIG.OUT; c.lineJoin = 'round'; c.stroke(P);
}
// graviditeten: 0 → 1 över dagarna (magen är en egen form, kroppsformen ändras inte)
const figGravid = s => { const S = typeof G !== 'undefined' && G && G.stork; if (!S || S.d0 == null || S.mor !== s.id) return 0; return Math.max(0, Math.min(1, (dayOf() - S.d0) / ((typeof PREG_DAYS !== 'undefined' ? PREG_DAYS : 5) - 1))); };

// ---- hela figuren -------------------------------------------------------------------------------------
function figRita(c, s, x, y, S) {
  const zH = ROR.z, rH = ROR.real; ROR.z = null; ROR.real = false;
  const L = wornLook(s), kon = figKon(s), M = figMatt(kon), k = FIG.k, F = FIG_FORM[L.body] || FIG_FORM.mellan;
  const skin = L._skin || SKINS[L.skin % SKINS.length], hair = L._hair || HAIRC[L.hc % HAIRC.length], PT = s._part;   // _skin, _hair: egna färger (gatan, statyer)
  const sdx = s.dir[0] - s.dir[1], sdy = s.dir[0] + s.dir[1], back = sdy < -0.05, flip = sdx < 0, pose = s.pose, anim = s.anim, sit = pose === 'sit' || pose === 'swing';
  const t = R.time + (s.id || 0) * .37;
  c.save(); c.translate(x, y);
  if (pose !== 'lie' && pose !== 'bath' && !PT) { c.beginPath(); c.ellipse(0, 0, 12.5 * S, 5 * S, 0, 0, 7); c.fillStyle = 'rgba(40,30,60,.2)'; c.fill(); }
  const hojd = M.L * k;
  if (pose === 'lie') { const d = s.dir, ang = Math.atan2((d[0] + d[1]) * .5, d[0] - d[1]); c.rotate(ang + Math.PI / 2); c.scale(.85, .85); c.translate(0, hojd * .43 * S); }
  if (pose === 'bath') c.translate(0, 8);
  c.scale(flip ? -S : S, S);
  if (pose === 'swing') c.rotate(Math.sin(t * 2.5) * .35);
  const J = rorPose(s, zH != null ? zH : sit ? 20 : 0, rH);
  const mx = back !== flip ? -1 : 1, FYs = back ? -ROR.FY : ROR.FY;
  const PX = p => mx * p[0] + p[2] * ROR.FX, PY = p => -p[1] + p[2] * FYs, Pt = p => [PX(p), PY(p)];
  const tr = c.getTransform(), scr = Math.hypot(tr.a, tr.b) || 1;             // bildpunkter per spelenhet
  const lw = Math.max(1.25 * k, 1.15 / scr), lwF = lw / k, detalj = hojd * scr >= FIG.DETALJ, enkel = hojd * scr < 70;
  const K = figKlader(s, L, kon, skin);                                          // figurklader.js
  const farI = sdx >= 0 ? 1 : 0;
  // en hand som håller i något (koppel, barnvagn): s._hand är punkten på duken, s._both båda händerna
  const mal = s._hand ? [(s._hand[0] - x) / S * (flip ? -1 : 1), (s._hand[1] - y) / S] : null;
  const X = { c, s, L, M, F, K, k, lw, lwF, back, sit, pose, anim, t, skin, hair, kon, J, PX, PY, Pt, mx, FYs, enkel, detalj, S };
  // ben: höft–knä–(mitt)–vrist och skon
  const ben = i => {
    const Pl = i ? J.pel1 : J.pel0, Kn = i ? J.kn1 : J.kn0, A = i ? J.an1 : J.an0, far = i === farI;
    const p0 = Pt(Pl), p1 = Pt(Kn), p3 = Pt(A), p2 = [p1[0] + (p3[0] - p1[0]) * .58, p1[1] + (p3[1] - p1[1]) * .58];
    const bar = K.benBar || K.nere, wv = (bar ? M.bar : M.ben).map(v => v * k * F.lem * (K.vida && !bar ? 1.12 : 1)), col = bar ? skin : K.ben, mk = v => far ? fDk(v, .1) : v;
    const fx = ROR.FX, fy = FYs, ned = M.ankle * k * .55, a = [p3[0] - fx * 6 * k, p3[1] + ned - fy * 6 * k], b = [p3[0] + fx * 17 * k * (kon === 'n' ? .85 : 1), p3[1] + ned + fy * 17 * k];
    const sw = 9.6 * k * M.hand, skoR = () => figLemRita(c, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], [sw * .95, sw, sw * .82], mk(K.sko), lw, .45, enkel, true);
    if (!back) skoR();
    figLemRita(c, [p0, p1, p2, p3], wv, mk(col), lw, .24, enkel);
    if (K.nere) {
      // byxorna nere: byxbenen kvar på underbenen (inte shorts) och en hopskrynklad vulst vid knäna
      const bv = M.ben.map(v => v * k * F.lem);
      if (!K.shorts) figLemRita(c, [p1, p2, p3], [bv[1], bv[2], bv[3]], mk(K.nere), lw, .24, enkel);
      const q = [p1[0] + (p3[0] - p1[0]) * .3, p1[1] + (p3[1] - p1[1]) * .3];
      figLemRita(c, [p1, q], [bv[1] * 1.25, bv[1] * 1.2], mk(fDk(K.nere, .08)), lw, .24, enkel);
    }
    else if (K.shorts) { const q = [p0[0] + (p1[0] - p0[0]) * .55, p0[1] + (p1[1] - p0[1]) * .55]; figLemRita(c, [p0, q], [M.ben[0] * k * F.lem * 1.06, M.ben[1] * k * F.lem * 1.1], mk(K.shortsC), lw, .24, enkel); }
    if (back) skoR();
  };
  // arm: axel–armbåge–handled och handen
  const arm = i => {
    const Sh = Pt(i ? J.sh1 : J.sh0); let E = Pt(i ? J.el1 : J.el0), H = Pt(i ? J.ha1 : J.ha0); const aw = M.arm.map(v => v * k * F.lem);
    if (mal && (i !== farI || s._both)) [E, H] = figArmMot(Sh, E, H, mal);
    const mid = [(Sh[0] + E[0]) / 2, (Sh[1] + E[1]) / 2], m2 = [(E[0] + H[0]) / 2, (E[1] + H[1]) / 2], hela = [Sh, mid, E, m2, H];
    // axelns runda topp: en punkt ovanför axelleden, smal
    const sl = Math.hypot(E[0] - Sh[0], E[1] - Sh[1]) || 1, topp = w0 => [Sh[0] - (E[0] - Sh[0]) / sl * w0 * .42, Sh[1] - (E[1] - Sh[1]) / sl * w0 * .42], medTopp = (p, w) => [[topp(w[0]), ...p], [w[0] * .55, ...w]];
    const lem = (p, w, col, sk, l2 = lw) => { const [q, v] = medTopp(p, w); figLemRita(c, q, v, col, l2, sk, enkel); };
    const dx = H[0] - E[0], dy = H[1] - E[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, hl = 13.5 * k * M.hand, hw = 7.6 * k * M.hand;
    const hp = figLem([[H[0] - ux * hl * .1, H[1] - uy * hl * .1], [H[0] + ux * hl * .5, H[1] + uy * hl * .5], [H[0] + ux * hl, H[1] + uy * hl]], [hw * .9, hw * 1.08, hw * .55]); hp[2].length = 2; hp[3].length = 2;
    // kram, den som står närmast: underarmen och handen är bakom den andra
    const halv = J.kram === 2;
    if (!halv) figForm(c, figKurva(hp), skin, lw * .9);
    if (K.arm === 'long') {
      const w = [aw[0] + .5 * k, (aw[0] + aw[1]) / 2 + .6 * k, aw[1] + .6 * k, (aw[1] + aw[2]) / 2 + .6 * k, aw[2] + .8 * k].map(v => v * K.armVid);
      lem(halv ? hela.slice(0, 4) : hela, halv ? w.slice(0, 4) : w, K.armC, .26);
      if (K.mudd && !halv && !enkel) { const q = [H[0] - ux * 4 * k, H[1] - uy * 4 * k]; figLemRita(c, [q, H], [w[4] + .8 * k, w[4] + .8 * k], K.mudd, lw * .8, .2, true); }
      if (K.rand && !enkel) { c.beginPath(); c.moveTo(Sh[0], Sh[1]); c.lineTo(E[0], E[1]); c.lineTo(H[0], H[1]); figLinje(c, null, K.rand, 1.1); }
    } else {
      lem(halv ? hela.slice(0, 4) : hela, [aw[0], (aw[0] + aw[1]) / 2, aw[1] * .92, (aw[1] + aw[2]) / 2 * .9, aw[2] * .9].slice(0, halv ? 4 : 5), skin, .2);
      if (K.arm === 'short') { const e2 = [Sh[0] + (E[0] - Sh[0]) * .62, Sh[1] + (E[1] - Sh[1]) * .62]; lem([Sh, mid, e2], [aw[0] + 1.8 * k, aw[0] + 1.5 * k, aw[0] + 1.7 * k], K.armC, .26); }
      if (i === 1 && L.tattoo && !enkel) { c.save(); c.translate(Sh[0], Sh[1]); c.rotate(Math.atan2(E[1] - Sh[1], E[0] - Sh[0]) - Math.PI / 2); c.scale(.8, .8); tattooDraw(c, L, 15); c.restore(); }
    }
  };
  const bakom = i => { const H = i ? J.ha1 : J.ha0; return (back ? -H[2] : H[2]) < -3; };
  // kroppens ram: följer ryggen (lutning, vridning), förlagans enheter med höftleden i (0, -hip)
  X.iKropp = f => {
    c.save();
    const a = mx * J.ux[0] + J.ux[2] * ROR.FX, b = -J.ux[1] + J.ux[2] * FYs, cx = mx * J.uy[0] + J.uy[2] * ROR.FX, cy = -J.uy[1] + J.uy[2] * FYs;
    c.transform(a * mx, b * mx, -cx, -cy, PX(J.hip), PY(J.hip)); c.scale(k, k); c.translate(0, M.hip); f(); c.restore();
  };
  // huvudet: hakan under huvudets mitt, lutar med halsen
  const ux = mx * J.uy[0] + J.uy[2] * ROR.FX, uy = -J.uy[1] + J.uy[2] * FYs, hA = Math.atan2(ux, -uy) * .5 - mx * J.hd[2], sH = M.hh * k * FIG.hu / 100;
  const sway = anim === 'walk' || pose === 'run' ? Math.sin(t * (pose === 'run' ? 16 : 10)) * .07 : anim === 'dance' || anim === 'jump' || anim === 'splash' ? Math.sin(t * 6) * .13 : Math.sin(t * 1.1) * .015;
  const iHuvud = f => { c.save(); c.translate(PX(J.head), PY(J.head)); c.rotate(hA); c.translate(0, M.hh * k / 2); c.scale(sH, sH); f(lw / sH); c.restore(); };
  const LH = L.hat && HAT_FLAT[L.hair] ? { ...L, hair: HAT_FLAT[L.hair] } : L;
  // ordningen: hår bakom huvudet, armar bakom kroppen, ben, kropp, armar, huvud
  if (PT === 'torso') { figKroppen(X); c.restore(); return; }       // 3D-vyns textur: bara överkroppen
  iHuvud(w => figGammalt(c, () => hairDraw(c, LH, 0, FIG_HUV.r, hair, back, 'bak', 1, w / FIG_HUV.w, sway)));
  if (J.kram !== 1) for (const i of [farI, 1 - farI]) if (bakom(i)) arm(i);
  if (pose !== 'bath') { for (const i of [farI, 1 - farI]) ben(i); if (sit && K.kjolC) figKnaKjol(X, K.kjolC); }
  figKroppen(X);                                                                 // figurklader.js
  if (J.kram !== 1) for (const i of [farI, 1 - farI]) if (!bakom(i)) arm(i);
  if (J.kram === 1) { const st = J.st; st.dT = R.time; st.dM = c.getTransform(); st.dF = () => { arm(farI); arm(1 - farI); }; }
  figSaker(X);
  iHuvud(w => figHuvud(c, { s, L, kon: kon === 'n' ? 'n' : s.g === 'k' ? 'k' : 'm', hud: skin, har: hair, iris: EYEC[(L.eye || 0) % EYEC.length], back, detalj, w, t, anim, sway,
    aldre: s.stage === 'aldre', vuxen: s.stage === 'vuxen' }));
  if (J.kram === 2) { const so = rorStAv(J.kramO); if (so && so.dF && so.dT === R.time) { c.save(); c.setTransform(so.dM); so.dF(); c.restore(); so.dF = null; } }
  if (pose === 'lie') figTacke(X);
  c.restore();
}
// armen mot en punkt (2D): armbågen böjs nedåt, armen sträcks lite om punkten är för långt bort
function figArmMot(Sh, E, H, T) {
  const lu = Math.hypot(E[0] - Sh[0], E[1] - Sh[1]), lf = Math.hypot(H[0] - E[0], H[1] - E[1]), dx = T[0] - Sh[0], dy = T[1] - Sh[1], d = Math.hypot(dx, dy) || .001;
  if (d >= (lu + lf) * .999) { const f = lu / (lu + lf); return [[Sh[0] + dx * f, Sh[1] + dy * f], [T[0], T[1]]]; }
  const a = Math.acos(Math.max(-1, Math.min(1, (lu * lu + d * d - lf * lf) / (2 * lu * d)))), b = Math.atan2(dy, dx), sd = dx >= 0 ? 1 : -1;
  const v = b + sd * a;                                  // armbågen på den sida som är nedåt
  return [[Sh[0] + Math.cos(v) * lu, Sh[1] + Math.sin(v) * lu], [T[0], T[1]]];
}
// sittande i klänning eller kjol: tyget ligger över båda låren till knäna
function figKnaKjol(X, col) {
  const { c, J, PX, PY, M, k, lw } = X, r = M.ben[0] * k * .62, pts = [];
  for (const p of [J.pel0, J.pel1, J.kn0, J.kn1]) { const x = PX(p), y = PY(p); for (let a = 0; a < 8; a++) pts.push([x + Math.cos(a * .785) * r, y + Math.sin(a * .785) * r]); }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
  for (const p of pts) { while (lo.length > 1 && kr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (hi.length > 1 && kr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  const H = lo.slice(0, -1).concat(hi.slice(0, -1)), P = figKurva(H);
  figForm(c, P, col, lw, X.enkel ? null : () => figYta(c, figKurva(figFlytt(H, r * .9)), fDk(col, .2)));
}
// täcket i sängen
function figTacke(X) {
  const { s, M } = X, o = s.cur && typeof objById === 'function' && objById(s.cur.obj); if (!o || OBJ[o.t].draw !== 'bed') return;
  X.iKropp(() => { const P = new Path2D(); P.roundRect(-M.ax - 8, M.Yt + M.Bk * .1, 2 * M.ax + 16, M.Bk * .95, 12); figForm(X.c, P, OBJ[o.t].cols[(o.c || 0) % 4] || '#7aa6e0', X.lwF); });
}
// saker i händerna (samma som de gamla figurerna, på den nya kroppen)
function figSaker(X) {
  const { c, s, J, PX, PY, back, anim, t } = X; if (back) return;
  const OW = X.lw, rr = (x0, y0, w, h, r, fill) => { c.beginPath(); c.roundRect(x0, y0, w, h, r); c.fillStyle = fill; c.fill(); c.strokeStyle = FIG.OUT; c.lineWidth = OW; c.stroke(); };
  const H0x = PX(J.ha0), H0y = PY(J.ha0), H1x = PX(J.ha1), H1y = PY(J.ha1), hx = (H0x + H1x) / 2, hy = (H0y + H1y) / 2;
  const carry = s.carry && s.carry.k;
  // äta: tallriken i vänster hand och gaffeln i höger (som går till munnen); annars tallriken mellan händerna
  const ata = anim === 'eat' && (carry === 'plate' || carry === 'pizza'), px = ata ? H1x : hx, py = ata ? H1y + 1 : hy;
  if (ata && !s.carry.pizza) { c.beginPath(); c.moveTo(H0x, H0y + 1.5); c.lineTo(H0x + 1.5, H0y - 6); c.strokeStyle = '#9aa3b2'; c.lineWidth = 1.6; c.stroke(); }
  if (carry === 'plate' || carry === 'pizza') { const hx = px, hy = py; c.beginPath(); c.ellipse(hx, hy - 1, 9, 3.5, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = FIG.OUT; c.lineWidth = OW; c.stroke(); c.fillStyle = s.carry.pizza ? '#f2a541' : '#e98a3f'; c.beginPath(); c.ellipse(hx, hy - 2.5, 6, 2.4, 0, 0, 7); c.fill(); }
  if (carry === 'book' || anim === 'read') { rr(hx - 8, hy - 9, 16, 11, 2, ['#e2553f', '#3fa7d6', '#5fbf6f', '#a05bd6'][(s.carry && s.carry.c) || 0]); c.fillStyle = '#fff'; c.fillRect(hx - .5, hy - 8, 1, 9); }
  if (anim === 'guitar') { c.save(); c.translate(hx + 1, hy - 1); c.rotate(-.5); c.fillStyle = '#e2553f'; c.beginPath(); c.ellipse(0, 0, 8, 6.5, 0, 0, 7); c.fill(); c.strokeStyle = FIG.OUT; c.lineWidth = OW; c.stroke(); c.fillStyle = '#5a3a20'; c.fillRect(6, -2, 16, 3.5); c.restore(); }
  if (anim === 'paint') { c.save(); c.translate(H0x, H0y); c.rotate(-.8 + Math.sin(t * 5) * .3); c.fillStyle = '#c98d5a'; c.fillRect(-1, -12, 2, 12); c.fillStyle = '#e2553f'; c.fillRect(-1.5, -14, 3, 3); c.restore(); }
  if (anim === 'game') rr(hx - 7, hy - 4, 14, 7, 3, '#3b3b48');
  if (anim === 'cue') { c.strokeStyle = '#e8c48a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(H0x - 6, H0y + 2); c.lineTo(H1x + 16 + Math.sin(t * 2.5) * 3, H1y - 2); c.stroke(); }
  if (anim === 'lift') { c.fillStyle = '#3b3b48'; c.fillRect(Math.min(H0x, H1x) - 6, hy - 1, Math.abs(H1x - H0x) + 12, 2); for (const x of [Math.min(H0x, H1x) - 6, Math.max(H0x, H1x) + 3]) rr(x, hy - 3, 3, 6, 1, '#3b3b48'); }
  if (anim === 'box') for (const [x, y] of [[H0x, H0y], [H1x, H1y]]) { c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fillStyle = '#e2553f'; c.fill(); c.strokeStyle = FIG.OUT; c.lineWidth = OW; c.stroke(); }
  if (anim === 'sing') { rr(H0x - 1.5, H0y - 2, 3, 8, 1, '#2e2e36'); c.beginPath(); c.arc(H0x, H0y - 3, 3, 0, 7); c.fillStyle = '#9aa3b2'; c.fill(); c.strokeStyle = FIG.OUT; c.lineWidth = OW; c.stroke(); }
  if (anim === 'drum') for (const [x, y] of [[H0x, H0y], [H1x, H1y]]) { const sd = x < PX(J.hip) ? -1 : 1; c.strokeStyle = '#e8c48a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sd * 3, y + 9); c.stroke(); }
}
// porträtt (render.js portrait): huvudet fyller rutan, eller hela figuren (barn mindre, som i spelet)
function figPortratt(c, s, size, full) {
  const M = figMatt(figKon(s)), k = FIG.k, hu = FIG.hu;
  if (full) { const st = STAGES[s.stage].s, S = size / 92, H = (M.L + M.hh * (hu - 1)) * k * S * st; drawSim(c, s, size / 2, size / 2 + H / 2, S * st); return; }
  const S = size * .52 / (M.hh * k * hu);
  drawSim(c, s, size / 2, size * .5 + (M.Bk + M.hh * hu * .5) * k * S, S);
}
// spelets drawSim ritar de nya figurerna (bebisar och 3D-vyns texturdelar ritas fortfarande av den gamla)
{ const d0 = drawSim; drawSim = function (c, s, x, y, S) { return figNy(s) && (!s._part || s._part === 'torso') ? figRita(c, s, x, y, S) : d0(c, s, x, y, S); }; }
