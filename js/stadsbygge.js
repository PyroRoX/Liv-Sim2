/* Liv_Sim 2 – bygga i stan: köp en tom tomt (med TILL SALU-skylten) och bygg ett hus eller ställ ut
   en mall där. Bygget blir en byggnad i byggsystemet (byggnader.js) och en plats som familjen kan gå till.
   Sparas i G.city.own = { [tomtnummer]: { n, e, kind, def, pr, day } }. */
'use strict';

const OWN_LOT_PRICE = 3000;
const ownAll = () => (G && G.city && G.city.own) || {};
const ownId = slot => 'eget:' + slot;

// ---- vrid en layout ett halvt varv (för tomterna där gatan är på norra sidan) -----------------------------
function bldRot180(def) {
  const w = def.w, d = def.d, D = JSON.parse(JSON.stringify(def)), flip = { n: 's', s: 'n', e: 'w', w: 'e' };
  const obj = ([t, u, v, r = 0, c, ex]) => { const O = OBJ[t], [ow, od] = r & 1 ? [O.d, O.w] : [O.w, O.d]; return [t, w - u - ow, d - v - od, (r + 2) & 3, c, ex]; };
  D.rooms = (D.rooms || []).map(r => ({ ...r, u0: w - r.u1, u1: w - r.u0, v0: d - r.v1, v1: d - r.v0 }));
  D.parts = (D.parts || []).map(p => { const L = p.ax === 'x' ? w : d; return { ...p, c: (p.ax === 'x' ? d : w) - p.c, a0: L - p.a1, a1: L - p.a0, doors: (p.doors || []).map(([b0, b1]) => [L - b1, L - b0]) }; });
  const side = q => ({ ...q, side: flip[q.side], at: (q.side === 'n' || q.side === 's' ? w : d) - q.at, ...(q.c != null ? { c: (q.side === 'n' || q.side === 's' ? d : w) - q.c } : {}) });
  if (D.cuts) D.cuts = D.cuts.map(([u0, v0, u1, v1]) => [w - u1, d - v1, w - u0, d - v0]);
  D.doors = (D.doors || []).map(side); if (D.wins) D.wins = D.wins.map(side); if (D.noWin) D.noWin = D.noWin.map(k => flip[k]);
  D.objs = (D.objs || []).filter(a => OBJ[a[0]]).map(obj); D.yard = (D.yard || []).filter(a => OBJ[a[0]]).map(obj);
  D.ground = (D.ground || []).map(([u0, v0, u1, v1, k]) => [w - u1, d - v1, w - u0, d - v0, k]);
  return D;
}

// ---- vad som går att bygga ---------------------------------------------------------------------------------
function ownChoices(lotPr = OWN_LOT_PRICE) {
  const out = [];
  for (const [k, H] of Object.entries(HEM_LAYOUTS)) out.push({ k: 'lay:' + k, n: H.n, e: H.e, kind: 'hus', def: H.def, d: H.d });
  for (const h of husAll()) out.push({ k: 'hus:' + h.id, n: h.n, e: '💾', kind: 'hus', def: h.def, d: 'Ett hus du har sparat.' });
  for (const T of tplAll()) out.push({ k: 'mall:' + T.id, n: T.n, e: '📐', kind: 'mall', def: { w: T.w, d: T.d, walls: false, yard: T.items.map(it => [it.t, it.dx, it.dy, it.r, it.c, it.ex]) }, d: `En mall med ${T.items.length} saker, som en liten park eller gård.` });
  for (const c of out) c.pr = lotPr + (c.kind === 'hus' ? husPrice(c.def) : c.def.yard.reduce((a, [t]) => a + (OBJ[t].pr || 0), 0));
  return out;
}
const lotSize = L => [L.x1 - L.x0, L.y1 - L.y0];
const ownFits = (c, L) => { const [lw, ld] = lotSize(L); return c.def.w <= lw - 2 && c.def.d <= ld - 3; };
const ownFitsSide = (c, L, sd) => !sd || c.def.w + sd.w + 3 <= lotSize(L)[0];

// ---- byggnaden på tomten -------------------------------------------------------------------------------
// side = uthuset (garage, förråd …) vid tomtens högra kant; då flyttas huvudbygget åt vänster
function ownBld(slot, E, side) {
  const L = HOME_SLOTS[slot]; if (!L) return null;
  const src = side ? E.side && E.side.def : (E.kind !== 'tomt' && E.def); if (!src) return null;
  const def = L.face < 0 ? bldRot180(src) : JSON.parse(JSON.stringify(src)), [lw, ld] = lotSize(L), sw = E.side && E.side.def ? E.side.def.w : 0;
  const x = side ? L.x1 - 1 - def.w : sw ? L.x0 + 1 : L.x0 + Math.floor((lw - def.w) / 2), y = L.face > 0 ? L.y1 - 3 - def.d : L.y0 + 3;
  delete def.lotX; delete def.lotY;
  const B = bldMake({ ...def, id: ownId(slot) + (side ? ':u' : ''), ref: { k: 'place', id: ownId(slot) }, x, y, seed: 60 + slot + (side ? 7 : 0), roof: def.roof || ['gable', ['#8a4a3b', '#4a4f7a', '#2f8f83', '#b5734a'][slot % 4]], ext: def.ext || '#f4e1c1', lit: () => true });
  // gång av plattor från dörren ut till tomtens framkant (trottoaren); dörrar på sidan får en gång runt hörnet
  const D = (B.doors || []).find(q => q.side === (L.face > 0 ? 's' : 'n')) || (B.doors || [])[0];
  if (D) {
    const fy = (L.face > 0 ? L.y1 : L.y0) - y, a = D.at, span = (v0, v1) => [Math.min(v0, v1), Math.max(v0, v1)];
    if (D.side === 's' || D.side === 'n') { const [v0, v1] = span(D.side === 's' ? B.d : 0, fy); B.ground.push([a - .5, v0, a + .5, v1, 'plattor']); }
    else { const u0 = D.side === 'e' ? B.w : -1.5, [v0, v1] = span(a, fy); B.ground.push([u0, a - .5, u0 + 1.5, a + .5, 'plattor'], [u0 + (D.side === 'e' ? .5 : 0), v0 - .5, u0 + (D.side === 'e' ? 1.5 : 1), v1 + .5, 'plattor']); }
  }
  return B;
}
// platserna i PLACES följer det som är byggt
function ownSync() {
  const own = ownAll();
  for (const k of Object.keys(PLACES)) if (k.startsWith('eget:') && !own[k.slice(5)]) delete PLACES[k];
  for (const [slot, E] of Object.entries(own)) {
    const B = ownBld(+slot, E) || ownBld(+slot, E, true); if (!B) continue;
    PLACES[ownId(slot)] = { n: E.side && E.kind === 'tomt' ? E.side.n : E.n, e: E.e, open: [0, 24], x: B.x, y: B.y, w: B.w, d: B.d, own: +slot, desc: E.kind === 'mall' ? 'Byggt av familjen. Strosa runt och njut.' : 'Ett hus som familjen har byggt. Gå hit och koppla av.' };
  }
}
{ const _ba = bldAll; bldAll = function () {
  if (bldAll.g !== G.city) { bldAll.g = G.city; BLD.list = null; }        // nytt eller laddat spel
  const v0 = BLD.ver, L = _ba.apply(this, arguments); if (BLD.ver === v0) return L;
  ownSync();
  for (const [slot, E] of Object.entries(ownAll())) for (const side of [false, true]) { try { const B = ownBld(+slot, E, side); if (!B) continue; B.o1 = bldObjs(B); B.o2 = bldObjs(B, B.objs2); B.oy = bldYard(B); L.push(B); } catch (e) { console.warn('ownBld', slot, e); } }
  return L;
}; }
const ownChanged = () => { stadDirty(); BLD.list = null; ownSync(); if (typeof cityFresh === 'function') cityFresh(); };

// ---- köpa, bygga och riva --------------------------------------------------------------------------------
const ownTomt = slot => { const E = ownAll()[slot]; return E && E.kind === 'tomt' ? E : null; };
function ownBuild(slot, c) {
  const C = city(), T = ownTomt(slot); if (!HOME_SLOTS[slot] || (!T && slotLocked(slot)) || households().some(h => h.slot === slot)) { toast('Tomten är inte ledig längre.', '🚫'); return; }
  if (!spend(c.pr)) return;
  C.own = C.own || {}; C.own[slot] = { n: c.n, e: c.kind === 'mall' ? '🌳' : '🏡', kind: c.kind, def: JSON.parse(JSON.stringify(c.def)), pr: c.pr + (T ? T.pr : 0), lotPr: T ? T.lotPr || T.pr : OWN_LOT_PRICE, day: dayOf(), cond: 100, side: T ? T.side : undefined };
  ownChanged(); closeModal(); sfx('pop'); toast(`${c.n} är byggt! Du hittar det i stan.`, '🏗️'); logEv(`Familjen byggde ${c.n} i stan.`);
  const L = HOME_SLOTS[slot], [px, py] = iso((L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2); R.camT = { x: px, y: py };
}
function ownDemolish(slot) {
  const C = city(), E = C.own && C.own[slot]; if (!E) return;
  if (hh().some(s => s.awayKind === 'stad' && s.trip && s.trip.p === ownId(slot))) { toast('Någon i familjen är där just nu.', '🚫'); return; }
  const lotPr = E.lotPr || OWN_LOT_PRICE, back = Math.max(0, Math.round((E.pr - lotPr) * .4));
  if (E.kind === 'tomt') { if (!E.side) return; back && earn(back); E.side = null; ownChanged(); hideMenu(); toast('Uthuset är rivet.', '🧱'); return; }
  C.own[slot] = { kind: 'tomt', n: 'Tomt', e: '🌱', pr: lotPr, lotPr, day: E.day, side: E.side }; if (back) earn(back);
  ownChanged(); hideMenu(); toast(`${E.n} är rivet. Tomten är fortfarande er.${back ? ` Du fick tillbaka ${back} kr.` : ''}`, '🧱');
}
function ownModal(slot) {
  const L = HOME_SLOTS[slot], [lw, ld] = lotSize(L), T = ownTomt(slot), all = ownChoices(T ? 0 : OWN_LOT_PRICE).filter(c => !T || !T.side || ownFitsSide(c, L, T.side.def));
  const row = c => { const fit = ownFits(c, L), why = !fit ? `För stort (${c.def.w}×${c.def.d}) för tomten` : G.money + (typeof lanBuildRoom === 'function' ? lanBuildRoom(slot, c.pr) : 0) < c.pr ? 'Inte tillräckligt med pengar' : ''; return `<button class="cplace ${why ? 'dis' : ''}" data-k="${esc(c.k)}" ${why ? 'disabled' : ''}><span>${c.e}</span><b>${esc(c.n)}</b><small>${esc(why || c.d || '')}</small><small><b>${c.pr.toLocaleString('sv')} kr</b> · ${c.def.w}×${c.def.d}</small></button>`; };
  const hus = all.filter(c => c.kind === 'hus'), mall = all.filter(c => c.kind === 'mall');
  modal(`<h2>🏗️ Bygg på tomten</h2><p class="sub">Tomten är ${lw}×${ld} rutor${T ? ' och är er' : ` och kostar ${OWN_LOT_PRICE.toLocaleString('sv')} kr`}. Välj vad som ska byggas. Det blir en plats i stan som familjen kan gå till.</p>
    <h4>Hus</h4><div class="cplaces">${hus.map(row).join('')}</div>
    <h4>Mallar</h4>${mall.length ? `<div class="cplaces">${mall.map(row).join('')}</div>` : '<p class="sub">Spara ett område som mall i Köpa-läget (📐) så kan du ställa ut det här.</p>'}
    <p class="sub">Egna hus sparar du med <b>🏠 Spara hela huset</b> i Köpa-läget.</p><div class="row end"><button id="ok">Avbryt</button></div>`);
  $('#ok').onclick = closeModal;
  $$('#mbox [data-k]').forEach(b => b.onclick = () => { const c = all.find(x => x.k === b.dataset.k); if (c) ownBuild(slot, c); });
}
// ledig tomt under en punkt i stan
function ownFreeAt(x, y) {
  const used = new Set(households().map(h => h.slot));
  return HOME_SLOTS.findIndex((L, i) => !used.has(i) && !slotLocked(i) && x >= L.x0 && x < L.x1 && y >= L.y0 && y < L.y1);
}

// tryck på en ledig tomt i Leva-läget: bygg där
{ const _tap = tapAt; tapAt = function (sx, sy, pt) {
  if (G && UI.mode === 'live' && !(typeof FPV !== 'undefined' && FPV.on)) {
    const h = hitTest(sx, sy);
    if (!h || h.k === 'deco') {
      const [wx, wy] = screenToWorld(sx, sy);
      if (typeof lotMenu === 'function') { const i = HOME_SLOTS.findIndex(L => wx >= L.x0 && wx < L.x1 && wy >= L.y0 && wy < L.y1); if (i >= 0 && lotMenu(i, sx, sy)) return; }
      const slot = ownFreeAt(wx, wy);
      if (slot >= 0) { showMenu(sx, sy, '🪧 Tomt till salu', [{ n: `${lotSize(HOME_SLOTS[slot]).join('×')} rutor · ${OWN_LOT_PRICE.toLocaleString('sv')} kr`, e: '📏', dis: true, fn: () => { } }, { n: 'Bygg här…', e: '🏗️', fn: () => ownModal(slot) }]); return; }
    }
  }
  return _tap.apply(this, arguments);
}; }
// "Riv" i platsens meny för det man byggt själv
{ const _pm = placeMenu; placeMenu = function (id, sx, sy) {
  const P = PLACES[id]; if (!P || P.own == null) return _pm.apply(this, arguments);
  const _sm = showMenu; showMenu = function (x, y, title, items) { items.push({ n: 'Riv bygget (du får tillbaka 40 %)', e: '🧱', fn: () => ownDemolish(P.own) }); return _sm.call(this, x, y, title, items); };
  try { return _pm.apply(this, arguments); } finally { showMenu = _sm; }
}; }

// ---- vad man gör i sina egna byggen ----------------------------------------------------------------------
const ownHas = (s, types) => { const B = s.trip && inneB(s.trip.p); return !!B && inneObjs(B).some(o => types.includes(o.t)); };
const OWN_TV = ['tv', 'tv2', 'tv3'], OWN_STOVE = ['spis', 'spis2', 'spis3'], OWN_WC = ['toa', 'toa2'];
Object.assign(CACTS, {
  eget_tv: { n: 'Titta på tv', e: '📺', dur: 50, at: ['eget'], eff: { noje: .8, komfort: .3 }, anim: 'use', sit: 1, ok: s => ownHas(s, OWN_TV) },
  eget_laga: { n: 'Laga mat', e: '🍳', dur: 40, cost: 40, at: ['eget'], eff: { hunger: 2.4, noje: .2 }, anim: 'use', skill: ['matlagning', .4], ok: s => ownHas(s, OWN_STOVE) },
  eget_toa: { n: 'Gå på toa', e: '🚽', dur: 6, at: ['eget'], eff: { blasa: 14 }, anim: 'use', ok: s => ownHas(s, OWN_WC) },
  eget_bjuda: { n: 'Bjuda grannarna på fika', e: '🍰', dur: 45, cost: 60, at: ['eget'], eff: { socialt: 1, noje: .5, hunger: .6 }, anim: 'talk', sit: 1, meet: .5 },
  eget_strosa: { n: 'Strosa runt', e: '🚶', dur: 30, at: ['eget'], eff: { noje: .5, komfort: .2 }, anim: 'walk' }
});
CACTS.vila.at.push('eget');
Object.assign(INNE_ACT, { eget_tv: [...OWN_TV, 'soffa', 'soffa2', 'soffa3'], eget_laga: OWN_STOVE, eget_toa: OWN_WC, eget_bjuda: ['matbord', 'matbord2', 'stol', 'soffa', 'cafebord', 'bank_ute'] });
// egna byggen är privata: folk kommer bara när man bjuder in
{ const _pf = peopleFor; peopleFor = function (p, s) {
  if (!p || !p.startsWith('eget:')) return _pf.apply(this, arguments);
  return s && s.trip && s.trip.act === 'eget_bjuda' ? _pf.apply(this, arguments).slice(0, 4) : [];
}; }
{ const _sa = startAct; startAct = function (s, id) {
  const r = _sa.apply(this, arguments);
  if (s && s.trip && s.trip.p && s.trip.p.startsWith('eget:') && (id === 'eget_bjuda' || (String(id).indexOf('soc:') !== 0 && (s.trip.ppl || []).length))) { try { refreshPeople(s, true); } catch (e) { tyst(e); } }
  return r;
}; }
// stadsrutan: visa var de lediga tomterna finns
{ const _cm = cityModal; cityModal = function () {
  _cm.apply(this, arguments);
  const row = $('#mbox .row.end'); if (!row || $('#c-own')) return;
  row.insertAdjacentHTML('afterbegin', '<button id="c-own">🏗️ Bygga i stan</button>');
  $('#c-own').onclick = () => {
    const used = new Set(households().map(h => h.slot)), i = HOME_SLOTS.findIndex((L, k) => !used.has(k) && !slotLocked(k));
    closeModal(); if (i < 0) { toast('Det finns inga lediga tomter just nu.', '🪧'); return; }
    const L = HOME_SLOTS[i], [px, py] = iso((L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2); R.camT = { x: px, y: py }; R.cam.z = Math.min(R.cam.z, .55);
    toast('Tryck på en tomt med TILL SALU-skylt för att bygga där.', '🪧');
  };
}; }
