// Letar ryck: vilka bildrutor tar mycket längre tid än vanligt, och vilken funktion är det?
// node tools/test/hack.js [handelse|spel|pan|alla] [broms] [rot]   (mobil 390×844, processorn bromsad 4× som standard; rot = annan kopia av spelet)
const { chromium } = require('playwright'), path = require('path'); const [, , DEL = 'alla', BR = '4', ROT = path.join(__dirname, '..', '..')] = process.argv;
const FN = ['bldAll', 'worldFix', 'homePrims', 'placePrims', 'emptyLots', 'buildGrid', 'groundCache', 'groundChunk', 'cityVisible', 'movers', 'drawGround', 'sortPrims', 'simStep', 'minuteTick', 'newDay', 'hud', 'simsBar', 'panel', 'rebuildWorld', 'save', 'evPump', 'tickCars', 'resize', 'mfCached', 'figGataBild', 'wallPrims', 'drawRugs', 'drawFx', 'cityFresh', 'stadBit', 'vZones', 'vSandboxPrims'];
async function oppna(b) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log('FEL', e.message)); const cdp = await p.context().newCDPSession(p);
  await p.addInitScript(() => { let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await p.goto('file://' + path.join(ROT, 'index.html')); await p.waitForTimeout(500);
  await p.evaluate(FN => {
    const i = document.getElementById('intro'); if (i) i.remove(); localStorage.setItem('livsim2-help', '1'); closeModal(); newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen'), newSimDraft('k', 'vuxen')] }); closeModal(); G.ev.q = []; G.weather = 'sol'; G.set.evAuto = 'alltid'; G.money = 90000;
    const H = window.__H = { cur: null, fr: [] }; for (const f of FN) { const o = window[f]; if (typeof o !== 'function') continue; window[f] = function () { const t = performance.now(); try { return o.apply(this, arguments); } finally { if (H.cur) H.cur[f] = (H.cur[f] || 0) + performance.now() - t; } }; }
    const fb = frameBody; frameBody = function (n) { H.cur = {}; const t = performance.now(); try { return fb.apply(this, arguments); } finally { H.cur.tot = performance.now() - t; H.cur.rate = gameRate(); H.fr.push(H.cur); H.cur = null; } };
    window.stan = (x = 9, y = 24, z = .7) => { const [px, py] = iso(x, y); R.camT = null; R.follow = null; R.cam.x = px; R.cam.y = py; R.cam.z = z; clampCam(); }; G.t = Math.floor(G.t / 1440) * 1440 + 13 * 60;
  }, FN);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +BR }); return p;
}
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1] || 0;
const topp = f => Object.entries(f).filter(([k, v]) => !['tot', 'rate'].includes(k) && v > 5).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ');
async function matt(p, namn, gor, ms = 1800) {
  await p.evaluate(() => { __H.fr = []; }); await p.waitForTimeout(700); const bas = med((await p.evaluate(() => __H.fr)).map(f => f.tot));
  await p.evaluate(() => { __H.fr = []; }); await gor(); await p.waitForTimeout(ms); const F = await p.evaluate(() => __H.fr), L = [...F].sort((a, b) => b.tot - a.tot);
  console.log(`${namn}: vanlig bild ${bas.toFixed(0)} ms, längsta ${L.slice(0, 4).map(f => f.tot.toFixed(0)).join('/')} ms`); for (const f of L.slice(0, 3)) if (f.tot > bas * 1.4) console.log(`    ${f.tot.toFixed(0)} ms: ${topp(f)}`);
}
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const A = async () => { const p = await oppna(b); await p.waitForTimeout(1500);
    await matt(p, 'hem → stan första gången', () => p.evaluate(() => stan())); await p.waitForTimeout(1500);
    await matt(p, 'annons eller nytt hus (allt byggs om)', () => p.evaluate(() => { BLD.list = null; cityC.prims = null; }), 2500);
    await matt(p, 'bara ritdelarna', () => p.evaluate(() => { cityC.prims = null; }), 2500);
    await matt(p, 'tomterna ändras (stadDirty)', () => p.evaluate(() => { stadDirty(); }), 2500);
    await matt(p, 'panorera', () => p.evaluate(async () => { for (let i = 0; i < 24; i++) { R.cam.x += 60; R.cam.y += 25; clampCam(); await new Promise(r => requestAnimationFrame(r)); } }), 300);
    await matt(p, 'zooma ut och in', () => p.evaluate(async () => { for (const z of [.6, .5, .42, .36, .42, .5, .6, .8, 1, 1.2]) { R.cam.z = z; for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r)); } }), 300);
    if (process.env.BILD) { await p.evaluate(() => { stan(9, 24, .8); }); await p.waitForTimeout(2500); await p.evaluate(() => { let i = 0; const t = setInterval(() => { R.cam.z *= .985; if (++i > 60) clearInterval(t); }, 30); }); await p.waitForTimeout(900); await p.screenshot({ path: process.env.BILD }); }
    await matt(p, 'årstiden byts', () => p.evaluate(() => { stan(); G.t += 92 * 1440; }), 3000); await p.close(); };
  const S = async () => { const p = await oppna(b); await p.evaluate(() => { stan(); setSpeed(3); QUIET = false; __H.fr = []; });
    await p.evaluate(() => { window.__c = {}; const L = v => { const s = (new Error().stack || '').split('\n').slice(3, 6).map(x => x.trim().split(' ')[1]).join('<'); __c[v + ' ' + s] = (__c[v + ' ' + s] || 0) + 1; }; let l = BLD.list; Object.defineProperty(BLD, 'list', { get: () => l, set(v) { if (!v && l) L('BLD.list'); l = v; } }); });
    for (let i = 0; i < 20; i++) { await p.waitForTimeout(1500); await p.evaluate(() => { closeModal(); if (!G.speed) setSpeed(3); }); } const [F, c, d] = await p.evaluate(() => [__H.fr, __c, dayOf()]), m = med(F.map(f => f.tot)), L = F.filter(f => f.tot > m * 1.7).sort((a, b) => b.tot - a.tot);
    console.log(`spelet på fart 3 i stan, 30 s (dag ${d}): ${F.length} bilder, vanlig ${m.toFixed(0)} ms, ryck (> 1,7×) ${L.length}`); for (const f of L.slice(0, 14)) console.log(`    ${f.tot.toFixed(0)} ms: ${topp(f)}`); console.log('  staden byggs om av:', JSON.stringify(c)); await p.close(); };
  // panorera över staden i 6 s: första gången (allt ska ritas) och en gång till
  const P = async () => { const p = await oppna(b); await p.waitForTimeout(1500);
    for (const v of ['kall', 'varm']) { await p.evaluate(() => stan(9, 24, .8)); await p.waitForTimeout(3000);
      const F = await p.evaluate(() => new Promise(r => { __H.fr = []; const s = performance.now(), x = R.cam.x, y = R.cam.y, t = setInterval(() => { const k = (performance.now() - s) / 1000; R.cam.x = x + k * 420; R.cam.y = y + Math.min(k, 6 - k) * 200; clampCam(); if (k > 6) { clearInterval(t); r(__H.fr); } }, 8); })), L = F.sort((a, c) => c.tot - a.tot);
      console.log(`panorera 6 s, ${v}: ${F.length} bilder, median ${med(F.map(f => f.tot)).toFixed(0)} ms, 95 % under ${L[Math.floor(L.length * .05)].tot.toFixed(0)} ms, längsta ${L.slice(0, 4).map(f => f.tot.toFixed(0)).join('/')} ms`); for (const f of L.slice(0, 2)) console.log(`    ${f.tot.toFixed(0)} ms: ${topp(f)}`); } await p.close(); };
  if (DEL === 'handelse' || DEL === 'alla') await A(); if (DEL === 'pan' || DEL === 'alla') await P(); if (DEL === 'spel' || DEL === 'alla') await S(); await b.close();
})();
