'use strict';
// ============================================================================================
// Frisyrer i 3D för förstapersonsvyn. Varje frisyr byggs av en kalott runt huvudet plus egna
// 3D-delar (långt hår, hästsvans, flätor, knutar, tofsar, taggar ...), så att håret ser runt
// och naturligt ut från alla håll. Framifrån läggs 2D-frisyrens lugg exakt på kalotten.
// Mått som i 2D: huvudets mitt är origo, y uppåt i 3D (= -y i 2D), z framåt.
// ============================================================================================
// v: kalottens volym, cy: kalottens mitt (2D-y), side/back: hårfästets latitud i grader vid
// sidan och i nacken, long: längd på hår som hänger ned, x: extra 3D-delar
const F3H = {
  tunt: { v: .8, side: 4, back: -42, ring: 1 },
  snagg: { v: .5, side: 14, back: -44, a: .8 },
  kort: { v: 2, side: 14, back: -50 },
  sidbena: { v: 2.5, side: 12, back: -50 },
  tupe: { v: 2, side: 14, back: -50, x: 'tupe' },
  undercut: { v: 1, side: 18, back: -42, x: 'undercut' },
  spikar: { v: 1.5, side: 14, back: -48, x: 'spikar' },
  tuppkam: { v: .5, side: 20, back: -42, a: .7, x: 'tuppkam' },
  lockar: { v: 3, side: 8, back: -52, curly: 1 },
  pixie: { v: 1.6, side: 6, back: -52 },
  lugg: { v: 2, side: 4, back: -54 },
  page: { v: 2.5, side: -30, back: -58, long: 9, blunt: 1 },
  vagigt: { v: 3, side: -30, back: -58, long: 16, wavy: 1 },
  afro: { v: 7, cy: -3, side: -22, back: -63, curly: 1 },
  dreads: { v: 2, side: -8, back: -57, x: 'dreads' },
  manknut: { v: 1.6, side: 12, back: -48, x: 'manknut' },
  lang: { v: 2, side: -30, back: -58, long: 25 },
  lockigt: { v: 3.5, side: -30, back: -58, long: 22, curly: 1 },
  hast: { v: 1.4, side: 8, back: -52, x: 'hast' },
  hogsvans: { v: 1.4, side: 10, back: -50, x: 'hogsvans' },
  flata: { v: 1.4, side: 8, back: -52, x: 'flata' },
  flator: { v: 1.4, side: 6, back: -52, x: 'flator' },
  tofsar: { v: 1.6, side: 6, back: -52, x: 'tofsar' },
  knut: { v: 1.4, side: 10, back: -50, x: 'knut' },
  bullar: { v: 1.4, side: 10, back: -50, x: 'bullar' },
};
const f3HSmooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// hårfästets latitud (grader) runt huvudet; lon 0 = framåt
function f3HLine(cf, lonDeg) {
  const a = Math.abs(lonDeg);
  if (a >= 90) return cf.side + (cf.back - cf.side) * (1 - Math.cos((a - 90) / 90 * Math.PI)) / 2;
  return cf.side + (32 - cf.side) * ((90 - a) / 90) ** 2;
}

// kalottens form: tunn vid hårfästet (ligger an mot pannan; huvudet trycks in under håret, f3SHeadGeo, så att
// dess konturlinje inte syns igenom) och full volym en bit ovanför och bakåt. Ger [radie i sidled och djupled, radie i höjdled, lyft] för en punkt på kalotten (grader).
const F3H_MIN = .3;
function f3HCapR(cf, hr, latD, lonD) {
  const L = f3HLine(cf, lonD), f = f3HSmooth(L - 4, L + 26, latD), t = cf.v * f;
  return [hr + F3H_MIN + t, hr + F3H_MIN + t * 1.35, -(cf.cy ?? -1) * f];
}
// kalottens geometri: en sfär vars punkter flyttas ut efter f3HCapR där texturen har hår, och in i huvudet där
// den är genomskinlig (ansiktet). Då får håret en kant vid hårfästet och en egen konturlinje, som i 2D.
function f3HCapGeo(key, cf, hr, cv) {
  return f3SGeo('hcap3' + key + '|' + hr, () => {
    const alfa = f3HAlfa(cv), g = new THREE.SphereGeometry(1, 80, 48), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), latD = Math.asin(clamp(y, -1, 1)) * 180 / Math.PI, lonD = Math.atan2(x, z) * 180 / Math.PI;
      const [r, ry, dy] = f3HCapR(cf, hr, latD, lonD), a = f3HSmooth(.15, .6, alfa(uv.getX(i), uv.getY(i))), ri = hr - 2.5;
      p.setXYZ(i, x * (ri + (r - ri) * a), y * (ri + (ry - ri) * a) + dy * a, z * (ri + (r - ri) * a));
    }
    g.computeVertexNormals(); f3HSomNorm(g); return g;
  });
}
// samma normal för punkter på samma ställe (sfärens söm och polerna), annars spricker konturlinjen där
function f3HSomNorm(g) {
  const p = g.attributes.position, n = g.attributes.normal, M = new Map(), k = i => Math.round(p.getX(i) * 1e3) + ',' + Math.round(p.getY(i) * 1e3) + ',' + Math.round(p.getZ(i) * 1e3);
  for (let i = 0; i < p.count; i++) { const q = k(i), v = M.get(q) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); M.set(q, v); }
  for (let i = 0; i < p.count; i++) { const v = M.get(k(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
}
// hårets täckning (0–1) på kalottens textur vid uv (hårfästet och luggen), med lite marginal
function f3HAlfa(cv) {
  const W = cv.width, H = cv.height, D = cv.getContext('2d').getImageData(0, 0, W, H).data;
  return (u, v) => { let m = 0; for (const [du, dv] of [[0, 0], [-4, 0], [4, 0], [0, -4], [0, 4]]) { const x = clamp(Math.round(u * W) + du, 0, W - 1), y = clamp(Math.round((1 - v) * H) + dv, 0, H - 1); m = Math.max(m, D[(y * W + x) * 4 + 3]); } return m / 255; };
}

// kalottens textur (ekvirektangulär som three.js-sfären: framsidan vid u=.25)
function f3HCapTex(s, A, LH, cf, Rx, Ry, cyC) {
  const W = 1024, H = 512, cv = f3SCanvas(W, H), c = cv.getContext('2d');
  const hair = A.hair, dk = shade(hair, -.22), lt = shade(hair, .28), k = W / (2 * Math.PI * Rx);
  const U = lon => .25 + lon / 360, Yp = lat => (90 - lat) / 180 * H;
  // hårytan ovanför hårfästet
  const line = new Path2D(); for (let i = 0; i <= 96; i++) { const u = i / 96, lon = (u - .25) * 360, l = lon > 180 ? lon - 360 : lon; const x = u * W, y = Yp(f3HLine(cf, l)); i ? line.lineTo(x, y) : line.moveTo(x, y); }
  const area = new Path2D(line); area.lineTo(W, 0); area.lineTo(0, 0); area.closePath();
  c.save(); c.globalAlpha = cf.a || 1; c.fillStyle = hair; c.fill(area);
  c.restore();
  c.save(); c.clip(area);
  // slingor från hjässan nedåt och glans
  c.strokeStyle = dk; c.lineWidth = 1.1 * k; c.lineCap = 'round';
  for (let i = 0; i < 22; i++) { const u = (i + .5) / 22, x = u * W, w = Math.sin(i * 2.1) * 10; c.beginPath(); c.moveTo(x, Yp(80)); c.quadraticCurveTo(x + w, Yp(30), x - w * .5, Yp(-60)); c.stroke(); }
  if (cf.curly) { c.lineWidth = .9 * k; for (let i = 0; i < 140; i++) { const x = ((i * 0.618) % 1) * W, y = Yp(88 - ((i * 37) % 150)); c.beginPath(); c.arc(x, y, 2.3 * k, 0, Math.PI * 1.3); c.stroke(); } }
  c.strokeStyle = lt; c.globalAlpha = .55; c.lineWidth = 2.4 * k;
  c.beginPath(); c.moveTo(U(-70) * W, Yp(52)); c.quadraticCurveTo(U(-20) * W, Yp(64), U(30) * W, Yp(55)); c.stroke();
  c.restore();
  if (cf.ring) { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillRect(0, 0, W, Yp(22)); c.restore(); }
  // konturlinje längs hårfästet (inte över ansiktet: framsidan kommer från 2D-ritningen)
  c.save(); c.strokeStyle = OUT; c.lineWidth = 1.6 * k; c.lineJoin = 'round'; c.stroke(line); c.restore();

  // 2D-frisyren framifrån, projicerad rakt på kalottens framsida
  const E = Math.max(Rx, Ry) + 2, K2 = 8, fc = f3SCanvas(Math.round(E * 2 * K2), Math.round(E * 2 * K2)), fx = fc.getContext('2d');
  fx.setTransform(K2, 0, 0, K2, E * K2, (E - cyC) * K2); fx.lineJoin = fx.lineCap = 'round';
  try { hairDraw(fx, LH, 0, A.hr, hair, false, 'fram', 1, 1.6, 0); } catch (er) { tyst(er); }
  const fd = fx.getImageData(0, 0, fc.width, fc.height).data, FW = fc.width, FH = fc.height;
  const u0 = Math.floor(U(-85) * W), u1 = Math.ceil(U(85) * W), y1 = Math.ceil(Yp(-70));
  const img = c.getImageData(u0, 0, u1 - u0, y1), d = img.data, IW = u1 - u0;
  for (let py = 0; py < y1; py++) {
    const lat = (90 - (py + .5) / H * 180) * Math.PI / 180, cl = Math.cos(lat), sl = Math.sin(lat);
    for (let px = 0; px < IW; px++) {
      const lonD = (((u0 + px + .5) / W) - .25) * 360, wf = (1 - f3HSmooth(52, 80, Math.abs(lonD))) * f3HSmooth(.22, .5, cl * Math.cos(lonD * Math.PI / 180)); if (wf <= 0) continue;   // bara det som vetter framåt (inte hjässan)
      const lon = lonD * Math.PI / 180, latD = lat * 180 / Math.PI, [rr, ry, dy] = f3HCapR(cf, A.hr, latD, lonD), x2 = rr * cl * Math.sin(lon), y2 = -(ry * sl + dy);
      const sx = Math.round((x2 + E) * K2), sy = Math.round((y2 - cyC + E) * K2); let fr = 0, fg = 0, fb = 0, fa = 0;
      if (sx >= 0 && sy >= 0 && sx < FW && sy < FH) { const j = (sy * FW + sx) * 4; fr = fd[j]; fg = fd[j + 1]; fb = fd[j + 2]; fa = fd[j + 3] / 255; }
      const i = (py * IW + px) * 4, pa = d[i + 3] / 255, oa = wf * fa + (1 - wf) * pa;
      if (oa <= 0) { d[i + 3] = 0; continue; }
      const a1 = wf * fa / oa, a2 = (1 - wf) * pa / oa;
      d[i] = fr * a1 + d[i] * a2; d[i + 1] = fg * a1 + d[i + 1] * a2; d[i + 2] = fb * a1 + d[i + 2] * a2; d[i + 3] = oa * 255;
    }
  }
  c.putImageData(img, u0, 0);
  return cv;
}

// hår som hänger ned bakom och längs sidorna (långt hår, page, vågigt)
function f3HLongTex(A, cf) {
  const W = 512, H = 256, cv = f3SCanvas(W, H), c = cv.getContext('2d'), hair = A.hair, dk = shade(hair, -.22), lt = shade(hair, .25);
  const edge = new Path2D(); edge.moveTo(0, 0);
  // nederkanten: rak (page), vågig eller lockig, och lite kortare framtill vid kinderna
  const n = 64; for (let i = 0; i <= n; i++) {
    const u = i / n, side = Math.abs(u - .5) * 2, y = H * (1 - .06) - side ** 3 * H * (cf.blunt ? .15 : .3);
    const w = cf.curly ? Math.abs(Math.sin(u * Math.PI * 14)) * -H * .05 : cf.wavy ? Math.sin(u * Math.PI * 10) * H * .03 : cf.blunt ? 0 : Math.sin(u * Math.PI * 22) * H * .012;
    edge.lineTo(u * W, y + w);
  }
  edge.lineTo(W, 0); edge.closePath();
  c.fillStyle = hair; c.fill(edge);
  c.save(); c.clip(edge); c.strokeStyle = dk; c.lineWidth = 3;
  for (let i = 0; i < 26; i++) { const x = (i + .5) / 26 * W, w = (cf.wavy || cf.curly ? 14 : 5) * Math.sin(i * 1.7); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + w, H * .3, x - w, H * .6, x + w * .5, H); c.stroke(); }
  if (cf.curly) for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(((i * .618) % 1) * W, ((i * 37) % 97) / 97 * H, 7, 0, Math.PI * 1.3); c.stroke(); }
  c.strokeStyle = lt; c.globalAlpha = .4; c.lineWidth = 6; c.beginPath(); c.moveTo(W * .3, H * .12); c.quadraticCurveTo(W * .5, H * .2, W * .7, H * .12); c.stroke();
  c.restore();
  c.strokeStyle = OUT; c.lineWidth = 7; c.lineJoin = 'round'; c.stroke(edge);
  return cv;
}

function f3HMat(col) { return f3Mat(col); }
function f3HMesh(parent, geo, col, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { const m = f3SMesh(geo, f3HMat(col), x, y, z, sx, sy, sz); m.rotation.set(rx, ry, rz); parent.add(m); return m; }
const f3HCone = (r, h) => f3SGeo(`hc${r}|${h}`, () => { const g = new THREE.ConeGeometry(r, h, 10); g.translate(0, h / 2, 0); return g; });
function f3HDir(lat, lon) { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180; return new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)); }

// bygg frisyren; returnerar en grupp med huvudets mitt som origo
function f3HairBuild(s, A) {
  const g = new THREE.Group();
  const LH = A.L.hat && HAT_FLAT[A.L.hair] ? { ...A.L, hair: HAT_FLAT[A.L.hair] } : A.L, st = LH.hair || 'kort', cf = F3H[st] || F3H.kort;
  if (st === 'flint') return g;
  const hr = A.hr, hair = A.hair, dk = shade(hair, -.22), tieC = '#e2553f';
  const Rx = hr + cf.v, Ry = hr + cf.v * 1.35, cyC = cf.cy ?? -1;
  // kalotten
  const capCv = f3HCapTex(s, A, LH, cf, Rx, Ry, cyC);
  { const m = new THREE.Mesh(f3HCapGeo(LH.hair + (A.L.hat ? 'h' : ''), cf, hr, capCv), f3STexMat(capCv)); m.userData.ol = true; g.add(m); g.userData.cap = [LH.hair + (A.L.hat ? 'h' : ''), capCv]; }
  // långt hår: en öppen cylinder runt bakhuvudet och sidorna
  if (cf.long) {
    const top = 2, len = cf.long + top, rb = Rx + (cf.curly ? 2.6 : cf.wavy ? 2 : 1.2), al = 1.95;
    // volym: håret buktar ut bakåt (mest en bit ned, där det faller ut över nacken och ryggen) och lite åt sidorna
    const vol = cf.curly ? 6 : cf.wavy ? 5 : 4 + Math.min(1.5, cf.long / 20);
    const mk = (r0, r1, v) => { const q = new THREE.CylinderGeometry(r0, r1, len, 30, 14, true, Math.PI - al, al * 2); q.translate(0, top - len / 2, 0);
      const p = q.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (top - y) / len, r = Math.hypot(x, z) || 1, bak = Math.max(0, -z / r);
        const ut = v * (Math.sin(Math.min(1, t * 1.5) * Math.PI / 2) * (1 - t * .25)) * (.35 + .65 * bak);
        p.setXYZ(i, x * (1 + ut / r * .55), y, z - ut * bak);
      }
      q.computeVertexNormals(); return q; };
    const geo = f3SGeo(`hlong${Rx}|${rb}|${len}|${vol}`, () => mk(Rx - .5, rb, vol));
    const ytter = new THREE.Mesh(geo, f3STexMat(f3HLongTex(A, cf))); g.add(ytter);
    // insidan: ett lager till innanför, i mörkare färg, så att håret ser tjockt ut när man ser det från sidan och underifrån
    g.add(new THREE.Mesh(f3SGeo(`hlongi${Rx}|${rb}|${len}|${vol}`, () => mk(Rx - 1.2, rb - 1.6, vol - 1.6)), f3Mat(shade(hair, -.3))));
  }
  const x = cf.x;
  if (x === 'knut') f3HMesh(g, f3SBall(), hair, 0, hr + 2.5, -3, 6, 5.5, 6);
  if (x === 'manknut') { f3HMesh(g, f3SBall(), hair, 0, hr + .5, -6, 4.5, 4.2, 4.5); f3HMesh(g, f3SCyl(2.6, 1.6), tieC, 0, hr - 1.5, -5.2, 1, 1, 1, -.9); }
  if (x === 'bullar') for (const sd of [-1, 1]) f3HMesh(g, f3SBall(), hair, sd * (hr - 3), hr - .5, -1, 5.5, 5.5, 5.5);
  if (x === 'hast' || x === 'hogsvans') {
    const hi = x === 'hogsvans', ty = hi ? hr - 2 : -1, tz = -(hi ? Rx * .78 : Rx + .2);
    const tail = new THREE.Group(); tail.position.set(0, ty, tz); g.add(tail); g.userData.tail = tail;
    f3HMesh(tail, f3SCyl(2.4, 2), tieC, 0, 1, 0, 1, 1, 1, Math.PI / 2 * .9);
    f3HMesh(tail, f3SBall(), hair, 0, -9, -2.2, 3.6, 10, 3.2, .15);
    f3HMesh(tail, f3SBall(), dk, 0, -17, -3, 2, 3, 2);
  }
  if (x === 'flata' || x === 'flator') {
    const two = x === 'flator', segs = two ? 4 : 5;
    for (const sd of two ? [-1, 1] : [0]) {
      for (let i = 0; i < segs; i++) { const w = (two ? 3 : 3.4) * (1 - i / segs * .35); f3HMesh(g, f3SBall(), i % 2 ? dk : hair, sd * (hr - 1 + i * .25), -3 - i * 4.4, two ? -4 : -(Rx + .4 + i * .35), w, 3.1, w * .9); }
      const ey = -3 - segs * 4.4 + 1.5, ez = two ? -4 : -(Rx + .4 + segs * .35);
      f3HMesh(g, f3SCyl(2, 2), tieC, sd * (hr - 1 + segs * .25), ey + 1, ez);
      f3HMesh(g, f3HCone(1.8, 5), hair, sd * (hr - 1 + segs * .25), ey - 1, ez, 1, 1, 1, Math.PI);
    }
  }
  if (x === 'tofsar') for (const sd of [-1, 1]) {
    f3HMesh(g, f3SCyl(2.2, 2), tieC, sd * (hr + .5), 3, -1, 1, 1, 1, 0, 0, sd * 1.2);
    f3HMesh(g, f3SBall(), hair, sd * (hr + 5), -2, -2, 4, 8.5, 4, 0, 0, sd * .45);
  }
  if (x === 'spikar') for (const [la, lo, h] of [[88, 0, 8], [68, 25, 7], [68, -30, 7], [62, 95, 6], [62, -95, 6], [66, 160, 6.5], [70, -150, 6.5], [50, 55, 5.5], [50, -60, 5.5]]) {
    const n = f3HDir(la, lo), m = f3HMesh(g, f3HCone(2.6, h), hair, n.x * (Rx - 1), n.y * (Ry - 1) - cyC, n.z * (Rx - 1)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  }
  if (x === 'tuppkam') for (const [a, h] of [[35, 7], [60, 9.5], [85, 10.5], [110, 9.5], [135, 8], [158, 6]]) {
    const n = new THREE.Vector3(0, Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)), m = f3HMesh(g, f3HCone(2.8, h), hair, 0, n.y * (Ry - .5) - cyC, n.z * (Rx - .5), 1, 1, .7); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  }
  if (x === 'tupe') f3HMesh(g, f3SBall(), hair, 0, hr - 1, 5.5, 7.5, 4.5, 6.5, -.3);
  if (x === 'undercut') f3HMesh(g, f3SBall(), hair, 1, hr - 2.5, 1, hr * .92, 4.5, hr * .9);
  if (x === 'dreads') for (let i = 0; i < 11; i++) {
    const th = Math.PI - 1.95 + i / 10 * 3.9, len = 15 + (i % 3) * 3 + (Math.abs(i - 5) < 3 ? 4 : 0);
    f3HMesh(g, f3SCyl(2.1, len), i % 2 ? dk : hair, Math.sin(th) * (Rx - .6), 0, Math.cos(th) * (Rx - .6));
    f3HMesh(g, f3SBall(), i % 2 ? dk : hair, Math.sin(th) * (Rx - .6), -len, Math.cos(th) * (Rx - .6), 2.1, 2.1, 2.1);
  }
  return g;
}

// hattar i 3D (mössa, keps, hatt, solhatt, hårband, basker, blomkrans)
function f3HRibTex(col, n, vertical = true) {
  const cv = f3SCanvas(256, 128), c = cv.getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, 256, 128);
  c.strokeStyle = shade(col, -.2); c.lineWidth = 3;
  for (let i = 0; i < n; i++) { const x = (i + .5) / n * 256; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 128); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < n; i++) c.fillRect(i / n * 256 + 2, 0, 3, 128);
  return cv;
}
const f3HDome = () => f3SGeo('hdome', () => new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2));
function f3HatBuild(s, A) {
  const h = A.L.hat; if (!h) return null;
  const g = new THREE.Group(), hr = A.hr, PI = Math.PI;
  const col = CLOTHC[(A.L.hatc ?? 4) % CLOTHC.length], dk = shade(col, -.2), lt = shade(col, .45);
  const LH = HAT_FLAT[A.L.hair] || A.L.hair, cf = F3H[LH] || F3H.kort;
  // hatten måste rymma frisyrens kalott
  const R = Math.max(hr + (HAIR_VOL[LH] || 1.5) * .7, LH === 'flint' ? hr + .4 : hr + cf.v + .5), T = hr;
  if (h === 'mossa') {
    const yb = 6.5, ribs = f3STexMat(f3HRibTex(col, 18));
    { const d = f3SMesh(f3HDome(), ribs, 0, yb, 0, R, R + 1, R * .98); d.userData.ol = true; g.add(d); }
    const cuffG = f3SGeo(`hcuff${R}`, () => new THREE.CylinderGeometry(R + 1, R + 1.1, 5, 32, 1, true));
    g.add(f3SMesh(cuffG, f3STexMat(f3HRibTex(dk, 40)), 0, yb, 0, 1, 1, .98));
    f3HMesh(g, f3SBall(), lt, Math.sin(R * 3) * .4, yb + R + 3.4, 0, 3.6, 3.4, 3.6);
  } else if (h === 'keps') {
    const yb = 6.2, crown = f3HMesh(g, f3HDome(), col, 0, yb, 0, R - .3, R * .8, R * .98);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, seam = f3HMesh(g, f3SGeo('hseam', () => new THREE.TorusGeometry(1, .012, 4, 24, PI / 2)), dk, 0, yb, 0, R - .2, R * .8 + .1, R - .2, 0, a, PI / 2); seam.rotation.set(0, a, 0); seam.userData.noOl = true; }
    f3HMesh(g, f3SBall(), dk, 0, yb + R * .8, 0, 1.5, 1, 1.5);
    const visor = f3SGeo(`hvisor${R}`, () => { const q = new THREE.CylinderGeometry(R * .95, R * .95, 1.1, 24, 1, false, -PI / 2, PI); q.scale(1, 1, .9); return q; });
    f3HMesh(g, visor, dk, 0, yb - .3, R * .55, 1, 1, 1, .12);
    f3HMesh(g, f3SGeo(`hband${R}`, () => new THREE.CylinderGeometry(R - .1, R - .1, 1.6, 32, 1, true)), shade(col, -.32), 0, yb + .6, 0, 1, 1, .98);
  } else if (h === 'hatt' || h === 'solhatt') {
    const sun = h === 'solhatt', bw = sun ? R + 9 : R + 5.5, bc = sun ? '#f1dfa4' : col, yb = 7, top = sun ? T + 4 : T + 7, chh = top - yb;
    const brim = f3SGeo(`hbrim${bw}|${sun}`, () => { const q = new THREE.CylinderGeometry(bw, bw, 1, 40); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const rr = Math.hypot(p.getX(i), p.getZ(i)) / bw; p.setY(i, p.getY(i) + rr * rr * (sun ? -1.4 : 1.2) * (p.getZ(i) > 0 || sun ? 1 : -.2)); } q.computeVertexNormals(); return q; });
    if (sun) { const b = f3SMesh(brim, f3STexMat(f3HStrawTex(bc)), 0, yb, 0); b.userData.ol = true; g.add(b); } else f3HMesh(g, brim, dk, 0, yb, 0);
    const crownG = f3SGeo(`hcrown${R}|${chh}`, () => { const q = new THREE.CylinderGeometry(R * .7, R * .8, chh, 28); q.translate(0, chh / 2, 0); return q; });
    if (sun) { const cw = f3SMesh(crownG, f3STexMat(f3HStrawTex(bc)), 0, yb, 0); cw.userData.ol = true; g.add(cw); } else f3HMesh(g, crownG, bc, 0, yb, 0);
    if (!sun) f3HMesh(g, f3SBall(), shade(bc, -.15), 0, top, 0, R * .55, 1.2, R * .45);   // intryckt topp
    f3HMesh(g, f3SGeo(`hband2${R}`, () => new THREE.CylinderGeometry(R * .78, R * .8, 2.4, 28, 1, true)), sun ? col : '#2b1d16', 0, yb + 1.8, 0);
    if (sun) { const fl = new THREE.Group(); fl.position.set(-R * .55, yb + 2.2, R * .55); g.add(fl); f3HFlower(fl, '#ff7eb6', 1.4); }
    else f3HMesh(g, f3SBall(), '#e2553f', R * .62, yb + 2.4, R * .45, .5, 1.8, 1.2, 0, .6);   // fjäder
  } else if (h === 'harband') {
    const band = f3SGeo('hhb', () => new THREE.TorusGeometry(1, .1, 8, 32, PI * .86));
    const m = f3HMesh(g, band, col, 0, 0, 2.5, R + .4, R + .9, R + .4); m.rotation.set(-.35, 0, PI * .07);
    const bow = new THREE.Group(); bow.position.set(-R * .6, R * .62, 5); bow.rotation.set(-.3, -.5, .3); g.add(bow);
    for (const sd of [-1, 1]) { const w = f3HMesh(bow, f3HCone(2.6, 4.4), col, sd * 2.1, 0, 0, 1, 1, .45, 0, 0, sd * PI / 2); }
    f3HMesh(bow, f3SBall(), dk, 0, 0, 0, 1.5, 1.5, 1.2);
  } else if (h === 'basker') {
    const b = f3HMesh(g, f3SBall(), col, -1.5, T - 1, -.5, R + 1.8, 4.6, R + 1.5, 0, 0, .15);
    f3HMesh(g, f3SGeo(`hbandb${R}`, () => new THREE.TorusGeometry(R - .2, .9, 8, 32)), dk, -.6, T - 3.6, -.3, 1, 1, .98, PI / 2, 0, .15);
    f3HMesh(g, f3SCyl(.9, 2.6), dk, -2.2, T + 5.4, -.5);
  } else if (h === 'blomkrans') {
    const yb = 6.5, cols = ['#ff7eb6', '#f6d04d', '#ffffff', '#a05bd6', '#ff9b5a'];
    f3HMesh(g, f3SGeo(`hwreath${hr}`, () => new THREE.TorusGeometry(hr + 1, .7, 8, 36)), '#4f9a4a', 0, yb, 0, 1, 1, .98, PI / 2);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * PI * 2, fl = new THREE.Group(); fl.position.set(Math.sin(a) * (hr + 1.2), yb + .6, Math.cos(a) * (hr + 1.2)); fl.rotation.set(-.4, a, 0); g.add(fl);
      f3HFlower(fl, cols[i % cols.length], 1.15);
      if (i % 2) f3HMesh(g, f3SBall(), '#5fbf6f', Math.sin(a + .26) * (hr + 1.6), yb - .3, Math.cos(a + .26) * (hr + 1.6), 1.6, .5, .9, 0, a, .4);
    }
  }
  return g;
}
function f3HFlower(parent, col, k) {
  for (let i = 0; i < 5; i++) { const b = i / 5 * Math.PI * 2; f3HMesh(parent, f3SBall(), col, Math.cos(b) * 1.5 * k, Math.sin(b) * 1.5 * k, 0, 1.25 * k, 1.25 * k, .7 * k); }
  f3HMesh(parent, f3SBall(), '#f6d04d', 0, 0, .5 * k, .95 * k, .95 * k, .8 * k);
}
function f3HStrawTex(col) {
  const cv = f3SCanvas(256, 128), c = cv.getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, 256, 128);
  c.strokeStyle = shade(col, -.16); c.lineWidth = 2;
  for (let y = 4; y < 128; y += 7) { c.beginPath(); for (let x = 0; x <= 256; x += 8) c.lineTo(x, y + ((x / 8) % 2 ? 2 : -1)); c.stroke(); }
  return cv;
}
