// stil.js — klädsatser, väderkläder, accessoarer, smink, glasögon och ansiktsuttryck.
// Laddas före render.js; drawSim använder wornLook(), faceDraw(), browDraw(), hatDraw() m.fl.
'use strict';

// ---- klädsatser ------------------------------------------------------------------------------------
const FIT_CATS = [['vardag', 'Vardag', '👕'], ['sov', 'Sov', '🌙'], ['trana', 'Träning', '🏃'], ['fest', 'Fest', '🥂'], ['bad', 'Bad', '🩱']];
const FIT_OUTFITS = {
  vardag: ['tshirt', 'tryck', 'polo', 'hoodie', 'randig', 'linne', 'skjorta', 'flanell', 'stickad', 'cardigan', 'vast', 'kavaj', 'jacka', 'jeansjacka', 'dunjacka', 'overall', 'klanning', 'blommig', 'kjol'],
  sov: ['pyjamas', 'nattlinne', 'morgonrock', 'onesie', 'tshirt'],
  trana: ['trana', 'overall_tr', 'yogaset', 'cykeltroja', 'linne', 'hoodie'],
  fest: ['smoking', 'kostym', 'fluga', 'festklanning', 'paljett', 'kavaj', 'klanning', 'blommig', 'skjorta', 'kjol'],
  bad: ['baddrakt', 'bikini', 'tankini', 'badbyxor', 'surfshorts']
};
const SHORT_SLEEVE = new Set(['tshirt', 'klanning', 'kjol', 'nattlinne', 'polo', 'tryck', 'blommig', 'cykeltroja']);
const NO_SLEEVE = new Set(['naken', 'linne', 'trana', 'baddrakt', 'bikini', 'badbyxor', 'festklanning', 'paljett', 'yogaset', 'surfshorts', 'tankini']);
const SKIN_LEGS = new Set(['naken', 'klanning', 'kjol', 'nattlinne', 'baddrakt', 'bikini', 'badbyxor', 'trana', 'festklanning', 'blommig', 'paljett', 'tankini', 'surfshorts']);
// fler regler för hur plaggen ritas
const DRESSY = new Set(['klanning', 'nattlinne', 'blommig', 'paljett', 'morgonrock']);
const SWIMWEAR = new Set(['naken', 'baddrakt', 'bikini', 'badbyxor', 'surfshorts', 'tankini']);
const BARE_TORSO = new Set(['naken', 'badbyxor', 'bikini', 'surfshorts']);
const SHORTS_OF = new Set(['trana', 'badbyxor', 'surfshorts', 'cykeltroja']);
const CLOTH_LEGS = new Set(['overall', 'pyjamas', 'onesie']);
const CUFFS = { skjorta: 1, stickad: 1, pyjamas: 1, smoking: 1, flanell: 1, kostym: 1, fluga: 1, vast: 1, cardigan: 1, morgonrock: 1, onesie: 1, dunjacka: 1, jeansjacka: 1 };
const SLEEVE_COL = { vast: '#f4f1ea' };
const shoeOf = (OF, cloth, skin) => SWIMWEAR.has(OF) ? skin : ['trana', 'overall_tr', 'yogaset', 'cykeltroja'].includes(OF) ? '#f4f1ea' : ['pyjamas', 'nattlinne', 'morgonrock', 'onesie'].includes(OF) ? shade(cloth, .3) : ['smoking', 'festklanning', 'kostym', 'paljett', 'fluga'].includes(OF) ? '#1d1d24' : '#3b3b48';

function genFits(g, stage, L) {
  const kid = stage === 'barn', k = g === 'k', pastel = [7, 9, 4, 2, 3, 6];
  const po = pick(pastel);
  return {
    sov: { outfit: kid && chance(.3) ? 'onesie' : k && !kid && chance(.4) ? 'nattlinne' : !kid && chance(.2) ? 'morgonrock' : 'pyjamas', oc: po, pc: po },
    trana: { outfit: pick(k ? ['trana', 'overall_tr', 'yogaset', 'cykeltroja'] : ['trana', 'overall_tr', 'trana', 'cykeltroja']), oc: rnd(CLOTHC.length), pc: chance(.6) ? 8 : rnd(CLOTHC.length) },
    fest: { outfit: k ? (kid ? pick(['klanning', 'blommig']) : pick(['festklanning', 'festklanning', 'paljett', 'klanning', 'kjol'])) : (kid ? pick(['skjorta', 'fluga']) : pick(['smoking', 'kostym', 'kostym', 'fluga', 'kavaj'])), oc: pick([0, 5, 6, 8, 10, 7]), pc: 8 },
    bad: { outfit: k ? (kid ? pick(['baddrakt', 'tankini']) : pick(['baddrakt', 'bikini', 'tankini'])) : pick(['badbyxor', 'surfshorts']), oc: rnd(CLOTHC.length), pc: 8 }
  };
}
const isOutdoors = s => !s._ui && (s._out || (s.state !== 'away' && roomAt(s.x, s.y) === 0));
// utseendet som faktiskt syns just nu: vald klädsats + väder
function wornLook(s) {
  const L = s.look; if (!L || s.stage === 'bebis') return L;
  if (L.hair === 'sjal') L.hair = 'lang'; // sjalen är borttagen ur frisyrerna
  // i duschen och badet har man inga kläder – ångan döljer kroppen
  if (s.anim === 'shower' || s.pose === 'bath') return { ...L, outfit: 'naken', coat: 0, scarf: 0, shorts: 0, hat: '', glasses: 0, jewel: '' };
  if (!L.fits) L.fits = genFits(s.g, s.stage, L);
  if (L.cc == null) L.cc = (L.oc + 5) % CLOTHC.length;
  const cat = s._fit || (s.wear && s.wear !== 'vardag' ? s.wear : null);
  let o = cat && cat !== 'vardag' && L.fits[cat] ? { ...L, ...L.fits[cat] } : L;
  if (cat === 'fest' && !s._fit && typeof hood === 'function' && G && G.hood && hood().party && hood().party.k === 'begravning') o = { ...o, oc: 8, pc: 8, hat: '', jewel: '' };
  if ((!cat || cat === 'vardag') && typeof G !== 'undefined' && G && G.weather && isOutdoors(s) && !s._fit) {
    const se = seasonOf()[0], wx = G.weather;
    if (se === 'vinter' || wx === 'sno') o = { ...o, coat: 1, scarf: 1, hat: o.hat || 'mossa', hatc: o.hat ? o.hatc : L.cc };
    else if ((se === 'host' || se === 'var') && (wx === 'regn' || wx === 'storm')) o = { ...o, coat: 1 };
    else if (se === 'host' && wx !== 'sol') o = { ...o, scarf: 1 };
    else if (se === 'sommar' && wx === 'sol' && !SKIN_LEGS.has(o.outfit) && o.outfit !== 'overall') o = { ...o, shorts: 1 };
  }
  return o;
}

// ---- ansiktsuttryck --------------------------------------------------------------------------------
const exprOf = s => s.expr && typeof G !== 'undefined' && G && s.expr.until > G.t ? s.expr.k : null;
function setExpr(s, k, min = 6) { if (!s || s.stage === 'bebis') return; s.expr = { k, until: G.t + min }; }

const heart = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .7, y - r * 1.3, x, y - r * .45); c.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.6, y - r * .1, x, y + r * .9); c.closePath(); };

function faceDraw(c, s, L, cy, r, hair, S, anim, t, elder) {
  const X = exprOf(s), emo = s.emo, PI = Math.PI;
  const sleep = s.pose === 'lie' && s.anim === 'sleep', blink = sleep || (!X && Math.sin(t * 1.3) > .985);
  const ex = 4.6, ey = cy + 1, lx = 1.2, skin = SKINS[L.skin % SKINS.length], lw = 1.6 / S;
  // ögon
  if (X === 'skrattar' && !sleep) { c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); for (const sx of [-ex, ex]) { c.moveTo(sx + lx - 2.6, ey + 1); c.quadraticCurveTo(sx + lx, ey - 2.6, sx + lx + 2.6, ey + 1); } c.stroke(); }
  else if (X === 'kar' && !sleep) { const k = 1 + Math.sin(t * 8) * .12; for (const sx of [-ex, ex]) { heart(c, sx + lx, ey, 3.1 * k); c.fillStyle = '#ff4f7a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = .9; c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(sx + lx - 1.1, ey - 1, .7, 0, 7); c.fill(); } }
  else if (blink) { c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath(); c.arc(-ex + lx, ey, 2.4, .2, PI - .2); c.moveTo(ex + lx + 2.4, ey); c.arc(ex + lx, ey, 2.4, .2, PI - .2); c.stroke(); }
  else {
    const big = X === 'forvanad' ? 1.22 : 1, pr = X === 'forvanad' ? 1.35 : 2.1;
    for (const sx of [-ex, ex]) {
      c.beginPath(); c.ellipse(sx + lx, ey, 2.9 * big, 3.6 * big, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
      c.beginPath(); c.arc(sx + lx + .7, ey + .4, pr, 0, 7); c.fillStyle = EYEC[L.eye % EYEC.length]; c.fill();
      if (pr > 1.6) { c.beginPath(); c.arc(sx + lx + .8, ey + .5, .9, 0, 7); c.fillStyle = 'rgba(20,14,30,.55)'; c.fill(); }
      c.beginPath(); c.arc(sx + lx + 1.3, ey - .4, .8, 0, 7); c.fillStyle = '#fff'; c.fill();
      if (X === 'grater') { c.beginPath(); c.ellipse(sx + lx, ey + 2.4, 2.6, 1.1, 0, 0, PI); c.fillStyle = 'rgba(120,190,255,.75)'; c.fill(); }
    }
    if (L.lash) { c.strokeStyle = OUT; c.lineWidth = 1.1; c.beginPath(); for (const sx of [-ex, ex]) { c.moveTo(sx + lx + 2.6, ey - 2.6); c.lineTo(sx + lx + 4, ey - 3.8); } c.stroke(); }
    if (L.makeup === 'ogon' || L.makeup === 'bada') { c.strokeStyle = 'rgba(140,90,200,.55)'; c.lineWidth = 1.3; c.beginPath(); for (const sx of [-ex, ex]) { c.arc(sx + lx, ey, 3.4 * big, PI * 1.15, PI * 1.85); } c.stroke(); }
  }
  // tårar
  if (X === 'grater') { c.fillStyle = '#7cc4ff'; for (const sx of [-ex, ex]) for (let k = 0; k < 2; k++) { const f = (t * 1.6 + k * .5 + (sx > 0 ? .25 : 0)) % 1, x = sx + lx + (sx > 0 ? 2.2 : -2.2), y = ey + 3 + f * 9; c.globalAlpha = 1 - f * .7; c.beginPath(); c.moveTo(x, y - 2); c.quadraticCurveTo(x + 1.3, y + .4, x, y + 1.2); c.quadraticCurveTo(x - 1.3, y + .4, x, y - 2); c.fill(); } c.globalAlpha = 1; }
  // fräknar, födelsemärke
  if (L.freckles) { c.fillStyle = shade(skin, -.32); for (const [dx, dy] of [[-6.5, 4], [-4.8, 4.9], [-3.2, 4], [5.6, 4], [7.2, 4.9], [8.6, 4], [-5.6, 3], [6.8, 3]]) { c.beginPath(); c.arc(dx + lx * .5, ey + dy - .5, .5, 0, 7); c.fill(); } }
  if (L.mole) { c.fillStyle = shade(skin, -.55); c.beginPath(); c.arc(lx + 5.2, cy + 8.2, .75, 0, 7); c.fill(); }
  // kinder
  const blush = ['flortig', 'generad', 'strålande'].includes(emo) || s.stage === 'barn' || X === 'kar' || X === 'skrattar';
  if (blush || L.makeup === 'rouge' || L.makeup === 'bada') { c.fillStyle = blush ? 'rgba(255,120,140,.45)' : 'rgba(255,110,140,.3)'; c.beginPath(); c.ellipse(-ex - 1, ey + 4.5, 2.6, 1.6, 0, 0, 7); c.ellipse(ex + 3, ey + 4.5, 2.6, 1.6, 0, 0, 7); c.fill(); }
  if (s.stage !== 'barn') beardDraw(c, L, cy, r, hair, lx, lw, false);
  // mun
  const lip = L.makeup === 'lappstift' || L.makeup === 'bada', lipC = '#c22f4c';
  c.strokeStyle = lip ? lipC : OUT; c.lineWidth = lip ? 1.9 : 1.5; c.beginPath();
  const my = cy + 7, mx = lx;
  if (X === 'skrattar') { const o = 1 + Math.abs(Math.sin(t * 9)) * .8; c.moveTo(mx - 3.6, my - 1.4); c.quadraticCurveTo(mx, my + 4 + o, mx + 3.6, my - 1.4); c.closePath(); c.fillStyle = '#8a2b3a'; c.fill(); c.stroke(); c.beginPath(); c.ellipse(mx, my + 1.6 + o * .4, 1.6, 1, 0, 0, 7); c.fillStyle = '#ff8fa3'; c.fill(); }
  else if (X === 'forvanad') { c.ellipse(mx, my + .5, 1.7, 2.3, 0, 0, 7); c.fillStyle = '#8a2b3a'; c.fill(); c.stroke(); }
  else if (X === 'grater') { const w = Math.sin(t * 12) * .5; c.moveTo(mx - 3, my + 2); c.quadraticCurveTo(mx - 1.5, my - .5 + w, mx, my + 1); c.quadraticCurveTo(mx + 1.5, my - .5 - w, mx + 3, my + 2); c.stroke(); }
  else if (X === 'kar') { c.arc(mx, my - 1.5, 3.4, .25, PI - .25); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
  else if (anim === 'talk' && Math.sin(t * 14) > 0 || anim === 'eat' && Math.sin(t * 3) > .3) { c.ellipse(mx, my, 2.2, 1.8, 0, 0, 7); c.fillStyle = '#8a2b3a'; c.fill(); c.stroke(); }
  else if (['glad', 'strålande', 'flortig', 'energisk', 'inspirerad'].includes(emo)) { c.arc(mx, my - 1.5, 3.2, .3, PI - .3); c.stroke(); if (emo === 'strålande') { c.fillStyle = '#fff'; c.fill(); } }
  else if (['ledsen', 'arg', 'obekvam', 'trott'].includes(emo)) { c.arc(mx, my + 2.5, 3, PI + .5, -.5); c.stroke(); }
  else if (emo === 'generad' || emo === 'spand') { c.moveTo(mx - 3, my); c.quadraticCurveTo(mx - 1.5, my - 1.5, mx, my); c.quadraticCurveTo(mx + 1.5, my + 1.5, mx + 3, my); c.stroke(); }
  else { c.moveTo(mx - 2.4, my); c.lineTo(mx + 2.4, my); c.stroke(); }
  if (s.stage !== 'barn') beardDraw(c, L, cy, r, hair, lx, lw, true);
  // glasögon
  const gl = +L.glasses || 0;
  if (gl && !(X === 'kar')) {
    c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath();
    if (gl === 2) { for (const sx of [-ex, ex]) { c.moveTo(sx + lx + 3.8, ey - 2.8); c.roundRect(sx + lx - 3.8, ey - 2.8, 7.6, 5.8, 1.4); } c.moveTo(-ex + lx + 3.8, ey - .5); c.lineTo(ex + lx - 3.8, ey - .5); c.lineWidth = 1.5; c.stroke(); }
    else if (gl === 3) { for (const sx of [-ex, ex]) { const o = sx < 0 ? -1 : 1, x0 = sx + lx; c.moveTo(x0 - 3.6 * o, ey - 1.5); c.quadraticCurveTo(x0 - 4.6 * o, ey - 4.2, x0 - 5.2 * o, ey - 4.4); c.quadraticCurveTo(x0, ey - 3.8, x0 + 3.6 * o, ey - 2.4); c.quadraticCurveTo(x0 + 3.8 * o, ey + 3.2, x0, ey + 3); c.quadraticCurveTo(x0 - 3.8 * o, ey + 2.6, x0 - 3.6 * o, ey - 1.5); } c.moveTo(-ex + lx + 3.6, ey - 1.5); c.lineTo(ex + lx - 3.6, ey - 1.5); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill(); c.strokeStyle = '#7a2b5a'; c.lineWidth = 1.5; c.stroke(); }
    else if (gl === 4) { for (const sx of [-ex, ex]) { c.moveTo(sx + lx + 4, ey); c.ellipse(sx + lx, ey, 4, 3.4, 0, 0, 7); } c.fillStyle = '#22222c'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(-ex + lx + 4, ey - 1); c.lineTo(ex + lx - 4, ey - 1); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); for (const sx of [-ex, ex]) { c.moveTo(sx + lx - 2.2, ey - 1.2); c.lineTo(sx + lx - .4, ey - 2.4); } c.stroke(); }
    else { c.arc(-ex + lx, ey, 3.8, 0, 7); c.moveTo(ex + lx + 3.8, ey); c.arc(ex + lx, ey, 3.8, 0, 7); c.moveTo(-ex + lx + 3.8, ey); c.lineTo(ex + lx - 3.8, ey); c.stroke(); }
  }
  // rynkor
  if (elder || s.stage === 'vuxen') {
    const a = elder ? .4 : .16; c.strokeStyle = `rgba(59,47,74,${a})`; c.lineWidth = .8; c.beginPath();
    c.moveTo(-ex - 5, ey + 1); c.lineTo(-ex - 3.5, ey + 2.5); c.moveTo(ex + 6, ey + 1); c.lineTo(ex + 4.5, ey + 2.5);
    if (elder) { c.moveTo(-ex - 5.2, ey - 1); c.lineTo(-ex - 3.6, ey - .4); c.moveTo(lx - 4.5, my - 2.5); c.quadraticCurveTo(lx - 5.5, my, lx - 4.2, my + 1.5); c.moveTo(lx + 4.5, my - 2.5); c.quadraticCurveTo(lx + 5.5, my, lx + 4.2, my + 1.5); }
    c.stroke();
  }
}
function browDraw(c, s, L, cy, hair) {
  const X = exprOf(s), emo = s.emo, ex = 4.6, ey = cy + 1, lx = 1.2;
  c.strokeStyle = L.hair === 'flint' || L.hair === 'tunt' ? shade(hair, -.05) : shade(hair, -.2); c.lineWidth = 1.6;
  let brow = { arg: [.35, 0], ledsen: [-.35, 0], spand: [-.2, 0], generad: [-.25, 0], flortig: [.15, -1] }[emo] || [0, 0];
  if (X === 'forvanad') brow = [0, -2.4]; else if (X === 'grater') brow = [-.5, 0]; else if (X === 'skrattar' || X === 'kar') brow = [.05, -1.2];
  const up = brow[1] < 0 && X === 'forvanad' ? brow[1] : 0;
  c.beginPath(); c.moveTo(-ex + lx - 2.6, ey - 5.2 - brow[0] * 3 + up); c.lineTo(-ex + lx + 2.4, ey - 5.2 + brow[0] * 3 + brow[1]); c.moveTo(ex + lx - 2.4, ey - 5.2 + brow[0] * 3 + brow[1]); c.lineTo(ex + lx + 2.6, ey - 5.2 - brow[0] * 3 + up); c.stroke();
}

// ---- huvudbonader -----------------------------------------------------------------------------------
const HATS = [['', 'Ingen'], ['mossa', 'Mössa'], ['keps', 'Keps'], ['hatt', 'Hatt'], ['solhatt', 'Solhatt'], ['harband', 'Hårband'], ['basker', 'Basker'], ['blomkrans', 'Blomkrans']];
const JEWELS = [['', 'Inga'], ['orhangen', 'Örhängen'], ['halsband', 'Halsband'], ['bada', 'Båda']];
const MAKEUPS = [['', 'Inget'], ['lappstift', 'Läppstift'], ['rouge', 'Rouge'], ['ogon', 'Ögonskugga'], ['bada', 'Fullt']];
const TATTOOS = [['', 'Ingen'], ['hjarta', 'Hjärta'], ['stjarna', 'Stjärna'], ['ankare', 'Ankare'], ['ros', 'Ros']];
const GLASSES = [[0, 'Inga'], [1, 'Runda'], [2, 'Fyrkantiga'], [3, 'Kattöga'], [4, 'Solglasögon']];
const HAIR_VOL = { afro: 7, lockar: 3, lockigt: 3.5, vagigt: 3, page: 2.5, dreads: 2, lang: 2.5, lugg: 2, kort: 2, sidbena: 2.5 };
function hatDraw(c, L, cy, r, back, lw, tm) {
  const h = L.hat; if (!h) return;
  const col = CLOTHC[(L.hatc ?? 4) % CLOTHC.length], dk = shade(col, -.2), PI = Math.PI;
  const R = r + (HAIR_VOL[L.hair] || 1.5) * .7, T = cy - r;
  const F = (p, cl = col) => { c.fillStyle = cl; c.fill(p); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(p); };
  if (h === 'mossa') {
    const yb = cy - 6.5, p = new Path2D(); p.moveTo(-R, yb); p.ellipse(0, yb, R, R + 1, 0, PI, PI * 2); p.closePath(); F(p);
    c.save(); c.clip(p); c.strokeStyle = dk; c.lineWidth = .9; c.beginPath(); for (let x = -R + 3; x < R; x += 3.2) { c.moveTo(x, yb); c.quadraticCurveTo(x * .85, yb - R + 2, x * .3, yb - R - 1); } c.stroke(); c.restore();
    const b = new Path2D(); b.roundRect(-R - 1, yb - 2.5, 2 * R + 2, 5, 2.2); F(b, dk);
    const pp = new Path2D(); pp.arc(Math.sin(tm * 3) * .6, yb - R - 3.2, 3.4, 0, 7); F(pp, shade(col, .45));
  } else if (h === 'keps') {
    const yb = cy - 6.2, p = new Path2D(); p.moveTo(-R + .5, yb); p.ellipse(0, yb, R - .5, R * .78, 0, PI, PI * 2); p.closePath(); F(p);
    c.strokeStyle = dk; c.lineWidth = .8; c.beginPath(); c.moveTo(0, yb - R * .78); c.lineTo(0, yb); c.stroke();
    const k = new Path2D(); k.arc(0, yb - R * .78, 1.4, 0, 7); F(k, dk);
    if (!back) { const v = new Path2D(); v.ellipse(5, yb, R * .85, 2.6, -.05, 0, PI); v.closePath(); F(v, dk); }
    else { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, yb - 1, 3, 1.6, 0, 0, 7); c.fill(); }
  } else if (h === 'hatt' || h === 'solhatt') {
    const sun = h === 'solhatt', bw = sun ? R + 9 : R + 5.5, bc = sun ? '#f1dfa4' : col;
    const b = new Path2D(); b.ellipse(0, cy - 7, bw, sun ? 4.6 : 3.4, 0, 0, 7); F(b, sun ? bc : dk);
    const p = new Path2D(); p.moveTo(-R * .78, cy - 7); p.lineTo(-R * .7, T - 4.5); p.quadraticCurveTo(0, T - (sun ? 6 : 8), R * .7, T - 4.5); p.lineTo(R * .78, cy - 7); p.quadraticCurveTo(0, cy - 5, -R * .78, cy - 7); p.closePath(); F(p, bc);
    const band = new Path2D(); band.moveTo(-R * .76, cy - 9.5); band.quadraticCurveTo(0, cy - 7.6, R * .76, cy - 9.5); band.lineTo(R * .77, cy - 7.6); band.quadraticCurveTo(0, cy - 5.6, -R * .77, cy - 7.6); band.closePath(); c.fillStyle = sun ? col : '#2b1d16'; c.fill(band);
    if (sun) { c.fillStyle = '#ff7eb6'; c.beginPath(); c.arc(-R * .5, cy - 9, 2, 0, 7); c.fill(); }
  } else if (h === 'harband') {
    c.strokeStyle = OUT; c.lineWidth = 4.4; c.beginPath(); c.arc(0, cy, r + .6, PI * 1.08, PI * 1.92); c.stroke(); c.strokeStyle = col; c.lineWidth = 2.8; c.stroke();
    if (!back) { const x = -r + 3.5, y = cy - 8.5, bw = new Path2D(); bw.moveTo(x, y); bw.lineTo(x - 4, y - 3); bw.lineTo(x - 4, y + 3); bw.closePath(); bw.moveTo(x, y); bw.lineTo(x + 4, y - 3); bw.lineTo(x + 4, y + 3); bw.closePath(); F(bw); const k = new Path2D(); k.arc(x, y, 1.4, 0, 7); F(k, dk); }
  } else if (h === 'basker') {
    const p = new Path2D(); p.ellipse(-2, T + 1.5, R + 1.5, 5, -.15, 0, 7); F(p); const st = new Path2D(); st.roundRect(-3, T - 4.2, 2, 3, 1); F(st, dk);
  } else if (h === 'blomkrans') {
    const cols = ['#ff7eb6', '#f6d04d', '#fff', '#a05bd6', '#ff9b5a'];
    c.strokeStyle = '#4f9a4a'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, cy - 6.5, r + .5, 3.2, 0, back ? PI : 0, back ? PI * 2 : PI); c.stroke();
    const n = 6; for (let i = 0; i < n; i++) { const a = (back ? PI : 0) + (i + .5) / n * PI, x = Math.cos(a) * (r + .5), y = cy - 6.5 + Math.sin(a) * 3.2; for (let k = 0; k < 5; k++) { const b = k / 5 * PI * 2; c.fillStyle = cols[i % cols.length]; c.beginPath(); c.arc(x + Math.cos(b) * 1.5, y + Math.sin(b) * 1.5, 1.2, 0, 7); c.fill(); } c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(x, y, .9, 0, 7); c.fill(); }
  }
}
// hår som en hatt trycker ner: höga frisyrer ritas som platta
const HAT_FLAT = { spikar: 'kort', tuppkam: 'snagg', tupe: 'kort', undercut: 'kort', knut: 'hast', bullar: 'hast', manknut: 'kort' };

function jewelDraw(c, L, cy, r, back, lw) {
  if (back || !L.jewel || L.jewel === 'halsband') return;
  for (const sd of [-1, 1]) { const x = sd * (r - 1), y = cy + 5; c.strokeStyle = '#c99a2e'; c.lineWidth = .9; c.beginPath(); c.moveTo(x, y - 1.2); c.lineTo(x, y + .6); c.stroke(); c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(x, y + 1.6, 1.3, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = lw * .6; c.stroke(); }
}
function necklaceDraw(c, L, bTop, back) {
  if (back || !(L.jewel === 'halsband' || L.jewel === 'bada')) return;
  c.strokeStyle = '#e0b25a'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, bTop - 2, 5.8, .35, Math.PI - .35); c.stroke();
  c.fillStyle = '#5fd0e0'; c.beginPath(); c.moveTo(0, bTop + 2.4); c.lineTo(1.5, bTop + 4.2); c.lineTo(0, bTop + 6); c.lineTo(-1.5, bTop + 4.2); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = .6; c.stroke();
}
function tattooDraw(c, L, len) {
  const k = L.tattoo; if (!k) return; const y = len * .42;
  c.save(); c.translate(0, y); c.globalAlpha = .8;
  if (k === 'hjarta') { heart(c, 0, 0, 1.8); c.fillStyle = '#d9344f'; c.fill(); }
  else if (k === 'stjarna') { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? .9 : 2.1; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = '#2f4fa8'; c.fill(); }
  else if (k === 'ankare') { c.strokeStyle = '#26324a'; c.lineWidth = .9; c.beginPath(); c.moveTo(0, -2.2); c.lineTo(0, 2); c.moveTo(-1.3, -1); c.lineTo(1.3, -1); c.moveTo(-1.8, .8); c.quadraticCurveTo(0, 3.2, 1.8, .8); c.stroke(); }
  else if (k === 'ros') { c.fillStyle = '#d9344f'; c.beginPath(); c.arc(0, -.6, 1.5, 0, 7); c.fill(); c.strokeStyle = '#3f8f3f'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, .8); c.lineTo(0, 2.6); c.moveTo(0, 1.8); c.lineTo(1.2, 1.2); c.stroke(); }
  c.restore();
}

// ---- kläddetaljer för de nya plaggen + ytterkläder ---------------------------------------------------
function outfitDeco(c, L, OF, cloth, pants, skin, bodyW, bTop, bH, hipY, sit, back, S, t) {
  const lw = 1.6 / S, PI = Math.PI;
  const O = () => { c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(); };
  const bodyClip = () => { c.beginPath(); c.roundRect(-bodyW / 2, bTop, bodyW, bH, 6); c.clip(); };
  const neckU = (d, w = 3.5) => { c.fillStyle = skin; c.beginPath(); c.moveTo(-bodyW / 2 + w, bTop - .5); c.quadraticCurveTo(0, bTop + d, bodyW / 2 - w, bTop - .5); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(); };
  const sideStripes = (col) => { c.save(); bodyClip(); c.fillStyle = col; c.fillRect(-bodyW / 2 + 1.5, bTop, 1.3, bH); c.fillRect(bodyW / 2 - 2.8, bTop, 1.3, bH); c.restore(); };
  if (OF === 'pyjamas') {
    c.save(); bodyClip(); c.fillStyle = shade(cloth, .4); for (let yy = bTop + 3, row = 0; yy < bTop + bH; yy += 4, row++) for (let xx = -bodyW / 2 + (row % 2 ? 3 : 1); xx < bodyW / 2; xx += 4) { c.beginPath(); c.arc(xx, yy, .9, 0, 7); c.fill(); } c.restore();
    if (!back) { c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-4.5, bTop); c.lineTo(0, bTop + 6); c.lineTo(4.5, bTop); c.moveTo(0, bTop + 6); c.lineTo(0, hipY + 1); c.stroke(); c.fillStyle = '#fff'; for (let yy = bTop + 9; yy < hipY; yy += 4) { c.beginPath(); c.arc(1.6, yy, .8, 0, 7); c.fill(); } }
  }
  if (OF === 'nattlinne') {
    const yb = bTop + bH; c.fillStyle = '#fff'; c.beginPath(); for (let xx = -bodyW / 2 - 3; xx < bodyW / 2 + 3; xx += 2.6) { c.moveTo(xx + 1.3, yb); c.arc(xx + 1.3, yb, 1.3, 0, PI); } c.fill();
    if (!back) { c.strokeStyle = '#fff'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, bTop - 1, 4.2, .2, PI - .2); c.stroke(); c.fillStyle = '#ff7eb6'; c.beginPath(); c.arc(0, bTop + 4, 1.1, 0, 7); c.fill(); }
  }
  if (OF === 'trana') { sideStripes('rgba(255,255,255,.85)'); if (!back) { neckU(6.5, 4); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(-2, bTop + 10); c.lineTo(2, bTop + 10); c.lineTo(0, bTop + 13); c.closePath(); c.fill(); } }
  if (OF === 'overall_tr') { sideStripes('rgba(255,255,255,.9)'); if (!back) { c.strokeStyle = shade(cloth, -.35); c.lineWidth = 1; c.beginPath(); c.moveTo(0, bTop); c.lineTo(0, hipY + 1); c.stroke(); c.fillStyle = '#d8d8de'; c.fillRect(-.9, bTop + 2, 1.8, 2.5); c.fillStyle = shade(cloth, -.15); c.beginPath(); c.roundRect(-bodyW / 2 + 2, bTop - 2, bodyW - 4, 3.5, 1.5); c.fill(); } }
  if (OF === 'baddrakt') { c.save(); bodyClip(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-bodyW, hipY - 9, bodyW * 2, 2.2); c.restore(); if (!back) neckU(5.5, 4); else neckU(3, 4.5); c.fillStyle = skin; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * bodyW / 2, hipY + 3.2); c.quadraticCurveTo(sd * 2.5, hipY + 1, sd * 1.2, hipY + 3.2); c.closePath(); c.fill(); } }
  if (OF === 'bikini') {
    c.fillStyle = cloth; c.strokeStyle = OUT; c.lineWidth = lw;
    if (!back) { for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 3.4, bTop + 6, 3.1, 2.6, 0, 0, 7); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(-4, bTop + 3.6); c.lineTo(-5.5, bTop); c.moveTo(4, bTop + 3.6); c.lineTo(5.5, bTop); c.strokeStyle = cloth; c.lineWidth = 1; c.stroke(); }
    else { c.fillRect(-bodyW / 2 + .5, bTop + 5, bodyW - 1, 2.2); }
    c.beginPath(); c.roundRect(-bodyW / 2 + .2, hipY - 2.5, bodyW - .4, 5.6, 2.5); c.fill(); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke();
    if (!back) { c.fillStyle = shade(skin, -.3); c.beginPath(); c.arc(.8, hipY - 6, .7, 0, 7); c.fill(); }
  }
  if (OF === 'badbyxor') {
    c.beginPath(); c.roundRect(-bodyW / 2 - .5, hipY - 4, bodyW + 1, 8, 3); c.fillStyle = cloth; c.fill(); O();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-bodyW / 2 + 1.5, hipY - 3.5, 1.3, 7); c.fillRect(bodyW / 2 - 2.8, hipY - 3.5, 1.3, 7);
    if (!back) { c.fillStyle = shade(skin, -.3); c.beginPath(); c.arc(.8, hipY - 7, .7, 0, 7); c.fill(); c.strokeStyle = shade(skin, -.18); c.lineWidth = .9; c.beginPath(); c.arc(-2.6, bTop + 7, 2.6, .3, PI - .3); c.moveTo(6.2, bTop + 7.5); c.arc(3.6, bTop + 7, 2.6, .3, PI - .3); c.stroke(); }
  }
  if (OF === 'smoking' && !back) {
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-4.5, bTop); c.lineTo(0, bTop + 12); c.lineTo(4.5, bTop); c.closePath(); c.fill();
    c.fillStyle = shade(cloth, -.25); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 4.5, bTop); c.lineTo(sd * 7, bTop); c.lineTo(sd * 1, bTop + 12); c.closePath(); c.fill(); }
    c.fillStyle = '#1d1d24'; c.beginPath(); c.moveTo(0, bTop + 2.4); c.lineTo(-3.4, bTop + .6); c.lineTo(-3.4, bTop + 4.2); c.closePath(); c.moveTo(0, bTop + 2.4); c.lineTo(3.4, bTop + .6); c.lineTo(3.4, bTop + 4.2); c.closePath(); c.fill(); c.beginPath(); c.arc(0, bTop + 2.4, 1, 0, 7); c.fill();
    c.fillStyle = '#1d1d24'; c.beginPath(); c.arc(0, bTop + 7, .6, 0, 7); c.arc(0, bTop + 9.5, .6, 0, 7); c.fill();
  }
  if (OF === 'festklanning') {
    if (!back) { neckU(5, 3.2); c.fillStyle = shade(cloth, -.2); c.fillRect(-bodyW / 2 + 1, hipY - 6, bodyW - 2, 2.2); }
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 9; i++) { const x = ((i * 37) % 17) - 8.5, y = hipY - 4 + ((i * 23) % 17), k = .5 + .5 * Math.sin(t * 3 + i); c.globalAlpha = k; c.beginPath(); c.arc(x * (1 + (y - hipY) / 30), y, .8, 0, 7); c.fill(); } c.globalAlpha = 1;
  }
  outfitDecoMore(c, L, OF, cloth, pants, skin, bodyW, bTop, bH, hipY, sit, back, S, t);
  if (L.coat) {
    c.beginPath(); c.roundRect(-bodyW / 2 - 1.2, bTop - .8, bodyW + 2.4, hipY - bTop + (sit ? 5 : 9), 6); c.fillStyle = CLOTHC[(L.cc ?? 5) % CLOTHC.length]; c.fill(); O();
    const cc = CLOTHC[(L.cc ?? 5) % CLOTHC.length], dk = shade(cc, -.28);
    c.fillStyle = dk; c.fillRect(-bodyW / 2 - 1, hipY - 3.5, bodyW + 2, 2.4);
    if (!back) {
      c.strokeStyle = dk; c.lineWidth = 1; c.beginPath(); c.moveTo(.8, bTop + 4); c.lineTo(.8, hipY + (sit ? 4 : 8)); c.stroke();
      c.fillStyle = shade(cc, .2); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 1, bTop - .5); c.lineTo(sd * 6.5, bTop - .8); c.lineTo(sd * 2, bTop + 6); c.closePath(); c.fill(); }
      c.fillStyle = '#2b1d16'; for (const yy of [bTop + 8, bTop + 12]) { c.beginPath(); c.arc(-1.8, yy, .8, 0, 7); c.arc(3.4, yy, .8, 0, 7); c.fill(); }
      c.fillStyle = '#e0b25a'; c.fillRect(-.4, hipY - 3.6, 2.4, 2.6);
    } else { c.strokeStyle = dk; c.lineWidth = .9; c.beginPath(); c.moveTo(0, hipY); c.lineTo(0, hipY + 7); c.stroke(); }
  }
}
function scarfDraw(c, L, bodyW, bTop, back, S) {
  const sc = CLOTHC[((L.cc ?? 5) + 3) % CLOTHC.length], lw = 1.6 / S;
  c.beginPath(); c.roundRect(-bodyW / 2 + 1.2, bTop - 3.4, bodyW - 2.4, 5.2, 2.6); c.fillStyle = sc; c.fill(); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.55)'; for (let x = -bodyW / 2 + 3; x < bodyW / 2 - 2; x += 3.4) c.fillRect(x, bTop - 3.2, 1.2, 4.8);
  if (!back) { c.beginPath(); c.roundRect(1.6, bTop - .5, 3.8, 10.5, 1.6); c.fillStyle = sc; c.fill(); c.stroke(); c.strokeStyle = shade(sc, -.25); c.lineWidth = .8; c.beginPath(); for (let x = 2.2; x < 5.2; x += 1) { c.moveTo(x, bTop + 10); c.lineTo(x, bTop + 11.6); } c.stroke(); }
}

// ---- fler plagg ------------------------------------------------------------------------------------------
function outfitDecoMore(c, L, OF, cloth, pants, skin, bodyW, bTop, bH, hipY, sit, back, S, t) {
  const lw = 1.6 / S, PI = Math.PI, W2 = bodyW / 2;
  const O = (w = lw) => { c.strokeStyle = OUT; c.lineWidth = w; c.stroke(); };
  const clipBody = () => { c.beginPath(); c.roundRect(-W2, bTop, bodyW, bH, 6); c.clip(); };
  const clipDress = () => { c.beginPath(); c.moveTo(-W2 + 2, bTop); c.lineTo(W2 - 2, bTop); c.lineTo(W2 + 4, bTop + bH); c.lineTo(-W2 - 4, bTop + bH); c.closePath(); c.clip(); };
  const neckU = (d, w = 3.5, col = skin) => { c.fillStyle = col; c.beginPath(); c.moveTo(-W2 + w, bTop - .5); c.quadraticCurveTo(0, bTop + d, W2 - w, bTop - .5); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(); };
  const collar = (col) => { c.fillStyle = col; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, bTop + 4); c.lineTo(sd * 5.5, bTop - .5); c.lineTo(sd * 2.5, bTop + 5.5); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } };
  const buttons = (x, y0, y1, col, step = 4) => { c.fillStyle = col; for (let yy = y0; yy < y1; yy += step) { c.beginPath(); c.arc(x, yy, .85, 0, 7); c.fill(); } };
  const vshirt = (depth, col = '#f4f1ea') => { c.fillStyle = col; c.beginPath(); c.moveTo(-4.5, bTop); c.lineTo(0, bTop + depth); c.lineTo(4.5, bTop); c.closePath(); c.fill(); };
  const flowers = (cols, step = 4.2) => { for (let yy = bTop + 3, r = 0; yy < bTop + bH + 2; yy += step, r++) for (let xx = -W2 - 4 + (r % 2) * 2.1; xx < W2 + 4; xx += step) { c.fillStyle = cols[Math.abs(r * 3 + Math.round(xx)) % cols.length]; c.beginPath(); c.arc(xx, yy, 1.1, 0, 7); c.fill(); c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(xx, yy, .4, 0, 7); c.fill(); } };
  switch (OF) {
    case 'polo':
      if (!back) { collar(shade(cloth, .3)); c.strokeStyle = shade(cloth, -.3); c.lineWidth = 1; c.beginPath(); c.moveTo(0, bTop + 4); c.lineTo(0, bTop + 10); c.stroke(); buttons(0, bTop + 6, bTop + 10.5, '#fff', 3); c.fillStyle = '#5fbf6f'; c.fillRect(-W2 + 3, bTop + 6, 2.6, 2); }
      else { c.fillStyle = shade(cloth, .3); c.fillRect(-5, bTop, 10, 2.5); }
      break;
    case 'flanell': {
      c.save(); clipBody(); c.fillStyle = 'rgba(0,0,0,.18)'; for (let xx = -W2 + 2; xx < W2; xx += 5) c.fillRect(xx, bTop, 2.2, bH); for (let yy = bTop + 2; yy < bTop + bH; yy += 5) c.fillRect(-W2, yy, bodyW, 2.2);
      c.fillStyle = 'rgba(255,255,255,.18)'; for (let xx = -W2 + 4.5; xx < W2; xx += 5) c.fillRect(xx, bTop, .7, bH); c.restore();
      if (!back) { collar(shade(cloth, -.15)); buttons(0, bTop + 8, hipY, shade(cloth, -.45)); }
      break;
    }
    case 'cardigan':
      if (!back) {
        c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(-3.2, bTop); c.lineTo(3.2, bTop); c.lineTo(2.2, hipY + 2); c.lineTo(-2.2, hipY + 2); c.closePath(); c.fill();
        c.strokeStyle = shade(cloth, -.3); c.lineWidth = 1.1; c.beginPath(); c.moveTo(-3.2, bTop); c.lineTo(-2.2, hipY + 2); c.moveTo(3.2, bTop); c.lineTo(2.2, hipY + 2); c.stroke();
        buttons(-2.9, bTop + 6, hipY, shade(cloth, -.4), 3.5);
        c.fillStyle = shade(cloth, -.12); for (const sd of [-1, 1]) { c.beginPath(); c.roundRect(sd * (W2 - 3.5) - 2.2, hipY - 7, 4.4, 4, 1); c.fill(); }
      }
      c.fillStyle = shade(cloth, -.15); c.fillRect(-W2 + 1, hipY, bodyW - 2, 2.2);
      break;
    case 'blommig':
      c.save(); clipDress(); flowers(['#fff', '#ff7eb6', '#f6d04d', '#fff'], 4.4); c.restore();
      if (!back) neckU(4.5, 3.5);
      break;
    case 'jeansjacka': {
      const st = '#f2a541';
      if (!back) {
        c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(-3, bTop); c.lineTo(3, bTop); c.lineTo(2.5, hipY + 1); c.lineTo(-2.5, hipY + 1); c.closePath(); c.fill();
        c.strokeStyle = shade(cloth, -.35); c.lineWidth = 1.1; c.beginPath(); c.moveTo(-3, bTop); c.lineTo(-2.5, hipY + 2); c.moveTo(3, bTop); c.lineTo(2.5, hipY + 2); c.stroke();
        for (const sd of [-1, 1]) { c.beginPath(); c.roundRect(sd * 5.5 - 2.4, bTop + 5, 4.8, 4.2, 1); c.fillStyle = shade(cloth, -.1); c.fill(); c.strokeStyle = st; c.lineWidth = .7; c.stroke(); c.fillStyle = '#d8d8de'; c.beginPath(); c.arc(sd * 5.5, bTop + 7, .7, 0, 7); c.fill(); }
        c.fillStyle = shade(cloth, .15); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 3, bTop); c.lineTo(sd * 6.5, bTop - .5); c.lineTo(sd * 3, bTop + 6); c.closePath(); c.fill(); }
      }
      c.strokeStyle = st; c.lineWidth = .7; c.setLineDash([1.2, 1]); c.beginPath(); c.moveTo(-W2 + 1, hipY - 2); c.lineTo(W2 - 1, hipY - 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = shade(cloth, -.15); c.fillRect(-W2 + .5, hipY - 1, bodyW - 1, 3);
      break;
    }
    case 'tryck':
      if (!back) {
        c.fillStyle = '#fff'; const k = (L.oc || 0) % 3, cx = 0, cy = bTop + 9;
        c.beginPath();
        if (k === 0) { for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 1.8 : 4.2; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); }
        else if (k === 1) { c.moveTo(cx, cy + 3.5); c.bezierCurveTo(cx - 6, cy - 1, cx - 2.5, cy - 5, cx, cy - 2); c.bezierCurveTo(cx + 2.5, cy - 5, cx + 6, cy - 1, cx, cy + 3.5); }
        else { c.arc(cx, cy, 3.6, 0, 7); }
        c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .8; c.stroke();
        if (k === 1) { c.fillStyle = '#e2553f'; c.beginPath(); c.arc(cx, cy, 1, 0, 7); c.fill(); }
        if (k === 2) { c.fillStyle = cloth; c.beginPath(); c.arc(cx - 1.2, cy - .8, .6, 0, 7); c.arc(cx + 1.2, cy - .8, .6, 0, 7); c.fill(); c.strokeStyle = cloth; c.lineWidth = .8; c.beginPath(); c.arc(cx, cy + .3, 1.8, .3, PI - .3); c.stroke(); }
      }
      break;
    case 'dunjacka':
      c.save(); clipBody(); c.strokeStyle = shade(cloth, -.25); c.lineWidth = 1; for (let yy = bTop + 4; yy < bTop + bH; yy += 4.2) { c.beginPath(); c.moveTo(-W2, yy); c.quadraticCurveTo(0, yy + 1.4, W2, yy); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-W2 + 2, bTop + 1, 2.2, bH - 2); c.restore();
      c.beginPath(); c.roundRect(-W2 + 1.5, bTop - 2, bodyW - 3, 4, 2); c.fillStyle = shade(cloth, -.1); c.fill(); O(1);
      if (!back) { c.strokeStyle = '#d8d8de'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, bTop + 1); c.lineTo(0, hipY + 2); c.stroke(); }
      break;
    case 'vast':
      if (!back) {
        vshirt(11); collar('#f4f1ea');
        c.fillStyle = shade(cloth, -.1); c.beginPath(); c.moveTo(-4.5, bTop); c.lineTo(0, bTop + 11); c.lineTo(-1.5, bTop + 11); c.closePath(); c.fill();
        buttons(.8, bTop + 13, hipY, shade(cloth, -.45), 3.2);
        c.fillStyle = shade(cloth, -.15); for (const sd of [-1, 1]) c.fillRect(sd * 5 - 2, hipY - 6, 4, 1.2);
      } else { c.fillStyle = shade(cloth, -.12); c.fillRect(-W2 + 3, hipY - 6, bodyW - 6, 2); }
      break;
    case 'kostym':
      if (!back) {
        vshirt(12); c.fillStyle = shade(cloth, -.2); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 4.5, bTop); c.lineTo(sd * 7, bTop); c.lineTo(sd * 1, bTop + 12); c.closePath(); c.fill(); }
        const tie = shade(CLOTHC[((L.pc ?? 8) + 4) % CLOTHC.length], -.05); c.fillStyle = tie; c.beginPath(); c.moveTo(-1.3, bTop + 1); c.lineTo(1.3, bTop + 1); c.lineTo(1.6, bTop + 10); c.lineTo(0, bTop + 12); c.lineTo(-1.6, bTop + 10); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .7; c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(W2 - 5.5, bTop + 7); c.lineTo(W2 - 2.5, bTop + 7); c.lineTo(W2 - 3.2, bTop + 5); c.lineTo(W2 - 4.2, bTop + 6); c.closePath(); c.fill();
        buttons(.8, bTop + 14, hipY - 1, shade(cloth, -.45), 3.5);
      }
      break;
    case 'fluga':
      if (!back) { collar(shade(cloth, .3)); buttons(0, bTop + 8, hipY, shade(cloth, -.35)); c.fillStyle = '#1d1d24'; c.beginPath(); c.moveTo(0, bTop + 2.4); c.lineTo(-3.6, bTop + .4); c.lineTo(-3.6, bTop + 4.4); c.closePath(); c.moveTo(0, bTop + 2.4); c.lineTo(3.6, bTop + .4); c.lineTo(3.6, bTop + 4.4); c.closePath(); c.fill(); c.beginPath(); c.arc(0, bTop + 2.4, 1, 0, 7); c.fill(); }
      break;
    case 'paljett': {
      if (!back) neckU(5, 3.5);
      c.save(); clipDress();
      for (let i = 0; i < 26; i++) { const x = ((i * 53) % 23) - 11.5, y = bTop + 2 + ((i * 31) % Math.max(4, Math.round(bH))), k = .4 + .6 * Math.abs(Math.sin(t * 3 + i * 1.7)); c.globalAlpha = k; c.fillStyle = i % 3 ? '#fff' : shade(cloth, .5); c.beginPath(); c.arc(x, y, .9, 0, 7); c.fill(); }
      c.restore(); c.globalAlpha = 1;
      break;
    }
    case 'morgonrock':
      if (!back) {
        c.fillStyle = shade(cloth, .3); c.beginPath(); c.moveTo(-4, bTop); c.lineTo(0, bTop + 9); c.lineTo(4, bTop); c.closePath(); c.fill();
        c.strokeStyle = shade(cloth, .45); c.lineWidth = 2.2; c.beginPath(); c.moveTo(-5, bTop); c.lineTo(1, bTop + bH); c.stroke();
        c.fillStyle = shade(cloth, .25); c.beginPath(); c.roundRect(-W2 - 1, hipY - 4, bodyW + 2, 3, 1.5); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .8; c.stroke();
        c.strokeStyle = shade(cloth, .25); c.lineWidth = 1.6; c.beginPath(); c.moveTo(2, hipY - 2.5); c.lineTo(3.5, hipY + 4); c.moveTo(2, hipY - 2.5); c.lineTo(.5, hipY + 4.5); c.stroke();
      } else { c.fillStyle = shade(cloth, .25); c.fillRect(-W2 - 1, hipY - 4, bodyW + 2, 3); }
      break;
    case 'onesie':
      if (!back) { c.strokeStyle = '#f4f1ea'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, bTop + 1); c.lineTo(0, hipY + 1); c.stroke(); c.beginPath(); c.roundRect(-4.5, hipY - 8, 9, 5, 2); c.fillStyle = shade(cloth, .2); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .8; c.stroke(); }
      c.fillStyle = shade(cloth, .2); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-W2 + 3 + i * (bodyW - 6) / 4, bTop + 4 + (i % 2) * 3, 1, 0, 7); c.fill(); }
      break;
    case 'yogaset':
      c.fillStyle = skin; c.fillRect(-W2 + .8, hipY - 6.5, bodyW - 1.6, 3.2); c.strokeStyle = OUT; c.lineWidth = .8; c.beginPath(); c.moveTo(-W2 + .8, hipY - 6.5); c.lineTo(W2 - .8, hipY - 6.5); c.stroke();
      c.fillStyle = pants; c.beginPath(); c.roundRect(-W2 + .2, hipY - 3.5, bodyW - .4, 6, 2.5); c.fill(); O(1);
      if (!back) { neckU(5, 4.5); c.fillStyle = shade(pants, .3); c.fillRect(-W2 + 1, hipY - 3.3, bodyW - 2, 1.2); }
      break;
    case 'cykeltroja': {
      c.save(); clipBody(); const st = CLOTHC[((L.oc || 0) + 3) % CLOTHC.length]; c.fillStyle = st; c.fillRect(-W2, bTop + 7, bodyW, 3); c.fillStyle = '#fff'; c.fillRect(-W2, bTop + 10, bodyW, 1.2); c.restore();
      if (!back) { c.strokeStyle = shade(cloth, -.35); c.lineWidth = 1; c.beginPath(); c.moveTo(0, bTop); c.lineTo(0, bTop + 7); c.stroke(); c.fillStyle = '#d8d8de'; c.fillRect(-.8, bTop + 1, 1.6, 2.2); }
      else { c.fillStyle = '#fff'; c.font = `800 ${6}px sans-serif`; c.textAlign = 'center'; c.fillText(String(((L.skin || 0) * 7 + 3) % 99), 0, hipY - 4); }
      break;
    }
    case 'surfshorts': {
      c.beginPath(); c.roundRect(-W2 - .5, hipY - 4, bodyW + 1, 8, 3); c.fillStyle = cloth; c.fill(); O();
      c.save(); c.beginPath(); c.roundRect(-W2 - .5, hipY - 4, bodyW + 1, 8, 3); c.clip(); for (let i = 0; i < 6; i++) { const x = -W2 + 1 + i * (bodyW / 5), y = hipY - 2 + (i % 2) * 3; c.fillStyle = i % 2 ? '#fff' : '#f6d04d'; for (let p = 0; p < 4; p++) { c.beginPath(); c.ellipse(x + Math.cos(p * PI / 2) * 1.2, y + Math.sin(p * PI / 2) * 1.2, 1, .6, p * PI / 2, 0, 7); c.fill(); } } c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = .9; c.beginPath(); c.moveTo(-1, hipY - 3.5); c.lineTo(-2, hipY); c.moveTo(1, hipY - 3.5); c.lineTo(2, hipY); c.stroke();
      if (!back) { c.fillStyle = shade(skin, -.3); c.beginPath(); c.arc(.8, hipY - 7, .7, 0, 7); c.fill(); }
      break;
    }
    case 'tankini':
      c.fillStyle = skin; c.fillRect(-W2 + .8, hipY - 5, bodyW - 1.6, 2.6);
      c.fillStyle = shade(cloth, -.1); c.beginPath(); c.roundRect(-W2 + .2, hipY - 2.5, bodyW - .4, 5.6, 2.5); c.fill(); O(1);
      c.save(); c.beginPath(); c.rect(-W2, bTop, bodyW, hipY - 5 - bTop); c.clip(); c.fillStyle = 'rgba(255,255,255,.45)'; for (let yy = bTop + 4; yy < hipY - 5; yy += 4) c.fillRect(-W2, yy, bodyW, 1.4); c.restore();
      if (!back) neckU(5, 4);
      break;
  }
}

// ångmoln som täcker kroppen i duschen och badet
function steamVeil(c, bodyW, bTop, hipY, t, low) {
  const W2 = bodyW / 2, y0 = bTop + 3, y1 = hipY + (low ? 6 : 12);
  c.save();
  c.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 6; i++) { const a = t * .7 + i * 1.1; c.beginPath(); c.arc(Math.sin(a) * (W2 + 4), y0 + (y1 - y0) * (i / 5) + Math.cos(a * 1.3) * 2, 9, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(248,250,255,.9)';
  for (let i = 0; i < 9; i++) {
    const row = i % 3, col = Math.floor(i / 3), a = t * 1.1 + i * 1.7;
    const x = (col - 1) * (W2 * .75) + Math.sin(a) * 1.4, y = y0 + 4 + row * ((y1 - y0 - 6) / 2) + Math.cos(a) * 1.2;
    c.beginPath(); c.arc(x, y, 5.6 + Math.sin(a * .8) * .8, 0, 7); c.fill();
  }
  c.strokeStyle = 'rgba(190,205,225,.55)'; c.lineWidth = .8;
  for (let i = 0; i < 3; i++) { const y = y0 + 5 + i * ((y1 - y0 - 6) / 2); c.beginPath(); c.arc(-W2 * .4, y + 2, 3, .3, 2.6); c.arc(W2 * .45, y + 1, 3.4, .4, 2.7); c.stroke(); }
  c.restore();
}
