/* Liv_Sim 2 – familjen tröstar varandra. Den som är hemma och märker att någon i familjen är orolig, rädd eller ledsen går själv
   fram och tröstar, kramar eller pratar (fri vilja, läget Full). Bara en i taget, och samma person tröstas högst var åttonde timme.
   Rädslorna finns i radslor.js. s.trostT = när personen senast blev tröstad. */
'use strict';

const TROST = { chans: .6, paus: 480, minus: -10, halv: .5 };   // hur ofta man går fram när man väljer själv, paus i minuter, hur ledsen man ska vara, hur mycket som är kvar av det värsta efteråt
const TROST_ID = ['trosta', 'krama', 'kram', 'djupt', 'romkram'];
const trostMood = x => x.moodlets.find(m => ['radd_nara', 'radd_liten', 'radd_sann'].includes(m.k)) || x.moodlets.find(m => { const M = MOODLETS[m.k]; return M && M.v <= TROST.minus && ['ledsen', 'spand'].includes(M.emo); });
const trostKan = (s, x) => x !== s && x.role === 'hh' && x.stage !== 'bebis' && present(x) && x.state === 'here' && !asleep(x) && !(x.cur && x.cur.k === 'social')
  && !(x.trostT > G.t - TROST.paus) && !(x._trostAv && x._trostAv.id !== s.id && G.t - x._trostAv.t < 40) && (rel(s, x).f || 0) >= 0 && !!trostMood(x);
function trostVal(s) {
  if (s.role !== 'hh' || s.state !== 'here' || stageIdx(s) < 1 || fwLv() !== 'full' || (ford().fire && !ford().fire.out)) return null;
  if (['hunger', 'energi', 'blasa'].some(k => s.needs[k] < 25)) return null;
  const x = hh().filter(o => trostKan(s, o)).sort((a, b) => (rel(s, b).f || 0) - (rel(s, a).f || 0))[0]; if (!x) return null;
  const nara = isAdult(s) && x.stage === 'barn';   // föräldrar släpper oftast allt för ett ledset barn
  if (!chance(clamp(TROST.chans + (nara ? .3 : 0) + hasTrait(s, 'social') * .15 - hasTrait(s, 'enstoring') * .25, .15, .95))) return null;
  const r = rel(s, x), ids = s.stage === 'barn' ? ['krama', 'kram'] : TROST_ID.slice(0, 4), L = ids.map(id => SOCIAL.find(D => D.id === id)).filter(D => D && D.req(r, s, x));
  if (!L.length) return null;
  const D = chance(.6) ? L[0] : pick(L), a = A.social(x, D.id); a.trost = 1; x._trostAv = { id: s.id, t: G.t };
  bubble(s, '🫂', 2.5); return a;
}
{ const _ac = autoChoose; autoChoose = function (s) { try { const a = trostVal(s); if (a) return a; } catch (e) { console.warn('tröst', e); } return _ac.apply(this, arguments); }; }
{ // efteråt: det värsta går över fortare, och båda märker det
  const _em = emit;
  emit = function (s, ev, data = {}) {
    const x = ev === 'social' && TROST_ID.includes(data.id) ? simById(data.t) : null, m = x && s && s.role === 'hh' && x.role === 'hh' ? trostMood(x) : null;
    _em.apply(this, arguments);
    if (!m || x.trostT > G.t - TROST.paus) return;
    x.trostT = G.t; const n = MOODLETS[m.k].n.replace(/!$/, '').toLowerCase();
    if (x.moodlets.includes(m) && m.until > G.t) m.until = G.t + (m.until - G.t) * TROST.halv;
    logEv(`${s.name} tröstade ${x.name} (${n}${m.vem ? ', ' + m.vem : ''}).`);
    if (G.sel === x.id || G.sel === s.id) toast(`${s.name} tröstade ${x.name}. Det kändes lite lättare efteråt.`, '🫂', x);
  };
}

// ---- hunden och katten ------------------------------------------------------------------------------------------
// djuret går fram, lägger sig intill och stannar en stund. Hunden kommer till alla i familjen, katten bara till den den tycker om.
// x.djurTrostT = när personen senast fick sällskap av ett djur.
Object.assign(MOODLETS, { djurtrost: { n: 'Fick sällskap av djuret', e: '🐾', v: 8, emo: 'avslappnad', dur: 360 } });
const DJURTROST = { hund: .5, katt: .3, dur: 35, efter: 6, band: 20, kvar: .75 };   // hur ofta djuret bryr sig, hur länge det ligger kvar, när det börjar hjälpa, band katten kräver
function djurTrost(p) {
  if (p.needs.energi < 22 || p.needs.mat < 20 || !chance(DJURTROST[p.kind] || 0)) return false;
  const L = hh().filter(x => x.stage !== 'bebis' && x.state === 'here' && present(x) && x.pose !== 'bath' && !asleep(x) && !x.path?.length && !(x.djurTrostT > G.t - TROST.paus) && simLv(x) === (p.lv | 0)
    && (p.kind !== 'katt' || ((p.bond || {})[x.id] || 0) >= DJURTROST.band || petHas(p, 'kelig')) && trostMood(x));
  const x = L.sort((a, b) => ((p.bond || {})[b.id] || 0) - ((p.bond || {})[a.id] || 0))[0]; if (!x) return false;
  const till = w => { const tx = Math.floor(w.x), ty = Math.floor(w.y); return petGo(p, [[tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]]); };
  if (!till(x)) return false;
  petBubble(p, '🥺', 2.5);
  p.act = { k: 'trosta', who: x.id, anim: 'sit', dur: 90, started: true, t: 0, forsok: 0,
    tick: (q, a) => {
      const w = simById(a.who); if (!w || w.state !== 'here' || w.pose === 'bath' || simLv(w) !== (q.lv | 0)) { a.t = a.dur; return; }
      q.dir = [w.x - q.x || .001, w.y - q.y];
      if (Math.hypot(w.x - q.x, w.y - q.y) > 1.9) { a.anim = 'sit'; a.lagt = null; if (++a.forsok > 6 || !till(w)) a.t = a.dur; return; }   // följer efter en stund om personen flyttar sig
      if (a.lagt == null) { a.lagt = a.t; a.dur = a.t + DJURTROST.dur; return; }
      if (a.t - a.lagt > 1.5) a.anim = 'loaf';   // sitter först och tittar, lägger sig sedan intill
      if (!a.klar && a.t - a.lagt >= DJURTROST.efter) { a.klar = 1; djurTrostKlar(q, w); }
    } };
  return true;
}
function djurTrostKlar(p, w) {
  petBond(p, w, 4); petNeed(p, 'karlek', 20); petBubble(p, '❤️', 2.5); petKlappas(w, p);
  if (w.djurTrostT > G.t - TROST.paus) return;
  const m = trostMood(w); w.djurTrostT = G.t; if (typeof raddLugna === 'function') raddLugna(w);
  if (m && w.moodlets.includes(m) && m.until > G.t) m.until = G.t + (m.until - G.t) * DJURTROST.kvar;
  addMood(w, 'djurtrost'); const d = w.moodlets.find(x => x.k === 'djurtrost'); if (d) d.vem = p.name;
  logEv(`${p.name} lade sig hos ${w.name}, som behövde tröst.`);
  if (G.sel === w.id) toast(`${p.name} märkte att ${w.name} mådde dåligt och lade sig intill.`, PET_KINDS[p.kind].e, w);
}
{ const _pc = petChoose; petChoose = function (p) { try { if (djurTrost(p)) return; } catch (e) { console.warn('djurtröst', e); } return _pc.apply(this, arguments); }; }
