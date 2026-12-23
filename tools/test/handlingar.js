// Varje handling vid sin riktiga möbel i spelet: figuren använder möbeln på en tom tomt, och en bild tas
// i 2D (inzoomat) och i 3D från sidan. Skriver också möbelns mått i figurens enheter (höjd per 2 enheter framåt,
// avstånd framåt per 4 enheters höjd) och var händerna är, för att ställa in rörelserna i rorelsedata.js.
// Kör: node tools/test/handlingar.js ["möbel/handling möbel/handling ..."]   bilder: tools/test/ut/handlingar/
const { starta, UT } = require('./spel'), fs = require('fs'), path = require('path');
const FALL = (process.argv[2] || 'matbord/ata dator/skriva piano/piano gitarr/gitarr trumset/trumma drejskiva/dreja arkad/arkad biljard/biljard teleskop/stjarnor staffli/mala lasfatolj/las_fatolj odlingslada/odla symaskin/sy sminkbord/sminka mikro/mikra tvattmaskin/tvatta_klader motionscykel/cykla hantlar/lyfta bankpress/lyfta boxsack/boxas karaoke/sjunga bakugn/baka tv/tvspel spis/laga').split(' ');
const OUT = path.join(UT, 'handlingar') + '/'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const T = await starta({ vp: { width: 700, height: 700 } }), p = T.p;
  await p.evaluate(() => { G.money = 1e6; G.objs = []; for (const A of [G.lot.hw, G.lot.vw]) for (const r of A) for (let i = 0; i < r.length; i++) r[i] = 0; worldDirty = true; R.roomVer = (R.roomVer || 0) + 1; if (typeof roomsDirty !== 'undefined') roomsDirty = true; });
  for (const fall of FALL) {
    const [t, it] = fall.split('/');
    const r = await p.evaluate(([t, it]) => { window._r = 1;
      const s = hh()[0]; GFX.fp = false;
      for (const k in s.needs) s.needs[k] = 90; s.queue = []; s.cur = null; s.anim = 'idle'; s.pose = 'stand';
      if (window._o) G.objs = G.objs.filter(o => o !== window._o && o !== window._o2);
      const best = [Math.floor(W / 2) - 1, Math.floor(LOT_H / 2) - 1];
      const o = window._o = addObj(t, best[0], best[1], window._r || 0, 0); o.grow = 100;
      s.x = best[0] + .5; s.y = best[1] + 2.5;
      if (it === 'stjarnor') G.t = Math.floor(G.t / 1440) * 1440 + 23 * 60; else G.t = Math.floor(G.t / 1440) * 1440 + 12 * 60;
      if (it === 'ata') { window._o2 = addObj('stol', best[0] + 1, best[1], 3, 0); s.carry = { k: 'plate', q: 50 }; queue(s, A.eat(), true); } else
      queue(s, A.use(o, it), true);
      for (let k = 0; k < 600; k++) { simStep(.05); if (s.cur && s.cur.k !== 'walk' && s.anim !== 'walk' && k > 20 && (s.x - o.x) ** 2 + (s.y - o.y) ** 2 < 9) break; }
      for (let k = 0; k < 30; k++) simStep(.05);
      const [px, py] = iso(s.x + (s.gx || 0), s.y + (s.gy || 0), 0); R.cam.x = px; R.cam.y = py - 30; R.cam.z = 2.6; R.camT = null; R.follow = null;
      return [s.anim, s.pose, s.cur && s.cur.k, Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, s.dir.join(',')].join(' ');
    }, [t, it]);
    console.log(fall, r);
    await p.waitForTimeout(250);
    await p.screenshot({ path: OUT + t + '-' + it + '-2d.png', clip: { x: 210, y: 150, width: 280, height: 330 } });
    await p.evaluate(() => { GFX.fp = true; f3Load(); });
    await p.waitForFunction(() => F3.ready || F3.failed, null, { timeout: 20000 }); await p.waitForTimeout(700);
    const [url, mat] = await p.evaluate(() => {
      const s = hh()[0]; F3.seatZ && F3.seatZ.clear(); f3Obj(window._o, null); if (window._o2 && G.objs.includes(window._o2)) f3Obj(window._o2, null); { const e = F3.sims.get(s.id); if (e) e.yaw = null; } for (let k = 0; k < 40; k++) { R.time += .025; f3Sim(s, s.x, s.y); } const d = s.dir, n = Math.hypot(d[0], d[1]) || 1, dx = d[0] / n, dy = d[1] / n;
      const x = s.x + (s.gx || 0), y = s.y + (s.gy || 0), sx = -dy, sy = dx, cx = x + dx * .35, cy = y + dy * .35;
      F3.R.setSize(360, 420, false); F3.cam.aspect = 360 / 420; F3.cam.fov = 45; F3.cam.updateProjectionMatrix();
      F3.cam.position.set(cx + sx * 2.6, 1.05, cy + sy * 2.6); F3.cam.lookAt(cx, .72, cy); F3.R.render(F3.scene, F3.cam);
      // mät möbeln i figurens enheter: framåt (z) och höjd (y) från figurens fotpunkt
      { const g = F3.objs.get(window._o.id).g, St = (STAGES[s.stage] || {}).s || 1, J = rorPose(s, s.pose === 'sit' ? f3SeatZ(s) : 0, true), z0 = J.wz, rc = new THREE.Raycaster(); g.updateMatrixWorld(true);
        const wx = J.wx, wy = J.wy, U = TZ / St, prof = [];
        for (let f = 0; f <= 44; f += 2) { rc.set(new THREE.Vector3(wx + dx * f / U, 3, wy + dy * f / U), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObject(g, true).find(h => !h.object.isSprite && !h.object.isLine); prof.push(h ? Math.round((h.point.y * TZ - z0) / St) : '.'); }
        const fr = []; for (let hy = 0; hy <= 60; hy += 4) { rc.set(new THREE.Vector3(wx, (z0 + hy * St) / TZ, wy), new THREE.Vector3(dx, 0, dy)); rc.far = 3; const h = rc.intersectObject(g, true).find(h => !h.object.isSprite && !h.object.isLine); fr.push(h ? Math.round(h.distance * U) : '.'); }
        const r = a => a.map(v => Math.round(v * 10) / 10).join(',');
        window._mat = 'dir ' + r(s.dir) + ' off ' + r([J.wx - s.x - (s.gx || 0), J.wy - s.y - (s.gy || 0)]) + ' höjd/2u: ' + prof.join(' ') + '\n     front/4h: ' + fr.join(' ') + '\n     z0 ' + Math.round(z0) + ' St ' + St + ' ha0 ' + r(J.ha0) + ' ha1 ' + r(J.ha1) + ' hip ' + r(J.hip) + ' sh0 ' + r(J.sh0); }
      const u = F3.R.domElement.toDataURL('image/png'); GFX.fp = false; return [u, window._mat];
    });
    console.log('     ' + mat); fs.writeFileSync(OUT + t + '-' + it + '-3d.png', Buffer.from(url.split(',')[1], 'base64')); await p.waitForTimeout(300);
  }
  process.exitCode = await T.klar() ? 1 : 0;
})();
