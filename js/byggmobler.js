/* Liv_Sim 2 – Bygglägets möbler (hör till bygglage.js och bygg3d.js).
   Katalog med kategorierna i CAT och förrådet, riktiga mått (B×D×H i meter), ställa ut, flytta, vrida,
   färg, förråd och sälja. Fungerar i både 2D-ritningen och 3D-dockskåpet. Placeringen använder spelets
   egna regler: canPlace (krockar med väggar och möbler, väggföremål kräver vägg), judge/bestRot (vrid så
   att framsidan går att nå och ryggen mot vägg) och findSpot (snäpp till närmaste lediga plats).
   Möblerna köps direkt men räknas in i bygget, så Avbryt lägger tillbaka dem och pengarna. */
'use strict';

const BM = { cat: 'vardagsrum', item: null, inv: null, rot: 0, col: 0, auto: true };
BL_TOOLS.mobler = [['mobel', 'Möbler', '🛋️']];
BL_HINT.mobel = 'Välj en möbel i katalogen och tryck på golvet. Tryck på en möbel för att välja den (den lyser grönt), och dra sedan i den för att flytta den.';

{ const st = document.createElement('style'); st.textContent = `
#bygg .bm-cats{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px}
#bygg .bm-cats button{flex:none;min-height:36px;padding:4px 10px;font-size:13px}
#bygg .bm-items{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px}
#bygg .bm-items button{flex:none;width:92px;display:flex;flex-direction:column;align-items:center;padding:4px;min-height:0;font-size:11px;line-height:1.2}
#bygg .bm-items canvas{width:52px!important;height:52px!important;display:block;flex:none}
#bygg .bl-bot>*{flex:none}
#bygg .bm-items b{font-size:11px;line-height:1.15;max-width:84px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:2.3em;overflow-wrap:anywhere;hyphens:auto;text-align:center}
#bygg .bm-items small{opacity:.75}
#bygg .bm-sw{display:inline-flex;gap:4px}
#bygg .bm-sw i{width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.2);display:inline-block}
#bygg .bm-sw i.on{box-shadow:0 0 0 2px #3f8f7a}
`; document.head.appendChild(st); }

// ---- mått ---------------------------------------------------------------------------------------------------
const BM_H = new Map();
function bmHeight(t) {
  if (BM_H.has(t)) return BM_H.get(t);
  let z0 = 1e9, z1 = 0; try { const D = OBJ[t], B = Builder({ id: -8, t, x: 0, y: 0, r: 0, c: 0, water: 100 }); (DRAW[D.draw] || DRAW.counter)(B, { id: -8, t, x: 0, y: 0, r: 0, c: 0 }, D, D.cols[0]); for (const p of B.prims) { if (p.z0 != null) z0 = Math.min(z0, p.z0); if (p.z1 != null) z1 = Math.max(z1, p.z1); } } catch (e) { tyst(e); }
  const h = z1 > 0 ? Math.max(.05, (z1 - Math.min(z0, z1)) / TZ * RUTA_M) : 0; BM_H.set(t, h); return h;
}
const bmDim = t => { const D = OBJ[t], h = bmHeight(t), f = n => n.toLocaleString('sv-SE', { maximumFractionDigits: 1 }); return `${f(D.w * RUTA_M)}×${f(D.d * RUTA_M)}${h ? '×' + f(h) : ''} m`; };

// ---- katalogen i fliken Möbler ---------------------------------------------------------------------------------
function bmCats() { const c = CAT.slice(); if ((G.inv || []).length) c.push(['forrad', 'Förråd', '📦']); return c; }
function bmMid() {
  const cats = bmCats(); if (!cats.some(([k]) => k === BM.cat)) BM.cat = cats[0][0];
  return `<div class="bm-cats">${cats.map(([k, n, e]) => `<button data-bmc="${k}" class="${BM.cat === k ? 'on' : ''}">${e} ${n}</button>`).join('')}</div><div class="bm-items"></div>`;
}
function bmWire() {
  const box = $('#bygg .bm-items'); if (!box) return;
  $$('#bygg [data-bmc]').forEach(b => b.onclick = () => { BM.cat = b.dataset.bmc; blUi(); });
  const add = (key, t, c, sub, on, fn) => {
    const D = OBJ[t]; if (!D) return; const b = document.createElement('button'); b.className = on ? 'on' : ''; b.title = D.n + (D.d2 ? ' – ' + D.d2 : '');
    try { b.appendChild(thumb(t, c)); } catch (e) { tyst(e); }
    b.insertAdjacentHTML('beforeend', `<b>${esc(D.n)}</b><small>${sub}</small><small>${bmDim(t)}</small>`);
    b.onclick = fn; box.appendChild(b);
  };
  if (BM.cat === 'forrad') (G.inv || []).forEach((it, i) => add('i' + i, it.t, it.c || 0, 'i förrådet', BM.inv === i, () => { BM.inv = BM.inv === i ? null : i; BM.item = null; BL.sel = null; BM.rot = 0; blUi(); }));
  else for (const [t, D] of Object.entries(OBJ).filter(([, D]) => D.cat === BM.cat && !D.nobuy).sort((a, b) => a[1].pr - b[1].pr))
    add(t, t, 0, kr(D.pr), BM.item === t, () => { BM.item = BM.item === t ? null : t; BM.inv = null; BM.col = 0; BM.rot = 0; BL.sel = null; blUi(); sfx('click'); });
}
const bmArmed = () => BM.item ? { t: BM.item, c: BM.col } : BM.inv != null && G.inv && G.inv[BM.inv] ? { t: G.inv[BM.inv].t, c: G.inv[BM.inv].c || 0, inv: BM.inv } : null;

// ---- placering ----------------------------------------------------------------------------------------------
// bästa plats för föremålet t runt punkten w: vrid automatiskt och snäpp till närmaste lediga ruta
function bmFit(t, w, r, ign, auto) {
  const D = OBJ[t], [ow, od] = r & 1 ? [D.d, D.w] : [D.w, D.d];
  let x = Math.floor(w[0] - ow / 2 + .5), y = Math.floor(w[1] - od / 2 + .5), j = judge(t, x, y, r, ign);
  if (auto && (!j.ok || !j.use)) { const b = bestRot(t, x, y, r, ign); if (b.j.sc > j.sc) { r = b.r; j = b.j; } }
  if (!j.ok) { const s = findSpot(t, w[0], w[1], r, auto, ign); if (s) { const c = spotCenter(t, s.x, s.y, s.r); if (Math.hypot(c[0] - w[0], c[1] - w[1]) < 1.6) { x = s.x; y = s.y; r = s.r; j = judge(t, x, y, r, ign); } } }
  const chk = j.ok ? { ok: true } : canPlace(t, x, y, r, ign);
  return { t, x, y, r, ok: j.ok, use: j.use, why: chk.why || j.why };
}
function bmPlaceNew(w) {
  const A = bmArmed(); if (!A) return null;
  const g = bmFit(A.t, w, BM.rot, null, BM.auto);
  if (!g.ok) { toast(g.why || 'Det får inte plats där.', '⛔'); sfx('fail'); return null; }
  if (A.inv == null) { if (!spend(OBJ[A.t].pr)) return null; }
  const extra = A.inv != null ? (G.inv[A.inv].extra || {}) : {};
  if (A.inv != null) { G.inv.splice(A.inv, 1); BM.inv = null; }
  const o = addObj(A.t, g.x, g.y, g.r, A.c, extra); try { shoveSims(o); } catch (e) { tyst(e); }
  if (A.inv == null) { try { emit(selSim(), 'buy', { t: A.t }); } catch (e) { tyst(e); } }
  BM.item = null; BL.sel = { k: 'mob', id: o.id }; sfx('place');
  if (g.use === false) toast('Framsidan är blockerad – ingen kommer åt den.', '⚠️');
  return o;
}
function bmMoveTo(o, w0, w) {
  const [ow, od] = objDims(o), cx = o.x + ow / 2 + (w[0] - w0[0]), cy = o.y + od / 2 + (w[1] - w0[1]);
  return bmFit(o.t, [cx, cy], o.r, o.id, false);
}
function bmApplyMove(o, g) {
  if (!g || !g.ok) { toast((g && g.why) || 'Den får inte plats där.', '⛔'); sfx('fail'); return; }
  for (const s of G.sims) if (s.cur && s.cur.obj === o.id) { try { cancelCur(s); } catch (e) { tyst(e); } }
  o.x = g.x; o.y = g.y; o.r = g.r; worldDirty = true; try { shoveSims(o); } catch (e) { tyst(e); } sfx('place');
}
function bmRot(o) {
  for (let i = 1; i <= 3; i++) { const r = (o.r + i) & 3, ok = canPlace(o.t, o.x, o.y, r, o.id); if (ok.ok) { o.r = r; worldDirty = true; sfx('click'); return; } }
  toast('Det finns inte plats att vrida den här.', '🚫');
}
const bmBack = o => o.id > (BL.nid0 || 0) ? OBJ[o.t].pr : Math.round(OBJ[o.t].pr * .7);
function bmSell(o) {
  if (o.baby) { toast('Du kan inte sälja spjälsängen medan bebisen ligger i den.', '👶'); return; }
  for (const s of G.sims) if (s.cur && s.cur.obj === o.id) { try { cancelCur(s); } catch (e) { tyst(e); } }
  const back = bmBack(o); removeObj(o); earn(back); sfx('sell'); BL.sel = null;
}
function bmStore(o) {
  if (o.baby) { toast('Bebisen ligger i spjälsängen.', '👶'); return; }
  for (const s of G.sims) if (s.cur && s.cur.obj === o.id) { try { cancelCur(s); } catch (e) { tyst(e); } }
  const { id, x, y, r, t, c, baby, on, hidden, lv, ...extra } = o; (G.inv = G.inv || []).push({ t, c: c || 0, extra });
  removeObj(o); sfx('click'); BL.sel = null; toast(`${OBJ[t].n} ligger i förrådet.`, '📦');
}
// möbeln under fingret på våningen man tittar på (golvföremål före mattor)
function bmObjAt(w) {
  const x = Math.floor(w[0]), y = Math.floor(w[1]);
  const hit = G.objs.filter(o => objLv(o) === LV && OBJ[o.t] && !o.hidden && objTiles(o).some(([a, b]) => a === x && b === y));
  return hit.sort((a, b) => (OBJ[a.t].walk ? 1 : 0) - (OBJ[b.t].walk ? 1 : 0))[0] || null;
}

// ---- 2D: krokar ----------------------------------------------------------------------------------------------
{ const _d = blHookDown; blHookDown = function (w, lock) {
  if (BL.view !== '2d' || BL.tab !== 'mobler') return _d.apply(this, arguments);
  return withLv(viewLv(), () => {
    const o = bmObjAt(w);
    // bara den valda möbeln går att dra; andra möbler väljs med ett tryck (ett drag flyttar vyn)
    if (o && !bmArmed() && BL.sel && BL.sel.k === 'mob' && BL.sel.id === o.id) return {
      move(w2) { BL.pv = { mob: bmMoveTo(o, w, w2), id: o.id }; },
      end(w2, moved) { BL.pv = null; BL.sel = { k: 'mob', id: o.id }; if (moved) bmApplyMove(o, bmMoveTo(o, w, w2)); }
    };
    const A = bmArmed();
    if (A) return { move(w2) { BL.pv = { mob: bmFit(A.t, w2, BM.rot, null, BM.auto), c: A.c }; }, end(w2) { BL.pv = null; bmPlaceNew(w2); } };
    return null;
  });
}; }
{ const _d = blHookDraw; blHookDraw = function (c, s) {
  _d.apply(this, arguments);
  const P = BL.pv, S = BL.sel;
  if (S && S.k === 'mob') { const o = G.objs.find(q => q.id === S.id); if (o) { const [w, d] = objDims(o); c.strokeStyle = '#3f8f7a'; c.lineWidth = .1; c.setLineDash([.25, .12]); c.strokeRect(o.x + .03, o.y + .03, w - .06, d - .06); c.setLineDash([]); } }
  if (P && P.mob) {
    const g = P.mob, D = OBJ[g.t], [w, d] = g.r & 1 ? [D.d, D.w] : [D.w, D.d];
    c.fillStyle = !g.ok ? 'rgba(226,85,63,.5)' : g.use === false ? 'rgba(242,180,63,.55)' : 'rgba(95,191,111,.55)'; c.fillRect(g.x, g.y, w, d);
    c.strokeStyle = !g.ok ? '#e2553f' : '#3f8f7a'; c.lineWidth = .08; c.strokeRect(g.x, g.y, w, d);
    bmFront(c, g.x, g.y, w, d, g.r);
  }
}; }
// framsidan som en tjock linje (r = 0 framåt +v, sedan medurs)
function bmFront(c, x, y, w, d, r) {
  c.strokeStyle = 'rgba(43,43,54,.7)'; c.lineWidth = .08; c.beginPath();
  const f = [[x + .15, y + d - .08, x + w - .15, y + d - .08], [x + .08, y + .15, x + .08, y + d - .15], [x + .15, y + .08, x + w - .15, y + .08], [x + w - .08, y + .15, x + w - .08, y + d - .15]][r & 3];
  c.moveTo(f[0], f[1]); c.lineTo(f[2], f[3]); c.stroke();
}
{ const _p = blHookPop; blHookPop = function (S) {
  if (S.k !== 'mob') return _p.apply(this, arguments);
  const o = G.objs.find(q => q.id === S.id); if (!o || !OBJ[o.t]) { BL.sel = null; return true; }
  const D = OBJ[o.t], cols = D.cols.length > 1 ? `<span class="bm-sw">${D.cols.map((cc, i) => `<i data-bmcol="${i}" class="${(o.c || 0) % D.cols.length === i ? 'on' : ''}" style="background:${cc}"></i>`).join('')}</span>` : '';
  blPopHtml(`<b>${esc(D.n)}</b><small>${bmDim(o.t)}</small>${cols}<button data-bmo="r">↻ Vrid</button>${D.nobuy ? '' : `<button data-bmo="f">📦 Förråd</button><button data-bmo="s">🗑️ Sälj +${kr(bmBack(o))}</button>`}<button data-bmo="x">✕</button>`);
  $$('#bygg [data-bmcol]').forEach(b => b.onclick = () => { o.c = +b.dataset.bmcol; worldDirty = true; blAfter(); });
  $$('#bygg [data-bmo]').forEach(b => b.onclick = () => { const k = b.dataset.bmo; if (k === 'r') bmRot(o); else if (k === 'f') bmStore(o); else if (k === 's') bmSell(o); else BL.sel = null; blAfter(); });
  return true;
}; }
// när en möbel är vald i katalogen: vrid och auto-vrid ovanför katalogen
{ const _p = blPop; blPop = function () {
  const r = _p.apply(this, arguments);
  const A = bmArmed();
  if (!BL.sel && A && BL.tab === 'mobler') {
    const D = OBJ[A.t], cols = A.inv == null && D.cols.length > 1 ? `<span class="bm-sw">${D.cols.map((cc, i) => `<i data-bmc2="${i}" class="${BM.col === i ? 'on' : ''}" style="background:${cc}"></i>`).join('')}</span>` : '';
    blPopHtml(`<b>${esc(D.n)}</b><small>${A.inv == null ? kr(D.pr) : 'förråd'} · ${bmDim(A.t)}</small>${cols}<button data-bmr>↻ ${BM.rot * 90}°</button><button data-bma class="${BM.auto ? 'on' : ''}">🧲 Auto</button><button data-bmx>✕</button>`);
    $$('#bygg [data-bmc2]').forEach(b => b.onclick = () => { BM.col = +b.dataset.bmc2; blPop(); });
    $('#bygg [data-bmr]').onclick = () => { BM.rot = (BM.rot + 1) & 3; BM.auto = false; blPop(); };
    $('#bygg [data-bma]').onclick = () => { BM.auto = !BM.auto; blPop(); };
    $('#bygg [data-bmx]').onclick = () => { BM.item = null; BM.inv = null; blUi(); };
  }
  return r;
}; }

// ---- 3D: välja, flytta och ställa ut med fingret -----------------------------------------------------------------
function bmDown3(e) {
  if (BL.tab !== 'mobler' || !B3.cam) return null;
  const h = b3Ray(e); if (!h) return null;
  return withLv(viewLv(), () => {
    const o = h.oid != null ? G.objs.find(q => q.id === h.oid) : null;
    if (o && !bmArmed() && objLv(o) === LV && BL.sel && BL.sel.k === 'mob' && BL.sel.id === o.id) {
      const w0 = h.w;
      return {
        move(e2) { const h2 = b3Ray(e2); if (!h2) return; const g = withLv(viewLv(), () => bmMoveTo(o, w0, h2.w)); b3Ghost(g); b3Shift(o.id, g.x - o.x, g.y - o.y); },
        end(e2, moved) { b3Ghost(null); b3Shift(o.id, 0, 0); BL.sel = { k: 'mob', id: o.id }; if (moved) { const h2 = b3Ray(e2); if (h2) withLv(viewLv(), () => bmApplyMove(o, bmMoveTo(o, w0, h2.w))); } blAfter(); }
      };
    }
    const A = bmArmed();
    if (A) return {
      move(e2) { const h2 = b3Ray(e2); if (h2) b3Ghost(withLv(viewLv(), () => bmFit(A.t, h2.w, BM.rot, null, BM.auto))); },
      end(e2) { b3Ghost(null); const h2 = b3Ray(e2) || h; withLv(viewLv(), () => bmPlaceNew(h2.w)); blAfter(); }
    };
    return null;
  });
}
// tryck utan att dra: välj möbeln (eller släpp valet)
function bmTap3(e) {
  if (!B3.cam) return; const h = b3Ray(e);
  withLv(viewLv(), () => { const o = h && h.oid != null ? G.objs.find(q => q.id === h.oid && objLv(q) === LV) : null; BL.sel = o ? { k: OBJ[o.t].stair || OBJ[o.t].lift ? (BL.tab === 'mobler' ? 'mob' : 'obj') : 'mob', id: o.id } : null; });
  if (BL.sel) sfx('click'); blAfter();
}
// tryck i 2D med fliken Möbler: välj möbeln under fingret
{ const _t = blTap; blTap = function (w) {
  if (BL.tool !== 'mobel') return _t.apply(this, arguments);
  const o = bmObjAt(w); BL.sel = o ? { k: 'mob', id: o.id } : null; if (o) sfx('click');
}; }
// tryck-valen ovan läser våningen man tittar på
{ const f = blTap; blTap = function () { const a = arguments, t = this; return G && G.lot ? withLv(viewLv(), () => f.apply(t, a)) : f.apply(t, a); }; }
