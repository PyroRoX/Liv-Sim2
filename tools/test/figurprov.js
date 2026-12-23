// Provet på de nya figurerna (steg 1, js/figur.js): en man och en kvinna från fyra håll, stående,
// gående och sittande, i två storlekar (A = dagens höjd, B = 12 % högre och huvudet 10 % större),
// förstorade och i spelets riktiga storlek, och bilder ur spelet bredvid möblerna (gammal, A, B).
// Bild: tools/test/ut/figurprov.png (och figurprov-spel.png). Kör: node tools/test/figurprov.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), UT = path.join(__dirname, 'ut');
(async () => {
  fs.mkdirSync(UT, { recursive: true });
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('sw.js')) errs.push(m.text()); });
  await p.goto('file://' + path.join(ROOT, 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => {
    const i = document.getElementById('intro'); if (i) i.remove(); localStorage.setItem('livsim2-help', '1'); closeModal();
    const man = newSimDraft('m', 'vuxen'), kv = newSimDraft('k', 'vuxen');
    // förlagans färger så långt spelets paletter räcker
    Object.assign(man.look, { skin: 4, hc: 0, hair: 'lockar', eye: 0, outfit: 'jacka', oc: 3, pc: 8, body: 'mellan', beard: 'stubb', glasses: 0, hat: '', jewel: '', makeup: '', freckles: 0, coat: 0 });
    Object.assign(kv.look, { skin: 1, hc: 12, hair: 'lang', eye: 2, outfit: 'klanning', oc: 10, pc: 8, body: 'mellan', beard: '', glasses: 0, hat: '', jewel: '', makeup: '', freckles: 1, coat: 0 });
    newGame({ sur: 'K', members: [man, kv] }); closeModal(); G.ev.q = []; QUIET = true; G.weather = 'sol'; setSpeed(1);
  });
  await p.waitForTimeout(500);

  // ---- 1. ritarket ----
  const ark = await p.evaluate(() => {
    const [man, kv] = G.sims, DIRS = [[[1, 0], 'fram höger'], [[0, 1], 'fram vänster'], [[0, -1], 'bak höger'], [[-1, 0], 'bak vänster']];
    const POS = [['stå', 'stand', null], ['gå', 'stand', 'walk'], ['sitta', 'sit', null]];
    const cw = 104, ch = 250, S = 3, fel = [];
    const rader = [['Gammal', true], ['Ny (B)', false]];
    const cv = document.createElement('canvas'), W = 150 + DIRS.length * POS.length * cw * 2 / 2, H = 60 + rader.length * 2 * ch + 330;
    cv.width = 150 + 12 * cw; cv.height = H; const c = cv.getContext('2d');
    c.fillStyle = '#efe8da'; c.fillRect(0, 0, cv.width, cv.height);
    c.font = '700 15px sans-serif'; c.fillStyle = '#33253d';
    POS.forEach(([pn], pi) => DIRS.forEach(([, dn], di) => { const X = 150 + (pi * 4 + di) * cw; c.fillText(pn, X + 8, 26); c.font = '12px sans-serif'; c.fillText(dn, X + 8, 44); c.font = '700 15px sans-serif'; }));
    const tmp = document.createElement('canvas').getContext('2d');
    let id = 100;
    const rita = (cx, s0, d, pose, anim, X, Yf, sk) => {
      const s = { ...s0, id: id++, dir: d, pose, anim, cur: null, path: null, carry: null, emo: 'glad', crying: false, x: 8.5, y: 6.5, gx: 0, gy: 0, role: 'prov' };
      const sit = pose === 'sit';
      if (sit) { cx.fillStyle = '#b5734a'; cx.strokeStyle = '#33253d'; cx.lineWidth = 1.5; cx.beginPath(); cx.roundRect(X - 12 * sk, Yf - 20 * sk, 24 * sk, 20 * sk, 3); cx.fill(); cx.stroke(); }
      const y = sit ? Yf - 20 * sk : Yf;
      // gången: värm upp tillståndet så att benen står isär
      if (anim === 'walk') for (let t = 0; t < 6; t++) { R.time = 50 + t * .11; if (sit) ROR.z = 20; drawSim(tmp, s, 0, 0, sk); }
      R.time = 50.7;
      try { if (sit) ROR.z = 20; drawSim(cx, s, X, y, sk); } catch (e) { fel.push(e.message + ' ' + (e.stack || '').split('\n')[1]); }
    };
    let Y0 = 60;
    for (const [rn, prov] of rader) {
      FIG.av = prov;
      for (const s0 of [man, kv]) {
        c.fillStyle = '#33253d'; c.font = '700 14px sans-serif'; c.fillText(rn, 10, Y0 + 30); c.font = '13px sans-serif'; c.fillText(s0 === man ? 'man' : 'kvinna', 10, Y0 + 50);
        c.fillStyle = '#e2d8c4'; c.fillRect(150, Y0 + ch - 26, 12 * cw, 2);
        POS.forEach(([, pose, anim], pi) => DIRS.forEach(([d], di) => rita(c, s0, d, pose, anim, 150 + (pi * 4 + di) * cw + cw / 2, Y0 + ch - 25, S)));
        Y0 += ch;
      }
    }
    // spelets storlek (skala 1, zoom 1) bredvid varandra: gammal, A, B
    c.fillStyle = '#33253d'; c.font = '700 15px sans-serif'; c.fillText('Spelets storlek (zoom 1): gammal, A, B', 10, Y0 + 30);
    let X = 40;
    for (const [rn, prov] of rader) {
      FIG.av = prov; c.font = '12px sans-serif'; c.fillStyle = '#33253d'; c.fillText(rn.split(' ')[0], X, Y0 + 60);
      for (const s0 of [man, kv]) for (const [d] of DIRS.slice(0, 2)) { rita(c, s0, d, 'stand', null, X + 14, Y0 + 160, 1); X += 30; }
      rita(c, man, [1, 0], 'sit', null, X + 14, Y0 + 160, 1); X += 34; rita(c, kv, [0, 1], 'sit', null, X + 14, Y0 + 160, 1); X += 64;
    }
    // och dubbelt så stort (zoom 2)
    c.fillStyle = '#33253d'; c.font = '700 15px sans-serif'; c.fillText('Zoom 2', 10, Y0 + 200);
    X = 40;
    for (const [rn, prov] of rader) { FIG.av = prov; c.font = '12px sans-serif'; c.fillText(rn.split(' ')[0], X, Y0 + 220); for (const s0 of [man, kv]) { rita(c, s0, [1, 0], 'stand', null, X + 26, Y0 + 320, 2); X += 52; } X += 40; }
    FIG.av = false;
    return { url: cv.toDataURL('image/png'), fel };
  });
  fs.writeFileSync(path.join(UT, 'figurprov.png'), Buffer.from(ark.url.split(',')[1], 'base64'));
  if (ark.fel.length) console.log('Ritfel:', ark.fel.slice(0, 5));

  // ---- 2. i spelet bredvid möblerna: mannen sitter på en stol, kvinnan står vid bordet; sedan soffan och sängen ----
  const scen = async (n, fn, arg) => {
    await p.evaluate(fn, arg);
    await p.waitForTimeout(4500);
    await p.evaluate(() => { setSpeed(0); });
    const bilder = [];
    for (const prov of [true, false]) {
      await p.evaluate(v => { FIG.av = v; }, prov); await p.waitForTimeout(350);
      const box = await p.evaluate(() => { const xs = [], ys = []; for (const s of G.sims) { const [x, y] = worldToScreen(s.x, s.y, 0); xs.push(x); ys.push(y); } return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
      const clip = { x: Math.max(0, box[0] - 110), y: Math.max(0, box[1] - 140), width: 0, height: 0 }; clip.width = Math.min(390 - clip.x, box[2] - box[0] + 220); clip.height = Math.min(844 - clip.y, box[3] - box[1] + 190);
      bilder.push((await p.screenshot({ clip })).toString('base64'));
    }
    await p.evaluate(() => { FIG.av = false; setSpeed(1); });
    return bilder;
  };
  await p.evaluate(() => { for (const m of ['#modal']) { const e = document.querySelector(m); if (e) e.hidden = true; } R.cam.z = 1; G.set.fw = false; G.npcs.length = 0; });
  const A1 = await scen('stol', () => { const [m, k] = G.sims; m.q = []; k.q = []; queue(k, A.use(objById(13), 'sitta')); m.x = 4.4; m.y = 7.9; m.pose = 'stand'; m.anim = null; m.cur = null; m.path = null; m.dir = [1, 0]; const [x, y] = iso(5.5, 7, 0); R.cam.x = x; R.cam.y = y; R.follow = null; });
  const A2 = await scen('sang', () => { setSpeed(0); const [m, k] = G.sims; cancelCur(k); m.q = []; k.q = []; m.x = 11.5; m.y = 4.5; k.x = 14.4; k.y = 4.2; for (const s of [m, k]) { s.pose = 'stand'; s.anim = null; s.cur = null; s.path = null; } m.dir = [1, 0]; k.dir = [0, 1]; const [x, y] = iso(12.5, 3.5, 0); R.cam.x = x; R.cam.y = y; R.follow = null; });
  // kram och kyss mitt i rummet, sedan båda i sängen
  const par = an => { setSpeed(0); const [m, k] = G.sims; cancelCur(k); cancelCur(m); m.q = []; k.q = []; for (const s of [m, k]) { s.pose = 'stand'; s.anim = null; s.cur = null; s.path = null; } m.x = 8; m.y = 6; k.x = 9; k.y = 6; m.dir = [1, 0]; k.dir = [-1, 0]; gesture(m, k, an, 600); const [x, y] = iso(8.5, 6, 0); R.cam.x = x; R.cam.y = y; R.follow = null; setSpeed(1); };
  const A3 = await scen('kram', par, 'hug'), A4 = await scen('kyss', par, 'kiss');
  const A5 = await scen('sova', () => { const [m, k] = G.sims, bed = G.objs.find(o => OBJ[o.t].draw === 'bed'); for (const s of [m, k]) { cancelCur(s); s.q = []; } queue(m, A.use(bed, 'sova')); const [x, y] = iso(bed.x + 1, bed.y + 1, 0); R.cam.x = x; R.cam.y = y; R.follow = null; });
  console.log(await p.evaluate(() => G.sims.map(s => s.name + ' ' + s.pose + ' ' + s.anim + ' ' + (s.cur && s.cur.k)).join(' | ')));
  const sam = await p.evaluate(async rader => {
    const rad = await Promise.all(rader.map(r => Promise.all(r.map(b64 => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + b64; })))));
    const W = Math.max(...rad.map(r => r.reduce((m, i) => m + i.width + 20, 20))), H = rad.reduce((m, r) => m + Math.max(...r.map(i => i.height)) + 50, 10);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.fillStyle = '#efe8da'; c.fillRect(0, 0, W, H); c.fillStyle = '#33253d'; c.font = '700 26px sans-serif';
    let y = 40; for (const r of rad) { let x = 20; r.forEach((im, j) => { c.fillText(['Gammal', 'Ny'][j], x, y - 10); c.drawImage(im, x, y); x += im.width + 20; }); y += Math.max(...r.map(i => i.height)) + 50; }
    return cv.toDataURL('image/png');
  }, [A1, A2, A3, A4, A5]);
  fs.writeFileSync(path.join(UT, 'figurprov-spel.png'), Buffer.from(sam.split(',')[1], 'base64'));
  console.log('Bilder: tools/test/ut/figurprov.png, figurprov-spel.png');
  console.log(errs.length ? 'FEL: ' + errs.slice(0, 5).join('\n') : 'Inga fel'); await b.close(); process.exit(errs.length || ark.fel.length ? 1 : 0);
})();
