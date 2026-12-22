/* Liv_Sim 2 – bostadsmarknaden: tomter med läge, hus och tomter som kommer ut till salu, budgivning mot
   andra köpare, mäklarappen i mobilen, egna tomter (bygga hus, färdiga hus, uthus), sälja och renovera.
   Sparas i G.city.bo = { cond: {tomt: skick}, lot: {tomt: privat ägare}, vac: {tomt: tomt hus}, ads: [annonser], home: hemmets skick }.
   Familjens hem står alltid på samma ställe i stan. Flyttar man till ett hus man äger byter husen plats:
   det nya huset blir hemmet och det gamla står kvar på den andra tomten (och kan säljas). */
'use strict';

// ---- lägen ------------------------------------------------------------------------------------------------
const BO_LOC = {
  sjo: { n: 'Nära vatten', e: '🌊', m: 1.4, d: 'Sjön och sandstranden ligger precis bakom tomten.' },
  central: { n: 'Centralt', e: '🏙️', m: 1.25, d: 'Nära torget, skolan, kaféet och bussen.' },
  villa: { n: 'Lugnt villaområde', e: '🌳', m: 1.1, d: 'Tyst gata med trädgårdar och lite trafik.' },
  kvarter: { n: 'Mitt i kvarteret', e: '🏘️', m: 1, d: 'Grannar runt om och nära till det mesta.' },
  utkant: { n: 'I utkanten', e: '🌾', m: .85, d: 'Gott om plats och natur, lite längre till stan.' }
};
const BO_M2 = RUTA_M * RUTA_M;                                // kvadratmeter per ruta
const r500 = v => Math.max(500, Math.round(v / 500) * 500);
const bo = () => { const C = city(); if (!C.bo) C.bo = { cond: {}, lot: {}, vac: {}, ads: [], nid: 1, home: 80 }; return C.bo; };
function lotLoc(i) {
  if (i === 'hem') return 'central';
  const L = HOME_SLOTS[i]; if (!L) return 'kvarter';
  if (L.y0 <= -20 && L.x1 <= -28) return 'sjo';
  const A = areaAt((L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2).k;
  if (L.face < 0 || A === 'villa') return 'villa';
  if (A === 'utkant') return 'utkant';
  return Math.abs((L.x0 + L.x1) / 2 - 8) <= 26 && L.y1 <= 12 ? 'central' : 'kvarter';
}
const lotArea = i => { if (i === 'hem') return W * LOT_H; const L = HOME_SLOTS[i]; return (L.x1 - L.x0) * (L.y1 - L.y0); };
const lotM2 = i => Math.round(lotArea(i) * BO_M2 / 10) * 10;
const lotVal = i => r500((3000 + lotArea(i) * 15) * BO_LOC[lotLoc(i)].m * PRIS.mark);
const condF = c => .55 + clamp(c, 0, 100) / 100 * .6;
const condWord = c => c >= 85 ? 'Nyskick' : c >= 70 ? 'Fint skick' : c >= 50 ? 'Okej skick' : c >= 30 ? 'Slitet' : 'Renoveringsobjekt';
const slotCond = i => { const B = bo(); if (B.cond[i] == null) B.cond[i] = 45 + Math.round(hash(i, 77) * 50); return B.cond[i]; };
const defM2 = def => def && def.w ? Math.round(def.w * def.d * (1 + ((def.up || []).length || (def.floors > 1 ? 1 : 0))) * BO_M2) : 0;
const defVal = (def, cond) => r500(husPrice(def) * condF(cond));
const boDirty = () => { if (typeof ownChanged === 'function') ownChanged(); else stadDirty(); BLD.list = null; };
const boName = i => i === 'hem' ? 'Ert hem' : `${BO_LOC[lotLoc(i)].n.toLowerCase()} (tomt ${i + 1})`;

// grannhusets planlösning som en layout (för hus som blir tomma eller köps): fånga det bldHome bygger
function homeDefOf(h) {
  const _bm = bldMake; let spec = null;
  bldMake = o => { spec = JSON.parse(JSON.stringify(o)); return _bm(o); };
  try { bldHome(h); } finally { bldMake = _bm; }
  if (!spec) return null;
  const { id, x, y, ref, house, seed, ...def } = spec;
  def.doors = (def.doors || []).map(q => ({ ...q, glass: false, hw: .45 }));
  if (def.floors > 1 && def.objs2) def.up = [{ rooms: def.rooms, parts: def.parts, objs: def.objs2 }];
  delete def.floors; delete def.objs2;
  return def;
}
const vacantH = i => ({ sur: bo().vac[i].sur, slot: +i, members: [] });
// ---- kvarterets hus: på en del lediga tomter står hus där det bor folk som inte är med i spelet ----------------
// Vilka tomter det gäller bestäms av tomtnumret (samma i varje spel), mest i villaområdet och minst i utkanten.
// De är inte till salu; resten av de lediga tomterna har en TILL SALU-skylt.
const STAM_P = { villa: .72, kvarter: .6, central: .6, sjo: .45, utkant: .3 };
function slotStam(i) {
  i = +i; if (!(i >= 9) || i === SHOP_SLOT || !HOME_SLOTS[i] || !G || !G.city) return false;
  if (hash(i * 7, 101) >= STAM_P[lotLoc(i)]) return false;
  const C = G.city, B = C.bo || {};
  if (Object.values(C.homes || {}).includes(i) || (C.own || {})[i] || (C.build && C.build.slot === i)) return false;
  return !((B.vac || {})[i] || (B.lot || {})[i] || (B.ads || []).some(A => A.st === 'open' && A.slot === i));
}
const stamH = i => ({ sur: SURNAMES[Math.floor(hash(+i, 103) * SURNAMES.length)], slot: +i, members: [], stam: 1 });
const stamSlots = () => HOME_SLOTS.map((_, i) => i).filter(slotStam);

// ---- vad som står på en tomt ------------------------------------------------------------------------------
function slotInfo(i) {
  const C = city(), B = bo(), E = (C.own || {})[i], hh0 = households().find(h => h.slot === i);
  if (i === SHOP_SLOT) return { k: 'butik' };
  if (C.build && C.build.slot === i) return { k: 'bygge' };
  if (E) return { k: 'egen', E };
  if (hh0) return { k: 'granne', h: hh0, sur: hh0.sur };
  if (B.vac[i]) return { k: 'tomthus', sur: B.vac[i].sur };
  if (B.lot[i]) return { k: 'privat', o: B.lot[i] };
  return { k: 'ledig' };
}
const boAdOn = i => bo().ads.find(A => A.st === 'open' && A.slot === i);
function bostadLocked(i) { const B = G && G.city && G.city.bo; return slotStam(i) || (!!B && (!!B.vac[i] || !!B.lot[i] || B.ads.some(A => A.st === 'open' && A.slot === i))); }

// ---- värdering ----------------------------------------------------------------------------------------------
function homeDefNow() { try { const d = bldFromLot(); return d && d.w ? d : null; } catch (e) { return null; } }
const noFurn = def => def && { ...def, objs: [], yard: [], up: (def.up || []).map(u => ({ ...u, objs: [] })) };
function homeVal() { const d = homeDefNow(); return lotVal('hem') + (d ? defVal(noFurn(d), bo().home) : 0); }
function slotVal(i) {
  const s = slotInfo(i), lot = lotVal(i);
  if (s.k === 'egen') return lot + (s.E.def && s.E.kind !== 'tomt' ? defVal(s.E.def, s.E.cond ?? 90) : 0) + (s.E.side ? r500(husPrice(s.E.side.def) * .5) : 0);
  if (s.k === 'granne' || s.k === 'tomthus') { const def = homeDefOf(s.k === 'granne' ? s.h : vacantH(i)); return lot + (def ? defVal(def, slotCond(i)) : 0); }
  return lot;
}

// ---- annonser och budgivning --------------------------------------------------------------------------------
const boStep = a => Math.max(500, r500(a * .025));
const boTop = A => A.bids.length ? A.bids[A.bids.length - 1] : null;
const boTitle = A => `${A.kind === 'tomt' ? 'tomten' : A.slot === 'hem' ? 'ert hem' : 'huset'} ${A.slot === 'hem' ? '' : BO_LOC[A.loc].n.toLowerCase()}`.trim();
function boBidders(A) {
  const pop = { sjo: 1, central: .8, villa: .4, kvarter: 0, utkant: -.4 }[A.loc] || 0, r = A.ask / A.val;
  const n = clamp(Math.round((r < .95 ? 3 : r < 1.05 ? 2 : r < 1.2 ? 1 : 0) + pop + Math.random() * 2 - 1), A.by === 'fam' ? 2 : 0, 4);
  const used = new Set([...G.npcs.map(x => x.sur), ...bo().ads.flatMap(X => X.ib || []).map(x => x.sur)]);
  return Array.from({ length: n }, (_, k) => {
    const sur = pick(SURNAMES.filter(s => !used.has(s))) || pick(SURNAMES); used.add(sur);
    return { id: 'k' + (A.id * 10 + k), n: 'Familjen ' + sur, sur, max: r500(A.val * (.9 + Math.random() * .32)) };
  });
}
function boAd(o) {
  const B = bo(), days = o.days || 2;
  const A = Object.assign({ id: B.nid++, t0: G.t, end: (dayOf() + days) * 1440 + 19 * 60, bids: [], st: 'open', loc: lotLoc(o.slot) }, o);
  A.ib = boBidders(A); B.ads.push(A); boDirty();
  return A;
}
function boBid(A, w, n, a) {
  const prev = boTop(A), who = A.ib.find(x => x.id === w); A.bids.push({ w, n, a, t: G.t, sur: who && who.sur });
  if (A.by !== 'fam' && A.end - G.t < 180) A.end = G.t + 180;     // bud i slutet förlänger budgivningen
  if (w !== 'fam' && prev && prev.w === 'fam') { A.out = 1; toast(`${n} bjöd över er på ${boTitle(A)}: ${kr(a)}.`, '🔨'); }
  if (A.by === 'fam') { A.nb = (A.nb || 0) + 1; toast(`Nytt bud på ${boTitle(A)}: ${kr(a)} från ${n}.`, '🏷️'); }
}
function boPlayerBid(A, a) {
  if (!A || A.st !== 'open') return;
  const top = boTop(A), min = top ? top.a + boStep(top.a) : A.ask;
  if (a < min) { toast(`Budet måste vara minst ${kr(min)}.`, '🔨'); return; }
  if ((typeof lanBidRoom === 'function' ? lanBidRoom(A) : G.money) < a) { toast(`Ni har inte råd att bjuda ${kr(a)}. Pengarna dras när ni vinner. Ett lånelöfte från Banken ger mer att bjuda med.`, '💸'); sfx('fail'); return; }
  A.bids.push({ w: 'fam', n: 'Ni', a, t: G.t }); A.out = 0;
  if (A.end - G.t < 180) A.end = G.t + 180;
  sfx('pop'); toast(`Ni bjöd ${kr(a)} på ${boTitle(A)}.`, '🔨');
}
function boHour() {
  const B = bo(), h = hourOf();
  for (const A of B.ads) {
    if (A.st !== 'open') continue;
    if (A.by !== 'fam' && G.t >= A.end) { boClose(A); continue; }
    if (h < 8 || h >= 22) continue;
    if (A.by === 'fam' && G.t - A.t0 > 2 * 1440 && !A.fresh) continue;   // budgivningen på det egna huset har lagt sig
    const top = boTop(A), next = top ? top.a + boStep(top.a) : A.ask;
    for (const b of A.ib.slice().sort(() => Math.random() - .5)) {
      // första budet får ligga lite under utgångspriset
      const want = top ? next : Math.min(A.ask, r500(b.max * .97));
      if ((top && top.w === b.id) || b.max < want || (!top && want < A.ask * .9) || !chance(top ? .3 : .2)) continue;
      boBid(A, b.id, b.n, want); break;
    }
  }
  B.ads = B.ads.filter(A => A.st === 'open' || G.t - (A.done || 0) < 3 * 1440);
}
function boClose(A) {
  A.st = 'klar'; A.done = G.t;
  const bids = A.bids.slice().sort((x, y) => y.a - x.a);
  let win = bids[0];
  if (win && win.w === 'fam' && G.money < win.a && typeof lanFinance === 'function') lanFinance(A, win.a);
  if (win && win.w === 'fam' && G.money < win.a) { toast(`Ni hade inte råd med ${kr(win.a)} när budgivningen på ${boTitle(A)} avslutades. Den gick till nästa budgivare.`, '💸'); win = bids.find(b => b.w !== 'fam'); }
  A.win = win || null;
  if (!win) { boNoSale(A); boDirty(); return; }
  if (win.w === 'fam') boBuyFam(A, win.a);
  else {
    if (A.bids.some(b => b.w === 'fam')) { toast(`${win.n} vann budgivningen på ${boTitle(A)} med ${kr(win.a)}.`, '🏠'); for (const s of hh()) addMood(s, 'budstrid'); }
    boBuyNpc(A, win);
  }
  boDirty();
}
function boNoSale(A) {
  const B = bo();
  if (A.kind === 'hus' && B.vac[A.slot]) { const ask = r500(A.ask * .92); boAd({ slot: A.slot, kind: 'hus', by: 'npc', who: A.who, vsur: A.vsur, val: A.val, ask, cond: A.cond, days: 2 }); news('📉', `Ingen köpte det tomma huset ${BO_LOC[A.loc].n.toLowerCase()}. Nu är priset sänkt till ${kr(ask)}.`); }
}
// familjen vinner: pengarna dras och tomten eller huset blir ert
function boBuyFam(A, amt) {
  const C = city(), B = bo(), i = A.slot;
  spend(amt, false);
  C.own = C.own || {};
  if (A.kind === 'tomt') {
    delete B.lot[i];
    C.own[i] = { kind: 'tomt', n: 'Tomt ' + BO_LOC[A.loc].n.toLowerCase(), e: '🌱', pr: amt, lotPr: amt, day: dayOf() };
  } else {
    const def = A.def || (B.vac[i] ? homeDefOf(vacantH(i)) : null); if (!def) return;
    C.own[i] = { kind: 'hus', n: 'Huset ' + BO_LOC[A.loc].n.toLowerCase(), e: '🏡', def, pr: amt, lotPr: lotVal(i), cond: A.cond ?? slotCond(i), day: dayOf() };
    delete B.vac[i];
    if (A.sur) boNpcLeave(A.sur, 'efter att ha sålt huset till er');
  }
  for (const s of hh()) addMood(s, 'ny_bostad');
  sfx('money'); toast(`Grattis! Ni vann budgivningen och köpte ${boTitle(A)} för ${kr(amt)}. Ni hittar den under Mina bostäder i Mäklaren.`, '🎉');
  news('🔑', `Familjen ${G.name} köpte ${boTitle(A)} för ${kr(amt)}.`);
  logEv(`Familjen köpte ${boTitle(A)} för ${kr(amt)}.`);
  if (typeof chron === 'function') chron('🔑', `Familjen köpte ${boTitle(A)}.`, 6);
}
function boBuyNpc(A, win) {
  const B = bo(), i = A.slot;
  if (A.kind === 'tomt') { B.lot[i] = { n: win.n, sur: win.sur, build: dayOf() + 2 + rnd(5) }; news('🪧', `${win.n} köpte tomten ${BO_LOC[A.loc].n.toLowerCase()} för ${kr(win.a)} och ska bygga hus där.`); return; }
  delete B.vac[i];
  if (A.sur) boNpcLeave(A.sur, 'efter att ha sålt huset');
  boFamilyIn(i, win.sur, win.a);
}
// en köpande familj flyttar in i huset
function boFamilyIn(slot, sur0, amt) {
  const C = city(), sur = sur0 && !G.npcs.some(n => n.sur === sur0) ? sur0 : (pick(SURNAMES.filter(x => !G.npcs.some(n => n.sur === x))) || pick(SURNAMES));
  const st = pick(['ung', 'vuxen', 'vuxen', 'aldre']), a = newSim({ stage: st, role: 'npc', sur }); delete a.x; a.age = rnd(STAGES[st].days); G.npcs.push(a); const fam = [a];
  if (chance(.7)) {
    const b = newSim({ stage: st === 'aldre' ? 'aldre' : pick(['ung', 'vuxen']), role: 'npc', sur, g: a.g === 'k' ? 'm' : 'k' }); delete b.x; G.npcs.push(b); const r = rel(a, b); r.st = 'gift'; r.f = 70; r.r = 70; r.met = 1; fam.push(b);
    if (st !== 'aldre' && chance(.6)) for (let k = 0; k < 1 + rnd(2); k++) { const c = newSim({ stage: pick(['barn', 'barn', 'tonaring']), role: 'npc', sur, parents: [a.id, b.id] }); delete c.x; G.npcs.push(c); fam.push(c); }
  }
  for (const n of fam) { if (typeof nlInit === 'function') try { nlInit(n); } catch (e) { } if (typeof nbInit === 'function') try { nbInit(n); } catch (e) { } }
  C.homes[sur] = slot; if (typeof moveTruck === 'function') moveTruck(slot, 'in');
  news('📦', `Familjen ${sur} (${fam.map(n => n.name).join(', ')}) har köpt huset ${BO_LOC[lotLoc(slot)].n.toLowerCase()}${amt ? ` för ${kr(amt)}` : ''} och flyttar in idag.`);
  boDirty();
}
function boNpcLeave(sur, why) {
  const C = city(), gone = G.npcs.filter(n => n.sur === sur && !(typeof atHouse === 'function' && atHouse(n)));
  if (!gone.length) return;
  G.npcs = G.npcs.filter(n => !gone.includes(n));
  delete C.homes[sur];
  news('🚚', `Familjen ${sur} har flyttat från kvarteret ${why}.`);
}

// ---- när en granne flyttar blir huset tomt och läggs ut till salu ------------------------------------------
{
  const _hh = households;
  households = function () {
    const C = city(), before = Object.assign({}, C.homes), r = _hh.apply(this, arguments);
    if (!G || !G.city) return r;
    for (const sur in before) {
      if (sur in C.homes) continue;
      const i = before[sur], B = bo();
      if (r.some(h => h.slot === i) || (C.own && C.own[i]) || B.vac[i] || !HOME_SLOTS[i] || i === SHOP_SLOT) continue;
      B.vac[i] = { sur, day: dayOf() };
      const def = homeDefOf(vacantH(i)), cond = slotCond(i), val = lotVal(i) + (def ? defVal(def, cond) : 0);
      boAd({ slot: i, kind: 'hus', by: 'npc', who: `Familjen ${sur}, som har flyttat`, vsur: sur, val, ask: r500(val * (.92 + Math.random() * .12)), cond, days: 2 + rnd(2) });
      news('🪧', `Familjen ${sur}s hus ${BO_LOC[lotLoc(i)].n.toLowerCase()} är till salu. Budgivningen pågår i Mäklaren.`);
    }
    return r;
  };
}

// ---- varje dag: slitage, renoveringar, nya annonser, byggstarter -------------------------------------------
function boInit() {
  const B = bo(); if (B.init) return; B.init = 1;
  for (let i = 0; i < HOME_SLOTS.length; i++) slotCond(i);
  const used = new Set(households().map(h => h.slot)), free = HOME_SLOTS.map((_, i) => i).filter(i => !used.has(i) && !slotLocked(i));
  // en del lediga tomter ägs redan av någon i stan
  for (const i of free) if (hash(i, 31) < .3) { const sur = pick(SURNAMES); B.lot[i] = { n: 'Familjen ' + sur, sur, build: 1e9 }; }
  const lots = free.filter(i => !B.lot[i]).sort((a, b) => (lotLoc(b) === 'sjo') - (lotLoc(a) === 'sjo'));
  for (const i of lots.slice(0, 2)) { const val = lotVal(i); boAd({ slot: i, kind: 'tomt', by: 'kommun', who: 'Kommunen', val, ask: r500(val * .95), days: 1 + rnd(2) }); }
  boNpcSale();
}
// en grannfamilj (som inte är släkt med er) säljer sitt hus
function boNpcSale() {
  const B = bo(); if (B.ads.some(A => A.st === 'open' && A.by === 'npc' && A.sur)) return;
  const kin = h => h.members.some(n => hh().some(s => { const r = G.rels[relKey(s.id, n.id)]; return r && r.st === 'familj'; }));
  const H = pick(households().filter(h => !kin(h) && !boAdOn(h.slot) && !h.members.some(n => typeof atHouse === 'function' && atHouse(n))));
  if (!H) return;
  const def = homeDefOf(H), cond = slotCond(H.slot), val = lotVal(H.slot) + (def ? defVal(def, cond) : 0);
  boAd({ slot: H.slot, kind: 'hus', by: 'npc', who: `Familjen ${H.sur}`, sur: H.sur, def, val, ask: r500(val * (.95 + Math.random() * .15)), cond, days: 2 + rnd(2) });
  news('🏷️', `Familjen ${H.sur} säljer sitt hus ${BO_LOC[lotLoc(H.slot)].n.toLowerCase()} och ska flytta. Visning och budgivning i Mäklaren.`);
}
function boDay() {
  const B = bo(), C = city(); boInit();
  // slitage och grannarnas renoveringar
  for (const h of households()) { const i = h.slot; B.cond[i] = clamp(slotCond(i) - .2 - Math.random() * .3, 5, 100); if (B.cond[i] < 55 && chance(.04)) { B.cond[i] = clamp(B.cond[i] + 30, 0, 100); news('🔨', `Familjen ${h.sur} har renoverat sitt hus. Det ser ut som nytt!`); } }
  B.home = clamp(B.home - .15 - Math.random() * .2, 5, 100);
  for (const E of Object.values(C.own || {})) if (E.kind === 'hus') E.cond = clamp((E.cond ?? 90) - .15 - Math.random() * .2, 5, 100);
  // privata tomter: ägaren börjar bygga
  for (const [i, o] of Object.entries(B.lot)) if (o.build <= dayOf() && !C.build && !boAdOn(+i)) { delete B.lot[i]; C.build = { slot: +i, day: dayOf() }; C.lastBuild = dayOf(); news('🏗️', `${o.n} har börjat bygga hus på sin tomt ${BO_LOC[lotLoc(+i)].n.toLowerCase()}.`); boDirty(); break; }
  // nya annonser
  const open = B.ads.filter(A => A.st === 'open' && A.by !== 'fam').length;
  if (open < 4 && chance(.45)) {
    if (chance(.6)) {
      const used = new Set(households().map(h => h.slot));
      const free = HOME_SLOTS.map((_, i) => i).filter(i => !used.has(i) && i !== SHOP_SLOT && !(C.own || {})[i] && !B.vac[i] && !boAdOn(i) && !(C.build && C.build.slot === i) && !slotStam(i));
      const i = pick(free);
      if (i != null) {
        const o = B.lot[i], val = lotVal(i);
        boAd({ slot: i, kind: 'tomt', by: o ? 'npc' : 'kommun', who: o ? o.n : 'Kommunen', val, ask: r500(val * (o ? 1 + Math.random() * .15 : .9 + Math.random() * .15)), days: 1 + rnd(3) });
        news('🪧', `${o ? o.n : 'Kommunen'} säljer en tomt ${BO_LOC[lotLoc(i)].n.toLowerCase()}. Lägg bud i Mäklaren!`);
      }
    } else boNpcSale();
  }
  // egna annonser: ibland dyker en ny spekulant upp
  for (const A of B.ads) if (A.st === 'open' && A.by === 'fam' && chance(.35)) { const b = boBidders({ ...A, id: B.nid++ })[0]; if (b) { A.ib.push(b); A.fresh = 1; } }
}
{ const _nd = newDay; newDay = function () { const last = G.lastDay; _nd.apply(this, arguments); if (G.lastDay !== last && G.city) try { boDay(); } catch (e) { console.warn('boDay', e); } }; }
{ const _eh = evHour; evHour = function () { _eh.apply(this, arguments); if (G && G.city) try { boInit(); boHour(); } catch (e) { console.warn('boHour', e); } }; }

Object.assign(MOODLETS, {
  ny_bostad: { n: 'Köpte en bostad', v: 12, emo: 'glad', dur: 720 },
  budstrid: { n: 'Förlorade budgivningen', v: -6, emo: 'ledsen', dur: 300 },
  salde_hus: { n: 'Sålde en bostad', v: 10, emo: 'glad', dur: 600 },
  renoverat: { n: 'Nyrenoverat', v: 8, emo: 'glad', dur: 1440 }
});

// ---- sälja, renovera och flytta ----------------------------------------------------------------------------
const ownHouses = () => Object.entries(city().own || {}).filter(([, E]) => E.kind === 'hus').map(([i, E]) => ({ i: +i, E }));
function boSell(i, ask) {
  const val = i === 'hem' ? homeVal() : slotVal(i), E = i === 'hem' ? null : city().own[i];
  if (i === 'hem' && !ownHouses().length) { toast('Ni kan bara sälja hemmet om ni har ett annat hus att flytta till.', '🏠'); return null; }
  return boAd({ slot: i, kind: i === 'hem' || (E && E.kind !== 'tomt') ? 'hus' : 'tomt', by: 'fam', who: `Familjen ${G.name}`, val, ask, cond: i === 'hem' ? bo().home : E && E.cond, days: 99 });
}
function boAccept(A, dest) {
  const top = boTop(A); if (!top || A.st !== 'open') return;
  const C = city(), B = bo(), i = A.slot, lanS = typeof lanOn === 'function' ? lanOn({ slot: i }) : [];
  if (i !== 'hem' && hh().some(s => s.awayKind === 'stad' && s.trip && s.trip.p === ownId(i))) { toast('Någon i familjen är där just nu.', '🚫'); return; }
  if (i === 'hem') {
    if (dest == null) return;
    if (!boMoveTo(dest, true, true)) return;
    boFamilyIn(dest, top.sur, top.a);
  } else {
    const E = C.own[i]; delete C.own[i];
    if (E && E.kind === 'tomt' && !E.side) B.lot[i] = { n: top.n, sur: top.sur, build: dayOf() + 2 + rnd(5) };
    else boFamilyIn(i, top.sur, top.a);
  }
  A.st = 'klar'; A.done = G.t; A.win = top;
  earn(top.a); for (const s of hh()) addMood(s, 'salde_hus');
  if (lanS.length) lanSettle(lanS, 'när bostaden såldes');
  toast(`Sålt! ${top.n} köpte ${boTitle(A)} för ${kr(top.a)}.`, '🤝');
  news('🤝', `${top.n} köpte ${boTitle(A).replace('ert hem', `familjen ${G.name}s hus`)} för ${kr(top.a)}.`);
  logEv(`Familjen sålde ${boTitle(A)} för ${kr(top.a)}.`);
  boDirty();
}
// renovering: kostar mindre än vad värdet stiger (värdet följer skicket med faktorn 0,6)
const renoBase = i => { const def = i === 'hem' ? homeDefNow() : (city().own[i] || {}).def; return def ? husPrice(noFurn(def)) : 0; };
const renoCond = i => i === 'hem' ? bo().home : (city().own[i] || {}).cond ?? 90;
function boRenoCost(cond, base) { return cond >= 98 ? 0 : r500(Math.max(1500, base * (100 - cond) / 100 * .45)); }
const boRenoGain = (cond, base) => r500(base * .6 * (100 - cond) / 100);
function boRenovate(i) {
  const isHem = i === 'hem', E = isHem ? null : city().own[i], cond = renoCond(i), cost = boRenoCost(cond, renoBase(i));
  if (!cost) { toast('Det är redan i nyskick.', '✨'); return; }
  if (!spend(cost)) return;
  if (isHem) { bo().home = 100; for (const s of hh()) addMood(s, 'renoverat'); } else E.cond = 100;
  sfx('pop'); toast(`Renoveringen är klar! Huset är i nyskick och värt mer.`, '🔨'); logEv(`Familjen renoverade ${isHem ? 'hemmet' : E.n.toLowerCase()} för ${kr(cost)}.`);
}
// flytta till ett hus man äger. keep: möblerna följer med. sold: hemmet är sålt (står inte kvar på tomten).
function boMoveTo(i, keep, sold) {
  const C = city(), E = C.own && C.own[i], L = HOME_SLOTS[i]; if (!E || !L) return false;
  if (hh().some(s => s.state === 'away')) { toast('Vänta tills alla i familjen är hemma innan ni flyttar.', '🚚'); return false; }
  let old = null;
  if (!sold) {
    old = homeDefNow();
    if (old) {
      if (!ownFits({ def: old }, L) || !ownFitsSide({ def: old }, L, E.side && E.side.def)) { toast('Ert nuvarande hus är för stort för den tomten. Sälj det i stället.', '📏'); return false; }
      // möblerna följer med, men trappor och hissar hör till huset och står kvar
      const fast = ([t]) => OBJ[t] && (OBJ[t].stair || OBJ[t].lift);
      if (keep) { old.objs = (old.objs || []).filter(fast); old.yard = (old.yard || []).filter(([t]) => OBJ[t] && PLANTS_OUT.includes(OBJ[t].draw)); for (const u of old.up || []) u.objs = (u.objs || []).filter(fast); for (const o of G.objs.filter(o => OBJ[o.t] && (OBJ[o.t].stair || OBJ[o.t].lift))) removeObj(o); }
    }
  }
  const def = E.kind === 'hus' && E.def ? JSON.parse(JSON.stringify(E.def)) : null;
  if (def) { delete def.lotX; delete def.lotY; }   // övervåningarna (def.up) följer med
  HOMES.bostad = { n: E.n, e: '🏡', pr: 0, d: '' };
  HOME_BUILD.bostad = () => {
    if (!def) { if (HOME_BUILD.tomt) HOME_BUILD.tomt(); return; }
    const r = lotFromBld(def);
    // grannarnas hus i två våningar har ingen trappa i ritningen: ställ in en trappa (eller en hiss) så att man når övervåningen
    if (levelsN() > 1 && !G.objs.some(o => OBJ[o.t] && (OBJ[o.t].stair || OBJ[o.t].lift))) { rebuildWorld(); const c0 = [r.ox + def.w / 2, r.oy + def.d / 2]; if (!autoPlace('trappa', c0)) autoPlace('hiss', c0); rebuildWorld(); }
    const dr = (def.doors || []).find(q => q.side === 's'), dx = clamp(Math.round(r.ox + (dr ? dr.at : def.w / 2)) + 1, 0, W - 1);
    if (!G.objs.some(o => o.t === 'brevlada')) for (const x of [dx, dx + 1, dx - 2, 9, 2, 15]) if (x >= 0 && x < W && canPlace('brevlada', x, 11, 0).ok) { addObj('brevlada', x, 11, 0); break; }
  };
  const m0 = G.money, oldCond = bo().home;
  try { moveHouse('bostad', keep || sold); } finally { delete HOMES.bostad; delete HOME_BUILD.bostad; G.money = m0; }
  bo().home = E.kind === 'hus' ? E.cond ?? 85 : 100;
  if (old) C.own[i] = { kind: 'hus', n: 'Ert gamla hus', e: '🏡', def: old, pr: E.pr, lotPr: E.lotPr || lotVal(i), cond: oldCond, day: dayOf(), side: E.side };
  else if (!def && !sold) C.own[i] = { kind: 'tomt', n: E.n, e: '🌱', pr: E.lotPr || E.pr, lotPr: E.lotPr || E.pr, day: E.day, side: E.side };
  else delete C.own[i];
  if (typeof lanMoved === 'function') lanMoved(i, sold);
  boDirty();
  return true;
}

// ---- bilder till annonserna --------------------------------------------------------------------------------
const BO_PICS = new Map();
function boPic(o) {
  const key = o.key || JSON.stringify([o.slot, o.kind, o.sur || '', o.def ? o.def.w + 'x' + o.def.d + (o.def.ext || '') : '', seasonOf()[0]]);
  if (BO_PICS.has(key)) return BO_PICS.get(key);
  const cv = document.createElement('canvas'), Wp = 320, Hp = 190; cv.width = Wp; cv.height = Hp; const c = cv.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, Hp); sky.addColorStop(0, '#bfe3ff'); sky.addColorStop(1, '#eaf6ff'); c.fillStyle = sky; c.fillRect(0, 0, Wp, Hp);
  const isHem = o.slot === 'hem', L0 = isHem ? { x0: 0, x1: W, y0: 0, y1: LOT_H + 1, face: 1 } : HOME_SLOTS[o.slot];
  const L = { ...L0, face: 1 }, lw = L.x1 - L.x0, ld = L.y1 - L.y0;     // bilden visar alltid framsidan
  const cx = (L.x0 + L.x1) / 2, cy = (L.y0 + L.y1) / 2, sc = 200 / ((lw + ld) * HW / 1.6), [px, py] = iso(cx, cy, 20);
  try {
    c.save(); c.translate(Wp / 2, Hp / 2 + 18); c.scale(sc, sc); c.translate(-px, -py);
    if (lotLoc(o.slot) === 'sjo') poly(c, [iso(L.x0 - 14, L.y0 - 12), iso(L.x1 + 14, L.y0 - 12), iso(L.x1 + 14, L.y0 - 1), iso(L.x0 - 14, L.y0 - 1)], '#5aa9dc', null);
    poly(c, [iso(L.x0 - 6, L.y1, 0), iso(L.x1 + 6, L.y1, 0), iso(L.x1 + 6, L.y1 + 3, 0), iso(L.x0 - 6, L.y1 + 3, 0)], '#5d5d6b', null);
    poly(c, [iso(L.x0, L.y0), iso(L.x1, L.y0), iso(L.x1, L.y1), iso(L.x0, L.y1)], grassColor(L.x0 + 3, L.y0 + 3), OUT);
    if (o.sur && !isHem) {
      const h = { sur: o.sur, slot: o.slot, members: (households().find(x => x.sur === o.sur) || { members: [] }).members }, q = homeGeo(h);
      if (L0.face < 0) { q.L = L; q.f = 1; q.hy = L.y1 - 5.5 - q.hd; q.gy = q.hy + q.hd - q.gd; q.drive = [q.gx + .2, q.gy + q.gd, q.gx + q.gw - .2, L.y1]; }
      drawHouse(c, q, h); drawGarage(c, q);
    } else if (o.def && o.def.w) {
      const d = o.def, x = L.x0 + Math.max(1, (lw - d.w) / 2), y = L.y1 - 3 - d.d, H1 = (d.up && d.up.length ? 2 : 1) * 70, rt = d.roof ? d.roof[0] : 'gable', rc = d.roof ? d.roof[1] : '#8a4a3b';
      drawBox(c, x, y, 0, x + d.w, y + d.d, H1, d.ext || '#f4e1c1');
      for (let fl = 0; fl < H1 / 70; fl++) for (let wx = x + .7; wx + .9 <= x + d.w - .4; wx += 1.7) windowY(c, wx, wx + .9, y + d.d, fl * 70 + 20, fl * 70 + 46, '#bfe0ff');
      winY(c, x + d.w / 2 - .45, x + d.w / 2 + .45, y + d.d, 0, 52, '#6b3f26');
      roof(c, x, y, d.w, d.d, H1, rt === 'flat' || rt === 'hip' || rt === 'steep' ? rt : 'gable', roofCol(rc));
    } else {
      for (let k = 0; k < 6; k++) tree(c, L.x0 + 1.5 + hash(o.slot, k) * (lw - 3), L.y0 + 1.5 + hash(k, o.slot) * (ld - 4), .9 + hash(k, 3) * .5, k % 3 === 0 ? 1 : 0);
      const sx = cx, sy = L.y1 - 1.2;
      for (const qx of [sx - .4, sx + .4]) drawBox(c, qx - .05, sy - .05, 0, qx + .05, sy + .05, 34, '#8a5a3b');
      drawBox(c, sx - .6, sy - .06, 22, sx + .6, sy + .06, 42, '#fff');
      const [tx, ty] = iso(sx, sy + .08, 30); c.fillStyle = '#e2553f'; c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('TILL SALU', tx, ty);
    }
    c.restore();
  } catch (e) { c.restore(); console.warn('boPic', e); }
  const url = cv.toDataURL('image/png'); BO_PICS.set(key, url); if (BO_PICS.size > 60) BO_PICS.delete(BO_PICS.keys().next().value);
  return url;
}
function adPic(A) {
  if (A.kind !== 'hus') return boPic({ slot: A.slot, kind: 'tomt' });
  if (A.slot === 'hem') return boPic({ key: 'hem:' + G.objs.length, slot: 'hem', kind: 'hus', def: homeDefNow() });
  if (A.by === 'fam') return boPic({ slot: A.slot, kind: 'hus', def: (city().own[A.slot] || {}).def || A.def });
  const sur = A.sur || (bo().vac[A.slot] || {}).sur || A.vsur;
  return sur ? boPic({ slot: A.slot, kind: 'hus', sur }) : boPic({ slot: A.slot, kind: 'hus', def: A.def });
}

// ---- mäklarappen ---------------------------------------------------------------------------------------------
const MK = { tab: 'sale', ad: null };
const leftStr = A => { const m = Math.max(0, A.end - G.t), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d} d ${h} h kvar` : h ? `${h} h kvar` : `${Math.ceil(m)} min kvar`; };
function boAlerts() { const B = G && G.city && G.city.bo; return B ? B.ads.filter(A => A.st === 'open' && (A.out || A.nb)).length : 0; }
function adFacts(A) {
  const def = A.kind === 'hus' ? (A.def || (A.slot === 'hem' ? homeDefNow() : A.by === 'fam' ? (city().own[A.slot] || {}).def : bo().vac[A.slot] ? homeDefOf(vacantH(A.slot)) : null)) : null;
  return { def, m2: lotM2(A.slot), bo: def ? defM2(def) : 0, cond: A.kind === 'hus' ? Math.round(A.cond ?? 70) : null };
}
function mkCard(A) {
  const F = adFacts(A), top = boTop(A), mine = top && top.w === 'fam', I = BO_LOC[A.loc];
  const tag = A.by === 'fam' ? `<i class="bo-tag own">Er annons${A.nb ? ' · nytt bud' : ''}</i>` : mine ? '<i class="bo-tag lead">Ni leder</i>' : A.out ? '<i class="bo-tag out">Överbjuden</i>' : '';
  return `<button class="bo-card" data-ad="${A.id}"><img src="${adPic(A)}" alt=""><div><b>${A.kind === 'tomt' ? 'Tomt' : A.slot === 'hem' ? 'Ert hem' : 'Hus'} · ${I.e} ${esc(I.n)}</b>
    <small>${F.bo ? `${F.bo} m² boyta · ` : ''}tomt ${F.m2} m²${F.cond != null ? ` · ${condWord(F.cond)}` : ''}</small>
    <span class="bo-pr">${top ? `Högsta bud <b>${kr(top.a)}</b>` : `Utgångspris <b>${kr(A.ask)}</b>`}</span><small>${A.by === 'fam' ? `${A.bids.length} bud` : leftStr(A)}</small>${tag}</div></button>`;
}
function mkOwnCard(i, E) {
  const isHem = i === 'hem', loc = BO_LOC[lotLoc(i)], A = boAdOn(i), def = isHem ? homeDefNow() : E.kind !== 'tomt' ? E.def : null;
  const cond = isHem ? bo().home : E.kind === 'hus' ? E.cond ?? 90 : null, val = isHem ? homeVal() : slotVal(i);
  const pic = boPic({ key: 'own:' + i + ':' + (def ? def.w + 'x' + def.d : 0) + (E && E.side ? 'u' : ''), slot: i, kind: def ? 'hus' : 'tomt', def });
  const btn = (k, n, dis) => `<button data-o="${k}" data-i="${i}" ${dis ? `disabled title="${esc(dis)}"` : ''}>${n}</button>`;
  const acts = [];
  if (isHem) {
    acts.push(btn('reno', '🔨 Renovera', cond >= 98 ? 'Redan i nyskick' : ''));
    acts.push(A ? btn('ad', '📋 Visa annonsen') : btn('sell', '🏷️ Sälj hemmet', ownHouses().length ? '' : 'Ni behöver ett annat hus att flytta till'));
  } else {
    acts.push(btn('map', '📍 Visa i stan'));
    if (E.kind === 'tomt') { acts.push(btn('build', '🏗️ Bygg ett hus')); acts.push(btn('self', '🧱 Flytta hit och bygg själv')); }
    if (E.kind === 'hus') { acts.push(btn('move', '🚚 Flytta hit')); acts.push(btn('reno', '🔨 Renovera', cond >= 98 ? 'Redan i nyskick' : '')); }
    acts.push(btn('side', E.side ? `🧱 Riv ${esc(E.side.n.toLowerCase())}` : '🚗 Garage och uthus'));
    acts.push(A ? btn('ad', '📋 Visa annonsen') : btn('sell', '🏷️ Sälj'));
  }
  return `<div class="bo-card own"><img src="${pic}" alt=""><div><b>${isHem ? '🏠 Ert hem' : `${E.e} ${esc(E.n)}`}</b><small>${loc.e} ${esc(loc.n)} · tomt ${lotM2(i)} m²${def ? ` · ${defM2(def)} m² boyta` : ''}${E && E.side ? ` · ${esc(E.side.n)}` : ''}</small>
    <span class="bo-pr">Värdering <b>${kr(val)}</b></span>${cond != null ? `<small>${condWord(cond)} (${Math.round(cond)}/100)</small>` : ''}<div class="bo-acts">${acts.join('')}</div></div></div>`;
}
function mkModal(tab, adId) {
  if (!G) return; boInit();
  if (tab) MK.tab = tab; if (adId != null) { MK.ad = adId; return mkAd(adId); }
  const B = bo(), sale = B.ads.filter(A => A.st === 'open' && A.by !== 'fam'), mine = B.ads.filter(A => A.st === 'open' && A.by !== 'fam' && A.bids.some(b => b.w === 'fam'));
  const own = Object.entries(city().own || {}).filter(([, E]) => E.kind === 'hus' || E.kind === 'tomt');
  const done = B.ads.filter(A => A.st === 'klar' && A.win && (A.win.w === 'fam' || A.bids.some(b => b.w === 'fam') || A.by === 'fam'));
  let body = '';
  if (MK.tab === 'sale') body = sale.length ? sale.map(mkCard).join('') : '<p class="sub">Inget är till salu just nu. Nya tomter och hus kommer ut efter hand.</p>';
  else if (MK.tab === 'bud') body = (mine.length ? mine.map(mkCard).join('') : '<p class="sub">Ni har inga pågående bud.</p>') + (done.length ? `<h4>Avslutade</h4>${done.slice(-5).reverse().map(A => `<p class="sub">${A.win.w === 'fam' ? '✅ Ni köpte' : A.by === 'fam' ? '🤝 Ni sålde' : '❌ Ni förlorade'} ${esc(boTitle(A))} · ${kr(A.win.a)}${A.win.w !== 'fam' && A.by !== 'fam' ? ` (${esc(A.win.n)})` : ''}</p>`).join('')}` : '');
  else body = mkOwnCard('hem', null) + own.map(([i, E]) => mkOwnCard(+i, E)).join('') + (own.length ? '' : '<p class="sub">Köp en tomt eller ett hus under Till salu. Lediga tomter i stan kan ni också fråga kommunen om.</p>');
  for (const A of B.ads) if (MK.tab === 'own' && A.by === 'fam') A.nb = 0;
  modal(`<h2>🏡 Mäklaren</h2><p class="sub">Ni har ${kr(G.money)}. Budgivningen avgörs när tiden går ut, och pengarna dras först om ni vinner.</p>
    <div class="chips bo-tabs"><button data-t="sale" class="${MK.tab === 'sale' ? 'on' : ''}">Till salu (${sale.length})</button><button data-t="bud" class="${MK.tab === 'bud' ? 'on' : ''}">Mina bud${mine.some(A => A.out) ? ' ❗' : ''}</button><button data-t="own" class="${MK.tab === 'own' ? 'on' : ''}">Mina bostäder${B.ads.some(A => A.st === 'open' && A.by === 'fam' && A.nb) ? ' ❗' : ''}</button></div>
    <div class="bo-list">${body}</div><div class="row end"><button id="bo-x">Stäng</button></div>`, 'bo-modal');
  $$('#mbox .bo-tabs [data-t]').forEach(b => b.onclick = () => mkModal(b.dataset.t));
  $$('#mbox [data-ad]').forEach(b => b.onclick = () => mkModal(null, +b.dataset.ad));
  $$('#mbox [data-o]').forEach(b => b.onclick = () => mkOwnAct(b.dataset.o, b.dataset.i === 'hem' ? 'hem' : +b.dataset.i));
  $('#bo-x').onclick = closeModal;
}
function mkAd(id) {
  const A = bo().ads.find(x => x.id === id); if (!A) return mkModal('sale');
  const room = typeof lanBidRoom === 'function' ? lanBidRoom(A) : G.money, lo = typeof lanOffer === 'function' && lanOffer(A);
  const F = adFacts(A), I = BO_LOC[A.loc], top = boTop(A), min = top ? top.a + boStep(top.a) : A.ask, open = A.st === 'open';
  A.out = 0; if (A.by === 'fam') A.nb = 0;
  const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  const hist = A.bids.slice(-6).reverse().map(b => `<li class="${b.w === 'fam' ? 'me' : ''}"><b>${kr(b.a)}</b> ${esc(b.n)} <small>${clockStr(b.t)}${dayOf(b.t) !== dayOf() ? ` · ${WEEKDAYS[weekday(b.t)].slice(0, 3)}` : ''}</small></li>`).join('');
  let actions = '';
  if (open && A.by !== 'fam') {
    const steps = [min, r500(Math.max(min, (top ? top.a : A.ask) * 1.05)), r500(Math.max(min, (top ? top.a : A.ask) * 1.1))].filter((v, k, a) => a.indexOf(v) === k);
    actions = `<p class="sub">${top && top.w === 'fam' ? '✅ Ni har det högsta budet.' : `Lägsta bud just nu: <b>${kr(min)}</b>.`} Ni har ${kr(G.money)}.${lo ? ` Med lånelöftet kan ni bjuda upp till <b>${kr(room)}</b>.` : ' Ansök om lånelöfte i Banken för att kunna bjuda mer.'}</p>
      <div class="row bo-bids">${steps.map(v => `<button data-b="${v}" ${room < v ? 'disabled' : ''} class="${v === min ? 'primary' : ''}">Bjud ${kr(v)}</button>`).join('')}</div>
      <div class="row bo-bids"><input id="bo-amt" type="number" inputmode="numeric" step="500" min="${min}" value="${min}"><button id="bo-own">Eget bud</button></div>`;
  } else if (open && A.by === 'fam') {
    const dests = A.slot === 'hem' ? ownHouses() : [];
    actions = top ? `<p class="sub">Högsta budet är ${kr(top.a)} från ${esc(top.n)}.${A.slot === 'hem' ? ' När ni säljer flyttar ni till ett av era andra hus.' : ''}</p>
      ${A.slot === 'hem' ? `<div class="row bo-bids">${dests.map(d => `<button data-acc="${d.i}" class="primary">Sälj och flytta till ${esc(d.E.n.toLowerCase())}</button>`).join('')}</div>` : '<div class="row bo-bids"><button data-acc="1" class="primary">Acceptera budet</button></div>'}`
      : '<p class="sub">Inga bud än. Spekulanterna hör av sig under dagen.</p>';
    actions += '<div class="row bo-bids"><button id="bo-del">Ta bort annonsen</button></div>';
  } else actions = `<p class="sub">Budgivningen är avslutad${A.win ? `: ${esc(A.win.n)} köpte för ${kr(A.win.a)}` : ''}.</p>`;
  modal(`<h2>${A.kind === 'tomt' ? '🌱 Tomt' : '🏡 Hus'} · ${I.e} ${esc(I.n)}</h2><img class="bo-big" src="${adPic(A)}" alt="">
    <p class="sub">${esc(I.d)}</p>
    <div class="tsum">${row('Läge', `${I.e} ${esc(I.n)}`)}${row('Tomt', `${F.m2} m²`)}${F.bo ? row('Boyta', `${F.bo} m²`) : ''}${F.cond != null ? row('Skick', `${condWord(F.cond)} (${F.cond}/100)`) : ''}${row('Värdering', kr(A.val))}${row('Utgångspris', kr(A.ask))}${row('Säljare', esc(A.who))}${A.by !== 'fam' && open ? row('Budgivningen', leftStr(A)) : ''}</div>
    <h4>Bud${top ? ` · högsta ${kr(top.a)}` : ''}</h4>${hist ? `<ul class="bo-hist">${hist}</ul>` : '<p class="sub">Inga bud än.</p>'}
    ${actions}<div class="row end"><button id="bo-back">Tillbaka</button></div>`, 'bo-modal');
  $$('#mbox [data-b]').forEach(b => b.onclick = () => { boPlayerBid(A, +b.dataset.b); mkAd(id); });
  const ob = $('#bo-own'); if (ob) ob.onclick = () => { boPlayerBid(A, Math.round(+$('#bo-amt').value || 0)); mkAd(id); };
  $$('#mbox [data-acc]').forEach(b => b.onclick = () => { boAccept(A, A.slot === 'hem' ? +b.dataset.acc : null); if (A.st !== 'open') mkModal('own'); });
  const del = $('#bo-del'); if (del) del.onclick = () => { A.st = 'klar'; A.done = G.t; A.win = null; boDirty(); mkModal('own'); };
  $('#bo-back').onclick = () => mkModal();
}
function mkSellModal(i) {
  const val = i === 'hem' ? homeVal() : slotVal(i), st = MK.sell = MK.sell && MK.sell.i === i ? MK.sell : { i, k: 'mid' };
  const P = { low: [.9, 'Lågt pris – fler spekulanter'], mid: [1, 'Värderingen'], high: [1.15, 'Högt pris – färre spekulanter'] };
  modal(`<h2>🏷️ Sälj ${i === 'hem' ? 'hemmet' : esc(city().own[i].n.toLowerCase())}</h2><p class="sub">Mäklaren värderar efter läge, storlek och skick: <b>${kr(val)}</b>. Renovera först om ni vill få mer betalt.${i === 'hem' ? ' När ni har sålt flyttar ni till ett av era andra hus, och möblerna följer med.' : ''}</p>
    <div class="chips">${Object.entries(P).map(([k, [m, n]]) => `<button data-k="${k}" class="${st.k === k ? 'on' : ''}">${n}<br><b>${kr(r500(val * m))}</b></button>`).join('')}</div>
    <p class="sub">Spekulanterna lägger bud under ett par dagar. Ni väljer själva om ni vill acceptera.</p>
    <div class="row end"><button id="bo-no">Avbryt</button><button id="bo-yes" class="primary">Lägg ut till salu</button></div>`, 'bo-modal');
  $$('#mbox .chips [data-k]').forEach(b => b.onclick = () => { st.k = b.dataset.k; mkSellModal(i); });
  $('#bo-no').onclick = () => mkModal('own');
  $('#bo-yes').onclick = () => { const A = boSell(i, r500(val * P[st.k][0])); if (A) { toast('Annonsen ligger ute. Buden kommer i Mäklaren.', '🏷️'); news('🏷️', `Familjen ${G.name} säljer ${boTitle(A).replace('ert hem', 'sitt hus')}.`); } mkModal('own'); };
}
// uthus: garage, förråd, växthus och gäststuga
const UTHUS = {
  garage: { n: 'Garage', e: '🚗', d: 'Plats för bilen, en arbetsbänk och däcken.', def: { w: 4, d: 6, H: 74, ext: '#d9d4cc', paint: '#e8e4dc', floor: '#a3a3ad', roof: ['flat', '#6b6b78'], doors: [{ side: 's', at: 2, hw: 1.25, port: 1, z1: 54 }], noWin: ['s'], win: { w: .8, step: 1.6, z0: 28, z1: 52 }, objs: [['arbetsbank', .15, .15], ['forradshylla', .15, 1.3, 1], ['dackstapel', 2.9, .15], ['cykel', 2.85, 2.4, 3]] } },
  forrad: { n: 'Förråd', e: '📦', d: 'Litet förråd för cyklar, verktyg och trädgårdssaker.', def: { w: 3, d: 3, H: 64, ext: '#c0392b', paint: '#e8e4dc', floor: '#a3a3ad', roof: ['gable', '#3b3b48'], doors: [{ side: 's', at: 1.5, hw: .45 }], objs: [['forradshylla', .1, .1], ['cykel', 1.9, .2]] } },
  vaxthus: { n: 'Växthus', e: '🪴', d: 'Ljust glashus med blommor och plantor.', def: { w: 4, d: 3, H: 64, ext: '#dff3ea', paint: '#eef8f2', floor: '#9c784f', roof: ['gable', '#cfeee0'], doors: [{ side: 's', at: 2, hw: .45, glass: true }], objs: [['blomsterhylla', .1, .1], ['vaxt', 3, .1], ['vaxt', 3, 1.9]] } },
  gaststuga: { n: 'Gäststuga', e: '🛏️', d: 'Liten stuga med säng för gäster.', def: { w: 5, d: 4, H: 72, ext: '#e9a37a', paint: '#fbf3e4', floor: '#e9c08a', roof: ['gable', '#8a4a3b'], doors: [{ side: 's', at: 2.5, hw: .45 }], objs: [['sang1', .1, .1], ['nattduksbord', 1.15, .1], ['golvlampa', 4, .1]] } }
};
const uthusPr = def => r500(husPrice(def) * .5);
function mkSideModal(i) {
  const C = city(), E = C.own[i], L = HOME_SLOTS[i], main = E.kind !== 'tomt' ? E.def : null;
  if (E.side) { if (hh().some(s => s.awayKind === 'stad' && s.trip && s.trip.p === ownId(i))) { toast('Någon i familjen är där just nu.', '🚫'); return; } toast(`${E.side.n} är rivet.`, '🧱'); E.side = null; boDirty(); return mkModal('own'); }
  const row = ([k, U]) => { const pr = uthusPr(U.def), fit = !main || main.w + U.def.w + 3 <= lotSize(L)[0], why = !fit ? 'Får inte plats bredvid huset' : G.money < pr ? 'Inte tillräckligt med pengar' : '';
    return `<button class="cplace ${why ? 'dis' : ''}" data-u="${k}" ${why ? 'disabled' : ''}><span>${U.e}</span><b>${U.n}</b><small>${esc(why || U.d)}</small><small>${kr(pr)}</small></button>`; };
  modal(`<h2>🚗 Garage och uthus</h2><p class="sub">Ett uthus byggs vid tomtens kant, bredvid huset.</p><div class="cplaces">${Object.entries(UTHUS).map(row).join('')}</div><div class="row end"><button id="bo-no">Tillbaka</button></div>`, 'bo-modal');
  $('#bo-no').onclick = () => mkModal('own');
  $$('#mbox [data-u]').forEach(b => b.onclick = () => { const U = UTHUS[b.dataset.u], pr = uthusPr(U.def); if (!spend(pr)) return; E.side = { k: b.dataset.u, n: U.n, def: JSON.parse(JSON.stringify(U.def)) }; E.pr = (E.pr || 0) + pr; boDirty(); sfx('pop'); toast(`${U.n} är byggt!`, U.e); mkModal('own'); });
}
function mkOwnAct(k, i) {
  const C = city(), E = i === 'hem' ? null : C.own[i];
  if (k === 'sell') return mkSellModal(i);
  if (k === 'ad') { const A = boAdOn(i); return A ? mkModal(null, A.id) : null; }
  if (k === 'reno') {
    const cond = renoCond(i), base = renoBase(i), cost = boRenoCost(cond, base), gain = boRenoGain(cond, base);
    modal(`<h2>🔨 Renovera</h2><p class="sub">Huset är ${condWord(cond).toLowerCase()} (${Math.round(cond)}/100). En renovering gör det som nytt och höjer värdet med ungefär ${kr(gain)}.</p>
      <div class="tsum"><div><span>Kostnad</span><b>${kr(cost)}</b></div></div><div class="row end"><button id="bo-no">Avbryt</button><button id="bo-yes" class="primary" ${G.money < cost ? 'disabled' : ''}>Renovera</button></div>`, 'bo-modal');
    $('#bo-no').onclick = () => mkModal('own'); $('#bo-yes').onclick = () => { boRenovate(i); mkModal('own'); }; return;
  }
  if (k === 'map') { closeModal(); if (typeof telClose === 'function' && TEL.open) telClose(); const L = HOME_SLOTS[i], [px, py] = iso((L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2); R.camT = { x: px, y: py }; R.cam.z = Math.min(R.cam.z, .6); return; }
  if (k === 'build') { closeModal(); if (typeof telClose === 'function' && TEL.open) telClose(); return ownModal(i); }
  if (k === 'side') return mkSideModal(i);
  if (k === 'move' || k === 'self') {
    const st = MK.mv = MK.mv || { keep: true };
    modal(`<h2>🚚 ${k === 'self' ? 'Flytta till tomten' : 'Flytta hit'}</h2><p class="sub">${k === 'self' ? 'Ni flyttar till den tomma tomten och bygger ert hus själva i Bygga-läget.' : `Ni flyttar in i ${esc(E.n.toLowerCase())}.`} Ert nuvarande hus står kvar på tomten ${esc(BO_LOC[lotLoc(i)].n.toLowerCase())} och är fortfarande ert, så ni kan sälja det sen.</p>
      <div class="chips"><button data-k="1" class="${st.keep ? 'on' : ''}">📦 Ta med möblerna</button><button data-k="0" class="${st.keep ? '' : 'on'}">🛋️ Lämna möblerna kvar</button></div>
      <div class="row end"><button id="bo-no">Avbryt</button><button id="bo-yes" class="primary">Flytta!</button></div>`, 'bo-modal');
    $$('#mbox .chips [data-k]').forEach(b => b.onclick = () => { st.keep = b.dataset.k === '1'; mkOwnAct(k, i); });
    $('#bo-no').onclick = () => mkModal('own');
    $('#bo-yes').onclick = () => { closeModal(); if (typeof telClose === 'function' && TEL.open) telClose(); if (boMoveTo(i, st.keep, false) && k === 'self') setTimeout(() => setMode('build'), 500); };
  }
}

// ---- i stan: tryck på en tomt ---------------------------------------------------------------------------------
function lotMenu(i, sx, sy) {
  const s = slotInfo(i), loc = BO_LOC[lotLoc(i)], A = boAdOn(i), info = { n: `${loc.e} ${loc.n} · ${lotM2(i)} m²`, e: '📏', dis: true, fn: () => { } };
  if (A) { showMenu(sx, sy, `🪧 Till salu: ${A.kind === 'tomt' ? 'tomt' : 'hus'}`, [info, { n: `${boTop(A) ? 'Högsta bud' : 'Utgångspris'} ${kr(boTop(A) ? boTop(A).a : A.ask)}`, e: '🏷️', dis: true, fn: () => { } }, { n: 'Visa i Mäklaren', e: '🏡', fn: () => mkModal(null, A.id) }]); return true; }
  if (s.k === 'egen' && s.E.kind === 'tomt' && !s.E.side) { showMenu(sx, sy, '🌱 Er tomt', [info, { n: 'Bygg ett hus här…', e: '🏗️', fn: () => ownModal(i) }, { n: 'Garage och uthus…', e: '🚗', fn: () => mkSideModal(i) }, { n: 'Mina bostäder', e: '🏡', fn: () => mkModal('own') }]); return true; }
  if (s.k === 'ledig' || s.k === 'privat') {
    const who = s.k === 'privat' ? s.o.n : 'kommunen', ask = bo().askT && bo().askT[i] > G.t;
    showMenu(sx, sy, `🪧 Tomt · ägs av ${who}`, [info, { n: `Värdering ${kr(lotVal(i))}`, e: '💰', dis: true, fn: () => { } }, { n: ask ? 'Ägaren vill inte sälja just nu' : 'Fråga om tomten är till salu', e: '✉️', dis: ask, fn: () => boAsk(i) }]);
    return true;
  }
  if (s.k === 'tomthus') return false;
  return false;
}
function boAsk(i) {
  const B = bo(), o = B.lot[i], val = lotVal(i);
  if (o && chance(.45)) { B.askT = B.askT || {}; B.askT[i] = G.t + 3 * 1440; toast(`${o.n} vill inte sälja tomten just nu.`, '✉️'); return; }
  const A = boAd({ slot: i, kind: 'tomt', by: o ? 'npc' : 'kommun', who: o ? o.n : 'Kommunen', val, ask: r500(val * (o ? 1.1 : 1)), days: 1 });
  toast(`${o ? o.n : 'Kommunen'} lägger ut tomten till salu. Budgivningen pågår till i morgon kväll.`, '🪧');
  mkModal(null, A.id);
}
// egna hus i stan: flytta, renovera och sälja direkt från platsens meny
{ const _pm = placeMenu; placeMenu = function (id, sx, sy) {
  const P = PLACES[id]; if (!P || P.own == null) return _pm.apply(this, arguments);
  const i = P.own, E = (city().own || {})[i];
  const _sm = showMenu; showMenu = function (x, y, title, items) { if (E && E.kind === 'hus') items.push({ n: 'Flytta hit…', e: '🚚', fn: () => mkOwnAct('move', i) }); items.push({ n: 'Mäklaren: sälj eller renovera', e: '🏡', fn: () => mkModal('own') }); return _sm.call(this, x, y, title, items); };
  try { return _pm.apply(this, arguments); } finally { showMenu = _sm; }
}; }
// tomma hus och tomter till salu i stan
{ const _ba = bldAll; bldAll = function () {
  const v0 = BLD.ver, L = _ba.apply(this, arguments); if (BLD.ver === v0 || !G || !G.city) return L;
  for (const i of Object.keys(bo().vac)) { try { const h = vacantH(i); for (const B of [bldHome(h), bldGarage(h)]) { B.ref = { k: 'deco', id: 'tomhus:' + i }; B.o1 = bldObjs(B); B.o2 = bldObjs(B, B.objs2); B.oy = bldYard(B); L.push(B); } } catch (e) { console.warn('vac', i, e); } }
  for (const i of stamSlots()) { try { const h = stamH(i); for (const B of [bldHome(h), bldGarage(h)]) { B.ref = { k: 'deco', id: 'stam:' + i }; B.o1 = bldObjs(B); B.o2 = bldObjs(B, B.objs2); B.oy = bldYard(B); L.push(B); } } catch (e) { console.warn('stam', i, e); } }
  return L;
}; }
{ const _el = emptyLots; emptyLots = function (list) {
  _el.apply(this, arguments);
  if (!G || !G.city) return;
  const ref = { k: 'deco' }, sign = (L, txt, col) => {
    const sx = (L.x0 + L.x1) / 2 + (bo().vac[HOME_SLOTS.indexOf(L)] ? 5 : 0), sy = L.face > 0 ? L.y1 - 1.2 : L.y0 + 1.2;
    P1(list, ref, sx - .5, sy - .2, sx + .5, sy + .2, 60, c => {
      for (const px of [sx - .4, sx + .4]) drawBox(c, px - .04, sy - .04, 0, px + .04, sy + .04, 34, '#8a5a3b');
      drawBox(c, sx - .55, sy - .05, 22, sx + .55, sy + .05, 40, '#fff');
      const [tx, ty] = iso(sx, sy + .06, 31); c.fillStyle = col; c.font = '800 8px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText(txt, tx, ty);
    });
  };
  HOME_SLOTS.forEach((L, i) => { const A = boAdOn(i), E = (city().own || {})[i]; if (A) sign(L, A.by === 'fam' ? 'SÄLJES' : 'TILL SALU', '#e2553f'); else if (E && E.kind === 'tomt' && !E.side) sign(L, 'ER TOMT', '#2f8f5b'); else if (bo().lot[i]) sign(L, 'PRIVAT', '#6b6b78'); });
  // bryggan och ekan vid sjön
  const bx = -62.5, by0 = LAKE.y + LAKE.ry - 1.4;
  P1(list, ref, bx - .7, by0 - 5, bx + .7, by0 + 1.5, 14, c => { drawBox(c, bx - .6, by0 - 5, 4, bx + .6, by0 + 1.5, 8, '#b5865a'); for (let k = 0; k < 4; k++) drawBox(c, bx - .65, by0 - 4.8 + k * 1.8, 0, bx - .5, by0 - 4.65 + k * 1.8, 6, '#6b3f26'); });
  P1(list, ref, bx + 1, by0 - 4, bx + 3.4, by0 - 2.8, 12, c => { drawBox(c, bx + 1.1, by0 - 3.9, 0, bx + 3.3, by0 - 2.9, 7, '#e2553f', { top: '#8a4a3b' }); });
  for (let k = 0; k < 14; k++) { const a = hash(k, 91) * Math.PI * 2, rx = LAKE.x + Math.cos(a) * (LAKE.rx - .6), ry = LAKE.y + Math.sin(a) * (LAKE.ry - .4); if (Math.abs(rx - bx) < 3) continue; P1(list, ref, rx - .2, ry - .2, rx + .2, ry + .2, 24, c => { for (let j = 0; j < 4; j++) drawBox(c, rx - .2 + j * .12, ry - .02, 0, rx - .16 + j * .12, ry + .02, 14 + hash(j, k) * 10, '#4f7a3a'); }); }
}; }
// stadsrutan: Mäklaren i stället för att leta TILL SALU-skyltar
{ const _cm = cityModal; cityModal = function () {
  _cm.apply(this, arguments);
  const b = $('#c-own'); if (b) { b.textContent = '🏡 Mäklaren'; b.onclick = () => mkModal('sale'); }
}; }

// ---- mobilen ---------------------------------------------------------------------------------------------------
TEL_IC.maklare = '<path d="M4 11.5L12 5l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/><path d="M16 4.5h3v3"/>';
TEL_APPS.push({ id: 'maklare', n: 'Mäklaren', c: '#c2410c', open: () => mkModal() });
{ const _an = telAppN; telAppN = function (id) { return id === 'maklare' ? boAlerts() : _an.apply(this, arguments); }; }
