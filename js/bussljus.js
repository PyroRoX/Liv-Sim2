// Bussarnas öppna dörrar och tända destinationsskylt i 2D. Lägena kommer från lamporna i CAR_LAMPS (sorterna door och sign).
const BUSS_LJUS = { buss: { bred: 8, hog: 5.5 }, skolbuss: { ensam: 21, hog: 5, dorr: { px: [12.3, 45, .5], ny: [12.3, 45, -.5], pn: [16.5, 42.5, 0] } } };   // hur långt skylten når utanför lamppunkterna; dorr: halv bredd, halv höjd och lutning för en dörr med en enda lamppunkt
const BUSS_DORR = {};
// lamppunkterna i en dörr ligger i kolumner: hitta dörrarna och gör en fyrhörning av varje
function bussDorrHorn(id, key) {
  const nyckel = id + key; if (BUSS_DORR[nyckel]) return BUSS_DORR[nyckel];
  const kol = [];
  for (const [k, x, y, r] of CAR_LAMPS[id][key]) { if (k !== 'door') continue; let q = kol.find(o => Math.abs(o.x - x) < 1.5); if (!q) kol.push(q = { x, a: y, b: y, r }); q.a = Math.min(q.a, y); q.b = Math.max(q.b, y); }
  kol.sort((a, b) => a.x - b.x);
  const ut = []; let grupp = [];
  const klar = () => {
    if (grupp.length > 1) {
      const f = grupp[0], l = grupp[grupp.length - 1], halv = (l.x - f.x) / (grupp.length - 1) / 2, lut = (l.a - f.a) / (l.x - f.x), hy = 4.7;
      ut.push([[f.x - halv, f.a - lut * halv - hy], [l.x + halv, l.a + lut * halv - hy], [l.x + halv, l.b + lut * halv + hy], [f.x - halv, f.b - lut * halv + hy]]);
    }
    else if (grupp.length && BUSS_LJUS[id].dorr && BUSS_LJUS[id].dorr[key]) {
      const { x, a: y } = grupp[0], [w, h, lu] = BUSS_LJUS[id].dorr[key];
      ut.push([[x - w, y - h - lu * w], [x + w, y - h + lu * w], [x + w, y + h + lu * w], [x - w, y + h - lu * w]]);
    }
    grupp = [];
  };
  for (const q of kol) { if (grupp.length && q.x - grupp[grupp.length - 1].x > 15) klar(); grupp.push(q); }
  klar();
  return BUSS_DORR[nyckel] = ut;
}
function bussDorrar(c, id, key, px, py) {
  const natt = glow();
  for (const [a, b, d, e] of bussDorrHorn(id, key)) {
    const P = (u, v) => { const x0 = a[0] + (b[0] - a[0]) * u, y0 = a[1] + (b[1] - a[1]) * u, x1 = e[0] + (d[0] - e[0]) * u, y1 = e[1] + (d[1] - e[1]) * u; return [px + x0 + (x1 - x0) * v, py + y0 + (y1 - y0) * v]; };
    const ruta = (u0, v0, u1, v1, f) => { c.fillStyle = f; c.beginPath(); for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) c.lineTo(...P(u, v)); c.closePath(); c.fill(); };
    c.save();
    ruta(0, 0, 1, 1, natt ? '#ffdf9a' : '#3a3d45');            // bussens insida, tänd på natten
    ruta(0, .86, 1, 1, natt ? '#a98a5c' : '#575b64');          // golvet
    ruta(.47, .12, .53, .86, '#f2b632');                        // stången
    ruta(0, 0, .13, 1, '#1b1e24'); ruta(.87, 0, 1, 1, '#1b1e24'); // dörrbladen, vikta åt sidorna
    c.strokeStyle = '#14161b'; c.lineWidth = 1; c.beginPath(); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) c.lineTo(...P(u, v)); c.closePath(); c.stroke();
    c.restore();
  }
}
// skylten: samma bit av spriten läggs på igen som ljus, så att texten lyser när natten mörkar ner resten
function bussSkylt(c, id, key, px, py) {
  const L = CAR_LAMPS[id][key].filter(l => l[0] === 'sign' && l[3] > 1.2 && (id !== 'skolbuss' || l[3] > 5)).sort((a, b) => a[1] - b[1]), S = CAR_SPRITES[id][key]; if (!L.length || !S) return;
  const img = typeof carImg === 'function' ? carImg(S) : CAR_IMG; if (!img) return;
  const M = BUSS_LJUS[id], f = L[0], l = L[L.length - 1], lut = l[1] > f[1] ? (l[2] - f[2]) / (l[1] - f[1]) : key === 'pp' ? 0 : key[1] === 'x' ? -.5 : .5, w = L.length > 1 ? M.bred : M.ensam || M.hog, k = CAR_SPRITE_RES;
  const [sx, sy, sw, sh, ax, ay] = S;
  c.save(); c.beginPath();
  for (const [x, y] of [[f[1] - w, f[2] - lut * w - M.hog], [l[1] + w, l[2] + lut * w - M.hog], [l[1] + w, l[2] + lut * w + M.hog], [f[1] - w, f[2] - lut * w + M.hog]]) c.lineTo(px + x, py + y);
  c.closePath(); c.clip(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) c.drawImage(img, sx, sy, sw, sh, px - ax / k, py - ay / k, sw / k, sh / k);
  c.restore();
}
