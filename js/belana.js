/* Liv_Sim 2 – belåna egna hus i stan. Ett hus som familjen äger (inte hemmet) kan belånas upp till 75 % av
   värderingen, minus de lån som redan finns på huset. Lånet blir ett vanligt bolån i Banken med huset som säkerhet
   (lan.js), och säljs huset löses lånet. Hyresintäkter räknas in i inkomsten när banken prövar lån: 70 % av hyran,
   omräknad till veckolön (ett låneår är en vecka, hyran betalas per månad). */
'use strict';

const BEL = { ltv: .75, hyraF: .7, term: 40 };
const belLan = i => typeof lanOn === 'function' ? lanOn({ slot: i }).filter(l => ['bo', 'tomt', 'bygg'].includes(l.typ)) : [];
const belSkuld = i => belLan(i).reduce((a, l) => a + l.left, 0);
const belMax = i => Math.max(0, Math.floor((slotVal(i) * BEL.ltv - belSkuld(i)) / 500) * 500);
// hyran som veckoinkomst (för bankens prövning)
const belHyraVecka = () => Object.values((G && G.city && G.city.own) || {}).reduce((a, E) => a + (E.hyr && E.hyr.st === 'bor' && !E.hyr.vrak ? E.hyr.hyra : 0), 0) * 7 / 30;
// bara när banken prövar (lanApply, lanScore): hyran räknas på den som söker
{ const _wp = lanWeekPay; lanWeekPay = function (s) { const v = _wp.apply(this, arguments); return BEL.on && s && s === lanWho() ? v + Math.round(belHyraVecka() * BEL.hyraF) : v; }; }
for (const k of ['lanApply', 'lanScore']) { const f = window[k]; window[k] = function () { BEL.on = (BEL.on || 0) + 1; try { return f.apply(this, arguments); } finally { BEL.on--; } }; }

function belModal(i, amt) {
  const E = (city().own || {})[i]; if (!E || E.kind !== 'hus') return;
  const val = slotVal(i), skuld = belSkuld(i), max = belMax(i);
  const steps = [...new Set([.25, .5, 1].map(f => Math.max(500, Math.floor(max * f / 500) * 500)))].filter(v => v <= max);
  amt = amt || steps[steps.length - 1] || 0;
  const R = max ? lanApply({ typ: 'bo', amt, term: BEL.term }) : null;
  const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  modal(`<h2>🏦 Belåna ${esc(E.n)}</h2><p class="sub">Banken lånar ut upp till ${Math.round(BEL.ltv * 100)} % av husets värde, med huset som säkerhet. Pengarna kan ni använda till vad ni vill, till exempel nästa hus. Hyresintäkterna räknas in i er inkomst (${Math.round(BEL.hyraF * 100)} %).</p>
    <div class="tsum">${row('Värdering', kr(val))}${row('Lån på huset nu', kr(skuld))}${row('Ni kan låna högst', kr(max))}</div>
    ${max ? `<div class="chips" style="margin:8px 0">${steps.map(v => `<button data-a="${v}" class="${v === amt ? 'on' : ''}">${kr(v)}</button>`).join('')}</div>
    <div class="tsum">${row('Bankens svar', R.res === 'ok' ? '✅ Godkänt' : R.res === 'lagre' ? `🟡 Högst ${kr(R.amt)}` : '❌ Nej')}${R.amt ? row('Ränta', pct(lanCalc('bo', R.amt, R.term, 0, R.cs).rate)) + row('Kostnad per vecka', kr(lanCalc('bo', R.amt, R.term, 0, R.cs).week)) + row('Det blir per månad', kr(Math.round(lanCalc('bo', R.amt, R.term, 0, R.cs).week * 30 / 7))) + (E.hyr && E.hyr.st === 'bor' ? row('Hyran ger per månad', kr(E.hyr.hyra)) : '') : ''}</div>
    <p class="sub">${esc(R.why)}</p>` : '<p class="sub">Huset är redan belånat så mycket det går.</p>'}
    <div class="row end"><button id="bel-no">Tillbaka</button>${R && R.amt ? `<button id="bel-ok" class="primary">Låna ${kr(R.amt)}</button>` : ''}</div>`);
  $('#bel-no').onclick = () => mkModal('uthyr');
  $$('#mbox [data-a]').forEach(b => b.onclick = () => belModal(i, +b.dataset.a));
  const ok = $('#bel-ok'); if (ok) ok.onclick = () => {
    lanAdd('bo', R.amt, { term: BEL.term, obj: { slot: i }, val, why: `Belåning av ${E.n}` });
    sfx('pop'); toast(`Banken har betalat ut ${kr(R.amt)}. Lånet dras varje fredag.`, '🏦'); mkModal('uthyr');
  };
}
// knappen i fliken Uthyrning, och lånen på huset i raden
{ const _ut = uhTab; uhTab = function () {
  let h = _ut.apply(this, arguments);
  for (const [k, E] of Object.entries(city().own || {})) {
    if (E.kind !== 'hus') continue;
    const re = new RegExp(`(<button data-uo="forv" data-i="${k}">)`); if (!re.test(h)) continue;
    const s = belSkuld(+k);
    h = h.replace(re, `<button data-uo="belana" data-i="${k}">🏦 ${s ? `Lån ${kr(s)}` : 'Belåna'}</button>$1`);
  }
  return h;
}; }
{ const _oa = mkOwnAct; mkOwnAct = function (k, i) { if (k === 'belana') return belModal(i); return _oa.apply(this, arguments); }; }

// ---- vad varje hus ger netto i månaden: hyra minus lån och förvaltare --------------------------------------------
function belEko(i) {
  const E = (city().own || {})[i], H = E && E.hyr, bor = H && H.st === 'bor' && !H.vrak;
  const hyra = bor ? H.hyra : 0, forv = bor && E.forv ? Math.round(hyra * UH_FV.andel) : 0;
  const lanM = Math.round(belLan(i).reduce((a, l) => a + lanDue(l).sum, 0) * 30 / 7);
  return { hyra, forv, lan: lanM, netto: hyra - forv - lanM, skuld: belSkuld(i) };
}
const belRad = (i, e = belEko(i)) => `💰 ${e.netto >= 0 ? '+' : '−'}${kr(Math.abs(e.netto))}/mån netto${e.hyra || e.lan ? ` (hyra ${kr(e.hyra)}${e.lan ? ` − lån ${kr(e.lan)}` : ''}${e.forv ? ` − förvaltare ${kr(e.forv)}` : ''})` : ''}`;
{ const _ut = uhTab; uhTab = function () {
  let h = _ut.apply(this, arguments);
  const hus = Object.entries(city().own || {}).filter(([, E]) => E.kind === 'hus');
  const tot = hus.reduce((a, [k]) => a + belEko(+k).netto, 0);
  h = h.replace('</div>', `<div><span>Netto varje månad (efter lån och förvaltare)</span><b>${tot >= 0 ? '' : '−'}${kr(Math.abs(tot))}</b></div></div>`);
  for (const [k] of hus) { const re = new RegExp(`(<div class="bo-acts"><button data-uo="belana" data-i="${k}">)`); h = h.replace(re, `<small>${belRad(+k)}</small>$1`); }
  return h;
}; }
// Banken, översikten: husen med lån, hyra och netto
{ const _lm = lanModal; lanModal = function (tab) {
  const r = _lm.apply(this, arguments);
  try {
    if (LN.tab !== 'over') return r;
    const hus = Object.entries(city().own || {}).filter(([, E]) => E.kind === 'hus'); if (!hus.length) return r;
    const bank = $('#mbox .bank'); if (!bank || $('#bel-hus')) return r;
    const rows = hus.map(([k, E]) => { const e = belEko(+k); return `<li><span>${E.e} ${esc(E.n)}<small class="sub"> · lån ${kr(e.skuld)} · ${E.hyr && E.hyr.st === 'bor' ? `hyra ${kr(e.hyra)}` : 'ingen hyresgäst'}</small></span><b class="${e.netto >= 0 ? 'up' : 'down'}">${e.netto >= 0 ? '+' : '−'}${kr(Math.abs(e.netto))}/mån</b></li>`; }).join('');
    bank.insertAdjacentHTML('afterend', `<div id="bel-hus"><h4>🏘️ Era hus i stan</h4><ul class="lan-parts">${rows}</ul><div class="row lan-acts"><button id="bel-mk">🏡 Uthyrning i Mäklaren</button></div></div>`);
    $('#bel-mk').onclick = () => { closeModal(); if (typeof telClose === 'function' && typeof TEL !== 'undefined' && TEL.open) telClose(); mkModal('uthyr'); };
  } catch (e) { console.warn('belBank', e); }
  return r;
}; }
