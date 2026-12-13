/* Liv_Sim 2 – stadsmotorn (steg 3 av den levande staden): staden förändras efter hur det faktiskt går.
   En gång om dagen läser motorn stadens puls (stadspuls.js) och NPC:ernas mål (npcmal.js) och fattar beslut efter
   reglerna i SM. Den tar över de slumpade förändringarna i stad.js:
   - butiker stänger när kassan gått minus länge, och en ledig lokal tas av en NPC som sparat till eget företag
     eller av en butikskedja som väljer det stan saknar (efter årstiden)
   - nya hus byggs bara när folk trivs och ekonomin är god (annars står tomterna tomma)
   - varje stadsdel har ett skick som långsamt följer trivseln: skräp och klottrade elskåp när det går dåligt,
     blomlådor och nya papperskorgar när det går bra, och husen målas om oftare där folk trivs
   Högst SM.stora stora förändringar per vecka, så att staden inte blir kaotisk. Allt stort sparas i G.stad.kr
   (stadskrönikan, steg 4). */
'use strict';

// ---- reglerna ----------------------------------------------------------------------------------------------
const SM = {
  stora: 2, vecka: 7,                          // högst 2 stora förändringar per 7 dagar
  minOppen: 14, stangKassa: -50, stangDagar: 10, // en butik som haft öppet minst 14 dagar stänger om kassan i snitt gått mer än 50 kr minus per dag de senaste 10 dagarna
  ledigMin: 7, ledigMax: 14,                    // en ledig lokal står tom 7–14 dagar innan en kedja tar den (så att familjen hinner ta den)
  flyttMin: 45, flyttChans: .006, svagKassa: 40, svagChans: .015, // efter 45 dagar kan en butik stänga av andra skäl (pension, flytt, kontraktet), oftare om kassan är svag
  byggPaus: 12, byggTrivsel: 58, byggEko: 45, byggMinBef: 20, // nybygge: minst 12 dagar mellan byggen, folk trivs och har råd (eller stan krymper)
  skickFart: .08, skickMax: 1.5, skick0: 65,    // skicket följer trivseln med högst 1,5 per dag
  agarBonus: 1.25                                // en butik med en ägare från stan lockar vänner och grannar
};

function smState() { const S = stad(); S.mot = S.mot || []; S.kr = S.kr || []; S.skick = S.skick || {}; return S; }
const smStoraKvar = () => { const S = smState(), d = dayOf(); S.mot = S.mot.filter(x => d - x < SM.vecka); return SM.stora - S.mot.length; };
function smStor(e, t) { const S = smState(); S.mot.push(dayOf()); smKronika(e, t); }
function smKronika(e, t) { const S = smState(); S.kr.push({ d: dayOf(), e, t }); if (S.kr.length > 200) S.kr.splice(0, S.kr.length - 200); }
function smDirty() { if (typeof BLD !== 'undefined') BLD.list = null; if (typeof cityC !== 'undefined') cityC.prims = null; if (typeof stadDirty === 'function') stadDirty(); }

// ---- butikerna ----------------------------------------------------------------------------------------------
// en butikskedja väljer det som går bäst just nu: grundflöde, pris och årstid, inte samma som nyss stängde
function smButikTyp(u) {
  const taken = shops().map(x => x.type), se = seasonOf()[0];
  const L = Object.keys(SHOP_TYPES).filter(k => !taken.includes(k) && k !== u.last && SP_BUTIK[k])
    .map(k => [k, SP_BUTIK[k][0] * SP_BUTIK[k][1] * ((SP_SES[k] && SP_SES[k][se]) || 1) * (.7 + Math.random() * .6)]).sort((a, b) => b[1] - a[1]);
  return L.length ? L[0][0] : pick(Object.keys(SHOP_TYPES).filter(k => !taken.includes(k)));
}
function smOppna(u) {
  const d = dayOf(); u.type = smButikTyp(u); u.phase = 'open'; u.since = d; u.until = d + 30; delete u.agare; delete u.smLedig;
  const N = SHOP_TYPES[u.type];
  news('🎈', nvar('oppning', [`Nyöppning på Butiksgatan: ${N.n} slår upp dörrarna idag! ${N.desc}`, `Ballonger och bandklippning när ${N.n} öppnade på Butiksgatan. ${N.desc}`, `${N.n} har öppnat på Butiksgatan och bjuder de första kunderna på kaffe.`]));
  smKronika(N.e, `${N.n} öppnade på Butiksgatan.`); smDirty();
}
// en lokal har blivit ledig: den står tom några dagar, och familjen får veta det (foretag.js)
function smLedig(u) {
  u.smLedig = 1; u.last = u.type; u.until = dayOf() + SM.ledigMin + rnd(SM.ledigMax - SM.ledigMin + 1); delete u.smStang;
  if (typeof ftgMin === 'function' && !ftgMin()) notify(`🏪 En butikslokal på Butiksgatan står ledig. Vill ni starta eget företag? Telefonen: Jobb → Eget företag (i ca ${u.until - dayOf()} dagar).`);
}
function smButikDag() {
  const d = dayOf();
  shops().forEach((u, i) => {
    const k = 'butik' + (i + 1), T = SHOP_TYPES[u.type];
    if (u.phase === 'open') {
      if (u.smStang) return;
      if (u.spel) { u.until = Math.max(u.until, d + 3); return; }   // familjens butik (foretag.js): familjen bestämmer själv
      const dagar = Math.min(SM.stangDagar, d - u.since), kassa = dagar >= 5 ? spKassa(k, dagar) : 0;
      if (d - u.since >= SM.minOppen && kassa < SM.stangKassa && spTrend(k) < 1.05 && smStoraKvar() > 0) {
        u.smStang = 1; u.until = d + 2;   // stad.js gör slutrea i två dagar och stänger sedan
        const n = u.agare && npcById(u.agare), why = `Kassan har gått minus i flera veckor (ca ${Math.round(-kassa)} kr om dagen).`;
        smStor('🔒', `${T.n} gick inte runt och stängde.${n ? ' Ägaren var ' + n.name + ' ' + n.sur + '.' : ''}`);
        if (n) { news('😞', `${n.name} måste stänga ${T.n}. Det kom för få kunder.`); if (typeof nlSet === 'function') { nlSet(n, 'nedstamd'); nlStep(n, '😞', `Fick stänga ${T.n}`, true); } n.nb.ekonomi = clamp(n.nb.ekonomi - 30, 0, 100); }
        if (typeof nlLog === 'function') nlLog('🔒', `${T.n} stänger. ${why}`, n ? [n.id] : [], 'varld');
      } else if (d - u.since >= SM.flyttMin && smStoraKvar() > 0 && (u.agare && !npcById(u.agare) || chance(SM.flyttChans + (spKassa(k, 28) < SM.svagKassa ? SM.svagChans : 0)))) {
        // andra skäl att stänga: ägaren har flyttat eller går i pension, butiken flyttar, kontraktet går ut
        const n = u.agare && npcById(u.agare), gone = u.agare && !n;
        const why = gone ? 'Ägaren har flyttat från stan.' : n && n.stage === 'aldre' ? `${n.name} går i pension.` : pick(['Butiken flyttar till en större lokal i grannstaden.', 'Hyreskontraktet gick ut och förnyades inte.', 'Kedjan samlar sina butiker i köpcentret utanför stan.', 'Ägaren vill prova något nytt.']);
        u.smStang = 1; u.until = d + 2;
        smStor('🔒', `${T.n} stängde. ${why}`);
        news('🔒', `${T.n} stänger om två dagar. ${why}`);
        if (n) { nlStep(n, '🔒', `Stängde ${T.n}`, true); delete u.agare; }
      } else u.until = Math.max(u.until, d + 3);   // ingen slumpad slutrea: bara motorns regler avgör
    } else if (u.phase === 'ledig') {
      if (!u.smLedig) smLedig(u);
      if (d >= u.until) { if (!(typeof malLokal === 'function' && malLokal(u))) smOppna(u); else { delete u.smLedig; smKronika('🏪', `${SHOP_TYPES[u.type].n} öppnade på Butiksgatan. Ägaren kommer från stan.`); } }
    }
  });
}
{
  const _sd = shopDay;
  shopDay = function () {
    try { smButikDag(); } catch (e) { console.warn('stadsmotor', e); }
    _sd.apply(this, arguments);
    // en butik som just stängt står tom några dagar
    try { for (const u of shops()) if (u.phase === 'ledig' && !u.smLedig) smLedig(u); } catch (e) { }
  };
}
// en butik med en ägare från stan lockar vänner och grannar
{ const _sb = spBas; spBas = function (k, d) { const v = _sb.apply(this, arguments); try { const i = k.startsWith('butik') ? +k.slice(5) - 1 : -1, u = i >= 0 && shops()[i]; return u && u.agare ? v * SM.agarBonus : v; } catch (e) { return v; } }; }

// ---- nya hus: bara när folk trivs och har råd ------------------------------------------------------------------------
function smByggOk() {
  const S = smState(), L = S.h.slice(-7), C = city(), d = dayOf();
  if (C.build || d - (S.byggD ?? -99) < SM.byggPaus || smStoraKvar() <= 0 || !freeSlots().length) return false;
  const del = Object.keys(S.a), triv = del.length ? del.reduce((a, A) => a + spTrivsel(A), 0) / del.length : 50, eko = L.length ? L.reduce((a, x) => a + x.eko, 0) / L.length : 50;
  return G.npcs.length < SM.byggMinBef || (triv >= SM.byggTrivsel && eko >= SM.byggEko);
}
{
  const _bd = buildDay;
  buildDay = function () {
    const C = city(), had = !!C.build, d = dayOf();
    if (!had && !smByggOk()) C.lastBuild = Math.max(C.lastBuild ?? -9, d - 3);   // stad.js startar bara ett bygge 4 dagar efter det senaste
    _bd.apply(this, arguments);
    if (!had && C.build) { const S = smState(); S.byggD = d; smStor('🏗️', 'Ett nytt hus började byggas. Stan växer när folk trivs och har råd.'); }
    if (had && !C.build) smKronika('🏡', 'Ett nybyggt hus stod klart och en ny familj flyttade in.');
  };
}

// ---- stadsdelarnas skick ------------------------------------------------------------------------------------------
const SM_DEL_N = { centrum: 'Centrum', villa: 'Villaområdet', utkant: 'Utkanten', park: 'Stadsparken' };
function smSkickDag() {
  const S = smState();
  for (const A of Object.keys(S.a)) {
    const v = S.skick[A] ?? SM.skick0, mal = spTrivsel(A), nv = v + clamp((mal - v) * SM.skickFart, -SM.skickMax, SM.skickMax);
    S.skick[A] = Math.round(nv * 10) / 10;
    // när skicket tydligt passerat en gräns blir det en nyhet (tröghet på 3 poäng, så att det inte växlar fram och tillbaka)
    S.sg = S.sg || {}; const g0 = S.sg[A] ?? Math.floor(v / 15), g1 = nv >= (g0 + 1) * 15 + 3 ? g0 + 1 : nv < g0 * 15 - 3 ? g0 - 1 : g0;
    S.sg[A] = g1;
    if (g0 !== g1) {
      const nm = SM_DEL_N[A] || A, upp = g1 > g0;
      const t = upp ? (nv >= 70 ? `${nm} blomstrar: nya blomlådor och rena gator. Folk trivs.` : `Det blir bättre i ${nm}. Någon har plockat skräp och tvättat bort klotter.`)
        : (nv < 40 ? `${nm} förfaller: skräp på gatorna och klotter på elskåpen. Grannarna är missnöjda.` : `Det har blivit stökigare i ${nm}. Papperskorgarna töms inte lika ofta.`);
      news(upp ? '🌷' : '🗑️', t); smKronika(upp ? '🌷' : '🗑️', t); smDirty();
    }
  }
}
// husen målas om oftare där folk trivs
{ const _rd = renoDay; renoDay = function () { const C = city(), S = smState(), sk = Object.values(S.skick); const m = sk.length ? sk.reduce((a, b) => a + b, 0) / sk.length : SM.skick0; if (C.reno || chance(clamp(m / 75, .2, 1.2))) _rd.apply(this, arguments); }; }

// ---- det som syns: skräp, klottrade elskåp, blomlådor och papperskorgar längs gatorna ------------------------------------
Object.assign(DRAW, {
  smLitter(B, o, D, col) {
    B.box(.15, .3, 0, .42, .38, 13, '#2e2e36'); B.ball(.36, .48, 13, .06, '#2e2e36');
    B.cyl(.7, .4, 0, .06, 6, '#e2553f'); B.cyl(.72, .7, 0, .06, 6, '#b9c0cc'); B.box(.45, .72, 0, .3, .2, 1, '#f4f1ea');
  },
  smCabinet(B, o, D, col) {
    const tags = o.kl ? [{ f: 'front', fn: (c, P) => { c.lineWidth = 2.2; c.lineCap = 'round'; for (const [i, k] of [[0, '#ff5fa2'], [1, '#3fd6c8'], [2, '#f6d02a']]) { const a = P(.28 + i * .14, .72, 8 + i * 6), b = P(.4 + i * .14, .72, 18 + i * 4); c.strokeStyle = k; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + 6, a[1] - 9, b[0], b[1]); c.stroke(); } } }] : [];
    B.box(.2, .3, 0, .6, .42, 30, col, tags); B.box(.17, .27, 30, .66, .48, 2, shade(col, -.15));
  },
  smPlanter(B, o, D, col) {
    B.box(.05, .2, 0, 1.9, .6, 13, col, [B.rect('front', .05, .8, 1.95, .8, 4, 5, shade(col, -.2), { s: 0 }), B.rect('front', .05, .8, 1.95, .8, 8, 9, shade(col, -.2), { s: 0 })]);
    B.box(.1, .25, 13, 1.8, .5, 1, '#6b4a33');
    for (let i = 0; i < 6; i++) B.ball(.25 + i * .3, .45 + (i % 2) * .12, 14, .08, ['#ff7eb6', '#f6d04d', '#e2553f', '#a05bd6', '#fff', '#ff9f43'][(i + (o.c || 0)) % 6]);
  }
});
Object.assign(OBJ, {
  skrap: { n: 'Skräp', cat: 'ute', pr: 0, w: 1, d: 1, b: 0, draw: 'smLitter', cols: ['#2e2e36'], nobuy: 1, d2: 'Sopsäckar och burkar som ingen plockat upp.' },
  klotterskap: { n: 'Klottrat elskåp', cat: 'ute', pr: 0, w: 1, d: 1, b: 1, draw: 'smCabinet', cols: ['#9aa3b0', '#7f8f84'], nobuy: 1, d2: 'Elskåp fullt med klotter.' },
  blomlada: { n: 'Blomlåda', cat: 'ute', pr: 650, w: 2, d: 1, b: 2, draw: 'smPlanter', cols: ['#a8703f', '#7d8796', '#c98d5a'], d2: 'Upphöjd låda i trä full med sommarblommor.' }
});
// platser längs gatorna (på gräskanten utanför trottoaren) i varje stadsdel, i en bestämd ordning
const SM_SPOTS = (() => {
  let busy = []; try { busy = BLD_LAYOUTS.natur().yard.map(o => [o[1] + .5, o[2] + .5]); } catch (e) { }
  const out = {}, ok = (x, y) => {
    if (HOME_SLOTS.some(L => x >= L.x0 - 1 && x <= L.x1 + 1 && y >= L.y0 - 1 && y <= L.y1 + 1)) return false;   // inte på villatomterna
    if (busy.some(([a, b]) => Math.abs(a - x) < 1.6 && Math.abs(b - y) < 1.6)) return false;                  // inte vid lyktor och gatuträd
    if (x < CB.x0 + 2 || x > CB.x1 - 2 || y < RY_MIN - 1 || y > CB.y1 - 2) return false;
    if (x >= -2 && x <= W + 1 && y >= -2 && y <= 13) return false;   // inte vid familjens tomt
    if (typeof inLake === 'function' && inLake(x, y, 2)) return false;
    if (typeof inServiceLot === 'function' && inServiceLot(x, y)) return false;
    for (const k in PLACES) { const P = PLACES[k]; if (!P.w) continue; const L = P.lot || [P.x - 2, P.y - 2, P.x + P.w + 2, P.y + P.d + 2]; if (x >= L[0] - 1 && x <= L[2] + 1 && y >= L[1] - 1 && y <= L[3] + 1) return false; }
    return !isRoadX(Math.floor(x)) && !isRoadY(Math.floor(y)) && !isWalkX(Math.floor(x)) && !isWalkY(Math.floor(y));
  };
  const all = [], add = (x, y) => { if (!ok(x, y) || all.some(([a, b]) => Math.abs(a - x) < 3 && Math.abs(b - y) < 3)) return; const A = areaAt(x, y); if (!A) return; all.push([x, y]); (out[A.k] = out[A.k] || []).push([x, y]); };
  for (const r of RX) for (let y = RY_MIN + 3; y < RY_MAX; y += 2.5) for (const x of [r - 2.2, r + 5.2]) add(x, y);
  for (const r of RY) for (let x = RX_MIN + 3; x < RX_MAX; x += 2.5) for (const y of [r - 2.2, r + 5.2]) add(x, y);
  for (const k in out) out[k].sort((p, q) => hash(p[0] * 3, p[1] * 7) - hash(q[0] * 3, q[1] * 7));
  return out;
})();
Object.assign(BLD_LAYOUTS, {
  stadsmotor: () => {
    const yard = [], S = G && G.stad && G.stad.skick ? G.stad.skick : {};
    for (const [A, L] of Object.entries(SM_SPOTS)) {
      const sk = S[A] ?? SM.skick0, n = Math.min(L.length, Math.round(Math.abs(sk - 55) / 4));
      for (let i = 0; i < n; i++) {
        const [x, y] = L[i];
        if (sk < 55) yard.push(i % 3 === 1 ? ['klotterskap', x - .5, y - .5, 0, 0, { kl: 1 }] : ['skrap', x - .5, y - .5, 0, 0]);
        else yard.push(i % 3 === 1 ? ['papperskorg', x - .5, y - .5, 0, 0] : ['blomlada', x - 1, y - .5, (x | 0) % 2, i % 3]);
      }
    }
    return bldMake({ id: 'stadsmotor', ref: { k: 'deco' }, x: 0, y: 0, w: 0, d: 0, walls: false, seed: 35, yard });
  }
});

// ---- en gång om dagen -------------------------------------------------------------------------------------------
{ const _nd = newDay; newDay = function () { _nd.apply(this, arguments); try { smSkickDag(); } catch (e) { console.warn('stadsmotor', e); } }; }
function smRapport() { const S = smState(); return { skick: { ...S.skick }, kr: S.kr.slice(-15).map(x => `dag ${x.d}: ${x.e} ${x.t}`), butiker: shops().map(u => `${u.type}:${u.phase}${u.agare ? ' (ägare ' + u.agare + ')' : ''}`), bef: G.npcs.length, bygge: !!city().build }; }
