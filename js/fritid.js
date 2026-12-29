/* Liv_Sim 2 – fritiden hemma: den fria viljan varierar sig under dagen, och på kvällen söker familjen sig till varandra.
   s.ftD = { d: dag, n: { grupp: antal gånger idag } }, s.ftT = senaste stunden tillsammans, s.ftM = { d: dag, n: antal stunder i kväll }
   (nya fält som skapas vid behov). Läggdags och väckning ligger i sim.js (bedAct, vaknTid, sovKlar). */
'use strict';

const FTID = { fran: 17, till: 22, paus: 75, trott: .72, hobby: .85, ova: .92, golv: .45, trakigt: 55, mys: 2 };   // kvällen, minuter mellan stunderna, hur mycket lusten sjunker per gång (egen hobby och jobbets färdigheter sjunker mindre, aldrig under golvet), så många stunder ger en mysig kväll
Object.assign(MOODLETS, { mysig_kvall: { n: 'En mysig kväll hemma', e: '🕯️', v: 7, emo: 'avslappnad', dur: 840 } });
const ftGrupp = id => { const I = IT[id]; if (!I) return null; if (I.special === 'read') return 'lasa'; return I.eff && I.eff.noje > 0 && !I.eff.hunger && !I.eff.blasa && !I.eff.hygien && !I.eff.energi ? id : null; };
function ftLust(s, id) { // 1 = lika sugen som vanligt
  const g = ftGrupp(id), F = s.ftD; if (!g || !F || F.d !== dayOf()) return 1; const n = F.n[g] || 0; if (!n) return 1;
  const H = typeof hobbyOf === 'function' ? hobbyOf(s) : null; const J = s.job && CAREERS[s.job.c], ova = J && IT[id].skill && J.sk.includes(IT[id].skill);   // övar man för jobbet håller lusten i sig
  const l = Math.max(FTID.golv, Math.pow(ova ? FTID.ova : H && H.its.includes(id) ? FTID.hobby : FTID.trott, n));
  return s.needs.noje < FTID.trakigt ? Math.max(l, .85) : l;   // har man tråkigt duger det mesta
}
const ftKvall = () => hourOf() >= FTID.fran && hourOf() < FTID.till;
function ftStund(s) { // en stund tillsammans på kvällen
  s.ftT = G.t; if (!ftKvall()) return; const M = s.ftM && s.ftM.d === dayOf() ? s.ftM : (s.ftM = { d: dayOf(), n: 0 }); if (++M.n === FTID.mys) addMood(s, 'mysig_kvall');
}
{
  const _ho = hobbyOptions;
  hobbyOptions = function (s, opts) {
    _ho.apply(this, arguments); if (s.role !== 'hh') return;
    for (const o of opts) if (o.a && o.a.it) o.sc *= ftLust(s, o.a.it);
    if (!ftKvall() || stageIdx(s) < 1 || G.t - (s.ftT || -1e9) < FTID.paus) return;
    const L = hh().filter(t => t !== s && t.stage !== 'bebis' && present(t) && t.state === 'here' && !asleep(t) && !(t.cur && t.cur.k === 'social') && simLv(t) === simLv(s) && rel(s, t).f > -10); if (!L.length) return;
    const tv = L.map(t => t.cur && ['tv', 'tvspel'].includes(t.cur.it) && objById(t.cur.obj)).find(o => o && itAllowed(s, 'tv', o)), vikt = (hasTrait(s, 'enstoring') ? .4 : 1) * (hasTrait(s, 'social') ? 1.4 : 1);
    if (tv) opts.push({ sc: 26 * vikt, a: { ...A.use(tv, 'tv'), ft: 1 } });
    const t = pick(L), r = rel(s, t), C = SOCIAL.filter(D => D.req(r, s, t) && !D.set && !D.noAuto && D.f > 0 && !['flytta', 'hejda', 'brak', 'slut'].includes(D.id)), F = typeof sxRecent === 'function' ? C.filter(D => !sxRecent(r, D.id)) : C;
    if (F.length) opts.push({ sc: 24 * vikt, a: { ...A.social(t, pick(F).id), ft: 1 } });
  };
  const _sa = startAction;
  startAction = function (s, a) {
    const r = _sa.apply(this, arguments);
    if (a && s.role === 'hh' && s.cur === a) { const g = a.it && ftGrupp(a.it); if (g) { const F = s.ftD && s.ftD.d === dayOf() ? s.ftD : (s.ftD = { d: dayOf(), n: {} }); F.n[g] = (F.n[g] || 0) + 1; } if (a.ft) { ftStund(s); const t = a.target && simById(a.target); if (t && t.role === 'hh') ftStund(t); } }
    return r;
  };
}

// ---- en pokal eller souvenir som ställts vid sängen (före v361) flyttas, så att alla kommer åt sin sida ------------------------------
function ftSangFri() {
  const sangar = G.objs.filter(o => OBJ[o.t].draw === 'bed' && !OBJ[o.t].kid && !o.hidden), vuxna = hh().filter(s => stageIdx(s) >= 2).length; let platser = 0; const spar = [];
  for (const b of sangar) withLv(objLv(b), () => { for (const sl of OBJ[b.t].use) { const A0 = slotAccess(b, sl); if (A0.some(([x, y]) => OCC[y] && inWalk(x, y) && !OCC[y][x])) platser++; else for (const [x, y] of A0) { const o = OCC[y] && objById(OCC[y][x]); if (o && ['pokal', 'souvenir'].includes(o.t)) spar.push(o); } } });
  if (platser >= vuxna || !spar.length) return 0; const o = spar[0], gx = o.x, gy = o.y, gr = o.r, lv = objLv(o), d = frontDoor();
  const klar = withLv(lv, () => {
    const cand = []; for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (roomAt(x, y) > 0 && Math.hypot(x - d[0], y - d[1]) > 2.2) for (let r = 0; r < 4; r++) if ((x !== gx || y !== gy) && canPlace(o.t, x, y, r).ok) cand.push([Math.hypot(x - gx, y - gy), x, y, r]);
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, x, y, r] of cand.slice(0, 40)) { o.x = x; o.y = y; o.r = r; rebuildWorld(); if (objReach(reachMap(), o) && !blocksOthers(o)) return true; }
    o.x = gx; o.y = gy; o.r = gr; rebuildWorld(); return false;
  });
  if (!klar) { removeObj(o); const extra = { ...o }; for (const k of ['id', 't', 'x', 'y', 'r', 'c', 'lv']) delete extra[k]; (G.inv = G.inv || []).push({ t: o.t, c: o.c, extra }); rebuildWorld(); }
  toast(`${OBJ[o.t].n} ${klar ? 'flyttades' : 'lades i förrådet'} så att alla kommer åt sängen.`, '🛏️'); return 1;
}
{ const _nd = newDay; newDay = function () { const r = _nd.apply(this, arguments); try { for (let i = 0; i < 3 && ftSangFri(); i++); } catch (e) { console.warn('säng', e); } return r; }; }
