// Prestanda: bildruta (median, sämsta 5 %, längsta), tid i render(), simStep() och HUD, frysningar över 100 ms,
// minne, sparfilens storlek, starttid och simuleringens fart (ett spelddygn i bakgrunden).
// Mobil 390×844, processorn bromsad 4 gånger (CDP), samma slumpfrö och samma tid i spelet varje gång.
// Den automatiska sänkningen av upplösning och hoppade bildrutor är avstängda i testet.
//
// Kör:  node tools/test/prestanda.js [--snabb] [--spel ny|300|båda] [--scen hem,stan,...] [--broms 4] [--dpr 1] [--namn före]
//       node tools/test/prestanda.js --jamfor före efter      (tabell före/efter från tools/test/ut/prestanda-<namn>.json)
//       node tools/test/prestanda.js --ny300                  (bygger om sparfilen från dag 300, ca 1–2 min)
// Scener: hem, fart3, stan, stannatt, inredning, bygg2d, bygg3d, fp, telefon.
// --snabb: en omgång, 1,5 s per scen, bara nytt spel (under en minut). Annars tre omgångar och medianen.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), UT = path.join(__dirname, 'ut');
const A = process.argv.slice(2), flag = k => A.includes(k), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
fs.mkdirSync(UT, { recursive: true });
const SNABB = flag('--snabb'), BROMS = +opt('--broms', 4), DPR = +opt('--dpr', 1), NAMN = opt('--namn', 'senaste');
const SPEL = opt('--spel', SNABB ? 'ny' : 'båda'), RUNDOR = SNABB ? 1 : 3, MATT = SNABB ? 1500 : 3000, VARM = SNABB ? 600 : 1000;
const ALLA = ['hem', 'fart3', 'stan', 'stannatt', 'inredning', 'bygg2d', 'bygg3d', 'fp', 'telefon'];
const SCENER = (opt('--scen') || (SNABB ? 'hem,fart3,stan,bygg2d,telefon' : ALLA.join(','))).split(',');
const FIL300 = path.join(UT, 'prestanda-dag300.json');

// samma slumpfrö varje gång (mulberry32), satt innan spelets skript laddas
const FRO = `(() => { let a = 1234567; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;

async function oppna(b, spar) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, hasTouch: true });
  await ctx.addInitScript(FRO);
  await ctx.addInitScript(s => { try { localStorage.setItem('livsim2-help', '1'); if (s) { localStorage.setItem('livsim2-g2', s); localStorage.setItem('livsim2-g2-slot', '1'); } } catch (e) { } }, spar || null);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('sw.js')) errs.push(m.text()); });
  const cdp = await ctx.newCDPSession(p);
  const t0 = Date.now();
  await p.goto('file://' + path.join(ROOT, 'index.html'));
  await p.waitForFunction(() => typeof G !== 'undefined' && typeof frame === 'function', null, { timeout: 30000 });
  const start = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dom: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; });
  start.vagg = Date.now() - t0;
  await p.waitForTimeout(500);
  await p.evaluate(spar => {
    const i = document.getElementById('intro'); if (i) i.remove();
    closeModal();
    if (!spar || !G) { newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen'), newSimDraft('k', 'vuxen')] }); closeModal(); }
    G.ev.q = []; QUIET = true; G.weather = 'sol'; G.set.notify = false;
    // ingen automatisk sänkning av upplösningen och inga hoppade bildrutor
    R.dprMul = 1; resize(); frame.perf = { ema: 12, acc: 0, n: 0, t: -1e12, skip: false };
  }, !!spar);
  await mata(p);
  return { ctx, p, cdp, errs, start };
}

// mätningen i sidan: tid per bildruta (rAF-avstånd) och tid i spelets delar under samma bildruta
async function mata(p) {
  await p.evaluate(() => {
    if (window.__M) return;
    const M = window.__M = { on: false, fr: [], body: [], rend: [], sim: [], ui: [], long: [], cur: null };
    const wrap = (nm, key) => { const f = window[nm]; if (typeof f !== 'function') return; window[nm] = function () { if (!M.on || !M.cur) return f.apply(this, arguments); const t = performance.now(); try { return f.apply(this, arguments); } finally { M.cur[key] += performance.now() - t; } }; };
    const fb = window.frameBody;
    window.frameBody = function (now) { M.cur = { rend: 0, sim: 0, ui: 0 }; const t = performance.now(); try { return fb.apply(this, arguments); } finally { if (M.on) { M.body.push(performance.now() - t); M.rend.push(M.cur.rend); M.sim.push(M.cur.sim); M.ui.push(M.cur.ui); } M.cur = null; } };
    wrap('render', 'rend'); wrap('simStep', 'sim'); wrap('hud', 'ui'); wrap('simsBar', 'ui'); wrap('panel', 'ui');
    let last = 0; const tick = now => { if (M.on && last) M.fr.push(now - last); last = now; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    try { new PerformanceObserver(l => { if (M.on) for (const e of l.getEntries()) M.long.push(e.duration); }).observe({ type: 'longtask' }); } catch (e) { }
  });
}

const SCEN = {
  async stang(p) { await p.evaluate(() => { try { closeModal(); hideMenu(); if (typeof TEL !== 'undefined' && TEL.open) telClose(); if (typeof BL !== 'undefined' && BL.on && BL.view === '3d') blView('2d'); if (UI.mode !== 'live') setMode('live'); GFX.fp = false; fpSync(); } catch (e) { } }); },
  tid: (p, h, vader) => p.evaluate(([h, v]) => { G.t = Math.floor(G.t / 1440) * 1440 + h * 60; G.weather = v; }, [h, vader]),
  async hem(p) { await this.stang(p); await this.tid(p, 13, 'sol'); await p.evaluate(() => { setSpeed(1); if (typeof camHome === 'function') camHome(); R.cam.z = 1; }); },
  async fart3(p) { await this.hem(p); await p.evaluate(() => setSpeed(3)); },
  async stan(p) { await this.stang(p); await this.tid(p, 13, 'sol'); await p.evaluate(() => { setSpeed(1); const [px, py] = iso(9, 24); R.camT = null; R.follow = null; R.cam.x = px; R.cam.y = py; R.cam.z = .55; }); },
  async stannatt(p) { await this.stan(p); await this.tid(p, 22, 'regn'); },
  async inredning(p) { await this.hem(p); await p.evaluate(() => setMode('buy')); },
  async bygg2d(p) { await this.hem(p); await p.evaluate(() => setMode('build')); },
  async bygg3d(p) { await this.bygg2d(p); await p.evaluate(() => blView('3d')); await p.waitForFunction(() => typeof B3 !== 'undefined' && B3.raf, null, { timeout: 20000 }).catch(() => { }); },
  async fp(p) { await this.hem(p); await p.evaluate(() => { GFX.fp = true; fpSync(); }); await p.waitForFunction(() => typeof F3 !== 'undefined' && (F3.ready || F3.failed), null, { timeout: 20000 }).catch(() => { }); },
  async telefon(p) { await this.hem(p); await p.evaluate(() => telOpen()); }
};

const med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const p95 = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * .95))]; };
async function enScen(S, nm) {
  const { p, cdp } = S;
  await SCEN[nm](p);
  await p.waitForTimeout(VARM);
  await p.evaluate(() => { const M = window.__M; for (const k of ['fr', 'body', 'rend', 'sim', 'ui', 'long']) M[k] = []; M.on = true; });
  await p.waitForTimeout(MATT);
  const M = await p.evaluate(() => { const M = window.__M; M.on = false; return { fr: M.fr, body: M.body, rend: M.rend, sim: M.sim, ui: M.ui, long: M.long }; });
  return { bild: med(M.fr), p95: p95(M.fr), max: Math.max(0, ...M.fr), js: med(M.body), rend: med(M.rend), sim: med(M.sim), ui: med(M.ui), frys: M.long.filter(d => d > 100).length, n: M.fr.length };
}
async function minne(S) {
  await S.cdp.send('HeapProfiler.collectGarbage');
  const h = await S.cdp.send('Runtime.getHeapUsage');
  return Math.round(h.usedSize / 1048576 * 10) / 10;
}
// ett spelddygn i bakgrunden (som ikappkörningen), utan broms: ms per dygn
const simDygn = p => p.evaluate(() => { const g = JSON.stringify(packState()), L = []; for (let i = 0; i < 3; i++) { const t = performance.now(); runGameMinutes(1440); L.push(performance.now() - t); G.ev.q = []; closeModal(); } L.sort((a, b) => a - b); return { ms: Math.round(L[1]), spar: Math.round(g.length / 1024) }; });   // median av tre dygn

async function spel(b, typ) {
  let spar = null;
  if (typ === '300') { if (!fs.existsSync(FIL300)) await bygg300(b); spar = fs.readFileSync(FIL300, 'utf8'); }
  const res = { scen: {}, start: null };
  for (let r = 0; r < RUNDOR; r++) {
    const S = await oppna(b, spar);
    if (r === 0) res.start = S.start;
    await S.cdp.send('Emulation.setCPUThrottlingRate', { rate: BROMS });
    for (const nm of SCENER) { const m = await enScen(S, nm); (res.scen[nm] = res.scen[nm] || []).push(m); process.stdout.write('.'); }
    await SCEN.stang(S.p);
    if (r === 0) {
      res.minne = await minne(S);
      // öppna och stäng 3D-vyn och byggläget 20 gånger: växer minnet?
      if (!SNABB) {
        await S.cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        for (let i = 0; i < 20; i++) { await SCEN.bygg3d(S.p); await S.p.waitForTimeout(150); await SCEN.fp(S.p); await S.p.waitForTimeout(150); await SCEN.stang(S.p); }
        res.minne20 = await minne(S);
      }
      await S.cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      res.dygn = await simDygn(S.p);
    }
    res.fel = (res.fel || []).concat(S.errs.slice(0, 5));
    await S.ctx.close();
  }
  // medianen av omgångarna per mått
  for (const nm in res.scen) { const L = res.scen[nm], o = {}; for (const k in L[0]) o[k] = k === 'frys' ? Math.max(...L.map(x => x[k])) : med(L.map(x => x[k])); res.scen[nm] = o; }
  return res;
}

// sparfilen från dag 300: nytt spel med samma frö, sedan ikappkörning i bitar om 14 dygn (tiden per bit skrivs ut)
async function bygg300(b) {
  console.log('Bygger sparfilen från dag 300 …');
  const S = await oppna(b, null), p = S.p;
  const steg = [];
  for (let d = 0; d < 300; d += 10) {
    const r = await p.evaluate(() => { const t = performance.now(); runGameMinutes(10 * 1440); G.ev.q = []; closeModal(); if (G.over) return { over: 1 }; return { ms: performance.now() - t, d: dayOf(), npc: (G.npcs || []).length, kb: Math.round(JSON.stringify(packState()).length / 1024) }; });
    if (r.over) { console.log('Spelet tog slut dag', d); break; }
    steg.push(r); if (r.d % 50 < 10) console.log(`  dag ${r.d}: ${Math.round(r.ms)} ms per 10 dygn, ${r.npc} NPC:er, sparfil ${r.kb} kB`);
  }
  const s = await p.evaluate(() => { G.speed = 1; const s = packState(); s.savedAt = Date.now() + 1e12; return JSON.stringify(s); });   // savedAt i framtiden: ingen ikappkörning vid start
  fs.writeFileSync(FIL300, s);
  fs.writeFileSync(path.join(UT, 'prestanda-dag300-steg.json'), JSON.stringify(steg));
  if (S.errs.length) console.log('FEL under bygget:', S.errs.slice(0, 5));
  await S.ctx.close();
}

function tabell(R) {
  const rad = (a, w) => a.map((x, i) => String(x).padStart(i ? w : 11)).join('');
  for (const typ in R) {
    const r = R[typ];
    console.log(`\n== ${typ === 'ny' ? 'nytt spel' : 'sparat spel dag 300'}  (broms ${BROMS}×, dpr ${DPR})`);
    console.log(rad(['scen', 'bild', 'p95', 'längst', 'js', 'render', 'sim', 'hud', 'frys>100'], 9));
    for (const nm in r.scen) { const s = r.scen[nm]; console.log(rad([nm, ...['bild', 'p95', 'max', 'js', 'rend', 'sim', 'ui'].map(k => s[k].toFixed(1)), s.frys], 9)); }
    console.log(`  start: DOM klar ${r.start.dom} ms, load ${r.start.load} ms;  minne ${r.minne} MB${r.minne20 != null ? ` (efter 20 × 3D/bygg: ${r.minne20} MB)` : ''};  ett spelddygn ${r.dygn.ms} ms;  sparfil ${r.dygn.spar} kB`);
    if (r.fel && r.fel.length) console.log('  FEL: ' + [...new Set(r.fel)].join('\n       '));
  }
}

(async () => {
  if (flag('--jamfor')) {
    const [a, c] = [opt('--jamfor'), A[A.indexOf('--jamfor') + 2]].map(n => JSON.parse(fs.readFileSync(path.join(UT, `prestanda-${n}.json`), 'utf8')));
    for (const typ in a) { if (!c[typ]) continue; console.log(`\n== ${typ}: bild (median / p95) före → efter`); for (const nm in a[typ].scen) { const x = a[typ].scen[nm], y = c[typ].scen[nm]; if (y) console.log(`  ${nm.padEnd(10)} ${x.bild.toFixed(1)} / ${x.p95.toFixed(1)}  →  ${y.bild.toFixed(1)} / ${y.p95.toFixed(1)}   render ${x.rend.toFixed(1)} → ${y.rend.toFixed(1)}`); }
      console.log(`  dygn ${a[typ].dygn.ms} → ${c[typ].dygn.ms} ms, minne ${a[typ].minne} → ${c[typ].minne} MB, sparfil ${a[typ].dygn.spar} → ${c[typ].dygn.spar} kB`); }
    return;
  }
  const b = await chromium.launch();
  if (flag('--ab')) {   // A/B i samma sida: huvudtrådens upptagna tid per bild (JS + stil + målning + rastrering) med ett uttryck av/på
    // --ab <scen> --uttryck "RC.on = X" (X byts mot false/true), 4 omgångar om 2 s växelvis
    const nm = opt('--ab'), ut = opt('--uttryck', 'RC.on = X'), S = await oppna(b, SPEL === '300' ? fs.readFileSync(FIL300, 'utf8') : null);
    await S.cdp.send('Emulation.setCPUThrottlingRate', { rate: BROMS });
    await SCEN[nm](S.p); await S.p.waitForTimeout(VARM);
    const res = { false: [], true: [] };
    for (let r = 0; r < 6; r++) {
      const v = r % 2 ? 'true' : 'false';
      await S.p.evaluate(e => { eval(e); window.__nf = 0; const f = () => { window.__nf++; requestAnimationFrame(f); }; if (!window.__nfOn) { window.__nfOn = 1; requestAnimationFrame(f); } }, ut.replace(/X/g, v));
      await S.p.waitForTimeout(500);
      let busy = 0, n0, n1;
      if (flag('--cpu')) {   // huvudtrådens CPU-tid (påverkas mindre av andra program på datorn), helst utan broms
        await S.cdp.send('Performance.enable'); const tt = async () => (await S.cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'ThreadTime').value;
        const a = await tt(); n0 = await S.p.evaluate(() => window.__nf); await S.p.waitForTimeout(3000); n1 = await S.p.evaluate(() => window.__nf); busy = (await tt() - a) * 1000;
      } else {
        await b.startTracing(S.p, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
        n0 = await S.p.evaluate(() => window.__nf);
        await S.p.waitForTimeout(2000);
        n1 = await S.p.evaluate(() => window.__nf);
        const ev = JSON.parse((await b.stopTracing()).toString()).traceEvents;
        const main = ev.find(e => e.name === 'thread_name' && e.args && e.args.name === 'CrRendererMain');
        for (const e of ev) if (e.ph === 'X' && e.name === 'RunTask' && e.tid === main.tid && e.pid === main.pid) busy += e.dur / 1000;
      }
      if (r >= 2) res[v].push(busy / Math.max(1, n1 - n0));
      process.stdout.write('.');
    }
    const mean = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
    console.log(`\n${nm}: ms upptagen per bild  ${ut.replace(/X/g, 'false')}: ${res.false.map(x => x.toFixed(1)).join(' / ')} (medel ${mean(res.false)})   ${ut.replace(/X/g, 'true')}: ${res.true.map(x => x.toFixed(1)).join(' / ')} (medel ${mean(res.true)})`);
    await b.close(); return;
  }
  if (flag('--kor')) {   // kör ett eget mätskript (module.exports = async page => resultat) i en scen
    const nm = opt('--scen', 'hem'), S = await oppna(b, SPEL === '300' ? fs.readFileSync(FIL300, 'utf8') : null);
    await S.cdp.send('Emulation.setCPUThrottlingRate', { rate: BROMS });
    await SCEN[nm](S.p); await S.p.waitForTimeout(VARM);
    console.log(await require(path.resolve(opt('--kor')))(S.p)); if (S.errs.length) console.log('FEL:', S.errs.slice(0, 5));
    await b.close(); return;
  }
  if (flag('--primtid')) {   // tid per del i render(): grupperat på var delen kommer ifrån (ref.k + början av draw-funktionen)
    const nm = opt('--primtid'), S = await oppna(b, SPEL === '300' ? fs.readFileSync(FIL300, 'utf8') : null);
    await S.cdp.send('Emulation.setCPUThrottlingRate', { rate: BROMS });
    await SCEN[nm](S.p); await S.p.waitForTimeout(VARM);
    const r = await S.p.evaluate(async () => {
      const T = {}, add = (k, t) => { const o = T[k] || (T[k] = [0, 0]); o[0] += t; o[1]++; };
      const sp = window.sortPrims; let on = true;
      window.sortPrims = function (l) { const t0 = performance.now(); const out = sp.apply(this, arguments); add('[sortPrims]', performance.now() - t0); if (on) for (const p of out) { if (p.__w) continue; const d = p.draw, src = (p.ref && p.ref.k || '-') + ' ' + String(d).replace(/\s+/g, ' ').slice(0, 70); p.draw = function (c) { const t = performance.now(); try { return d.apply(this, arguments); } finally { add(src, performance.now() - t); } }; p.__w = 1; } return out; };
      for (const f of ['drawGround', 'drawRugs', 'neighborPrims', 'wallPrims', 'simPrim', 'drawFx', 'hud', 'simsBar']) { const o = window[f]; if (typeof o !== 'function') continue; window[f] = function () { const t = performance.now(); try { return o.apply(this, arguments); } finally { add('[' + f + ']', performance.now() - t); } }; }
      const rr = window.render; window.render = function () { const t = performance.now(); try { return rr.apply(this, arguments); } finally { add('[render totalt]', performance.now() - t); } };
      await new Promise(res => setTimeout(res, 3000)); on = false;
      const n = T['[render totalt]'][1];
      return { n, top: Object.entries(T).map(([k, v]) => [k, v[0] / n, v[1] / n]).sort((a, b) => b[1] - a[1]).slice(0, 40) };
    });
    console.log(`ms per bild i "${nm}" (${r.n} bilder, broms ${BROMS}×):`); for (const [k, v, c] of r.top) console.log('  ' + v.toFixed(2).padStart(7) + '  ' + c.toFixed(0).padStart(4) + '×  ' + k);
    await b.close(); return;
  }
  if (flag('--anrop')) {   // canvasanrop per bildruta i en scen (huvudcanvasen)
    const nm = opt('--anrop'), S = await oppna(b, SPEL === '300' ? fs.readFileSync(FIL300, 'utf8') : null);
    await SCEN[nm](S.p); await S.p.waitForTimeout(VARM);
    const r = await S.p.evaluate(async () => {
      const P = CanvasRenderingContext2D.prototype, cnt = {}, orig = {}; let on = false;
      for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (typeof d.value !== 'function') continue; orig[k] = d.value; P[k] = function () { if (on && this === R.c) cnt[k] = (cnt[k] || 0) + 1; return orig[k].apply(this, arguments); }; }
      let n = 0; on = true; await new Promise(res => { const f = () => { if (++n > 30) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); on = false;
      for (const k in orig) P[k] = orig[k];
      return Object.entries(cnt).map(([k, v]) => [k, Math.round(v / 30)]).sort((a, b) => b[1] - a[1]).slice(0, 25);
    });
    console.log(`Canvasanrop per bildruta i "${nm}":`); for (const [k, v] of r) console.log('  ' + k.padEnd(24) + v);
    await b.close(); return;
  }
  if (flag('--dygn')) {   // bara simuleringens fart: nytt spel och dag 300, utan broms
    for (const typ of ['ny', '300']) { const S = await oppna(b, typ === '300' ? fs.readFileSync(FIL300, 'utf8') : null); const d = await simDygn(S.p); console.log(`${typ === 'ny' ? 'nytt spel' : 'dag 300'}: ${d.ms} ms per spelddygn, sparfil ${d.spar} kB`); await S.ctx.close(); }
    await b.close(); return;
  }
  if (flag('--avtryck')) {   // samma frö ska ge samma spel: kör N dygn från ett nytt spel (eller dag 300) och skriv ett avtryck av sparfilen
    // samma utgångsläge varje gång: en sparfil från disk (dag 300 eller ett sparat nytt spel), låst klocka och slump, ingen ikappkörning
    const FILNY = path.join(UT, 'prestanda-ny.json');
    if (SPEL !== '300' && !fs.existsSync(FILNY)) { const S0 = await oppna(b, null); fs.writeFileSync(FILNY, await S0.p.evaluate(() => { UI.paused = true; return JSON.stringify(packState()); })); await S0.p.context().close(); }
    const spar = fs.readFileSync(SPEL === '300' ? FIL300 : FILNY, 'utf8');
    const n = +opt('--avtryck', 30), S = await oppna(b, spar);
    const r = await S.p.evaluate(([n, spar]) => {
      const s0 = JSON.parse(spar), T = s0.savedAt; Date.now = () => T;
      let a = 12345; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
      try { localStorage.setItem('livsim2-g2-slot', '1'); localStorage.setItem('livsim2-g2', JSON.stringify(s0)); } catch (e) { }
      bootGame(); UI.paused = true; closeModal();
      const t = performance.now(); for (let d = 0; d < n; d++) { runGameMinutes(1440); G.ev.q = []; closeModal(); }
      const s = packState(); delete s.savedAt; const j = JSON.stringify(s); window.__avj = j; let h = 0; for (let i = 0; i < j.length; i++) h = (Math.imul(h, 31) + j.charCodeAt(i)) | 0;
      return { ms: Math.round(performance.now() - t), dag: dayOf(), pengar: Math.round(G.money), npc: G.npcs.length, kb: Math.round(j.length / 1024), behov: hh().map(x => Object.values(x.needs).map(v => v.toFixed(2)).join(',')).join(' / '), logg: (G.log || []).slice(0, 3).map(l => l.t || l.txt || JSON.stringify(l)).join(' | ').slice(0, 160), avtryck: (h >>> 0).toString(16) }; }, [n, spar]);
    console.log(JSON.stringify(r, null, 1)); if (S.errs.length) console.log('FEL:', S.errs.slice(0, 5));
    if (opt('--dumpa')) fs.writeFileSync(opt('--dumpa'), await S.p.evaluate(() => window.__avj));   // hela sparfilen, för att se vad som skiljer
    await b.close(); return;
  }
  if (flag('--profilsim')) {   // JS-profil av ett spelddygn i bakgrunden (utan broms), nytt spel eller dag 300
    const S = await oppna(b, SPEL === 'ny' ? null : fs.readFileSync(FIL300, 'utf8'));
    await S.cdp.send('Profiler.enable'); await S.cdp.send('Profiler.setSamplingInterval', { interval: 100 }); await S.cdp.send('Profiler.start');
    const ms = await S.p.evaluate(() => { const t = performance.now(); runGameMinutes(1440); return performance.now() - t; });
    const { profile: P } = await S.cdp.send('Profiler.stop');
    const self = {}, tot = {}, dt = {}, par = new Map();
    P.samples.forEach((id, i) => { dt[id] = (dt[id] || 0) + (P.timeDeltas[i] || 0); });
    for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
    const nm = n => { const f = n.callFrame; return `${f.functionName || '(anon)'} ${path.basename(f.url || '')}:${f.lineNumber + 1}`; }, byId = new Map(P.nodes.map(n => [n.id, n]));
    for (const n of P.nodes) { const t = (dt[n.id] || 0) / 1000; if (!t) continue; self[nm(n)] = (self[nm(n)] || 0) + t; const seen = new Set(); for (let id = n.id; id != null; id = par.get(id)) { const k = nm(byId.get(id)); if (seen.has(k)) continue; seen.add(k); tot[k] = (tot[k] || 0) + t; } }
    console.log(`Ett spelddygn: ${ms.toFixed(0)} ms. Egen tid:`); for (const [k, v] of Object.entries(self).sort((x, y) => y[1] - x[1]).slice(0, 25)) console.log('  ' + v.toFixed(0).padStart(6) + '  ' + k);
    console.log('Total tid (med det som anropas):'); for (const [k, v] of Object.entries(tot).sort((x, y) => y[1] - x[1]).slice(0, 30)) console.log('  ' + v.toFixed(0).padStart(6) + '  ' + k);
    await b.close(); return;
  }
  if (flag('--profil')) {   // JS-profil av en scen: egen tid per funktion
    const nm = opt('--profil'), S = await oppna(b, SPEL === '300' ? fs.readFileSync(FIL300, 'utf8') : null);
    await S.cdp.send('Emulation.setCPUThrottlingRate', { rate: BROMS });
    await SCEN[nm](S.p); await S.p.waitForTimeout(VARM);
    await S.cdp.send('Profiler.enable'); await S.cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await S.cdp.send('Profiler.start');
    await S.p.waitForTimeout(3000);
    const { profile: P } = await S.cdp.send('Profiler.stop');
    const self = {}, byId = new Map(P.nodes.map(n => [n.id, n])), dt = {};
    P.samples.forEach((id, i) => { dt[id] = (dt[id] || 0) + (P.timeDeltas[i] || 0); });
    for (const n of P.nodes) { const f = n.callFrame, k = `${f.functionName || '(anon)'} ${path.basename(f.url || '')}:${f.lineNumber + 1}`; self[k] = (self[k] || 0) + (dt[n.id] || 0) / 1000; }
    const tot = Object.values(self).reduce((a, b) => a + b, 0);
    console.log(`Egen tid i "${nm}" under 3 s (ms, av ${tot.toFixed(0)}):`);
    for (const [k, v] of Object.entries(self).sort((x, y) => y[1] - x[1]).slice(0, +opt('--topp', 30))) console.log('  ' + v.toFixed(0).padStart(6) + '  ' + k);
    await b.close(); return;
  }
  if (flag('--spar')) {   // spårning av en scen: var går huvudtrådens tid (JS, stil, layout, målning …)?
    const nm = opt('--spar'), S = await oppna(b, SPEL === '300' ? fs.readFileSync(FIL300, 'utf8') : null);
    await S.cdp.send('Emulation.setCPUThrottlingRate', { rate: BROMS });
    await SCEN[nm](S.p); await S.p.waitForTimeout(VARM);
    await b.startTracing(S.p, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
    await S.p.waitForTimeout(2000);
    const ev = JSON.parse((await b.stopTracing()).toString()).traceEvents;
    const main = ev.find(e => e.name === 'thread_name' && e.args && e.args.name === 'CrRendererMain'), tid = main && main.tid, pid = main && main.pid, sum = {};
    for (const e of ev) if (e.ph === 'X' && e.tid === tid && e.pid === pid && e.dur) sum[e.name] = (sum[e.name] || 0) + e.dur / 1000;
    const top = Object.entries(sum).sort((x, y) => y[1] - x[1]).slice(0, 22);
    console.log(`Huvudtråden under 2 s i "${nm}" (ms, överlappar: RunTask innehåller resten):`); for (const [k, v] of top) console.log('  ' + k.padEnd(34) + v.toFixed(0));
    await b.close(); return;
  }
  if (flag('--ny300')) { await bygg300(b); await b.close(); return; }
  const t0 = Date.now(), R = {};
  for (const typ of SPEL === 'båda' ? ['ny', '300'] : [SPEL]) R[typ] = await spel(b, typ);
  await b.close();
  fs.writeFileSync(path.join(UT, `prestanda-${NAMN}.json`), JSON.stringify(R, null, 1));
  tabell(R);
  console.log(`\n(${((Date.now() - t0) / 1000).toFixed(0)} s, sparat som tools/test/ut/prestanda-${NAMN}.json)`);
  process.exitCode = Object.values(R).some(r => r.fel && r.fel.length) ? 1 : 0;
})();
