/* Liv_Sim 2 – vägar ut ur skulderna: fliken Vägar ut i Banken med delbetalning till Kronofogden, kommunens budget- och
   skuldrådgivning, skuldsanering, extrajobb, att sälja saker och att dra ner på kostnader, och belöningen Skuldfri!
   Inställningar och brevtexter i rakdata.js (RAK.ut, RAK.letters). Sparas i G.rak:
   rad (dag för mötet), cut { stream, internet, el, mobil }, san { debt, per, weeks, n, paid, miss } / sanAns { at, debt },
   sanUsed, hadDebt, freeN. På figurerna: gigDay (dagens extrajobb). */
'use strict';

const UTC = () => RAK.ut;
// alla skulder som inte är vanliga obetalda räkningar i tid
const utDebts = () => rakOpen().filter(b => rakSt(b) !== 'open');
const utDebt = () => rakSum(utDebts());
const utSurplus = () => (typeof kfmIncome === 'function' ? kfmIncome() - kfmReserve() : 0);
const utRad = () => { const R = G.rak || {}; return R.rad != null && dayOf() - R.rad <= 28; };

// ---- delbetalning till Kronofogden ----------------------------------------------------------------------------
function utKfmPay(v) {
  const debt = kfmDebt(); v = Math.min(Math.floor(v), debt, Math.floor(G.money)); if (v <= 0) return false;
  spend(v, false); kfmApply(v);
  const R = rak(), post = !!R.kv && v >= debt * UTC().postpone;
  if (post) { R.kv = null; R.lastVisit = dayOf(); }
  rakLetter({ id: 0, from: 'Kronofogden' }, 'kfmVol', { amt: v, left: kfmDebt(), post, from: 'Kronofogden' });
  sfx('money'); return true;
}

// ---- budget- och skuldrådgivning ------------------------------------------------------------------------------
const RAD_ORDER = { hyra: 1, el: 2, kfm: 3, forsakring: 5, mobil: 6, internet: 7, stream: 8 };
function utRadPlan() {
  const B = rakBudget(), list = utDebts().concat(rakOpen().filter(b => rakSt(b) === 'open'));
  const pr = b => rakSt(b) === 'kfm' || rakSt(b) === 'bf' ? 3 : RAD_ORDER[b.k] || (rakSt(b) === 'ink' ? 4 : 6);
  const order = list.slice().sort((a, b) => pr(a) - pr(b) || a.due - b.due).slice(0, 6).map((b, i) => `${i + 1}. ${b.n} hos ${b.from}: ${kr(rakOwe(b))}`).join('\n') || 'Inga skulder just nu – bra!';
  const tips = [];
  const C = rak().cut || {};
  if (RAK.types.stream.when(rakCtx()) && !C.stream) tips.push('• Säg upp streamingtjänsten så länge.');
  if (!C.el) tips.push('• Spara el: sänk värmen och släck lampor.');
  if (!C.mobil) tips.push('• Byt till ett billigare mobilabonnemang.');
  if (lanLoans().some(l => l.typ === 'snabb')) tips.push('• Betala snabblånen först – de är dyrast. Ta inga nya.');
  if (!hh().some(s => isAdult(s) && s.job)) tips.push('• Sök jobb. Utan inkomst går skulderna inte att betala.');
  tips.push('• Ta ett extrajobb eller sälj saker ni inte behöver.');
  if (utDebts().some(b => rakSt(b) === 'ink' && b.planUsed)) tips.push('• Be om en ny avbetalningsplan på inkassokraven.');
  return { debt: utDebt(), inc: B.ti, out: B.tf + B.food, left: B.left, order, tips: tips.join('\n'), san: utSanWhy() === '' };
}
TRIPS.radgivning = {
  n: 'Möte hos budget- och skuldrådgivningen', e: '🗂️', mins: () => UTC().rad.mins, where: 'hos budget- och skuldrådgivningen',
  home: s => utRadDone(s)
};
function utRadDone(s) {
  const R = rak(); R.rad = dayOf();
  rakLetter({ id: 0, from: UTC().rad.from }, 'radPlan', { ...utRadPlan(), from: UTC().rad.from });
  for (const x of hh().filter(isAdult)) addMood(x, 'ut_radgiven');
  if (s) logEv(`${s.name} var på budget- och skuldrådgivningen och fick en plan.`);
}
function utRadGo() {
  const s = lanWho(); if (!s) return;
  if (s.state === 'away' || !present(s)) { toast(`${s.name} är inte hemma just nu.`, '🗂️'); return; }
  clearQueue(s); queue(s, A.trip('radgivning'), true);
  toast(`${s.name} går till budget- och skuldrådgivningen. Mötet är gratis och tar ungefär en och en halv timme.`, '🗂️');
}
// efter rådgivningen går det att få en ny avbetalningsplan, även på en påminnelse
{
  const _cp = rakCanPlan;
  rakCanPlan = function (b) {
    if (_cp.apply(this, arguments)) return true;
    return utRad() && ['pam', 'ink'].includes(rakSt(b)) && rakOwe(b) >= 200 && !(b.planUsed > 1);
  };
  const _pl = rakPlan;
  rakPlan = function (b) { const used = b.planUsed; if (b && !b.nr && rakCanPlan(b)) b.nr = `NK-${String(104729 + b.id * 7919).slice(-6)}`; const ok = _pl.apply(this, arguments); if (ok && used) b.planUsed = 2; return ok; };
}

// ---- skuldsanering --------------------------------------------------------------------------------------------
function utSanWhy() {
  const R = G.rak || {}, S = UTC().san, debt = utDebt(), sur = Math.max(0, utSurplus());
  if (R.san) return 'Ni har redan en skuldsanering.';
  if (R.sanAns) return 'Ansökan prövas just nu.';
  if (R.sanUsed) return 'Ni har redan haft en skuldsanering.';
  if (!utRad()) return 'Gå först till budget- och skuldrådgivningen.';
  if (debt < S.min) return `Skulderna (${kr(debt)}) är för små. Skuldsanering är för den som har minst ${kr(S.min)} i skulder.`;
  if (sur * S.weeks >= debt) return `Ni kan betala skulderna själva på ${S.weeks} veckor med ${kr(sur)} i veckan. Gör en avbetalningsplan i stället.`;
  return '';
}
function utSanApply() {
  const why = utSanWhy(); if (why) { toast(why, '⚖️'); return false; }
  const R = rak(), S = UTC().san;
  R.sanAns = { at: dayOf() + rakT(S.days), debt: utDebt() };
  rakLetter({ id: 0, from: S.from }, 'sanAns', { debt: R.sanAns.debt, days: rakT(S.days), from: S.from });
  return true;
}
function utSanDecide() {
  const R = rak(), S = UTC().san, A = R.sanAns; R.sanAns = null;
  const bills = utDebts(), debt = rakSum(bills);
  if (debt < S.min) { rakLetter({ id: 0, from: S.from }, 'sanNej', { why: 'Skulderna har minskat så mycket att ni klarar dem själva.', from: S.from }); return; }
  const per = Math.max(S.minPer, Math.round(Math.max(0, utSurplus()) / 10) * 10);
  for (const b of bills) { G.bills = G.bills.filter(x => x !== b); R.hist.push({ id: b.id, k: b.k, n: b.n, e: b.e, from: b.from, amt: 0, d: dayOf(), st: 'san' }); }
  R.san = { debt, per, weeks: S.weeks, n: 0, paid: 0, miss: 0, d0: dayOf() }; R.sanUsed = 1; R.kv = null; R.hadDebt = 1;
  rakLetter({ id: 0, from: S.from }, 'sanOk', { debt, per, weeks: S.weeks, tot: per * S.weeks, miss: S.miss, from: S.from });
  for (const s of hh().filter(isAdult)) addMood(s, 'ut_sanering');
  logEv('Kronofogden beviljade skuldsanering. Nu gäller en stram budget i några veckor.');
}
function utSanFriday() {
  const R = rak(), Z = R.san, S = UTC().san; if (!Z) return;
  if (G.money >= Z.per) {
    spend(Z.per, false); Z.paid += Z.per; Z.n++;
    if (Z.n >= Z.weeks) {
      R.san = null;
      rakLetter({ id: 0, from: S.from }, 'sanDone', { weeks: Z.weeks, off: Math.max(0, Z.debt - Z.paid), from: S.from });
      logEv('Skuldsaneringen är klar och resten av skulderna är avskrivna.');
    } else rakLetter({ id: 0, from: S.from }, 'sanPart', { n: Z.n, weeks: Z.weeks, per: Z.per, from: S.from });
    return;
  }
  Z.miss++;
  if (Z.miss >= S.miss) {
    const left = Math.max(0, Z.debt - Z.paid); R.san = null;
    if (left > 0) { const b = rakAdd('gammal', left, { from: 'Kronofogden', n: 'Skulder efter upphävd skuldsanering', quiet: 1 }); b.st = 'kfm'; b.due = dayOf(); if (typeof kfmMal === 'function') kfmMal(b); }
    rakLetter({ id: 0, from: S.from }, 'sanStop', { left, from: S.from });
    for (const s of hh().filter(isAdult)) addMood(s, 'kfm_anm');
  } else rakLetter({ id: 0, from: S.from }, 'sanMiss', { per: Z.per, left: S.miss - Z.miss, from: S.from });
}

// ---- extrajobb ------------------------------------------------------------------------------------------------
TRIPS.extrajobb = {
  n: 'Extrajobb', e: '🧰', mins: (s, d) => (d ? d.h : 2) * 60,
  where: s => s.trip && s.trip.n ? `på extrajobb (${s.trip.n.toLowerCase()})` : 'på extrajobb',
  home: (s, d) => {
    if (!d) return;
    earn(d.pay); needAdd(s, 'energi', -d.en); addMood(s, 'ut_extrajobb');
    toast(`${s.name} kom hem från extrajobbet och tjänade ${kr(d.pay)}.`, d.e, s); logEv(`${s.name} tjänade ${kr(d.pay)} på ett extrajobb (${d.n.toLowerCase()}).`);
  }
};
function utGigOk(s, g) {
  if (!s || stageIdx(s) < 2) return 'Bara tonåringar och vuxna kan ta extrajobb.';
  if (g.adult && !isAdult(s)) return 'Bara för vuxna.';
  if (s.gigDay === dayOf()) return `${s.name} har redan haft ett extrajobb i dag.`;
  if (s.state === 'away' || !present(s)) return `${s.name} är inte hemma.`;
  if (s.needs && s.needs.energi < g.en) return `${s.name} är för trött.`;
  return '';
}
function utGig(k) {
  const s = selSim() && hh().includes(selSim()) ? selSim() : lanWho(), g = UTC().gigs.find(x => x.k === k), no = utGigOk(s, g);
  if (no) { toast(no, '🧰'); return false; }
  s.gigDay = dayOf(); clearQueue(s); queue(s, A.trip('extrajobb', { data: { ...g } }), true);
  toast(`${s.name} går iväg på extrajobb: ${g.n.toLowerCase()} i ${g.h} timmar.`, g.e, s);
  return true;
}

// ---- sälja saker ----------------------------------------------------------------------------------------------
function utSellable() {
  const P = typeof kfmC === 'function' ? kfmC().protect : [], ok = (t, o) => { const D = OBJ[t]; return D && D.pr * UTC().sell >= UTC().sellMin && !D.nobuy && !D.fixed && !(o && o.baby) && !P.includes(D.draw) && !(typeof PLANTS_OUT !== 'undefined' && PLANTS_OUT.includes(D.draw)); };
  return G.objs.filter(o => ok(o.t, o)).map(o => ({ t: o.t, o })).concat((G.inv || []).filter(e => ok(e.t)).map(e => ({ t: e.t, inv: e })))
    .sort((a, b) => OBJ[b.t].pr - OBJ[a.t].pr).slice(0, 6);
}
function utSell(i) {
  const it = utSellable()[i]; if (!it) return;
  const v = Math.round(OBJ[it.t].pr * UTC().sell / 10) * 10;
  if (it.o) { for (const s of G.sims) if (s.cur && s.cur.obj === it.o.id) cancelCur(s); removeObj(it.o); worldDirty = true; }
  else G.inv = G.inv.filter(e => e !== it.inv);
  earn(v); sfx('money'); toast(`${OBJ[it.t].n} såldes på ${UTC().sellFrom} för ${kr(v)}.`, '🏷️');
  logEv(`Familjen sålde ${OBJ[it.t].n} för ${kr(v)}.`);
}

// ---- dra ner på kostnader -------------------------------------------------------------------------------------
{
  const T = RAK.types, c = () => (G && G.rak && G.rak.cut) || {};
  const _sw = T.stream.when; T.stream.when = x => _sw(x) && !c().stream;
  const _iw = T.internet.when; T.internet.when = x => (!_iw || _iw(x)) && !c().internet;
  const _el = T.el.amt; T.el.amt = x => _el(x) * (c().el ? UTC().cut.el : 1);
  const _mo = T.mobil.amt; T.mobil.amt = x => { const v = _mo(x); return c().mobil ? v - (49 - UTC().cut.mobil) * (x.mobOk ?? x.phones) : v; };
}
const UT_CUTS = [
  ['stream', '📺', 'Säga upp streamingtjänsten', 'Sparar 39 kr i veckan. Lite tråkigare kvällar.'],
  ['internet', '🌐', 'Säga upp bredbandet', 'Sparar 79 kr i veckan. Mobilen får räcka.'],
  ['el', '⚡', 'Spara el', 'Elräkningen blir 20 % lägre, men det blir lite kallare hemma.'],
  ['mobil', '📱', 'Billigare mobilabonnemang', `${UTC().cut.mobil} kr i stället för 49 kr per person och vecka.`]
];
function utCut(k) {
  const R = rak(); R.cut = R.cut || {}; R.cut[k] = !R.cut[k];
  toast(R.cut[k] ? 'Ändringen gäller från nästa veckas räkningar.' : 'Tjänsten är tillbaka från nästa vecka.', '✂️');
}

// ---- Skuldfri! --------------------------------------------------------------------------------------------------
function utFreeCheck() {
  const R = rak();
  if (folLvl() >= 2 || R.san || (typeof kfmDebt === 'function' && kfmDebt() > 0)) { R.hadDebt = 1; return; }
  if (!R.hadDebt || folLvl() > 0 || R.sanAns) return;
  R.hadDebt = 0; R.freeN = (R.freeN || 0) + 1;
  const A = hh().filter(isAdult);
  for (const s of hh()) { addMood(s, isAdult(s) ? 'lan_skuldfri' : 'skuld_lattad'); if (s.moodlets) s.moodlets = s.moodlets.filter(m => !['skuld_oro', 'skuld_stress', 'skuld_kfm', 'skuld_barn', 'ut_sanering'].includes(m.k)); }
  for (const s of A) if (present(s) && typeof confetti === 'function') confetti(s);
  sfx('wish');
  if (typeof memory === 'function') memory(A, '🎉', 'Familjen blev skuldfri!');
  logEv('🎉 Familjen är skuldfri!');
  if (typeof news === 'function') news('🎉', `Familjen ${G.name} har betalat alla sina skulder.`);
  const show = () => { modal(`<div class="ut-free"><div class="ut-free-e">🎉</div><h2>Skuldfri!</h2><p>Alla skulder är betalda. Inga fler brev från inkasso eller Kronofogden.</p><p class="sub">Tips: lägg undan lite pengar varje vecka på sparkontot, så klarar ni nästa oväntade räkning.</p><div class="row end"><button id="ut-ok" class="primary">Härligt!</button></div></div>`, 'ut-free-m'); $('#ut-ok').onclick = closeModal; };
  if (UI.mode === 'live' && $('#modal').hidden) show(); else toast('🎉 Skuldfri! Alla skulder är betalda.', '🎉');
}

// ---- varje morgon ---------------------------------------------------------------------------------------------
{
  const _rp = rakPost;
  rakPost = function () {
    const R = rak(), day0 = R.day;
    _rp.apply(this, arguments);
    if (R.day === day0) return;
    rakLetter.batch = [];
    try {
      if (R.sanAns && dayOf() >= R.sanAns.at) utSanDecide();
      if (R.san && weekday() === 5) utSanFriday();
    } finally {
      const B = rakLetter.batch; rakLetter.batch = null;
      for (const m of B) toast(`✉️ ${m.from}: ${m.subj}`, '⚖️');
    }
    // stödet från rådgivningen gör oron lite mindre den första veckan
    if (R.rad != null && dayOf() - R.rad < UTC().rad.help) for (const s of hh().filter(isAdult)) if (s.moodlets) s.moodlets = s.moodlets.map(m => m.k === 'skuld_kfm' ? { ...m, k: 'skuld_stress' } : m);
    if (R.san) for (const s of hh().filter(isAdult)) if (s.moodlets) { s.moodlets = s.moodlets.filter(m => !['skuld_oro', 'skuld_stress', 'skuld_kfm'].includes(m.k)); addMood(s, 'ut_sanering'); }
    utFreeCheck();
  };
}
// direkt när sista skulden betalas, inte först nästa morgon
{
  const _pay = rakPay;
  rakPay = function () { const r = _pay.apply(this, arguments); try { if (G.rak) utFreeCheck(); } catch (e) { tyst(e); } return r; };
}

// ---- fliken Vägar ut ------------------------------------------------------------------------------------------
function utTab() {
  const R = rak(), C = R.cut || {}, debt = utDebt(), kd = kfmDebt(), Z = R.san, sanWhy = utSanWhy(), s = selSim() && hh().includes(selSim()) ? selSim() : lanWho();
  const sec = (e, h, body) => `<div class="ut-sec"><h4>${e} ${h}</h4>${body}</div>`;
  let h = `<div class="ut-top"><div><span>Skulder att lösa</span><b>${kr(debt)}</b></div><div><span>Kvar varje vecka</span><b class="${rakBudget().left < 0 ? 'lan-neg' : ''}">${kr(rakBudget().left)}</b></div></div>`;
  if (Z) h += sec('⚖️', 'Skuldsanering pågår', `<div class="ut-bar"><i style="width:${Z.n / Z.weeks * 100}%"></i></div><p class="sub">${Z.n} av ${Z.weeks} betalningar gjorda (${kr(Z.per)} varje fredag). Sedan skrivs ${kr(Math.max(0, Z.debt - Z.per * Z.weeks))} av.${Z.miss ? ` <span class="lan-neg">${Z.miss} missad betalning.</span>` : ''}</p>`);
  if (kd > 0) h += sec('🏛️', 'Betala till Kronofogden', `<p class="sub">Skuld hos Kronofogden: <b>${kr(kd)}</b>. Varje frivillig betalning minskar skulden, och betalar ni minst ${Math.round(UTC().postpone * 100)} % skjuts ett bokat besök upp.</p><div class="ut-row">${UTC().kfmPart.map(v => `<button data-ukfm="${v}" ${G.money < Math.min(v, kd) ? 'disabled' : ''}>${kr(Math.min(v, kd))}</button>`).join('')}<button data-ukfm="all" class="primary" ${G.money < kd ? 'disabled' : ''}>Allt</button></div>`);
  const plans = rakOpen().filter(b => rakCanPlan(b));
  h += sec('📆', 'Avbetalningsplan', plans.length ? `<p class="sub">Dela upp en skuld på fyra fredagar.</p>${plans.map(b => `<div class="trp-van"><div><b>${esc(b.n)}</b><small>${esc(b.from)} · ${kr(rakOwe(b))}</small></div><button data-uplan="${b.id}">Ansök</button></div>`).join('')}` : `<p class="sub">${utDebts().some(b => ['pam', 'ink'].includes(rakSt(b))) ? 'Inga krav kan delas upp just nu. Budget- och skuldrådgivningen kan hjälpa till att förhandla.' : 'Avbetalningsplan går att få på inkassokrav (och på påminnelser efter rådgivningen).'}</p>`);
  h += sec('🗂️', 'Budget- och skuldrådgivning', `<p class="sub">Gratis hjälp från kommunen: en budget, vad som ska betalas först och hjälp att förhandla med fordringsägarna.${utRad() ? ` <b>Ni var där dag ${R.rad + 1}.</b>` : ''}</p><div class="ut-row"><button data-urad="1" ${s && s.awayKind === 'radgivning' ? 'disabled' : ''}>${s ? `Skicka ${esc(s.name)} på möte (1,5 h)` : 'Boka möte'}</button></div>`);
  if (!Z) h += sec('⚖️', 'Skuldsanering', `<p class="sub">För den som har så stora skulder att de inte går att betala. Man betalar det man kan i ${UTC().san.weeks} veckor och sedan skrivs resten av.</p>${R.sanAns ? `<p class="sub"><b>Ansökan prövas. Beslut ${rakDayShort(R.sanAns.at)}.</b></p>` : sanWhy ? `<p class="sub ut-why">${esc(sanWhy)}</p>` : '<div class="ut-row"><button data-usan="1" class="primary">Ansök om skuldsanering</button></div>'}`);
  h += sec('🧰', 'Extrajobb', `<p class="sub">${s ? esc(s.name) + ' kan ta ett extrajobb om dagen.' : ''}</p>${UTC().gigs.map(g => { const no = utGigOk(s, g); return `<div class="trp-van"><div><b>${g.e} ${esc(g.n)}</b><small>${g.h} h · ${kr(g.pay)}${g.adult ? ' · vuxna' : ''}</small></div><button data-ugig="${g.k}" ${no ? `disabled title="${esc(no)}"` : ''}>${no && s && s.gigDay === dayOf() ? 'Klart i dag' : 'Ta jobbet'}</button></div>`; }).join('')}`);
  const sl = utSellable();
  h += sec('🏷️', `Sälja saker på ${UTC().sellFrom}`, sl.length ? `<p class="sub">Begagnat ger ungefär halva priset. Det man behöver för att leva finns inte med.</p>${sl.map((it, i) => `<div class="trp-van"><div><b>${esc(OBJ[it.t].n)}</b><small>${it.inv ? 'I förrådet' : 'Hemma'} · nypris ${kr(OBJ[it.t].pr)}</small></div><button data-usell="${i}">Sälj ${kr(Math.round(OBJ[it.t].pr * UTC().sell / 10) * 10)}</button></div>`).join('')}` : '<p class="sub">Inget av värde att sälja.</p>');
  h += sec('✂️', 'Dra ner på kostnader', UT_CUTS.map(([k, e, n, d]) => `<div class="trp-van"><div><b>${e} ${esc(n)}</b><small>${esc(d)}</small></div><button data-ucut="${k}" class="${C[k] ? 'on' : ''}" aria-pressed="${!!C[k]}">${C[k] ? 'Gjort ✓' : 'Gör det'}</button></div>`).join(''));
  return h;
}
function utWire() {
  const re = () => lanModal('ut');
  $$('#mbox [data-ukfm]').forEach(b => b.onclick = () => { utKfmPay(b.dataset.ukfm === 'all' ? kfmDebt() : +b.dataset.ukfm); re(); });
  $$('#mbox [data-uplan]').forEach(b => b.onclick = () => { const x = rakOpen().find(y => y.id === +b.dataset.uplan); if (x && rakPlan(x)) sfx('pop'); re(); });
  $$('#mbox [data-urad]').forEach(b => b.onclick = () => { utRadGo(); re(); });
  $$('#mbox [data-usan]').forEach(b => b.onclick = () => { if (utSanApply()) sfx('pop'); re(); });
  $$('#mbox [data-ugig]').forEach(b => b.onclick = () => { utGig(b.dataset.ugig); re(); });
  $$('#mbox [data-usell]').forEach(b => b.onclick = () => { utSell(+b.dataset.usell); re(); });
  $$('#mbox [data-ucut]').forEach(b => b.onclick = () => { utCut(b.dataset.ucut); re(); });
}
// delbetalning till Kronofogden direkt från breven
{
  const _pm = postModal;
  postModal = function (id) {
    _pm.apply(this, arguments);
    const pk = $('#po-kfm'); if (!pk || kfmDebt() <= 0) return;
    pk.insertAdjacentHTML('beforebegin', UTC().kfmPart.filter(v => v < kfmDebt()).map(v => `<button data-pkfm="${v}" ${G.money < v ? 'disabled' : ''}>Betala ${kr(v)}</button>`).join(''));
    $$('#mbox [data-pkfm]').forEach(b => b.onclick = () => { utKfmPay(+b.dataset.pkfm); postModal(id); });
  };
}

Object.assign(MOODLETS, {
  ut_radgiven: { n: 'Fick hjälp med ekonomin', v: 10, emo: 'glad', dur: 1440 },
  ut_sanering: { n: 'Ser ljuset i tunneln', v: 4, emo: 'glad', dur: 1500 },
  ut_extrajobb: { n: 'Tjänade extra pengar', v: 5, emo: 'glad', dur: 480 }
});
