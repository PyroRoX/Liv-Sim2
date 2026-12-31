/* Liv_Sim 2 – lånesystemet: Banken-appen i mobilen med kreditbetyg, styrränta, bolån, tomtlån, byggkredit,
   billån, privatlån och snabblån, lånelöften till budgivningen i Mäklaren, dragningar varje fredag,
   påminnelse → inkasso → betalningsanmärkning → kronofogden, anstånd och NPC-köpare som också lånar.
   Tidsskala: ett låneår är ett levnadsår (7 dagar, alder.js). Lånen dras varje fredag med ett helt års ränta, och årslönen är veckolönen.
   Lån från före levnadsåren (utan l.ly) och snabblån räknas som förut med 4 dragningar per år (lanPer).
   Sparas i G.lan = { base, loans, lofte, hist, miss, anm, notes, log, ... }. */
'use strict';

const LAN_YEAR = 7, LAN_WK = 7, LAN_RES = 1000;           // dagar per låneår (ett levnadsår), dagar mellan dragningarna, buffert som lämnas kvar
const LT = {
  bo: { n: 'Bolån', e: '🏠', mark: 1.5, down: .1, term: [10, 50], def: 40, fix: 1, d: 'Lån till ett hus. Minst 10 % kontantinsats, högst 4,5 gånger årslönen. Huset är säkerhet.' },
  tomt: { n: 'Tomtlån', e: '🌱', mark: 3, down: .25, term: [1, 15], def: 10, fix: 1, d: 'Lån till en tomt. Minst 25 % kontantinsats. Blir ett bolån när ett hus står klart på tomten.' },
  bygg: { n: 'Byggkredit', e: '🏗️', mark: 2, term: [1, 1], def: 1, d: 'Till att bygga hus eller garage på er egen tomt. Betalas ut i etapper och blir ett bolån när bygget är klart.' },
  bil: { n: 'Billån', e: '🚗', mark: 4, down: .2, term: [1, 7], def: 5, fix: 1, d: 'Minst 20 % kontantinsats och högst 7 år. Bilen är säkerhet.' },
  privat: { n: 'Privatlån', e: '💳', mark: 7, max: 30000, term: [1, 12], def: 5, fix: 1, d: 'Blancolån utan säkerhet, upp till 30 000 kr. Högre ränta.' },
  snabb: { n: 'Snabblån', e: '⚡', mark: 30, max: 3000, term: [0, 0], def: 0, d: 'Upp till 3 000 kr direkt, även med dåligt kreditbetyg. Mycket hög ränta och avgift. Betalas tillbaka på två veckor.' },
  rest: { n: 'Restskuld', e: '🧾', mark: 7, term: [3, 3], def: 3, d: 'Det som var kvar av ett lån när säkerheten såldes.' }
};
const LAN_GRADES = [[800, 'Utmärkt', '#2e9b4f', 0], [650, 'Bra', '#5fae3c', .5], [500, 'Okej', '#d6a21e', 1.5], [350, 'Svag', '#e0782b', 2.5], [0, 'Dålig', '#d2463a', 4]];
const LAN_FIXM = { 0: 0, 1: .2, 3: .4, 5: .6 };
const pct = v => (Math.round(v * 100) / 100).toLocaleString('sv') + ' %';

function lan() {
  if (!G.lan) G.lan = { base: 2.5, loans: [], lofte: {}, hist: 0, miss: 0, anm: 0, anst: -99, notes: [], log: [], nid: 1, jt: {} };
  const L = G.lan;
  // det gamla enkla banklånet blir ett privatlån
  const E = G.eco; if (E && E.loan) { const o = E.loan; E.loan = null; lanAdd('privat', o.left, { term: 1, keep: 1, why: 'Ert gamla banklån flyttades hit.' }); }
  return L;
}
const lanLoans = () => lan().loans;
const lanDebt = () => G && G.lan ? G.lan.loans.reduce((a, l) => a + l.left, 0) : 0;
function lanNote(e, t) { const L = lan(); L.notes.push({ d: dayOf(), t: G.t, e, txt: t }); if (L.notes.length > 40) L.notes.shift(); }
function lanLog(e, t, v) { const L = lan(); L.log.push({ d: dayOf(), e, txt: t, v: v || 0 }); if (L.log.length > 80) L.log.shift(); }
const lanUnread = () => G && G.lan ? G.lan.notes.filter(n => !n.read).length : 0;

// ---- inkomster och hushållet --------------------------------------------------------------------------------
const lanAdults = () => hh().filter(s => isAdult(s));
function lanWho() { const s = selSim(); return s && isAdult(s) && hh().includes(s) ? s : lanAdults()[0]; }
function lanPart(a) { const p = a && partnerOf(a); return p && hh().includes(p) && isAdult(p) ? p : null; }
function lanWeekPay(s) { if (!s || !s.job) return 0; const C = CAREERS[s.job.c]; return C ? Math.round(C.pay[s.job.lvl] * C.hrs * (C.days || [1, 2, 3, 4, 5]).length * (1 + (s.job.raise || 0))) : 0; }
const lanYearPay = list => list.reduce((a, s) => a + lanWeekPay(s), 0);   // årslön = veckolön (levnadsår)
const lanLiving = n => hh().reduce((a, s) => a + (isAdult(s) ? 450 : s.stage === 'bebis' ? 200 : 250), 0) * (n || 1);
function lanPeople(joint) { const a = lanWho(), p = lanPart(a); return joint && p ? [a, p] : [a].filter(Boolean); }

// ---- ränta ----------------------------------------------------------------------------------------------------
function lanGrade(cs) { if (cs == null) cs = G && G.lan ? lanScore().cs : 500; const g = LAN_GRADES.find(x => cs >= x[0]); return { n: g[1], c: g[2], m: g[3], i: LAN_GRADES.indexOf(g) }; }
function lanMark(typ, cs, fix) { return LT[typ].mark + lanGrade(cs).m + (LAN_FIXM[fix] || 0); }
const lanRateOf = (typ, cs, fix) => Math.round((lan().base + lanMark(typ, cs, fix)) * 100) / 100;

// ---- kreditbetyget (0–1000) ----------------------------------------------------------------------------------
function lanScore() {
  const L = lan(), A = lanAdults(), parts = [], add = (n, v) => { if (v) parts.push([n, Math.round(v)]); return v; };
  let v = 500;
  const work = A.filter(s => s.job);
  v += add(work.length ? 'Fast jobb' : 'Ingen i familjen har jobb', work.length ? 60 : -80);
  const ten = Math.max(0, ...work.map(s => dayOf() - (L.jt[s.id] ?? dayOf())));
  if (work.length) v += add('Lång anställning', Math.min(60, ten * 4));
  if (A.some(s => !s.job && s.stage !== 'aldre')) v += add('Arbetslös i familjen', -30);
  const E = G.eco || {}, sav = (E.save || 0) + (E.fund || 0);
  v += add('Sparpengar', Math.min(80, sav / 400));
  const inc = lanYearPay(A), debt = lanDebt(), ratio = inc ? debt / inc : debt ? 99 : 0;
  v += add(ratio === 0 ? 'Inga lån' : ratio < 2 ? 'Låg skuld mot lönen' : ratio < 4 ? '' : 'Hög skuld mot lönen', ratio === 0 ? 60 : ratio < 2 ? 30 : ratio < 4 ? 0 : ratio < 6 ? -60 : -120);
  const many = L.loans.filter(l => l.typ !== 'bo').length;
  if (many > 2) v += add('Många lån samtidigt', -25 * (many - 2));
  if (L.anm > dayOf()) v += add('Betalningsanmärkning', -100);
  if (L.hist) v += add(L.hist > 0 ? 'Betalar i tid' : 'Sena betalningar', L.hist);
  return { cs: clamp(Math.round(v), 0, 1000), parts };
}

// ---- vad ett lån kostar varje vecka --------------------------------------------------------------------------
const lanPer = l => l.ly && l.typ !== 'snabb' ? 1 : 4;   // dragningar per år
const ann = (left, rate, n, per = 1) => { n = Math.max(1, n); const i = rate / 100 / per; return i > 0 ? left * i / (1 - Math.pow(1 + i, -n)) : left / n; };
function lanObjVal(o) {
  if (!o) return 0;
  try {
    if (o.car) { const C = famCar(); return C ? carValue(C) : 0; }
    return o.slot === 'hem' ? homeVal() : slotVal(o.slot);
  } catch (e) { return 0; }
}
const lanSame = (a, b) => a && b && (a.car ? !!b.car : b.slot === a.slot);
const lanOn = o => lanLoans().filter(l => l.obj && lanSame(l.obj, o));
// belåningsgrad på bankens värdering
function lanLtv(l) { if (!l.obj || !l.val) return 1; return lanOn(l.obj).filter(x => x.typ === 'bo' || x.typ === 'tomt').reduce((a, x) => a + x.left, 0) / l.val; }
function lanReqPct(l) { const v = lanLtv(l); return v > .7 ? 2 : v >= .5 ? 1 : 0; }
function lanDue(l) {
  const per = lanPer(l), int = l.left * l.rate / 100 / per;
  let am = 0;
  if (l.typ === 'bo') { const req = lanReqPct(l); am = req ? Math.max(req / 100 * l.amt, l.amt / l.term) / per : 0; }
  else if (l.typ === 'tomt') am = l.amt / l.term / per;
  else if (l.typ === 'bygg') am = 0;
  else am = ann(l.left, l.rate, l.n, per) - int;
  if (l.defer > dayOf()) am = 0;
  am = Math.min(l.left, Math.max(0, am));
  return { int: Math.round(int), am: Math.round(am), sum: Math.round(int + am) };
}
const lanWeekAll = () => lanLoans().reduce((a, l) => a + lanDue(l).sum, 0);
// ett påhittat lån för kalkylen: veckokostnad och total räntekostnad över löptiden
function lanCalc(typ, amt, term, fix, cs) {
  const T = LT[typ], rate = lanRateOf(typ, cs, fix), n = typ === 'snabb' ? 2 : Math.max(1, term);
  const l = { ly: 1, typ, amt, left: typ === 'snabb' ? Math.round(amt * 1.15 + 100) : amt, rate, term: Math.max(1, term), n, val: amt / (1 - (T.down || 0)), obj: null };
  const first = lanDue(l).sum; let tot = 0;
  for (let k = 0; k < n && l.left > 0; k++) { const d = lanDue(l); tot += d.int; l.left -= d.am; l.n = Math.max(1, l.n - 1); }
  if (typ === 'snabb') tot += Math.round(amt * .15 + 100);
  return { rate, week: first, tot: Math.round(tot), left: Math.round(l.left) };
}

// ---- ansökan --------------------------------------------------------------------------------------------------
// o = { typ, amt, term, fix, joint, price }. Svar: ok | lagre | nej, med belopp och skäl.
function lanApply(o) {
  const L = lan(), T = LT[o.typ], ppl = lanPeople(o.joint), inc = lanYearPay(ppl), cs = lanScore().cs, g = lanGrade(cs);
  const term = o.typ === 'snabb' ? 0 : clamp(o.term || T.def, T.term[0], T.term[1]), fix = T.fix ? o.fix || 0 : 0;
  const out = (res, amt, why) => { const c = amt > 0 ? lanCalc(o.typ, amt, term, fix, cs) : { rate: lanRateOf(o.typ, cs, fix), week: 0, tot: 0 }; return { res, amt, why, term, fix, cs, g, inc, joint: ppl.length > 1, kvar: Math.round(inc / 4 - lanWeekAll() - c.week - lanLiving()), ...c }; };
  const want = Math.max(0, Math.round(o.amt || 0));
  if (!want) return out('nej', 0, 'Välj ett belopp.');
  if (o.typ === 'snabb') {
    if (L.loans.filter(l => l.typ === 'snabb').length >= 2) return out('nej', 0, 'Ni har redan två snabblån som inte är betalda.');
    return want > T.max ? out('lagre', T.max, `Snabblån ges upp till ${kr(T.max)}.`) : out('ok', want, 'Godkänt direkt. Inga frågor ställdes.');
  }
  if (L.anm > dayOf()) return out('nej', 0, `Ni har en betalningsanmärkning och kan inte få nya lån förrän dag ${L.anm + 1}.`);
  if (g.i >= 4) return out('nej', 0, 'Kreditbetyget är för lågt (Dålig). Betala i tid och spara en tid, så stiger det.');
  if (!inc) return out('nej', 0, ppl.length > 1 ? 'Ingen av er har en fast inkomst just nu.' : `${ppl[0] ? ppl[0].name : 'Ni'} har ingen fast inkomst just nu. Sök tillsammans med någon som jobbar, eller skaffa ett jobb först.`);
  const caps = [];
  const houseDebt = L.loans.filter(l => ['bo', 'tomt', 'bygg'].includes(l.typ)).reduce((a, l) => a + l.left, 0);
  if (['bo', 'tomt', 'bygg'].includes(o.typ)) { const m = g.i >= 3 ? 3 : 4.5; caps.push([Math.max(0, inc * m - houseDebt), `Banken lånar ut högst ${String(m).replace('.', ',')} gånger årslönen (${kr(inc)}) till bostäder.`]); }
  if (o.typ === 'bil') caps.push([inc * 1.2, 'Billånet får vara högst lite mer än en årslön.']);
  if (o.typ === 'privat') caps.push([Math.min(T.max, inc * .8) * (g.i >= 3 ? 1 / 3 : 1), g.i >= 3 ? 'Med svagt kreditbetyg får ni bara en tredjedel av det vanliga beloppet.' : `Privatlån ges upp till ${kr(T.max)}, och högst 80 % av årslönen.`]);
  if (o.price && T.down) caps.push([o.price * (1 - T.down), `Kontantinsatsen måste vara minst ${Math.round(T.down * 100)} % av priset.`]);
  const f = lanCalc(o.typ, 10000, term, fix, cs).week / 10000, room = inc / 4 - lanWeekAll() - lanLiving();
  caps.push([f > 0 ? room / f : 1e9, 'Det skulle bli för lite kvar att leva på varje vecka.']);
  let max = want, why = '';
  for (const [c, w] of caps) if (c < max) { max = c; why = w; }
  max = Math.floor(max / 500) * 500;
  if (max >= want) return out('ok', want, `${ppl.length > 1 ? 'Er gemensamma inkomst' : 'Din inkomst'} och ${g.n.toLowerCase()} kreditbetyg räcker.`);
  if (max >= Math.max(1000, want * .3)) return out('lagre', max, why);
  return out('nej', 0, why);
}
// skapa lånet. Pengarna sätts in om inte o.keep (då används de direkt i ett köp).
function lanAdd(typ, amt, o = {}) {
  const L = lan(), T = LT[typ], cs = lanScore().cs, fix = T.fix ? o.fix || 0 : 0, term = typ === 'snabb' ? 1 : clamp(o.term || T.def, T.term[0], T.term[1]);
  const l = { id: L.nid++, ly: 1, typ, amt, left: typ === 'snabb' ? Math.round(amt * 1.15 + 100) : amt, rate: lanRateOf(typ, cs, fix), mark: lanMark(typ, cs, fix), fix, fixTo: fix ? dayOf() + fix * LAN_YEAR : 0, term, n: typ === 'snabb' ? 2 : term, d0: dayOf(), joint: !!o.joint, obj: o.obj || null, val: o.val || 0 };
  if (typ === 'bygg') l.conv = dayOf() + 2;
  L.loans.push(l);
  lanLog(T.e, `${T.n} ${kr(amt)} beviljat${o.why ? '. ' + o.why : ''}`, amt);
  logEv(`Familjen tog ett ${T.n.toLowerCase()} på ${kr(amt)}.`);
  if (!o.keep) { earn(amt); moneyFx(amt); }
  for (const s of lanPeople(l.joint)) addMood(s, 'lan_beviljat');
  return l;
}
function lanDel(l) { const L = lan(); L.loans = L.loans.filter(x => x !== l); if (!L.loans.length) { lanNote('🎉', 'Ni är skuldfria! Alla lån är betalda.'); for (const s of lanAdults()) addMood(s, 'lan_skuldfri'); } }
// betala av ett lån, helt eller delvis. Bundna lån kostar en ränteskillnadsersättning.
function lanFee(l, v) { return l.fix && l.fixTo > dayOf() ? Math.round(v * Math.max(.005, (l.fixTo - dayOf()) / LAN_YEAR * .01)) : 0; }
function lanPay(l, v, quiet) {
  v = Math.min(v, l.left); if (v <= 0) return false;
  const fee = lanFee(l, v);
  if (G.money < v + fee) { if (!quiet) toast(`Det finns inte ${kr(v + fee)} på kontot.`, '💸'); return false; }
  spend(v + fee, false); l.left -= v;
  lanLog(LT[l.typ].e, `Extra amortering på ${LT[l.typ].n.toLowerCase()}${fee ? ` (avgift ${kr(fee)})` : ''}`, -(v + fee));
  if (l.left <= 0) { lanLog('✅', `${LT[l.typ].n} färdigbetalt`); lanDel(l); }
  return true;
}
// lös lån på en såld säkerhet: pengarna går till lånen, det som fattas blir en restskuld
function lanSettle(list, why) {
  let rest = 0;
  for (const l of list) {
    if (!lanLoans().includes(l)) continue;
    const pay = Math.min(l.left, Math.max(0, G.money));
    if (pay) spend(pay, false);
    rest += l.left - pay; l.left = 0; lanLog('🔑', `${LT[l.typ].n} löstes ${why}`, -pay); lan().loans = lan().loans.filter(x => x !== l);
  }
  if (rest > 0) { lanAdd('rest', Math.round(rest), { keep: 1, why: 'Försäljningen räckte inte till hela lånet.' }); lanNote('🧾', `Försäljningen räckte inte. ${kr(rest)} finns kvar som restskuld.`); }
  else if (list.length && !lanLoans().length) lanDel({});
}

// ---- varje dag: styrränta, bindningstider, byggkrediter, kreditbetyg ------------------------------------------
function lanDay() {
  const L = lan(), d = dayOf();
  for (const s of lanAdults()) { if (s.job) { if (L.jt[s.id] == null) L.jt[s.id] = d; } else delete L.jt[s.id]; }
  // Riksbanken ändrar räntan ungefär var nionde dag
  if (Math.random() < 3 / 28) {
    const up = L.base < 1 ? true : L.base > 5 ? false : Math.random() < .5, step = chance(.7) ? .25 : .5;
    L.base = clamp(Math.round((L.base + (up ? step : -step)) * 100) / 100, .25, 6);
    const t = `Riksbanken ${up ? 'höjer' : 'sänker'} styrräntan till ${pct(L.base)}.`;
    news('🏦', t); lanNote('📈', t + (L.loans.some(l => !l.fix) ? ' Era rörliga lån följer med.' : ''));
  }
  for (const l of L.loans) {
    if (!l.fix) l.rate = Math.round((L.base + l.mark) * 100) / 100;
    else if (l.fixTo - d === 2) lanNote('📅', `Ert ${LT[l.typ].n.toLowerCase()} binds om om 2 dagar. Ny ränta blir ungefär ${pct(lanRateOf(l.typ, lanScore().cs, l.fix))}.`);
    else if (l.fixTo <= d) { l.mark = lanMark(l.typ, lanScore().cs, l.fix); l.rate = Math.round((L.base + l.mark) * 100) / 100; l.fixTo = d + l.fix * LAN_YEAR; lanNote('🔒', `${LT[l.typ].n} har bundits om på ${l.fix} år till ${pct(l.rate)}.`); }
  }
  // byggkrediten blir ett bolån när bygget är slutbesiktigat (tomtlånet på samma tomt följer med)
  for (const l of L.loans.filter(x => x.typ === 'bygg' && x.conv <= d)) {
    const tl = L.loans.filter(x => x.typ === 'tomt' && lanSame(x.obj, l.obj)), sum = l.left + tl.reduce((a, x) => a + x.left, 0);
    L.loans = L.loans.filter(x => x !== l && !tl.includes(x));
    const b = lanAdd('bo', sum, { keep: 1, obj: l.obj, val: Math.max(sum, lanObjVal(l.obj)), term: 40, why: 'Byggkrediten blev ett bolån.' });
    b.joint = l.joint; lanNote('🏗️', `Bygget är slutbesiktigat. Byggkrediten${tl.length ? ' och tomtlånet' : ''} är nu ett bolån på ${kr(sum)}.`);
  }
  // lånelöften gäller en vecka
  for (const [k, o] of Object.entries(L.lofte)) if (o.until < d) { delete L.lofte[k]; lanNote('⌛', `Lånelöftet för ${LT[k].n.toLowerCase()} har gått ut.`); }
  if (L.anm && L.anm === d) lanNote('🧹', 'Betalningsanmärkningen är borta. Ni kan söka lån igen.');
  if (!famCar()) for (const l of L.loans) if (l.obj && l.obj.car) l.obj = null;
  if (L.hist < 0) L.hist = Math.min(0, L.hist + 2);
  // stora skulder och sena betalningar tär på humöret och sömnen
  const inc = lanYearPay(lanAdults()), heavy = L.miss > 0 || (lanDebt() > 0 && (!inc || lanDebt() / inc > 5));
  if (heavy) for (const s of lanAdults()) { addMood(s, 'lan_oro'); needAdd(s, 'energi', -6); }
  if (weekday() === 5) lanPayday();
}
// fredag: alla lån dras från kontot
function lanPayday() {
  const L = lan(); if (!L.loans.length) { L.miss = 0; return; }
  const due = L.loans.map(l => [l, lanDue(l)]), sum = due.reduce((a, [, x]) => a + x.sum, 0);
  const sp = typeof rakSpar === 'function' ? rakSpar(sum) : 0; if (sp) toast(`Lånen: ${RAK.txt.autoSpar(sp)}`, '🏦');   // valet i Banken → Räkningar
  if (G.money >= sum) {
    spend(sum, false); if (typeof skattRanta === 'function') skattRanta(due.reduce((a, [, x]) => a + x.int, 0));      // ränteavdraget i april
    for (const [l, x] of due) { l.left -= x.am; if (!['bo', 'tomt', 'bygg'].includes(l.typ)) l.n = Math.max(1, l.n - 1); }
    lanLog('🏦', `Dragning: ${kr(sum)} (ränta ${kr(due.reduce((a, [, x]) => a + x.int, 0))}, amortering ${kr(due.reduce((a, [, x]) => a + x.am, 0))})`, -sum);
    if (L.miss) lanNote('✅', 'Betalningen gick igenom. Bra jobbat!');
    L.miss = 0; L.hist = Math.min(200, L.hist + 3);
    for (const l of L.loans.filter(l => l.left <= 0)) { lanLog('✅', `${LT[l.typ].n} färdigbetalt`); toast(`${LT[l.typ].n}et är färdigbetalt! 🎉`, '🏦'); lanDel(l); }
    return;
  }
  // för lite pengar: räntan läggs på skulden och det kostar en avgift
  L.miss++;
  const big = L.loans.slice().sort((a, b) => b.left - a.left)[0];
  for (const [l, x] of due) l.left += x.int;
  const A = lanAdults();
  if (L.miss === 1) {
    big.left += 60; L.hist -= 20;
    lanNote('✉️', `Påminnelse: dragningen på ${kr(sum)} gick inte igenom. Avgift 60 kr. Se till att det finns pengar nästa fredag.`);
    toast(`Banken kunde inte dra ${kr(sum)}. Ni har fått en påminnelse.`, '✉️'); for (const s of A) addMood(s, 'lan_paminnelse');
  } else if (L.miss === 2) {
    big.left += 180; L.hist -= 60;
    lanNote('📮', `Inkasso: två missade betalningar. Avgift 180 kr. Nästa gång blir det en betalningsanmärkning.`);
    toast('Skulden har gått till inkasso! Alla är stressade.', '📮'); for (const s of A) { addMood(s, 'lan_inkasso'); needAdd(s, 'energi', -10); }
  } else if (L.miss === 3) {
    big.left += 300; L.hist -= 150; L.anm = dayOf() + LAN_YEAR;
    lanNote('⛔', `Betalningsanmärkning! Ni kan inte få nya lån på ett år (till dag ${L.anm + 1}). Betalar ni inte nästa gång kommer kronofogden.`);
    toast('Familjen har fått en betalningsanmärkning.', '⛔'); for (const s of A) addMood(s, 'lan_anm');
    logEv('Familjen fick en betalningsanmärkning.');
  } else lanForce();
}
// kronofogden: säkerheterna säljs på exekutiv auktion under marknadsvärdet. Det som saknas finns kvar som skuld.
function lanForce() {
  const L = lan(), sold = [];
  const objs = []; for (const l of L.loans) if (l.obj && !objs.some(o => lanSame(o, l.obj))) objs.push({ ...l.obj });
  for (const o of objs) {
    const list = lanOn(o), v = Math.round(lanObjVal(o) * .7 / 500) * 500;
    if (o.car) { const F = ford(); if (!F.car || F.car.out) continue; F.car = null; worldDirty = true; earn(v); sold.push(`bilen (${kr(v)})`); lanSettle(list, 'på exekutiv auktion'); continue; }
    if (o.slot === 'hem') {
      const dest = ownHouses().find(h => !lanOn({ slot: h.i }).length) || ownHouses()[0];
      if (!dest || !boMoveTo(dest.i, true, true)) continue;
      boFamilyIn(dest.i, null, v); earn(v); sold.push(`ert hem (${kr(v)})`); lanSettle(list, 'på exekutiv auktion');
      continue;
    }
    const C = city(), E = C.own && C.own[o.slot]; if (!E) { for (const l of list) l.obj = null; continue; }
    if (hh().some(s => s.awayKind === 'stad' && s.trip && s.trip.p === ownId(o.slot))) continue;
    delete C.own[o.slot];
    if (E.kind === 'tomt' && !E.side) bo().lot[o.slot] = { n: 'Familjen ' + pick(SURNAMES), build: dayOf() + 2 + rnd(5) }; else boFamilyIn(o.slot, null, v);
    earn(v); sold.push(`${E.n.toLowerCase()} (${kr(v)})`); lanSettle(list, 'på exekutiv auktion'); boDirty();
  }
  if (!sold.length) {
    // ingen säkerhet: kronofogden tar möbler i stället
    const need = lanWeekAll() * 2, safe = ['bed', 'toilet', 'stove', 'fridge', 'shower', 'basin', 'sink', 'counter', 'mailbox', 'crib', 'chair', 'table'];
    const items = G.objs.filter(o => { const D = OBJ[o.t]; return D.pr > 0 && !D.nobuy && !safe.includes(D.draw) && !o.baby; }).sort((a, b) => OBJ[b.t].pr - OBJ[a.t].pr);
    let got = 0; const take = [];
    for (const o of items) { if (got >= need || take.length >= 5) break; take.push(o); got += Math.round(OBJ[o.t].pr * .5); }
    for (const o of take) { for (const s of G.sims) if (s.cur && s.cur.obj === o.id) cancelCur(s); removeObj(o); }
    worldDirty = true;
    let g = got; for (const l of L.loans.slice().sort((a, b) => b.rate - a.rate)) { const p = Math.min(g, l.left); l.left -= p; g -= p; if (l.left <= 0) lanDel(l); }
    if (take.length) sold.push(`${take.length} möbler (${kr(got)})`);
  }
  L.miss = 2;
  const t = sold.length ? `Kronofogden sålde ${sold.join(', ')} på exekutiv auktion.` : 'Kronofogden kom, men det fanns inget att ta.';
  lanNote('⚖️', t + (lanDebt() ? ` Kvar att betala: ${kr(lanDebt())}.` : '')); toast(t, '⚖️'); logEv(t);
  for (const s of lanAdults()) addMood(s, 'kronofogd');
}
// anstånd: ingen amortering en eller två veckor efter jobbförlust eller sjukdom, högst en gång vart fjärde år
function lanCanDefer() {
  const L = lan();
  if (dayOf() - L.anst < LAN_YEAR * 4) return `Ni fick anstånd för ${dayOf() - L.anst} dagar sedan. Det går bara en gång vart fjärde år.`;
  if (!L.loans.some(l => lanDue(l).am > 0)) return 'Ni har inga lån att amortera på.';
  if (!lanAdults().some(s => (!s.job && s.stage !== 'aldre') || s.ill)) return 'Banken ger bara anstånd efter jobbförlust eller sjukdom.';
  return '';
}
function lanDefer(w) {
  const why = lanCanDefer(); if (why) { toast(why, '📞'); return false; }
  const L = lan(), to = dayOf() + w * LAN_WK; L.anst = dayOf();
  for (const l of L.loans) l.defer = to;
  lanNote('📞', `Banken gav anstånd: ingen amortering i ${w} veckor (till dag ${to + 1}). Räntan betalas som vanligt.`); lanLog('📞', `Anstånd i ${w} veckor`);
  return true;
}

// ---- kopplingar till resten av spelet ---------------------------------------------------------------------------
// Mäklaren: hur mycket man kan bjuda med lånelöftet
function lanOffer(A) { const L = G && G.lan; if (!L) return null; return A.kind === 'tomt' ? L.lofte.tomt || (L.lofte.bo && { ...L.lofte.bo, typ: 'bo' }) : L.lofte.bo; }
function lanBidRoom(A) {
  const o = lanOffer(A); if (!o) return G.money;
  const down = A.kind === 'tomt' ? LT.tomt.down : LT.bo.down, own = Math.max(0, G.money - LAN_RES);
  return Math.max(G.money, Math.floor(Math.min(own + o.amt, own / down) / 500) * 500);
}
// familjen vann budgivningen men pengarna räcker inte: lånelöftet blir ett lån
function lanFinance(A, amt) {
  const o = lanOffer(A); if (!o || G.money >= amt) return null;
  const typ = A.kind === 'tomt' ? 'tomt' : 'bo', need = Math.ceil((amt - Math.max(0, G.money - LAN_RES)) / 500) * 500;
  const loan = Math.min(o.amt, need, Math.floor(amt * (1 - LT[typ].down) / 500) * 500);
  if (G.money + loan < amt) return null;
  const l = lanAdd(typ, loan, { term: typ === 'tomt' ? Math.min(o.term, 15) : o.term, fix: o.fix, joint: o.joint, obj: { slot: A.slot }, val: amt, why: `Köpet av ${boTitle(A)}.` });
  delete lan().lofte[o.typ || typ];
  lanNote('🔑', `${LT[typ].n} på ${kr(loan)} betalades ut till säljaren. Kontantinsats ${kr(amt - loan)}.`);
  return l;
}
// ett hus ni äger blir hemmet (och tvärtom)
function lanMoved(i, sold) {
  if (!G.lan) return;
  for (const l of G.lan.loans) if (l.obj && !l.obj.car) { if (l.obj.slot === i) l.obj.slot = 'hem'; else if (l.obj.slot === 'hem' && !sold) l.obj.slot = i; }
}
// bilhandlaren: hur mycket ett billån kan täcka
function lanCarRoom(cost) {
  if (!G || G.money >= cost) return 0;
  const r = lanApply({ typ: 'bil', amt: cost, price: cost, term: 5, joint: true });
  return r.res === 'nej' ? 0 : r.amt;
}
let lanBuyCarRaw = null;
{
  const _bc = buyCar; lanBuyCarRaw = m => _bc(m);
  buyCar = function (m) {
    const F = ford(), M = carModel(m), trade = F.car ? carValue(F.car) : 0, cost = M.pr - trade, cl = lanOn({ car: 1 });
    if (F.car && F.car.out) return _bc.apply(this, arguments);
    if (cl.length) {
      const left = cl.reduce((a, l) => a + l.left, 0);
      if (G.money < left) { toast(`Billånet på ${kr(left)} måste lösas innan ni byter bil.`, '🚗'); return; }
      lanSettle(cl, 'när bilen byttes in');
    }
    if (G.money >= cost) return _bc.apply(this, arguments);
    lanCarModal(m, cost);
  };
}
function lanCarModal(m, cost) {
  const M = carModel(m), need = Math.ceil((cost - Math.max(0, G.money - 500)) / 500) * 500;
  let term = 5;
  const draw = () => {
    const r = lanApply({ typ: 'bil', amt: need, price: cost, term, joint: true }), ok = r.res !== 'nej' && G.money + r.amt >= cost;
    modal(`<h2>🚗 Billån till ${esc(M.n)}</h2><p class="sub">Bilen kostar ${kr(cost)} och ni har ${kr(G.money)}. Banken kan låna ut det som fattas, men kontantinsatsen måste vara minst 20 %. Bilen är säkerhet.</p>
      <div class="chips lan-term">${[1, 3, 5, 7].map(t => `<button data-t="${t}" class="${t === term ? 'on' : ''}">${t} år</button>`).join('')}</div>
      <div class="tsum">${lanRows([['Lån', kr(r.res === 'nej' ? need : r.amt)], ['Ränta', pct(r.rate)], ['Per vecka', kr(r.week)], ['Total räntekostnad', kr(r.tot)], ['Kvar att leva på / vecka', kr(r.kvar)]])}</div>
      <p class="sub ${ok ? '' : 'warn'}">${ok ? '✅ ' + esc(r.why) : '❌ ' + esc(r.res === 'nej' ? r.why : 'Banken kan bara låna ut ' + kr(r.amt) + '. ' + r.why)}</p>
      <div class="row end"><button id="lc-no">Avbryt</button><button id="lc-ok" class="primary" ${ok ? '' : 'disabled'}>Ta lånet och köp</button></div>`, 'lan-modal');
    $$('#mbox [data-t]').forEach(b => b.onclick = () => { term = +b.dataset.t; draw(); });
    $('#lc-no').onclick = () => carModal();
    $('#lc-ok').onclick = () => {
      const before = ford().car, l = lanAdd('bil', r.amt, { term, joint: r.joint, why: M.n });
      lanBuyCarRaw(m);
      if (ford().car && ford().car !== before) { l.obj = { car: 1 }; l.val = cost; }
      else { spend(Math.min(G.money, r.amt), false); lan().loans = lan().loans.filter(x => x !== l); }
    };
  };
  draw();
}

// bygga på egen tomt med byggkredit
function lanBuildRoom(slot, pr) {
  if (!G || G.money >= pr || typeof ownTomt !== 'function' || !ownTomt(slot)) return 0;
  const r = lanApply({ typ: 'bygg', amt: pr, joint: true }); return r.res === 'nej' ? 0 : r.amt;
}
{
  const _ob = ownBuild;
  ownBuild = function (slot, c) {
    if (G.money >= c.pr || !ownTomt(slot)) return _ob.apply(this, arguments);
    const need = Math.ceil((c.pr - Math.max(0, G.money - 500)) / 500) * 500, r = lanApply({ typ: 'bygg', amt: need, joint: true });
    const ok = r.res !== 'nej' && G.money + r.amt >= c.pr;
    modal(`<h2>🏗️ Byggkredit</h2><p class="sub">${esc(c.n)} kostar ${kr(c.pr)} och ni har ${kr(G.money)}. Banken betalar byggfirman i etapper medan bygget pågår. När huset är slutbesiktigat (efter två dagar) blir krediten ett bolån${ownTomt(slot) && lanOn({ slot }).length ? ', tillsammans med tomtlånet' : ''}.</p>
      <div class="tsum">${lanRows([['Kredit', kr(need)], ['Ränta', pct(r.rate)], ['Per vecka (bara ränta)', kr(r.week)], ['Kvar att leva på / vecka', kr(r.kvar)]])}</div>
      <p class="sub ${ok ? '' : 'warn'}">${ok ? '✅ ' + esc(r.why) : '❌ ' + esc(r.why || 'Krediten räcker inte.')}</p>
      <div class="row end"><button id="lb-no">Avbryt</button><button id="lb-ok" class="primary" ${ok ? '' : 'disabled'}>Bygg med byggkredit</button></div>`, 'lan-modal');
    $('#lb-no').onclick = closeModal;
    $('#lb-ok').onclick = () => {
      const l = lanAdd('bygg', r.amt, { joint: r.joint, obj: { slot }, val: c.pr, why: c.n });
      const was = city().own[slot]; _ob(slot, c);
      if (city().own[slot] === was) { spend(Math.min(G.money, r.amt), false); lan().loans = lan().loans.filter(x => x !== l); return; }
      lanNote('🏗️', `Byggkrediten på ${kr(r.amt)} betalas ut i tre etapper: grund, stomme och inredning.`);
    };
  };
}
// köpare i Mäklaren har också lön och kreditbetyg: deras maxbud styrs av hur mycket banken lånar ut
{
  const _bb = boBidders;
  boBidders = function (A) {
    const list = _bb.apply(this, arguments);
    for (const b of list) {
      b.inc = r500(9000 + Math.random() * 42000); b.cs = Math.round(380 + Math.random() * 560); b.cash = r500(b.inc * (.15 + Math.random() * .9));
      const g = lanGrade(b.cs), m = g.i >= 4 ? 0 : g.i >= 3 ? 3 : 4.5, down = A.kind === 'tomt' ? .25 : .1;
      const cap = r500(Math.min(b.cash + b.inc * m, b.cash / down));
      if (cap < b.max) b.max = Math.max(cap, 0);
    }
    return list;
  };
}

// ---- händelse: bråk om pengar ----------------------------------------------------------------------------------
Object.assign(EVENTS, {
  lan_brak: {
    t: 'Bråk om pengarna', w: 1, cd: 6,
    who: s => isAdult(s) && lanDebt() > 0 && !!lanPart(s) && (G.lan.miss > 0 || lanDebt() > lanYearPay(lanAdults()) * 2 || chance(.4)),
    text: s => `Räkningarna ligger på köksbordet och ${s.name} och ${lanPart(s).name} börjar gräla om lånen. "Vi har ${kr(lanDebt())} i skulder!"`,
    opts: [
      { n: 'Sätta sig och göra en budget', hint: 'Lugnt och sansat', w: s => 2 + T(s, 'prydlig', 'ambitios'), fn: s => { const p = lanPart(s); if (!p) return 'Grälet rann ut i sanden.'; rel(s, p).f = clamp(rel(s, p).f + 6, -100, 100); addMood(s, 'lan_budget'); addMood(p, 'lan_budget'); return `${s.name} och ${p.name} går igenom alla utgifter tillsammans. Det känns bättre när det finns en plan.`; } },
      { n: 'Skylla på den andra', hint: 'Det blir värre', w: s => 1 + T(s, 'slarvig', 'klantig') * 3, fn: s => { const p = lanPart(s); if (!p) return 'Grälet rann ut i sanden.'; rel(s, p).f = clamp(rel(s, p).f - 12, -100, 100); rel(s, p).r = clamp((rel(s, p).r || 0) - 8, -100, 100); addMood(s, 'lan_grall'); addMood(p, 'lan_grall'); return `"Det är du som handlar för mycket!" Dörrarna smäller och ${p.name} sover på soffan.`; } },
      { n: 'Ringa banken om anstånd', hint: (s) => lanCanDefer() || 'Ingen amortering i två veckor', w: s => lanCanDefer() ? 0 : 2, ok: s => !lanCanDefer(), fn: s => { if (!lanDefer(2)) return 'Banken sa nej till anstånd.'; addMood(s, 'lan_budget'); return `${s.name} ringer banken och får två veckor utan amortering. Lättnaden är stor.`; } }
    ]
  }
});

Object.assign(MOODLETS, {
  lan_beviljat: { n: 'Lånet beviljades', v: 6, emo: 'glad', dur: 360 },
  lan_skuldfri: { n: 'Skuldfri!', v: 18, emo: 'strålande', dur: 2880 },
  lan_oro: { n: 'Oroar sig för skulderna', v: -7, emo: 'obekvam', dur: 1440 },
  lan_paminnelse: { n: 'Fick en betalningspåminnelse', v: -5, emo: 'obekvam', dur: 480 },
  lan_inkasso: { n: 'Inkassobrev i brevlådan', v: -15, emo: 'ledsen', dur: 1440 },
  lan_anm: { n: 'Fick en betalningsanmärkning', v: -20, emo: 'ledsen', dur: 2880 },
  lan_budget: { n: 'Har koll på ekonomin', v: 5, emo: 'glad', dur: 720 },
  lan_grall: { n: 'Grälade om pengar', v: -10, emo: 'arg', dur: 600 }
});
{ const _nd = newDay; newDay = function () { const last = G.lastDay; _nd.apply(this, arguments); if (G.lastDay !== last) try { lanDay(); } catch (e) { console.warn('lanDay', e); } }; }

// ---- Banken-appen ------------------------------------------------------------------------------------------------
const LN = { tab: 'over', step: 0, typ: 'bo', amt: 30000, term: 40, fix: 0, joint: false, res: null, warned: false };
const lanRows = rows => rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
function lanNextPay() { const w = weekday(); return dayOf() + ((5 - w + 7) % 7 || 7); }
function lanBar(cs) { const g = lanGrade(cs); return `<div class="lan-bar"><i style="width:${cs / 10}%;background:${g.c}"></i></div>`; }
function lanForm(mode) {
  const T = LT[LN.typ], p = lanPart(lanWho()), snabb = LN.typ === 'snabb';
  if (!snabb) LN.term = clamp(LN.term, T.term[0], T.term[1]); if (!T.fix) LN.fix = 0; if (!p || snabb) LN.joint = false;
  const max = T.max || (LN.typ === 'bil' ? 50000 : 150000), r = lanApply({ typ: LN.typ, amt: LN.amt, term: LN.term, fix: LN.fix, joint: LN.joint }), c = lanCalc(LN.typ, LN.amt, LN.term, LN.fix, r.cs);
  const kvar = Math.round(r.inc / 4 - lanWeekAll() - c.week - lanLiving());
  return `<div class="lan-form">
    <label>Belopp <b>${kr(LN.amt)}</b><input type="range" id="lf-amt" min="${snabb ? 500 : 1000}" max="${max}" step="500" value="${Math.min(LN.amt, max)}"></label>
    ${snabb ? '<p class="sub">Betalas tillbaka på två veckor. Avgift 15 % + 100 kr.</p>' : `<label>Löptid <b>${LN.term} år</b><input type="range" id="lf-term" min="${T.term[0]}" max="${T.term[1]}" step="1" value="${LN.term}" ${T.term[0] === T.term[1] ? 'disabled' : ''}></label>`}
    ${T.fix ? `<div class="chips lan-fix">${[[0, 'Rörlig'], [1, '1 år'], [3, '3 år'], [5, '5 år']].map(([k, n]) => `<button data-fix="${k}" class="${LN.fix === k ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}
    ${p && !snabb ? `<label class="lan-joint"><input type="checkbox" id="lf-joint" ${LN.joint ? 'checked' : ''}> Sök tillsammans med ${esc(p.name)} (båda lönerna räknas)</label>` : ''}
    <div class="tsum">${lanRows([['Ränta', pct(c.rate) + (LN.fix ? ` bunden ${LN.fix} år` : ' rörlig')], ['Per vecka', kr(c.week)], ['Total räntekostnad', kr(c.tot) + (c.left > 0 ? ` <small>(${kr(c.left)} kvar efter löptiden)</small>` : '')], ['Kvar att leva på / vecka', `<span class="${kvar < 0 ? 'lan-neg' : ''}">${kr(kvar)}</span>`]])}</div>
    <p class="sub">Räknat på ${r.joint ? 'era' : esc((lanWho() || {}).name || 'din') + 's'} lön ${kr(r.inc)} per år, levnadskostnader ${kr(lanLiving())} och nuvarande lån ${kr(lanWeekAll())} per vecka.</p>
    ${mode === 'ans' ? `<div class="row end"><button id="lf-back">Tillbaka</button><button id="lf-send" class="primary">Skicka ansökan</button></div>` : ''}</div>`;
}
function lanTypes() {
  return `<div class="lan-types">${['bo', 'tomt', 'bil', 'privat', 'snabb'].map(k => `<button data-typ="${k}" class="${k === 'snabb' ? 'lan-trap' : ''}"><span>${LT[k].e}</span><b>${LT[k].n}</b><small>${esc(LT[k].d)}</small><i>från ${pct(lanRateOf(k, lanScore().cs, 0))}</i></button>`).join('')}</div>
    <p class="sub">Byggkredit söker ni när ni bygger på en egen tomt i Mäklaren.</p>`;
}
function lanModal(tab) {
  if (!G) return; const L = lan();
  if (tab === 'lan') tab = 'loans';
  if (tab) { LN.tab = tab; if (tab === 'ans') LN.step = 0; }
  const S = lanScore(), g = lanGrade(S.cs), loans = L.loans, np = lanNextPay();
  let body = '';
  if (LN.tab === 'over') {
    const E = G.eco || {};
    body = `<div class="bank">
      <div class="bcard"><span>💰 Saldo</span><b>${kr(G.money)}</b><small class="sub">Sparat ${kr((E.save || 0) + (E.fund || 0))}</small></div>
      <div class="bcard"><span>🧾 Total skuld</span><b>${kr(lanDebt())}</b><small class="sub">${loans.length} lån</small></div>
      <div class="bcard"><span>📊 Kreditbetyg</span><b style="color:${g.c}">${g.n} <small>${S.cs}</small></b>${lanBar(S.cs)}</div>
      <div class="bcard"><span>📅 Nästa dragning</span><b>${kr(lanWeekAll())}</b><small class="sub">${WEEKDAYS[5]} ${np === dayOf() ? 'idag' : `om ${np - dayOf()} d`} · styrränta ${pct(L.base)}</small></div></div>
      ${L.miss ? `<p class="sub warn">⚠️ ${['', 'En betalning har missats (påminnelse).', 'Skulden ligger hos inkasso.', 'Ni har en betalningsanmärkning.'][Math.min(3, L.miss)]}</p>` : ''}
      ${Object.entries(L.lofte).map(([k, o]) => `<p class="sub lan-lofte">✅ Lånelöfte ${LT[k].n.toLowerCase()}: upp till <b>${kr(o.amt)}</b>, gäller till dag ${o.until + 1}. Använd det när ni bjuder i Mäklaren${k === 'bil' ? ' eller hos bilhandlaren' : ''}.</p>`).join('')}
      <h4>Det här påverkar betyget</h4><ul class="lan-parts">${S.parts.map(([n, v]) => `<li><span>${esc(n)}</span><b class="${v >= 0 ? 'up' : 'down'}">${v > 0 ? '+' : ''}${v}</b></li>`).join('')}</ul>
      <div class="row lan-acts"><button data-go="spar">🐷 Spara & fonder</button><button data-go="bill">🧾 Räkningar${(G.bills || []).length ? ` (${G.bills.length})` : ''}</button><button data-go="skrap">🎟️ Skraplott</button><button data-go="anst">📞 Ring banken</button></div>`;
  } else if (LN.tab === 'rak' && typeof rakTab === 'function') { body = rakTab();
  } else if (LN.tab === 'van' && typeof vanTab === 'function') { body = vanTab();
  } else if (LN.tab === 'ut' && typeof utTab === 'function') { body = utTab();
  } else if (LN.tab === 'bud' && typeof budTab === 'function') { body = budTab();
  } else if (LN.tab === 'loans') {
    body = loans.length ? loans.map(l => {
      const T = LT[l.typ], d = lanDue(l), ltv = l.obj && !l.obj.car && l.val ? lanLtv(l) : null;
      return `<div class="lan-card"><div class="lan-ch"><b>${T.e} ${T.n}</b><span>${kr(l.left)} kvar</span></div>
        <div class="tsum">${lanRows([['Ränta', `${pct(l.rate)} ${l.fix ? `· bunden till dag ${l.fixTo + 1}` : '· rörlig'}`], ['Per vecka', `${kr(d.sum)} <small>(ränta ${kr(d.int)}, amortering ${kr(d.am)})</small>`], ...(ltv != null ? [['Belåningsgrad', `${Math.round(ltv * 100)} % · amortering ${lanReqPct(l) ? lanReqPct(l) + ' %/år' : 'frivillig'}`], ['Bankens värdering', kr(l.val)]] : []), ...(l.defer > dayOf() ? [['Anstånd', `till dag ${l.defer + 1}`]] : []), ...(l.typ === 'bygg' ? [['Blir bolån', `dag ${l.conv + 1}`]] : []), ['Lånat', `${kr(l.amt)} dag ${l.d0 + 1}${l.joint ? ' · tillsammans' : ''}`]])}</div>
        <div class="row lan-acts">${[1000, 5000].filter(v => v < l.left).map(v => `<button data-am="${l.id}:${v}" ${G.money < v + lanFee(l, v) ? 'disabled' : ''}>Amortera ${kr(v)}</button>`).join('')}<button data-am="${l.id}:all" ${G.money < l.left + lanFee(l, l.left) ? 'disabled' : ''}>Lös hela${lanFee(l, l.left) ? ` (+${kr(lanFee(l, l.left))} avgift)` : ''}</button>${ltv != null ? `<button data-val="${l.id}">Ny värdering 300 kr</button>` : ''}</div></div>`;
    }).join('') : '<p class="sub">Ni har inga lån. Under Ansök kan ni söka lån eller lånelöfte.</p>';
  } else if (LN.tab === 'ans') {
    if (LN.step === 0) body = lanTypes();
    else if (LN.step === 1 && LN.typ === 'snabb' && !LN.warned) body = `<div class="lan-warn"><b>⚠️ Tänk efter innan du tar ett snabblån</b><p>Snabblån har en ränta på över ${pct(lanRateOf('snabb', 0, 0))} och en avgift på 15 %. Ett lån på 3 000 kr kostar ${kr(lanCalc('snabb', 3000, 0, 0, 500).tot)} extra på bara två veckor. Missar du en betalning växer skulden snabbt.</p><div class="row end"><button id="lw-no">Avbryt</button><button id="lw-ok">Jag förstår</button></div></div>`;
    else if (LN.step === 1) body = `<h4>${LT[LN.typ].e} ${LT[LN.typ].n}</h4><p class="sub">${esc(LT[LN.typ].d)}${['bo', 'tomt', 'bil'].includes(LN.typ) ? ' Ni får ett lånelöfte som gäller en vecka.' : ''}</p>` + lanForm('ans');
    else {
      const r = LN.res, ic = { ok: '✅', lagre: '🟡', nej: '❌' }[r.res], head = { ok: 'Beviljat', lagre: 'Beviljat med lägre belopp', nej: 'Avslag' }[r.res];
      const lofte = ['bo', 'tomt', 'bil'].includes(LN.typ);
      body = `<div class="lan-ans lan-${r.res}"><b>${ic} ${head}</b><p>${esc(r.why)}</p>${r.res !== 'nej' ? `<div class="tsum">${lanRows([[lofte ? 'Lånelöfte' : 'Utbetalt', kr(r.amt)], ['Ränta', pct(r.rate)], ['Per vecka', kr(r.week)], ['Kvar att leva på / vecka', kr(r.kvar)]])}</div>${lofte ? `<p class="sub">Lånelöftet gäller till dag ${dayOf() + LAN_WK + 1}. ${LN.typ === 'bil' ? 'Köp bilen i Butik → Bilhandlaren.' : 'Nu kan ni bjuda högre i Mäklaren.'}</p>` : ''}` : ''}</div>
        <div class="row end"><button id="la-new">Ny ansökan</button>${lofte && r.res !== 'nej' && LN.typ !== 'bil' ? '<button id="la-mk" class="primary">Öppna Mäklaren</button>' : ''}</div>`;
    }
  } else if (LN.tab === 'calc') {
    body = `<div class="chips lan-ctyp">${['bo', 'tomt', 'bil', 'privat', 'snabb'].map(k => `<button data-ct="${k}" class="${LN.typ === k ? 'on' : ''}">${LT[k].e} ${LT[k].n}</button>`).join('')}</div>` + lanForm('calc') + `<p class="sub">Ett låneår är ett levnadsår (en vecka). Lånen dras varje fredag med ett års ränta och amortering.</p>`;
  } else if (LN.tab === 'hist') {
    body = L.log.length ? `<ul class="lan-log">${L.log.slice().reverse().map(x => `<li><span>${x.e}</span><div>${esc(x.txt)}<small>Dag ${x.d + 1}</small></div>${x.v ? `<b class="${x.v > 0 ? 'up' : 'down'}">${x.v > 0 ? '+' : '−'}${kr(Math.abs(x.v))}</b>` : ''}</li>`).join('')}</ul>` : '<p class="sub">Ingen historik än.</p>';
  } else {
    body = L.notes.length ? `<ul class="lan-log">${L.notes.slice().reverse().map(x => `<li class="${x.read ? '' : 'new'}"><span>${x.e}</span><div>${esc(x.txt)}<small>Dag ${x.d + 1}</small></div></li>`).join('')}</ul>` : '<p class="sub">Inga notiser.</p>';
    for (const n of L.notes) n.read = 1;
  }
  const nb = (G.bills || []).length, nl = (G.bills || []).filter(b => b.due < dayOf()).length;
  const tabs = [['over', 'Översikt'], ['rak', `Räkningar${nb ? ` <i class="cbad ${nl ? '' : 'soft'}">${nb}</i>` : ''}`], ['bud', 'Budget'], ['ut', 'Vägar ut'], ['loans', `Mina lån${loans.length ? ` (${loans.length})` : ''}`], ['ans', 'Ansök'], ['van', 'Vänner & familj'], ['calc', 'Kalkylator'], ['hist', 'Historik'], ['not', `Notiser${lanUnread() ? ` <i class="cbad">${lanUnread()}</i>` : ''}`]];
  modal(`<h2>🏦 Banken</h2><div class="chips lan-tabs">${tabs.map(([k, n]) => `<button data-lt="${k}" class="${LN.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="lan-body">${body}</div><div class="row end"><button id="lan-x">Stäng</button></div>`, 'lan-modal');
  lanWire();
}
function lanWire() {
  $('#lan-x').onclick = closeModal;
  if (typeof rakWire === 'function') rakWire();
  if (typeof vanWire === 'function') vanWire();
  if (typeof utWire === 'function') utWire();
  $$('#mbox [data-lt]').forEach(b => b.onclick = () => lanModal(b.dataset.lt));
  $$('#mbox [data-go]').forEach(b => b.onclick = () => {
    const k = b.dataset.go;
    if (k === 'spar') bankModal(); else if (k === 'bill') lanModal('rak'); else if (k === 'skrap') scratchModal();
    else if (k === 'anst') { const why = lanCanDefer(); if (why) { toast(why, '📞'); return; } lanAnstModal(); }
  });
  $$('#mbox [data-am]').forEach(b => b.onclick = () => { const [id, v] = b.dataset.am.split(':'), l = lanLoans().find(x => x.id === +id); if (!l) return; if (lanPay(l, v === 'all' ? l.left : +v)) sfx('money'); lanModal(); });
  $$('#mbox [data-val]').forEach(b => b.onclick = () => { const l = lanLoans().find(x => x.id === +b.dataset.val); if (!l || !spend(300)) return; const v = lanObjVal(l.obj); for (const x of lanOn(l.obj)) x.val = v; lanLog('📋', `Ny värdering: ${kr(v)}`, -300); toast(`Banken värderar nu säkerheten till ${kr(v)}.`, '📋'); lanModal(); });
  $$('#mbox [data-typ]').forEach(b => b.onclick = () => { LN.typ = b.dataset.typ; LN.step = 1; LN.warned = false; LN.amt = Math.min(LN.amt, LT[LN.typ].max || 1e9); LN.term = LT[LN.typ].def; LN.fix = 0; lanModal(); });
  $$('#mbox [data-ct]').forEach(b => b.onclick = () => { LN.typ = b.dataset.ct; LN.amt = Math.min(LN.amt, LT[LN.typ].max || 1e9); LN.term = LT[LN.typ].def || LN.term; LN.fix = 0; lanModal(); });
  $$('#mbox [data-fix]').forEach(b => b.onclick = () => { LN.fix = +b.dataset.fix; lanModal(); });
  const a = $('#lf-amt'); if (a) { a.oninput = () => { LN.amt = +a.value; a.parentNode.querySelector('b').textContent = kr(LN.amt); }; a.onchange = () => lanModal(); }
  const t = $('#lf-term'); if (t) { t.oninput = () => { LN.term = +t.value; t.parentNode.querySelector('b').textContent = LN.term + ' år'; }; t.onchange = () => lanModal(); }
  const j = $('#lf-joint'); if (j) j.onchange = () => { LN.joint = j.checked; lanModal(); };
  const bk = $('#lf-back'); if (bk) bk.onclick = () => { LN.step = 0; lanModal(); };
  const wn = $('#lw-no'); if (wn) wn.onclick = () => { LN.step = 0; lanModal(); };
  const wo = $('#lw-ok'); if (wo) wo.onclick = () => { LN.warned = true; lanModal(); };
  const sd = $('#lf-send'); if (sd) sd.onclick = () => {
    const r = LN.res = lanApply({ typ: LN.typ, amt: LN.amt, term: LN.term, fix: LN.fix, joint: LN.joint });
    lanLog('📝', `Ansökan om ${LT[LN.typ].n.toLowerCase()} ${kr(LN.amt)}: ${{ ok: 'beviljad', lagre: `beviljad med ${kr(r.amt)}`, nej: 'avslag' }[r.res]}`);
    if (r.res !== 'nej') {
      if (['bo', 'tomt', 'bil'].includes(LN.typ)) { lan().lofte[LN.typ] = { amt: r.amt, until: dayOf() + LAN_WK, term: r.term, fix: r.fix, joint: r.joint, typ: LN.typ }; lanNote('✅', `Lånelöfte för ${LT[LN.typ].n.toLowerCase()} på ${kr(r.amt)}.`); }
      else lanAdd(LN.typ, r.amt, { term: r.term, fix: r.fix, joint: r.joint });
      sfx('money');
    } else sfx('fail');
    LN.step = 2; lanModal();
  };
  const nw = $('#la-new'); if (nw) nw.onclick = () => { LN.step = 0; lanModal(); };
  const mk = $('#la-mk'); if (mk) mk.onclick = () => mkModal('sale');
}
function lanAnstModal() {
  modal(`<h2>📞 Ring banken</h2><p class="sub">Efter jobbförlust eller sjukdom kan ni få anstånd: ingen amortering under en tid. Räntan betalas som vanligt. Det går en gång vart fjärde år.</p>
    <div class="row end"><button id="an-x">Avbryt</button><button data-w="1">1 vecka</button><button data-w="2" class="primary">2 veckor</button></div>`, 'lan-modal');
  $('#an-x').onclick = () => lanModal();
  $$('#mbox [data-w]').forEach(b => b.onclick = () => { if (lanDefer(+b.dataset.w)) toast('Banken gav anstånd med amorteringen.', '📞'); lanModal('not'); });
}

// ---- in i mobilen -------------------------------------------------------------------------------------------------
{
  const A = TEL_APPS.find(a => a.id === 'bank');
  if (A) { A.n = 'Banken'; A.open = () => lanModal('over'); }
  TEL_ROWN['ph-bank'] = () => lanUnread();
}
