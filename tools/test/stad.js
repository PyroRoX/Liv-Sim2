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
      const d0 = dayOf();
      for (let h = 0; h < 24; h++) { G.t = d0 * 1440 + h * 60; try { nlTick(); } catch (e) { console.error('nlTick', e.message); } }
      G.t = (d0 + 1) * 1440;
      try { newDay(); } catch (e) { console.error('newDay', e.message); }
      try { nlDecay(); } catch (e) { } for (const f of ['nlChainDay', 'nlWorldDay', 'nlMemFade']) try { if (typeof window[f] === 'function') window[f](); } catch (e) { console.error(f, e.message); }
      G.ev.q = []; if (typeof closeModal === 'function') closeModal();
      if ((d + 1) % 20 === 0) snap.push([d + 1, spRapport(7)]);
    }
    const mal = typeof malStat === 'function' ? { stat: malStat(), nu: nlAgents().filter(n => n.mal).map(n => `${n.name}: ${malRad(n)}`), logg: nl().log.filter(e => e.k === 'mal').slice(0, 12).map(e => e.txt), butiker: shops().map(u => [u.type, u.phase, u.agare || '']) } : null;
    const mot = typeof smRapport === 'function' ? { ...smRapport(), fri: freeSlots().length, ok: smByggOk(), hh: households().length, lb: city().lastBuild, d: dayOf() } : null; let yard = 0; try { BLD.list = null; yard = (bldAll().find(B => B.id === 'stadsmotor') || { yard: [] }).yard.length; } catch (e) { }
    const kap = typeof krS === 'function' ? krS().kap.slice(0, 3).map(K => `${MONTHS[K.m]} år ${K.y} (${K.ev.length} händelser): ${K.txt}`) : [];
    return { kap, mot, yard, snap, h: stad().h.slice(-1)[0], bytes: JSON.stringify(G.stad).length, mal };
  }, dagar);
  for (const [d, R] of r.snap) {
    console.log(`\n== dag ${d}  (bef ${R.bef && R.bef.bef}, arbetslösa ${R.bef && R.bef.arb}, ekonomi ${R.bef && R.bef.eko})`);
    for (const [k, v] of Object.entries(R.plats)) console.log(`  ${k.padEnd(11)} besök/dag ${String(v.besok).padStart(6)} (npc ${String(v.npc).padStart(5)})  kassa/dag ${String(v.kassa).padStart(6)}  trend ${v.trend}${v.aktiv ? '' : '  (stängd/tom)'}`);
    console.log('  trivsel: ' + Object.entries(R.del).map(([a, v]) => `${a} ${v}`).join(', '));
  }
  if (r.mal) { console.log('\n== mål: klara', JSON.stringify(r.mal.stat.klar), ' misslyckade', JSON.stringify(r.mal.stat.miss)); console.log('  pågår:\n   ' + r.mal.nu.join('\n   ')); console.log('  senaste:\n   ' + r.mal.logg.join('\n   ')); console.log('  butiker:', JSON.stringify(r.mal.butiker)); }
  if (r.mot) { console.log('\n== stadsmotorn: skick', JSON.stringify(r.mot.skick), ' bef', r.mot.bef, ' bygge', r.mot.bygge, ' gatusaker', r.yard, ' fria tomter', r.mot.fri, ' byggOk', r.mot.ok, ' hushåll', r.mot.hh, ' lastBuild', r.mot.lb, ' dag', r.mot.d); console.log('  krönika:\n   ' + r.mot.kr.join('\n   ')); console.log('  butiker:', r.mot.butiker.join(', ')); }
  if (r.kap && r.kap.length) console.log('\n== stadskrönikan (senaste kapitlen):\n   ' + r.kap.join('\n\n   '));
  console.log(`\nG.stad: ${r.bytes} byte, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exitCode = (await S.klar()) ? 1 : 0;
})();
