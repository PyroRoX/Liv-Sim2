/* Liv_Sim 2 – Ritläge: bygg huset ovanifrån som en planritning (samma stil som ritningarna i Mäklaren och
   Mina fastigheter). Allt går genom vanliga byggläget: ändringarna blir ett väntande bygge (planStart) som
   betalas med ✔ Godkänn, och ångra/gör om fungerar som vanligt. Verktygen Vägg, Dörr, Fönster, Riv, Golv
   och Måla återanvänder buildDrag/buildTap; Rum är nytt (golv + väggar runt om i ett drag). */
'use strict';

const RL = { on: false, tool: 'rum', drag: null, prev: null, vb: null, pts: new Map(), pinch: null };
const RL_TOOLS = [['rum', 'Rum', '⬛'], ['vagg', 'Vägg', '🧱'], ['dorr', 'Dörr', '🚪'], ['fonster', 'Fönster', '🪟'], ['riv', 'Riv vägg', '🔨'], ['golv', 'Golv', '🟫'], ['rivgolv', 'Riv golv', '🌱'], ['tapet', 'Måla', '🖌️']];
const RL_HINT = {
  rum: 'Dra en rektangel: golv och väggar runt om. Nyp med två fingrar för att zooma.',
  vagg: 'Dra längs rutnätets linjer.', riv: 'Dra över väggar för att riva dem.',
  dorr: 'Tryck på en vägg. Tryck igen för att göra den till vägg.', fonster: 'Tryck på en vägg.',
  golv: 'Dra över rutor för att lägga golv.', rivgolv: 'Dra över golv för att riva det.', tapet: 'Tryck på en vägg, eller i ett rum för hela rummet.'
};
// rummens namn efter möblerna i dem
const RL_NAMN = { kok: 'Kök', badrum: 'Bad', sovrum: 'Sovrum', vardagsrum: 'Vardagsrum', barn: 'Barnrum', hobby: 'Hobbyrum' };

{ const st = document.createElement('style'); st.textContent = `
#ritlage{position:fixed;inset:0;z-index:60;background:rgba(20,22,36,.92);display:flex;flex-direction:column;color:#fff;font:inherit;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
#ritlage .rl-top{display:flex;align-items:center;gap:8px;padding:10px 12px 6px}
#ritlage .rl-top h2{flex:1;margin:0;font-size:18px}
#ritlage button{font:inherit;color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:6px 10px}
#ritlage button.on{background:#3f8f7a;border-color:#7fd1b9}
#ritlage button.primary{background:#3f8f7a}
#ritlage button:disabled{opacity:.4}
#ritlage .rl-tools{display:flex;gap:6px;overflow-x:auto;padding:4px 12px}
#ritlage .rl-tools button{display:flex;flex-direction:column;align-items:center;min-width:56px;font-size:18px}
#ritlage .rl-tools small{font-size:11px}
#ritlage .rl-sw{display:flex;gap:6px;overflow-x:auto;padding:4px 12px;min-height:34px}
#ritlage .rl-sw i{display:block;width:30px;height:26px;border-radius:8px;border:2px solid transparent;flex:none}
#ritlage .rl-sw i.on{border-color:#fff}
#ritlage .rl-hint{font-size:12px;opacity:.75;padding:0 12px 4px}
#ritlage .rl-paper{flex:1;min-height:0;margin:4px 12px;background:#eef0f5;border-radius:16px;display:flex;align-items:center;justify-content:center;overflow:hidden}
#ritlage svg{width:100%;height:100%;touch-action:none;user-select:none}
#ritlage .rl-bot{display:flex;align-items:center;gap:6px;padding:6px 12px 10px;flex-wrap:wrap}
#ritlage .rl-bot .rl-cost{flex:1;font-size:13px;min-width:140px}
#ritlage .rl-lv{display:flex;gap:4px}
body:has(#ritlage) #toasts{z-index:61;top:auto;bottom:calc(90px + env(safe-area-inset-bottom))}
.rl-open{display:block;margin:6px 10px;width:calc(100% - 20px)}
`; document.head.appendChild(st); }

// knappen i byggläget (inte i hyresrätten, där planlösningen är låst)
{ const _bt = buildTools; buildTools = function () {
  _bt.apply(this, arguments);
  if (typeof gvLocked === 'function' && gvLocked()) return;
  const tabs = $('#catalog .ctabs'); if (!tabs || $('#catalog .rl-open')) return;
  tabs.insertAdjacentHTML('afterend', `<button class="rl-open primary">📐 Ritläge – rita huset ovanifrån</button>`);
  $('#catalog .rl-open').onclick = () => rlOpen();
}; }

function rlOpen() {
  if (!G || UI.mode !== 'build') return;
  RL.on = true; RL.prev = UI.build.tool; UI.build.tool = null; UI.build.preview = null;
  document.body.insertAdjacentHTML('beforeend', `<div id="ritlage"><div class="rl-top"><h2>📐 Ritläge</h2><button id="rl-back" title="Ångra">↶</button><button id="rl-fwd" title="Gör om">↷</button><button id="rl-fit" title="Visa hela ritningen">⤢</button><button id="rl-x" class="primary">Visa huset</button></div><div class="rl-tools"></div><div class="rl-sw"></div><div class="rl-hint"></div><div class="rl-paper"></div><div class="rl-bot"></div></div>`);
  RL.vb = null; RL.pts.clear(); RL.pinch = null;
  $('#rl-x').onclick = () => rlClose();
  $('#rl-fit').onclick = () => { RL.vb = null; rlSvg(); };
  $('#rl-back').onclick = () => { undoStep(true); rlDraw(); };
  $('#rl-fwd').onclick = () => { undoStep(false); rlDraw(); };
  rlDraw(); sfx('click');
}
function rlClose() {
  RL.on = false; RL.drag = null; UI.build.preview = null;
  $('#ritlage') && $('#ritlage').remove();
  UI.build.tool = null; worldDirty = true; rebuildWorld();
  if (UI.mode === 'build') buildTools();
}
// lämnar man byggläget (eller laddar om) stängs ritläget
{ const _sm = setMode; setMode = function (m) { if (RL.on && m !== 'build') rlClose(); return _sm.apply(this, arguments); }; }

// kör ett av byggverktygen som om det valts i vanliga byggläget
function rlWith(tool, fn) { const t = UI.build.tool; UI.build.tool = tool; try { return fn(); } finally { UI.build.tool = t; } }

// ---- rita ----------------------------------------------------------------------------------------------
function rlDraw() {
  const box = $('#ritlage'); if (!box) return;
  const T = RL.tool;
  box.querySelector('.rl-tools').innerHTML = RL_TOOLS.map(([k, n, e]) => `<button data-rt="${k}" class="${T === k ? 'on' : ''}">${e}<small>${n}</small></button>`).join('');
  box.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { RL.tool = b.dataset.rt; sfx('click'); rlDraw(); });
  const sw = box.querySelector('.rl-sw');
  if (T === 'rum' || T === 'golv') sw.innerHTML = FLOORS.map((F, i) => `<i data-rf="${i}" class="${UI.build.floor === i ? 'on' : ''}" title="${esc(F.n)} · ${F.pr} kr/ruta" style="background:${F.c[0]}"></i>`).join('');
  else if (T === 'tapet') sw.innerHTML = PAINTS.map((P, i) => `<i data-rp="${i}" class="${UI.build.paint === i ? 'on' : ''}" title="${esc(P.n)}" style="background:${P.c}"></i>`).join('');
  else sw.innerHTML = '';
  sw.querySelectorAll('[data-rf]').forEach(b => b.onclick = () => { UI.build.floor = +b.dataset.rf; rlDraw(); });
  sw.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { UI.build.paint = +b.dataset.rp; rlDraw(); });
  const fl = (T === 'rum' || T === 'golv') && FLOORS[UI.build.floor] ? ` · ${FLOORS[UI.build.floor].n}, ${FLOORS[UI.build.floor].pr} kr/ruta` : T === 'tapet' && PAINTS[UI.build.paint] ? ` · ${PAINTS[UI.build.paint].n}` : '';
  box.querySelector('.rl-hint').textContent = RL_HINT[T] + fl;
  box.querySelector('h2').textContent = `📐 Ritläge${levelsN() > 1 || LV ? ` · våning ${LV + 1}` : ''}`;
  rlSvg(); rlBot();
}
function rlBot() {
  const b = $('#ritlage .rl-bot'); if (!b) return;
  const P = UI.build.orig ? planCost() : { n: 0, net: 0 };
  const price = !P.n ? `💰 Huset är värt ${kr(lotValue())}` : `🏗️ ${P.n} ändring${P.n === 1 ? '' : 'ar'} · ${P.net > 0 ? `kostar <b>${kr(P.net)}</b>` : P.net < 0 ? `ger tillbaka <b>${kr(-P.net)}</b>` : 'gratis'}`;
  const lv = gvLockedSafe() ? '' : `<span class="rl-lv">${Array.from({ length: levelsN() }, (_, l) => `<button data-rl="${l}" class="${l === LV ? 'on' : ''}">${l + 1}</button>`).join('')}${levelsN() < MAX_LV ? `<button data-rl="${levelsN()}" title="Ny våning">＋</button>` : ''}</span>`;
  b.innerHTML = `<span class="rl-cost">${price}</span>${lv}${P.n ? `<button id="rl-undo">↩ Ångra allt</button><button id="rl-ok" class="primary">✔ Godkänn</button>` : ''}`;
  b.querySelectorAll('[data-rl]').forEach(x => x.onclick = () => { setViewLv(+x.dataset.rl); rebuildWorld(); rlDraw(); });
  if (P.n) { $('#rl-ok').onclick = () => { planAccept(); rlDraw(); }; $('#rl-undo').onclick = () => { planCancel(); rlDraw(); }; }
  const ub = $('#rl-back'), uf = $('#rl-fwd'); if (ub) { ub.disabled = !UNDO.st.length; uf.disabled = !UNDO.re.length; }
}
const gvLockedSafe = () => typeof gvLocked === 'function' && gvLocked();

function rlSvg() {
  const paper = $('#ritlage .rl-paper'); if (!paper) return;
  const f = n => +n.toFixed(2), L = G.lot, Wd = W, Hd = LOT_H + 1;
  const V = RL.vb || rlFull();
  let s = `<svg viewBox="${V.join(' ')}" preserveAspectRatio="xMidYMid meet">`;
  s += `<rect x="0" y="0" width="${Wd}" height="${LOT_H}" fill="#cfe6b8"/><rect x="0" y="${LOT_H}" width="${Wd}" height="1" fill="#c9c6cf"/>`;
  // våningen under som skugga
  if (LV > 0) { const F = lvLot(LV - 1).floor; for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (F[y][x] >= 0) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="#9aa0b4" opacity=".35"/>`; }
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) { const k = L.floor[y][x]; if (k >= 0 && FLOORS[k]) s += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${FLOORS[k].c[0]}"/>`; }
  // rutnät
  let g = ''; for (let x = 0; x <= W; x++) g += `M${x} 0V${LOT_H}`; for (let y = 0; y <= LOT_H; y++) g += `M0 ${y}H${W}`;
  s += `<path d="${g}" stroke="#000" stroke-opacity=".12" stroke-width=".03" fill="none"/>`;
  // möbler
  for (const o of G.objs) {
    if (!onLv(o, LV) || o.hidden) continue; const D = OBJ[o.t]; if (!D || D.wall) continue;
    const t = objTiles(o); if (!t.length) continue;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of t) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a + 1); y1 = Math.max(y1, b + 1); }
    s += `<rect x="${f(x0 + .1)}" y="${f(y0 + .1)}" width="${f(x1 - x0 - .2)}" height="${f(y1 - y0 - .2)}" rx=".14" fill="#fff" fill-opacity=".55" stroke="#000" stroke-opacity=".15" stroke-width=".03"/>`;
  }
  // rumsnamn
  for (const k in ROOMINFO) {
    if (k === '0') continue; const tl = ROOMINFO[k].tiles; if (!tl.length || tl.length > 150) continue;
    if (!tl.some(([x, y]) => L.floor[y] && L.floor[y][x] >= 0)) continue;
    let cx = 0, cy = 0; for (const [x, y] of tl) { cx += x + .5; cy += y + .5; } cx /= tl.length; cy /= tl.length;
    const set = new Set(tl.map(([x, y]) => y * W + x)), cats = {};
    for (const o of G.objs) { if (objLv(o) !== LV || !OBJ[o.t]) continue; const [ox, oy] = objCenter(o); if (set.has(Math.floor(oy) * W + Math.floor(ox))) { const c = OBJ[o.t].cat; if (c === 'badrum' && /toa|wc/i.test(o.t)) cats.toa = 9; cats[c] = (cats[c] || 0) + 1; } }
    const best = Object.keys(cats).filter(c => RL_NAMN[c]).sort((a, b) => cats[b] - cats[a])[0];
    const n = best ? RL_NAMN[best] : 'Rum', fs = Math.min(.7, Math.max(.38, Math.sqrt(tl.length) * .16));
    s += `<text x="${f(cx)}" y="${f(cy)}" text-anchor="middle" dominant-baseline="middle" font-size="${f(fs)}" font-weight="700" fill="#3b3b48" fill-opacity=".8">${n}</text><text x="${f(cx)}" y="${f(cy + fs * .9)}" text-anchor="middle" font-size="${f(fs * .55)}" fill="#3b3b48" fill-opacity=".6">${tl.length >= 9 ? tl.length + ' rutor' : ''}</text>`;
  }
  // väggar, dörrar och fönster
  let wl = '', dr = '', fn = '';
  for (const kind of ['h', 'v']) { const A = kind === 'h' ? L.hw : L.vw; for (let y = 0; y < A.length; y++) for (let x = 0; x < (A[y] || []).length; x++) {
    const w = A[y][x]; if (!w) continue; const [x1, y1, x2, y2] = kind === 'h' ? [x, y, x + 1, y] : [x, y, x, y + 1];
    if (w[0] === 2) dr += `M${x1} ${y1}L${x2} ${y2}`; else if (w[0] === 3) fn += `M${x1} ${y1}L${x2} ${y2}`; else wl += `M${x1} ${y1}L${x2} ${y2}`;
  } }
  s += `<path d="${wl}" stroke="#2b2b36" stroke-width=".2" stroke-linecap="square" fill="none"/>`;
  s += `<path d="${fn}" stroke="#8fd0f2" stroke-width=".2" fill="none"/><path d="${dr}" stroke="#e2553f" stroke-width=".12" stroke-dasharray=".25 .12" fill="none"/>`;
  s += '<g class="rl-pv"></g></svg>';
  paper.innerHTML = s;
  rlWire(paper.querySelector('svg'));
}
function rlPvDraw() {
  const g = $('#ritlage .rl-pv'); if (!g) return;
  const f = n => +n.toFixed(2), P = RL.drag && RL.drag.pv; let s = '';
  if (P && P.rect) { const [x0, y0, x1, y1] = P.rect; s += `<rect x="${x0}" y="${y0}" width="${x1 - x0 + 1}" height="${y1 - y0 + 1}" fill="#fff" fill-opacity=".35" stroke="${P.bad ? '#e2553f' : '#3f8f7a'}" stroke-width=".1"/><text x="${f((x0 + x1 + 1) / 2)}" y="${f(y0 - .2)}" text-anchor="middle" font-size=".5" font-weight="700" fill="#2b2b36">${x1 - x0 + 1}×${y1 - y0 + 1}${P.kr != null ? ' · ' + kr(P.kr) : ''}</text>`; }
  if (P && P.segs) s += `<path d="${P.segs.map(([k, x, y]) => `M${x} ${y}L${k === 'h' ? x + 1 : x} ${k === 'h' ? y : y + 1}`).join('')}" stroke="${P.rm ? '#e2553f' : '#3f8f7a'}" stroke-width=".26" stroke-linecap="round" fill="none"/>`;
  g.innerHTML = s;
}

// ---- tryck och drag på ritningen ------------------------------------------------------------------------
function rlPt(svg, e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }
function rlFull() { return [-.4, -.4, W + .8, LOT_H + 1.8]; }
function rlSetVb(svg, V) {
  const F = rlFull(), w = clamp(V[2], F[2] * .25, F[2]), h = w * F[3] / F[2];
  RL.vb = [clamp(V[0], F[0] - w * .5, F[0] + F[2] - w * .5), clamp(V[1], F[1] - h * .5, F[1] + F[3] - h * .5), w, h];
  svg.setAttribute('viewBox', RL.vb.join(' '));
}
// zooma så att punkten c (ritningens koordinater) står kvar under fingrarna/musen på skärmen (cx, cy)
function rlZoom(svg, V0, k, c, cx, cy) {
  rlSetVb(svg, [V0[0], V0[1], V0[2] * k, V0[3] * k]);
  const q = rlPt(svg, { clientX: cx, clientY: cy }), V = RL.vb;
  rlSetVb(svg, [V[0] + c[0] - q[0], V[1] + c[1] - q[1], V[2], V[3]]);
}
function rlWire(svg) {
  const mid = () => { const [a, b] = [...RL.pts.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) || 1]; };
  svg.onwheel = e => { e.preventDefault(); rlZoom(svg, RL.vb || rlFull(), e.deltaY > 0 ? 1.15 : 1 / 1.15, rlPt(svg, e), e.clientX, e.clientY); };
  svg.onpointerdown = e => {
    svg.setPointerCapture(e.pointerId); RL.pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (RL.pts.size === 2) { RL.drag = null; rlPvDraw(); const [cx, cy, d] = mid(); RL.pinch = { d, V: (RL.vb || rlFull()).slice(), c: rlPt(svg, { clientX: cx, clientY: cy }) }; return; }
    if (RL.pts.size > 2 || RL.pinch) return;
    RL.drag = { a: rlPt(svg, e), moved: false, pv: null };
  };
  const _up = e => { RL.pts.delete(e.pointerId); if (RL.pinch) { if (!RL.pts.size) RL.pinch = null; RL.drag = null; return true; } return false; };
  svg.onpointermove = e => {
    if (RL.pts.has(e.pointerId)) RL.pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (RL.pinch && RL.pts.size === 2) { const [cx, cy, d] = mid(); rlZoom(svg, RL.pinch.V, RL.pinch.d / d, RL.pinch.c, cx, cy); return; }
    if (RL.pinch) return;
    const D = RL.drag; if (!D) return; const b = rlPt(svg, e);
    if (!D.moved && Math.hypot(b[0] - D.a[0], b[1] - D.a[1]) < .3) return; D.moved = true;
    D.pv = rlPreview(D.a, b); rlPvDraw();
  };
  svg.onpointerup = e => {
    if (_up(e)) return;
    const D = RL.drag; RL.drag = null; if (!D) return; const b = rlPt(svg, e), T = RL.tool;
    if (['dorr', 'fonster', 'tapet'].includes(T)) rlWith(T, () => buildTap(...b));
    else if (T === 'rum') rlRoom(D.a, b, true);
    else rlWith(T, () => buildDrag(D.a, b, true));
    UI.build.preview = null; rebuildWorld(); rlDraw();
  };
  svg.onpointercancel = e => { RL.pts.delete(e.pointerId); if (!RL.pts.size) RL.pinch = null; RL.drag = null; rlDraw(); };
}
function rlPreview(a, b) {
  const T = RL.tool;
  if (T === 'rum') return rlRoom(a, b, false);
  if (['vagg', 'riv', 'golv', 'rivgolv'].includes(T)) { rlWith(T, () => buildDrag(a, b, false)); const P = UI.build.preview; UI.build.preview = null; return P; }
  return null;
}

// ---- rum: golv och väggar runt om ---------------------------------------------------------------------
function rlRoom(a, b, commit) {
  const x0 = clamp(Math.floor(Math.min(a[0], b[0])), 1, W - 2), x1 = clamp(Math.floor(Math.max(a[0], b[0])), 1, W - 2);
  const y0 = clamp(Math.floor(Math.min(a[1], b[1])), 1, LOT_H - 2), y1 = clamp(Math.floor(Math.max(a[1], b[1])), 1, LOT_H - 2);
  const tiles = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push([x, y]);
  const fl = tiles.filter(([x, y]) => G.lot.floor[y][x] !== UI.build.floor && floorSupported(x, y));
  const segs = [];
  for (let x = x0; x <= x1; x++) segs.push(['h', x, y0], ['h', x, y1 + 1]);
  for (let y = y0; y <= y1; y++) segs.push(['v', x0, y], ['v', x1 + 1, y]);
  const add = segs.filter(([k, x, y]) => !wallAt(k, x, y) && !edgeHasObjectAcross(k, x, y) && upperWallOk(k, x, y));
  const cost = fl.length * FLOORS[UI.build.floor].pr + add.length * 40;
  const bad = LV > 0 && tiles.some(([x, y]) => !floorSupported(x, y));
  if (!commit) return { rect: [x0, y0, x1, y1], kr: cost, bad };
  if (!fl.length && !add.length) return;
  planStart();
  for (const [x, y] of fl) G.lot.floor[y][x] = UI.build.floor;
  // väggarna på övervåningen kräver golv, så de läggs efter golvet
  for (const [k, x, y] of segs) if (!wallAt(k, x, y) && !edgeHasObjectAcross(k, x, y) && upperWallOk(k, x, y)) setWall(k, x, y, [1, UI.build.paint || 0]);
  if (bad) toast('Golv på övervåningen måste byggas ovanpå golv på våningen under.', '🏗️');
  if (!rlHasDoor(x0, y0, x1, y1)) toast('Rummet behöver en dörr. Välj 🚪 Dörr och tryck på en vägg.', '🚪');
  worldDirty = true; sfx('click'); planBar();
}
function rlHasDoor(x0, y0, x1, y1) {
  for (let x = x0; x <= x1; x++) for (const y of [y0, y1 + 1]) { const w = wallAt('h', x, y); if (!w || w[0] === 2) return true; }
  for (let y = y0; y <= y1; y++) for (const x of [x0, x1 + 1]) { const w = wallAt('v', x, y); if (!w || w[0] === 2) return true; }
  return false;
}
