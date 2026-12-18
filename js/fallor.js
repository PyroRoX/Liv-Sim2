/* Liv_Sim 2 – lån och fällor: snabblån som visar totalkostnaden och lockar med förlängning, sms-reklam för lån när
   pengarna tar slut, köp på faktura och delbetalning i Nätbutiken (Butik-appen) och att låna av vänner och familj
   i Banken. Inställningar och brevtexter i rakdata.js (RAK.trap, RAK.letters). Sparas i G.rak (adDay) och på lånen
   (ext = antal förlängningar, skipTo = ingen dragning före den dagen, offer = dagen erbjudandet kom). */
'use strict';

const TRP = () => RAK.trap;
const trpBack = amt => amt + lanCalc('snabb', amt, 0, 0, lanScore().cs).tot;

// ---- snabblån: totalkostnaden tydligt, och en jämförelse med banken -------------------------------------------
{
  const _lf = lanForm;
  lanForm = function (mode) {
    const h = _lf.apply(this, arguments);
    if (LN.typ !== 'snabb') return h;
    const amt = LN.amt, back = trpBack(amt), cost = back - amt, priv = Math.max(1, Math.round(amt * lanRateOf('privat', lanScore().cs, 0) / 100 / 2));
    const box = `<div class="trp-cost"><div><span>Du lånar</span><b>${kr(amt)}</b></div><div><span>Du betalar tillbaka</span><b>${kr(back)}</b></div><div class="neg"><span>Kostnad på två veckor</span><b>${kr(cost)} (${Math.round(cost / amt * 100)} %)</b></div></div>
      <p class="sub">Från ${esc(TRP().snabb.from)}. Avgift 15 % + 100 kr och hög ränta. Samma belopp som privatlån i banken skulle kosta ungefär ${kr(priv)} i ränta på samma tid.</p>`;
    return h.replace('<p class="sub">Betalas tillbaka på två veckor. Avgift 15 % + 100 kr.</p>', box);
  };
}
// förlängda snabblån dras inte förrän veckan är slut
{
  const _ld = lanDue;
  lanDue = function (l) { if (l && l.skipTo > dayOf()) return { int: 0, am: 0, sum: 0 }; return _ld.apply(this, arguments); };
}
function trpExtend(l) {
  const S = TRP().snabb;
  if (!l || !lanLoans().includes(l) || (l.ext || 0) >= S.extMax) return false;
  l.ext = (l.ext || 0) + 1; l.left += S.ext; l.n += 1; l.skipTo = dayOf() + (5 - weekday() + 7) % 7 + 1;
  lanLog('⚡', `Snabblånet förlängdes (avgift ${kr(S.ext)})`, 0);
  rakLetter({ id: 0, from: S.from }, 'extOk', { fee: S.ext, left: Math.round(l.left), from: S.from });
  return true;
}

// ---- varje morgon: erbjudanden om förlängning och sms-reklam ---------------------------------------------------
function trpDay() {
  const R = rak(), d = dayOf(), S = TRP().snabb, A = TRP().ads;
  // torsdag: den som inte har råd med fredagens dragning lockas att förlänga
  if (weekday() === 4) for (const l of lanLoans().filter(l => l.typ === 'snabb' && (l.ext || 0) < S.extMax && l.offer !== d)) {
    const due = lanWeekAll(); if (G.money >= due) continue;
    l.offer = d;
    const m = rakLetter({ id: 0, from: S.from }, 'extOffer', { due: Math.round(lanDue(l).sum), fee: S.ext, left: Math.round(l.left), from: S.from });
    m.act = { k: 'ext', lid: l.id };
  }
  // sms-reklam när pengarna nästan är slut
  if (G.money < A.money && d - (R.adDay ?? -99) >= A.every && chance(A.chance) && lanLoans().filter(l => l.typ === 'snabb').length < 2) {
    R.adDay = d;
    const from = A.from[d % A.from.length], max = LT.snabb.max;
    const m = rakLetter({ id: 0, from }, 'smsAd', { from, max, back: trpBack(max) });
    m.act = { k: 'snabb' };
  }
}
{
  const _rp = rakPost;
  rakPost = function () {
    const R = rak(), day0 = R.day;
    _rp.apply(this, arguments);
    if (R.day !== day0) trpDay();
  };
}
// knappar i sms:en (svara JA / LÅN)
{
  const _pm = postModal;
  postModal = function (id) {
    _pm.apply(this, arguments);
    const m = id != null && (rak().post || []).find(x => x.id === id); if (!m || !m.act) return;
    const back = $('#po-back'); if (!back) return;
    const l = m.act.k === 'ext' ? lanLoans().find(x => x.id === m.act.lid) : null;
    const lbl = m.act.done ? '' : m.act.k === 'ext' ? (l ? `Svara JA – förläng för ${kr(TRP().snabb.ext)}` : '') : 'Svara LÅN – öppna ansökan';
    if (!lbl) { if (m.act.done) back.parentElement.insertAdjacentHTML('beforebegin', '<p class="sub post-closed">✅ Besvarat.</p>'); return; }
    back.parentElement.insertAdjacentHTML('beforebegin', `<div class="row post-acts"><button id="po-act" class="${m.act.k === 'ext' ? '' : 'primary'}">${lbl}</button></div>`);
    $('#po-act').onclick = () => {
      if (m.act.k === 'ext') { if (trpExtend(l)) { m.act.done = 1; sfx('pop'); } postModal(m.id); return; }
      m.act.done = 1; Object.assign(LN, { tab: 'ans', typ: 'snabb', amt: LT.snabb.max, step: 1, warned: false, res: null }); lanModal();
    };
  };
}

// ---- Nätbutiken: betala nu, faktura eller delbetalning --------------------------------------------------------
function trpCredit() {
  if (rakAnmOn()) return 'Kvickbetal kan inte erbjuda faktura eller delbetalning när det finns en betalningsanmärkning.';
  if (typeof kfmDebt === 'function' && kfmDebt() > 0) return 'Kvickbetal kan inte erbjuda faktura när det finns skulder hos Kronofogden.';
  const open = rakOpen().filter(b => b.from === TRP().faktura.from).reduce((a, b) => a + rakOwe(b), 0);
  if (open >= TRP().faktura.max) return `Ni har redan ${kr(open)} obetalt hos Kvickbetal. Betala först.`;
  return '';
}
function trpDel(pr) {
  const D = TRP().del, ranta = Math.round(pr * D.rate / 100 * D.parts * LAN_WK / LAN_YEAR), tot = pr + D.fee + D.avi * D.parts + ranta;
  return { ...D, pris: pr, ranta, tot, per: Math.ceil(tot / D.parts) };
}
function trpCheckout(it, pr) {
  const H = home2(), D = OBJ[it.t], no = trpCredit(), F = TRP().faktura, P = trpDel(pr);
  const fri = d => { const w = (5 - weekday() + 7) % 7 || 7; return dayOf() + w + 7 * d; };
  modal(`<h2>🛒 Till kassan</h2><p class="sub">${esc(D.n)} · ${kr(pr)}</p>
    <div class="trp-pay">
      <button data-pay="nu" ${G.money < pr ? 'disabled' : ''}><b>💳 Betala nu</b><small>${G.money < pr ? 'Pengarna räcker inte' : `${kr(pr)} dras direkt`}</small></button>
      <button data-pay="fak" ${no ? 'disabled' : ''}><b>🧾 Faktura – betala om ${F.days} dagar</b><small>${kr(pr + F.fee)} med aviavgift ${kr(F.fee)} · från ${esc(F.from)}</small></button>
      <button data-pay="del" ${no || pr < P.min ? 'disabled' : ''}><b>📆 Delbetala på ${P.parts} fredagar</b><small>${pr < P.min ? `Går att välja från ${kr(P.min)}` : `${kr(P.per)} per fredag · totalt ${kr(P.tot)}, alltså <span class="trp-neg">${kr(P.tot - pr)} mer</span> än priset`}</small></button>
    </div>
    ${no ? `<p class="sub trp-neg">⛔ ${esc(no)}</p>` : '<p class="sub">⚠️ Faktura och delbetalning är lätt att ta till, men glömmer man att betala blir det påminnelseavgift, ränta och inkasso.</p>'}
    <div class="row end"><button id="trp-x">Tillbaka</button></div>`);
  $('#trp-x').onclick = () => shopModal();
  const done = how => { it.bought = 1; H.orders.push({ t: it.t, c: rnd(D.cols.length), day: dayOf() + 1 }); sfx('money'); toast(`${D.n} är beställd${how}! Paketet kommer med posten.`, '🛒'); shopModal(); };
  $$('#mbox [data-pay]').forEach(b => b.onclick = () => {
    const k = b.dataset.pay;
    if (k === 'nu') { if (!spend(pr)) return; done(''); }
    else if (k === 'fak') {
      const bill = rakAdd('faktura', pr + F.fee, { from: F.from, n: `Faktura: ${D.n}`, days: F.days, quiet: 1 });
      rakLetter(bill, 'fakOk', { vara: D.n, amt: bill.amt, fee: F.fee, due: rakDue(bill.due), from: F.from }); done(' på faktura');
    } else {
      for (let i = 0; i < P.parts; i++) {
        const bill = rakAdd('faktura', i < P.parts - 1 ? P.per : P.tot - P.per * (P.parts - 1), { from: P.from, n: `Delbetalning ${i + 1}/${P.parts}: ${D.n}`, quiet: 1 });
        bill.due = fri(i); bill.del = 1;
      }
      rakLetter({ id: 0, from: P.from }, 'delOk', { vara: D.n, ...P }); done(' på delbetalning');
    }
  });
}
{
  const _sm = shopModal;
  shopModal = function () {
    _sm.apply(this, arguments);
    const items = dealsToday();
    $$('#mbox [data-buy]').forEach(b => {
      const it = items[+b.dataset.buy]; if (!it || it.bought) return;
      const pr = Math.round(OBJ[it.t].pr * (1 - it.off) / 10) * 10;
      b.disabled = false; b.textContent = 'Köp';
      b.onclick = () => trpCheckout(it, pr);
    });
  };
}

// ---- låna av vänner och familj (fliken i Banken) --------------------------------------------------------------
function vanList() {
  const s = lanWho(), V = TRP().van; if (!s) return [];
  return G.npcs.filter(n => isAdult(n) && !G.sims.includes(n)).map(n => ({ n, r: G.rels[relKey(s.id, n.id)] })).filter(x => x.r && x.r.met && (x.r.st === 'familj' || x.r.f >= V.friend))
    .map(x => { const fam = x.r.st === 'familj', max = fam ? V.famMax : V.friendMax, amt = Math.min(max, Math.max(500, Math.round((fam ? 1000 + x.r.f * 25 : 200 + x.r.f * 15) / 100) * 100));
      const p = clamp(.25 + x.r.f / 140 + (fam ? .25 : 0) + (x.r.ekTold ? .15 : 0) + (x.r.bff ? .15 : 0) + (hasTrait(x.n, 'glad') ? .08 : 0) - (x.r.paid === -1 ? .35 : 0) - (x.r.ekLie ? .1 : 0), .05, .95);
      return { ...x, fam, amt, p, s }; })
    .sort((a, b) => b.fam - a.fam || b.r.f - a.r.f);
}
function vanTab() {
  const L = vanList(), s = lanWho(), V = TRP().van;
  const owe = Object.entries(G.rels).filter(([k, r]) => r.debt && hh().some(x => x.id === r.debt.who)).map(([k, r]) => ({ r, o: sxP(+k.split('|').find(x => x !== String(r.debt.who))), late: G.t - r.debt.t > 5 * 1440 })).filter(x => x.o);
  return `<p class="sub">Att låna av vänner och familj kostar ingen ränta, men det påverkar relationen. Betala tillbaka i tid, annars minns de det${s ? `. ${esc(s.name)} frågar.` : '.'}</p>
    ${owe.length ? `<h4>Att betala tillbaka</h4><div class="lan-list">${owe.map(x => `<div class="trp-van"><div><b>${esc(x.o.name)}</b><small>${x.late ? '<span class="trp-neg">Försenat – hen är sur</span>' : 'Lånat ' + kr(x.r.debt.amt)}</small></div><button data-vpay="${x.o.id}" ${G.money < x.r.debt.amt ? 'disabled' : ''}>Swisha ${kr(x.r.debt.amt)}</button></div>`).join('')}</div>` : ''}
    <h4>Fråga om ett lån</h4>
    ${L.length ? `<div class="lan-list">${L.map(x => { const wait = x.r.askT && G.t - x.r.askT < V.wait * 1440; return `<div class="trp-van"><div><b>${x.fam ? '👪' : x.r.bff ? '💛' : '🙂'} ${esc(x.n.name)}</b><small>${x.fam ? 'Familj' : x.r.bff ? 'Bästis' : 'Vän'} · vänskap ${Math.round(x.r.f)} · ${sxIcon(x.p)}</small></div><button data-van="${x.n.id}" ${x.r.debt || wait ? 'disabled' : ''}>${x.r.debt ? 'Lånat ut' : wait ? 'Frågat nyss' : 'Be om ' + kr(x.amt)}</button></div>`; }).join('')}</div>`
      : '<p class="sub">Ingen att fråga än. Bli bättre vän med någon (vänskap minst 30) eller lär känna släkten.</p>'}`;
}
function vanAsk(id) {
  const x = vanList().find(v => v.n.id === id), V = TRP().van; if (!x || x.r.debt) return;
  x.r.askT = G.t;
  if (!chance(x.p)) {
    x.r.f = clamp(x.r.f - 2, -100, 100);
    toast(`${x.n.name}: "${pick(['Tyvärr, jag har inte så mycket själv just nu.', 'Jag lånar inte ut pengar, det brukar bara bli bråk.', 'Kan du inte fråga banken?'])}"`, '📵', x.s); return;
  }
  x.r.debt = { who: x.s.id, amt: x.amt, t: G.t + (x.fam ? V.famDays * 1440 : 0) };
  if (!x.r.ekTold) x.r.ekTold = x.s.id;
  earn(x.amt); addMood(x.s, 'sx_skuld'); sfx('money');
  rakLetter({ id: 0, from: x.n.name }, 'vanLan', { who: x.n.name, amt: x.amt, fam: x.fam, from: x.n.name });
  logEv(`${x.s.name} lånade ${kr(x.amt)} av ${x.n.name}.`);
}
function vanPay(id) {
  const k = Object.keys(G.rels).find(k => { const r = G.rels[k]; return r.debt && k.split('|').includes(String(id)) && hh().some(x => x.id === r.debt.who); });
  const r = k && G.rels[k]; if (!r || !spend(r.debt.amt, false)) return;
  const late = G.t - r.debt.t > 5 * 1440, a = simById(r.debt.who), o = sxP(id);
  r.debt = null; r.paid = late ? 0 : 1; r.f = clamp(r.f + (late ? 0 : 3), -100, 100);
  if (a && a.moodlets) a.moodlets = a.moodlets.filter(m => m.k !== 'sx_skuld');
  if (late && typeof sxClearGrudge === 'function' && o) sxClearGrudge(r, o);
  sfx('money'); toast(`Skulden till ${o ? o.name : 'vännen'} är betald.${late ? '' : ' Tack för att du betalade i tid!'}`, '💸');
}
function vanWire() {
  $$('#mbox [data-van]').forEach(b => b.onclick = () => { vanAsk(+b.dataset.van); lanModal('van'); });
  $$('#mbox [data-vpay]').forEach(b => b.onclick = () => { vanPay(+b.dataset.vpay); lanModal('van'); });
}
