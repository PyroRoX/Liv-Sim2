// De nya figurerna i 3D-vyn (js/fp3sim.js) bredvid samma figur i 2D: alla åldrar och kön, framifrån och bakifrån,
// stående, gående och sittande, närbild på huvudena och alla frisyrer och hattar. Letar konsolfel och NaN.
// Kör: node tools/test/figur3d.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.join(__dirname, '..', '..'), UT = path.join(__dirname, 'ut');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
(async () => {
  fs.mkdirSync(UT, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 900, height: 600 }, serviceWorkers: 'block' });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/sw\.js|favicon|404/.test(m.text())) errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForTimeout(800);
  await p.evaluate(() => { const i = document.getElementById('intro'); if (i) i.remove(); localStorage.setItem('livsim2-help', '1'); closeModal(); newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen'), newSimDraft('f', 'vuxen')] }); });
  await p.addScriptTag({ url: 'tools/rorelseprov/scen.js' });
  await p.evaluate(() => f3Load());
  await p.waitForFunction(() => provKlar3D(), null, { timeout: 30000 }).catch(() => errs.push('3D-vyn laddades inte'));
  const r = await p.evaluate(() => {
    const RAD = [['barn', 'm'], ['barn', 'f'], ['tonaring', 'm'], ['tonaring', 'f'], ['ung', 'm'], ['ung', 'f'], ['vuxen', 'm'], ['vuxen', 'f'], ['aldre', 'm'], ['aldre', 'f']];
    const KOL = [['stand', [1, 0]], ['stand', [-1, 0]], ['walk', [0, 1]], ['sit', [1, 0]], ['stand', [0, -1]]];
    const cw = 150, ch = 190, out = document.createElement('canvas'); out.width = 90 + cw * KOL.length * 2; out.height = 24 + ch * RAD.length;
    const c = out.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height); c.font = '13px sans-serif'; c.fillStyle = '#333';
    const tmp = document.createElement('canvas'); tmp.width = cw; tmp.height = ch; const tc = tmp.getContext('2d');
    let nan = 0;
    RAD.forEach(([st, sx], i) => {
      c.fillText(st + ' ' + sx, 6, 24 + i * ch + ch / 2);
      KOL.forEach(([po, d], j) => {
        PROV.ny = []; PROV.gam = []; PROV.mobler = po === 'sit' ? [{ k: 'stol', x: 0, y: 0 }] : [];
        const f = provFig(st, sx, i); f.dir = d; if (po === 'walk') { f.anim = 'walk'; f.path = [[0, 0], [0, 3]]; } if (po === 'sit') { f.pose = 'sit'; f.seatZ = 19; }
        PROV.ny.push(f); for (const e of F3.sims.values()) { e.root.visible = false; if (e.blob) e.blob.visible = false; } provInit3D(); provMobler3D(); R.time = 1.3;
        tc.setTransform(1, 0, 0, 1, 0, 0); tc.fillStyle = '#efeae2'; tc.fillRect(0, 0, cw, ch); tc.setTransform(2.2, 0, 0, 2.2, cw / 2, ch * .8); tc.lineJoin = tc.lineCap = 'round';
        if (po === 'sit') drawBox(tc, -.22, -.22, 0, .22, .22, 19, '#b9895a');
        drawSim(tc, f, 0, 0, 1);
        c.drawImage(tmp, 90 + j * 2 * cw, 24 + i * ch);
        const src = provRita3D(cw, ch, true, 2.2); if (src) c.drawImage(src, 90 + (j * 2 + 1) * cw, 24 + i * ch);
        const e = F3.sims.get(f.id); if (e) e.root.traverse(n => { if (n.position && [n.position.x, n.position.y, n.position.z].some(v => !isFinite(v))) nan++; });
      });
    });
    KOL.forEach(([po, d], j) => { c.fillText(`${po} ${d}: 2D | 3D`, 90 + j * 2 * cw + 8, 16); });
    // närbild på huvudena: framifrån åt höger, åt vänster och bakifrån (beskärs vid hjässan, marken göms)
    const hw = 130, hh = 130, H = document.createElement('canvas'); H.width = 60 + hw * 6; H.height = hh * RAD.length; const hc = H.getContext('2d');
    hc.fillStyle = '#fff'; hc.fillRect(0, 0, H.width, H.height);
    const golv = PROV.sc3.children.filter(n => n.isMesh || n.type === 'GridHelper'); golv.forEach(n => { n.visible = false; });
    const topp = cv => { const W = cv.width, d = cv.getContext('2d', { willReadFrequently: true }) || null; let x2 = d; if (!x2) { const t = document.createElement('canvas'); t.width = W; t.height = cv.height; x2 = t.getContext('2d'); x2.drawImage(cv, 0, 0); } const D = x2.getImageData(0, 0, W, cv.height).data; for (let y = 0; y < cv.height; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(D[i] - 239) + Math.abs(D[i + 1] - 234) + Math.abs(D[i + 2] - 226) > 40) return y; } return 0; };
    const big = document.createElement('canvas'); big.width = 300; big.height = 600; const bc = big.getContext('2d', { willReadFrequently: true });
    RAD.forEach(([st, sx], i) => [[1, 0], [0, 1], [-1, 0]].forEach((d, j) => {
      PROV.ny = []; PROV.mobler = []; const f = provFig(st, sx, i); f.dir = d; PROV.ny.push(f);
      for (const e of F3.sims.values()) { e.root.visible = false; if (e.blob) e.blob.visible = false; } provMobler3D(); R.time = 1.3;
      bc.setTransform(1, 0, 0, 1, 0, 0); bc.fillStyle = '#efeae2'; bc.fillRect(0, 0, 300, 600); bc.setTransform(6, 0, 0, 6, 150, 560); bc.lineJoin = bc.lineCap = 'round'; drawSim(bc, f, 0, 0, 1);
      bc.setTransform(1, 0, 0, 1, 0, 0); const y2 = topp(big); hc.drawImage(big, 150 - hw / 2, y2 - 4, hw, hh, 60 + j * 2 * hw, i * hh, hw, hh);
      const src = provRita3D(300, 600, true, 6);
      if (src) { bc.drawImage(src, 0, 0); const y3 = topp(big); hc.drawImage(big, 150 - hw / 2, y3 - 4, hw, hh, 60 + (j * 2 + 1) * hw, i * hh, hw, hh); }
      hc.fillStyle = '#333'; hc.fillText(st + ' ' + sx, 4, i * hh + 60);
    }));
    golv.forEach(n => { n.visible = true; });
    return { nan, url: out.toDataURL('image/png'), huv: H.toDataURL('image/png') };
  });
  // alla frisyrer (och hattar) på samma huvud: 2D framifrån, 3D framifrån, från sidan och bakifrån
  const fr = await p.evaluate(() => {
    const hw = 120, hh = 120, lista = [...HAIRS.map(h => [h[0], '']), ['kort', 'mossa'], ['lang', 'keps'], ['hast', 'hatt'], ['lockigt', 'solhatt'], ['page', 'harband'], ['kort', 'basker'], ['lang', 'blomkrans']];
    const per = 8, rader = Math.ceil(lista.length / per), H = document.createElement('canvas'); H.width = per * hw * 4; H.height = rader * (hh + 16); const hc = H.getContext('2d');
    hc.fillStyle = '#fff'; hc.fillRect(0, 0, H.width, H.height); hc.font = '12px sans-serif';
    const golv = PROV.sc3.children.filter(n => n.isMesh || n.type === 'GridHelper'); golv.forEach(n => { n.visible = false; });
    const big = document.createElement('canvas'); big.width = 300; big.height = 600; const bc = big.getContext('2d', { willReadFrequently: true });
    const topp = () => { const D = bc.getImageData(0, 0, 300, 600).data; for (let y = 0; y < 600; y++) for (let x = 0; x < 300; x++) { const i = (y * 300 + x) * 4; if (Math.abs(D[i] - 239) + Math.abs(D[i + 1] - 234) + Math.abs(D[i + 2] - 226) > 40) return y; } return 0; };
    lista.forEach(([har, hatt], n) => {
      const X = (n % per) * hw * 4, Y = Math.floor(n / per) * (hh + 16);
      [[1, 0, 0], [1, 0, 1], [0, -1, 1], [-1, 0, 1]].forEach(([dx, dy, tre], j) => {
        PROV.ny = []; PROV.mobler = []; const f = provFig('vuxen', n % 2 ? 'f' : 'm', 0); f.look.hair = har; f.look.hat = hatt; f.look.hc = 3; f.look.beard = ''; f.look.glasses = 0; f.dir = [dx, dy]; PROV.ny.push(f);
        for (const e of F3.sims.values()) { e.root.visible = false; if (e.blob) e.blob.visible = false; }
        bc.setTransform(1, 0, 0, 1, 0, 0); bc.fillStyle = '#efeae2'; bc.fillRect(0, 0, 300, 600);
        if (!tre) { bc.setTransform(6, 0, 0, 6, 150, 560); bc.lineJoin = bc.lineCap = 'round'; drawSim(bc, f, 0, 0, 1); bc.setTransform(1, 0, 0, 1, 0, 0); }
        else { const src = provRita3D(300, 600, true, 6); if (src) bc.drawImage(src, 0, 0); }
        const y2 = topp(); hc.drawImage(big, 150 - hw / 2, Math.max(0, y2 - 6), hw, hh, X + j * hw, Y + 16, hw, hh);
      });
      hc.fillStyle = '#333'; hc.fillText(har + (hatt ? ' + ' + hatt : ''), X + 4, Y + 12);
    });
    golv.forEach(n => { n.visible = true; });
    return H.toDataURL('image/png');
  });
  fs.writeFileSync(path.join(UT, 'figur3d-frisyrer.png'), Buffer.from(fr.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(UT, 'figur3d.png'), Buffer.from(r.url.split(',')[1], 'base64')); fs.writeFileSync(path.join(UT, 'figur3d-huvud.png'), Buffer.from(r.huv.split(',')[1], 'base64'));
  console.log(`NaN i 3D: ${r.nan ? r.nan + ' FEL' : 'inga'}`); console.log(errs.length ? 'Konsolfel:\n' + [...new Set(errs)].slice(0, 6).join('\n') : 'Inga konsolfel'); console.log('Bilder: tools/test/ut/figur3d.png, figur3d-huvud.png och figur3d-frisyrer.png');
  await b.close(); srv.close(); process.exit(errs.length || r.nan ? 1 : 0);
})();
