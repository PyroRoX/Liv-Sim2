// Ett fordon i 3D (förstapersonsvyn) framifrån, från sidan och bakifrån, dag och natt.
// Kör: node tools/test/fordon3d.js <sort>   (t.ex. buss). Bilder: tools/test/ut/f3_*.png
const { starta } = require('./spel');
(async () => {
  const kind = process.argv[2] || 'buss', S = await starta({ vp: { width: 900, height: 560 } }), p = S.p;
  await p.evaluate(kind => {
    const a = hh()[0]; G.sel = a.id; GFX.fp = true; window._pos = [0, 0, 1, 0];
    window._fc = TR.cars.find(c => c.kind === kind) || trSpawn(kind, trLane(0, RY[0], -1), { stops: [] });
    setInterval(() => { const a = hh()[0], c = window._fc; if (c) { c.v = 0; c.dwell = 99; c.blink = 'L'; } [a.x, a.y] = window._pos; a.dir = [window._pos[2], window._pos[3]]; a.cur = null; a.q = []; a.anim = null; a.pose = 'stand'; FPV.yaw = Math.atan2(window._pos[3], window._pos[2]); FPV.look = -.12; }, 20);
  }, kind);
  await p.waitForFunction(() => F3.ready || F3.failed, null, { timeout: 20000 }).catch(() => {});
  for (const [nm, dx, dy, h] of [['fram', 9, 4, 12], ['sida', 0, 9, 12], ['bak', -10, 4, 12], ['natt_fram', 9, 4, 22], ['natt_bak', -10, 4, 22]]) {
    await p.evaluate(([dx, dy, h]) => { G.t = Math.floor(G.t / 1440) * 1440 + h * 60; const c = window._fc, L = c.L, d = L.dir, x = L.v ? L.c : c.p, y = L.v ? c.p : L.c;
      const fx = L.v ? x + dy : x + d * dx, fy = L.v ? y + d * dx : y + dy, l = Math.hypot(fx - x, fy - y); window._pos = [fx, fy, (x - fx) / l, (y - fy) / l]; }, [dx, dy, h]);
    await p.waitForTimeout(1300); await S.bild('f3_' + nm);
  }
  console.log(await p.evaluate(kind => { const arr = F3W.pool.get('M:' + kind) || F3W.pool.get('T:' + kind) || [], o = {}; if (arr[0]) arr[0].traverse(n => { if (n.userData.lamp) o[n.userData.lamp] = '#' + n.material.color.clone().convertLinearToSRGB().getHexString(); }); return JSON.stringify({ iVyn: arr.length, lampor: o }); }, kind));
  process.exitCode = await S.klar() ? 1 : 0;
})();
