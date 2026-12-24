'use strict';
// ============================================================================================
// Simmar i 3D för förstapersonsvyn. Kroppen byggs av riktiga 3D-former (huvud, kropp, armar,
// ben, skor) som animeras. Ansikte, frisyr och kläder ritas med samma 2D-funktioner som i
// översikten och läggs på som texturer, så att simmarna ser likadana ut i båda vyerna.
// Allt mäts i samma enheter som 2D-ritningen (1 enhet = 1 px vid skala 1, 45 enheter per ruta).
// ============================================================================================
const F3S_K = 6;                        // texturpixlar per enhet
const F3S_BALD = new Set(['flint']);

function f3SGeo(k, mk) { let g = F3.geo.get(k); if (!g) { g = mk(); F3.geo.set(k, g); } return g; }
const f3SCyl = (r, h) => f3SGeo(`sc${r}|${h}`, () => { const g = new THREE.CylinderGeometry(r, r, h, 14); g.translate(0, -h / 2, 0); return g; });   // hänger nedåt från toppen
const f3SBall = () => f3SGeo('sball', () => new THREE.SphereGeometry(1, 20, 14));
function f3SCanvas(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
function f3STexMat(cv, opt = {}) {
  const t = f3Tex(cv); t.anisotropy = 2;
  const m = new THREE.MeshLambertMaterial({ map: t, transparent: false, alphaTest: .45, side: THREE.DoubleSide, ...opt });
  m.userData.own = true; return m;
}
function f3SMesh(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; }

// alla färger och mått som 2D-ritningen räknar fram (de nya figurerna: figur.js, figurklader.js)
function f3SLook(s) {
  const L = wornLook(s), skin = SKINS[L.skin % SKINS.length], hair = HAIRC[L.hc % HAIRC.length], cloth = CLOTHC[L.oc % CLOTHC.length], pants = CLOTHC[(L.pc ?? 8) % CLOTHC.length];
  const OF = L.outfit, bodyW = { smal: 14, mellan: 17, rund: 22 }[L.body] || 17;
  const A = { L, skin, hair, cloth, pants, OF, bodyW, hr: 12, elder: s.stage === 'aldre', naken: OF === 'naken' };
  if (s.stage === 'bebis') return A;
  const kon = figKon(s), M = figMatt(kon), F = FIG_FORM[L.body] || FIG_FORM.mellan, K = figKlader(s, L, kon, skin), k = FIG.k, sH = M.hh * k * FIG.hu / 100;
  // huvudet: en ellipsoid med ansiktets bredd och höjd (huvudets enheter: hakan 0, hjässan -100)
  const kant = kon === 'n' ? 38 : kon === 'k' || (kon === 't' && s.g === 'k') ? 34.5 : 36;
  return { ...A, kon, M, F, K, k, sH, hx: kant * sH, hy: 50 * sH, hz: 42 * sH, bw: (M.ax - 2) * F.w * k, shoeC: K.sko };
}
// huvudet under håret trycks in lite (så att huvudets konturlinje göms under den tunna hårkalotten)
function f3SHeadGeo(key, cv) {
  return f3SGeo('shead' + key, () => {
    const alfa = f3HAlfa(cv), g = new THREE.SphereGeometry(1, 64, 40), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const k = 1 - .17 * f3HSmooth(.15, .6, alfa(uv.getX(i), uv.getY(i))); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    g.computeVertexNormals(); f3HSomNorm(g); return g;
  });
}
// huvudets textur: ekvirektangulär karta (framsida mitt på u=.25, baksida u=.75) med ansiktsdragen från figHuvud
function f3SHeadTex(e, s, A, t) {
  const cv = e.headCv, c = cv.getContext('2d'), W = cv.width, H = cv.height, kx = W / (2 * Math.PI * A.hx / A.sH), ky = H / (Math.PI * A.hy / A.sH);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = A.skin; c.fillRect(0, 0, W, H);
  c.lineJoin = c.lineCap = 'round';
  c.save(); c.translate(W * .25, H / 2); c.scale(kx, ky); c.translate(-FIG.T, 50);
  try { figHuvud(c, { s, L: A.L, kon: A.kon === 'n' ? 'n' : s.g === 'k' ? 'k' : 'm', hud: A.skin, har: A.hair, iris: EYEC[(A.L.eye || 0) % EYEC.length], back: false, detalj: true, w: 2.4, t, anim: s.anim, sway: 0, aldre: s.stage === 'aldre', vuxen: s.stage === 'vuxen', tex: true }); } catch (er) { tyst(er); }
  c.restore();
  e.headMat.map.needsUpdate = true;
}
function f3SBabyTex(e, s, A) {
  const cv = e.headCv, c = cv.getContext('2d'), W = cv.width, H = cv.height, r = 8.5, k = W / (2 * Math.PI * r);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = A.skin; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W * .25, H / 2); c.scale(k, k); c.translate(0, 6);
  babyHair(c, A.hair);
  c.strokeStyle = OUT; c.lineWidth = 1.2;
  if (s.pose === 'lie' || s.sleepUntil > G.t) { c.beginPath(); c.arc(-3, -6, 1.6, .2, Math.PI - .2); c.moveTo(4.6, -6); c.arc(3, -6, 1.6, .2, Math.PI - .2); c.stroke(); }
  else { c.fillStyle = OUT; c.beginPath(); c.arc(-3, -6, 1.4, 0, 7); c.arc(3, -6, 1.4, 0, 7); c.fill(); }
  c.beginPath(); if (s.crying) { c.ellipse(0, -2, 2, 1.6, 0, 0, 7); c.fillStyle = '#8a2b3a'; c.fill(); } else { c.arc(0, -3, 1.8, .3, Math.PI - .3); c.stroke(); }
  c.fillStyle = 'rgba(255,120,140,.45)'; c.beginPath(); c.ellipse(-5, -3, 1.8, 1.2, 0, 0, 7); c.ellipse(5, -3, 1.8, 1.2, 0, 0, 7); c.fill();
  c.restore(); e.headMat.map.needsUpdate = true;
}


// överkroppen ur 2D-ritningen (figur.js) till en textur, framifrån eller bakifrån (stående; _sitt: kjolen som när man sitter)
function f3SPart(cv, s, back, sit, x0, y0, x1, y1) {
  const c = cv.getContext('2d'), kx = cv.width / (x1 - x0), ky = cv.height / (y1 - y0);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(kx, 0, 0, ky, -x0 * kx, -y0 * ky); c.lineJoin = c.lineCap = 'round';
  try { drawSim(c, { ...s, _part: 'torso', _sitt: sit, _toa: figPaToa(s), _ror: 0, id: 1e7 + (+s.id || 0), role: 'tex', dir: back ? [-.7, -.7] : [.7, .7], pose: 'stand', anim: s.anim === 'shower' ? 'shower' : null, carry: null, gx: 0, gy: 0, expr: null }, 0, 0, 1); } catch (er) { tyst(er); }
}

// kroppens skal: framsida och baksida som möts vid kroppens sidor (kjolar och klänningar blir platta kort utanför)
// kroppens skal, framsida (side 1) eller baksida (-1). Tvärsnittet är en ellips med halva bredden bw och djupet dz.
// o.wid: plaggets halva bredd uppifrån och ned (ur texturen): där det är bredare än kroppen under midjan (o.yMid)
//   buktar skalet ut runt om (kjolar, klänningar, jackskört) i stället för att bli platta kort vid sidorna
// o.yS, o.zN: ovanför axlarna böjer skalet in mot halsen (radie zN), annars står kragen som en platt skiva framför halsen
// o.byst: [x, y, radie, höjd]: brösten som bulor på framsidan (texturen och mönstren följer med)
function f3STorsoGeo(hw, bw, dz, y0, y1, side, o) {
  const k = `st${hw}|${bw}|${dz}|${y0}|${y1}|${side}|${JSON.stringify(o)}`;
  return f3SGeo(k, () => {
    const NY = 40, g = new THREE.PlaneGeometry(hw * 2, y1 - y0, 36, NY), p = g.attributes.position, mid = -(y0 + y1) / 2, top = -y0, bot = -y1;
    const W = o.wid, n = W ? W.length - 1 : 0, Bs = o.byst;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) + mid, t = Math.max(0, Math.min(1, (y - o.yS) / (top - o.yS)));
      let bwr = bw, dzr = dz;
      if (W && y < o.yMid) {
        const f = (top - y) / (top - bot) * n, a = Math.min(n, Math.floor(f)), w = W[a] + (W[Math.min(n, a + 1)] - W[a]) * (f - a);
        const in_ = Math.min(1, (o.yMid - y) / 4);             // mjuk övergång vid midjan
        if (w > bw) { bwr = bw + (w - bw) * in_; dzr = dz * (1 + (bwr - bw) / bw * .85); }
      }
      const q = Math.abs(x) / bwr;
      let z = q < 1 ? dzr * Math.sqrt(1 - q * q) : 0;
      if (Bs && side > 0) { const r2 = ((x - Bs[0] * Math.sign(x || 1)) ** 2 + (y - Bs[1]) ** 2) / (Bs[2] * Bs[2]); if (r2 < 1 && q < 1) z += Bs[3] * (1 - r2) ** 1.6; }
      if (t > 0) z = Math.min(z, o.zN + (z - o.zN) * Math.sqrt(1 - t * t));
      p.setZ(i, side * (z + .06));
      if (side < 0) p.setX(i, -x);      // baksidan ses spegelvänd
    }
    g.translate(0, -(y0 + y1) / 2, 0); g.computeVertexNormals(); return g;
  });
}
// plaggets halva bredd rad för rad ur fram- och bakbildens kontur (n rader uppifrån och ned, avrundat)
function f3STorsoWid(e, n) {
  const [x0, , x1] = e.torsoBox, cvs = [e.torsoF, e.torsoB], w = e.torsoF.width, h = e.torsoF.height, ut = [];
  const data = cvs.map(cv => cv.getContext('2d').getImageData(0, 0, w, h).data);
  for (let r = 0; r <= n; r++) {
    const yy = Math.min(h - 1, Math.round(r / n * (h - 1))); let m = 0;
    for (const d of data) for (let x = 0; x < w; x++) if (d[(yy * w + x) * 4 + 3] > 60) { m = Math.max(m, Math.abs(x0 + (x + .5) / w * (x1 - x0))); }
    ut.push(m);
  }
  // utjämnad, och avrundad så att geometrin kan delas
  return ut.map((v, i) => Math.round(((ut[i - 1] ?? v) + v * 2 + (ut[i + 1] ?? v)) / 4 * 2) / 2);
}
// bygg (om) skalet efter texturens kontur: när figuren byggs och när den sätter sig eller reser sig (kjolen ändrar form)
function f3STorsoSkal(e) {
  const T = e.torsoGeoO; if (!T) return;
  const o = { ...T, wid: f3STorsoWid(e, 24) }, [x0, ty0, x1, ty1] = e.torsoBox;
  e.torsoMF.geometry = f3STorsoGeo(x1, T.bw, T.dz, ty0, ty1, 1, o); e.torsoMB.geometry = f3STorsoGeo(x1, T.bw, T.dz, ty0, ty1, -1, o);
  e.torsoProfSit = e.torsoSit;
}

// skor: rundad ovandel och mörkare sula (barfota: bara foten)
function f3SShoe(A, x, y, z, up) {
  const g = new THREE.Group(); g.position.set(x, y, z); if (up) g.rotation.x = -Math.PI / 2;
  const bare = A.shoeC === A.skin, M = col => f3Mat(col);
  g.add(f3SMesh(f3SBall(), M(A.shoeC), 0, 2.5, .6, 3.4, bare ? 1.9 : 2.5, 5));
  if (!bare) { const sole = f3SMesh(f3SBall(), M(shade(A.shoeC, -.38)), 0, .9, .8, 3.6, 1, 5.2); g.add(sole); g.add(f3SMesh(f3SBall(), M(shade(A.shoeC, .3)), 0, 3.6, 2.6, 1.8, .8, 1.8)); }
  return g;
}
// tecknade konturer som i 2D: en lite större kopia med baksidan i konturfärg (inverterat skal)
function f3SOlMat(St) {
  F3.olMats = F3.olMats || new Map(); const k = Math.round(St * 100); let m = F3.olMats.get(k); if (m) return m;
  m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { th: { value: .75 * St / TZ }, col: { value: new THREE.Color(OUT).convertSRGBToLinear() } }]),
    vertexShader: 'uniform float th;\n#include <fog_pars_vertex>\nvoid main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); mvPosition.xyz += n * th * clamp(-mvPosition.z / 2.5, 0.08, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: 'uniform vec3 col;\n#include <fog_pars_fragment>\nvoid main(){ gl_FragColor = vec4(col, 1.0);\n#include <fog_fragment>\n}',
    side: THREE.BackSide, fog: true
  });
  F3.olMats.set(k, m); return m;
}
function f3SOutline(root, St) {
  const mat = f3SOlMat(St), list = [];
  root.traverse(n => {
    if (!n.isMesh || n.userData.noOl || n.userData.isOl) return;
    const m = n.material; if (!n.userData.ol && (Array.isArray(m) || m.map || m.transparent || m.isShaderMaterial)) return;
    const t = n.geometry.type; if (t === 'CircleGeometry' || t === 'PlaneGeometry') return;
    list.push(n);
  });
  for (const n of list) { const o = new THREE.Mesh(n.geometry, mat); o.userData.isOl = true; n.add(o); }
}

// bygg simmens 3D-modell (görs om när utseendet eller poseringen ändras)
function f3SBuild(s, A, sit, seatZ = 20) {
  const St = (STAGES[s.stage] || {}).s || 1;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const e = { root, body, legs: [], arms: [], A, sit };
  const M3 = col => f3Mat(col);
  if (s.stage === 'bebis') {
    const onesie = s.g === 'k' ? '#ffc4d8' : '#bcd9f7';
    body.add(f3SMesh(f3SBall(), M3(onesie), 0, 12, 0, 11, 8, 9));
    e.headCv = f3SCanvas(256, 128); e.headMat = f3STexMat(e.headCv);
    e.head = f3SMesh(f3SBall(), e.headMat, 0, 22, 0, 8.5, 8.5, 8.5); e.head.userData.ol = true; body.add(e.head);
    f3SBabyTex(e, s, A); e.baby = true; f3SOutline(root, St); return e;
  }
  const { M, F, K, k } = A, B = figKropp(A.kon), bw = A.bw, dz = bw * .72, hipY = -B.hip, shoulderY = -(B.hip + B.armY);
  e.hipY = hipY; e.shoulderY = shoulderY;
  // ledernas grupper: höften (ryggen vrids här), kroppen i viloläge inuti (origo vid fötterna), halsen och huvudet.
  // Byggs en gång; posen (js/rorelser.js) flyttar och vrider dem varje bild.
  const hipG = new THREE.Group(); hipG.rotation.order = 'YZX'; body.add(hipG); e.hipG = hipG;
  const torso = new THREE.Group(); torso.position.y = hipY; hipG.add(torso); e.torso = torso;
  const headG = new THREE.Group(); headG.rotation.order = 'YZX'; headG.position.y = B.neck; hipG.add(headG); e.headG = headG;
  const hakaY = B.head - M.hh * k / 2, headIn = new THREE.Group(); headIn.position.y = hakaY + A.hy; headG.add(headIn);
  // kropp: texturer framifrån och bakifrån, från halsen till under höften (långa klänningar till fötterna)
  const Y = f => -(1 - f) * M.Bk * k, lang = K.typ === 'lang' && !sit ? K.P.ned : K.P.kjol && !sit ? .6 : .5;
  const x0 = -(bw + 9), x1 = bw + 9, ty0 = Y(-.02), ty1 = Math.min(-.5, Y(lang + .04));
  const tw = Math.round((x1 - x0) * F3S_K), th = Math.round((ty1 - ty0) * F3S_K);
  e.torsoF = f3SCanvas(tw, th); e.torsoB = f3SCanvas(tw, th); e.torsoBox = [x0, ty0, x1, ty1];
  f3STorsoTex(e, s, sit);
  e.torsoMatF = f3STexMat(e.torsoF); e.torsoMatB = f3STexMat(e.torsoB);
  // brösten (som figByst i 2D, figurklader.js): samma storlek och läge, i 3D-enheter
  let byst = null;
  if (A.kon === 'k' && FIG_VUXEN.has(s.stage)) {
    const OF = A.OF || '', liten = /hoodie|cardigan|jacka|dunjacka|morgonrock/.test(OF) || A.L.coat, st = ({ smal: .86, mellan: 1, rund: 1.16 }[A.L.body] || 1) * (.94 + ((1e7 + (+s.id || 0)) * 7.31 % 1) * .12) * (liten ? .8 : 1);
    byst = [Math.round(6.9 * st * k * 10) / 10, Math.round(-(Y(.205) + 3.2 * st * k) * 10) / 10, Math.round(6.4 * st * k * 10) / 10, Math.round(3.3 * st * k * 10) / 10];
  }
  e.torsoGeoO = { bw: bw + .4, dz, yS: -Y(.1), zN: M.hals * k * .95 + .4, yMid: -Y(.3), byst };
  e.torsoMF = new THREE.Mesh(f3SGeo('tom', () => new THREE.BufferGeometry()), e.torsoMatF); e.torsoMB = new THREE.Mesh(e.torsoMF.geometry, e.torsoMatB);
  torso.add(e.torsoMF); torso.add(e.torsoMB); f3STorsoSkal(e);
  const yS = e.torsoGeoO.yS;
  const topC = K.top === FIG_UNDER && K.oppen ? K.jackC : A.naken ? '#f4f6fa' : K.top;
  // axlarna: en låg kupol i tröjans färg innanför skalet, och halsens nedre del hudfärgad (syns ovanför halsringningen)
  const cap = f3SMesh(f3SBall(), M3(topC), 0, yS, 0, bw - 1, -Y(.07) - yS, dz - .8); cap.userData.noOl = true; torso.add(cap);
  const zN = e.torsoGeoO.zN, hb = f3SMesh(f3SBall(), M3(A.skin), 0, yS, 0, zN + 2.2, -Y(.025) - yS, zN + 1.4); hb.userData.noOl = true; torso.add(hb);
  // huvtröjans huva: nedfälld på ryggen bakom nacken (en vulst runt nacken, en spets som hänger ned och mörkt foder i öppningen)
  if (A.OF === 'hoodie' && !A.L.coat) {
    const hT = -Y(-.02) - yS, rz = dz * .42, hc = K.top, hz = -(zN + rz * .5);
    const hg = new THREE.Group(); torso.add(hg); e.hood = hg;
    hg.add(f3SMesh(f3SBall(), M3(hc), 0, yS + hT * .08, hz - 1, zN + 2.8, hT * .48, rz));
    const tip = f3SMesh(f3SBall(), M3(hc), 0, yS - hT * .6, hz - 1 - rz * .4, (zN + 2.8) * .62, hT * .9, rz * .62); hg.add(tip);
    hg.userData = { tip, z: tip.position.z, sz: tip.scale.z, rz };
    const fo = f3SMesh(f3SBall(), M3(shade(hc, -.38)), 0, yS + hT * .3, hz - 1 + rz * .1, zN + 1, hT * .24, rz * .6); fo.userData.noOl = true; hg.add(fo);
  }
  // fyllning inuti kroppen (syns om man tittar snett genom kanten)
  { const fill = f3SMesh(f3SBall(), M3(topC), 0, -(Y(.1) + Y(.44)) / 2, 0, bw - .6, (Y(.44) - Y(.1)) / 2 + 1, dz - .6); fill.userData.noOl = true; torso.add(fill); }
  // hals och huvud (huvudets mitt i headIn)
  headG.add(f3SMesh(f3SCyl(M.hals * k * .95, hakaY + 1.5), M3(A.skin), 0, hakaY + 1, 0));
  e.headCv = f3SCanvas(1024, 512); e.headMat = f3STexMat(e.headCv);
  e.head = f3SMesh(f3SBall(), e.headMat, 0, 0, 0, A.hx, A.hy, A.hz); e.head.userData.ol = true; headIn.add(e.head);
  for (const sd of [-1, 1]) headIn.add(f3SMesh(f3SBall(), M3(A.skin), sd * (A.hx - .2), 5 * A.sH, -.3, 1.1, 1.9, 1.3));
  // frisyr i 3D (fp3hair.js) och hatt: byggda för det gamla runda huvudet (radie 12), skalade till det nya
  // (2D: det gamla huvudets mitt ligger 3 enheter under det nya huvudets mitt, figurhuvud.js FIG_HUV)
  const sk3 = g => { g.scale.set(A.hx / A.hr, A.hy / A.hr, A.hz / A.hr); g.position.y = -(FIG_HUV.y + 50) / FIG_HUV.sy * A.hy / A.hr; return g; };
  const hairG = sk3(f3HairBuild(s, A)); headIn.add(hairG); e.hair = hairG;
  if (hairG.userData.cap) e.head.geometry = f3SHeadGeo(...hairG.userData.cap);
  const hat = f3HatBuild(s, A); if (hat) headIn.add(sk3(hat));
  // en lem: en grupp vid leden, vriden mot nästa led, med en cylinder som sträcks till rätt längd
  const lem = (r, col, olik) => { const g = new THREE.Group(); body.add(g); const m = f3SMesh(f3SCyl(r, 1), M3(col)); g.add(m); g.userData.m = m; if (olik) m.userData.olik = 1; return g; };
  const rr = v => Math.round(v * k * F.lem * 50) / 100;          // halva bredden (avrundad: geometrierna delas)
  // ben och skor
  e.legs = []; e.toaBand = [];
  const legC = K.benBar ? A.skin : K.ben, topCol = K.shorts ? K.shortsC : legC, lb = K.benBar ? M.bar : M.ben;
  A.legC = legC; A.shorts = K.shorts; A.shC = K.shortsC;
  A.nereC = figKlader({ ...s, pose: 'sit', cur: { it: 'toa' } }, A.L, A.kon, A.skin).nere;     // byxornas färg när de är nere på toaletten (null: kjol, klänning, bara ben)
  for (const sd of [-1, 1]) {
    const L = { thigh: lem(rr(lb[0]), topCol), shin: lem(rr(lb[2]), legC), knee: f3SMesh(f3SBall(), M3(topCol), 0, 0, 0, rr(lb[1]), rr(lb[1]), rr(lb[1])), shoe: f3SShoe(A, 0, 0, 0) };
    L.shoe.scale.setScalar(M.hand * .92);
    if (K.shorts) { L.short = f3SMesh(f3SCyl(rr(M.ben[0]) * 1.1, 1), M3(K.shortsC)); L.thigh.add(L.short); }
    L.band = f3SMesh(f3SCyl(rr(lb[2]) + .5, 5), M3(K.shorts ? K.shortsC : K.benBar ? '#f4f1ea' : K.ben), 0, -1, 0); L.shin.add(L.band); L.band.visible = false;
    body.add(L.knee); body.add(L.shoe); e.legs.push(L);
  }
  // armar: överarm, underarm, armbåge, hand och tumme
  e.arms = [];
  const lang2 = K.arm === 'long', vid = lang2 ? K.armVid : 1;
  for (const sd of [-1, 1]) {
    const slv = lang2 ? K.armC : A.skin;
    const Ar = { up: lem(rr(M.arm[0]) * vid, slv), fore: lem(rr(M.arm[1]) * vid, slv), sh: f3SMesh(f3SBall(), M3(K.arm === 'none' ? A.skin : K.armC), 0, 0, 0, rr(M.arm[0]) * vid * 1.08, rr(M.arm[0]) * vid * 1.08, rr(M.arm[0]) * vid * 1.08), el: f3SMesh(f3SBall(), M3(slv), 0, 0, 0, rr(M.arm[1]) * vid, rr(M.arm[1]) * vid, rr(M.arm[1]) * vid), sd };
    if (K.arm === 'short') Ar.up.add(f3SMesh(f3SCyl(rr(M.arm[0]) * 1.15, 4.5), M3(K.armC), 0, .5, 0));
    const hs = 3.4 * k * M.hand * 2.2;
    Ar.hand = f3SMesh(f3SBall(), M3(A.skin), 0, 0, 0, hs * .85, hs, hs * .85); Ar.fore.add(Ar.hand);
    Ar.thumb = f3SMesh(f3SBall(), M3(A.skin), sd * -hs * .5, 0, hs * .6, hs * .38, hs * .55, hs * .38); Ar.fore.add(Ar.thumb);
    body.add(Ar.sh); body.add(Ar.el); e.arms.push(Ar);
  }
  // saker i händerna (följer kroppen)
  const props = new THREE.Group(); torso.add(props); e.props = props;
  f3SOutline(root, St);
  return e;
}
// kroppens textur, stående eller sittande (sittande ritas 13 enheter lägre på samma duk)
function f3STorsoTex(e, s, sit) {
  const [a, b, c2, d] = e.torsoBox;
  f3SPart(e.torsoF, s, false, sit, a, b, c2, d); f3SPart(e.torsoB, s, true, sit, a, b, c2, d); e.torsoSit = sit;
  if (e.torsoMF && e.torsoProfSit !== sit) f3STorsoSkal(e);
  if (e.torsoMatF) e.torsoMatF.map.needsUpdate = e.torsoMatB.map.needsUpdate = true;
}
// täcket i sängen (görs när det behövs)
function f3SBlanket(e, s) {
  const o = s.pose === 'lie' && s.cur && objById(s.cur.obj), k = o && OBJ[o.t].draw === 'bed' ? o.t + '|' + (o.c || 0) : '';
  if (e.blanketKey === k) return; e.blanketKey = k;
  if (e.blanket) { e.body.remove(e.blanket); e.blanket = null; }
  if (k) { const col = OBJ[o.t].cols[(o.c || 0) % 4] || '#7aa6e0', dz = e.A.bw * .72, h = -e.shoulderY * .78; e.blanket = f3SMesh(f3Box(e.A.bw * 2 + 14, h, dz * 2 + 6), f3Mat(col), 0, -e.shoulderY - 3 - h / 2, 1); e.body.add(e.blanket); }
}
// en lem mellan två leder (a → b), utan nya objekt
function f3SLem(g, a, b) {
  const v = F3.v3a || (F3.v3a = new THREE.Vector3()), ned = F3.v3n || (F3.v3n = new THREE.Vector3(0, -1, 0));
  v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = v.length() || .001; v.multiplyScalar(1 / len);
  g.position.set(a[0], a[1], a[2]); g.quaternion.setFromUnitVectors(ned, v); g.userData.m.scale.y = len; return len;
}

// saker i händerna (byggs om när de ändras)
function f3SProps(e, s) {
  const k = [s.anim, s.carry ? s.carry.k + (s.carry.pizza ? 'p' : '') + (s.carry.c || 0) : ''].join('|');
  if (e.propKey === k) return; e.propKey = k;
  const P = e.props; while (P.children.length) P.remove(P.children[0]);
  const M = col => f3Mat(col), y = -e.hipY + 8, z = e.A.bw * .72 + 7;
  if (s.carry && ['plate', 'pizza'].includes(s.carry.k)) { P.add(f3SMesh(f3SGeo('splate', () => new THREE.CylinderGeometry(9, 8, 1.2, 20)), M('#ffffff'), 0, y, z)); P.add(f3SMesh(f3SBall(), M(s.carry.pizza ? '#f2a541' : '#e98a3f'), 0, y + 1.5, z, 6, 1.6, 5)); }
  if ((s.carry && s.carry.k === 'book') || s.anim === 'read') { const b = f3SMesh(f3Box(16, 11, 2.4), M(['#e2553f', '#3fa7d6', '#5fbf6f', '#a05bd6'][(s.carry && s.carry.c) || 0]), 0, y + 2, z); b.rotation.x = -.6; P.add(b); }
  if (s.anim === 'game') P.add(f3SMesh(f3Box(14, 3, 7), M('#3b3b48'), 0, y, z));
  if (s.anim === 'guitar') { const g = new THREE.Group(); g.position.set(2, y - 3, z - 2); g.rotation.z = -.5; g.add(f3SMesh(f3SBall(), M('#e2553f'), 0, 0, 0, 8, 6.5, 3)); g.add(f3SMesh(f3Box(18, 3.5, 2), M('#5a3a20'), 14, 0, 0)); P.add(g); }
}

// verklig sitt-/ligghöjd: en stråle nedåt mot 3D-möbeln där simmen sitter (i z-enheter)
function f3SeatZ(s) {
  if (s.seatZ != null) return s.pose === 'sit' || s.pose === 'swing' ? s.seatZ : 0;    // figurer i stan har färdig sitthöjd
  const def = s.pose === 'sit' || s.pose === 'swing' ? 20 : s.pose === 'lie' ? (s.stage === 'bebis' ? 13 : 16) : 0;
  if (!def) return 0;
  const id = s.cur && s.cur.obj, oe = id != null ? F3.objs.get(id) : null;
  const d = s.dir || [0, 1], fwd = s.pose === 'lie' ? 0 : .12, x = s.x + (s.gx || 0) + d[0] * fwd, y = s.y + (s.gy || 0) + d[1] * fwd;
  const key = [id, oe ? oe.key : '', x.toFixed(2), y.toFixed(2), s.pose].join('|');
  F3.seatZ = F3.seatZ || new Map(); const c = F3.seatZ.get(s.id); if (c && c.k === key) return c.z;
  let targets = oe ? [oe.g] : [];
  if (!targets.length && s.pose === 'lie') { F3.seatZ.set(s.id, { k: key, z: 3 }); return 3; }
  if (!targets.length) for (const [oid, e] of F3.objs) { const o = objById(oid); if (o && Math.hypot(o.x + .5 - x, o.y + .5 - y) < 2.5) targets.push(e.g); }
  let z = s.pose === 'lie' ? def : 0;
  if (targets.length) {
    const rc = F3.ray || (F3.ray = new THREE.Raycaster()); rc.camera = F3.cam;
    const top = (s.pose === 'lie' ? 40 : 50) / TZ; rc.set(new THREE.Vector3(x, top, y), new THREE.Vector3(0, -1, 0)); rc.far = top + .1;
    targets.forEach(g => g.updateMatrixWorld(true));
    const hit = rc.intersectObjects(targets, true).find(h => !h.object.isSprite && !h.object.isLine);
    if (hit) z = hit.point.y * TZ; else if (oe) z = def;
  }
  F3.seatZ.set(s.id, { k: key, z }); return z;
}

function f3Sim(s, camX, camY) {
  try {
    const A = f3SLook(s), sit = s.pose === 'sit' || s.pose === 'swing', seatZ = f3SeatZ(s);
    // byggs bara om när utseendet ändras; att sätta sig, lägga sig eller resa sig flyttar bara lederna
    const key = [JSON.stringify(A.L), s.stage, s.g, A.OF === 'festklanning' && sit ? 1 : 0].join('|');
    let e = F3.sims.get(s.id);
    if (!e || e.key !== key) {
      if (e) { F3.scene.remove(e.root); F3.scene.remove(e.blob); f3Dispose(e.root); }
      e = f3SBuild(s, A, sit); e.key = key; e.headT = -1; e.torsoT = R.time;
      e.blob = new THREE.Mesh(F3.blobGeo, F3.blobMat); e.blob.scale.set(.55, 1, .55);
      F3.sims.set(s.id, e); F3.scene.add(e.root); F3.scene.add(e.blob);
    }
    const t = R.time + s.id * .37, St = ((STAGES[s.stage] || {}).s || 1) * (s.stage === 'bebis' ? 1.1 : 1);
    const x = s.x + (s.gx || 0), y = s.y + (s.gy || 0), dist = Math.hypot(x - camX, y - camY);
    // ansiktet (blinkningar, miner) ritas om ofta när man är nära
    if (R.time - e.headT > (dist < 6 ? .12 : .5)) { e.headT = R.time; if (e.baby) f3SBabyTex(e, s, A); else f3SHeadTex(e, s, A, t); }
    // ångan i duschen rör sig
    // huvan när figuren sitter: spetsen plattas till mot ryggen (stolsryggen)
    if (e.hood && e.hoodSit !== sit) { const H = e.hood.userData; e.hoodSit = sit; H.tip.scale.z = sit ? H.sz * .45 : H.sz; H.tip.position.z = sit ? H.z + H.rz * .3 : H.z; }
    const paToa = figPaToa(s); if (e.torsoF && e.torsoToa !== paToa) { e.torsoToa = paToa; e.torsoSit = null; }
    if (e.torsoF && (e.torsoSit !== sit || A.naken && R.time - e.torsoT > .2)) { e.torsoT = R.time; f3STorsoTex(e, s, sit); }
    // riktning (mjuk vridning)
    const d = s.dir || [0, 1], tgt = Math.atan2(d[0], d[1]);
    e.yaw = e.yaw == null ? tgt : angLerp(e.yaw, tgt, .25);
    const lvZ = typeof simLv === 'function' ? simLv(s) * WALL_H + (s.ride && s.ride.stair ? s.rideZ || 0 : 0) : 0;
    const zs = s.pose === 'sit' || s.pose === 'lie' || s.pose === 'swing' ? seatZ : s.pose === 'bath' ? 6 : 0;
    // posen från skelettet (samma som 2D) och den mjuka förflyttningen
    const J = e.baby ? null : rorPose(s, zs, !!s._ror || !!(G && simById(s.id) === s));
    const wx = J ? J.wx : x, wy = J ? J.wy : y, z0 = (J ? J.wz : zs) + lvZ;
    const R0 = e.root; R0.scale.setScalar(St / TZ); R0.rotation.order = 'YXZ';
    if (s.pose === 'lie' && !e.baby) {
      // ligger på rygg med huvudet åt det håll simmen är vänd
      R0.rotation.set(-Math.PI / 2, Math.atan2(-d[0], -d[1]), 0);
      R0.position.set(wx - d[0] * 30 * .85 * St / TZ, z0 / TZ, wy - d[1] * 30 * .85 * St / TZ);
    } else {
      R0.rotation.set(0, e.yaw, 0); R0.position.set(wx, z0 / TZ, wy);
    }
    const walk = s.anim === 'walk' || s.pose === 'run', sp = s.pose === 'run' ? 16 : 10;
    let bob = 0;
    if (s.anim === 'dance') bob = Math.abs(Math.sin(t * 6)) * 5;
    if (s.anim === 'jump') bob = Math.abs(Math.sin(t * 5)) * 18;
    e.body.position.y = bob - (s.pose === 'bath' ? 8 : 0);
    e.body.rotation.z = s.pose === 'swing' ? Math.sin(t * 2.5) * .35 : 0;
    if (J) {
      e.hipG.position.set(J.hip[0], J.hip[1], J.hip[2]); e.hipG.rotation.set(J.sp[0], J.sp[1], J.sp[2]);
      e.headG.rotation.set(J.hd[0], J.hd[1], J.hd[2]);
      // ben
      const EA = e.A || A, toa = figPaToa(s) && !!EA.nereC, syns = s.pose !== 'bath';      // EA: byggets mått (legC, nereC sätts i f3SBuild)
      e.legs.forEach((L, i) => {
        const P = i ? J.pel1 : J.pel0, K = i ? J.kn1 : J.kn0, An = i ? J.an1 : J.an0;
        L.thigh.visible = L.shin.visible = L.knee.visible = L.shoe.visible = syns; if (!syns) return;
        const lt = f3SLem(L.thigh, P, K); f3SLem(L.shin, K, An); L.knee.position.set(K[0], K[1], K[2]);
        if (L.short) L.short.scale.y = lt * .9;
        L.band.visible = toa; L.band.position.y = 0;
        // på toaletten: låren bara, byxbenen kvar på underbenen (shorts: bara ben) och en vulst vid knäna
        if (L.toa !== toa) { L.toa = toa; const tc = EA.shorts ? EA.shC : EA.legC; L.thigh.userData.m.material = L.knee.material = f3Mat(toa ? EA.skin : tc); L.shin.userData.m.material = f3Mat(toa && EA.shorts ? EA.skin : EA.legC); if (toa) { L.band.material = f3Mat(shade(EA.nereC, -.08)); L.band.scale.set(1.3, 1, 1.3); } }
        L.shoe.position.set(An[0], An[1] - J.B.ankle, An[2]);
      });
      // armar
      e.arms.forEach((Ar, i) => {
        const Sh = i ? J.sh1 : J.sh0, El = i ? J.el1 : J.el0, H = i ? J.ha1 : J.ha0;
        f3SLem(Ar.up, Sh, El); const lf = f3SLem(Ar.fore, El, H);
        Ar.sh.position.set(Sh[0], Sh[1], Sh[2]); Ar.el.position.set(El[0], El[1], El[2]);
        Ar.hand.position.y = -lf; Ar.thumb.position.y = -lf + 1;
      });
      f3SProps(e, s); f3SBlanket(e, s);
      e.body.scale.y = walk || ROR.lugn ? 1 : 1 + Math.sin(t * 2.1) * .008;      // andning
      const tl = e.hair && e.hair.userData.tail; if (tl) { tl.rotation.x = walk ? -.15 - Math.abs(Math.sin(t * sp)) * .2 : Math.sin(t * 1.3) * .05; tl.rotation.z = walk ? Math.sin(t * sp) * .15 : 0; }
    }
    e.blob.position.set(wx, .006 + (typeof simLv === 'function' ? simLv(s) * WALL_H / TZ : 0), wy); e.blob.scale.set(.55 * St, 1, .55 * St);
    e.root.visible = true; e.blob.visible = s.pose !== 'lie' && s.pose !== 'bath'; e.used = true;
  } catch (er) { console.warn('f3Sim', er); }
}
