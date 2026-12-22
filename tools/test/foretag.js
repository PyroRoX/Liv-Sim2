// Spelar igenom hela företagskedjan: vänta på en ledig lokal (och notisen), öppna telefonen → Jobb → Eget företag,
// starta en butik, anställ en granne, svara ja på lönekrav och kör ett halvår. Skriver ut lönsamhet, återbetalningstid
// och vad som hände. Bilder: tools/test/ut/ftg_*.png
// Kör: node tools/test/foretag.js [dagar] [--utan-anst] [--nej]   (standard 180 dagar, anställd, ja till lönekrav)
const { starta } = require('./spel');
(async () => {
  const dagar = +process.argv.find(a => /^\d+$/.test(a)) || 180, utan = process.argv.includes('--utan-anst'), nej = process.argv.includes('--nej');
  const S = await starta({ vp: { width: 420, height: 800 } }), p = S.p;
  // en dag i spelet utan grafik
  await p.evaluate(() => { G.speed = 0; QUIET = true; window._not = []; const _n = notify; notify = t => { window._not.push(dayOf() + ': ' + t); try { _n(t); } catch (e) { } };
    window._dag = () => { const d0 = dayOf(); for (let h = 0; h < 24; h++) { G.t = d0 * 1440 + h * 60; try { nlTick(); } catch (e) { } } G.t = (d0 + 1) * 1440; newDay(); try { nlDecay(); nlChainDay(); nlWorldDay(); nlMemFade(); } catch (e) { } G.ev.q = []; closeModal(); }; });
  // 1. vänta på en ledig lokal
  const v = await p.evaluate(() => { G.money = Math.max(G.money, FTG.start + 5000); for (let d = 0; d < 200; d++) { if (shops().some(u => u.phase === 'ledig')) return { dag: d, notis: window._not.find(t => t.includes('står ledig')) || null }; window._dag(); } return { dag: null }; });
  console.log(`1. ledig lokal efter ${v.dag} dagar. Notis: ${v.notis ? 'ja' : 'NEJ'}`);
  if (v.dag == null) { await S.klar(); return; }
  // 2. telefonen → Jobb → Eget företag (som en spelare)
  await p.evaluate(() => { G.t = Math.floor(G.t / 1440) * 1440 + 12 * 60; telOpen('jobb'); });
  await p.waitForTimeout(500);
  const rad = await p.evaluate(() => { const b = document.getElementById('ph-ftg'); return b ? b.textContent : null; });
  console.log(`2. raden i Jobb-appen: ${rad || 'SAKNAS'}`);
  await S.bild('ftg_tel');
  await p.click('#ph-ftg'); await p.waitForTimeout(400); await S.bild('ftg_start');
  // 3. välj den bransch som lockar flest kunder just nu och öppna
  const typ = await p.evaluate(() => { const L = [...document.querySelectorAll('#mbox [data-typ]')].map(b => b.dataset.typ); const ses = seasonOf()[0]; L.sort((a, b) => SP_BUTIK[b][0] * SP_BUTIK[b][1] * ((SP_SES[b] || {})[ses] || 1) - SP_BUTIK[a][0] * SP_BUTIK[a][1] * ((SP_SES[a] || {})[ses] || 1)); return L[0]; });
  await p.click(`#mbox [data-typ="${typ}"]`); await p.waitForTimeout(200); await p.click('#ftg-oppna'); await p.waitForTimeout(300);
  console.log(`3. öppnade ${typ}: ${await p.evaluate(() => !!ftgMin())}, pengar kvar ${await p.evaluate(() => Math.round(G.money))} kr`);
  // 4. anställ
  if (!utan) { await p.click('#anst-ny'); await p.waitForTimeout(300); await S.bild('ftg_anst'); const n = await p.$$eval('#mbox [data-anst]', L => L.length); if (n) { await p.click('#mbox [data-anst]'); await p.waitForTimeout(300); } console.log(`4. sökande ${n}, anställd: ${await p.evaluate(() => { const u = ftgMin()[0], x = u.anst != null && npcById(u.anst); return x ? x.name + ' (' + x.stage + ')' : 'ingen'; })}`); }
  await S.bild('ftg_ruta');
  // 5. kör ett halvår och svara på lönekrav
  const r = await p.evaluate(({ dagar, nej }) => {
    const M = ftgMin(), u = M[0], ut = { veckor: [], sjuk: 0, hoj: 0, anstSlut: [], ateranst: 0, aterbetald: null, lon: [] };
    const start = u.kost || FTG.start, m0 = G.money;
    for (let d = 0; d < dagar; d++) {
      if (!ftgMin()) { ut.slut = `butiken stängd dag ${d}`; break; }
      if (u.hoj) { ut.hoj++; anstHojSvar(u, !nej); }
      const hade = u.anst; window._dag();
      if (anstSjuk(u)) ut.sjuk++;
      if (hade != null && u.anst == null) { ut.anstSlut.push(d); const m = anstSoker()[0]; if (m && !window._utan) { anstAnstall(m); ut.ateranst++; } }
      if (ut.aterbetald == null && (u.tot || 0) >= start) ut.aterbetald = d;
      if ((d + 1) % 30 === 0) ut.veckor.push(`dag ${d + 1}: ${Math.round((u.res || []).slice(-30).reduce((a, b) => a + b, 0) / 30)} kr/dag (${seasonOf()[0]})`);
    }
    const k = 'butik' + (M[1] + 1), P = stad().p[k]; ut.diag = { rykte: Math.round(spar().rep), besok: +spBesok(k, 28).toFixed(1), grannar: +spNamnBesok(k, 28).toFixed(1), in: Math.round(spMean(P.in.slice(-28))), ut: Math.round(spMean(P.ut.slice(-28))), anstF: u.anst != null && npcById(u.anst) ? +anstF(npcById(u.anst)).toFixed(2) : 0 };
    ut.tot = u.tot; ut.lon = anstLon(u); ut.pengar = Math.round(G.money - m0); ut.typ = u.type; ut.start = start;
    ut.notiser = window._not.slice(-6);
    return ut;
  }, { dagar, nej });
  console.log(`5. ${dagar} dagar med ${r.typ}: totalt ${r.tot} kr (startkostnad ${r.start}), återbetald ${r.aterbetald != null ? 'dag ' + r.aterbetald : 'inte än'}`);
  console.log('   per månad: ' + r.veckor.join(' · '));
  console.log(`   sjukdagar ${r.sjuk}, lönekrav ${r.hoj}, lön nu ${r.lon} kr, anställda som slutat ${r.anstSlut.length}${r.slut ? ', ' + r.slut : ''}`);
  console.log('   ' + JSON.stringify(r.diag));
  console.log('   senaste notiser:\n     ' + r.notiser.join('\n     '));
  await p.evaluate(() => { if (ftgMin()) ftgModal(); }); await p.waitForTimeout(300); await S.bild('ftg_slut');
  process.exitCode = (await S.klar()) ? 1 : 0;
})();
