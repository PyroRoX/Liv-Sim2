'use strict';
// ============================================================================================
// De nya figurerna (stil B, förlagan och måtten i tools/karaktarer/). STEG 1: ett prov med en man och
// en kvinna. Det syns bara med ?figur=A eller ?figur=B i adressen (eller FIG.prov = 'A' | 'B'), och
// bara på vuxna. Annars ritas de gamla figurerna som förut.
//   A = samma höjd som dagens figurer, B = 12 % högre och huvudet 10 % större än det.
// Formerna mäts i förlagans enheter (fötterna på y = 0, uppåt minus) och skalas med k till spelet.
// Skelettet är detsamma som rörelserna använder (rorelser.js), med figurens egna mått (rorKropp).
// ============================================================================================
const FIG = {
  prov: null,
  STOR: { A: { k: 61 / 164.7, hu: 1 }, B: { k: 61 / 164.7 * 1.12, hu: 1.1 } },
  OUT: '#33253d', MORK: '#2a1a4a', LJUS: '#fff6e6',
  T: 5,            // ansiktet är lite vänt åt höger (huvudets enheter)
  DETALJ: 90       // under så här många bildpunkters höjd: ögon, bryn, mun och hår, inga små linjer
};
try { const m = /[?&]figur=([AB])/.exec(location.search); if (m) FIG.prov = m[1]; } catch (e) { tyst(e); }

// förlagans mått (tools/karaktarer/FAKTA.md och rita.js). Höjder från golvet, Yt/Bk: Y(f) = Yt + f * Bk.
const FIG_MATT = {
  m: { hip: 78.2, pelvis: 7.75, thigh: 36.3, shin: 37, ankle: 4.9, armY: 43.6, shx: 19.8, upper: 22, fore: 20.9, neck: 53.1, head: 18.2,
    hh: 30.36, ax: 22, mid: 15.5, hof: 15.5, brost: 19, hals: 7.4, hal: 7.5, urr: .072, arm: [11.5, 10, 8], ben: [15.5, 13.6, 12, 11.4], bar: [13, 11.5, 9.5, 8], hand: 1.12, Yt: -139.64, Bk: 139.64 },
  k: { hip: 73.9, pelvis: 8.5, thigh: 34.3, shin: 35, ankle: 4.6, armY: 41.2, shx: 15.3, upper: 20.7, fore: 19.8, neck: 50.2, head: 17,
    hh: 30.36, ax: 17.5, mid: 11.8, hof: 17, brost: 17.2, hals: 5, hal: 8, urr: .1, arm: [9, 7.6, 6.2], ben: [15, 12.4, 10, 8.4], bar: [13, 11, 8.8, 6.2], hand: .94, Yt: -131.99, Bk: 131.99 }
};
// kroppsformerna: bredd på överkroppen, midjan, höfterna, bröstet och armar/ben
const FIG_FORM = { smal: { w: .93, mid: .9, hof: .94, br: .95, lem: .9 }, mellan: { w: 1, mid: 1, hof: 1, br: 1, lem: 1 }, rund: { w: 1.07, mid: 1.32, hof: 1.16, br: 1.12, lem: 1.15 } };
const FIG_VUXEN = new Set(['ung', 'vuxen', 'aldre']);
const figNy = s => !!FIG.prov && !!s && FIG_VUXEN.has(s.stage) && s.pose !== 'lie' && s.pose !== 'bath' && s.anim !== 'shower' && !s._gammal;

// ---- skelettet: förlagans mått i spelets enheter --------------------------------------------------
const FIG_K = {};
function figKropp(g, st) {
  const key = g + st; if (FIG_K[key]) return FIG_K[key];
  const M = FIG_MATT[g], k = FIG.STOR[st].k, B = { n: 'fig' + key };
  for (const q of ['hip', 'pelvis', 'thigh', 'shin', 'ankle', 'armY', 'shx', 'upper', 'fore', 'neck', 'head']) B[q] = M[q] * k;
  return FIG_K[key] = B;
}
const figG = s => s.g === 'k' ? 'k' : 'm';
{ const f0 = rorKropp; rorKropp = s => figNy(s) ? figKropp(figG(s), FIG.prov) : f0(s); }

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
// fyllning, detaljer klippta till formen, kontur överst
function figForm(c, P, fill, lw, inne) {
  c.fillStyle = fill; c.fill(P);
  if (inne) { c.save(); c.clip(P); inne(); c.restore(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = FIG.OUT; c.lineJoin = 'round'; c.stroke(P); }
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
// lem med skugga på högra sidan (ljuset från vänster)
function figLemRita(c, pts, w, col, lw, sk = .24) {
  const L = figLem(pts, w), P = figKurva(L);
  figForm(c, P, col, lw, () => figYta(c, figKurva(figFlytt(L, w[1] * .56)), fDk(col, sk)));
}

// ---- huvudet: 100 enheter högt, hakan i (0, 0) --------------------------------------------------------
// Varje frisyr: bak (bakom huvudet framifrån), fram (framför) och rygg (bakifrån, över huvudet).
const FIG_HAR = {
  sida: {
    fram: (c, h, w) => figForm(c, figKurva([[-35, -46, 1], [-39, -66], [-37, -90], [-20, -108], [6, -113], [30, -104], [40, -84], [38, -62], [35, -46, 1], [32, -60], [31, -72], [20, -83], [-2, -80], [-20, -87], [-29, -76], [-32, -60]]), h, w,
      () => { figYta(c, figKurva([[8, -116], [44, -104], [44, -50], [32, -44], [33, -76], [20, -90]]), fDk(h, .28)); figLinje(c, figKurva([[-24, -90], [-8, -98], [14, -100], [30, -92]], false), fLt(h, .25), 2.4); }),
    rygg: (c, h, w) => figForm(c, figKurva([[-37, -40, 1], [-40, -66], [-37, -92], [-20, -110], [0, -114], [20, -110], [37, -92], [40, -66], [37, -40, 1], [20, -36], [0, -35], [-20, -36]]), h, w,
      () => figYta(c, figKurva([[10, -118], [46, -100], [46, -30], [20, -30], [30, -70]]), fDk(h, .26)))
  },
  lockar: {
    fram: (c, h, w) => {
      const b = [[-33, -74, 9], [-31, -88, 11], [-20, -101, 12], [-4, -108, 13], [13, -106, 13], [27, -97, 12], [34, -82, 10], [35, -72, 7]], inr = [[24, -80, 8], [10, -84, 8], [-6, -84, 8], [-21, -81, 8]], alla = b.concat(inr);
      figYta(c, figKurva([[-36, -44], [-38, -70], [-30, -90], [30, -90], [38, -70], [36, -44], [32, -60], [28, -78], [-28, -78], [-32, -60]]), fDk(h, .1), .8);
      c.beginPath(); for (const [x, y, r] of alla) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.lineWidth = w * 2; c.strokeStyle = FIG.OUT; c.stroke();
      figYta(c, figKurva([[-30, -88], [0, -104], [30, -88], [24, -78], [-22, -80]]), h);
      for (const [x, y, r] of alla) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = x > 14 ? fDk(h, .22) : h; c.fill(); }
      c.beginPath(); for (const [x, y, r] of alla) { c.moveTo(x - r * .5, y + r * .1); c.arc(x - r * .1, y + r * .1, r * .42, Math.PI, Math.PI * 1.6); } figLinje(c, null, fLt(h, .28), 1.8);
    },
    rygg: (c, h, w) => {
      const b = [[-36, -50, 8], [-36, -66, 10], [-32, -82, 11], [-20, -98, 12], [-4, -106, 13], [13, -104, 13], [27, -95, 12], [35, -80, 11], [37, -64, 10], [36, -50, 8], [-24, -50, 9], [-10, -48, 9], [6, -48, 9], [22, -50, 9]];
      c.beginPath(); for (const [x, y, r] of b) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.lineWidth = w * 2; c.strokeStyle = FIG.OUT; c.stroke();
      figYta(c, figKurva([[-34, -48], [-34, -84], [0, -104], [34, -84], [34, -48], [0, -44]]), h);
      for (const [x, y, r] of b) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = x > 14 ? fDk(h, .22) : h; c.fill(); }
    }
  },
  langt: {
    bak: (c, h, w) => figForm(c, figKurva([[0, -112], [30, -104], [43, -76], [44, -44], [50, -18], [45, 10], [48, 34], [34, 45], [18, 36], [-18, 36], [-34, 46], [-48, 32], [-45, 8], [-50, -18], [-44, -44], [-43, -76], [-30, -104]]), fDk(h, .22), w),
    fram: (c, h, w) => figForm(c, figKurva([[-10, -96, 1], [-24, -84], [-31, -62], [-33, -38], [-38, -14], [-35, 10], [-40, 30], [-51, 12], [-49, -14], [-44, -40], [-44, -76], [-30, -104], [0, -114], [30, -105], [44, -78], [45, -42], [51, -14], [48, 14], [42, 34], [35, 12], [39, -14], [34, -38], [32, -62], [20, -82]]), h, w,
      () => { figYta(c, figKurva([[36, -100], [56, -60], [60, 40], [40, 40], [37, 10], [42, -16], [37, -40], [36, -66], [24, -90]]), fDk(h, .25)); figLinje(c, figKurva([[-14, -98], [-31, -84], [-38, -58], [-41, -30], [-44, -8]], false), fLt(h, .28), 2.6); figLinje(c, figKurva([[2, -102], [26, -90], [37, -62], [40, -34]], false), fDk(h, .4), 1.6); }),
    rygg: (c, h, w) => figForm(c, figKurva([[0, -114], [31, -105], [44, -78], [46, -44], [50, -14], [47, 14], [50, 40], [30, 50], [0, 46], [-30, 50], [-50, 40], [-47, 14], [-50, -14], [-46, -44], [-44, -78], [-31, -105]]), h, w,
      () => { figYta(c, figKurva([[12, -118], [60, -90], [60, 60], [14, 60], [26, 10], [24, -60]]), fDk(h, .25)); for (const x of [-22, -8, 8, 22]) figLinje(c, figKurva([[x * .4, -104], [x * .9, -70], [x, -20], [x * 1.05, 30]], false), fDk(h, .36), 1.6); figLinje(c, figKurva([[-6, -110], [-24, -92], [-32, -60]], false), fLt(h, .28), 2.6); })
  }
};
// spelets frisyrer → provets tre former (resten görs i steg 2)
const FIG_HARFORM = { flint: null, lockar: 'lockar', afro: 'lockar', dreads: 'lockar', lang: 'langt', lockigt: 'langt', vagigt: 'langt', hast: 'langt', hogsvans: 'langt', flata: 'langt', flator: 'langt', page: 'langt', tofsar: 'langt' };

// P: { g, hud, har, iris, lapp, frisyr, skagg, fraknar, glas, uttryck, sover }
function figHuvud(c, P, back, detalj, w, medBak = true) {
  const m = P.g === 'm', S = P.hud, sk = fDk(S, .2), T = FIG.T, hf = P.frisyr === undefined ? 'sida' : P.frisyr, H = hf && FIG_HAR[hf];
  const kant = m ? figSpegla([[0, -100], [28, -92], [36, -66], [34.5, -42], [31, -22], [21, -6], [9, 0]]) : figSpegla([[0, -99], [27, -91], [34.5, -66], [33, -42], [27, -20], [14, -4.5], [4, 0]]);
  const ora = sd => figForm(c, figKurva([[sd * 33, -54], [sd * 39, -57], [sd * 42, -49], [sd * 39, -37], [sd * 34, -33]]), sd > 0 ? sk : S, w);
  if (back) { ora(-1); ora(1); figForm(c, figKurva(kant), S, w, () => figYta(c, figKurva([[18, -104], [42, -90], [42, 6], [8, 6], [26, -40]]), sk, .85)); if (H) H.rygg(c, P.har, w); return; }
  if (medBak && H && H.bak) H.bak(c, P.har, w);
  ora(-1); ora(1);
  const rod = figMix(S, '#d8474f', .32);
  figForm(c, figKurva(kant), S, w, () => {
    figYta(c, figKurva([[20, -104], [42, -90], [42, 6], [0, 6], [17, -6], [28, -24], [29, -60]]), sk, .85);
    for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 21 + T, -30, 7.5, 4.6, 0, 0, 7); figYta(c, null, rod, m ? .3 : .5); }
    if (P.skagg) figYta(c, figKurva([[-38, -46], [-32, -40], [-28, -26], [-15 + T, -21.5], [T, -20.5], [15 + T, -21.5], [28, -26], [32, -40], [38, -46], [40, 6], [-40, 6]]), P.skagg, .42);
    if (P.fraknar && detalj) { c.fillStyle = fDk(S, .4); for (const [x, y] of [[-20, -33], [-15, -30], [-24, -29], [22, -33], [27, -30], [18, -29]]) { c.beginPath(); c.arc(x + T, y, 1.2, 0, 7); c.fill(); } }
  });
  const sover = P.sover, e = 1.06;
  if (detalj) {
    // näsa och mun
    figYta(c, figKurva([[T + 1, -43], [T + 5, -32], [T + 7.5, -27], [T + 2, -24.5], [T + 2.5, -32]]), sk, .75);
    c.beginPath(); c.moveTo(T - 5.5, -27.5); c.quadraticCurveTo(T - 4.5, -24.6, T - 1, -25.4); c.quadraticCurveTo(T + 1.6, -23.4, T + 4.2, -25.6); c.quadraticCurveTo(T + 6.8, -25.4, T + 6.6, -28.4); figLinje(c, null, fDk(S, .5), 1.6);
  }
  figMun(c, P, m, T, detalj, w);
  for (const sd of [-1, 1]) {
    const x = sd * 15.5 + T, y = -45;
    if (sover) { c.beginPath(); c.moveTo(x - 7, y); c.quadraticCurveTo(x, y + 4, x + 7, y); figLinje(c, null, FIG.OUT, Math.max(2.4, w)); continue; }
    if (detalj) {
      const b = 8.2 * e * (sd > 0 ? .95 : 1), h = 5.3 * e * (m ? .88 : 1.02), r = 4.5 * e, f = new Path2D();
      f.moveTo(x - b, y + 1); f.quadraticCurveTo(x - sd, y - h * 1.9, x + b, y + .2); f.quadraticCurveTo(x, y + h * 1.35, x - b, y + 1); f.closePath();
      figForm(c, f, '#fffdf8', 0, () => { c.beginPath(); c.arc(x + .6, y - .6, r, 0, 7); c.fillStyle = P.iris; c.fill(); c.beginPath(); c.arc(x + .6, y - .6, r * .5, 0, 7); c.fillStyle = '#1d1426'; c.fill(); c.beginPath(); c.arc(x - r * .3, y - r * .55, r * .27, 0, 7); c.fillStyle = '#fff'; c.fill(); });
      c.beginPath(); c.moveTo(x - b, y + 1); c.quadraticCurveTo(x - sd, y - h * 1.9, x + b, y + .2); figLinje(c, null, FIG.OUT, m ? 2.2 : 2.8);
      if (!m) { c.beginPath(); c.moveTo(x + sd * b, y + .4); c.lineTo(x + sd * (b + 3.4), y - 2.4); figLinje(c, null, FIG.OUT, 2); }
    } else {
      // litet ansikte: mörka ögon med en glans
      c.beginPath(); c.ellipse(x, y - 1, 5.2, 6.6, 0, 0, 7); c.fillStyle = '#22172e'; c.fill();
      c.beginPath(); c.arc(x - 1.6, y - 3.4, 1.9, 0, 7); c.fillStyle = '#fff'; c.fill();
      if (!m) { c.beginPath(); c.moveTo(x + sd * 4.6, y - 4); c.lineTo(x + sd * 8.4, y - 6.4); figLinje(c, null, FIG.OUT, 2.4); }
    }
  }
  // bryn
  const by = detalj ? -60.6 - (m ? 0 : 1.4) : -59 - (m ? 0 : 1);
  for (const sd of [-1, 1]) {
    const x = sd * 16 + T, y = by;
    figYta(c, figKurva(m ? [[x - sd * 9.5, y + 1.6], [x - sd * 8, y - 1.8], [x + sd * 3, y - 3.8], [x + sd * 11, y + .6], [x + sd * 3, y + .4]] : [[x - sd * 8.5, y + 1.4], [x - sd * 7.5, y - .8], [x + sd * 3, y - 3], [x + sd * 10, y + 1], [x + sd * 3, y - .8]]), fDk(P.har === '#f4f1ea' ? '#8d8d99' : P.har, .22));
  }
  if (H) H.fram(c, P.har, w);
  if (P.glas) { c.strokeStyle = '#3a2c3a'; c.lineWidth = Math.max(2.4, w * .8); for (const sd of [-1, 1]) { c.beginPath(); c.roundRect(sd * 15.8 + T - 12, -55, 24, 19, 8); c.stroke(); } }
}
function figMun(c, P, m, T, detalj, w) {
  const ut = P.uttryck || 'glad', lapp = m ? figMix(P.hud, '#b04a4a', .34) : P.lapp, mb = m ? 10.5 : 9.5;
  if (ut === 'ledsen' || ut === 'arg') { c.beginPath(); c.moveTo(T - 8, -11); c.quadraticCurveTo(T, -17, T + 8, -11); figLinje(c, null, fDk(P.hud, .6), Math.max(2.2, w * .9)); return; }
  if (!detalj) { c.beginPath(); c.moveTo(T - 8, -16); c.quadraticCurveTo(T, -9, T + 8, -16); figLinje(c, null, fDk(P.hud, .62), Math.max(2.6, w)); return; }
  const f = new Path2D(); f.moveTo(T - mb, -14.6); f.quadraticCurveTo(T - 4, -17.6, T, -16.2); f.quadraticCurveTo(T + 4, -17.6, T + mb, -14.9); f.quadraticCurveTo(T + 1, m ? -8.6 : -7.2, T - mb, -14.6); f.closePath();
  figYta(c, f, lapp);
  c.beginPath(); c.moveTo(T - mb - 1, -15); c.quadraticCurveTo(T - 4, -12.6, T, -13.3); c.quadraticCurveTo(T + 5, -12.6, T + mb + 1, -15.8); figLinje(c, null, fDk(lapp, .6), 1.6);
}

// ---- hela figuren -------------------------------------------------------------------------------------
function figRita(c, s, x, y, S) {
  const zH = ROR.z, rH = ROR.real; ROR.z = null; ROR.real = false;
  const L = wornLook(s), g = figG(s), M = FIG_MATT[g], ST = FIG.STOR[FIG.prov], k = ST.k, F = FIG_FORM[L.body] || FIG_FORM.mellan;
  const skin = SKINS[L.skin % SKINS.length], hair = HAIRC[L.hc % HAIRC.length], cloth = CLOTHC[L.oc % CLOTHC.length], pants = CLOTHC[(L.pc ?? 8) % CLOTHC.length], OF = L.outfit;
  const sdx = s.dir[0] - s.dir[1], sdy = s.dir[0] + s.dir[1], back = sdy < -0.05, flip = sdx < 0, pose = s.pose, sit = pose === 'sit' || pose === 'swing';
  const Y = f => M.Yt + f * M.Bk;
  c.save(); c.translate(x, y);
  c.beginPath(); c.ellipse(0, 0, 11 * S * k / .37, 4.6 * S * k / .37, 0, 0, 7); c.fillStyle = 'rgba(40,30,60,.2)'; c.fill();
  c.scale(flip ? -S : S, S);
  const J = rorPose(s, zH != null ? zH : sit ? 20 : 0, rH);
  const mx = back !== flip ? -1 : 1, FYs = back ? -ROR.FY : ROR.FY;
  const PX = p => mx * p[0] + p[2] * ROR.FX, PY = p => -p[1] + p[2] * FYs, Pt = p => [PX(p), PY(p)];
  const tr = c.getTransform(), scr = Math.hypot(tr.a, tr.b);             // bildpunkter per spelenhet
  const lw = Math.max(1.25 * k, 1.2 / scr), lwF = lw / k, detalj = 165 * k * scr >= FIG.DETALJ;
  // kläderna
  const dress = DRESSY.has(OF) || OF === 'festklanning', kjol = OF === 'kjol', bareLegs = SKIN_LEGS.has(OF) || !!L.shorts || SHORTS_OF.has(OF);
  const legC = CLOTH_LEGS.has(OF) ? cloth : pants, shoeC = shoeOf(OF, cloth, skin), shorts = !!L.shorts || SHORTS_OF.has(OF), shortsC = OF === 'badbyxor' || OF === 'surfshorts' ? cloth : pants;
  const jacka = !!L.coat || OF === 'jacka' || OF === 'jeansjacka' || OF === 'kavaj' || OF === 'dunjacka' || OF === 'cardigan';
  const jackC = L.coat ? CLOTHC[(L.cc ?? 5) % CLOTHC.length] : cloth, topC = jacka && !L.coat ? '#f3ede0' : BARE_TORSO.has(OF) ? skin : cloth;
  const sleeve = jacka ? 'long' : NO_SLEEVE.has(OF) ? 'none' : SHORT_SLEEVE.has(OF) ? 'short' : 'long', armC = jacka ? jackC : topC;
  const byst = g === 'k' && !back;
  // ben: höft–knä–(mitt)–vrist
  const ben = i => {
    const Pl = i ? J.pel1 : J.pel0, K = i ? J.kn1 : J.kn0, A = i ? J.an1 : J.an0, far = i === farI;
    const p0 = Pt(Pl), p1 = Pt(K), p3 = Pt(A), p2 = [p1[0] + (p3[0] - p1[0]) * .58, p1[1] + (p3[1] - p1[1]) * .58];
    const naken = (dress || kjol) && !sit ? true : bareLegs, wv = (naken ? M.bar : M.ben).map(v => v * k * F.lem), col = naken ? skin : legC, mk = v => far ? fDk(v, .1) : v;
    // skon: hälen bakom vristen, tån framåt i figurens riktning
    const fx = ROR.FX, fy = FYs, ned = M.ankle * k * .55, a = [p3[0] - fx * 6 * k, p3[1] + ned - fy * 6 * k], b = [p3[0] + fx * 17 * k, p3[1] + ned + fy * 17 * k];
    const sw = 9.6 * k * M.hand, sko = figLem([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], [sw * .95, sw, sw * .82]);
    if (!back) figForm(c, figKurva(sko), mk(shoeC), lw, () => figYta(c, figKurva(figFlytt(sko, 0, sw * .42)), fDk(shoeC, .45)));
    figLemRita(c, [p0, p1, p2, p3], wv, mk(col), lw);
    if (shorts) { const q = [p0[0] + (p1[0] - p0[0]) * .55, p0[1] + (p1[1] - p0[1]) * .55]; figLemRita(c, [p0, q], [M.ben[0] * k * F.lem * 1.06, M.ben[1] * k * F.lem * 1.1], mk(shortsC), lw); }
    if (back) figForm(c, figKurva(sko), mk(shoeC), lw);
  };
  // arm: axel–armbåge–handled och handen
  const arm = i => {
    const Sh = Pt(i ? J.sh1 : J.sh0), E = Pt(i ? J.el1 : J.el0), H = Pt(i ? J.ha1 : J.ha0), aw = M.arm.map(v => v * k * F.lem);
    const mid = [(Sh[0] + E[0]) / 2, (Sh[1] + E[1]) / 2], m2 = [(E[0] + H[0]) / 2, (E[1] + H[1]) / 2];
    // handen följer underarmen
    const dx = H[0] - E[0], dy = H[1] - E[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, hl = 13.5 * k * M.hand, hw = 7.6 * k * M.hand;
    const hp = figLem([[H[0] - ux * hl * .1, H[1] - uy * hl * .1], [H[0] + ux * hl * .5, H[1] + uy * hl * .5], [H[0] + ux * hl, H[1] + uy * hl]], [hw * .9, hw * 1.08, hw * .55]); hp[2].length = 2; hp[3].length = 2;
    figForm(c, figKurva(hp), skin, lw * .9);
    if (sleeve === 'long') { figLemRita(c, [Sh, mid, E, m2, H], [aw[0] + .5 * k, (aw[0] + aw[1]) / 2 + .6 * k, aw[1] + .6 * k, (aw[1] + aw[2]) / 2 + .6 * k, aw[2] + .8 * k], armC, lw, .26); return; }
    figLemRita(c, [Sh, mid, E, m2, H], [aw[0], (aw[0] + aw[1]) / 2, aw[1] * .92, (aw[1] + aw[2]) / 2 * .9, aw[2] * .9], skin, lw, .2);
    if (sleeve === 'short') { const e2 = [Sh[0] + (E[0] - Sh[0]) * .62, Sh[1] + (E[1] - Sh[1]) * .62]; figLemRita(c, [Sh, mid, e2], [aw[0] + 1.6 * k, aw[0] + 1.4 * k, aw[0] + 1.6 * k], armC, lw, .26); }
  };
  // sittande i klänning eller kjol: tyget ligger över båda låren till knäna
  const knaKjol = col => {
    const r = M.ben[0] * k * .62, pts = [];
    for (const p of [J.pel0, J.pel1, J.kn0, J.kn1]) { const x = PX(p), y = PY(p); for (let a = 0; a < 8; a++) pts.push([x + Math.cos(a * .785) * r, y + Math.sin(a * .785) * r]); }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
    for (const p of pts) { while (lo.length > 1 && kr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of pts.reverse()) { while (hi.length > 1 && kr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    const P = figKurva(lo.slice(0, -1).concat(hi.slice(0, -1)));
    figForm(c, P, col, lw, () => { c.save(); c.translate(r * .9, 0); figYta(c, figKurva(lo.slice(0, -1).concat(hi.slice(0, -1))), fDk(col, .2)); c.restore(); });
  };
  const bakom = i => { const H = i ? J.ha1 : J.ha0; return (back ? -H[2] : H[2]) < -3; };
  const farI = sdx >= 0 ? 1 : 0;
  // kroppens ram: följer ryggen (lutning, vridning), förlagans enheter med höftleden i (0, -hip)
  const iKropp = f => {
    c.save();
    const a = mx * J.ux[0] + J.ux[2] * ROR.FX, b = -J.ux[1] + J.ux[2] * FYs, cx = mx * J.uy[0] + J.uy[2] * ROR.FX, cy = -J.uy[1] + J.uy[2] * FYs;
    c.transform(a * mx, b * mx, -cx, -cy, PX(J.hip), PY(J.hip)); c.scale(k, k); c.translate(0, M.hip); f(); c.restore();
  };
  // huvudet: hakan under huvudets mitt, lutar med halsen
  const ux = mx * J.uy[0] + J.uy[2] * ROR.FX, uy = -J.uy[1] + J.uy[2] * FYs, hA = Math.atan2(ux, -uy) * .5 - mx * J.hd[2], sH = M.hh * k * ST.hu / 100;
  const huvud = () => {
    c.save(); c.translate(PX(J.head), PY(J.head)); c.rotate(hA); c.translate(0, M.hh * k / 2); c.scale(sH, sH);
    const hc = FIG_HARFORM[L.hair], P = { g, hud: skin, har: hair, iris: EYEC[(L.eye || 0) % EYEC.length], lapp: L.makeup === 'lappstift' ? '#c8544f' : figMix(skin, '#c8544f', .45),
      frisyr: hc === undefined ? 'sida' : hc, skagg: L.beard ? hair : null, fraknar: !!L.freckles, glas: !!L.glasses, sover: s.anim === 'sleep',
      uttryck: s.crying ? 'ledsen' : s.emo === 'arg' ? 'arg' : (s.emo === 'ledsen' || s.emo === 'nere') ? 'ledsen' : 'glad' };
    figHuvud(c, P, back, detalj, lw / sH, false); c.restore();
  };
  // överkroppen
  const torso = () => iKropp(() => {
    const ax = M.ax * F.w, mid = M.mid * F.mid, hof = M.hof * F.hof, br = M.brost * F.br, hal = M.hal;
    // hals
    const hb = M.hals; figForm(c, figKurva([[-hb, Y(-.05), 1], [hb, Y(-.05), 1], [hb + .4, Y(.05)], [hb + 5, Y(.1), 1], [-hb - 5, Y(.1), 1], [-hb - .4, Y(.05)]]), skin, lwF, () => figYta(c, figKurva([[-hb - 2, Y(-.07)], [hb + 2, Y(-.07)], [hb + 5, Y(.08)], [0, Y(.045)], [-hb, Y(.02)]]), fDk(skin, .28)));
    // byxornas överdel (under tröjan): höften till grenen
    if (!dress) { const gr = sit ? .47 : .53, pc = kjol ? pants : bareLegs && !SHORTS_OF.has(OF) && !L.shorts ? skin : legC;
      figForm(c, figKurva([[-hof - .4, Y(.36), 1], [hof + .4, Y(.36), 1], [hof + .8, Y(.44)], [hof - 1, Y(gr - .01), 1], [1.4, Y(gr), 1], [0, Y(gr - .025), 1], [-1.4, Y(gr), 1], [-hof + 1, Y(gr - .01), 1], [-hof - .8, Y(.44)]]), pc, lwF, () => figYta(c, figKurva([[hof * .45, Y(.3)], [hof + 4, Y(.3)], [hof + 4, Y(.56)], [hof * .6, Y(.56)]]), fDk(pc, .24)));
      if (kjol) figForm(c, figKurva([[-hof - .6, Y(.4), 1], [hof + .6, Y(.4), 1], [hof + 5, Y(sit ? .5 : .62), 1], [0, Y(sit ? .51 : .63)], [-hof - 5, Y(sit ? .5 : .62), 1]]), pants, lwF, () => figYta(c, figKurva([[hof * .4, Y(.38)], [hof + 8, Y(.38)], [hof + 8, Y(.7)], [hof * .6, Y(.7)]]), fDk(pants, .22)));
    }
    let P;
    if (dress) { const ned = sit ? .5 : .68, h = [[hal, Y(.05), 1], [ax - 4, Y(.085)], [ax - 2.6, Y(.13)], [br - .4, Y(.2)], [mid + 2.2, Y(.255)], [mid, Y(.305), 1], [hof + 1.5, Y(.42)], [hof + (sit ? 4 : 7), Y(ned), 1]];
      P = figKurva([[0, Y(back ? .03 : M.urr + .02), 1], ...h, [0, Y(ned + .015)], ...[...h].reverse().map(([x, y, q]) => [-x, y, q])]);
    } else { const ned = .425, h = [[hal, Y(.05), 1], [ax - 4, Y(.085)], [ax - 2.6, Y(.13)], [g === 'm' ? Math.min(br, ax - 1.6) : br - .4, Y(.22)], [mid, Y(.31)], [hof, Y(ned), 1]];
      P = figKurva([[0, Y(back ? .03 : M.urr), 1], ...h, ...[...h].reverse().map(([x, y, q]) => [-x, y, q])]); }
    figForm(c, P, topC, lwF, () => {
      figYta(c, figKurva([[9, Y(0)], [40, Y(0)], [40, Y(.75)], [8, Y(.75)], [6, Y(.36)], [11, Y(.2)]]), fDk(topC, .21));
      if (dress) { figYta(c, new Path2D(`M-30 ${Y(.295)}h60v3.6h-60z`), fDk(topC, .45)); for (const [xx, f] of [[-10, .68], [-2, .67], [8, .68]]) figLinje(c, figKurva([[xx * .5, Y(.33)], [xx * .8, Y(.5)], [xx * 1.3, Y(f)]], false), fDk(topC, .4), 1); }
      if (OF === 'randig') { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.3; c.beginPath(); for (let f = .13; f < .42; f += .045) { c.moveTo(-30, Y(f)); c.quadraticCurveTo(0, Y(f) + 3, 30, Y(f)); } c.stroke(); }
      if (byst && FIG_VUXEN.has(s.stage)) figByst(c, s, L, topC, Y, OF);
      if (!back) { c.beginPath(); c.moveTo(-hal, Y(.05)); c.quadraticCurveTo(0, Y(M.urr * 2 - .046), hal, Y(.05)); figLinje(c, null, fLt(topC, .25), 1.8); }
    });
    if (jacka && back) { const ned = L.coat ? .52 : .455, h = [[7, Y(.03), 1], [ax - 4, Y(.078)], [ax - 2.4, Y(.13)], [br + 2.6, Y(.22)], [mid + 3.6, Y(.31)], [hof + 3, Y(ned), 1]];
      figForm(c, figKurva([...h, ...[...h].reverse().map(([x, y, q]) => [-x, y, q])]), jackC, lwF, () => figYta(c, figKurva([[15, Y(0)], [40, Y(0)], [40, Y(.7)], [13, Y(.7)], [11.5, Y(.34)], [16, Y(.2)]]), fDk(jackC, .22))); }
    else if (jacka) for (const sd of [-1, 1]) {
      const ned = L.coat ? .52 : .455, Pj = figKurva([[sd * 7, Y(.035), 1], [sd * (ax - 4), Y(.078)], [sd * (ax - 2.4), Y(.13)], [sd * (br + 2.6), Y(.22)], [sd * (mid + 3.6), Y(.31)], [sd * (hof + 3), Y(ned), 1], [sd * (back ? 0 : 8.2), Y(ned + .008), 1], [sd * (back ? 0 : 7), Y(.3)], [sd * (back ? 0 : 8), Y(.17)]].map((q, j) => back && j === 0 ? [0, Y(.03), 1] : q));
      figForm(c, Pj, jackC, lwF, sd > 0 ? () => figYta(c, figKurva([[15, Y(0)], [40, Y(0)], [40, Y(.7)], [13, Y(.7)], [11.5, Y(.34)], [16, Y(.2)]]), fDk(jackC, .22)) : null);
      if (!back) { figForm(c, new Path2D(`M${sd * 6} ${Y(.022)}L${sd * 12.5} ${Y(.066)}L${sd * 10} ${Y(.12)}L${sd * 6.4} ${Y(.085)}Z`), fLt(jackC, .12), lwF * .85);
        if (!L.coat) { const q = new Path2D(); q.roundRect(sd > 0 ? 10 : -17, Y(.19), 7, 8, 1); figForm(c, q, sd > 0 ? fDk(jackC, .12) : fLt(jackC, .1), lwF * .7); } }
    }
  });
  // ordningen: framifrån hår bakom huvudet, armar bakom, ben, kropp, armar, huvud. Bakifrån huvudet sist (håret över ryggen).
  if (!back) { c.save(); c.translate(PX(J.head), PY(J.head)); c.rotate(hA); c.translate(0, M.hh * k / 2); c.scale(sH, sH); const hc = FIG_HARFORM[L.hair], H = FIG_HAR[hc === undefined ? 'sida' : hc]; if (H && H.bak) H.bak(c, hair, lw / sH); c.restore(); }
  for (const i of [farI, 1 - farI]) if (bakom(i)) arm(i);
  for (const i of [farI, 1 - farI]) ben(i);
  if (sit && (dress || kjol)) knaKjol(dress ? cloth : pants);
  torso();
  for (const i of [farI, 1 - farI]) if (!bakom(i)) arm(i);
  huvud();
  c.restore();
}
// bysten (vuxna kvinnor, framifrån): skugga under och en ljus linje ovanför, i klädernas färg
function figByst(c, s, L, f, Y, OF) {
  const liten = /hoodie|cardigan|jacka|dunjacka|morgonrock/.test(OF), st = ({ smal: .86, mellan: 1, rund: 1.16 }[L.body] || 1) * (.94 + ((s.id || 0) * 7.31 % 1) * .12) * (liten ? .8 : 1);
  for (const sd of [-1, 1]) {
    const x = sd * 6.9 * st + .8, y = Y(.205), b = 6.6 * st, P = new Path2D();
    P.moveTo(x - b, y - 1); P.quadraticCurveTo(x - b * .7, y + 6.6 * st, x + .4, y + 7 * st); P.quadraticCurveTo(x + b * .85, y + 6.4 * st, x + b, y - 1.5); P.quadraticCurveTo(x + b * .7, y + 3.6 * st, x, y + 3.9 * st); P.quadraticCurveTo(x - b * .7, y + 3.6 * st, x - b, y - 1); P.closePath();
    figYta(c, P, fDk(f, .34));
    c.beginPath(); c.moveTo(x - 3.4 * st, y - 4.6 * st); c.quadraticCurveTo(x - 1, y - 6.6 * st, x + 1.8 * st, y - 6 * st); figLinje(c, null, fLt(f, .3), 1.3, .7);
  }
}
// spelets drawSim ritar de nya figurerna när provet är på (3D-vyns delar ritas fortfarande av den gamla)
{ const d0 = drawSim; drawSim = function (c, s, x, y, S) { return figNy(s) && !s._part ? figRita(c, s, x, y, S) : d0(c, s, x, y, S); }; }
