'use strict';
// ============================================================================================
// De nya figurernas huvud (stil B): ansikte, uttryck, smink, glasögon och åldrande ritas här.
// Huvudets enheter: hakan i (0, 0), hjässan på y = -100. Ansiktet är lite vänt åt höger (FIG.T).
// Frisyrer, hattar, skägg och örhängen är de vanliga (har.js, stil.js): de ritas på det gamla runda
// huvudets mått (radie 12) och läggs på det nya huvudet med FIG_HUV (samma ögon- och munhöjd).
// ============================================================================================
const FIG_HUV = { y: -47, sx: 3.1, sy: 4.2, r: 12, w: 3.6 };
// det gamla huvudets mått → det nya huvudet (frisyr, hatt, skägg, smycken)
function figGammalt(c, f) { c.save(); c.translate(0, FIG_HUV.y); c.scale(FIG_HUV.sx, FIG_HUV.sy); f(); c.restore(); }
const FIG_KANT = {
  m: figSpegla([[0, -100], [28, -92], [36, -66], [34.5, -42], [31, -22], [21, -6], [9, 0]]),
  k: figSpegla([[0, -99], [27, -91], [34.5, -66], [33, -42], [27, -20], [14, -4.5], [4, 0]]),
  n: figSpegla([[0, -100], [30, -93], [38, -68], [37, -44], [33, -22], [22, -6], [8, 0]])       // barn: rundare
};
const FIG_KANTP = {}; for (const q in FIG_KANT) FIG_KANTP[q] = figKurva(FIG_KANT[q]);
const FIG_ORA = [-1, 1].map(sd => figKurva([[sd * 33, -54], [sd * 39, -57], [sd * 42, -49], [sd * 39, -37], [sd * 34, -33]]));
const FIG_SKUGGA = figKurva([[20, -104], [42, -90], [42, 6], [0, 6], [17, -6], [28, -24], [29, -60]]);
const FIG_SKUGGA_B = figKurva([[18, -104], [42, -90], [42, 6], [8, 6], [26, -40]]);
const FIG_NASA = figKurva([[1, -43], [5, -32], [7.5, -27], [2, -24.5], [2.5, -32]]);
const FIG_GLAD = new Set(['glad', 'strålande', 'flortig', 'energisk', 'inspirerad']), FIG_NERE = new Set(['ledsen', 'arg', 'obekvam', 'trott']);
// ögonbrynens lutning [inre kanten ned, höjd] efter humör och uttryck
const FIG_BRYN = { arg: [.32, 1], ledsen: [-.3, 0], spand: [-.18, 0], generad: [-.22, 0], flortig: [.12, -2] };

// H: { s, L, g, hud, har, iris, back, detalj, w, t, anim, kon, aldre, vuxen }
function figHuvud(c, H) {
  const { s, L, back, w, t } = H, S = H.hud, sk = fDk(S, .2), T = FIG.T, kant = FIG_KANTP[H.kon], kH = FIG_KANT[H.kon];
  const LH = L.hat && HAT_FLAT[L.hair] ? { ...L, hair: HAT_FLAT[L.hair] } : L;
  // öronen och ansiktets form
  // H.tex: bara ansiktsdragen (3D-vyns textur): inga öron, ingen kontur, inget hår eller hatt
  if (!H.tex) for (let i = 0; i < 2; i++) figForm(c, FIG_ORA[i], i ? sk : S, w);
  if (back) {
    figForm(c, kant, S, w, () => figYta(c, FIG_SKUGGA_B, sk, .85));
    figGammalt(c, () => { hairDraw(c, LH, 0, FIG_HUV.r, H.har, true, 'fram', 1, w / FIG_HUV.w, H.sway); hatDraw(c, L, 0, FIG_HUV.r, true, w / FIG_HUV.w, t); });
    return;
  }
  const X = exprOf(s), emo = s.emo, sover = s.anim === 'sleep' || (s.pose === 'lie' && s.sleepUntil > (G ? G.t : 0)), blink = sover || (!X && Math.sin(t * 1.3) > .985);
  const blush = ['flortig', 'generad', 'strålande'].includes(emo) || s.stage === 'barn' || X === 'kar' || X === 'skrattar', rouge = L.makeup === 'rouge' || L.makeup === 'bada';
  const ytan = H.tex ? f => f() : f => figForm(c, kant, S, w, f);
  ytan(() => {
    if (!H.tex) figYta(c, FIG_SKUGGA, sk, .85);
    if (blush || rouge || H.kon !== 'm') { c.fillStyle = figMix(S, '#d8474f', .34); c.globalAlpha = blush ? .55 : rouge ? .45 : .3; c.beginPath(); c.ellipse(-21 + T, -30, 8, 5, 0, 0, 7); c.ellipse(21 + T, -30, 8, 5, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
    if (L.freckles) { c.fillStyle = fDk(S, .38); c.beginPath(); for (const [x, y] of [[-20, -33], [-15, -30], [-25, -29], [-18, -27], [22, -33], [27, -30], [17, -29], [24, -27]]) { c.moveTo(x + T + 1.6, y); c.arc(x + T, y, H.detalj ? 1.4 : 2.2, 0, 7); } c.fill(); }
    if (L.mole) { c.fillStyle = fDk(S, .6); c.beginPath(); c.arc(T + 17, -21, H.detalj ? 1.8 : 2.6, 0, 7); c.fill(); }
    if (H.aldre || H.vuxen) figRynkor(c, H, T);
    if (L.beard && H.kon === 'm') figGammalt(c, () => beardDraw(c, L, 0, FIG_HUV.r, H.har, T / FIG_HUV.sx, w / FIG_HUV.w, false));
  });
  if (H.detalj) { figYta(c, FIG_NASA_T(T), sk, .75); c.beginPath(); c.moveTo(T - 5.5, -27.5); c.quadraticCurveTo(T - 4.5, -24.6, T - 1, -25.4); c.quadraticCurveTo(T + 1.6, -23.4, T + 4.2, -25.6); c.quadraticCurveTo(T + 6.8, -25.4, T + 6.6, -28.4); figLinje(c, null, fDk(S, .5), 1.6); }
  else { c.beginPath(); c.moveTo(T + 1, -28); c.quadraticCurveTo(T + 4.5, -25, T + 1.5, -24); figLinje(c, null, fDk(S, .45), Math.max(2.4, w * .8)); }
  figMunX(c, H, X, emo, T);
  if (L.beard && H.kon === 'm') figGammalt(c, () => beardDraw(c, L, 0, FIG_HUV.r, H.har, T / FIG_HUV.sx, w / FIG_HUV.w, true));
  figOgon(c, H, X, blink, T);
  // ögonbrynen
  let br = FIG_BRYN[emo] || [0, 0];
  if (X === 'forvanad') br = [0, -5]; else if (X === 'grater') br = [-.42, 0]; else if (X === 'skrattar' || X === 'kar') br = [.05, -3];
  const bc = L.hair === 'flint' || L.hair === 'tunt' ? fDk(H.har, .05) : fDk(H.har === '#f4f1ea' ? '#8d8d99' : H.har, .22), m = H.kon === 'm';
  for (const sd of [-1, 1]) {
    c.save(); c.translate(sd * 16 + T, (H.detalj ? -60.6 : -59) - (m ? 0 : 1.2) + br[1]); c.rotate(sd * br[0]);
    figYta(c, m ? FIG_BRYN_M[sd + 1] : FIG_BRYN_K[sd + 1], bc); c.restore();
  }
  if (!H.tex) figGammalt(c, () => { hairDraw(c, LH, 0, FIG_HUV.r, H.har, false, 'fram', 1, w / FIG_HUV.w, H.sway); hatDraw(c, L, 0, FIG_HUV.r, false, w / FIG_HUV.w, t); jewelDraw(c, L, 0, FIG_HUV.r, false, w / FIG_HUV.w); });
  if (+L.glasses && X !== 'kar') figGlas(c, +L.glasses, T, w);
  if (H.tex) figGammalt(c, () => jewelDraw(c, L, 0, FIG_HUV.r, false, w / FIG_HUV.w));
  if (s.anim === 'shower' && !H.tex) { c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-36 + i * 18, -96 + (i % 2) * 8, 13, 0, 7); c.fill(); } }
}
const FIG_NASA_M = new Map(); function FIG_NASA_T(T) { let p = FIG_NASA_M.get(T); if (!p) FIG_NASA_M.set(T, p = figKurva(figFlytt([[1, -43], [5, -32], [7.5, -27], [2, -24.5], [2.5, -32]], T))); return p; }
const FIG_BRYN_M = [-1, 0, 1].map(sd => figKurva([[-sd * 9.5, 1.6], [-sd * 8, -1.8], [sd * 3, -3.8], [sd * 11, .6], [sd * 3, .4]]));
const FIG_BRYN_K = [-1, 0, 1].map(sd => figKurva([[-sd * 8.5, 1.4], [-sd * 7.5, -.8], [sd * 3, -3], [sd * 10, 1], [sd * 3, -.8]]));

function figOgon(c, H, X, blink, T) {
  const { L, w, t } = H, m = H.kon === 'm', iris = H.iris, sm = L.makeup === 'ogon' || L.makeup === 'bada';
  for (const sd of [-1, 1]) {
    const x = sd * 15.5 + T, y = -45;
    if (X === 'skrattar' && !blink) { c.beginPath(); c.moveTo(x - 7.5, y + 2); c.quadraticCurveTo(x, y - 8, x + 7.5, y + 2); figLinje(c, null, FIG.OUT, Math.max(2.6, w)); continue; }
    if (X === 'kar' && !blink) { const k = 1 + Math.sin(t * 8) * .12; heart(c, x, y, 8 * k); c.fillStyle = '#ff4f7a'; c.fill(); c.strokeStyle = FIG.OUT; c.lineWidth = Math.max(1.6, w * .6); c.stroke(); continue; }
    if (blink) { c.beginPath(); c.moveTo(x - 7, y); c.quadraticCurveTo(x, y + 4.5, x + 7, y); figLinje(c, null, FIG.OUT, Math.max(2.4, w)); continue; }
    const big = X === 'forvanad' ? 1.2 : 1, pr = X === 'forvanad' ? .55 : 1;
    if (sm) { c.beginPath(); c.ellipse(x, y - 4, 10 * big, 7, 0, Math.PI, Math.PI * 2); figYta(c, null, 'rgba(140,90,200,.5)'); }
    if (H.detalj) {
      const b = 8.2 * 1.06 * big * (sd > 0 ? .95 : 1), h = 5.3 * 1.06 * big * (m ? .88 : 1.02), r = 4.5 * 1.06 * big, f = new Path2D();
      f.moveTo(x - b, y + 1); f.quadraticCurveTo(x - sd, y - h * 1.9, x + b, y + .2); f.quadraticCurveTo(x, y + h * 1.35, x - b, y + 1); f.closePath();
      figForm(c, f, '#fffdf8', 0, () => { c.beginPath(); c.arc(x + .6, y - .6, r * pr, 0, 7); c.fillStyle = iris; c.fill(); c.beginPath(); c.arc(x + .6, y - .6, r * .5 * pr, 0, 7); c.fillStyle = '#1d1426'; c.fill(); c.beginPath(); c.arc(x - r * .3, y - r * .55, r * .27, 0, 7); c.fillStyle = '#fff'; c.fill(); });
      c.beginPath(); c.moveTo(x - b, y + 1); c.quadraticCurveTo(x - sd, y - h * 1.9, x + b, y + .2); figLinje(c, null, FIG.OUT, m ? 2.2 : 2.8);
      if (L.lash || !m) { c.beginPath(); c.moveTo(x + sd * b, y + .4); c.lineTo(x + sd * (b + 3.4), y - 2.4); figLinje(c, null, FIG.OUT, 2); }
    } else {
      c.beginPath(); c.ellipse(x, y - 1, 5.2 * big, 6.6 * big, 0, 0, 7); c.fillStyle = X === 'forvanad' ? '#fff' : '#22172e'; c.fill();
      if (X === 'forvanad') { c.strokeStyle = FIG.OUT; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.arc(x, y - 1, 2.6, 0, 7); c.fillStyle = '#22172e'; c.fill(); }
      else { c.beginPath(); c.arc(x - 1.6, y - 3.4, 1.9, 0, 7); c.fillStyle = '#fff'; c.fill(); }
      if (L.lash || !m) { c.beginPath(); c.moveTo(x + sd * 4.6, y - 4); c.lineTo(x + sd * 8.4, y - 6.4); figLinje(c, null, FIG.OUT, 2.4); }
    }
    if (X === 'grater') { c.fillStyle = '#7cc4ff'; for (let k = 0; k < 2; k++) { const f = (t * 1.6 + k * .5 + (sd > 0 ? .25 : 0)) % 1, tx = x + sd * 6, ty = y + 7 + f * 24; c.globalAlpha = 1 - f * .7; c.beginPath(); c.moveTo(tx, ty - 5); c.quadraticCurveTo(tx + 3.4, ty + 1, tx, ty + 3); c.quadraticCurveTo(tx - 3.4, ty + 1, tx, ty - 5); c.fill(); } c.globalAlpha = 1; }
  }
}
function figMunX(c, H, X, emo, T) {
  const { s, L, w, t, anim } = H, m = H.kon === 'm', lw = Math.max(2.4, w * .9), lapp = L.makeup === 'lappstift' || L.makeup === 'bada' ? '#c22f4c' : null;
  const lc = lapp || fDk(H.hud, .62), my = -15;
  c.beginPath();
  if (X === 'skrattar') { const o = 1 + Math.abs(Math.sin(t * 9)) * .8; c.moveTo(T - 10, my - 3); c.quadraticCurveTo(T, my + 9 + o * 3, T + 10, my - 3); c.closePath(); figForm(c, null, '#8a2b3a', lw); c.beginPath(); c.ellipse(T, my + 3 + o, 4.5, 2.6, 0, 0, 7); figYta(c, null, '#ff8fa3'); return; }
  if (X === 'forvanad') { c.ellipse(T, my, 4.6, 6, 0, 0, 7); figForm(c, null, '#8a2b3a', lw); return; }
  if (X === 'grater') { const v = Math.sin(t * 12) * 1.2; c.moveTo(T - 8, my + 4); c.quadraticCurveTo(T - 4, my - 1 + v, T, my + 2); c.quadraticCurveTo(T + 4, my - 1 - v, T + 8, my + 4); figLinje(c, null, lc, lw); return; }
  if (X === 'kar') { c.moveTo(T - 9, my - 3); c.quadraticCurveTo(T, my + 9, T + 9, my - 3); c.closePath(); figForm(c, null, '#fff', lw); return; }
  if (anim === 'talk' && Math.sin(t * 14) > 0 || anim === 'eat' && Math.sin(t * 3) > .3) { c.ellipse(T, my, 5.5, 4.5, 0, 0, 7); figForm(c, null, '#8a2b3a', lw); return; }
  if (FIG_NERE.has(emo) || s.crying) { c.moveTo(T - 8, my + 3); c.quadraticCurveTo(T, my - 4, T + 8, my + 3); figLinje(c, null, lc, lw); return; }
  if (emo === 'generad' || emo === 'spand') { c.moveTo(T - 8, my); c.quadraticCurveTo(T - 4, my - 3.5, T, my); c.quadraticCurveTo(T + 4, my + 3.5, T + 8, my); figLinje(c, null, lc, lw); return; }
  if (!FIG_GLAD.has(emo) && emo) { c.moveTo(T - 6, my); c.lineTo(T + 6, my); figLinje(c, null, lc, lw); return; }
  if (H.detalj) {
    const lp = lapp || (m ? figMix(H.hud, '#b04a4a', .34) : figMix(H.hud, '#c8544f', .45)), mb = m ? 10.5 : 9.5, f = new Path2D();
    if (emo === 'strålande') { f.moveTo(T - 11, my - 2); f.quadraticCurveTo(T, my + 10, T + 11, my - 2); f.closePath(); figForm(c, f, '#fff', lw * .8); return; }
    f.moveTo(T - mb, my + .4); f.quadraticCurveTo(T - 4, my - 2.6, T, my - 1.2); f.quadraticCurveTo(T + 4, my - 2.6, T + mb, my + .1); f.quadraticCurveTo(T + 1, my + (m ? 6.4 : 7.8), T - mb, my + .4); f.closePath(); figYta(c, f, lp);
    c.beginPath(); c.moveTo(T - mb - 1, my); c.quadraticCurveTo(T - 4, my + 2.4, T, my + 1.7); c.quadraticCurveTo(T + 5, my + 2.4, T + mb + 1, my - .8); figLinje(c, null, fDk(lp, .6), 1.6);
    return;
  }
  if (emo === 'strålande') { c.moveTo(T - 9, my - 2); c.quadraticCurveTo(T, my + 9, T + 9, my - 2); c.closePath(); figForm(c, null, '#fff', lw * .8); return; }
  c.moveTo(T - 8, my - 1); c.quadraticCurveTo(T, my + 6, T + 8, my - 1); figLinje(c, null, lc, lw);
}
function figRynkor(c, H, T) {
  const a = H.aldre ? .45 : .2; c.globalAlpha = a; c.strokeStyle = FIG.OUT; c.lineWidth = Math.max(1.4, H.w * .5); c.beginPath();
  for (const sd of [-1, 1]) { const x = sd * 27 + T; c.moveTo(x, -48); c.lineTo(x + sd * 3, -44); if (H.aldre) { c.moveTo(x, -42); c.lineTo(x + sd * 3.5, -40); } }
  if (H.aldre) { c.moveTo(T - 9, -26); c.quadraticCurveTo(T - 13, -18, T - 10, -11); c.moveTo(T + 11, -26); c.quadraticCurveTo(T + 15, -18, T + 12, -11); c.moveTo(T - 12, -74); c.quadraticCurveTo(T, -77, T + 12, -74); }
  c.stroke(); c.globalAlpha = 1;
}
function figGlas(c, gl, T, w) {
  const ex = 15.5, ey = -45, lw = Math.max(2.4, w * .85); c.strokeStyle = FIG.OUT; c.lineWidth = lw; c.beginPath();
  if (gl === 2) { for (const sd of [-1, 1]) c.roundRect(sd * ex + T - 12, ey - 9, 24, 18, 4); c.moveTo(-ex + T + 12, ey - 2); c.lineTo(ex + T - 12, ey - 2); c.stroke(); }
  else if (gl === 3) { for (const sd of [-1, 1]) { const x0 = sd * ex + T; c.moveTo(x0 - sd * 11, ey - 3); c.quadraticCurveTo(x0 - sd * 14, ey - 12, x0 - sd * 16, ey - 13); c.quadraticCurveTo(x0, ey - 11, x0 + sd * 11, ey - 7); c.quadraticCurveTo(x0 + sd * 12, ey + 9, x0, ey + 9); c.quadraticCurveTo(x0 - sd * 12, ey + 8, x0 - sd * 11, ey - 3); } c.moveTo(-ex + T + 11, ey - 3); c.lineTo(ex + T - 11, ey - 3); c.stroke(); }
  else if (gl === 4) { for (const sd of [-1, 1]) { c.moveTo(sd * ex + T + 12, ey); c.ellipse(sd * ex + T, ey, 12, 10, 0, 0, 7); } c.fillStyle = '#22222c'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(-ex + T + 12, ey - 3); c.lineTo(ex + T - 12, ey - 3); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = lw * .7; c.beginPath(); for (const sd of [-1, 1]) { c.moveTo(sd * ex + T - 6, ey - 4); c.lineTo(sd * ex + T - 2, ey - 7); } c.stroke(); }
  else { for (const sd of [-1, 1]) { c.moveTo(sd * ex + T + 11.5, ey); c.arc(sd * ex + T, ey, 11.5, 0, 7); } c.moveTo(-ex + T + 11.5, ey - 1); c.lineTo(ex + T - 11.5, ey - 1); c.stroke(); }
}
