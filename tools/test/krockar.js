// Krockkontrollen för världen (varld.js): ska ge 0 krockar. Kör: node tools/test/krockar.js
const { starta } = require('./spel');
(async () => {
  const S = await starta({ log: /Världen/ });
  const r = await S.p.evaluate(() => {
    const t0 = performance.now(); neighborPrims([]); const by = {};
    for (const e of VW.last) { const k = e.msg.replace(/\d+/g, '#'); (by[k] = by[k] || []).push(e.x + ',' + e.y); }
    return { krockar: VW.last.length, flyttade: VW.moved, borttagna: VW.removed, ms: +(performance.now() - t0).toFixed(1), per: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length + ' ' + v.slice(0, 6).join(' ')])) };
  });
  console.log(JSON.stringify(r, null, 1));
  process.exitCode = (await S.klar()) || r.krockar ? 1 : 0;
})();
