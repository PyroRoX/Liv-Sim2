/* Liv_Sim 2 – grannarna lever egna liv.
   Varje granne har ett jobb och en livsdröm som de långsamt tar sig fram mot. Varje familj i kvarteret
   har en egen historik i släktboken. Grannar kan bli förtjusta i dina vuxna barn, så att släkterna knyts
   ihop över generationerna. Släktingar som bor kvar i kvarteret kommer förbi och hälsar på. */
'use strict';

const NB_ASP = Object.keys(ASPIRATIONS);
const nbName = n => `${n.name} ${n.sur}`;
// släktboken: varje familj (efternamn) har sin egen historik
function fh(sur, e, t) {
  if (!sur) return; const H = hood(), B = (H.fh = H.fh || {}), L = (B[sur] = B[sur] || []);
  L.push({ d: dayOf(), e, t }); if (L.length > 14) L.splice(0, L.length - 14);
}

// ---- jobb och livsdröm ------------------------------------------------------------------------------------
function nbInit(n) {
  const si = stageIdx(n);
  if (si >= 2 && !n.asp) n.asp = pick(NB_ASP);
  if (n.lmT == null) { n.lmT = n.stage === 'vuxen' ? rnd(2) + (chance(.4) ? 1 : 0) : n.stage === 'aldre' ? 1 + rnd(3) : 0; n.lmP = Math.random() * .5; }
  // jobbet delas ut en gång. Den som senare blir arbetslös (npckedja.js) söker själv nytt jobb.
  if (n.wk) n.wkInit = 1;
  if ((n.stage === 'ung' || n.stage === 'vuxen' || n.stage === 'aldre') && !n.wk && !n.wkInit && !n.ftgJobb) {
    n.wkInit = 1;
    const c = pick(Object.keys(CAREERS)); n.wk = { c, lvl: n.stage === 'ung' ? rnd(2) : n.stage === 'vuxen' ? 1 + rnd(3) : 2 + rnd(3) };
    if (n.asp === 'karriar' || n.asp === 'rikedom') n.wk.lvl = Math.min(5, Math.max(n.wk.lvl, n.lmT + 1));
  }
  if (n.stage === 'aldre' && n.wk) n.wk.ret = 1;
}
function nbJob(n) {
  if (n.stage === 'barn' || n.stage === 'bebis') return n.stage === 'barn' ? (ageY(n) < 6 ? 'går på förskolan' : 'går i skolan') : '';
  if (n.stage === 'tonaring') return 'går på högstadiet';
  if (!n.wk) return '';
  const C = CAREERS[n.wk.c]; if (!C) return '';
  return n.wk.ret ? `pensionerad ${C.t[n.wk.lvl].toLowerCase()}` : `${C.e} ${C.t[n.wk.lvl]}`;
}
const NB_THING = ['segelbåt', 'veteranbil', 'sommarstuga vid sjön', 'elbil', 'husvagn', 'motorcykel'];
const NB_EXT = ['glasveranda', 'pool', 'bastu', 'altan med utekök', 'vinterträdgård'];
const NB_SUBJ = ['historia', 'astronomi', 'botanik', 'filosofi', 'kemi', 'språk', 'arkitektur'];
const NB_LINES = {
  karriar: [n => [`${nbName(n)} har blivit befordrad och är numera ${nbJob(n).replace(/^\S+ /, '').toLowerCase()}.`, `Befordran för ${nbName(n)}, som nu jobbar som ${nbJob(n).replace(/^\S+ /, '').toLowerCase()}.`],
    n => [`${nbName(n)} har fått ett eget kontor som ${nbJob(n).replace(/^\S+ /, '').toLowerCase()}.`, `${nbName(n)} klättrar på jobbet och är nu ${nbJob(n).replace(/^\S+ /, '').toLowerCase()}.`],
    n => [`${nbName(n)} har blivit ${nbJob(n).replace(/^\S+ /, '').toLowerCase()} – grannarna gratulerar!`],
    n => [`${nbName(n)} har nått toppen som ${nbJob(n).replace(/^\S+ /, '').toLowerCase()}. En livsdröm har gått i uppfyllelse!`]],
  rikedom: [n => [`${nbName(n)} har börjat spara till något stort.`, `${nbName(n)} har fått löneförhöjning och firade med tårta.`],
    n => [`${nbName(n)} har köpt en ${pick(NB_THING)}.`], n => [`${nbName(n)} har byggt till huset med en ${pick(NB_EXT)}.`],
    n => [`${nbName(n)} har blivit kvarterets rikaste och bjöd hela gatan på jordgubbstårta. En livsdröm har gått i uppfyllelse!`]],
  kunskap: [n => [`${nbName(n)} har börjat plugga ${pick(NB_SUBJ)} på kvällarna.`], n => [`${nbName(n)} vann frågesporten på kaféet med flera poängs marginal.`],
    n => [`${nbName(n)} har tagit examen i ${pick(NB_SUBJ)}.`], n => [`${nbName(n)} har skrivit en bok om ${pick(NB_SUBJ)} och räknas nu som stadens främsta expert. En livsdröm har gått i uppfyllelse!`]],
  social: [n => [`${nbName(n)} har startat en bokcirkel på biblioteket.`], n => [`${nbName(n)} ordnade grillfest för halva kvarteret.`],
    n => [`${nbName(n)} har valts till ordförande i hembygdsföreningen.`], n => [`${nbName(n)} känner numera bokstavligen alla i stan. En livsdröm har gått i uppfyllelse!`]],
  kreativ: [n => [`${nbName(n)} har börjat måla akvareller.`, `${nbName(n)} har börjat skriva låtar.`], n => [`${nbName(n)} ställer ut sina verk på biblioteket.`],
    n => [`${nbName(n)} har sålt en tavla till stadshuset.`], n => [`${nbName(n)} har fått stadens stora kulturpris. En livsdröm har gått i uppfyllelse!`]],
  familj: [n => [`${nbName(n)} har träffat kärleken.`], n => [`${nbName(n)} har gift sig och drömmer om barn.`],
    n => [`Det har blivit barn hos ${nbName(n)}. Drömmen om familj växer.`], n => [`${nbName(n)} har fått barnbarn! Drömmen om en stor familj har gått i uppfyllelse.`]]
};
const NB_TIER_E = { karriar: ['📈', '🏢', '👔', '🏆'], rikedom: ['🐷', '🛥️', '🏡', '💎'], kunskap: ['📚', '🧠', '🎓', '🏅'], social: ['📖', '🌭', '🏛️', '🌟'], kreativ: ['🎨', '🖼️', '🏛️', '🏆'], familj: ['💕', '💒', '🍼', '👵'] };
// familjedrömmen följer det som faktiskt händer
function nbFamTier(n) {
  const p = npcPartner(n), kids = G.npcs.filter(m => (m.parents || []).includes(n.id)), kidIds = kids.map(k => k.id);
  const grand = G.npcs.some(m => (m.parents || []).some(x => kidIds.includes(x))) || G.sims.some(m => (m.parents || []).some(x => kidIds.includes(x)));
  return grand || kids.length >= 3 ? 4 : kids.length ? 3 : p && p[1] === 'gift' ? 2 : p ? 1 : 0;
}
function nbLife() {
  let posted = 0;
  for (const n of [...G.npcs].sort(() => Math.random() - .5)) {
    if (atHouse(n)) continue;
    nbInit(n);
    if (!n.asp || n.lmT >= 4) continue;
    let up = false;
    if (n.asp === 'familj') { const t = nbFamTier(n); if (t > n.lmT) { n.lmT++; up = true; } }
    else if (stageIdx(n) >= 3) {
      const r = .07 + Math.random() * .07 + (hasTrait(n, 'ambitios') ? .04 : 0) - (hasTrait(n, 'lat') ? .03 : 0) - (n.stage === 'aldre' && ['karriar', 'rikedom'].includes(n.asp) ? .05 : 0);
      n.lmP = (n.lmP || 0) + Math.max(.02, r);
      if (n.lmP >= 1) { n.lmP = 0; n.lmT++; up = true; }
    }
    if (n.wk && !n.wk.ret) {
      if (up && n.asp === 'karriar') n.wk.lvl = Math.min(5, Math.max(n.wk.lvl + 1, n.lmT + 1));
      else if (chance(.02) && n.wk.lvl < 4) { n.wk.lvl++; fh(n.sur, '📈', `${n.name} blev befordrad till ${CAREERS[n.wk.c].t[n.wk.lvl].toLowerCase()}.`); }
    }
    if (!up) continue;
    const t = pick(NB_LINES[n.asp][n.lmT - 1](n)), e = NB_TIER_E[n.asp][n.lmT - 1];
    fh(n.sur, e, t.replace(nbName(n), n.name));
    if (posted < 2 && (n.lmT === 4 || n.asp !== 'familj')) { news(e, t); posted++; }
    // vänner i familjen blir glada för grannens skull
    if (n.lmT === 4) for (const s of hh()) if ((G.rels[relKey(s.id, n.id)] || {}).f >= 50) { addMood(s, 'glad_for_granne'); }
  }
}
Object.assign(MOODLETS, {
  glad_for_granne: { n: 'Glad för en väns skull', v: 8, emo: 'glad', dur: 600 },
  slakt_besok: { n: 'Besök av släkten', v: 12, emo: 'glad', dur: 600 },
  beundrad: { n: 'Någon är förtjust i mig', v: 10, emo: 'flortig', dur: 720 }
});

// ---- släktboken fylls i av det som händer i kvarteret --------------------------------------------------------
function nbSnap() {
  const ids = new Map(); for (const n of G.npcs) ids.set(n.id, { stage: n.stage, sur: n.sur, name: n.name, par: n.parents || [] });
  const pairs = new Map(); for (const [k, r] of Object.entries(G.rels)) if (r.st === 'partner' || r.st === 'gift') { const [a, b] = k.split('|').map(Number); if (ids.has(a) && ids.has(b)) pairs.set(k, r.st); }
  return { ids, pairs };
}
function nbDiff(B) {
  const now = new Map(G.npcs.map(n => [n.id, n])), arrived = {};
  for (const n of G.npcs) {
    const b = B.ids.get(n.id);
    if (!b) {
      if ((n.parents || []).some(p => B.ids.has(p) || now.has(p))) fh(n.sur, '🍼', `${n.name} föddes.`);
      else (arrived[n.sur] = arrived[n.sur] || []).push(n.name);
      continue;
    }
    if (b.stage !== n.stage) {
      const T = { barn: ['👣', 'började på förskolan'], tonaring: ['🎒', 'började högstadiet'], ung: ['🎓', 'tog studenten'], vuxen: ['🎂', 'fyllde 30'], aldre: ['🌅', 'gick i pension'] }[n.stage];
      if (T) fh(n.sur, T[0], `${n.name} ${T[1]}.`);
      if (n.stage === 'aldre' && n.wk) n.wk.ret = 1;
    }
  }
  for (const [sur, names] of Object.entries(arrived)) fh(sur, '📦', `${names.join(', ')} flyttade in i kvarteret.`);
  for (const [id, b] of B.ids) if (!now.has(id)) {
    const s = simById(id);
    if (s && s.role === 'hh') fh(b.sur, '🏠', `${b.name} flyttade ihop med familjen ${G.name}.`);
    else if (b.stage === 'aldre') fh(b.sur, '🕊️', `${b.name} somnade in.`);
    else fh(b.sur, '🚚', `${b.name} flyttade från kvarteret.`);
  }
  for (const [k, r] of Object.entries(G.rels)) {
    if (r.st !== 'partner' && r.st !== 'gift') continue;
    const [a, b] = k.split('|').map(Number), A0 = now.get(a), B0 = now.get(b); if (!A0 || !B0) continue;
    const was = B.pairs.get(k); if (was === r.st) continue;
    const t = r.st === 'gift' ? ['💒', `${A0.name} och ${B0.name} gifte sig.`] : ['💕', `${A0.name} och ${B0.name} blev ett par.`];
    fh(A0.sur, ...t); if (B0.sur !== A0.sur) fh(B0.sur, ...t);
  }
}

// ---- släktband mellan din familj och grannarna ---------------------------------------------------------------
function npcKin(n) {
  const g = n.g === 'k';
  for (const m of hh()) {
    if ((m.parents || []).includes(n.id)) return `${m.name}s ${g ? 'mamma' : 'pappa'}`;
    if ((n.parents || []).includes(m.id)) return `${m.name}s ${g ? 'dotter' : 'son'}`;
    if ((m.parents || []).some(p => (n.parents || []).includes(p))) return `${m.name}s ${g ? 'syster' : 'bror'}`;
    if ((n.parents || []).some(p => { const q = simById(p) || npcById(p); return q && (q.parents || []).includes(m.id); })) return `${m.name}s barnbarn`;
  }
  for (const m of hh()) for (const pid of partnersOf(m)) { const sp = simById(pid); if (sp && sp.role === 'hh' && (sp.parents || []).includes(n.id)) return `${m.name}s ${g ? 'svärmor' : 'svärfar'}`; }
  return null;
}
// släktingar hälsar på ibland
function nbKinVisit() {
  if (G.arrivals.length > 2 || hood().party) return;
  const kin = G.npcs.filter(n => visible(n) && !atHouse(n) && stageIdx(n) >= 2 && npcKin(n));
  if (!kin.length || !chance(.22)) return;
  const n = pick(kin), at = dayOf() * 1440 + (11 + rnd(8)) * 60 + rnd(50);
  if (at <= G.t) return;
  G.arrivals.push({ id: n.id, at, kin: 1 });
}

// ---- en granne blir förtjust i någon i familjen ---------------------------------------------------------------
function nbRomance() {
  const H = hood(), A0 = (H.adm = H.adm || {});
  for (const s of hh()) {
    if (!['ung', 'vuxen'].includes(s.stage) || partnersOf(s).length || (A0[s.id] != null && dayOf() - A0[s.id] < 4)) continue;
    const c = G.npcs.filter(n => ['ung', 'vuxen'].includes(n.stage) && !atHouse(n) && !npcPartner(n) && Math.abs(stageIdx(n) - stageIdx(s)) <= 1 && romOk(s, n) && !relatedBlood(s, n) && !(G.rels[relKey(s.id, n.id)] || {}).no);
    // den som redan är förtjust kommer gärna förbi igen
    const adm = G.npcs.filter(n => !atHouse(n) && !npcPartner(n) && isAdult(n) && romOk(s, n) && !G.arrivals.some(x => x.id === n.id) && ((G.rels[relKey(s.id, n.id)] || {}).r || 0) >= 25 && !(G.rels[relKey(s.id, n.id)] || {}).no);
    if (adm.length && chance(.35)) { const n = pick(adm), r = rel(s, n); r.r = clamp(r.r + 3, 0, 100); G.arrivals.push({ id: n.id, at: dayOf() * 1440 + (15 + rnd(4)) * 60 + rnd(50) }); continue; }
    if (!c.length || !chance(.3)) continue;
    c.sort((a, b) => ((G.rels[relKey(s.id, b.id)] || {}).f || 0) - ((G.rels[relKey(s.id, a.id)] || {}).f || 0));
    const n = pick(c.slice(0, 3)); A0[s.id] = dayOf();
    if (typeof evFire === 'function') evFire('beundrare', s, { nid: n.id });
  }
}
Object.assign(EVENTS, {
  beundrare: {
    t: 'Någon är förtjust!', who: () => false,
    text: (s, x) => { const n = npcById(x.nid); if (!n) return 'Det var bara skvaller.'; const f = (G.rels[relKey(s.id, n.id)] || {}).met;
      const fam = G.npcs.filter(m => m.sur === n.sur && m !== n && visible(m)).length ? ` från familjen ${n.sur}` : '';
      return `${n.name}${fam} ${f ? `har börjat hälsa extra glatt när ${s.name} går förbi` : `har sett ${s.name} på gatan och frågat grannarna vem ${s.name} är`}. Det viskas i kvarteret att ${n.name} är förtjust i ${s.name}!`; },
    opts: [
      { n: 'Bjud hem på en dejt', ok: (s, x) => { const n = npcById(x.nid); return !!n && !atHouse(n); }, w: s => 2 + T(s, 'romantisk', 'social') * 2 + (s.asp === 'familj' ? 3 : 0),
        fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; const r = rel(s, n); r.met = 1; r.f = Math.max(r.f, 25); r.r = Math.max(r.r || 0, 32); addMood(s, 'beundrad');
          G.arrivals.push({ id: n.id, at: G.t + 45, inv: 1 }); return `${n.name} blev jätteglad och kommer över om en stund. Fjärilar i magen!`; } },
      { n: 'Ringa och prata lite', w: () => 2, fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; const r = rel(s, n); r.met = 1; r.f = clamp(r.f + 10, -100, 100); r.r = clamp((r.r || 0) + 12, 0, 100); addMood(s, 'beundrad'); return `${s.name} och ${n.name} pratade i telefon i över en timme.`; } },
      { n: 'Inte intresserad', w: s => .6 + T(s, 'enstoring') * 3, fn: (s, x) => { const n = npcById(x.nid); if (n) { const r = rel(s, n); r.no = 1; } return 'Det får bli vänskap. Kanske finns kärleken någon annanstans.'; } }
    ]
  }
});

// ---- dagens rytm ------------------------------------------------------------------------------------------------
{
  const _hd = hoodDay;
  hoodDay = function () {
    const B = nbSnap(); _hd.apply(this, arguments);
    try { nbDiff(B); nbLife(); nbRomance(); nbKinVisit(); } catch (e) { console.warn(e); }
  };
}
// när släkten ringer på blir familjen extra glad
{
  const _hm = minuteTick;
  minuteTick = function () {
    _hm.apply(this, arguments);
    for (const g of G.sims) if (g.role === 'guest' && !g.kinSeen && g.door === 'in' && npcKin(g)) { g.kinSeen = 1; for (const s of hh().filter(present)) addMood(s, 'slakt_besok'); if (!QUIET) toast(`${g.name} (${npcKin(g)}) har kommit på besök!`, '👵', g); }
  };
}
// ett barn från familjen som gifter sig med en granne knyter ihop släkterna
{
  const _em = emit;
  emit = function (s, ev, data = {}) {
    _em.apply(this, arguments);
    if (ev === 'social' && data.id === 'gifta' && s && s.role === 'hh') { const n = npcById(data.t) || simById(data.t); if (n && n.role !== 'hh' && n.sur) fh(n.sur, '💒', `${n.name} gifte sig med ${s.name} ${s.sur || G.name}.`); }
  };
}

// ---- i grannskapsfönstret -----------------------------------------------------------------------------------------
function npcInfo(n, r) {
  const j = nbJob(n), A1 = n.asp && ASPIRATIONS[n.asp], k = npcKin(n);
  return `${j ? ' · ' + esc(j) : ''}${r && r.met && A1 ? ` · drömmer om ${A1.e} ${A1.n.toLowerCase()} ${'●'.repeat(n.lmT || 0)}${'○'.repeat(4 - (n.lmT || 0))}` : ''}${k ? ` · <b class="kin">❤️ ${esc(k)}</b>` : ''}`;
}
function famTabHtml(s) {
  const H = hood(), fams = {};
  for (const n of G.npcs) (fams[n.sur] = fams[n.sur] || []).push(n);
  const relOf = n => (G.rels[relKey(s.id, n.id)] || {});
  const list = Object.entries(fams).map(([sur, ms]) => [sur, ms, ms.some(npcKin), ms.reduce((a, n) => a + (relOf(n).f || 0), 0)]).sort((a, b) => (b[2] - a[2]) * 1000 + (b[3] - a[3]));
  const kinAll = G.npcs.filter(npcKin);
  return `<p class="sub">${list.length} familjer bor i kvarteret.${kinAll.length ? ` Släkt i kvarteret: ${kinAll.map(n => `${esc(n.name)} (${esc(npcKin(n))})`).join(', ')}.` : ''}</p>
  <div class="fams">${list.map(([sur, ms, kin]) => {
    const hist = ((H.fh && H.fh[sur]) || []).slice(-4).reverse();
    return `<div class="fam ${kin ? 'kin' : ''}"><h4>🏠 Familjen ${esc(sur)}${kin ? ' <small>❤️ släkt</small>' : ''}</h4>
      <div class="fmem">${ms.sort((a, b) => stageIdx(b) - stageIdx(a)).map(n => { const r = relOf(n), A1 = n.asp && ASPIRATIONS[n.asp];
        return `<span class="fm ${r.met ? '' : 'unk'}"><span class="rp" data-pid="${n.id}"></span><b>${esc(n.name)}</b><small>${STAGES[n.stage].n}${nbJob(n) ? ' · ' + esc(nbJob(n)) : ''}</small>${r.met && A1 ? `<small>${A1.e} ${'●'.repeat(n.lmT || 0)}${'○'.repeat(4 - (n.lmT || 0))}</small>` : ''}${npcKin(n) ? `<small class="kin">❤️ ${esc(npcKin(n))}</small>` : ''}</span>`; }).join('')}</div>
      ${hist.length ? `<ul class="fhist">${hist.map(h => `<li><span>${h.e}</span> ${esc(h.t)} <small>dag ${h.d + 1}</small></li>`).join('')}</ul>` : '<p class="sub">Inget har hänt här än.</p>'}</div>`; }).join('')}</div>`;
}
// gamla sparfiler: ge alla grannar jobb och drömmar direkt
{
  const _hm2 = hoodModal;
  hoodModal = function () { for (const n of G.npcs) nbInit(n); return _hm2.apply(this, arguments); };
}
