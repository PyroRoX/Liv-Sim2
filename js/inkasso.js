/* Liv_Sim 2 – kedjan när en räkning inte betalas: förfallen (dröjsmålsränta) → påminnelse → inkassokrav från
   Nordkredit Inkasso AB, med avbetalningsplan och bestridande. Varje steg kommer som brev eller sms i appen Post.
   Avgifter, tider, brevtexter och förklaringar ligger i rakdata.js (RAK.chain, RAK.letters, RAK.info).
   Räkningarna får fälten st (open | late | pam | ink | plan | tvist), cred (ursprunglig fordringsägare),
   int (dröjsmålsränta), fees, pfee, pdue (sista betalningsdag), nr (ärendenummer), plan, tv, wrong.
   Breven sparas i G.rak.post. */
'use strict';

const rakSt = b => b.st || 'open';
function rakChip(b) { const C = RAK.chain[rakSt(b)] || RAK.chain.open; return rakSt(b) === 'open' ? '' : `<i class="rak-chip" style="background:${C.c}" title="${C.n}">${C.s || C.n}</i>`; }
function rakWhen(b) {
  const d = dayOf(), st = rakSt(b);
  if (st === 'plan') return `${b.plan.parts} delbetalningar kvar · ${kr(b.plan.per)}/fredag`;
  if (st === 'tvist') return `Bestridd · besked ${rakDayShort(b.tvDay)}`;
  if (st === 'bf') return b.kdue < d ? 'Utslag väntar' : `Betala eller bestrid senast ${rakDayShort(b.kdue)}`;
  if (st === 'domstol') return `I tingsrätten · dom ${rakDayShort(b.ddue)}`;
  if (st === 'kfm') return `Hos Kronofogden · mål ${kfmMal(b)}`;
  if ((st === 'pam' || st === 'ink') && b.pdue != null) return b.pdue < d ? `Sista dag passerad (${rakDayShort(b.pdue)})` : `Betala senast ${rakDayShort(b.pdue)}`;
  return b.due < d ? `Förfallen sedan ${d - b.due} d` : `Förfaller ${rakDayShort(b.due)}`;
}
const rakF = () => rakDiff().f;
const rakDue = d => `${WEEKDAYS[(d + 1) % 7].toLowerCase()} dag ${d + 1}`;

// ---- brev och sms ---------------------------------------------------------------------------------------------
function rakLetter(b, key, o = {}) {
  const R = rak(); R.post = R.post || [];
  const L = RAK.letters[key](b, o);
  const m = { id: R.nid++, d: dayOf(), t: G.t, key, typ: L.typ, subj: L.subj, body: L.body, from: o.from || b.from, bid: b.id, read: false };
  R.post.push(m); if (R.post.length > 60) R.post.shift();
  if (rakLetter.batch) rakLetter.batch.push(m);
  else { toast(`${L.typ === 'sms' ? '💬' : '✉️'} ${m.from}: ${L.subj}`, L.typ === 'sms' ? '💬' : '✉️'); if (L.typ === 'brev') notify(`Brev från ${m.from}: ${L.subj}`); }
  return m;
}
const postUnread = () => G && G.rak && G.rak.post ? G.rak.post.filter(m => !m.read).length : 0;
const rakFacts = b => ({ int: Math.round(b.int || 0), pfee: b.pfee || 0, owe: rakOwe(b), nr: b.nr, cred: b.cred || b.from, rate: String(Math.round(RAK.intYear * rakF() * 10) / 10).replace('.', ',') });

// ---- varje morgon: flytta räkningarna framåt i kedjan --------------------------------------------------------------
function rakChain() {
  rakLetter.batch = [];
  try { rakChain0(); } finally {
    const B = rakLetter.batch; rakLetter.batch = null;
    if (B.length === 1) { toast(`${B[0].typ === 'sms' ? '💬' : '✉️'} ${B[0].from}: ${B[0].subj}`, '📬'); notify(`${B[0].from}: ${B[0].subj}`); }
    else if (B.length > 1) { const ink = B.filter(m => /Inkasso|Sista/.test(m.subj)).length; toast(`${B.length} nya brev och sms i Post${ink ? `, varav ${ink} från inkassobolaget` : ''}.`, '📬'); notify(`${B.length} nya brev i Post.`); }
  }
}
function rakChain0() {
  const d = dayOf(), C = RAK.chain, f = rakF();
  for (const b of rakOpen().slice()) {
    const st = rakSt(b);
    if (st === 'tvist') { if (d >= b.tvDay) rakTvistReply(b); continue; }
    if (st === 'plan') continue;
    if (['bf', 'domstol', 'kfm'].includes(st)) continue;   // Kronofogden-stegen sköts i kronofogden.js
    if (d > b.due) b.int = b.amt * RAK.intYear * f / 100 / LAN_YEAR * (d - b.due);
    if (st === 'open' && d > b.due) {
      b.st = 'late'; b.cred = b.from; b.fees = b.fees || 0;
      rakLetter(b, 'late', { ...rakFacts(b), due: rakDue(b.due) });
    } else if (st === 'late' && d >= b.due + rakT(C.pam.after)) {
      const fee = Math.round(C.pam.fee * f); b.st = 'pam'; b.fees = (b.fees || 0) + fee; b.pfee = fee; b.pdue = d + rakT(C.pam.pay);
      rakLetter(b, 'pam', { ...rakFacts(b), fee, due: rakDue(b.pdue) });
    } else if (st === 'pam' && d >= b.pdue + rakT(C.ink.after)) {
      const fee = Math.round(C.ink.fee * f); b.st = 'ink'; b.from = C.ink.from; b.fees = (b.fees || 0) + fee; b.ifee = fee; b.pdue = d + rakT(C.ink.pay);
      b.nr = b.nr || `NK-${String(104729 + b.id * 7919).slice(-6)}`;
      rakLetter(b, 'ink', { ...rakFacts(b), fee, due: rakDue(b.pdue) });
    } else if (st === 'ink' && d > b.pdue && !b.last) {
      b.last = 1; rakLetter(b, 'inkLast', rakFacts(b));
    }
  }
  // fredag: delbetalningar på avbetalningsplanerna
  if (weekday() === 5) for (const b of rakOpen().filter(b => rakSt(b) === 'plan')) {
    const P = b.plan, per = Math.min(P.per, P.left);
    if (G.money >= per) {
      spend(per, false); P.left -= per; P.parts--;
      if (P.left <= 0) { G.bills = G.bills.filter(x => x !== b); const R = rak(); R.hist.push({ id: b.id, k: b.k, n: b.n, e: b.e, from: b.from, amt: per, d, st: 'plan' }); rakLetter(b, 'planDone', rakFacts(b)); }
      else rakLetter(b, 'planPart', { ...rakFacts(b), per, left: P.left });
    } else {
      b.amt = P.left; b.int = 0; b.fees = 0; b.pfee = 0; b.due = d; delete b.plan; b.st = 'ink'; b.pdue = d + rakT(3); b.planUsed = 1; b.last = 0;
      rakLetter(b, 'planBroken', { ...rakFacts(b), due: rakDue(b.pdue) });
    }
  }
}
// felaktiga dubbelfaktureringar som går att bestrida
function rakWrong() {
  if (Math.random() >= RAK.wrongChance) return;
  const R = rak(), c = R.hist.filter(h => RAK.types[h.k] && dayOf() - h.d <= 10 && !h.st);
  const h = pick(c); if (!h) return;
  const b = rakAdd(h.k, h.amt, { quiet: 1 }); b.wrong = 1;
}
{
  const _rp = rakPost;
  rakPost = function () {
    const R = rak(), day0 = R.day, cyc0 = R.cyc;
    _rp.apply(this, arguments);
    if (R.day === day0) return;
    if (R.cyc !== cyc0) rakWrong();
    rakChain(); rakPower();
  };
}

// ---- spelarens val: avbetalningsplan och bestrida -------------------------------------------------------------------
function rakCanPlan(b) { return rakSt(b) === 'ink' && !b.planUsed && rakOwe(b) >= 200; }
function rakPlan(b) {
  if (!rakCanPlan(b)) { toast(b.planUsed ? 'Nordkredit erbjuder ingen ny avbetalningsplan efter att den förra hävdes.' : 'En avbetalningsplan går bara att få på ett inkassokrav.', '📆'); return false; }
  const C = RAK.chain.plan, fee = Math.round(C.fee * rakF()), tot = rakOwe(b) + fee, per = Math.ceil(tot / C.parts / 10) * 10;
  b.plan = { left: tot, per, parts: C.parts, fee }; b.st = 'plan';
  rakLetter(b, 'planOk', { ...rakFacts(b), fee, tot, per, parts: C.parts });
  return true;
}
function rakCanTvist(b) { return (!b.tv && ['open', 'late', 'pam', 'ink'].includes(rakSt(b))) || (rakSt(b) === 'bf' && !b.tv2 && typeof kfmTvist === 'function'); }
function rakTvist(b) {
  if (rakSt(b) === 'bf') return kfmTvist(b);
  if (!rakCanTvist(b)) { toast('Kravet är redan bestritt en gång.', '⚖️'); return false; }
  const days = rakT(RAK.chain.tvist.reply);
  b.tv = 1; b.st0 = rakSt(b); b.st = 'tvist'; b.tvDay = dayOf() + days;
  rakLetter(b, 'tvist', { ...rakFacts(b), days, from: b.from });
  return true;
}
function rakTvistReply(b) {
  const d = dayOf();
  if (b.wrong) {
    G.bills = G.bills.filter(x => x !== b);
    rakLetter(b, 'tvistOk', { from: b.from });
    for (const s of hh().filter(isAdult)) addMood(s, 'krav_ratt');
    return;
  }
  b.st = b.st0 || 'open';
  if (b.st === 'pam' || b.st === 'ink') { b.pdue = Math.max(b.pdue || 0, d + rakT(3)); b.last = 0; }
  else if (b.due < d) b.st = 'late';
  rakLetter(b, 'tvistNo', { ...rakFacts(b), from: b.from, due: rakDue(b.pdue != null && b.st !== 'late' ? b.pdue : d + 1) });
}
Object.assign(MOODLETS, {
  krav_ratt: { n: 'Fick rätt mot inkassobolaget', v: 8, emo: 'glad', dur: 600 }
});

// ---- appen Post ------------------------------------------------------------------------------------------------------
const PO = { id: null };
function postModal(id) {
  if (!G) return; const R = rak(); R.post = R.post || [];
  if (id !== undefined) PO.id = id;
  const m = PO.id != null && R.post.find(x => x.id === PO.id);
  if (!m) {
    PO.id = null;
    const list = R.post.slice().reverse();
    modal(`<h2>📬 Post</h2><p class="sub">Brev och sms om räkningar och skulder.</p>
      ${list.length ? `<div class="post-list">${list.map(x => `<button class="post-item ${x.read ? '' : 'new'}" data-pm="${x.id}"><span>${x.typ === 'sms' ? '💬' : '✉️'}</span><div><b>${esc(x.from)}</b><small>${esc(x.subj)}</small></div><i>Dag ${x.d + 1}</i></button>`).join('')}</div>` : '<p class="sub">Inga brev än.</p>'}
      <div class="row end"><button id="po-x">Stäng</button></div>`, 'post-modal');
    $$('#mbox [data-pm]').forEach(b => b.onclick = () => postModal(+b.dataset.pm));
    $('#po-x').onclick = closeModal;
    return;
  }
  m.read = true;
  const b = rakOpen().find(x => x.id === m.bid), st = b && rakSt(b), I = RAK.info[RAK.letterInfo[m.key]];
  const acts = b ? `<div class="post-due"><div><span>Att betala</span><b>${kr(rakOwe(b))}</b></div><div><span>Status</span><b>${(RAK.chain[st] || RAK.chain.open).n}</b></div><div><span>${st === 'plan' ? 'Nästa del' : 'Senast'}</span><b>${st === 'plan' ? kr(b.plan.per) + ' på fredag' : st === 'tvist' || st === 'domstol' ? 'vilande' : st === 'kfm' ? 'verkställs' : st === 'bf' ? rakDayShort(b.kdue) : rakDayShort(b.pdue != null && (st === 'pam' || st === 'ink') ? b.pdue : b.due)}</b></div></div>
    <div class="row post-acts"><button id="po-pay" class="primary" ${G.money < rakOwe(b) || st === 'tvist' || st === 'domstol' ? 'disabled' : ''}>${st === 'kfm' || st === 'bf' ? 'Betala till Kronofogden' : 'Betala'} ${kr(rakOwe(b))}</button>${rakCanPlan(b) ? '<button id="po-plan">Avbetalningsplan</button>' : ''}${rakCanTvist(b) ? '<button id="po-tvist">Bestrid</button>' : ''}</div>` : m.bid ? '<p class="sub post-closed">✅ Ärendet är avslutat.</p>'
    : m.from === 'Kronofogden' && typeof kfmDebt === 'function' && kfmDebt() > 0 ? `<div class="post-due"><div><span>Skuld hos Kronofogden</span><b>${kr(kfmDebt())}</b></div><div><span>Mål</span><b>${kfmBills().length}</b></div></div>
    <div class="row post-acts"><button id="po-kfm" class="primary" ${G.money < kfmDebt() ? 'disabled' : ''}>Betala allt till Kronofogden ${kr(kfmDebt())}</button></div>` : '';
  modal(`<h2>📬 Post</h2><div class="post-head"><span>${m.typ === 'sms' ? '💬 Sms' : '✉️ Brev'}</span><b>${esc(m.from)}</b><small>Dag ${m.d + 1} · ${clockStr(m.t)}</small></div>
    <div class="post-paper ${m.typ}"><h4>${esc(m.subj)}</h4><p>${esc(m.body)}</p></div>${acts}
    ${I ? `<details class="post-info"><summary>ℹ️ ${esc(I[0])}</summary><p>${esc(I[1])}</p></details>` : ''}
    <div class="row end"><button id="po-back">Alla brev</button></div>`, 'post-modal');
  $('#po-back').onclick = () => postModal(null);
  const pay = $('#po-pay'); if (pay) pay.onclick = () => { const v = rakOwe(b); if (rakPay(b)) { sfx('money'); toast(`${kr(v)} är betalt till ${b.from}.`, '🧾'); } postModal(m.id); };
  const pk = $('#po-kfm'); if (pk) pk.onclick = () => { const v = kfmDebt(); if (G.money >= v) { spend(v, false); kfmApply(v); sfx('money'); toast(`${kr(v)} är betalt till Kronofogden.`, '⚖️'); } postModal(m.id); };
  const pl = $('#po-plan'); if (pl) pl.onclick = () => { if (rakPlan(b)) sfx('pop'); postModal(R.post[R.post.length - 1].id); };
  const tv = $('#po-tvist'); if (tv) tv.onclick = () => { if (rakTvist(b)) sfx('pop'); postModal(R.post[R.post.length - 1].id); };
}
TEL_IC.post = '<rect x="3.5" y="6" width="17" height="12.5" rx="2"/><path d="M4 7l8 6 8-6"/>';
TEL_APPS.push({ id: 'post', n: 'Post', c: '#d97706', rows: ['ph-post'], open: () => postModal(null) });
TEL_ROWN['ph-post'] = () => postUnread();
