// Alla möbler (OBJ) ritade en och en i ett ark: tools/test/ut/mobler.png. Listar möbler som ger fel eller inte ritar något.
// Kör: node tools/test/mobler.js
const { starta } = require('./spel');
(async () => {
  const S = await starta({ vp: { width: 900, height: 600 } });
  const r = await S.p.evaluate(() => {
    const keys = Object.keys(OBJ), C = 16, cw = 150, ch = 150, cv = document.createElement('canvas');
    cv.width = C * cw; cv.height = Math.ceil(keys.length / C) * ch; const c = cv.getContext('2d'); c.fillStyle = '#eee'; c.fillRect(0, 0, cv.width, cv.height);
    const fel = [];
    keys.forEach((t, i) => {
      const D = OBJ[t]; const o = { id: 9000 + i, t, x: 0, y: 0, r: 0, c: 0 };
      c.save(); c.translate((i % C) * cw + cw / 2, Math.floor(i / C) * ch + ch * .72); const sc = Math.min(1, 2.6 / Math.max(D.w || 1, D.d || 1)); c.scale(sc, sc);
      const [cx, cy] = iso((D.w || 1) / 2, (D.d || 1) / 2); c.translate(-cx, -cy);
      try {
        if (D.draw === 'rug') paintRug(c, o, D.w || 1, D.d || 1, D.cols[0], lvOf(t));
        else { const B = Builder(o); (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[0]); for (const p of sortPrims(B.prims)) p.draw(c); if (!B.prims.length) fel.push(t + ': tom'); }
      } catch (e) { fel.push(t + ': ' + e.message); }
      c.restore(); c.fillStyle = '#333'; c.font = '11px sans-serif'; c.fillText(t.slice(0, 22), (i % C) * cw + 4, Math.floor(i / C) * ch + ch - 6);
    });
    return { url: cv.toDataURL(), n: keys.length, fel };
  });
  require('fs').writeFileSync(require('path').join(__dirname, 'ut', 'mobler.png'), Buffer.from(r.url.split(',')[1], 'base64'));
  console.log(r.n + " möbler", r.fel.length ? r.fel : "alla ritas");
  if (r.fel.length) process.exitCode = 1;
  if (await S.klar()) process.exitCode = 1;
})();
