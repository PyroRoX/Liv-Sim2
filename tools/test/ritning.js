// Ritningstid per bildruta i stan (median och 90:e percentil i ms), för att se att grafikändringar inte gör spelet långsammare.
// Kör: node tools/test/ritning.js   (jämför med siffrorna i GRAFIKPOLISH.md)
const { chromium } = require('playwright'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(ROOT, 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { const i = document.getElementById('intro'); if (i) i.remove(); localStorage.setItem('livsim2-help', '1'); closeModal(); newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen')] }); closeModal(); G.ev.q = []; QUIET = true; setSpeed(1); });
  await p.waitForTimeout(3000); // låt trafiken komma igång
  const fall = [['stad sommar dag', 5, 15, 13, 'sol'], ['stad vinter natt snö', 0, 15, 22, 'sno'], ['hemmet dag', 5, 15, 13, 'sol']];
  for (const [nm, m, d, h, w] of fall) {
    const r = await p.evaluate(([nm, m, d, h, w]) => {
      G.t = calDay(1 + (m < 5 ? 1 : 0), m, d) * 1440 + h * 60; G.weather = w;
      R.dprMul = 1; resize(); R.camT = null; if (nm.startsWith('stad')) { const [px, py] = iso(9, 24); R.cam.x = px; R.cam.y = py; R.cam.z = .55; } else centerCam();
      for (let i = 0; i < 40; i++) render(.016);
      // getImageData på en pixel tvingar canvasen att rita klart, annars hamnar kostnaden på en slumpvis senare bildruta
      const t = []; for (let i = 0; i < 80; i++) { const t0 = performance.now(); render(.016); R.c.getImageData(0, 0, 1, 1); t.push(performance.now() - t0); }
      t.sort((a, b) => a - b); return [t[40], t[72]];
    }, [nm, m, d, h, w]);
    console.log(`${nm}: median ${r[0].toFixed(2)} ms, p90 ${r[1].toFixed(2)} ms`);
  }
  console.log(errs.length ? 'FEL: ' + errs.slice(0, 3).join('\n') : 'Inga fel');
  await b.close(); process.exitCode = errs.length ? 1 : 0;
})();
