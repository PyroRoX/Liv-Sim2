// Bygger ett hus med två våningar i Byggläget (rum, väggar, dörrar, fönster, trappa, möbler), sparar och låter figuren gå upp och sova.
const { starta } = require('./spel.js');
(async () => {
  const T = await starta({ vp: { width: 412, height: 870 } }); const p = T.p;
  // tom tomt och gott om pengar
  await p.evaluate(() => { const L = G.lot; for (const a of [L.hw, L.vw]) a.forEach(r => r.fill(0)); L.floor.forEach(r => r.fill(-1)); L.up = []; G.objs = G.objs.filter(o => OBJ[o.t].cat === 'utomhus' && (o.y > 10 || o.x > 13)); G.money = 900000; setViewLv(0); rebuildWorld(); });
  await p.evaluate(() => homeButton()); await p.waitForTimeout(300);
  const log = (...a) => console.log(...a);
  const S = (x, y) => p.evaluate(([x, y]) => { const b = document.querySelector('#bygg canvas.b2').getBoundingClientRect(); const s = withLv(viewLv(), () => blToS(x, y)); return [b.left + s[0], b.top + s[1]]; }, [x, y]);
  const drag = async (a, b) => { await p.mouse.move(...await S(...a)); await p.mouse.down(); await p.mouse.move(...await S(...b), { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(150); };
  const tap = async a => { await p.mouse.click(...await S(...a)); await p.waitForTimeout(150); };
  const fit = () => p.evaluate(() => { blFit(document.querySelector('#bygg canvas.b2')); blDraw(); });
  const tool = async t => { await p.click(`#bygg [data-tab="bygg"]`); await p.click(`#bygg [data-t="${t}"]`); await p.waitForTimeout(100); };
  const st = () => p.evaluate(() => { const l = viewLv(); return withLv(l, () => { let fl = 0, w = [0, 0, 0, 0]; G.lot.floor.forEach(r => r.forEach(v => v >= 0 && fl++)); for (const a of [G.lot.hw, G.lot.vw]) a.forEach(r => r.forEach(v => v && w[v[0]]++)); return `vån ${l + 1}: golv ${fl}, vägg ${w[1]}, dörr ${w[2]}, fönster ${w[3]}`; }); });
  const ytt = async (x0, y0, x1, y1) => { await tool('rum'); await drag([x0 + .3, y0 + .3], [x1 + .7, y1 + .7]); };
  // ---- våning 1: rum 3..10 x 2..8, innervägg x=7
  await ytt(3, 2, 10, 8); await fit(); await ytt(3, 2, 10, 8).catch(() => {});
  log('rum', await st());
  await tool('vagg'); await tap([7, 2]); await tap([7, 9]); if (await p.$('#bl-chain')) await p.click('#bl-chain');
  log('innervägg', await st());
  await tool('dorr'); await drag([5.5, 10.5], [5.5, 9.03]); log('ytterdörr', await p.evaluate(() => JSON.stringify(wallAt('h', 5, 9))));
  await tool('dorr'); await drag([6, 4.5], [7.03, 4.5]); log('innerdörr', await p.evaluate(() => JSON.stringify(wallAt('v', 7, 4))));
  await tool('fonster'); await tap([4.5, 2.02]); await tool('fonster'); await tap([9.5, 2.02]); await tool('fonster'); await tap([11.02, 5.5]); await tool('fonster'); await tap([3.02, 5.5]);
  log('fönster', await st());
  // ---- våning 2
  await p.click('#bl-lv'); await p.waitForTimeout(100); await p.click('#bygg .bl-pop [data-l="1"]'); await p.waitForTimeout(200);
  log('vy-våning', await p.evaluate(() => viewLv()));
  await ytt(3, 2, 10, 8);
  await tool('vagg'); await tap([3, 5]); await tap([11, 5]); if (await p.$('#bl-chain')) await p.click('#bl-chain');
  await tool('dorr'); await drag([5.5, 6.5], [5.5, 5.03]); await tool('dorr'); await drag([9.5, 6.5], [9.5, 5.03]);
  await tool('fonster'); await tap([5.5, 2.02]); await tool('fonster'); await tap([8.5, 2.02]); await tool('fonster'); await tap([6.5, 9.02]);
  log(await st());
  // ---- trappa på våning 1
  await p.click('#bl-lv'); await p.click('#bygg .bl-pop [data-l="0"]'); await p.waitForTimeout(200);
  await tool('trappa'); await tap([9.5, 7]);
  await T.bild('hus-trappa'); log('trappa', await p.evaluate(() => JSON.stringify(G.objs.filter(o => OBJ[o.t].stair).map(o => [o.t, o.x, o.y, o.r, o.lv]))));
  // ---- möbler
  const place = async (cat, re, pt) => {
    await p.click('#bygg [data-tab="mobler"]'); await p.waitForTimeout(100);
    if (await p.evaluate(() => !!BL.sel)) { await tap([15, 10.5]); }
    await p.click(`#bygg [data-bmc="${cat}"]`); await p.waitForTimeout(100);
    const i = await p.evaluate(re => [...document.querySelectorAll('#bygg .bm-items button')].findIndex(b => new RegExp(re, 'i').test(b.title)), re);
    if (i < 0) { log('hittar inte', cat, re); return; }
    await p.click(`#bygg .bm-items button:nth-child(${i + 1})`); await p.waitForTimeout(80);
    const n0 = await p.evaluate(() => G.objs.length); await tap(pt);
    log('  ', cat, re, await p.evaluate(n0 => G.objs.length > n0 ? (o => `${o.t} @${o.x},${o.y} r${o.r} lv${o.lv || 0}`)(G.objs[G.objs.length - 1]) : 'MISSLYCKADES', n0));
  };
  log('möbler vån 1:');
  await place('vardagsrum', 'soffa', [8.5, 3.5]); await place('vardagsrum', 'tv', [9, 7.3]); await place('kok', 'spis', [4, 2.6]); await place('kok', 'kyl', [5.5, 2.6]); await place('kok', 'bord', [5, 6]);
  await p.click('#bl-lv'); await p.click('#bygg .bl-pop [data-l="1"]'); await p.waitForTimeout(200);
  log('möbler vån 2:');
  await place('sovrum', 'säng', [5, 3.5]); await place('sovrum', 'garderob', [9, 2.6]); await place('badrum', 'toalett', [4, 8.3]); await place('badrum', 'dusch', [6, 8.3]);
  if (await p.evaluate(() => !!BL.sel)) { await p.click('#bygg .bl-pop button:last-child'); }
  log('trappor kvar', await p.evaluate(() => G.objs.filter(o => OBJ[o.t].stair).length)); await T.bild('hus-v2');
  await p.click('#bygg [data-v="3d"]'); await p.waitForTimeout(3000); await T.bild('hus-v2-3d');
  await p.click('#bl-lv'); await p.click('#bygg .bl-pop [data-l="0"]'); await p.waitForTimeout(1500); await T.bild('hus-v1-3d');
  await p.click('#bygg [data-v="2d"]'); await p.waitForTimeout(300); await T.bild('hus-v1');
  log('kostnad', await p.evaluate(() => JSON.stringify(blTotal())), 'pengar', await p.evaluate(() => G.money));
  await p.click('#bygg [data-tab="bygg"]'); await p.click('#bl-ok'); await p.waitForTimeout(300);
  log('sparat', await p.evaluate(() => JSON.stringify([blTotal().n, G.money, levelsN()])));
  await p.click('#bl-x'); await p.waitForTimeout(800);
  log('stängd', await p.evaluate(() => [!!document.querySelector('#bygg'), UI.mode, UI.paused]));
  log('sims', await p.evaluate(() => hh().map(s => [s.name, Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, s.lv || 0])));
  await p.evaluate(() => { const s = hh()[0], b = G.objs.find(o => o.t === 'sang90'); s.needs.energi = 10; queue(s, A.use(b, 'sova'), true); });
  for (let i = 0; i < 12; i++) { await p.evaluate(() => { for (let k = 0; k < 60; k++) simStep(.05); }).catch(e => log('step', e.message)); const r = await p.evaluate(() => { const s = hh()[0]; return [s.lv | 0, Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, s.cur && s.cur.k, s.pose]; }); log('figur', JSON.stringify(r)); if (r[0] === 1 && r[4] !== 'stand') break; }
  await p.evaluate(() => setViewLv(1)); await p.waitForTimeout(800); await T.bild('hus-spel2');
  await p.waitForTimeout(500); await T.bild('hus-spel');
  await T.klar();
})();
