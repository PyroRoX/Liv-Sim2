/* Liv_Sim 2 – en anställd granne i familjens butik (bygger på foretag.js).
   I rutan Eget företag kan familjen anställa en granne som saknar jobb. Den anställda står i butiken under
   öppettiderna (utom söndagar), lockar fler kunder (mer ju mer social hen är) och får lön varje dag från butikens
   resultat. Grannen blir gladare, får bättre ekonomi och tycker bättre om familjen. Familjen kan säga upp hen.
   Den anställda slutar om hen får ett annat jobb, flyttar eller om butiken säljs eller stängs.
   Sparas som u.anst (grannens id) på butiken och n.ftgJobb = { i, d } på grannen. */
'use strict';

const ANST = { kand: 5, sjuk: .025, hojEfter: 30, hojChans: .05, hojSvar: 5 };   // sökande, sjukdagar, löneförhöjning (efter 30 dagar, svar inom 5 dagar)
// grundlönen följer butikens storlek: 30 % av en vanlig dags omsättning (minst 200 kr), så att personal lönar sig lagom i alla branscher
const anstGrundlon = u => { const B = SP_BUTIK[u.type] || [100, 5]; return Math.max(200, Math.round(B[0] * B[1] * .3 / 10) * 10); };
const anstLon = u => u.lon || anstGrundlon(u);
const anstSjuk = (u, d = dayOf()) => u.sjuk === d;
const anstF = n => .2 + ((n.pers && n.pers.social) || 50) / 500;   // 20–40 % fler kunder
const anstAv = u => (u && u.anst != null ? npcById(u.anst) : null);
const anstOrd = n => { const p = n.pers || {}; return p.social > 70 ? 'pratglad och utåtriktad' : p.ambitios > 70 ? 'ambitiös och noggrann' : p.temperament > 70 ? 'snabb men lite hetsig' : p.social < 30 ? 'lugn och tystlåten' : 'trevlig och pålitlig'; };
// de som söker: vuxna utan jobb och pensionärer som vill dryga ut pensionen
const anstJobb = n => !!(n.wk && !n.wk.ret);
const anstSoker = () => nlAgents().filter(n => ['ung', 'vuxen', 'aldre'].includes(n.stage) && !anstJobb(n) && !n.ftgJobb && !(n.mal && n.mal.id === 'foretag'));

// ---- fler kunder när någon står i butiken --------------------------------------------------------------------------------
{
  const _sb = spBas;
  spBas = function (k, d) {
    const v = _sb.apply(this, arguments);
    try { const u = k.startsWith('butik') && shops()[+k.slice(5) - 1], n = u && u.spel && anstAv(u); return n && !anstSjuk(u, d ?? dayOf()) ? v * (1 + anstF(n)) : v; } catch (e) { return v; }
  };
}

// ---- anställa, säga upp och sluta ------------------------------------------------------------------------------------------
function anstAnstall(n) {
  const M = ftgMin(); if (!M || !n || anstJobb(n) || n.ftgJobb) return false;
  const [u, i] = M, T = SHOP_TYPES[u.type];
  if (anstAv(u)) anstSluta(u, 'ersatt');
  if (typeof nlInit === 'function') nlInit(n);
  u.anst = n.id; u.lon = anstGrundlon(u); u.hojD = dayOf(); delete u.hoj; delete u.sjuk; n.ftgJobb = { i, d: dayOf() };
  if (n.ks) delete n.ks.arbetslos;
  n.nb.humor = clamp(n.nb.humor + 15, 0, 100);
  for (const s of hh().filter(isAdult)) { const r = rel(s, n); r.met = 1; r.f = Math.min(100, r.f + 8); }
  if (typeof nlStep === 'function') nlStep(n, '🧾', `Fick jobb i ${T.n}`, true);
  news('🧾', `${n.name} ${n.sur} har fått jobb i familjen ${G.name}s ${T.n}.`);
  if (typeof krPost === 'function') krPost('🧾', `${n.name} ${n.sur} anställdes i ${T.n}.`, 'spelare');
  if (typeof repAdd === 'function') repAdd(1, `Anställde ${n.name}`);
  return true;
}
// varför: 'upp' (familjen sa upp), 'jobb' (fick annat jobb), 'flytt', 'stangd' (butiken stängde eller såldes), 'ersatt'
function anstSluta(u, varfor) {
  const n = anstAv(u), T = SHOP_TYPES[u.type]; delete u.anst; delete u.hoj; delete u.sjuk; if (!n) return;
  delete n.ftgJobb;
  if (varfor === 'upp' || varfor === 'ersatt') {
    for (const s of hh().filter(isAdult)) { const r = rel(s, n); r.f = Math.max(-100, r.f - 15); }
    n.nb.humor = clamp(n.nb.humor - 15, 0, 100);
    if (typeof nlSet === 'function' && !n.wk) nlSet(n, 'arbetslos');
    if (typeof nlStep === 'function') nlStep(n, '💼', `Blev uppsagd från ${T.n}`, true);
    notify(`${n.name} har sagts upp från ${T.n}.`);
  } else if (varfor === 'nej') { if (typeof nlSet === 'function' && !n.wk) nlSet(n, 'arbetslos'); for (const s of hh().filter(isAdult)) { const r = rel(s, n); r.f = Math.max(-100, r.f - 10); } notify(`${n.name} sa upp sig från ${T.n} efter att ha nekats löneförhöjning.`); news('👋', `${n.name} ${n.sur} har slutat i ${T.n}. Det sägs att lönen var för låg.`); }
  else if (varfor === 'jobb') notify(`${n.name} har fått ett annat jobb och slutar i ${T.n}.`);
  else if (varfor === 'stangd') { if (typeof nlSet === 'function' && !n.wk) nlSet(n, 'arbetslos'); notify(`${n.name} slutar nu när ${T.n} inte längre är er.`); }
}
{ const _s = ftgSalj; ftgSalj = function () { const M = ftgMin(); if (M) anstSluta(M[0], 'stangd'); return _s.apply(this, arguments); }; }
{ const _s = ftgStang; ftgStang = function () { const M = ftgMin(); if (M) anstSluta(M[0], 'stangd'); return _s.apply(this, arguments); }; }

// ---- varje dag: lönen och hur det går för den anställda --------------------------------------------------------------------------
{
  const _fd = ftgDag;
  ftgDag = function () {
    _fd.apply(this, arguments);
    for (const u of shops()) {
      if (u.anst == null) continue;
      const n = anstAv(u);
      if (!n) { delete u.anst; notify(`Er anställda har flyttat från stan, så butiken saknar personal.`); continue; }
      if (!u.spel || u.phase === 'ledig') { anstSluta(u, 'stangd'); continue; }
      if (anstJobb(n)) { anstSluta(u, 'jobb'); continue; }
      const lon = anstLon(u); spend(lon, false);
      if (u.res && u.res.length) u.res[u.res.length - 1] -= lon; u.tot = (u.tot || 0) - lon;
      anstHandelser(u, n);
      n.nb.ekonomi = clamp(n.nb.ekonomi + 6, 0, 100); n.nb.humor = clamp(n.nb.humor + 1, 0, 100);
      for (const s of hh().filter(isAdult)) { const r = G.rels[relKey(s.id, n.id)]; if (r && r.f < 60) r.f += .5; }
    }
  };
}

// ---- sjukdagar och löneförhöjning -------------------------------------------------------------------------------------
function anstHandelser(u, n) {
  const d = dayOf(), T = SHOP_TYPES[u.type];
  // sjuk idag (oftare när humöret är dåligt). Lönen betalas ändå, men butiken får inga extra kunder.
  if (weekday() !== 0 && chance(ANST.sjuk + (n.nb.humor < 35 ? .03 : 0))) { u.sjuk = d; notify(`🤒 ${n.name} är sjuk idag och stannar hemma från ${T.n}.`); }
  // svar på löneförhöjningen dröjer: räknas som nej
  if (u.hoj && d - u.hoj.d >= ANST.hojSvar) { anstHojSvar(u, false); return; }
  // ber om löneförhöjning efter en månad (oftare om butiken går bra eller hen är ambitiös)
  const R = (u.res || []).slice(-14), bra = R.length && R.reduce((a, b) => a + b, 0) > 0;
  if (!u.hoj && d - (u.hojD ?? d) >= ANST.hojEfter && chance(ANST.hojChans * (bra ? 1.5 : 1) * ((n.pers && n.pers.ambitios > 60) ? 1.5 : 1))) {
    u.hoj = { d, till: anstLon(u) + Math.max(30, Math.round(anstLon(u) * .15 / 10) * 10) };   // +15 %
    notify(`💬 ${n.name} vill ha löneförhöjning till ${kr(u.hoj.till)} om dagen. Svara i telefonen: Jobb → Eget företag (inom ${ANST.hojSvar} dagar).`);
  }
}
function anstHojSvar(u, ja) {
  const n = anstAv(u), H = u.hoj; if (!n || !H) return; delete u.hoj; u.hojD = dayOf();
  if (ja) { u.lon = H.till; n.nb.humor = clamp(n.nb.humor + 12, 0, 100); for (const s of hh().filter(isAdult)) { const r = rel(s, n); r.f = Math.min(100, r.f + 4); } toast(`${n.name} blev glad över den nya lönen!`, '😊'); return; }
  n.nb.humor = clamp(n.nb.humor - 12, 0, 100); for (const s of hh().filter(isAdult)) { const r = rel(s, n); r.f = Math.max(-100, r.f - 5); }
  if (chance((n.pers && n.pers.ambitios > 60) ? .6 : .3)) anstSluta(u, 'nej');
  else notify(`😕 ${n.name} blev besviken men stannar kvar i ${SHOP_TYPES[u.type].n}.`);
}

// ---- den anställda står i butiken under öppettiderna ----------------------------------------------------------------------
Object.assign(NL_ACT, {
  butiksjobb1: { n: 'Jobbar i butiken', e: '🧾', at: 'butik1', fx: { socialt: 2, humor: -.3 } },
  butiksjobb2: { n: 'Jobbar i butiken', e: '🧾', at: 'butik2', fx: { socialt: 2, humor: -.3 } },
  butiksjobb3: { n: 'Jobbar i butiken', e: '🧾', at: 'butik3', fx: { socialt: 2, humor: -.3 } }
});
{
  const _ns = nlScores;
  nlScores = function (n, h, wd) {
    try {
      const J = n.ftgJobb, u = J && shops()[J.i], T = u && u.spel && u.anst === n.id && SHOP_TYPES[u.type];
      if (T && anstSjuk(u)) return h >= 22 || h < 8 ? [['sova', 1]] : [['hemma', 1]];   // sjuk: stannar hemma
      if (T && wd !== 6 && h >= T.open[0] && h < T.open[1]) return [['butiksjobb' + (J.i + 1), 1]];
      if (J && !T) delete n.ftgJobb;
    } catch (e) { tyst(e); }
    const out = _ns.apply(this, arguments);
    return n.ftgJobb ? out.filter(x => x[0] !== 'soka_jobb') : out;
  };
}

// ---- rutan Eget företag: personalen ------------------------------------------------------------------------------------------
function anstModal() {
  const M = ftgMin(); if (!M) return ftgModal();
  const [u] = M, T = SHOP_TYPES[u.type], s0 = hh().find(isAdult);
  const L = anstSoker(); for (const n of L) if (typeof nlInit === 'function') nlInit(n);
  const kand = L.map(n => [n, anstF(n) + ((s0 && (G.rels[relKey(s0.id, n.id)] || {}).f) || 0) / 400 + Math.random() * .1]).sort((a, b) => b[1] - a[1]).slice(0, ANST.kand).map(x => x[0]);
  const rad = n => { const r = s0 && G.rels[relKey(s0.id, n.id)]; return `<div><p><b>${esc(n.name)} ${esc(n.sur)}</b>, ${ageY(n)} år${n.wk && n.wk.ret ? ', pensionär' : ''} · ${anstOrd(n)}${r && r.met ? ` · ni känner varandra` : ''}<br><small>Lockar ca ${Math.round(anstF(n) * 100)} % fler kunder</small></p><button data-anst="${n.id}" class="primary">Anställ</button></div>`; };
  modal(`<h2>🧾 Anställ till ${esc(T.n)}</h2><p class="sub">De här grannarna söker jobb (pensionärerna vill dryga ut pensionen). Lönen är ${kr(anstGrundlon(u))} om dagen och dras från butikens resultat. Den anställda står i butiken ${T.open[0]}–${T.open[1]} alla dagar utom söndag.</p>
    ${kand.length ? `<div class="news anst">${kand.map(rad).join('')}</div>` : '<p class="sub">Ingen i stan söker jobb just nu. Titta in igen om några dagar.</p>'}
    <div class="row end"><button id="ok" class="primary">Tillbaka</button></div>`);
  $('#ok').onclick = () => ftgModal();
  $$('#mbox [data-anst]').forEach(b => b.onclick = () => { if (anstAnstall(npcById(+b.dataset.anst) || npcById(b.dataset.anst))) ftgModal(); });
}
{
  const _fm = ftgModal;
  ftgModal = function () {
    _fm.apply(this, arguments);
    try {
      const M = ftgMin(); if (!M || M[0].slut) return;
      const [u] = M, n = anstAv(u), row = document.querySelector('#mbox .row.end'); if (!row) return;
      row.insertAdjacentHTML('beforebegin', n
        ? `<div class="news"><div><p>👤 <b>${esc(n.name)} ${esc(n.sur)}</b> jobbar i butiken · lön ${kr(anstLon(u))} om dagen · lockar ca ${Math.round(anstF(n) * 100)} % fler kunder</p></div></div>`
        : `<p class="sub">👤 Ingen anställd. En granne i butiken lockar fler kunder, men kostar ${kr(anstGrundlon(u))} om dagen.</p>`);
      row.insertAdjacentHTML('afterbegin', n ? '<button id="anst-upp">👋 Säg upp</button>' : '<button id="anst-ny">🧾 Anställ</button>');
      if (n && anstSjuk(u)) row.insertAdjacentHTML('beforebegin', `<p class="sub">🤒 ${esc(n.name)} är sjuk idag.</p>`);
      if (n && u.hoj) {
        row.insertAdjacentHTML('beforebegin', `<div class="news"><div><p>💬 ${esc(n.name)} vill ha löneförhöjning från ${kr(anstLon(u))} till <b>${kr(u.hoj.till)}</b> om dagen. Säger ni nej kan hen sluta.</p><button id="hoj-ja" class="primary">Ja</button><button id="hoj-nej">Nej</button></div></div>`);
        $('#hoj-ja').onclick = () => { anstHojSvar(u, true); ftgModal(); };
        $('#hoj-nej').onclick = () => { anstHojSvar(u, false); ftgModal(); };
      }
      const a = $('#anst-ny'); if (a) a.onclick = anstModal;
      const b = $('#anst-upp'); if (b) b.onclick = () => ftgFraga(`Säga upp ${n.name}? Hen blir ledsen och tycker sämre om er.`, () => { anstSluta(u, 'upp'); ftgModal(); });
    } catch (e) { console.warn('anställd', e); }
  };
}
