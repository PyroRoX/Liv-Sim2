/* Liv_Sim 2 – NPC-liv steg 7: världen ändras själv.
   Över tid blir folk ihop, gör slut, byter jobb, flyttar in och ut och får barn, men alltid av ett skäl:
   - par bildas bara av grannar som faktiskt blivit förälskade i varandra (steg 2), inte slumpvis
   - par som inte trivs längre gör slut, och efter en skilsmässa flyttar ofta den ena
   - den som vantrivs på jobbet, är avundsjuk eller har slagit i taket byter jobb
   - den som är pank länge eller har ovänner överallt flyttar härifrån
   - barn kommer bara till gifta par som mår bra tillsammans
   - när någon flyttar kan ett syskon flytta in i stället för en främling, så att kvarteret hänger ihop
   Inflyttning och utflyttning för att hålla kvarteret befolkat sköts fortfarande av grannskapets dag (social.js). */
'use strict';

const nlCouple = r => ['partner', 'forlovad', 'gift'].includes(r && r.st);
const nlHappy = r => (r.f || 0) > 25; // används av social.js: barn bara när paret mår bra
function nlWorld(e, txt, ids, newsTxt) { nlLog(e, txt, ids, 'varld'); if (typeof news === 'function') news(e, newsTxt || txt); }

// ---- blir ihop ---------------------------------------------------------------------------------------------
function nlLoveDay() {
  for (const k in G.rels) {
    const r = G.rels[k]; if (!r.fk || nlCouple(r) || r.st === 'ex' || r.st === 'familj') continue;
    const [a, b] = k.split('|').map(Number).map(npcById); if (!a || !b || atHouse(a) || atHouse(b)) continue;
    if (!romOk(a, b) || partnersOf(a).length || partnersOf(b).length || r.f < 40) continue;
    // den modigaste frågar chans, och det går bättre ju mer man gillar varandra
    if (!chance(.2 + (r.r - 50) / 200)) continue;
    r.st = 'partner'; r.lm = G.t; r.f = clamp(r.f + 10, -100, 100); r.par = G.t;
    const where = r.mt ? ` De träffades ${r.mt === 'hemma' ? 'hemma hos någon' : r.mt === 'på jobbet' ? 'på jobbet' : r.mt === 'umgås' ? 'genom vänner' : PLACES[r.mt] ? 'på ' + PLACES[r.mt].n.toLowerCase() : r.mt}.` : '';
    nlWorld('💕', `${nlName(a)} och ${nlName(b)} har blivit ett par!${where}`, [a.id, b.id]);
    for (const [x, y] of [[a, b], [b, a]]) { nlRemember(x, y, 'karlek', `Blev ihop med ${y.name}`, 1.3); x.nb && (x.nb.humor = clamp(x.nb.humor + 20, 0, 100)); }
    nlRyStart('karlek', a, b, null, true);
  }
}

// ---- gör slut, byter jobb, flyttar ---------------------------------------------------------------------------
function nlMoveOut(n, why, withFam = true) {
  const isKid = m => ['bebis', 'barn', 'tonaring'].includes(m.stage);
  const ids = [n.id]; if (withFam) for (const m of G.npcs) if (m !== n && nlSameHome(m, n) && ((m.parents || []).includes(n.id) || nlCouple(G.rels[relKey(m.id, n.id)]))) ids.push(m.id);
  // en förälder flyttar inte ifrån sina barn
  if (!withFam && G.npcs.some(m => isKid(m) && (m.parents || []).includes(n.id))) return false;
  if (G.npcs.some(m => ids.includes(m.id) && atHouse(m))) return false;
  G.npcs = G.npcs.filter(m => !ids.includes(m.id));
  nlWorld('🚚', `${nlName(n)}${ids.length > 1 ? ' med familj' : ''} har flyttat från kvarteret ${why}.`, [n.id]);
  // ibland flyttar ett syskon in i stället, så att någon man känner finns kvar i släkten
  const kin = G.npcs.filter(m => m.sur === n.sur && stageIdx(m) >= 2);
  if (!kin.length && chance(.3)) nlSibling(n);
  return true;
}
function nlSibling(n) {
  const st = n.stage === 'aldre' ? 'vuxen' : pick(['ung', 'vuxen']), s = newSim({ stage: st, role: 'npc', sur: n.sur }); delete s.x; s.age = rnd(STAGES[st].days);
  G.npcs.push(s); nlInit(s); if (typeof nbInit === 'function') nbInit(s);
  // syskonet känner redan dem som hen hört talas om
  for (const m of nlAgents()) { const r0 = G.rels[relKey(n.id, m.id)]; if (r0 && r0.k > 30) { const r = rel(s, m); r.k = 10; r.f = r0.f * .3; r.lm = G.t; } }
  nlWorld('📦', `${nlName(s)}, syskon till ${n.name}, har flyttat in i kvarteret.`, [s.id]);
}
function nlChangeJob(n, why) {
  const old = CAREERS[n.wk.c], c = pick(Object.keys(CAREERS).filter(x => x !== n.wk.c)), lvl = Math.max(0, n.wk.lvl - 1 - rnd(2));
  n.wk = { c, lvl }; n.wkT = G.t; n.nb.humor = clamp(n.nb.humor + 15, 0, 100);
  if (n.ks) { delete n.ks.avundsjuk; }
  nlWorld('🔄', `${nlName(n)} har bytt jobb från ${old.t[0].toLowerCase()} till ${CAREERS[c].t[lvl].toLowerCase()} ${why}.`, [n.id]);
  if (typeof nlStep === 'function') nlStep(n, '🔄', `Bytte jobb till ${CAREERS[c].t[lvl].toLowerCase()}`);
}
function nlWorldDay() {
  const ag = nlAgents();
  // olyckliga par gör slut (även utan en kedja av gräl)
  for (const k in G.rels) {
    const r = G.rels[k]; if (!nlCouple(r)) continue;
    const [a, b] = k.split('|').map(Number).map(npcById); if (!a || !b || atHouse(a) || atHouse(b)) continue;
    if (r.f < -5 && chance(.15 + (-5 - r.f) / 100)) {
      nlInit(a); nlInit(b);
      const was = r.st; nlBreakUp(a, b, 'efter att ha glidit isär');
      // efter en skilsmässa flyttar ofta den ena, men inte ifrån barnen
      if (was === 'gift' && chance(.6)) { const x = chance(.5) ? a : b; if (!nlMoveOut(x, 'efter skilsmässan', false)) { const y = x === a ? b : a; nlMoveOut(y, 'efter skilsmässan', false); } }
    }
  }
  for (const n of ag) {
    if (!n.nb || !G.npcs.includes(n)) continue;
    const K = nlKs(n);
    // byter jobb: vantrivs, avundsjuk på en kollega eller har nått taket
    if (n.wk && !n.wk.ret && G.t - (n.wkT || -1e9) > 14 * 1440) {
      const C = CAREERS[n.wk.c], top = C && n.wk.lvl >= C.t.length - 1;
      if (K.avundsjuk && chance(.12)) nlChangeJob(n, 'efter all avundsjuka på jobbet');
      else if (n.nb.humor < 35 && !K.arbetslos && chance(.05)) nlChangeJob(n, 'eftersom hen vantrivdes');
      else if (top && n.pers.ambitios > 60 && chance(.04)) nlChangeJob(n, 'för att få en ny utmaning');
      else if (n.pers.nyfiken > 70 && chance(.008)) nlChangeJob(n, 'för att hen ville prova något nytt');
    }
    // pank länge: flyttar till något billigare
    K.pank = n.nb.ekonomi < 10 && n.stage !== 'tonaring' ? (K.pank || 0) + 1 : 0;   // tonåringarnas fickpengar räknas inte
    if (K.pank >= 7 && chance(.25)) { nlMoveOut(n, 'till en billigare lägenhet'); continue; }
    // ovänner överallt och dåligt humör: trivs inte längre
    const foes = G.npcs.filter(m => m !== n && (G.rels[relKey(n.id, m.id)] || {}).f <= -15).length;
    if (foes >= 3 && n.nb.humor < 35 && chance(.06)) { nlMoveOut(n, 'eftersom hen inte trivdes bland grannarna längre'); continue; }
  }
  // kvarteret är fullt: någon som har ett skäl flyttar (nytt jobb någon annanstans, eller ensam här)
  const vis = G.npcs.filter(n => n.stage !== 'bebis');
  // hur benägna folk är att flytta följer stadens trivsel (stadspuls.js): trivs man stannar man
  let triv = 60; try { const A = Object.keys(stad().a); if (A.length) triv = A.reduce((a, k) => a + spTrivsel(k), 0) / A.length; } catch (e) { tyst(e); }
  if (vis.length > NL_FULL && chance(clamp(.15 * (1.8 - triv / 50), .03, .25))) {
    const ok = n => G.npcs.includes(n) && !hh().some(s => (G.rels[relKey(s.id, n.id)] || {}).f >= 20) && !(typeof npcKin === 'function' && npcKin(n));
    const friends = n => G.npcs.filter(m => m !== n && (G.rels[relKey(n.id, m.id)] || {}).f >= 35).length;
    const career = nlAgents().filter(n => ok(n) && n.wk && !n.wk.ret && n.pers.ambitios > 60 && n.wk.lvl >= 2);
    const lonely = nlAgents().filter(n => ok(n) && stageIdx(n) >= 3 && friends(n) === 0 && !nlSameHomeAny(n) && G.t - (n.nlIn ?? G.t) > 21 * 1440);
    if (career.length && chance(.5)) nlMoveOut(pick(career), 'efter att ha fått ett jobb i en annan stad');
    else if (lonely.length) nlMoveOut(pick(lonely), 'eftersom hen aldrig kände sig hemma i kvarteret');
  }
  nlLoveDay();
}
const NL_FULL = 28;   // så många (bebisar oräknade) får plats innan någon med skäl flyttar
const nlSameHomeAny = n => G.npcs.some(m => m !== n && nlSameHome(m, n) && stageIdx(m) >= 2);
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    try { if (Math.floor(G.t) % 1440 === 480) nlWorldDay(); } catch (e) { console.warn(e); }
  };
}
// händelser i grannskapets dag (bröllop, bebisar, inflyttning …) syns också i kvarterets logg
{
  const _nw = news;
  news = function (e, t) {
    _nw.apply(this, arguments);
    if (!nlWorld._in && ['💒', '🍼', '📦', '🚚', '🕊️', '🎓', '🌅'].includes(e) && !nl().log.some(x => x.txt === t)) nlLog(e, t, [], 'varld');
  };
  const _w = nlWorld;
  nlWorld = function () { nlWorld._in = 1; try { return _w.apply(this, arguments); } finally { nlWorld._in = 0; } };
}
