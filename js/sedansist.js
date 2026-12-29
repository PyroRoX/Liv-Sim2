/* Liv_Sim 2 – rutan "Sedan sist": visas när spelaren kommer tillbaka och livet har rullat vidare utan hen.
   awayStart (main.js) sparar en ögonblicksbild i G.borta när spelaren går, medan hen är borta samlas viktiga loggrader i G.borta.L
   (den vanliga loggen rymmer bara 120 rader), och awaySummary jämför läget med bilden. Rutan har fyra delar: det viktigaste,
   familjen person för person, kvarteret och vad som behöver göras nu. Hela loggen går att fälla ut. */
'use strict';

const SIST_BEHOV = { hunger: 'är hungrig', energi: 'är trött', hygien: 'behöver tvätta sig', blasa: 'behöver gå på toa', noje: 'har tråkigt', socialt: 'känner sig ensam', komfort: 'behöver vila benen' };
const SIST = { minst: 30, viktiga: 6, spara: 150, lagt: 25 };
// vad en loggrad är värd: [mönster, emoji, tyngd]. Första träffen gäller. Rader utan träff är småsaker (tyngd 0).
const SIST_VIKT = [
  [/ bestämde själv – |^Du valde/, '🤷', 1],
  [/somnade in/, '🕊️', 10], [/föddes!|väntar barn|ska adoptera/, '👶', 10],
  [/gifte sig|förlovade sig|bröllop/, '💍', 9], [/gjorde slut|flyttade ut efter|tar en paus/, '💔', 9], [/blev ett par|blev ihop|tillsammans igen/, '❤️', 8],
  [/vräktes|Kronofogden|betalningsanmärkning|Uppsägningstiden/, '⚠️', 9], [/ambulans|sjukhuset/, '🚑', 8], [/inbrott|bestulen|blev lurad/i, '🚨', 8], [/Brand /, '🚒', 8],
  [/befordrades/, '📈', 8], [/förlorade jobbet|sa upp sig/, '📉', 8], [/började jobba|gick i pension|föräldraledig/, '💼', 7],
  [/lotto|skraplott|ärvde|vann .*kr|investering|skatteåterbäring|försörjningsstöd/, '💰', 7],
  [/fyllde \d+ år|blev (vuxen|senior)/, '🎂', 7], [/flyttade in|nytt hem|flyttade till/, '🏠', 7], [/köpte|sålde/, '🤝', 5],
  [/fick trofén|talangshow|gav ut romanen|djuruppvisningen/, '🏆', 6], [/är sjuk| fick (förkylning|influensa|magsjuka|feber|brännsår)/, '🤒', 4],
  [/^Det var /, '🎉', 4], [/tackgåva|hälsade på|grannfest/, '👋', 3]
];
function sistVikt(m) { for (const [re, e, v] of SIST_VIKT) if (re.test(m)) return { e, v }; return { e: '·', v: 0 }; }

// ögonblicksbilden när spelaren går
function sistBild() {
  const F = {}, R = {};
  for (const s of hh()) F[s.id] = { st: s.stage, job: s.job ? s.job.c + ':' + s.job.lvl : null, sk: { ...s.skills } };
  for (const k in G.rels) { const [a, b] = k.split('|'); if ((F[a] || F[b]) && G.rels[k].met) R[k] = Math.round(G.rels[k].f); }
  return { t: G.t, money: G.money, real: Date.now(), F, R, L: [] };
}
{ // medan spelaren är borta: spara de viktiga raderna, så att en lång bortavaro inte tappar det som hände först
  const _le = logEv;
  logEv = function (t) {
    const r = _le.apply(this, arguments);
    if (bgFrom && bgFrom.L && G && bgFrom === G.borta && sistVikt(String(t)).v >= 3) { bgFrom.L.push({ t: G.t, m: String(t) }); if (bgFrom.L.length > SIST.spara) bgFrom.L.shift(); }
    return r;
  };
}

function sistTid(mins) {
  const d = Math.floor(mins / 1440), h = Math.floor(mins % 1440 / 60), m = Math.round(mins % 60);
  return [d ? d + ' dygn' : '', h ? h + ' h' : '', !d && m ? m + ' min' : ''].filter(Boolean).join(' ') || '1 min';
}
const sistDag = t => { const n = dayOf() - dayOf(t); return n === 0 ? 'Idag' : n === 1 ? 'I går' : dateStr(t); };

function sistViktigt(f) {
  const nyT = new Set(), L = [];
  for (const e of [...(f.L || []), ...G.log.filter(e => e.t > f.t)]) { const k = Math.floor(e.t) + e.m; if (nyT.has(k)) continue; nyT.add(k); const V = sistVikt(e.m); if (V.v >= 3) L.push({ t: e.t, m: e.m, ...V }); }
  return L.sort((a, b) => b.v - a.v || b.t - a.t).slice(0, SIST.viktiga).sort((a, b) => a.t - b.t);
}
// en rad per person: humöret nu och vad som ändrats (nivåer och vänskaper)
function sistPerson(s, f) {
  const O = (f.F || {})[s.id], ut = [];
  if (O) {
    const upp = SKILLS.filter(([k]) => (s.skills[k] || 0) > (O.sk[k] || 0)).map(([k, n, e]) => `${e} ${n} ${s.skills[k]}`);
    if (upp.length) ut.push(upp.join(', '));
  } else ut.push('ny i familjen');
  let bast = null, samst = null;
  for (const k in f.R || {}) {
    const ids = k.split('|'); if (!ids.includes(String(s.id)) || !G.rels[k]) continue;
    const o = simById(+ids.find(x => x !== String(s.id))) || npcById(+ids.find(x => x !== String(s.id))); if (!o || o.role === 'service') continue;
    const d = Math.round(G.rels[k].f - f.R[k]);
    if (d >= 10 && (!bast || d > bast.d)) bast = { n: o.name, d }; if (d <= -10 && (!samst || d < samst.d)) samst = { n: o.name, d };
  }
  if (bast) ut.push(`💚 närmare ${bast.n}`); if (samst) ut.push(`💢 glidit ifrån ${samst.n}`);
  return ut;
}
// vad som behöver göras nu: [emoji, text, knappens text, funktion]
function sistGora() {
  const ut = [];
  const pend = evCount(); if (pend) ut.push(['📨', `${pend} ${pend === 1 ? 'händelse väntar' : 'händelser väntar'} på ditt val`]);
  for (const s of hh()) {
    if (!present(s) || s.stage === 'bebis') continue;
    const lag = NEEDS.filter(([k]) => s.needs[k] < SIST.lagt).sort((a, b) => s.needs[a[0]] - s.needs[b[0]]).slice(0, 2);
    if (s.ill || lag.length) ut.push([s.ill ? '🤒' : '⚠️', `${s.name} ${[s.ill ? 'är sjuk' : '', ...lag.map(([k]) => SIST_BEHOV[k])].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' och $1').replace(/(, | och )är /g, '$1')}`, 'Visa', () => selectSim(s.id, true)]);
  }
  const B = rakOpen(); if (B.length) {
    const sen = B.filter(b => b.due != null && b.due < dayOf()).length;
    ut.push(['🧾', `${B.length} ${B.length === 1 ? 'obetald räkning' : 'obetalda räkningar'} på ${kr(rakSum(B))}${sen ? ` (${sen} försenade)` : ''}`, 'Banken', () => lanModal('rak')]);
  }
  const tr = G.objs.filter(o => o.broken && !o.hidden); if (tr.length) ut.push(['🔧', `Trasigt: ${tr.slice(0, 3).map(o => OBJ[o.t].n.toLowerCase()).join(', ')}${tr.length > 3 ? ` och ${tr.length - 3} till` : ''}`]);
  return ut;
}
function awaySummary() {
  if (!bgFrom || !G) return;
  const f = bgFrom; bgFrom = null; delete G.borta;
  const mins = G.t - f.t; if (mins < SIST.minst) return;
  const dm = Math.round(G.money - f.money), vik = sistViktigt(f), gora = sistGora();
  const ny = (typeof nlNews === 'function' ? nlNews() : []).filter(e => e.t > f.t), kv = ny.length ? nlNewsSummary(ny) : '', nara = ny.filter(e => ['fam', 'van'].includes(nlNewsRel(e))).slice(0, 3);
  const allt = G.log.filter(e => e.t > f.t).slice(0, 60);
  const fam = hh().map(s => { const E = EMO[s.emo] || EMO.neutral; return `<li><b>${E[1]} ${esc(s.name)}</b> <small>${esc([present(s) ? E[0] : 'inte hemma', ...sistPerson(s, f)].join(' · '))}</small></li>`; }).join('');
  modal(`<h2>⏰ Sedan sist</h2><p>Familjen ${esc(G.name)} levde vidare i <b>${sistTid(mins)}</b>. Kassan: <b>${dm >= 0 ? '+' : '−'}${kr(Math.abs(dm))}</b> <span class="sub">(nu ${kr(G.money)})</span></p>
    <div class="sist">
    ${gora.length ? `<h4>Att göra nu</h4><ul>${gora.map(([e, t, k], i) => `<li><span>${e}</span><p>${esc(t)}</p>${k ? `<button data-sg="${i}">${k}</button>` : ''}</li>`).join('')}</ul>` : ''}
    <h4>Det viktigaste</h4>${vik.length ? `<ul>${vik.map(e => `<li><span>${e.e}</span><p>${esc(e.m)}</p><small>${sistDag(e.t)}</small></li>`).join('')}</ul>` : '<p class="sub">Lugna dagar, inget särskilt hände.</p>'}
    <h4>Familjen</h4><ul class="sistfam">${fam}</ul>
    ${ny.length ? `<h4>Kvarteret</h4>${kv ? `<p class="sub">${esc(kv)}</p>` : ''}${nara.length ? `<ul>${nara.map(e => `<li><span>${e.e}</span><p>${esc(e.txt)}</p><small>${sistDag(e.t)}</small></li>`).join('')}</ul>` : ''}` : ''}
    ${allt.length ? `<details><summary>Allt som hände (${allt.length})</summary><ul>${allt.map(e => `<li><p>${esc(e.m)}</p><small>${sistDag(e.t)} ${clockStr(e.t)}</small></li>`).join('')}</ul></details>` : ''}
    </div>
    <div class="row end">${ny.length ? '<button id="aw-kv">Kvarteret</button>' : ''}<button class="primary" id="aw-ok">Okej</button></div>`);
  $('#aw-ok').onclick = closeModal;
  if ($('#aw-kv')) $('#aw-kv').onclick = () => nlNewsModal();
  $$('[data-sg]').forEach(b => b.onclick = () => { closeModal(); gora[+b.dataset.sg][3](); });
  hud(); simsBar(); worldDirty = true;
}
