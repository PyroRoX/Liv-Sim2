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
