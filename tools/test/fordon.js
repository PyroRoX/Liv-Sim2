// Ett fordon i 2D, dag och natt, med lampornas läge. Kör: node tools/test/fordon.js <sort> [col]
// sort = trafiksort (buss, post, car ...), col = bilens id för sort car (t.ex. polis). Bilder: tools/test/ut/fordon_*.png
const { starta, klocka } = require('./spel');
(async () => {
  const [kind = 'buss', col] = process.argv.slice(2), S = await starta();
  for (const [nm, h, läge] of [['dag', 12, 'kör'], ['dag_stilla', 12, 'stilla'], ['natt', 23, 'kör'], ['natt_blink', 23, 'blink'], ['natt_hallplats', 23, 'hållplats']]) {
    await klocka(S.p, h);
    const info = await S.p.evaluate(([kind, col, läge]) => {
      TR.cars = TR.cars.filter(c => c !== window._fc);
      const L = trLane(0, RY[0], -1), c = trSpawn(kind, L, { col, siren: col === 'polis' ? 1 : 0, stops: [] }) || TR.cars.find(o => o.kind === kind && (!col || o.col === col));
      if (!c) return 'hittade inget fordon';
      window._fc = c; c.vmax = c.vmax || 2; c.v = läge === 'stilla' ? 0 : c.vmax; c.blink = läge === 'blink' ? 'L' : null; c.dwell = läge === 'hållplats' ? 1e6 : 0; if (c.dwell) c.v = 0;
      R.follow = { car: c.id }; R.cam.z = 2.2; R.camZ = 2.2;
      return { lampor: typeof vehLampState === 'function' ? vehLampState(c) : null };
    }, [kind, col, läge]);
    await S.p.waitForTimeout(500);
    await S.bild('fordon_' + nm, { x: 200, y: 120, width: 500, height: 360 });
    console.log(nm, JSON.stringify(info));
  }
  process.exitCode = await S.klar() ? 1 : 0;
})();
