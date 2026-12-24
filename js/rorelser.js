'use strict';
// ============================================================================================
// Rörelseskelettet: räknar ut posen (höfter, rygg, huvud, axlar, armbågar, händer, knän och fötter)
// som både 2D (drawSim i render.js) och 3D (f3Sim i fp3sim.js) ritar. Rörelserna ligger som data i
// js/rorelsedata.js. Fyra lager (ben, kropp, armar, huvud) som var för sig tonar över till nästa
// rörelse på ca 0,2 s. Händer och fötter kan låsas mot en punkt (armbåge och knä räknas ut).
// Gångtakten följer hur långt figuren flyttar sig. Allt läge finns bara i minnet, inget sparas.
// ============================================================================================
const RK = { rx: 0, ry: 1, rz: 2, hip: 3, sp: 4, sr: 5, sy: 6, hp: 7, hy: 8, hr: 9, a0p: 10, a0r: 11, a0e: 12, a1p: 13, a1r: 14, a1e: 15,
  l0p: 16, l0r: 17, l0k: 18, l1p: 19, l1r: 20, l1k: 21, h0w: 22, h0x: 23, h0y: 24, h0z: 25, h1w: 26, h1x: 27, h1y: 28, h1z: 29,
  f0w: 30, f0x: 31, f0y: 32, f0z: 33, f1w: 34, f1x: 35, f1y: 36, f1z: 37 };
const RN = 38;
const ROR_MASK = {
  ben: [0, 1, 2, 3, 16, 17, 18, 19, 20, 21, 30, 31, 32, 33, 34, 35, 36, 37], kropp: [4, 5, 6],
  armar: [10, 11, 12, 13, 14, 15, 22, 23, 24, 25, 26, 27, 28, 29], huvud: [7, 8, 9]
};
const ROR = { st: new WeakMap(), fake: new Map(), sweep: 0, par: new WeakMap(), lugn: false, T: .22, FX: 32 / 45, FY: 16 / 45, m: {}, vila: new Float32Array(RN) };
try { const mq = matchMedia('(prefers-reduced-motion: reduce)'); ROR.lugn = mq.matches; if (mq.addEventListener) mq.addEventListener('change', e => { ROR.lugn = e.matches; }); } catch (e) { }
for (const k in ROR_VILA) ROR.vila[RK[k]] = ROR_VILA[k];

// ---- rörelserna från data: spår per kanal (tid, värde) ------------------------------------------
function rorKompilera(namn, D, inKeys) {
  const m = { namn, D, lag: D.lag || ROR_LAGER, inDur: 0, loop: D.loop || 1, spar: [], brus: [], bas: new Float32Array(ROR.vila) };
  const fast = (arr, off, w) => { if (!arr) return; arr.forEach((p, i) => { if (!p) return; const o = off + i * 4; m.bas[o] = w ?? 1; m.bas[o + 1] = p[0]; m.bas[o + 2] = p[1] === 'golv' ? 0 : p[1]; m.bas[o + 3] = p[2]; }); };
  fast(D.fot, RK.f0w); fast(D.hand, RK.h0w, D.handw);
  const keys = [];
  const IN = inKeys || D.in;
  if (IN) { for (const [t, v] of IN) keys.push([t, v]); m.inDur = IN[IN.length - 1][0]; }
  const L = D.keys || [];
  for (const [t, v] of L) keys.push([m.inDur + t, v]);
  const spar = new Map();
  for (const [t, v] of keys) for (const k in v) { const i = RK[k]; if (i == null) continue; if (!spar.has(i)) spar.set(i, []); spar.get(i).push(t, v[k]); }
  // slingan sluts: samma värde vid slutet som vid början av slingan
  for (const k in (L[0] || [0, {}])[1]) { const i = RK[k]; if (i == null) continue; spar.get(i).push(m.inDur + m.loop, L[0][1][k]); }
  for (const [i, a] of spar) m.spar.push({ i, a: Float32Array.from(a) });
  // brus [storlek, Hz, fas, ren]: ren = en ren sinus (cirklar, trampa), annars två blandade (lugnt, oregelbundet)
  for (const k in D.brus || {}) { const i = RK[k]; if (i == null) continue; const [amp, hz, fas, ren] = D.brus[k]; m.brus.push(i, amp, hz * Math.PI * 2, (fas || 0) + (ren ? 1000 : 0)); }
  return m;
}
function rorM(namn, fran) {
  const D = ROR_RORELSER[namn]; if (!D) return null;
  const inF = fran && D.inFran && D.inFran[fran], k = inF ? namn + '<' + fran : namn; let m = ROR.m[k]; if (m !== undefined) return m;
  return ROR.m[k] = rorKompilera(k, D, inF || null);
}
const rorMjuk = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
function rorSpar(a, t) {
  const n = a.length; if (t <= a[0]) return a[1]; if (t >= a[n - 2]) return a[n - 1];
  for (let j = 2; j < n; j += 2) if (t <= a[j]) { const t0 = a[j - 2], t1 = a[j]; return a[j - 1] + (a[j + 1] - a[j - 1]) * rorMjuk((t - t0) / (t1 - t0 || 1)); }
  return a[n - 1];
}
// en rörelses kanaler vid tiden tau (bara de kanaler som hör till lagret)
// off förskjuter slingan (så att två personer aldrig står i takt)
function rorEval(m, tau, off, ut, mask, seed, golv, s, st) {
  const tc = tau < m.inDur ? tau : m.inDur + (tau - m.inDur + off) % m.loop;
  for (const i of mask) ut[i] = m.bas[i];
  for (const sp of m.spar) if (ROR.inMask[sp.i] === ROR.lagNr) ut[sp.i] = rorSpar(sp.a, tc);
  for (let j = 0; j < m.brus.length; j += 4) {
    const i = m.brus[j]; if (ROR.inMask[i] !== ROR.lagNr) continue; const f = m.brus[j + 3];
    if (f >= 999) ut[i] += m.brus[j + 1] * Math.sin(tau * m.brus[j + 2] + f - 1000);
    else if (!ROR.lugn) ut[i] += m.brus[j + 1] * (Math.sin(tau * m.brus[j + 2] + seed + f) * .7 + Math.sin(tau * m.brus[j + 2] * .53 + seed * 1.7) * .3);
  }
  if (m.D.par && ROR_PAR[m.D.par]) ROR_PAR[m.D.par](ut, s, st, tau);
}
ROR.inMask = new Int8Array(RN).fill(-1);
ROR_LAGER.forEach((L, n) => { for (const i of ROR_MASK[L]) ROR.inMask[i] = n; });

// ---- gång och spring (räknas fram, parametrarna i ROR_GANG) ----------------------------------------
const ROR_GP = {};
// kroppens mått för en person (figur.js ger de nya figurerna egna mått). B.n skiljer måtten åt i minnet.
function rorKropp(s) { return ROR_KROPP; }
function rorGang(stage, sort, B = ROR_KROPP) {
  const k = sort + stage + (B.n || ''); if (ROR_GP[k]) return ROR_GP[k];
  const P = { ...ROR_GANG[sort] }, mod = ROR_GANG[stage];
  if (mod) for (const q in mod) P[q] = q === 'luta' ? mod[q] : P[q] * mod[q];
  const L = B.thigh + B.shin; P.L = L * .985;
  if (B !== ROR_KROPP) P.lyft *= L / (ROR_KROPP.thigh + ROR_KROPP.shin);   // längre ben lyfter foten högre
  // steglängden: kortast det som ser lugnt ut, längst det benen når (den går upp med farten)
  P.steg = 2 * L * Math.sin(P.utslag) / (2 * P.stod); P.max = 2 * L * Math.sin(P.maxUtslag) / (2 * P.stod);
  return ROR_GP[k] = P;
}
// Fötterna sätts ut i marken och står still medan de bär (stödfas, andelen stod av varvet), och lyfts och
// förs fram under svingfasen. Benen räknas med IK mot fötterna, så att de aldrig glider. S = steglängden.
// Höften går upp mitt i steget och ner när benen står isär (som en pendel), aldrig högre än benen når.
function rorGangEval(ut, P, fas, lag, S, B = ROR_KROPP) {
  const lugn = ROR.lugn, cosF = Math.cos(fas), u0 = (fas / (Math.PI * 2)) % 1, D = P.stod;
  if (lag === 0) {
    let h = 99;
    for (let i = 0; i < 2; i++) {
      const u = (u0 + i * .5) % 1; let z, y;
      if (u < D) { const q = u / D; z = S * D * (1 - 2 * q); y = 0; h = Math.min(h, Math.sqrt(Math.max(0, P.L * P.L - z * z))); }
      else { const q = (u - D) / (1 - D); z = S * D * (2 * rorMjuk(q) - 1); y = P.lyft * Math.sin(Math.PI * q); }
      const o = RK.f0w + i * 4; ut[o] = 1; ut[o + 1] = (i ? 1 : -1) * 3.6; ut[o + 2] = y; ut[o + 3] = z + .6;
      ut[RK.l0p + i * 3] = Math.asin(Math.max(-1, Math.min(1, z / P.L))); ut[RK.l0r + i * 3] = 0; ut[RK.l0k + i * 3] = .15;
    }
    // ingen fot i marken (spring): flygfasen lyfter
    if (h > 98) h = Math.sqrt(P.L * P.L - (S * D) * (S * D)) + (lugn ? 0 : P.flyg * Math.sin(Math.PI * Math.min(1, Math.abs(((u0 + .25) % .5) - .25) * 4)));
    ut[RK.hip] = ROR_KROPP.hip; ut[RK.ry] = Math.min(h * P.sank + B.ankle - B.hip, P.flyg && !lugn ? P.flyg : 0); ut[RK.rz] = 0;
    // tyngden över den bärande foten
    ut[RK.rx] = lugn ? 0 : -P.vagg * Math.sin(fas + Math.PI / 2 - Math.PI * D);
  } else if (lag === 1) {
    ut[RK.sp] = P.luta; ut[RK.sy] = lugn ? 0 : -P.vrid * cosF; ut[RK.sr] = 0;
  } else if (lag === 2) {
    const k = lugn ? .4 : 1;
    ut[RK.a0p] = -P.arm * k * cosF; ut[RK.a1p] = P.arm * k * cosF; ut[RK.a0r] = .12; ut[RK.a1r] = .12;
    ut[RK.a0e] = P.armbage + .3 * Math.max(0, cosF); ut[RK.a1e] = P.armbage + .3 * Math.max(0, -cosF); ut[RK.h0w] = 0; ut[RK.h1w] = 0;
  } else {
    ut[RK.hp] = lugn ? 0 : P.huvud * Math.cos(fas * 2); ut[RK.hy] = lugn ? 0 : P.vrid * .5 * cosF; ut[RK.hr] = 0;
  }
}
// ---- två figurer: händernas mål på den andra (i den egna figurens koordinater) ------------------------
// annan: den andra gör något annat (en tröstande hand på någon som bara står där)
function rorParPos(s, st, annan) {
  const P = ROR.par.get(s); let o = P && P.o;
  if (!o || (o.anim !== s.anim && !(annan && present(o) && Math.hypot(o.x - s.x, o.y - s.y) < 2))) { o = null; if (typeof G !== 'undefined' && G && G.sims) { let bd = 1.6; for (const x of G.sims) { if (x === s || x.anim !== s.anim || !present(x)) continue; const d = Math.hypot(x.x - s.x, x.y - s.y); if (d < bd) { bd = d; o = x; } } } }
  if (!o) return null;
  const so = ROR.st.get(o), ox = so && so.wx != null ? so.wx : o.x + (o.gx || 0), oy = so && so.wx != null ? so.wy : o.y + (o.gy || 0);
  const d = s.dir || [0, 1], n = Math.hypot(d[0], d[1]) || 1, d0 = d[0] / n, d1 = d[1] / n, dx = ox - st.wx, dy = oy - st.wy, k = 45 / st.St;
  const Lo = typeof wornLook === 'function' ? wornLook(o) : {};
  st.pp.z = (dx * d0 + dy * d1) * k; st.pp.x = (dx * d1 - dy * d0) * k;
  st.pp.nara = ox + oy > st.wx + st.wy;      // den andra står närmare kameran (ritas efter)
  st.pp.k = ((STAGES[o.stage] || {}).s || 1) / st.St; const KO = rorKropp(o); st.pp.w = KO.halv ? KO.halv(Lo.body) : ({ smal: 14, mellan: 17, rund: 22 }[Lo.body] || 17) / 2; st.pp.o = o;
  return st.pp;
}
const ROR_PAR = {
  // kram: bröst mot bröst, huvudena förbi varandra (lutade åt var sitt håll), händerna om den andras sidor och rygg
  kram(ut, s, st) {
    const P = rorParPos(s, st); if (!P) { ut[RK.h0w] = ut[RK.h1w] = 0; return; }
    const k = P.k, so = rorStAv(P.o), oHip = so && so.J.ch ? so.J.hip[1] : ROR_KROPP.hip;
    const chest = (oHip + 12) * k, xc = P.x - ut[RK.rx] * k, w = P.w * k * .85, zt = P.z - P.w * .72 * k * .25;
    ut[RK.h0x] = xc - w; ut[RK.h0y] = chest + 2; ut[RK.h0z] = zt;
    ut[RK.h1x] = xc + w; ut[RK.h1y] = chest - 3; ut[RK.h1z] = zt;
    // längre än den andra: böj på knäna och luta dig ner (en vuxen som kramar ett barn)
    if (k < .88) { ut[RK.hip] -= Math.min(7, (1 - k) * 22); ut[RK.sp] += (1 - k) * .6; }
    // 2D: den som står längst bort ritar sina händer efter den andra (de syns på ryggen), den närmaste döljer dem
    st.J.kram = P.nara ? 1 : 2; st.J.kramO = P.o; st.J.malNy = 1;   // målen räknas från den andras kropp
  },
  // kyss: huvudena möts, händerna håller varandra mellan dem
  kyss(ut, s, st, tau) {
    const P = rorParPos(s, st); if (!P) { ut[RK.h0w] = ut[RK.h1w] = 0; return; }
    const k = P.k, need = (P.z - (st.hr + st.hr * k) + 1) / 2;          // hur långt ansiktet ska fram för att mötas
    ut[RK.sp] += Math.max(-.08, Math.min(.4, Math.asin(Math.max(-1, Math.min(1, need / (ROR_KROPP.neck + 6)))))) * rorMjuk(tau / .5);
    if (k < .88) { ut[RK.hip] -= Math.min(7, (1 - k) * 22); ut[RK.sp] += (1 - k) * .5; }
    const y = (ROR_KROPP.hip + 9) * (1 + k) / 2 - (k < .88 ? 4 : 0);
    ut[RK.h0x] = P.x - 3.5; ut[RK.h0y] = y; ut[RK.h0z] = P.z / 2 - .5;
    ut[RK.h1x] = P.x + 3.5; ut[RK.h1y] = y; ut[RK.h1z] = P.z / 2 - .5;
  },
  // high five: högerhänderna möts mitt emellan, i höjd med den kortares huvud
  highfive(ut, s, st, tau) {
    const P = rorParPos(s, st); if (!P) { ut[RK.h0w] = 0; return; }
    // höjden: över den kortares axel (ledernas läge från förra bilden, i den egna figurens enheter)
    const so = rorStAv(P.o), egen = st.J.ch ? st.J.sh0[1] : 34, an = so && so.J.ch ? so.J.sh0[1] * P.k : egen * P.k;
    ut[RK.h0x] = P.x * .5; ut[RK.h0y] = Math.min(egen, an) + 10; ut[RK.h0z] = P.z / 2 - .6 + ut[RK.h0z];
    st.J.malNy = 1;
  },
  // arm i arm: bredvid varandra. Den ena (lägst id) böjer den inre armen med handen mot magen, den andra
  // stoppar in sin inre hand i armkroken och lägger den på underarmen. Den yttre armen hänger fritt.
  armkrok(ut, s, st) {
    const P = rorParPos(s, st); if (!P) { ut[RK.h0w] = ut[RK.h1w] = 0; return; }
    const i = P.x > 0 ? 1 : 0, sd = i ? 1 : -1, o = i ? 0 : 1, k = P.k, so = rorStAv(P.o), J = st.J;
    const h = RK.h0w + i * 4, axel = J.ch ? J.sh0[1] : 34; ut[h] = 1; ut[RK.h0w + o * 4] = 0;
    const E = so && so.J.ch ? (o ? so.J.el1 : so.J.el0) : null, H = so && so.J.ch ? (o ? so.J.ha1 : so.J.ha0) : null;
    if ((s.id || 0) < (P.o.id || 0) || !E) { ut[h + 1] = sd * 1.5; ut[h + 2] = axel - 11; ut[h + 3] = 7; }
    else { ut[h + 1] = P.x + (E[0] * .45 + H[0] * .55) * k; ut[h + 2] = (E[1] * .45 + H[1] * .55) * k + 1; ut[h + 3] = P.z + (E[2] * .45 + H[2] * .55) * k + 1; }
    ut[RK.a0p + o * 3] = .05; ut[RK.a0r + o * 3] = .1; ut[RK.a0e + o * 3] = .2;
    ut[RK.sr] += sd * .04; ut[RK.hr] += sd * .08;      // lutar sig lite mot den andra
    st.J.malNy = 1;
  },
  // trösta: handen på den andras närmaste axel, huvudet på sned
  trosta(ut, s, st) {
    const P = rorParPos(s, st, true); if (!P) { ut[RK.h0w] = 0; return; }
    const k = P.k, so = rorStAv(P.o), axel = so && so.J.ch ? Math.max(so.J.sh0[1], so.J.sh1[1]) : ROR_KROPP.hip + ROR_KROPP.armY;
    ut[RK.h0w] = 1; ut[RK.h0x] = P.x - P.w * k * .6; ut[RK.h0y] = (axel + 1.5) * k; ut[RK.h0z] = P.z - P.w * k * .45;
    st.J.malNy = 1;
  }
};
// läget (bara i minnet) för en annan figur, om det finns
function rorStAv(o) { return o ? ROR.st.get(o) || ROR.fake.get(o.id + '|' + (o.role || '')) : null; }
// avståndet (figurens enheter) mellan två som kramas eller kysser varandra; gesture() räknar om det till rutor
const ROR_NARA = { hug: 12.5, kiss: 22, hi5: 21, armkrok: 19 };
function rorNara(an, a, b, d) {
  const D = ROR_NARA[an]; if (!D) return null;
  const St = (((STAGES[a.stage] || {}).s || 1) + ((STAGES[b.stage] || {}).s || 1)) / 2;
  return Math.max(0, (d - D * St / 45) / 2);
}
// gesture() i garderob.js ställer två figurer mot varandra: kom ihåg paret (bara i minnet)
function rorPar(a, b) { const t = typeof R !== 'undefined' ? R.time : 0; ROR.par.set(a, { o: b, t0: t }); ROR.par.set(b, { o: a, t0: t }); }

const ROR_BARA = { plate: 1, pizza: 1, book: 1, ingred: 1 };
// ---- vilken rörelse i varje lager ------------------------------------------------------------------
function rorVal(s, st, ut) {
  const sit = s.pose === 'sit' || s.pose === 'swing', walk = !sit && (s.anim === 'walk' || s.pose === 'run') && (st.v > 4 || !st.real);
  let bas = sit ? (s.anim === 'bike' ? 'cykla' : 'sitta') : walk ? (s.pose === 'run' ? 'spring' : 'ga') : s.pose === 'lie' || s.pose === 'bath' ? 'ligga' : 'sta';
  ut[0] = ut[1] = ut[2] = ut[3] = bas;
  let n = ROR_ANIM[s.anim];
  // handlingar vid möblerna: egen rörelse efter handling (och möbel), se ROR_USE
  if (s.anim === 'use' && s.cur) { const id = s.cur.it || s.cur.k, o = s.cur.obj != null && typeof objById === 'function' ? objById(s.cur.obj) : null, D0 = o && OBJ[o.t], u = D0 && ROR_USE[id + '/' + (D0.draw || o.t)]; const v = u != null ? u : ROR_USE[id]; if (v != null) n = v || null; }
  if (n && sit && ROR_RORELSER[n + '_sitt']) n += '_sitt';
  const D = n && ROR_RORELSER[n];
  if (D && !(D.par && !D.parAnnan && !rorParPos(s, st)) && !(D.sitt && !sit)) { for (const L of D.lag) { const i = ROR_LAGER.indexOf(L); if (!(walk && i < 2) && !(sit && i === 0)) ut[i] = n; } }
  else if (s.pose === 'swing') ut[2] = 'gunga';   // händerna på repen
  // bära: händerna håller saken framför sig (gående, stående och sittande), om inte rörelsen redan styr armarna
  if (s.carry && ROR_BARA[s.carry.k] && (ut[2] === 'ga' || ut[2] === 'spring' || ut[2] === 'sta' || ut[2] === 'sitta')) ut[2] = sit ? 'bara_sitt' : 'bara';
}

// ---- tillståndet per figur (bara i minnet) ---------------------------------------------------------
function rorNyttSt(real) {
  const v3 = () => new Float32Array(3);
  const J = { hip: v3(), pel0: v3(), pel1: v3(), kn0: v3(), kn1: v3(), an0: v3(), an1: v3(), sh0: v3(), sh1: v3(), el0: v3(), el1: v3(), ha0: v3(), ha1: v3(),
    neck: v3(), head: v3(), ux: v3(), uy: v3(), uz: v3(), sp: v3(), hd: v3(), str0: 1, str1: 1, bodyW: 17, hr: 12, back: false, wx: 0, wy: 0, wz: 0, ch: null, kram: 0, kramO: null, st: null };
  const st = { real, t: -1, z0: null, J, out: new Float32Array(ROR.vila), tmp: new Float32Array(RN), val: ['sta', 'sta', 'sta', 'sta'],
    lag: ROR_LAGER.map(() => ({ n: null, m: null, t0: 0, tb: -9, prev: new Float32Array(RN) })),
    fas: 0, v: 0, lx: null, ly: null, wx: null, wy: null, wz: 0, ox: 0, oy: 0, oz: 0, o0x: 0, o0y: 0, o0z: 0, gt0: -9, seed: Math.random() * 100, St: 1, dz: 6, hr: 12, pp: { x: 0, z: 0, k: 1, w: 8.5, o: null, nara: false }, sedd: 0, dT: -1, dF: null, dM: null };
  J.st = st; return st;
}
function rorSt(s, real) {
  if (s._ui) { const u = ROR.ui || (ROR.ui = rorNyttSt(false)); for (const Lg of u.lag) Lg.n = null; return u; }
  let st = ROR.st.get(s); if (st) return st;
  if (real) { st = rorNyttSt(true); st.seed = ((s.id || 0) * 7.31) % 100; ROR.st.set(s, st); return st; }
  // kopior (gatan, platser, porträtt): samma läge för samma id
  const k = s.id != null ? s.id + '|' + (s.role || '') : null;
  if (k == null) return ROR.tmp || (ROR.tmp = rorNyttSt(false));
  st = ROR.fake.get(k); if (!st) { st = rorNyttSt(false); st.seed = ((s.id || 0) * 7.31) % 100; ROR.fake.set(k, st); }
  return st;
}

// ---- huvudfunktionen: posen för en figur just nu --------------------------------------------------
// z0 = höjden figuren står eller sitter på (z-enheter). real = figuren i spelet (inte en kopia).
function rorPose(s, z0 = 0, real = false) {
  let st = rorSt(s, real); const now = s._ui ? 0 : (typeof R !== 'undefined' ? R.time : 0), sig = (s.anim || '') + (s.pose || '') + s.stage + (s.look && s.look.body || '') + (rorKropp(s).n || '');
  if (st.t === now && st.z0 === z0 && st.sig === sig && !s._ui) return st.J;
  // små figurer långt ut (utzoomat): räkna om posen högst 15 gånger i sekunden
  if (st.real && st.sig === sig && st.z0 === z0 && now - st.t < .066 && now > st.t && typeof R !== 'undefined' && R.cam && R.cam.z * ((STAGES[s.stage] || {}).s || 1) < .5) return st.J;
  // samma kopia ritad två gånger i samma bild med olika rörelser (bildark, porträtt): rita utan övergång
  if (st.t === now && st.sig !== sig && !st.real) { st = ROR.tmp || (ROR.tmp = rorNyttSt(false)); for (const Lg of st.lag) Lg.n = null; st.t = -1; }
  st.sig = sig;
  // inte ritad på en stund (utanför skärmen): börja i rörelsens slinga, utan start och övergång
  if (st.t >= 0 && now - st.t > 2) for (const Lg of st.lag) Lg.n = null;
  const dt = st.t < 0 ? 0 : Math.max(0, Math.min(.25, now - st.t)); st.t = now; st.z0 = z0; st.sedd = now;
  const St = (STAGES[s.stage] || {}).s || 1; st.St = St;
  const L = typeof wornLook === 'function' ? wornLook(s) : {}, bodyW = { smal: 14, mellan: 17, rund: 22 }[L.body] || 17;
  st.dz = bodyW / 2 * .72; const KB = rorKropp(s); st.hr = KB.hr || (s.stage === 'barn' ? 13 : 12);
  const J = st.J; J.bodyW = bodyW; J.hr = st.hr; J.kram = 0; J.kramO = null; J.malNy = 0; J.B = KB;
  // position: mjuk förflyttning när figuren hoppar (sätter sig, ställer sig nära någon), inte när den går
  const tx = (s.x || 0) + (s.gx || 0), ty = (s.y || 0) + (s.gy || 0);
  if (st.real) {
    if (st.wx == null) { st.lx = tx; st.ly = ty; st.lz = z0; }
    const jx = tx - st.lx, jy = ty - st.ly, jz = z0 - st.lz, d = Math.hypot(jx, jy);
    const gar = s.anim === 'walk' && s.path && s.path.length;
    // ett hopp i läget (sätta sig, resa sig, ställa sig nära någon) glider på 0,45 s i stället (mjukt in och ut)
    if ((!gar && d > .1 && d < 1.8) || (Math.abs(jz) > 6 && Math.abs(jz) < 70)) {
      const g = rorMjuk((now - st.gt0) / .45), kv = 1 - g;
      st.ox = st.ox * kv; st.oy = st.oy * kv; st.oz = st.oz * kv; st.gt0 = now;
      if (!gar && d > .1 && d < 1.8) { st.ox -= jx; st.oy -= jy; }
      if (Math.abs(jz) > 6 && Math.abs(jz) < 70) st.oz -= jz;
      st.o0x = st.ox; st.o0y = st.oy; st.o0z = st.oz;
    }
    // gångtakten: ett steg per steglängd, men aldrig snabbare än maxHz (snabbspolning)
    st.v = dt > 0 ? st.v * .8 + (gar && d < 3 ? d / dt * 45 / St : 0) * .2 : st.v;
    // steglängden växer med farten (upp till vad benen når), takten följer sträckan: fötterna glider inte
    if (gar || s.pose === 'run') {
      const P = rorGang(s.stage, s.pose === 'run' ? 'spring' : 'ga', KB); st.S = Math.max(P.steg, Math.min(P.max, st.v / (2 * P.maxHz)));
      if (s.pose === 'run' && d < .001) st.fas += dt * Math.PI * 2 * 2.6;      // löpbandet: springer på stället
      else if (d < 3) st.fas += Math.min(Math.PI * d * 45 / St / st.S, Math.PI * 2 * 4 * Math.max(dt, .016));
    }
    const kv = 1 - rorMjuk((now - st.gt0) / .45); st.ox = st.o0x * kv; st.oy = st.o0y * kv; st.oz = st.o0z * kv;
    st.lx = tx; st.ly = ty; st.lz = z0;
    st.wx = tx + st.ox; st.wy = ty + st.oy; st.wz = z0 + st.oz;
  } else {
    st.wx = tx; st.wy = ty; st.wz = z0;
    if (s.anim === 'walk' || s.pose === 'run') { const P = rorGang(s.stage, s.pose === 'run' ? 'spring' : 'ga', KB); st.S = P.steg * 1.15; st.fas += dt * Math.PI * 100 / st.S; }
  }
  J.wx = st.wx; J.wy = st.wy; J.wz = st.wz;
  // lager
  rorVal(s, st, st.val);
  // fram: en rörelse vid en möbel flyttar hela figuren några enheter fram mot den, mjukt in och ut
  const Dk = ROR_RORELSER[st.val[1]], fr = Dk && Dk.fram && st.real ? Dk.fram : 0;
  st.fram = st.fram == null || !st.real ? fr : st.fram + (fr - st.fram) * Math.min(1, dt * 4);
  if (st.fram > .01) { const d = s.dir || [0, 1], n = Math.hypot(d[0], d[1]) || 1, k = st.fram * St / 45 / n; J.wx += d[0] * k; J.wy += d[1] * k; }
  // golvet under figuren (fötternas höjd räknas från det): följer den mjuka förflyttningen, så att fötterna
  // står kvar på golvet när figuren sätter sig på eller reser sig från en stol
  const golv = s.pose === 'swing' ? -14 : ((s.pose === 'sit' ? 0 : z0) - st.wz) / St + (s.pose === 'sit' ? .5 : 0);
  J.golv = golv; J.golvSits = s.pose === 'sit' && z0 / St < 11; J.sitBen = s.pose === 'sit' || s.pose === 'swing' || Math.abs(st.oz) > .8;
  const out = st.out, tmp = st.tmp;
  for (let n = 0; n < 4; n++) {
    const Lg = st.lag[n], namn = st.val[n];
    if (Lg.n !== namn) {
      const fran = Lg.n; Lg.prev.set(out); Lg.tb = Lg.n == null || s._ui ? -9 : now; Lg.n = namn; Lg.t0 = fran == null ? now - 30 : now;
      Lg.m = namn === 'ga' || namn === 'spring' ? null : rorM(namn, fran);
    }
    ROR.lagNr = n;
    const tau = now - Lg.t0;
    if (namn === 'ga' || namn === 'spring') { for (const i of ROR_MASK[ROR_LAGER[n]]) tmp[i] = ROR.vila[i]; rorGangEval(tmp, rorGang(s.stage, namn, KB), st.fas, n, st.S || rorGang(s.stage, namn, KB).steg, KB); }
    else if (Lg.m) rorEval(Lg.m, tau, st.seed * 3, tmp, ROR_MASK[ROR_LAGER[n]], st.seed, golv, s, st);
    else for (const i of ROR_MASK[ROR_LAGER[n]]) tmp[i] = ROR.vila[i];
    const T = ROR.T, w = rorMjuk((now - Lg.tb) / T);
    for (const i of ROR_MASK[ROR_LAGER[n]]) out[i] = w >= 1 ? tmp[i] : Lg.prev[i] + (tmp[i] - Lg.prev[i]) * w;
  }
  rorKansla(s, st, out, dt, now);
  rorFK(J, out, s, golv);
  J.ch = out;
  // städa kopiornas läge då och då
  if (now - ROR.sweep > 5) { ROR.sweep = now; for (const [k, v] of ROR.fake) if (now - v.sedd > 10) ROR.fake.delete(k); }
  return J;
}

// ---- känslorna (ROR_KANSLA) och var och ens egen gångstil ------------------------------------------------
const ROR_KBAS = new Set(['sta', 'ga', 'spring', 'sitta']), ROR_KFRI = ['hip', 'sp', 'sr', 'hp', 'hy', 'hr', 'rx', 'a0p', 'a0r', 'a0e', 'a1p', 'a1r', 'a1e'].map(k => RK[k]);
function rorKansla(s, st, out, dt, now) {
  if (s.pose === 'lie' || s.pose === 'bath' || s.stage === 'bebis') return;
  const X = typeof exprOf === 'function' ? exprOf(s) : null, K = ROR_KANSLA[X === 'grater' || X === 'kar' ? X : s.emo] || null;
  const v = st.val, gar0 = v[2] === 'ga' || v[2] === 'spring';
  if (!K && st.kTom && !gar0) return;      // ingen känsla och inget kvar att tona ut
  const bas = [ROR_KBAS.has(v[0]), ROR_KBAS.has(v[1]), ROR_KBAS.has(v[2]), ROR_KBAS.has(v[3])];
  const ny = !st.ko, ko = st.ko || (st.ko = new Float32Array(RN)), w = ny ? 1 : Math.min(1, dt * 2.5);
  let tom = !K; for (const i of ROR_KFRI) { const L = ROR.inMask[i], mal = K && bas[L] && K[ROR_NAMN[i]] || 0; ko[i] += (mal - ko[i]) * w; out[i] += ko[i]; if (Math.abs(ko[i]) > 1e-3) tom = false; }
  st.kTom = tom;
  // armsvingen i gången (känslan och personen: ett frö per figur ger lite olika gång)
  const gar = gar0;
  const egen = .85 + (st.seed * 7.13 % 1) * .3, ka = st.ka == null ? 1 : st.ka, maA = (K && K.arm || 1) * egen; st.ka = ka + (maA - ka) * w;
  if (gar) { out[RK.a0p] *= st.ka; out[RK.a1p] *= st.ka; out[RK.sp] += ((st.seed * 3.71 % 1) - .5) * .06; }
  if (K && K.brus && !ROR.lugn) for (const k in K.brus) { const i = RK[k]; if (i == null || !bas[ROR.inMask[i]]) continue; const [a, hz] = K.brus[k]; out[i] += a * Math.sin(now * hz * 6.283 + st.seed + i); }
}
const ROR_NAMN = []; for (const k in RK) ROR_NAMN[RK[k]] = k;
// ---- framåtkinematik och IK -----------------------------------------------------------------------
const _v = new Float32Array(3), _w = new Float32Array(3), _p = new Float32Array(3), _q = new Float32Array(3);
function rotX(v, a) { const c = Math.cos(a), s = Math.sin(a), y = v[1], z = v[2]; v[1] = y * c - z * s; v[2] = y * s + z * c; }
function rotY(v, a) { const c = Math.cos(a), s = Math.sin(a), x = v[0], z = v[2]; v[0] = x * c + z * s; v[2] = -x * s + z * c; }
function rotZ(v, a) { const c = Math.cos(a), s = Math.sin(a), x = v[0], y = v[1]; v[0] = x * c - y * s; v[1] = x * s + y * c; }
function rorSpin(J, v) { const x = v[0], y = v[1], z = v[2]; v[0] = J.ux[0] * x + J.uy[0] * y + J.uz[0] * z; v[1] = J.ux[1] * x + J.uy[1] * y + J.uz[1] * z; v[2] = J.ux[2] * x + J.uy[2] * y + J.uz[2] * z; }
// två ben (armen eller benet): S = leden, T = målet, a och b = längderna, pol = åt vilket håll leden böjs.
// Kan sträckas (sittande ben) med högst max; svarar med sträckningen.
function rorIK(S, T, a, b, pol, mid, end, max = 1) {
  let dx = T[0] - S[0], dy = T[1] - S[1], dz = T[2] - S[2], d = Math.hypot(dx, dy, dz) || 1e-6, k = 1;
  const ux = dx / d, uy = dy / d, uz = dz / d;
  if (d > a + b) { k = Math.min(max, d / (a + b)); a *= k; b *= k; if (d > a + b) d = (a + b) * .9999; }
  d = Math.max(d, Math.abs(a - b) + .01);
  const ca = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), sa = Math.sqrt(1 - ca * ca);
  // polens riktning vinkelrätt mot S→T
  let px = pol[0] - S[0], py = pol[1] - S[1], pz = pol[2] - S[2]; const pd = px * ux + py * uy + pz * uz; px -= pd * ux; py -= pd * uy; pz -= pd * uz;
  const pn = Math.hypot(px, py, pz) || 1; px /= pn; py /= pn; pz /= pn;
  mid[0] = S[0] + a * (ca * ux + sa * px); mid[1] = S[1] + a * (ca * uy + sa * py); mid[2] = S[2] + a * (ca * uz + sa * pz);
  end[0] = S[0] + ux * d; end[1] = S[1] + uy * d; end[2] = S[2] + uz * d;
  return k;
}
function rorAxel(u, x, y, z, c) { u[0] = x; u[1] = y; u[2] = z; rotX(u, c[RK.sp]); rotZ(u, c[RK.sr]); rotY(u, c[RK.sy]); }
let _J = null;
function rorAdd(o, base, x, y, z) { _v[0] = x; _v[1] = y; _v[2] = z; rorSpin(_J, _v); o[0] = base[0] + _v[0]; o[1] = base[1] + _v[1]; o[2] = base[2] + _v[2]; }
function rorFK(J, c, s, golv) {
  _J = J;
  const B = J.B || ROR_KROPP, elder = s.stage === 'aldre';
  // höften och ryggens riktning. Höftkanalen räknas i standardmåtten (stå 18, sitta 5) och följer benens längd.
  const hk = c[RK.hip], hipY = B === ROR_KROPP || hk <= 5 ? hk : 5 + (hk - 5) * (B.hip - 5) / (ROR_KROPP.hip - 5);
  J.hip[0] = c[RK.rx]; J.hip[1] = hipY + c[RK.ry]; J.hip[2] = c[RK.rz];
  J.sp[0] = c[RK.sp]; J.sp[1] = c[RK.sy]; J.sp[2] = c[RK.sr];
  rorAxel(J.ux, 1, 0, 0, c); rorAxel(J.uy, 0, 1, 0, c); rorAxel(J.uz, 0, 0, 1, c);
  const add = rorAdd;
  // hals och huvud (huvudet vrids kring halsen)
  add(J.neck, J.hip, 0, B.neck, 0);
  _w[0] = 0; _w[1] = B.head - (elder ? 1 : 0); _w[2] = 0; rotX(_w, c[RK.hp]); rotZ(_w, c[RK.hr]); rotY(_w, c[RK.hy]); rorSpin(J, _w);
  J.head[0] = J.neck[0] + _w[0]; J.head[1] = J.neck[1] + _w[1]; J.head[2] = J.neck[2] + _w[2];
  J.hd[0] = c[RK.hp]; J.hd[1] = c[RK.hy]; J.hd[2] = c[RK.hr];
  // armar
  const shx = B.shx != null ? B.shx : J.bodyW / 2 - 1;
  // handmålen i rörelsedatan gäller standardmåtten: andra kroppar (figur.js) flyttar dem lika mycket som axeln flyttats
  const flyttY = B === ROR_KROPP || J.malNy ? 0 : (J.hip[1] + B.armY) - (hk + c[RK.ry] + ROR_KROPP.armY); J.flyttY = flyttY;
  for (let i = 0; i < 2; i++) {
    const sd = i ? 1 : -1, S = i ? J.sh1 : J.sh0, E = i ? J.el1 : J.el0, H = i ? J.ha1 : J.ha0, o = RK.a0p + i * 3, w = c[RK.h0w + i * 4];
    add(S, J.hip, sd * shx, B.armY, 0);
    _v[0] = 0; _v[1] = -1; _v[2] = 0; rotZ(_v, sd * c[o + 1]); rotX(_v, -c[o]); rorSpin(J, _v);
    E[0] = S[0] + _v[0] * B.upper; E[1] = S[1] + _v[1] * B.upper; E[2] = S[2] + _v[2] * B.upper;
    _v[0] = 0; _v[1] = -1; _v[2] = 0; rotZ(_v, sd * c[o + 1]); rotX(_v, -(c[o] + c[o + 2])); rorSpin(J, _v);
    H[0] = E[0] + _v[0] * B.fore; H[1] = E[1] + _v[1] * B.fore; H[2] = E[2] + _v[2] * B.fore;
    if (w > .001) {
      // handen mot målet: armbågen pekar bakåt, nedåt och utåt
      // målet blandas med handens fria läge (inte lederna), så att armen behåller sin längd
      const T = _p, ww = Math.min(1, w), ty = c[RK.h0y + i * 4] + flyttY; T[0] = H[0] + (c[RK.h0x + i * 4] - H[0]) * ww; T[1] = H[1] + (ty - H[1]) * ww; T[2] = H[2] + (c[RK.h0z + i * 4] - H[2]) * ww;
      const pol = _q; pol[0] = S[0] + sd * 8; pol[1] = S[1] - 6; pol[2] = S[2] - 9;
      rorIK(S, T, B.upper, B.fore, pol, E, H);
    }
  }
  // ben (bäckenet följer höften men lutar inte med ryggen). Sitter figuren på golvet (eller nästan) pekar benen rakt fram.
  if (J.golvSits) for (let i = 0; i < 2; i++) { c[RK.l0p + i * 3] = 1.5; c[RK.l0k + i * 3] = 0; c[RK.f0w + i * 4] = 0; }
  for (let i = 0; i < 2; i++) {
    const sd = i ? 1 : -1, P = i ? J.pel1 : J.pel0, K = i ? J.kn1 : J.kn0, A = i ? J.an1 : J.an0, o = RK.l0p + i * 3, w = c[RK.f0w + i * 4];
    P[0] = J.hip[0] + sd * B.pelvis; P[1] = J.hip[1]; P[2] = J.hip[2];
    _v[0] = 0; _v[1] = -1; _v[2] = 0; rotZ(_v, sd * c[o + 1]); rotX(_v, -c[o]);
    K[0] = P[0] + _v[0] * B.thigh; K[1] = P[1] + _v[1] * B.thigh; K[2] = P[2] + _v[2] * B.thigh;
    _v[0] = 0; _v[1] = -1; _v[2] = 0; rotZ(_v, sd * c[o + 1]); rotX(_v, -(c[o] - c[o + 2]));
    A[0] = K[0] + _v[0] * B.shin; A[1] = K[1] + _v[1] * B.shin; A[2] = K[2] + _v[2] * B.shin;
    let str = 1;
    if (w > .001) {
      const T = _p, ww = Math.min(1, w); T[0] = A[0] + (c[RK.f0x + i * 4] - A[0]) * ww; T[1] = A[1] + (c[RK.f0y + i * 4] + golv + B.ankle - A[1]) * ww; T[2] = A[2] + (c[RK.f0z + i * 4] - A[2]) * ww;
      const pol = _q; pol[0] = P[0] + sd * 2; pol[1] = P[1]; pol[2] = P[2] + 14;
      // sittande och golvet för långt ner (sitsarna är högre än benen): låret ligger kvar på sitsen och
      // underbenet sträcks ner till golvet. Annars, och i övergången dit, böjs knät som vanligt.
      const reach = (B.thigh + B.shin) * 1.02, u = J.sitBen ? Math.min(1, Math.max(0, (Math.hypot(T[0] - P[0], T[1] - P[1], T[2] - P[2]) - reach) / 4)) : 0;
      if (u > 0) { _w[0] = K[0]; _w[1] = K[1]; _w[2] = K[2]; }
      str = rorIK(P, T, B.thigh, B.shin, pol, K, A, 1.02);
      if (u > 0) {
        for (let j = 0; j < 3; j++) K[j] += (_w[j] - K[j]) * u;
        const kl = Math.hypot(K[0] - P[0], K[1] - P[1], K[2] - P[2]) || 1; for (let j = 0; j < 3; j++) K[j] = P[j] + (K[j] - P[j]) / kl * B.thigh;
        for (let j = 0; j < 3; j++) A[j] = T[j];
        str = Math.hypot(A[0] - K[0], A[1] - K[1], A[2] - K[2]) / B.shin;
      }
    }
    if (i) J.str1 = str; else J.str0 = str;
  }
  // stående: fötterna går aldrig under golvet (t.ex. mitt i en övergång), hela kroppen lyfts i så fall
  if (!J.sitBen) {
    const lyft = golv + B.ankle - Math.min(J.an0[1], J.an1[1]);
    if (lyft > 0) for (const p of ROR_LEDER) J[p][1] += lyft;
  }
}

const ROR_LEDER = ['hip', 'neck', 'head', 'sh0', 'sh1', 'el0', 'el1', 'ha0', 'ha1', 'pel0', 'pel1', 'kn0', 'kn1', 'an0', 'an1'];
// ---- 2D: figurens punkter på skärmen ---------------------------------------------------------------
// Figuren ritas framifrån eller bakifrån (speglad åt vänster). Framåt i figurens riktning blir snett
// nedåt (framifrån) eller snett uppåt (bakifrån), som i den isometriska vyn.
function rorP(J, p, back, ut) { ut[0] = (back ? -p[0] : p[0]) + p[2] * ROR.FX; ut[1] = -p[1] + p[2] * (back ? -ROR.FY : ROR.FY); return ut; }
function rorDjup(p, back) { return back ? -p[2] : p[2]; }
