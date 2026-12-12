// Förbereder en ny GLB-modell för spelet och visar det som behövs för att lägga in den.
// Kör: node tools/glb-forbered.js <in.glb> <tools/models/namn.glb> [--max 512] [--lampa material=Lampa_Halvljus ...]
//  - texturer (JPEG eller stora PNG) blir PNG med högst --max px bredd (verktygen läser bara PNG)
//  - --lampa döper om material så att lampKind känner igen dem (t.ex. red=Lampa_Bakljus)
//  - skriver ut mått, längsta axel, material, lampor och ett förslag på post i CARS/MODELS
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), inF = args[0], utF = args[1];
if (!inF || !utF) { console.log('Användning: node tools/glb-forbered.js <in.glb> <ut.glb> [--max 512] [--lampa mat=Namn ...]'); process.exit(1); }
const opt = { max: 512, lampa: {} };
for (let i = 2; i < args.length; i++) {
  if (args[i] === '--max') opt.max = +args[++i];
  else if (args[i] === '--lampa') { const [a, b] = args[++i].split('='); opt.lampa[a] = b; }
}
// lampKind hämtas från tools/carsprites.js så att reglerna bara finns på ett ställe
const lampKind = new Function(fs.readFileSync(path.join(__dirname, 'carsprites.js'), 'utf8').match(/function lampKind[\s\S]*?\n}\n/)[0] + 'return lampKind;')();

(async () => {
  const b = fs.readFileSync(inF), jl = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + jl).toString());
  const bo = 20 + jl, bin = b.slice(bo + 8, bo + 8 + b.readUInt32LE(bo));
  const viewBuf = v => bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  // material
  for (const m of j.materials || []) if (opt.lampa[m.name]) { console.log('döper om', m.name, '→', opt.lampa[m.name]); m.name = opt.lampa[m.name]; }
  // texturer via webbläsaren (avkodar JPEG/PNG, skalar ner, sparar PNG)
  const imgV = new Map((j.images || []).map((im, i) => [im.bufferView, i]));
  const nyBild = new Map();
  if (imgV.size) {
    const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage();
    for (const [bv, ii] of imgV) {
      const im = j.images[ii], data = viewBuf(j.bufferViews[bv]);
      const r = await pg.evaluate(async ([b64, mime, max]) => {
        const img = new Image(); img.src = `data:${mime};base64,${b64}`; await img.decode();
        const k = Math.min(1, max / img.width), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        return { w0: img.width, h0: img.height, w: cv.width, h: cv.height, url: cv.toDataURL('image/png') };
      }, [data.toString('base64'), im.mimeType || 'image/png', opt.max]);
      const png = Buffer.from(r.url.split(',')[1], 'base64');
      console.log(`textur ${ii}: ${im.mimeType || 'png'} ${r.w0}x${r.h0} (${(data.length / 1024).toFixed(0)} kB) → PNG ${r.w}x${r.h} (${(png.length / 1024).toFixed(0)} kB)`);
      im.mimeType = 'image/png'; nyBild.set(bv, png);
    }
    await br.close();
  }
  // bygg om binärdelen
  const delar = []; let off = 0;
  j.bufferViews = j.bufferViews.map((v, i) => {
    const d = nyBild.get(i) || viewBuf(v), pad = (4 - d.length % 4) % 4, nv = { ...v, byteOffset: off, byteLength: d.length };
    delar.push(d, Buffer.alloc(pad)); off += d.length + pad; return nv;
  });
  const nb = Buffer.concat(delar); j.buffers = [{ byteLength: nb.length }];
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
  const h = Buffer.alloc(12); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + nb.length, 8);
  const c1 = Buffer.alloc(8); c1.writeUInt32LE(js.length, 0); c1.writeUInt32LE(0x4E4F534A, 4);
  const c2 = Buffer.alloc(8); c2.writeUInt32LE(nb.length, 0); c2.writeUInt32LE(0x004E4942, 4);
  fs.writeFileSync(utF, Buffer.concat([h, c1, js, c2, nb]));

  // mått (nodernas egna förflyttningar räknas med, rotation/skala antas saknas) och lampor
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], lampor = [];
  for (const nd of j.nodes) {
    if (nd.mesh == null) continue; const t = nd.translation || [0, 0, 0];
    if (nd.rotation || nd.scale || nd.matrix) console.log('obs: noden', nd.name, 'har rotation/skala – måtten nedan är ungefärliga');
    for (const pr of j.meshes[nd.mesh].primitives) {
      const a = j.accessors[pr.attributes.POSITION];
      for (let e = 0; e < 3; e++) { mn[e] = Math.min(mn[e], a.min[e] + t[e]); mx[e] = Math.max(mx[e], a.max[e] + t[e]); }
      const m = j.materials[pr.material] || {}, k = lampKind(m);
      if (k) lampor.push({ mat: m.name, sort: k, c: [0, 1, 2].map(e => (a.min[e] + a.max[e]) / 2 + t[e]) });
    }
  }
  const dim = [0, 1, 2].map(e => mx[e] - mn[e]), front = dim[2] >= dim[0] ? 'z' : 'x', ax = front === 'z' ? 2 : 0;
  console.log('\nmått (m): X', dim[0].toFixed(2), 'Y (höjd)', dim[1].toFixed(2), 'Z', dim[2].toFixed(2), '→ längs', front.toUpperCase());
  console.log('material:', (j.materials || []).map(m => m.name + (m.emissiveFactor ? '*' : '') + (m.alphaMode && m.alphaMode !== 'OPAQUE' ? '/' + m.alphaMode : '') + (m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture ? '/tex' : '')).join(', '), '(* = lyser)');
  if (!lampor.length) console.log('lampor: inga (material med emissive saknas)');
  for (const l of lampor) console.log(`lampa: ${l.mat} → ${l.sort}  mitt ${l.c.map(v => v.toFixed(2)).join(', ')}`);
  const fram = lampor.filter(l => l.sort === 'head' || l.sort === 'drl'), bak = lampor.filter(l => l.sort === 'tail' || l.sort === 'brake');
  if (fram.length && bak.length) {
    const s = Math.sign(fram[0].c[ax] - bak[0].c[ax]);
    console.log('fronten pekar mot', (s > 0 ? '+' : '-') + front.toUpperCase(), s < 0 ? '(vänd med yaw: 180 i carsprites)' : '');
  }
  const id = path.basename(utF, '.glb'), tex = imgV.size ? ', tex: true' : '';
  console.log(`\nförslag (sätt fit = längd i meter i spelet, se tabellen i CLAUDE.md):\n  tools/carsprites.js: { id: '${id}', file: '${path.basename(utF)}', fit: ?, special: true, lamps: true },` +
    `\n  tools/modell3d.js:   { id: '${id}', file: '${path.basename(utF)}', fit: ?${front === 'z' ? ", front: 'z'" : ''}${tex} },`);
  console.log('skrev', utF, (fs.statSync(utF).size / 1024).toFixed(0) + ' kB');
})();
