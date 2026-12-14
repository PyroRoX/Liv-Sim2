// Trafiken rullar: bussarna kör slingan och stannar vid hållplatser, inga fel. Kör: node tools/test/trafik.js [sekunder]
const { starta } = require('./spel');
(async () => {
  const S = await starta(), n = +(process.argv[2] || 20);
  await S.p.evaluate(() => setSpeed(3));
  let max = 0, stopp = 0, rör = 0;
  for (let i = 0; i < n * 2; i++) {
    await S.p.waitForTimeout(500);
    const [nb, st, mv] = await S.p.evaluate(() => { const bs = TR.cars.filter(c => c.svc === 'buss'); return [bs.length, bs.filter(c => c.dwell > 0).length, TR.cars.filter(c => c.v > .1).length]; });
    max = Math.max(max, nb); stopp += st; rör += mv;
  }
  console.log({ bussar: max, hallplatsstopp: stopp, fordonIRorelse: rör });
  process.exitCode = (await S.klar()) || !max || !stopp ? 1 : 0;
})();
