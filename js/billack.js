// Personbilarna i 2D: fem kroppar (tools/fordon/) i lager från tools/carsprites.js. Lacklagret är i gråskala och färgas här
// (vilken färg som helst, cachas per kropp, riktning och färg), sedan basen ovanpå (kontur, rutor, inredning, lampor),
// föraren när bilen kör, glansen och smutsen (familjens bil: G.ford.car.dirt).
const CAR_IMGS = typeof CAR_SHEETS !== 'undefined' && typeof Image !== 'undefined'
  ? Array.from({ length: CAR_SHEETS }, (_, i) => i ? Object.assign(new Image(), { src: `img/cars${i + 1}.png` }) : CAR_IMG) : [CAR_IMG];
const CAR_KROPPAR = typeof CAR_LAGER !== 'undefined' ? Object.keys(CAR_LAGER) : [];
// arket för en sprite-rektangel (7:e talet är arkets nummer), null tills bilden laddats
function carImg(S) { const im = S && CAR_IMGS[S[6] || 0]; return im && im.complete && im.naturalWidth ? im : null; }
// färgen (id i CAR_LACK, gammal färgkod eller valfri #hex) → { id, kropp, lack }
function carLackFor(col) {
  if (typeof CAR_LACK === 'undefined' || !col || typeof col !== 'string') return null;
  const L = CAR_LACK[col] || CAR_LACK[CAR_COLMAP[col]];
  if (L) return { id: CAR_LACK[col] ? col : CAR_COLMAP[col], kropp: L[0], lack: L[1] };
  if (col[0] !== '#' || !CAR_KROPPAR.length) return null;
  // okänd färg (t.ex. i trafiken): en kropp efter färgkoden, och lacken i just den färgen
  return { id: null, kropp: CAR_KROPPAR[Math.floor(hash(col.length * 7, col.charCodeAt(2) || 0) * CAR_KROPPAR.length)], lack: col };
}
const CAR_TINT = new Map();
function carTint(kropp, key, lack) {
  const ck = kropp + key + lack; let cv = CAR_TINT.get(ck); if (cv) return cv;
  const S = CAR_LAGER[kropp][key].lack, im = carImg(S); if (!im) return null;
  cv = document.createElement('canvas'); cv.width = S[2]; cv.height = S[3]; const c = cv.getContext('2d');
  c.drawImage(im, S[0], S[1], S[2], S[3], 0, 0, S[2], S[3]);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = lack; c.fillRect(0, 0, S[2], S[3]);
  c.globalCompositeOperation = 'destination-in'; c.drawImage(im, S[0], S[1], S[2], S[3], 0, 0, S[2], S[3]);
  if (CAR_TINT.size > 400) CAR_TINT.clear(); CAR_TINT.set(ck, cv); return cv;
}
// ritar kroppen med lager; px, py = bilens mittpunkt på marken i skärmen. o = { park, dirt (0–1) }
function carLagerDraw(c, LB, key, px, py, o = {}) {
  const B = CAR_SPRITES[LB.kropp] && CAR_SPRITES[LB.kropp][key], Lg = CAR_LAGER[LB.kropp] && CAR_LAGER[LB.kropp][key], im = carImg(B);
  if (!B || !Lg || !im) return false;
  const k = CAR_SPRITE_RES, put = (S, a = 1, src) => { const i2 = src || carImg(S); if (!i2 || a <= 0) return; if (a < 1) c.globalAlpha = a; if (src) c.drawImage(src, px - S[4] / k, py - S[5] / k, S[2] / k, S[3] / k); else c.drawImage(i2, S[0], S[1], S[2], S[3], px - S[4] / k, py - S[5] / k, S[2] / k, S[3] / k); if (a < 1) c.globalAlpha = 1; };
  const t = Lg.lack && carTint(LB.kropp, key, LB.lack);
  if (t) put(Lg.lack, 1, t);
  c.drawImage(im, B[0], B[1], B[2], B[3], px - B[4] / k, py - B[5] / k, B[2] / k, B[3] / k);
  if (Lg.forare && !o.park) put(Lg.forare);
  const dirt = Math.max(0, Math.min(1, o.dirt ?? .12));
  if (Lg.glans) put(Lg.glans, 1 - dirt * .85);
  if (Lg.smuts) put(Lg.smuts, dirt);
  return true;
}
