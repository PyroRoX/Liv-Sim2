/* Liv_Sim 2 – NPC-liv steg 4: rykten.
   Ett rykte handlar om en person (och ibland en till), har en sorts innehåll, är sant eller falskt och har
   en "saftighet". Rykten föds ur sådant som faktiskt hänt (minnen från steg 3): gräl, obetalda lån, lögner,
   förälskelser, vad familjen gjort mot grannar. Oärliga grannar kan också hitta på elaka rykten, men bara om
   någon de är ovänner med. Ryktena sprids när folk träffas, helst mellan vänner och oftare av sociala
   personer. På vägen kan de förvrängas och bli värre. Den som tror på ett rykte ändrar sin syn på personen
   det handlar om, även om det är någon i familjen. */
'use strict';

// sorter: t = texten i tre versioner (mild → förvrängd → värst), v = bra/dåligt för den det handlar om,
// saft = hur saftigt, p = chans att någon börjar prata om det
const NL_RY = {
  obetalt: { v: -1, saft: 60, p: .7, t: ['{a} lånade pengar av {b} och betalade aldrig tillbaka', '{a} är skyldig {b} massor av pengar', '{a} lurar folk på pengar'] },
  ljog: { v: -1, saft: 45, p: .6, t: [['{a} ljög för {b}', '{a} lurade {b} med en vit lögn', '{a} sa en sak till {b} och gjorde en annan'], ['{a} ljuger hela tiden', '{a} hittar på saker för att verka bättre', '{a} har aldrig hållit ett löfte'], 'Man kan inte lita på ett ord {a} säger'] },
  gral: { v: -1, saft: 30, p: .1, t: [['{a} och {b} grälade', '{a} och {b} bråkade om parkeringen', '{a} och {b} tjafsade högljutt i trapphuset', '{a} och {b} har slutat hälsa på varandra'], ['{a} skrek på {b}', '{a} smällde igen dörren mitt framför {b}', '{a} skällde ut {b} inför halva gatan'], ['{a} och {b} slogs nästan', '{a} och {b} fick skiljas åt av grannarna']] },
  fiende: { v: -1, saft: 45, p: .45, t: [['{a} och {b} är fiender', '{a} och {b} går över gatan för att slippa mötas'], ['{a} hatar {b}', '{a} pratar illa om {b} så fort hen får chansen'], '{a} har svurit att hämnas på {b}'] },
  karlek: { v: 0, saft: 55, p: .5, t: ['{a} är kär i {b}', '{a} och {b} träffas i hemlighet', '{a} och {b} ska visst gifta sig'] },
  trost: { v: 1, saft: 20, p: .35, t: ['{a} tröstade {b} när det var tungt', '{a} ställer alltid upp för sina vänner', '{a} är den snällaste i hela kvarteret'] },
  spel_elak: { v: -1, saft: 50, p: .6, t: ['{a} var elak mot {b}', '{a} förolämpade {b} inför alla', '{a} är en riktig mobbare'] },
  spel_bra: { v: 1, saft: 25, p: .45, t: ['{a} var jättesnäll mot {b}', '{a} är en riktigt omtänksam granne', 'Alla tycker om {a}'] },
  flort: { v: -1, saft: 80, p: .8, t: ['{a} flörtade med {b} fast hen är upptagen', '{a} och {b} kysste varandra', '{a} är otrogen'] },
  pahitt: { v: -1, saft: 50, p: 1, t: [['{a} snattar i affären', '{a} har åkt fast för snatteri', '{a} har stulit från grannarna'], ['{a} fuskar på jobbet', '{a} höll på att få sparken', '{a} har fått sparken'], ['{a} pratar skit om alla grannar', '{a} hatar hela kvarteret', '{a} vill att alla ska flytta härifrån']] }
};
// vilka minnen som kan bli rykten, och vem ryktet handlar om (a) och vem mer som är inblandad (b)
const NL_RY_FROM = { obetalt: 'om', ljog: 'om', gral: 'het', fiende: 'het', karlek: 'om', trost: 'om', spel_elak: 'om', spel_bra: 'om' };
const NL_RY_MAX = 40, NL_RY_LIFE = 10 * 1440;
NL_MK.rykte = { e: '🗣️', v: 0, s: 20 };
NL_MK.skvlogn = { e: '🐍', v: -1, s: 35 };

function nlRys() { const W = nl(); if (!W.ry) W.ry = []; return W.ry; }
const nlP2 = id => npcById(id) || simById(id);
function nlRyTxt(R, ver = R.ver || 0) {
  const T = NL_RY[R.k], a = nlP2(R.a), b = R.b != null ? nlP2(R.b) : null;
  let t = R.k === 'pahitt' ? T.t[R.var || 0][ver] : T.t[ver];   // påhitt: flera historier med tre nivåer var
  if (Array.isArray(t)) t = t[(R.alt || 0) % t.length];   // flera formuleringar på samma nivå
  return t.replace(/\{a\}/g, a ? a.name : 'någon').replace(/\{b\}/g, b ? b.name : 'någon');
}
// ett nytt rykte. Den som startar det känner till det, och de inblandade vet redan vad som hänt.
function nlRyStart(k, a, b, src, sann = true, extra = {}) {
  const L = nlRys(), T = NL_RY[k]; if (!T || !a) return null;
  const bid = b ? b.id : null, sym = ['gral', 'fiende', 'karlek'].includes(k);
  if (L.some(R => R.k === k && G.t - R.t < 3 * 1440 && ((R.a === a.id && R.b === bid) || (sym && R.a === bid && R.b === a.id)))) return null;
  const W = nl(); W.ryN = (W.ryN || 0) + 1;
  const R = { id: W.ryN, k, a: a.id, b: b ? b.id : null, sann, saft: T.saft, v: T.v, t: G.t, src: src ? src.id : null, hord: {}, alt: rnd(6), ...extra };
  for (const x of [a, b, src]) if (x) R.hord[x.id] = { t: G.t, ver: 0, tror: 1, fran: null };
  L.unshift(R); if (L.length > NL_RY_MAX) L.length = NL_RY_MAX;
  return R;
}
// minnen från steg 3 kan bli rykten
{
  const _rm = nlRemember;
  nlRemember = function (holder, om, k, txt, mul) {
    const m = _rm.apply(this, arguments);
    try {
      const how = NL_RY_FROM[k]; if (!m || !how || !om || holder === om) return m;
      const o = typeof om === 'object' ? om : nlP2(om); if (!o) return m;
      if (k === 'spel_bra' && m.s < 30) return m; // bara riktigt snälla saker blir prat
      if (!chance(NL_RY[k].p * (.7 + (holder.pers ? holder.pers.social : 50) / 170))) return m;
      let a = o, b = holder;
      if (how === 'het') { const ta = (o.pers || {}).temperament ?? 50, tb = (holder.pers || {}).temperament ?? 50; if (tb > ta) { a = holder; b = o; } }
      if (k === 'karlek' && chance(.5)) { a = holder; b = o; }
      nlRyStart(k, a, b, holder, true);
    } catch (e) { console.warn(e); }
    return m;
  };
}
// familjen flörtar med en granne fast någon i familjen redan är ihop med någon annan
{
  const _af = sxAfter;
  sxAfter = function (a, b, D, r, ok) {
    _af.apply(this, arguments);
    try {
      if (!D || !ok) return;
      const npc = nlIsNpc(b) ? b : nlIsNpc(a) ? a : null, s = npc === b ? a : b; if (!npc || !s) return;
      if (D.g === 'Romantisk' && partnersOf(s).some(id => id !== npc.id) && chance(.6)) nlRyStart('flort', s, npc, npc, true);
      // grannen berättar ett rykte för den i familjen hen pratar med
      if (s.role === 'hh' && !D.mean && chance(.3)) nlRyTell(npc, s);
    } catch (e) { console.warn(e); }
  };
}

// ---- spridning ----------------------------------------------------------------------------------------------
// talaren väljer det saftigaste ryktet hen tror på och som lyssnaren inte hört (och som inte handlar om lyssnaren)
function nlRyPick(sp, li) {
  let best = null, bv = 0;
  for (const R of nlRys()) {
    const h = R.hord[sp.id]; if (!h || !h.tror || R.hord[li.id] || R.a === li.id || R.b === li.id || G.t - R.t > NL_RY_LIFE) continue;
    // man skvallrar inte gärna om sina egna vänner, och hellre om dem man ogillar
    const fa = (G.rels[relKey(sp.id, R.a)] || {}).f || 0, v = R.saft * (1 + (h.ver || 0) * .2) - (R.v < 0 ? fa * .4 : -fa * .2) + Math.random() * 15;
    if (v > bv) { bv = v; best = R; }
  }
  return best;
}
function nlRyHear(R, sp, li) {
  const h = R.hord[sp.id]; let ver = h.ver || 0, saft = R.saft;
  // förvrängning: oärliga och temperamentsfulla gör historien värre
  const P = sp.pers || { arlig: 60, temperament: 50 };
  if (ver < 2 && chance(.04 + (100 - P.arlig) / 600 + P.temperament / 1500)) ver++;
  const sub = nlP2(R.a); if (!sub) return null;
  const rs = rel(li, sp), rsub = rel(li, sub), L = li.pers || { nyfiken: 50 };
  // tror lyssnaren på det?
  let p = .5 + rs.f / 220 + (L.nyfiken - 50) / 300 + ver * .05;
  if (R.v < 0 && rsub.f > 40) p -= .25; // man vill inte tro illa om sina vänner
  if (R.v < 0 && rsub.f < -15) p += .2; // men gärna om sina ovänner
  // ett påhittat rykte kan genomskådas av den som känner personen väl
  if (!R.sann && (rsub.k || 0) > 45 && chance(.2 + (rsub.k - 45) / 120)) {
    R.hord[li.id] = { t: G.t, ver, tror: 0, fran: sp.id, avsl: 1 };
    rs.f = clamp(rs.f - 8, -100, 100);
    if (nlIsNpc(li)) nlRemember(li, sp, 'skvlogn', `${sp.name} sprider lögner om ${sub.name}`);
    return 'avslöjat';
  }
  const tror = chance(clamp(p, .1, .92)) ? 1 : 0;
  R.hord[li.id] = { t: G.t, ver, tror, fran: sp.id };
  rs.k = Math.min(100, (rs.k || 0) + 1); rs.f = clamp(rs.f + 1, -100, 100); // skvaller för folk närmare varandra
  if (!tror) return 'tvivlar';
  // åsikten om den det handlar om ändras
  let v = R.v;
  const partner = (R.k === 'karlek' || R.k === 'flort') && partnersOf(sub).includes(li.id) && R.b !== li.id;
  if (partner) v = -2.5; // svartsjuka: det här handlar om ens egen partner
  if (v) {
    const d = v * (saft / 11) * (1 + ver * .25) * .6;   // dämpat (balans del 4): rykten gav fler ovänskaper än vänskaper
    rsub.f = clamp(rsub.f + d, -100, 100);
    if (nlIsNpc(li)) { const m = nlRemember(li, sub, 'rykte', `Hörde att ${nlRyTxt(R, ver).replace(/^Man kan inte lita på ett ord (\S+) säger/, 'man inte kan lita på ett ord $1 säger').replace(/^Alla/, 'alla')}`, saft / 55 * (1 + ver * .3) * (partner ? 2 : 1)); if (m) m.v = Math.sign(v); }
    if (nlIsNpc(li) && nlIsNpc(sub)) nlCheck(li, sub, rsub, 'efter ett rykte');
  }
  if (partner && nlIsNpc(li)) nlLog('💔', `${nlName(li)} har hört ryktet om ${sub.name} och ${nlP2(R.b) ? nlP2(R.b).name : 'någon annan'}.`, [li.id, sub.id], 'svartsjuka');
  // när många tror på ryktet hamnar det i kvarterets logg
  const n = Object.values(R.hord).filter(x => x.tror && x.fran != null).length;
  const LK = nl().ryLogK || (nl().ryLogK = {});   // samma sorts rykte i loggen högst var femte dag
  if (n >= 4 && !R.loggat && saft + ver * 12 >= 45 && !(G.t - (LK[R.k] ?? -1e9) < 5 * 1440)) { R.loggat = 1; LK[R.k] = G.t; nlLog('🗣️', `Ryktet går: "${nlRyTxt(R, ver)}"`, [R.a], 'rykte'); }
  return 'tror';
}
// i möten mellan grannar
{
  const _mt = nlMeet;
  nlMeet = function (a, b, w = 1, ctx) {
    const gral = _mt.apply(this, arguments);
    try {
      if (gral || !a || !b || a === b || stageIdx(a) < 2 || stageIdx(b) < 2) return gral;
      const r = rel(a, b);
      for (const [sp, li] of [[a, b], [b, a]]) {
        const P = sp.pers || { social: 50 }, trust = r.f > 35 ? 1.5 : r.f > 5 ? .8 : .2;
        if (!chance((.12 + P.social / 220) * trust * w)) continue;
        const R = nlRyPick(sp, li); if (R) nlRyHear(R, sp, li);
      }
    } catch (e) { console.warn(e); }
    return gral;
  };
}
// en granne berättar ett rykte för någon i familjen
function nlRyTell(npc, s) {
  const R = nlRyPick(npc, s); if (!R) return null;
  const res = nlRyHear(R, npc, s), ver = R.hord[s.id] ? R.hord[s.id].ver : 0;
  if (res && !QUIET) toast(`${npc.name} viskar: "${nlRyTxt(R, ver)}" ${res === 'tror' ? '😮' : '🤔'}`, '🗣️', s);
  return res;
}
// påhitt: oärliga grannar hittar på saker om sina ovänner. Gamla rykten dör ut.
function nlRyHour() {
  for (const n of nlAgents()) {
    if (!n.pers || n.pers.arlig > 40 || !chance(.02 + (40 - n.pers.arlig) / 1500)) continue;
    const foe = [...G.npcs, ...hh()].filter(x => x !== n && stageIdx(x) >= 2).find(x => { const r = G.rels[relKey(n.id, x.id)]; return r && r.f <= -20 && (r.k || 0) > 15; });
    if (foe) nlRyStart('pahitt', foe, null, n, false, { var: rnd(3) });
  }
  const L = nlRys(); for (let i = L.length - 1; i >= 0; i--) if (G.t - L[i].t > NL_RY_LIFE + 3 * 1440 || !nlP2(L[i].a) || (L[i].b != null && !nlP2(L[i].b))) L.splice(i, 1);
}
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    try { if (Math.floor(G.t) % 60 === 45) nlRyHour(); } catch (e) { console.warn(e); }
  };
}

// ---- visa ---------------------------------------------------------------------------------------------------
function nlRyHtml(list) {
  return list.map(R => {
    const H = Object.values(R.hord), heard = H.filter(h => h.fran != null).length, tror = H.filter(h => h.fran != null && h.tror).length, mx = Math.max(0, ...H.map(h => h.ver || 0));
    const sp = '🌶️'.repeat(R.saft >= 60 ? 3 : R.saft >= 40 ? 2 : 1);
    return `<div><span>${R.v > 0 ? '💐' : R.v < 0 ? '🗣️' : '💞'}</span><p>"${esc(nlRyTxt(R, mx))}"${mx ? ' <small>(förvrängt)</small>' : ''}<br><small>${sp} · ${heard} har hört det, ${tror} tror på det · ${R.sann ? '✔️ sant i grunden' : '✖️ påhittat'}</small></p><small>dag ${dayOf(R.t) + 1}</small></div>`;
  }).join('');
}
{
  const _th = nlTabHtml;
  nlTabHtml = function () {
    const L = nlRys().filter(R => G.t - R.t < NL_RY_LIFE).slice(0, 10);
    return _th.apply(this, arguments) + `<h4>🗣️ Rykten i kvarteret</h4>${L.length ? `<div class="news">${nlRyHtml(L)}</div>` : '<p class="sub">Inga rykten just nu.</p>'}`;
  };
}
if (typeof sxRelModal === 'function') {
  const _rm = sxRelModal;
  sxRelModal = function (s, o) {
    _rm.apply(this, arguments);
    if (!o || !s) return;
    // vad o har hört om s
    const L = nlRys().filter(R => R.a === s.id && R.hord[o.id] && R.hord[o.id].fran != null);
    if (!L.length) return;
    const anchor = [...document.querySelectorAll('#mbox h4')].find(h => /Intressen/.test(h.textContent)); if (!anchor) return;
    anchor.insertAdjacentHTML('beforebegin', `<h4>🗣️ Rykten ${esc(o.name)} har hört om ${esc(s.name)}</h4><div class="nlms col">${L.map(R => { const h = R.hord[o.id]; return `<span class="nlm ${R.v < 0 ? 'neg' : 'pos'}">"${esc(nlRyTxt(R, h.ver))}" – ${h.avsl ? 'genomskådade lögnen' : h.tror ? 'tror på det' : 'tvivlar'}</span>`; }).join('')}</div>`);
  };
}
