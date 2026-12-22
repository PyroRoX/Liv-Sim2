// Skärmdumpar i samlade rutnät för grafikgenomgång, före/efter-jämförelser och klippta texter.
// Kör: node tools/test/galleri.js <hem|stad|tel|ui|bygg|alla> [mobil|liggande|dator] [namn]
// Bilden hamnar i tools/test/ut/galleri-<set>-<storlek>[-namn].png. Rapporterar också text som klipps eller hamnar utanför skärmen.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), UT = path.join(__dirname, 'ut');
const VP = { mobil: { width: 390, height: 844 }, liggande: { width: 844, height: 390 }, dator: { width: 1280, height: 800 } };
const set = process.argv[2] || 'hem', vpn = process.argv[3] || 'mobil', tag = process.argv[4] ? '-' + process.argv[4] : '';

// tid och väder: [månad 1–12, dag, timme, väder], alltid första året efter dag 0
const TID = { 'sommar dag': [6, 15, 13, 'sol'], 'sommar 23': [6, 15, 23, 'sol'], 'vinter dag snö': [1, 15, 13, 'sno'], 'vinter 23': [1, 15, 23, 'moln'], 'höst regn': [10, 10, 15, 'regn'], 'vinter 18': [12, 10, 18, 'sno'] };
const tid = (p, k) => p.evaluate(([m, d, h, w]) => { const y = 1 + (m < 6 ? 1 : 0); G.t = calDay(y, m - 1, d) * 1440 + h * 60; G.weather = w; G.lastDay = dayOf(); }, TID[k]);
const stadKam = p => p.evaluate(() => { const [px, py] = iso(9, 24); R.camT = { x: px, y: py }; R.cam.x = px; R.cam.y = py; R.cam.z = .55; });
const hemKam = p => p.evaluate(() => { if (typeof camHome === 'function') camHome(); });
const stang = p => p.evaluate(() => { try { closeModal(); hideMenu(); if (typeof TEL !== 'undefined' && TEL.open) telClose(); if (UI.mode !== 'live') setMode('live'); GFX.fp = false; fpSync(); } catch (e) { } });

const SETS = {
  hem: Object.keys(TID).map(k => [k, async p => { await stang(p); await tid(p, k); await hemKam(p); }]),
  stad: Object.keys(TID).map(k => [k, async p => { await stang(p); await tid(p, k); await stadKam(p); }]),
  tel: [['hemskärm', p => p.evaluate(() => telOpen())], ...['samtal', 'sms', 'karta', 'jobb', 'bank', 'butik', 'mat', 'kalender', 'nyheter', 'service', 'husdjur', 'installningar'].map(a => [a, p => p.evaluate(a => { closeModal(); if (TEL.open) telClose(); telOpen(a); }, a)])],
  ui: [
    ['start', async p => { await stang(p); await tid(p, 'sommar dag'); }],
    ['meny tryck', async p => { const v = p.viewportSize(); await p.mouse.click(v.width / 2, v.height / 2); }],
    ['staden', p => p.evaluate(() => { hideMenu(); cityModal(); })],
    ['inredning', p => p.evaluate(() => { closeModal(); setMode('buy'); })],
    ['förstaperson', async p => { await stang(p); await p.evaluate(() => { GFX.fp = true; fpSync(); }); await p.waitForTimeout(1500); }],
    ['plats inne', async p => { await stang(p); await p.evaluate(() => venueOpen(Object.keys(PLACES)[0])); }],
  ],
  fp: [0, 1, 2, 3].map(i => ['förstaperson ' + i, async p => { await stang(p); await p.evaluate(i => { const s = G.sims[i % G.sims.length]; selectSim(s.id); const [x, y] = [[2.5, 2.5], [6.5, 4.5], [10.5, 3.5], [4.5, 7.5]][i]; s.x = x; s.y = y; s.dir = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; s.q = []; s.cur = null; GFX.fp = true; FPV.yaw = null; fpSync(); }, i); await p.waitForTimeout(2500); }]).concat(['vinter 23', 'sommar 23', 'höst regn'].map(k => [k, async p => { await tid(p, k); await p.waitForTimeout(1500); }])),
  bygg: [
    ['bygg 2d', async p => { await stang(p); await p.evaluate(() => setMode('build')); }],
    ['bygg 3d', async p => { await p.evaluate(() => { const b = document.querySelector('#bygg [data-v="3d"]'); if (b) b.click(); }); await p.waitForTimeout(2500); }],
    ['möbler 3d', p => p.evaluate(() => document.querySelector('#bygg [data-tab="mobler"]').click())],
    ['ytor 3d', p => p.evaluate(() => document.querySelector('#bygg [data-tab="ytor"]').click())],
    ['ytor 2d', p => p.evaluate(() => document.querySelector('#bygg [data-v="2d"]').click())],
    ['mått 2d', p => p.evaluate(() => document.querySelector('#bygg [data-tab="matt"]').click())],
    ['dörr 2d', p => p.evaluate(() => { document.querySelector('#bygg [data-tab="bygg"]').click(); document.querySelector('#bygg [data-t="dorr"]')?.click(); })],
    ['gå runt', async p => { await p.evaluate(() => document.querySelector('#bygg [data-v="fp"]').click()); await p.waitForTimeout(2500); }],
  ],
};
SETS.alla = [...SETS.hem, ...SETS.stad, ...SETS.ui, ...SETS.bygg, ...SETS.tel];

// text som klipps (ellips/overflow) eller ligger utanför skärmen
const klipp = p => p.evaluate(() => {
  const ut = [], W = innerWidth, H = innerHeight;
  const scrollar = e => { for (let a = e.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a); if (/auto|scroll/.test(o.overflowX + o.overflowY) && (a.scrollWidth > a.clientWidth + 1 || a.scrollHeight > a.clientHeight + 1)) return true; } return false; };
  for (const e of document.querySelectorAll('body *')) {
    if (!e.offsetParent || e.closest('[hidden]') || !e.childNodes.length) continue;
    const egenText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!egenText && !e.matches('button')) continue;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const t = (e.textContent || '').trim().slice(0, 30);
    if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(cs.overflow + cs.overflowX) && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll') ut.push('klipps: ' + t);
    else if (scrollar(e)) continue; // ligger i en rad som går att svepa
    else if (r.right > W + 1 || r.left < -1 || r.bottom > H + 1 && !e.closest('[style*="overflow"],.tel-list,#mbox')) ut.push('utanför: ' + t);
    if (parseFloat(cs.fontSize) < 11 && egenText) ut.push(`liten text ${cs.fontSize}: ${t}`);
  }
  return [...new Set(ut)];
});

(async () => {
  fs.mkdirSync(UT, { recursive: true });
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: VP[vpn], deviceScaleFactor: 1, isMobile: vpn !== 'dator', hasTouch: vpn !== 'dator' });
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('sw.js')) errs.push(m.text()); });
  await p.goto('file://' + path.join(ROOT, 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { const i = document.getElementById('intro'); if (i) i.remove(); });
  await p.evaluate(() => { localStorage.setItem('livsim2-help', '1'); closeModal(); newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen'), newSimDraft('f', 'vuxen')] }); closeModal(); G.ev.q = []; QUIET = true; G.weather = 'sol'; setSpeed(0); });
  await p.waitForTimeout(800);
  const bilder = [], fel = {};
  for (const [nm, fn] of SETS[set]) {
    try { await fn(p); } catch (e) { errs.push(nm + ': ' + e.message.split('\n')[0]); }
    await p.waitForTimeout(700);
    bilder.push([nm, (await p.screenshot()).toString('base64')]);
    const k = await klipp(p); if (k.length) fel[nm] = k;
  }
  // rutnätet
  const W = VP[vpn].width, kol = W < 500 ? 4 : W < 1000 ? 3 : 2, sk = Math.min(1, 1600 / (kol * W));
  const g = await b.newPage({ viewport: { width: Math.ceil(kol * (W * sk + 8)), height: 400 } });
  await g.setContent(`<body style="margin:0;background:#222;font:14px sans-serif;color:#fff;display:flex;flex-wrap:wrap;gap:8px">${bilder.map(([n, d]) => `<figure style="margin:0;width:${W * sk}px"><img src="data:image/png;base64,${d}" style="width:100%;display:block"><figcaption style="padding:2px 4px">${n}</figcaption></figure>`).join('')}</body>`);
  const fil = path.join(UT, `galleri-${set}-${vpn}${tag}.png`);
  await g.screenshot({ path: fil, fullPage: true });
  console.log(fil);
  for (const [n, k] of Object.entries(fel)) console.log(`${n}: ${k.slice(0, 12).join(' | ')}${k.length > 12 ? ` (+${k.length - 12})` : ''}`);
  console.log(errs.length ? 'FEL: ' + [...new Set(errs)].slice(0, 8).join('\n') : 'Inga fel');
  await b.close(); process.exitCode = errs.length ? 1 : 0;
})();
