/* Liv_Sim 2 – grannarnas dagsrutiner. Varje granne (tonåring och uppåt) har några fasta vanor efter personlighet och jobb: samma
   dagar och tider varje vecka. Vanorna räknas fram ur personens id och sparas inte. När någon byter plats går hen dit på riktigt,
   från dörr till dörr, och på gatan går bara grannar som är ute på riktigt. Resten av folket är främlingar från andra delar av stan. */
'use strict';

// k: handlingen (NL_ACT), dagar: 'alla', 'vardag', en lista eller antal slumpade dagar, h: tidigaste och senaste timme
const RUT_VANOR = [
  { id: 'hund', k: 'park', t: 'går ut med hunden', e: '🐕', dagar: 'alla', h: [7, 8], h2: [18, 20], bara: n => isAdult(n) && hash(n.id, 9) < .22 },   // samma hundägare som i folkliv.js
  { id: 'prom', k: 'park', t: 'tar en promenad i parken', e: '🌳', dagar: 'alla', h: [9, 11], v: (P, n) => n.stage === 'aldre' ? 75 : 0 },
  { id: 'gym', k: 'gym', t: 'tränar på gymmet', e: '🏋️', dagar: 2, h: [16, 19], v: (P, n) => n.stage === 'aldre' ? 0 : P.ambitios * .7 + hasTrait(n, 'aktiv') * 50 },
  { id: 'bok', k: 'bibliotek', t: 'läser på biblioteket', e: '📚', dagar: 2, h: [14, 17], v: (P, n) => P.nyfiken * .7 + hasTrait(n, 'bokmal') * 50 },
  { id: 'fika', k: 'kafe', t: 'fikar på kaféet', e: '🧁', dagar: 2, h: [10, 16], v: (P, n) => P.social * .6 + (n.stage === 'aldre') * 20 + hasTrait(n, 'matalskare') * 20 },
  { id: 'torg', k: 'torg', t: 'handlar på torget', e: '🧺', dagar: [6], h: [10, 13], v: (P, n) => isAdult(n) ? 45 : 0 },
  { id: 'krog', k: 'restaurang', t: 'äter ute', e: '🍽️', dagar: [5], h: [18, 19], v: (P, n) => isAdult(n) && n.nb && n.nb.ekonomi > 40 ? 20 + P.social * .4 : 0 },
  { id: 'dans', k: 'klubb', t: 'dansar på klubben', e: '🪩', dagar: [6], h: [21, 22], v: (P, n) => isAdult(n) && n.stage !== 'aldre' ? P.social * .6 + hasTrait(n, 'romantisk') * 15 : 0 },
  { id: 'kyrka', k: 'kyrka', t: 'går i kyrkan', e: '⛪', dagar: [0], h: [10, 10], v: (P, n) => n.stage === 'aldre' ? 60 : 12 },
  { id: 'middag', k: 'umgas', t: 'träffar en vän', e: '☕', dagar: [0], h: [14, 17], v: P => P.social * .7 }
];
const RUT_MAX = 3, RUT_DAG = ['sön', 'mån', 'tis', 'ons', 'tor', 'fre', 'lör'], RUT_GANG = 14;   // vanor per person (plus hunden), och så många som går samtidigt
const RUT = { cache: new Map(), ko: [], byt: new Set(), fram: [] };

// ---- vanorna -------------------------------------------------------------------------------------------------
function rutTid(n, V, wd, lo, hi, i) { // timmen en viss dag, efter jobbet eller skolan om de krockar (null = går inte)
  let h = lo + Math.floor(hash(n.id, i * 13 + 5) * (hi - lo + 1));
  if (n.stage === 'aldre' && h < 8) h = 8;
  const C = n.wk && !n.wk.ret && CAREERS[n.wk.c];
  if (nlWorkNow(n, h, wd)) h = C.start + C.hrs;
  if (n.stage === 'tonaring' && wd >= 1 && wd <= 5 && h >= 8 && h < 15) h = 15;
  const at = NL_ACT[V.k].at;
  return h > 22 || (at && !(PLACES[at] && isOpen(PLACES[at], h))) ? null : h;
}
function rutVanor(n) {
  if (!n || !n.pers || stageIdx(n) < 2) return [];
  const key = n.stage + (n.wk ? n.wk.c + (n.wk.ret ? 'p' : '') : ''), c = RUT.cache.get(n);
  if (c && c.key === key) return c.v;
  const val = RUT_VANOR.map((V, i) => [V, i, V.bara ? (V.bara(n) ? 999 : 0) : V.v(n.pers, n)]).filter(x => x[2] > 0 && NL_ACT[x[0].k])
    .map(([V, i, p]) => [V, i, p > 900 ? p : p + hash(n.id, i + 40) * 45]).sort((a, b) => b[2] - a[2]), out = [], tagna = new Set();
  for (const [V, i] of val) {
    if (out.filter(x => x.V.id !== 'hund').length >= RUT_MAX) break;
    let dagar = V.dagar === 'alla' ? [0, 1, 2, 3, 4, 5, 6] : Array.isArray(V.dagar) ? V.dagar : null;
    if (!dagar) { const d0 = Math.floor(hash(n.id, i + 70) * 7); dagar = Array.from({ length: V.dagar }, (_, j) => (d0 + j * 3) % 7); }
    const tider = [];
    for (const [lo, hi] of [V.h, V.h2].filter(Boolean)) for (const wd of dagar) { const h = rutTid(n, V, wd, lo, hi, i); if (h != null && !tagna.has(wd * 24 + h)) { tagna.add(wd * 24 + h); tider.push([wd, h]); } }
    if (tider.length) out.push({ V, tider });
  }
  RUT.cache.set(n, { key, v: out }); return out;
}
const rutNu = (n, h = hourOf(), wd = weekday()) => { h = Math.floor(h); const x = rutVanor(n).find(x => x.tider.some(t => t[0] === wd && t[1] === h)); return x ? x.V : null; };
// "🏋️ tränar på gymmet tis och fre kl 17"
function rutRad(x) {
  const per = {}; for (const [wd, h] of x.tider) (per[wd] = per[wd] || []).push(h);
  const grp = {}; for (const [wd, L] of Object.entries(per)) { const k = L.sort((a, b) => a - b).join(' och '); (grp[k] = grp[k] || []).push(+wd); }
  const dn = L => { const s = L.slice().sort((a, b) => (a + 6) % 7 - (b + 6) % 7), j = s.join(''); return j === '1234560' ? 'varje dag' : j === '12345' ? 'vardagar' : j === '60' ? 'helger' : s.map(d => RUT_DAG[d]).join(', ').replace(/, ([^,]*)$/, ' och $1'); };
  return `${x.V.e} ${x.V.t} ${Object.entries(grp).map(([k, L]) => `${dn(L)} kl ${k}`).join(', ')}`;
}
{ // vanan väger tungt när den infaller, men uteblir ibland
  const _ns = nlScores;
  nlScores = function (n, h, wd) {
    const out = _ns.apply(this, arguments);
    try {
      if (h < 22 && hh().some(s => s.awayKind === 'stad' && s.state === 'away' && s.trip && !s.trip.leaving && s.trip.p === 'hus:' + n.sur && (s.trip.ppl || []).includes(n.id))) return [['hemma', 1]];   // har besök av familjen
      if (out.length === 1 && out[0][0] !== 'hemma') return out;
      const V = rutNu(n, h, wd); if (!V || hash(n.id, dayOf() * 3 + 77) < .12) return out;
      if (V.id !== 'hund' && V.k === 'park' && ['regn', 'storm'].includes(G.weather)) return out;
      if (((NL_ACT[V.k].fx || {}).ekonomi || 0) < 0 && n.nb.ekonomi < 20) return out;
      const o = out.find(x => x[0] === V.k); if (o) o[1] += 90; else out.push([V.k, 100]);
    } catch (e) { tyst(e); }
    return out;
  };
}

// den som följer en vana låter sig inte lockas iväg av en vän
{ const _nf = nlFree; nlFree = function (n) { const V = n.akt && rutNu(n); return !(V && V.k === n.akt.k) && _nf.apply(this, arguments); }; }

// ---- promenaderna: från dörr till dörr -----------------------------------------------------------------------
const rutHem = n => 'hem:' + n.sur;
function rutDest(n, at) {
  if (!at) return null;
  if (at.startsWith('hem:')) return famDest('hus:' + at.slice(4));
  if (!at.startsWith('jobb:')) return famDest(at);
  // jobbet ligger utanför kvarteret: gå till närmaste busshållplats
  const H = famDest('hus:' + n.sur), S = typeof BUS !== 'undefined' && BUS.stops; if (!H || !S || !S.length) return null;
  const st = S.reduce((b, q) => Math.abs(q.x - H.x) < Math.abs(b.x - H.x) ? q : b), row = st.d > 0 ? RY[2] + 4.5 : RY[2] - .5;
  return { x: st.x, y: row, row };
}
function rutVart(n, at, fran) {
  if (at === rutHem(n)) return fran && fran.startsWith('jobb:') ? 'På väg hem från jobbet' : fran === 'skola' ? 'På väg hem från skolan' : 'På väg hem';
  if (at.startsWith('hem:')) return `På väg hem till familjen ${at.slice(4)}`;
  if (at.startsWith('jobb:')) return 'På väg till jobbet';
  if (n.akt && String(n.akt.k).startsWith('butiksjobb')) return 'På väg till jobbet i butiken';
  if (at === 'skola') return 'På väg till skolan';
  const V = rutNu(n); return V && V.id === 'hund' ? 'Är ute och går med hunden' : PLACES[at] ? `På väg till ${PLACES[at].n}` : 'Är ute och går';
}
function rutGa(q) {
  const n = npcById(q.id); if (!n || atHouse(n) || bortrest(n) || !n.akt || n.akt.at !== q.till) return;
  if (TR.peds.some(p => p.n === n.id) || TR.peds.filter(p => p.rut).length >= RUT_GANG) return;
  const a = rutDest(n, q.fran), b = rutDest(n, q.till); if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) < 2) return;
  TR.peds.push({ id: ++TR.nid, x: a.x, y: a.y, k: 0, steps: trRoute(a.x, a.y, a.row, b.x, b.y, b.row), st: 'walk', sp: n.stage === 'aldre' ? .5 : .65, n: n.id, rut: rutVart(n, q.till, q.fran), slut: G.t + 90, born: cityT, fadeOut: 1, dx: 0, dy: 1 });
}
{
  const _nt = nlTick;
  nlTick = function () {
    const fore = new Map(nlAgents().map(n => [n.id, n.akt && n.akt.at])); _nt.apply(this, arguments);
    try {
      RUT.ko = []; RUT.byt = new Set();
      for (const n of nlAgents()) { const f = fore.get(n.id), t = n.akt && n.akt.at; if (f && t && f !== t) { RUT.byt.add(n.id); RUT.ko.push({ id: n.id, fran: f, till: t, t: G.t + rnd(35) }); } }
    } catch (e) { console.warn('rutiner', e); }
  };
  const _mt = minuteTick;
  minuteTick = function () {
    const r = _mt.apply(this, arguments);
    // på hög fart hinner man inte gå hela vägen: efter en och en halv timme är man framme ändå och tonas ut
    for (const p of TR.peds) if (p.rut && p.slut && (G.t > p.slut || G.t < p.slut - 200) && p.st === 'walk') { p.slut = 0; p.k = 0; p.steps = [{ x: p.x + (p.dx || 0) * 1.5, y: p.y + (p.dy || 0) * 1.5 }]; }
    if (RUT.ko.length) try {
      const nu = RUT.ko.filter(q => q.t <= G.t); RUT.ko = RUT.ko.filter(q => q.t > G.t);
      if (!QUIET && !fastForward() && G.weather !== 'storm') nu.filter(q => G.t - q.t < 10).forEach(rutGa);
    } catch (e) { console.warn('rutiner', e); }
    return r;
  };
}

// ---- gatan: riktiga grannar som är ute, och främlingar ---------------------------------------------------------
function rutFram(i) { // en främling, samma person hela spelomgången
  return RUT.fram[i] || (RUT.fram[i] = (() => { const g = hash(i, 21) < .5 ? 'k' : 'm', stage = hash(i, 22) < .2 ? 'aldre' : hash(i, 23) < .35 ? 'ung' : 'vuxen'; return { id: 90001 + i, anon: 1, name: 'Någon från', sur: 'andra sidan stan', g, stage, traits: [], look: randomLook(g, stage) }; })());
}
const rutVem = id => npcById(id) || (id > 90000 ? rutFram(id - 90001) : null);
function rutUte(n) { // är grannen ute på gatan just nu?
  if (n.stage === 'bebis' || atHouse(n) || bortrest(n) || RUT.byt.has(n.id) || TR.peds.some(p => p.rut && p.n === n.id)) return false;
  const h = hourOf();
  if (stageIdx(n) < 2) return !(h < 7 || h >= 20) && !(workday() && h >= 8 && h < 14);
  if (!n.akt) return h >= 7 && h < 22;
  return n.akt.k === 'park' || n.akt.k === 'soka_jobb' || (n.akt.k === 'hemma' && h >= 7 && h < 22 && hash(n.id, Math.floor(G.t / 60)) < .35);
}
pedPool = function () {
  const t = Math.floor(G.t / 30); if (FL.poolT === t && FL.pool) return FL.pool;
  FL.poolT = t;
  // varje granne har sin plats i listan: den som inte är ute byts mot en främling, så att de andra på gatan inte byter skepnad
  const L = (G.npcs || []).map((n, i) => rutUte(n) ? n : rutFram(i)); for (let i = 0; i < 24; i++) L.push(rutFram(60 + i));
  return FL.pool = L;
};
{
  const T = { park: 'Är på promenad', soka_jobb: 'Är ute och söker jobb', hemma: 'Tar en promenad i kvarteret' }, _pw = pedWhat;
  pedWhat = function (n, kind) { if (n.anon) return kind && kind.startsWith('txt:') && kind.length > 4 ? kind.slice(4) : 'Bor i en annan del av stan'; return _pw.apply(this, arguments); };
  RUT.vad = (n, kind) => (kind === 'ped' || !kind) && n.akt && stageIdx(n) >= 2 ? T[n.akt.k] || '' : '';
}

// ---- hemma hos grannen: de som är hemma, och deras gäster ---------------------------------------------------------
{
  const _pf = peopleFor;
  peopleFor = function (p) {
    const L = _pf.apply(this, arguments); if (!p || !String(p).startsWith('hus:') || !L.length) return L;
    const at = 'hem:' + p.slice(4), hemma = L.filter(n => !n.akt || !n.akt.at || n.akt.at === at);
    const gast = G.npcs.filter(n => n.akt && n.akt.at === at && !L.includes(n) && !atHouse(n) && !bortrest(n));
    if (hemma.length) return [...hemma, ...gast];
    const n = L.find(n => n.akt.k !== 'jobba') || L[0]; n.akt = { k: 'hemma', at, t: G.t, w: null };   // någon öppnar alltid: hen var på väg hem
    return [n];
  };
}

// ---- texterna -------------------------------------------------------------------------------------------------
const rutHtml = n => { const L = rutVanor(n); return L.length ? L.map(x => esc(rutRad(x))).join('<br>') : ''; };
{ const _re = nlRowExtra; nlRowExtra = function (n) { const r = rutHtml(n); return (r ? `<div class="nlms">${r}</div>` : '') + _re.apply(this, arguments); }; }
if (typeof sxRelModal === 'function') {
  const _rm = sxRelModal;
  sxRelModal = function (s, o) {
    _rm.apply(this, arguments);
    if (!o || !nlIsNpc(o) || !rutVanor(o).length) return;
    const P = document.querySelector('#mbox .nlp.big + .sub'); if (!P) return;
    P.insertAdjacentHTML('afterend', `<h4>Vanor</h4><p class="sub">${(rel(s, o).k || 0) >= 10 ? rutHtml(o) : `${esc(s.name)} vet inte så mycket om ${esc(o.name)} än. Lär känna varandra för att få veta var man brukar hittas.`}</p>`);
  };
}
