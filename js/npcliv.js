/* Liv_Sim 2 – NPC-liv: grannarna lever egna liv.
   Steg 1: personlighet (fem drag 0–100), behov (ekonomi, socialt, humör) och en vardag där varje granne
   varje speltimme väljer vad hen gör utifrån behov, drag och lite slump.
   Steg 2: relationer mellan alla (även granne–granne): "gillar" (r.f, -100–100) och "känner" (r.k, 0–100).
   Lika personligheter dras till varandra, olika skaver. Trösklar ger händelser, och värden glider mot noll
   om man inte träffas. Allt sparas i G (localStorage) som resten av spelet. */
'use strict';

// ---- personlighet -----------------------------------------------------------------------------------------
const NL_DRAG = [['social', 'Social', '🗣️'], ['arlig', 'Ärlig', '🤝'], ['ambitios', 'Ambitiös', '🚀'], ['temperament', 'Temperament', '🌋'], ['nyfiken', 'Nyfiken', '🔍']];
const NL_TRAIT = { // hur egenskaperna (traits) påverkar dragen
  social: { social: 30, skamtare: 10, enstoring: -30, glad: 8 },
  arlig: { prydlig: 12, glad: 8, slarvig: -12, skamtare: -4 },
  ambitios: { ambitios: 32, genialisk: 10, lat: -28, prydlig: 6 },
  temperament: { glad: -18, klantig: 6, ambitios: 8, enstoring: 6, lat: -6 },
  nyfiken: { bokmal: 20, genialisk: 20, kreativ: 15, lat: -10, aktiv: 6 }
};
function nlInit(n) {
  if (!n) return n;
  if (!n.asp && typeof nbInit === 'function' && G.npcs.includes(n) && !atHouse(n)) nbInit(n); // jobb och livsdröm från grannar.js
  if (!n.pers) {
    n.pers = {};
    for (const [k] of NL_DRAG) {
      let v = 50 + (Math.random() + Math.random() - 1) * 48;
      for (const t of n.traits || []) v += (NL_TRAIT[k][t] || 0);
      n.pers[k] = Math.round(clamp(v, 0, 100));
    }
  }
  if (n.nlIn == null) n.nlIn = G.t; // när grannen dök upp i kvarteret
  if (!n.nb) n.nb = { ekonomi: 45 + rnd(30), socialt: 45 + rnd(35), humor: 50 + rnd(25) };
  return n;
}
const nlP = (n, k) => (nlInit(n).pers[k]);
// hur lika två personer är: 1 = identiska, 0 = helt olika
function nlCompat(a, b) {
  nlInit(a); nlInit(b); let d = 0;
  for (const [k] of NL_DRAG) d += Math.abs(a.pers[k] - b.pers[k]);
  let c = 1 - d / (NL_DRAG.length * 100);
  // två heta temperament skaver extra, två ärliga trivs
  if (a.pers.temperament > 65 && b.pers.temperament > 65) c -= .08;
  if (a.pers.arlig > 65 && b.pers.arlig > 65) c += .04;
  return clamp(c, 0, 1);
}
// en fast "kemi" per par (0–1) så att inte alla som är lika blir kära
function nlChem(a, b) { const x = Math.min(a.id, b.id), y = Math.max(a.id, b.id); let h = Math.imul(x * 73856093 ^ y * 19349663, 2654435761) >>> 0; h ^= h >>> 15; return (h % 1000) / 1000; }

// ---- världen ---------------------------------------------------------------------------------------------
function nl() {
  if (!G.nl) {
    G.nl = { log: [], tick: -1 };
    // äldre relationer (från innan "känner" fanns) får ett startvärde
    for (const k in G.rels) { const r = G.rels[k]; if (r.k == null && (r.met || r.st)) { r.k = r.st === 'gift' || r.st === 'familj' ? 80 : Math.min(70, 15 + Math.abs(r.f) * .5); r.lm = G.t; } }
  }
  return G.nl;
}
function nlLog(e, txt, ids, k) { const L = nl().log; L.unshift({ t: G.t, e, txt, ids, k }); if (L.length > 200) L.length = 200; }
const nlName = n => `${n.name} ${n.sur}`;
const nlAgents = () => G.npcs.filter(n => stageIdx(n) >= 2 && !atHouse(n));
const nlIsNpc = x => x && G.npcs.includes(x);
const nlHome = n => 'hem:' + n.sur;
// samma hushåll (efternamn och familj): syskon, föräldrar och barn blir inte "vänner" eller kära i varandra
const nlSameHome = (a, b) => a.sur === b.sur && (!a.family || a.family === b.family);

// ---- vardagen: handlingar -----------------------------------------------------------------------------------
// at: var personen är (en plats i stan, hem:efternamn, jobb:karriär, skola, hos:id)
const NL_ACT = {
  sova: { n: 'Sover', e: '😴' },
  jobba: { n: 'Jobbar', e: '💼', fx: { ekonomi: 4, humor: -.8, socialt: 1 } },
  skola: { n: 'I skolan', e: '🎒', fx: { socialt: 2, humor: -.4 } },
  hemma: { n: 'Vilar hemma', e: '🏠', fx: { humor: 1.6, socialt: -.5 } },
  umgas: { n: 'Umgås', e: '☕', fx: { socialt: 12, humor: 3 } },
  kafe: { n: 'Fikar på kaféet', e: '🧁', at: 'kafe', fx: { socialt: 6, humor: 3, ekonomi: -3 } },
  park: { n: 'Promenerar i parken', e: '🌳', at: 'park', fx: { humor: 4, socialt: 2 } },
  klubb: { n: 'Dansar på klubben', e: '🪩', at: 'klubb', fx: { socialt: 10, humor: 6, ekonomi: -6 } },
  gym: { n: 'Tränar på gymmet', e: '🏋️', at: 'gym', fx: { humor: 4, socialt: 1 } },
  bibliotek: { n: 'Läser på biblioteket', e: '📚', at: 'bibliotek', fx: { humor: 2.5 } },
  torg: { n: 'Handlar på torget', e: '🛍️', at: 'torg', fx: { humor: 5, ekonomi: -6, socialt: 1 } },
  soka_jobb: { n: 'Söker jobb', e: '📄', fx: { humor: -1 } }
};
function nlWorkNow(n, h, wd) {
  const w = n.wk; if (!w || w.ret) return false; const C = CAREERS[w.c]; if (!C) return false;
  return C.days.includes(wd) && h >= C.start && h < C.start + C.hrs;
}
function nlFree(n) { const a = n.akt; return !a || !['jobba', 'skola', 'sova', 'umgas'].includes(a.k); }
// poäng för varje möjlig handling just nu
function nlScores(n, h, wd) {
  const P = n.pers, N = n.nb, out = [], add = (k, s) => { if (s > 0) out.push([k, s]); };
  const old = n.stage === 'aldre', teen = n.stage === 'tonaring', night = h < 7 || h >= (old ? 22 : teen ? 23 : 24) || (h < 8 && old);
  if (night && !(h >= 22 || h < 2) ) return [['sova', 1]];
  if (h >= 2 && h < 7) return [['sova', 1]];
  if (nlWorkNow(n, h, wd)) return [['jobba', 1]];
  if (teen && wd >= 1 && wd <= 5 && h >= 8 && h < 15) return [['skola', 1]];
  const lowSoc = 100 - N.socialt, lowHum = 100 - N.humor, poor = N.ekonomi < 25, rich = N.ekonomi > 65;
  add('hemma', 18 + (100 - P.social) / 4 + (h >= 21 ? 30 : 0) + (lowHum > 50 && P.social < 40 ? 15 : 0));
  if (h >= 22 || h < 2) { if (!old && !teen && (wd === 5 || wd === 6) && N.ekonomi > 25) add('klubb', P.social / 3 + lowSoc * .3 + P.temperament / 10); add('sova', 40 + (h < 2 ? 40 : 0)); return out; }
  if (h >= 10 && h < 22) add('umgas', lowSoc * .55 * (P.social / 50) + (N.humor < 40 ? 6 : 0));
  if (h >= 8 && h < 20 && N.ekonomi > 12) add('kafe', lowSoc * .25 + P.nyfiken / 10 + (N.humor < 45 ? 8 : 0) + (old ? 8 : 0));
  if (h >= 7 && h < 21) { const se = seasonOf()[0]; add('park', 10 + (lowHum > 45 ? 12 : 0) + (se === 'sommar' ? 10 : se === 'vinter' ? -8 : 0) + (old ? 8 : 0) - (G.weather === 'regn' ? 12 : 0)); }
  if (h >= 19 && !old && !teen && (wd === 5 || wd === 6) && N.ekonomi > 25) add('klubb', P.social / 3 + lowSoc * .25 + P.temperament / 12 - 6);
  if (h >= 6 && h < 21 && !old) add('gym', P.ambitios / 4 + (lowHum > 50 ? 8 : 0));
  if (h >= 9 && h < 19) add('bibliotek', P.nyfiken / 3 - 6 + (teen ? 4 : 0));
  if (h >= 9 && h < 19) add('torg', rich ? 12 + (lowHum > 55 ? 10 : 0) : poor ? 0 : 3);
  if (!n.wk && (n.stage === 'ung' || n.stage === 'vuxen') && h >= 8 && h < 17) add('soka_jobb', (100 - N.ekonomi) / 2 + P.ambitios / 3);
  // ambitiösa jobbar över när de har ont om pengar
  const C = n.wk && !n.wk.ret && CAREERS[n.wk.c];
  if (C && C.days.includes(wd) && h >= C.start + C.hrs && h < C.start + C.hrs + 2) add('jobba', P.ambitios / 4 + (poor ? 20 : 0) - 8);
  // fortsätt gärna med det man håller på med
  if (n.akt) for (const o of out) if (o[0] === n.akt.k && n.akt.k !== 'umgas') o[1] += 8;
  return out;
}
function nlChoose(n, h, wd) {
  const sc = nlScores(n, h, wd); let best = null, bv = -1;
  for (const [k, s] of sc) { const v = s * (.6 + Math.random() * .8); if (v > bv) { bv = v; best = k; } }
  return best || 'hemma';
}
// var hamnar personen?
function nlPlace(n, k) {
  if (k === 'jobba') return 'jobb:' + (n.wk ? n.wk.c : '');
  if (k === 'skola') return 'skola';
  if (NL_ACT[k] && NL_ACT[k].at) return NL_ACT[k].at;
  return nlHome(n);
}
function nlNeeds(n) {
  const N = n.nb, P = n.pers, A = NL_ACT[n.akt && n.akt.k] || {};
  N.socialt -= 1 + P.social / 45; N.ekonomi -= n.stage === 'tonaring' ? .2 : .45; if (n.wk && n.wk.ret) N.ekonomi += .9; else if (!n.wk && n.stage !== 'tonaring') N.ekonomi += .25; // pension, bidrag
  for (const k in A.fx || {}) N[k] += A.fx[k] * (k === 'ekonomi' && n.akt.k === 'jobba' ? .6 + (n.wk ? n.wk.lvl : 0) * .25 : 1);
  N.humor += ((N.ekonomi + N.socialt) / 2 - N.humor) * .04;
  for (const k in N) N[k] = clamp(N[k], 0, 100);
}

// försoning: osams grannar blir ibland sams igen (oftare om båda mår bra och har lugnt temperament).
// De dåliga minnena om varandra bleknar, och nlCheck loggar att de slutat vara osams.
function nlForsona(a, b, r) {
  if (!a.nb || !b.nb || !a.pers || !b.pers) return;
  const lugn = (200 - a.pers.temperament - b.pers.temperament) / 100, hum = (a.nb.humor + b.nb.humor) / 2;
  if (!chance(.025 * lugn * (hum > 60 ? 1.5 : hum < 40 ? .4 : 1) * (r.lv <= -2 ? .4 : 1))) return;
  for (const [x, y] of [[a, b], [b, a]]) for (const m of x.nm || []) if (m.om === y.id && m.v < 0) m.s *= .35;
  r.f = Math.max(r.f, 4);
}

// ---- möten och relationer -----------------------------------------------------------------------------------
const NL_LV = { '-2': ['Fiender', '⚔️'], '-1': ['Ovänner', '😒'], '0': ['', ''], '1': ['Vänner', '🤝'], '2': ['Bästa vänner', '💛'] };
// nivå med lite eftersläpning så att man inte hoppar fram och tillbaka
function nlLevel(r) {
  const p = r.lv || 0, f = r.f, k = r.k || 0;
  if (f <= -40 || (p === -2 && f <= -32)) return -2;
  if (f <= -15 || (p <= -1 && f <= -9)) return -1;
  if ((f >= 70 && k >= 55) || (p === 2 && f >= 62 && k >= 45)) return 2;
  if ((f >= 35 && k >= 30) || (p >= 1 && f >= 27 && k >= 22)) return 1;
  return 0;
}
function nlCheck(a, b, r, why) {
  const lv = nlLevel(r), p = r.lv || 0;
  if (lv !== p) {
    r.lv = lv;
    const A = nlName(a), B = nlName(b), fam = r.st === 'familj' || r.st === 'gift' || r.st === 'partner' || r.st === 'forlovad' || nlSameHome(a, b);
    if (!fam) {
      if (lv > p && lv === 1) nlLog('🤝', `${A} och ${B} har blivit vänner.`, [a.id, b.id], 'van');
      else if (lv > p && lv === 2) nlLog('💛', `${A} och ${B} är numera bästa vänner.`, [a.id, b.id], 'bastis');
      else if (lv < p && lv === -1) nlLog('😒', `${A} och ${B} har blivit ovänner${why ? ' ' + why : ''}.`, [a.id, b.id], 'ovan');
      else if (lv < p && lv === -2) nlLog('⚔️', `${A} och ${B} är nu fiender${why ? ' ' + why : ''}.`, [a.id, b.id], 'fiende');
      else if (lv < p && lv === 0 && p >= 1) nlLog('🍂', `${A} och ${B} har glidit isär.`, [a.id, b.id], 'isar');
      else if (lv > p && lv === 0 && p <= -1) nlLog('🕊️', `${A} och ${B} har slutat vara osams.`, [a.id, b.id], 'sams');
    }
  }
  if (!r.fk && (r.r || 0) >= 50 && !['partner', 'forlovad', 'gift', 'familj', 'ex'].includes(r.st) && !nlSameHome(a, b)) { r.fk = 1; nlLog('💘', `${nlName(a)} och ${nlName(b)} har blivit förälskade i varandra.`, [a.id, b.id], 'karlek'); }
  if (r.fk && (r.r || 0) < 30) r.fk = 0;
}
// a och b träffas. w = hur mycket tid de har tillsammans
function nlMeet(a, b, w = 1, ctx) {
  if (!a || !b || a === b || a.stage === 'bebis' || b.stage === 'bebis') return;
  nl(); const r = rel(a, b), c = nlCompat(a, b), first = !(r.k > 0);
  r.k = Math.min(100, (r.k || 0) + (2 + (a.pers.nyfiken + b.pers.nyfiken) / 100) * w);
  if (nlIsNpc(a) && nlIsNpc(b)) r.met = 1;
  const fam = ['familj', 'gift', 'partner', 'forlovad'].includes(r.st) || nlSameHome(a, b);
  // lika personligheter (c över ~0.7) drar uppåt, olika skaver nedåt
  let d = ((c - .7) * 14 + (Math.random() - .5) * 3) * w;
  // minnen färgar mötet (steg 3, npcminne.js)
  if (typeof nlAnchor === 'function') d += nlAnchor(a, b) / 30 * w;
  if (fam) d = Math.max(d, 0) * .5 + .6;
  // gräl: heta temperament, olika personligheter och dåligt humör
  const hum = Math.min(a.nb ? a.nb.humor : 60, b.nb ? b.nb.humor : 60);
  const pq = ((a.pers.temperament + b.pers.temperament) / 200) * (1 - c) * .26 + Math.max(0, 35 - hum) / 500 - (r.f > 50 ? .05 : 0);
  let gral = false;
  if (chance(pq)) { gral = true; d -= 5 + rnd(6); for (const x of [a, b]) if (x.nb) x.nb.humor = clamp(x.nb.humor - 8, 0, 100); }
  r.f = clamp(r.f + d, -100, 100);
  // romantik: bara vuxna (eller tonåringar med varandra), inte släkt och inte upptagna
  if (romOk(a, b) && !fam && r.st !== 'ex' && !gral) {
    const ch = nlChem(a, b), busy = x => partnersOf(x).some(id => id !== (x === a ? b.id : a.id));
    if (!busy(a) && !busy(b) && ch > .45 && c > .5 && r.f > 20) r.r = Math.min(100, (r.r || 0) + (c - .4) * 9 * ch * w);
  }
  r.lm = G.t;
  if (first && nlIsNpc(a) && nlIsNpc(b) && ctx) r.mt = ctx; // var de träffades första gången
  nlCheck(a, b, r, gral ? 'efter ett gräl' : '');
  return gral;
}

// ---- timmen -----------------------------------------------------------------------------------------------
function nlTick() {
  const h = hourOf(), wd = weekday(), ag = nlAgents();
  for (const n of ag) nlInit(n);
  // 1. välj handling
  for (const n of ag) {
    let k = nlChoose(n, h, wd);
    n.akt = { k, at: nlPlace(n, k), t: G.t, w: null };
  }
  // umgås: hitta en vän som är ledig (annars blir det kafé)
  for (const n of ag) {
    if (n.akt.k !== 'umgas' || n.akt.w) continue;
    const fr = ag.filter(x => x !== n && nlFree(x) && (G.rels[relKey(n.id, x.id)] || {}).k >= 15).map(x => [x, rel(n, x).f + Math.random() * 25]).filter(x => x[1] > 5).sort((p, q) => q[1] - p[1])[0];
    if (!fr) { n.akt = { k: 'kafe', at: 'kafe', t: G.t }; continue; }
    const x = fr[0], host = chance(.5) ? n : x;
    n.akt = { k: 'umgas', at: nlHome(host), t: G.t, w: x.id }; x.akt = { k: 'umgas', at: nlHome(host), t: G.t, w: n.id };
  }
  // jobbsökande
  for (const n of ag) if (n.akt.k === 'soka_jobb' && !(n.ks && n.ks.arbetslos && G.t - n.ks.arbetslos.t < 2 * 1440) && chance(.02 + n.pers.ambitios / 2500)) {
    const c = pick(Object.keys(CAREERS)); n.wk = { c, lvl: 0 }; n.wkT = G.t; n.nb.humor = clamp(n.nb.humor + 20, 0, 100);
    nlLog('📄', `${nlName(n)} har fått jobb som ${CAREERS[c].t[0].toLowerCase()}.`, [n.id], 'jobb');
  }
  // 2. behov
  for (const n of ag) nlNeeds(n);
  // 3. möten: de som är på samma ställe
  const at = {};
  for (const n of ag) if (n.akt.k !== 'sova') (at[n.akt.at] = at[n.akt.at] || []).push(n);
  // familjen hemma träffas också (även barnen)
  for (const n of G.npcs) if (stageIdx(n) < 2 && n.stage !== 'bebis' && !atHouse(n) && (h >= 15 && h < 20 || wd === 0 || wd === 6) && h >= 8) (at[nlHome(n)] = at[nlHome(n)] || []).push(n);
  for (const [p, ppl] of Object.entries(at)) {
    if (ppl.length < 2) continue;
    const home = p.startsWith('hem:'), work = p.startsWith('jobb:');
    for (const n of ppl) {
      if (n.akt && n.akt.k === 'umgas' && n.akt.w) { const x = ppl.find(y => y.id === n.akt.w); if (x && n.id < x.id) nlMeet(n, x, 2, 'umgås'); }
      const P = nlInit(n).pers, p0 = home ? .35 : work ? .3 : .15 + P.social / 200;
      if (!chance(p0)) continue;
      const others = ppl.filter(x => x !== n); if (!others.length) continue;
      // nyfikna pratar gärna med nya, andra helst med dem de känner
      const fOf = x => (G.rels[relKey(n.id, x.id)] || {}).f || 0;
      // ovänner undviker varandra (heta temperament söker ibland bråk)
      const known = others.filter(x => (G.rels[relKey(n.id, x.id)] || {}).k > 0 && (fOf(x) > -15 || chance(P.temperament / 400))), fresh = others.filter(x => !known.includes(x));
      const x = fresh.length && (!known.length || chance(P.nyfiken / 140)) ? pick(fresh) : known.length ? pick(known) : null;
      if (!x) continue;
      nlMeet(n, x, home ? .7 : 1, home ? 'hemma' : work ? 'på jobbet' : p);
    }
  }
}
// relationer som inte underhålls glider mot noll (en gång per dygn)
function nlDecay() {
  for (const k in G.rels) {
    const r = G.rels[k]; if (r.lm == null || G.t - r.lm < 2 * 1440) continue;
    if (['familj', 'gift', 'partner', 'forlovad'].includes(r.st)) continue;
    const [x, y] = k.split('|').map(Number), a = simById(x) || npcById(x), b = simById(y) || npcById(y);
    if (!a || !b) continue;
    const hhPair = a.role === 'hh' || b.role === 'hh';
    // gillar glider mot det man minns om varandra (noll om inga minnen finns)
    const to = typeof nlAnchor === 'function' ? nlAnchor(a, b) : 0, gap = r.f - to;
    if (!hhPair && gap) r.f = to + Math.sign(gap) * Math.max(0, Math.abs(gap) - (.6 + Math.abs(gap) * .02));
    r.k = Math.max(0, (r.k || 0) - .4);
    if (!hhPair && r.r) r.r = Math.max(0, r.r * .97 - .2);
    if (!hhPair && (r.lv || 0) <= -1) nlForsona(a, b, r);
    nlCheck(a, b, r);
  }
  // samtalshumöret (s.mood, −100–100) följer grannens bakgrundshumör (nb.humor, 0–100) när grannen inte är hos familjen
  for (const n of G.npcs) if (n.nb && !G.sims.includes(n)) n.mood = clamp(Math.round((n.nb.humor - 47) * 1.4), -100, 100);
}
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    try {
      const m = Math.floor(G.t);
      if (m % 60 === 0 && nl().tick !== m) { nl().tick = m; nlTick(); }
      if (m % 1440 === 240) nlDecay();
    } catch (e) { console.warn(e); }
  };
}

// ---- kopplingar till resten av spelet ----------------------------------------------------------------------------
// familjens figurer har också en personlighet, och lika personligheter dras till varandra även med spelaren
{
  const _af = sxAfter;
  sxAfter = function (a, b, D, r, ok, f0) {
    _af.apply(this, arguments);
    nlInit(a); nlInit(b);
    r.k = Math.min(100, (r.k || 0) + 3); r.lm = G.t;
    if (ok && !D.mean && r.f > f0) r.f = f0 + (r.f - f0) * (.7 + nlCompat(a, b) * .6);
    nlCheck(a, b, r);
  };
  const _em = emit;
  emit = function (s, ev, data = {}) {
    _em.apply(this, arguments);
    if (ev === 'social' && s && data && data.t != null && data.id !== 'grupp') { const r = G.rels[relKey(s.id, data.t)]; if (r) { r.k = Math.min(100, (r.k || 0) + 1.5); r.lm = G.t; } }
  };
}
// i stan: grannar som just nu är på platsen syns där, och de som jobbar eller sover är inte ute
if (typeof peopleFor === 'function') {
  const _pf = peopleFor;
  peopleFor = function (p, s) {
    const base = _pf.apply(this, arguments);
    if (!p || p.startsWith('hus:')) return base;
    const busy = n => n.akt && (n.akt.k === 'jobba' || n.akt.k === 'sova' || n.akt.k === 'skola' || (n.akt.at && n.akt.at !== p && n.akt.k !== 'hemma'));
    const here = G.npcs.filter(n => n.akt && n.akt.at === p && !atHouse(n));
    const out = [...here];
    for (const n of base) if (!out.includes(n) && !busy(n) && out.length < Math.max(base.length, here.length)) out.push(n);
    return out;
  };
}
const nlDoing = n => { const A = n && n.akt && NL_ACT[n.akt.k]; if (!A) return ''; let t = `${A.e} ${A.n}`; if (n.akt.k === 'umgas' && n.akt.w) { const x = npcById(n.akt.w); if (x) t += ` med ${x.name}`; } if (n.akt.k === 'jobba' && n.wk) t = `${CAREERS[n.wk.c].e} Jobbar`; return t; };

// ---- översikt: "Vardagen" i grannskapet --------------------------------------------------------------------------
function nlBar(v, col) { return `<span class="nlbar"><i style="width:${clamp(v, 0, 100)}%;background:${col}"></i></span>`; }
function nlTabHtml() {
  const ag = G.npcs.filter(n => stageIdx(n) >= 2).map(nlInit);
  const rows = ag.map(n => {
    const P = n.pers, N = n.nb;
    const rs = G.npcs.concat(hh()).filter(x => x !== n).map(x => [x, G.rels[relKey(n.id, x.id)]]).filter(([, r]) => r && (r.k > 0 || r.st));
    const tag = ([x, r]) => { const lv = r.lv || nlLevel(r), st = r.st === 'gift' ? '💍' : r.st === 'partner' ? '💕' : r.fk ? '💘' : lv === 2 ? '💛' : lv === 1 ? '🤝' : lv === -1 ? '😒' : lv === -2 ? '⚔️' : ''; return st ? `<span title="gillar ${Math.round(r.f)} · känner ${Math.round(r.k || 0)}">${st} ${esc(x.name)}${x.role === 'hh' ? ' (du)' : ''}</span>` : ''; };
    const rl = rs.sort((p, q) => Math.abs(q[1].f) - Math.abs(p[1].f)).map(tag).filter(Boolean).slice(0, 6).join(' ');
    return `<div class="nlrow"><span class="rp" data-pid="${n.id}"></span><div class="nli"><b>${esc(nlName(n))}</b> <small>${STAGES[n.stage].n}${typeof nbJob === 'function' && nbJob(n) ? ' · ' + esc(nbJob(n)) : ''}</small>
      <div class="nlnow">${esc(nlDoing(n) || '🙂 Hemma')}</div>
      <div class="nlp">${NL_DRAG.map(([k, nm, e]) => `<span title="${nm} ${P[k]}">${e}${nlBar(P[k], '#7b6cff')}</span>`).join('')}</div>
      <div class="nlp">${[['ekonomi', '💰'], ['socialt', '💬'], ['humor', '😊']].map(([k, e]) => `<span title="${k} ${Math.round(N[k])}">${e}${nlBar(N[k], N[k] > 55 ? '#5fbf6f' : N[k] > 30 ? '#f6c84d' : '#e2553f')}</span>`).join('')}</div>
      ${rl ? `<div class="nlrel">${rl}</div>` : ''}${typeof nlRowExtra === 'function' ? nlRowExtra(n) : ''}</div></div>`;
  }).join('');
  const L = nl().log.slice(0, 14).map(e => `<div><span>${e.e}</span><p>${esc(e.txt)}</p><small>${clockStr(e.t)} · dag ${dayOf(e.t) + 1}</small></div>`).join('');
  return `<p class="sub">Grannarna lever sina egna liv: de jobbar, fikar, tränar och umgås efter personlighet, behov och slump. 🗣️ social · 🤝 ärlig · 🚀 ambitiös · 🌋 temperament · 🔍 nyfiken</p>
    <div class="nlrows">${rows}</div><h4>Senaste i kvarteret</h4>${L ? `<div class="news">${L}</div>` : '<p class="sub">Inget har hänt än.</p>'}`;
}
{
  const _hm = hoodModal;
  hoodModal = function (tab) {
    if ((tab || UI.hoodTab) !== 'liv') return (_hm.apply(this, arguments), nlTabBtn());
    UI.hoodTab = 'grannar'; _hm.call(this, 'grannar'); UI.hoodTab = 'liv';
    const box = $('#mbox'), tabs = box && box.querySelector('.chips.tabs'); if (!tabs) return;
    // ersätt innehållet mellan flikarna och knapparna
    let el = tabs.nextElementSibling; while (el && !el.classList.contains('row')) { const nx = el.nextElementSibling; el.remove(); el = nx; }
    tabs.insertAdjacentHTML('afterend', `<div class="nlwrap">${nlTabHtml()}</div>`);
    $$('.nlrows .rp').forEach(e => { const o = npcById(+e.dataset.pid); if (o) e.appendChild(portrait(o, 40)); });
    nlTabBtn();
  };
}
function nlTabBtn() {
  const tabs = document.querySelector('#mbox .chips.tabs'); if (!tabs || tabs.querySelector('[data-t="liv"]')) return;
  const live = UI.hoodTab === 'liv';
  if (live) tabs.querySelectorAll('[data-t]').forEach(b => b.classList.remove('on'));
  tabs.querySelector('[data-t="blad"]').insertAdjacentHTML('afterend', `<button data-t="liv" class="${live ? 'on' : ''}">👀 Vardagen</button>`);
  tabs.querySelector('[data-t="liv"]').onclick = () => hoodModal('liv');
}
// relationskortet visar personlighet och hur väl man känner varandra
if (typeof sxRelModal === 'function') {
  const _rm = sxRelModal;
  sxRelModal = function (s, o) {
    _rm.apply(this, arguments);
    const h4 = [...document.querySelectorAll('#mbox h4')][0]; if (!h4 || !o) return;
    nl(); nlInit(o); nlInit(s); const r = rel(s, o), c = nlCompat(s, o);
    h4.insertAdjacentHTML('beforebegin', `<h4>Personlighet</h4><div class="nlp big">${NL_DRAG.map(([k, nm, e]) => `<span title="${nm}">${e} ${nm}${nlBar(o.pers[k], '#7b6cff')}</span>`).join('')}</div>
      <p class="sub">Känner varandra: ${Math.round(r.k || 0)}/100 · Kemi: ${c > .72 ? '✨ Väldigt lika' : c > .6 ? '🙂 Ganska lika' : c > .48 ? '😐 Olika' : '⚡ Skaver'}${nlIsNpc(o) ? ' · Just nu: ' + esc(nlDoing(o) || 'hemma') : ''}</p>`);
  };
}
