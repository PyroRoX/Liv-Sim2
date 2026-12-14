/* Liv_Sim 2 – att hyra på Granvägen 4: billigast i stan, låga krav och en väg tillbaka efter en avhysning.
   - Hyran är en vanlig räkning (Boendeavgiften blir "Hyra" från hyresvärden) och el och vatten ingår.
   - Låg eller ingen deposition, och kontrakt även med betalningsanmärkning eller låg inkomst.
   - Avhyst av Kronofogden: familjen får en ledig lägenhet här. Är alla upptagna står familjen i kö
     och bor tillfälligt på härbärget eller hos en vän tills en lägenhet blir ledig.
   - Lediga lägenheter syns i Mäklaren under fliken Hyra, med planlösning, våning, hyra, Visa och Hyr.
   Sparas i G.gv: { occ: { id: { n, typ } | '' }, apt, since, dep, tmp, friend, queue, offer, ev }. */
'use strict';

// ---- inställningar (kronor per vecka: räkningarna i spelet kommer varje vecka) -----------------------------
const GV_HYRA = {
  bas: 290,            // en etta på våning 1, inklusive el och vatten
  vaning: 20,          // lite dyrare för varje våning upp
  balkong: 30,         // lägenheter med balkong
  dep: 1,              // deposition i antal veckohyror (0 = ingen deposition)
  harbarge: 120,       // avgiften på härbärget medan familjen står i kö
  van: 80,             // matpengar till vännen man bor hos
  from: 'Granvägens Fastigheter AB',
  harbN: 'Härbärget Ljusglimten'
};
const GV_NYA = ['Berg', 'Holm', 'Jansson', 'Mohammed', 'Wikström', 'Sundberg', 'Nilsson', 'Kaya', 'Forsberg', 'Åberg', 'Lindgren', 'Yilmaz', 'Strand', 'Hedlund', 'Ahmadi', 'Björk'];

function gvS() {
  if (!G.gv) G.gv = { occ: Object.fromEntries(GV.apts.map(A => [A.id, GV_NAMES[A.id] ? { n: GV_NAMES[A.id], typ: GV_TYP[A.id] || null } : ''])), apt: null, dep: 0, tmp: null, queue: null, offer: null };
  return G.gv;
}
const gvOn = () => !!(G && G.gv && (G.gv.apt || G.gv.tmp));
const gvMine = () => G && G.gv && G.gv.apt ? gvApt(G.gv.apt) : null;
const gvBaseRent = A => Math.round(GV_HYRA.bas + GV_HYRA.vaning * (A.fl - 1) + (A.bal ? GV_HYRA.balkong : 0));
// hyran som ägaren har satt (Mina fastigheter), annars grundhyran
const gvRentOf = A => { const R = G && G.gv && G.gv.rent; return R && R[A.id] != null ? R[A.id] : gvBaseRent(A); };
const gvTmpRent = () => G.gv.tmp === 'van' ? GV_HYRA.van : GV_HYRA.harbarge;
const gvVacant = () => GV.apts.filter(A => !gvS().occ[A.id] && gvS().apt !== A.id);
const gvFloorN = A => ['bottenvåningen', 'våning 2', 'våning 3'][A.fl - 1];
// depositionen: ingen efter en avhysning, när man står i kö eller har en betalningsanmärkning
function gvDep(A) {
  const S = gvS(); if (S.tmp || S.queue || rakAnmOn()) return 0;
  return Math.round(gvRentOf(A) * GV_HYRA.dep / 10) * 10;
}
// namnen på dörrarna och i trapphuset: hyresgästerna, och familjen själv i sin lägenhet
function gvSync() {
  if (!G) return; const S = gvS();
  for (const A of GV.apts) { const o = S.occ[A.id]; A.me = S.apt === A.id; A.name = A.me ? G.name : o ? o.n : ''; A.typ = !A.me && o ? o.typ : null; A.res = S.offer === A.id; }
  gvSync.g = G;
}
function gvDirty() { gvSync(); BLD.list = null; if (typeof cityC !== 'undefined') cityC.prims = null; }
{ const _gl = gvLayout; gvLayout = function () { if (gvSync.g !== G) gvSync(); return _gl.apply(this, arguments); }; }

// en vän att bo hos (den första vuxna vännen till någon i familjen)
function gvFriend() {
  const fam = new Set(hh().map(s => s.id));
  let best = null, bf = 34;
  for (const a of hh().filter(isAdult)) for (const s of (G.npcs || []).concat(G.sims)) {
    if (fam.has(s.id) || !isAdult(s) || s.dead) continue;
    const r = G.rels[relKey(a.id, s.id)]; if (r && r.f > bf) { best = s; bf = r.f; }
  }
  return best;
}

// ---- hyran som räkning: Boendeavgiften blir Hyra från hyresvärden, och elen ingår ------------------------------
{
  const H = RAK.types.hyra, base = { n: H.n, from: H.from, d: H.d, amt: H.amt };
  Object.defineProperties(H, {
    n: { get: () => !gvOn() ? base.n : G.gv.tmp ? (G.gv.tmp === 'van' ? 'Matpengar' : 'Härbärge') : 'Hyra', configurable: true },
    from: { get: () => !gvOn() ? base.from : G.gv.tmp === 'van' ? (G.gv.friend || 'Vännen') : G.gv.tmp ? GV_HYRA.harbN : GV_HYRA.from, configurable: true },
    d: { get: () => !gvOn() ? base.d : G.gv.tmp ? 'Avgiften för det tillfälliga boendet medan ni står i kö.' : 'Hyran för lägenheten på Granvägen 4. El och vatten ingår.', configurable: true },
    amt: { get: () => c => !gvOn() ? base.amt(c) : G.gv.tmp ? gvTmpRent() : gvRentOf(gvMine()), configurable: true }
  });
  const El = RAK.types.el, w0 = El.when;
  El.when = c => !gvOn() && (!w0 || w0(c));
}

// ---- hyresrätten är inte familjens egen: inget husvärde att sälja eller belåna --------------------------------
{
  const _hv = houseValue; houseValue = function () { return gvOn() ? 0 : _hv.apply(this, arguments); };
  const _lv = lotValue; lotValue = function () { return gvOn() ? G.objs.reduce((a, o) => a + (OBJ[o.t].pr || 0), 0) : _lv.apply(this, arguments); };
  const _hm = homeVal; homeVal = function () { return gvOn() ? 0 : _hm.apply(this, arguments); };
  const _hd = homeDefNow; homeDefNow = function () { return gvOn() ? null : _hd.apply(this, arguments); };
}

// ---- lägenheten och det tillfälliga boendet på familjens tomt ---------------------------------------------------
function gvTmpDef() {
  const D = bldEtta({ floor: { rum: '#b9b2a6', kok: '#c4c0b8', hall: '#b9b2a6', toa: '#d8d8d4' }, paint: { rum: '#e2e0da', kok: '#e2e0da', hall: '#d8d8d4', toa: '#d8d8d4' } });
  if (gvTmpK === 'harbarge') D.objs = D.objs.filter(([t]) => !['tv_liten', 'golvlampa', 'gardin'].includes(t)).concat([['sang90', 2, 5, 0, 2]]);
  return D;
}
let gvPend = null, gvTmpK = null;
const GV_HOMES = {
  gv: () => ({ n: `Lägenhet ${gvApt(gvPend).lnr}`, e: '🏢', pr: 0, d: '', def: gvAptDef(gvApt(gvPend)) }),
  gvtmp: () => ({ n: gvTmpK === 'van' ? 'Vännens soffa' : 'Härbärget', e: gvTmpK === 'van' ? '🛋️' : '🛏️', pr: 0, d: '', def: gvTmpDef() })
};
// flytta in: samma flytt som annars (möblerna i förrådet eller sålda), pengarna räknas här
function gvMove(k, keep) {
  const H = GV_HOMES[k](), m0 = G.money;
  HOMES[k] = H; HOME_BUILD[k] = () => lotFromBld(H.def);
  gvMove.on = 1;
  try { moveHouse(k, keep); } finally { delete HOMES[k]; delete HOME_BUILD[k]; G.money = m0; gvMove.on = 0; }
}
// flytta ut (till ett eget hus): lägenheten blir ledig och depositionen kommer tillbaka. Ett framsteg!
function gvLeave(evicted) {
  const S = gvS(), A = gvMine(), dep = S.dep || 0, tmp = S.tmp;
  if (A) S.occ[A.id] = '';
  Object.assign(S, { apt: null, dep: 0, tmp: null, friend: null, queue: null, offer: null, ev: 0 });
  gvDirty();
  if (evicted) return;
  if (dep > 0) queueMicrotask(() => { earn(dep); toast(`Depositionen på ${kr(dep)} kom tillbaka från ${GV_HYRA.from}.`, '🔑'); });
  for (const s of hh()) { s.moodlets = s.moodlets.filter(m => (m.id || m.k) !== 'gv_tillf'); addMood(s, 'gv_egen'); }
  logEv(A ? `Familjen flyttade från lägenhet ${A.lnr} på Granvägen 4 till ett eget hem.` : `Familjen lämnade ${tmp === 'van' ? 'vännens soffa' : 'härbärget'} och fick ett eget hem.`);
  if (typeof chron === 'function') chron('🔑', A ? 'Familjen flyttade från hyresrätten på Granvägen till ett eget hem.' : 'Familjen fick ett eget hem igen.', 10);
}
{
  const _mh = moveHouse;
  moveHouse = function (k) {
    const was = !gvMove.on && G && G.gv && (G.gv.apt || G.gv.tmp);
    const r = _mh.apply(this, arguments);
    if (was) gvLeave(false);
    return r;
  };
}
// stänger en annons på hemmet, betalar bolånen med försäljningen och ger resten till familjen
function gvSellHome() {
  if (gvOn()) return 0;
  const A = typeof boAdOn === 'function' && boAdOn('hem'); if (A) { A.st = 'klar'; A.done = G.t; A.win = null; }
  let left = typeof homeVal === 'function' ? homeVal() + furnValue(true) : houseValue() + furnValue(true);
  if (typeof lanOn === 'function') for (const l of lanOn({ slot: 'hem' })) { const p = Math.min(left, l.left); l.left -= p; left -= p; if (l.left <= 0) lan().loans = lan().loans.filter(x => x !== l); else l.obj = null; }
  return left;
}
function gvHomeSale() {
  if (gvOn()) return { val: 0, loan: 0 };
  const val = (typeof homeVal === 'function' ? homeVal() : houseValue()) + furnValue(true);
  const loan = typeof lanOn === 'function' ? lanOn({ slot: 'hem' }).reduce((a, l) => a + l.left, 0) : 0;
  return { val, loan, net: Math.max(0, val - loan) };
}
// skriv kontrakt och flytta in
function gvRent(id, keep) {
  const S = gvS(), A = gvApt(id);
  if (!A || S.occ[A.id] || S.apt === id) { toast('Lägenheten är inte ledig längre.', '🚫'); return false; }
  if (S.apt) { toast('Ni bor redan på Granvägen 4.', '🏢'); return false; }
  if (S.offer && S.offer !== id && !S.queue) S.offer = null;
  if (hh().some(s => s.state === 'away')) { toast('Vänta tills alla i familjen är hemma innan ni flyttar.', '🚚'); return false; }
  const dep = gvDep(A), fv = keep ? 0 : furnValue(), sale = gvHomeSale();
  if (G.money + (sale.net || 0) + fv < dep) { toast(`Ni behöver ${kr(dep)} till depositionen.`, '💸'); return false; }
  const got = gvSellHome(), m0 = G.money;
  gvPend = id; gvMove('gv', keep); gvPend = null;
  G.money = m0 + got + fv - dep;
  Object.assign(S, { apt: id, since: dayOf(), dep, tmp: null, friend: null, queue: null, offer: null });
  gvDirty();
  rakLetter({ id: 0, from: GV_HYRA.from }, 'gvKontrakt', { lnr: A.lnr, ent: A.ent, fl: gvFloorN(A), rent: gvRentOf(A), dep, from: GV_HYRA.from });
  logEv(`Familjen ${G.name} skrev kontrakt på lägenhet ${A.lnr} på Granvägen 4.`);
  if (typeof news === 'function') news('🏢', `Familjen ${G.name} har flyttat in på Granvägen 4.`);
  if (typeof boDirty === 'function') boDirty();
  return true;
}

// ---- avhysning: en lägenhet här, eller kö och tillfälligt boende ------------------------------------------------
{
  const _en = evictNow;
  evictNow = function () {
    const R = rak(); if (!R.ev) return _en.apply(this, arguments);
    const S = gvS(), rent0 = gvOn(), fromGv = !!S.apt, free = fromGv ? null : (gvVacant().find(A => A.id === S.offer) || gvVacant()[0]);
    const E = RAK.evict, h0 = E.home, F = free ? null : gvFriend(), old = S.apt;
    if (free) gvPend = free.id; else gvTmpK = F ? 'van' : 'harbarge';
    const k = free ? 'gv' : 'gvtmp', H = GV_HOMES[k]();
    E.home = k; HOMES[k] = H; HOME_BUILD[k] = () => lotFromBld(H.def); gvMove.on = 1;
    let r;
    try { r = _en.apply(this, arguments); } finally { E.home = h0; delete HOMES[k]; delete HOME_BUILD[k]; gvMove.on = 0; gvPend = null; }
    if (!free) Object.assign(S, { tmp: gvTmpK, friend: F ? (F.sur ? F.name + ' ' + F.sur : F.name) : null }); gvTmpK = null;
    if (old) { S.occ[old] = ''; Object.assign(S, { apt: null, dep: 0, ev: 0 }); }   // hyresvärden behåller depositionen
    if (free) {
      Object.assign(S, { apt: free.id, since: dayOf(), dep: 0, queue: null, offer: null, ev: 1 });
      rakLetter({ id: 0, from: GV_HYRA.from }, 'gvErbjud', { lnr: free.lnr, ent: free.ent, fl: gvFloorN(free), rent: gvRentOf(free), from: GV_HYRA.from });
      r = String(r).replace('Familjen bor nu i en liten stuga', `Familjen fick en lägenhet på Granvägen 4 (lgh ${free.lnr}, ${gvFloorN(free)})`);
    } else {
      S.queue = { since: dayOf() };
      rakLetter({ id: 0, from: GV_HYRA.from }, 'gvKo', { where: S.tmp === 'van' ? `hos ${S.friend}` : `på ${GV_HYRA.harbN}`, from: GV_HYRA.from });
      r = String(r).replace('Familjen bor nu i en liten stuga', `Alla lägenheter på Granvägen 4 är upptagna. Familjen står i kö och bor tillfälligt ${S.tmp === 'van' ? `hos ${S.friend}` : `på ${GV_HYRA.harbN}`}`);
    }
    if (rent0) r = String(r).replace(/^Bostaden såldes för 0 kr\. 0 kr gick till skulderna\. /, '');
    gvDirty();
    return r;
  };
}

// ---- varje morgon: grannar flyttar, och den som står i kö får en lägenhet när en blir ledig ------------------------
function gvDay() {
  const S = gvS(), d = dayOf(), Rn = k => hash(d * 7 + k, 4242);
  let ch = 0;
  // en gång i veckan: ibland flyttar en granne ut, ibland flyttar någon in i en ledig lägenhet
  if (weekday() === 1) {
    const tenants = GV.apts.filter(A => S.occ[A.id]), vac = gvVacant().filter(A => A.id !== S.offer);
    if (vac.length < 3 && tenants.length && Rn(1) < .3) { const A = tenants[Math.floor(Rn(2) * tenants.length)]; logEv(`${S.occ[A.id].n} flyttade från Granvägen 4.`); S.occ[A.id] = ''; ch = 1; }
    else if (!S.queue && !S.own && vac.length > 1 && Rn(3) < .5) {   // äger familjen huset väljer de själva hyresgäster
      const A = vac[Math.floor(Rn(4) * vac.length)], used = new Set(Object.values(S.occ).filter(Boolean).map(o => o.n).concat(G.name));
      const n = GV_NYA.filter(x => !used.has(x)); if (n.length) { S.occ[A.id] = { n: n[Math.floor(Rn(5) * n.length)], typ: Object.keys(GV_INREDNING)[Math.floor(Rn(6) * 8)] }; ch = 1; }
    }
  }
  // kön: en ledig lägenhet reserveras åt familjen
  if (S.queue && !S.offer) {
    const A = gvVacant()[0];
    if (A) { S.offer = A.id; ch = 1; rakLetter({ id: 0, from: GV_HYRA.from }, 'gvLedig', { lnr: A.lnr, ent: A.ent, fl: gvFloorN(A), rent: gvRentOf(A), days: d - S.queue.since, from: GV_HYRA.from }); }
  }
  if (ch) gvDirty();
}
{
  const _rp = rakPost;
  rakPost = function () { const R = rak(), d0 = R.day; _rp.apply(this, arguments); if (R.day !== d0) try { gvDay(); } catch (e) { console.warn(e); } };
}

Object.assign(RAK.letters, {
  gvKontrakt: (b, o) => ({ typ: 'brev', subj: `Välkommen till Granvägen 4, lgh ${o.lnr}`, body: `Hej och välkommen!\n\nHär är ert hyreskontrakt för lägenhet ${o.lnr} i trapphus 4${o.ent}, ${o.fl}. Lägenheten är en etta på ${GV_M2} m² med kök, rum, hall och toa med dusch.\n\nHyran är ${kr(o.rent)} i veckan, och el och vatten ingår. Den kommer som en räkning i Banken.${o.dep ? ` Depositionen på ${kr(o.dep)} får ni tillbaka när ni flyttar.` : ' Ni behöver inte betala någon deposition.'}\n\nTvättstugan bokar ni på listan i källaren. Städdag är en lördag i månaden.\n\nVänliga hälsningar\n${o.from}` }),
  gvErbjud: (b, o) => ({ typ: 'brev', subj: 'Du kan få en lägenhet på Granvägen 4', body: `Hej!\n\nVi har fått veta att ni har förlorat ert boende. Vi har en ledig lägenhet åt er: lägenhet ${o.lnr} i trapphus 4${o.ent}, ${o.fl}.\n\nNi har redan flyttat in. Hyran är ${kr(o.rent)} i veckan, med el och vatten. Ni behöver inte betala någon deposition, och en betalningsanmärkning är inget hinder hos oss.\n\nNär ekonomin blir bättre kan ni flytta vidare när ni vill.\n\nVänliga hälsningar\n${o.from}` }),
  gvKo: (b, o) => ({ typ: 'brev', subj: 'Ni står i kö till Granvägen 4', body: `Hej!\n\nJust nu är alla våra lägenheter på Granvägen 4 uthyrda. Ni står först i kön och bor tillfälligt ${o.where}.\n\nSå fort en lägenhet blir ledig hör vi av oss. Ni behöver inte betala någon deposition.\n\nVänliga hälsningar\n${o.from}` }),
  gvLedig: (b, o) => ({ typ: 'brev', subj: `Nu finns en lägenhet åt er: lgh ${o.lnr}`, body: `Hej!\n\nNu har en lägenhet blivit ledig: lägenhet ${o.lnr} i trapphus 4${o.ent}, ${o.fl}. Hyran är ${kr(o.rent)} i veckan, med el och vatten, och ingen deposition.\n\nVi håller den åt er. Skriv kontrakt i Mäklaren under fliken Hyra.\n\nVänliga hälsningar\n${o.from}` })
});
Object.assign(MOODLETS, {
  gv_egen: { n: 'Har ett eget hem igen', v: 30, emo: 'strålande', dur: 4320 },
  gv_tillf: { n: 'Bor tillfälligt', v: -10, emo: 'obekvam', dur: 2880 }
});
{ const _e = evictNow; evictNow = function () { const r = _e.apply(this, arguments); if (G.gv && G.gv.tmp) for (const s of hh()) addMood(s, 'gv_tillf'); return r; }; }

// ---- planlösning som bild -------------------------------------------------------------------------------------
const GV_RUMN = { kok: 'Kök', toa: 'Toa', hall: 'Hall', rum: 'Rum' };
function gvPlanSvg(def, px = 22) {
  const P = 8, W = def.w * px + P * 2, H = def.d * px + P * 2, X = u => P + u * px, Y = v => P + v * px, o = [];
  o.push(`<rect width="${W}" height="${H}" fill="#eef1f5"/>`);
  for (const r of def.rooms) o.push(`<rect x="${X(r.u0)}" y="${Y(r.v0)}" width="${(r.u1 - r.u0) * px}" height="${(r.v1 - r.v0) * px}" fill="${r.floor}"/>`);
  for (const [t, u, v, rr = 0] of def.objs || []) {
    const O = OBJ[t]; if (!O || O.wall || O.nobuy) continue;
    const w = rr & 1 ? O.d : O.w, d = rr & 1 ? O.w : O.d;
    o.push(`<rect x="${X(u) + 2}" y="${Y(v) + 2}" width="${w * px - 4}" height="${d * px - 4}" rx="3" fill="#ffffff" fill-opacity=".55" stroke="#5b5b66" stroke-opacity=".5"/>`);
  }
  const line = (x0, y0, x1, y1, w, c) => o.push(`<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${c}" stroke-width="${w}" stroke-linecap="square"/>`);
  for (const p of def.parts || []) {
    const cuts = [p.a0, ...(p.doors || []).flat(), p.a1];
    for (let i = 0; i < cuts.length; i += 2) p.ax === 'y' ? line(X(p.c), Y(cuts[i]), X(p.c), Y(cuts[i + 1]), 3, '#3b3b46') : line(X(cuts[i]), Y(p.c), X(cuts[i + 1]), Y(p.c), 3, '#3b3b46');
  }
  // ytterväggar med dörr och fönster
  const sides = { n: [0, 0, 1, 0], s: [0, def.d, 1, 0], w: [0, 0, 0, 1], e: [def.w, 0, 0, 1] };
  for (const [sd, [u0, v0, du, dv]] of Object.entries(sides)) {
    const len = du ? def.w : def.d, gaps = (def.doors || []).filter(q => q.side === sd).map(q => [q.at - q.hw, q.at + q.hw]).sort((a, b) => a[0] - b[0]);
    let a = 0; for (const [g0, g1] of gaps.concat([[len, len]])) { line(X(u0 + du * a), Y(v0 + dv * a), X(u0 + du * g0), Y(v0 + dv * g0), 5, '#24242c'); a = g1; }
    for (const q of (def.wins || []).filter(q => q.side === sd)) line(X(u0 + du * (q.at - q.hw)), Y(v0 + dv * (q.at - q.hw)), X(u0 + du * (q.at + q.hw)), Y(v0 + dv * (q.at + q.hw)), 5, '#8fd0ff');
  }
  const done = new Set();
  for (const r of def.rooms) { if (done.has(r.n)) continue; done.add(r.n); const big = def.rooms.filter(q => q.n === r.n).sort((a, b) => (b.u1 - b.u0) * (b.v1 - b.v0) - (a.u1 - a.u0) * (a.v1 - a.v0))[0];
    o.push(`<text x="${X((big.u0 + big.u1) / 2)}" y="${Y((big.v0 + big.v1) / 2) + 4}" font-size="${px * .5}" font-family="sans-serif" font-weight="700" text-anchor="middle" fill="#2a2a33">${GV_RUMN[r.n] || ''}</text>`); }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${o.join('')}</svg>`;
}
const gvPlanUrl = (A, px) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(gvPlanSvg(gvAptDef(A), px));

// ---- Mäklaren: fliken Hyra --------------------------------------------------------------------------------------
function gvAptFacts(A) { return `${gvFloorN(A)} · trapphus 4${A.ent} · ${GV_M2} m²${A.bal ? ' · balkong' : ''}`; }
function gvCard(A) {
  const S = gvS(), dep = gvDep(A), res = S.offer === A.id;
  return `<div class="bo-card own"><img src="${gvPlanUrl(A, 14)}" alt="Planlösning" style="object-fit:contain;background:#eef1f5"><div><b>🏢 Lgh ${A.lnr}, 1 rum och kök${res ? ' <i class="bo-tag lead">Reserverad åt er</i>' : ''}</b>
    <small>${gvAptFacts(A)}</small><span class="bo-pr">Hyra <b>${kr(gvRentOf(A))}/vecka</b></span><small>El och vatten ingår · ${dep ? `deposition ${kr(dep)}` : 'ingen deposition'}</small>
    <div class="bo-acts"><button data-gv="visa" data-a="${A.id}">👁️ Visa</button><button data-gv="hyr" data-a="${A.id}" class="primary" ${S.apt ? 'disabled title="Ni bor redan här"' : ''}>🔑 Hyr</button></div></div></div>`;
}
function gvTab() {
  const S = gvS(), me = gvMine(), vac = gvVacant().sort((a, b) => (b.id === S.offer) - (a.id === S.offer));
  let top = '';
  if (me) top = `<div class="bo-card own"><img src="${gvPlanUrl(me, 14)}" alt="" style="object-fit:contain;background:#eef1f5"><div><b>🏠 Ert hem: lgh ${me.lnr}</b><small>${gvAptFacts(me)} · sedan dag ${S.since + 1}</small>
    <span class="bo-pr">Hyra <b>${kr(gvRentOf(me))}/vecka</b></span><small>El och vatten ingår.${S.dep ? ` Depositionen ${kr(S.dep)} får ni tillbaka när ni flyttar.` : ''} När ekonomin blir bättre kan ni köpa ett hus under Till salu och flytta dit.</small>
    <div class="bo-acts"><button data-gv="visa" data-a="${me.id}">👁️ Visa</button><button data-gv="map">📍 Visa i stan</button></div></div></div>`;
  else if (S.tmp) top = `<p class="sub">${S.tmp === 'van' ? `🛋️ Ni bor tillfälligt hos ${esc(S.friend || 'en vän')}` : `🛏️ Ni bor tillfälligt på ${GV_HYRA.harbN}`} och står ${S.offer ? 'först i kön. En lägenhet är reserverad åt er!' : `i kö sedan dag ${(S.queue ? S.queue.since : dayOf()) + 1}. Ni får ett brev när en lägenhet blir ledig.`}</p>`;
  else {
    const c = rakCtx(), now = typeof rakAmt === 'function' ? rakAmt('hyra', c) + rakAmt('el', c) : 0;
    top = `<p class="sub">Granvägen 4 är det billigaste boendet i stan: små ettor från ${kr(GV_HYRA.bas)} i veckan med el och vatten. Låg eller ingen deposition, och betalningsanmärkning eller låg inkomst är inget hinder.${now ? ` Ert hem kostar nu ${kr(now)} i veckan i boendeavgift och el.` : ''}</p>`;
  }
  const list = vac.length ? vac.map(gvCard).join('') : '<p class="sub">Alla 12 lägenheter är uthyrda just nu. Ibland flyttar någon, titta in igen om en vecka.</p>';
  return top + `<h4>Lediga lägenheter på Granvägen 4 (${vac.length})</h4>` + list;
}
function gvShow(id) {
  const A = gvApt(id), K = gvLook(A), S = gvS();
  const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  const slit = K.slit.length ? K.slit.map(k => GV_SLITAGE[k].n).join(', ') : 'inget särskilt';
  modal(`<h2>🏢 Lägenhet ${A.lnr}</h2><img class="bo-big" src="${gvPlanUrl(A, 26)}" alt="Planlösning" style="object-fit:contain;background:#eef1f5;max-height:260px">
    <p class="sub">En etta på ${GV_M2} m² i trapphus 4${A.ent}: hall med krokar, kök med ett litet bord, rum mot gatan och toa med dusch.${A.bal ? ' Balkong mot gården.' : ''}</p>
    <div class="tsum">${row('Våning', gvFloorN(A))}${row('Hyra', `${kr(gvRentOf(A))}/vecka`)}${row('Ingår', 'el och vatten')}${row('Deposition', gvDep(A) ? kr(gvDep(A)) : 'ingen')}${row('Tapet i rummet', esc(K.rum.toLowerCase()))}${row('Golv', esc(K.golvRum.toLowerCase()))}${row('Köksluckor', esc(K.luckor.n))}${row('Toa', esc(K.toa.n))}${row('Slitage', esc(slit))}</div>
    <div class="row end"><button id="gv-back">Tillbaka</button><button id="gv-map">📍 Visa i stan</button>${S.apt ? '' : `<button id="gv-hyr" class="primary">🔑 Hyr</button>`}</div>`, 'bo-modal');
  $('#gv-back').onclick = () => mkModal('hyra');
  $('#gv-map').onclick = () => gvMap(A);
  const h = $('#gv-hyr'); if (h) h.onclick = () => gvAsk(id);
}
function gvMap(A) {
  closeModal(); if (typeof telClose === 'function' && TEL.open) telClose();
  const P = PLACES.granvagen; if (A) BLD.view.granvagen = A.fl - 1;
  const [px, py] = iso(P.x + P.w / 2, P.y + P.d / 2); R.camT = { x: px, y: py }; R.cam.z = Math.min(R.cam.z, .6);
}
function gvAsk(id) {
  const A = gvApt(id), st = UI.gvk || (UI.gvk = { keep: true }), dep = gvDep(A), sale = gvHomeSale(), fv = furnValue();
  const net = (sale.net || 0) + (st.keep ? 0 : fv) - dep;
  const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  modal(`<h2>🔑 Hyra lgh ${A.lnr}</h2><p class="sub">${gvOn() ? 'Ni flyttar in direkt.' : 'Ert nuvarande hem säljs och ni flyttar in direkt. Husdjuren och minnena följer med.'} Inga krav på inkomst, och en betalningsanmärkning går bra.</p>
    <div class="chips" style="margin:10px 0"><button data-gk="1" class="${st.keep ? 'on' : ''}">📦 Ta med möblerna</button><button data-gk="0" class="${st.keep ? '' : 'on'}">💰 Sälj möblerna</button></div>
    <div class="tsum">${sale.val ? row('Ert hem säljs för', kr(sale.val)) : ''}${sale.loan ? row('Bolånet betalas', '−' + kr(Math.min(sale.loan, sale.val))) : ''}${st.keep ? row('Möblerna läggs i förrådet', '📦') : row('Möblerna säljs för', kr(fv))}${row('Deposition', dep ? '−' + kr(dep) : 'ingen')}
    ${row('Hyra varje vecka', kr(gvRentOf(A)))}<div class="tot"><span>${net >= 0 ? 'Över' : 'Att betala'}</span><b>${kr(Math.abs(net))}</b></div></div>
    ${G.money + net < 0 ? '<p class="sub warn">Ni har inte råd med depositionen just nu.</p>' : ''}
    <div class="row end"><button id="gv-no">Avbryt</button><button id="gv-yes" class="primary" ${G.money + net < 0 ? 'disabled' : ''}>Skriv kontrakt</button></div>`, 'bo-modal');
  $$('#mbox [data-gk]').forEach(b => b.onclick = () => { st.keep = b.dataset.gk === '1'; gvAsk(id); });
  $('#gv-no').onclick = () => mkModal('hyra');
  $('#gv-yes').onclick = () => { if (!gvOn() && !$('#gv-yes').dataset.c) { $('#gv-yes').dataset.c = 1; $('#gv-yes').textContent = 'Säkert? Tryck igen'; return; } closeModal(); if (typeof telClose === 'function' && TEL.open) telClose(); gvRent(id, st.keep); };
}
{
  const _mk = mkModal;
  mkModal = function (tab, adId) {
    if (!G) return;
    if (tab === 'hyra' || (tab == null && adId == null && MK.tab === 'hyra')) {
      MK.tab = 'sale'; _mk.call(this, 'sale'); MK.tab = 'hyra';
      const L = $('#mbox .bo-list'); if (L) L.innerHTML = gvTab();
      $$('#mbox .bo-tabs [data-t]').forEach(b => b.classList.remove('on'));
    } else _mk.apply(this, arguments);
    const T = $('#mbox .bo-tabs'); if (!T || T.querySelector('[data-t="hyra"]')) return;
    const n = gvVacant().length, b = document.createElement('button');
    b.dataset.t = 'hyra'; b.className = MK.tab === 'hyra' ? 'on' : ''; b.textContent = `Hyra (${n})${gvS().offer ? ' ❗' : ''}`; b.onclick = () => mkModal('hyra'); T.appendChild(b);
    $$('#mbox [data-gv]').forEach(x => x.onclick = () => { const k = x.dataset.gv; if (k === 'visa') gvShow(x.dataset.a); else if (k === 'hyr') gvAsk(x.dataset.a); else gvMap(gvMine()); });
  };
  // Ert hem: en hyresrätt går inte att sälja eller renovera
  const _oc = mkOwnCard;
  mkOwnCard = function (i, E) {
    if (i !== 'hem' || !gvOn()) return _oc.apply(this, arguments);
    const S = gvS(), A = gvMine();
    return `<div class="bo-card own"><img src="${A ? gvPlanUrl(A, 14) : ''}" alt="" style="object-fit:contain;background:#eef1f5"><div><b>🏠 Ert hem: ${A ? `hyresrätt, lgh ${A.lnr}` : S.tmp === 'van' ? `hos ${esc(S.friend || 'en vän')}` : GV_HYRA.harbN}</b>
      <small>${A ? `Granvägen 4 · ${gvAptFacts(A)}` : 'Tillfälligt boende medan ni står i kö'}</small><span class="bo-pr">${A ? `Hyra <b>${kr(gvRentOf(A))}/vecka</b>` : `Avgift <b>${kr(gvTmpRent())}/vecka</b>`}</span>
      <small>Ni äger inte bostaden, så den går inte att sälja. Köp ett hus under Till salu och flytta dit när ekonomin blir bättre.</small><div class="bo-acts"><button data-t2="hyra">🏢 Granvägen 4</button></div></div></div>`;
  };
  const _oa = mkOwnAct;
  mkOwnAct = function (k, i) { if (i === 'hem' && gvOn() && (k === 'sell' || k === 'reno')) return toast('Ni hyr er bostad och kan inte sälja eller renovera den.', '🏢'); return _oa.apply(this, arguments); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-t2="hyra"]'); if (b) mkModal('hyra'); });
}
