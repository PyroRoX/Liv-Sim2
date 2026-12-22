'use strict';
// ============================================================================================
// Simmar i 3D för förstapersonsvyn. Kroppen byggs av riktiga 3D-former (huvud, kropp, armar,
// ben, skor) som animeras. Ansikte, frisyr och kläder ritas med samma 2D-funktioner som i
// översikten och läggs på som texturer, så att simmarna ser likadana ut i båda vyerna.
// Allt mäts i samma enheter som 2D-ritningen (1 enhet = 1 px vid skala 1, 45 enheter per ruta).
// ============================================================================================
const F3S_K = 6;                        // texturpixlar per enhet
const F3S_BALD = new Set(['flint']);
const F3S_HANDS = ['use', 'cook', 'type', 'paint', 'game', 'read', 'eat', 'guitar', 'piano', 'rock', 'cuddle', 'clay', 'garden', 'arcade'];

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

// alla färger och mått som 2D-ritningen räknar fram
function f3SLook(s) {
  const L = wornLook(s), skin = SKINS[L.skin % SKINS.length], hair = HAIRC[L.hc % HAIRC.length], cloth = CLOTHC[L.oc % CLOTHC.length], pants = CLOTHC[(L.pc ?? 8) % CLOTHC.length];
  const OF = L.outfit, coatC = CLOTHC[(L.cc ?? 5) % CLOTHC.length];
  const shorts = !!L.shorts || SHORTS_OF.has(OF), shC = OF === 'badbyxor' || OF === 'surfshorts' ? cloth : pants;
  const sleeve = L.coat ? 'long' : NO_SLEEVE.has(OF) ? 'none' : SHORT_SLEEVE.has(OF) ? 'short' : 'long', slC = L.coat ? coatC : SLEEVE_COL[OF] || cloth;
  const legC = CLOTH_LEGS.has(OF) ? cloth : SKIN_LEGS.has(OF) || shorts ? skin : pants;
  const bodyW = { smal: 14, mellan: 17, rund: 22 }[L.body] || 17;
  const hr = s.stage === 'barn' ? 13 : 12;
  return { L, skin, hair, cloth, pants, OF, shorts, shC, sleeve, slC, legC, shoeC: shoeOf(OF, cloth, skin), bodyW, hr, elder: s.stage === 'aldre', naken: OF === 'naken' };
}

// huvudets textur: ekvirektangulär karta (framsida mitt på u=.25, baksida u=.75)
function f3SHeadTex(e, s, A, t) {
  const cv = e.headCv, c = cv.getContext('2d'), W = cv.width, H = cv.height, hr = A.hr, k = W / (2 * Math.PI * hr);
  const LH = A.L.hat && HAT_FLAT[A.L.hair] ? { ...A.L, hair: HAT_FLAT[A.L.hair] } : A.L;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = A.skin; c.fillRect(0, 0, W, H);
  c.lineJoin = c.lineCap = 'round';
  const at = (u, fn) => { c.save(); c.translate(u * W, H / 2); c.scale(k, k); try { fn(); } catch (er) { } c.restore(); };
  const fake = { ...s, dir: [.7, .7], _part: null };
  // framsidan (ansiktet ritas lite åt höger i 2D: flytta tillbaka); håret ligger på ett eget skal
  at(.25, () => {
    c.translate(-1.2, 0);
    faceDraw(c, fake, A.L, 0, hr, A.hair, 1, s.anim, t, A.elder);
    browDraw(c, fake, A.L, 0, A.hair);
    jewelDraw(c, A.L, 0, hr, false, 1.6);
  });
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

// hårskalet: frisyren framifrån (vänstra halvan) och bakifrån (högra halvan), projicerad rakt på en ellipsoid
// projicerat skal (används för hattar, se fp3hair.js)
function f3SShellGeo() {
  return f3SGeo('sshell', () => {
    const g = new THREE.SphereGeometry(1, 28, 20).toNonIndexed(), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i += 3) {
      const back = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2) < 0;
      // halvvägs mellan rak projektion och jämn utbredning: sidorna sträcks inte ut till långa fenor
      const f = a => .5 * Math.sin(a) + a / Math.PI;
      for (let j = i; j < i + 3; j++) {
        const x = p.getX(j), y = p.getY(j), z = Math.abs(p.getZ(j)), X = f(Math.atan2(back ? -x : x, z)), Y = f(Math.asin(clamp(y, -1, 1)));
        uv.setXY(j, (back ? .5 : 0) + .5 * (X + 1) / 2, (Y + 1) / 2);
      }
    }
    return g;
  });
}

// en del av 2D-ritningen (kroppen eller håret) till en textur, framifrån eller bakifrån
function f3SPart(cv, s, part, back, sit, x0, y0, x1, y1) {
  const c = cv.getContext('2d'), kx = cv.width / (x1 - x0), ky = cv.height / (y1 - y0);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(kx, 0, 0, ky, -x0 * kx, -y0 * ky); c.lineJoin = c.lineCap = 'round';
  try { drawSim(c, { ...s, _part: part, dir: back ? [-.7, -.7] : [.7, .7], pose: sit ? 'sit' : 'stand', anim: s.anim === 'shower' ? 'shower' : null, carry: null, gx: 0, gy: 0, expr: null }, 0, 0, 1); } catch (er) { }
}

// kroppens skal: framsida och baksida som möts vid kroppens sidor (kjolar och klänningar blir platta kort utanför)
function f3STorsoGeo(hw, bw, dz, y0, y1, side) {
  const k = `st${hw}|${bw}|${dz}|${y0}|${y1}|${side}`;
  return f3SGeo(k, () => {
    const g = new THREE.PlaneGeometry(hw * 2, y1 - y0, 28, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), q = Math.abs(x) / bw, z = q < 1 ? dz * Math.sqrt(1 - q * q) : 0;
      p.setZ(i, side * (z + .06));
      if (side < 0) p.setX(i, -x);      // baksidan ses spegelvänd
    }
    g.translate(0, -(y0 + y1) / 2, 0); g.computeVertexNormals(); return g;
  });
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
    vertexShader: 'uniform float th;\n#include <fog_pars_vertex>\nvoid main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); mvPosition.xyz += n * th; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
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
  const M = col => f3Mat(col);
  if (s.stage === 'bebis') {
    const onesie = s.g === 'k' ? '#ffc4d8' : '#bcd9f7';
    body.add(f3SMesh(f3SBall(), M(onesie), 0, 12, 0, 11, 8, 9));
    e.headCv = f3SCanvas(256, 128); e.headMat = f3STexMat(e.headCv);
    e.head = f3SMesh(f3SBall(), e.headMat, 0, 22, 0, 8.5, 8.5, 8.5); e.head.userData.ol = true; body.add(e.head);
    f3SBabyTex(e, s, A); e.baby = true; f3SOutline(root, St); return e;
  }
  const bw = A.bodyW / 2, dz = bw * .72, hipY = sit ? -5 : -18, shoulderY = hipY - 19, hy = shoulderY - 12 + (A.elder ? 1 : 0), hr = A.hr;
  e.hipY = hipY; e.shoulderY = shoulderY; e.hy = hy;
  // kropp: texturer framifrån och bakifrån
  const longGown = A.OF === 'festklanning' && !sit;
  const x0 = -(bw + 8), x1 = bw + 8, ty0 = shoulderY - 3, ty1 = longGown ? 0 : hipY + 12;
  const tw = Math.round((x1 - x0) * F3S_K), th = Math.round((ty1 - ty0) * F3S_K);
  e.torsoF = f3SCanvas(tw, th); e.torsoB = f3SCanvas(tw, th);
  f3SPart(e.torsoF, s, 'torso', false, sit, x0, ty0, x1, ty1); f3SPart(e.torsoB, s, 'torso', true, sit, x0, ty0, x1, ty1);
  e.torsoMatF = f3STexMat(e.torsoF); e.torsoMatB = f3STexMat(e.torsoB);
  body.add(new THREE.Mesh(f3STorsoGeo(x1, bw + .4, dz, ty0, ty1, 1), e.torsoMatF));
  body.add(new THREE.Mesh(f3STorsoGeo(x1, bw + .4, dz, ty0, ty1, -1), e.torsoMatB));
  e.torsoBox = [x0, ty0, x1, ty1];
  const topC = BARE_TORSO.has(A.OF) ? A.skin : A.naken ? '#f4f6fa' : A.cloth;
  const cap = f3SMesh(f3SGeo('scap', () => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2)), M(topC), 0, -(shoulderY + 1.2), 0, bw - 1, 1, dz - .8); cap.userData.noOl = true; body.add(cap);
  // fyllning inuti kroppen (syns om man tittar snett genom kanten)
  { const fill = f3SMesh(f3SBall(), M(topC), 0, -(shoulderY + hipY) / 2, 0, bw - .6, (hipY - shoulderY) / 2 + 1, dz - .6); fill.userData.noOl = true; body.add(fill); }
  // hals och huvud
  body.add(f3SMesh(f3SCyl(3.2, 6), M(A.skin), 0, -(hy + hr - 4), 0));
  e.headCv = f3SCanvas(1024, 512); e.headMat = f3STexMat(e.headCv);
  e.head = f3SMesh(f3SBall(), e.headMat, 0, -hy, 0, hr, hr, hr); e.head.userData.ol = true; body.add(e.head);
  for (const sd of [-1, 1]) body.add(f3SMesh(f3SBall(), M(A.skin), sd * (hr - 1), -(hy + 1), -.5, 2.2, 3.6, 3));
  // frisyr i 3D (fp3hair.js) och hatt
  const hairG = f3HairBuild(s, A); hairG.position.set(0, -hy, 0); body.add(hairG); e.hair = hairG;
  const hat = f3HatBuild(s, A); if (hat) { hat.position.set(0, -hy, 0); body.add(hat); }
  // ben och skor
  const toa = !!(s.cur && s.cur.it === 'toa');
  if (s.pose !== 'bath') for (const sd of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(sd * 4.2, -hipY, 0); body.add(leg);
    const legCol = A.legC, topCol = A.shorts ? A.shC : A.legC;
    if (sit) {
      const knee = bw + 5, floor = seatZ / St - hipY;      // låren framåt, underbenen ned till golvet (lokalt y=0 är sitsen)
      if (floor < 12) {
        // sitter på golvet (eller nästan): benen rakt fram
        const thigh = f3SMesh(f3SCyl(3.3, knee + 14), M(toa ? A.skin : topCol), 0, 0, -2); thigh.rotation.x = -Math.PI / 2; leg.add(thigh);
        if (A.shorts) { const sh = f3SMesh(f3SCyl(3.6, 9), M(A.shC), 0, 0, -2); sh.rotation.x = -Math.PI / 2; leg.add(sh); }
        leg.add(f3SShoe(A, 0, 2.5, knee + 12.5, true));
        e.legs.push(leg); continue;
      }
      const thigh = f3SMesh(f3SCyl(3.3, knee + 2), M(toa ? A.skin : topCol), 0, 0, -2); thigh.rotation.x = -Math.PI / 2; leg.add(thigh);
      const shin = f3SMesh(f3SCyl(3.1, floor - 2), M(toa ? A.skin : legCol), 0, 0, knee - 1); leg.add(shin);
      leg.add(f3SMesh(f3SBall(), M(toa ? A.skin : topCol), 0, 0, knee - 1, 3.4, 3.4, 3.4));
      if (toa) leg.add(f3SMesh(f3SCyl(3.7, 5), M(A.shorts ? A.shC : SKIN_LEGS.has(A.OF) ? '#f4f1ea' : A.pants), 0, -1, knee - 1));
      leg.add(f3SShoe(A, 0, -floor, knee + 1.5));
    } else {
      const len = -hipY - 1;
      leg.add(f3SMesh(f3SCyl(3.2, len), M(legCol)));
      if (A.shorts) leg.add(f3SMesh(f3SCyl(3.6, 8.5), M(A.shC), 0, 1, 0));
      leg.add(f3SShoe(A, 0, -(len + 1), 1.5));
    }
    e.legs.push(leg);
  }
  // armar (vrids runt axeln)
  for (const sd of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sd * (bw - 1), -(shoulderY + 3), 0); body.add(arm);
    arm.add(f3SMesh(f3SCyl(3, 15), M(A.sleeve === 'long' ? A.slC : A.skin), 0, 2, 0));
    if (A.sleeve === 'short') arm.add(f3SMesh(f3SCyl(3.3, 6), M(A.cloth), 0, 2.5, 0));
    if (A.naken) arm.add(f3SMesh(f3SCyl(3.2, 4), M('#f4f6fa'), 0, 2.5, 0));
    arm.add(f3SMesh(f3SBall(), M(A.skin), 0, -14, 0, 3.4, 3.4, 3.4));
    arm.add(f3SMesh(f3SBall(), M(A.skin), sd * -1.6, -13, 2.2, 1.3, 1.9, 1.3));   // tumme
    arm.add(f3SMesh(f3SBall(), M(A.sleeve === 'long' ? A.slC : A.sleeve === 'short' ? A.cloth : A.skin), 0, 0, 0, 3.2, 3.2, 3.2));
    e.arms.push(arm);
  }
  // täcke i sängen
  if (s.pose === 'lie') {
    const o = s.cur && objById(s.cur.obj);
    if (o && OBJ[o.t].draw === 'bed') { const col = OBJ[o.t].cols[(o.c || 0) % 4] || '#7aa6e0'; body.add(f3SMesh(f3Box(A.bodyW + 14, 40, dz * 2 + 6), M(col), 0, -(shoulderY + 4) - 20, 1)); }
  }
  // saker i händerna
  const props = new THREE.Group(); body.add(props); e.props = props;
  f3SOutline(root, St);
  return e;
}

// armvinklar: samma regler som 2D-ritningen
function f3SArms(s, t, walk, sw) {
  const anim = s.anim, pose = s.pose; let aL = .12, aR = .12;
  if (walk) { aL = .1 + sw * .45; aR = .1 - sw * .45; }
  if (F3S_HANDS.includes(anim)) { aL = -.55 + Math.sin(t * (anim === 'type' || anim === 'piano' ? 14 : 5)) * .12; aR = -.55 - Math.sin(t * (anim === 'cook' ? 6 : 14)) * .12; }
  if (anim === 'eat') { aR = -1.9 + Math.max(0, Math.sin(t * 3)) * 1.2; aL = -.5; }
  if (anim === 'talk') aR = -.3 + Math.sin(t * 4) * .4;
  if (anim === 'dance') { aL = -2.4 + Math.sin(t * 6) * .5; aR = -2.4 - Math.sin(t * 6) * .5; }
  if (anim === 'wave') aR = -2.6 + Math.sin(t * 10) * .3;
  if (anim === 'lift') { const k = Math.sin(t * 3); aL = aR = -2.2 + k * .8; }
  if (anim === 'box') { aL = -.75 - Math.max(0, Math.sin(t * 9)) * .9; aR = -.75 - Math.max(0, -Math.sin(t * 9)) * .9; }
  if (anim === 'jump') aL = aR = -2.5 + Math.sin(t * 5) * .4;
  if (anim === 'yoga') { const k = Math.sin(t * 1.1); aL = -2.75 + k * .2; aR = -2.75 - k * .2; }
  if (anim === 'bike') aL = aR = -1.1;
  if (anim === 'drum') { aL = -.9 + Math.sin(t * 16) * .35; aR = -.9 - Math.sin(t * 16) * .35; }
  if (anim === 'sing') { aR = -2.3; aL = -.4 + Math.sin(t * 3) * .5; }
  if (anim === 'scope') aL = aR = -1.3;
  if (anim === 'cue') { aL = -1.2; aR = -.9 + Math.sin(t * 2.5) * .25; }
  if (pose === 'run') { aL = -.2 + sw * .9; aR = -.2 - sw * .9; }
  if (pose === 'swing') aL = aR = -2.8;
  if (anim === 'hug' || anim === 'kiss') { aL = .95 + Math.sin(t * 3) * .05; aR = -1.35; }
  if (anim === 'hi5') { aR = -2.85; aL = .15; }
  if (anim === 'armkrok') { aR = -.75; aL = .12; }
  if (anim === 'laugh') { aL = .45 + Math.sin(t * 18) * .12; aR = .45 - Math.sin(t * 18) * .12; }
  if (anim === 'cross') { aL = 1.2; aR = 1.05; }
  if (anim === 'comfort') { aR = -1.25 + Math.sin(t * 2) * .05; aL = .12; }
  if (anim === 'angry') { aR = -1.7 + Math.sin(t * 9) * .35; aL = .35; }
  if (anim === 'shrug') { aL = -.6; aR = -.6; }
  if (anim === 'splash') { aL = -1.6 + Math.sin(t * 7) * .9; aR = -1.6 - Math.sin(t * 7) * .9; }
  return [aL, aR];
}

// saker i händerna (byggs om när de ändras)
function f3SProps(e, s) {
  const k = [s.anim, s.carry ? s.carry.k + (s.carry.pizza ? 'p' : '') + (s.carry.c || 0) : ''].join('|');
  if (e.propKey === k) return; e.propKey = k;
  const P = e.props; while (P.children.length) P.remove(P.children[0]);
  const M = col => f3Mat(col), y = -(e.shoulderY + 11), z = e.A.bodyW / 2 * .72 + 7;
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
    const hit = rc.intersectObjects(targets, true).find(h => !h.object.isSprite && !h.object.isLineSegments);
    if (hit) z = hit.point.y * TZ; else if (oe) z = def;
  }
  F3.seatZ.set(s.id, { k: key, z }); return z;
}

function f3Sim(s, camX, camY) {
  try {
    const A = f3SLook(s), sit = s.pose === 'sit' || s.pose === 'swing', seatZ = f3SeatZ(s);
    const key = [Math.round(seatZ / 2), JSON.stringify(A.L), s.stage, s.pose, s.g, s.cur && s.cur.it === 'toa' ? 1 : 0, s.pose === 'lie' && s.cur ? s.cur.obj : ''].join('|');
    let e = F3.sims.get(s.id);
    if (!e || e.key !== key) {
      if (e) { F3.scene.remove(e.root); F3.scene.remove(e.blob); f3Dispose(e.root); }
      e = f3SBuild(s, A, sit, seatZ); e.key = key; e.headT = -1; e.torsoT = R.time;
      e.blob = new THREE.Mesh(F3.blobGeo, F3.blobMat); e.blob.scale.set(.55, 1, .55);
      F3.sims.set(s.id, e); F3.scene.add(e.root); F3.scene.add(e.blob);
    }
    const t = R.time + s.id * .37, St = ((STAGES[s.stage] || {}).s || 1) * (s.stage === 'bebis' ? 1.1 : 1);
    const x = s.x + (s.gx || 0), y = s.y + (s.gy || 0), dist = Math.hypot(x - camX, y - camY);
    // ansiktet (blinkningar, miner) ritas om ofta när man är nära
    if (R.time - e.headT > (dist < 6 ? .12 : .5)) { e.headT = R.time; if (e.baby) f3SBabyTex(e, s, A); else f3SHeadTex(e, s, A, t); }
    // ångan i duschen rör sig
    if (A.naken && e.torsoF && R.time - e.torsoT > .2) { e.torsoT = R.time; const [a, b, c2, d] = e.torsoBox; f3SPart(e.torsoF, s, 'torso', false, sit, a, b, c2, d); f3SPart(e.torsoB, s, 'torso', true, sit, a, b, c2, d); e.torsoMatF.map.needsUpdate = e.torsoMatB.map.needsUpdate = true; }
    // riktning (mjuk vridning)
    const d = s.dir || [0, 1], tgt = Math.atan2(d[0], d[1]);
    e.yaw = e.yaw == null ? tgt : angLerp(e.yaw, tgt, .25);
    const z0 = (s.pose === 'sit' || s.pose === 'lie' || s.pose === 'swing' ? seatZ : s.pose === 'bath' ? 6 : 0) + (typeof simLv === 'function' ? simLv(s) * WALL_H + (s.ride && s.ride.stair ? s.rideZ || 0 : 0) : 0);
    const R0 = e.root; R0.scale.setScalar(St / TZ); R0.rotation.order = 'YXZ';
    if (s.pose === 'lie' && !e.baby) {
      // ligger på rygg med huvudet åt det håll simmen är vänd
      R0.rotation.set(-Math.PI / 2, Math.atan2(-d[0], -d[1]), 0);
      R0.position.set(x - d[0] * 26 * .85 * St / TZ, z0 / TZ, y - d[1] * 26 * .85 * St / TZ);
    } else {
      R0.rotation.set(0, e.yaw, 0); R0.position.set(x, z0 / TZ, y);
    }
    // animation
    const walk = s.anim === 'walk' || s.pose === 'run', sp = s.pose === 'run' ? 16 : 10, sw = walk ? Math.sin(t * sp) : 0;
    let bob = walk ? Math.abs(Math.cos(t * sp)) * 2 : 0;
    if (s.anim === 'dance') bob = Math.abs(Math.sin(t * 6)) * 5;
    if (s.anim === 'jump') bob = Math.abs(Math.sin(t * 5)) * 18;
    e.body.position.y = bob - (s.pose === 'bath' ? 8 : 0) + (e.baby ? 0 : 0);
    e.body.rotation.z = s.pose === 'swing' ? Math.sin(t * 2.5) * .35 : 0;
    if (!e.baby) {
      e.body.scale.y = walk ? 1 : 1 + Math.sin(t * 2.1) * .008;      // andning
      if (!e.sit) e.legs.forEach((l, i) => { l.rotation.x = (i ? 1 : -1) * sw * .5; });
      else if (s.anim === 'bike') e.legs.forEach((l, i) => { l.position.y = -e.hipY + Math.max(0, Math.sin(t * 8 + i * Math.PI)) * 3; });
      const [aL, aR] = f3SArms(s, t, walk, sw);
      // 2D-vinkeln (i bildplanet) blir framåt i 3D, med lite utåt
      e.arms.forEach((a, i) => { const ang = i ? aR : aL; a.rotation.set((ang - .12) * (ang < -1.5 ? 1 : 1.15), 0, (i ? 1 : -1) * (ang < -1.5 ? .25 : .1)); });
      f3SProps(e, s);
      e.head.rotation.z = walk ? Math.sin(t * sp) * .04 : Math.sin(t * 1.1) * .02;
      const tl = e.hair && e.hair.userData.tail; if (tl) { tl.rotation.x = walk ? -.15 - Math.abs(Math.sin(t * sp)) * .2 : Math.sin(t * 1.3) * .05; tl.rotation.z = walk ? Math.sin(t * sp) * .15 : 0; }
    }
    e.blob.position.set(x, .006 + (typeof simLv === 'function' ? simLv(s) * WALL_H / TZ : 0), y); e.blob.scale.set(.55 * St, 1, .55 * St);
    e.root.visible = true; e.blob.visible = s.pose !== 'lie' && s.pose !== 'bath'; e.used = true;
  } catch (er) { console.warn('f3Sim', er); }
}
