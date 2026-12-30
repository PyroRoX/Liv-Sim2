/* Liv_Sim 2 – staden runt hemmet: gator, grannarnas hus (byggda efter deras personligheter),
   Klubben Nova, kafé, park, gym, bibliotek och torg. Man går dit, ser platsen i ett eget fönster
   och väljer vad figuren gör och vem den träffar. */
'use strict';

// ---- platser ------------------------------------------------------------------------------------
// öppettider [från, till] i timmar (till < från = över midnatt)
const PLACES = {
  klubb: { n: 'Klubben Nova', e: '💃', open: [18, 3], fee: 100, x: 1, y: 19, w: 10, d: 8, kids: false, desc: 'Dansgolv, DJ och bar. Här träffar man folk!' },
  kafe: { n: 'Kafé Kanel', e: '☕', open: [7, 20], x: 12.5, y: 20, w: 5, d: 6, desc: 'Fika, bullar och lugna samtal.' },
  park: { n: 'Stadsparken', e: '🌳', open: [6, 23], x: 47, y: 18, w: 18, d: 17, desc: 'Damm med ankor, paviljong, lekplats och fågelmatning.' },
  gym: { n: 'Gymmet Puls', e: '🏋️', open: [6, 23], fee: 60, x: -21, y: 19, w: 12, d: 8, desc: 'Träna kondition och träffa andra aktiva.' },
  bibliotek: { n: 'Biblioteket', e: '📚', open: [9, 19], x: 26, y: 19, w: 12, d: 8, desc: 'Lugnt och tyst. Läs och lär dig nya saker.' },
  torg: { n: 'Torget', e: '🧺', open: [8, 20], x: -46, y: 19, w: 15, d: 14, desc: 'Marknadsstånd, blommor, fontän och klocktorn.' }
};
// ---- stadens karta -------------------------------------------------------------------------------
// gator: lodräta på x = r, r+1 och vågräta på y = r, r+1 – trottoarer på båda sidor
// RY[3] är Norra gatan framför företagen i norr (läggs sist så att RY[0]–RY[2] behåller sina platser).
// Utbyggnaden: Västra och Östra ringvägen (RX[4], RX[5]) och Södra gatan (RY[4]) stänger gatunätet runt hela stan,
// så att varje gata slutar i en korsning. Inga gator leder ut ur världen.
const RX = [-28, -5, 19, 42, -101, 114], RY = [-5, 13, 36, -29, 86];   // varje gata är 4 rutor bred: två körfält åt varje håll
const RX_MIN = Math.min(...RX), RX_MAX = Math.max(...RX), RY_MIN = Math.min(...RY), RY_MAX = Math.max(...RY);
const CB = { x0: RX_MIN - 1, x1: RX_MAX + 4, y0: -49, y1: 109 };
const COLS = [[-48, -30], [-23, -7], [0, 17], [24, 40], [47, 64]], ROWS = [[-24, -7], [0, 11], [18, 34], [41, 57]];
const isRoadX = x => RX.some(r => x >= r && x <= r + 3), isRoadY = y => RY.some(r => y >= r && y <= r + 3);
const isWalkX = x => RX.some(r => x === r - 1 || x === r + 4), isWalkY = y => RY.some(r => y === r - 1 || y === r + 4);
// de lodräta gatorna går mellan Norra gatan och Södra gatan, de vågräta mellan ringvägarna (T-korsningar i kanterna)
const isRoadV = (x, y) => isRoadX(x) && y >= RY_MIN && y <= RY_MAX + 3, isWalkV = (x, y) => isWalkX(x) && y >= RY_MIN - 1 && y <= RY_MAX + 4;
const isRoadH = (x, y) => isRoadY(y) && x >= RX_MIN && x <= RX_MAX + 3, isWalkH = (x, y) => isWalkY(y) && x >= RX_MIN - 1 && x <= RX_MAX + 4;
// en tomt: [x0, x1) × [y0, y1), face 1 = framsidan mot +y (syns), -1 = framsidan mot -y (vi ser baksidan och trädgården)
const lotOf = (c, r, face) => ({ x0: COLS[c][0], x1: COLS[c][1] + 1, y0: ROWS[r][0], y1: ROWS[r][1] + 1, face });
// kolumnerna i utbyggnaden: västra kvarteret (tre tomter mellan ringvägen och gata 1), östra kvarteret (tre tomter)
const XCOL = { v1: [-96, -77], v2: [-72, -53], v3: [-48, -29], c1: [-23, -6], c2: [0, 18], c3: [24, 41], o1: [47, 65], o2: [71, 89], o3: [95, 113] };
const xLot = (c, y0, y1, face) => ({ x0: XCOL[c][0], x1: XCOL[c][1], y0, y1, face });
const HOME_SLOTS = [lotOf(1, 1, 1), lotOf(3, 1, 1), lotOf(2, 0, 1), lotOf(1, 0, 1), lotOf(3, 0, 1), lotOf(0, 1, 1), lotOf(4, 1, 1), lotOf(0, 0, 1), lotOf(4, 0, 1), lotOf(1, 3, -1), lotOf(3, 3, -1), lotOf(0, 3, -1), lotOf(4, 3, -1),
  // utbyggnaden (bostad.js): sjötomterna i nordväst, västra och östra kanten
  { x0: -72, x1: -53, y0: -24, y1: -6, face: 1 }, { x0: -96, x1: -77, y0: -24, y1: -6, face: 1 }, { x0: -72, x1: -53, y0: 18, y1: 35, face: 1 }, { x0: -72, x1: -53, y0: 41, y1: 58, face: -1 },
  { x0: 71, x1: 89, y0: -24, y1: -6, face: 1 }, { x0: 71, x1: 89, y0: 0, y1: 12, face: 1 }, { x0: 71, x1: 89, y0: 18, y1: 35, face: 1 }, { x0: 71, x1: 89, y0: 41, y1: 58, face: -1 },
  // den större världen (nr 21–): resten av västra och östra kvarteren, kvarteren norr om Södra gatan (djupa villatomter) och raden söder om den
  xLot('v1', 0, 12, 1), xLot('v1', 18, 35, 1), xLot('v1', 41, 58, -1),
  xLot('o3', -24, -6, 1), xLot('o3', 0, 12, 1), xLot('o3', 18, 35, 1), xLot('o3', 41, 58, -1),
  ...['v1', 'v2', 'v3', 'c1', 'c3', 'o1', 'o2', 'o3'].map(c => xLot(c, 59, 85, 1)),
  ...['v1', 'v2', 'v3', 'c1', 'c2', 'c3', 'o1', 'o2', 'o3'].map(c => xLot(c, 91, 109, -1))];
const SLOTS_OLD = 21;   // tomterna som fanns före den större världen
// stadens områden (den första som innehåller rutan gäller): Centrum med butiker, platser, restaurang och busshållplatser,
// Stadsparken, Villaområdet söder om gatan vid skolan och Utkanten (sjön, Macken, Granvägen, ringvägarna och skogen)
const AREAS = [
  { k: 'park', n: 'Stadsparken', x0: 46, x1: 66, y0: 17, y1: 36 },
  { k: 'centrum', n: 'Centrum', x0: -49, x1: 66, y0: -30, y1: 41 },
  { k: 'centrum', n: 'Centrum', x0: -24, x1: 46, y0: -49, y1: -30 },
  { k: 'villa', n: 'Villaområdet', x0: RX_MIN - 1, x1: RX_MAX + 5, y0: 41, y1: CB.y1 + 1 },
  { k: 'utkant', n: 'Utkanten', x0: -1e9, x1: 1e9, y0: -1e9, y1: 1e9 }];
const areaAt = (x, y) => AREAS.find(A => x >= A.x0 && x < A.x1 && y >= A.y0 && y < A.y1);
// sjön i nordväst: en ellips med sandstrand runt
const LAKE = { x: -65, y: -42, rx: 33, ry: 8.5 };
const lakeD = (x, y) => ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
const inLake = (x, y, m = 0) => ((x - LAKE.x) / (LAKE.rx + m)) ** 2 + ((y - LAKE.y) / (LAKE.ry + m)) ** 2 < 1;
const SKOLHUS = { x: 3, y: 43, w: 12, d: 7 };

function isOpen(P, h = hourOf()) { const [a, b] = P.open; return a < b ? h >= a && h < b : h >= a || h < b; }
function city() { if (!G.city) G.city = { homes: {}, where: {}, visits: {} }; return G.city; }

// ---- grannhushåll ------------------------------------------------------------------------------
// tomter som inte kan säljas: butiksgatan och tomten där det byggs
const SHOP_SLOT = 8;
const slotLocked = i => i === SHOP_SLOT || !!(G.city && G.city.build && G.city.build.slot === i) || !!(G.city && G.city.own && G.city.own[i]) || (typeof bostadLocked === 'function' && bostadLocked(i));   // own = det familjen byggt (stadsbygge.js)
function households() {
  const fams = {};
  for (const n of G.npcs) { if (!n.sur) continue; (fams[n.sur] = fams[n.sur] || []).push(n); }
  const C = city();
  // släpp tomter för familjer som inte finns kvar, ge nya familjer en ledig tomt
  for (const sur of Object.keys(C.homes)) if (!fams[sur] || C.homes[sur] === SHOP_SLOT || !HOME_SLOTS[C.homes[sur]]) delete C.homes[sur];
  const used = new Set(Object.values(C.homes));
  for (const sur of Object.keys(fams).sort((a, b) => fams[b].length - fams[a].length)) {
    if (C.homes[sur] != null) continue;
    const free = HOME_SLOTS.findIndex((_, i) => !used.has(i) && !slotLocked(i)); if (free < 0) break;
    C.homes[sur] = free; used.add(free);
  }
  return Object.entries(C.homes).map(([sur, i]) => ({ sur, slot: i, members: fams[sur] || [] })).filter(h => h.members.length);
}
const famOf = sur => households().find(h => h.sur === sur);
// ett efternamn som ingen i stan har (eller null): en ny familj med samma namn som en annan skulle räknas som samma hushåll
function ledigtEfternamn(pref) {
  const used = new Set(G.npcs.map(n => n.sur)); for (const s of G.sims || []) used.add(s.sur); if (G.name) used.add(G.name);
  if (pref && !used.has(pref)) return pref;
  const free = SURNAMES.filter(x => !used.has(x)); return free.length ? pick(free) : null;
}
// får en ny familj flytta in? (ledigt efternamn och under taket)
const stanHarPlats = () => G.npcs.length < NPC_TAK;
// stil efter personligheterna i familjen
function homeStyle(h) {
  const T = {}; for (const n of h.members) for (const t of n.traits || []) T[t] = (T[t] || 0) + 1;
  const has = t => (T[t] || 0) > 0, seed = surSeed(h.sur);
  const old = h.members.filter(n => n.stage === 'aldre').length >= Math.max(1, h.members.filter(n => isAdult(n)).length);
  const kids = h.members.some(n => ['barn', 'tonaring'].includes(n.stage));
  const walls = has('kreativ') ? ['#f59ac6', '#8ad6d0', '#c6a3f0'] : has('romantisk') ? ['#f8c6d2', '#f3d1e6'] : has('enstoring') ? ['#7d8796', '#6d6a7a'] : has('glad') ? ['#f7dd72', '#fbe7a1'] : old ? ['#e8dcc4', '#d9c9a8'] : has('ambitios') ? ['#f4f4f6', '#dfe3ea'] : ['#e9a37a', '#a7c7e7', '#c7e2b2', '#f4e1c1', '#d9b9e8'];
  const roofs = has('enstoring') ? ['#3b3b48'] : has('kreativ') ? ['#5b6cff', '#ff7eb6'] : old ? ['#8a4a3b'] : ['#a0462f', '#3b4f8a', '#3f7a4a', '#8a4a3b', '#5a3b7a'];
  const S0 = {
    wall: walls[seed % walls.length], roof: roofs[(seed >> 2) % roofs.length],
    roofType: has('ambitios') ? 'flat' : has('enstoring') || has('genialisk') ? 'steep' : old ? 'hip' : seed % 3 === 0 ? 'hip' : 'gable',
    big: has('ambitios') || h.members.length >= 4, tower: has('bokmal') || has('genialisk'), dish: has('genialisk'),
    fence: has('prydlig'), hedge: has('enstoring'), messy: has('slarvig') || has('lat'), hoop: has('aktiv'), pool: has('ambitios'),
    roses: has('romantisk'), flowers: has('glad') || old, veg: has('matalskare'), lights: has('social') || has('skamtare'), notes: has('musikalisk'),
    art: has('kreativ'), swing: kids, gnome: old, hammock: has('lat'), seed
  };
  // bara familjens tydligaste drag syns, annars blir tomten rörig
  const src = { fence: ['prydlig'], hedge: ['enstoring'], messy: ['slarvig', 'lat'], hoop: ['aktiv'], pool: ['ambitios'], roses: ['romantisk'], flowers: ['glad'], veg: ['matalskare'], lights: ['social', 'skamtare'], notes: ['musikalisk'], art: ['kreativ'], hammock: ['lat'], tower: ['bokmal', 'genialisk'], dish: ['genialisk'] };
  const score = k => Math.max(...src[k].map(t => T[t] || 0)) + ((seed >> (k.length % 5)) & 1) * .1;
  const on = Object.keys(src).filter(k => S0[k]).sort((a, b) => score(b) - score(a));
  for (const k of on.slice(3)) S0[k] = false;
  if (S0.dish && !S0.tower) S0.dish = false;
  return S0;
}
function traitWords(h) {
  const T = {}; for (const n of h.members) for (const t of n.traits || []) T[t] = (T[t] || 0) + 1;
  return Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => TRAITS[t] ? TRAITS[t].e + ' ' + TRAITS[t].n.toLowerCase() : '').filter(Boolean).join(', ');
}

// ---- ritning: mark och gator ---------------------------------------------------------------------
// marken når ut i utkanten där polisen (norr), sjukhuset (söder) och taxistationen (väster) ligger
const GX0 = CB.x0 - 14, GX1 = CB.x1 + 24, GY0 = CB.y0 - 9, GY1 = CB.y1 + 14, GNX = GX1 - GX0, GNY = GY1 - GY0;
const ROAD = '#5d5d6b', WALK = '#d4d2da';
const cityC = { key: '', grid: null, cache: null, prims: null, glow: [], old: null, jobb: null, gen: 0, gver: 0, bas: null };
// när stadens ritdelar kastas sparas de gamla, så att de kan ritas medan de nya byggs i bitar (neighborPrims)
{ let pr = null; Object.defineProperty(cityC, 'prims', { enumerable: true, get: () => pr, set(v) { if (!v) { cityC.gen++; if (pr) cityC.old = pr; } pr = v; } }); }
// husets frö beror bara på efternamnet (samma som homeStyle(h).seed), så nyckeln behöver inte räkna fram hela stilen varje bild
const surSeed = sur => [...sur].reduce((a, c) => a + c.charCodeAt(0), 0);
const cityKeyNow = () => seasonOf()[0] + '|' + households().map(h => h.slot + h.sur + surSeed(h.sur)).join(',');
function cityFresh() {
  const k = cityKeyNow(); if (k === cityC.key) return; cityC.vila = cityC.key && R.ritar && !GFX.fp ? R.ritar : 0;
  const G0 = cityC.grid; cityC.key = k; cityC.grid = buildGrid(); gridNytt(G0, cityC.grid); cityC.prims = null;
}
// bara markbitarna där något ändrats ritas om (en ny uppfart), allt om årstiden bytts
function gridNytt(a, b) {
  const D = []; if (a && a.length === b.length) { for (let i = 0; i < b.length; i++) if (a[i] !== b[i]) { D.push(i); if (D.length > 1500) break; } if (!D.length) return; }
  if (cityC.cache) { cityC.cache.width = 0; cityC.cache = null; }
  if (!D.length || D.length > 1500) { cityC.gver++; return; }
  gchSlapp(GCH.prev); GCH.prev = null; const S = GCH.S, bort = new Set();
  for (const i of D) { const x = GX0 + i % GNX, y = GY0 + (i / GNX | 0), px = (x - y) * HW, py = (x + y) * HHt; for (const qx of [px - HW - 12, px + HW + 12]) for (const qy of [py - 12, py + 2 * HHt + 12]) bort.add(Math.floor(qx / S) + ',' + Math.floor(qy / S)); }
  for (const k of bort) { const e = GCH.map.get(k); if (e) { gchFree(e); GCH.map.delete(k); } }
}
function buildGrid() {
  const g = new Array(GNX * GNY);
  const set = (x, y, col) => { if (x < GX0 || x >= GX1 || y < GY0 || y >= GY1) return; if (x >= 0 && x < W && y >= 0 && y < H) return; g[(y - GY0) * GNX + (x - GX0)] = col; };
  const rect = (x0, y0, x1, y1, f) => { for (let y = Math.floor(y0); y < Math.ceil(y1); y++) for (let x = Math.floor(x0); x < Math.ceil(x1); x++) set(x, y, typeof f === 'function' ? f(x, y) : f); };
  // gator, trottoarer och gräs är desamma hela årstiden: räknas en gång
  const se = seasonOf()[0]; if (!cityC.bas || cityC.bas.se !== se) {
    for (let y = GY0; y < GY1; y++) for (let x = GX0; x < GX1; x++) {
      const out = x < CB.x0 - 1 || x > CB.x1 + 1 || y < CB.y0 - 1 || y > CB.y1 + 1;
      const road = isRoadV(x, y) || isRoadH(x, y);
      set(x, y, road ? ROAD : !out && (isWalkV(x, y) || isWalkH(x, y)) ? WALK : shade(grassColor(x, y), out ? -.08 : 0));
    }
    cityC.bas = { se, g: g.slice() };
  } else for (let i = 0; i < g.length; i++) g[i] = cityC.bas.g[i];
  // grannarnas tomter: uppfart, gång och altan
  for (const h of households()) homeGround(homeGeo(h), rect);
  // klubben, kaféet, gymmet, biblioteket, torget, parken och skolan
  rect(0, 27, 12, 35, (x, y) => (x + y) % 2 ? '#4a4258' : '#554b66'); rect(5, 27, 7, 35, '#b8323a');
  rect(12, 26, 18, 31, (x, y) => (x + y) % 2 ? '#c9a27a' : '#bf9670'); rect(12, 31, 18, 35, '#e3dccf');
  rect(-23, 27, -6, 29, '#e3dccf'); rect(-23, 29, -6, 35, '#6b6b78');
  rect(24, 27, 41, 30, '#e8dcc4'); rect(31, 30, 33, 35, '#e8dcc4');
  rect(-48, 18, -29, 35, (x, y) => (x + y) % 2 ? '#cfc6b8' : '#ddd5c7'); rect(-40, 25, -37, 28, '#bfb5a5');
  rect(55, 18, 57, 35, '#e6d3a8'); rect(47, 25, 65, 27, '#e6d3a8'); rect(48, 32, 54, 35, '#f2d78a');
  rect(0, 50, 18, 58, '#8d8d99'); rect(8, 41, 10, 43, '#e3dccf'); rect(3, 41, 15, 43, '#e3dccf');
  // sjön: vatten med mörkare djup och sandstrand
  for (let y = Math.floor(LAKE.y - LAKE.ry - 3); y <= LAKE.y + LAKE.ry + 3; y++) for (let x = Math.floor(LAKE.x - LAKE.rx - 3); x <= LAKE.x + LAKE.rx + 3; x++) {
    const d = lakeD(x + .5, y + .5);
    if (d < 1) set(x, y, d < .45 ? (hash(x, y) > .5 ? '#3f8fca' : '#4396d0') : (hash(x, y) > .5 ? '#5aa9dc' : '#61b0e0'));
    else if (inLake(x + .5, y + .5, 1.6)) set(x, y, hash(x, y) > .5 ? '#ead9ae' : '#e2cf9f');
  }
  if (typeof serviceGround === 'function') serviceGround(rect);
  return g;
}
const cellCol = (x, y) => (x < GX0 || x >= GX1 || y < GY0 || y >= GY1) ? undefined : cityC.grid[(y - GY0) * GNX + (x - GX0)];
// små detaljer i marken (ritas en gång i markens cache, kostar inget per bild): grästuvor och blommor i gräset,
// lagningar i asfalten och fogar och fläckar på stenlagda ytor
const PAVED = new Set(['#e3dccf', '#e8dcc4', '#e6d3a8', '#cfc6b8', '#ddd5c7', '#bfb5a5', '#8d8d99', '#6b6b78']);
function groundDetail(c, x0 = GX0, x1 = GX1, y0 = GY0, y1 = GY1) {
  const se = seasonOf()[0], flowers = se === 'var' || se === 'sommar' ? ['#ffffff', '#f6d04d', '#ff9ec4', '#b9a7ff'] : null;
  c.lineWidth = 1.6; c.lineCap = 'round';
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const col = cellCol(x, y); if (!col) continue;
    const h = hash(x * 5 + 1, y * 3 + 2);
    if (col === ROAD) { if (h > .965) { const q = hash(x, y * 9) * .5; poly(c, [iso(x + .2 + q, y + .25), iso(x + .7 + q * .4, y + .25), iso(x + .7 + q * .4, y + .6), iso(x + .2 + q, y + .6)], 'rgba(0,0,0,.08)', null); } continue; } // asfaltlagning
    if (col === WALK) { if (h > .93) { const [sx, sy] = iso(x + .3 + h * .4, y + .5); c.strokeStyle = 'rgba(70,70,85,.18)'; c.beginPath(); c.moveTo(sx - 6, sy - 1); c.lineTo(sx - 1, sy + 1); c.lineTo(sx + 5, sy - 2); c.stroke(); } continue; } // spricka i plattan
    if (PAVED.has(col)) { // fogar mellan stenplattorna och någon fläck
      poly(c, [iso(x + .5, y), iso(x + .5, y + 1)], null, shade(col, -.1), 1); poly(c, [iso(x, y + .5), iso(x + 1, y + .5)], null, shade(col, -.1), 1);
      if (h > .9) { const [sx, sy] = iso(x + .5, y + .5); c.beginPath(); c.ellipse(sx, sy, 9, 4, 0, 0, 7); c.fillStyle = 'rgba(60,50,40,.07)'; c.fill(); }
      continue;
    }
    const r = parseInt(col.slice(1, 3), 16), g = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
    if (!(g > r + 12 && g > b)) continue; // bara gräs
    if (h > .55) { const [sx, sy] = iso(x + .2 + hash(x, y) * .6, y + .2 + hash(y, x) * .6); c.strokeStyle = shade(col, -.16); c.beginPath(); c.moveTo(sx - 3, sy); c.lineTo(sx - 4, sy - 4); c.moveTo(sx, sy); c.lineTo(sx, sy - 5); c.moveTo(sx + 3, sy); c.lineTo(sx + 4, sy - 4); c.stroke(); } // grästuva
    if (flowers && h > .9) { const [sx, sy] = iso(x + .3 + hash(y * 2, x) * .4, y + .3 + hash(x * 2, y) * .4); c.fillStyle = flowers[(h * 1000 | 0) % 4]; for (const [dx, dy] of [[0, 0], [5, 2], [-4, 3]]) { c.beginPath(); c.arc(sx + dx, sy + dy, 1.8, 0, 7); c.fill(); } }
  }
  c.lineCap = 'butt';
}
// hela stans mark som en liten bild, en bildpunkt per ruta: läggs under de bitar som inte hunnit ritas än
function groundCache() {
  if (cityC.cache) return cityC.cache;
  const cv = document.createElement('canvas'); cv.width = GNX; cv.height = GNY; const c = cv.getContext('2d'); if (!c) return null;
  const I = c.createImageData(GNX, GNY), P = new Uint32Array(I.data.buffer), F = new Map(), g = cityC.grid;
  for (let i = 0; i < P.length; i++) { const col = g[i]; if (!col) continue; let v = F.get(col); if (v == null) { const n = parseInt(shade(col, 0).slice(1), 16); F.set(col, v = (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0); } P[i] = v; }
  c.putImageData(I, 0, 0); return (cityC.cache = cv);
}
function cityMarks(c, bx0 = -1e9, by0 = -1e9, bx1 = 1e9, by1 = 1e9) { // b: bara det som syns i den här rutan (skärmens enheter)
  const syns = (a, b, m = 12) => Math.max(a[0], b[0]) > bx0 - m && Math.min(a[0], b[0]) < bx1 + m && Math.max(a[1], b[1]) > by0 - m && Math.min(a[1], b[1]) < by1 + m;
  c.save(); c.strokeStyle = '#f4f1ea'; c.lineWidth = 2; c.setLineDash([10, 12]); c.beginPath();
  // mittlinjen mellan korsningarna (gatunätet är slutet: inga linjer ut mot kanten)
  const xs = [...RX].sort((a, b) => a - b).flatMap(r => [r - 1, r + 5]).slice(1, -1), ys = [...RY].sort((a, b) => a - b).flatMap(r => [r - 1, r + 5]).slice(1, -1);
  for (const r of RY) for (let i = 0; i < xs.length; i += 2) { const a = iso(xs[i], r + 2), b = iso(xs[i + 1], r + 2); if (!syns(a, b)) continue; c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  for (const r of RX) for (let i = 0; i < ys.length; i += 2) { const a = iso(r + 2, ys[i]), b = iso(r + 2, ys[i + 1]); if (!syns(a, b)) continue; c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  c.stroke(); c.setLineDash([]);
  // övergångsställen vid varje korsning
  const Z = '#f1eee6';
  for (const rx of RX) for (const ry of RY) {
    const mi = iso(rx + 2, ry + 2); if (!syns(mi, mi, 12 * HW)) continue;
    // T-korsningar och hörn i kanterna: inget övergångsställe där gatan inte fortsätter
    for (const x of [rx - 1, rx + 4]) for (let k = 0; k < 12; k++) {
      if ((x < rx && rx === RX_MIN) || (x > rx && rx === RX_MAX)) break;
      const y0 = ry + .12 + k * .32; poly(c, [iso(x + .12, y0), iso(x + .88, y0), iso(x + .88, y0 + .16), iso(x + .12, y0 + .16)], Z, null); }
    for (const y of [ry - 1, ry + 4]) for (let k = 0; k < 12; k++) {
      if ((y < ry && ry === RY_MIN) || (y > ry && ry === RY_MAX)) break;
      const x0 = rx + .12 + k * .32; poly(c, [iso(x0, y + .12), iso(x0 + .16, y + .12), iso(x0 + .16, y + .88), iso(x0, y + .88)], Z, null); }
  }
  // parkeringsrutor vid gymmet och skolgårdens plan
  c.strokeStyle = '#f1eee6'; c.lineWidth = 1.5; c.beginPath();
  for (let x = -22; x <= -7; x += 2) { const a = iso(x, 29.6), b = iso(x, 34); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  const crt = [iso(2, 51.5), iso(16, 51.5), iso(16, 56.5), iso(2, 56.5)]; c.moveTo(...crt[0]); for (const p of crt.slice(1)) c.lineTo(...p); c.closePath();
  const m1 = iso(9, 51.5), m2 = iso(9, 56.5); c.moveTo(m1[0], m1[1]); c.lineTo(m2[0], m2[1]); c.stroke();
  const [cx, cy] = iso(9, 54); c.beginPath(); c.ellipse(cx, cy, 30, 15, 0, 0, 7); c.stroke();
  c.restore();
}
// marken i stan ritas i förväg i rutor (bilder) som sparas: gator, gräs, markeringar och övergångsställen
const GCH = { key: '', s: 0, S: 256, map: new Map(), max: 32, prev: null, t: 0, ms: 5 };   // prev: bitarna från förra zoomnivån, ms: så länge får nya bitar ta per bildruta
// en bortslängd canvas frigörs inte direkt på alla mobiler (särskilt iPhone): nolla storleken så minnet släpps
const gchFree = e => { if (e && e.cv) { e.cv.width = 0; e.cv.height = 0; } };
const gchSlapp = P => { if (P) for (const e of P.map.values()) gchFree(e); };
function groundChunk(i, j) {
  const k = i + ',' + j, old = GCH.map.get(k);
  if (old) { GCH.map.delete(k); GCH.map.set(k, old); return old; }   // senast använd sist
  if (GCH.t && R.ritar && performance.now() > GCH.t) return null;   // resten får vänta till nästa bildruta, så panorering inte hackar
  if (!GCH.t) GCH.t = performance.now() + GCH.ms;
  const s = GCH.s, S = GCH.S, pad = 1, n = Math.ceil(S * s) + pad * 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const c = cv.getContext('2d');
  if (!c) { cv.width = cv.height = 0; GCH.max = Math.max(8, Math.min(GCH.max, GCH.map.size) - 4); while (GCH.map.size > GCH.max) { const k0 = GCH.map.keys().next().value; gchFree(GCH.map.get(k0)); GCH.map.delete(k0); } return null; }
  c.setTransform(s, 0, 0, s, pad - i * S * s, pad - j * S * s); c.lineJoin = 'round'; c.lineCap = 'round';
  // rutorna som syns i den här biten: px = (x - y)·HW, py = (x + y)·HHt
  const px0 = i * S - 40, px1 = (i + 1) * S + 40, py0 = j * S - 40, py1 = (j + 1) * S + 40;
  const wx = (px, py) => (px / HW + py / HHt) / 2, wy = (px, py) => (py / HHt - px / HW) / 2;
  const x0 = Math.max(GX0, Math.floor(wx(px0, py0))), x1 = Math.min(GX1, Math.ceil(wx(px1, py1))), y0 = Math.max(GY0, Math.floor(wy(px1, py0))), y1 = Math.min(GY1, Math.ceil(wy(px0, py1)));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const px = (x - y) * HW, py = (x + y) * HHt; if (px < px0 - HW || px > px1 + HW || py < py0 - 2 * HHt || py > py1) continue;
    const col = cellCol(x, y); if (col) poly(c, tilePts(x, y), col, col, .8);
  }
  groundDetail(c, x0, x1, y0, y1);
  cityMarks(c, i * S, j * S, (i + 1) * S, (j + 1) * S);
  const e = { cv, n, pad };
  GCH.map.set(k, e); while (GCH.map.size > GCH.max) { const k0 = GCH.map.keys().next().value; gchFree(GCH.map.get(k0)); GCH.map.delete(k0); }
  return e;
}
function drawCityGround(c) {
  const z = R.cam.z, want = z * R.dpr, s = want > 1.05 ? 2 : want > .52 ? 1 : .5;
  if (GCH.key !== cityC.gver) { gchSlapp(GCH); GCH.map = new Map(); gchSlapp(GCH.prev); GCH.prev = null; GCH.key = cityC.gver; GCH.s = 0; }
  if (GCH.s !== s) { if (GCH.map.size) { gchSlapp(GCH.prev); GCH.prev = { map: GCH.map, s: GCH.s, S: GCH.S }; } GCH.map = new Map(); GCH.s = s; GCH.S = Math.round(512 / s); }
  GCH.t = 0;
  const S = GCH.S, vx0 = R.cam.x - R.cw / 2 / z, vx1 = R.cam.x + R.cw / 2 / z, vy0 = R.cam.y - R.ch / 2 / z, vy1 = R.cam.y + R.ch / 2 / z;
  const klara = []; let miss = false;
  for (let j = Math.floor(vy0 / S); j <= Math.floor(vy1 / S); j++) for (let i = Math.floor(vx0 / S); i <= Math.floor(vx1 / S); i++) { const e = groundChunk(i, j); if (e) klara.push([e, i, j]); else miss = true; }
  if (miss) { // under det som saknas: den lilla bilden av hela stan, och bitarna från förra zoomnivån
    const cv = groundCache(); if (cv) { c.save(); c.imageSmoothingEnabled = false; c.transform(HW, HHt, -HW, HHt, (GX0 - GY0) * HW, (GX0 + GY0) * HHt); c.drawImage(cv, 0, 0); c.restore(); }
    const P = GCH.prev; if (P) for (const [k, e] of P.map) { const [i, j] = k.split(','), px = i * P.S, py = j * P.S, o = e.pad / P.s; if (px < vx1 && px + P.S > vx0 && py < vy1 && py + P.S > vy0) c.drawImage(e.cv, px - o, py - o, e.n / P.s, e.n / P.s); }
  } else if (GCH.prev) { gchSlapp(GCH.prev); GCH.prev = null; }
  for (const [e, i, j] of klara) { const o = e.pad / s; c.drawImage(e.cv, i * S - o, j * S - o, e.n / s, e.n / s); }
  return miss;
}
drawGround = function (c) {
  cityFresh();
  drawCityGround(c);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) drawTile(c, x, y);
  // mittlinjen på hemgatan ligger precis i kanten av tomten
  c.save(); c.strokeStyle = '#f4f1ea'; c.lineWidth = 2; c.setLineDash([10, 12]); c.beginPath(); const a1 = iso(RX[1] + 5, RY[1] + 2), b1 = iso(RX[2] - 1, RY[1] + 2); c.moveTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.stroke(); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([4, 6]);
  poly(c, [iso(0, 0), iso(W, 0), iso(W, LOT_H), iso(0, LOT_H)], null, 'rgba(255,255,255,.4)', 1.5); c.setLineDash([]);
};

// ---- ritning: hjälpare ---------------------------------------------------------------------------------
// lamporna tänds när solen går ned och släcks när den går upp, även under ljusa sommarnätter
const glow = () => { if (!G) return false; const h = hourOf(), L = daylight(); return h > L.set - .2 || h < L.rise + .3; };
// hur stor del av fönstren som är tända: många på kvällen, nästan inga mitt i natten
// grannarnas bil på uppfarten (null = borta) och tända fönster efter familjens dygnsrytm – byts ut i grannliv.js
let carOff = () => 0, famLit = () => true;
const famWin = (seed, k) => glow() && !famLit(seed) ? '#5a6488' : litWin(k);
// varje fönster har sin egen läggdags (21–01) och morgon (5–7.5), så ljusen släcks och tänds ett i taget; några nattugglor har tänt hela natten
const litOn = (k, h = hourOf()) => { const r = hash(k, 7); if (r > .94) return true; const bed = 21 + hash(7, k) * 3.8, up = 5.2 + hash(k, 8) * 2.4; return h >= 12 ? r < .82 && h < bed : (r < .82 && h + 24 < bed) || (r < .6 && h >= up); };
const litWin = (k) => glow() ? (litOn(k) ? '#ffd98a' : '#5a6488') : '#bfe0ff';
// snö på taken på vintern
const roofCol = col => seasonOf()[0] === 'vinter' ? '#eef3f7' : col;
function sign(c, x, y, z, txt, col = '#fff', bg = OUT, size = 10) {
  const [sx, sy] = iso(x, y, z); c.font = `800 ${size}px Nunito, sans-serif`; const w = c.measureText(txt).width + 10;
  c.fillStyle = bg; c.beginPath(); c.roundRect(sx - w / 2, sy - size - 2, w, size + 7, 5); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
  c.fillStyle = col; c.textAlign = 'center'; c.fillText(txt, sx, sy + 1);
}
// tända fönster sparas i R.litWin, så att nattens mörker kan släppa igenom dem (render.js)
function winY(c, x0, x1, y, z0, z1, col, st = OUT) { poly(c, [iso(x0, y, z0), iso(x1, y, z0), iso(x1, y, z1), iso(x0, y, z1)], col, st); if (col === '#ffd98a' && R.litWin) R.litWin.push([x0, y, x1, y, z0, z1]); }
function winX(c, x, y0, y1, z0, z1, col, st = OUT) { poly(c, [iso(x, y0, z0), iso(x, y1, z0), iso(x, y1, z1), iso(x, y0, z1)], col, st); if (col === '#ffd98a' && R.litWin) R.litWin.push([x, y0, x, y1, z0, z1]); }
// fönster med karm (och spröjs) på framsidan (+y) eller sidan (+x)
function windowY(c, x0, x1, y, z0, z1, col, opt = {}) {
  winY(c, x0 - .06, x1 + .06, y, z0 - 2, z1 + 2, opt.frame || '#fff'); winY(c, x0, x1, y, z0, z1, col);
  const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, a = iso(xm, y, z0), b = iso(xm, y, z1), d = iso(x0, y, zm), e = iso(x1, y, zm);
  c.strokeStyle = opt.frame || '#fff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.moveTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.stroke();
  if (opt.shut) { winY(c, x0 - .28, x0 - .08, y, z0, z1, opt.shut); winY(c, x1 + .08, x1 + .28, y, z0, z1, opt.shut); }
  if (opt.box) { drawBox(c, x0 - .05, y, z0 - 6, x1 + .05, y + .18, z0 - 1, '#8a5a3b'); for (let i = 0; i < 4; i++) { const [px, py] = iso(x0 + (i + .5) * (x1 - x0) / 4, y + .12, z0 + 1); c.beginPath(); c.arc(px, py, 2.4, 0, 7); c.fillStyle = opt.box[i % opt.box.length]; c.fill(); } }
}
function windowX(c, x, y0, y1, z0, z1, col, opt = {}) {
  winX(c, x, y0 - .06, y1 + .06, z0 - 2, z1 + 2, opt.frame || '#fff'); winX(c, x, y0, y1, z0, z1, col);
  const ym = (y0 + y1) / 2, zm = (z0 + z1) / 2, a = iso(x, ym, z0), b = iso(x, ym, z1), d = iso(x, y0, zm), e = iso(x, y1, zm);
  c.strokeStyle = opt.frame || '#fff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.moveTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.stroke();
}
function roof(c, x, y, w, d, z, type, col) {
  if (type === 'flat') { drawBox(c, x - .1, y - .1, z, x + w + .1, y + d + .1, z + 6, shade(col, -.1)); drawBox(c, x + .2, y + .2, z + 6, x + w - .2, y + d - .2, z + 7, '#9a9aa6', { noStroke: true }); flatRoofDetail(c, x + .2, y + .2, w - .4, d - .4, z + 7); return 0; }
  const rise = type === 'steep' ? Math.min(70, d * 11) : Math.min(48, d * 7.5), mid = y + d / 2, o = .25;
  if (type === 'hip') {
    const top = [iso(x + d / 2, mid, z + rise), iso(x + w - d / 2, mid, z + rise)];
    poly(c, [iso(x - o, y + d + o, z), iso(x + w + o, y + d + o, z), top[1], top[0]], shade(col, -.02));
    poly(c, [iso(x + w + o, y - o, z), iso(x + w + o, y + d + o, z), top[1]], shade(col, -.25));
  } else {
    poly(c, [iso(x - o, y + d + o, z), iso(x + w + o, y + d + o, z), iso(x + w + o, mid, z + rise), iso(x - o, mid, z + rise)], shade(col, -.02));
    poly(c, [iso(x + w + o, y - o, z), iso(x + w + o, y + d + o, z), iso(x + w + o, mid, z + rise)], shade(col, -.25));
    // tegelrader
    c.strokeStyle = shade(col, -.18); c.lineWidth = 1; c.beginPath();
    for (let i = 1; i < 5; i++) { const t = i / 5, a = iso(x - o, y + d + o - t * (d / 2 + o), z + rise * t), b = iso(x + w + o, y + d + o - t * (d / 2 + o), z + rise * t); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
    c.stroke();
  }
  return rise;
}
// platta tak: skarvar i takpappen, fläckar, ventilationshuvar och (på stora tak) ett aggregat. Placeringen följer
// husets läge, så att samma hus alltid ser likadant ut.
function flatRoofDetail(c, x, y, w, d, z) {
  if (w < 1.2 || d < 1.2) return;
  const H = k => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  const snow = seasonOf()[0] === 'vinter';
  c.save(); c.lineWidth = 1; c.strokeStyle = snow ? 'rgba(160,170,190,.35)' : 'rgba(60,60,75,.22)'; c.beginPath();
  for (let a = x + 1.4; a < x + w - .3; a += 1.4) { const p = iso(a, y, z), q = iso(a, y + d, z); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } // takpappens våder
  c.stroke();
  if (!snow) for (let i = 0; i < 2; i++) { const [sx, sy] = iso(x + w * (.2 + H(i) * .6), y + d * (.2 + H(i + 5) * .6), z); c.beginPath(); c.ellipse(sx, sy, 7 + H(i + 9) * 9, 3.5 + H(i + 9) * 4, 0, 0, 7); c.fillStyle = 'rgba(70,70,85,.1)'; c.fill(); } // slitage och vattenfläckar
  c.restore();
  const n = Math.min(3, 1 + Math.floor(w * d / 18));
  for (let i = 0; i < n; i++) { const vx = x + .5 + H(i + 20) * (w - 1.2), vy = y + .5 + H(i + 30) * (d - 1.2); drawBox(c, vx, vy, z, vx + .32, vy + .32, z + 5, '#b9bcc6', { top: '#d5d8e0' }); drawBox(c, vx - .05, vy - .05, z + 5, vx + .37, vy + .37, z + 6.5, '#8c909c'); } // ventilationshuvar
  if (w * d > 24) { const ax = x + w - 2.4, ay = y + .6; drawBox(c, ax, ay, z, ax + 1.6, ay + 1, z + 9, '#c6c9d1', { top: '#dfe2e8' }); const [fx, fy] = iso(ax + .8, ay + .5, z + 9); c.beginPath(); c.ellipse(fx, fy, 9, 4.5, 0, 0, 7); c.fillStyle = '#7d818c'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } // aggregat med fläkt
}
function tree(c, x, y, s = 1, kind = 0) {
  const se = seasonOf()[0];
  if (kind === 1) { // gran
    drawBox(c, x - .07, y - .07, 0, x + .07, y + .07, 10 * s, '#8a5a3b');
    for (let i = 0; i < 3; i++) { const [sx, sy] = iso(x, y, (10 + i * 13) * s), r = (17 - i * 4.5) * s; c.beginPath(); c.moveTo(sx - r, sy); c.lineTo(sx, sy - 20 * s); c.lineTo(sx + r, sy); c.closePath(); c.fillStyle = se === 'vinter' && i === 2 ? '#e9f1f4' : shade('#2f8f63', i * .05); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); }
    return;
  }
  drawBox(c, x - .08, y - .08, 0, x + .08, y + .08, 18 * s, '#8a5a3b');
  const col = se === 'host' ? ['#d98b3a', '#e2b33a', '#c9562f'][Math.floor(hash(x * 3, y * 5) * 3)] : se === 'vinter' ? '#e9f1f4' : shade('#5fbf6f', (hash(x, y) - .5) * .2);
  const [sx, sy] = iso(x, y, 34 * s);
  for (const [dx, dy, r] of [[-7, 3, 10], [7, 3, 10], [0, -5, 13]]) { c.beginPath(); c.arc(sx + dx * s, sy + dy * s, r * s, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); }
  c.beginPath(); c.arc(sx, sy + 1 * s, 10 * s, 0, 7); c.fillStyle = col; c.fill();
  c.beginPath(); c.arc(sx - 4 * s, sy - 7 * s, 5 * s, 0, 7); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill();
}
// bilmodeller (Quaternius, CC0) förrenderade till spriteark av tools/carsprites.js
const CAR_IMG = typeof Image !== 'undefined' && typeof CAR_SPRITES !== 'undefined' ? Object.assign(new Image(), { src: 'img/cars.png' }) : null;
// vanliga bilar; taxi, polis och ambulans (CAR_SPECIAL) väljs bara uttryckligen med sitt id
const CAR_IDS = typeof CAR_SPRITES !== 'undefined' ? Object.keys(CAR_SPRITES).filter(k => !(typeof CAR_SPECIAL !== 'undefined' && CAR_SPECIAL.includes(k))).concat(typeof CAR_LACK !== 'undefined' ? Object.keys(CAR_LACK) : []) : [];
const CAR_FALLBACK = { taxi: '#f6c02a', polis: '#3b3b48', ambulans: '#f4f1ea' };
const CAR_COLMAP = { '#e2553f': 'kombi_rod', '#3fa7d6': 'kombi_bla', '#f2a541': 'sport_orange', '#5fbf6f': 'liten_gron', '#a05bd6': 'sport_lila', '#f4f1ea': 'sport_vit', '#3b3b48': 'liten_ljusbla', '#f6d02a': 'sport_gul' };
// riktningarna i spriteken (fram i spelvärlden); diagonalerna används mitt i en sväng (vehTurn i fordonfx.js)
const VEH_DV = { px: [1, 0], nx: [-1, 0], py: [0, 1], ny: [0, -1], pp: [Math.SQRT1_2, Math.SQRT1_2], pn: [Math.SQRT1_2, -Math.SQRT1_2], np: [-Math.SQRT1_2, Math.SQRT1_2], nn: [-Math.SQRT1_2, -Math.SQRT1_2] };
// skugga under ett fordon: rektangel hl × hw längs riktningen key
function vehShadow(c, x, y, key, hl, hw) {
  const [fx, fy] = VEH_DV[key] || VEH_DV.px;
  c.save(); c.globalAlpha = .22; c.fillStyle = '#1d1828'; c.beginPath();
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([a, b], i) => { const [u, v] = iso(x + fx * hl * a - fy * hw * b, y + fy * hl * a + fx * hw * b, 0); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.closePath(); c.fill(); c.restore();
}
function carSprite(c, x, y, vert, col, flip, siren, opt) {
  if (!CAR_IMG || !CAR_IMG.complete || !CAR_IMG.naturalWidth) return false;
  // personbilarna: kropp och lack (billack.js); övriga fordon har en egen bild per id
  const LB = !CAR_SPRITES[col] && typeof carLackFor === 'function' ? carLackFor(col) : null;
  const id = LB ? LB.kropp : CAR_SPRITES[col] ? col : CAR_COLMAP[col] || CAR_IDS[Math.floor(hash(col.length, col.charCodeAt(1) || 0) * CAR_IDS.length)];
  const key = opt && opt.dk && CAR_SPRITES[id] && CAR_SPRITES[id][opt.dk] ? opt.dk : (flip ? 'n' : 'p') + (vert ? 'y' : 'x'); // dk: diagonal mitt i en sväng
  const S = CAR_SPRITES[id] && CAR_SPRITES[id][key]; if (!S) return false;
  const img = typeof carImg === 'function' ? carImg(S) : CAR_IMG; if (!img) return false;
  const [sx, sy, w, h, ax, ay] = S, k = CAR_SPRITE_RES, [px, py] = iso(x, y, 0);
  vehShadow(c, x, y, key, 1.55, .7); // mjuk skugga under bilen
  if (!(LB && carLagerDraw(c, LB, key, px, py, opt))) cbRita(c, img, S, px - ax / k, py - ay / k, w / k, h / k);
  // lampor från modellen: i trafiken (opt.car) bromsljus och blinkers efter bilens läge, polis och ambulans med blåljus
  const lc = opt && opt.car, pol = id === 'polis' || id === 'ambulans';
  if (opt && opt.park) { /* parkerad: lamporna är släckta */ }
  else if (typeof CAR_LAMPS !== 'undefined' && CAR_LAMPS[id]) vehLamps(c, id, key, px, py, vehLampState(lc ? (pol ? Object.assign({}, lc, { pol: 1, siren }) : lc) : { siren, pol: 1 }));
  else if (siren && (id === 'polis' || id === 'ambulans')) { // blinkande blåljus på taket
    const f = flip ? -1 : 1, on = Math.floor(R.time * 6) % 2, zt = id === 'polis' ? 44 : 80, off = id === 'polis' ? -.1 : .9;
    for (const [k2, d] of [[0, -.35], [1, .35]]) { const [bx, by] = vert ? iso(x + d, y + off * f, zt) : iso(x + off * f, y + d, zt); c.save(); c.globalAlpha = (k2 === on) ? .9 : .25; c.beginPath(); c.arc(bx, by, 9, 0, 7); c.fillStyle = id === 'polis' || k2 ? '#4aa3ff' : '#ff5a5a'; c.fill(); c.restore(); }
  }
  if (glow() && !(opt && opt.park)) { const [fx, fy] = VEH_DV[key], [hx, hy] = iso(x + 2.3 * fx, y + 2.3 * fy, 4); c.save(); c.globalAlpha = .3; c.beginPath(); c.ellipse(hx, hy, 24, 12, 0, 0, 7); c.fillStyle = '#fff3b0'; c.fill(); c.restore(); }
  return true;
}
// ---- fordon med egen sprite och riktiga lampor (postbilen) ---------------------------------------------
// Lampornas lägen kommer från modellen (CAR_LAMPS i js/carsprites.js), bara de som syns från det hållet.
// Halvljus och bakljus lyser alltid (som i Sverige), bromsljusen när bilen bromsar eller står,
// blinkers när den svänger och varningsblinkers när den står och lämnar post. Backljuset är släckt.
function vehLampState(car) {
  if (!car) return {};
  // parkerad (flyttbilen): motorn av, parkeringsljus och varningsblinkers
  if (car.park) { const ph = Math.sin(R.time * 11) > 0; return { park: true, hz: true, bl: ph, br: ph }; }
  if (car.av) return { av: 1 }; // avstängd (matbilen som säljer): alla lampor släckta
  // utryckning: blåljusen blinkar växelvis vänster/höger (dubbelblixt), vita blixtljus emellanåt
  // utryckning: blåljusen; ett fordon i trafiken (med fart v) får även bromsljus och blinkers
  let B = {};
  if (car.pol) { if (car.siren) { const t = R.time * 2.6 % 1, a = t < .25 && (t * 16 | 0) % 2 === 0, b = t >= .5 && t < .75 && (t * 16 | 0) % 2 === 0; B = { bL: a, bR: b, fl: (R.time * 7.3 % 1) < .08 }; } if (car.v == null) return B; }
  const hz = car.kind === 'post' && car.dwell > 0, ph = Math.sin(R.time * 11) > 0;
  // wn: orange varningsljus (sopbil, plogbil, bärgningsbil) blinkar dubbelt, som en roterande lampa
  return Object.assign({ brake: car.v < car.vmax * .5, bl: ph && (hz || car.blink === 'L'), br: ph && (hz || car.blink === 'R'), hz, door: (car.kind === 'buss' || car.kind === 'skolbuss') && car.dwell > 0, wn: R.time * 1.6 % 1 < .14 || (R.time * 1.6 + .3) % 1 < .14 }, B);
}
const LAMP_COL = { warn: '#ffa21a', sign: '#ffad33', door: '#0b0e12', head: '#fffbe6', drl: '#f2f8ff', pos: '#fffbe6', side: '#ffa31a', blueL: '#3d8bff', blueR: '#3d8bff', flash: '#ffffff', tail: '#e8352b', brake: '#ff2a1f', rev: '#ffffff', bl: '#ffa31a', br: '#ffa31a', roof: '#ffb52e' };
// helljus, dimljus och backljus är släckta; halvljus och varselljus släcks när bilen står parkerad
function vehLampOn(k, st) { if (st.av) return false; if (k === 'warn') return !!st.wn; return ((k === 'head' || k === 'drl') && !st.park) || k === 'pos' || k === 'sign' || (k === 'door' && st.door) || k === 'side' || k === 'tail' || k === 'roof' || (k === 'brake' && st.brake) || (k === 'blueL' && st.bL) || (k === 'blueR' && st.bR) || (k === 'flash' && st.fl) || (k === 'bl' && st.bl) || (k === 'br' && st.br); }
function vehLamps(c, id, key, px, py, st) {
  const Ls = typeof CAR_LAMPS !== 'undefined' && CAR_LAMPS[id] && CAR_LAMPS[id][key]; if (!Ls) return;
  if (BUSS_LJUS[id]) { if (st.door) bussDorrar(c, id, key, px, py); if (!st.av && glow()) bussSkylt(c, id, key, px, py); }
  for (const [k, dx, dy, r] of Ls) {
    if (!vehLampOn(k, st)) continue;
    if (k === 'door') continue; // ritas av bussDorrar (bussljus.js)
    if (k === 'sign' && BUSS_LJUS[id]) continue; // ritas av bussSkylt (bussljus.js)
    if (k === 'sign') { if (glow()) { c.save(); c.globalAlpha = .22; c.beginPath(); c.arc(px + dx, py + dy, 4, 0, 7); c.fillStyle = LAMP_COL.sign; c.fill(); c.restore(); } continue; } // skylten: texten är orange i spriten, på natten ett svagt sken
    const big = k === 'warn' || k === 'brake' || k === 'bl' || k === 'br' || k === 'blueL' || k === 'blueR' || k === 'flash' || (k === 'tail' && st.brake);
    c.save(); c.globalAlpha = big ? .38 : .2; c.beginPath(); c.arc(px + dx, py + dy, Math.min(r, 3) * (big ? 1.8 : 1.4), 0, 7); c.fillStyle = LAMP_COL[k]; c.fill();
    c.globalAlpha = 1; c.beginPath(); c.arc(px + dx, py + dy, r * (k === 'tail' && !st.brake ? .75 : 1), 0, 7); c.fillStyle = k === 'tail' && st.brake ? LAMP_COL.brake : LAMP_COL[k]; c.fill(); c.restore();
  }
}
function vehSprite(c, x, y, v, d, id, car) {
  if (!CAR_IMG || !CAR_IMG.complete || !CAR_IMG.naturalWidth || !CAR_SPRITES[id]) return false;
  const key = car && car.dk && CAR_SPRITES[id][car.dk] ? car.dk : (d < 0 ? 'n' : 'p') + (v ? 'y' : 'x'), S = CAR_SPRITES[id][key]; if (!S) return false;
  const img = typeof carImg === 'function' ? carImg(S) : CAR_IMG; if (!img) return false;
  const [sx, sy, w, h, ax, ay] = S, k = CAR_SPRITE_RES, [px, py] = iso(x, y, 0), hl = (car && car.hl) || 1.8, hw = .78;
  vehShadow(c, x, y, key, hl, hw);
  cbRita(c, img, S, px - ax / k, py - ay / k, w / k, h / k);
  vehLamps(c, id, key, px, py, vehLampState(car));
  return true;
}
function carDraw(c, x, y, vert, col, flip, siren, opt) {
  if (carSprite(c, x, y, vert, col, flip, siren, opt)) return;
  col = CAR_FALLBACK[col] || col;
  // bilarna är i figurernas skala: ca 3 rutor långa och 1,3 breda
  const L = 1.5, Wd = .62, f = flip ? -1 : 1;
  const [a0, a1, b0, b1] = vert ? [x - Wd, x + Wd, y - L, y + L] : [x - L, x + L, y - Wd, y + Wd];
  drawBox(c, a0, b0, 7, a1, b1, 27, col);
  // kupé lite bakåt, med vindrutor
  const k0 = -L * .55 * f, k1 = L * .4 * f, [ka, kb] = [Math.min(k0, k1), Math.max(k0, k1)];
  const [c0, c1, d0, d1] = vert ? [x - Wd + .08, x + Wd - .08, y + ka, y + kb] : [x + ka, x + kb, y - Wd + .08, y + Wd - .08];
  drawBox(c, c0, d0, 27, c1, d1, 46, shade(col, .1), { left: '#bfe0ff', right: '#9fc8ee' });
  drawBox(c, c0 + .02, d0 + .02, 46, c1 - .02, d1 - .02, 47, shade(col, .2), { noStroke: true });
  // strålkastare och baklyktor
  const front = vert ? [[x - Wd * .6, y + L * f], [x + Wd * .6, y + L * f]] : [[x + L * f, y - Wd * .6], [x + L * f, y + Wd * .6]];
  for (const [hx, hy] of front) { const [sx, sy] = iso(hx, hy, 18); c.beginPath(); c.arc(sx, sy, 2.6, 0, 7); c.fillStyle = '#fff6c4'; c.fill(); }
  const back = vert ? [[x - Wd * .6, y - L * f], [x + Wd * .6, y - L * f]] : [[x - L * f, y - Wd * .6], [x - L * f, y + Wd * .6]];
  for (const [hx, hy] of back) { const [sx, sy] = iso(hx, hy, 18); c.beginPath(); c.arc(sx, sy, 2.2, 0, 7); c.fillStyle = '#e2553f'; c.fill(); }
  const wheels = vert ? [[a1, y - L * .62], [a1, y + L * .62]] : [[x - L * .62, b1], [x + L * .62, b1]];
  for (const [wx, wy] of wheels) { const [sx, sy] = iso(wx, wy, 8); c.beginPath(); c.ellipse(sx, sy, 8, 8, 0, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.arc(sx, sy, 3.2, 0, 7); c.fillStyle = '#b9c0cc'; c.fill(); }
  if (glow()) { const [hx, hy] = vert ? iso(x, y + (L + .8) * f, 6) : iso(x + (L + .8) * f, y, 6); c.save(); c.globalAlpha = .28; c.beginPath(); c.ellipse(hx, hy, 22, 11, 0, 0, 7); c.fillStyle = '#fff3b0'; c.fill(); c.restore(); }
}
function lamp(c, x, y) {
  drawBox(c, x - .05, y - .05, 0, x + .05, y + .05, 56, '#3b3b48'); const [lx, ly] = iso(x, y, 58);
  c.beginPath(); c.arc(lx, ly, 5, 0, 7); c.fillStyle = glow() ? '#ffe9a8' : '#f4f1ea'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
  if (glow()) { c.save(); c.globalAlpha = .16; c.beginPath(); c.ellipse(lx, ly + 58, 34, 17, 0, 0, 7); c.fillStyle = '#ffe9a8'; c.fill(); c.restore(); }
}
function bench(c, x, y, vert) {
  if (vert) { drawBox(c, x, y, 7, x + .4, y + 1.3, 10, '#b5734a'); drawBox(c, x, y, 10, x + .08, y + 1.3, 18, '#b5734a'); for (const yy of [y + .1, y + 1.1]) drawBox(c, x + .05, yy, 0, x + .35, yy + .1, 7, '#3b3b48'); }
  else { drawBox(c, x, y, 7, x + 1.3, y + .4, 10, '#b5734a'); drawBox(c, x, y, 10, x + 1.3, y + .08, 18, '#b5734a'); for (const xx of [x + .1, x + 1.1]) drawBox(c, xx, y + .05, 0, xx + .1, y + .35, 7, '#3b3b48'); }
}
function umbrella(c, x, y, col, z = 30) {
  drawBox(c, x - .03, y - .03, 0, x + .03, y + .03, z, '#9a9aa6'); const [ux, uy] = iso(x, y, z);
  c.beginPath(); c.moveTo(ux - 20, uy + 6); c.quadraticCurveTo(ux, uy - 14, ux + 20, uy + 6); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
  c.beginPath(); c.moveTo(ux - 7, uy + 3); c.quadraticCurveTo(ux, uy - 9, ux + 7, uy + 3); c.fillStyle = '#fff'; c.fill();
}
const P1 = (list, ref, x0, y0, x1, y1, z1, draw) => list.push({ x0, y0, x1, y1, z0: 0, z1, ref, draw });

// ---- grannarnas hus ----------------------------------------------------------------------------------------
function homeGeo(h) {
  const L = HOME_SLOTS[h.slot], S = homeStyle(h);
  const hw = S.big ? 9.5 : 8, hd = S.big ? 7 : 6, f = L.face;
  const hx = L.x0 + 1.5, hy = f > 0 ? L.y1 - 5.5 - hd : L.y0 + 5;
  const gw = 3.2, gd = 5, gx = hx + hw + .3, gy = f > 0 ? hy + hd - gd : hy;
  const drive = f > 0 ? [gx + .2, gy + gd, gx + gw - .2, L.y1] : [gx + .2, L.y0, gx + gw - .2, gy];
  const floors = S.big || S.tower ? 2 : 1;
  return { L, S, f, hx, hy, hw, hd, gx, gy, gw, gd, drive, door: hx + hw / 2, floors, H1: floors === 2 ? 132 : 76 };
}
// ytterdörren mot gatan: på framsidan, eller på norra väggen för hus vars framsida vetter bort från kameran (face -1)
const homeFront = q => q.f > 0 ? q.door : q.hx + 2.1;
// uppfart till garaget, gång från trottoaren till ytterdörren och (face -1) altan med gång i trädgården
function homeGround(q, rect) {
  rect(...q.drive, '#cdbfa8');
  if (q.f > 0) rect(q.door - .5, q.hy + q.hd, q.door + .5, q.L.y1, '#e6dccb');
  else {
    rect(homeFront(q) - .5, q.L.y0, homeFront(q) + .5, q.hy, '#e6dccb');
    rect(q.hx + 1, q.hy + q.hd, q.hx + q.hw - 1, q.hy + q.hd + 2, (x, y) => (x % 2) ? '#c9a27a' : '#bf9670'); rect(q.door - .5, q.hy + q.hd + 2, q.door + .5, q.L.y1 - 1, '#e6dccb');
  }
}
function drawHouse(c, q, h) {
  const { S, f, hx: x, hy: y, hw: w, hd: d, H1, floors } = q, seed = S.seed;
  const wall = S.wall, trim = shade(wall, -.22), shut = S.roofType === 'hip' || seed % 3 === 1 ? shade(S.roof, .05) : null;
  // skorsten bakom nocken
  if (S.roofType !== 'flat') drawBox(c, x + w * .72, y + d * .2, H1, x + w * .72 + .6, y + d * .2 + .6, H1 + 62, '#9a5a45', { top: '#3b3b48' });
  drawBox(c, x - .1, y - .1, 0, x + w + .1, y + d + .1, 7, '#b9b2a6');
  drawBox(c, x, y, 7, x + w, y + d, H1, wall);
  // panel/locklistpanel på trähus
  if (seed % 2 === 0 && !S.art) { c.strokeStyle = shade(wall, -.08); c.lineWidth = 1; c.beginPath(); for (let z = 14; z < H1; z += 7) { const a = iso(x, y + d, z), b = iso(x + w, y + d, z), e = iso(x + w, y, z); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); } c.stroke(); }
  if (S.art) for (let i = 0; i < 7; i++) { const [px, py] = iso(x + w, y + .6 + hash(seed, i) * (d - 1.2), 14 + hash(i, seed) * (H1 - 30)); c.beginPath(); c.arc(px, py, 6 + hash(i, 3) * 6, 0, 7); c.fillStyle = ['#ff7eb6', '#f6d04d', '#5b6cff', '#5fbf6f', '#e2553f'][i % 5]; c.globalAlpha = .85; c.fill(); c.globalAlpha = 1; }
  // våningsband
  for (let fl = 1; fl < floors; fl++) { const z = 7 + fl * 62; winY(c, x, x + w, y + d, z - 2, z + 2, trim, null); winX(c, x + w, y, y + d, z - 2, z + 2, trim, null); }
  const box = S.flowers || S.roses ? (S.roses ? ['#e2553f', '#c0392b'] : ['#f6d04d', '#ff7eb6', '#fff']) : null;
  for (let fl = 0; fl < floors; fl++) {
    const zb = 7 + fl * 62;
    for (let wx = x + .6, i = 0; wx + .9 <= x + w - .4; wx += 1.55, i++) {
      if (fl === 0 && Math.abs(wx + .45 - q.door) < (f > 0 ? 1.1 : 1.6)) continue;
      windowY(c, wx, wx + .9, y + d, zb + 20, zb + 46, famWin(seed, seed * 31 + fl * 7 + i), { shut, box: fl === 0 ? box : null });
    }
    for (let wy = y + .7, i = 0; wy + .9 <= y + d - .3; wy += 1.8, i++) windowX(c, x + w, wy, wy + .9, zb + 20, zb + 46, famWin(seed, seed * 17 + fl * 5 + i + 50));
  }
  // dörr eller altandörr
  if (f > 0) {
    winY(c, q.door - .45, q.door + .45, y + d, 7, 56, '#fff'); winY(c, q.door - .38, q.door + .38, y + d, 7, 52, ['#3fa7d6', '#e2553f', '#2f8f83', '#6b3f26', '#f2a541'][seed % 5]);
    const [kx, ky] = iso(q.door + .25, y + d, 30); c.beginPath(); c.arc(kx, ky, 1.6, 0, 7); c.fillStyle = GOLD; c.fill();
    windowY(c, q.door - .2, q.door + .2, y + d, 38, 48, famWin(seed, seed));
    drawBox(c, q.door - .9, y + d, 0, q.door + .9, y + d + .7, 7, '#cfc6b8');
    drawBox(c, q.door - .95, y + d, 60, q.door + .95, y + d + .9, 64, roofCol(S.roof));
    for (const px of [q.door - .85, q.door + .75]) drawBox(c, px, y + d + .75, 7, px + .1, y + d + .85, 60, '#fff');
    if (glow()) { const [lx, ly] = iso(q.door + .7, y + d, 50); c.save(); c.globalAlpha = .5; c.beginPath(); c.arc(lx, ly, 8, 0, 7); c.fillStyle = '#ffe9a8'; c.fill(); c.restore(); }
  } else {
    winY(c, q.door - 1.1, q.door + 1.1, y + d, 7, 58, '#fff'); winY(c, q.door - 1, q.door + 1, y + d, 7, 56, famWin(seed, seed + 3));
    const a = iso(q.door, y + d, 7), b = iso(q.door, y + d, 56); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  }
  const rise = roof(c, x, y, w, d, H1, S.roofType, roofCol(S.roof));
  if (S.roofType === 'flat') { drawBox(c, x + w - 2.4, y + .6, H1 + 6, x + w - 1, y + 1.8, H1 + 18, '#c9ced6'); }
  if (S.tower) {
    const tx = x + w - 1.6, ty = y + .3;
    drawBox(c, tx, ty, H1, tx + 1.4, ty + 1.4, H1 + 46, shade(wall, -.05)); windowY(c, tx + .4, tx + 1, ty + 1.4, H1 + 16, H1 + 34, famWin(seed, seed + 9));
    const [ax, ay] = iso(tx + .7, ty + .7, H1 + 46); c.beginPath(); c.moveTo(ax - 26, ay + 8); c.lineTo(ax, ay - 26); c.lineTo(ax + 26, ay + 8); c.lineTo(ax, ay + 20); c.closePath(); c.fillStyle = shade(S.roof, -.1); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
  }
  if (S.dish) { const [dx, dy] = iso(x + 1.2, y + d * .5, H1 + rise * .55 + 8); c.beginPath(); c.ellipse(dx, dy, 9, 6, -.5, 0, 7); c.fillStyle = '#e8e8ee'; c.fill(); c.strokeStyle = OUT; c.stroke(); }
  if (S.lights) { const a0 = iso(x, y + d + .25, H1), a1 = iso(x + w, y + d + .25, H1); for (let i = 0; i <= 14; i++) { const t = i / 14, px = a0[0] + (a1[0] - a0[0]) * t, py = a0[1] + (a1[1] - a0[1]) * t + Math.sin(t * Math.PI * 3) * 3 + 4; c.beginPath(); c.arc(px, py, 2.4, 0, 7); c.fillStyle = ['#ff7eb6', '#f6d04d', '#5fbf6f', '#3fa7d6'][(i + Math.floor(R.time * 2)) % 4]; c.globalAlpha = glow() ? 1 : .8; c.fill(); c.globalAlpha = 1; } }
  if (S.notes) { const [nx, ny] = iso(x + w * .3, y + d, H1 + 20 + Math.sin(R.time * 2) * 4); c.font = '15px sans-serif'; c.textAlign = 'center'; c.fillText('🎵', nx, ny); c.fillText('🎶', nx + 28, ny - 10 + Math.cos(R.time * 2) * 3); }
  if (hh().some(s => s.awayKind === 'stad' && s.trip && s.trip.sur === h.sur)) { const [bx, by] = iso(x + w / 2, y + d / 2, H1 + rise + 40 + Math.sin(R.time * 3) * 4); c.font = '22px sans-serif'; c.textAlign = 'center'; c.fillText('📍', bx, by); }
}
function drawGarage(c, q) {
  const { gx: x, gy: y, gw: w, gd: d, f, S } = q;
  drawBox(c, x, y, 0, x + w, y + d, 50, shade(S.wall, -.06));
  drawBox(c, x - .1, y - .1, 50, x + w + .1, y + d + .1, 55, roofCol(shade(S.roof, -.05)));
  if (f > 0) { winY(c, x + .3, x + w - .3, y + d, 0, 38, '#e8e4dc'); c.strokeStyle = '#b9b2a6'; c.lineWidth = 1; c.beginPath(); for (let z = 6; z < 38; z += 6) { const a = iso(x + .3, y + d, z), b = iso(x + w - .3, y + d, z); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke(); }
  else windowY(c, x + .8, x + w - .8, y + d, 20, 36, litWin(S.seed + 70));
  windowX(c, x + w, y + 1.5, y + 2.4, 20, 36, litWin(S.seed + 71));
  if (S.hoop && f > 0) { drawBox(c, x + w / 2 - .5, y + d, 54, x + w / 2 + .5, y + d + .1, 70, '#fff'); const [rx, ry] = iso(x + w / 2, y + d + .35, 54); c.beginPath(); c.ellipse(rx, ry, 7, 3.5, 0, 0, 7); c.strokeStyle = '#e2553f'; c.lineWidth = 2; c.stroke(); }
}
// trädgårdsdetaljer efter personlighet
const YARD = {
  pool(c, r) { const [x0, y0, x1, y1] = r; drawBox3(c, x0, y0, 0, x1, y1, 3, '#f4f1ea', { top: '#5ec8f0' }); poly(c, [iso(x0 + .25, y0 + .25, 3), iso(x1 - .25, y0 + .25, 3), iso(x1 - .25, y1 - .25, 3), iso(x0 + .25, y1 - .25, 3)], '#4fb8e6', null); const [sx, sy] = iso((x0 + x1) / 2, (y0 + y1) / 2, 3); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(sx + Math.sin(R.time) * 4, sy, 12, 4, 0, 0, Math.PI); c.stroke(); drawBox3(c, x1 - .2, y0 + .4, 3, x1 - .1, y0 + .9, 14, '#c9ced6'); },
  swing(c, r) { const [x0, y0] = r; drawBox3(c, x0 + .2, y0 + .5, 0, x0 + .3, y0 + .6, 36, '#e2553f'); drawBox3(c, x0 + 1.9, y0 + .5, 0, x0 + 2, y0 + .6, 36, '#e2553f'); drawBox3(c, x0 + .2, y0 + .5, 36, x0 + 2, y0 + .6, 39, '#e2553f'); const sw = Math.sin(R.time * 2) * .15; for (const sx of [x0 + .7, x0 + 1.5]) { const a = iso(sx, y0 + .55, 36), b = iso(sx, y0 + .55 + sw, 12); c.strokeStyle = '#555'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); drawBox3(c, sx - .2, y0 + .45 + sw, 10, sx + .2, y0 + .65 + sw, 12, '#3fa7d6'); } },
  veg(c, r) { const [x0, y0] = r; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const bx = x0 + .2 + i * 1.2, by = y0 + .2 + j * 1.1; drawBox3(c, bx, by, 0, bx + 1, by + .8, 7, '#8a5a3b', { top: '#5a3a20' }); for (let k = 0; k < 3; k++) { const [px, py] = iso(bx + .2 + k * .3, by + .4, 9); c.beginPath(); c.arc(px, py, 3, 0, 7); c.fillStyle = (i + j + k) % 3 ? '#5fbf6f' : '#e2553f'; c.fill(); } } },
  hammock(c, r) { const [x0, y0] = r; drawBox3(c, x0 + .2, y0 + .3, 0, x0 + .3, y0 + .4, 30, '#8a5a3b'); drawBox3(c, x0 + .2, y0 + 2.3, 0, x0 + .3, y0 + 2.4, 30, '#8a5a3b'); const a = iso(x0 + .25, y0 + .35, 26), b = iso(x0 + .25, y0 + 2.35, 26); c.strokeStyle = '#f2a541'; c.lineWidth = 5; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 16, b[0], b[1]); c.stroke(); c.strokeStyle = '#e2553f'; c.lineWidth = 1.5; c.stroke(); },
  messy(c, r) { const [x0, y0] = r; const [tx, ty] = iso(x0 + .6, y0 + .8, 3); c.beginPath(); c.ellipse(tx, ty, 8, 4, 0, 0, 7); c.lineWidth = 3; c.strokeStyle = '#2a2a33'; c.stroke(); drawBox3(c, x0 + 1.3, y0 + .3, 0, x0 + 1.9, y0 + .8, 12, '#5d7a5a'); drawBox3(c, x0 + .4, y0 + 1.4, 0, x0 + 1.2, y0 + 1.8, 5, '#9a9aa6'); for (let i = 0; i < 6; i++) { const [px, py] = iso(x0 + hash(i, 3) * 2, y0 + hash(3, i) * 2, 0); c.strokeStyle = '#4f8f3f'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, py); c.lineTo(px - 2, py - 8); c.moveTo(px, py); c.lineTo(px + 2, py - 7); c.stroke(); } },
  trampoline(c, r) { const [x0, y0] = r; f3Mark(c, 'studsmatta', x0 + 1, y0 + 1, '#3fa7d6'); const [sx, sy] = iso(x0 + 1, y0 + 1, 10); c.beginPath(); c.ellipse(sx, sy, 30, 15, 0, 0, 7); c.fillStyle = '#3fa7d6'; c.fill(); c.strokeStyle = OUT; c.stroke(); c.beginPath(); c.ellipse(sx, sy, 24, 12, 0, 0, 7); c.fillStyle = '#2e2e36'; c.fill(); },
  gnome(c, r) { const [x0, y0] = r; for (let i = 0; i < 2; i++) { const [gx, gy] = iso(x0 + .4 + i * .8, y0 + .4, 0); c.fillStyle = '#3fa7d6'; c.fillRect(gx - 3, gy - 8, 6, 8); c.beginPath(); c.arc(gx, gy - 10, 3, 0, 7); c.fillStyle = '#f6cfa9'; c.fill(); c.beginPath(); c.moveTo(gx - 4, gy - 11); c.lineTo(gx, gy - 22); c.lineTo(gx + 4, gy - 11); c.closePath(); c.fillStyle = '#e2553f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } },
  bbq(c, r) { const [x0, y0] = r; drawBox3(c, x0 + .3, y0 + .3, 0, x0 + 2.2, y0 + 1.6, 2, '#c9a27a'); drawBox3(c, x0 + .6, y0 + .5, 2, x0 + 1.2, y0 + .9, 14, '#3b3b48'); for (const [tx, ty] of [[x0 + 1.4, y0 + .6]]) { drawBox3(c, tx, ty, 9, tx + .7, ty + .7, 11, '#fff'); drawBox3(c, tx + .3, ty + .3, 2, tx + .4, ty + .4, 9, '#9a9aa6'); } umbrella(c, x0 + 1.75, y0 + .95, '#f2a541', 34); }
};
function homePrims(list) {
  for (const h of households()) {
    const q = homeGeo(h), { L, S, f } = q, ref = { k: 'place', id: 'hus:' + h.sur };
    P1(list, ref, q.hx - .1, q.hy - .1, q.hx + q.hw + .1, q.hy + q.hd + (f > 0 ? .9 : .1), q.H1 + 120, c => drawHouse(c, q, h));
    for (let i = 0; i < q.floors * 2; i++) cityC.glow.push([q.hx + q.hw * (.25 + (i % 2) * .5), q.hy + q.hd + .3, 40 + Math.floor(i / 2) * 62, 70, '255,215,140', 'win']);
    P1(list, ref, q.gx, q.gy, q.gx + q.gw, q.gy + q.gd + (S.hoop ? .4 : 0), 75, c => drawGarage(c, q));
    // platser för trädgårdsdetaljer (framsida eller baksida som syns, och sidan)
    const yA0 = q.hy + q.hd + (f > 0 ? 1.2 : 2.6), spots = [];
    if (f > 0) { spots.push([L.x0 + .6, yA0, q.door - 1.2, L.y1 - .6]); spots.push([q.door + 1, yA0, q.gx - .4, L.y1 - .6]); }
    else { spots.push([L.x0 + .6, yA0, L.x0 + 5, L.y1 - .6]); spots.push([q.door + 1.5, yA0, q.gx + q.gw, L.y1 - .6]); }
    const side = [q.gx + q.gw + .5, q.gy - (f > 0 ? 4 : -1), L.x1 - .5, q.gy + q.gd + (f > 0 ? 0 : 4)];
    if (side[2] - side[0] >= 2.2) spots.unshift(side);
    const feats = ['pool', 'trampoline', 'swing', 'veg', 'hammock', 'messy', 'bbq'].filter(k => k === 'trampoline' ? S.swing && S.seed % 2 : k === 'bbq' ? S.seed % 3 === 0 : S[k]);
    if (S.gnome) feats.push('gnome');
    feats.slice(0, spots.length).forEach((k, i) => { const r = spots[i], w = Math.min(r[2] - r[0], k === 'pool' ? 2.4 : 2.4), d = Math.min(r[3] - r[1], k === 'pool' ? 4 : 2.6); if (w < 1 || d < 1) return; const rr = [r[0], r[1], r[0] + w, r[1] + d]; P1(list, ref, rr[0], rr[1], rr[2], rr[3], 45, c => YARD[k](c, rr)); });
    // häck, staket, rabatter, träd, brevlåda och bil
    if (S.hedge) { P1(list, ref, L.x0, L.y0, L.x0 + .5, L.y1, 30, c => drawBox(c, L.x0, L.y0, 0, L.x0 + .5, L.y1, 28, '#3f7a4a', { top: '#4f9a5a' })); P1(list, ref, L.x0 + .5, L.y1 - .5, q.drive[0] - .2, L.y1, 30, c => drawBox(c, L.x0 + .5, L.y1 - .5, 0, (f > 0 ? q.door - .6 : q.drive[0] - .2), L.y1, 28, '#3f7a4a', { top: '#4f9a5a' })); }
    if (S.fence) P1(list, ref, L.x0, L.y1 - .15, q.drive[0], L.y1, 20, c => { c.strokeStyle = '#fff'; c.lineWidth = 2.5; for (let x = L.x0 + .2; x < q.drive[0] - .1; x += .4) { if (f > 0 && Math.abs(x - q.door) < .6) continue; const [px, py] = iso(x, L.y1 - .1); c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - 14); c.stroke(); } const a = iso(L.x0 + .2, L.y1 - .1, 9), b = iso(q.drive[0] - .1, L.y1 - .1, 9); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
    if (S.flowers || S.roses) P1(list, ref, q.hx, q.hy + q.hd + .1, q.hx + q.hw, q.hy + q.hd + .6, 10, c => { for (let i = 0; i < 12; i++) { const px = q.hx + .3 + i * (q.hw - .6) / 11; if (f > 0 && Math.abs(px - q.door) < 1) continue; const [sx, sy] = iso(px, q.hy + q.hd + .35, 3); c.beginPath(); c.arc(sx, sy, 3.6, 0, 7); c.fillStyle = S.roses ? ['#e2553f', '#c0392b'][i % 2] : ['#f6d04d', '#ff7eb6', '#fff', '#a05bd6'][i % 4]; c.fill(); c.beginPath(); c.arc(sx, sy + 3, 3, 0, Math.PI); c.fillStyle = '#4f9a4f'; c.fill(); } });
    const trees = [[L.x0 + 1, L.y0 + 1.2, 1.2, 0], [L.x1 - 1.2, L.y0 + 1.5, 1.1, 1], [L.x0 + .9, f > 0 ? q.hy + 1 : L.y1 - 1.2, .9, S.seed % 2]];
    for (const [tx, ty, s, k] of trees) P1(list, ref, tx - .3, ty - .3, tx + .3, ty + .3, 80, c => tree(c, tx, ty, s, k));
    const mb = f > 0 ? [q.drive[0] - .5, L.y1 - .3] : [q.drive[0] - .5, L.y0 + .4];
    P1(list, ref, mb[0] - .15, mb[1] - .15, mb[0] + .15, mb[1] + .15, 30, c => { drawBox(c, mb[0] - .04, mb[1] - .04, 0, mb[0] + .04, mb[1] + .04, 18, '#5a3a20'); drawBox(c, mb[0] - .15, mb[1] - .12, 18, mb[0] + .15, mb[1] + .12, 26, ['#3fa7d6', '#e2553f', '#5fbf6f', '#f6d04d'][S.seed % 4]); sign(c, mb[0], mb[1], 40, h.sur, OUT, '#fff', 9); });
    if (f > 0 && S.seed % 3 !== 0) { const cx = q.gx + q.gw / 2, cy = q.gy + q.gd + 1.9; P1(list, ref, cx - .7, cy - 1.6, cx + .7, cy + 1.6, 52, c => { const o = carOff(h, q); if (o == null) return; carDraw(c, cx, cy + o, true, ['#e2553f', '#3fa7d6', '#f2a541', '#f4f1ea', '#3b3b48', '#5fbf6f', '#a05bd6', '#f6d02a'][S.seed % 8], false, 0, { park: 1, dirt: hash(S.seed, 7) * .5 }); }); }
  }
}

// ---- stadens byggnader ---------------------------------------------------------------------------------------
function closedSign(c, P) { if (!isOpen(P)) sign(c, P.x + P.w / 2, P.y + P.d + .2, 30, 'Stängt', '#fff', '#8d8d99', 9); }
// är någon i familjen på platsen: på besök, på jobbet eller inlagd på sjukhuset?
function atPlace(s, k) { return (s.awayKind === 'stad' && s.trip && s.trip.p === k) || (s.state === 'away' && s.awayKind === 'work' && s.job && CAREERS[s.job.c].place === k) || (k === 'sjukhus' && s.state === 'away' && s.awayKind === 'akuten'); }
function hereMark(c, k, x, y, z) { if (hh().some(s => atPlace(s, k))) { const [bx, by] = iso(x, y, z + Math.sin(R.time * 3) * 4); c.font = '24px sans-serif'; c.textAlign = 'center'; c.fillText('📍', bx, by); } }
function placePrims(list) {
  const t = () => R.time;
  // Klubben Nova
  {
    const P = PLACES.klubb, { x, y, w, d } = P, ref = { k: 'place', id: 'klubb' }, Hh = 78;
    P1(list, ref, x, y, x + w, y + d + 1, Hh + 60, c => {
      const open = isOpen(P), T = t(), neon = open ? `hsl(${(T * 60) % 360},90%,65%)` : '#6b6080', neon2 = open ? `hsl(${(T * 60 + 180) % 360},90%,62%)` : '#6b6080';
      drawBox(c, x, y, 0, x + w, y + d, Hh, '#3a2a5e', { top: '#2a1e44' });
      // graffitimålning på sidan
      for (let i = 0; i < 6; i++) { const [px, py] = iso(x + w, y + 1 + i * 1.1, 18 + (i % 2) * 22); c.beginPath(); c.ellipse(px, py, 16, 10, -.4, 0, 7); c.fillStyle = ['#ff7eb6', '#5b6cff', '#f6d04d', '#38b28a', '#e2553f', '#a05bd6'][i]; c.globalAlpha = .75; c.fill(); c.globalAlpha = 1; }
      winY(c, x + .2, x + w - .2, y + d, Hh - 12, Hh - 7, neon, null); winY(c, x + .2, x + w - .2, y + d, 3, 6, neon2, null);
      winX(c, x + w, y + .2, y + d - .2, Hh - 12, Hh - 7, neon, null);
      for (let i = 0; i < 4; i++) { const px = x + .8 + i * 2.4; if (Math.abs(px + .45 - (x + w / 2)) < 1.4) continue; const [cx, cy] = iso(px + .45, y + d, 40); c.beginPath(); c.ellipse(cx, cy, 10, 12, 0, 0, 7); c.fillStyle = open && Math.sin(T * 5 + i) > 0 ? `hsl(${(T * 90 + i * 70) % 360},80%,60%)` : '#4a3a70'; c.fill(); c.strokeStyle = '#c0b0e0'; c.lineWidth = 2; c.stroke(); }
      // affischer
      for (const [px, col] of [[x + .5, '#f6d04d'], [x + w - 1.3, '#ff7eb6']]) { winY(c, px, px + .8, y + d, 12, 30, col); const [tx, ty] = iso(px + .4, y + d, 22); c.font = '700 6px sans-serif'; c.fillStyle = OUT; c.textAlign = 'center'; c.fillText('DJ', tx, ty); }
      // entré med baldakin
      winY(c, x + w / 2 - .8, x + w / 2 + .8, y + d, 0, 40, '#1d1530'); winY(c, x + w / 2 - .7, x + w / 2 + .7, y + d, 0, 36, open ? '#ff6fae' : '#2a2040');
      drawBox(c, x + w / 2 - 1.5, y + d, 44, x + w / 2 + 1.5, y + d + 1, 48, '#1d1530');
      for (let i = 0; i < 7; i++) { const [lx, ly] = iso(x + w / 2 - 1.3 + i * .43, y + d + 1, 44); c.beginPath(); c.arc(lx, ly, 2, 0, 7); c.fillStyle = open && (i + Math.floor(T * 4)) % 2 ? '#fff3b0' : '#8a7aa8'; c.fill(); }
      sign(c, x + w / 2, y + d, Hh + 22, '✦ KLUBBEN NOVA ✦', open ? neon : '#cfc6e6', '#1d1530', 14);
      // strålkastare på taket
      for (const sx of [x + 1.5, x + w - 1.5]) { drawBox(c, sx - .3, y + 1, Hh, sx + .3, y + 1.6, Hh + 10, '#555'); }
      if (open && glow()) { c.save(); c.globalAlpha = .17; for (let i = 0; i < 4; i++) { const [bx, by] = iso(x + 1.5 + (i % 2) * (w - 3), y + 1.3, Hh + 10); const a = Math.sin(T * .7 + i * 1.7) * .6; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.sin(a) * 260 - 34, by - 520); c.lineTo(bx + Math.sin(a) * 260 + 34, by - 520); c.closePath(); c.fillStyle = ['#ff7eb6', '#5b6cff', '#f6d04d', '#38b28a'][i]; c.fill(); } c.restore(); }
      closedSign(c, P); hereMark(c, 'klubb', x + w / 2, y + d / 2, Hh + 70);
    });
    // avspärrning, dörrvakt och kö
    P1(list, ref, x + w / 2 - 1.6, y + d + 1.2, x + w / 2 + 3.8, y + d + 3.5, 40, c => {
      const open = isOpen(P), T = t(); const posts = [[x + w / 2 - 1.2, y + d + 1.6], [x + w / 2 - 1.2, y + d + 3], [x + w / 2 + 1.2, y + d + 1.6], [x + w / 2 + 1.2, y + d + 3]];
      c.strokeStyle = '#c0392b'; c.lineWidth = 2.5; for (const [a, b] of [[0, 1], [2, 3]]) { const p = iso(...posts[a], 20), q2 = iso(...posts[b], 20); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo((p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2 + 6, q2[0], q2[1]); c.stroke(); }
      for (const [px, py] of posts) { drawBox(c, px - .05, py - .05, 0, px + .05, py + .05, 22, GOLD); }
      if (open) { person(c, x + w / 2 + 1.8, y + d + 1.4, 6, T, { s: 1.3 }); const ev = hourOf() >= 21 || hourOf() < 2; if (ev) for (let i = 0; i < 5; i++) person(c, x + w / 2 + 2.5 + i * .5, y + d + 2.2 + (i % 2) * .4, i + 2, T, { s: 1.1 }); }
    });
    for (const [bx, by] of [[x + .5, y + d + 4.5], [x + w - 2, y + d + 4.5]]) P1(list, ref, bx, by, bx + 1.3, by + .4, 20, c => bench(c, bx, by));
    for (const [px, py] of [[x + .8, y + d + 2], [x + w - .8, y + d + 2]]) P1(list, ref, px - .4, py - .4, px + .4, py + .4, 70, c => { drawBox(c, px - .4, py - .4, 0, px + .4, py + .4, 12, '#2a1e44'); tree(c, px, py, .8); });
  }
  // Kafé Kanel
  {
    const P = PLACES.kafe, { x, y, w, d } = P, ref = { k: 'place', id: 'kafe' }, Hh = 62;
    P1(list, ref, x, y, x + w, y + d + .9, Hh + 60, c => {
      const open = isOpen(P), lit = glow() && open ? '#ffd98a' : '#bfe0ff';
      drawBox(c, x, y, 0, x + w, y + d, Hh, '#f4e1c1');
      winY(c, x, x + w, y + d, 0, 7, '#8a4a3b', null);
      windowY(c, x + .4, x + 2, y + d, 10, 34, lit, { frame: '#8a4a3b' }); windowY(c, x + w - 2, x + w - .4, y + d, 10, 34, lit, { frame: '#8a4a3b' });
      winY(c, x + w / 2 - .45, x + w / 2 + .45, y + d, 7, 40, '#8a4a3b'); winY(c, x + w / 2 - .35, x + w / 2 + .35, y + d, 7, 37, lit);
      for (let wy = y + .8; wy < y + d - 1; wy += 1.8) windowX(c, x + w, wy, wy + 1, 12, 34, lit, { frame: '#8a4a3b' });
      for (let i = 0; i < 10; i++) poly(c, [iso(x + i * w / 10, y + d, 44), iso(x + (i + 1) * w / 10, y + d, 44), iso(x + (i + 1) * w / 10, y + d + .9, 35), iso(x + i * w / 10, y + d + .9, 35)], i % 2 ? '#fff' : '#e2553f');
      const r = roof(c, x, y, w, d, Hh, 'gable', '#8a4a3b');
      sign(c, x + w / 2, y + d, Hh + 12, '☕ KAFÉ KANEL', '#fff', '#8a4a3b', 12);
      const [kx, ky] = iso(x + w * .7, y + d * .5, Hh + r * .8); c.font = '14px sans-serif'; c.textAlign = 'center'; if (open) c.fillText('♨️', kx, ky - Math.sin(R.time * 2) * 3);
      closedSign(c, P); hereMark(c, 'kafe', x + w / 2, y + d / 2, Hh + r + 40);
    });
    for (const [tx, ty, col] of [[x + .9, y + d + 1.6, '#e2553f'], [x + 2.9, y + d + 2.6, '#5fbf6f'], [x + 4.6, y + d + 1.5, '#3fa7d6']]) P1(list, ref, tx - .7, ty - .5, tx + .7, ty + .5, 50, c => {
      for (const [cx, cy] of [[tx - .6, ty], [tx + .6, ty]]) drawBox(c, cx - .15, cy - .15, 0, cx + .15, cy + .15, 10, '#9a9aa6', { top: '#c9ced6' });
      drawBox(c, tx - .3, ty - .3, 14, tx + .3, ty + .3, 16, '#fff'); drawBox(c, tx - .04, ty - .04, 0, tx + .04, ty + .04, 14, '#9a9aa6');
      if (isOpen(PLACES.kafe) && hash(Math.floor(tx), 2) > .3) person(c, tx - .6, ty + .05, Math.floor(tx * 3), R.time, { s: .9 });
      umbrella(c, tx, ty, col, 36);
    });
    P1(list, ref, x + w - .8, y + d + 3.5, x + w - .3, y + d + 3.8, 20, c => { const [ax, ay] = iso(x + w - .55, y + d + 3.65, 0); c.beginPath(); c.moveTo(ax - 7, ay); c.lineTo(ax - 4, ay - 20); c.lineTo(ax + 4, ay - 20); c.lineTo(ax + 7, ay); c.closePath(); c.fillStyle = '#2e2e36'; c.fill(); c.strokeStyle = '#8a4a3b'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#fff'; c.font = '700 5px sans-serif'; c.textAlign = 'center'; const DB = typeof kafeDagens === 'function' ? kafeDagens() : null; c.font = '700 4px sans-serif'; c.fillText(DB ? 'DAGENS' : 'BULLAR', ax, ay - 15); c.font = '700 4.5px sans-serif'; c.fillText(DB ? DB.sh : '', ax, ay - 10.5); c.fillText('25 kr', ax, ay - 5.5); });
  }
  // Gymmet Puls
  {
    const P = PLACES.gym, { x, y, w, d } = P, ref = { k: 'place', id: 'gym' }, Hh = 70;
    P1(list, ref, x, y, x + w, y + d + .5, Hh + 40, c => {
      const open = isOpen(P), T = t(), inside = glow() && open ? '#ffe9a8' : '#a9d6f5';
      drawBox(c, x, y, 0, x + w, y + d, Hh, '#c9ced8');
      winY(c, x + .3, x + w - .3, y + d, 8, 54, inside);
      // löpband och figurer bakom glaset
      for (let i = 0; i < 5; i++) { const bx = x + .9 + i * 2.1; winY(c, bx, bx + 1.2, y + d, 8, 13, '#3b3b48', null); if (open) { const [px, py] = iso(bx + .6, y + d, 14); const b = Math.abs(Math.sin(T * 8 + i)) * 2; c.fillStyle = ['#e2553f', '#3fa7d6', '#5fbf6f', '#a05bd6', '#f2a541'][i]; c.beginPath(); c.roundRect(px - 4, py - 22 - b, 8, 12, 3); c.fill(); c.beginPath(); c.arc(px, py - 27 - b, 4, 0, 7); c.fillStyle = SKINS[i % 6]; c.fill(); } }
      for (let i = 1; i < 6; i++) { const a = iso(x + .3 + i * (w - .6) / 6, y + d, 8), b = iso(x + .3 + i * (w - .6) / 6, y + d, 54); c.strokeStyle = '#8d939e'; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      for (let wy = y + .8; wy < y + d - 1; wy += 1.9) windowX(c, x + w, wy, wy + 1.1, 24, 50, inside, { frame: '#8d939e' });
      drawBox(c, x - .1, y - .1, Hh, x + w + .1, y + d + .1, Hh + 6, '#e2553f');
      winY(c, x + w / 2 - .7, x + w / 2 + .7, y + d, 0, 42, '#3b3b48'); winY(c, x + w / 2 - .6, x + w / 2 + .6, y + d, 0, 40, '#bfe0ff');
      drawBox(c, x + w / 2 - 1.4, y + d, 46, x + w / 2 + 1.4, y + d + .8, 50, '#e2553f');
      sign(c, x + w / 2, y + d, Hh + 18, '🏋️ GYMMET PULS', '#fff', '#e2553f', 14);
      drawBox(c, x + 1, y + 1, Hh + 6, x + 2.6, y + 2.4, Hh + 18, '#9a9aa6'); drawBox(c, x + w - 3, y + 1.2, Hh + 6, x + w - 1.6, y + 2.6, Hh + 16, '#9a9aa6');
      closedSign(c, P); hereMark(c, 'gym', x + w / 2, y + d / 2, Hh + 50);
    });
    // utegym och parkerade bilar
    P1(list, ref, x + w + .6, y + 2, x + w + 2.2, y + 6, 50, c => { const bx = x + w + .8; for (const by of [y + 2.4, y + 5.4]) drawBox(c, bx, by, 0, bx + .1, by + .1, 46, '#555'); drawBox(c, bx, y + 2.4, 44, bx + .1, y + 5.5, 47, '#9a9aa6'); for (const by of [y + 3.2, y + 4.4]) drawBox(c, bx + .6, by, 0, bx + 1.4, by + .6, 10, '#3b3b48', { top: '#e2553f' }); });
    [[-21.5, 1], [-17.5, 0], [-15.5, 1], [-11.5, 1], [-9.5, 0]].forEach(([cx, k], i) => { if (!k && !isOpen(P)) return; const cy = 31.8; P1(list, ref, cx - .2, cy - 1.6, cx + 1.2, cy + 1.6, 32, c => carDraw(c, cx + .5, cy, true, ['#3fa7d6', '#f4f1ea', '#e2553f', '#3b3b48', '#f2a541'][i], true, 0, { park: 1, dirt: hash(i, 3) * .4 })); });
  }
  // Biblioteket
  {
    const P = PLACES.bibliotek, { x, y, w, d } = P, ref = { k: 'place', id: 'bibliotek' }, Hh = 70;
    P1(list, ref, x, y, x + w, y + d + 2.6, Hh + 90, c => {
      const open = isOpen(P), lit = glow() && open ? '#ffd98a' : '#bfe0ff';
      drawBox(c, x, y, 0, x + w, y + d, Hh, '#efe6d6');
      for (let i = 0; i < 5; i++) { const wx = x + .7 + i * 2.3; if (i === 2) continue; windowY(c, wx, wx + 1, y + d, 14, 56, lit, { frame: '#d9c9a8' }); const [ax, ay] = iso(wx + .5, y + d, 56); c.beginPath(); c.arc(ax, ay, 9, Math.PI, 0); c.fillStyle = '#d9c9a8'; c.fill(); }
      for (let wy = y + .8; wy < y + d - 1; wy += 2) windowX(c, x + w, wy, wy + 1, 14, 56, lit, { frame: '#d9c9a8' });
      winY(c, x + w / 2 - .7, x + w / 2 + .7, y + d, 6, 48, '#6b3f26'); winY(c, x + w / 2 - .05, x + w / 2 + .05, y + d, 6, 48, '#4a2a1a', null);
      // trappa, pelare och gavel
      for (let s = 0; s < 3; s++) drawBox(c, x + 2.5 - s * .3, y + d + s * .5, 0, x + w - 2.5 + s * .3, y + d + .5 + s * .5, 6 - s * 2, '#e3dccf');
      for (let i = 0; i < 6; i++) { const cx = x + 3 + i * (w - 6) / 5; const [px, py] = iso(cx, y + d + 1, 6); c.fillStyle = '#fff'; c.fillRect(px - 4, py - 58, 8, 52); c.strokeStyle = OUT; c.lineWidth = 1; c.strokeRect(px - 4, py - 58, 8, 52); c.fillStyle = '#e8dcc4'; c.fillRect(px - 6, py - 62, 12, 5); }
      drawBox(c, x + 2.2, y + d, 64, x + w - 2.2, y + d + 1.4, 70, '#e8dcc4');
      const a = iso(x + 2.2, y + d + 1.4, 70), b = iso(x + w - 2.2, y + d + 1.4, 70), m = iso(x + w / 2, y + d + 1.4, 100); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(m[0], m[1]); c.lineTo(b[0], b[1]); c.closePath(); c.fillStyle = '#d9c9a8'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
      const [cx, cy] = iso(x + w / 2, y + d + 1.4, 82); c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.font = '8px sans-serif'; c.textAlign = 'center'; c.fillText('📖', cx, cy + 3);
      drawBox(c, x - .1, y - .1, Hh, x + w + .1, y + d + .1, Hh + 6, '#e8dcc4');
      // kupol
      const [dx, dy] = iso(x + w / 2, y + d / 2, Hh + 6); c.beginPath(); c.ellipse(dx, dy - 4, 34, 17, 0, 0, Math.PI); c.lineTo(dx - 34, dy - 4); c.ellipse(dx, dy - 4, 34, 34, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#7fb3a8'; c.fill(); c.stroke(); c.beginPath(); c.arc(dx, dy - 40, 3.5, 0, 7); c.fillStyle = GOLD; c.fill(); c.stroke();
      sign(c, x + w / 2, y + d + 2.6, 22, '📚 BIBLIOTEKET', OUT, '#fff', 12);
      closedSign(c, P); hereMark(c, 'bibliotek', x + w / 2, y + d / 2, Hh + 110);
    });
    for (const [bx, by] of [[x + .5, y + d + 3.5], [x + w - 1.8, y + d + 3.5]]) P1(list, ref, bx, by, bx + 1.3, by + .4, 20, c => bench(c, bx, by));
    for (const [tx, ty] of [[x - 1, y + 2], [x - 1, y + 6], [x + w + 1.2, y + 1.5], [x + w + 1.2, y + 5.5], [x + 1, y + d + 5.5], [x + w - 1, y + d + 5.5]]) P1(list, ref, tx - .3, ty - .3, tx + .3, ty + .3, 80, c => tree(c, tx, ty, 1.1, (tx + ty) % 3 === 0 ? 1 : 0));
    P1(list, ref, x + 2, y + d + 2.9, x + 2.5, y + d + 3.4, 25, c => drawBox(c, x + 2, y + d + 2.9, 0, x + 2.5, y + d + 3.4, 20, '#3f7a4a', { top: '#2f5a3a' }));
  }
  // Torget och Stadsparken är områden i byggsystemet (BLD_LAYOUTS i utomhus.js)
  // Skolan (dekor)
  {
    const { x, y, w, d } = SKOLHUS, ref = { k: 'place', id: 'skola' }, Hh = 128;
    P1(list, ref, x, y, x + w, y + d + .6, Hh + 80, c => {
      drawBox(c, x, y, 0, x + w, y + d, Hh, '#b8573f');
      c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; c.beginPath(); for (let z = 8; z < Hh; z += 6) { const a = iso(x, y + d, z), b = iso(x + w, y + d, z), e = iso(x + w, y, z); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); } c.stroke();
      for (let fl = 0; fl < 2; fl++) { for (let i = 0; i < 6; i++) { const wx = x + .6 + i * 1.95; if (fl === 0 && i === 3) continue; windowY(c, wx, wx + 1.2, y + d, 16 + fl * 58, 46 + fl * 58, litWin(i + fl * 9 + 200)); } for (let wy = y + .7; wy < y + d - 1; wy += 2) windowX(c, x + w, wy, wy + 1.2, 16 + fl * 58, 46 + fl * 58, litWin(wy + fl)); }
      winY(c, x + 6.3, x + 7.7, y + d, 0, 48, '#fff'); winY(c, x + 6.4, x + 7.6, y + d, 0, 46, '#3fa7d6');
      roof(c, x, y, w, d, Hh, 'hip', '#4a4f7a');
      const [cx, cy] = iso(x + w / 2, y + d, Hh - 14); c.beginPath(); c.arc(cx, cy, 10, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
      const hr = hourOf(), mn = Math.floor(G.t) % 60; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(hr / 6 * Math.PI) * 5, cy - Math.cos(hr / 6 * Math.PI) * 5); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(mn / 30 * Math.PI) * 8, cy - Math.cos(mn / 30 * Math.PI) * 8); c.stroke();
      sign(c, x + w / 2, y + d + .6, 60, '🏫 SKOLAN', '#fff', '#4a4f7a', 13);
    });
    P1(list, ref, x - 1.5, y + d + 1, x - 1.3, y + d + 1.2, 120, c => { drawBox(c, x - 1.45, y + d + 1.05, 0, x - 1.35, y + d + 1.15, 110, '#c9ced6'); const [fx, fy] = iso(x - 1.4, y + d + 1.1, 108); const wv = Math.sin(R.time * 3) * 2; c.fillStyle = '#3a6fc9'; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 26, fy + 2 + wv); c.lineTo(fx + 26, fy + 18 + wv); c.lineTo(fx, fy + 16); c.closePath(); c.fill(); c.fillStyle = '#f6d04d'; c.fillRect(fx + 7, fy + 1, 4, 16); c.beginPath(); c.moveTo(fx, fy + 7); c.lineTo(fx + 26, fy + 9 + wv); c.lineTo(fx + 26, fy + 12 + wv); c.lineTo(fx, fy + 10); c.fill(); });
    for (const hx of [2.3, 15.7]) P1(list, ref, hx - .1, 53.9, hx + .1, 54.1, 80, c => { drawBox(c, hx - .05, 53.95, 0, hx + .05, 54.05, 58, '#9a9aa6'); drawBox(c, hx - .05, 53.5, 54, hx + .05, 54.5, 70, '#fff'); const [rx, ry] = iso(hx + (hx < 9 ? .35 : -.35), 54, 54); c.beginPath(); c.ellipse(rx, ry, 6, 3, 0, 0, 7); c.strokeStyle = '#e2553f'; c.lineWidth = 2; c.stroke(); });
  }
  // busskur mitt emot tomten
  P1(list, { k: 'deco' }, 7, 17.4, 9.6, 17.95, 60, c => { drawBox(c, 7, 17.4, 0, 9.6, 17.5, 40, '#9fc8ee', { alpha: .7 }); drawBox(c, 6.9, 17.3, 40, 9.7, 17.95, 43, '#3b3b48'); drawBox(c, 7.3, 17.5, 8, 9.3, 17.8, 11, '#b5734a'); drawBox(c, 9.7, 17.6, 0, 9.78, 17.68, 52, '#3b3b48'); const [sx, sy] = iso(9.74, 17.64, 54); c.beginPath(); c.arc(sx, sy, 6, 0, 7); c.fillStyle = '#f6c02a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); c.fillStyle = OUT; c.font = 'bold 6px sans-serif'; c.textAlign = 'center'; c.fillText('B', sx, sy + 2); });
}
// gatuträd, lyktstolpar och skogsbrynet runt stan
function streetPrims(list) {
  // gatuträd, lyktor och skog är nu området 'natur' i byggsystemet (utomhus.js)
}
// trafik som rör sig genom stan
const TRAFFIC = Array.from({ length: 14 }, (_, i) => ({ road: i % 7, sp: .9 + hash(i, 4) * .8, off: hash(4, i) * 200, dir: i % 2 ? 1 : -1, c: ['#e2553f', '#3fa7d6', '#f2a541', '#5fbf6f', '#a05bd6', '#f4f1ea', '#3b3b48', '#f6d02a'][(i * 3) % 8] }));
TRAFFIC[3].c = 'taxi'; TRAFFIC[12].c = 'taxi';   // några taxibilar kör runt i stan
let cityT = 0, cityLastT = 0;
// mer trafik i rusningen, nästan inga bilar på natten
const trafficLevel = () => { const h = hourOf(); return [.15, .1, .08, .08, .1, .25, .6, 1, 1, .75, .65, .7, .8, .75, .7, .8, 1, 1, .85, .7, .55, .45, .35, .25][Math.floor(h) % 24]; };
function movers(list) {
  const dt = R.time - cityLastT; cityLastT = R.time; let dc = 0;
  if (gameRate() > 0 && dt > 0 && dt < .5) { dc = dt * Math.min(3, Math.sqrt(gameRate())); cityT += dc; }
  // fordonen sköts av trafik.js: avstånd, trafikljus och svängar
  if (typeof trafficStep === 'function') { try { trafficStep(dc); trafficPrims(list); } catch (e) { console.warn(e); } }
}
function stadKlar() { const L = []; cityC.glow = []; homePrims(L); placePrims(L); streetPrims(L); emptyLots(L); stadByt(L); }
function stadByt(L) { cityC.jobb = null; cityC.prims = L; cityC.old = null; }
const STAD_MS = 5;   // så länge får husens ritdelar ta per bildruta
function stadBit() {
  if (cityC.vila && cityC.vila === R.ritar) return;   // marken räknades om i den här bildrutan
  const Bs = bldAll(); let J = cityC.jobb;
  if (VW.fixed !== BLD.ver || VW.fixBild === R.ritar) { cityC.jobb = null; return; }   // byggnaderna byggdes om eller rättades i den här bildrutan
  if (J && J.gen === cityC.gen && J.ver === BLD.ver && J.klar) return stadByt(J.klar);
  const g = cityC.glow, t = performance.now();
  try {
    if (!J || J.gen !== cityC.gen || J.ver !== BLD.ver) {
      J = cityC.jobb = { gen: cityC.gen, ver: BLD.ver, L: [], ut: [], glow: cityC.glow = [], i: 0 }; BLD.utanHus = 1; BLD.husPos = 0;
      homePrims(J.L); placePrims(J.L); streetPrims(J.L); emptyLots(J.L); J.pos = BLD.husPos;
    } else {
      cityC.glow = J.glow; while (J.i < Bs.length && performance.now() - t < STAD_MS) { const B = Bs[J.i++]; bldPrims(B, J.ut); bldClosed(B, J.ut); }
      if (J.i >= Bs.length) J.klar = [...J.L.slice(0, J.pos), ...J.ut, ...J.L.slice(J.pos)];
    }
  } finally { BLD.utanHus = 0; if (J.klar) J.glow = cityC.glow; cityC.glow = J.klar ? J.glow : g; }
}
neighborPrims = function (list) {
  cityFresh();
  if (!cityC.prims) {
    // Ombyggnaden görs i bitar: byggnaderna (bldAll med worldFix), platserna, husens ritdelar några i taget, och sist byts staden.
    // Under tiden ritas den gamla staden. Bara i spelslingans 2D-vy (R.ritar) när det finns en gammal stad att visa; annars allt på en gång.
    if (cityC.old && R.ritar && !GFX.fp && typeof bldAll === 'function' && !(typeof CATCH !== 'undefined' && CATCH.on)) stadBit(); else stadKlar();
  }
  const P = cityC.prims || cityC.old;
  if (R.cullCity) cityVisible(list, P); else list.push(...P);
  movers(list);
};
// bara de fasta delar som ligger nära skärmen (när render() ritar): ett rutnät över delarnas rutor på skärmen.
// Ordningen blir densamma som i cityC.prims, och render() gallrar sedan exakt som förut (marginalen här är större).
function cityVisible(list, L = cityC.prims) {
  const z = R.cam.z, m = 240, CS = 512;
  const vx0 = R.cam.x - R.cw / 2 / z - 80 - m, vy0 = R.cam.y - R.ch / 2 / z - 140 - m, vx1 = R.cam.x + R.cw / 2 / z + 80 + m, vy1 = R.cam.y + R.ch / 2 / z + 80 + m;
  let V = cityC.vgrid;
  if (!V || V.src !== L) {
    V = cityC.vgrid = { src: L, cells: new Map(), big: [], mark: new Uint32Array(L.length), st: 0 };
    for (let i = 0; i < L.length; i++) {
      const b = screenBox(L[i]), cx0 = Math.floor(b[0] / CS), cx1 = Math.floor(b[2] / CS), cy0 = Math.floor(b[1] / CS), cy1 = Math.floor(b[3] / CS);
      if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > 36) { V.big.push(i); continue; }
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { const k = cx + ',' + cy, c = V.cells.get(k); if (c) c.push(i); else V.cells.set(k, [i]); }
    }
  }
  const st = ++V.st, idx = [], test = i => { if (V.mark[i] === st) return; V.mark[i] = st; const b = L[i].sb; if (!(b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1)) idx.push(i); };
  for (let cy = Math.floor(vy0 / CS); cy <= Math.floor(vy1 / CS); cy++) for (let cx = Math.floor(vx0 / CS); cx <= Math.floor(vx1 / CS); cx++) { const c = V.cells.get(cx + ',' + cy); if (c) for (const i of c) test(i); }
  for (const i of V.big) test(i);
  idx.sort((a, b) => a - b);
  for (const i of idx) list.push(L[i]);
}
// kameran får röra sig över hela staden
// kameran kan panorera över hela världen och stannar vid kanten (räknat i rutor, så att den följer den sneda kartan)
clampCam = function () {
  const c = R.cam; c.z = clamp(c.z, .3, 2.6);
  const m = 12, wx = clamp((c.x / HW + c.y / HHt) / 2, GX0 + m, GX1 - m), wy = clamp((c.y / HHt - c.x / HW) / 2, GY0 + 4, GY1 - m);
  c.x = (wx - wy) * HW; c.y = (wx + wy) * HHt;
};

// ---- aktiviteter ---------------------------------------------------------------------------------------
// eff: per minut. who: 'one' = med en vald person. spot: var figuren står i scenen.
const CACTS = {
  dansa: { n: 'Dansa', e: '💃', dur: 45, at: ['klubb'], eff: { noje: .9, socialt: .25, energi: -.12, hygien: -.04 }, anim: 'dance', skill: ['fitness', .5], meet: .25 },
  bar: { n: 'Ta en drink', e: '🍹', dur: 25, cost: 60, at: ['klubb'], eff: { noje: .6, socialt: .5 }, anim: 'eat', meet: .3, adult: 1 },
  snacks: { n: 'Barmat', e: '🍟', dur: 20, cost: 80, at: ['klubb'], eff: { hunger: 2.2, noje: .2 }, anim: 'eat' },
  fika: { n: 'Fika', e: '🥐', dur: 30, cost: 45, at: ['kafe'], eff: { hunger: 1.6, noje: .4, komfort: .6 }, anim: 'eat', sit: 1 },
  lunch: { n: 'Äta lunch', e: '🥗', dur: 35, cost: 95, at: ['kafe', 'torg'], eff: { hunger: 2.4, noje: .2 }, anim: 'eat', sit: 1 },
  tidning: { n: 'Läsa tidningen', e: '📰', dur: 30, at: ['kafe', 'bibliotek'], eff: { noje: .35, komfort: .5 }, anim: 'read', skill: ['logik', .4], sit: 1 },
  promenad: { n: 'Promenera', e: '🚶', dur: 40, at: ['park'], eff: { noje: .5, komfort: -.05, energi: -.05 }, anim: 'walk', skill: ['fitness', .3] },
  leka: { n: 'Leka på lekplatsen', e: '🛝', dur: 40, at: ['park'], eff: { noje: 1.1, energi: -.1, hygien: -.05 }, anim: 'dance', kidsOnly: 1, meet: .2 },
  faglar: { n: 'Mata fåglarna', e: '🐦', dur: 25, at: ['park'], eff: { noje: .5, komfort: .5 }, anim: 'use', sit: 1 },
  glass: { n: 'Köpa glass', e: '🍦', dur: 15, cost: 25, at: ['park', 'torg'], eff: { hunger: .8, noje: 1.2 }, anim: 'eat' },
  trana: { n: 'Träna', e: '🏋️', dur: 50, at: ['gym'], eff: { energi: -.18, hygien: -.12, noje: .25 }, anim: 'dance', skill: ['fitness', 1.4], meet: .15 },
  dusch_gym: { n: 'Duscha', e: '🚿', dur: 15, at: ['gym'], eff: { hygien: 5 }, anim: 'use' },
  lasa: { n: 'Läsa en bok', e: '📖', dur: 50, at: ['bibliotek'], eff: { noje: .45, komfort: .5 }, anim: 'read', skill: ['logik', .9], sit: 1 },
  skriva: { n: 'Skriva och skapa', e: '✍️', dur: 50, at: ['bibliotek'], eff: { noje: .35 }, anim: 'type', skill: ['kreativitet', 1], sit: 1 },
  laxor_bib: { n: 'Plugga', e: '📝', dur: 45, at: ['bibliotek'], eff: { noje: -.05 }, anim: 'read', skill: ['logik', 1.1], kidsOnly: 1, hw: 1, sit: 1 },
  shoppa: { n: 'Gå runt på marknaden', e: '🛍️', dur: 35, at: ['torg'], eff: { noje: .55, socialt: .2 }, anim: 'walk', meet: .25 },
  blommor: { n: 'Köpa blommor', e: '💐', dur: 10, cost: 70, at: ['torg'], eff: { noje: .4 }, anim: 'use', mood: 'blommor_stad' },
  fika_hos: { n: 'Fika tillsammans', e: '☕', dur: 30, at: ['hus'], eff: { hunger: 1.3, socialt: .9, noje: .3, komfort: .4 }, anim: 'eat', sit: 1, all: 1 },
  middag_hos: { n: 'Äta middag', e: '🍲', dur: 45, at: ['hus'], eff: { hunger: 2, socialt: .8, noje: .3 }, anim: 'eat', sit: 1, all: 1, hours: [16, 21] },
  spel_hos: { n: 'Spela sällskapsspel', e: '🎲', dur: 45, at: ['hus'], eff: { noje: .9, socialt: .7 }, anim: 'use', sit: 1, all: 1, skill: ['logik', .4] },
  toa: { n: 'Gå på toa', e: '🚽', dur: 6, at: ['klubb', 'kafe', 'gym', 'bibliotek', 'hus', 'torg', 'park'], eff: { blasa: 14 }, anim: 'use' },
  vila: { n: 'Sitta och vila', e: '🪑', dur: 25, at: ['klubb', 'kafe', 'park', 'bibliotek', 'hus', 'torg', 'gym'], eff: { komfort: 1.2, energi: .08 }, anim: 'use', sit: 1 }
};
// sociala handlingar med en person på platsen
const CSOC = {
  prata: { n: 'Prata', e: '💬', dur: 15, f: [4, 8], soc: 18 },
  skamta: { n: 'Skämta', e: '😂', dur: 12, f: [3, 9], soc: 14, fun: 10, fail: n => hasTrait(n, 'enstoring') ? .35 : .12 },
  krama: { n: 'Krama', e: '🤗', dur: 5, f: [5, 7], soc: 12, req: (r) => r.f >= 35 },
  dansa_med: { n: 'Dansa med', e: '🕺', dur: 25, f: [5, 8], rom: 4, soc: 16, fun: 22, at: ['klubb'] },
  bjuda: { n: 'Bjuda på en drink', e: '🍸', dur: 15, cost: 60, f: [7, 10], rom: 2, soc: 16, at: ['klubb'], adult: 1 },
  flirta: { n: 'Flirta', e: '😘', dur: 12, f: [1, 3], rom: 8, soc: 12, adult: 1, fail: (n, s, r) => r.f < 15 ? .6 : hasTrait(n, 'romantisk') ? .1 : .25 },
  numret: { n: 'Be om numret', e: '📱', dur: 5, f: [3, 3], soc: 6, req: (r) => r.f >= 20 && !r.num }
};
Object.assign(MOODLETS, {
  klubbkvall: { n: 'En härlig kväll på klubben', v: 16, emo: 'strålande', dur: 600 },
  stadsfika: { n: 'Mysig fika på stan', v: 8, emo: 'glad', dur: 300 },
  parkdag: { n: 'Frisk luft i parken', v: 8, emo: 'glad', dur: 300 },
  gymkick: { n: 'Träningskick', v: 10, emo: 'energisk', dur: 300 },
  blommor_stad: { n: 'Köpte fina blommor', v: 6, emo: 'glad', dur: 360 },
  gnistor: { n: 'Det slog gnistor!', v: 14, emo: 'flortig', dur: 600 },
  nobben: { n: 'Fick nobben', v: -10, emo: 'generad', dur: 360 },
  stangt: { n: 'Kom till en stängd dörr', v: -4, emo: 'arg', dur: 120 }
});

const placeKey = p => (p && p.startsWith('hus:') ? 'hus' : p && p.startsWith('eget:') ? 'eget' : p);
const placeName = (p) => p && p.startsWith('hus:') ? `familjen ${p.slice(4)}` : PLACES[p] ? PLACES[p].n : 'stan';
const placeIcon = p => p && p.startsWith('hus:') ? '🏡' : PLACES[p] ? PLACES[p].e : '🏙️';
function canGo(s, p) {
  if (!s || s.role !== 'hh' || s.stage === 'bebis') return 'Bebisar kan inte gå ut själva.';
  if (s.state === 'away') return `${s.name} är inte hemma just nu.`;
  const h = hourOf();
  if (p.startsWith('hus:')) { if (!famOf(p.slice(4))) return 'Familjen bor inte kvar.'; if (h < 9 || h >= 22) return 'Det är för sent eller för tidigt att knacka på hos grannar.'; return null; }
  const P = PLACES[p]; if (!P) return 'Okänd plats.';
  if (P.kids === false && !isAdult(s)) return `${P.n} är bara för vuxna.`;
  if (['barn'].includes(s.stage) && (h >= 20 || h < 7)) return `Det är för sent för ${s.name} att gå ut ensam.`;
  if (!isOpen(P)) return `${P.n} har stängt. Öppet ${P.open[0]}–${String(P.open[1]).padStart(2, '0')}.`;
  return null;
}
A.city = (p) => ({ k: 'trip', kind: 'stad', n: (p.startsWith('hus:') ? 'Hälsa på ' : 'Gå till ') + placeName(p), e: placeIcon(p), data: { p, sur: p.startsWith('hus:') ? p.slice(4) : null, open: 1 } });
TRIPS.stad = {
  n: 'Gå ut i stan', e: '🏙️', mins: 24 * 60,
  where: s => (s.trip && s.trip.sur ? 'hos ' : 'på ') + placeName(s.trip && s.trip.p),
  ok: s => !canGo(s, (s.cur && s.cur.data && s.cur.data.p) || 'park'),
  cost: (s, d) => { const P = d && PLACES[d.p]; return P && P.fee && isAdult(s) ? P.fee : 0; },
  leave: s => cityArrive(s),
  home: s => cityHome(s)
};

// ---- vistelsen -------------------------------------------------------------------------------------------
function cityArrive(s) {
  const V = s.trip; if (!V) return;
  Object.assign(V, { act: null, actEnd: 0, target: null, since: G.t, idle: 0, met: [], log: [], ppl: [] });
  refreshPeople(s, true);
  const C = city(), k = V.p; C.visits[k] = (C.visits[k] || 0) + 1;
  const first = C.visits[k] === 1;
  logEv(`${s.name} gick till ${placeName(k)}.`);
  toast(`${s.name} är framme ${V.sur ? 'hos' : 'på'} ${placeName(k)}. Tryck här för att se.`, placeIcon(k), s);
  if (first && typeof memory === 'function') memory([s], placeIcon(k), `{n} besökte ${placeName(k)} för första gången.`, { k: 'ovrigt', snap: false, quiet: true });
  if (V.open && G.sel === s.id && $('#modal').hidden) setTimeout(() => venueOpen(s.id), 200);
}
function cityHome(s) {
  const V = s.trip || {}, met = (V.met || []).map(npcById).filter(Boolean).map(n => n.name);
  toast(`${s.name} är hemma igen från ${placeName(V.p)}.${met.length ? ' Träffade ' + met.slice(0, 3).join(', ') + (met.length > 3 ? ' m.fl.' : '') + '.' : ''}`, '🏠', s);
  if (venueSim === s.id) venueClose();
}
function cityLeave(s, why) {
  if (s.awayKind !== 'stad') return;
  const V = s.trip; if (V) { V.act = null; V.leaving = 1; }
  s.awayStart = G.t; s.awayUntil = G.t + 8; // promenaden hem
  if (why) toast(why, '🚶', s);
}
// vilka är på platsen just nu?
function peopleFor(p, s) {
  const C = city(), taken = new Set(Object.entries(C.where).filter(([id, w]) => w !== p).map(([id]) => +id));
  if (p.startsWith('hus:')) { const f = famOf(p.slice(4)); return f ? f.members.filter(n => n.stage !== 'bebis' && !atHouse(n)) : []; }
  const pref = { klubb: n => isAdult(n) && n.stage !== 'aldre' ? 1 + (hasTrait(n, 'social') + hasTrait(n, 'skamtare') + hasTrait(n, 'romantisk') + hasTrait(n, 'musikalisk')) * 1.5 - hasTrait(n, 'enstoring') * .8 : 0,
    kafe: n => n.stage === 'barn' ? .2 : 1 + hasTrait(n, 'matalskare') + hasTrait(n, 'bokmal') * .5 + (n.stage === 'aldre') * .8,
    park: n => 1 + (['barn', 'tonaring', 'aldre'].includes(n.stage)) * 1.2 + hasTrait(n, 'aktiv') + hasTrait(n, 'lat') * .5,
    gym: n => n.stage === 'barn' ? 0 : .3 + hasTrait(n, 'aktiv') * 2.5 + hasTrait(n, 'ambitios'),
    bibliotek: n => .4 + hasTrait(n, 'bokmal') * 2.5 + hasTrait(n, 'genialisk') * 2 + hasTrait(n, 'enstoring'),
    torg: n => 1 + hasTrait(n, 'matalskare') + hasTrait(n, 'social') * .5 }[p] || (() => 1);
  const h = hourOf(), busy = p === 'klubb' ? (h >= 21 || h < 2 ? 7 : 4) : p === 'park' ? 5 : 4;
  const pool = G.npcs.filter(n => n.stage !== 'bebis' && !atHouse(n) && !bortrest(n) && !taken.has(n.id)).map(n => [n, pref(n) * (.6 + Math.random())]).filter(([, w]) => w > .3).sort((a, b) => b[1] - a[1]);
  return pool.slice(0, Math.min(busy, 2 + rnd(busy - 1))).map(([n]) => n);
}
function refreshPeople(s, full) {
  const V = s.trip, C = city();
  const keep = full ? [] : V.ppl.filter(id => id === V.target || chance(.7));
  for (const [id, w] of Object.entries(C.where)) if (w === V.p && !keep.includes(+id) && !hh().some(o => o !== s && o.trip && o.trip.p === V.p)) delete C.where[id];
  const add = peopleFor(V.p, s).filter(n => !keep.includes(n.id));
  V.ppl = [...keep, ...add.slice(0, Math.max(0, (V.p.startsWith('hus:') ? 9 : 6) - keep.length)).map(n => n.id)];
  for (const id of V.ppl) C.where[id] = V.p;
}
function actOK(s, id, V) {
  const A0 = CACTS[id], pk = placeKey(V.p); if (!A0.at.includes(pk)) return false;
  if (A0.kidsOnly && isAdult(s)) return false;
  if (A0.adult && !isAdult(s)) return false;
  if (A0.hours && (hourOf() < A0.hours[0] || hourOf() >= A0.hours[1])) return false;
  if (A0.hw && s.hw === dayOf()) return false;
  if (A0.ok && !A0.ok(s)) return false;
  return true;
}
function startAct(s, id, target) {
  const V = s.trip; if (!V || V.leaving) return;
  const D = id.startsWith('soc:') ? CSOC[id.slice(4)] : CACTS[id]; if (!D) return;
  const cost = D.cost || 0; if (cost && !spend(cost)) return;
  V.act = id; V.actEnd = G.t + D.dur; V.target = target || null; V.idle = 0;
  if (id === 'laxor_bib') { s.hw = dayOf(); }
  sfx('click'); venueDirty = true;
}
function finishAct(s) {
  const V = s.trip, id = V.act; V.act = null; venueDirty = true;
  if (id.startsWith('soc:')) return socialDone(s, id.slice(4), npcById(V.target));
  const D = CACTS[id];
  if (D.mood) addMood(s, D.mood);
  if (D.done) D.done(s);
  if (id === 'dansa') { emit(s, 'it', { id: 'dansa' }); if (!s._klubb || s._klubb < G.t - 600) { s._klubb = G.t; addMood(s, 'klubbkvall'); } }
  if (id === 'fika' || id === 'fika_hos') addMood(s, 'stadsfika');
  if (id === 'promenad' || id === 'faglar' || id === 'leka') addMood(s, 'parkdag');
  if (id === 'trana') { addMood(s, 'gymkick'); emit(s, 'it', { id: 'trana' }); }
  if (id === 'lasa') emit(s, 'it', { id: 'las' });
  if (D.all) for (const nid of V.ppl) { const n = npcById(nid); if (!n) continue; const r = rel(s, n); r.met = 1; r.f = Math.min(100, r.f + 4); metNpc(s, n); }
  // träffa någon ny när man dansar, tränar eller minglar
  if (D.meet && chance(D.meet)) {
    const strangers = V.ppl.map(npcById).filter(n => n && !(G.rels[relKey(s.id, n.id)] || {}).met);
    const n = pick(strangers); if (n) { const r = rel(s, n); r.met = 1; r.f += 6 + rnd(5); metNpc(s, n); vlog(s, `${n.name} kom fram och hälsade!`); emit(s, 'social', { id: 'prata', t: n.id }); }
  }
}
function metNpc(s, n) { const V = s.trip; if (V && !V.met.includes(n.id)) V.met.push(n.id); }
function vlog(s, t) { const V = s.trip; if (!V) return; V.log.unshift(clockStr() + ' ' + t); if (V.log.length > 6) V.log.length = 6; venueDirty = true; }
function socialDone(s, id, n) {
  if (!n) return; const D = CSOC[id], r = rel(s, n); r.met = 1; metNpc(s, n);
  const fail = D.fail ? D.fail(n, s, r) : 0;
  if (Math.random() < fail) {
    r.f -= 3 + rnd(3);
    if (id === 'flirta') { addMood(s, 'nobben'); vlog(s, `${n.name} log stelt och vände sig bort. Aj.`); } else vlog(s, `${n.name} skrattade inte riktigt…`);
    return;
  }
  const g = D.f[0] + rnd(D.f[1] - D.f[0] + 1) + Math.round(s.skills.charm / 3) + (hasTrait(s, 'social') ? 1 : 0);
  r.f = Math.min(100, r.f + g); needAdd(s, 'socialt', D.soc || 0); if (D.fun) needAdd(s, 'noje', D.fun);
  if (D.rom && isAdult(s) && isAdult(n) && !famRel(s, n)) { r.r = Math.min(100, (r.r || 0) + D.rom + (hasTrait(s, 'romantisk') ? 2 : 0)); if (r.r >= 45 && !r.spark) { r.spark = 1; addMood(s, 'gnistor'); toast(`Det slår gnistor mellan ${s.name} och ${n.name}! Bjud hem ${n.name} och se vad som händer.`, '💘', s); if (typeof memory === 'function') memory([s], '💘', `{n} och ${n.name} fattade tycke för varandra på ${placeName(s.trip.p)}.`, { k: 'karlek', snap: false }); } }
  if (id === 'numret') { r.num = 1; vlog(s, `${s.name} fick ${n.name}s nummer! 📱`); }
  else vlog(s, `${s.name} ${{ prata: 'pratade med', skamta: 'skämtade med', krama: 'kramade', dansa_med: 'dansade med', bjuda: 'bjöd på en drink till', flirta: 'flirtade med' }[id] || 'umgicks med'} ${n.name}. ${g >= 9 ? '😄' : '🙂'}`);
  gainSkill(s, 'charm', id === 'skamta' || id === 'flirta' ? 6 : 4);
  emit(s, 'social', { id: id === 'skamta' ? 'skamta' : id === 'flirta' ? 'flort' : id === 'krama' ? 'kram' : 'prata', t: n.id });
}
function famRel(s, n) { const r = G.rels[relKey(s.id, n.id)]; return r && r.st === 'familj'; }
// automatiska val när man inte styr själv
function autoAct(s) {
  const V = s.trip, N = s.needs, opts = [];
  for (const id in CACTS) {
    if (!actOK(s, id, V)) continue; const D = CACTS[id];
    let sc = 0; for (const k in D.eff) if (D.eff[k] > 0) sc += (100 - N[k]) * D.eff[k] * (k === 'blasa' ? .25 : 1);
    if (id === 'toa') sc = N.blasa < 35 ? 200 : 0;
    if (D.cost && G.money < D.cost * 3) sc *= .2;
    if (D.skill) sc += 8;
    opts.push([sc * (.7 + Math.random() * .6), () => startAct(s, id)]);
  }
  const ppl = V.ppl.map(npcById).filter(Boolean);
  if (ppl.length && N.socialt < 85) { const n = pick(ppl), r = rel(s, n); opts.push([(100 - N.socialt) * .9 + (r.f > 30 ? 15 : 0), () => startAct(s, 'soc:' + (placeKey(V.p) === 'klubb' && isAdult(s) && chance(.4) ? 'dansa_med' : chance(.3) ? 'skamta' : 'prata'), n.id)]); }
  opts.sort((a, b) => b[0] - a[0]); if (opts.length) opts[0][1]();
}
function cityMinute(s) {
  const V = s.trip; if (!V || V.leaving) return;
  // grundförbrukning
  for (const [k, v] of Object.entries({ hunger: -.1, energi: -.085, hygien: -.05, blasa: -.17, noje: -.08, socialt: -.03, komfort: -.04 })) needAdd(s, k, v);
  if (V.act) {
    const D = V.act.startsWith('soc:') ? { eff: { socialt: .4 } } : CACTS[V.act];
    for (const k in D.eff) needAdd(s, k, D.eff[k]);
    if (D.skill) gainSkill(s, D.skill[0], D.skill[1]);
    if (G.t >= V.actEnd) finishAct(s);
  } else if (++V.idle >= (venueSim === s.id ? 6 : 2)) autoAct(s);
  // nödlägen och stängning
  if (s.needs.blasa < 6) { needAdd(s, 'blasa', 100); vlog(s, 'Hann precis till toaletten!'); }
  const P = PLACES[V.p];
  if (P && !isOpen(P)) return cityLeave(s, `${P.n} stänger – ${s.name} går hem.`);
  if (V.sur && (hourOf() >= 22 || !famOf(V.sur))) return cityLeave(s, `Det är sent – ${s.name} tackar för sig och går hem.`);
  if (s.needs.energi < 8) return cityLeave(s, `${s.name} är helt slut och går hem.`);
  if (s.needs.hunger < 8 && !['klubb', 'kafe', 'torg', 'hus'].includes(placeKey(V.p))) return cityLeave(s, `${s.name} är vrålhungrig och går hem.`);
  if (G.t - V.since > (venueSim === s.id ? 600 : 300) && !V.act) return cityLeave(s, `${s.name} har varit borta länge och går hem.`);
  if ((G.t - V.since) % 40 < 1) refreshPeople(s);
}
{
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); for (const s of hh()) if (s.state === 'away' && s.awayKind === 'stad') cityMinute(s); if (venueSim) venueDirty = true; };
}

// ---- platsfönstret (scenen) -----------------------------------------------------------------------------
let venueSim = null, venueDirty = true, venueRaf = 0;
function venueOpen(id) {
  const s = simById(id); if (!s || s.awayKind !== 'stad' || !s.trip) return;
  venueSim = id; venueDirty = true; hideMenu();
  let el = $('#venue'); if (!el) { el = document.createElement('div'); el.id = 'venue'; document.body.appendChild(el); }
  el.hidden = false; el.innerHTML = `<div class="vbox"><div class="vhead"><b id="v-title"></b><span id="v-clock" class="vclock"></span><span class="vspeed"><button data-sp="0">⏸</button><button data-sp="1">▶</button><button data-sp="3">⏩</button></span><button id="v-x" title="Tillbaka till huset">🏠</button></div>
    <div class="vstage"><canvas id="v-cv"></canvas><div id="v-now" class="vnow"></div></div><div class="vbody" id="v-body"></div></div>`;
  $('#v-x').onclick = venueClose;
  $$('#venue [data-sp]').forEach(b => b.onclick = () => { setSpeed(+b.dataset.sp); venueDirty = true; });
  cancelAnimationFrame(venueRaf); const loop = () => { if (!venueSim) return; venueDraw(); if (venueDirty) venueUI(); venueRaf = requestAnimationFrame(loop); }; loop();
}
function venueClose() { venueSim = null; cancelAnimationFrame(venueRaf); const el = $('#venue'); if (el) el.hidden = true; }
function venueUI() {
  venueDirty = false;
  const s = simById(venueSim); if (!s || s.awayKind !== 'stad' || !s.trip) { venueClose(); return; }
  const V = s.trip, pk = placeKey(V.p), P = PLACES[V.p];
  $('#v-title').textContent = `${placeIcon(V.p)} ${s.name} ${V.sur ? 'hos' : 'på'} ${placeName(V.p)}`;
  $('#v-clock').textContent = clockStr() + (P ? ` · öppet till ${String(P.open[1]).padStart(2, '0')}` : '');
  $$('#venue [data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === G.speed));
  const D = V.act ? (V.act.startsWith('soc:') ? CSOC[V.act.slice(4)] : CACTS[V.act]) : null, tn = V.target && npcById(V.target);
  $('#v-now').innerHTML = V.leaving ? `🚶 ${esc(s.name)} är på väg hem…` : D ? `${D.e} ${esc(s.name)}: ${esc(D.n[0].toLowerCase() + D.n.slice(1))}${tn && V.act.startsWith('soc:') ? ' ' + esc(tn.name) : ''} <small>${Math.max(1, Math.ceil(V.actEnd - G.t))} min</small>` : `💭 ${esc(s.name)} funderar på vad hen ska göra…`;
  const needs = ['hunger', 'energi', 'noje', 'socialt', 'blasa', 'hygien'].map(k => { const N = NEEDS.find(n => n[0] === k), v = Math.round(s.needs[k]); return `<span class="vn" title="${N ? N[1] : k}">${N ? N[2] : ''}<i style="--v:${v}%;--c:${needCol(v)}"></i></span>`; }).join('');
  const acts = Object.keys(CACTS).filter(id => actOK(s, id, V)).map(id => { const A0 = CACTS[id]; return `<button data-act="${id}" class="${V.act === id ? 'on' : ''}" ${V.leaving || (A0.cost && G.money < A0.cost) ? 'disabled' : ''}><span>${A0.e}</span>${A0.n}<small>${A0.dur} min${A0.cost ? ' · ' + A0.cost + ' kr' : ''}</small></button>`; }).join('');
  const ppl = V.ppl.map(npcById).filter(Boolean).map(n => { const r = G.rels[relKey(s.id, n.id)]; return `<button class="vp ${V.target === n.id && V.act ? 'on' : ''}" data-p="${n.id}"><span class="rp" data-pid="${n.id}"></span><b>${esc(n.name)}</b><small>${r && r.met ? relLabel(r) : 'Okänd'}</small></button>`; }).join('');
  $('#v-body').innerHTML = `<div class="vneeds">${needs}</div>
    <h4>Göra</h4><div class="vacts">${acts}</div>
    <h4>Folk här (${V.ppl.length})</h4><div class="vppl">${ppl || '<p class="sub">Det är tomt här just nu.</p>'}</div>
    ${V.log.length ? `<div class="vlog">${V.log.map(l => `<div>${esc(l)}</div>`).join('')}</div>` : ''}
    <div class="row end"><button id="v-home" class="primary" ${V.leaving ? 'disabled' : ''}>🚶 Gå hem</button></div>`;
  $$('#v-body .rp').forEach(el => { const n = npcById(+el.dataset.pid); if (n) el.appendChild(portrait(n, 40)); });
  $$('#v-body [data-act]').forEach(b => b.onclick = () => startAct(s, b.dataset.act));
  $$('#v-body [data-p]').forEach(b => b.onclick = () => personMenu(s, npcById(+b.dataset.p), b));
  $('#v-home').onclick = () => cityLeave(s);
}
function personMenu(s, n, btn) {
  if (!n) return; const V = s.trip, r = rel(s, n), pk = placeKey(V.p), rc = btn.getBoundingClientRect();
  const items = Object.entries(CSOC).filter(([id, D]) => (!D.at || D.at.includes(pk)) && (!D.adult || (isAdult(s) && isAdult(n))) && (!D.req || D.req(r)) && !(id === 'flirta' && (famRel(s, n) || stageIdx(s) < 3 || stageIdx(n) < 3)))
    .map(([id, D]) => ({ n: D.n + (D.cost ? ` (${D.cost} kr)` : ''), e: D.e, dis: V.leaving || (D.cost && G.money < D.cost), fn: () => startAct(s, 'soc:' + id, n.id) }));
  showMenu(rc.left + rc.width / 2, rc.top, `${n.name} ${n.sur} · ${r.met ? relLabel(r) : 'Okänd'}`, items);
}
// ---- scenritning ---------------------------------------------------------------------------------------
const SCENE = {
  klubb: { floor: (x, y, t) => `hsl(${((x * 3 + y * 5) * 40 + t * 120) % 360},70%,${(Math.sin(t * 4 + x + y) > 0 ? 55 : 32)}%)`, wall: '#2a1e44', wall2: '#3a2a5e', dark: .35 },
  kafe: { floor: (x, y) => (x + y) % 2 ? '#e9d3b0' : '#dcc39b', wall: '#f4e1c1', wall2: '#e9cfa6' },
  park: { floor: (x, y) => (x === 2 || y === 2) ? '#e6d3a8' : shade('#8fd26a', (hash(x, y) - .5) * .1), wall: null },
  gym: { floor: () => '#7c8494', wall: '#c9ced8', wall2: '#b7bdc9' },
  bibliotek: { floor: (x, y) => (x + y) % 2 ? '#c99a6b' : '#b98a5b', wall: '#efe6d6', wall2: '#e2d6c0' },
  torg: { floor: (x, y) => (x + y) % 2 ? '#cfc6b8' : '#ddd5c7', wall: null },
  hus: { floor: (x, y) => (x + y) % 2 ? '#d9b48a' : '#cfa77c', wall: '#f4e1c1', wall2: '#e9cfa6' }
};
function venueDraw() {
  const cv = $('#v-cv'); if (!cv) return; const s = simById(venueSim); if (!s || !s.trip) return;
  const dpr = Math.min(2, devicePixelRatio || 1), Wd = cv.clientWidth, Hd = cv.clientHeight; if (!Wd) return;
  if (cv.width !== Math.round(Wd * dpr)) { cv.width = Math.round(Wd * dpr); cv.height = Math.round(Hd * dpr); }
  const c = cv.getContext('2d'), V = s.trip, pk = placeKey(V.p), Sc = SCENE[pk] || SCENE.hus, t = R.time, N = 6;
  const z = Math.min(Wd / (N * 2 * HW * 1.05), Hd / (N * 2 * HHt + 150));
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = Sc.wall ? (pk === 'klubb' ? '#120c22' : '#efe7f7') : skyColor(); c.fillRect(0, 0, Wd, Hd);
  c.setTransform(dpr * z, 0, 0, dpr * z, dpr * Wd / 2, dpr * (Hd / 2 - (N * HHt) * z + 40 * z));
  c.lineJoin = 'round'; c.lineCap = 'round';
  const fam = V.sur && famOf(V.sur), st = fam ? homeStyle(fam) : null;
  // väggar
  if (Sc.wall) {
    const wc = st ? st.wall : Sc.wall;
    poly(c, [iso(0, 0, 0), iso(N, 0, 0), iso(N, 0, 110), iso(0, 0, 110)], shade(wc, -.08));
    poly(c, [iso(0, 0, 0), iso(0, N, 0), iso(0, N, 110), iso(0, 0, 110)], shade(st ? st.wall : Sc.wall2, -.02));
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) poly(c, tilePts(x, y), Sc.floor(x, y, t), 'rgba(0,0,0,.08)', .6);
  // rekvisita
  if (pk === 'klubb') {
    drawBox(c, 0, 1.6, 0, .9, 4.4, 40, '#1d1530'); for (let i = 0; i < 4; i++) { const [lx, ly] = iso(.9, 2 + i * .7, 34); c.beginPath(); c.arc(lx, ly, 3, 0, 7); c.fillStyle = `hsl(${(t * 200 + i * 80) % 360},90%,60%)`; c.fill(); }
    drawBox(c, 3.5, 0, 0, 5.8, .8, 34, '#6b3f26', { top: '#a06a45' }); for (let i = 0; i < 5; i++) { const [bx, by] = iso(3.8 + i * .45, .2, 70); c.fillStyle = ['#e2553f', '#5fbf6f', '#f6d04d', '#3fa7d6', '#ff7eb6'][i]; c.fillRect(bx - 2, by, 4, 12); }
    const [dx, dy] = iso(3, 3, 150); c.beginPath(); c.arc(dx, dy, 13, 0, 7); c.fillStyle = '#d9d9e6'; c.fill(); c.stroke(); for (let i = 0; i < 8; i++) { const a = t * 2 + i; c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(dx + Math.cos(a) * 8 - 1.5, dy + Math.sin(a) * 8 - 1.5, 3, 3); }
    c.save(); c.globalAlpha = .12; for (let i = 0; i < 4; i++) { const a = t + i * 1.6; c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx + Math.cos(a) * 160 - 20, dy + 200); c.lineTo(dx + Math.cos(a) * 160 + 20, dy + 200); c.closePath(); c.fillStyle = ['#ff7eb6', '#5b6cff', '#f6d04d', '#5fbf6f'][i]; c.fill(); } c.restore();
    sign(c, 0, 3, 60, 'DJ', '#fff', '#5b6cff', 10);
  } else if (pk === 'kafe') {
    drawBox(c, 3.6, 0, 0, 5.9, .8, 30, '#b5734a', { top: '#e9d3b0' }); const [mx, my] = iso(4.6, .4, 38); c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText('🥐☕🍰', mx, my);
    for (const [tx, ty] of [[1.4, 2.2], [1.4, 4.3], [4, 3.6]]) { drawBox(c, tx, ty, 18, tx + .9, ty + .9, 21, '#fff'); drawBox(c, tx + .4, ty + .4, 0, tx + .5, ty + .5, 18, '#9a9aa6'); }
  } else if (pk === 'park') {
    tree(c, .6, .6, 1.3); tree(c, 5.4, .8, 1.1); tree(c, .7, 5.2, 1); drawBox(c, 4.2, 4.6, 0, 5.6, 5.6, 6, '#cfc6d8', { top: '#7cc7ef' }); drawBox(c, 1.4, 1.2, 6, 3, 1.6, 9, '#b5734a'); drawBox(c, 1.4, 1.2, 9, 3, 1.3, 16, '#b5734a');
  } else if (pk === 'gym') {
    for (const [gx, gy] of [[.2, 1.5], [.2, 3.5]]) { drawBox(c, gx, gy, 0, gx + 1.4, gy + .8, 10, '#2e2e36'); drawBox(c, gx + 1.1, gy, 10, gx + 1.3, gy + .8, 40, '#3b3b48'); }
    drawBox(c, 3.5, 0, 0, 5.8, .3, 70, '#bfe0ff', { top: '#9fc8ee' });
  } else if (pk === 'bibliotek') {
    for (let i = 0; i < 3; i++) { drawBox(c, .6 + i * 1.8, 0, 0, 2.1 + i * 1.8, .5, 80, '#6b3f26'); for (let j = 0; j < 4; j++) for (let b = 0; b < 6; b++) { const [bx, by] = iso(.7 + i * 1.8 + b * .23, .5, 10 + j * 18); c.fillStyle = ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541', '#a05bd6'][(b + j + i) % 5]; c.fillRect(bx - 2, by - 12, 4, 12); } }
    drawBox(c, 2, 3, 18, 4, 4, 21, '#b98a5b');
  } else if (pk === 'torg') {
    for (let i = 0; i < 2; i++) { const sx = .4 + i * 3, sy = .4; drawBox(c, sx, sy, 0, sx + 2, sy + 1, 18, '#b5734a', { top: ['#e2553f', '#5fbf6f'][i] }); for (let j = 0; j < 4; j++) poly(c, [iso(sx + j * .5, sy - .1, 40), iso(sx + (j + 1) * .5, sy - .1, 40), iso(sx + (j + 1) * .5, sy + 1.2, 32), iso(sx + j * .5, sy + 1.2, 32)], j % 2 ? '#fff' : ['#e2553f', '#3fa7d6'][i]); }
  } else if (typeof SCENE_PROPS !== 'undefined' && SCENE_PROPS[pk]) SCENE_PROPS[pk](c, t, V);
  else {
    drawBox(c, .2, 1.5, 0, 1.1, 4.5, 18, st ? st.roof : '#5b6cff', { top: shade(st ? st.roof : '#5b6cff', .2) }); drawBox(c, .2, 1.5, 18, .5, 4.5, 34, st ? st.roof : '#5b6cff');
    drawBox(c, 2.4, 2.4, 0, 3.8, 3.6, 16, '#b5734a', { top: '#d9a46b' }); const [fx, fy] = iso(3.1, 3, 22); c.font = '14px sans-serif'; c.textAlign = 'center'; c.fillText(V.act === 'middag_hos' ? '🍲' : V.act === 'spel_hos' ? '🎲' : '☕', fx, fy);
    poly(c, [iso(2, 0, 40), iso(3.4, 0, 40), iso(3.4, 0, 80), iso(2, 0, 80)], '#bfe0ff');
  }
  // figurer: den egna figuren i mitten, andra runt om
  const D = V.act ? (V.act.startsWith('soc:') ? CSOC[V.act.slice(4)] : CACTS[V.act]) : null;
  const spots = [[3, 3.2], [2, 2.4], [4.2, 2.4], [2.2, 4.4], [4.4, 4.2], [1.4, 3.3], [5, 3.3], [3.2, 5], [3, 1.6]];
  const ppl = V.ppl.map(npcById).filter(Boolean);
  const figs = [];
  const tgt = V.act && V.act.startsWith('soc:') ? V.target : null;
  ppl.forEach((n, i) => {
    let [x, y] = spots[1 + (i % (spots.length - 1))];
    let anim = pk === 'klubb' ? (Math.sin(n.id + t * .2) > -.4 ? 'dance' : 'talk') : pk === 'bibliotek' ? 'read' : pk === 'gym' ? 'dance' : ['kafe', 'hus'].includes(pk) ? (D && D.all ? D.anim : 'talk') : pk === 'park' && n.stage === 'barn' ? 'dance' : 'talk';
    if (n.id === tgt) { x = 3.8; y = 3.4; anim = V.act === 'soc:dansa_med' ? 'dance' : 'talk'; }
    figs.push({ s: n, x, y, anim, face: [3 - x, 3.2 - y] });
  });
  const myAnim = V.leaving ? 'walk' : D ? (D.anim || (V.act === 'soc:dansa_med' ? 'dance' : 'talk')) : null;
  figs.push({ s, x: 3, y: 3.2, anim: myAnim, face: tgt ? [1, .3] : [.6, .8], me: 1 });
  figs.sort((a, b) => a.x + a.y - b.x - b.y);
  for (const f of figs) {
    const S = STAGES[f.s.stage] ? STAGES[f.s.stage].s : 1;
    const fake = { ...f.s, pose: 'stand', anim: f.anim, dir: f.face, carry: null, bub: null, crying: false, sleepUntil: 0, emo: f.me ? s.emo : 'glad', look: f.s.look, _ui: Sc.wall ? 1 : 0, _out: Sc.wall ? 0 : 1 };
    const [sx, sy] = iso(f.x, f.y, f.anim === 'dance' ? Math.abs(Math.sin(t * 6 + f.s.id)) * 4 : 0);
    if (f.me) { c.beginPath(); c.ellipse(sx, sy, 17, 8.5, 0, 0, 7); c.fillStyle = 'rgba(246,208,77,.55)'; c.fill(); }
    try { drawSim(c, fake, sx, sy, S); } catch (e) { tyst(e); }
    if (f.me && D) { c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText(D.e, sx, sy - 78 * S); }
  }
  if (Sc.dark && darkness() >= 0) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = `rgba(20,10,40,${Sc.dark * .4})`; c.fillRect(0, 0, Wd, Hd); }
}

// ---- menyer: tryck på en byggnad i staden ------------------------------------------------------------
function cityWalker() {
  let s = selSim();
  if (!s || s.state === 'away' || s.stage === 'bebis') s = hh().find(o => o.state !== 'away' && o.stage !== 'bebis') || s;
  return s;
}
function placeMenu(id, sx, sy) {
  const s = cityWalker(), items = [];
  if (id.startsWith('hus:')) {
    const f = famOf(id.slice(4)); if (!f) return;
    const words = traitWords(f);
    for (const n of f.members.filter(m => m.stage !== 'bebis')) { const r = s && G.rels[relKey(s.id, n.id)]; items.push({ n: `${n.name} · ${STAGES[n.stage].n}${r && r.met ? ' · ' + relLabel(r) : ''}`, e: '👤', dis: true, fn: () => { } }); }
    const here = hh().find(o => o.awayKind === 'stad' && o.trip && o.trip.p === id);
    if (here) items.push({ n: `Visa ${here.name} där`, e: '👀', fn: () => venueOpen(here.id) });
    const why = canGo(s, id);
    items.push({ n: why || `Dubbeltryck på huset för att hälsa på${s ? ' (' + s.name + ')' : ''}`, e: why ? 'ℹ️' : '👆', dis: true, fn: () => { } });
    showMenu(sx, sy, `🏡 Familjen ${f.sur}${words ? ' · ' + words : ''}`, items); return;
  }
  const P = PLACES[id]; if (!P) return;
  const here = hh().find(o => o.awayKind === 'stad' && o.trip && o.trip.p === id);
  items.push({ n: `${P.desc} Öppet ${String(P.open[0]).padStart(2, '0')}–${String(P.open[1]).padStart(2, '0')}${P.fee ? ' · inträde ' + P.fee + ' kr' : ''}.`, e: isOpen(P) ? '🟢' : '🔴', dis: true, fn: () => { } });
  if (here) items.push({ n: `Visa ${here.name} där`, e: '👀', fn: () => venueOpen(here.id) });
  for (const o of hh().filter(o => o.awayKind !== 'stad' && atPlace(o, id))) items.push({ n: o.awayKind === 'akuten' ? `${o.name} är inlagd här` : `${o.name} jobbar här just nu`, e: o.awayKind === 'akuten' ? '🛏️' : CAREERS[o.job.c].e, dis: true, fn: () => { } });
  const why = canGo(s, id);
  items.push({ n: why || `Dubbeltryck på platsen för att gå hit${s ? ' (' + s.name + ')' : ''}`, e: why ? 'ℹ️' : '👆', dis: true, fn: () => { } });
  showMenu(sx, sy, `${P.e} ${P.n}`, items);
}
function goCity(s, p) {
  const why = canGo(s, p); if (why) { toast(why, '🚫'); return; }
  G.sel = s.id; UI.simsKey = ''; queue(s, A.city(p), true); toast(`${s.name} går ${p.startsWith('hus:') ? 'och hälsar på ' : 'till '}${placeName(p)}.`, placeIcon(p)); hideMenu(); closeModal();
}
function cityModal(sid) {
  const home = hh().filter(o => o.state !== 'away' && o.stage !== 'bebis');
  let s = simById(sid) || selSim(); if (!s || s.state === 'away' || s.stage === 'bebis') s = home[0] || selSim();
  const row = (id, e, n, sub) => { const why = canGo(s, id); return `<button class="cplace ${why ? 'dis' : ''}" data-go="${esc(id)}" title="${esc(why || '')}"><span>${e}</span><b>${esc(n)}</b><small>${esc(why || sub)}</small></button>`; };
  const places = Object.entries(PLACES).map(([k, P]) => row(k, P.e, P.n, `${isOpen(P) ? '🟢 Öppet' : '🔴 Stängt'} ${String(P.open[0]).padStart(2, '0')}–${String(P.open[1]).padStart(2, '0')}${P.fee ? ' · ' + P.fee + ' kr' : ''}`)).join('');
  const homes = households().map(h => row('hus:' + h.sur, '🏡', 'Familjen ' + h.sur, h.members.filter(n => n.stage !== 'bebis').map(n => n.name).join(', ') + (traitWords(h) ? ' · ' + traitWords(h) : ''))).join('');
  const away = hh().filter(o => o.awayKind === 'stad' && o.trip).map(o => `<button class="cplace" data-see="${o.id}"><span>👀</span><b>${esc(o.name)}</b><small>är ${esc(tripWhere(o))} – tryck för att se</small></button>`).join('');
  const who = home.length > 1 ? `<div class="chips">${home.map(o => `<button data-who="${o.id}" class="${o === s ? 'on' : ''}">${esc(o.name)}</button>`).join('')}</div>` : '';
  modal(`<h2>🏙️ Staden</h2><p class="sub">Vart ska ${esc(s ? s.name : '')} gå? Du kan också trycka direkt på husen och byggnaderna runt tomten.</p>${who}
    ${away ? `<h4>Ute nu</h4><div class="cplaces">${away}</div>` : ''}<h4>Platser</h4><div class="cplaces">${places}</div><h4>Grannarnas hus</h4><div class="cplaces">${homes}</div>
    <div class="row end"><button id="c-look">🔭 Titta på staden</button><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $('#c-look').onclick = () => { closeModal(); const [px, py] = iso(9, 24); R.camT = { x: px, y: py }; R.cam.z = Math.min(R.cam.z, .5); };
  $$('[data-who]').forEach(b => b.onclick = () => cityModal(+b.dataset.who));
  $$('[data-go]').forEach(b => b.onclick = () => { G.sel = s.id; UI.simsKey = ''; goCity(s, b.dataset.go); });
  $$('[data-see]').forEach(b => b.onclick = () => { closeModal(); venueOpen(+b.dataset.see); });
}

// ---- krokar --------------------------------------------------------------------------------------------
// pilar ovanför byggnaderna: tryck på pilen för att få upp platsens meny
const ARROW_Z = { klubb: 150, kafe: 125, gym: 125, bibliotek: 170, torg: 150, park: 70, polis: 125, sjukhus: 150, taxi: 115 };
function arrowSpots() {
  const out = [];
  for (const [k, P] of Object.entries(PLACES)) if (P.w) out.push({ id: k, e: P.e, x: P.x + P.w / 2, y: P.y + P.d / 2, z: ARROW_Z[k] || 120, open: isOpen(P) });
  if (typeof households === 'function' && R.cam.z >= .45) for (const h of households()) { const q = homeGeo(h); out.push({ id: 'hus:' + h.sur, e: '🏠', x: q.hx + q.hw / 2, y: q.hy + q.hd / 2, z: q.H1 + 70, open: true }); }
  return out;
}
function arrowsDraw() {
  UI.arrows = [];
  if (!G || UI.mode !== 'live' || (typeof venueSim !== 'undefined' && venueSim)) return;
  if (UI.arrowSel && $('#pie') && $('#pie').hidden) UI.arrowSel = null;
  const c = R.c, touch = matchMedia && matchMedia('(pointer: coarse)').matches, k = clamp(R.cam.z * 1.3, touch ? 1 : .8, touch ? 1.4 : 1.25), r = 15 * k;
  c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  for (const A0 of arrowSpots()) {
    const bob = Math.sin(R.time * 2.6 + A0.x * .3) * 3 * k;
    const [sx, sy0] = worldToScreen(A0.x, A0.y, A0.z), sy = sy0 + bob;
    if (sx < -40 || sx > R.cw + 40 || sy < -40 || sy > R.ch + 60) continue;
    const sel = UI.arrowSel === A0.id;
    c.globalAlpha = A0.open ? 1 : .7;
    // nedåtpil under bubblan
    c.beginPath(); c.moveTo(sx - 7 * k, sy + r - 3 * k); c.lineTo(sx + 7 * k, sy + r - 3 * k); c.lineTo(sx, sy + r + 9 * k); c.closePath();
    c.fillStyle = sel ? '#ffcf3a' : '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(sx, sy, r, 0, 7); c.fillStyle = sel ? '#ffcf3a' : '#fff'; c.fill(); c.stroke();
    // linjeikon (ikondata.js) om den finns, annars emojin
    const ikn = typeof ikonFor === 'function' && ikonFor(A0.e), pth = ikn && ikonPath(ikn);
    if (pth) { const sc = 18 * k / 24; c.save(); c.translate(sx - 12 * sc, sy - 12 * sc); c.scale(sc, sc); c.strokeStyle = '#2b2b3a'; c.lineWidth = 1.9; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(pth); c.restore(); }
    else { c.font = `${Math.round(16 * k)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(A0.e, sx, sy + 1); c.textBaseline = 'alphabetic'; }
    UI.arrows.push({ id: A0.id, sx, sy, r });
  }
  c.restore();
}
function arrowHit(sx, sy) {
  let best = null, bd = 1e9;
  for (const a of UI.arrows || []) { const dy = sy - (a.sy + a.r * .8), d = Math.hypot(sx - a.sx, dy > 0 ? dy * .7 : dy); if (d < Math.max(a.r * 3.2, 50) && d < bd) { bd = d; best = a; } }
  return best;
}
{
  const _render = render;
  render = function () { _render.apply(this, arguments); try { arrowsDraw(); } catch (e) { tyst(e); } };
}
{
  const _tap = tapAt;
  tapAt = function (sx, sy, pt) {
    if (G && UI.mode === 'live') {
      const ar = arrowHit(sx, sy);
      if (ar) { UI.placeTap = null; if (UI.arrowSel === ar.id && !$('#pie').hidden) { hideMenu(); UI.arrowSel = null; return; } UI.arrowSel = ar.id; placeMenu(ar.id, ar.sx, ar.sy - ar.r); sfx('click'); return; }
      UI.arrowSel = null;
      const h = hitTest(sx, sy);
      if (h && h.k === 'place') {
        // dubbeltryck på byggnaden = gå dit direkt; menyn öppnas med pilen ovanför
        const now = performance.now(), L = UI.placeTap;
        hideMenu(); UI.arrowSel = null;
        if (L && L.id === h.id && now - L.t < 450) { UI.placeTap = null; const s = cityWalker(); if (s) goCity(s, h.id); return; }
        UI.placeTap = { id: h.id, t: now }; return;
      }
    }
    return _tap.apply(this, arguments);
  };
  const _sel = selectSim;
  selectSim = function (id, center) {
    const s = simById(id);
    if (center && s && s.awayKind === 'stad' && s.trip) { G.sel = id; UI.simsKey = ''; venueOpen(id); return; }
    return _sel.apply(this, arguments);
  };
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || $('#ph-city')) return;
    ph.insertAdjacentHTML('afterbegin', '<button id="ph-city"><span>🏙️</span>Gå ut i stan<small>Klubben, kafé, park, gym, grannar…</small></button>');
    $('#ph-city').onclick = () => cityModal();
  };
  // besök i grannskapsöversikten går nu hem till grannens hus i staden
  const _hm = hoodModal;
  hoodModal = function () {
    _hm.apply(this, arguments);
    $$('.nba [data-a="visit"]').forEach(b => { const n = npcById(+b.dataset.n); if (!n || !n.sur) return; b.onclick = () => goCity(selSim(), 'hus:' + n.sur); });
  };
}

// tryck på "📍 På Klubben…" i panelen för att se platsen
document.addEventListener('click', e => { if (!G || !e.target.closest || !e.target.closest('#pemo')) return; const s = selSim(); if (s && s.awayKind === 'stad' && s.trip) venueOpen(s.id); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && venueSim) { venueClose(); e.stopPropagation(); } }, true);

// ---- tomma tomter, nattljus och fler torgdetaljer ---------------------------------------------------------
function emptyLots(list) {
  const used = new Set(households().map(h => h.slot)), ref = { k: 'deco' };
  HOME_SLOTS.forEach((L, i) => {
    if (used.has(i) || slotLocked(i)) return;
    const sx = (L.x0 + L.x1) / 2, sy = L.face > 0 ? L.y1 - 1.2 : L.y0 + 1.2;
    P1(list, ref, sx - .5, sy - .2, sx + .5, sy + .2, 60, c => {
      for (const px of [sx - .4, sx + .4]) drawBox(c, px - .04, sy - .04, 0, px + .04, sy + .04, 34, '#8a5a3b');
      drawBox(c, sx - .55, sy - .05, 22, sx + .55, sy + .05, 40, '#fff');
      const [tx, ty] = iso(sx, sy + .06, 31); c.fillStyle = '#e2553f'; c.font = '800 8px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('TILL SALU', tx, ty);
    });
    // några träd på tomten, inte i varandra och inte vid skylten
    const pts = [[sx, sy]];
    for (let k = 0, j = 0; k < 4 && j < 12; j++) {
      const tx = L.x0 + 1.5 + hash(i, j) * (L.x1 - L.x0 - 3), ty = L.y0 + 1.5 + hash(j, i) * (L.y1 - L.y0 - 3);
      if (pts.some(([px, py]) => Math.hypot(px - tx, py - ty) < 2)) continue;
      pts.push([tx, ty]); const kk = k++;
      P1(list, ref, tx - .3, ty - .3, tx + .3, ty + .3, 90, c => tree(c, tx, ty, .9 + hash(kk, kk + i) * .5, (kk + i) % 3 === 0 ? 1 : 0));
    }
  });
  // ljussken från platserna
  const G2 = cityC.glow, K = PLACES.klubb, F = PLACES.kafe, Y = PLACES.gym, B = PLACES.bibliotek;
  G2.push([K.x + K.w / 2, K.y + K.d + .5, 40, 170, 'neon', 'klubb'], [F.x + F.w / 2, F.y + F.d + .5, 24, 110, '255,205,130', 'kafe'], [Y.x + Y.w / 2, Y.y + Y.d + .3, 30, 170, '255,240,190', 'gym'], [B.x + B.w / 2, B.y + B.d + 1.2, 40, 130, '255,220,150', 'bibliotek']);
}
function cityGlow(c, z, d) {
  // lamporna lyser lika starkt när de är tända, även när natten är ljus (sommar); fönstrens sken följer mörkret
  const a = d / .55, on = glow(), aL = on ? Math.max(a, .6) : a;
  for (const [x, y, zz, r, col, k] of cityC.glow) {
    if (PLACES[k] && !isOpen(PLACES[k])) continue;
    const [sx, sy] = worldToScreen(x, y, zz), rr = r * z; if (sx < -rr || sy < -rr || sx > R.cw + rr || sy > R.ch + rr) continue;
    const cc = col === 'neon' ? `${Math.round(200 + Math.sin(R.time * 2) * 55)},${Math.round(90 + Math.sin(R.time * 1.3) * 60)},${Math.round(200 + Math.cos(R.time * 1.7) * 55)}` : col;
    const oy = k === 'lamp' ? 40 * z : 0, g = c.createRadialGradient(sx, sy + oy, 0, sx, sy + oy, rr);
    g.addColorStop(0, `rgba(${cc},${k === 'win' ? .22 * a : .45 * aL})`); g.addColorStop(.35, `rgba(${cc},${k === 'win' ? .1 * a : .2 * aL})`); g.addColorStop(1, `rgba(${cc},0)`);
    c.fillStyle = g; c.fillRect(sx - rr, sy + oy - rr, rr * 2, rr * 2);
    if (k === 'lamp' && on) { const rb = 9 * z, gb = c.createRadialGradient(sx, sy, 0, sx, sy, rb); gb.addColorStop(0, 'rgba(255,240,200,.95)'); gb.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = gb; c.fillRect(sx - rb, sy - rb, rb * 2, rb * 2); } // själva glödlampan
  }
}
