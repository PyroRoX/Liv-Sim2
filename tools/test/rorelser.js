// Rörelseskelettet (js/rorelser.js): kör alla rörelser med alla åldrar, kroppsformer och riktningar och letar fel.
// Kollar NaN, armar och ben som ändrar längd, fötter som glider, händer som missar sitt mål, att övergångar är
// mjuka (även avbrutna), snabbspolning, paus, trappor, att inget nytt hamnar i sparfilen och att 2D och 3D har
// samma pose. Sparar översiktsbilder: tools/test/ut/rorelser-2d.png och rorelser-3d.png (6 bilder per rörelse).
// Kör: node tools/test/rorelser.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.join(__dirname, '..', '..'), UT = path.join(__dirname, 'ut');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
(async () => {
  fs.mkdirSync(UT, { recursive: true });
  // spelet över http utan service worker (3D-vyn laddar three.js med en script-tagg)
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 900, height: 600 }, serviceWorkers: 'block' });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/sw\.js|favicon|404/.test(m.text())) errs.push(m.text()); if (m.type() === 'warning' && /f3Sim/.test(m.text())) errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForTimeout(800);
  await p.evaluate(() => { const i = document.getElementById('intro'); if (i) i.remove(); localStorage.setItem('livsim2-help', '1'); closeModal(); newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen'), newSimDraft('f', 'vuxen'), newSimDraft('f', 'barn')] }); closeModal(); G.ev.q = []; QUIET = true; });
  for (const f of ['tools/rorelseprov/gammal.js', 'tools/rorelseprov/scen.js']) await p.addScriptTag({ url: f });
  await p.evaluate(() => f3Load());
  await p.waitForFunction(() => provKlar3D(), null, { timeout: 30000 }).catch(() => errs.push('3D-vyn laddades inte'));

  // ---- 1. alla rörelser × åldrar × kroppar × riktningar: NaN, längder, mål, glidande fötter ----------
  const r1 = await p.evaluate(() => {
    const fel = [], B0 = ROR_KROPP, d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const STAGE = ['barn', 'tonaring', 'ung', 'vuxen', 'aldre'], BODY = ['smal', 'mellan', 'rund'], DIRS = [[1, 0], [0, 1], [0, -1], [-1, 0]];
    let n = 0, maxGlid = 0, maxMiss = 0, glidTag = '';
    for (const m of Object.keys(PROV.SCENER)) for (const st of STAGE) for (const body of BODY) for (const dir of DIRS) {
      provSatt(m, st, dir); for (const f of PROV.ny) f.look.body = body;
      const S = PROV.SCENER[m], fps = 60; let prevFoot = null;
      for (let k = 0; k < S.P * fps; k++) {
        provSteg(1 / fps);
        for (const f of PROV.ny) {
          const sit = f.pose === 'sit', J = rorPose(f, sit ? 20 : 0, true), c = J.ch; n++; const B = J.B || B0;
          const tag = `${m}/${st}/${body}/${dir} t=${(k / fps).toFixed(2)} id${f.id}`;
          for (const k2 of ['hip', 'neck', 'head', 'sh0', 'sh1', 'el0', 'el1', 'ha0', 'ha1', 'kn0', 'kn1', 'an0', 'an1']) if (J[k2].some(v => !isFinite(v))) { fel.push('NaN ' + k2 + ' ' + tag); break; }
          if (!isFinite(J.wx) || !isFinite(J.wy) || !isFinite(J.wz)) fel.push('NaN plats ' + tag);
          for (const i of [0, 1]) {
            const up = d3(i ? J.sh1 : J.sh0, i ? J.el1 : J.el0), fo = d3(i ? J.el1 : J.el0, i ? J.ha1 : J.ha0);
            if (Math.abs(up - B.upper) > .05 || Math.abs(fo - B.fore) > .05) fel.push(`armlängd ${up.toFixed(2)}/${fo.toFixed(2)} ` + tag);
            const th = d3(i ? J.pel1 : J.pel0, i ? J.kn1 : J.kn0), sh = d3(i ? J.kn1 : J.kn0, i ? J.an1 : J.an0);
            if (th < B.thigh - .05 || th > B.thigh * 1.02 + .05 || (!J.sitBen && sh > B.shin * 1.02 + .05) || sh < B.shin - .05) fel.push(`benlängd ${th.toFixed(2)}/${sh.toFixed(2)} ` + tag);
            // händer som ska nå ett mål (vikt 1) och fötter som står i golvet
            const hw = c[RK.h0w + i * 4], T = [c[RK.h0x + i * 4], c[RK.h0y + i * 4] + (J.flyttY || 0), c[RK.h0z + i * 4]]; if (hw > .99 && d3(T, i ? J.sh1 : J.sh0) < B.upper + B.fore - .3) { const miss = d3(T, i ? J.ha1 : J.ha0); maxMiss = Math.max(maxMiss, miss); if (miss > 1.5) fel.push(`handen missar ${miss.toFixed(1)} ` + tag); }
            const A = i ? J.an1 : J.an0; if (!J.sitBen && A[1] < J.golv + B.ankle - .6) fel.push(`foten under golvet ${A[1].toFixed(2)} ` + tag);
            if (J.sitBen && A[1] - B.ankle < J.golv - .6) fel.push('sittande fot under golvet ' + tag);
          }
          // glidande fötter: under gång står foten i marken stilla (världen) så länge den bär
          // (början och slutet av gången, när första och sista steget tas, räknas inte)
          if (f === PROV.ny[0]) f._gt = f.anim === 'walk' ? (f._gt || 0) + 1 / fps : 0;
          if (m === 'ga' && f.anim === 'walk' && f === PROV.ny[0] && f._gt > .3) {
            const k3 = 45 / (STAGES[f.stage].s || 1), d = f.dir, nn = Math.hypot(d[0], d[1]) || 1, d0 = d[0] / nn, d1 = d[1] / nn;
            const fot = [0, 1].map(i => { const A = i ? J.an1 : J.an0; return [J.wx * k3 + A[2] * d0 + A[0] * d1, J.wy * k3 + A[2] * d1 - A[0] * d0, A[1]]; });
            if (prevFoot && Math.hypot(J.wx - prevFoot.wx, J.wy - prevFoot.wy) > .2) prevFoot = null;   // slingan börjar om
            if (prevFoot) for (const i of [0, 1]) if (fot[i][2] < B.ankle + .4 && prevFoot[i][2] < B.ankle + .4) { const v = Math.hypot(fot[i][0] - prevFoot[i][0], fot[i][1] - prevFoot[i][1]) * fps / (PROV_FART[f.stage] || 2.5) / k3; if (v > maxGlid) { maxGlid = v; glidTag = tag; } }
            prevFoot = fot; fot.wx = J.wx; fot.wy = J.wy;
          }
        }
      }
    }
    // samma sorts fel i samma rörelse visas en gång, med antal och ett exempel
    const grp = new Map(); for (const f of fel) { const k = f.replace(/[-\d.]+(\/[-\d.]+)? /, '').replace(/\/.*/, ''); const g = grp.get(k); if (g) g.n++; else grp.set(k, { n: 1, ex: f }); }
    return { fel: [...grp.values()].slice(0, 14).map(g => g.n + "× " + g.ex), nFel: fel.length, n, maxGlid, glidTag, maxMiss };
  });
  console.log(`1. ${r1.n} poser: ${r1.nFel ? r1.nFel + ' fel' : 'inga fel'}; största fotglidning ${(r1.maxGlid * 100).toFixed(0)} % av farten (${r1.glidTag}), största handmiss ${r1.maxMiss.toFixed(2)}`);
  r1.fel.forEach(f => console.log('   ' + f));
  let fail = r1.nFel > 0 || r1.maxGlid > .35;

  // ---- 1b. varje anim i spelet (ROR_ANIM), stående och sittande, alla åldrar och kroppar: NaN, armar, händer ----
  const r1b = await p.evaluate(() => {
    const fel = new Map(), uts = new Map(), d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); let n = 0, maxMiss = 0, vMiss = '';
    for (const an of Object.keys(ROR_ANIM)) for (const sit of [false, true]) for (const st of ['barn', 'tonaring', 'vuxen', 'aldre']) for (const body of ['smal', 'rund']) {
      if (['hug', 'kiss'].includes(an)) continue;   // par: provas i del 1
      const f = provFig(st, 'm', 0); f.look.body = body; f.anim = an; f.dir = [0, 1]; if (sit) { f.pose = 'sit'; f.seatZ = 20; }
      for (let k = 0; k < 150; k++) {
        R.time += 1 / 30; const J = rorPose(f, sit ? 20 : 0, true), c = J.ch, B = J.B; n++;
        const tag = `${an}/${sit ? 'sitter' : 'står'}/${st}/${body}`, ny = (q, x) => { if (!fel.has(q)) fel.set(q, x); };
        for (const k2 of ['hip', 'neck', 'head', 'el0', 'el1', 'ha0', 'ha1', 'kn0', 'kn1']) if (J[k2].some(v => !isFinite(v))) ny('NaN ' + tag, k2);
        for (const i of [0, 1]) {
          const up = d3(i ? J.sh1 : J.sh0, i ? J.el1 : J.el0), fo = d3(i ? J.el1 : J.el0, i ? J.ha1 : J.ha0);
          if (Math.abs(up - B.upper) > .05 || Math.abs(fo - B.fore) > .05) ny('armlängd ' + tag, up.toFixed(2));
          const hw = c[RK.h0w + i * 4], T = [c[RK.h0x + i * 4], c[RK.h0y + i * 4] + (J.flyttY || 0), c[RK.h0z + i * 4]], ut = d3(T, i ? J.sh1 : J.sh0) - B.upper - B.fore;
          // mål utom räckhåll (möbeln längre bort än armen når) räknas, för vuxna, men är inget fel: armen sträcks mot målet
          if (k > 30 && hw > .99 && ut > -.3) { if (st === 'vuxen' && ut > 1.5) uts.set(an + '/' + (sit ? 'sitter' : 'står') + ' hand ' + i, Math.max(uts.get(an + '/' + (sit ? 'sitter' : 'står') + ' hand ' + i) || 0, ut)); }
          else if (k > 30 && hw > .99) { const miss = d3(T, i ? J.ha1 : J.ha0); if (miss > maxMiss) { maxMiss = miss; vMiss = tag + ' hand ' + i; } if (miss > 2) ny('handen når inte ' + tag + ' hand ' + i, miss.toFixed(1)); }
        }
      }
    }
    return { n, maxMiss, vMiss, fel: [...fel].map(([a, b]) => a + ' (' + b + ')'), uts: [...uts].map(([a, b]) => a + ' ' + b.toFixed(1)) };
  });
  console.log(`1b. alla anim stående och sittande: ${r1b.n} poser, största handmiss ${r1b.maxMiss.toFixed(2)} (${r1b.vMiss})${r1b.fel.length ? '' : ', inga fel'}`);
  if (r1b.uts.length) console.log('   vuxen, mål längre bort än armen når: ' + r1b.uts.join(', '));
  if (r1b.fel.length) { fail = true; for (const x of r1b.fel.slice(0, 25)) console.log('   ' + x); if (r1b.fel.length > 25) console.log(`   … och ${r1b.fel.length - 25} till`); }

  // ---- 2. övergångar: mjuka även när en handling avbryts, snabbspolning, paus och trappor ---------------
  const r2 = await p.evaluate(() => {
    const ut = [], d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const s = PROV.ny[0] || provFig('vuxen', 'm', 0), fps = 60; s.x = 0; s.y = 0; s.anim = null; s.pose = 'stand'; s.gx = s.gy = 0;
    // en följd där varje steg avbryts efter 0,1 s: kram (utan partner), laga, prata, gå, sitta, stå, laga
    const seq = [['cook', 'stand'], ['talk', 'stand'], ['walk', 'stand'], [null, 'sit'], [null, 'stand'], ['cook', 'stand'], ['talk', 'sit'], [null, 'stand']];
    let prev = null, maxHopp = 0, var1 = '';
    for (const [a, po] of seq) for (let k = 0; k < 6; k++) {
      s.anim = a; s.pose = po; s.path = a === 'walk' ? [[5, 0]] : null; if (a === 'walk') s.x += 2.5 / fps;
      provSteg(1 / fps);
      const J = rorPose(s, po === 'sit' ? 20 : 0, true), pts = [J.ha0, J.ha1, J.head, J.an0, J.an1].map(v => [...v]);
      if (prev) for (let i = 0; i < pts.length; i++) { const h = d3(pts[i], prev[i]); if (h > maxHopp) { maxHopp = h; var1 = `${a}/${po} led ${i}`; } }
      prev = pts;
    }
    ut.push(['avbrutna handlingar, största hopp per bild', maxHopp, var1, maxHopp < 4.5]);
    // snabbspolning: figuren flyttar sig 0,6 rutor per bild
    let ok = true; s.anim = 'walk'; s.pose = 'stand';
    for (let k = 0; k < 60; k++) { s.x += .6; s.path = [[s.x + 5, 0]]; provSteg(1 / fps); const J = rorPose(s, 0, true); if (![...J.an0, ...J.ha1, J.wx].every(isFinite)) ok = false; }
    ut.push(['snabbspolning', 0, '', ok]);
    // paus: samma tid ger samma pose
    s.anim = 'talk'; s.path = null; provSteg(1 / fps); const A1 = [...rorPose(s, 0, true).ha1]; const A2 = [...rorPose(s, 0, true).ha1];
    ut.push(['paus', d3(A1, A2), '', d3(A1, A2) === 0]);
    // trappa: höjden ändras lite i taget och följs direkt (ingen eftersläpning)
    s.anim = 'walk'; let lag = 0;
    for (let k = 0; k < 60; k++) { s.x += .04; s.path = [[s.x + 1, 0]]; provSteg(1 / fps); const z = k * 1.5, J = rorPose(s, z, true); lag = Math.max(lag, Math.abs(J.wz - z)); }
    ut.push(['trappa, eftersläpning i höjd', lag, '', lag < .01]);
    return ut;
  });
  for (const [n, v, x, ok] of r2) { console.log(`2. ${n}: ${ok ? 'OK' : 'FEL'} ${v ? v.toFixed(2) : ''} ${x}`); if (!ok) fail = true; }

  // ---- 3. varje anim i spelet har en rörelse; 2D och 3D har samma pose -----
  const anims = new Set();
  for (const f of fs.readdirSync(path.join(ROOT, 'js'))) {
    if (!f.endsWith('.js') || /modeller3d|carsprites|pets|fp3pet/.test(f)) continue;   // husdjuren har egna rörelser
    const t = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
    for (const m of t.matchAll(/\banim\s*[:=]\s*'([a-z0-9_]+)'/g)) anims.add(m[1]);
  }
  const r3 = await p.evaluate(anims => {
    const nya = [], gamla = [], okand = [];
    const g = new Set(Object.keys(ROR_ANIM)), kanda = new Set(['walk', 'sleep', 'idle', 'sit', 'shower', 'bath', 'swing']);   // swing: posen gunga
    for (const a of anims) { if (g.has(a)) nya.push(a); else if (kanda.has(a)) nya.push(a); else okand.push(a); }
    // 2D och 3D läser samma pose: bygg en figur i 3D och jämför ledernas lägen
    let diff = 0;
    const keep = F3.scene; F3.scene = new THREE.Scene();
    for (const a of ['cook', 'talk', null]) {
      const s = provFig('vuxen', 'f', 0); s.anim = a; R.time += .3;
      f3Sim(s, 0, 0); const e = F3.sims.get(s.id), J = rorPose(s, 0, true);
      for (const [i, Ar] of e.arms.entries()) { const El = i ? J.el1 : J.el0; diff = Math.max(diff, Math.hypot(Ar.el.position.x - El[0], Ar.el.position.y - El[1], Ar.el.position.z - El[2])); }
      for (const [i, L] of e.legs.entries()) { const K = i ? J.kn1 : J.kn0; diff = Math.max(diff, Math.hypot(L.knee.position.x - K[0], L.knee.position.y - K[1], L.knee.position.z - K[2])); }
      // en ny pose bygger inte om kroppen
      const e0 = e; s.pose = 'sit'; s.seatZ = 20; R.time += .3; f3Sim(s, 0, 0); if (F3.sims.get(s.id) !== e0) diff = 99;
    }
    F3.scene = keep;
    return { nya, gamla, okand, diff };
  }, [...anims]);
  console.log(`3. anim i koden: ${r3.nya.length} med rörelse`);
  if (r3.okand.length) { console.log('   utan rörelse: ' + r3.okand.join(' ')); fail = true; }
  console.log(`   2D och 3D: största skillnad i led ${r3.diff.toFixed(3)} ${r3.diff < .001 ? 'OK' : 'FEL (eller byggdes om)'}`); if (r3.diff >= .001) fail = true;

  // ---- 4. sparfilen: inget nytt hamnar i G -----------------------------------------------------------
  const r4 = await p.evaluate(() => {
    const keys = s => Object.keys(s).sort().join(','), fore = G.sims.map(keys);
    for (const s of G.sims) { for (let k = 0; k < 10; k++) { R.time += .05; ROR.real = true; ROR.z = 0; const c = document.createElement('canvas').getContext('2d'); drawSim(c, s, 50, 50, 1); } }
    const json = JSON.stringify(G);
    return { ny: G.sims.map(keys).filter((k, i) => k !== fore[i]).length, ror: /"_ror|"ror[A-Z]|"_z0"/.test(json) };
  });
  console.log(`4. sparfilen: ${r4.ny || r4.ror ? 'FEL, nya fält' : 'OK, inga nya fält'}`); if (r4.ny || r4.ror) fail = true;

  // ---- 5. prestanda: att rita 300 figurer, gamla mot nya ----------------------------------------------
  const r5 = await p.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 800; const c = cv.getContext('2d');
    const figs = []; for (let i = 0; i < 300; i++) { const f = provFig(['barn', 'ung', 'vuxen', 'aldre'][i % 4], i % 2 ? 'f' : 'm', i % 3); f.anim = ['walk', null, 'talk', 'cook', 'eat', null][i % 6]; f.dir = [[1, 0], [0, 1], [0, -1], [-1, 0]][i % 4]; f.x = i % 20; f.y = (i / 20) | 0; if (f.anim === 'walk') f.path = [[99, 0]]; figs.push(f); }
    const mät = (fn, n) => { const t0 = performance.now(); for (let k = 0; k < n; k++) { R.time += 1 / 60; for (const f of figs) { if (f.anim === 'walk') f.x += .04; fn(f); } } return (performance.now() - t0) / n; };
    const gam = f => drawSimGammal(c, f, 100, 100, 1), ny = f => { ROR.real = true; ROR.z = 0; drawSim(c, f, 100, 100, 1); };
    mät(gam, 5); mät(ny, 5);
    let a = 0, b = 0; for (let r = 0; r < 3; r++) { a += mät(gam, 10); b += mät(ny, 10); }
    return { gam: a / 3, ny: b / 3 };
  });
  console.log(`5. 300 figurer per bild: gamla ${r5.gam.toFixed(2)} ms, nya ${r5.ny.toFixed(2)} ms (${((r5.ny / r5.gam - 1) * 100).toFixed(0)} %)`);

  // ---- 6. översiktsbilder: 6 bilder per rörelse och riktning (2D och 3D) -------------------------------
  for (const dim of ['2d', '3d']) {
    const url = await p.evaluate(dim => {
      const M = Object.keys(PROV.SCENER), DIRS = PROV.DIRS, cw = 150, ch = 150, n = 6; PROV.folj = true;
      const sheet = document.createElement('canvas'); sheet.width = 110 + DIRS.length * n * cw; sheet.height = 30 + M.length * ch; const c = sheet.getContext('2d');
      c.fillStyle = '#fff'; c.fillRect(0, 0, sheet.width, sheet.height); c.font = '600 14px sans-serif'; c.fillStyle = '#333';
      DIRS.forEach(([nm], j) => c.fillText(nm, 110 + j * n * cw + 6, 20));
      const tmp = document.createElement('canvas'); tmp.width = cw; tmp.height = ch; const tc = tmp.getContext('2d');
      M.forEach((m, i) => {
        c.fillStyle = '#333'; c.fillText(PROV.RORELSER[m], 6, 30 + i * ch + ch / 2);
        DIRS.forEach(([, d], j) => {
          provSatt(m, m === 'kram' && j === 1 ? 'vuxen+barn' : 'vuxen', d);
          const P = PROV.SCENER[m].P; let t = 0;
          for (let k = 0; k < n; k++) {
            const mål = P * (k + .5) / n; while (t < mål) { provSteg(1 / 60); t += 1 / 60; }
            const X = 110 + (j * n + k) * cw, Y = 30 + i * ch;
            if (dim === '2d') { provRita2D(tc, cw, ch, true, 1.5); c.drawImage(tmp, X, Y); }
            else { const src = provRita3D(cw, ch, true, 1.5); if (src) c.drawImage(src, X, Y); }
            c.strokeStyle = '#ddd'; c.strokeRect(X, Y, cw, ch);
          }
        });
      });
      return sheet.toDataURL();
    }, dim);
    fs.writeFileSync(path.join(UT, `rorelser-${dim}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('6. översikt: tools/test/ut/rorelser-2d.png och rorelser-3d.png');
  // före och efter: samma ögonblick ritat gammalt och nytt, i 2D och 3D
  const fe = await p.evaluate(() => {
    PROV.folj = false;
    const rader = [['sta', 3, 0], ['ga', 1.1, 0], ['sitta', 2.6, 1], ['kram', 2.4, 0], ['kram', 2.4, 2], ['kyss', 2.4, 1], ['laga', 3, 0], ['prata', 1.5, 0]], cw = 230, ch = 200;
    const sheet = document.createElement('canvas'); sheet.width = 120 + cw * 4; sheet.height = 30 + rader.length * ch; const c = sheet.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, sheet.width, sheet.height); c.font = '600 14px sans-serif'; c.fillStyle = '#333';
    ['2D gammal', '2D ny', '3D gammal', '3D ny'].forEach((t, i) => c.fillText(t, 120 + i * cw + 8, 20));
    const tmp = document.createElement('canvas'); tmp.width = cw; tmp.height = ch; const tc = tmp.getContext('2d');
    rader.forEach(([m, t0, di], i) => {
      provSatt(m, 'vuxen', PROV.DIRS[di][1]); PROV.folj = m === 'ga'; let t = 0; while (t < t0) { provSteg(1 / 60); t += 1 / 60; }
      c.fillStyle = '#333'; c.fillText(PROV.RORELSER[m], 6, 30 + i * ch + ch / 2); c.font = '12px sans-serif'; c.fillText(PROV.DIRS[di][0], 6, 48 + i * ch + ch / 2); c.font = '600 14px sans-serif';
      [false, true].forEach((ny, k) => { provRita2D(tc, cw, ch, ny, 2.2); c.drawImage(tmp, 120 + k * cw, 30 + i * ch); const src = provRita3D(cw, ch, ny, 2.2); if (src) c.drawImage(src, 120 + (2 + k) * cw, 30 + i * ch); });
      for (let k = 0; k < 4; k++) { c.strokeStyle = '#ddd'; c.strokeRect(120 + k * cw, 30 + i * ch, cw, ch); }
    });
    return sheet.toDataURL();
  });
  fs.writeFileSync(path.join(UT, 'rorelser-fore-efter.png'), Buffer.from(fe.split(',')[1], 'base64'));
  console.log('   före och efter: tools/test/ut/rorelser-fore-efter.png');

  console.log(errs.length ? 'FEL: ' + [...new Set(errs)].slice(0, 6).join('\n') : 'Inga konsolfel');
  if (errs.length) fail = true;
  await b.close(); srv.close();
  process.exitCode = fail ? 1 : 0;
})();
