/* Liv_Sim 2 – vem är hemma med bebisen? Föräldraledighet, dagbarnvakt hemma eller förskola från 1 år. En bebis lämnas aldrig ensam:
   när den sista vuxna går lämnas bebisen på förskolan, annars kommer dagbarnvakten (hemtjanst.js), och räcker inte pengarna stannar föräldern hemma.
   bebis.oms = 'fl' | 'fsk' | 'dag' (valet, saknas = inte frågat än, sköts då som 'fsk'), bebis.fskN = antal dagar på förskolan,
   s.hemB = dagen då föräldern är hemma med bebisen utan pass (nya fält som skapas vid behov). Föräldrapenningen räknas i skatt.js. */
'use strict';

const OMS = { ar: 7, fsk: 120, tak: 250, h: 90, oppnar: 6, stanger: 18, kort: 120 };   // från så många dagar gammal (1 år), förskolan per dag, högsta dagsavgift för dagbarnvakten under arbetsdagen, kr per timme, öppettider, längsta bokning när ingen är på jobbet
const OMS_BREV = [   // vad förskolan berättar: från så många dagar gammal
  { a: 7, e: '🎶', t: b => `Förskolan: ${b.name} gungade med hela sångstunden.` },
  { a: 7, e: '😴', t: b => `Förskolan: ${b.name} sov gott i vagnen efter lunch.` },
  { a: 7, e: '🍝', t: b => `Förskolan: ${b.name} åt två portioner till lunch.` },
  { a: 8, e: '🏖️', t: b => `Förskolan: ${b.name} vägrade lämna sandlådan.` },
  { a: 9, e: '🧑‍🤝‍🧑', t: b => `Förskolan: ${b.name} har hittat en kompis. De bär samma hink.` },
  { a: 10, e: '🧥', t: b => `Förskolan: ${b.name} drog på sig overallen nästan själv.` },
  { a: 12, e: '🎨', t: b => `Förskolan: ${b.name} målade med hela händerna, och lite på fröken.` },
  { a: 14, e: '💧', t: b => `Förskolan: ${b.name} hoppade i varje pöl på utflykten.` }
];
Object.assign(MOODLETS, { oms_trygg: { n: 'Barnet har det bra på förskolan', e: '🏫', v: 4, emo: 'avslappnad', dur: 480 } });

const omsBebisar = () => hh().filter(b => b.stage === 'bebis');
const omsHemma = () => omsBebisar().filter(b => present(b));
const omsVuxna = () => hh().filter(isAdult);
const omsFslOppen = () => { const h = hourOf(); return weekday() >= 1 && weekday() <= 5 && !holidayOf(G.t) && h >= OMS.oppnar && h < OMS.stanger - 2; };
const omsFsk = b => b.age >= OMS.ar && b.oms !== 'dag' && omsFslOppen();   // kan bebisen gå till förskolan just nu?
const omsPris = (min, jobb) => { const p = Math.ceil(min / 60) * OMS.h; return jobb ? Math.min(p, OMS.tak) : p; };

// ---- den sista vuxna har gått: förskolan, vagnen eller dagbarnvakten (sant = bebisen är omhändertagen) ----
function omsPassa() {
  let L = omsHemma(); if (!L.length || tjVuxenHemma() || G.sitterUntil > G.t) return false;
  const borta = hh().filter(s => stageIdx(s) >= 2 && s.state === 'away').sort((a, b) => (b.awayStart || 0) - (a.awayStart || 0)), s = borta[0]; if (!s) return false;
  const jobb = s.awayKind === 'work', nyss = G.t - (s.awayStart || 0) < 5;
  if (nyss && s.awayKind === 'promenad' && !s.bbVagn) { // hunden rastas: bebisen får åka med i vagnen
    const b = L.shift(); s.bbVagn = b.id; bbNy(b).p = null; b.bb.v = s.id; b.state = 'away'; b.awayKind = 'vagn'; b.awayStart = G.t; b.awayUntil = 1e12;
  }
  if (nyss && jobb) for (const b of L.filter(omsFsk)) { omsLamna(s, b); L = L.filter(x => x !== b); }
  if (!L.length) return true;
  const back = borta.filter(x => x.awayUntil && x.awayUntil < 1e11).map(x => x.awayUntil), arb = borta.some(x => x.awayKind === 'work');
  const until = clamp(back.length ? Math.min(...back) + 15 : G.t + OMS.kort, G.t + 30, G.t + (arb ? 600 : OMS.kort)), pr = omsPris(until - G.t, arb), T = tj();
  spend(pr, false); T.bv = { until, name: tjPerson('forskola', pick(TJ.forskola.namn)).name, roll: 'forskola' }; tjSpawn('barnvakt', T.bv.name, 'forskola'); T.ensam = 0;
  toast(`${T.bv.name} tar hand om ${L.map(b => b.name).join(' och ')} tills någon kommer hem (${kr(pr)}).`, '🧸'); return true;
}
function omsLamna(s, b) {
  bbNy(b).p = null; b.state = 'away'; b.awayKind = 'forskola'; b.awayStart = G.t; b.awayUntil = 1e12; b.sleepUntil = 0; b.crying = false; spend(OMS.fsk, false); b.fskN = (b.fskN || 0) + 1;
  if (b.fskN === 1) { const t = `${b.name} hade sin första dag på förskolan. ${s.name} vinkade länge vid grinden.`; memory([s, b], '🏫', t, { k: 'liv', at: s, quiet: 1 }); logEv(t); toast(t, '🏫', s); }
  else toast(`${s.name} lämnade ${b.name} på förskolan (${kr(OMS.fsk)}).`, '🏫', s);
}
function omsHamta(b, s) { // s saknas = förskolan stänger och dagbarnvakten tar med bebisen hem
  bbHem(b); const N = b.needs, lagst = { hunger: 65, hygien: 75, socialt: 80, noje: 85, energi: 50 }; for (const k in lagst) N[k] = lagst[k];
  b.x = s ? s.x : 9.5; b.y = s ? s.y : SIDEWALK + .5; if (!s) return;
  const L = b.fskN % 3 === 0 ? OMS_BREV.map((m, i) => [m, i]).filter(([m, i]) => b.age >= m.a && !(b.fskS || []).includes(i)) : [];
  if (L.length) { const [m, i] = pick(L); (b.fskS = b.fskS || []).push(i); const t = m.t(b); toast(t, m.e, s); logEv(t); addMood(s, 'oms_trygg'); } else toast(`${s.name} hämtade ${b.name} på förskolan.`, '🏫', s);
}

// ---- pengarna räcker inte till passningen: föräldern stannar hemma den dagen med föräldrapenning ----
function omsStanna(s) {
  const J = jobToday(s); if (!J || J.k !== 'work' || s.job.went === dayOf() || Math.floor(minOfDay()) !== Math.max(0, J.start * 60 - 92)) return;
  const L = omsHemma(); if (!L.length) return;
  const hem = hh().some(x => { if (x === s || stageIdx(x) < 2 || !present(x)) return false; const K = jobToday(x), gatt = K && (K.k === 'work' ? x.job.went : x.school.went) === dayOf(); return !K || gatt || K.start > J.start || K.start === J.start && x.id > s.id; }); if (hem) return;
  const pr = L.reduce((a, b) => a + (b.age >= OMS.ar && b.oms !== 'dag' ? OMS.fsk : 0), 0) + (L.some(b => b.age < OMS.ar || b.oms === 'dag') ? omsPris(J.hrs * 60 + 60, 1) : 0);
  if (G.money >= pr) return;
  s.hemB = dayOf(); toast(`${s.name} stannar hemma med ${L[0].name} i dag, med föräldrapenning. Det finns inte pengar till barnpassning.`, '🍼', s);
}

// ---- frågan: vem är hemma på dagarna? ----
function omsFraga(b) {
  if (!b) return; const par = omsVuxna().filter(p => p.job && (!(b.parents || []).some(id => hh().some(x => x.id === id)) || b.parents.includes(p.id))), nu = par.find(p => p.fl) ? 'fl' + par.find(p => p.fl).id : b.oms || '';
  const rad = (k, e, n, t) => `<button data-oms="${k}"${nu === k ? ' class="sel"' : ''}><span>${e}</span>${n}${nu === k ? ' ✓' : ''}<small>${t}</small></button>`, ett = b.age >= OMS.ar;
  modal(`<h2>👶 Vem är hemma med ${esc(b.name)}?</h2><p class="sub">Valet gäller när de vuxna jobbar. Den som är föräldraledig får ${Math.round(SKATT.fp * 100)} % av lönen. Du kan ändra dig i appen Hemservice.</p>
    <div class="phone">${par.map(p => rad('fl' + p.id, '🍼', `${esc(p.name)} är föräldraledig`, `${kr(flDag(p))} om dagen före skatt i stället för ${kr(Math.round(flDag(p) / SKATT.fp))}`)).join('')}
    ${rad('fsk', '🏫', ett ? 'Förskola' : 'Dagbarnvakt, sedan förskola', ett ? `${kr(OMS.fsk)} om dagen, vardagar` : `Högst ${kr(OMS.tak)} per arbetsdag, från 1 år förskola för ${kr(OMS.fsk)}`)}
    ${rad('dag', '🧸', 'Dagbarnvakt hemma', `Högst ${kr(OMS.tak)} per arbetsdag`)}</div>`);
  for (const x of omsBebisar()) if (!x.oms) x.oms = 'fsk';   // stängs rutan utan svar gäller dagbarnvakt och förskola
  document.querySelectorAll('[data-oms]').forEach(el => el.onclick = () => { omsVal(el.dataset.oms); closeModal(); });
}
function omsVal(k) {
  const L = omsBebisar(), b = [...L].sort((x, y) => x.age - y.age)[0]; if (!b) return; const p = k.startsWith('fl') ? simById(+k.slice(2)) : null;
  for (const s of omsVuxna()) if (s.fl && s !== p) { s.fl = null; toast(`${s.name} är inte längre föräldraledig.`, '💼', s); }
  for (const x of L) x.oms = p ? 'fl' : k;
  if (p) { if (!p.fl) logEv(`${p.name} blev föräldraledig.`); p.fl = b.id; toast(`${p.name} är föräldraledig och är hemma med ${b.name}.`, '🍼', p); }
  else toast(k === 'dag' || b.age < OMS.ar ? `Dagbarnvakten kommer när ingen är hemma med ${b.name}.` : `${b.name} går på förskolan när de vuxna jobbar.`, k === 'dag' ? '🧸' : '🏫');
}

function omsMinut() {
  const B = omsBebisar(); if (!B.length) return; const m = Math.floor(G.t);
  for (const b of B) if (b.state === 'away' && b.awayKind === 'forskola') { const s = omsVuxna().find(present); if (s || hourOf() >= OMS.stanger || hourOf() < OMS.oppnar) omsHamta(b, s); }
  for (const s of omsVuxna()) if (s.job && s.state === 'here') omsStanna(s);
  if (Math.floor(minOfDay()) === 17 * 60) for (const s of omsVuxna()) if (s.hemB === dayOf() && s.job) earn(skattLon(flDag(s)));
  if (m % 10 === 5 && !QUIET && hourOf() >= 8 && hourOf() < 21 && $('#modal').hidden) {
    const b = B.find(x => !x.oms && x.age > .05);   // namnrutan kommer först
     if (!b) return; const L = omsVuxna().find(s => s.fl);
    if (L) b.oms = 'fl'; else if (omsVuxna().some(s => s.job)) omsFraga(b);
  }
}
{
  const _mt = minuteTick; minuteTick = function () { const r = _mt.apply(this, arguments); if (G) try { omsMinut(); } catch (e) { console.warn('omsorg', e); } return r; };
  const _jt = jobToday; jobToday = function (s, t = G.t) { const j = _jt.call(this, s, t); return j && j.k === 'work' && s.hemB != null && s.hemB === dayOf(t) ? null : j; };
  const _gu = growUp; growUp = function (s) { if (s && s.stage === 'bebis' && s.state === 'away' && s.awayKind === 'forskola') return; return _gu.apply(this, arguments); };   // fyller år först när hen är hemma igen
  const _ac = autoChoose; autoChoose = function (s) { // ingen lämnar bebisen ensam av fri vilja
    const a = _ac.apply(this, arguments); if (!a || a.k !== 'trip' || s.role !== 'hh' || !omsHemma().length) return a;
    const nagon = tjHere('barnvakt') || hh().some(x => x !== s && stageIdx(x) >= 2 && present(x) && ![x.cur, ...x.q].some(q => q && ['trip', 'work', 'school'].includes(q.k))); return nagon || ['lakare', 'akuten'].includes(a.kind) ? a : null;
  };
  const _rb = rakBudget; rakBudget = function () {
    const B = _rb.apply(this, arguments);
    try {
      const L = omsBebisar(), V = omsVuxna(); if (!L.length || !V.length || V.some(s => !s.job || flAktiv(s))) return B;
      const n = Math.min(...V.map(s => CAREERS[s.job.c].days.length)), hemma = L.filter(b => b.age < OMS.ar || b.oms === 'dag').length, v = n * ((L.length - hemma) * OMS.fsk + (hemma ? OMS.tak : 0));
      B.fix.push(['🏫 Barnpassning (ungefär)', v, 'omsorg']); B.tf += v; B.left -= v;
    } catch (e) { console.warn(e); }
    return B;
  };
  const _pm = phoneMenu; phoneMenu = function () {
    _pm.apply(this, arguments); const ph = $('.phone'), b = omsBebisar()[0]; if (!ph || !b || $('#ph-bbo')) return; const p = omsVuxna().find(s => s.fl);
    ph.insertAdjacentHTML('beforeend', `<button id="ph-bbo"><span>👶</span>Vem är hemma med ${esc(b.name)}?<small>${p ? `${esc(p.name)} är föräldraledig` : b.oms === 'dag' || b.age < OMS.ar ? 'Dagbarnvakt när ingen är hemma' : 'Förskola på vardagar'}</small></button>`);
    $('#ph-bbo').onclick = () => omsFraga(b);
  };
}
