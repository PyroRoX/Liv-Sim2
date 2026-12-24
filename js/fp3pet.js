'use strict';
// ============================================================================================
// Husdjur (hund och katt) i 3D för förstapersonsvyn. Samma mått, färger, mönster och rörelser
// som 2D-ritningen (drawPet): 2D-x (nosen framåt) blir z framåt, 2D-y nedåt blir y uppåt.
// ============================================================================================
function f3PetPose(p) { const a = p.anim; return a === 'sleep' || a === 'loaf' || a === 'gomma' ? 'curl' : a === 'sit' || a === 'beg' ? 'sit' : 'stand'; }

function f3PetBuild(p) {
  const K = PET_KINDS[p.kind], col = K.cols[p.col % K.cols.length], c2r = K.cols[p.col2 % K.cols.length], col2 = c2r === col ? '#f4f1ea' : c2r;
  const cat = p.kind === 'katt', young = petYoung(p), pose = f3PetPose(p), M = c => f3Mat(c);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const e = { root, body, legs: [], pose, cat };
  const ball = (par, c, x, y, z, sx, sy, sz) => { const m = f3SMesh(f3SBall(), M(c), x, y, z, sx, sy, sz); par.add(m); return m; };
  const dk = shade(col, -.3), stripe = shade(col, -.32);
  const bw = cat ? 12 : 15, bh = cat ? 6.5 : 8, legH = young ? 6 : 8, hr = cat ? 7 : 8.2, wide = cat ? 5.5 : 7;

  // huvud (egen grupp så att det kan nicka, äta och leka)
  const head = new THREE.Group(); e.head = head;
  ball(head, col, 0, 0, 0, hr, hr * .95, hr);
  if (cat) {
    for (const sd of [-1, 1]) {
      const ear = f3SMesh(f3HCone(2.8, 6.5), M(col), sd * 3.6, hr * .55, -.5); ear.rotation.set(-.15, 0, -sd * .32); head.add(ear);
      const inner = f3SMesh(f3HCone(1.6, 4.2), M('#f7a8b8'), sd * 3.6, hr * .6, .4); inner.rotation.set(-.15, 0, -sd * .32); inner.userData.noOl = true; head.add(inner);
    }
    ball(head, '#f08aa0', 0, -.8, hr - .2, 1.3, .9, .8).userData.noOl = true;
    if (p.pat === 'brost' || p.pat === 'flack') ball(head, col2, 0, -3, hr * .55, 4, 3, 3).userData.noOl = true;
    // morrhår
    for (const sd of [-1, 1]) for (const dy of [-1.4, -2.6]) { const w = f3SMesh(f3SCyl(.18, 7), M('#3b2f4a'), sd * 2, dy, hr - 1.2); w.rotation.set(0, 0, sd * (Math.PI / 2 - .12 - (dy + 2) * .1)); w.userData.noOl = true; head.add(w); }
  } else {
    const snoutC = p.pat === 'brost' ? col2 : shade(col, .12);
    ball(head, snoutC, 0, -2.2, hr - .5, 3.6, 3.3, 4.8);
    ball(head, '#3b2f4a', 0, -1, hr + 4, 1.7, 1.3, 1.2).userData.noOl = true;
    e.tongue = ball(head, '#ff7e9a', 0, -5.2, hr + 1.5, 1.6, 2.2, 1.2); e.tongue.userData.noOl = true;
    const earC = shade(p.pat === 'enf' ? col : col2, -.15);
    e.ears = [];
    for (const sd of [-1, 1]) { const ear = new THREE.Group(); ear.position.set(sd * (hr - 1.5), hr * .45, -1); head.add(ear); ball(ear, earC, sd * 1, -4.5, 0, 2.2, 5.5, 3.2); e.ears.push(ear); }
    if (p.pat === 'flack') ball(head, col2, -3, 3, 3, 3.6, 3, 3).userData.noOl = true;
  }
  // ögon
  const eyeC = cat && (p.col === 1 || p.col === 6) ? '#b7e36a' : '#3b2f4a';
  for (const sd of [-1, 1]) {
    const ey = ball(head, eyeC, sd * 3.2, 1.6, hr * .8, young ? 1.9 : 1.5, (young ? 1.9 : 1.5) * (pose === 'curl' && p.anim === 'sleep' ? .25 : 1), 1); ey.userData.noOl = true;
    if (eyeC !== '#3b2f4a') { const pu = ball(head, '#3b2f4a', sd * 3.2, 1.6, hr * .8 + .7, .45, 1.1, .5); pu.userData.noOl = true; }
    if (!(pose === 'curl' && p.anim === 'sleep')) ball(head, '#ffffff', sd * 3.2 + .4, 2.1, hr * .8 + .9, .55, .55, .4).userData.noOl = true;
  }

  // svans (gungar)
  const tail = new THREE.Group(); e.tail = tail;
  const tailC = p.pat === 'rand' ? shade(col, -.15) : col;
  if (cat) { let par = tail; for (let i = 0; i < 4; i++) { const seg = new THREE.Group(); seg.position.y = i ? 4.6 : 0; par.add(seg); seg.add(f3SMesh(f3SGeo('ptail', () => { const g = new THREE.CylinderGeometry(1.2, 1.3, 5, 8); g.translate(0, 2.5, 0); return g; }), M(i === 3 && p.pat !== 'enf' ? col2 : tailC))); seg.rotation.x = i ? -.35 : 0; par = seg; (e.tsegs = e.tsegs || []).push(seg); } }
  else { tail.add(f3SMesh(f3SGeo('ptaild', () => { const g = new THREE.CylinderGeometry(1.4, 2, 10, 8); g.translate(0, 5, 0); return g; }), M(tailC))); ball(tail, p.pat === 'enf' ? tailC : col2, 0, 10, 0, 1.5, 1.8, 1.5); }

  if (pose === 'curl') {
    // hopkrupen: låg kropp, huvudet vilar framtill, svansen runt kroppen
    ball(body, col, 0, 7, -2, wide + 2, (cat ? 7.5 : 8.5) * .9, cat ? 13 : 15);
    f3PetPattern(body, p, col, col2, stripe, 7, -2, cat ? 13 : 15, cat ? 7 : 8, wide + 2);
    head.position.set(cat ? 2 : 2.5, cat ? 7.5 : 8.5, cat ? 10 : 12); head.rotation.set(.25, .5, 0); body.add(head);
    tail.position.set(0, 3, -12); tail.rotation.set(-1.45, 0, 0); body.add(tail); e.curl = true;
    if (cat && e.tsegs) e.tsegs.forEach((s, i) => { if (i) s.rotation.set(-.15, 0, .45); });
    f3SOutline(root, 1); return e;
  }
  const sit = pose === 'sit', bodyY = sit ? 12 : 15;
  // ben: kolumner från kroppens undersida ned till golvet
  const legLen = bodyY - 2;
  const legG = f3SGeo(`pleg${legLen}`, () => { const g = new THREE.CylinderGeometry(2, 1.8, legLen, 10); g.translate(0, -legLen / 2, 0); return g; });
  const mkLeg = (x, z, far, len = 1) => { const L = new THREE.Group(); L.position.set(x, bodyY - 2, z); body.add(L); const m = f3SMesh(legG, M(far ? shade(col, -.08) : col), 0, 0, 0, 1, len, 1); L.add(m); ball(L, p.pat === 'brost' || p.pat === 'flack' ? col2 : shade(col, .08), 0, -legLen * len + 1, .8, 2.3, 1.5, 2.8); e.legs.push(L); return L; };
  if (sit) {
    for (const sd of [-1, 1]) mkLeg(sd * 3.2, bw - 4, false);
    for (const sd of [-1, 1]) ball(body, col, sd * 4, 4.5, -bw + 6, 3.2, 4.5, 6.5);       // bakben i sittande
    const torso = new THREE.Group(); torso.position.set(0, bodyY, 0); torso.rotation.x = -.45; body.add(torso);
    ball(torso, col, 0, 0, 0, wide, bh, bw); f3PetPattern(torso, p, col, col2, stripe, 0, 0, bw, bh, wide);
    head.position.set(0, bodyY + 14, bw - 3); body.add(head);
    tail.position.set(0, 3, -bw + 2); tail.rotation.set(-1.6, 0, 0); body.add(tail);
  } else {
    for (const [x, z] of [[-3.2, bw - 5], [3.2, bw - 5], [-3.2, -bw + 5], [3.2, -bw + 5]]) mkLeg(x, z, x > 0);
    ball(body, col, 0, bodyY, 0, wide, bh, bw); f3PetPattern(body, p, col, col2, stripe, bodyY, 0, bw, bh, wide);
    head.position.set(0, bodyY + 9, bw - 1); body.add(head);
    tail.position.set(0, bodyY + 2, -bw + 1.5); tail.rotation.set(cat ? -.5 : -.9, 0, 0); body.add(tail);
  }
  e.bodyY = bodyY;
  f3SOutline(root, 1);
  return e;
}

// päls: fläckar, ränder och vit bringa
function f3PetPattern(par, p, col, col2, stripe, y, z, bl, bh, bwid) {
  const M = c => f3Mat(c);
  const add = (c, x, yy, zz, sx, sy, sz) => { const m = f3SMesh(f3SBall(), M(c), x, yy, zz, sx, sy, sz); m.userData.noOl = true; par.add(m); };
  if (p.pat === 'flack') for (const [fx, fy, fz, r] of [[2.5, 3, -5, 4], [-3, 2.5, 3, 3.2], [1, 4, 6, 2.6], [-2, 1, -9, 2.4]]) add(col2, fx * bwid / 7, y + fy * bh / 8, z + fz * bl / 15, r, r * .7, r * 1.1);
  if (p.pat === 'rand') for (let i = -3; i <= 3; i++) { const t = new THREE.Mesh(f3SGeo('prand', () => new THREE.TorusGeometry(1, .09, 6, 24, Math.PI)), M(stripe)); const k = Math.sqrt(1 - (i * .22) ** 2); t.position.set(0, y, z + i * bl * .22); t.scale.set(bwid * k + .15, bh * k + .15, 1); t.rotation.set(0, 0, 0); t.userData.noOl = true; par.add(t); }
  if (p.pat === 'brost') add(col2, 0, y - bh * .25, z + bl * .7, bwid * .6, bh * .65, bl * .35);
}

function f3Pet(p, camX, camY) {
  try {
    const pose = f3PetPose(p), K = PET_KINDS[p.kind];
    const key = [p.kind, p.col, p.col2, p.pat, p.stage, pose, p.anim === 'sleep' ? 1 : 0].join('|');
    F3.pets = F3.pets || new Map(); let e = F3.pets.get(p.id);
    if (!e || e.key !== key) {
      if (e) { F3.scene.remove(e.root); F3.scene.remove(e.blob); f3Dispose(e.root); }
      e = f3PetBuild(p); e.key = key; e.blob = new THREE.Mesh(F3.blobGeo, F3.blobMat);
      F3.pets.set(p.id, e); F3.scene.add(e.root); F3.scene.add(e.blob);
    }
    const S = PET_STAGES[p.stage].s * (p.size || 1) * (p.kind === 'katt' ? .95 : 1.12), t = R.time + p.id * .53, cat = p.kind === 'katt';
    const d = p.dir || [1, 0], tgt = Math.atan2(d[0], d[1]); e.yaw = e.yaw == null ? tgt : angLerp(e.yaw, tgt, .25);
    const x = p.x, y = p.y, z0 = ((p.z || 0) + (p.lv | 0) * WALL_H + (p.ride && p.ride.stair ? p.rideZ || 0 : 0)) / TZ;
    e.root.scale.setScalar(S / TZ); e.root.position.set(x, z0, y); e.root.rotation.set(0, e.yaw, 0);
    const anim = p.anim, walk = anim === 'walk', run = p.act && p.act.run, sp = run ? 22 : 13, happy = ['happy', 'play', 'beg', 'hoppa', 'stryka'].includes(anim) || (walk && !cat);
    if (e.curl) { e.body.scale.y = 1 + (anim === 'sleep' ? Math.sin(t * 2) * .04 : 0); }
    else {
      // gången (djurrorelser.js): benen i ordningen vänster fram, höger fram, vänster bak, höger bak
      const GG = djurGang(p, e.pose === 'sit'), LL = e.bodyY - 2;
      const hopp = anim === 'hoppa' ? Math.abs(Math.sin(t * 7)) : -1;       // hälsar: studsar på bakbenen
      const vr = hopp >= 0 ? .4 + hopp * .25 : 0;      // lutningen sänker bakdelen: lyft kroppen lika mycket
      e.body.position.y = hopp >= 0 ? hopp * 7 + 13 * Math.sin(vr) : -GG.guppa; e.body.rotation.x = hopp >= 0 ? -vr : -GG.tipp;
      e.legs.forEach((L, i) => { const B = GG.ben[[1, 3, 0, 2][i]]; if (!B) return; L.rotation.x = -Math.atan2(B.dx, LL); L.scale.y = Math.max(.6, (LL - B.lyft) / LL); });
      if (anim === 'scratch' && e.legs[0]) e.legs[0].rotation.x = -1.2 + Math.sin(t * 14) * .4;
      // huvudet: äter (ned), leker (guppar), tittar runt
      const hy = anim === 'eat' ? -9 : anim === 'play' ? Math.sin(t * 9) * 1.5 : anim === 'scratch' ? 2 : 0;
      e.head.position.y = (e.pose === 'sit' ? e.bodyY + 14 : e.bodyY + 9) + hy + GG.nick;
      e.head.rotation.set(anim === 'eat' ? .6 : 0, anim === 'eat' || walk ? 0 : Math.sin(t * .7) * .35, anim === 'beg' ? Math.sin(t * 3) * .15 : 0);
      if (anim === 'skalla') { const h = Math.abs(Math.sin(t * 9)); e.head.position.y += h * 3; e.head.rotation.x = -h * .35; }
    }
    // svansen viftar
    const wag = happy ? Math.sin(t * (cat ? 4 : 16)) * (cat ? .3 : .6) : (cat ? Math.sin(t * 1.5) * .2 : 0);
    if (!e.curl) e.tail.rotation.z = wag;
    if (e.ears) e.ears.forEach((ear, i) => { ear.rotation.z = (walk ? Math.sin(t * sp) * .2 : 0) * (i ? 1 : -1); });
    if (e.tongue) e.tongue.visible = !e.curl && (happy || anim === 'eat');
    e.blob.position.set(x, z0 + .005, y); e.blob.scale.set(.6 * S, 1, .6 * S);
    e.root.visible = e.blob.visible = true; e.used = true;
  } catch (er) { console.warn('f3Pet', er); }
}
