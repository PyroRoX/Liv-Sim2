// Flytt mellan egna hus: ett hus i två våningar (Villa Höjden) ska ha kvar övervåningen, möblerna där uppe och
// hissen när familjen flyttar till en tomt och tillbaka, både utan och med möblerna. Kör: node tools/test/flytt.js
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
  process.exitCode = (await S.klar()) || fel ? 1 : 0;
})();
