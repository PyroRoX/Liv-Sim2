/* Liv_Sim 2 – Heliga Kors kyrka och kyrkogården (i stil med kyrkan i Ronneby): vitkalkat långhus med rött tegeltak,
   högt torn med kopparspira och en kyrkogård med stenmur, lindar och grusgångar.
   Alla som dör i världen begravs här (familjen och stadens invånare). Gamla gravstenar på tomten flyttas hit.
   Här finns också gravbesök, begravning och vigsel i kyrkan, gudstjänst, julbön och påskmässa, och kyrkklockor.
   Byggnaden är en layout i BLD_LAYOUTS och möblerna är poster i OBJ och DRAW. */
'use strict';

// ---- platsen -----------------------------------------------------------------------------------------
Object.assign(PLACES, {
  kyrka: { n: 'Heliga Kors kyrka', e: '⛪', open: [7, 21], x: 107, y: -45, w: 14, d: 7, lot: [99, -51, 131, -30],
    desc: 'Vitkalkad kyrka med tegeltak och kopparspira. Kyrkogård, gudstjänst på söndagar, begravning och vigsel.' }
});
SERVICE_LOTS.push(PLACES.kyrka.lot);   // skogen växer inte på kyrkogården
ARROW_Z.kyrka = 330;

// ---- tillståndet (G.kyrka) ----------------------------------------------------------------------------
// graves: [{ n: namn, d: dag, a: ålder, k: 'hh' | 'npc' | 'old', id, st: stil, c: färg, fl: dag med blommor, lj: dag med ljus }]
// ev: ceremonier i kyrkan [{ k: 'begr' | 'vigsel', day, h, n, sur, ids }]
function kyrka() { if (!G.kyrka) G.kyrka = { graves: [], ev: [], mig: 1 }; return G.kyrka; }
function kyrkaDirty() { if (typeof BLD !== 'undefined') BLD.list = null; if (typeof cityC !== 'undefined') cityC.prims = null; }
const KY = { ring: -1 };
// gamla sparfiler: gravstenarna på tomten och i förrådet flyttas till kyrkogården (husdjurens gravar blir kvar hemma)
function kyrkaMigrate(s) {
  if (!s.kyrka) s.kyrka = { graves: [], ev: [] };
  const K = s.kyrka; K.graves = K.graves || []; K.ev = K.ev || [];
  if (!K.mig) {
    const pet = w => !w || w.includes('🐾');
    for (const o of (s.objs || []).filter(o => o.t === 'stenhog' && !pet(o.who))) K.graves.push({ n: o.who, d: null, k: 'old', st: o.id % 4, c: o.id % 3 });
    s.objs = (s.objs || []).filter(o => !(o.t === 'stenhog' && !pet(o.who)));
    if (Array.isArray(s.inv)) {
      for (const it of s.inv.filter(q => q.t === 'stenhog' && q.extra && !pet(q.extra.who))) K.graves.push({ n: it.extra.who, d: null, k: 'old', st: 1, c: 0 });
      s.inv = s.inv.filter(q => !(q.t === 'stenhog' && q.extra && !pet(q.extra.who)));
    }
    K.mig = 1;
  }
  kyrkaDirty();
}
// en ny grav på kyrkogården
function kyrkaBury(p, kind) {
  const K = kyrka(), id = p.id || 0;
  let a = 0; try { a = ageY(p); } catch (e) { }
  const g = { n: `${p.name} ${p.sur}`, d: dayOf(), a, k: kind, id, st: Math.floor(hash(id + 3, K.graves.length) * 4) % 4, c: Math.floor(hash(K.graves.length, id + 5) * 4) % 4 };
  K.graves.push(g); kyrkaDirty();
  if (typeof news === 'function' && kind === 'hh') news('⛪', `${g.n} har fått sin sista vila på kyrkogården vid Heliga Kors kyrka.`);
  return g;
}
// graven en familjemedlem kan besöka: familjens egna först, sedan nära vänner
function kyGraveFor(s) {
  const L = kyrka().graves, fam = L.filter(g => g.k === 'hh' || g.k === 'old');
  if (fam.length) return fam[fam.length - 1];
  return L.filter(g => g.k === 'npc' && g.id && (G.rels[relKey(s.id, g.id)] || {}).f >= 30).pop() || null;
}
// sorgen lättar: sorgestämningarna blir kortare
function kySoothe(s, f) { for (const m of s.moodlets || []) if (['sorg', 'sorg_granne', 'djur_sorg'].includes(m.k)) m.until = G.t + Math.max(0, m.until - G.t) * f; }

// ---- kyrkogårdens platser för gravar (lokala rutor från kyrkans hörn) -----------------------------------
// Kyrkan står på u 0–14, v 0–7 och tornet på u 14–17. Tomten är u -8–24, v -6–15 och gatan ligger vid v 15.
const KY_TREES = [[-6.6, 12.4, 'trad'], [21.4, 12.4, 'trad'], [-6.6, -4.6, 'gran'], [21.5, -2, 'trad'], [4.5, 12.6, 'trad'], [8.75, -4.5, 'gran'], [-6.6, 3.6, 'trad']];
const KY_FREE = [[-.8, -.8, 17.8, 7.8], [11.2, 7, 13.8, 15], [-8, 7.4, 24, 8.6], [17.8, 2.9, 24, 4.1], [14.6, 9.2, 17.6, 10.8], [18.6, -5.2, 22.8, -1.4], [9.6, 12, 14.6, 15]];
const KY_SLOTS = (() => {
  const out = [];
  for (let j = 0; j < 12; j++) for (let i = 0; i < 20; i++) {
    const u = -6.8 + i * 1.5, v = -4.8 + j * 1.6;
    if (u + 1 > 22.8 || v + 1 > 13.6) continue;
    if (KY_FREE.some(([a, b, c, d]) => u + 1 > a && u < c && v + 1 > b && v < d)) continue;
    if (KY_TREES.some(([tx, ty]) => Math.hypot(u + .5 - tx - .5, v + .5 - ty - .5) < 1.5)) continue;
    out.push([u, v]);
  }
  // de första gravarna hamnar nära grinden så att de syns från gatan
  return out.sort((p, q) => Math.hypot(p[0] - 12, p[1] - 10) - Math.hypot(q[0] - 12, q[1] - 10));
})();

// ---- möblerna och utomhussakerna ----------------------------------------------------------------------------
CAT.push(['kyrka', 'Kyrka', '⛪']);
const KY_WHITE = '#f6f3ec', KY_COPPER = '#4fa38a', KY_TILE = '#a8473a', KY_OAK = '#6b3f26';
const kyFlame = (B, u, v, z) => B.ball(u, v, z, .035, '#ffcf4a');
Object.assign(DRAW, {
  // kyrktornet: vitputsat torn med ljudgluggar, urtavla och en åttkantig kopparspira med kors
  churchtower(B, o, D, col) {
    B.box(0, 0, 0, 3, 3, 6, '#b9b2a6');
    const slit = (z0, z1) => [B.rect('front', 1.3, 2.9, 1.7, 2.9, z0, z1, '#3b3b48'), B.rect('right', 2.9, 1.3, 2.9, 1.7, z0, z1, '#3b3b48')];
    B.box(.1, .1, 6, 2.8, 2.8, 186, KY_WHITE, [
      ...slit(40, 66), ...slit(92, 114),
      B.rect('front', 1.05, 2.9, 1.95, 2.9, 132, 162, '#4a4a56'), B.rect('right', 2.9, 1.05, 2.9, 1.95, 132, 162, '#4a4a56'),
      B.rect('front', 0, 2.9, 2.9, 2.9, 6, 12, '#d9d3c6', { s: 0 }), B.rect('right', 2.9, 0, 2.9, 2.9, 6, 12, '#d9d3c6', { s: 0 }),
      { f: 'front', fn: (c, P) => {
        const [x, y] = P(1.5, 2.92, 174); c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = '#1f2a36'; c.fill(); c.strokeStyle = GOLD; c.lineWidth = 1.5; c.stroke();
        const hr = hourOf(), mn = Math.floor(G.t) % 60; c.strokeStyle = GOLD; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(hr / 12 * Math.PI * 2) * 5, y - Math.cos(hr / 12 * Math.PI * 2) * 5); c.moveTo(x, y); c.lineTo(x + Math.sin(mn / 60 * Math.PI * 2) * 7.5, y - Math.cos(mn / 60 * Math.PI * 2) * 7.5); c.stroke();
      } }]);
    B.box(0, 0, 192, 3, 3, 5, shade(KY_COPPER, -.1));
    B.cyl(1.5, 1.5, 197, 1.3, 26, KY_COPPER, { top: .9, cap: KY_COPPER });   // lanternin
    B.cyl(1.5, 1.5, 223, .9, 105, KY_COPPER, { top: .02, cap: KY_COPPER });   // spiran
    B.box(1.46, 1.46, 326, .08, .08, 26, GOLD); B.box(1.46, 1.28, 342, .08, .44, 4, GOLD);
  },
  // gravsten: fyra former (rundad, kors, låg bred och obelisk), namnet ingraverat, blommor och gravljus när någon varit där
  gravestone(B, o, D, col) {
    const st = (o.st | 0) % 4, nm = o.nm || '', day = typeof dayOf === 'function' ? dayOf() : 0;
    B.box(.12, .6, 0, .76, .36, 2, '#6f9e5c');   // planteringen framför stenen
    const txt = { f: 'front', fn: (c, P) => { const [x, y] = P(.5, .62, st === 2 ? 9 : 15); c.fillStyle = col === '#3b3b48' ? '#e8e4dc' : '#2e2e36'; c.font = '700 6px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText(nm, x, y); } };
    if (st === 0) { B.box(.18, .38, 0, .64, .22, 22, col, [txt]); B.box(.24, .38, 22, .52, .22, 3, col); B.box(.33, .38, 25, .34, .22, 2, col); }
    else if (st === 1) { B.box(.2, .4, 0, .6, .24, 5, shade(col, -.1)); B.box(.44, .45, 5, .12, .12, 34, col); B.box(.3, .45, 26, .4, .12, 6, col); }
    else if (st === 2) { B.box(.1, .4, 0, .8, .22, 15, col, [txt]); }
    else { B.box(.3, .38, 0, .4, .32, 6, shade(col, -.1)); B.box(.36, .44, 6, .28, .2, 28, col, [txt]); B.cyl(.5, .54, 34, .14, 7, col, { top: .01 }); }
    if (o.fl != null && day - o.fl < 6) for (const [u, k] of [[.3, 0], [.5, 1], [.7, 2]]) B.ball(u, .78, 2, .07, ['#e2553f', '#f6d04d', '#ff7eb6'][k]);
    if (o.lj != null && day - o.lj < 3) { B.box(.74, .66, 2, .1, .1, 8, '#c0392b'); kyFlame(B, .79, .71, 10); }
  },
  // kyrkogårdsmuren: vitkalkad stenmur med tegelkrön
  churchwall(B, o, D, col) { B.box(0, .3, 0, 2, .4, 15, col); B.box(-.02, .25, 15, 2.04, .5, 3, KY_TILE); },
  gatepost(B, o, D, col) { B.box(.25, .25, 0, .5, .5, 26, col); B.box(.2, .2, 26, .6, .6, 3, KY_TILE); B.ball(.5, .5, 29, .1, col); },
  // kyrkbänk: man sitter vänd mot altaret (åt -u)
  pew(B, o, D, col) {
    for (const v of [.05, 1.87]) B.box(.1, v, 0, .8, .08, 26, shade(col, -.12));
    B.box(.12, .1, 13, .62, 1.8, 3, col); B.box(.72, .1, 0, .14, 1.8, 36, col);
  },
  altar(B, o, D, col) {
    B.box(.1, .05, 0, .8, 1.9, 6, '#cfc6b8');
    B.box(.2, .15, 6, .65, 1.7, 26, KY_WHITE, [B.rect('right', .85, .35, .85, 1.65, 10, 30, col), B.rect('right', .85, .9, .85, 1.1, 14, 26, GOLD, { s: 0 })]);
    for (const v of [.4, 1.6]) { B.cyl(.45, v, 32, .05, 4, GOLD); B.cyl(.45, v, 36, .03, 12, '#fff'); kyFlame(B, .45, v, 48); }
    B.box(.43, .98, 32, .05, .05, 26, GOLD); B.box(.43, .85, 50, .05, .3, 3, GOLD);
  },
  // altartavlan på väggen bakom altaret (syns från kyrkans mitt)
  altarpiece(B, o, D, col) {
    B.box(0, .2, 26, .12, 2.6, 60, GOLD, [B.rect('right', .12, .4, .12, 2.6, 30, 82, col), B.rect('right', .12, 1.15, .12, 1.85, 38, 76, '#f4e1c1'),
      B.rect('right', .12, 1.45, .12, 1.55, 44, 72, '#8f2f3a', { s: 0 }), B.rect('right', .12, 1.3, .12, 1.7, 62, 66, '#8f2f3a', { s: 0 })]);
    B.box(0, 1.1, 86, .12, .8, 8, GOLD);
  },
  pulpit(B, o, D, col) {
    B.box(.35, .35, 0, .3, .3, 34, col);
    B.box(.1, .1, 34, .8, .8, 24, shade(col, .1), [B.rect('front', .2, .9, .8, .9, 38, 54, GOLD, { s: 0 })]);
    B.box(.05, .05, 96, .9, .9, 5, col); B.ball(.5, .5, 101, .08, GOLD);
  },
  organ(B, o, D, col) {
    B.box(.05, .25, 0, 1.9, .7, 46, col, [B.rect('front', .4, .95, 1.6, .95, 22, 30, KY_WHITE)]);
    for (let i = 0; i < 9; i++) B.cyl(.22 + i * .195, .5, 46, .065, 18 + (4 - Math.abs(4 - i)) * 9, '#dfe4ec');
    B.box(.05, .2, 46, 1.9, .1, 6, shade(col, .12));
  },
  font(B, o, D, col) { B.cyl(.5, .5, 0, .3, 4, '#b9b2a6'); B.cyl(.5, .5, 4, .16, 18, col); B.cyl(.5, .5, 22, .36, 10, col, { cap: '#9fd8f0' }); },
  candlestand(B, o, D, col) {
    B.box(.15, .3, 0, .7, .4, 22, col); B.box(.08, .22, 22, .84, .56, 4, '#c9a27a');
    for (let i = 0; i < 5; i++) { const u = .22 + i * .14, v = .36 + (i % 2) * .2; B.cyl(u, v, 26, .025, 7, '#fff'); kyFlame(B, u, v, 33); }
  },
  memorialgrove(B, o, D, col) {
    B.box(.1, .1, 0, 1.8, 1.8, 2, '#8fbf6f');
    B.cyl(1, 1, 2, .55, 16, col, { cap: shade(col, .1), deco: (c, x, y) => { c.fillStyle = '#2e2e36'; c.font = '700 6px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('MINNESLUND', x, y + 2); } });
    [[.35, 1.6], [1.65, 1.6], [.35, .4], [1.65, .45]].forEach(([u, v], i) => B.ball(u, v, 2, .09, ['#e2553f', '#f6d04d', '#ff7eb6', '#fff'][i]));
    for (const u of [.75, 1.25]) { B.box(u, 1.65, 2, .1, .1, 8, '#c0392b'); kyFlame(B, u + .05, 1.7, 10); }
  }
});
Object.assign(OBJ, {
  kyrktorn: { n: 'Kyrktorn', cat: 'kyrka', pr: 0, w: 3, d: 3, b: 5, draw: 'churchtower', cols: [KY_WHITE], nobuy: 1, d2: 'Vitputsat torn med kopparspira och kyrkklockor.' },
  gravsten: { n: 'Gravsten', cat: 'kyrka', pr: 0, w: 1, d: 1, b: 0, draw: 'gravestone', cols: ['#8d8d99', '#3b3b48', '#9a4f45', '#cfc6b8'], use: STAND_FRONT, nobuy: 1 },
  kyrkmur: { n: 'Kyrkogårdsmur', cat: 'kyrka', pr: 900, w: 2, d: 1, b: 1, draw: 'churchwall', cols: ['#ece7dc', '#cfc6b8'], d2: 'Vitkalkad stenmur med tegelkrön.' },
  grindstolpe: { n: 'Grindstolpe', cat: 'kyrka', pr: 400, w: 1, d: 1, b: 1, draw: 'gatepost', cols: ['#ece7dc'], d2: 'Murad stolpe vid grinden.' },
  kyrkbank: { n: 'Kyrkbänk', cat: 'kyrka', pr: 1600, w: 1, d: 2, b: 1, draw: 'pew', cols: ['#8a5a3b', '#6b3f26', '#c98d5a'], use: [{ a: [-.5, .5], p: [.45, .5], f: [-1, 0], pose: 'sit' }, { a: [-.5, 1.5], p: [.45, 1.5], f: [-1, 0], pose: 'sit' }], it: ['sitta'], seat: 1, d2: 'Lång bänk i ek med ryggstöd.' },
  altare: { n: 'Altare', cat: 'kyrka', pr: 0, w: 1, d: 2, b: 2, draw: 'altar', cols: ['#8f2f3a', '#3f5f8f', '#3f7a4a'], nobuy: 1, d2: 'Vit duk, ljus och ett kors i guld.' },
  altartavla: { n: 'Altartavla', cat: 'kyrka', pr: 0, w: 1, d: 3, b: 2, draw: 'altarpiece', cols: ['#5a7fb8'], nobuy: 1 },
  predikstol: { n: 'Predikstol', cat: 'kyrka', pr: 0, w: 1, d: 1, b: 2, draw: 'pulpit', cols: [KY_OAK], nobuy: 1 },
  orgel: { n: 'Kyrkorgel', cat: 'kyrka', pr: 0, w: 2, d: 1, b: 3, draw: 'organ', cols: [KY_OAK, '#f4f1ea'], nobuy: 1, d2: 'Pipor i tenn som fyller hela kyrkan.' },
  dopfunt: { n: 'Dopfunt', cat: 'kyrka', pr: 0, w: 1, d: 1, b: 1, draw: 'font', cols: ['#e8e4dc'], nobuy: 1 },
  ljusbarare: { n: 'Ljusbärare', cat: 'kyrka', pr: 1200, w: 1, d: 1, b: 1, draw: 'candlestand', cols: ['#3b3b48'], el: 0, d2: 'Tänd ett ljus för någon du saknar.' },
  minneslund: { n: 'Minneslund', cat: 'kyrka', pr: 0, w: 2, d: 2, b: 1, draw: 'memorialgrove', cols: ['#b9b2a6'], nobuy: 1 }
});

// ---- byggnaden och kyrkogården som layout ----------------------------------------------------------------
Object.assign(BLD_LAYOUTS, {
  kyrka: () => {
    const P = PLACES.kyrka, K = G && G.kyrka ? G.kyrka : { graves: [] }, yard = [], day = dayOf();
    // tornet vid östra gaveln, muren runt kyrkogården med grind mot gatan
    yard.push(['kyrktorn', 14.05, 2, 0, 0]);
    for (let u = -8; u < 24; u += 2) { if (u >= 10 && u < 14) continue; yard.push(['kyrkmur', u, 14, 0, 0]); }
    for (let u = -8; u < 24; u += 2) yard.push(['kyrkmur', u, -6, 0, 0]);
    for (let v = -5; v < 14; v += 2) { yard.push(['kyrkmur', -8, v, 1, 0]); yard.push(['kyrkmur', 23, v, 1, 0]); }
    yard.push(['grindstolpe', 10, 14, 0, 0], ['grindstolpe', 13.6, 14, 0, 0]);
    for (const [u, v, t] of KY_TREES) yard.push([t, u, v, 0, 0, { s: t === 'gran' ? 1.2 : 1.25 }]);
    yard.push(['gatlykta', 10.4, 12.6], ['gatlykta', 14.2, 12.6], ['bank_ute', 15, 9.6, 0, 0], ['minneslund', 19.6, -4.4, 0, 0],
      ['skylt', 15.4, 13.1, 0, 1, { txt: '⛪ Gudstjänst sön 11' }], ['blommor', 11, 7.2], ['blommor', 13.6, 7.2]);
    // gravarna: en sten per grav (de som inte får plats vilar i minneslunden)
    K.graves.forEach((g, i) => {
      const sl = KY_SLOTS[i]; if (!sl) return;
      const nm = (g.n || '').split(' ')[0];
      yard.push(['gravsten', sl[0], sl[1], 0, g.c | 0, { st: g.st | 0, nm, who: g.n, fl: g.fl, lj: g.lj }]);
    });
    const objs = [
      ['altartavla', 0, 2, 0, 0], ['altare', .3, 2.5, 0, 0], ['predikstol', 2, .15, 0, 0], ['dopfunt', 1.8, 5.8, 0, 0],
      ...[3, 5, 7, 9].flatMap(u => [['kyrkbank', u, .3, 0, 0], ['kyrkbank', u, 4.7, 0, 0]]),
      ['orgel', 11.4, .15, 0, 0], ['ljusbarare', 13, 5.9, 0, 0], ['vaxt', 13, .2], ['blommor', 1.1, 1.4], ['blommor', 1.1, 4.6]];
    return bldMake({ ...PS(P), H: 96, ext: KY_WHITE, paint: '#fbf8f1', floor: '#cdbfa8', dcol: KY_OAK, roof: ['steep', KY_TILE], seed: 61,
      sign: ['⛪ HELIGA KORS KYRKA', '#fff', '#8f4a3a'], win: { w: .7, step: 2.1, z0: 24, z1: 78 }, doors: [{ side: 's', at: 12.5, hw: .7 }],
      objs, yard, ground: [[-8, -6, 24, 15, 'gras'], [-7, 7.6, 23, 8.4, 'grus'], [17.4, 3.1, 23, 3.9, 'grus'], [11.6, 7, 13.4, 15, 'plattor']],
      lit: () => isOpen(P) || !!kyEvNow() });
  }
});
Object.assign(INNE_ACT, {
  gudstjanst: ['kyrkbank'], stillhet: ['kyrkbank'], julbon: ['kyrkbank'], julotta: ['kyrkbank'], paskmassa: ['kyrkbank'], ceremoni: ['kyrkbank'],
  tanda_ljus: ['ljusbarare'], besok_grav: ['gravsten'], kyrkokor: ['orgel'], orgelmusik: ['kyrkbank']
});

// ---- vad man gör i kyrkan ------------------------------------------------------------------------------
const kyHoly = () => { const k = holidayKey(dayOf()); return k === '12-24' ? 'julbon' : k === '12-25' ? 'julotta' : dayOf() === easterDay(calDate(dayOf()).y) ? 'paskmassa' : null; };
function kyEvNow() { const K = G && G.kyrka; if (!K || !K.ev) return null; const d = dayOf(), h = hourOf(); return K.ev.find(e => e.day === d && h >= e.h - 1 && h < e.h + 2) || null; }
Object.assign(MOODLETS, {
  kyrka_frid: { n: 'Frid i kyrkan', v: 6, emo: 'glad', dur: 480 },
  gravbesok: { n: 'Besökte graven', v: 5, emo: 'glad', dur: 600 },
  ljus_tant: { n: 'Tände ett ljus', v: 4, emo: 'glad', dur: 360 },
  kyrk_hogtid: { n: 'Högtid i kyrkan', v: 12, emo: 'glad', dur: 720 },
  kyrkokor: { n: 'Sjöng i kyrkokören', v: 7, emo: 'glad', dur: 480 },
  begr_kyrka: { n: 'Ett värdigt farväl', v: 8, emo: 'ledsen', dur: 1440 },
  vigsel_gast: { n: 'Var på bröllop i kyrkan', v: 8, emo: 'glad', dur: 720 }
});
Object.assign(CACTS, {
  gudstjanst: { n: 'Gå på gudstjänst', e: '⛪', dur: 60, at: ['kyrka'], hours: [10, 13], ok: () => weekday() === 6 || !!kyHoly(), eff: { socialt: .5, komfort: .4 }, anim: 'read', sit: 1, meet: .3, mood: 'kyrka_frid',
    done: s => vlog(s, pick(['Psalmerna ekade under valven.', 'Prästen talade om att vara snäll mot varandra.', 'Kyrkkaffet efteråt var gott.'])) },
  stillhet: { n: 'Sitta i stillhet', e: '🕊️', dur: 30, at: ['kyrka'], eff: { komfort: .6, energi: .2 }, anim: 'read', sit: 1, mood: 'kyrka_frid', done: s => kySoothe(s, .85) },
  tanda_ljus: { n: 'Tända ett ljus', e: '🕯️', dur: 10, cost: 10, at: ['kyrka'], eff: { komfort: .3 }, anim: 'use', mood: 'ljus_tant',
    done: s => { kySoothe(s, .8); const g = kyGraveFor(s); if (g) { g.lj = dayOf(); kyrkaDirty(); vlog(s, `Tände ett ljus för ${g.n}.`); } else vlog(s, 'Tände ett ljus och tänkte på dem man saknar.'); } },
  besok_grav: { n: 'Besöka graven', e: '💐', dur: 25, cost: 40, at: ['kyrka'], ok: s => !!kyGraveFor(s), eff: { komfort: .4 }, anim: 'use', mood: 'gravbesok',
    done: s => {
      const g = kyGraveFor(s); if (!g) return; g.fl = dayOf(); kyrkaDirty(); kySoothe(s, .5);
      vlog(s, `Lade blommor på ${g.n}s grav och berättade vad som hänt sedan sist.`);
      if (typeof memory === 'function') memory([s], '💐', `{n} lade blommor på ${g.n}s grav.`, { k: 'liv', snap: false, quiet: true });
    } },
  kyrkokor: { n: 'Sjunga i kyrkokören', e: '🎶', dur: 60, at: ['kyrka'], hours: [18, 20], ok: s => weekday() === 2 && s.stage !== 'bebis', eff: { socialt: .7, noje: .6 }, anim: 'talk', skill: ['musik', .5], meet: .3, mood: 'kyrkokor' },
  orgelmusik: { n: 'Lyssna på orgeln', e: '🎹', dur: 30, at: ['kyrka'], hours: [12, 13], eff: { noje: .5, komfort: .4 }, anim: 'read', sit: 1, mood: 'kyrka_frid' },
  julbon: { n: 'Julbön i kyrkan', e: '🎄', dur: 60, at: ['kyrka'], hours: [14, 17], ok: () => kyHoly() === 'julbon', eff: { socialt: .6, noje: .6, komfort: .4 }, anim: 'read', sit: 1, meet: .4, mood: 'kyrk_hogtid' },
  julotta: { n: 'Julotta', e: '🕯️', dur: 60, at: ['kyrka'], hours: [7, 9], ok: () => kyHoly() === 'julotta', eff: { socialt: .5, komfort: .5 }, anim: 'read', sit: 1, meet: .3, mood: 'kyrk_hogtid' },
  paskmassa: { n: 'Påskmässa', e: '🐣', dur: 60, at: ['kyrka'], hours: [10, 13], ok: () => kyHoly() === 'paskmassa', eff: { socialt: .5, noje: .5 }, anim: 'read', sit: 1, meet: .3, mood: 'kyrk_hogtid' },
  ceremoni: { n: 'Gå på ceremonin', e: '💒', dur: 60, at: ['kyrka'], ok: () => !!kyEvNow(), eff: { socialt: .6 }, anim: 'read', sit: 1,
    done: s => {
      const e = kyEvNow(); if (!e) return;
      for (const id of e.ids || []) { const n = npcById(id); if (n) { const r = rel(s, n); r.f = Math.min(100, (r.f || 0) + 5); } }
      if (e.k === 'begr') { kySoothe(s, .4); addMood(s, 'begr_kyrka'); vlog(s, `Tog farväl av ${e.n} i kyrkan. Familjen tackade för att ${s.name} kom.`); }
      else { addMood(s, 'vigsel_gast'); vlog(s, `Kastade ris över ${e.n} när de kom ut ur kyrkan!`); }
    } }
});
for (const k of ['toa', 'vila']) if (CACTS[k] && !CACTS[k].at.includes('kyrka')) CACTS[k].at.push('kyrka');

// ---- begravning och vigsel i kyrkan --------------------------------------------------------------------
// size 1 = enkel, 2 = stor. Nära vänner till den döda kommer och tar farväl.
function kyrkaFuneral(x, s, size) {
  const K = kyrka(), g = K.graves.filter(q => q.id === x.did).pop() || K.graves[K.graves.length - 1];
  if (g) { g.fl = dayOf(); g.lj = dayOf(); }
  const come = G.npcs.filter(n => n.stage !== 'bebis' && ((G.rels[relKey(x.did, n.id)] || {}).f >= 25 || hh().some(m => (G.rels[relKey(m.id, n.id)] || {}).f >= 45)))
    .slice(0, size === 2 ? 10 : 4);
  for (const m of hh()) { kySoothe(m, size === 2 ? .45 : .6); addMood(m, 'begr_kyrka'); for (const n of come) { const r = rel(m, n); r.f = Math.min(100, (r.f || 0) + 3); } }
  KY.ring = Math.floor(G.t) + 1; kyrkaDirty();
  news('⛪', `Begravning i Heliga Kors kyrka för ${x.dname}. ${come.length + hh().length} ${come.length + hh().length === 1 ? 'person' : 'personer'} tog farväl.`);
  if (typeof memory === 'function') memory(hh(), '⛪', `Familjen tog farväl av ${x.dname} i Heliga Kors kyrka.`, { k: 'liv', snap: false, quiet: true });
  return come.length ? ` ${come.slice(0, 4).map(n => n.name).join(', ')}${come.length > 4 ? ' med flera' : ''} kom för att ta farväl.` : '';
}
{
  const A = EVENTS.avsked;
  if (A) A.opts = [
    { n: 'Begravning i kyrkan och minnesstund', hint: '4 000 kr', ok: () => G.money >= 4000, w: () => 2, fn: (s, x) => { spend(4000, false); for (const o of hh()) addMood(o, 'farval'); const t = kyrkaFuneral(x, s, 2); feteStart('begravning', s, { dead: x.dname, did: x.did, g: 5 }); return `Kyrkklockorna ringde, psalmerna ekade och kistan var täckt av blommor.${t} Efteråt samlas alla hemma.`; } },
    { n: 'Enkel begravning i kyrkan', hint: '1 500 kr', ok: () => G.money >= 1500, w: () => 2, fn: (s, x) => { spend(1500, false); for (const o of hh()) addMood(o, 'farval'); const t = kyrkaFuneral(x, s, 1); return `En stilla stund i kyrkan och sedan ut till graven.${t}`; } },
    ...A.opts.filter(o => /minnesstund/i.test(o.n) && !/kyrkan/.test(o.n))
  ];
  const W = EVENTS.brollop;
  if (W) W.opts.splice(1, 0, { n: 'Vigsel i Heliga Kors kyrka', hint: '5 000 kr', ok: () => G.money >= 5000, w: s => 2 + T(s, 'romantisk') * 2, fn: (s, x) => {
    spend(5000, false); weddingMood(s, x, 1.7); feteStart('brollop', s, { pid: x.pid, g: 4 }); KY.ring = Math.floor(G.t) + 1;
    news('💒', `${s.name} och ${x.pname} vigdes i Heliga Kors kyrka. Kyrkklockorna ringde över hela stan.`); logEv(`${s.name} och ${x.pname} gifte sig i kyrkan.`);
    return 'Orgeln spelar brudmarschen, ni säger ja framför altaret och kommer ut genom kyrkporten i ett regn av ris!'; } });
}
// stadens invånare: en grav och, om familjen kände personen, en begravning i kyrkan om två dagar
function kyrkaNpcDeath(n, close) {
  kyrkaBury(n, 'npc');
  if (!close || !close.length) return;
  const K = kyrka(), fam = G.npcs.filter(m => m.sur === n.sur).map(m => m.id);
  K.ev.push({ k: 'begr', day: dayOf() + 2, h: 11, n: `${n.name} ${n.sur}`, ids: fam });
  notify(`Begravningen för ${n.name} hålls i Heliga Kors kyrka i övermorgon kl 11.`);
}
function kyrkaNpcWedding(a, b) {
  if (!hh().some(m => [a, b].some(n => (G.rels[relKey(m.id, n.id)] || {}).f >= 20))) return;
  kyrka().ev.push({ k: 'vigsel', day: dayOf() + 1, h: 14, n: `${a.name} och ${b.name}`, ids: [a.id, b.id] });
  notify(`${a.name} och ${b.name} gifter sig i Heliga Kors kyrka i morgon kl 14. Ni är bjudna!`);
}
// kyrkklockorna (natur.js): ceremonier, julbön, julotta, påskdagen, nyårsnatten och när familjen gifter sig eller begraver någon
function kyrkaBells(m) {
  if (KY.ring >= 0 && Math.floor(G.t) >= KY.ring) { KY.ring = -1; return true; }
  const K = G.kyrka, d = dayOf(), hk = holidayKey(d);
  if (K && K.ev && K.ev.some(e => e.day === d && m === e.h * 60 - 15)) return true;
  return (hk === '12-24' && m === 14 * 60 + 30) || (hk === '12-25' && m === 6 * 60 + 30) || (hk === '01-01' && m === 0) || (d === easterDay(calDate(d).y) && m === 9 * 60 + 30);
}
// ny dag: gamla ceremonier rensas, högtiderna annonseras
{
  const _nd = newDay;
  newDay = function () {
    _nd.apply(this, arguments);
    try {
      const K = kyrka(); K.ev = K.ev.filter(e => e.day >= dayOf());
      const h = kyHoly();
      if (h === 'julbon') { notify('God jul! Julbön i Heliga Kors kyrka kl 15.'); news('🎄', 'Julbön i Heliga Kors kyrka i eftermiddag. Kyrkklockorna ringer in julen.'); }
      else if (h === 'julotta') notify('Julotta i Heliga Kors kyrka kl 7 i morse, med levande ljus.');
      else if (h === 'paskmassa') { notify('Glad påsk! Påskmässa i Heliga Kors kyrka kl 11.'); news('🐣', 'Påskliljor vid altaret och full kyrka på påskdagen.'); }
    } catch (e) { console.warn('kyrka', e); }
  };
}
// vilka som är i kyrkan: äldre oftare, och fler på söndagar och högtider
{
  const _pf = peopleFor;
  peopleFor = function (p, s) {
    const L = _pf.apply(this, arguments);
    if (p !== 'kyrka') return L;
    const busy = weekday() === 6 || kyHoly() || kyEvNow(), out = L.filter(n => n.stage === 'aldre' || busy || chance(.5));
    if (busy) for (const n of G.npcs) if (out.length < 7 && n.stage === 'aldre' && !atHouse(n) && !out.includes(n) && !city().where[n.id]) out.push(n);
    return out;
  };
}
// gatulivet: kyrkobesökare utanför porten före och efter gudstjänsten, ceremonier och folk som besöker gravar
{
  const _mv = movers;
  movers = function (list) {
    _mv.apply(this, arguments);
    try {
      const P = PLACES.kyrka, ref = { k: 'place', id: 'kyrka' }, h = hourOf(), d = dayOf(), X = P.x, Y = P.y;
      const sv = (weekday() === 6 && ((h >= 10.5 && h < 11) || (h >= 12 && h < 12.5))) || (kyHoly() === 'julbon' && h >= 14.5 && h < 15) || kyEvNow();
      if (sv) crowdAt(list, ref, X + 12.5, Y + 10.6, 2.6, 1, 9);
      if (h >= 9 && h < 18 && G.kyrka && G.kyrka.graves.length) {
        const pool = (G.npcs || []).filter(n => n.stage === 'aldre' || n.stage === 'vuxen'), L = G.kyrka.graves;
        for (let i = 0; i < Math.min(2, L.length); i++) {
          const k = Math.floor(hash(d, i + 7) * Math.min(L.length, KY_SLOTS.length)), sl = KY_SLOTS[k], n = pool.length ? pool[(d + i * 5) % pool.length] : null;
          if (sl && hash(i, d) < .6) personAt(list, ref, X + sl[0] + .5, Y + sl[1] + 1.4, 50 + i, { ...(n ? lookCol(n) : {}), dir: [0, -1] });
        }
      }
    } catch (e) { }
  };
}
// ljusen i kyrkfönstren på kvällen
{ const _el = emptyLots; emptyLots = function (list) { _el.apply(this, arguments); const P = PLACES.kyrka; if (isOpen(P) || kyEvNow()) cityC.glow.push([P.x + P.w / 2, P.y + P.d + .8, 40, 170, '255,225,160', 'kyrka']); }; }
// fotgängare på väg till kyrkan
{ const _pw = pedWhat; pedWhat = function (n, kind) { const h = hourOf(); if (!kind && n.stage !== 'barn' && ((weekday() === 6 && h >= 9.5 && h < 11) || (kyHoly() === 'julbon' && h >= 13.5 && h < 15)) && hash(n.id, dayOf()) < .4) return 'På väg till kyrkan'; return _pw.apply(this, arguments); }; }
