/* Liv_Sim 2 – bygga och inreda på tomter man äger i stan (utöver hemmet), och planritningar i byggrutan.
   Tomten man äger lånar familjens byggplan en stund: huset läggs ut där med lotFromBld, man använder
   vanliga Köpa- och Bygga-läget, och när man är klar sparas allt tillbaka som layout (bldFromLot) i
   G.city.own[tomt].def. Under tiden står tiden still och familjen syns inte. Avbryter man (eller laddar
   om spelet mitt i) blir allt som innan, även pengarna. */
'use strict';

const ET = { on: null };
const etOn = () => !!ET.on;

// ---- planritning av en layout (svg) ---------------------------------------------------------------------
function husPlan(def, px = 132) {
  if (!def || !def.w) return '';
  const w = def.w, d = def.d, f = n => +n.toFixed(2), sw = .12;
  let s = `<svg class="husplan" viewBox="-.3 -.3 ${f(w + .6)} ${f(d + .6)}" width="${px}" height="${f(px * (d + .6) / (w + .6))}">`;
  if (def.walls === false) s += `<rect x="0" y="0" width="${w}" height="${d}" fill="#bfe3a3" rx=".4"/>`;
  for (const r of def.rooms || []) s += `<rect x="${r.u0}" y="${r.v0}" width="${r.u1 - r.u0}" height="${r.v1 - r.v0}" fill="${esc(r.floor || '#e9c08a')}"/>`;
  for (const [u0, v0, u1, v1] of def.cuts || []) s += `<rect x="${u0}" y="${v0}" width="${u1 - u0}" height="${v1 - v0}" fill="#fff"/>`;
  for (const [t, u, v, r = 0] of [...(def.objs || []), ...(def.yard || [])]) {
    const O = OBJ[t]; if (!O) continue; const [ow, od] = r & 1 ? [O.d, O.w] : [O.w, O.d];
    s += `<rect x="${f(u + .08)}" y="${f(v + .08)}" width="${f(ow - .16)}" height="${f(od - .16)}" rx=".12" fill="${esc((O.cols && O.cols[0]) || '#8a7a6a')}" opacity=".8"/>`;
  }
  if (def.walls !== false) {
    // ytterväggar längs formen, mellanväggar med dörrhål
    const line = (x1, y1, x2, y2) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
    let wl = '';
    const out = (def.cuts || []).length ? null : `<rect x="0" y="0" width="${w}" height="${d}" fill="none"/>`;
    if (out) wl += out; else {
      try { for (const g of bldShape(bldMake({ ...JSON.parse(JSON.stringify({ ...def, up: undefined })), x: 0, y: 0 })).segs) wl += g.side === 'n' || g.side === 's' ? line(g.a0, g.c, g.a1, g.c) : line(g.c, g.a0, g.c, g.a1); } catch (e) { wl += `<rect x="0" y="0" width="${w}" height="${d}" fill="none"/>`; }
    }
    for (const p of def.parts || []) {
      let a = p.a0; const ds = (p.doors || []).slice().sort((x, y) => x[0] - y[0]);
      for (const [b0, b1] of [...ds, [p.a1, p.a1]]) { if (b0 > a) wl += p.ax === 'x' ? line(a, p.c, b0, p.c) : line(p.c, a, p.c, b0); a = Math.max(a, b1); }
    }
    s += `<g stroke="#3b3b48" stroke-width="${sw}" stroke-linecap="round">${wl}</g>`;
    for (const q of def.doors || []) {
      const c = q.c != null ? q.c : q.side === 's' ? d : q.side === 'e' ? w : 0, hw = q.hw || .45;
      s += q.side === 'n' || q.side === 's' ? `<line x1="${f(q.at - hw)}" y1="${c}" x2="${f(q.at + hw)}" y2="${c}" stroke="#e2553f" stroke-width=".22"/>` : `<line x1="${c}" y1="${f(q.at - hw)}" x2="${c}" y2="${f(q.at + hw)}" stroke="#e2553f" stroke-width=".22"/>`;
    }
  }
  return s + '</svg>';
}
// planritningen i byggrutan, under varje hus och mall
{ const _om = ownModal; ownModal = function (slot) {
  _om.apply(this, arguments);
  const T = ownTomt(slot), all = ownChoices(T ? 0 : OWN_LOT_PRICE);
  $$('#mbox .cplace[data-k]').forEach(b => {
    const c = all.find(x => x.k === b.dataset.k); if (!c || b.querySelector('.husplan')) return;
    b.insertAdjacentHTML('beforeend', husPlan(c.def) + (c.def.up && c.def.up.length ? `<small>${c.def.up.length + 1} våningar · ${c.def.w}×${c.def.d}</small>` : `<small>${c.def.w}×${c.def.d} rutor</small>`));
  });
}; }

// ---- bygga på en egen tomt --------------------------------------------------------------------------------
function etStart(slot) {
  const E = ownAll()[slot]; if (!E || !G) return;
  if (ET.on) { toast('Du bygger redan på en annan tomt.', '🏗️'); return; }
  if (typeof FPV !== 'undefined' && FPV.on) { toast('Gå ur förstapersonsvyn först.', '🏗️'); return; }
  if (hh().some(s => s.awayKind === 'stad' && s.trip && s.trip.p === ownId(slot))) { toast('Någon i familjen är där just nu.', '🚫'); return; }
  if (UI.build.orig) { toast('Betala eller ångra väggbygget hemma först.', '🧱'); return; }
  hideMenu(); closeModal();
  if (UI.mode !== 'live') setMode('live');
  setViewLv(0, true); withLv(0, () => { });
  if (LV !== 0) return;
  ET.on = { slot, lot: G.lot, objs: G.objs, nid: G.nid, speed: G.speed, money: G.money, inv: JSON.parse(JSON.stringify(G.inv || [])), cam: { ...R.cam }, vis: hh().map(s => [s, s.vis]), undo: [UNDO.st, UNDO.re] };
  for (const s of hh()) s.vis = false;
  UNDO.st = []; UNDO.re = [];
  G.speed = 0;
  G.lot = newLot(); G.objs = []; LV0 = null;
  const src = E.kind !== 'tomt' && E.def ? JSON.parse(JSON.stringify(E.def)) : null;
  if (src) { if (src.lotY != null && src.lotY + src.d > LOT_H - 1) delete src.lotY; if (src.lotX != null && src.lotX + src.w > W) delete src.lotX; lotFromBld(src); }
  for (let x = 0; x < W; x++) G.lot.floor[SIDEWALK][x] = -2;
  ET.on.ext = G.lot.ext;
  worldDirty = true; rebuildWorld();
  const [px, py] = iso(W / 2, LOT_H / 2); R.camT = { x: px, y: py };
  etBar(); setMode('buy'); hud();
  toast(`Du bygger nu på ${E.kind === 'tomt' ? 'er tomt' : E.n}. Tryck ✔️ Klar när du är färdig.`, '🏗️');
}
// det som är byggt just nu som en post i G.city.own (null = för stort)
function etEntry() {
  const S = ET.on, E = ownAll()[S.slot], L = HOME_SLOTS[S.slot], [lw, ld] = lotSize(L);
  const def = bldFromLot(), lotPr = E.lotPr || E.pr || OWN_LOT_PRICE;
  if (def.w) {
    if (def.w > lw - 2 || def.d > ld - 3) return { big: `Huset är ${def.w}×${def.d} men får vara högst ${lw - 2}×${ld - 3} på den här tomten.` };
    if (G.lot.ext === S.ext && E.def && E.def.ext) def.ext = E.def.ext;
    if (!def.roof && E.def && E.def.roof) def.roof = E.def.roof;
    return { ...E, kind: 'hus', n: E.kind === 'hus' ? E.n : 'Eget hus', e: '🏡', def, pr: lotPr + husPrice(def), lotPr };
  }
  const rows = def.yard || [];
  if (!rows.length) return { ...E, kind: 'tomt', n: 'Tomt', e: '🌱', def: undefined, pr: lotPr, lotPr };
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [t, x, y, r] of rows) { const O = OBJ[t], [ow, od] = r & 1 ? [O.d, O.w] : [O.w, O.d]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + ow); y1 = Math.max(y1, y + od); }
  const w = x1 - x0, d = y1 - y0;
  if (w > lw - 2 || d > ld - 3) return { big: `Det du ställt ut tar ${w}×${d} rutor men får vara högst ${lw - 2}×${ld - 3} på den här tomten.` };
  const yard = rows.map(([t, x, y, ...rest]) => [t, x - x0, y - y0, ...rest]);
  return { ...E, kind: 'mall', n: E.kind === 'mall' ? E.n : 'Egen trädgård', e: '🌳', def: { w, d, walls: false, lotX: x0, lotY: y0, yard }, pr: lotPr + yard.reduce((a, [t]) => a + (OBJ[t].pr || 0), 0), lotPr };
}
function etEnd(keep) {
  const S = ET.on; if (!S) return;
  if (UI.build.orig) { toast('Betala eller ångra väggbygget först.', '🧱'); return; }
  if (UI.buy && UI.buy.move) dropMove();
  setViewLv(0, true); withLv(0, () => { });
  let N = null;
  if (keep) { N = etEntry(); if (N.big) { toast(N.big, '📏'); return; } }
  G.lot = S.lot; G.objs = S.objs; G.nid = Math.max(G.nid, S.nid); LV0 = null; G.speed = S.speed;
  if (!keep) { G.money = S.money; G.inv = S.inv; }
  for (const [s, v] of S.vis) s.vis = v;
  [UNDO.st, UNDO.re] = S.undo; if (typeof undoBar === 'function') undoBar();
  ET.on = null; $('#etbar') && $('#etbar').remove();
  worldDirty = true; rebuildWorld();
  setMode('live'); hud();
  if (keep) {
    const C = city(); C.own[S.slot] = N; if (N.kind === 'tomt') delete N.def;
    ownChanged();
    const L = HOME_SLOTS[S.slot], [px, py] = iso((L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2); R.camT = { x: px, y: py };
    sfx('pop'); toast(N.kind === 'tomt' ? 'Tomten är tom igen.' : `${N.n} är sparat. Du ser det i stan.`, '🏗️');
  } else { R.cam = { ...R.cam, ...S.cam }; R.camT = null; toast('Bygget avbröts. Allt är som innan.', '↩️'); }
  try { save(); } catch (e) { }
}
function etBar() {
  $('#etbar') && $('#etbar').remove();
  const E = ownAll()[ET.on.slot];
  document.body.insertAdjacentHTML('beforeend', `<div id="etbar" class="glass" style="position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:60;display:flex;gap:8px;align-items:center;padding:6px 10px;border-radius:14px;font-size:13px">
    <span>🏗️ Du bygger på <b>${esc(E.kind === 'tomt' ? 'er tomt' : E.n)}</b></span><button id="et-no" class="btn">✖ Avbryt</button><button id="et-ok" class="btn pri">✔️ Klar</button></div>`);
  $('#et-ok').onclick = () => etEnd(true);
  $('#et-no').onclick = () => etEnd(false);
}
// Leva-läget betyder att man är klar; tiden står still under bygget
{ const _sm = setMode; setMode = function (m) {
  if (ET.on && (m === 'live' || (UI.mode === m && m !== 'live'))) { etEnd(true); return; }
  return _sm.apply(this, arguments);
}; }
{ const _ss = setSpeed; setSpeed = function (n) { if (ET.on && n > 0) { toast('Tiden står still medan du bygger. Tryck ✔️ Klar först.', '🏗️'); return; } return _ss.apply(this, arguments); }; }
{ const _gg = gardenGround; gardenGround = function () { if (ET.on) return; return _gg.apply(this, arguments); }; }
// sparning mitt i: spara hemmet och pengarna som de var innan bygget
{ const _pk = packState; packState = function () {
  const S = ET.on, a = arguments, t = this; if (!S) return _pk.apply(t, a);
  return withLv(0, () => {
    const cur = [G.lot, G.objs, G.money, G.inv, G.speed]; G.lot = S.lot; G.objs = S.objs; G.money = S.money; G.inv = S.inv; G.speed = S.speed;
    const vis = hh().map(s => [s, s.vis]); for (const [s, v] of S.vis) s.vis = v;
    try { return _pk.apply(t, a); } finally { [G.lot, G.objs, G.money, G.inv, G.speed] = cur; for (const [s, v] of vis) s.vis = v; }
  });
}; }
// menyerna: egna hus, mallar och tomma tomter
{ const _pm = placeMenu; placeMenu = function (id, sx, sy) {
  const P = PLACES[id]; if (!P || P.own == null) return _pm.apply(this, arguments);
  const _sh = showMenu; showMenu = function (x, y, title, items) { items.splice(Math.min(2, items.length), 0, { n: 'Bygg och inred här…', e: '🛠️', fn: () => etStart(P.own) }); return _sh.call(this, x, y, title, items); };
  try { return _pm.apply(this, arguments); } finally { showMenu = _sh; }
}; }
{ const _lm = lotMenu; lotMenu = function (i) {
  const E = ownAll()[i]; if (!E || E.kind !== 'tomt') return _lm.apply(this, arguments);
  const _sh = showMenu; showMenu = function (x, y, title, items) { items.splice(2, 0, { n: 'Bygg och inred själv…', e: '🛠️', fn: () => etStart(i) }); return _sh.call(this, x, y, title, items); };
  try { return _lm.apply(this, arguments); } finally { showMenu = _sh; }
}; }
// Mäklaren: knappen "Bygg och inred" på varje ägd tomt och hus
{ const _oc = mkOwnCard; mkOwnCard = function (i, E) {
  const h = _oc.apply(this, arguments); if (i === 'hem' || !E || !['hus', 'mall', 'tomt'].includes(E.kind)) return h;
  return h.replace('<div class="bo-acts">', `<div class="bo-acts"><button data-o="inred" data-i="${i}">🛠️ Bygg och inred</button>`);
}; }
{ const _oa = mkOwnAct; mkOwnAct = function (k, i) {
  if (k !== 'inred') return _oa.apply(this, arguments);
  closeModal(); if (typeof telClose === 'function' && typeof TEL !== 'undefined' && TEL.open) telClose(); etStart(+i);
}; }
