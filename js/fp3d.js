/* Liv_Sim 2 – riktig 3D i förstapersonsvyn (three.js, laddas först när vyn används).
   Möblerna byggs i 3D av samma ritkod som i 2D: B.box/B.cyl/B.ball blir riktiga lådor,
   cylindrar och klot, dekor på lådornas sidor blir texturer och B.custom blir platta bilder.
   I vyn ovanifrån används som vanligt den tecknade 2D-grafiken. */
'use strict';

const F3 = { ready: false, loading: false, failed: false, R: null, scene: null, cam: null, cv: null,
  lotKey: null, lot: null, objs: new Map(), sims: new Map(), doors: [], mats: new Map(), geo: new Map(), lamps: [], tex: [] };
const TZ = 45;                                      // z-enheter per ruta
const S3 = 2;                                       // texturupplösning (pixlar per iso-pixel)
const S3F = 6;                                      // möblernas målade sidor (luckor, handtag) är skarpa även på nära håll

function f3Load() {
  if (F3.loading || F3.ready || F3.failed) return; F3.loading = true;
  // three.js och fordonsmodellerna (js/modeller3d.js, ca 2 MB) laddas först när 3D-vyn används
  let n = 2;
  const done = () => { if (--n) return; try { f3Init(); F3.ready = true; } catch (e) { console.warn('3D gick inte att starta', e); F3.failed = true; } };
  const sc = document.createElement('script'); sc.src = 'js/vendor/three.min.js';
  sc.onload = done; sc.onerror = () => { F3.failed = true; };
  const md = document.createElement('script'); md.src = 'js/modeller3d.js';
  md.onload = md.onerror = done; // utan modellerna ritas de enklare fordonen
  document.head.append(sc, md);
}
function f3Init() {
  const cv = document.createElement('canvas'); cv.id = 'fp3'; cv.hidden = true;
  $('#fpv').insertAdjacentElement('beforebegin', cv); F3.cv = cv;
  const R3 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R3.outputEncoding = THREE.sRGBEncoding;
  F3.R = R3; F3.scene = new THREE.Scene(); F3.cam = new THREE.PerspectiveCamera(60, 1, .05, 80);
  const sc = F3.scene;
  F3.hemi = new THREE.HemisphereLight(0xffffff, 0xcfc4b4, .9); sc.add(F3.hemi);
  F3.amb = new THREE.AmbientLight(0xfff1dc, 0); sc.add(F3.amb);
  F3.sun = new THREE.DirectionalLight(0xfff4e0, .55); F3.sun.position.set(-6, 10, 4); sc.add(F3.sun); sc.add(F3.sun.target);
  for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffd59a, 0, 6, 1.6); sc.add(l); F3.lamps.push(l); }
  sc.fog = new THREE.Fog(0xdfe9f2, 10, 34);
  // mark runt tomten
  const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0x8fcf6a }));
  g.rotation.x = -Math.PI / 2; g.position.set(W / 2, -.01, H / 2); sc.add(g); F3.ground = g;
  F3.lotG = new THREE.Group(); sc.add(F3.lotG);
  F3.lineMat = new THREE.LineBasicMaterial({ color: 0x3b2f4a, transparent: true, opacity: .5 });
  F3.blobGeo = new THREE.CircleGeometry(.5, 24); F3.blobGeo.rotateX(-Math.PI / 2);
  F3.blobMat = new THREE.MeshBasicMaterial({ color: 0x281c3c, transparent: true, opacity: .16, depthWrite: false });
}

// ---- material och geometri ------------------------------------------------------------------
function f3Col(col) {
  if (!col) return { c: '#cccccc', a: 1 };
  if (typeof col === 'string' && col.startsWith('rgba')) { const m = col.match(/rgba\(([^)]+)\)/); if (m) { const p = m[1].split(',').map(Number); return { c: `rgb(${p[0]},${p[1]},${p[2]})`, a: p[3] }; } }
  return { c: col, a: 1 };
}
function f3Mat(col, alpha) {
  const k = col + '|' + (alpha ?? 1); let m = F3.mats.get(k); if (m) return m;
  const { c, a } = f3Col(col), op = (alpha ?? 1) * a;
  m = new THREE.MeshLambertMaterial({ color: new THREE.Color().setStyle(c).convertSRGBToLinear(), transparent: op < 1, opacity: op, side: THREE.DoubleSide, depthWrite: op >= .95 });
  F3.mats.set(k, m); return m;
}
function f3Box(w, h, d) { const k = `b${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`; let g = F3.geo.get(k); if (!g) { g = new THREE.BoxGeometry(Math.max(w, .004), Math.max(h, .004), Math.max(d, .004)); F3.geo.set(k, g); } return g; }
function f3Edges(w, h, d) { const k = `e${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`; let g = F3.geo.get(k); if (!g) { g = new THREE.EdgesGeometry(f3Box(w, h, d)); F3.geo.set(k, g); } return g; }
function f3Tex(cv) { const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
function f3Dispose(obj) {
  obj.traverse(n => { const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : []; for (const m of ms) if (m.userData.own) { if (m.map) m.map.dispose(); m.dispose(); } if (n.geometry && n.geometry.userData.own) n.geometry.dispose(); });
}

// ---- 3D-byggare: samma gränssnitt som 2D-byggaren --------------------------------------------
function Builder3(o) {
  const grp = new THREE.Group(); grp.matrixAutoUpdate = false;
  // lokala axlar (u, z, v) -> världen (x, höjd, y) via tf()
  const [ox, oy] = tf(o, 0, 0), [ux, uy] = tf(o, 1, 0), [vx, vy] = tf(o, 0, 1);
  grp.matrix.set(ux - ox, 0, vx - ox, ox, 0, 1, 0, 0, uy - oy, 0, vy - oy, oy, 0, 0, 0, 1);
  const faceMat = (name, base, decos, u, v, z, w, d, h) => {
    const list = decos.filter(x => (x.f || 'front') === name); if (!list.length) return base;
    const z1 = z + h, wpx = (name === 'left' || name === 'right') ? d * TZ : w * TZ, hpx = name === 'top' ? d * TZ : h;
    const cw = Math.min(1024, Math.max(8, Math.ceil(wpx * S3F))), ch = Math.min(1024, Math.max(8, Math.ceil(hpx * S3F)));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
    c.fillStyle = f3Col(base.userData.col).c; c.fillRect(0, 0, cw, ch);
    c.setTransform(cw / Math.max(wpx, .01), 0, 0, ch / Math.max(hpx, .01), 0, 0); c.lineJoin = 'round'; c.lineCap = 'round';
    const P = name === 'front' ? (uu, vv, zz) => [(uu - u) * TZ, z1 - zz]
      : name === 'back' ? (uu, vv, zz) => [(u + w - uu) * TZ, z1 - zz]
        : name === 'right' ? (uu, vv, zz) => [(v + d - vv) * TZ, z1 - zz]
          : name === 'left' ? (uu, vv, zz) => [(vv - v) * TZ, z1 - zz]
            : (uu, vv, zz) => [(uu - u) * TZ, (vv - v) * TZ];
    for (const dd of list) {
      try {
        if (dd.fn) { dd.fn(c, P); continue; }
        c.save(); if (dd.a != null) c.globalAlpha = dd.a; poly(c, dd.pts.map(p => P(...p)), dd.c, dd.s === 0 ? null : (dd.s || OUT), dd.lw || 1); c.restore();
      } catch (e) { tyst(e); }
    }
    const m = new THREE.MeshLambertMaterial({ map: f3Tex(cv), side: THREE.DoubleSide, transparent: base.transparent, opacity: base.opacity });
    m.userData.own = 1; return m;
  };
  return {
    prims: [], group: grp, P: (u, v, z) => { const [x, y] = tf(o, u, v); return iso(x, y, z); },
    box(u, v, z, w, d, h, col, deco = [], opt = {}) {
      const base = f3Mat(col, opt.alpha); base.userData.col = col;
      const top = opt.top ? f3Mat(opt.top, opt.alpha) : base;
      const hz = h / TZ, decos = (deco || []).filter(Boolean);
      const mats = decos.length ? [faceMat('right', base, decos, u, v, z, w, d, h), faceMat('left', base, decos, u, v, z, w, d, h), decos.some(x => x.f === 'top') ? faceMat('top', top, decos, u, v, z, w, d, h) : top, base, faceMat('front', base, decos, u, v, z, w, d, h), faceMat('back', base, decos, u, v, z, w, d, h)]
        : [base, base, top, base, base, base];
      const m = new THREE.Mesh(f3Box(w, hz, d), mats); m.position.set(u + w / 2, z / TZ + hz / 2, v + d / 2); grp.add(m);
      if (!opt.noStroke && w > .03 && d > .03 && hz > .03 && f3Col(col).a > .5) { const e = new THREE.LineSegments(f3Edges(w, hz, d), F3.lineMat); e.position.copy(m.position); grp.add(e); }
    },
    cyl(u, v, z, r, h, col, opt = {}) {
      const rt = opt.top != null ? opt.top : r, hz = Math.max(h / TZ, .004);
      const g = new THREE.CylinderGeometry(Math.max(rt, .002), Math.max(r, .002), hz, 22); g.userData.own = 1;
      const side = f3Mat(col), cap = f3Mat(opt.cap || shade(col, .15));
      const m = new THREE.Mesh(g, [side, cap, side]); m.position.set(u, z / TZ + hz / 2, v); grp.add(m);
    },
    ball(u, v, z, r, col, opt = {}) {
      const sq = opt.squash || 1, g = new THREE.SphereGeometry(Math.max(r, .003), 18, 12); g.userData.own = 1;
      const m = new THREE.Mesh(g, f3Mat(col)); m.scale.y = sq; m.position.set(u, z / TZ + r * sq, v); grp.add(m);
    },
    custom(u, v, w, d, z0, z1, fn) { // fria teckningar blir en platt bild som vänder sig mot kameran
      const pts = []; for (const a of [u, u + w]) for (const b of [v, v + d]) for (const zz of [z0, z1]) pts.push(iso(a, b, zz));
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      x0 -= 12; y0 -= 24; x1 += 12; y1 += 8;
      const cw = Math.min(1024, Math.ceil((x1 - x0) * S3)), ch = Math.min(1024, Math.ceil((y1 - y0) * S3)); if (cw < 2 || ch < 2) return;
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
      c.setTransform(S3, 0, 0, S3, -x0 * S3, -y0 * S3); c.lineJoin = 'round'; c.lineCap = 'round';
      try { fn(c, (a, b, zz) => iso(a, b, zz)); } catch (e) { return; }
      const mat = new THREE.SpriteMaterial({ map: f3Tex(cv), transparent: true, depthWrite: false }); mat.userData.own = 1;
      const sp = new THREE.Sprite(mat), cu = u + w / 2, cvv = v + d / 2, gy = (cu + cvv) * HHt, yc = (y0 + y1) / 2;
      sp.scale.set((x1 - x0) / TZ, (y1 - y0) / TZ, 1); sp.position.set(cu, Math.max(0, gy - yc) / TZ, cvv); sp.renderOrder = 2; grp.add(sp);
    },
    rect(f, u0, v0, u1, v1, z0, z1, c, extra = {}) {
      if (f === 'top') return { f, pts: [[u0, v0, z0], [u1, v0, z0], [u1, v1, z0], [u0, v1, z0]], c, ...extra };
      return { f, pts: [[u0, v0, z0], [u1, v1, z0], [u1, v1, z1], [u0, v0, z1]], c, ...extra };
    }
  };
}

// ---- huset: golv, väggar, fönster, dörrar och tak -------------------------------------------
function f3BuildLot() {
  const G0 = F3.lotG; while (G0.children.length) { const n = G0.children.pop(); f3Dispose(n); }
  F3.doors = []; F3.bulbs = [];
  // en grupp per våning, staplade på varandra
  const N = typeof levelsN === 'function' ? levelsN() : 1;
  for (let l = 0; l < N; l++) { const L = new THREE.Group(); L.position.y = l * WALL_H / TZ; G0.add(L); if (N > 1) withLv(l, () => f3BuildLevel(L, l)); else f3BuildLevel(L, 0); }
}
function f3BuildLevel(L, lv) {
  // golvet som en enda textur (golvmönster, plankor och kakelfogar)
  const PX = 64, cv = document.createElement('canvas'); cv.width = W * PX; cv.height = H * PX; const c = cv.getContext('2d');
  const hole = lv && typeof stairHoles === 'function' ? stairHoles(lv) : null;   // hål där trappor kommer upp
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = y < LOT_H ? G.lot.floor[y][x] : -9;
    if (lv && (f < 0 || hole.has(y * W + x))) continue;            // övervåning: bara där det finns golv
    const col = floorCol(x, y) || '#8fcf6a'; c.fillStyle = col; c.fillRect(x * PX, y * PX, PX, PX);
    const F = f >= 0 ? FLOORS[f] || FLOORS[0] : null;
    if (F && F.p === 'plank') { c.strokeStyle = shade(F.c[1], -.12); c.lineWidth = 2; for (const t of [.33, .66]) { c.beginPath(); c.moveTo(x * PX, (y + t) * PX); c.lineTo((x + 1) * PX, (y + t) * PX); c.stroke(); } const off = hash(x, y) * .8 + .1; c.beginPath(); c.moveTo((x + off) * PX, y * PX); c.lineTo((x + off) * PX, (y + .33) * PX); c.stroke(); }
    if (F && (F.p === 'tile' || F.p === 'check')) { c.strokeStyle = shade(F.c[1], -.18); c.lineWidth = 2; c.strokeRect(x * PX + 1, y * PX + 1, PX - 2, PX - 2); }
    if (f === -1 && hash(x * 3, y * 7) > .6) { c.strokeStyle = shade(col, -.15); c.lineWidth = 2; for (let i = 0; i < 4; i++) { const gx = x * PX + hash(x + i, y) * PX, gy = y * PX + hash(y, x + i) * PX; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + 2, gy - 6); c.stroke(); } }
  }
  // mattor målas direkt på golvet
  for (const o of G.objs) { const D = OBJ[o.t]; if (!D || D.draw !== 'rug' || o.hidden || (o.lv | 0) !== lv) continue; const [w, d] = objDims(o); c.fillStyle = D.cols[(o.c || 0) % D.cols.length]; const r = PX * .25; c.beginPath(); c.roundRect ? c.roundRect((o.x + .1) * PX, (o.y + .1) * PX, (w - .2) * PX, (d - .2) * PX, r) : c.rect((o.x + .1) * PX, (o.y + .1) * PX, (w - .2) * PX, (d - .2) * PX); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.stroke(); }
  const fm = new THREE.MeshLambertMaterial(lv ? { map: f3Tex(cv), transparent: true, alphaTest: .5, side: THREE.DoubleSide } : { map: f3Tex(cv) }); fm.userData.own = 1;
  const fg = new THREE.PlaneGeometry(W, H); fg.userData.own = 1; fg.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(fg, fm); floor.position.set(W / 2, lv ? .015 : 0, H / 2); L.add(floor);
  // tak över rummen (en enda geometri)
  const pos = [], ch = WALL_H / TZ;
  const upHole = typeof stairHoles === 'function' && lv + 1 < levelsN() ? stairHoles(lv + 1) : null;   // inget tak där en trappa går upp
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (roomAt(x + .5, y + .5) > 0 && !(upHole && upHole.has(y * W + x))) pos.push(x, ch, y, x + 1, ch, y + 1, x + 1, ch, y, x, ch, y, x, ch, y + 1, x + 1, ch, y + 1);
  if (pos.length) { const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.computeVertexNormals(); cg.userData.own = 1; const cm = new THREE.MeshLambertMaterial({ color: new THREE.Color('#fbf6ec').convertSRGBToLinear(), side: THREE.DoubleSide }); cm.userData.own = 1; L.add(new THREE.Mesh(cg, cm)); }
  // taklampa mitt i varje rum (sladd, skärm och glödlampa som lyser på kvällen)
  const rooms = new Map(); for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) { const r = roomAt(x + .5, y + .5); if (r > 0 && !(upHole && upHole.has(y * W + x))) { const e = rooms.get(r) || { n: 0, sx: 0, sy: 0, t: [] }; e.n++; e.sx += x + .5; e.sy += y + .5; e.t.push([x + .5, y + .5]); rooms.set(r, e); } }
  for (const [rid, e] of rooms) {
    if (e.n < 4) continue;
    const cx = e.sx / e.n, cy = e.sy / e.n, [lx, ly] = e.t.reduce((b, t) => Math.hypot(t[0] - cx, t[1] - cy) < Math.hypot(b[0] - cx, b[1] - cy) ? t : b, e.t[0]);
    const hue = PAINTS[(G.lot.hw[Math.floor(ly)] && G.lot.hw[Math.floor(ly)][Math.floor(lx)] || [0, rid])[1] % PAINTS.length].c;
    const grp = new THREE.Group(); grp.position.set(lx, ch, ly); L.add(grp);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .26, 6), f3Mat('#3b2f4a')); cord.geometry.userData.own = 1; cord.position.y = -.13; grp.add(cord);
    const shadeG = new THREE.CylinderGeometry(.06, .2, .16, 24, 1, true); shadeG.userData.own = 1;
    const sh = new THREE.Mesh(shadeG, f3Mat(shade(hue, -.1))); sh.position.y = -.33; grp.add(sh);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.2, .012, 6, 24), f3Mat('#3b2f4a')); rim.geometry.userData.own = 1; rim.rotation.x = Math.PI / 2; rim.position.y = -.41; grp.add(rim);
    const bm = new THREE.MeshBasicMaterial({ color: 0xd8d2c4 }); bm.userData.own = 1;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), bm); bulb.geometry.userData.own = 1; bulb.position.y = -.38; grp.add(bulb);
    F3.bulbs.push(bm);
  }
  // räcken på balkonger och terrasser
  if (lv && typeof railEdges === 'function') for (const [k, x, y] of railEdges(lv)) {
    const h = RAIL_H / TZ, top = new THREE.Mesh(k === 'h' ? f3Box(1, .04, .06) : f3Box(.06, .04, 1), f3Mat('#5c5c66'));
    top.position.set(k === 'h' ? x + .5 : x, h, k === 'h' ? y : y + .5); L.add(top);
    for (let i = 0; i <= 4; i++) { const pst = new THREE.Mesh(f3Box(.035, h, .035), f3Mat(i % 4 ? '#f4f1ea' : '#5c5c66')); pst.position.set(k === 'h' ? x + i / 4 : x, h / 2, k === 'h' ? y : y + i / 4); L.add(pst); }
  }
  // väggar
  const T = .06, ext = EXTERIOR[G.lot.ext % EXTERIOR.length], cream = '#f7f1e6';
  const sideCol = (x, y, w, m) => roomAt(x + .5, y + .5) > 0 ? PAINTS[wallSide(w, m) % PAINTS.length].c : ext;
  for (let y = 0; y < LOT_H + 1; y++) for (let x = 0; x < W + 1; x++) for (const k of ['h', 'v']) {
    const w = wallAtFP(k, x, y); if (!w) continue;
    const cPlus = k === 'h' ? sideCol(x, y, w) : sideCol(x, y, w), cMinus = k === 'h' ? sideCol(x, y - 1, w, 1) : sideCol(x - 1, y, w, 1);
    // en bit vägg mellan a0..a1 längs väggen och höjd z0..z1 (i z-enheter)
    const seg = (a0, a1, z0, z1, thick = T, cp = cPlus, cm = cMinus, top = cream) => {
      const len = a1 - a0, hz = (z1 - z0) / TZ, mP = f3Mat(cp), mM = f3Mat(cm), mT = f3Mat(top), mE = f3Mat(shade(cp, -.05));
      const geo = k === 'h' ? f3Box(len, hz, thick * 2) : f3Box(thick * 2, hz, len);
      const mats = k === 'h' ? [mE, mE, mT, mT, mP, mM] : [mP, mM, mT, mT, mE, mE];
      const m = new THREE.Mesh(geo, mats); m.position.set(k === 'h' ? x + a0 + len / 2 : x, z0 / TZ + hz / 2, k === 'h' ? y : y + a0 + len / 2); L.add(m);
      return m;
    };
    if (w[0] === 2) { // dörr: karm och ett dörrblad som öppnas när någon är nära
      seg(0, .18, 0, WALL_H); seg(.82, 1, 0, WALL_H); seg(.18, .82, 62, WALL_H);
      const leaf = seg(.2, .8, 0, 61.5, .03, '#c98d5a', '#c98d5a', '#b97d4a');
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), f3Mat('#e8b931')); knob.geometry.userData.own = 1;
      knob.position.set(k === 'h' ? x + .72 : x + .045, 32 / TZ, k === 'h' ? y + .045 : y + .72); L.add(knob);
      F3.doors.push({ k, x, y, lv, parts: [leaf, knob] });
    } else if (w[0] === 3) { // fönster: hål med glas och spröjs
      seg(0, .2, 0, WALL_H); seg(.8, 1, 0, WALL_H); seg(.2, .8, 0, 30); seg(.2, .8, 60, WALL_H);
      seg(.15, .85, 24, 26.5, .1, '#e6dccb', '#e6dccb', '#e6dccb');
      seg(.48, .52, 30, 60, .02, cream, cream, cream); seg(.2, .8, 44, 46, .02, cream, cream, cream);
      const gm = f3Mat('#bfe0ff', .28), g = k === 'h' ? f3Box(.6, 30 / TZ, .01) : f3Box(.01, 30 / TZ, .6), pane = new THREE.Mesh(g, gm);
      pane.position.set(k === 'h' ? x + .5 : x, 45 / TZ, k === 'h' ? y : y + .5); pane.renderOrder = 3; L.add(pane);
    } else seg(0, 1, 0, WALL_H);
    // golvlister
    if (w[0] !== 2) seg(0, 1, 0, 4, T + .012, shade(cPlus, -.25), shade(cMinus, -.25), shade(cream, -.1));
  }
}

// ---- figurer som platta bilder (de är tecknade och ser bäst ut så) ----------------------------
// simmarna byggs i fp3sim.js (f3Sim)

// ---- möbler -----------------------------------------------------------------------------------
const F3_ANIM = new Set(['fireplace', 'stove2', 'firepit', 'aquarium', 'lavalamp', 'grandclock', 'wallclock', 'recordplayer', 'washer', 'microwave', 'tv', 'stereo', 'arcade', 'rocker', 'rockhorse', 'birdbath', 'fountain', 'shower']);
// rörliga möbler som bara rör sig ibland: byggs om bara när de är igång (annars en gång, sammanslagen)
const F3_ANIMIF = { rocker: o => using(o), rockhorse: o => using(o), tv: o => o.on && G.power, stereo: o => o.on && G.power, recordplayer: o => o.on && G.power, washer: o => o.on,
  fireplace: o => mbFireOn(o), stove2: o => mbFireOn(o), firepit: o => mbFireOn(o), shower: o => o.on };
// rörliga möbler med många delar som ändå slås ihop: de byggs om sällan (klockorna en gång i sekunden)
const F3_MERGEANIM = new Set(['grandclock', 'wallclock', 'lavalamp']);
function f3Obj(o, hideId) {
  const D = OBJ[o.t]; if (!D) return;
  let e = F3.objs.get(o.id);
  const aif = F3_ANIMIF[D.draw], anim = aif ? !!aif(o) : F3_ANIM.has(D.draw) || (D.el && o.on);
  const key = [o.t, o.c, o.r, o.x, o.y, o.lv | 0, OBJ[o.t].lift ? levelsN() : 0, o.on ? 1 : 0, o.water != null && o.water < 25 ? 1 : 0, o.txt || '', o.fg || '', aif && anim ? 1 : 0].join('|');
  if (!e || e.key !== key || (anim && R.time - e.t > (D.draw === 'grandclock' || D.draw === 'wallclock' ? 1 : .15))) {
    if (e) { F3.scene.remove(e.g); f3Dispose(e.g); if (e.blob) F3.scene.remove(e.blob); }
    const B = Builder3(o); try { (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[(o.c || 0) % D.cols.length]); } catch (er) { tyst(er); }
    if ((!anim || F3_MERGEANIM.has(D.draw)) && typeof mfMerge3 === 'function') try { mfMerge3(B.group); } catch (er) { tyst(er); }
    let g = B.group;
    if (o.lv) { g.matrix.elements[13] = o.lv * WALL_H / TZ; }
    if (D.lift && typeof levelsN === 'function' && levelsN() > 1) { const box = new THREE.Group(); box.add(g); for (let l = 1; l < levelsN(); l++) { const c2 = g.clone(); c2.matrix = g.matrix.clone(); c2.matrix.elements[13] = l * WALL_H / TZ; box.add(c2); } g = box; }
    e = { key, t: R.time, g }; F3.scene.add(g); F3.objs.set(o.id, e);
    // kontaktskugga under möbeln (i världskoordinater)
    if (!D.wall && !(D.walk && D.draw !== 'parasol') && D.draw !== 'rug') { const [w, d] = objDims(o), bl = new THREE.Mesh(F3.blobGeo, F3.blobMat); bl.scale.set(w * 1.05, 1, d * 1.05); bl.position.set(o.x + w / 2, .004 + (o.lv | 0) * WALL_H / TZ + ((o.lv | 0) ? .015 : 0), o.y + d / 2); e.blob = bl; F3.scene.add(bl); }
  }
  e.used = true; e.g.visible = !o.hidden && o.id !== hideId; if (e.blob) e.blob.visible = e.g.visible;
}

// ---- rendering ----------------------------------------------------------------------------------
function f3Render(rdt) {
  const Wd = innerWidth, Hd = innerHeight, dpr = Math.min(1.5, window.devicePixelRatio || 1), R3 = F3.R;
  F3.cv.hidden = false;
  if (F3.size !== Wd + 'x' + Hd + 'x' + dpr) { F3.size = Wd + 'x' + Hd + 'x' + dpr; R3.setPixelRatio(dpr); R3.setSize(Wd, Hd, false); }
  const s = selSim(), St = (STAGES[s.stage] || {}).s || 1;
  // kamera (samma regler som den enkla vyn)
  const tgt = fpRoomYaw(s, Math.atan2(s.dir ? s.dir[1] : 1, s.dir ? s.dir[0] : 0), F3.inne ? F3.inne.wall : fpWallBetween);
  FPV.yaw = FPV.yaw == null ? tgt : angLerp(FPV.yaw, tgt, Math.min(1, rdt * 4));
  if (!FPV.drag && R.time - FPV.lookT > 2.5) FPV.look *= Math.max(0, 1 - rdt * 2);
  const yaw = FPV.yaw + FPV.look, fx = Math.cos(yaw), fy = Math.sin(yaw);
  const walk = s.anim === 'walk' || s.pose === 'run';
  let eye = s.pose === 'sit' ? ((typeof f3SeatZ === 'function' ? f3SeatZ(s) : 20) + 38 * St) / TZ : s.pose === 'lie' ? .55 : s.pose === 'bath' ? .5 : (58 * St) / TZ;
  if (s.stage === 'bebis') eye = .45;
  if (F3.inne) eye += (F3.inne.z || 0) / TZ;
  else if (typeof simLv === 'function') eye += (simLv(s) * WALL_H + (s.ride && s.ride.stair ? s.rideZ || 0 : 0)) / TZ;
  if (walk) eye += Math.sin(R.time * 10) * .022;
  const sx0 = s.x + (s.gx || 0), sy0 = s.y + (s.gy || 0);
  let back = s.cur && s.cur.obj != null ? .7 : .22;
  if (F3.inne ? F3.inne.wall(sx0, sy0, sx0 - fx * back, sy0 - fy * back) : fpWallBetween(sx0, sy0, sx0 - fx * back, sy0 - fy * back)) back = .02;
  const px = sx0 - fx * back, py = sy0 - fy * back;
  const vfov = Wd / Hd < 1 ? 64 : 56; F3.cam.fov = vfov; F3.cam.aspect = Wd / Hd; F3.cam.updateProjectionMatrix();
  F3.cam.position.set(px, eye, py); const using = s.cur && s.cur.obj != null && !walk;
  const pT = using ? (s.pose === 'lie' ? .05 : .42) : walk ? .1 : .16;
  F3.pitch = F3.pitch == null ? pT : F3.pitch + (pT - F3.pitch) * Math.min(1, rdt * 3);
  F3.cam.lookAt(px + fx, eye - F3.pitch, py + fy);
  if (walk) F3.cam.rotateZ(Math.sin(R.time * 5) * .006);

  // bygg om huset när det ändras
  const lk = (R.roomVer || 0) + '|' + G.lot.ext + '|' + G.objs.filter(o => OBJ[o.t] && (OBJ[o.t].draw === 'rug' || OBJ[o.t].stair)).map(o => o.id + ',' + o.x + ',' + o.y + ',' + o.c + ',' + o.r + ',' + (o.lv | 0)).join(';');
  if (F3.lotKey !== lk || F3.lot !== G.lot) { F3.lotKey = lk; F3.lot = G.lot; f3BuildLot(); }
  for (const d of F3.doors) { const open = withLv(d.lv | 0, () => doorOpen(d.k, d.x, d.y)); for (const p of d.parts) p.visible = !open; }
  // möbler
  for (const e of F3.objs.values()) e.used = false;
  const hideId = s.cur && (s.pose === 'sit' || s.pose === 'lie' || s.pose === 'bath') ? s.cur.obj : null;
  for (const o of G.objs) if (OBJ[o.t] && OBJ[o.t].draw !== 'rug' && Math.hypot(o.x - px, o.y - py) < 30) f3Obj(o, hideId);
  for (const [id, e] of F3.objs) if (!e.used) { F3.scene.remove(e.g); f3Dispose(e.g); if (e.blob) F3.scene.remove(e.blob); F3.objs.delete(id); }
  // figurer
  for (const e of F3.sims.values()) { e.used = false; e.root.visible = e.blob.visible = false; }
  for (const t of G.sims) if (t !== s && present(t) && (!t.ride || t.ride.stair) && Math.hypot(t.x - px, t.y - py) < 26) f3Sim(t, px, py);
  if (F3.inne) F3.inne.sims(px, py);     // familjen och folket inne i en byggnad i stan (inne3d.js)
  if (typeof f3World === 'function') try { f3World(px, py); } catch (e) { console.warn('f3World', e); }
  if (typeof f3Pet === 'function') { for (const e of (F3.pets || new Map()).values()) e.root.visible = e.blob.visible = false; for (const q of G.pets || []) if (q.state === 'here' && Math.hypot(q.x - px, q.y - py) < 26) f3Pet(q, px, py); }

  // ljus efter tid på dygnet
  const d = darkness(), n = d / .55, inRoom = F3.inne ? F3.inne.inRoom : roomAt(px, py) > 0, lit = F3.inne ? 1 : typeof homeLit === 'function' ? homeLit() : 1, sun = typeof sunInfo === 'function' ? sunInfo() : null;
  const sky = new THREE.Color(skyColor()).convertSRGBToLinear();
  F3.scene.background = sky; F3.scene.fog.color.set(n > .3 ? 0x1d2440 : sky.getHex()); F3.scene.fog.near = inRoom ? 12 : 9;
  F3.hemi.intensity = .95 - .75 * n; F3.hemi.color.set(n > .3 ? 0x9aa4d8 : 0xffffff);
  F3.sun.intensity = sun ? .5 * sun.k : 0; if (sun) { F3.sun.position.set(px - sun.dx * 8, 10, py - sun.dy * 8); F3.sun.target.position.set(px, 0, py); }
  // inne med tänt: varmt lampsken; ute eller släckt: bara lite ljus, så att natten syns
  F3.amb.intensity = n * (inRoom && lit ? .42 : .1); F3.amb.color.set(inRoom && lit ? 0xffd9a6 : 0xc8d0ff);
  // lampor tänds när det mörknar (de sex närmaste)
  const lamps = F3.inne ? (n > .05 ? F3.inne.lamps : []) : n > .05 && G.power ? G.objs.filter(o => OBJ[o.t] && (OBJ[o.t].light || (OBJ[o.t].draw === 'tv' && o.on))).map(o => { const [w, dd] = objDims(o); return { o, x: o.x + w / 2, y: o.y + dd / 2, dist: Math.hypot(o.x - px, o.y - py) }; }).sort((a, b) => a.dist - b.dist).slice(0, 6) : [];
  (F3.bulbs || []).forEach(m => m.color.set(n > .05 && lit && G.power ? 0xfff0b8 : 0xd8d2c4));
  F3.lamps.forEach((l, i) => { const L = lamps[i]; if (!L) { l.intensity = 0; return; } const tv = !!L.o && OBJ[L.o.t].draw === 'tv'; l.color.set(tv ? 0x8fb8ff : 0xffd59a); l.intensity = (tv ? .5 : 1.1) * n; l.position.set(L.x, tv ? .8 : 1.35, L.y); });
  R3.render(F3.scene, F3.cam);

  // överlägg: vinjett och vad figuren gör
  const c = FPV.c, cv = FPV.cv; if (cv.width !== Math.round(Wd * dpr) || cv.height !== Math.round(Hd * dpr)) { cv.width = Math.round(Wd * dpr); cv.height = Math.round(Hd * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, Wd, Hd);
  const vg = c.createRadialGradient(Wd / 2, Hd / 2, Math.min(Wd, Hd) * .38, Wd / 2, Hd / 2, Math.hypot(Wd, Hd) / 2);
  vg.addColorStop(0, 'rgba(20,14,35,0)'); vg.addColorStop(1, 'rgba(20,14,35,.28)'); c.fillStyle = vg; c.fillRect(0, 0, Wd, Hd);
  const txt = $('#fptxt'); if (txt) { const now = s.cur ? `${s.cur.e || ''} ${s.cur.n || ''}`.trim() : ''; const v = `👁️ ${s.name}${now ? ' · ' + now : ''}`; if (txt.textContent !== v) txt.textContent = v; }
}

// använd 3D när det finns, annars den enkla vyn (t.ex. medan 3D laddas eller utan WebGL)
{ const _fr = fpRender; fpRender = function (rdt) {
  if (F3.ready && GFX.fp3 !== false) { try { f3Render(rdt); return; } catch (e) { console.warn('3D-fel, byter till enkel vy', e); F3.failed = true; F3.ready = false; if (F3.cv) F3.cv.hidden = true; } }
  if (!F3.failed && GFX.fp3 !== false) f3Load();
  if (F3.cv) F3.cv.hidden = true;
  _fr.apply(this, arguments);
}; }
{ const _fs = fpSync; fpSync = function () { _fs.apply(this, arguments); if (F3.cv && !FPV.on) F3.cv.hidden = true; }; }
