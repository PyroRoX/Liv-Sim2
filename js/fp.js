/* Liv_Sim 2 – förstapersonsvy: se världen genom den valda figurens ögon medan den lever sin dag.
   Väggarna ritas med strålkastning (raycasting) längs rutnätets kanter, golv och tak som
   perspektivplattor, och möbler och figurer som platta bilder av spelets egna teckningar. */
'use strict';

if (GFX.fp == null) GFX.fp = false;
const FPV = { cv: null, c: null, yaw: null, look: 0, lookT: 0, spr: new Map(), simSpr: new Map(), zb: null, drag: null, on: false };
const TILE_Z = 45;                    // höjdenheter (z) per ruta
const FOV_MAX = 80 * Math.PI / 180;
let FOV = FOV_MAX;

function fpActive() {
  if (!GFX.fp || !G || UI.mode !== 'live' || (typeof venueSim !== 'undefined' && venueSim)) return false;
  const s = selSim(); return !!(s && present(s));
}
function fpInit() {
  if (FPV.cv) return;
  document.getElementById('cv').insertAdjacentHTML('afterend', '<canvas id="fpv" aria-label="Förstapersonsvy"></canvas><div id="fpchip" hidden><span id="fptxt"></span><button id="fpexit" title="Tillbaka till vyn ovanifrån (V)">🗺️ Ovanifrån</button></div>');
  FPV.cv = $('#fpv'); FPV.c = FPV.cv.getContext('2d');
  $('#fpexit').onclick = () => { GFX.fp = false; saveGFX(); fpSync(); sfx('click'); };
  // dra för att titta runt (fjädrar tillbaka efter en stund)
  FPV.cv.addEventListener('pointerdown', e => { FPV.drag = { x: e.clientX, look: FPV.look }; FPV.cv.setPointerCapture(e.pointerId); });
  FPV.cv.addEventListener('pointermove', e => { if (!FPV.drag) return; FPV.look = FPV.drag.look - (e.clientX - FPV.drag.x) * .006; FPV.lookT = R.time; });
  const up = () => { FPV.drag = null; FPV.lookT = R.time; };
  FPV.cv.addEventListener('pointerup', up); FPV.cv.addEventListener('pointercancel', up);
  FPV.cv.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  addEventListener('keydown', e => { if ((e.key === 'v' || e.key === 'V') && G && !e.target.matches('input,textarea') && UI.mode === 'live' && $('#modal').hidden) { GFX.fp = !GFX.fp; saveGFX(); fpSync(); sfx('click'); } });
}
function fpSync() {
  fpInit();
  const on = fpActive(); FPV.on = on;
  FPV.cv.hidden = !on; document.body.classList.toggle('fp', on);
  $('#fpchip').hidden = !(GFX.fp && G && UI.mode === 'live');
  if (!on) FPV.yaw = null;
}

// ---- hjälp ---------------------------------------------------------------------------------
const angLerp = (a, b, t) => { let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * t; };
function floorCol(x, y) {
  if (x < 0 || x >= W) return null;
  if (y < 0) return null;
  const f = y < LOT_H ? G.lot.floor[y][x] : y === SIDEWALK ? -2 : y < H ? -3 : -1;
  if (f === -1) return grassColor(x, y);
  if (f === -2) return '#d4d2da';
  if (f === -3) return '#5d5d6b';
  const F = FLOORS[f] || FLOORS[0];
  if (F.p === 'check') return F.c[(x + y) % 2];
  if (F.p === 'tile') return (x + y) % 2 ? F.c[0] : F.c[1];
  if (F.p === 'carpet') return shade(F.c[0], (hash(x, y) - .5) * .05);
  if (F.p === 'plank') return (x + y) % 2 ? F.c[0] : shade(F.c[0], -.03);
  return F.c[0];
}
const wallAtFP = (k, x, y) => { const A = k === 'h' ? G.lot.hw : G.lot.vw; return (A[y] && A[y][x]) || 0; };
function doorOpen(k, x, y) {
  const cx = k === 'h' ? x + .5 : x, cy = k === 'h' ? y : y + .5;
  return G.sims.some(s => present(s) && (typeof simLv !== 'function' || simLv(s) === LV) && Math.abs(s.x - cx) < 1.1 && Math.abs(s.y - cy) < 1.1);
}

// bild av en möbel ritad med spelets egna ritfunktioner (cachas per möbel)
function objSprite(o) {
  const D = OBJ[o.t], anim = !!(D.light || (D.el && o.on) || D.draw === 'fireplace' || D.draw === 'stove2' || D.draw === 'firepit' || D.draw === 'aquarium' || D.draw === 'lavalamp' || D.draw === 'grandclock');
  const key = [o.t, o.c, o.r, o.x, o.y, o.on ? 1 : 0, o.water != null && o.water < 25 ? 1 : 0].join('|');
  let e = FPV.spr.get(o.id);
  if (e && e.key === key && (!anim || R.time - e.t < .25)) return e;
  const B = Builder(o); (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[(o.c || 0) % D.cols.length]);
  if (!B.prims.length) return null;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of B.prims) { const b = screenBox(p); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
  const K = 3, cw = Math.ceil((x1 - x0) * K) + 4, ch = Math.ceil((y1 - y0) * K) + 4;
  const cv = (e && e.cv && e.cv.width >= cw && e.cv.height >= ch) ? e.cv : document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const c = cv.getContext('2d'); c.setTransform(K, 0, 0, K, (-x0 + 1) * K, (-y0 + 1) * K); c.lineJoin = 'round'; c.lineCap = 'round';
  try { for (const p of sortPrims(B.prims)) p.draw(c); } catch (er) { tyst(er); }
  const [w, d] = objDims(o), [ax, ay] = iso(o.x + w / 2, o.y + d / 2, 0);
  e = { key, t: R.time, cv, w: cw, h: ch, ax: (ax - x0 + 1) * K, ay: (ay - y0 + 1) * K, K };
  FPV.spr.set(o.id, e); return e;
}
// bild av en figur, vänd efter hur den står i förhållande till kameran
function simSprite(s, camX, camY) {
  let e = FPV.simSpr.get(s.id); if (!e) { e = { cv: document.createElement('canvas') }; e.cv.width = 180; e.cv.height = 240; FPV.simSpr.set(s.id, e); }
  const vx = camX - s.x, vy = camY - s.y, dl = Math.hypot(vx, vy) || 1, d = s.dir || [0, 1];
  const fwd = (d[0] * vx + d[1] * vy) / dl, side = (d[0] * vy - d[1] * vx) / dl;
  const dir = fwd > .5 ? [.7, .7] : fwd < -.5 ? [-.7, -.7] : fwd >= 0 ? (side > 0 ? [1, 0] : [0, 1]) : (side > 0 ? [0, -1] : [-1, 0]);
  const S = (STAGES[s.stage] || {}).s || 1, c = e.cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 180, 240); c.setTransform(2, 0, 0, 2, 0, 0); c.lineJoin = 'round'; c.lineCap = 'round';
  try { drawSim(c, { ...s, dir, gx: 0, gy: 0 }, 45, 112, S * (s.stage === 'bebis' ? 1.1 : 1)); } catch (er) { tyst(er); }
  e.w = 180; e.h = 240; e.ax = 90; e.ay = 224; e.K = 2; return e;
}

// blickriktning när figuren står still: står hen nära en vägg vänds kameran mot den öppnaste riktningen i rummet
// (så nära figurens egen riktning som möjligt). Räknas bara om när figuren flyttar sig eller vänder sig.
function fpRoomYaw(s, tgt, wallFn) {
  if (s.anim === 'walk' || s.pose === 'run' || s.pose === 'sit' || s.pose === 'lie' || (s.cur && s.cur.obj != null)) return tgt;
  const x = s.x + (s.gx || 0), y = s.y + (s.gy || 0), k = s.id + '|' + x.toFixed(2) + '|' + y.toFixed(2) + '|' + tgt.toFixed(2), C = fpRoomYaw.c || (fpRoomYaw.c = {});
  if (C.k === k) return C.v;
  // hemma räknas även möbler (OCC) och andra figurer som hinder, så att kameran inte startar med näsan i ett kylskåp
  const home = wallFn === fpWallBetween && typeof OCC !== 'undefined', X0 = Math.floor(x), Y0 = Math.floor(y);
  const others = G.sims.filter(o => o !== s && present(o) && (typeof simLv !== 'function' || simLv(o) === simLv(s)));
  const hit = (px, py) => { const X = Math.floor(px), Y = Math.floor(py); return home && !(X === X0 && Y === Y0) && OCC[Y] && OCC[Y][X] || others.some(o => Math.hypot(o.x - px, o.y - py) < .45); };
  const free = a => { const fx = Math.cos(a), fy = Math.sin(a); let d = .25; while (d < 4 && !wallFn(x, y, x + fx * d, y + fy * d, true) && !hit(x + fx * d, y + fy * d)) d += .25; return d; };
  let v = tgt;
  if (Math.min(free(tgt - .3), free(tgt), free(tgt + .3)) < 2.5) { // en kon, så att en stråle inte smiter ut genom ett hörn
    let best = -1; for (let i = 0; i < 16; i++) { const a = tgt + i * Math.PI / 8, sc = Math.min(free(a - .3), free(a), free(a + .3)) - Math.min(i, 16 - i) * .12; if (sc > best) { best = sc; v = a; } } }
  C.k = k; C.v = v; return v;
}
function fpWallBetween(x0, y0, x1, y1, solid) { // solid: dörrar räknas som vägg
  for (let x = Math.ceil(Math.min(x0, x1)); x <= Math.floor(Math.max(x0, x1)); x++) { const t = (x - x0) / ((x1 - x0) || 1e-9), y = Math.floor(y0 + (y1 - y0) * t); const w = wallAtFP('v', x, y); if (w && (solid || !(w[0] === 2 && doorOpen('v', x, y)))) return true; }
  for (let y = Math.ceil(Math.min(y0, y1)); y <= Math.floor(Math.max(y0, y1)); y++) { const t = (y - y0) / ((y1 - y0) || 1e-9), x = Math.floor(x0 + (x1 - x0) * t); const w = wallAtFP('h', x, y); if (w && (solid || !(w[0] === 2 && doorOpen('h', x, y)))) return true; }
  return false;
}
// ---- rendering ----------------------------------------------------------------------------
function fpRender(rdt) {
  const cv = FPV.cv, dpr = Math.min(2, window.devicePixelRatio || 1), Wd = innerWidth, Hd = innerHeight;
  if (cv.width !== Math.round(Wd * dpr) || cv.height !== Math.round(Hd * dpr)) { cv.width = Math.round(Wd * dpr); cv.height = Math.round(Hd * dpr); }
  const c = FPV.c; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  // smalare synfält på höga skärmar (mobil i stående läge) så att rummet inte ser utzoomat ut
  FOV = clamp(2 * Math.atan(Math.tan(32 * Math.PI / 180) * Wd / Hd), 50 * Math.PI / 180, FOV_MAX);
  const s = selSim(), St = (STAGES[s.stage] || {}).s || 1;
  // kamera: ögonen på figuren
  const tgt = fpRoomYaw(s, Math.atan2(s.dir ? s.dir[1] : 1, s.dir ? s.dir[0] : 0), fpWallBetween);
  FPV.yaw = FPV.yaw == null ? tgt : angLerp(FPV.yaw, tgt, Math.min(1, rdt * 4));
  if (!FPV.drag && R.time - FPV.lookT > 2.5) FPV.look *= Math.max(0, 1 - rdt * 2);
  const yaw = FPV.yaw + FPV.look, fx = Math.cos(yaw), fy = Math.sin(yaw), rx = -fy, ry = fx;
  const walk = s.anim === 'walk' || s.pose === 'run';
  let eye = s.pose === 'sit' ? (20 + 44 * St) / TILE_Z : s.pose === 'lie' ? .55 : s.pose === 'bath' ? .5 : (58 * St) / TILE_Z;
  if (s.stage === 'bebis') eye = .45;
  if (walk) eye += Math.sin(R.time * 10) * .025;
  // kameran sitter strax bakom huvudet – lite längre bak när figuren använder något, men aldrig genom en vägg
  const sx0 = s.x + (s.gx || 0), sy0 = s.y + (s.gy || 0);
  let back = s.cur && s.cur.obj != null ? .75 : .25;
  if (fpWallBetween(sx0, sy0, sx0 - fx * back, sy0 - fy * back)) back = .02;
  const px = sx0 - fx * back, py = sy0 - fy * back;
  const foc = (Wd / 2) / Math.tan(FOV / 2), hz = Hd / 2 + (walk ? Math.cos(R.time * 10) * 1.5 : 0);
  const wallH = WALL_H / TILE_Z, d = darkness(), inRoom = roomAt(px, py) > 0;
  const fogC = d > .2 ? '#1d2440' : '#dfe9f2', fogFar = inRoom ? 22 : 16;
  const fog = (col, t) => mix(col, fogC, Math.min(.85, Math.max(0, t / fogFar) ** 1.6));

  // himmel och mark
  const sky = c.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, shade(skyColor(), -.08)); sky.addColorStop(1, mix(skyColor(), '#ffffff', .35));
  c.fillStyle = sky; c.fillRect(0, 0, Wd, hz + 1);
  c.fillStyle = fog(grassColor(0, 0), 14); c.fillRect(0, hz, Wd, Hd - hz);

  // golv och tak som perspektivplattor
  const toCam = (X, Y) => { const dx = X - px, dy = Y - py; return [dx * rx + dy * ry, dx * fx + dy * fy]; };
  const clipQuad = Q => { const out = []; for (let i = 0; i < Q.length; i++) { const A = Q[i], B = Q[(i + 1) % Q.length], ia = A[1] >= .05, ib = B[1] >= .05; if (ia) out.push(A); if (ia !== ib) { const t = (.05 - A[1]) / (B[1] - A[1]); out.push([A[0] + (B[0] - A[0]) * t, .05]); } } return out; };
  const R0 = 15, cx0 = Math.floor(px), cy0 = Math.floor(py);
  for (let y = cy0 - R0; y <= cy0 + R0; y++) for (let x = cx0 - R0; x <= cx0 + R0; x++) {
    const col = floorCol(x, y); if (!col) continue;
    const cm = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(([X, Y]) => toCam(X, Y));
    if (cm.every(p => p[1] < .05)) continue;
    const q = clipQuad(cm); if (q.length < 3) continue;
    const dist = Math.hypot(x + .5 - px, y + .5 - py);
    const P = q.map(([a, b]) => [Wd / 2 + a / b * foc, hz + eye / b * foc]);
    c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    const fc = fog(col, dist); c.fillStyle = fc; c.fill(); c.strokeStyle = fc; c.lineWidth = 1.2; c.stroke();
    if (dist < 8) { c.strokeStyle = 'rgba(60,40,70,.07)'; c.lineWidth = 1; c.stroke(); }
    if (y >= 0 && y < LOT_H && roomAt(x + .5, y + .5) > 0) { // tak
      const T = q.map(([a, b]) => [Wd / 2 + a / b * foc, hz - (wallH - eye) / b * foc]);
      c.beginPath(); T.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); const tc = fog('#f6efe2', dist); c.fillStyle = tc; c.fill(); c.strokeStyle = tc; c.lineWidth = 1.2; c.stroke();
    }
  }
  // mattor platt på golvet
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || D.draw !== 'rug' || o.hidden) continue;
    const [w, dd] = objDims(o), cm = [[o.x + .1, o.y + .1], [o.x + w - .1, o.y + .1], [o.x + w - .1, o.y + dd - .1], [o.x + .1, o.y + dd - .1]].map(([X, Y]) => toCam(X, Y));
    const q = clipQuad(cm); if (q.length < 3) continue;
    c.beginPath(); q.forEach(([a, b], i) => { const X = Wd / 2 + a / b * foc, Y = hz + eye / b * foc - .5; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath();
    c.fillStyle = fog(D.cols[(o.c || 0) % D.cols.length], Math.hypot(o.x - px, o.y - py)); c.fill();
  }

  // väggar: strålkastning längs rutnätets kanter
  const colW = Math.max(2, Math.round(Wd / 420)), ncol = Math.ceil(Wd / colW);
  if (!FPV.zb || FPV.zb.length !== ncol) FPV.zb = new Float32Array(ncol);
  const zb = FPV.zb, plane = Math.tan(FOV / 2), ext = EXTERIOR[G.lot.ext % EXTERIOR.length];
  const ys = (z, t) => hz - (z - eye) / t * foc;
  for (let i = 0; i < ncol; i++) {
    const cam = ((i + .5) * colW / Wd) * 2 - 1, dx = fx + rx * plane * cam, dy = fy + ry * plane * cam;
    let mx = Math.floor(px), my = Math.floor(py);
    const ddx = Math.abs(1 / (dx || 1e-9)), ddy = Math.abs(1 / (dy || 1e-9)), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
    let tx = (dx < 0 ? px - mx : mx + 1 - px) * ddx, ty = (dy < 0 ? py - my : my + 1 - py) * ddy;
    const segs = []; let hitT = 40;
    for (let n = 0; n < 60; n++) {
      let k, ex, ey, t, near;
      if (tx < ty) { t = tx; tx += ddx; k = 'v'; ex = sx > 0 ? mx + 1 : mx; ey = my; near = [mx, my]; mx += sx; }
      else { t = ty; ty += ddy; k = 'h'; ex = mx; ey = sy > 0 ? my + 1 : my; near = [mx, my]; my += sy; }
      if (t > 30 || mx < -3 || my < -3 || mx > W + 3 || my > H + 3) break;
      const w = wallAtFP(k, ex, ey); if (!w) continue;
      const hx = px + dx * t, hy = py + dy * t, fr = k === 'v' ? hy - Math.floor(hy) : hx - Math.floor(hx);
      const inside = roomAt(near[0] + .5, near[1] + .5) > 0;
      const base = inside ? PAINTS[wallSide(w, k === 'v' ? near[0] < ex : near[1] < ey) % PAINTS.length].c : ext, wc = shade(base, k === 'v' ? -.1 : 0);
      if (w[0] === 2 && fr > .18 && fr < .82) {
        if (doorOpen(k, ex, ey)) { segs.push({ t, z0: 62 / TILE_Z, z1: wallH, col: wc }); continue; }
        segs.push({ t, z0: 0, z1: wallH, col: wc, door: true, fr }); hitT = t; break;
      }
      segs.push({ t, z0: 0, z1: wallH, col: wc, win: w[0] === 3 && fr > .2 && fr < .8, fr }); hitT = t; break;
    }
    zb[i] = hitT;
    const X = i * colW;
    for (let j = segs.length - 1; j >= 0; j--) {
      const g = segs[j], y0 = ys(g.z1, g.t), y1 = ys(g.z0, g.t);
      c.fillStyle = fog(g.col, g.t); c.fillRect(X, y0, colW + .5, y1 - y0);
      if (g.z0 === 0) { const bb = ys(4 / TILE_Z, g.t); c.fillStyle = fog(shade(g.col, -.25), g.t); c.fillRect(X, bb, colW + .5, y1 - bb); }
      const tt = ys(g.z1 - 2 / TILE_Z, g.t); c.fillStyle = fog('#f7f1e6', g.t); c.fillRect(X, y0, colW + .5, tt - y0);
      if (g.win) {
        const a = ys(64 / TILE_Z, g.t), b = ys(26 / TILE_Z, g.t), bar = Math.abs(g.fr - .5) < .03 || g.fr < .23 || g.fr > .77;
        c.fillStyle = fog('#f7f1e6', g.t); c.fillRect(X, a, colW + .5, b - a);
        if (!bar) { const ia = ys(60 / TILE_Z, g.t), ib = ys(30 / TILE_Z, g.t); c.fillStyle = d > .25 ? '#2a3366' : fog(skyColor(), g.t * .5); c.fillRect(X, ia, colW + .5, ib - ia); const m = ys(45 / TILE_Z, g.t); c.fillStyle = '#f7f1e6'; c.fillRect(X, m - 1, colW + .5, 2); }
      }
      if (g.door) {
        const a = ys(62 / TILE_Z, g.t); c.fillStyle = fog('#c98d5a', g.t); c.fillRect(X, a, colW + .5, y1 - a);
        if (Math.abs(g.fr - .72) < .03) { const k2 = ys(32 / TILE_Z, g.t); c.fillStyle = '#e8b931'; c.fillRect(X, k2 - 2, colW + .5, 4); }
      }
    }
  }

  // möbler och figurer som bilder, längst bort först, klippta mot väggarna
  const items = [];
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || o.hidden || D.draw === 'rug') continue;
    if (s.cur && s.cur.obj === o.id && (s.pose === 'sit' || s.pose === 'lie' || s.pose === 'bath')) continue; // det man sitter eller ligger i
    const [w, dd] = objDims(o), [a, b] = toCam(o.x + w / 2, o.y + dd / 2);
    if (b < .15 || b > 26 || Math.abs(a) > b * plane + 2.5) continue;
    items.push({ o, a, b });
  }
  for (const t of G.sims) {
    if (t === s || !present(t)) continue;
    const [a, b] = toCam(t.x + (t.gx || 0), t.y + (t.gy || 0)); if (b < .2 || b > 26 || Math.abs(a) > b * plane + 1) continue;
    items.push({ sim: t, a, b });
  }
  items.sort((p, q) => q.b - p.b);
  for (const it of items) {
    const e = it.sim ? simSprite(it.sim, px, py) : objSprite(it.o); if (!e) continue;
    const sc = foc / it.b / TILE_Z / e.K, Xc = Wd / 2 + it.a / it.b * foc, Yf = hz + eye / it.b * foc;
    const x0 = Xc - e.ax * sc, y0 = Yf - e.ay * sc, sw = e.w * sc, sh = e.h * sc;
    if (x0 > Wd || x0 + sw < 0 || sw < 1) continue;
    c.globalAlpha = 1 - Math.min(.8, Math.max(0, it.b / fogFar) ** 1.6);
    // rita i sammanhängande bitar där bilden ligger framför väggen
    let run = -1;
    const i0 = Math.max(0, Math.floor(x0 / colW)), i1 = Math.min(ncol - 1, Math.floor((x0 + sw) / colW));
    for (let i = i0; i <= i1 + 1; i++) {
      const vis = i <= i1 && zb[i] > it.b - .35;
      if (vis && run < 0) run = i;
      if (!vis && run >= 0) {
        const X0 = Math.max(x0, run * colW), X1 = Math.min(x0 + sw, i * colW);
        if (X1 > X0) c.drawImage(e.cv, (X0 - x0) / sc, 0, (X1 - X0) / sc, e.h, X0, y0, X1 - X0, sh);
        run = -1;
      }
    }
    c.globalAlpha = 1;
  }

  // natt och inomhusljus
  if (d > 0) {
    const lit = typeof homeLit === 'function' ? homeLit() : 1;
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = mix('#ffffff', '#3a3f86', (d / .55) * (inRoom && lit ? .35 : 1)); c.fillRect(0, 0, Wd, Hd);
    c.globalCompositeOperation = 'source-over';
  }
  // mjuk vinjett och en tunn ram så det känns som en kamera
  const vg = c.createRadialGradient(Wd / 2, Hd / 2, Math.min(Wd, Hd) * .35, Wd / 2, Hd / 2, Math.hypot(Wd, Hd) / 2);
  vg.addColorStop(0, 'rgba(20,14,35,0)'); vg.addColorStop(1, 'rgba(20,14,35,.32)'); c.fillStyle = vg; c.fillRect(0, 0, Wd, Hd);

  const txt = $('#fptxt'); if (txt) { const now = s.cur ? `${s.cur.e || ''} ${s.cur.n || ''}`.trim() : ''; const v = `👁️ ${s.name}${now ? ' · ' + now : ''}`; if (txt.textContent !== v) txt.textContent = v; }
}

// i förstapersonsläget ritas bara förstapersonsvyn (spelet fortsätter som vanligt)
{ const _r = render; render = function (rdt) {
  fpSync();
  if (!FPV.on) {
    if (GFX.fp && G && UI.mode === 'live') { const s = selSim(), t = $('#fptxt'), v = s ? `👁️ ${s.name} är inte hemma just nu` : ''; if (t && t.textContent !== v) t.textContent = v; }
    return _r.apply(this, arguments);
  }
  R.time += rdt || 0;
  if (worldDirty) { rebuildWorld(); R.roomVer = (R.roomVer || 0) + 1; }
  try { fpRender(rdt || 0); } catch (e) { console.error(e); GFX.fp = false; fpSync(); }
  try { if (typeof ambTick === 'function') ambTick(); } catch (e) { tyst(e); }
}; }
// byt figur: kameran vänder sig mjukt mot den nya
{ const _sel = selectSim; selectSim = function () { const r = _sel.apply(this, arguments); FPV.yaw = null; FPV.look = 0; return r; }; }

// inställningen i menyn
{ const _mm = mainMenu; mainMenu = function () {
  _mm.apply(this, arguments);
  const at = $('#s-gfx') && $('#s-gfx').parentElement; if (!at) return;
  at.insertAdjacentHTML('beforebegin', `<div><span>Kamera</span><button id="s-fp" class="tog ${GFX.fp ? 'on' : ''}">${GFX.fp ? '👁️ Första person' : '🗺️ Ovanifrån'}</button></div>`);
  $('#s-fp').onclick = () => { GFX.fp = !GFX.fp; saveGFX(); fpSync(); mainMenu(); };
}; }

if (document.readyState === 'loading') addEventListener('DOMContentLoaded', fpInit); else fpInit();
