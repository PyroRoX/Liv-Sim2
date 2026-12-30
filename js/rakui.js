/* Liv_Sim 2 – räkningar och skulder i gränssnittet: tidslinje för varje skuld (i Räkningar och i breven), varningsikon i
   toppraden, val av svårighetsgrad (Lätt, Normal, Realistisk) i menyn och i Räkningar, förklaringen "Så fungerar det"
   och tips första gången något händer. Sparas i G.rak: diff, tips { late, ink, kfm }. På räkningarna: tl [{ st, d }]. */
'use strict';

const RAK_STEPS = [['open', 'Faktura', '🧾'], ['late', 'Förfallen', '⏰'], ['pam', 'Påminnelse', '✉️'], ['ink', 'Inkasso', '📮'], ['bf', 'Betalningsföreläggande', '⚖️'], ['kfm', 'Kronofogden', '🏛️']];
const RAK_SIDE = { plan: ['Avbetalningsplan', '📆'], tvist: ['Bestridd', '✋'], domstol: ['I tingsrätten', '🏛️'] };

// ---- historik för varje skuld --------------------------------------------------------------------------------
function rakTl(b) {
  if (!b.tl) b.tl = [{ st: 'open', d: b.d0 ?? dayOf() }];
  const st = rakSt(b), last = b.tl[b.tl.length - 1];
  if (last.st !== st) b.tl.push({ st, d: dayOf() });
  return b.tl;
}
const rakTlAll = () => { for (const b of rakOpen()) rakTl(b); };
// ungefär när nästa steg kommer, räknat från där skulden är nu
function rakTlNext(b) {
  const C = RAK.chain, K = typeof kfmC === 'function' ? kfmC() : { bfAfter: 2, bfPay: 7 }, st = rakSt(b), out = {};
  let t;
  if (st === 'open') { out.late = b.due + 1; t = b.due + rakT(C.pam.after); out.pam = Math.max(out.late, t); }
  if (st === 'late') out.pam = Math.max(dayOf() + 1, b.due + rakT(C.pam.after));
  if (out.pam != null) out.ink = out.pam + rakT(C.pam.pay) + rakT(C.ink.after);
  if (st === 'pam') out.ink = Math.max(dayOf() + 1, b.pdue + rakT(C.ink.after));
  if (out.ink != null) out.bf = out.ink + rakT(C.ink.pay) + 1 + rakT(K.bfAfter);
  if (st === 'ink') out.bf = Math.max(dayOf() + 1, (b.pdue || dayOf()) + Math.max(1, rakT(K.bfAfter)));
  if (out.bf != null) out.kfm = out.bf + rakT(K.bfPay) + 1;
  if (st === 'bf') out.kfm = Math.max(dayOf() + 1, (b.kdue || dayOf()) + 1);
  return out;
}
function rakTimeline(b) {
  const tl = rakTl(b), st = rakSt(b), nx = rakTlNext(b), side = RAK_SIDE[st];
  const seen = {}; for (const x of tl) seen[x.st] = x.d;
  const curI = Math.max(0, ...RAK_STEPS.map(([k], i) => seen[k] != null ? i : 0));
  const I = RAK.info[st === 'open' ? 'late' : st] || null;
  const li = RAK_STEPS.map(([k, n, e], i) => {
    const cls = i < curI ? 'done' : i === curI && !side ? 'now' : i === curI ? 'done' : 'next';
    const when = seen[k] != null ? `dag ${seen[k] + 1}` : nx[k] != null ? `ca dag ${nx[k] + 1}` : '';
    return `<li class="${cls}"><i>${e}</i><b>${n}</b><small>${when}</small></li>`;
  }).join('');
  const nextK = RAK_STEPS.find(([k]) => nx[k] != null);
  return `<div class="rak-tl"><ol>${li}</ol>
    ${side ? `<p class="rak-tl-side">${side[1]} Just nu: <b>${side[0]}</b>${st === 'plan' ? ` – ${b.plan.parts} delar kvar` : ''}. Kedjan står still så länge det sköts.</p>` : ''}
    ${!side && nextK ? `<p class="sub">Betalar ni inte kommer <b>${nextK[1].toLowerCase()}</b> ungefär dag ${nx[nextK[0]] + 1}${RAK.chain[nextK[0]] && RAK.chain[nextK[0]].fee ? ` med en avgift på ${kr(Math.round(RAK.chain[nextK[0]].fee * rakF()))}` : ''}.</p>` : ''}
    ${I && st !== 'open' ? `<details class="post-info"><summary>ℹ️ ${esc(I[0])}</summary><p>${esc(I[1])}</p></details>` : ''}</div>`;
}

// ---- Räkningar: tidslinje under varje skuld, förklaring och svårighetsgrad ----------------------------------------
const RAK_HOW = [
  ['🧾', 'Räkningar kommer varje måndag och ska betalas senast fredag. Slå på autogiro så betalas de automatiskt. Räcker inte pengarna försöker banken igen tills det går.'],
  ['⏰', 'Dagen efter förfallodagen börjar ränta räknas, och efter ett par dagar kommer en påminnelse med avgift.'],
  ['📮', 'Betalar man inte påminnelsen går skulden till inkasso. Då kan man få en avbetalningsplan.'],
  ['🏛️', 'Efter inkasso kan skulden gå till Kronofogden. Då kommer betalningsanmärkning, löneutmätning och besök.'],
  ['🚪', 'Det viktigaste är boendet och elen. Hjälp finns under Vägar ut: rådgivning, avbetalning och skuldsanering.']
];
function rakDiffHtml() {
  const cur = (G.rak && G.rak.diff) || 'normal';
  return `<div class="rak-diff">${Object.entries(RAK.diff).map(([k, D]) => `<button data-rdiff="${k}" class="${cur === k ? 'on' : ''}" aria-pressed="${cur === k}"><b>${D.e || ''} ${D.n}</b></button>`).join('')}</div><p class="sub">${esc(RAK.diff[cur].d || '')}</p>`;
}
function rakSetDiff(k) {
  if (!RAK.diff[k]) return; rak().diff = k; sfx('click');
  toast(`Svårighetsgrad för räkningar och skulder: ${RAK.diff[k].n}.`, RAK.diff[k].e || '⚖️');
}
{
  const _rt = rakTab;
  rakTab = function () {
    let h = _rt.apply(this, arguments);
    rakTlAll();
    // en knapp under varje obetald räkning som fäller ut kedjan
    for (const b of rakOpen()) {
      const key = `data-rp="${b.id}"`, i = h.indexOf(key); if (i < 0) continue;
      const end = h.indexOf('</div>', h.indexOf('</button>', i)); if (end < 0) continue;
      h = h.slice(0, end + 6) + `<details class="rak-tlw" data-tlb="${b.id}" ${UI.rakOpen === b.id ? 'open' : ''}><summary>Visa kedjan för ${esc(b.n.toLowerCase())}</summary>${rakTimeline(b)}</details>` + h.slice(end + 6);
    }
    return `<details class="rak-how"><summary>ℹ️ Så fungerar räkningar och skulder</summary><ul>${RAK_HOW.map(([e, t]) => `<li><span>${e}</span>${esc(t)}</li>`).join('')}</ul><h4>Svårighetsgrad</h4>${rakDiffHtml()}</details>` + h;
  };
  const _rw = rakWire;
  rakWire = function () {
    _rw.apply(this, arguments);
    $$('#mbox [data-rdiff]').forEach(b => b.onclick = () => { rakSetDiff(b.dataset.rdiff); lanModal('rak'); const d = $('#mbox .rak-how'); if (d) d.open = true; });
    $$('#mbox [data-tlb]').forEach(d => d.addEventListener('toggle', () => { if (d.open) UI.rakOpen = +d.dataset.tlb; else if (UI.rakOpen === +d.dataset.tlb) UI.rakOpen = null; }));
  };
}
// i breven: kedjan under beloppet
{
  const _pm = postModal;
  postModal = function (id) {
    _pm.apply(this, arguments);
    const m = id != null && (rak().post || []).find(x => x.id === id), b = m && rakOpen().find(x => x.id === m.bid);
    const due = $('#mbox .post-due'); if (!b || !due) return;
    due.insertAdjacentHTML('afterend', `<details class="rak-tlw"><summary>Visa kedjan</summary>${rakTimeline(b).replace(/<details class="post-info">[\s\S]*?<\/details>/, '')}</details>`);
  };
}
// i menyn under Inställningar
{
  const _mm = mainMenu;
  mainMenu = function () {
    _mm.apply(this, arguments);
    if (!G) return;
    const h = [...document.querySelectorAll('.mbox h3')].find(x => x.textContent.trim() === 'Inställningar'); if (!h) return;
    h.insertAdjacentHTML('beforebegin', `<h3>💸 Räkningar och skulder</h3><div class="settings rak-set">${rakDiffHtml()}</div>`);
    $$('.mbox [data-rdiff]').forEach(b => b.onclick = () => { rakSetDiff(b.dataset.rdiff); $$('.mbox [data-rdiff]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); const p = b.closest('.rak-set').querySelector('.sub'); if (p) p.textContent = RAK.diff[b.dataset.rdiff].d || ''; });
  };
}

// ---- varningsikon i toppraden ---------------------------------------------------------------------------------
function rakWarnState() {
  if (!G || !G.bills) return null;
  const R = G.rak || {}, l = typeof folLvl === 'function' ? folLvl() : 0;
  if (R.ev) return { c: 'red pulse', e: '🚪', t: 'Bostaden', tip: 'Avtalet för bostaden är uppsagt. Betala boendeavgiften!', tab: 'rak' };
  if (l >= 3) return { c: 'red pulse', e: '⛔', t: 'Kronofogden', tip: 'Skulder hos Kronofogden. Se Vägar ut i Banken.', tab: 'ut' };
  if (l >= 2) return { c: 'red', e: '⚠️', t: 'Inkasso', tip: 'Skulder på påminnelse eller inkasso. Betala eller gör en avbetalningsplan.', tab: 'rak' };
  if (R.san) return { c: 'green', e: '⚖️', t: `${R.san.n}/${R.san.weeks}`, tip: 'Skuldsanering pågår. Betala varje fredag.', tab: 'ut' };
  if (l >= 1) return { c: 'orange', e: '⚠️', t: 'Förfallen', tip: 'En räkning har förfallit. Betala innan det blir påminnelse.', tab: 'rak' };
  const soon = rakOpen().filter(b => b.due - dayOf() <= 1 && !(R.auto || {})[b.k]);
  if (soon.length) return { c: 'yellow', e: '🧾', t: 'Snart', tip: `${soon.length} räkning${soon.length > 1 ? 'ar' : ''} förfaller i morgon eller i dag.`, tab: 'rak' };
  return null;
}
{
  const _h = hud;
  hud = function () {
    _h.apply(this, arguments);
    let el = document.getElementById('rakw');
    if (!el) { const w = document.getElementById('warn'); if (!w) return; w.insertAdjacentHTML('afterend', '<button id="rakw" class="rakw" hidden></button>'); el = document.getElementById('rakw'); el.onclick = rakWarnOpen; }
    const S = rakWarnState(), key = S ? S.c + S.e + S.t : '';
    if (el.dataset.k === key) return; el.dataset.k = key;
    el.hidden = !S; if (!S) return;
    el.className = 'rakw ' + S.c; el.innerHTML = `<span>${S.e}</span>${esc(S.t)}`; el.title = S.tip; el.setAttribute('aria-label', S.tip);
  };
}
function rakWarnOpen() {
  const S = rakWarnState(); if (!S) return; sfx('click');
  if (typeof telOpen === 'function' && TEL_APPS.some(a => a.id === 'bank')) { telOpen('bank'); lanModal(S.tab); }
  else lanModal(S.tab);
}

// ---- tips första gången -----------------------------------------------------------------------------------------
const RAK_TIPS = {
  late: 'En räkning har förfallit. Betala den i Banken → Räkningar innan det kommer en påminnelse med avgift. Tryck på varningen i toppraden för att komma dit.',
  ink: 'Nu har en skuld gått till inkasso. Ni kan få en avbetalningsplan på kravet, eller bestrida det om det är fel. Under Vägar ut finns mer hjälp.',
  kfm: 'Skulden ligger nu hos Kronofogden. Under Banken → Vägar ut kan ni betala en del i taget, gå till budget- och skuldrådgivningen eller söka skuldsanering.'
};
{
  const _rp = rakPost;
  rakPost = function () {
    const R = rak(), day0 = R.day;
    _rp.apply(this, arguments);
    if (R.day === day0) return;
    rakTlAll();
    R.tips = R.tips || {};
    const sts = rakOpen().map(rakSt), has = k => sts.includes(k);
    const k = has('kfm') || has('bf') ? 'kfm' : has('ink') ? 'ink' : has('late') || has('pam') ? 'late' : null;
    if (k && !R.tips[k]) { R.tips[k] = 1; notify('💡 ' + RAK_TIPS[k]); toast('💡 ' + RAK_TIPS[k], '💡'); }
  };
}
