/* Liv_Sim 2 – spelloop, styrning och uppstart */
'use strict';

const SPEEDS = [0, 1, 3, 10];
function fastForward() { const h = hh().filter(s => s.stage !== 'bebis'); return h.length > 0 && G.speed > 0 && h.every(s => s.state === 'away' || (s.pose === 'lie' && s.anim === 'sleep')) && !G.sims.some(s => s.role === 'guest'); }
function gameRate() { if (UI.paused || !G) return 0; return fastForward() ? 30 : SPEEDS[G.speed]; }
function setSpeed(n) { if (!G) return; G.speed = n; if (UI.paused && n > 0 && $('#modal').hidden) UI.paused = false; sfx('click'); hud(); }

let last = performance.now();
function frame(now) {
  // nästa bildruta beställs först: ett fel i en enstaka bildruta får aldrig frysa spelet
  requestAnimationFrame(frame);
  try { frameBody(now); } catch (e) { if (!frame.errT || now - frame.errT > 5000) { frame.errT = now; console.error('Fel i bildrutan:', e); } }
}
function frameBody(now) {
  const rdt = Math.min(.1, (now - last) / 1000); last = now;
  if (G && !document.hidden) bgClock = Date.now();
  if (CATCH.on) return;   // under ikappkörningen står spelslingan still (förloppsrutan visas)
  if (G) {
    const rate = gameRate(); let gm = rdt * rate;
    while (gm > 0) { const st = Math.min(.25, gm); simStep(st); gm -= st; }
    tickCars(rdt * (rate ? Math.min(3, rate) : 0));
    // kamera glider mot mål
    if (R.camT) { R.cam.x += (R.camT.x - R.cam.x) * Math.min(1, rdt * 6); R.cam.y += (R.camT.y - R.cam.y) * Math.min(1, rdt * 6); if (Math.hypot(R.camT.x - R.cam.x, R.camT.y - R.cam.y) < 1) R.camT = null; }
    keyPan(rdt);
    // telefoner som inte hinner med: lägre upplösning, och i värsta fall ritas varannan bildruta
    const P = frame.perf || (frame.perf = { ema: 12, acc: 0, n: 0, t: 0 });
    if (P.skip && (P.n++ & 1)) P.acc += rdt;
    else {
      const t0 = performance.now(); render(rdt + P.acc); P.acc = 0;
      P.ema = P.ema * .94 + (performance.now() - t0) * .06;
    }
    if ((P.t += rdt) > 2) {
      P.t = 0; const m = R.dprMul || 1, base = Math.min(2, window.devicePixelRatio || 1);
      if (P.ema > 22 && base * m > 1.01) { R.dprMul = Math.max(.5, m - .15); resize(); }
      else if (P.ema < 9 && m < 1) { R.dprMul = Math.min(1, m + .15); resize(); }
      P.skip = P.ema > 30 && base * (R.dprMul || 1) <= 1.01;
    }
    hud(); simsBar(); if (UI.mode === 'live') panel();
    if ((frame.ev = (frame.ev || 0) + rdt) > 1) { frame.ev = 0; evPump(); }
  }
}
// ---- livet fortsätter när du inte tittar ----------------------------------------------
// lever: realtid (1 minut = 1 spelminut), snabb: 1 timme = 1 spelddygn, aktiv: tiden går bara när du spelar
const BG_MODES = { lever: { n: 'Lever sitt liv – realtid', rate: 1 }, snabb: { n: 'Lever sitt liv – 1 h = 1 dygn', rate: 24 }, aktiv: { n: 'Bara när jag spelar', rate: 0 } };
const BG_MAX = 14 * 1440; // som mest två veckor ikapp
let QUIET = false, bgClock = Date.now(), bgFrom = null;
function bgRate() { return G && G.speed > 0 ? (BG_MODES[G.set.bg] || BG_MODES.lever).rate : 0; }
function runGameMinutes(min) { // kör spelet snabbt framåt utan ljud och rutor
  if (!G || min <= 0) return 0;
  min = Math.min(min, BG_MAX);
  const q = QUIET, fw = G.set.fw; QUIET = true; G.set.fw = true; // utan fri vilja klarar de sig inte själva
  let left = min;
  try { while (left > 0 && !G.over) { const st = Math.min(1, left); simStep(st); left -= st; } }
  finally { QUIET = q; G.set.fw = fw; }
  return min - left;
}
// ikappkörning i bitar: samma steg som runGameMinutes men högst ca 40 ms åt gången, med en liten förloppsruta,
// så att sidan inte fryser i flera sekunder när spelet har varit stängt länge. Korta stycken körs direkt.
const CATCH = { on: false, left: 0, tot: 0, done: [], el: null };
function runGameMinutesBit(min, done) {
  if (!G || min <= 0) { if (done) done(); return; }
  if (CATCH.on) { const add = Math.min(min, BG_MAX - CATCH.left); CATCH.left += add; CATCH.tot += add; if (done) CATCH.done.push(done); return; }
  min = Math.min(min, BG_MAX);
  if (min < 240) { runGameMinutes(min); if (done) done(); return; }
  Object.assign(CATCH, { on: true, left: min, tot: min, done: done ? [done] : [] });
  const el = CATCH.el = document.createElement('div'); el.id = 'ikapp';
  el.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(20,20,30,.25)';
  el.innerHTML = '<div style="background:var(--glass-fallback,rgba(255,255,255,.85));border:var(--glass-border);box-shadow:var(--glass-shadow);border-radius:16px;padding:14px 18px;min-width:220px;font-weight:700;color:#2b2b3a;text-align:center">⏰ Livet har fortsatt…<div style="margin-top:8px;height:8px;border-radius:4px;background:rgba(43,43,58,.15);overflow:hidden"><i style="display:block;height:100%;width:0;background:#5fbf6f"></i></div></div>';
  document.body.appendChild(el);
  const bar = el.querySelector('i');
  const bit = () => {
    const q = QUIET, fw = G ? G.set.fw : true, t0 = performance.now();
    if (G) { QUIET = true; G.set.fw = true; }
    try { while (G && CATCH.left > 0 && !G.over && performance.now() - t0 < 40) { const st = Math.min(1, CATCH.left); simStep(st); CATCH.left -= st; } }
    finally { QUIET = q; if (G) G.set.fw = fw; }
    bar.style.width = Math.round((1 - CATCH.left / CATCH.tot) * 100) + '%';
    if (G && CATCH.left > 0 && !G.over) { setTimeout(bit, 0); return; }
    CATCH.on = false; CATCH.left = 0; el.remove(); CATCH.el = null; bgClock = Date.now();
    const L = CATCH.done; CATCH.done = []; for (const f of L) try { f(); } catch (e) { console.error(e); }
  };
  setTimeout(bit, 0);
}
function awayStart() { if (!bgFrom && G) bgFrom = { t: G.t, money: G.money, real: Date.now() }; }
function catchUpReal(done) { // kör ikapp den verkliga tiden sedan förra gången
  const now = Date.now(), gap = now - bgClock; bgClock = now;
  if (!G || gap <= 0) { if (done) done(); return; }
  const r = bgRate(); if (r) runGameMinutesBit(gap / 60000 * r, done); else if (done) done();
}
function awaySummary() {
  if (!bgFrom || !G) return; const f = bgFrom; bgFrom = null;
  const mins = G.t - f.t; if (mins < 30) return;
  const all = G.log.filter(e => e.t > f.t), dm = G.money - f.money, skills = {};
  for (const e of all) { const m = /^(.+) blev bättre på (.+) \(nivå (\d+)\)\.$/.exec(e.m); if (m) { const k = m[1]; skills[k] = skills[k] || {}; if (!skills[k][m[2]]) skills[k][m[2]] = m[3]; } }
  const items = all.filter(e => !/ blev bättre på | kom hem från jobbet/.test(e.m)).slice(0, 12);
  const pend = evCount();
  const skl = Object.entries(skills).map(([n, o]) => `<li>📈 <b>${esc(n)}</b>: ${Object.entries(o).map(([k, v]) => `${esc(k)} ${v}`).join(', ')}</li>`).join('');
  const d = Math.floor(mins / 1440), h = Math.floor(mins % 1440 / 60), m = Math.round(mins % 60);
  const dur = [d ? d + (d === 1 ? ' dygn' : ' dygn') : '', h ? h + ' h' : '', !d && m ? m + ' min' : ''].filter(Boolean).join(' ');
  const hhm = t => { const tt = Math.floor(t % 1440); return String(Math.floor(tt / 60)).padStart(2, '0') + ':' + String(tt % 60).padStart(2, '0'); };
  const warn = hh().filter(s => present(s) && s.stage !== 'bebis' && NEEDS.some(([k]) => s.needs[k] < 15)).map(s => s.name);
  modal(`<h2>⏰ Medan du var borta</h2><p>Familjen ${esc(G.name)} levde vidare i <b>${dur}</b>. Kassan: <b>${dm >= 0 ? '+' : '−'}${kr(Math.abs(dm))}</b>.</p>
    ${items.length || skl ? `<ul class="away">${items.map(e => `<li><b>Dag ${Math.floor(e.t / 1440) + 1} ${hhm(e.t)}</b> ${esc(e.m)}</li>`).join('')}${skl}</ul>` : '<p class="sub">Inget särskilt hände.</p>'}
    ${warn.length ? `<p>⚠️ ${esc(warn.join(', '))} behöver hjälp med något.</p>` : ''}
    ${pend ? `<p>📨 <b>${pend} ${pend === 1 ? 'händelse väntar' : 'händelser väntar'}</b> på ditt val.</p>` : ''}
    <div class="row end"><button class="primary" id="aw-ok">Okej</button></div>`);
  $('#aw-ok').onclick = closeModal;
  hud(); simsBar(); worldDirty = true;
}
// medan fliken är dold: kör ikapp varje sekund (webbläsaren kan glesa ut det, då tas allt igen ändå)
setInterval(() => { if (G && document.hidden) { awayStart(); catchUpReal(); } }, 1000);
document.addEventListener('visibilitychange', () => {
  if (!G) return;
  if (document.hidden) { awayStart(); bgClock = Date.now(); }
  else catchUpReal(awaySummary);
});

// ---- kamera och inmatning ----------------------------------------------------------------------
function clampCam() { const c = R.cam; c.z = clamp(c.z, .55, 2.6); c.x = clamp(c.x, -W * HW * .8, W * HW * .9); c.y = clamp(c.y, -60, (W + H) * HHt + 40); }
function zoomAt(f, sx, sy) { const [wx0, wy0] = [(sx - R.cw / 2) / R.cam.z + R.cam.x, (sy - R.ch / 2) / R.cam.z + R.cam.y]; R.cam.z = clamp(R.cam.z * f, .55, 2.6); R.cam.x = wx0 - (sx - R.cw / 2) / R.cam.z; R.cam.y = wy0 - (sy - R.ch / 2) / R.cam.z; clampCam(); }
const keys = new Set();
function keyPan(rdt) { const sp = 520 * rdt / R.cam.z; if (keys.has('ArrowLeft') || keys.has('a')) R.cam.x -= sp; if (keys.has('ArrowRight') || keys.has('d')) R.cam.x += sp; if (keys.has('ArrowUp') || keys.has('w')) R.cam.y -= sp; if (keys.has('ArrowDown') || keys.has('s')) R.cam.y += sp; if (keys.size) { clampCam(); R.follow = null; R.camT = null; } }

function hitTest(sx, sy) {
  const px = (sx - R.cw / 2) / R.cam.z + R.cam.x, py = (sy - R.ch / 2) / R.cam.z + R.cam.y;
  // figurer först (frikostigt)
  let best = null, bd = 1e9;
  for (const p of R.drawn) if (p.sim || p.pet) { const b = p.sb; if (px >= b[0] && px <= b[2] && py >= b[1] && py <= b[3]) { const d = Math.abs(px - (b[0] + b[2]) / 2) + Math.abs(py - (b[1] + b[3]) / 2) * .5 + (p.pet ? 4 : 0); if (d < bd) { bd = d; best = p.sim ? { k: 'sim', id: p.sim.id } : { k: 'pet', id: p.pet.id }; } } }
  if (best) return best;
  for (let i = R.drawn.length - 1; i >= 0; i--) {
    const p = R.drawn[i]; if (!p.ref || p.ref.k === 'deco' || p.sim || p.pet) continue;
    if (p.ref.k === 'wall' && UI.mode === 'live') continue;
    const pts = []; for (const x of [p.x0, p.x1]) for (const y of [p.y0, p.y1]) for (const z of [p.z0, p.z1]) pts.push(iso(x, y, z));
    if (inHull(pts, px, py)) return p.ref;
  }
  return null;
}
function inHull(pts, x, y) {
  // konvext hölje (gift wrapping) och punkt-i-polygon
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  const h = lo.slice(0, -1).concat(up.slice(0, -1));
  for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; if (cross(a, b, [x, y]) < 0) return false; }
  return true;
}
function tapAt(sx, sy, pointerType) {
  if (!G) return;
  ac();
  const [wx, wy] = screenToWorld(sx, sy);
  if (UI.mode === 'buy') {
    if (UI.buy.item || UI.buy.move) {
      if (pointerType === 'mouse') { updateGhost(wx, wy); placeBuy(); return; }
      const had = !!UI.buy.at; updateGhost(wx, wy, true); if (!had) buyToolbar(); return;
    }
    const h = hitTest(sx, sy); if (h && h.k === 'obj') { const o = objById(h.id); if (o) pickUp(o); }
    return;
  }
  if (UI.mode === 'build') { buildTap(wx, wy); return; }
  // leva
  const s = selSim(); if (!s) return;
  const h = hitTest(sx, sy);
  if (h && h.k === 'sim') { const t = simById(h.id); if (t) { if (t.role === 'hh' && t !== s && (s.state === 'away' || s.stage === 'bebis')) { selectSim(t.id); return; } simMenu(t, sx, sy); } return; }
  if (h && h.k === 'pet') { const p = petById(h.id); if (p) petMenu(p, sx, sy); return; }
  if (h && h.k === 'obj') { const o = objById(h.id); if (o) objMenu(o, sx, sy); return; }
  if (h && h.k === 'food') {
    const f = G.food.find(x => x.id === h.id); if (!f) return;
    const items = []; if (!f.spoiled && f.n > 0) items.push({ n: 'Ta en portion', e: '🍽️', fn: () => queue(s, A.serving(f)) }); items.push({ n: 'Slänga', e: '🗑️', fn: () => queue(s, A.toss(f)) });
    showMenu(sx, sy, (f.spoiled ? 'Ruttnande ' : '') + f.name + (f.n > 1 ? ` (${f.n} portioner)` : ''), items); return;
  }
  const tx = Math.floor(wx), ty = Math.floor(wy);
  const pud = G.puddles.find(p => p.x === tx && p.y === ty);
  if (pud && stageIdx(s) >= 2) { showMenu(sx, sy, 'Pöl', [{ n: 'Torka upp', e: '🧽', fn: () => queue(s, A.mop(pud)) }]); return; }
  if (s.state === 'away' || s.stage === 'bebis') { toast(`${s.name} kan inte gå någonstans just nu.`, '🙈'); return; }
  hideMenu();
  if (inWalk(tx, ty) && !OCC[ty][tx]) {
    // dubbeltryck krävs för att gå dit, så att man inte råkar skicka iväg figuren
    const now = performance.now(), L = UI.groundTap;
    if (!(L && Math.abs(L.tx - tx) <= 1 && Math.abs(L.ty - ty) <= 1 && now - L.t < 500)) {
      UI.groundTap = { tx, ty, t: now };
      if (roomAt(tx, ty) === 0 && typeof gardenMenu === 'function' && gardenMenu(s, sx, sy, tx, ty)) return;
      if (!UI.dblHint) { UI.dblHint = 1; toast('Dubbeltryck för att gå dit.', '👆'); }
      return;
    }
    UI.groundTap = null;
  }
  if (inWalk(tx, ty) && !OCC[ty][tx]) { s.q = s.q.filter(a => a.k !== 'go'); queue(s, A.go(tx, ty), !s.q.length && (!s.cur || s.cur.k === 'go')); fx('conf', tx + .5, ty + .5, 2, { life: .5, vz: 20, c: '#fff' }); sfx('click'); }
}
function bindInput() {
  const cv = R.cv, pts = new Map();
  let down = null, pinch = null, dragTool = false;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: R.cam.z, cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, cam: { ...R.cam } }; down = null; UI.build.preview = null; return; }
    const r = cv.getBoundingClientRect();
    down = { x: e.clientX, y: e.clientY, sx: e.clientX - r.left, sy: e.clientY - r.top, cam: { ...R.cam }, moved: false, btn: e.button, type: e.pointerType };
    dragTool = UI.mode === 'build' && ['vagg', 'riv', 'golv', 'rivgolv'].includes(UI.build.tool) && e.button === 0;
    down.ghost = false;
    if (UI.mode === 'buy' && R.ghost && R.ghostInfo && e.pointerType !== 'mouse') {
      const [wx, wy] = screenToWorld(down.sx, down.sy), g = R.ghostInfo;
      down.ghost = objTiles(g).some(([a, b]) => wx >= a - .6 && wx < a + 1.6 && wy >= b - .6 && wy < b + 1.6);
      if (down.ghost) down.goff = [UI.buy.at[0] - wx, UI.buy.at[1] - wy];
    }
    if (dragTool) down.w0 = screenToWorld(down.sx, down.sy);
  });
  cv.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
      R.cam.x = pinch.cam.x - (cx - pinch.cx) / R.cam.z; R.cam.y = pinch.cam.y - (cy - pinch.cy) / R.cam.z;
      zoomAt(d / pinch.d * pinch.z / R.cam.z, cx - r.left, cy - r.top); return;
    }
    const w = screenToWorld(sx, sy);
    if (!down) {
      if (e.pointerType === 'mouse') {
        const h = hitTest(sx, sy); R.hover = h && h.k === 'sim' ? h.id : h && h.k === 'pet' ? 'p' + h.id : null; cv.style.cursor = h ? 'pointer' : 'default';
        if (UI.mode === 'buy' && (UI.buy.item || UI.buy.move)) updateGhost(...w);
        R.hoverW = w;
      }
      return;
    }
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 7) { down.moved = true; hideMenu(); }
    if (!down.moved) return;
    if (dragTool) { buildDrag(down.w0, w, false); return; }
    if (down.ghost) { updateGhost(w[0] + down.goff[0], w[1] + down.goff[1]); return; }
    R.camT = null; R.follow = null; R.cam.x = down.cam.x - dx / R.cam.z; R.cam.y = down.cam.y - dy / R.cam.z; clampCam();
  });
  const up = e => {
    pts.delete(e.pointerId);
    if (pinch) { if (pts.size < 2) pinch = null; down = null; return; }
    if (!down) return;
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    if (dragTool && down.moved) { buildDrag(down.w0, screenToWorld(sx, sy), true); }
    else if (!down.moved && down.btn === 0) tapAt(sx, sy, down.type);
    else if (down.ghost && down.moved) { const g = R.ghostInfo; if (g && !g.ok) updateGhost(...UI.buy.at, true); buyToolbar(); }
    down = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); down = null; pinch = null; UI.build.preview = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (e.target.matches('input,textarea')) return;
    if (!G) return;
    const k = e.key;
    if (k === ' ') { e.preventDefault(); setSpeed(G.speed ? 0 : 1); }
    else if (k === '1' || k === '2' || k === '3') setSpeed(+k);
    else if (k === '0') setSpeed(0);
    else if (k === 'r' || k === 'R') { if (UI.mode === 'buy') rotateBuy(); }
    else if (k === 'Escape') { if (!$('#modal').hidden && G.sims.length) closeModal(); else if (!$('#pie').hidden) hideMenu(); else if (UI.mode === 'buy' && (UI.buy.item || UI.buy.move)) cancelBuy(); else if (UI.mode !== 'live') setMode('live'); }
    else if (k === 'Delete' || k === 'Backspace') { if (UI.mode === 'buy' && UI.buy.move) sellMoving(); }
    else if (k === 'Tab') { e.preventDefault(); const L = hh(); if (L.length) { const i = L.findIndex(s => s.id === G.sel); selectSim(L[(i + 1) % L.length].id, true); } }
    else keys.add(k.length === 1 ? k.toLowerCase() : k);
  });
  addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
  addEventListener('resize', () => { resize(); placeTbar(); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#pie') && e.target !== R.cv) hideMenu(); }, true);
}
function bindHud() {
  $$('#speed button').forEach(b => b.onclick = () => setSpeed(+b.dataset.sp));
  $$('#modes button, #hud [data-m]').forEach(b => b.onclick = () => { if (b.dataset.m === 'phone') { phoneMenu(); return; } if (b.dataset.m === 'home') { homeButton(); return; } setMode(b.dataset.m); });
  $('#menub').onclick = mainMenu;
  $('#ptoggle').onclick = () => { UI.panel = !UI.panel; $('#panel').classList.toggle('open', UI.panel); panel(true); };
  $('#ptabs').innerHTML = TABS.map(([k, n, e]) => `<button data-tab="${k}" title="${n}">${e}<small>${n}</small></button>`).join('');
  $$('#ptabs button').forEach(b => b.onclick = () => { UI.tab = b.dataset.tab; if (!UI.panel) { UI.panel = true; $('#panel').classList.add('open'); } panel(true); sfx('click'); });
  $('#pport').onclick = () => { const s = selSim(); if (s) selectSim(s.id, true); };
  $('#zin').onclick = () => zoomAt(1.25, R.cw / 2, R.ch / 2); $('#zout').onclick = () => zoomAt(.8, R.cw / 2, R.ch / 2);
  $('#walls').onclick = () => { const L = ['kap', 'upp', 'ned', 'tak']; R.wallMode = G.set.walls = L[(L.indexOf(R.wallMode) + 1) % 4]; $('#walls').textContent = { kap: '🏠', upp: '🧱', ned: '⬜', tak: '🏘️' }[R.wallMode]; toast({ kap: 'Väggar: genomskurna', upp: 'Väggar: uppe', ned: 'Väggar: nere', tak: 'Tak på: huset syns utifrån' }[R.wallMode], '🧱'); };
  $('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal' && G && G.sims.length && !$('#mbox').querySelector('.cas') && !$('#mbox').querySelector('#bname') && !G.over) closeModal(); });
  addEventListener('pointerdown', function f() { ac(); if (AU.music) music(true); removeEventListener('pointerdown', f); }, { once: true });
}

// ---- nytt spel -----------------------------------------------------------------------------------
function newGame(fam, keepHouse) {
  const old = keepHouse && G ? G : null;
  G = { v: SAVE_V, app: 'livsim2', name: fam.sur, money: START_MONEY, t: 8 * 60, nid: 0, lot: newLot(), objs: [], sims: [], npcs: [], rels: {}, food: [], puddles: [], bills: [], arrivals: [], royalty: [], log: [], stats: { earned: 0 }, ev: { q: [], last: {} }, pets: [], power: true, weather: 'sol', speed: 1, set: { fw: true, aging: 'normal', notify: false, bg: 'lever', evAuto: 'borta', walls: 'kap' } };
  if (old) { G.lot = old.lot; G.objs = old.objs; G.nid = old.nid + 1; G.t = Math.ceil(old.t / 1440) * 1440 + 8 * 60; G.money = START_MONEY; G.set = old.set; }
  else buildStarterHouse();
  worldDirty = true; rebuildWorld();
  const door = frontDoor();
  const sims = fam.members.map((m, i) => {
    const s = newSim({ name: (m.name || '').trim() || pick(NAMES_A), sur: fam.sur, g: m.g, stage: m.stage, look: m.look, traits: m.traits, asp: m.asp });
    s.age = Math.min(1, STAGES[m.stage].days * .1); s.x = door[0] + .5 + (i % 2) - .5; s.y = door[1] - 1.5 - Math.floor(i / 2) * .8;
    G.sims.push(s); return s;
  });
  // relationer inom familjen
  const first = sims[0];
  fam.members.forEach((m, i) => {
    if (i === 0) return; const s = sims[i], r = rel(first, s); r.met = 1;
    if (m.relto === 'gift') { r.st = 'gift'; r.f = 70; r.r = 80; } else if (m.relto === 'partner') { r.st = 'partner'; r.f = 55; r.r = 60; }
    else if (m.relto === 'van') { r.f = 55; } else { r.st = 'familj'; r.f = 55; }
    if (m.relto === 'barn') s.parents = [first.id];
    if (m.relto === 'forald') first.parents = [...(first.parents || []), s.id];
  });
  // barn får båda föräldrarna (partner till första)
  const partner = sims.find((s, i) => i > 0 && ['gift', 'partner'].includes(fam.members[i].relto));
  sims.forEach((s, i) => { if (fam.members[i].relto === 'barn' && partner) s.parents.push(partner.id); });
  for (let i = 0; i < sims.length; i++) for (let j = i + 1; j < sims.length; j++) { const r = rel(sims[i], sims[j]); if (!r.met) { r.met = 1; r.st = r.st || 'familj'; r.f = Math.max(r.f, 45); } }
  // sängar till alla: barn får barnsängar, vuxna utan partner egna sängar
  if (!old) {
    const pi = fam.members.findIndex((m, i) => i > 0 && ['gift', 'partner'].includes(m.relto));
    const extra = sims.filter((s, i) => i > 0 && i !== pi);
    for (const s of extra) { rebuildWorld(); autoPlace(isAdult(s) ? 'sang1' : 'barnsang', [11, 7]); }
    rebuildWorld();
  }
  makeNpcs();
  for (const s of sims) refillWishes(s, true);
  if (typeof treeSync === 'function') { treeSync(true); chron('🏡', `Familjen ${G.name} flyttade in${old ? ' i ett hus fullt av minnen' : ''}.`, 0); }
  G.sel = first.id; G.weather = 'sol'; G.lastDay = dayOf();
  R.wallMode = G.set.walls || 'kap';
  centerCam();
  logEv(`Familjen ${G.name} flyttade in${old ? ' i ett hus fullt av minnen' : ''}.`);
  UI.build.orig = null; save(); setMode('live'); UI.simsKey = '';
  toast(`Välkommen hem, familjen ${G.name}! Tryck på möbler för att se vad ni kan göra.`, '🏡');
  if (!localStorage.getItem('livsim2-help')) setTimeout(helpModal, 600);
}
function centerCam() { const [px, py] = iso(W / 2, LOT_H / 2 + 1); R.cam.x = px; R.cam.y = py; R.cam.z = clamp(Math.min(R.cw / (W * HW * 1.6), R.ch / ((W + LOT_H) * HHt * 1.15)), .6, 1.4); clampCam(); }

// ---- uppstart -----------------------------------------------------------------------------------
function bootGame() {
  RES.clear(); CARS.length = 0; R.fx.length = 0;
  const s = loadSlot();
  if (!s) { G = null; showCreate(false); return; }
  G = s; worldDirty = true; rebuildWorld();
  R.wallMode = G.set.walls || 'kap';
  for (const sim of G.sims) { if (sim.stage !== 'bebis') sim.pose = 'stand'; calcMood(sim); }
  if (!simById(G.sel) || simById(G.sel).role !== 'hh') G.sel = (hh()[0] || {}).id;
  if (typeof treeSync === 'function' && hh().length) treeSync(true);
  UI.build.orig = null; UI.simsKey = ''; setMode('live'); centerCam();
  const sel = selSim(); if (sel && present(sel)) { const [px, py] = iso(sel.x, sel.y); R.cam.x = px; R.cam.y = py; clampCam(); }
  // ikappspelning om spelaren valt det
  bgClock = Date.now(); bgFrom = null; if (CATCH.on) { CATCH.left = 0; CATCH.done = []; }   // en ny laddning avbryter en pågående ikappkörning
  if (G.bgPaused) { G.speed = 0; delete G.bgPaused; }
  else if (G.savedAt && !G.over) {
    const r = (BG_MODES[G.set.bg] || BG_MODES.lever).rate, gap = Date.now() - G.savedAt;
    if (r && gap > 5000) { awayStart(); bgFrom.real = G.savedAt; runGameMinutesBit(gap / 60000 * r, () => { if (G.over) showGameOver(); else setTimeout(awaySummary, 300); }); }
  }
  if (G.over) showGameOver();
  hud();
}
window.addEventListener('DOMContentLoaded', () => {
  R.cv = $('#cv'); R.c = R.cv.getContext('2d'); resize();
  bindInput(); bindHud();
  bootGame();
  requestAnimationFrame(frame);
  setTimeout(cloudPull, 1500);
});
