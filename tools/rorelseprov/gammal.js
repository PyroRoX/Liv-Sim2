// Den gamla figurritningen (före rörelseskelettet), bara för jämförelsen i tools/rorelseprov.html.
// Kopierad från js/render.js och js/fp3sim.js (commit c63503c) och omdöpt.
function drawSimGammal(c, s, x, y, S) {
  const L = wornLook(s), skin = SKINS[L.skin % SKINS.length], hair = HAIRC[L.hc % HAIRC.length], cloth = CLOTHC[L.oc % CLOTHC.length], pants = CLOTHC[(L.pc ?? 8) % CLOTHC.length];
  const OF = L.outfit, coatC = CLOTHC[(L.cc ?? 5) % CLOTHC.length], swimwear = SWIMWEAR.has(OF);
  const shorts = !!L.shorts || SHORTS_OF.has(OF), shC = OF === 'badbyxor' || OF === 'surfshorts' ? cloth : pants;
  const shoeC = shoeOf(OF, cloth, skin);
  const sleeve = L.coat ? 'long' : NO_SLEEVE.has(OF) ? 'none' : SHORT_SLEEVE.has(OF) ? 'short' : 'long', slC = L.coat ? coatC : SLEEVE_COL[OF] || cloth;
  const LH = L.hat && HAT_FLAT[L.hair] ? { ...L, hair: HAT_FLAT[L.hair] } : L;
  const t = R.time + s.id * .37;
  // riktning på skärmen
  const sdx = s.dir[0] - s.dir[1], sdy = s.dir[0] + s.dir[1];
  const back = sdy < -0.05, flip = sdx < 0;
  const pose = s.pose, anim = s.anim, PT = s._part; // PT: bara en del (för 3D-vyn): 'torso' | 'hair'
  c.save(); c.translate(x, y);
  // skugga
  if (!PT && pose !== 'lie' && pose !== 'bath') { c.beginPath(); c.ellipse(0, 0, 13 * S, 5.5 * S, 0, 0, 7); c.fillStyle = 'rgba(40,30,60,.22)'; c.fill(); }
  if (s.stage === 'bebis') { drawBaby(c, s, S, skin, hair); c.restore(); return; }
  if (pose === 'lie') {
    // ligg längs sängens riktning
    const d = s.dir, ang = Math.atan2((d[0] + d[1]) * .5, d[0] - d[1]);
    c.rotate(ang + Math.PI / 2); c.scale(.85, .85);
    c.translate(0, 26 * S);
  }
  if (pose === 'bath') { c.translate(0, 8); }
  c.scale(flip ? -S : S, S);
  const bodyW = { smal: 14, mellan: 17, rund: 22 }[L.body] || 17;
  const walk = anim === 'walk' || pose === 'run', sp = pose === 'run' ? 16 : 10;
  const sw = walk ? Math.sin(t * sp) : 0;
  let bob = walk ? Math.abs(Math.cos(t * sp)) * 2 : 0;
  if (anim === 'dance') bob = Math.abs(Math.sin(t * 6)) * 5;
  if (anim === 'jump') bob = Math.abs(Math.sin(t * 5)) * 18;
  if (pose === 'swing') { c.rotate(Math.sin(t * 2.5) * .35); }
  const sit = pose === 'sit' || pose === 'swing';
  c.translate(0, -bob);
  const out = () => { c.strokeStyle = OUT; c.lineWidth = 1.6 / S; c.stroke(); };
  const rr = (x0, y0, w, h, r, fill) => { c.beginPath(); c.roundRect(x0, y0, w, h, r); c.fillStyle = fill; c.fill(); out(); };
  const hipY = sit ? (pose === 'swing' ? -12 : -5) : -18, shoulderY = hipY - 19;
  const elder = s.stage === 'aldre';
  // huvudets mått + hår som hänger bakom kroppen (framifrån)
  const hy = shoulderY - 12 + (elder ? 1 : 0), hr = s.stage === 'barn' ? 13 : 12;
  const sway = walk ? Math.sin(t * sp) * .07 : anim === 'dance' || anim === 'jump' || anim === 'splash' ? Math.sin(t * 6) * .13 : Math.sin(t * 1.1) * .015;
  if (PT === 'hair') { hairDraw(c, LH, hy, hr, hair, back, 'bak', S, 1.6 / S, sway); c.restore(); return; }
  if (PT === 'hairf') { hairDraw(c, LH, hy, hr, hair, back, 'fram', S, 1.6 / S, sway); hatDraw(c, L, hy, hr, back, 1.6 / S, t); c.restore(); return; }
  if (!PT) hairDraw(c, LH, hy, hr, hair, back, 'bak', S, 1.6 / S, sway);
  // ben
  if (!PT && pose !== 'bath') {
    const legC = CLOTH_LEGS.has(OF) ? cloth : SKIN_LEGS.has(OF) || shorts ? skin : pants, tc = shorts ? shC : legC;
    if (sit && pose === 'swing') {
      rr(-bodyW / 2 + 1, hipY - 3, 7, 8, 3, tc); rr(bodyW / 2 - 8, hipY - 3, 7, 8, 3, tc);
      rr(-bodyW / 2 + 1, hipY + 2, 6.5, 10, 3, legC); rr(bodyW / 2 - 7.5, hipY + 2, 6.5, 10, 3, legC);
      rr(-bodyW / 2, hipY + 10, 8.5, 4.5, 2.2, shoeC); rr(bodyW / 2 - 8.5, hipY + 10, 8.5, 4.5, 2.2, shoeC);
    } else if (sit) {
      // sittande: låren pekar framåt (åt +x efter spegling), underbenen hänger ner mot golvet
      const floor0 = Math.min(20 / S - 1, hipY + 21), knee = bodyW / 2 + 5, dy0 = back ? -3 : 3;
      // på toa: byxorna nere vid knäna (under kjol och klänning syns trosorna)
      const toa = !!(s.cur && s.cur.it === 'toa'), bandC = !toa ? null : shorts ? shC : SKIN_LEGS.has(OF) ? '#f4f1ea' : pants, tcS = toa ? skin : tc;
      for (const [k, ox] of [[0, -3.5], [1, 3.5]]) {
        const ped = anim === 'bike' ? Math.sin(t * 8 + k * Math.PI) * 3 : 0, dy = dy0 - Math.max(0, ped), floor = floor0 - ped;
        const lc = k === 0 ? shade(tcS, -.12) : tcS, lcb = k === 0 ? shade(toa ? skin : legC, -.12) : toa ? skin : legC, sx0 = ox * .35, yo = (k === 0 ? -1.5 : 1.5) * (back ? -1 : 1);
        c.save(); c.translate(sx0, yo);
        // lår
        c.beginPath(); c.moveTo(-4, hipY - 3.2); c.lineTo(knee, hipY - 3.2 + dy); c.lineTo(knee, hipY + 3.4 + dy); c.lineTo(-4, hipY + 3.4); c.closePath(); c.fillStyle = lc; c.fill(); out();
        c.beginPath(); c.arc(knee, hipY + dy + .1, 3.4, -Math.PI / 2, Math.PI / 2); c.fillStyle = lc; c.fill(); out();
        // underben och sko
        rr(knee - 3.6, hipY + dy, 6.4, floor - hipY - dy - 3, 3, lcb); if (shorts && !toa) { c.beginPath(); c.arc(knee, hipY + dy + .1, 3.4, -Math.PI / 2, Math.PI / 2); c.fillStyle = lc; c.fill(); out(); }
        if (toa) { const bc = k === 0 ? shade(bandC, -.12) : bandC; rr(knee - 4.6, hipY + dy + 1, 8.6, 6.4, 2.6, bc); c.strokeStyle = shade(bandC, -.3); c.lineWidth = .8; c.beginPath(); c.moveTo(knee - 3.4, hipY + dy + 3.4); c.lineTo(knee + 2.6, hipY + dy + 4.2); c.stroke(); }
        rr(knee - 4, floor - 4.5, 9.5, 4.5, 2.2, shoeC);
        c.restore();
      }
    } else {
      for (const side of [-1, 1]) {
        const ph = side * sw; const lift = Math.max(0, ph) * 3;
        c.save(); c.translate(side * 4.2, hipY);
        rr(-3.2, 0, 6.4, -hipY - 1 - lift, 3, legC); if (shorts) rr(-3.5, -1, 7, 8.5, 3, shC);
        rr(-4 + ph * 1.5, -hipY - 4 - lift, 8.5, 4.5, 2.2, shoeC);
        c.restore();
      }
    }
  }
  // kropp
  const dressy = DRESSY.has(OF), bTop = shoulderY, bH = hipY - shoulderY + (dressy && !sit ? 8 : 3);
  c.beginPath();
  if (OF === 'festklanning') { const gb = sit ? hipY + 8 : -2.5; c.moveTo(-bodyW / 2 + 2, bTop); c.lineTo(bodyW / 2 - 2, bTop); c.quadraticCurveTo(bodyW / 2 - 1, hipY - 3, bodyW / 2 + 6, gb); c.quadraticCurveTo(0, gb + 2.5, -bodyW / 2 - 6, gb); c.quadraticCurveTo(-bodyW / 2 + 1, hipY - 3, -bodyW / 2 + 2, bTop); c.closePath(); }
  else if (dressy) { c.moveTo(-bodyW / 2 + 2, bTop); c.lineTo(bodyW / 2 - 2, bTop); c.lineTo(bodyW / 2 + 4, bTop + bH); c.lineTo(-bodyW / 2 - 4, bTop + bH); c.closePath(); }
  else c.roundRect(-bodyW / 2, bTop, bodyW, bH, 6);
  c.fillStyle = BARE_TORSO.has(OF) ? skin : cloth; c.fill(); out();
  // ränderna syns även bakifrån (annars ser tröjan ut som bar hud)
  if (L.outfit === 'randig') { c.save(); c.beginPath(); c.roundRect(-bodyW / 2, bTop, bodyW, bH, 6); c.clip(); c.fillStyle = 'rgba(255,255,255,.6)'; for (let yy = bTop + 3; yy < hipY + 3; yy += 5) c.fillRect(-bodyW, yy, bodyW * 2, 2.2); c.restore(); }
  if (L.outfit === 'kjol') { c.beginPath(); c.moveTo(-bodyW / 2 + .5, hipY - 4); c.lineTo(bodyW / 2 - .5, hipY - 4); c.lineTo(bodyW / 2 + 4, hipY + (sit ? 4 : 7)); c.quadraticCurveTo(0, hipY + (sit ? 6 : 9), -bodyW / 2 - 4, hipY + (sit ? 4 : 7)); c.closePath(); c.fillStyle = pants; c.fill(); out(); c.strokeStyle = shade(pants, -.2); c.lineWidth = .9; c.beginPath(); for (const xx of [-4, 0, 4]) { c.moveTo(xx * .8, hipY - 3); c.lineTo(xx * 1.3, hipY + 6); } c.stroke(); }
  if (L.outfit === 'stickad') { c.save(); c.beginPath(); c.roundRect(-bodyW / 2, bTop, bodyW, bH, 6); c.clip(); c.strokeStyle = shade(cloth, -.18); c.lineWidth = 1; c.beginPath(); for (let xx = -bodyW / 2 + 3; xx < bodyW / 2; xx += 3.2) { for (let yy = bTop + 5; yy < hipY + 2; yy += 3) { c.moveTo(xx - 1, yy); c.lineTo(xx, yy + 1.5); c.lineTo(xx + 1, yy); } } c.stroke(); c.fillStyle = shade(cloth, -.12); c.fillRect(-bodyW, hipY - 1, bodyW * 2, 4); c.restore(); }
  if (!back) {
    if (L.outfit === 'linne') { c.fillStyle = skin; c.beginPath(); c.moveTo(-bodyW / 2 + 3.5, bTop - .5); c.quadraticCurveTo(0, bTop + 7, bodyW / 2 - 3.5, bTop - .5); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6 / S; c.stroke(); }
    if (L.outfit === 'stickad') { c.beginPath(); c.ellipse(0, bTop + 1, 5, 2.6, 0, 0, Math.PI); c.strokeStyle = shade(cloth, -.25); c.lineWidth = 2; c.stroke(); }
    if (L.outfit === 'skjorta') { c.fillStyle = shade(cloth, .35); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, bTop + 4); c.lineTo(sd * 5.5, bTop - .5); c.lineTo(sd * 2.5, bTop + 5.5); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } c.fillStyle = shade(cloth, -.35); for (let yy = bTop + 8; yy < hipY; yy += 4) { c.beginPath(); c.arc(0, yy, .9, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-bodyW / 2 + 3, bTop + 6, 3.5, 3); }
    if (L.outfit === 'jacka') { c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(-3.5, bTop); c.lineTo(3.5, bTop); c.lineTo(3, hipY + 1); c.lineTo(-3, hipY + 1); c.closePath(); c.fill(); c.strokeStyle = shade(cloth, -.35); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3.5, bTop); c.lineTo(-3, hipY + 2); c.moveTo(3.5, bTop); c.lineTo(3, hipY + 2); c.stroke(); c.fillStyle = shade(cloth, -.15); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 3.5, bTop); c.lineTo(sd * 7, bTop - .3); c.lineTo(sd * 3.3, bTop + 8); c.closePath(); c.fill(); } c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-bodyW / 2 + 2.5, hipY - 7, 4, 1.4); c.fillRect(bodyW / 2 - 6.5, hipY - 7, 4, 1.4); }
    if (L.outfit === 'kjol') { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(0, bTop + 1, 3.6, 0, Math.PI); c.fill(); }
    if (L.outfit === 'kavaj') { c.beginPath(); c.moveTo(-3, bTop); c.lineTo(0, bTop + 9); c.lineTo(3, bTop); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(0, bTop + 9); c.lineTo(0, hipY); c.strokeStyle = shade(cloth, -.3); c.lineWidth = 1; c.stroke(); c.fillStyle = '#e2553f'; c.fillRect(-1, bTop + 2, 2, 7); }
    if (L.outfit === 'hoodie') { c.beginPath(); c.roundRect(-5, hipY - 7, 10, 5, 2); c.fillStyle = shade(cloth, -.12); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, bTop + 1); c.lineTo(-2, bTop + 7); c.moveTo(2, bTop + 1); c.lineTo(2, bTop + 7); c.stroke(); }
    if (L.outfit === 'overall') { c.fillStyle = shade(cloth, .25); c.fillRect(-bodyW / 2 + 2, bTop + 1, bodyW - 4, 6); c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(-4, bTop + 8, 1.5, 0, 7); c.arc(4, bTop + 8, 1.5, 0, 7); c.fill(); }
    if (L.outfit === 'tshirt') { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, bTop + 8, 3, 0, 7); c.fill(); }
  }
  outfitDeco(c, L, OF, cloth, pants, skin, bodyW, bTop, bH, hipY, sit, back, S, t);
  // armar
  const arm = (side, ang, len = 15) => {
    c.save(); c.translate(side * (bodyW / 2 - 1), shoulderY + 3); c.rotate(ang * side);
    rr(-3, -2, 6, len, 3, sleeve === 'long' ? slC : skin);
    if (sleeve === 'short') rr(-3.2, -2.5, 6.4, 6, 3, cloth);
    if (sleeve !== 'long' && side === 1) tattooDraw(c, L, len);
    if (L.coat) { c.fillStyle = shade(coatC, -.18); c.fillRect(-3, len - 5.5, 6, 2.2); }
    else if (CUFFS[OF]) { c.fillStyle = OF === 'smoking' || OF === 'kostym' || OF === 'vast' ? '#fff' : shade(cloth, OF === 'skjorta' || OF === 'fluga' ? .3 : -.15); c.fillRect(-3, len - 5.5, 6, 2); }
    else if (OF === 'overall_tr') { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(1, -1, 1.2, len - 4); }
    c.beginPath(); c.arc(0, len - 1, 3.4, 0, 7); c.fillStyle = skin; c.fill(); out();
    c.restore();
  };
  let aL = .12, aR = .12;
  if (walk) { aL = .1 + sw * .45; aR = .1 - sw * .45; }
  const hands = ['use', 'cook', 'type', 'paint', 'game', 'read', 'eat', 'guitar', 'piano', 'rock', 'cuddle', 'clay', 'garden', 'arcade'].includes(anim);
  if (hands) { aL = -.55 + Math.sin(t * (anim === 'type' || anim === 'piano' ? 14 : 5)) * .12; aR = -.55 - Math.sin(t * (anim === 'cook' ? 6 : 14)) * .12; }
  if (anim === 'eat') { aR = -1.9 + Math.max(0, Math.sin(t * 3)) * 1.2; aL = -.5; }
  if (anim === 'talk') { aR = -.3 + Math.sin(t * 4) * .4; }
  if (anim === 'dance') { aL = -2.4 + Math.sin(t * 6) * .5; aR = -2.4 - Math.sin(t * 6) * .5; }
  if (anim === 'wave') { aR = -2.6 + Math.sin(t * 10) * .3; }
  if (anim === 'watch') { aL = .3; aR = .3; }
  if (anim === 'lift') { const k = Math.sin(t * 3); aL = -2.2 + k * .8; aR = -2.2 + k * .8; }
  if (anim === 'box') { aL = -.75 - Math.max(0, Math.sin(t * 9)) * .9; aR = -.75 - Math.max(0, -Math.sin(t * 9)) * .9; }
  if (anim === 'jump') { aL = -2.5 + Math.sin(t * 5) * .4; aR = -2.5 + Math.sin(t * 5) * .4; }
  if (anim === 'yoga') { const k = Math.sin(t * 1.1); aL = -2.75 + k * .2; aR = -2.75 - k * .2; }
  if (anim === 'bike') { aL = -1.1; aR = -1.1; }
  if (anim === 'drum') { aL = -.9 + Math.sin(t * 16) * .35; aR = -.9 - Math.sin(t * 16) * .35; }
  if (anim === 'sing') { aR = -2.3; aL = -.4 + Math.sin(t * 3) * .5; }
  if (anim === 'scope') { aL = -1.3; aR = -1.3; }
  if (anim === 'cue') { aL = -1.2; aR = -.9 + Math.sin(t * 2.5) * .25; }
  if (pose === 'run') { aL = -.2 + sw * .9; aR = -.2 - sw * .9; }
  if (pose === 'swing') { aL = -2.8; aR = -2.8; }
  if (anim === 'hug' || anim === 'kiss') { aL = .95 + Math.sin(t * 3) * .05; aR = -1.35; }
  if (anim === 'hi5') { aR = -2.85; aL = .15; }
  if (anim === 'armkrok') { aR = -.75; aL = .12; }
  if (anim === 'laugh') { aL = .45 + Math.sin(t * 18) * .12; aR = .45 - Math.sin(t * 18) * .12; }
  if (anim === 'cross') { aL = 1.2; aR = 1.05; }
  if (anim === 'comfort') { aR = -1.25 + Math.sin(t * 2) * .05; aL = .12; }
  if (anim === 'angry') { aR = -1.7 + Math.sin(t * 9) * .35; aL = .35; }
  if (anim === 'shrug') { aL = -.6; aR = -.6; }
  if (anim === 'splash') { aL = -1.6 + Math.sin(t * 7) * .9; aR = -1.6 - Math.sin(t * 7) * .9; }
  if (!PT) { arm(-1, aL); arm(1, aR); }
  if (OF === 'naken') steamVeil(c, bodyW, bTop, hipY, t, sit || pose === 'bath');
  if (L.scarf) scarfDraw(c, L, bodyW, bTop, back, S);
  necklaceDraw(c, L, bTop, back);
  if (PT) { c.restore(); return; }
  // föremål i händerna
  if (!back) {
    if (s.carry && ['plate', 'pizza'].includes(s.carry.k)) { c.beginPath(); c.ellipse(0, shoulderY + 12, 9, 3.5, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); out(); c.fillStyle = s.carry.pizza ? '#f2a541' : '#e98a3f'; c.beginPath(); c.ellipse(0, shoulderY + 10.5, 6, 2.4, 0, 0, 7); c.fill(); }
    if ((s.carry && s.carry.k === 'book') || anim === 'read') { rr(-8, shoulderY + 7, 16, 11, 2, ['#e2553f', '#3fa7d6', '#5fbf6f', '#a05bd6'][(s.carry && s.carry.c) || 0]); c.fillStyle = '#fff'; c.fillRect(-.5, shoulderY + 8, 1, 9); }
    if (anim === 'guitar') { c.save(); c.translate(2, shoulderY + 14); c.rotate(-.5); c.fillStyle = '#e2553f'; c.beginPath(); c.ellipse(0, 0, 8, 6.5, 0, 0, 7); c.fill(); out(); c.fillStyle = '#5a3a20'; c.fillRect(6, -2, 16, 3.5); c.restore(); }
    if (anim === 'paint') { c.fillStyle = '#c98d5a'; c.save(); c.translate(bodyW / 2 + 2, shoulderY + 4); c.rotate(-.8 + Math.sin(t * 5) * .3); c.fillRect(-1, -12, 2, 12); c.fillStyle = '#e2553f'; c.fillRect(-1.5, -14, 3, 3); c.restore(); }
    if (anim === 'game') { rr(-7, shoulderY + 8, 14, 7, 3, '#3b3b48'); }
    if (anim === 'lift') { const th = aL, hx = bodyW / 2 - 1 - 14 * Math.sin(th), hy2 = shoulderY + 3 + 14 * Math.cos(th); for (const sd of [-1, 1]) { c.fillStyle = '#3b3b48'; c.fillRect(sd * hx - 6, hy2 - 1, 12, 2); rr(sd * hx - 7, hy2 - 3, 3, 6, 1, '#3b3b48'); rr(sd * hx + 4, hy2 - 3, 3, 6, 1, '#3b3b48'); } }
    if (anim === 'box') { for (const [sd, a0] of [[-1, aL], [1, aR]]) { const th = a0 * sd, hx = sd * (bodyW / 2 - 1) - 14 * Math.sin(th), hy2 = shoulderY + 3 + 14 * Math.cos(th); c.beginPath(); c.arc(hx, hy2, 4.5, 0, 7); c.fillStyle = '#e2553f'; c.fill(); out(); } }
    if (anim === 'sing') { const th = aR, hx = (bodyW / 2 - 1) - 14 * Math.sin(th), hy2 = shoulderY + 3 + 14 * Math.cos(th); rr(hx - 1.5, hy2 - 2, 3, 8, 1, '#2e2e36'); c.beginPath(); c.arc(hx, hy2 - 3, 3, 0, 7); c.fillStyle = '#9aa3b2'; c.fill(); out(); }
    if (anim === 'drum') for (const [sd, a0] of [[-1, aL], [1, aR]]) { const th = a0 * sd, hx = sd * (bodyW / 2 - 1) - 14 * Math.sin(th), hy2 = shoulderY + 3 + 14 * Math.cos(th); c.strokeStyle = '#e8c48a'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx, hy2); c.lineTo(hx + sd * 3, hy2 + 9); c.stroke(); }
    if (anim === 'cue') { c.strokeStyle = '#e8c48a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-bodyW / 2 - 6, shoulderY + 16); c.lineTo(bodyW / 2 + 16 + Math.sin(t * 2.5) * 3, shoulderY + 12); c.stroke(); }

  }
  // huvud
  c.beginPath(); c.ellipse(-hr + 1, hy + 1, 3, 3.6, 0, 0, 7); c.ellipse(hr - 1, hy + 1, 3, 3.6, 0, 0, 7); c.fillStyle = skin; c.fill(); out();
  c.beginPath(); c.arc(0, hy, hr, 0, 7); c.fillStyle = skin; c.fill(); out();
  if (!back) faceDraw(c, s, L, hy, hr, hair, S, anim, t, elder);
  // hår framför
  hairDraw(c, LH, hy, hr, hair, back, 'fram', S, 1.6 / S, sway);
  if (!back) browDraw(c, s, L, hy, hair);
  hatDraw(c, L, hy, hr, back, 1.6 / S, t);
  jewelDraw(c, L, hy, hr, back, 1.6 / S);
  if (anim === 'shower' || pose === 'bath') { c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-10 + i * 5, hy - hr + 2 + (i % 2) * 2, 3.5, 0, 7); c.fill(); } }
  if (pose === 'lie' && s.stage !== 'bebis') { // täcke
    c.fillStyle = s.cur && objById(s.cur.obj) ? (OBJ[objById(s.cur.obj).t].cols[(objById(s.cur.obj).c || 0) % 4] || '#7aa6e0') : '#7aa6e0';
    if (s.cur && objById(s.cur.obj) && OBJ[objById(s.cur.obj).t].draw === 'bed') { c.beginPath(); c.roundRect(-bodyW / 2 - 6, shoulderY + 4, bodyW + 12, 40, 6); c.fill(); out(); }
  }
  c.restore();
}
function f3SBuildGammal(s, A, sit, seatZ = 20) {
  const St = (STAGES[s.stage] || {}).s || 1;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const e = { root, body, legs: [], arms: [], A, sit };
  const M = col => f3Mat(col);
  if (s.stage === 'bebis') {
    const onesie = s.g === 'k' ? '#ffc4d8' : '#bcd9f7';
    body.add(f3SMesh(f3SBall(), M(onesie), 0, 12, 0, 11, 8, 9));
    e.headCv = f3SCanvas(256, 128); e.headMat = f3STexMat(e.headCv);
    e.head = f3SMesh(f3SBall(), e.headMat, 0, 22, 0, 8.5, 8.5, 8.5); e.head.userData.ol = true; body.add(e.head);
    f3SBabyTex(e, s, A); e.baby = true; f3SOutline(root, St); return e;
  }
  const bw = A.bodyW / 2, dz = bw * .72, hipY = sit ? -5 : -18, shoulderY = hipY - 19, hy = shoulderY - 12 + (A.elder ? 1 : 0), hr = A.hr;
  e.hipY = hipY; e.shoulderY = shoulderY; e.hy = hy;
  // kropp: texturer framifrån och bakifrån
  const longGown = A.OF === 'festklanning' && !sit;
  const x0 = -(bw + 8), x1 = bw + 8, ty0 = shoulderY - 3, ty1 = longGown ? 0 : hipY + 12;
  const tw = Math.round((x1 - x0) * F3S_K), th = Math.round((ty1 - ty0) * F3S_K);
  e.torsoF = f3SCanvas(tw, th); e.torsoB = f3SCanvas(tw, th);
  f3SPart(e.torsoF, s, 'torso', false, sit, x0, ty0, x1, ty1); f3SPart(e.torsoB, s, 'torso', true, sit, x0, ty0, x1, ty1);
  e.torsoMatF = f3STexMat(e.torsoF); e.torsoMatB = f3STexMat(e.torsoB);
  body.add(new THREE.Mesh(f3STorsoGeo(x1, bw + .4, dz, ty0, ty1, 1, {}), e.torsoMatF));
  body.add(new THREE.Mesh(f3STorsoGeo(x1, bw + .4, dz, ty0, ty1, -1, {}), e.torsoMatB));
  e.torsoBox = [x0, ty0, x1, ty1];
  const topC = BARE_TORSO.has(A.OF) ? A.skin : A.naken ? '#f4f6fa' : A.cloth;
  const cap = f3SMesh(f3SGeo('scap', () => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2)), M(topC), 0, -(shoulderY + 1.2), 0, bw - 1, 1, dz - .8); cap.userData.noOl = true; body.add(cap);
  // fyllning inuti kroppen (syns om man tittar snett genom kanten)
  { const fill = f3SMesh(f3SBall(), M(topC), 0, -(shoulderY + hipY) / 2, 0, bw - .6, (hipY - shoulderY) / 2 + 1, dz - .6); fill.userData.noOl = true; body.add(fill); }
  // hals och huvud
  body.add(f3SMesh(f3SCyl(3.2, 6), M(A.skin), 0, -(hy + hr - 4), 0));
  e.headCv = f3SCanvas(1024, 512); e.headMat = f3STexMat(e.headCv);
  e.head = f3SMesh(f3SBall(), e.headMat, 0, -hy, 0, hr, hr, hr); e.head.userData.ol = true; body.add(e.head);
  for (const sd of [-1, 1]) body.add(f3SMesh(f3SBall(), M(A.skin), sd * (hr - 1), -(hy + 1), -.5, 2.2, 3.6, 3));
  // frisyr i 3D (fp3hair.js) och hatt
  const hairG = f3HairBuild(s, A); hairG.position.set(0, -hy, 0); body.add(hairG); e.hair = hairG;
  const hat = f3HatBuild(s, A); if (hat) { hat.position.set(0, -hy, 0); body.add(hat); }
  // ben och skor
  const toa = !!(s.cur && s.cur.it === 'toa');
  if (s.pose !== 'bath') for (const sd of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(sd * 4.2, -hipY, 0); body.add(leg);
    const legCol = A.legC, topCol = A.shorts ? A.shC : A.legC;
    if (sit) {
      const knee = bw + 5, floor = seatZ / St - hipY;      // låren framåt, underbenen ned till golvet (lokalt y=0 är sitsen)
      if (floor < 12) {
        // sitter på golvet (eller nästan): benen rakt fram
        const thigh = f3SMesh(f3SCyl(3.3, knee + 14), M(toa ? A.skin : topCol), 0, 0, -2); thigh.rotation.x = -Math.PI / 2; leg.add(thigh);
        if (A.shorts) { const sh = f3SMesh(f3SCyl(3.6, 9), M(A.shC), 0, 0, -2); sh.rotation.x = -Math.PI / 2; leg.add(sh); }
        leg.add(f3SShoe(A, 0, 2.5, knee + 12.5, true));
        e.legs.push(leg); continue;
      }
      const thigh = f3SMesh(f3SCyl(3.3, knee + 2), M(toa ? A.skin : topCol), 0, 0, -2); thigh.rotation.x = -Math.PI / 2; leg.add(thigh);
      const shin = f3SMesh(f3SCyl(3.1, floor - 2), M(toa ? A.skin : legCol), 0, 0, knee - 1); leg.add(shin);
      leg.add(f3SMesh(f3SBall(), M(toa ? A.skin : topCol), 0, 0, knee - 1, 3.4, 3.4, 3.4));
      if (toa) leg.add(f3SMesh(f3SCyl(3.7, 5), M(A.shorts ? A.shC : SKIN_LEGS.has(A.OF) ? '#f4f1ea' : A.pants), 0, -1, knee - 1));
      leg.add(f3SShoe(A, 0, -floor, knee + 1.5));
    } else {
      const len = -hipY - 1;
      leg.add(f3SMesh(f3SCyl(3.2, len), M(legCol)));
      if (A.shorts) leg.add(f3SMesh(f3SCyl(3.6, 8.5), M(A.shC), 0, 1, 0));
      leg.add(f3SShoe(A, 0, -(len + 1), 1.5));
    }
    e.legs.push(leg);
  }
  // armar (vrids runt axeln)
  for (const sd of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sd * (bw - 1), -(shoulderY + 3), 0); body.add(arm);
    arm.add(f3SMesh(f3SCyl(3, 15), M(A.sleeve === 'long' ? A.slC : A.skin), 0, 2, 0));
    if (A.sleeve === 'short') arm.add(f3SMesh(f3SCyl(3.3, 6), M(A.cloth), 0, 2.5, 0));
    if (A.naken) arm.add(f3SMesh(f3SCyl(3.2, 4), M('#f4f6fa'), 0, 2.5, 0));
    arm.add(f3SMesh(f3SBall(), M(A.skin), 0, -14, 0, 3.4, 3.4, 3.4));
    arm.add(f3SMesh(f3SBall(), M(A.skin), sd * -1.6, -13, 2.2, 1.3, 1.9, 1.3));   // tumme
    arm.add(f3SMesh(f3SBall(), M(A.sleeve === 'long' ? A.slC : A.sleeve === 'short' ? A.cloth : A.skin), 0, 0, 0, 3.2, 3.2, 3.2));
    e.arms.push(arm);
  }
  // täcke i sängen
  if (s.pose === 'lie') {
    const o = s.cur && objById(s.cur.obj);
    if (o && OBJ[o.t].draw === 'bed') { const col = OBJ[o.t].cols[(o.c || 0) % 4] || '#7aa6e0'; body.add(f3SMesh(f3Box(A.bodyW + 14, 40, dz * 2 + 6), M(col), 0, -(shoulderY + 4) - 20, 1)); }
  }
  // saker i händerna
  const props = new THREE.Group(); body.add(props); e.props = props;
  f3SOutline(root, St);
  return e;
}
function f3SArmsGammal(s, t, walk, sw) {
  const anim = s.anim, pose = s.pose; let aL = .12, aR = .12;
  if (walk) { aL = .1 + sw * .45; aR = .1 - sw * .45; }
  if (F3S_HANDS.includes(anim)) { aL = -.55 + Math.sin(t * (anim === 'type' || anim === 'piano' ? 14 : 5)) * .12; aR = -.55 - Math.sin(t * (anim === 'cook' ? 6 : 14)) * .12; }
  if (anim === 'eat') { aR = -1.9 + Math.max(0, Math.sin(t * 3)) * 1.2; aL = -.5; }
  if (anim === 'talk') aR = -.3 + Math.sin(t * 4) * .4;
  if (anim === 'dance') { aL = -2.4 + Math.sin(t * 6) * .5; aR = -2.4 - Math.sin(t * 6) * .5; }
  if (anim === 'wave') aR = -2.6 + Math.sin(t * 10) * .3;
  if (anim === 'lift') { const k = Math.sin(t * 3); aL = aR = -2.2 + k * .8; }
  if (anim === 'box') { aL = -.75 - Math.max(0, Math.sin(t * 9)) * .9; aR = -.75 - Math.max(0, -Math.sin(t * 9)) * .9; }
  if (anim === 'jump') aL = aR = -2.5 + Math.sin(t * 5) * .4;
  if (anim === 'yoga') { const k = Math.sin(t * 1.1); aL = -2.75 + k * .2; aR = -2.75 - k * .2; }
  if (anim === 'bike') aL = aR = -1.1;
  if (anim === 'drum') { aL = -.9 + Math.sin(t * 16) * .35; aR = -.9 - Math.sin(t * 16) * .35; }
  if (anim === 'sing') { aR = -2.3; aL = -.4 + Math.sin(t * 3) * .5; }
  if (anim === 'scope') aL = aR = -1.3;
  if (anim === 'cue') { aL = -1.2; aR = -.9 + Math.sin(t * 2.5) * .25; }
  if (pose === 'run') { aL = -.2 + sw * .9; aR = -.2 - sw * .9; }
  if (pose === 'swing') aL = aR = -2.8;
  if (anim === 'hug' || anim === 'kiss') { aL = .95 + Math.sin(t * 3) * .05; aR = -1.35; }
  if (anim === 'hi5') { aR = -2.85; aL = .15; }
  if (anim === 'armkrok') { aR = -.75; aL = .12; }
  if (anim === 'laugh') { aL = .45 + Math.sin(t * 18) * .12; aR = .45 - Math.sin(t * 18) * .12; }
  if (anim === 'cross') { aL = 1.2; aR = 1.05; }
  if (anim === 'comfort') { aR = -1.25 + Math.sin(t * 2) * .05; aL = .12; }
  if (anim === 'angry') { aR = -1.7 + Math.sin(t * 9) * .35; aL = .35; }
  if (anim === 'shrug') { aL = -.6; aR = -.6; }
  if (anim === 'splash') { aL = -1.6 + Math.sin(t * 7) * .9; aR = -1.6 - Math.sin(t * 7) * .9; }
  return [aL, aR];
}
const F3S_HANDS = ['use', 'cook', 'type', 'paint', 'game', 'read', 'eat', 'guitar', 'piano', 'rock', 'cuddle', 'clay', 'garden', 'arcade'];
// den gamla 3D-animationen (ur f3Sim): byggs om när posen ändras, armarna svänger på en sinus
function f3SimGammal(s, sc, cache, seatZ) {
  const A = f3SLook(s), sit = s.pose === 'sit' || s.pose === 'swing';
  const key = [Math.round(seatZ / 2), JSON.stringify(A.L), s.stage, s.pose].join('|');
  let e = cache.get(s.id);
  if (!e || e.key !== key) {
    if (e) sc.remove(e.root);
    e = f3SBuildGammal(s, A, sit, seatZ); e.key = key; e.headT = -1; cache.set(s.id, e); sc.add(e.root);
  }
  const t = R.time + s.id * .37, St = (STAGES[s.stage] || {}).s || 1;
  if (R.time - e.headT > .12 || R.time < e.headT) { e.headT = R.time; f3SHeadTex(e, s, A, t); }
  const d = s.dir, z0 = sit ? seatZ : 0;
  e.root.scale.setScalar(St / TZ); e.root.rotation.set(0, Math.atan2(d[0], d[1]), 0); e.root.position.set(s.x + (s.gx || 0), z0 / TZ, s.y + (s.gy || 0));
  const walk = s.anim === 'walk' || s.pose === 'run', sp = s.pose === 'run' ? 16 : 10, sw = walk ? Math.sin(t * sp) : 0;
  e.body.position.y = walk ? Math.abs(Math.cos(t * sp)) * 2 : 0;
  e.body.scale.y = walk ? 1 : 1 + Math.sin(t * 2.1) * .008;
  if (!e.sit) e.legs.forEach((l, i) => { l.rotation.x = (i ? 1 : -1) * sw * .5; });
  const [aL, aR] = f3SArmsGammal(s, t, walk, sw);
  e.arms.forEach((a, i) => { const ang = i ? aR : aL; a.rotation.set((ang - .12) * (ang < -1.5 ? 1 : 1.15), 0, (i ? 1 : -1) * (ang < -1.5 ? .25 : .1)); });
  f3SProps(e, s);
  e.head.rotation.z = walk ? Math.sin(t * sp) * .04 : Math.sin(t * 1.1) * .02;
  return e;
}
