// Jämför bilarnas sprites (img/cars*.png + js/carsprites.js, även personbilarnas lager) med en tidigare commit, pixel för pixel.
// Visar vilka bilar och riktningar som ändrats, lagts till eller tagits bort, och om lamporna ändrats.
// Kör: node tools/test/sprites.js [commit]   (standard: HEAD, dvs. jämför arbetskopian med senaste commit)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), ref = process.argv[2] || 'HEAD';
function paeth(a, b, c) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
// PNG-läsare (RGB/RGBA 8 bit, som carsprites skriver)
function png2(buf) {
  let p = 8, w, h, ct, idat = [];
  while (p + 8 <= buf.length) { const len = buf.readUInt32BE(p), t = buf.toString('ascii', p + 4, p + 8), d = buf.slice(p + 8, p + 8 + len); if (t === 'IEND') break; if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (t === 'IDAT') idat.push(d); p += 12 + len; }
  const bpp = { 2: 3, 6: 4 }[ct], raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, out = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], s = y * (st + 1) + 1, o = y * st;
    for (let x = 0; x < st; x++) {
      const a = x >= bpp ? out[o + x - bpp] : 0, b = y ? out[o - st + x] : 0, c = x >= bpp && y ? out[o - st + x - bpp] : 0, v = raw[s + x];
      out[o + x] = (v + (f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? paeth(a, b, c) : 0)) & 255;
    }
  }
  return { w, bpp, px: out };
}
const meta = src => {
  const S = JSON.parse(src.match(/const CAR_SPRITES = (\{.*?\});/)[1]), Lg = src.match(/const CAR_LAGER = (\{.*?\});\n/);
  // lagren räknas som egna bilder: kropp:lager
  if (Lg) for (const [id, D] of Object.entries(JSON.parse(Lg[1]))) for (const [d, Ls] of Object.entries(D)) for (const [n, r] of Object.entries(Ls)) (S[id + ':' + n] = S[id + ':' + n] || {})[d] = r;
  return { S, L: JSON.parse(src.match(/const CAR_LAMPS = (\{.*\});/)[1]), n: +((src.match(/const CAR_SHEETS = (\d+)/) || [0, 1])[1]) };
};
const git = f => execSync(`git show ${ref}:${f}`, { cwd: ROOT, maxBuffer: 1 << 28 });
const O = meta(git('js/carsprites.js').toString()), N = meta(fs.readFileSync(path.join(ROOT, 'js/carsprites.js'), 'utf8'));
const ark = i => i ? `img/cars${i + 1}.png` : 'img/cars.png';
const A = Array.from({ length: O.n }, (_, i) => png2(git(ark(i)))), B = Array.from({ length: N.n }, (_, i) => png2(fs.readFileSync(path.join(ROOT, ark(i)))));
const crop = (Is, [x, y, w, h, , , si]) => { const I = Is[si || 0]; const o = []; for (let r = 0; r < h; r++) o.push(I.px.slice(((y + r) * I.w + x) * I.bpp, ((y + r) * I.w + x + w) * I.bpp)); return Buffer.concat(o); };
const ändrade = [], nya = [], borta = [], lampor = [];
for (const id of new Set([...Object.keys(O.S), ...Object.keys(N.S)])) {
  if (!N.S[id]) { borta.push(id); continue; } if (!O.S[id]) { nya.push(id); continue; }
  for (const d of Object.keys(N.S[id])) { const a = O.S[id][d], b = N.S[id][d]; if (!a || a[2] !== b[2] || a[3] !== b[3] || a[4] !== b[4] || a[5] !== b[5] || !crop(A, a).equals(crop(B, b))) ändrade.push(id + ':' + d); }
  if (JSON.stringify(O.L[id]) !== JSON.stringify(N.L[id])) lampor.push(id);
}
console.log('jämfört med', ref);
console.log('nya:', nya.join(', ') || '–'); console.log('borttagna:', borta.join(', ') || '–');
console.log('ändrade bilder:', ändrade.join(', ') || '–'); console.log('ändrade lampor:', lampor.join(', ') || '–');
