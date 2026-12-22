// Alla möbler (OBJ) i 2D och 3D: varje färg och vridning ritas och kontrolleras.
//   fel: ritfel i 2D eller 3D, tom bild, delar utanför möbelns rutor (bara omgjorda möbler, se OMGJORD),
//   cirklar i djupordningen (2D), platta bilder i 3D (custom, bara effekter är tillåtna),
//   sitt- och liggytor och ytor (surf) i 3D jämfört med baslinjen i mobhojd.json.
// Kör: node tools/test/mobler.js [kategori|alla] [--bild] [--baslinje]
//   --bild      sparar översiktsbilder per kategori: tools/test/ut/mobler-<kategori>.png (2D och 3D bredvid varandra)
//   --baslinje  skriver om mobhojd.json från den här koden (görs bara när höjderna ska ändras med flit)
// Körs i tre delar parallellt.
const { starta, UT } = require('./spel'), path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const arg = process.argv.slice(2), KAT = arg.find(a => !a.startsWith('--')) || 'alla', BILD = arg.includes('--bild'), BAS = arg.includes('--baslinje');
const DEL = arg.find(a => a.startsWith('--del=')), HOJD = path.join(__dirname, 'mobhojd.json');
// ritfunktioner som är omgjorda med mobelform.js (delar utanför rutorna räknas som fel för dem)
const OMGJORD = ['bed', 'sofa', 'chair', 'stove', 'dresser', 'plant',
  'armchair', 'tv', 'stereo', 'bookshelf', 'coffeetable', 'aquarium', 'pouf', 'beanbag', 'rocker', 'tvbench', 'vitrine', 'stove2', 'fireplace', 'recordplayer', 'smalltv',
  'nightstand', 'wardrobe', 'vanity', 'mirror', 'trunk', 'hooks',
  'counter', 'sink', 'coffee', 'table', 'doilytable', 'fridge', 'oven', 'barstool', 'microwave', 'island', 'wallcab', 'backsplash',
  'toilet', 'shower', 'tub', 'basin', 'medcab', 'washer', 'towelrack', 'wallmirror', 'curtainshower',
  'palm', 'lamp', 'painting', 'sculpture', 'grave', 'grandclock', 'wallclock', 'lavalamp', 'cactus', 'floorvase', 'curtains', 'blinds', 'wallshelf', 'barelamp',
  'nailhook', 'threshold', 'trophy', 'heirloom', 'souvenir', 'alarm', 'growth', 'photos',
  'desk', 'easel', 'guitar', 'piano', 'grand', 'treadmill', 'chess', 'crib', 'toybox', 'castle', 'yogamat', 'weights', 'benchpress', 'exbike', 'punchbag',
  'drums', 'karaoke', 'pottery', 'crafttable', 'arcade', 'pool', 'telescope', 'readchair', 'sewing', 'drawtable', 'rockhorse', 'playtent',
  'petbowl', 'petbed', 'cattree', 'doghouse', 'bike', 'storeshelf', 'chestfreezer', 'hoop', 'lift', 'stairs', 'spiral',
  'tree', 'pine', 'bush', 'flowers', 'hedge', 'grill', 'bench', 'swing', 'mailbox', 'kiddiepool', 'trampoline', 'planter', 'birdtable', 'sunlounger', 'parasol',
  'firepit', 'birdbath', 'birch', 'oak', 'stump', 'fern', 'reed',
  'streetlamp', 'stall', 'pavilion', 'slide', 'sandbox', 'rope', 'clocktower', 'kiosk', 'icecart', 'cityfountain', 'fountain', 'pond', 'bin', 'hydrant',
  'utility', 'citymail', 'smLitter', 'smCabinet', 'smPlanter', 'signpost', 'wallsign', 'asign',
  'balcony', 'porch', 'housenr', 'walllamp', 'binshed', 'bikerack', 'stairwell', 'stairtop', 'aptdoor', 'mailboxes', 'nameboard', 'noticeboard',
  'barcounter', 'djbooth', 'speaker', 'dancefloor', 'stage', 'photobooth', 'pastrycase', 'checkout', 'cafetable', 'menuboard', 'lockers', 'sauna', 'libshelf', 'reception', 'globe', 'schooldesk', 'teacherdesk', 'blackboard', 'filecab', 'officedesk', 'cell', 'hospbed', 'examtable', 'waitbench', 'ivstand', 'screen', 'vending', 'shopshelf', 'fridgecase', 'clothesrack', 'icecase', 'flowerstand', 'salonchair', 'workbench', 'fuelpump', 'canopy', 'tires', 'airpump', 'carwash',
  'churchtower', 'gravestone', 'churchwall', 'gatepost', 'pew', 'altar', 'altarpiece', 'pulpit', 'organ', 'font', 'candlestand', 'memorialgrove'];
// möbler som med flit har en del utanför sina rutor (pallar och bänkar står där man sätter sig)
const UTANFOR_OK = ['sminkbord', 'dator', 'dator2', 'piano', 'flygel', 'schack', 'symaskin', 'ritbord', 'parasoll', 'macktak', 'biltvatt'];
// effekter som får vara platta bilder i 3D
const EFFEKT = ['heirloom', 'souvenir', 'shower', 'fireplace', 'firepit', 'fountain', 'cityfountain', 'pond', 'graffiti', 'stain', 'wallstain', 'dampstain', 'crackedtile', 'mess', 'smLitter'];

async function kor(del, n) {
  const S = await starta({ root: process.env.MOB_ROOT, vp: { width: 900, height: 700 } }), p = S.p;   // MOB_ROOT: kör mot en annan kopia (baslinjen)
  await p.evaluate(() => f3Load()); await p.waitForFunction(() => F3.ready || F3.failed, null, { timeout: 30000 });
  const r = await p.evaluate(([KAT, del, n, OMGJORD, EFFEKT, BILD, UTANFOR_OK]) => {
    const ids = Object.keys(OBJ).filter(t => KAT === 'alla' || OBJ[t].cat === KAT).filter((_, i) => i % n === del);
    const fel = [], var_ = [], hojd = {}, bilder = {};
    const rc = new THREE.Raycaster(); rc.camera = new THREE.PerspectiveCamera();
    const cv = document.createElement('canvas'); cv.width = cv.height = 260; const c = cv.getContext('2d');
    for (const t of ids) {
      const D = OBJ[t], w = D.w || 1, d = D.d || 1, omg = OMGJORD.includes(D.draw), fn = DRAW[D.draw] || DRAW.counter;
      if (D.draw === 'rug') continue;
      let sprites = 0, cirk = 0;
      for (let ci = 0; ci < D.cols.length; ci++) for (let r = 0; r < 4; r++) for (const on of D.el || D.lamp ? [0, 1] : [0]) {
        const o = { id: 9000, t, x: 0, y: 0, r, c: ci, on, water: 100 }, tag = `${t} färg ${ci} vridn ${r}${on ? ' på' : ''}`;
        // 2D
        let B; try { B = Builder(o); fn(B, o, D, D.cols[ci]); } catch (e) { fel.push(`${tag}: 2D ${e.message}`); continue; }
        if (!B.prims.length) { fel.push(`${tag}: 2D tom`); continue; }
        const [ow, od] = r & 1 ? [d, w] : [w, d];
        if (omg && !UTANFOR_OK.includes(t)) for (const q of B.prims) if (q.x0 < -.06 || q.y0 < -.06 || q.x1 > ow + .06 || q.y1 > od + .06) { fel.push(`${tag}: del utanför rutorna [${[q.x0, q.y0, q.x1, q.y1].map(v => v.toFixed(2))}]`); break; }
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 260, 260); c.translate(130, 180); const [cx, cy] = iso(ow / 2, od / 2); c.translate(-cx, -cy);
        try { for (const q of sortPrims(B.prims)) q.draw(c); } catch (e) { fel.push(`${tag}: 2D rita ${e.message}`); }
        const px = c.getImageData(0, 0, 260, 260).data; let fylld = 0; for (let i = 3; i < px.length; i += 16) if (px[i] > 20) fylld++;
        if (fylld < 8) fel.push(`${tag}: 2D bilden är tom`);
        // cirklar i djupordningen
        const L = B.prims, m = L.length, sb = L.map(screenBox), adj = L.map(() => []), ind = new Array(m).fill(0);
        for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { const A = sb[i], Bb = sb[j]; if (A[2] <= Bb[0] || Bb[2] <= A[0] || A[3] <= Bb[1] || Bb[3] <= A[1]) continue; if (before(L[i], L[j]) < 0) { adj[i].push(j); ind[j]++; } else { adj[j].push(i); ind[i]++; } }
        const st = []; let k = 0; for (let i = 0; i < m; i++) if (!ind[i]) st.push(i); while (st.length) { const i = st.pop(); k++; for (const j of adj[i]) if (!--ind[j]) st.push(j); }
        if (k < m && omg) cirk = (cirk || 0) + 1;
        // 3D
        let B3; try { B3 = Builder3(o); fn(B3, o, D, D.cols[ci]); } catch (e) { fel.push(`${tag}: 3D ${e.message}`); continue; }
        let mesh = 0; B3.group.traverse(x => { if (x.isMesh) mesh++; if (x.isSprite) sprites++; });
        if (!mesh && !B3.group.children.some(x => x.isSprite)) fel.push(`${tag}: 3D tom`);
        // höjder: sitt- och liggplatser och ytan, färg 0 och vridning 0
        if (ci === 0 && r === 0 && !on) {
          B3.group.updateMatrixWorld(true); const h = [];
          for (const sl of D.use || []) {
            if (sl.pose !== 'sit' && sl.pose !== 'lie') continue;
            const [x, y] = tf(o, sl.p[0], sl.p[1]), top = 80 / TZ; rc.set(new THREE.Vector3(x, top, y), new THREE.Vector3(0, -1, 0)); rc.far = top + .1;
            const hit = rc.intersectObject(B3.group, true).find(x => !x.object.isSprite && !x.object.isLine); h.push(sl.pose + ':' + (hit ? Math.round(hit.point.y * TZ) : '-'));
          }
          if (h.length) hojd[t] = h.join(',');
        }
        f3Dispose(B3.group);
      }
      if (cirk) var_.push(`${t}: delar i cirkel i 2D i ${cirk} lägen (bryts av cycleBreak, kontrollera bilden)`);
      if (sprites && !EFFEKT.includes(D.draw)) var_.push(`${t}: platt bild i 3D (${D.draw})`);
      // översiktsbild: 2D färg 0 och sista färgen
      if (BILD) {
        const ic = document.createElement('canvas'); ic.width = 240; ic.height = 200; const g = ic.getContext('2d'); g.fillStyle = '#efe9df'; g.fillRect(0, 0, 240, 200);
        const sc = Math.min(1.3, 2.4 / Math.max(w, d, 1));
        [[0, 0, .33, .55], [D.cols.length - 1, 1, .72, .9]].forEach(([ci, r, fx, fy]) => { const o = { id: 9100 + ci, t, x: 0, y: 0, r, c: ci, water: 100 }, [ow, od] = r & 1 ? [d, w] : [w, d];
          g.save(); g.translate(240 * fx, 200 * fy); g.scale(sc * .8, sc * .8); const [cx, cy] = iso(ow / 2, od / 2); g.translate(-cx, -cy); g.lineJoin = 'round'; g.lineCap = 'round';
          try { const B = Builder(o); fn(B, o, D, D.cols[ci]); for (const q of sortPrims(B.prims)) q.draw(g); } catch (e) { } g.restore(); });
        bilder[t] = ic.toDataURL();
      }
    }
    return { fel, var: var_, hojd, bilder, n: ids.length };
  }, [KAT, del, n, OMGJORD, EFFEKT, BILD, UTANFOR_OK]);
  // 3D-bilderna i spelets ljus (samma ljus som förstapersonsvyn på dagen)
  if (BILD) r.bilder3 = await p.evaluate(async ([ids]) => {
    const R3 = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R3.setSize(240, 200); R3.outputEncoding = THREE.sRGBEncoding; R3.setClearColor(0xdfe9f2);
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0xcfc4b4, .9)); const sun = new THREE.DirectionalLight(0xfff4e0, .55); sun.position.set(-6, 10, 4); sc.add(sun);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshLambertMaterial({ color: 0xd8c9b0 })); fl.rotation.x = -Math.PI / 2; fl.position.set(1, -.002, 1); sc.add(fl);
    const cam = new THREE.PerspectiveCamera(40, 1.2, .05, 60), ut = {};
    for (const t of ids) { const D = OBJ[t]; if (D.draw === 'rug') continue; const o = { id: 9200, t, x: 0, y: 0, r: 0, c: 0, water: 100 }, B = Builder3(o);
      try { (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[0]); } catch (e) { continue; }
      sc.add(B.group); B.group.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(B.group); if (bb.isEmpty()) { sc.remove(B.group); continue; }
      const ctr = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()), rad = Math.max(sz.x, sz.y, sz.z, .6);
      cam.position.set(ctr.x + rad * 1.1, ctr.y + rad, ctr.z + rad * 1.9); cam.lookAt(ctr); R3.render(sc, cam); ut[t] = R3.domElement.toDataURL(); sc.remove(B.group); f3Dispose(B.group); }
    R3.dispose(); return ut;
  }, [Object.keys(r.bilder)]);
  r.konsol = S.errs.slice(); await S.klar(); return r;
}

(async () => {
  if (DEL) { const [k, n] = DEL.slice(6).split('/').map(Number); const r = await kor(k, n); fs.writeFileSync(path.join(UT, `mobler-del${k}.json`), JSON.stringify(r)); return; }
  fs.mkdirSync(UT, { recursive: true });
  const N = 3, t0 = Date.now();
  await Promise.all(Array.from({ length: N }, (_, k) => new Promise(res => { const c = spawn(process.execPath, [__filename, KAT, `--del=${k}/${N}`, ...(BILD ? ['--bild'] : [])], { stdio: ['ignore', 'ignore', 'inherit'] }); c.on('exit', res); })));
  const R = { fel: [], var: [], hojd: {}, bilder: {}, bilder3: {}, n: 0, konsol: [] };
  for (let k = 0; k < N; k++) { const f = path.join(UT, `mobler-del${k}.json`); if (!fs.existsSync(f)) { R.fel.push(`del ${k} kördes inte klart`); continue; } const r = JSON.parse(fs.readFileSync(f)); fs.unlinkSync(f);
    R.fel.push(...r.fel); R.var.push(...r.var); Object.assign(R.hojd, r.hojd); Object.assign(R.bilder, r.bilder); Object.assign(R.bilder3, r.bilder3 || {}); R.n += r.n; R.konsol.push(...r.konsol); }
  // höjderna mot baslinjen
  if (BAS) { const old = fs.existsSync(HOJD) ? JSON.parse(fs.readFileSync(HOJD)) : {}; fs.writeFileSync(HOJD, JSON.stringify(Object.assign(old, R.hojd), null, 1)); console.log('baslinjen sparad:', Object.keys(R.hojd).length, 'möbler'); }
  else if (fs.existsSync(HOJD)) { const B = JSON.parse(fs.readFileSync(HOJD)); for (const [t, h] of Object.entries(R.hojd)) if (B[t] && B[t] !== h) {
    const a = B[t].split(','), b = h.split(','); if (a.some((x, i) => { const [pa, za] = x.split(':'), [pb, zb] = (b[i] || '').split(':'); return pa !== pb || Math.abs(+za - +zb) > 2 || isNaN(+zb) !== isNaN(+za); })) R.fel.push(`${t}: sitt-/liggyta ändrad ${B[t]} → ${h}`); } }
  // översiktsbilder per kategori
  if (BILD) {
    const S = await starta(), kats = {};
    for (const t of Object.keys(R.bilder)) { const c = await S.p.evaluate(t => OBJ[t].cat, t); (kats[c] = kats[c] || []).push(t); }
    for (const [kat, ids] of Object.entries(kats)) {
      const url = await S.p.evaluate(async ([ids, B2, B3]) => {
        const C = 3, cw = 480, ch = 222, cv = document.createElement('canvas'); cv.width = C * cw; cv.height = Math.ceil(ids.length / C) * ch; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
        const img = s => new Promise(r => { if (!s) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
        for (let i = 0; i < ids.length; i++) { const x = (i % C) * cw, y = Math.floor(i / C) * ch, a = await img(B2[ids[i]]), b = await img(B3[ids[i]]);
          if (a) c.drawImage(a, x, y); if (b) c.drawImage(b, x + 240, y); c.fillStyle = '#333'; c.font = '12px sans-serif'; c.fillText(`${ids[i]} – ${OBJ[ids[i]].n}`, x + 4, y + 214); }
        return cv.toDataURL(); }, [ids, R.bilder, R.bilder3]);
      const f = path.join(UT, `mobler-${kat}.png`); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f);
    }
    await S.klar();
  }
  const sek = ((Date.now() - t0) / 1000).toFixed(0);
  if (R.var.length) console.log(`varningar (${R.var.length}):\n  ` + R.var.slice(0, 30).join('\n  '));
  if (R.konsol.length) R.fel.push(...R.konsol.slice(0, 5).map(x => 'konsol: ' + x));
  console.log(`${R.n} möbler, alla färger och vridningar i 2D och 3D (${sek} s)`);
  console.log(R.fel.length ? `FEL (${R.fel.length}):\n  ` + R.fel.slice(0, 40).join('\n  ') : 'Inga fel');
  process.exitCode = R.fel.length ? 1 : 0;
})();
