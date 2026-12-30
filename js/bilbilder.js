/* Liv_Sim 2 – fordonens små bilder: arken (img/cars*.png) tar ca 100 MB uppackade, och första gången ett ark ritas packas hela upp mitt i
   en bildruta (ett ryck). Här packas de upp i bakgrunden, och fordonen som finns i trafiken klipps ut till egna små bilder.
   Är en bild inte klar ritas fordonet direkt ur arket, precis som förut. */
'use strict';

const BILB = { bit: new Map(), ids: new Map(), ko: [], tid: 0, px: 0, max: 13e6, jobb: false };   // bit: sprite-rektangeln -> canvas, ids: id -> senast använd, max: bildpunkter (4 byte styck, ca 50 MB)
// alla rektanglar för ett id: kroppens riktningar, och för personbilarna även lagren (lack, glans, smuts, förare)
function cbDelar(id) {
  const ut = Object.values(CAR_SPRITES[id] || {}); if (typeof CAR_LAGER !== 'undefined' && CAR_LAGER[id]) for (const k in CAR_LAGER[id]) for (const S of Object.values(CAR_LAGER[id][k])) if (S) ut.push(S);
  return ut;
}
function cbBehov(id) { // se till att fordonet finns som små bilder
  if (typeof CAR_SPRITES === 'undefined' || !CAR_SPRITES[id]) return; const ny = !BILB.ids.has(id); BILB.ids.set(id, ++BILB.tid); if (!ny) return;
  for (const S of cbDelar(id)) BILB.ko.push([S, id]); cbKlipp();
}
function cbSlapp(id) { for (const S of cbDelar(id)) { const b = BILB.bit.get(S); if (b) { BILB.px -= b.width * b.height; for (const m of CB_MIN.get(b) || []) m.width = m.height = 0; CB_MIN.delete(b); b.width = b.height = 0; BILB.bit.delete(S); } } BILB.ids.delete(id); BILB.ko = BILB.ko.filter(q => q[1] !== id); }
async function cbKlipp() { // ett ark i taget: packa upp utanför spelslingan och klipp några få millisekunder i taget
  if (BILB.jobb) return; BILB.jobb = true;
  try {
    while (BILB.ko.length) {
      const n = BILB.ko[0][0][6] || 0, im = CAR_IMGS[n]; if (!im) { BILB.ko.shift(); continue; }
      await im.decode();
      const t = performance.now(), kvar = [];
      for (const q of BILB.ko) {
        const S = q[0]; if ((S[6] || 0) !== n || performance.now() - t > 3) { kvar.push(q); continue; }
        if (BILB.bit.has(S)) continue; const cv = document.createElement('canvas'); cv.width = S[2]; cv.height = S[3]; const c = cv.getContext('2d'); if (!c) { BILB.ko = []; return; }
        c.drawImage(im, S[0], S[1], S[2], S[3], 0, 0, S[2], S[3]); BILB.bit.set(S, cv); BILB.px += S[2] * S[3];
      }
      BILB.ko = kvar; while (BILB.px > BILB.max && BILB.ids.size > 1) cbSlapp([...BILB.ids].sort((a, b) => a[1] - b[1])[0][0]);   // för mycket minne: släpp det som inte använts längst
      await new Promise(r => setTimeout(r, 16));
    }
  } catch (e) { tyst(e); BILB.ko = []; } finally { BILB.jobb = false; }   // gick arket inte att packa upp ritas fordonen direkt ur det
}
// utzoomat: halverade kopior, så att kanterna blir mjuka (webbläsaren jämnar bara ut stora förminskningar av bildfiler, inte av canvas)
const CB_MIN = new WeakMap();   // canvas -> [halv, fjärdedel]
function cbNiva(c, b, dw) {
  if (c !== R.c) return b; let f = dw * R.cam.z * R.dpr / b.width, n = 0; while (f <= .5 && n < 2) { f *= 2; n++; } if (!n) return b;
  let L = CB_MIN.get(b); if (!L) CB_MIN.set(b, L = []);
  for (let i = L.length; i < n; i++) { const fr = i ? L[i - 1] : b, cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(fr.width / 2)); cv.height = Math.max(1, Math.round(fr.height / 2)); const g = cv.getContext('2d'); if (!g) return fr; g.drawImage(fr, 0, 0, cv.width, cv.height); L.push(cv); }
  return L[n - 1];
}
// rita rektangeln S ur arket i rutan dx, dy, dw, dh
function cbRita(c, im, S, dx, dy, dw, dh) { const b = BILB.bit.get(S); if (b) c.drawImage(cbNiva(c, b, dw), dx, dy, dw, dh); else c.drawImage(im, S[0], S[1], S[2], S[3], dx, dy, dw, dh); }

// personbilarna först, sedan det som kör i stan just nu (även utanför skärmen)
const CB_SORT = { glass: 'glassbil', brand: 'brandbil' };
function cbTrafik() {
  if (!G || GFX.fp || document.hidden) return;
  if (typeof CAR_KROPPAR !== 'undefined') for (const id of CAR_KROPPAR) cbBehov(id);
  for (const o of [...TR.cars, ...CARS]) for (const k of [o.kind, o.col, o.c, CB_SORT[o.kind || o.c]]) if (k && CAR_SPRITES[k]) cbBehov(k);
}
if (typeof CAR_SPRITES !== 'undefined' && typeof CAR_IMGS !== 'undefined') setInterval(() => { try { cbTrafik(); } catch (e) { tyst(e); } }, 1000);
