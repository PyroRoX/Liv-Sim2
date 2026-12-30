'use strict';
// ============================================================================================
// Folket på gatan: person() ritar de nya figurerna (figur.js), samma som hemma.
// Anropen är desamma: person(c, x, y, k, t, opt) med opt.s (storlek, 1,9 = vuxen), walk, jog, dance, talk,
// dir (riktningen i världen), hand (en punkt på duken som handen håller i) och both (båda händerna),
// och färgerna cloth, pants, skin och hair. Är det en granne (lookCol(n) skickar med n) ritas grannen
// som den ser ut hemma; annars räknas ett utseende fram ur numret k, alltid samma för samma k.
// ============================================================================================
const FIG_GATA = {
  CLOTH: ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541', '#a05bd6', '#ff7eb6', '#3b3b48', '#2f8f83'],
  PANTS: ['#3b3b48', '#3b4f8a', '#5c4a3b', '#3b3b48'],
  HAR_M: ['kort', 'sidbena', 'snagg', 'lockar', 'undercut', 'kort', 'tunt', 'afro', 'spikar', 'manknut'],
  HAR_K: ['lang', 'hast', 'page', 'lockigt', 'knut', 'vagigt', 'flata', 'pixie', 'afro', 'lugg'],
  KLADER_M: ['tshirt', 'hoodie', 'skjorta', 'jacka', 'randig', 'polo', 'stickad', 'flanell', 'tryck', 'jeansjacka'],
  KLADER_K: ['tshirt', 'klanning', 'kjol', 'cardigan', 'randig', 'blommig', 'hoodie', 'jacka', 'stickad', 'linne'],
  SKAGG: ['', '', '', 'stubb', '', 'mustasch', '', 'hel', '', 'bocka'],
  figurer: new Map()                                          // en figur per gatuperson (rörelserna minns sitt läge)
};

// utseendet för en gatuperson utan granne: samma k ger alltid samma person
function figGataLook(k, opt, stage) {
  const h = i => hash(k * 7.13 + i * 3.1, k * 1.7 + i), g = h(1) < .5 ? 'k' : 'm', vuxen = stage !== 'barn';
  const har = g === 'k' ? FIG_GATA.HAR_K : FIG_GATA.HAR_M, kl = g === 'k' ? FIG_GATA.KLADER_K : FIG_GATA.KLADER_M;
  const look = {
    skin: k % 6, hc: (k * 3) % 8, eye: Math.floor(h(2) * 5), body: ['smal', 'mellan', 'mellan', 'rund'][Math.floor(h(3) * 4)],
    hair: har[Math.floor(h(4) * har.length)], outfit: opt.jog ? 'overall_tr' : kl[Math.floor(h(5) * kl.length)], oc: 0, pc: 8,
    beard: g === 'm' && vuxen && stage !== 'tonaring' ? FIG_GATA.SKAGG[Math.floor(h(6) * FIG_GATA.SKAGG.length)] : '', glasses: h(7) < .15 ? 1 + Math.floor(h(8) * 3) : 0,
    freckles: h(9) < .12 ? 1 : 0, coat: 0, hat: '', jewel: '', makeup: '', tattoo: ''
  };
  return { g, look };
}
// storleken (opt.s, 1,9 = vuxen) säger åldern när ingen granne skickas med
const figGataStage = sc => sc >= 1.2 && sc < 1.5 ? 'barn' : sc >= 1.5 && sc < 1.76 ? 'tonaring' : 'ung';

function person(c, x, y, k = 0, t = 0, opt = {}) {
  const sc = opt.s || 1, n = opt._n && opt._n.look && opt._n.stage && opt._n.stage !== 'bebis' ? opt._n : null;
  const stage = n ? n.stage : figGataStage(sc), key = n ? 'n' + n.id : 'k' + k + stage;
  let f = FIG_GATA.figurer.get(key);
  if (!f) {
    const b = n ? { g: n.g, look: n.look } : figGataLook(k, opt, stage);
    f = { id: n ? n.id : 'g' + k, role: 'gata', g: b.g, stage, bas: b.look, look: null, pose: 'stand', anim: null, dir: [1, 0], x: 0, y: 0, gx: 0, gy: 0, emo: 'glad', cur: null, carry: null, _out: 1 };
    if (FIG_GATA.figurer.size > 400) FIG_GATA.figurer.clear();
    FIG_GATA.figurer.set(key, f);
  }
  // färgerna från anropet gäller före utseendet (arbetskläder, statyer, joggare)
  // (samma färger som förra gången: samma utseende, så att bilderna nedan kan återanvändas)
  const bas = n ? n.look : f.bas, fk = (opt.cloth || '') + (opt.pants || '') + (opt.skin || '') + (opt.hair || '') + (opt.jog ? 'j' : '');
  if (f.look === null || f.basRef !== bas || f.fk !== fk) {
    const L = { ...bas };
    if (opt.cloth) L._cloth = opt.cloth; else if (!n) L._cloth = FIG_GATA.CLOTH[k % 8];
    if (opt.pants) L._pants = opt.pants; else if (!n) L._pants = opt.jog ? '#2e2e36' : FIG_GATA.PANTS[k % 4];
    if (opt.skin) L._skin = opt.skin; else if (!n) L._skin = SKINS[k % 6];
    if (opt.hair) L._hair = opt.hair; else if (!n) L._hair = HAIRC[(k * 3) % 8];
    if (opt.jog) { L.outfit = 'overall_tr'; L.coat = 0; }
    f.look = L; f.basRef = bas; f.fk = fk;
  }
  f.x = x; f.y = y;
  f.dir = opt.dir ? [opt.dir[0], opt.dir[1]] : [1, 0];
  f.pose = opt.jog ? 'run' : 'stand';
  f.anim = opt.dance ? 'dance' : opt.jog ? null : opt.walk ? 'walk' : opt.talk ? 'talk' : null;
  f.emo = n ? n.emo || 'glad' : 'glad';
  f._hand = opt.hand || null; f._both = !!opt.both;
  const [sx, sy] = iso(x, y, 0), S = sc / 1.9;
  if (!f._hand && figGataBild(c, f, sx, sy, S, opt)) return;
  figRita(c, f, sx, sy, S);
}
// små figurer (långt ut, utzoomat) ritas en gång till en bild per riktning, steg i gången och zoom,
// och sedan bara som bilden: samma utseende, en bråkdel av tiden. Rörelserna räknas ändå varje bild.
const FIG_BILD = { max: 500, hojd: 120, bilder: new Map() };
function figGataBild(c, f, sx, sy, S, opt) {
  const tr = c.getTransform(); if (tr.b || tr.c || tr.a <= 0 || Math.abs(tr.a - tr.d) > 1e-6) return false;
  const k = tr.a * S, H = figMatt(figKon(f)).L * FIG.k * k; if (H > FIG_BILD.hojd || H < 4) return false;
  // medan man zoomar används några få fasta storlekar som skalas, i stället för nya bilder i varje bildruta
  const q = MF_TID.on && MF_TID.zoom ? k / Math.exp(Math.round(Math.log(k) * 6) / 6) : 1, kb = k / q;
  // läget i rörelsen: gången i 8 steg, annars 10 bilder i sekunden för prat och dans, stilla en bild
  const J = rorPose(f, 0, false), st = J.st || rorStAv(f), TP = Math.PI * 2;
  const fas = f.anim === 'walk' || f.pose === 'run' ? 'g' + Math.floor(((((st && st.fas) || 0) % TP) + TP) % TP / TP * 8) : f.anim ? 'a' + Math.floor(R.time * 6) % 12 : 's';
  const d = f.dir, rikt = (d[0] - d[1] >= 0 ? 'h' : 'v') + (d[0] + d[1] < -.05 ? 'b' : 'f');
  if (f.lookRef !== f.look) { f.lookRef = f.look; f.sig = JSON.stringify(f.look) + f.stage + f.g; }   // ett nytt utseende (fits läggs till av wornLook första gången)
  const key = f.id + '|' + f.sig + '|' + rikt + fas + '|' + kb.toFixed(3) + '|' + (G && G.weather) + '|' + f.emo;
  const B = FIG_BILD.bilder;
  let b = B.get(key);
  if (b) { B.delete(key); B.set(key, b); }
  else {
    const w = Math.ceil(64 * kb) + 4, h = Math.ceil(100 * kb) + 4, ox = w / 2, oy = h - Math.ceil(12 * kb) - 2;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.setTransform(tr.a / q, 0, 0, tr.a / q, ox, oy); g.lineJoin = g.lineCap = 'round';
    figRita(g, f, 0, 0, S);
    b = { cv, ox, oy }; B.set(key, b);
    if (B.size > FIG_BILD.max) { const k0 = B.keys().next().value, g0 = B.get(k0); B.delete(k0); g0.cv.width = 0; g0.cv.height = 0; }   // nollställd duk frigörs direkt (Safari)
  }
  const px = tr.a * sx + tr.e - b.ox * q, py = tr.a * sy + tr.f - b.oy * q;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (q === 1) c.drawImage(b.cv, Math.round(px), Math.round(py)); else c.drawImage(b.cv, px, py, b.cv.width * q, b.cv.height * q); c.restore();
  return true;
}

