/* Liv_Sim 2 – räkningar och budget. Återkommande räkningar (boendeavgift, el, mobil, bredband, hemförsäkring,
   streaming) kommer varje vecka med förfallodag, engångsräkningar kommer från händelser. Räkningarna ligger i
   G.bills (obetalda) och syns i Banken-appen under Räkningar, där man kan betala eller slå på autogiro.
   Fliken Budget visar inkomster, fasta utgifter och vad som blir kvar. Inställningar i rakdata.js.
   Sparas i G.rak = { nid, auto: {typ: true}, spar: autogirot får ta från sparkontot, hist: [betalda], cyc, day, diff }. */
'use strict';

function rak() {
  if (!G.rak) G.rak = { nid: 1, auto: {}, hist: [], cyc: -1, day: -1, diff: 'normal' };
  const R = G.rak; if (!R.post) R.post = [];
  // gamla räkningar från före räkningssystemet
  for (const b of G.bills) if (!b.id) Object.assign(b, { id: R.nid++, k: 'gammal', n: 'Räkning', e: '🧾', from: RAK.once.gammal.from, d0: dayOf(b.at || G.t), due: dayOf(b.at || G.t) + RAK.dueDays });
  return R;
}
const rakDiff = () => RAK.diff[(G.rak && G.rak.diff) || 'normal'] || RAK.diff.normal;
const rakT = d => Math.max(1, Math.round(d * rakDiff().t));
const rakDef = k => RAK.types[k] || RAK.once[k] || RAK.once.gammal;
function rakCtx() {
  const H = hh();
  return {
    val: typeof lotValue === 'function' ? lotValue(true) : 20000,
    adults: H.filter(s => isAdult(s)).length, kids: H.filter(s => !isAdult(s)).length,
    phones: H.filter(s => stageIdx(s) >= 2).length,
    season: seasonOf()[0], tv: G.objs.some(o => OBJ[o.t] && OBJ[o.t].draw === 'tv')
  };
}
const rakAmt = (k, c) => Math.max(10, Math.round(RAK.types[k].amt(c || rakCtx()) / 10) * 10);
const rakOpen = () => (G && G.bills) || [];
// skulden på en räkning: belopp + dröjsmålsränta + avgifter (eller det som är kvar på en avbetalningsplan)
const rakOwe = b => b.plan ? b.plan.left : b.amt + Math.round(b.int || 0) + (b.fees || 0);
const rakSum = list => list.reduce((a, b) => a + (b.id ? rakOwe(b) : b.amt), 0);
function rakDayShort(d) { const t = dayOf(); return d === t ? 'idag' : d === t + 1 ? 'i morgon' : `${WEEKDAYS[(d + 1) % 7].slice(0, 3).toLowerCase()} d${d + 1}`; }
function rakDayStr(d) { const t = dayOf(); return d === t ? 'idag' : d === t + 1 ? 'i morgon' : d === t - 1 ? 'i går' : `${WEEKDAYS[weekday(d * 1440)].toLowerCase()} ${dateStr(d * 1440)}`; }

// ---- skapa och betala räkningar ----------------------------------------------------------------------------
function rakAdd(k, amt, o = {}) {
  const R = rak(), D = rakDef(k), days = o.days ?? (RAK.types[k] ? RAK.dueDays : D.days || RAK.dueDays);
  const b = { id: R.nid++, k, n: o.n || D.n, e: D.e, from: o.from || D.from, amt: Math.round(amt), at: G.t, d0: dayOf(), due: dayOf() + rakT(days), txt: o.txt || '' };
  G.bills.push(b);
  if (!o.quiet) { toast(`${b.e} ${b.n} på ${kr(b.amt)} från ${b.from}. Förfaller ${rakDayStr(b.due)}.`, '📬'); }
  return b;
}
function rakPay(b, quiet) {
  if (!G.bills.includes(b)) return false;
  const owe = rakOwe(b);
  if (G.money < owe) { if (!quiet) { toast(`Det finns inte ${kr(owe)} på kontot.`, '💸'); sfx('fail'); } return false; }
  spend(owe, false); G.bills = G.bills.filter(x => x !== b);
  const R = rak(); R.hist.push({ id: b.id, k: b.k, n: b.n, e: b.e, from: b.from, amt: owe, d: dayOf(), late: dayOf() > b.due, st: b.st });
  if (R.hist.length > 40) R.hist.shift();
  rakPower();
  return true;
}
// betala alla räkningar som pengarna räcker till, de som förfaller först
payBills = function () {
  const open = rakOpen().slice().sort((a, b) => a.due - b.due), tot = rakSum(open);
  if (!open.length) { toast('Inga räkningar att betala just nu.', '📭'); return; }
  let paid = 0, n = 0;
  for (const b of open) { const v = rakOwe(b); if (rakPay(b, true)) { paid += v; n++; } }
  if (!n) { toast(`Räkningarna är på ${kr(tot)} – det har ni inte råd med just nu.`, '💸'); return; }
  toast(n === open.length ? `Alla räkningar är betalda (${kr(paid)}).` : `${n} av ${open.length} räkningar betalades (${kr(paid)}). Pengarna räckte inte till resten.`, '🧾');
  logEv(`Räkningar på ${kr(paid)} betalades.`);
};
// den gamla räkningen var tredje dag ersätts av de återkommande räkningarna
newBill = function () { G.billDay = dayOf(); };

// ---- strömmen: elbolaget stänger av när elräkningen är för sen -----------------------------------------------
// (en elräkning med avbetalningsplan eller som är bestridd stänger inte av strömmen)
function billPowerOk() { return !rakOpen().some(b => b.k === 'el' && !RAK.elLugn.includes(b.st) && dayOf() - b.due > rakT(RAK.elCut)); }
function rakPower() {
  const ok = billPowerOk();
  if (!ok && G.power) { G.power = false; toast(RAK.txt.elCut, '🔌'); logEv('Strömmen stängdes av på grund av en obetald elräkning.'); }
  else if (ok && !G.power && !(G.nat && G.nat.out)) { G.power = true; toast(RAK.txt.elBack, '💡'); }
}

// ---- autogiro: dras kl. 9 på förfallodagen. Saknas pengar försöker banken igen varje timme tills det går -------------
// valet "Ta från sparkontot": flyttar precis så mycket som saknas, och bara om det räcker till hela betalningen
function rakSpar(summa) {
  const E = eco(), fattas = Math.ceil(summa - G.money);
  if (!rak().spar || fattas <= 0 || (E.save || 0) < fattas) return 0;
  E.save -= fattas; G.money += fattas; return fattas;
}
function rakGiro(ny) {
  const R = rak(), d = dayOf(), nr = b => { const i = RAK.giroForst.indexOf(b.k); return i < 0 ? 99 : i; };
  const L = rakOpen().filter(b => R.auto[b.k] && !RAK.giroEj.includes(b.st) && (b.due < d || (b.due === d && hourOf() >= RAK.postHour)));
  for (const b of L.sort((a, b) => nr(a) - nr(b) || a.due - b.due)) {
    const sp = rakSpar(rakOwe(b));
    if (rakPay(b, true)) toast(RAK.txt.autoOk(b) + (sp ? ' ' + RAK.txt.autoSpar(sp) : ''), '🏦');
    else if (ny && b.due === d) { toast(RAK.txt.autoFail(b), '⚠️'); if (typeof lanNote === 'function') lanNote('⚠️', RAK.txt.autoFail(b)); }
  }
  if (!G.power && billPowerOk()) rakPower();
}

// ---- posten varje morgon --------------------------------------------------------------------------------------
function rakPost() {
  const R = rak(), d = dayOf();
  if (R.day === d) return; R.day = d;
  // nya återkommande räkningar
  if (weekday() === RAK.arrive && R.cyc !== d) {
    R.cyc = d; const c = rakCtx(), list = [];
    for (const [k, T] of Object.entries(RAK.types)) { if (T.when && !T.when(c)) continue; list.push(rakAdd(k, rakAmt(k, c), { quiet: 1 })); }
    if (list.length) { toast(`${RAK.txt.post(list.length)} Totalt ${kr(rakSum(list))}, förfaller ${rakDayStr(list[0].due)}.`, '📬'); notify(RAK.txt.post(list.length)); }
  }
  // autogiro på förfallodagen, påminnelse dagen innan och notis när förfallodagen har passerat
  rakGiro(true);
  for (const b of rakOpen().slice()) {
    if (b.st && b.st !== 'open') continue;
    if (b.due === d + 1 && !R.auto[b.k]) { if (typeof lanNote === 'function') lanNote('📅', RAK.txt.dueSoon(b)); }
    else if (b.due === d - 1) { if (typeof lanNote === 'function') lanNote('🔴', RAK.txt.overdue(b)); }
  }
  rakPower();
}
{ const _eh = evHour; evHour = function () { _eh.apply(this, arguments); if (G) try { if (hourOf() === RAK.postHour) rakPost(); else rakGiro(); } catch (e) { console.warn('rakPost', e); } }; }

// ---- budget -----------------------------------------------------------------------------------------------------
function rakBudget() {
  const c = rakCtx(), inc = [], fix = [];
  for (const s of hh().filter(s => isAdult(s))) {
    const w = typeof lanWeekPay === 'function' ? lanWeekPay(s) : 0;
    if (w) inc.push([`${s.name} (lön)`, w]); else if (s.akassa) inc.push([`${s.name} (a-kassa)`, s.akassa.amt * 7]);
  }
  const E = G.eco || {}; if (E.save > 0) inc.push(['Ränta på sparkontot', Math.round(E.save * (Math.pow(1.004, 7) - 1))]);
  for (const [k, T] of Object.entries(RAK.types)) { if (T.when && !T.when(c)) continue; fix.push([`${T.e} ${T.n}`, rakAmt(k, c), k]); }
  if (typeof lanWeekAll === 'function' && lanWeekAll()) fix.push(['🏦 Lån (dras på fredagar)', lanWeekAll(), 'lan']);
  const food = typeof lanLiving === 'function' ? lanLiving() : 0;
  const ti = rakSum(inc.map(([, v]) => ({ amt: v }))), tf = rakSum(fix.map(([, v]) => ({ amt: v })));
  return { inc, fix, food, ti, tf, left: ti - tf - food };
}

// ---- flikarna i Banken ----------------------------------------------------------------------------------------
function rakTab() {
  const R = rak(), open = rakOpen().slice().sort((a, b) => a.due - b.due), late = open.filter(b => b.due < dayOf()), c = rakCtx();
  const row = b => {
    const lateD = dayOf() - b.due;
    return `<div class="rak-bill ${lateD > 0 ? 'late' : ''}"><span class="rak-e">${b.e}</span><div><b>${esc(b.n)}</b><small>${esc(b.from)}</small><small>${typeof rakWhen === 'function' ? rakWhen(b) : lateD > 0 ? `Förfallen sedan ${lateD} d` : `Förfaller ${rakDayShort(b.due)}`}${R.auto[b.k] && lateD <= 0 ? ' · autogiro' : ''}</small></div><b class="rak-amt">${kr(rakOwe(b))}${typeof rakChip === 'function' ? rakChip(b) : ''}</b><button data-rp="${b.id}" ${G.money < rakOwe(b) ? 'disabled' : ''}>Betala</button></div>`;
  };
  const types = Object.entries(RAK.types).filter(([, T]) => !T.when || T.when(c));
  return `<div class="bank">
      <div class="bcard ${late.length ? 'rak-red' : ''}"><span>🧾 Obetalt</span><b>${kr(rakSum(open))}</b><small class="sub">${open.length} räkningar${late.length ? ` · ${late.length} förfallna` : ''}</small></div>
      <div class="bcard"><span>💰 Saldo</span><b>${kr(G.money)}</b><small class="sub">Nästa post ${rakDayStr(dayOf() + ((RAK.arrive - weekday() + 7) % 7 || 7))}</small></div></div>
    ${open.length ? `<div class="row lan-acts"><button id="rak-all" class="primary" ${G.money < Math.min(...open.map(rakOwe)) ? 'disabled' : ''}>Betala alla (${kr(rakSum(open))})</button></div>` : ''}
    <h4>Obetalda</h4>${open.length ? open.map(row).join('') : '<p class="sub">Inga obetalda räkningar. 🎉</p>'}
    <h4>Återkommande varje vecka</h4><p class="sub">Med autogiro betalas räkningen automatiskt på förfallodagen. Räcker inte pengarna försöker banken igen tills det går, med elen och boendet först.</p>
    ${types.map(([k, T]) => `<div class="rak-bill"><span class="rak-e">${T.e}</span><div><b>${esc(T.n)}</b><small>${kr(rakAmt(k, c))}/vecka · ${esc(T.from)}</small></div><button class="rak-ag ${R.auto[k] ? 'on' : ''}" data-ag="${k}" aria-pressed="${!!R.auto[k]}">${R.auto[k] ? 'Autogiro på' : 'Autogiro av'}</button></div>`).join('')}
    <div class="rak-bill"><span class="rak-e">🐷</span><div><b>Ta från sparkontot</b><small>Där finns ${kr(eco().save || 0)}</small></div><button class="rak-ag ${R.spar ? 'on' : ''}" id="rak-spar" aria-pressed="${!!R.spar}">${R.spar ? 'På' : 'Av'}</button></div>
    <p class="sub">Räcker inte kontot till autogirot eller lånen tas det som fattas från sparkontot.</p>
    ${R.hist.length ? `<h4>Senast betalda</h4><ul class="lan-log">${R.hist.slice(-6).reverse().map(h => `<li><span>${h.e}</span><div>${esc(h.n)}<small>Dag ${h.d + 1}${h.late ? ' · betald sent' : ''}</small></div><b class="down">−${kr(h.amt)}</b></li>`).join('')}</ul>` : ''}`;
}
function budTab() {
  const B = rakBudget(), mx = Math.max(1, B.ti, B.tf + B.food), bar = (v, cls) => `<i class="${cls}" style="width:${Math.max(0, v) / mx * 100}%"></i>`;
  const list = rows => rows.map(([n, v]) => `<div><span>${esc(n)}</span><b>${kr(v)}</b></div>`).join('');
  return `<p class="sub">Per vecka (en räkningsperiod). Räknat på nuvarande jobb, räkningar och lån.</p>
    <div class="rak-bars"><div><span>In</span><div class="rak-bar">${bar(B.ti, 'in')}</div><b>${kr(B.ti)}</b></div><div><span>Ut</span><div class="rak-bar">${bar(B.tf, 'fix')}${bar(B.food, 'food')}</div><b>${kr(B.tf + B.food)}</b></div></div>
    <h4>Inkomster</h4><div class="tsum">${B.inc.length ? list(B.inc) : '<div><span>Ingen inkomst just nu</span><b>0 kr</b></div>'}<div class="tot"><span>Summa</span><b>${kr(B.ti)}</b></div></div>
    <h4>Fasta utgifter</h4><div class="tsum">${list(B.fix)}<div class="tot"><span>Summa</span><b>${kr(B.tf)}</b></div></div>
    <h4>Rörliga utgifter</h4><div class="tsum"><div><span>🛒 Mat och vardag (uppskattat)</span><b>${kr(B.food)}</b></div></div>
    <div class="tsum rak-left ${B.left < 0 ? 'neg' : ''}"><div class="tot"><span>Kvar varje vecka</span><b>${B.left < 0 ? '−' : ''}${kr(Math.abs(B.left))}</b></div></div>
    ${B.left < 0 ? '<p class="sub warn">Utgifterna är större än inkomsterna. Se över abonnemangen, skaffa ett (bättre) jobb eller spara på något.</p>' : ''}`;
}
function rakWire() {
  $$('#mbox [data-rp]').forEach(b => b.onclick = () => { const x = rakOpen().find(y => y.id === +b.dataset.rp); if (x && rakPay(x)) { sfx('money'); toast(`${x.n} på ${kr(x.amt)} är betald.`, '🧾'); } lanModal('rak'); });
  $$('#mbox [data-ag]').forEach(b => b.onclick = () => { const R = rak(), k = b.dataset.ag; R.auto[k] = !R.auto[k]; toast(`Autogiro för ${RAK.types[k].n.toLowerCase()} är ${R.auto[k] ? 'på' : 'av'}.`, '🏦'); if (R.auto[k]) rakGiro(); lanModal('rak'); });
  const sp = $('#rak-spar'); if (sp) sp.onclick = () => { const R = rak(); R.spar = !R.spar; toast(`Autogirot ${R.spar ? 'får ta' : 'tar inte'} från sparkontot när kontot är tomt.`, '🐷'); if (R.spar) rakGiro(); lanModal('rak'); };
  const a = $('#rak-all'); if (a) a.onclick = () => { payBills(); lanModal('rak'); };
}

// ---- engångsräkningar från händelser -------------------------------------------------------------------------
const rakRnd = E => E.amt || Math.round((E.min + Math.random() * (E.max - E.min)) / 10) * 10;
Object.assign(EVENTS, {
  rak_tand: {
    t: 'Tandvärk', w: .5, cd: 10, who: s => stageIdx(s) >= 1,
    text: s => `${s.name} har ont i en tand och det blir inte bättre.`,
    opts: [
      { n: 'Boka tid hos tandläkaren', hint: 'En räkning kommer efteråt', w: s => 3, fn: s => { const b = rakAdd('tand', rakRnd(RAK.events.tand), { quiet: 1 }); needAdd(s, 'komfort', 10); return `Tandläkaren lagade ett hål. Räkningen på ${kr(b.amt)} kommer i Banken och förfaller ${rakDayStr(b.due)}.`; } },
      { n: 'Vänta och se', hint: 'Kan bli värre', w: s => 1 + T(s, 'lat') * 2, fn: s => { addMood(s, 'tandvark'); return `${s.name} biter ihop och hoppas att det går över.`; } }
    ]
  },
  rak_lacka: {
    t: 'Vattenläcka', w: .35, cd: 14, who: s => isAdult(s),
    text: s => `Det droppar från röret under diskbänken och golvet är blött. ${s.name} måste göra något.`,
    opts: [
      { n: 'Ringa en rörmokare', hint: 'Faktura från Fixarna', w: s => 3, fn: s => { const b = rakAdd('rep', rakRnd(RAK.events.rep), { quiet: 1 }); return `Rörmokaren bytte packningen på en halvtimme. Räkningen på ${kr(b.amt)} förfaller ${rakDayStr(b.due)}.`; } },
      { n: 'Laga själv', hint: 'Händig? Annars blir det dyrare', w: s => 1 + (s.skills.logik || 0) * .5, fn: s => { if (Math.random() < .3 + (s.skills.logik || 0) * .08) return `${s.name} skruvar och tätar, och läckan är borta. Gratis!`; const b = rakAdd('rep', rakRnd(RAK.events.rep) + 500, { quiet: 1 }); return `Det blev värre. Rörmokaren fick komma ändå, och räkningen blev ${kr(b.amt)}.`; } }
    ]
  },
  rak_pbot: {
    t: 'Parkeringsavgift', w: .3, cd: 12, who: s => isAdult(s) && typeof famCar === 'function' && !!famCar(),
    text: s => `En lapp sitter under vindrutetorkaren på familjens bil. ${s.name} stod för länge vid torget.`,
    opts: [
      { n: 'Suck. Betala senare', hint: `${RAK.events.pbot.amt} kr`, w: s => 3, fn: s => { const b = rakAdd('pbot', RAK.events.pbot.amt, { quiet: 1 }); addMood(s, 'pbot'); return `Parkeringsavgiften på ${kr(b.amt)} ligger i Banken och förfaller ${rakDayStr(b.due)}.`; } }
    ]
  },
  rak_fart: {
    t: 'Fortkörning', w: .15, cd: 20, who: s => isAdult(s) && typeof famCar === 'function' && !!famCar(),
    text: s => `En polisbil blinkar bakom ${s.name} på väg hem. Det gick lite för fort förbi skolan.`,
    opts: [
      { n: 'Erkänna direkt', hint: `Böter ${RAK.events.bot.amt} kr`, w: s => 2, fn: s => { const b = rakAdd('bot', RAK.events.bot.amt, { quiet: 1 }); addMood(s, 'pbot'); return `Polisen skriver ut ett bötesföreläggande på ${kr(b.amt)}. Det förfaller ${rakDayStr(b.due)}.`; } },
      { n: 'Försöka prata sig ur det', hint: 'Charm hjälper', w: s => 1 + s.skills.charm * .3, fn: s => { if (Math.random() < .15 + s.skills.charm * .06) return `"Kör försiktigt nu." ${s.name} slipper undan med en varning!`; const b = rakAdd('bot', RAK.events.bot.amt, { quiet: 1 }); addMood(s, 'pbot'); return `Polisen var inte imponerad. Böterna på ${kr(b.amt)} kommer ändå.`; } }
    ]
  }
});
Object.assign(MOODLETS, {
  tandvark: { n: 'Tandvärk', v: -8, emo: 'obekvam', dur: 720 },
  pbot: { n: 'Fick böter', v: -5, emo: 'arg', dur: 300 }
});
