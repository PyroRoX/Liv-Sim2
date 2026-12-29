/* Liv_Sim 2 – NPC-liv steg 6: spelarens rykte och konsekvenser.
   Det familjen gör (hjälper, ljuger, sviker, ger presenter, är snäll eller elak) blir minnen hos grannarna och
   rykten i kvarteret. Varje granne får sin egen bild av varje familjemedlem utifrån sina minnen och de rykten
   hen tror på, så ryktet kan skilja sig mellan personer och mellan familjer. Bilden får konsekvenser: samtal
   går lättare eller svårare, grannar tackar för hjälpen, och de som blivit illa behandlade tackar nej till besök.
   Familjer håller ihop: är man elak mot någon minns resten av familjen det också. */
'use strict';

// ---- nya minnen och rykten -----------------------------------------------------------------------------------
Object.assign(NL_MK, { hjalp: { e: '🤝', v: 1, s: 45 }, gava: { e: '🎁', v: 1, s: 35 }, svek: { e: '🐍', v: -1, s: 70 } });
Object.assign(NL_RY, {
  hjalp: { v: 1, saft: 25, p: .5, t: ['{a} hjälpte {b}', '{a} ställer alltid upp för grannarna', '{a} är kvarterets bästa granne'] },
  gava: { v: 1, saft: 20, p: .4, t: ['{a} gav {b} en present', '{a} är väldigt generös', '{a} köper presenter till alla'] },
  svek: { v: -1, saft: 65, p: 1, t: ['{a} skvallrade om {b} bakom ryggen', '{a} pratar skit om sina vänner', '{a} kan man inte lita på – hen sviker alla'] }
});
Object.assign(NL_RY_FROM, { hjalp: 'om', gava: 'om' });
// vilken sorts rykte ett minne bidrar till
const NL_TAG = { spel_bra: 'snall', spel_elak: 'elak', gral: 'elak', ljog: 'logn', obetalt: 'skuld', hjalp: 'hjalp', trost: 'hjalp', stod: 'hjalp', gava: 'gava', svek: 'svek', skvlogn: 'logn' };
const NL_RY_TAG = { obetalt: 'skuld', ljog: 'logn', spel_elak: 'elak', spel_bra: 'snall', flort: 'svek', hjalp: 'hjalp', gava: 'gava', svek: 'svek', trost: 'hjalp', pahitt: 'elak', gral: 'elak', sparken: null };
const NL_TAGS = { hjalp: ['🤝', 'Hjälpsam', 1], gava: ['🎁', 'Generös', 1], snall: ['😊', 'Snäll', 1], elak: ['😠', 'Elak', -1], logn: ['🤥', 'Lögnare', -1], svek: ['🐍', 'Svikare', -1], skuld: ['💸', 'Betalar inte sina skulder', -1] };
{
  const _rm = nlRemember;
  nlRemember = function (holder, om, k) {
    const m = _rm.apply(this, arguments);
    if (m && !m.tag && NL_TAG[k]) m.tag = NL_TAG[k];
    return m;
  };
}
// den som tror på ett rykte får ett minne med samma sorts rykte
{
  const _rh = nlRyHear;
  nlRyHear = function (R, sp, li) {
    const res = _rh.apply(this, arguments);
    if (res === 'tror' && li && li.nm) { const m = li.nm.find(x => x.k === 'rykte' && x.om === R.a && x.t === G.t); if (m && NL_RY_TAG[R.k]) m.tag = NL_RY_TAG[R.k]; }
    return res;
  };
}

// ---- grannens bild av en person ---------------------------------------------------------------------------------
// poäng per sorts rykte, utifrån grannens minnen om personen
function nlRepOf(npc, s) {
  const out = {}; if (!npc || !npc.nm) return out;
  for (const m of npc.nm) if (m.om === s.id && NL_TAGS[m.tag]) out[m.tag] = (out[m.tag] || 0) + m.s;
  return out;
}
// den starkaste bilden (eller null om ingen sticker ut)
function nlRepTop(sc, min = 25) {
  let best = null, bv = min;
  for (const k in sc) if (sc[k] > bv) { bv = sc[k]; best = k; }
  return best;
}
const nlRepBad = (npc, s) => { const sc = nlRepOf(npc, s); return (sc.elak || 0) + (sc.svek || 0) * 1.3 + (sc.logn || 0) + (sc.skuld || 0) * .8 - (sc.hjalp || 0) - (sc.gava || 0) * .8 - (sc.snall || 0) * .6; };
// grupper: varje familj i kvarteret, och åldersgrupper
function nlGroups() {
  const fam = {}, age = { 'Ungdomar': [], 'Vuxna': [], 'Äldre': [] };
  for (const n of G.npcs) {
    if (stageIdx(n) < 2 || atHouse(n)) continue;
    (fam['Familjen ' + n.sur] = fam['Familjen ' + n.sur] || []).push(n);
    age[n.stage === 'tonaring' || n.stage === 'ung' ? 'Ungdomar' : n.stage === 'aldre' ? 'Äldre' : 'Vuxna'].push(n);
  }
  return { fam, age };
}
function nlGroupRep(members, s) {
  const sc = {}; let f = 0, kn = 0;
  for (const n of members) { const r = G.rels[relKey(n.id, s.id)]; if (r && (r.k > 0 || r.met)) { f += r.f; kn++; } const x = nlRepOf(n, s); for (const k in x) sc[k] = (sc[k] || 0) + x[k]; }
  return { sc, f: kn ? f / kn : 0, kn, n: members.length, top: nlRepTop(sc, 30) };
}
const nlTagChip = (k, extra = '') => k ? `<span class="nlm ${NL_TAGS[k][2] < 0 ? 'neg' : 'pos'}">${NL_TAGS[k][0]} ${NL_TAGS[k][1]}${extra}</span>` : '';

// ---- spelarens handlingar -------------------------------------------------------------------------------------
const NL_ACTS = [
  { id: 'ljuga', n: 'Ljuga ihop en historia', e: '🤥', g: 'Drama', f: 3, soc: 8, fun: 4, risk: .25, noAuto: 1, req: (r, a, b) => r.met && a.role === 'hh' && b.role !== 'hh',
    p: (a, b, r) => .7 - (b.pers ? b.pers.nyfiken / 400 : .12) + (a.skills ? (a.skills.charm || 0) / 40 : 0),
    fx: (a, b, r, ok) => {
      if (ok) { (r.lies = r.lies || []).push({ by: a.id, t: G.t }); sxToast(`${b.name} gick på det. Förhoppningsvis kommer det aldrig fram…`, '🤥', a, b); }
      else { r.f = clamp(r.f - 10, -100, 100); nlRemember(b, a, 'ljog', `${a.name} ljög mig rakt upp i ansiktet`, 1.2); sxToast(`${b.name} genomskådade lögnen direkt. 😬`, '🤥', a, b); }
    } },
  { id: 'ge_present', n: 'Ge en present (150 kr)', e: '🎁', g: 'Vänlig', f: 7, soc: 10, risk: .05, noAuto: 1, req: (r, a, b) => r.met && a.role === 'hh' && b.role !== 'hh' && G.money >= 150,
    fx: (a, b, r, ok) => {
      spend(150, false);
      if (ok) { nlRemember(b, a, 'gava', `${a.name} gav mig en present`, 1); sxMood(b, 'sx_beromd'); sxToast(`${b.name} blev jätteglad för presenten! 🎁`, '🎁', a, b); }
      else sxToast(`${b.name} tackade artigt men verkade inte gilla presenten.`, '🎁', a, b);
    } }
];
SOCIAL.splice(Math.max(0, SOCIAL.findIndex(x => x.id === 'brak')), 0, ...NL_ACTS);
// skvaller om en vän bakom hens rygg är ett svek
{
  const D = SOCIAL.find(x => x.id === 'skvallra');
  if (D && D.fx) {
    const _fx = D.fx;
    D.fx = function (a, b, r, ok) {
      const X = sxP(a._sxArg);
      _fx.apply(this, arguments);
      if (!ok || !X || X === b || a.role !== 'hh' || !nlIsNpc(b)) return;
      const rx = G.rels[relKey(a.id, X.id)];
      if (rx && (rx.f >= 30 || rx.st)) nlRyStart('svek', a, X, b, true); // det är en vän som pratas om
    };
  }
}
// familjen gör något mot en granne: resten av grannens familj minns det också
{
  const _af = sxAfter;
  sxAfter = function (a, b, D, r, ok, f0) {
    _af.apply(this, arguments);
    try {
      const npc = nlIsNpc(b) && a.role === 'hh' ? b : null; if (!npc || !D) return;
      // snälla saker som är stöd räknas som hjälp
      const m = npc.nm && npc.nm.find(x => x.k === 'spel_bra' && x.om === a.id && x.t === G.t);
      if (m && (D.g === 'Stöd' || D.id === 'laxhjalp' || D.id === 'skola_tips' || D.id === 'karriarrad')) m.tag = 'hjalp';
      if (D.mean) for (const x of G.npcs) if (x !== npc && nlSameHome(x, npc) && stageIdx(x) >= 2) nlRemember(x, a, 'spel_elak', `${a.name} var elak mot ${npc.name}`, .5);
    } catch (e) { console.warn(e); }
  };
}
// grannuppdrag är hjälp – och hela familjen som fick hjälp minns det
if (typeof gqFinish === 'function') {
  const _gq = gqFinish;
  gqFinish = function (s, q) {
    const n = typeof gqAsker === 'function' ? gqAsker(q) : null, D = typeof GQ !== 'undefined' ? GQ[q.k] : null;
    _gq.apply(this, arguments);
    try {
      if (!s || !q) return; const txt = D ? D.n.toLowerCase() : 'en sak';
      for (const x of G.npcs) if (x.sur === q.sur && stageIdx(x) >= 2 && !atHouse(x)) nlRemember(x, s, 'hjalp', `${s.name} hjälpte oss: ${txt}`, x === n ? 1.2 : .6);
    } catch (e) { console.warn(e); }
  };
}

// ---- konsekvenser ---------------------------------------------------------------------------------------------
// samtal: grannens bild av en påverkar hur det går
{
  const _ch = sxChance;
  sxChance = function (a, b, D, r) {
    let p = _ch.apply(this, arguments);
    try {
      const npc = nlIsNpc(b) && a.role === 'hh' ? b : null; if (!npc || !D || typeof p !== 'number') return p;
      const sc = nlRepOf(npc, a), k = x => Math.min(1, (sc[x] || 0) / 80);
      let d = (k('hjalp') + k('gava')) * .08 + k('snall') * .04 - k('elak') * .1;
      if (['Be om', 'Romantisk'].includes(D.g) || D.id === 'hemlighet' || D.id === 'bastis') d -= k('logn') * .18 + k('svek') * .22 + k('skuld') * .15;
      if (D.id === 'ljuga') d -= k('logn') * .3; // den som redan ljugit blir inte trodd
      p = clamp(p + d, .03, .97);
    } catch (e) { console.warn(e); }
    return p;
  };
}
// grannar som blivit illa behandlade tackar nej till att komma på besök
{
  const _inv = inviteNpc;
  inviteNpc = function (n, delay = 30) {
    _inv.apply(this, arguments);
    const s = selSim(); if (!n || !s || nlRepBad(n, s) < 45) return;
    const A = G.arrivals[G.arrivals.length - 1]; if (A && A.id === n.id) { A.nlNo = A.at; A.at = 1e12; A.nlWho = s.id; }
  };
}
// varje dag: lögner kan komma fram, obetalda skulder minns, och de som fått hjälp ger tillbaka
function nlRepDay() {
  for (const k in G.rels) {
    const r = G.rels[k];
    if (r.lies && r.lies.length) {
      for (const L of r.lies.slice()) {
        const ids = k.split('|').map(Number), liar = sxP(L.by), vic = sxP(ids.find(x => x !== L.by));
        if (!liar || !vic) { r.lies.splice(r.lies.indexOf(L), 1); continue; }
        if (chance(.1 + (vic.pers ? vic.pers.nyfiken / 600 : 0))) {
          r.lies.splice(r.lies.indexOf(L), 1); r.f = clamp(r.f - 12, -100, 100);
          nlRemember(vic, liar, 'ljog', `${liar.name} ljög för mig`, 1.3);
          if (liar.role === 'hh') toast(`${vic.name} har kommit på att ${liar.name} ljög. 😬`, '🤥', liar);
        } else if (G.t - L.t > 12 * 1440) r.lies.splice(r.lies.indexOf(L), 1);
      }
      if (!r.lies.length) delete r.lies;
    }
    // familjen är skyldig en granne pengar sedan länge
    if (r.debt && G.t - r.debt.t > 5 * 1440) {
      const ids = k.split('|').map(Number), dbt = sxP(r.debt.who), lender = sxP(ids.find(x => x !== r.debt.who));
      if (dbt && lender && dbt.role === 'hh' && nlIsNpc(lender)) nlRemember(lender, dbt, 'obetalt', `${dbt.name} lånade pengar och har inte betalat tillbaka`, .6);
    }
  }
  // svek: den som det skvallrades om får höra det av sina vänner
  for (const R of nlRys()) {
    if (R.k !== 'svek' || R.upptackt) continue; const X = nlP2(R.b), a = nlP2(R.a); if (!X || !a || !nlIsNpc(X)) continue;
    const fr = Object.entries(R.hord).filter(([id, h]) => h.tror && +id !== X.id && (G.rels[relKey(+id, X.id)] || {}).f >= 25);
    if (fr.length && chance(.3 + fr.length * .1)) {
      R.upptackt = 1; const r = rel(a, X); r.f = clamp(r.f - 20, -100, 100);
      nlRemember(X, a, 'svek', `${a.name} skvallrade om mig bakom min rygg`, 1);
      if (a.role === 'hh') toast(`${X.name} har fått höra att ${a.name} skvallrat om hen. 😠`, '🐍', a);
      else nlCheck(a, X, r, 'efter ett svek');
    }
  }
  // tacksamhet: grannar med en riktigt god bild av någon i familjen ger något tillbaka
  for (const n of nlAgents()) for (const s of hh()) {
    if (stageIdx(s) < 2) continue; const sc = nlRepOf(n, s), good = (sc.hjalp || 0) + (sc.gava || 0) * .8;
    if (good < 50 || !chance(.12)) continue;
    const K = nlKs(n); if (K.tack && G.t - K.tack < 4 * 1440) continue; K.tack = G.t;
    const r = rel(n, s); r.f = clamp(r.f + 3, -100, 100);
    const opt = pick([['🧁', `${n.name} kom förbi med hembakade bullar som tack för allt ${s.name} gjort.`], ['🌷', `${n.name} lämnade en bukett blommor till ${s.name} som tack.`], ['💌', `${n.name} skickade ett tackkort till ${s.name}.`], ['💰', `${n.name} stack till ${s.name} 100 kr: "Du har hjälpt oss så mycket."`]]);
    if (opt[0] === '💰') earn(100);
    if (s.needs) needAdd(s, 'socialt', 8); if (typeof addMood === 'function' && s.moodlets) addMood(s, 'sx_beromd');
    toast(opt[1], opt[0], s);
  }
}
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    try {
      const m = Math.floor(G.t);
      if (m % 1440 === 420) nlRepDay();
      // inbjudningar som tackas nej till
      if (G.arrivals) for (const A of G.arrivals.slice()) if (A.nlNo && G.t >= A.nlNo - 10) {
        G.arrivals.splice(G.arrivals.indexOf(A), 1); const n = npcById(A.id), s = sxP(A.nlWho);
        if (n) toast(`${n.name} hörde av sig och tackade nej. ${s ? `Hen har inte glömt hur ${s.name} betett sig.` : ''}`, '🙅', s || undefined);
      }
    } catch (e) { console.warn(e); }
  };
}

// ---- visa -------------------------------------------------------------------------------------------------------
function nlRepHtml() {
  const G2 = nlGroups(), ppl = hh().filter(s => stageIdx(s) >= 2);
  if (!ppl.length) return '';
  return `<h4>⭐ Vad kvarteret tycker om familjen</h4>${ppl.map(s => {
    const all = nlGroupRep([].concat(...Object.values(G2.fam)), s);
    const row = (name, g) => { const R = nlGroupRep(g, s); if (!R.kn) return ''; const mood = R.f > 30 ? '😊' : R.f > 5 ? '🙂' : R.f < -15 ? '😠' : '😐'; return `<span class="nlm" title="${R.kn} av ${R.n} känner ${s.name} · snitt gillar ${Math.round(R.f)}">${mood} ${esc(name)}${R.top ? ': ' + NL_TAGS[R.top][0] + ' ' + NL_TAGS[R.top][1] : ''}</span>`; };
    const tags = Object.keys(NL_TAGS).filter(k => (all.sc[k] || 0) >= 20).sort((x, y) => all.sc[y] - all.sc[x]).map(k => nlTagChip(k, ` <small>${Math.round(all.sc[k])}</small>`)).join('');
    return `<div class="nlrep"><b>${esc(s.name)}</b> ${tags || '<small>Inget särskilt rykte än.</small>'}<div class="nlms">${Object.entries(G2.fam).map(([k, g]) => row(k, g)).join('')}</div><div class="nlms">${Object.entries(G2.age).map(([k, g]) => row(k, g)).join('')}</div></div>`;
  }).join('')}`;
}
{
  const _th = nlTabHtml;
  nlTabHtml = function () {
    const html = _th.apply(this, arguments), sec = nlRepHtml(), i = html.indexOf('<div class="nlrows">');
    return i < 0 ? sec + html : html.slice(0, i) + sec + html.slice(i);
  };
}
if (typeof sxRelModal === 'function') {
  const _rm = sxRelModal;
  sxRelModal = function (s, o) {
    _rm.apply(this, arguments);
    if (!o || !s || !nlIsNpc(o) || s.role !== 'hh') return;
    const sc = nlRepOf(o, s), tags = Object.keys(NL_TAGS).filter(k => (sc[k] || 0) >= 15).sort((x, y) => sc[y] - sc[x]);
    const h = [...document.querySelectorAll('#mbox h4')].find(x => /minns om/.test(x.textContent)); if (!h) return;
    h.insertAdjacentHTML('beforebegin', `<h4>⭐ ${esc(o.name)}s bild av ${esc(s.name)}</h4><div class="nlms">${tags.length ? tags.map(k => nlTagChip(k)).join('') : '<small>Ingen särskild bild än.</small>'}</div>`);
  };
}
// det samlade ryktet (det som står på relationskortet) bygger på grannarnas bild när en sådan finns
if (typeof sxRep === 'function') {
  const _rp = sxRep;
  sxRep = function (s) {
    if (s && s.role === 'hh') {
      const sc = {}; for (const n of G.npcs) { const x = nlRepOf(n, s); for (const k in x) sc[k] = (sc[k] || 0) + x[k]; }
      const top = nlRepTop(sc, 60); if (top) return { k: 'nl_' + top, n: NL_TAGS[top][1], e: NL_TAGS[top][0] };
    }
    return _rp.apply(this, arguments);
  };
}
