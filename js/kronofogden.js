/* Liv_Sim 2 – Kronofogden: betalningsföreläggande, bestridande och tingsrätten, utslag med betalningsanmärkning,
   löneutmätning med förbehållsbelopp, Kronofogdens besök med utmätning av saker (inte det man behöver för att leva)
   och avhysning när boendeavgiften inte betalas, med varning, uppsägning och en sista chans.
   Inställningar och brevtexter i rakdata.js (RAK.kfm, RAK.evict, RAK.letters). Sparas i G.rak:
   anm: [{ d, until, mal, amt }], kv: { at } (bokat besök), lastVisit, lone (har fått beslut), kfmOn, ev: { st, until, at }. */
'use strict';

const kfmC = () => RAK.kfm;
const kfmBills = () => rakOpen().filter(b => rakSt(b) === 'kfm');
const kfmDebt = () => rakSum(kfmBills());
const kfmYears = () => rakDiff().anm || kfmC().anmYears;
const kfmMal = b => b.mal || (b.mal = `${String(b.d0 % 90 + 10)}-${String(310007 + b.id * 4093).slice(-6)}`);
const rakAnmOn = () => G && G.rak && (G.rak.anm || []).some(a => a.until > dayOf());
function rakAnmUntil() { return Math.max(0, ...((G.rak && G.rak.anm) || []).map(a => a.until)); }

// minska skulden på en räkning (avgifter först, sedan ränta, sedan beloppet). Returnerar det som blev över.
function rakReduce(b, v) {
  for (const k of ['fees', 'int', 'amt']) { const x = Math.min(v, Math.round(b[k] || 0)); b[k] = (b[k] || 0) - x; v -= x; }
  if (rakOwe(b) <= 0) { G.bills = G.bills.filter(x => x !== b); const R = rak(); R.hist.push({ id: b.id, k: b.k, n: b.n, e: b.e, from: b.from, amt: 0, d: dayOf(), st: 'kfm' }); }
  return v;
}
// betala till Kronofogden: äldsta skulden först
function kfmApply(v) {
  for (const b of kfmBills().sort((a, c) => a.d0 - c.d0)) { if (v <= 0) break; v = rakReduce(b, v); }
  return v;
}

// ---- inkomst och förbehållsbelopp ---------------------------------------------------------------------------
function kfmIncome() { return hh().filter(isAdult).reduce((a, s) => a + (typeof lanWeekPay === 'function' ? lanWeekPay(s) : 0), 0); }
function kfmReserve() {
  const R = kfmC().reserve, H = hh();
  return Math.round(H.reduce((a, s) => a + (isAdult(s) ? R.adult : R.child), 0) * (rakDiff().res || 1)) + rakAmt('hyra');
}
function kfmTake() { return Math.max(0, Math.min(kfmDebt(), kfmIncome() - kfmReserve())); }

// ---- betalningsanmärkning ----------------------------------------------------------------------------------
function kfmAnm(b) {
  const R = rak(); R.anm = R.anm || [];
  const until = dayOf() + kfmYears() * LIFE_YEAR;   // år = levnadsår (alder.js)
  R.anm.push({ d: dayOf(), until, mal: kfmMal(b), amt: rakOwe(b) });
  if (typeof lan === 'function') { const L = lan(); L.anm = Math.max(L.anm || 0, until); }
  logEv(`Familjen fick en betalningsanmärkning (mål ${kfmMal(b)}).`);
  for (const s of hh().filter(isAdult)) addMood(s, 'kfm_anm');
}
function kfmToKfm(b, key, o) {
  b.st = 'kfm'; b.from = kfmC().from; kfmAnm(b);
  rakLetter(b, key, { ...rakFacts(b), ...o, mal: kfmMal(b), years: kfmYears(), from: key === 'dom' ? 'Tingsrätten' : kfmC().from });
}

// ---- varje morgon ---------------------------------------------------------------------------------------------
function kfmDay() {
  const R = rak(), d = dayOf(), C = kfmC(), f = rakF();
  for (const b of rakOpen().slice()) {
    const st = rakSt(b);
    if (['bf', 'domstol', 'kfm'].includes(st) && d > b.due) b.int = (b.int || 0) + b.amt * RAK.intYear * f / 100 / 28;   // räntan löper vidare
    if (st === 'ink' && b.last && d >= b.pdue + rakT(C.bfAfter)) {
      const fee = Math.round(C.bfFee * f); b.st = 'bf'; b.fees = (b.fees || 0) + fee; b.kdue = d + rakT(C.bfPay);
      rakLetter(b, 'bf', { ...rakFacts(b), fee, mal: kfmMal(b), due: rakDue(b.kdue), from: C.from });
    } else if (st === 'bf' && d > b.kdue) {
      const fee = Math.round(C.utslagFee * f); b.fees = (b.fees || 0) + fee; kfmToKfm(b, 'utslag', {});
    } else if (st === 'domstol' && d >= b.ddue) {
      if (b.wrong) { G.bills = G.bills.filter(x => x !== b); rakLetter(b, 'domOk', { mal: kfmMal(b), from: 'Tingsrätten' }); for (const s of hh().filter(isAdult)) addMood(s, 'krav_ratt'); continue; }
      const fee = Math.round(C.domFee * f); b.fees = (b.fees || 0) + fee; kfmToKfm(b, 'dom', { fee });
    }
  }
  // löneutmätning på fredagar
  if (weekday() === 5 && kfmDebt() > 0) {
    const take = Math.min(kfmTake(), Math.max(0, Math.floor(G.money)));
    if (take > 0) {
      const first = !R.lone; R.lone = 1;
      spend(take, false); kfmApply(take);
      if (first) rakLetter({ id: 0, from: C.from }, 'lone', { debt: kfmDebt() + take, inc: kfmIncome(), res: kfmReserve(), take, from: C.from });
      else rakLetter({ id: 0, from: C.from }, 'lonePart', { take, left: kfmDebt(), from: C.from });
    }
  }
  // besök när lönen inte räcker
  if (kfmDebt() > 0 && !R.kv && d - (R.lastVisit ?? -99) >= rakT(C.visitEvery) && kfmTake() <= 0) {
    R.kv = { at: d + rakT(C.visitNotice) };
    rakLetter({ id: 0, from: C.from }, 'besok', { debt: kfmDebt(), due: rakDue(R.kv.at), hour: C.visitHour, from: C.from });
  }
  if (R.kv && kfmDebt() <= 0) R.kv = null;
  // allt betalt
  if (kfmDebt() > 0) R.kfmOn = 1;
  else if (R.kfmOn) { R.kfmOn = 0; R.lone = 0; rakLetter({ id: 0, from: C.from }, 'kfmDone', { years: kfmYears(), from: C.from }); }
  evictDay();
}
{
  const _rp = rakPost;
  rakPost = function () {
    const R = rak(), day0 = R.day;
    _rp.apply(this, arguments);
    if (R.day === day0) return;
    rakLetter.batch = [];
    try { kfmDay(); } finally {
      const B = rakLetter.batch; rakLetter.batch = null;
      if (B.length === 1) toast(`✉️ ${B[0].from}: ${B[0].subj}`, '⚖️');
      else if (B.length > 1) toast(`${B.length} nya brev från Kronofogden och andra i Post.`, '⚖️');
      if (B.length) notify(`${B.length} nytt brev i Post.`);
    }
  };
}
// Kronofogdens besök: varje timme se om det är dags
{
  const _eh = evHour;
  evHour = function () {
    _eh.apply(this, arguments);
    const R = G && G.rak; if (!R || !R.kv) return;
    if (dayOf() >= R.kv.at && hourOf() >= kfmC().visitHour) {
      const s = hh().find(x => isAdult(x) && present(x)) || hh().find(isAdult); if (!s) return;
      R.kv = null; R.lastVisit = dayOf();
      if (kfmDebt() > 0) { evFire('kfm_besok', s, {}); if (typeof evShow === 'function' && UI.mode === 'live' && $('#modal').hidden) try { evShow(); } catch (e) { tyst(e); } }
    }
  };
}

// ---- utmätning av saker ---------------------------------------------------------------------------------------
function kfmSeizable() {
  const C = kfmC();
  const ok = (t, o) => { const D = OBJ[t]; return D && D.pr >= C.minItem && !D.nobuy && !D.fixed && !(o && o.baby) && !C.protect.includes(D.draw) && !(typeof PLANTS_OUT !== 'undefined' && PLANTS_OUT.includes(D.draw)); };
  // saker i hemmet och i förrådet
  return G.objs.filter(o => ok(o.t, o)).map(o => ({ t: o.t, o })).concat((G.inv || []).filter(e => ok(e.t)).map(e => ({ t: e.t, inv: e })))
    .sort((a, b) => OBJ[b.t].pr - OBJ[a.t].pr);
}
function kfmSeize() {
  const C = kfmC(), took = []; let sum = 0;
  for (const it of kfmSeizable()) {
    if (sum >= kfmDebt() || took.length >= (rakDiff().items || C.maxItems)) break;
    const v = Math.round(OBJ[it.t].pr * C.auction), o = it.o;
    if (o) { for (const s of G.sims) if (s.cur && s.cur.obj === o.id) cancelCur(s); removeObj(o); }
    else G.inv = G.inv.filter(e => e !== it.inv);
    took.push(`${OBJ[it.t].n}${o ? '' : ' (från förrådet)'} (${kr(v)})`); sum += v;
  }
  // bilen, om den inte är belånad
  const F = typeof ford === 'function' ? ford() : null, car = F && F.car;
  if (car && !car.out && sum < kfmDebt() && !(typeof lanOn === 'function' && lanOn({ car: 1 }).length) && carValue(car) >= C.carMin) {
    const v = Math.round(carValue(car) * C.auction); F.car = null; took.push(`bilen ${carModel(car.m).n} (${kr(v)})`); sum += v;
  }
  worldDirty = true;
  const left = kfmApply(sum); if (left > 0) earn(left);
  const R = rak();
  if (took.length) rakLetter({ id: 0, from: C.from }, 'besokProt', { list: took.map(t => '• ' + t).join('\n'), sum, left: kfmDebt(), from: C.from });
  else rakLetter({ id: 0, from: C.from }, 'besokTom', { left: kfmDebt(), from: C.from });
  logEv(took.length ? `Kronofogden utmätte ${took.length} saker för ${kr(sum)}.` : 'Kronofogden var på besök men hittade inget att utmäta.');
  return { took, sum };
}
Object.assign(EVENTS, {
  kfm_besok: {
    t: 'Kronofogden på besök', w: 0, cd: 0, who: () => false,
    text: s => `Det ringer på dörren. En handläggare från Kronofogden visar sin legitimation och vill se sig om i hemmet. Skulden är ${kr(kfmDebt())}. ${s.name} får inte vägra, men kan välja hur det går till.`,
    opts: [
      { n: 'Samarbeta och visa runt', hint: 'Det går fortare och lugnare', w: s => 3, fn: s => { const r = kfmSeize(); for (const x of hh().filter(isAdult)) addMood(x, 'kfm_besok'); return r.took.length ? `Handläggaren antecknar och bär ut ${r.took.length} sak${r.took.length > 1 ? 'er' : ''}. De säljs på auktion för ${kr(r.sum)}. Sängar, bord och barnens saker får stå kvar.` : 'Handläggaren hittar inget av värde som får tas. Ärendet ligger kvar.'; } },
      { n: 'Betala det som finns på kontot', hint: s => G.money > 0 ? `${kr(Math.min(G.money, kfmDebt()))} direkt` : 'Kontot är tomt', ok: s => G.money > 0, w: s => G.money > 0 ? 2 : 0, fn: s => { const v = Math.min(Math.floor(G.money), kfmDebt()); spend(v, false); kfmApply(v); if (kfmDebt() <= 0) return `${s.name} betalar ${kr(v)} och hela skulden är betald. Handläggaren går utan att ta något.`; const r = kfmSeize(); for (const x of hh().filter(isAdult)) addMood(x, 'kfm_besok'); return `${s.name} betalar ${kr(v)}. Resten tas genom utmätning${r.took.length ? ` av ${r.took.length} sak${r.took.length > 1 ? 'er' : ''}` : ''}.`; } },
      { n: 'Bli arg på handläggaren', hint: 'Hjälper inte', w: s => 1 + T(s, 'slarvig') * 2, fn: s => { const r = kfmSeize(); addMood(s, 'kfm_arg'); for (const x of hh().filter(isAdult)) addMood(x, 'kfm_besok'); return `"Det här är inte rättvist!" Handläggaren är lugn men bestämd och tar ${r.took.length ? `${r.took.length} sak${r.took.length > 1 ? 'er' : ''}` : 'inget, för det finns inget som får tas'}.`; } }
    ]
  },
  kfm_avhys: {
    t: 'Avhysning', w: 0, cd: 0, who: () => false,
    text: s => `Kronofogden och en låssmed står utanför dörren. Skulden för boendet betalades inte, och nu måste familjen lämna hemmet.`,
    opts: [
      { n: 'Packa och flytta', hint: 'Möblerna hamnar i förrådet', w: s => 3, fn: s => evictNow() },
      { n: 'Be om några minuter till', hint: 'Det ändrar ingenting', w: s => 1, fn: s => `Handläggaren nickar men flytten blir av. ${evictNow()}` }
    ]
  }
});
Object.assign(MOODLETS, {
  kfm_anm: { n: 'Fick en betalningsanmärkning', v: -18, emo: 'ledsen', dur: 2880 },
  kfm_besok: { n: 'Kronofogden var här', v: -22, emo: 'ledsen', dur: 1440 },
  kfm_arg: { n: 'Arg på Kronofogden', v: -8, emo: 'arg', dur: 480 },
  kfm_avhyst: { n: 'Blev avhyst', v: -35, emo: 'ledsen', dur: 4320 },
  kfm_upps: { n: 'Rädd att förlora hemmet', v: -12, emo: 'obekvam', dur: 1440 }
});

// ---- bestrida ett betalningsföreläggande → tingsrätten ----------------------------------------------------------
function kfmTvist(b) {
  if (rakSt(b) !== 'bf' || b.tv2) return false;
  const days = rakT(kfmC().domDays);
  b.tv2 = 1; b.st = 'domstol'; b.ddue = dayOf() + days;
  rakLetter(b, 'bfTvist', { mal: kfmMal(b), days, from: kfmC().from });
  return true;
}

// ---- avhysning --------------------------------------------------------------------------------------------------
const hyraBills = () => rakOpen().filter(b => b.k === 'hyra');
function evictDay() {
  const R = rak(), E = RAK.evict, d = dayOf(), hb = hyraBills(), debt = rakSum(hb);
  for (const b of hb) if (rakSt(b) === 'ink' && !b.evw) { b.evw = 1; if (!R.ev) rakLetter(b, 'evWarn', { due: rakDue(b.due), from: E.from }); }
  if (R.ev && !hb.length) { R.ev = null; rakLetter({ id: 0, from: E.from }, 'evStop', { from: E.from }); return; }
  if (!hb.length) return;
  if (rakDiff().evict === false) { R.ev = null; return; }   // på Lätt blir ingen avhyst
  const oldest = Math.min(...hb.map(b => b.due));
  if (!R.ev && d - oldest >= rakT(E.notice)) {
    R.ev = { st: 'upps', until: d + rakT(E.chance) };
    rakLetter({ id: 0, from: E.from }, 'evUpps', { debt, due: rakDue(R.ev.until), from: E.from });
    for (const s of hh().filter(isAdult)) addMood(s, 'kfm_upps');
  } else if (R.ev && R.ev.st === 'upps' && d > R.ev.until) {
    R.ev = { st: 'kfm', at: d + rakT(E.kfmDays) };
    rakLetter({ id: 0, from: kfmC().from }, 'evKfm', { due: rakDue(R.ev.at), from: kfmC().from });
    for (const s of hh().filter(isAdult)) addMood(s, 'kfm_upps');
  } else if (R.ev && R.ev.st === 'kfm' && d >= R.ev.at) {
    R.ev.st = 'nu';
    const s = hh().find(x => isAdult(x) && present(x)) || hh().find(isAdult);
    if (s) { evFire('kfm_avhys', s, {}); if (typeof evShow === 'function' && UI.mode === 'live' && $('#modal').hidden) try { evShow(); } catch (e) { tyst(e); } }
    else evictNow();
  }
}
// bostaden säljs, skulderna betalas och familjen flyttar till en mindre bostad med möblerna i förrådet
function evictNow() {
  const R = rak(), E = RAK.evict;
  if (!R.ev) return 'Avhysningen stoppades i sista stund.';
  const val = typeof homeVal === 'function' ? homeVal() - lotVal('hem') : houseValue(), sale = Math.round(Math.max(0, val) * E.sale / 100) * 100;
  const m0 = G.money;
  try { moveHouse(E.home, true); } finally { G.money = m0; }
  let left = sale;
  // bolån på hemmet, skulden för boendet och skulderna hos Kronofogden
  if (typeof lanOn === 'function') for (const l of lanOn({ slot: 'hem' })) { const p = Math.min(left, l.left); l.left -= p; left -= p; if (l.left <= 0) lan().loans = lan().loans.filter(x => x !== l); else l.obj = null; }
  for (const b of hyraBills().concat(kfmBills())) { if (left <= 0) break; const v = Math.min(left, rakOwe(b)); left -= v; left += rakReduce(b, v); }
  const paid = sale - left; if (left > 0) earn(left);
  R.ev = null;
  rakLetter({ id: 0, from: kfmC().from }, 'evDone', { sale, paid, rest: left, from: kfmC().from });
  for (const s of hh()) { addMood(s, 'kfm_avhyst'); s.moodlets = s.moodlets.filter(m => (m.id || m.k) !== 'nytt_hem'); }
  logEv('Familjen blev avhyst och fick flytta till en mindre bostad.');
  news('🚚', `Familjen ${G.name} har fått flytta från sitt hus.`);
  return `Bostaden såldes för ${kr(sale)}. ${kr(paid)} gick till skulderna${left > 0 ? ` och ${kr(left)} blev över` : ''}. Familjen bor nu i en liten stuga, och möblerna finns i förrådet.`;
}
