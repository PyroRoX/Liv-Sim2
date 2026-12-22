// Före/efter för möbler: ritar möblerna i 2D och 3D från en äldre commit (före) och från arbetskopian (efter).
// Kör: node tools/test/mobjamfor.js sang1,soffa,stol2 [commit=HEAD] [namn]
// Bilden hamnar i tools/test/ut/mobjamfor[-namn].png. Varje rad: 2D före, 2D efter, 3D före, 3D efter (färg 0, och sista färgen i 2D).
const { starta, ROOT, UT } = require('./spel'), path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const IDS = (process.argv[2] || 'sang1').split(','), REF = process.argv[3] || 'HEAD', NAMN = process.argv[4] ? '-' + process.argv[4] : '';
const CELL = 300;

// körs i sidan: ritar möblerna och ger bilderna som dataURL
async function rita(p, ids) {
  await p.evaluate(() => { f3Load(); });
  await p.waitForFunction(() => F3.ready || F3.failed, null, { timeout: 30000 });
  return p.evaluate(([ids, CELL, ROT]) => {
    const ut = {};
    const R3 = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R3.setSize(CELL, CELL); R3.outputEncoding = THREE.sRGBEncoding; R3.setClearColor(0xeeeae4);
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0xcfc4b4, .9)); const sun = new THREE.DirectionalLight(0xfff4e0, .55); sun.position.set(-6, 10, 4); sc.add(sun);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshLambertMaterial({ color: 0xd8c9b0 })); floor.rotation.x = -Math.PI / 2; floor.position.set(1, -.002, 1); sc.add(floor);
    const cam = new THREE.PerspectiveCamera(40, 1, .05, 50);
    for (const t of ids) {
      const D = OBJ[t]; if (!D) { ut[t] = { fel: 'saknas' }; continue; }
      const w = D.w || 1, d = D.d || 1, r = {};
      // 2D: färg 0 och sista färgen, vridning 0 och 1
      const cv = document.createElement('canvas'); cv.width = CELL; cv.height = CELL; const c = cv.getContext('2d'); c.fillStyle = '#eeeae4'; c.fillRect(0, 0, CELL, CELL);
      const sc2 = Math.min(1.5, 2.2 / Math.max(w, d, 1));
      (ROT ? [[0, +ROT, .32, .5], [D.cols.length - 1, +ROT + 1, .7, .9]] : [[0, 0, .32, .5], [D.cols.length - 1, 1, .7, .9]]).forEach(([ci, rot, fx, fy]) => {
        const o = { id: 9100 + ci, t, x: 0, y: 0, r: rot, c: ci, water: 100 };
        c.save(); c.translate(CELL * fx, CELL * fy); c.scale(sc2 * 1.05, sc2 * 1.05); const [ow, od] = rot & 1 ? [d, w] : [w, d], [cx, cy] = iso(ow / 2, od / 2); c.translate(-cx, -cy); c.lineJoin = 'round'; c.lineCap = 'round';
        try { const B = Builder(o); (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[ci % D.cols.length]); for (const q of sortPrims(B.prims)) q.draw(c); } catch (e) { r.fel = e.message; }
        c.restore();
      });
      r.d2 = cv.toDataURL();
      // 3D
      const o = { id: 9200, t, x: 0, y: 0, r: +(ROT || 0), c: 0, water: 100 };
      const B = Builder3(o); try { (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[0]); } catch (e) { r.fel = e.message; }
      sc.add(B.group); B.group.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(B.group), ctr = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()), rad = Math.max(sz.x, sz.y, sz.z, .6);
      cam.position.set(ctr.x + rad * 1.1, ctr.y + rad * 1.0, ctr.z + rad * 1.9); cam.lookAt(ctr); R3.render(sc, cam);
      r.d3 = R3.domElement.toDataURL(); sc.remove(B.group);
      ut[t] = r;
    }
    R3.dispose(); return ut;
  }, [ids, CELL, +(process.env.ROT || 0)]);
}
(async () => {
  const wt = path.join(require('os').tmpdir(), 'livsim-fore');
  try { execSync(`git worktree remove --force ${wt}`, { cwd: ROOT, stdio: 'ignore' }); } catch (e) { }
  execSync(`git worktree add --detach ${wt} ${REF}`, { cwd: ROOT, stdio: 'ignore' });
  let fore, efter, fel = 0;
  try {
    const A = await starta({ root: wt }); fore = await rita(A.p, IDS); await A.klar();
    const Bs = await starta(); efter = await rita(Bs.p, IDS); fel = await Bs.klar();
  } finally { execSync(`git worktree remove --force ${wt}`, { cwd: ROOT, stdio: 'ignore' }); }
  // sätt ihop arket i en sida
  const S = await starta();
  const url = await S.p.evaluate(async ([IDS, fore, efter, CELL]) => {
    const cv = document.createElement('canvas'), lab = 110; cv.width = lab + CELL * 4; cv.height = 26 + IDS.length * CELL; const c = cv.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#333'; c.font = 'bold 14px sans-serif';
    ['2D före', '2D efter', '3D före', '3D efter'].forEach((t, i) => c.fillText(t, lab + i * CELL + 8, 18));
    const img = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
    for (let k = 0; k < IDS.length; k++) {
      const t = IDS[k], y = 26 + k * CELL; c.fillStyle = '#333'; c.font = '12px sans-serif'; c.fillText(t, 6, y + 20); c.fillText((OBJ[t] || {}).n || '', 6, y + 38);
      const L = [fore[t] && fore[t].d2, efter[t] && efter[t].d2, fore[t] && fore[t].d3, efter[t] && efter[t].d3];
      for (let i = 0; i < 4; i++) { const im = await img(L[i]); if (im) c.drawImage(im, lab + i * CELL, y); c.strokeStyle = '#ccc'; c.strokeRect(lab + i * CELL, y, CELL, CELL); }
    }
    return cv.toDataURL();
  }, [IDS, fore, efter, CELL]);
  await S.klar();
  const fil = path.join(UT, 'mobjamfor' + NAMN + '.png'); fs.writeFileSync(fil, Buffer.from(url.split(',')[1], 'base64')); console.log(fil);
  for (const t of IDS) if ((efter[t] || {}).fel) { console.log('fel', t, efter[t].fel); fel++; }
  process.exitCode = fel ? 1 : 0;
})();
