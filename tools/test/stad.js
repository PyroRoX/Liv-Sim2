// Stadens puls över tid: kör N speldagar utan grafik (NPC:ernas vardag varje timme och en ny dag varje dygn)
// och skriver ut besök, kassa och trend per plats, trivsel per stadsdel och befolkningen.
// Kör: node tools/test/stad.js [dagar]   (standard 60)
const { starta } = require('./spel');
(async () => {
  const dagar = +process.argv[2] || 60, S = await starta(), p = S.p;
  const t0 = Date.now();
  const r = await p.evaluate(dagar => {
    G.speed = 0; QUIET = true;
    const snap = [];
    for (let d = 0; d < dagar; d++) {
      const d0 = dayOf() + 1;
      for (let h = 0; h < 24; h++) { G.t = d0 * 1440 + h * 60; try { nlTick(); } catch (e) { console.error('nlTick', e.message); } }
      G.t = (d0 + 1) * 1440;
      try { newDay(); } catch (e) { console.error('newDay', e.message); }
      try { nlDecay(); } catch (e) { }
      G.ev.q = []; if (typeof closeModal === 'function') closeModal();
      if ((d + 1) % 20 === 0) snap.push([d + 1, spRapport(7)]);
    }
    return { snap, h: stad().h.slice(-1)[0], bytes: JSON.stringify(G.stad).length };
  }, dagar);
  for (const [d, R] of r.snap) {
    console.log(`\n== dag ${d}  (bef ${R.bef && R.bef.bef}, arbetslösa ${R.bef && R.bef.arb}, ekonomi ${R.bef && R.bef.eko})`);
    for (const [k, v] of Object.entries(R.plats)) console.log(`  ${k.padEnd(11)} besök/dag ${String(v.besok).padStart(6)} (npc ${String(v.npc).padStart(5)})  kassa/dag ${String(v.kassa).padStart(6)}  trend ${v.trend}${v.aktiv ? '' : '  (stängd/tom)'}`);
    console.log('  trivsel: ' + Object.entries(R.del).map(([a, v]) => `${a} ${v}`).join(', '));
  }
  console.log(`\nG.stad: ${r.bytes} byte, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exitCode = (await S.klar()) ? 1 : 0;
})();
