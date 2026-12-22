// Gemensamt för testerna: startar spelet i Chromium (Playwright) med en ny familj och samlar fel.
// Bilder sparas i tools/test/ut (ignoreras av git).
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), UT = path.join(__dirname, 'ut');
async function starta(o = {}) {
  fs.mkdirSync(UT, { recursive: true });
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: o.vp || { width: 900, height: 600 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('sw.js')) errs.push(m.text()); if (o.log && o.log.test(m.text())) (o.logs = o.logs || []).push(m.text()); });
  await p.goto('file://' + path.join(o.root || ROOT, 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { const i = document.getElementById('intro'); if (i) i.remove(); if (typeof tyst === 'function') { tyst.on = true; tyst.n = {}; } });   // testläge: tysta fel räknas
  await p.evaluate(() => { localStorage.setItem('livsim2-help', '1'); closeModal(); newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen')] }); closeModal(); G.ev.q = []; QUIET = true; G.weather = 'sol'; setSpeed(1); });
  await p.waitForTimeout(800);
  const klar = async () => {
    // fel som spelet fångar tyst (catch utan åtgärd) visas som en varning, men fäller inte testet
    const ty = await p.evaluate(() => typeof tyst === 'function' && tyst.n ? Object.entries(tyst.n) : []).catch(() => []);
    if (ty.length) console.log('Tysta fel (' + ty.length + ' sorter):\n  ' + ty.slice(0, 6).map(([k, n]) => n + '× ' + k.slice(0, 220)).join('\n  '));
    console.log(errs.length ? 'FEL: ' + errs.slice(0, 5).join('\n') : 'Inga fel'); await b.close(); return errs.length;
  };
  return { b, p, errs, klar, UT, bild: (nm, clip) => p.screenshot({ path: path.join(UT, nm + '.png'), ...(clip ? { clip } : {}) }) };
}
// sätter klockan (timme) samma dag
const klocka = (p, h) => p.evaluate(h => { G.t = Math.floor(G.t / 1440) * 1440 + h * 60; }, h);
module.exports = { starta, klocka, ROOT, UT };
