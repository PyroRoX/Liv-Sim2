/* Liv_Sim 2 – en anställd granne i familjens butik (bygger på foretag.js).
   I rutan Eget företag kan familjen anställa en granne som saknar jobb. Den anställda står i butiken under
   öppettiderna (utom söndagar), lockar fler kunder (mer ju mer social hen är) och får lön varje dag från butikens
   resultat. Grannen blir gladare, får bättre ekonomi och tycker bättre om familjen. Familjen kan säga upp hen.
   Den anställda slutar om hen får ett annat jobb, flyttar eller om butiken säljs eller stängs.
   Sparas som u.anst (grannens id) på butiken och n.ftgJobb = { i, d } på grannen. */
'use strict';

const ANST = { lon: 250, kand: 5 };   // lön per dag och hur många som söker
const anstF = n => .25 + ((n.pers && n.pers.social) || 50) / 400;   // 25–50 % fler kunder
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
    try { const u = k.startsWith('butik') && shops()[+k.slice(5) - 1], n = u && u.spel && anstAv(u); return n ? v * (1 + anstF(n)) : v; } catch (e) { return v; }
  };
}

// ---- anställa, säga upp och sluta ------------------------------------------------------------------------------------------
function anstAnstall(n) {
  const M = ftgMin(); if (!M || !n || anstJobb(n) || n.ftgJobb) return false;
  const [u, i] = M, T = SHOP_TYPES[u.type];
  if (anstAv(u)) anstSluta(u, 'ersatt');
  if (typeof nlInit === 'function') nlInit(n);
  u.anst = n.id; n.ftgJobb = { i, d: dayOf() };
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
  const n = anstAv(u), T = SHOP_TYPES[u.type]; delete u.anst; if (!n) return;
  delete n.ftgJobb;
  if (varfor === 'upp' || varfor === 'ersatt') {
    for (const s of hh().filter(isAdult)) { const r = rel(s, n); r.f = Math.max(-100, r.f - 15); }
    n.nb.humor = clamp(n.nb.humor - 15, 0, 100);
    if (typeof nlSet === 'function' && !n.wk) nlSet(n, 'arbetslos');
    if (typeof nlStep === 'function') nlStep(n, '💼', `Blev uppsagd från ${T.n}`, true);
    notify(`${n.name} har sagts upp från ${T.n}.`);
  } else if (varfor === 'jobb') notify(`${n.name} har fått ett annat jobb och slutar i ${T.n}.`);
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
      spend(ANST.lon, false);
      if (u.res && u.res.length) u.res[u.res.length - 1] -= ANST.lon; u.tot = (u.tot || 0) - ANST.lon;
      n.nb.ekonomi = clamp(n.nb.ekonomi + 6, 0, 100); n.nb.humor = clamp(n.nb.humor + 1, 0, 100);
      for (const s of hh().filter(isAdult)) { const r = G.rels[relKey(s.id, n.id)]; if (r && r.f < 60) r.f += .5; }
    }
  };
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
      if (T && wd !== 6 && h >= T.open[0] && h < T.open[1]) return [['butiksjobb' + (J.i + 1), 1]];
      if (J && !T) delete n.ftgJobb;
    } catch (e) { }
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
  modal(`<h2>🧾 Anställ till ${esc(T.n)}</h2><p class="sub">De här grannarna söker jobb (pensionärerna vill dryga ut pensionen). Lönen är ${kr(ANST.lon)} om dagen och dras från butikens resultat. Den anställda står i butiken ${T.open[0]}–${T.open[1]} alla dagar utom söndag.</p>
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
        ? `<div class="news"><div><p>👤 <b>${esc(n.name)} ${esc(n.sur)}</b> jobbar i butiken · lön ${kr(ANST.lon)} om dagen · lockar ca ${Math.round(anstF(n) * 100)} % fler kunder</p></div></div>`
        : `<p class="sub">👤 Ingen anställd. En granne i butiken lockar fler kunder, men kostar ${kr(ANST.lon)} om dagen.</p>`);
      row.insertAdjacentHTML('afterbegin', n ? '<button id="anst-upp">👋 Säg upp</button>' : '<button id="anst-ny">🧾 Anställ</button>');
      const a = $('#anst-ny'); if (a) a.onclick = anstModal;
      const b = $('#anst-upp'); if (b) b.onclick = () => ftgFraga(`Säga upp ${n.name}? Hen blir ledsen och tycker sämre om er.`, () => { anstSluta(u, 'upp'); ftgModal(); });
    } catch (e) { console.warn('anställd', e); }
  };
}
