/* Liv_Sim 2 – köpa hela huset Granvägen 4 och appen Mina fastigheter.
   - Lägenheterna kan bara hyras. Det enda som går att köpa är hela huset, som ibland är till salu i Mäklaren
     under fliken Fastigheter (ungefär var fjärde vecka), med budgivning mot andra köpare och bolån från Banken.
   - Ägaren får appen Mina fastigheter: lägenheterna med hyresgäst, hyra och om hyran är betald, ändra hyran,
     hyra ut en ledig lägenhet till en av 2–3 sökande, säga upp en hyresgäst och laga fel i huset.
   - Felen hör ihop med det som syns i världen: klottret på fasaden, den trasiga lampan vid porten 4B och
     vattenläckor i lägenheter som redan har en fuktfläck i toataket.
   - Ägaren får inte bygga om lägenheterna eller röra hyresgästernas möbler. Ägaren kan bo i en lägenhet utan hyra.
   - Huset kan säljas igen, och hyresgästerna bor kvar hos den nya ägaren.
   Sparas i G.gv: own { day, price, paid, skuld, sok, log }, sale (annonsen), next (nästa annonsdag), agare,
   hus { klotter, lampa, lacka } och rent { lägenhet: hyra }. */
'use strict';

const GF = {
  avk: .0138,          // direktavkastning per år (levnadsår = vecka, ger samma pris som förut, ca 130 000 kr): driftnettot delat med priset. Hyreshus i Sverige ligger på ca 3–5 %,
                       // äldre och slitna hus på mindre orter lite högre. Priset räknas fram ur den (se GF_PRIS nedan)
  var: 28,             // dagar mellan annonserna (var fjärde vecka)
  dagar: 3,            // så länge budgivningen pågår
  drift: 1000,         // fasta kostnader per vecka: värme, el och vatten (ingår i hyran), sophämtning, städning, försäkring och fastighetsskatt
  perLgh: 90,          // underhåll per lägenhet och vecka. Totalt ca 55 % av hyrorna, som för svenska hyreshus
  lackaKost: 300,      // extra kostnad varje vecka som en läcka står olagad
  bolag: ['Fastighets AB Kvarnen', 'Hyreshus i Stan AB', 'Bostadsbolaget Norrsken', 'Granbacken Förvaltning AB', 'Stenhus Invest AB'],
  fel: {
    klotter: { n: 'Klotter på fasaden', e: '🖌️', kost: 1500, d: 'Någon har sprejat på fasaden vid porten. Hyresgästerna tycker att huset ser stökigt ut.' },
    lampa: { n: 'Trasig lampa vid porten 4B', e: '💡', kost: 600, d: 'Lampan över porten 4B är trasig, så det är mörkt i entrén på kvällarna.' },
    lacka: { n: 'Vattenläcka', e: '💧', kost: 4000, d: 'Det läcker från röret i toataket. Fukten sprider sig och hyresgästen är orolig.' }
  }
};
// priset för ett fullt uthyrt hus med normal hyra: driftnettot för ett år (hyror minus kostnader) / direktavkastningen.
// 12 lägenheter ger ca 3 870 kr i veckan, kostnaderna ca 2 080 kr, och ett år är ett levnadsår (en vecka): ca 1 790 kr / 1,38 % ≈ 130 000 kr.
const GF_PRIS = r500((GV.apts.reduce((a, A) => a + gvBaseRent(A), 0) - GF.drift - GF.perLgh * GV.apts.length) * LAN_YEAR / 7 / GF.avk);
const GF_SLOT = 'granvagen';
const GF_DEF = 'Granvägens Fastigheter AB';

// ---- hjälpare ---------------------------------------------------------------------------------------------------
const gfOwn = () => !!(G && G.gv && G.gv.own);
const gfHus = () => { const S = gvS(); if (!S.hus) S.hus = { klotter: 1, lampa: 1, lacka: null }; return S.hus; };
const gfBase = A => gvBaseRent(A);
const gfRatio = A => gvRentOf(A) / gfBase(A);
const gfTenants = () => GV.apts.filter(A => gvS().occ[A.id] && gvS().apt !== A.id);
const gfRentSum = () => gfTenants().reduce((a, A) => a + gvRentOf(A), 0);
function gfFel() {
  const H = gfHus(), L = [];
  if (H.klotter) L.push({ k: 'klotter', ...GF.fel.klotter });
  if (H.lampa) L.push({ k: 'lampa', ...GF.fel.lampa });
  if (H.lacka) { const A = gvApt(H.lacka.id); L.push({ k: 'lacka', ...GF.fel.lacka, n: `Vattenläcka i lgh ${A.lnr}`, A }); }
  return L;
}
const gfDrift = () => GF.drift + GF.perLgh * GV.apts.length + (gfHus().lacka ? GF.lackaKost : 0);
// värdering: fler uthyrda lägenheter, rimliga hyror och ett välskött hus är värt mer
function gfVal() {
  const let_ = gfTenants().length / GV.apts.length, rr = clamp(GV.apts.reduce((a, A) => a + gfRatio(A), 0) / GV.apts.length, .85, 1.2);
  return r500(GF_PRIS * (.88 + .12 * let_) * (.7 + .3 * rr) * (1 - .03 * gfFel().length));
}
const gfWho = () => gfOwn() ? `Familjen ${G.name}` : (G && G.gv && G.gv.agare) || GF_DEF;
// hyresvärdens namn i breven och på räkningarna följer ägaren
Object.defineProperty(GV_HYRA, 'from', { get: () => G && G.gv ? gfWho() : GF_DEF, configurable: true });

// ägaren bor gratis: ingen hyra och ingen deposition för den egna lägenheten
{
  const H = RAK.types.hyra, w0 = H.when;
  H.when = c => !(gfOwn() && G.gv.apt) && (!w0 || w0(c));
  const _dp = gvDep; gvDep = function () { return gfOwn() ? 0 : _dp.apply(this, arguments); };
}
// klottret och lampan syns på huset tills ägaren lagar dem
{ const _gl = gvLayout; gvLayout = function () { const L = _gl.apply(this, arguments), H = G && G.gv && G.gv.hus; if (H && !H.klotter) L.tags = []; if (H && !H.lampa) L.broken = []; return L; }; }

// ---- annonsen och budgivningen ------------------------------------------------------------------------------------
function gfBidders(A) {
  const n = 2 + Math.floor(Math.random() * 2), used = new Set();
  return Array.from({ length: n }, (_, k) => {
    let w = pick(GF.bolag); while (used.has(w) || w === G.gv.agare) w = pick(GF.bolag); used.add(w);
    return { id: 'f' + k, n: w, max: r500(A.val * (.9 + Math.random() * .2)) };
  });
}
function gfAdNew(by, ask) {
  const S = gvS(), val = gfVal();
  const A = { id: 'gv', kind: 'bo', slot: GF_SLOT, by, t0: G.t, end: (dayOf() + GF.dagar) * 1440 + 19 * 60, val, ask: ask || r500(val * (.95 + Math.random() * .08)), bids: [], st: 'open', who: gfWho() };
  A.ib = gfBidders(A);
  S.sale = A;
  if (by !== 'fam') news('🏢', `Hela huset Granvägen 4 är till salu, utgångspris ${kr(A.ask)}. Budgivningen pågår i ${GF.dagar} dagar.`);
  if (by !== 'fam') toast(`Hela huset Granvägen 4 är till salu i Mäklaren under Fastigheter.`, '🏢');
  return A;
}
const gfAd = () => { const A = G && G.gv && G.gv.sale; return A && A.st === 'open' ? A : null; };
function gfBid(a) {
  const A = gfAd(); if (!A || A.by === 'fam') return;
  const top = boTop(A), min = top ? top.a + boStep(top.a) : A.ask;
  if (a < min) { toast(`Budet måste vara minst ${kr(min)}.`, '🔨'); return; }
  if (lanBidRoom(A) < a) { toast(`Ni har inte råd att bjuda ${kr(a)}. Ansök om ett lånelöfte för bolån i Banken.`, '💸'); sfx('fail'); return; }
  A.bids.push({ w: 'fam', n: 'Ni', a, t: G.t }); A.out = 0;
  if (A.end - G.t < 180) A.end = G.t + 180;
  sfx('pop'); toast(`Ni bjöd ${kr(a)} på Granvägen 4.`, '🔨');
}
function gfHour() {
  const A = gfAd(); if (!A) return;
  if (A.by !== 'fam' && G.t >= A.end) return gfClose(A);
  const h = hourOf(); if (h < 8 || h >= 22) return;
  if (A.by === 'fam' && G.t - A.t0 > 2 * 1440) return;
  const top = boTop(A), next = top ? top.a + boStep(top.a) : A.ask;
  for (const b of A.ib.slice().sort(() => Math.random() - .5)) {
    const want = top ? next : Math.min(A.ask, r500(b.max * .97));
    if ((top && top.w === b.id) || b.max < want || (!top && want < A.ask * .9) || !chance(top ? .3 : .2)) continue;
    const prev = top; A.bids.push({ w: b.id, n: b.n, a: want, t: G.t });
    if (A.by !== 'fam' && A.end - G.t < 180) A.end = G.t + 180;
    if (prev && prev.w === 'fam') { A.out = 1; toast(`${b.n} bjöd över er på Granvägen 4: ${kr(want)}.`, '🔨'); }
    if (A.by === 'fam') { A.nb = (A.nb || 0) + 1; toast(`Nytt bud på Granvägen 4: ${kr(want)} från ${b.n}.`, '🏷️'); }
    break;
  }
}
// bolånet: lånelöftet blir ett lån med huset som säkerhet
function gfFinance(A, amt) {
  const o = lanOffer(A); if (!o || G.money >= amt) return null;
  const need = Math.ceil((amt - Math.max(0, G.money - LAN_RES)) / 500) * 500, loan = Math.min(o.amt, need, Math.floor(amt * (1 - LT.bo.down) / 500) * 500);
  if (G.money + loan < amt) return null;
  const l = lanAdd('bo', loan, { term: o.term, fix: o.fix, joint: o.joint, obj: { slot: GF_SLOT }, val: amt, why: 'Köpet av hela huset Granvägen 4.' });
  delete lan().lofte[o.typ || 'bo'];
  lanNote('🔑', `Bolån på ${kr(loan)} betalades ut till säljaren. Kontantinsats ${kr(amt - loan)}.`);
  return l;
}
function gfClose(A) {
  A.st = 'klar'; A.done = G.t;
  const bids = A.bids.slice().sort((x, y) => y.a - x.a);
  let win = bids[0];
  if (win && win.w === 'fam' && G.money < win.a) gfFinance(A, win.a);
  if (win && win.w === 'fam' && G.money < win.a) { toast(`Ni hade inte råd med ${kr(win.a)} när budgivningen på Granvägen 4 avslutades. Huset gick till nästa budgivare.`, '💸'); win = bids.find(b => b.w !== 'fam'); }
  A.win = win || null;
  const S = gvS();
  if (!win) { S.next = dayOf() + Math.round(GF.var / 2); news('📉', 'Ingen köpte huset Granvägen 4. Det kommer ut till salu igen om ett par veckor.'); return; }
  if (win.w === 'fam') return gfBuy(win.a);
  if (A.bids.some(b => b.w === 'fam')) { toast(`${win.n} vann budgivningen på Granvägen 4 med ${kr(win.a)}.`, '🏢'); for (const s of hh()) addMood(s, 'budstrid'); }
  S.agare = win.n; S.next = dayOf() + GF.var;
  news('🏢', `${win.n} köpte huset Granvägen 4 för ${kr(win.a)}.`);
  logEv(`${win.n} köpte huset Granvägen 4 för ${kr(win.a)}.`);
}
function gfBuy(amt) {
  const S = gvS();
  G.money -= amt; moneyFx(-amt);
  S.own = { day: dayOf(), price: amt, paid: {}, skuld: {}, sok: {}, log: [] };
  S.next = null; S.app = null; S.won = null; S.notice = null;
  if (S.dep) { earn(S.dep); S.dep = 0; }   // depositionen betalar man inte till sig själv
  gfHus();
  for (const s of hh()) addMood(s, 'gf_agare');
  rakLetter({ id: 0, from: 'Mäklaren' }, 'gfKopt', { amt, n: gfTenants().length, rent: gfRentSum() });
  logEv(`Familjen ${G.name} köpte hela huset Granvägen 4 för ${kr(amt)}.`);
  news('🏢', `Familjen ${G.name} är ny ägare till Granvägen 4. Hyresgästerna bor kvar.`);
  if (typeof chron === 'function') chron('🏢', `Familjen köpte hela hyreshuset Granvägen 4 och blev hyresvärd.`, 15);
  toast('Grattis! Ni äger nu hela huset Granvägen 4. Öppna Mina fastigheter i telefonen.', '🔑');
  gvDirty(); if (typeof boDirty === 'function') boDirty();
}
// sälja huset: hyresgästerna bor kvar, och bolånet betalas med pengarna
function gfSellStart() {
  if (!gfOwn() || gfAd()) return;
  const A = gfAdNew('fam', gfVal());
  toast(`Huset Granvägen 4 är ute till salu för ${kr(A.ask)}. Köparna lägger bud under de närmaste dagarna.`, '🏷️');
}
function gfSellAccept() {
  const A = gfAd(); if (!A || A.by !== 'fam') return;
  const top = boTop(A); if (!top) return;
  A.st = 'klar'; A.done = G.t; A.win = top;
  const S = gvS(); let left = top.a;
  for (const l of lanOn({ slot: GF_SLOT })) { const p = Math.min(left, l.left); l.left -= p; left -= p; if (l.left <= 0) lan().loans = lan().loans.filter(x => x !== l); else { l.obj = null; l.typ = 'rest'; } }
  earn(left);
  S.own = null; S.agare = top.n; S.next = dayOf() + GF.var;
  rakLetter({ id: 0, from: 'Mäklaren' }, 'gfSalt', { amt: top.a, who: top.n, net: left, me: S.apt ? gvApt(S.apt).lnr : 0, rent: S.apt ? gvRentOf(gvApt(S.apt)) : 0 });
  logEv(`Familjen ${G.name} sålde huset Granvägen 4 till ${top.n} för ${kr(top.a)}.`);
  news('🏢', `${top.n} köpte Granvägen 4 av familjen ${G.name}. Hyresgästerna bor kvar.`);
  if (S.apt) rak().auto.hyra = true;
  gvDirty(); if (typeof boDirty === 'function') boDirty();
}
function gfSellStop() { const A = gfAd(); if (A && A.by === 'fam') { A.st = 'klar'; A.done = G.t; A.win = null; } }

// ---- ägarens vecka: hyrorna kommer in, underhållet dras, och hyresgästerna reagerar --------------------------------
function gfPayRoll(A, k) { return hash(dayOf() * 13 + A.lnr + k, 911); }
function gfReli(o, A) { return o.pay ?? ({ skuld: .72, student: .88, billigt: .93 }[(gvFolk(A) || {}).grp] || .97); }
function gfWeek() {
  const S = gvS(), O = S.own; if (!O) return;
  O.paid = O.paid || {}; O.skuld = O.skuld || {};
  let inn = 0, back = 0, late = 0;
  for (const A of GV.apts) {
    const o = S.occ[A.id]; if (!o || S.apt === A.id) { delete O.paid[A.id]; continue; }
    const r = gvRentOf(A), q = gfRatio(A), p = clamp(gfReli(o, A) - (q > 1.2 ? (q - 1.2) * .8 : 0), .2, 1);
    // gamla skulder betalas ibland
    if (O.skuld[A.id] && gfPayRoll(A, 1) < .55) { back += O.skuld[A.id]; delete O.skuld[A.id]; }
    if (gfPayRoll(A, 2) < p) { inn += r; O.paid[A.id] = 'ok'; } else { O.skuld[A.id] = (O.skuld[A.id] || 0) + r; O.paid[A.id] = 'sen'; late++; }
    // för hög hyra: hyresgästen blir irriterad och flyttar kanske. Låg hyra: glad hyresgäst
    if (q > 1.12) {
      gvRel(o.n, -Math.round((q - 1.05) * 20));
      if (gfPayRoll(A, 3) < (q - 1.12) * 1.3) { gfOut(A, 'hyran'); continue; }
    } else if (q < .95) gvRel(o.n, 2);
  }
  // fel som inte lagas
  const H = gfHus(), ten = gfTenants();
  if (H.klotter) for (const A of ten) gvRel(S.occ[A.id].n, -1);
  if (H.lampa) for (const A of ten.filter(A => A.ent === 'B')) gvRel(S.occ[A.id].n, -1);
  if (H.lacka) {
    const A = gvApt(H.lacka.id), o = S.occ[A.id];
    if (o) { gvRel(o.n, -5); if (dayOf() - H.lacka.day >= 14 && gfPayRoll(A, 4) < .4) gfOut(A, 'lackan'); }
  }
  const ut = gfDrift(), net = inn + back - ut;
  O.log.unshift({ d: dayOf(), inn: inn + back, ut, late }); if (O.log.length > 8) O.log.length = 8;
  if (net >= 0) earn(net); else { G.money -= -net; moneyFx(net); }
  toast(`Mina fastigheter: hyror ${kr(inn + back)}, drift och underhåll ${kr(ut)}. Netto ${net >= 0 ? '+' : '−'}${kr(Math.abs(net))}.${late ? ` ${late} hyresgäst${late > 1 ? 'er' : ''} betalade inte i tid.` : ''}`, '🏢');
}
// en hyresgäst flyttar (för hög hyra, en läcka som aldrig lagas, eller uppsagd)
function gfOut(A, why) {
  const S = gvS(), o = S.occ[A.id]; if (!o) return;
  const P = gvFolk(A), nm = P ? gvFull(P) : o.n;
  S.occ[A.id] = '';
  if (S.own) { delete S.own.paid[A.id]; delete S.own.skuld[A.id]; delete S.own.sok[A.id]; }
  const txt = { hyran: `${nm} flyttade från lgh ${A.lnr}. Hyran blev för hög.`, lackan: `${nm} flyttade från lgh ${A.lnr} efter vattenläckan som aldrig lagades.`, upps: `${nm} har flyttat från lgh ${A.lnr} efter uppsägningen.` }[why];
  logEv(txt); toast(txt, '📦');
  gvDirty();
}
// fel som uppstår: nytt klotter på fasaden, lampan går sönder, en läcka där det redan är fuktigt
function gfFelDay() {
  const H = gfHus(), d = dayOf(), R = k => hash(d * 17 + k, 5151);
  if (!H.klotter && R(1) < .07) { H.klotter = 1; gvDirty(); if (gfOwn()) toast('Någon har klottrat på fasaden till Granvägen 4 i natt.', '🖌️'); }
  if (!H.lampa && R(2) < .04) { H.lampa = 1; gvDirty(); if (gfOwn()) toast('Lampan över porten 4B har gått sönder igen.', '💡'); }
  if (gfOwn() && !H.lacka && R(3) < .05) {
    const wet = GV.apts.filter(A => gvLook(A).slit.includes('fukt'));
    if (wet.length) { const A = wet[Math.floor(R(4) * wet.length)]; H.lacka = { id: A.id, day: d }; const o = gvS().occ[A.id]; toast(`Det läcker vatten i toataket i lgh ${A.lnr}${o ? ` hos ${o.n}` : ''}. Laga det i Mina fastigheter.`, '💧'); }
  }
}
function gfFix(k) {
  const H = gfHus(), F = GF.fel[k]; if (!gfOwn() || !F || !H[k]) return;
  if (!spend(F.kost)) return;
  const id = k === 'lacka' && H.lacka.id; H[k] = k === 'lacka' ? null : 0;
  const ten = gfTenants(), S = gvS();
  for (const A of k === 'lacka' ? ten.filter(A => A.id === id) : k === 'lampa' ? ten.filter(A => A.ent === 'B') : ten) gvRel(S.occ[A.id].n, k === 'lacka' ? 6 : 2);
  toast(`${F.e} ${k === 'klotter' ? 'Klottret är bortsanerat' : k === 'lampa' ? 'Lampan vid porten 4B är lagad' : 'Rörmokaren har lagat läckan'} för ${kr(F.kost)}.`, '🔧');
  logEv(`Familjen ${G.name} lät laga: ${F.n.toLowerCase()}.`);
  gvDirty();
}

// ---- sökande till lediga lägenheter ------------------------------------------------------------------------------------
const GF_INK = [['fast jobb', .98], ['timanställd', .9], ['studiemedel', .88], ['pension', .97], ['a-kassa', .8], ['försörjningsstöd', .75]];
function gfSok(A) {
  const S = gvS(), O = S.own, wk = Math.floor(dayOf() / 7);
  if (O.sok[A.id] && O.sok[A.id].wk === wk) return O.sok[A.id].list;
  const q = gfRatio(A), n = q > 1.4 ? 0 : q > 1.2 ? 1 : q > 1 ? 2 : 3, R = k => hash(wk * 31 + A.lnr * 7 + k, 6262);
  const used = new Set(Object.values(S.occ).filter(Boolean).map(o => o.n).concat(G.name));
  const typs = Object.keys(GV_INREDNING), list = [];
  for (let k = 0; k < n; k++) {
    const names = GV_NYA.filter(x => !used.has(x)); if (!names.length) break;
    const nm = names[Math.floor(R(k * 3) * names.length)]; used.add(nm);
    const typ = typs[Math.floor(R(k * 3 + 1) * typs.length)], ink = GF_INK[Math.floor(R(k * 3 + 2) * GF_INK.length)];
    list.push({ n: nm, typ, ink: ink[0], pay: Math.round(ink[1] * 100) / 100, f: GV_FNAMN[Math.floor(R(k * 3 + 5) * GV_FNAMN.length)] });
  }
  O.sok[A.id] = { wk, list };
  return list;
}
function gfLet(id, k) {
  const S = gvS(), A = gvApt(id); if (!gfOwn() || S.occ[id] || S.apt === id) return;
  const P = (S.own.sok[id] || {}).list && S.own.sok[id].list[k]; if (!P) return;
  S.occ[id] = { n: P.n, typ: P.typ, pay: P.pay }; gvFolk(A); S.occ[id].f = P.f;   // ålder och personlighet räknas fram, förnamnet från ansökan
  delete S.own.sok[id];
  toast(`${P.f} ${P.n} flyttar in i lgh ${A.lnr}. Hyran är ${kr(gvRentOf(A))} i veckan.`, '🔑');
  logEv(`${P.f} ${P.n} hyrde lgh ${A.lnr} på Granvägen 4 av familjen ${G.name}.`);
  gvDirty();
}
function gfEvict(id) {
  const S = gvS(), A = gvApt(id), o = S.occ[id]; if (!gfOwn() || !o) return;
  const P = gvFolk(A), nm = P ? gvFull(P) : o.n, owed = (S.own.skuld[id] || 0) >= gvRentOf(A) * 2;
  gvRel(o.n, -40);
  for (const B of gfTenants()) if (B.id !== id) gvRel(S.occ[B.id].n, owed ? -1 : -6);
  if (typeof repAdd === 'function') repAdd(owed ? -1 : -4, `Sade upp ${nm} på Granvägen 4`);
  news('🗣️', owed ? `Det pratas i trapphuset: ${nm} på Granvägen 4 blev uppsagd för obetald hyra.` : `Ryktet går: familjen ${G.name} kastade ut ${nm} från Granvägen 4. Grannarna är upprörda.`);
  gfOut(A, 'upps');
}
function gfRentSet(id, f) {
  const S = gvS(), A = gvApt(id), b = gfBase(A); if (!gfOwn()) return;
  S.rent = S.rent || {};
  const v = Math.round(clamp(f, .7, 1.6) * b / 10) * 10, old = gvRentOf(A);
  if (v === b) delete S.rent[id]; else S.rent[id] = v;
  const o = S.occ[id];
  if (o && v > old) gvRel(o.n, -Math.max(2, Math.round((v - old) / b * 30)));
  else if (o && v < old) gvRel(o.n, 3);
  gvDirty();
}

// ---- varje morgon och varje timme -----------------------------------------------------------------------------------
{
  const _gd = gvDay;
  gvDay = function () {
    _gd.apply(this, arguments);
    try {
      const S = gvS(), d = dayOf();
      gfFelDay();
      if (S.own && weekday() === 1) gfWeek();
      if (S.next == null && !S.own) S.next = d + 5 + Math.floor(hash(d, 707) * 10);
      if (!S.own && !gfAd() && d >= S.next) { gfAdNew('npc'); S.next = d + GF.var; }
    } catch (e) { console.warn(e); }
  };
  const _eh = evHour;
  evHour = function () { _eh.apply(this, arguments); if (G && G.gv && G.gv.sale && G.gv.sale.st === 'open') try { gfHour(); } catch (e) { console.warn('gfHour', e); } };
}

// ---- Mäklaren: fliken Fastigheter --------------------------------------------------------------------------------------
const gfRow = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
function gfTab() {
  const S = gvS(), A = gfAd(), ten = gfTenants().length;
  const facts = `12 ettor på ${GV_M2} m² i två trapphus · ${ten} uthyrda · hyror ${kr(gfRentSum())}/vecka · drift och underhåll ${kr(gfDrift())}/vecka`;
  let h = '';
  if (S.own) h = `<div class="bo-card own"><i class="gf-pic">🏢</i><div><b>🔑 Ni äger Granvägen 4</b><small>${facts}</small><span class="bo-pr">Värdering <b>${kr(gfVal())}</b></span>
    <small>Köpt dag ${S.own.day + 1} för ${kr(S.own.price)}.${A ? ` Till salu: ${A.bids.length} bud${boTop(A) ? `, högsta ${kr(boTop(A).a)}` : ''}.` : ''}</small>
    <div class="bo-acts"><button data-gf="app" class="primary">📱 Mina fastigheter</button>${A ? '<button data-gf="ad">📋 Visa annonsen</button>' : '<button data-gf="sell">🏷️ Sälj huset</button>'}</div></div></div>`;
  else if (A) {
    const top = boTop(A), mine = top && top.w === 'fam';
    h = `<button class="bo-card" data-gf="ad"><i class="gf-pic">🏢</i><div><b>Hela huset · Granvägen 4</b><small>${facts}</small>
      <span class="bo-pr">${top ? `Högsta bud <b>${kr(top.a)}</b>` : `Utgångspris <b>${kr(A.ask)}</b>`}</span><small>${leftStr(A)}</small>${mine ? '<i class="bo-tag lead">Ni leder</i>' : A.out ? '<i class="bo-tag out">Överbjuden</i>' : ''}</div></button>`;
  } else h = `<p class="sub">Inga hyreshus är till salu just nu. ${S.agare || GF_DEF} äger Granvägen 4, och huset brukar komma ut till salu ungefär var fjärde vecka${S.next != null ? ` (nästa gång om ca ${Math.max(1, S.next - dayOf())} dagar)` : ''}.</p>`;
  const last = S.sale && S.sale.st === 'klar' && S.sale.win && S.sale.bids.some(b => b.w === 'fam') ? `<h4>Senaste budgivningen</h4><p class="sub">${S.sale.win.w === 'fam' ? '✅ Ni köpte' : S.sale.by === 'fam' ? '🤝 Ni sålde' : '❌ Ni förlorade'} Granvägen 4 · ${kr(S.sale.win.a)}</p>` : '';
  return `<p class="sub">Lägenheterna går bara att hyra. Det som går att köpa är hela huset: då blir ni hyresvärd, får hyrorna och betalar underhållet.</p>` + h + last;
}
function gfAdModal() {
  const A = G.gv.sale; if (!A) return mkModal('fast');
  const open = A.st === 'open', top = boTop(A), min = top ? top.a + boStep(top.a) : A.ask, room = lanBidRoom(A), lo = lanOffer(A);
  if (open) { A.out = 0; if (A.by === 'fam') A.nb = 0; }
  const inn = gfRentSum(), ut = gfDrift(), price = top ? Math.max(min, top.a) : A.ask, loan = Math.round(price * (1 - LT.bo.down));
  const lc = lanCalc('bo', loan, lo ? lo.term : LT.bo.def, lo ? lo.fix : 0, lanScore().cs), li = Math.round(loan * lc.rate / 100);   // räntan per vecka (ett levnadsår)
  const hist = A.bids.slice(-6).reverse().map(b => `<li class="${b.w === 'fam' ? 'me' : ''}"><b>${kr(b.a)}</b> ${esc(b.n)} <small>${clockStr(b.t)}${dayOf(b.t) !== dayOf() ? ` · ${WEEKDAYS[weekday(b.t)].slice(0, 3)}` : ''}</small></li>`).join('');
  let act = '';
  if (open && A.by !== 'fam') {
    const steps = [min, r500(Math.max(min, (top ? top.a : A.ask) * 1.03)), r500(Math.max(min, (top ? top.a : A.ask) * 1.06))].filter((v, k, a) => a.indexOf(v) === k);
    act = `<p class="sub">${top && top.w === 'fam' ? '✅ Ni har det högsta budet.' : `Lägsta bud just nu: <b>${kr(min)}</b>.`} Ni har ${kr(G.money)}.${lo ? ` Med lånelöftet kan ni bjuda upp till <b>${kr(room)}</b>.` : ' Ansök om lånelöfte för bolån i Banken för att kunna bjuda.'}</p>
      <div class="row bo-bids">${steps.map(v => `<button data-gb="${v}" ${room < v ? 'disabled' : ''} class="${v === min ? 'primary' : ''}">Bjud ${kr(v)}</button>`).join('')}</div>
      <div class="row bo-bids"><input id="gf-amt" type="number" inputmode="numeric" step="500" min="${min}" value="${min}"><button id="gf-own">Eget bud</button></div>`;
  } else if (open) act = (top ? `<p class="sub">Högsta budet är ${kr(top.a)} från ${esc(top.n)}. Hyresgästerna bor kvar hos den nya ägaren.</p><div class="row bo-bids"><button id="gf-acc" class="primary">Acceptera budet</button></div>` : '<p class="sub">Inga bud än. Köparna hör av sig under dagarna.</p>') + '<div class="row bo-bids"><button id="gf-del">Ta bort annonsen</button></div>';
  else act = `<p class="sub">Budgivningen är avslutad${A.win ? `: ${esc(A.win.n)} köpte för ${kr(A.win.a)}` : ''}.</p>`;
  modal(`<h2>🏢 Hela huset · Granvägen 4</h2><p class="sub">Ett hyreshus i tre våningar med två trapphus (4A och 4B) och 12 ettor. Lägenheterna kan inte byggas om, och hyresgästerna bor kvar.</p>
    <div class="tsum">${gfRow('Lägenheter', `12 st, ${gfTenants().length} uthyrda`)}${gfRow('Hyror in', `${kr(inn)}/vecka`)}${gfRow('Drift och underhåll', `−${kr(ut)}/vecka`)}${gfRow(`Ränta på bolån ${kr(loan)} (90 %)`, `−${kr(li)}/vecka`)}
    <div class="tot"><span>Kvar efter räntan</span><b>${inn - ut - li >= 0 ? '' : '−'}${kr(Math.abs(inn - ut - li))}/vecka</b></div></div>
    <p class="sub${inn - ut - li < 0 ? ' warn' : ''}">Amorteringen, ca ${kr(lc.week - li)} i veckan, betalas också, men den är sparande: lånet blir mindre och ert ägande i huset större.${inn - ut - li < 0 ? ' Hyrorna räcker inte ens till räntan med de lägenheter som är uthyrda nu, så resten betalas med lönerna.' : ''}</p>
    <div class="tsum">${gfRow('Värdering', kr(A.val))}${gfRow('Utgångspris', kr(A.ask))}${gfRow('Direktavkastning', `${String(Math.round((inn - ut) * LAN_YEAR / 7 / price * 1000) / 10).replace('.', ',')} % per år`)}${gfRow('Säljare', esc(A.who))}${open && A.by !== 'fam' ? gfRow('Budgivningen', leftStr(A)) : ''}</div>
    <h4>Bud${top ? ` · högsta ${kr(top.a)}` : ''}</h4>${hist ? `<ul class="bo-hist">${hist}</ul>` : '<p class="sub">Inga bud än.</p>'}
    ${act}<div class="row end"><button id="gf-back">Tillbaka</button></div>`, 'bo-modal');
  $$('#mbox [data-gb]').forEach(b => b.onclick = () => { gfBid(+b.dataset.gb); gfAdModal(); });
  const ob = $('#gf-own'); if (ob) ob.onclick = () => { gfBid(Math.round(+$('#gf-amt').value || 0)); gfAdModal(); };
  const ac = $('#gf-acc'); if (ac) ac.onclick = () => { gfSellAccept(); mkModal('fast'); };
  const dl = $('#gf-del'); if (dl) dl.onclick = () => { gfSellStop(); mkModal('fast'); };
  $('#gf-back').onclick = () => mkModal('fast');
}
{
  const _mk = mkModal;
  mkModal = function (tab, adId) {
    if (!G) return;
    if (tab === 'fast' || (tab == null && adId == null && MK.tab === 'fast')) {
      MK.tab = 'sale'; _mk.call(this, 'sale'); MK.tab = 'fast';
      const L = $('#mbox .bo-list'); if (L) L.innerHTML = gfTab();
      $$('#mbox .bo-tabs [data-t]').forEach(b => b.classList.remove('on'));
    } else _mk.apply(this, arguments);
    const T = $('#mbox .bo-tabs'); if (!T || T.querySelector('[data-t="fast"]')) return;
    const A = gfAd(), b = document.createElement('button');
    b.dataset.t = 'fast'; b.className = MK.tab === 'fast' ? 'on' : ''; b.textContent = `Fastigheter (${A && A.by !== 'fam' ? 1 : 0})${A && (A.out || A.nb) ? ' ❗' : ''}`; b.onclick = () => mkModal('fast'); T.appendChild(b);
    $$('#mbox [data-gf]').forEach(x => x.onclick = () => { const k = x.dataset.gf; if (k === 'ad') gfAdModal(); else if (k === 'app') gfApp(); else if (k === 'sell') gfSellAsk(); });
  };
  const _ba = boAlerts;
  boAlerts = function () { const A = G && G.gv && G.gv.sale; return _ba.apply(this, arguments) + (A && A.st === 'open' && (A.out || A.nb) ? 1 : 0); };
}
function gfSellAsk() {
  const v = gfVal(), loan = lanOn({ slot: GF_SLOT }).reduce((a, l) => a + l.left, 0);
  modal(`<h2>🏷️ Sälja Granvägen 4</h2><p class="sub">Huset läggs ut i Mäklaren. Köparna lägger bud under ett par dagar, och ni väljer om ni accepterar. Hyresgästerna bor kvar hos den nya ägaren.${G.gv.apt ? ' Ni bor kvar i er lägenhet, men börjar betala hyra till den nya ägaren.' : ''}</p>
    <div class="tsum">${gfRow('Värdering', kr(v))}${loan ? gfRow('Bolån som betalas', '−' + kr(loan)) : ''}<div class="tot"><span>Ungefär kvar till er</span><b>${kr(Math.max(0, v - loan))}</b></div></div>
    <div class="row end"><button id="gf-no">Avbryt</button><button id="gf-yes" class="primary">Lägg ut till salu</button></div>`, 'bo-modal');
  $('#gf-no').onclick = () => mkModal('fast');
  $('#gf-yes').onclick = () => { gfSellStart(); gfAdModal(); };
}

// ---- appen Mina fastigheter --------------------------------------------------------------------------------------------
const GF_UI = { open: null };
function gfStatus(A) {
  const S = gvS(), o = S.occ[A.id], O = S.own;
  if (S.apt === A.id) return ['me', 'Ni bor här (ingen hyra)'];
  if (!o) return ['vac', 'Ledig'];
  const sk = O.skuld[A.id] || 0;
  if (sk) return ['sen', `Skyldig ${kr(sk)}`];
  return O.paid[A.id] === 'ok' ? ['ok', 'Betald'] : ['ny', 'Första hyran på måndag'];
}
function gfUnit(A) {
  const S = gvS(), o = S.occ[A.id], P = gvFolk(A), [st, stN] = gfStatus(A), q = gfRatio(A), op = GF_UI.open === A.id;
  const who = S.apt === A.id ? `Familjen ${esc(G.name)}` : P ? esc(gvFull(P)) : 'Ledig';
  let more = '';
  if (op) {
    const rel = o ? gvRel(o.n) : 0;
    more = `<div class="gf-more">`;
    if (S.apt !== A.id) more += `<div class="gf-rent"><span>Hyra</span><button data-gr="-.1" data-a="${A.id}">−10 %</button><b>${kr(gvRentOf(A))}</b><button data-gr=".1" data-a="${A.id}">+10 %</button>${q !== 1 ? `<button data-gr="0" data-a="${A.id}">Normal ${kr(gfBase(A))}</button>` : ''}</div>
      <small>${q > 1.12 ? '⚠️ Hyran är hög. Hyresgästerna blir irriterade och kan flytta.' : q < .95 ? 'Låg hyra: glada hyresgäster men mindre pengar.' : 'Normal hyra för huset.'}</small>`;
    if (o && S.apt !== A.id) more += `<small>${P ? `${P.age} år, ${esc(P.pers)}. ` : ''}Relation: ${esc(gvRelWord(rel))} (${rel}).</small><div class="bo-acts"><button data-gx="upps" data-a="${A.id}">🚪 Säg upp</button></div>`;
    if (!o && S.apt !== A.id) {
      const L = gfSok(A);
      more += L.length ? `<small>Sökande den här veckan:</small>${L.map((P, k) => `<div class="gf-sok"><span><b>${esc(P.f)} ${esc(P.n)}</b><small>${esc(P.ink)} · ${P.pay >= .95 ? 'betalar alltid' : P.pay >= .88 ? 'betalar oftast' : 'betalar ibland sent'}</small></span><button data-gl="${k}" data-a="${A.id}" class="primary">Hyr ut</button></div>`).join('')}`
        : '<small>Inga sökande just nu. Hyran är för hög, eller så kommer nya sökande nästa vecka.</small>';
      if (!S.apt) more += `<div class="bo-acts"><button data-gx="flytt" data-a="${A.id}">🏠 Flytta in själva</button></div>`;
    }
    more += '</div>';
  }
  return `<div class="gf-unit${op ? ' open' : ''}"><button class="gf-head" data-gu="${A.id}"><b>${A.lnr}</b><span>${who}<small>4${A.ent} · ${gvFloorN(A)}${A.bal ? ' · balkong' : ''}</small></span><span class="gf-r">${S.apt === A.id ? '–' : kr(gvRentOf(A))}<i class="gf-st ${st}">${stN}</i></span></button>${more}</div>`;
}
function gfApp() {
  if (!G) return;
  const S = gvS();
  if (!S.own) {
    const A = gfAd();
    modal(`<h2>🏢 Mina fastigheter</h2><p class="sub">Ni äger inga hyreshus. Ibland är hela huset Granvägen 4 till salu i Mäklaren under fliken Fastigheter.${A && A.by !== 'fam' ? ' <b>Just nu pågår en budgivning!</b>' : ''}</p>
      <div class="row end"><button id="gf-x">Stäng</button><button id="gf-mk" class="primary">Öppna Mäklaren</button></div>`, 'bo-modal');
    $('#gf-x').onclick = closeModal; $('#gf-mk').onclick = () => mkModal('fast');
    return;
  }
  const O = S.own, W = O.log[0], fel = gfFel(), inn = gfRentSum(), ut = gfDrift(), loans = lanOn({ slot: GF_SLOT }), loanI = loans.reduce((a, l) => a + lanDue(l).int, 0), loanA = loans.reduce((a, l) => a + lanDue(l).am, 0), loanW = loanI;
  const late = Object.values(O.skuld).filter(Boolean).length;
  modal(`<h2>🏢 Mina fastigheter</h2><p class="sub">Granvägen 4 · ${gfTenants().length} av 12 lägenheter uthyrda${S.apt ? ` · ni bor i lgh ${gvApt(S.apt).lnr}` : ''}</p>
    <div class="tsum">${gfRow('Hyror varje vecka', kr(inn))}${gfRow('Drift och underhåll', '−' + kr(ut))}${loanI ? gfRow('Ränta på bolånet', '−' + kr(Math.round(loanI))) : ''}<div class="tot"><span>Netto per vecka</span><b>${inn - ut - loanW >= 0 ? '' : '−'}${kr(Math.abs(Math.round(inn - ut - loanW)))}</b></div></div>${loanA ? `<p class="sub">Dessutom amorteras ${kr(Math.round(loanA))} i veckan på bolånet. Det är sparande i huset.</p>` : ''}
    ${W ? `<p class="sub">Förra veckan: in ${kr(W.inn)}, ut ${kr(W.ut)}${W.late ? `, ${W.late} betalade sent` : ''}. Hyrorna betalas på måndagar.</p>` : '<p class="sub">Hyrorna betalas in på måndagar.</p>'}
    <h4>Fel i huset (${fel.length})</h4>${fel.length ? fel.map(F => `<div class="gf-fel"><span><b>${F.e} ${esc(F.n)}</b><small>${esc(F.d)}</small></span><button data-gfix="${F.k}" class="primary" ${G.money < F.kost ? 'disabled' : ''}>Laga ${kr(F.kost)}</button></div>`).join('') : '<p class="sub">✅ Allt är helt och rent.</p>'}
    <h4>Lägenheter${late ? ` · ${late} skyldiga` : ''}</h4><div class="gf-list">${GV.apts.slice().sort((a, b) => a.ent.localeCompare(b.ent) || a.lnr - b.lnr).map(gfUnit).join('')}</div>
    <p class="sub">Som ägare kan ni ändra hyror och laga fel, men inte bygga om lägenheterna eller röra hyresgästernas möbler.</p>
    <div class="row end"><button id="gf-x">Stäng</button><button id="gf-mk">🏷️ ${gfAd() ? 'Visa annonsen' : 'Sälj huset'}</button></div>`, 'bo-modal gf-modal');
  const re = () => { const y = $('#mbox').scrollTop; gfApp(); $('#mbox').scrollTop = y; };
  $$('#mbox [data-gu]').forEach(b => b.onclick = () => { GF_UI.open = GF_UI.open === b.dataset.gu ? null : b.dataset.gu; re(); });
  $$('#mbox [data-gr]').forEach(b => b.onclick = () => { const A = gvApt(b.dataset.a), d = +b.dataset.gr; gfRentSet(A.id, d ? gvRentOf(A) / gfBase(A) + d : 1); re(); });
  $$('#mbox [data-gl]').forEach(b => b.onclick = () => { gfLet(b.dataset.a, +b.dataset.gl); re(); });
  $$('#mbox [data-gfix]').forEach(b => b.onclick = () => { gfFix(b.dataset.gfix); re(); });
  $$('#mbox [data-gx]').forEach(b => b.onclick = () => {
    const id = b.dataset.a;
    if (b.dataset.gx === 'flytt') { closeModal(); if (typeof telClose === 'function' && TEL.open) telClose(); gvAsk(id); return; }
    if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Säkert? Grannarna kommer att prata'; return; }
    gfEvict(id); GF_UI.open = null; re();
  });
  $('#gf-x').onclick = closeModal;
  $('#gf-mk').onclick = () => gfAd() ? gfAdModal() : gfSellAsk();
}
TEL_IC.fastigheter = '<path d="M5 20V6l7-2v16"/><path d="M12 9l7 2v9"/><path d="M3.5 20h17"/><path d="M8 8.5v.01M8 12v.01M8 15.5v.01M15.5 14v.01M15.5 17v.01"/>';
TEL_APPS.push({ id: 'fastigheter', n: 'Mina fastigheter', c: '#0f766e', open: () => gfApp() });
{
  const _an = telAppN;
  telAppN = function (id) {
    if (id !== 'fastigheter') return _an.apply(this, arguments);
    if (!gfOwn()) { const A = gfAd(); return A && A.by !== 'fam' && A.out ? 1 : 0; }
    return gfFel().length + Object.values(G.gv.own.skuld || {}).filter(Boolean).length;
  };
}

Object.assign(RAK.letters, {
  gfKopt: (b, o) => ({ typ: 'brev', subj: 'Grattis: ni äger nu Granvägen 4', body: `Hej!\n\nKöpet av hela huset Granvägen 4 är klart. Ni betalade ${kr(o.amt)}.\n\nI huset bor ${o.n} hyresgäster, och de bor kvar. Hyrorna (just nu ${kr(o.rent)} i veckan) betalas till er varje måndag, och underhållet dras samtidigt.\n\nI appen Mina fastigheter ser ni alla lägenheter, kan ändra hyran, hyra ut lediga lägenheter, säga upp hyresgäster och laga fel i huset. Lägenheterna får inte byggas om, och hyresgästernas möbler är deras egna.\n\nVill ni bo i huset själva kan ni flytta in i en ledig lägenhet utan hyra.\n\nVänliga hälsningar\nMäklaren` }),
  gfSalt: (b, o) => ({ typ: 'brev', subj: 'Granvägen 4 är sålt', body: `Hej!\n\nHuset Granvägen 4 är sålt till ${o.who} för ${kr(o.amt)}. Efter att bolånet betalats fick ni ${kr(o.net)}.\n\nHyresgästerna bor kvar hos den nya ägaren.${o.me ? ` Ni bor också kvar i lgh ${o.me} och betalar från och med nu ${kr(o.rent)} i veckan i hyra.` : ''}\n\nVänliga hälsningar\nMäklaren` })
});
Object.assign(MOODLETS, { gf_agare: { n: 'Äger ett helt hyreshus', v: 25, emo: 'strålande', dur: 4320 } });
