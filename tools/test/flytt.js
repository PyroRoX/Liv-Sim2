// Flytt mellan egna hus: ett hus i två våningar (Villa Höjden) ska ha kvar övervåningen, möblerna där uppe och
// hissen när familjen flyttar till en tomt och tillbaka, både utan och med möblerna, när det köps på bostadsmarknaden, och i alla grannhus ska varje möbel gå att nå. Kör: node tools/test/flytt.js
const { starta } = require('./spel');
(async () => {
  const S = await starta(), p = S.p; let fel = 0;
  for (const keep of [false, true]) {
    const r = await p.evaluate(keep => {
      G.lot = newLot(); G.objs = []; lotFromBld(JSON.parse(JSON.stringify(HEM_LAYOUTS.hojden.def)));
      for (let x = 0; x < W; x++) G.lot.floor[SIDEWALK][x] = -2; rebuildWorld();
      const info = () => ({ vån: levelsN(), uppe: G.objs.filter(o => objLv(o) > 0).length, hiss: G.objs.filter(o => OBJ[o.t].stair || OBJ[o.t].lift).length });
      const C = city(); C.own = C.own || {};
      const i = HOME_SLOTS.findIndex((L, k) => !C.own[k] && !(bo().lot || {})[k] && !households().some(h => h.slot === k) && ownFits({ def: homeDefNow() }, L));
      if (i < 0) return { fel: 'ingen ledig tomt' };
      C.own[i] = { kind: 'tomt', n: 'Tomt', e: '🌱', pr: 1000, lotPr: 1000, day: 0 };
      const fore = info(); if (!boMoveTo(i, keep)) return { fel: 'flytten till tomten misslyckades' };
      if (!boMoveTo(i, keep)) return { fel: 'flytten tillbaka misslyckades' };
      return { fore, efter: info() };
    }, keep);
    const { fore: a, efter: b } = r, ok = !r.fel && b.vån === a.vån && b.hiss === a.hiss && (keep || b.uppe === a.uppe);
    console.log(`${keep ? 'Med möblerna' : 'Utan möblerna'}: ${r.fel || `före ${a.vån} vån, ${a.uppe} möbler uppe, ${a.hiss} trappa/hiss → tillbaka ${b.vån} vån, ${b.uppe} möbler uppe, ${b.hiss} trappa/hiss`} ${ok ? 'OK' : 'FEL'}`);
    if (!ok) fel++;
  }
  // köpa ett hus i två våningar på bostadsmarknaden och flytta in
  const k = await p.evaluate(() => {
    G.lot = newLot(); G.objs = []; for (let x = 0; x < W; x++) G.lot.floor[SIDEWALK][x] = -2; rebuildWorld();   // nu: tom tomt
    const C = city(); C.own = C.own || {}; const def = JSON.parse(JSON.stringify(HEM_LAYOUTS.hojden.def));
    const i = HOME_SLOTS.findIndex((L, k) => !C.own[k] && !(bo().lot || {})[k] && !households().some(h => h.slot === k) && ownFits({ def }, L));
    if (i < 0) return { fel: 'ingen ledig tomt' };
    G.money += 1e6; boBuyFam({ slot: i, kind: 'hus', loc: lotLoc(i), def, cond: 90 }, 0);
    if (!C.own[i] || C.own[i].kind !== 'hus') return { fel: 'köpet gick inte igenom' };
    if (!boMoveTo(i, false)) return { fel: 'flytten misslyckades' };
    return { vån: levelsN(), uppe: G.objs.filter(o => objLv(o) > 0).length, hiss: G.objs.filter(o => OBJ[o.t].stair || OBJ[o.t].lift).length };
  });
  const kok = !k.fel && k.vån === 2 && k.uppe >= 16 && k.hiss >= 1;
  console.log(`Köpt hus: ${k.fel || `${k.vån} vån, ${k.uppe} möbler uppe, ${k.hiss} trappa/hiss`} ${kok ? 'OK' : 'FEL'}`); if (!kok) fel++;
  // köpa en grannfamiljs hus i två våningar: ritningen saknar trappa, så en ska ställas in och övervåningen gå att nå
  const n = await p.evaluate(() => {
    G.lot = newLot(); G.objs = []; for (let x = 0; x < W; x++) G.lot.floor[SIDEWALK][x] = -2; rebuildWorld();
    const C = city(); C.own = C.own || {};
    const H = households().find(h => homeGeo(h).floors === 2); if (!H) return { fel: 'ingen grannfamilj i två våningar' };
    const def = homeDefOf(H); if (!def.up) return { fel: 'ritningen saknar övervåning' };
    const i = HOME_SLOTS.findIndex((L, k) => !C.own[k] && !(bo().lot || {})[k] && !households().some(h => h.slot === k) && ownFits({ def }, L));
    if (i < 0) return { fel: 'ingen ledig tomt' };
    boBuyFam({ slot: i, kind: 'hus', loc: lotLoc(i), def, cond: 90 }, 0);
    if (!boMoveTo(i, false)) return { fel: 'flytten misslyckades' };
    rebuildWorld(); const up = G.objs.find(o => objLv(o) === 1), d = frontDoor();
    const goal = up && aroundTiles(up);
    const vag = goal && goal.length ? !!routeLv(d[0] + .5, d[1] - .5, 0, 1, goal, {}, 2, []) : false;
    return { vån: levelsN(), uppe: G.objs.filter(o => objLv(o) > 0).length, hiss: G.objs.filter(o => OBJ[o.t].stair || OBJ[o.t].lift).length, vag };
  });
  const nok = !n.fel && n.vån === 2 && n.uppe > 0 && n.hiss >= 1 && n.vag;
  console.log(`Grannfamiljens hus: ${n.fel || `${n.vån} vån, ${n.uppe} möbler uppe, ${n.hiss} trappa/hiss, går att gå upp: ${n.vag ? 'ja' : 'nej'}`} ${nok ? 'OK' : 'FEL'}`); if (!nok) fel++;
  // alla grannhus: varje möbel ska gå att använda från ytterdörren efter inflytt (tv:n ses från soffan och räknas inte)
  const g = await p.evaluate(() => households().map(H => {
    const def = homeDefOf(H); G.lot = newLot(); G.objs = []; for (let x = 0; x < W; x++) G.lot.floor[SIDEWALK][x] = -2; rebuildWorld();
    const C = city(); C.own = {}; const i = HOME_SLOTS.findIndex((L, k) => !(bo().lot || {})[k] && !households().some(h => h.slot === k) && ownFits({ def }, L));
    if (i < 0) return `${H.sur}: ingen ledig tomt`;
    boBuyFam({ slot: i, kind: 'hus', loc: lotLoc(i), def, cond: 90 }, 0); if (!boMoveTo(i, false)) return `${H.sur}: flytten misslyckades`;
    rebuildWorld(); const d = frontDoor();
    const ej = G.objs.filter(o => { const D = OBJ[o.t]; return D.use && !D.stair && !D.lift && D.draw !== 'tv' && !D.use.some(u => routeLv(d[0] + .5, d[1] - .5, 0, objLv(o), slotAccess(o, u), {}, 2, [])); });
    return ej.length ? `${H.sur}: ${ej.map(o => o.t + (objLv(o) ? ' (uppe)' : '')).join(', ')}` : '';
  }).filter(Boolean));
  console.log(g.length ? `Grannhus med möbler som inte går att nå: ${g.join('; ')} FEL` : 'Grannhusen: alla möbler går att nå OK'); if (g.length) fel++;
  // de färdiga husen (Inredning och stadsbygget): varje möbel ska gå att nå och alla ska få plats
  const f = await p.evaluate(() => Object.entries(HEM_LAYOUTS).map(([k, L]) => {
    G.lot = newLot(); G.objs = []; lotFromBld(JSON.parse(JSON.stringify(L.def))); for (let x = 0; x < W; x++) G.lot.floor[SIDEWALK][x] = -2; rebuildWorld();
    const d = frontDoor(), alla = (L.def.objs || []).length + (L.def.yard || []).length + (L.def.up || []).reduce((t, u) => t + (u.objs || []).length, 0);
    const ej = G.objs.filter(o => { const D = OBJ[o.t]; return D.use && !D.stair && !D.lift && D.draw !== 'tv' && !D.use.some(u => routeLv(d[0] + .5, d[1] - .5, 0, objLv(o), slotAccess(o, u), {}, 2, [])); });
    const bort = alla - G.objs.filter(o => o.t !== 'brevlada').length;
    return ej.length || bort > 0 ? `${L.n}: ${[...ej.map(o => o.t + (objLv(o) ? ' (uppe)' : '')), ...(bort > 0 ? [bort + ' fick inte plats'] : [])].join(', ')}` : '';
  }).filter(Boolean));
  console.log(f.length ? `Färdiga hus med fel: ${f.join('; ')} FEL` : `Färdiga husen: alla möbler går att nå OK`); if (f.length) fel++;
  process.exitCode = (await S.klar()) || fel ? 1 : 0;
})();
