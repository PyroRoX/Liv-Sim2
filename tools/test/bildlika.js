// Bilderna ska se likadana ut: ritar spelvärlden pixel för pixel i fasta lägen (samma frö, samma tid, spelslingan stoppad).
// Kör:  node tools/test/bildlika.js spara <namn>     sparar bilderna i tools/test/ut/bildlika-<namn>/
//       node tools/test/bildlika.js jamfor <namn>    jämför med de sparade (antal pixlar som skiljer, och en bild av skillnaden)
//       node tools/test/bildlika.js cache            ritcachen (ritcache.js) på och av i samma läge, över 40 bilder per scen
// Före/efter en ändring: git stash push js/ && node tools/test/bildlika.js spara fore && git stash pop && node tools/test/bildlika.js jamfor fore
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), UT = path.join(__dirname, 'ut');
const [lage, namn] = [process.argv[2] || 'cache', process.argv[3] || 'fore'];
const FRO = `(() => { let a = 1234567; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;

// [namn, månad, dag, timme, väder, kamera (hem | stan | [x, y, zoom]), läge]
const SCENER = [
  ['hem dag', 6, 15, 13, 'sol', 'hem', 'live'],
  ['hem kväll', 6, 15, 22.5, 'sol', 'hem', 'live'],
  ['stan dag', 6, 15, 13, 'sol', 'stan', 'live'],
  ['stan natt regn', 10, 10, 23, 'regn', 'stan', 'live'],
  ['vinter snö', 1, 15, 13, 'sno', [20, 18, .7], 'live'],
  ['torget', 6, 16, 11, 'sol', [9, 30, .9], 'live'],
  ['utzoomat', 6, 16, 15, 'moln', [18, 24, .35], 'live'],
  ['inredning', 6, 15, 13, 'sol', 'hem', 'buy'],
  ['bygg 2d', 6, 15, 13, 'sol', 'hem', 'build'],
];

async function starta(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(FRO);
  await ctx.addInitScript(() => { try { localStorage.setItem('livsim2-help', '1'); } catch (e) { } window.requestAnimationFrame = () => 0; });   // ingen spelslinga alls: bara testet ritar
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('sw.js')) errs.push(m.text()); });
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.waitForFunction(() => typeof G !== 'undefined' && typeof frame === 'function', null, { timeout: 30000, polling: 100 });
  await p.waitForTimeout(800);   // bilderna (bilarna) hinner laddas
  await p.evaluate(() => {
    const i = document.getElementById('intro'); if (i) i.remove(); closeModal();
    newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen'), newSimDraft('k', 'vuxen'), newSimDraft('k', 'barn')] }); closeModal();
    G.ev.q = []; QUIET = true; G.set.notify = false; R.dprMul = 1; resize();
    performance.now = () => 1e6;   // pratbubblorna räknar verklig tid: lås klockan
    for (let i = 0; i < 600; i++) simStep(1);   // tio speltimmar: figurerna rör sig och sitter
    G.ev.q = []; closeModal();
  });
  return { ctx, p, errs };
}
const stall = (p, S) => p.evaluate(([nm, m, d, h, w, kam, mode]) => {
  try { closeModal(); hideMenu(); if (typeof TEL !== 'undefined' && TEL.open) telClose(); } catch (e) { }
  if (UI.mode !== mode) setMode(mode);
  const y = 1 + (m < 6 ? 1 : 0); G.t = calDay(y, m - 1, d) * 1440 + h * 60; G.weather = w; G.lastDay = dayOf();
  if (kam === 'hem') { if (typeof camHome === 'function') camHome(); R.cam.z = 1; }
  else { const [x, y2, z] = kam === 'stan' ? [9, 24, .55] : kam; const [px, py] = iso(x, y2); R.cam.x = px; R.cam.y = py; R.cam.z = z; }
  R.camT = null; R.follow = null; R.time = 100; render(0); render(0); for (let i = 0; i < 400 && (!cityC.prims || i < 30); i++) render(0);   // staden och marken byggs i bitar (city.js)
}, S);
// ritar en bild med fast tid och ger pixlarna
const bild = (p, t) => p.evaluate(t => { R.time = t; render(1 / 60); return R.cv.toDataURL('image/png'); }, t);
const pix = (p, t) => p.evaluate(t => { R.time = t; render(1 / 60); const d = R.c.getImageData(0, 0, R.cv.width, R.cv.height).data; return Array.from(d); }, t);

(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const { ctx, p, errs } = await starta(b);
  let fel = 0;
  if (lage === 'spara' || lage === 'jamfor') {
    const dir = path.join(UT, 'bildlika-' + namn); fs.mkdirSync(dir, { recursive: true });
    for (const S of SCENER) {
      await stall(p, S);
      const url = await bild(p, 100), f = path.join(dir, S[0].replace(/\s+/g, '-') + '.png'), buf = Buffer.from(url.split(',')[1], 'base64');
      if (lage === 'spara') { fs.writeFileSync(f, buf); console.log('sparad', S[0]); continue; }
      if (!fs.existsSync(f)) { console.log('saknas', f); fel++; continue; }
      const r = await p.evaluate(async ([a, c]) => {
        const ld = u => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = u; });
        const [A, C] = await Promise.all([ld(a), ld(c)]), w = A.width, h = A.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
        g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); g.drawImage(C, 0, 0); const dc = g.getImageData(0, 0, w, h);
        // små skillnader (högst 12 per färg) i kantutjämningen kommer av att den sparade bilden (ritcache.js) rastreras på en egen canvas, och syns inte
        let n = 0, sm = 0, mx = 0; for (let i = 0; i < da.length; i += 4) { const d = Math.max(Math.abs(da[i] - dc.data[i]), Math.abs(da[i + 1] - dc.data[i + 1]), Math.abs(da[i + 2] - dc.data[i + 2])); if (d > 0) mx = Math.max(mx, d); if (d > 12) { n++; dc.data[i] = 255; dc.data[i + 1] = 0; dc.data[i + 2] = 255; dc.data[i + 3] = 255; } else if (d) sm++; }
        g.putImageData(dc, 0, 0); return { n, sm, mx, diff: n ? cv.toDataURL('image/png') : null };
      }, ['data:image/png;base64,' + fs.readFileSync(f).toString('base64'), url]);
      console.log(`${r.n ? 'SKILLNAD' : 'lika    '}  ${S[0].padEnd(16)} ${r.n} pixlar${r.sm ? `, ${r.sm} med liten skillnad` : ''}${r.mx ? ` (största ${r.mx})` : ''}`);
      if (r.n) { fel++; fs.writeFileSync(path.join(UT, `bildlika-diff-${S[0].replace(/\s+/g, '-')}.png`), Buffer.from(r.diff.split(',')[1], 'base64')); }
    }
  } else if (lage === 'cache') {
    // samma läge ritat med och utan ritcachen; figurerna och trafiken rör sig mellan bilderna
    for (const S of SCENER) {
      await stall(p, S);
      const r = await p.evaluate(() => {
        if (typeof RC === 'undefined') return { saknas: 1 };
        let varst = 0, bilder = 0, cacheBilder = 0; const ut = [];
        for (let i = 0; i < 40; i++) {
          if (i % 10 === 5) simStep(1);   // en spelminut: figurerna går vidare, ny nyckel
          // samma tidpunkt två gånger: först med cache, sedan utan (andra gången har ingen tid gått, så inget hinner flytta sig)
          const t = 100 + i / 30;
          RC.on = true; R.time = t; render(0); const C = R.c.getImageData(0, 0, R.cv.width, R.cv.height).data; if (RC.used) cacheBilder++;
          RC.on = false; R.time = t; render(0); const A = R.c.getImageData(0, 0, R.cv.width, R.cv.height).data; RC.on = true;
          // små skillnader (högst 12 per färg) i kantutjämningen kommer av att bilderna rastreras olika i testet och syns inte
          const TOL = 12, olik = k => Math.abs(A[k] - C[k]) > TOL || Math.abs(A[k + 1] - C[k + 1]) > TOL || Math.abs(A[k + 2] - C[k + 2]) > TOL;
          let n = 0; for (let k = 0; k < A.length; k += 4) if (olik(k)) n++;
          if (n && !window.__diffUrl) { const cv = document.createElement('canvas'); cv.width = R.cv.width; cv.height = R.cv.height; const g = cv.getContext('2d'), D = new ImageData(new Uint8ClampedArray(C), cv.width, cv.height); for (let k = 0; k < A.length; k += 4) if (olik(k)) { D.data[k] = 255; D.data[k + 1] = 0; D.data[k + 2] = 255; } g.putImageData(D, 0, 0); window.__diffUrl = cv.toDataURL('image/png'); }
          if (n) ut.push(i + ':' + n); varst = Math.max(varst, n); bilder++;
        }
        return { varst, bilder, cacheBilder, ut: ut.slice(0, 8).join(' ') };
      });
      if (r.saknas) { console.log('ritcache.js saknas'); fel++; break; }
      const du = await p.evaluate(() => { const u = window.__diffUrl; window.__diffUrl = null; return u; });
      if (du) fs.writeFileSync(path.join(UT, `bildlika-cache-${S[0].replace(/\s+/g, '-')}.png`), Buffer.from(du.split(',')[1], 'base64'));
      console.log(`${r.varst ? 'SKILLNAD' : 'lika    '}  ${S[0].padEnd(16)} ${r.bilder} bilder, ${r.cacheBilder} med cache${r.varst ? `, flest olika pixlar ${r.varst} (bild:pixlar ${r.ut})` : ''}`);
      if (r.varst) fel++;
    }
  }
  if (errs.length) { console.log('FEL i konsolen:', [...new Set(errs)].slice(0, 5).join('\n  ')); fel++; }
  await ctx.close(); await b.close();
  console.log(fel ? `\n${fel} fel` : '\nInga skillnader');
  process.exitCode = fel ? 1 : 0;
})();
