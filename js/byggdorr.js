/* Liv_Sim 2 – Bygglägets dörrar, fönster och trappor (hör till bygglage.js).
   Dörrar och fönster är väggbitar med en annan sort (w[0] = 2 dörr, 3 fönster). En "öppning" är flera
   väggbitar i rad med samma sort, så bredden är antal rutor (1,5 m per ruta, två bitar = pardörr).
   Man drar in dem på en vägg, de snäpper fast i närmaste vägg och kan dras längs väggen.
   Trappor och hissar är föremål (OBJ med stair/lift) som köps direkt men räknas in i bygget. */
'use strict';

BL_TOOLS.bygg.splice(2, 0, ['dorr', 'Dörr', '🚪'], ['fonster', 'Fönster', '🪟'], ['trappa', 'Trappa', '🪜']);
Object.assign(BL_HINT, {
  dorr: 'Dra en dörr till en vägg, eller tryck på väggen. Dra en dörr längs väggen för att flytta den.',
  fonster: 'Dra ett fönster till en vägg, eller tryck på väggen. Dra längs väggen för att flytta det.',
  trappa: 'Välj trappa ovanför, tryck sedan på golvet där den ska stå. Dra den för att flytta.'
});
const BD = { stair: 'trappa', rot: 0 };
const BD_STAIRS = () => Object.keys(OBJ).filter(t => OBJ[t].stair || OBJ[t].lift);
const bdName = t => t === 2 ? '🚪 Dörr' : '🪟 Fönster';
const bdAt = (k, c, a) => k === 'h' ? ['h', a, c] : ['v', c, a];

// ---- öppningar ------------------------------------------------------------------------------------------
// närmaste väggbit under fingret
function bdSeg(w) {
  const e = nearestEdge(w[0], w[1]);
  const near = e.kind === 'h' ? Math.abs(w[1] - e.y) < .5 : Math.abs(w[0] - e.x) < .5;
  if (!near || !wallAt(e.kind, e.x, e.y)) return null;
  return [e.kind, e.x, e.y];
}
function bdOpening(sg) {
  const [k, x, y] = sg, w = wallAt(k, x, y); if (!w || (w[0] !== 2 && w[0] !== 3)) return null;
  const c = k === 'h' ? y : x, a = k === 'h' ? x : y, same = q => { const v = wallAt(...bdAt(k, c, q)); return v && v[0] === w[0]; };
  let a0 = a, a1 = a + 1; while (same(a0 - 1)) a0--; while (same(a1)) a1++;
  return { k, c, a0, a1, t: w[0] };
}
function bdSet(sg, t) { const w = wallAt(...sg); if (!w || w[0] === t) return; planStart(); setWall(...sg, w.length > 2 ? [t, w[1] || 0, w[2]] : [t, w[1] || 0]); }
function bdPlace(sg, t) {
  const w = wallAt(...sg); if (!w) return;
  if (w[0] !== t) { bdSet(sg, t); sfx('click'); }
  BL.sel = { k: 'open', op: bdOpening(sg) };
}
// flytta längs väggen: alla nya bitar måste vara vägg (eller öppningen själv)
function bdShiftOk(op, d) {
  for (let a = op.a0 + d; a < op.a1 + d; a++) { const w = wallAt(...bdAt(op.k, op.c, a)); if (!w || (w[0] !== 1 && !(a >= op.a0 && a < op.a1))) return false; }
  return true;
}
function bdShift(op, d) {
  if (!d) return op; if (!bdShiftOk(op, d)) { toast('Det finns ingen vägg där.', '🧱'); return op; }
  for (let a = op.a0; a < op.a1; a++) bdSet(bdAt(op.k, op.c, a), 1);
  for (let a = op.a0 + d; a < op.a1 + d; a++) bdSet(bdAt(op.k, op.c, a), op.t);
  sfx('click'); return { ...op, a0: op.a0 + d, a1: op.a1 + d };
}
function bdWidth(op, dir) {
  if (dir > 0) {
    const free = a => { const w = wallAt(...bdAt(op.k, op.c, a)); return w && w[0] === 1; };
    if (op.a1 - op.a0 >= 3) { toast('Högst tre rutor bred.', '📏'); return op; }
    if (free(op.a1)) { bdSet(bdAt(op.k, op.c, op.a1), op.t); return { ...op, a1: op.a1 + 1 }; }
    if (free(op.a0 - 1)) { bdSet(bdAt(op.k, op.c, op.a0 - 1), op.t); return { ...op, a0: op.a0 - 1 }; }
    toast('Väggen räcker inte till.', '🧱'); return op;
  }
  if (op.a1 - op.a0 <= 1) return op;
  bdSet(bdAt(op.k, op.c, op.a1 - 1), 1); return { ...op, a1: op.a1 - 1 };
}
function bdMoveHook(op, w0, tapSel) {
  const along = w => op.k === 'h' ? w[0] : w[1];
  return {
    move(w) { const d = Math.round(along(w) - along(w0)); BL.pv = { run: { ...op, a0: op.a0 + d, a1: op.a1 + d }, bad: !bdShiftOk(op, d) }; },
    end(w, moved) { BL.pv = null; if (!moved) { BL.sel = { k: 'open', op }; return; } BL.sel = { k: 'open', op: bdShift(op, Math.round(along(w) - along(w0))) }; }
  };
}

// ---- trappor och hissar -----------------------------------------------------------------------------------
function bdFoot(t, r, w) { const D = OBJ[t], [ow, od] = r & 1 ? [D.d, D.w] : [D.w, D.d]; return [Math.floor(w[0] - ow / 2 + .5), Math.floor(w[1] - od / 2 + .5), ow, od]; }
function bdObjAt(w) {
  const x = Math.floor(w[0]), y = Math.floor(w[1]);
  return G.objs.find(o => objLv(o) === LV && OBJ[o.t] && (OBJ[o.t].stair || OBJ[o.t].lift) && objTiles(o).some(([a, b]) => a === x && b === y));
}
function bdStair(w) {
  const t = BD.stair, D = OBJ[t]; if (!D) return;
  const [x, y] = bdFoot(t, BD.rot, w), ok = canPlace(t, x, y, BD.rot);
  if (!ok.ok) { toast(ok.why || 'Trappan får inte plats där.', '🚫'); return; }
  if (!spend(D.pr)) return;
  const o = addObj(t, x, y, BD.rot, 0); sfx('place'); BL.sel = { k: 'obj', id: o.id };
  if (D.stair && LV + 1 >= levelsN()) toast(`Trappan går upp till våning ${LV + 2}. Byt våning med 🏢 och bygg golv där.`, '🪜');
}
function bdObjHook(o, w0) {
  return {
    move(w) { const x = o.x + Math.round(w[0] - w0[0]), y = o.y + Math.round(w[1] - w0[1]), [ow, od] = objDims(o); BL.pv = { foot: [x, y, ow, od], bad: !canPlace(o.t, x, y, o.r, o.id).ok }; },
    end(w, moved) {
      BL.pv = null; BL.sel = { k: 'obj', id: o.id }; if (!moved) return;
      const x = o.x + Math.round(w[0] - w0[0]), y = o.y + Math.round(w[1] - w0[1]);
      if (!canPlace(o.t, x, y, o.r, o.id).ok) { toast('Den får inte plats där.', '🚫'); return; }
      o.x = x; o.y = y; worldDirty = true; sfx('place');
    }
  };
}
function bdObjRot(o) {
  const r = (o.r + 1) & 3, ok = canPlace(o.t, o.x, o.y, r, o.id);
  if (!ok.ok) { toast('Det finns inte plats att vrida den här.', '🚫'); return; }
  o.r = r; worldDirty = true; sfx('click');
}
// såld under samma byggpass: hela priset tillbaka, annars 70 % som i Köpa-läget
function bdObjSell(o) {
  for (const s of G.sims) if (s.cur && s.cur.obj === o.id) cancelCur(s);
  const D = OBJ[o.t], back = o.id > (BL.nid0 || 0) ? D.pr : Math.round(D.pr * .7);
  removeObj(o); earn(back); sfx('sell'); BL.sel = null;
}

// ---- krokar i bygglage.js ---------------------------------------------------------------------------------
function blHookDown(w, lock) {
  if (BL.view !== '2d') return null;
  const T = BL.tool;
  if (lock && BL.tab === 'bygg') return null;
  if (T === 'dorr' || T === 'fonster') {
    const kind = T === 'dorr' ? 2 : 3, s0 = bdSeg(w), op = s0 && bdOpening(s0);
    if (op && op.t === kind) return bdSelOp(op) ? bdMoveHook(op, w) : { end(w2, moved) { if (!moved) BL.sel = { k: 'open', op }; } };
    return {
      move(w2) { const sg = bdSeg(w2); BL.pv = sg ? { seg: sg, t: kind } : { miss: w2 }; },
      end(w2) { BL.pv = null; const sg = bdSeg(w2); if (!sg) { toast(`Släpp ${kind === 2 ? 'dörren' : 'fönstret'} på en vägg.`, kind === 2 ? '🚪' : '🪟'); return; } bdPlace(sg, kind); }
    };
  }
  if (T === 'trappa') {
    const o = bdObjAt(w); if (o) return BL.sel && BL.sel.k === 'obj' && BL.sel.id === o.id ? bdObjHook(o, w) : { end(w2, moved) { if (!moved) BL.sel = { k: 'obj', id: o.id }; } };
    return { move(w2) { const [x, y, ow, od] = bdFoot(BD.stair, BD.rot, w2); BL.pv = { foot: [x, y, ow, od], bad: !canPlace(BD.stair, x, y, BD.rot).ok }; }, end(w2) { BL.pv = null; bdStair(w2); } };
  }
  if (T === 'val' && BL.tab === 'bygg') {
    const sg = bdSeg(w), op = sg && bdOpening(sg); if (op && bdSelOp(op)) return bdMoveHook(op, w, true);
    const o = bdObjAt(w); if (o && BL.sel && BL.sel.k === 'obj' && BL.sel.id === o.id) return bdObjHook(o, w);
  }
  return null;
}
// är öppningen redan vald? (först välja, sedan dra)
const bdSelOp = op => { const S = BL.sel; return !!(S && S.k === 'open' && S.op && S.op.k === op.k && S.op.c === op.c && S.op.a0 === op.a0 && S.op.a1 === op.a1); };
// Markera: ett tryck väljer dörrar, fönster och trappor före väggen
{ const _t = blTap; blTap = function (w) {
  if (BL.tool === 'val' && BL.tab === 'bygg' && !blLocked()) {
    const sg = bdSeg(w), op = sg && bdOpening(sg); if (op) { BL.sel = { k: 'open', op }; return; }
    const o = bdObjAt(w); if (o) { BL.sel = { k: 'obj', id: o.id }; return; }
  }
  return _t.apply(this, arguments);
}; }
function blHookDraw(c) {
  const S = BL.sel, P = BL.pv;
  const line = (op, col, wd) => { c.strokeStyle = col; c.lineWidth = wd; c.lineCap = 'round'; c.beginPath(); if (op.k === 'h') { c.moveTo(op.a0 + .05, op.c); c.lineTo(op.a1 - .05, op.c); } else { c.moveTo(op.c, op.a0 + .05); c.lineTo(op.c, op.a1 - .05); } c.stroke(); };
  if (S && S.k === 'open' && S.op) line(S.op, 'rgba(63,143,122,.85)', .36);
  if (S && S.k === 'obj') { const o = G.objs.find(q => q.id === S.id); if (o) { const t = objTiles(o); c.strokeStyle = '#3f8f7a'; c.lineWidth = .12; for (const [x, y] of t) c.strokeRect(x + .06, y + .06, .88, .88); } }
  if (P && P.seg) { const [k, x, y] = P.seg; line({ k, c: k === 'h' ? y : x, a0: k === 'h' ? x : y, a1: (k === 'h' ? x : y) + 1 }, P.t === 2 ? '#e2553f' : '#5bb7ea', .34); }
  if (P && P.miss) { c.fillStyle = 'rgba(226,85,63,.6)'; c.beginPath(); c.arc(P.miss[0], P.miss[1], .25, 0, 7); c.fill(); }
  if (P && P.run) line(P.run, P.bad ? '#e2553f' : '#ffd166', .34);
  if (P && P.foot) { const [x, y, ow, od] = P.foot; c.fillStyle = P.bad ? 'rgba(226,85,63,.45)' : 'rgba(95,191,111,.5)'; c.fillRect(x, y, ow, od); c.strokeStyle = P.bad ? '#e2553f' : '#3f8f7a'; c.lineWidth = .08; c.strokeRect(x, y, ow, od); }
  // trappor ritas med steg så att de syns på ritningen
  c.strokeStyle = 'rgba(43,43,54,.55)'; c.lineWidth = .04;
  for (const o of G.objs) { if (objLv(o) !== LV || !OBJ[o.t] || !(OBJ[o.t].stair || OBJ[o.t].lift)) continue; const t = objTiles(o); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of t) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a + 1); y1 = Math.max(y1, b + 1); }
    c.fillStyle = 'rgba(217,178,124,.85)'; c.fillRect(x0 + .08, y0 + .08, x1 - x0 - .16, y1 - y0 - .16); c.beginPath();
    if (OBJ[o.t].lift) { c.moveTo(x0 + .2, y0 + .2); c.lineTo(x1 - .2, y1 - .2); c.moveTo(x1 - .2, y0 + .2); c.lineTo(x0 + .2, y1 - .2); }
    else if (x1 - x0 < y1 - y0) for (let q = y0 + .33; q < y1 - .1; q += .33) { c.moveTo(x0 + .08, q); c.lineTo(x1 - .08, q); }
    else for (let q = x0 + .33; q < x1 - .1; q += .33) { c.moveTo(q, y0 + .08); c.lineTo(q, y1 - .08); }
    c.stroke(); }
  // trapphål från våningen under: streckad ruta med pil ner
  if (LV) for (const o of G.objs) { if (objLv(o) !== LV - 1 || !OBJ[o.t] || !OBJ[o.t].stair) continue; const t = objTiles(o); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of t) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a + 1); y1 = Math.max(y1, b + 1); }
    c.fillStyle = 'rgba(80,80,100,.22)'; c.fillRect(x0 + .08, y0 + .08, x1 - x0 - .16, y1 - y0 - .16);
    c.setLineDash([.15, .1]); c.strokeRect(x0 + .08, y0 + .08, x1 - x0 - .16, y1 - y0 - .16); c.setLineDash([]);
    c.fillStyle = 'rgba(43,43,54,.7)'; c.font = '.6px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('↓', (x0 + x1) / 2, (y0 + y1) / 2); }
}
function blHookPop(S) {
  if (S.k === 'open' && S.op) {
    const op = S.op, [l, r] = op.k === 'h' ? ['◀', '▶'] : ['▲', '▼'];
    blPopHtml(`<b>${bdName(op.t)} ${blM(op.a1 - op.a0)}</b><button data-bd="m">${l}</button><button data-bd="p">${r}</button><button data-bd="n" title="Smalare">− bredd</button><button data-bd="w" title="Bredare">＋ bredd</button><button data-bd="x">🧱 Gör till vägg</button>`);
    $$('#bygg [data-bd]').forEach(b => b.onclick = () => {
      const k = b.dataset.bd; let n = op;
      if (k === 'm' || k === 'p') n = bdShift(op, k === 'm' ? -1 : 1);
      else if (k === 'n' || k === 'w') n = bdWidth(op, k === 'w' ? 1 : -1);
      else { for (let a = op.a0; a < op.a1; a++) bdSet(bdAt(op.k, op.c, a), 1); n = null; sfx('click'); }
      BL.sel = n ? { k: 'open', op: n } : null; blAfter();
    });
    return true;
  }
  if (S.k === 'obj') {
    const o = G.objs.find(q => q.id === S.id); if (!o) { BL.sel = null; return true; }
    const D = OBJ[o.t], back = o.id > (BL.nid0 || 0) ? D.pr : Math.round(D.pr * .7);
    blPopHtml(`<b>${esc(D.n)}</b><button data-bo="r">↻ Vrid</button><button data-bo="s">🗑️ Ta bort (+${kr(back)})</button>`);
    $$('#bygg [data-bo]').forEach(b => b.onclick = () => { if (b.dataset.bo === 'r') bdObjRot(o); else bdObjSell(o); blAfter(); });
    return true;
  }
  return false;
}
// trappväljaren när verktyget Trappa är valt och inget är markerat
{ const _p = blPop; blPop = function () {
  const r = _p.apply(this, arguments);
  if (!BL.sel && BL.tool === 'trappa' && BL.tab === 'bygg' && BL.view !== 'fp' && !blLocked()) {
    blPopHtml(BD_STAIRS().map(t => `<button data-bs="${t}" class="${BD.stair === t ? 'on' : ''}">${OBJ[t].lift ? '🛗' : '🪜'} ${esc(OBJ[t].n)}<br><small>${kr(OBJ[t].pr)}</small></button>`).join('') + `<button data-brot>↻ Vrid (${BD.rot * 90}°)</button>`, true);
    $$('#bygg [data-bs]').forEach(b => b.onclick = () => { BD.stair = b.dataset.bs; blPop(); });
    $('#bygg [data-brot]').onclick = () => { BD.rot = (BD.rot + 1) & 3; blPop(); };
  }
  return r;
}; }
{ const _s = blSnap; blSnap = function () { const r = _s.apply(this, arguments); BL.nid0 = G.nid; return r; }; }
for (const n of ['blHookDown', 'blHookDraw', 'blHookPop']) { const f = window[n]; window[n] = function () { const a = arguments, t = this; return G && G.lot ? withLv(viewLv(), () => f.apply(t, a)) : f.apply(t, a); }; }
