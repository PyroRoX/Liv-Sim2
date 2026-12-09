// har.js — frisyrer och skägg. Ritas från drawSim i två lager:
// 'bak' (före huvudet: hår som hänger bakom huvudet) och 'fram' (efter ansiktet).
// Bakifrån (back) ritas allt i 'fram' så att håret täcker bakhuvudet.
const HAIR_GROUPS = [
  ['Kort', ['flint', 'tunt', 'snagg', 'kort', 'sidbena', 'tupe', 'undercut', 'spikar', 'tuppkam', 'lockar', 'pixie']],
  ['Mellan', ['lugg', 'page', 'vagigt', 'afro', 'dreads', 'manknut']],
  ['Långt', ['lang', 'lockigt', 'hast', 'hogsvans', 'flata', 'flator', 'tofsar']],
  ['Uppsatt & övrigt', ['knut', 'bullar', 'sjal']]
];
const BEARDS = [['', 'Inget'], ['stubb', 'Skäggstubb'], ['mustasch', 'Mustasch'], ['bocka', 'Pipskägg'], ['kort', 'Kort skägg'], ['hel', 'Helskägg']];
// frisyrer som har en del bakom huvudet
const HAIR_BACK = new Set(['lang', 'lockigt', 'page', 'vagigt', 'afro', 'dreads', 'hast', 'hogsvans', 'tofsar', 'flator', 'sjal', 'bullar']);

function hairDraw(c, L, cy, r, hair, back, layer, S, outW, sw = 0) {
  const st = L.hair || 'kort', dk = shade(hair, -.22), dk2 = shade(hair, -.38), lt = shade(hair, .28);
  const T = cy - r, PI = Math.PI;
  const P = () => new Path2D();
  const lw = outW;
  const fill = (p, col = hair, line = true) => { c.fillStyle = col; c.fill(p); if (line) { c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(p); } };
  // glans och skugga inuti en form
  const sheen = (p, o = {}) => {
    c.save(); c.clip(p);
    if (o.shadow !== false) { c.fillStyle = 'rgba(40,20,40,.16)'; c.beginPath(); c.ellipse(o.sx ?? -3, (o.sy ?? cy + 9), r + 6, o.sh ?? 7, 0, 0, 7); c.fill(); }
    c.strokeStyle = lt; c.globalAlpha = .7; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.arc(o.hx ?? -1, o.hy ?? cy + 1, o.hr ?? r - 2.5, PI * (o.a0 ?? 1.22), PI * (o.a1 ?? 1.42)); c.stroke();
    c.globalAlpha = .5; c.lineWidth = 1.3; c.beginPath(); c.arc(o.hx ?? -1, o.hy ?? cy + 1, (o.hr ?? r - 2.5) - 3, PI * ((o.a0 ?? 1.22) + .03), PI * ((o.a1 ?? 1.42) - .05)); c.stroke();
    c.restore();
  };
  const strands = (lines) => { c.strokeStyle = dk; c.lineWidth = .9; c.beginPath(); for (const l of lines) { c.moveTo(l[0], l[1]); c.quadraticCurveTo(l[2], l[3], l[4], l[5]); } c.stroke(); };
  // grundkalott: sidor ner till yL/yR, volym v, luggkant fr(p, R) från höger sida till vänster
  const cap = (v, yL, yR, fr) => {
    const p = P(), R = r + v;
    p.moveTo(-R, cy + yL); p.lineTo(-R, cy - 1); p.ellipse(0, cy - 1, R, R + v * .35, 0, PI, PI * 2); p.lineTo(R, cy + yR);
    if (back) p.quadraticCurveTo(0, cy + Math.max(yL, yR) + 5, -R, cy + yL); else fr(p, R);
    p.closePath(); return p;
  };
  const capBack = (v, nape) => cap(v, nape, nape);
  // vanliga luggkanter (från (R, cy+yR) till (-R, cy+yL))
  const frSweep = (yL) => (p, R) => { p.quadraticCurveTo(R - 2, cy - 6, 3, cy - 7.5); p.quadraticCurveTo(-5, cy - 6.5, -R + 1.5, cy - 2); p.lineTo(-R, cy + yL); };
  const frPart = (yL) => (p, R) => { p.quadraticCurveTo(R - 1, cy - 5, 4, cy - 6.5); p.quadraticCurveTo(-2, cy - 7.5, -4.5, T + 2.5); p.quadraticCurveTo(-R + 1, cy - 6, -R, cy + yL); };
  const frMiddle = (yL, yR, inner = r - 2.6) => (p, R) => { p.lineTo(inner + 1, cy + yR - 1); p.quadraticCurveTo(inner, cy - 3, 3.5, cy - 8); p.quadraticCurveTo(1, T + 2, -1, T + 2.5); p.quadraticCurveTo(-1.5, cy - 7, -inner + 1, cy - 3); p.quadraticCurveTo(-inner - .5, cy + yL - 4, -R + .5, cy + yL); };
  const frBangs = (yL, depth = -4.6) => (p, R) => {
    p.lineTo(R - 1, cy - 1.5);
    const n = 6; for (let i = 0; i <= n; i++) { const x = R - 2 - i * (2 * R - 4) / n; p.lineTo(x, cy + depth + (i % 2 ? 1.2 : 0) + (i === 0 || i === n ? 1.5 : 0)); }
    p.lineTo(-R + 1, cy - 1.5); p.lineTo(-R, cy + yL);
  };
  const shaved = (nape = 4) => { const p = P(); if (back) { p.arc(0, cy, r + .4, PI * .93, PI * 2.07); p.quadraticCurveTo(0, cy + nape + 4, -r * .99, cy + nape * .3); } else { p.moveTo(-r - .4, cy + 1); p.arc(0, cy, r + .4, PI, PI * 2); p.lineTo(r + .4, cy - 1); p.quadraticCurveTo(r - 2, cy - 7, 3, cy - 8); p.quadraticCurveTo(-5, cy - 8, -r + 1, cy - 3); } p.closePath(); c.globalAlpha = .55; c.fillStyle = hair; c.fill(p); c.globalAlpha = 1; return p; };
  const curlTex = (p, n, seed, rad = 2.2) => { c.save(); c.clip(p); c.strokeStyle = dk; c.lineWidth = .9; c.beginPath(); for (let i = 0; i < n; i++) { const a = (i * 2.399 + seed), d = Math.sqrt((i + .5) / n); const x = Math.cos(a) * d * (r + 6), y = cy - 3 + Math.sin(a) * d * (r + 6); c.moveTo(x + rad, y); c.arc(x, y, rad, 0, PI * 1.3); } c.stroke(); c.restore(); };
  const bun = (x, y, rad) => { const p = P(); p.arc(x, y, rad, 0, 7); fill(p); c.save(); c.clip(p); c.strokeStyle = dk; c.lineWidth = .9; c.beginPath(); c.arc(x + rad * .5, y + rad * .3, rad * .8, PI * 1.05, PI * 1.6); c.moveTo(x - rad * .7, y + rad * .1); c.arc(x - rad * .1, y + rad * .6, rad * .7, PI * 1.1, PI * 1.75); c.stroke(); c.strokeStyle = lt; c.globalAlpha = .7; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, rad - 1.6, PI * 1.15, PI * 1.45); c.stroke(); c.restore(); };
  const tie = (x, y, ang = 0) => { c.save(); c.translate(x, y); c.rotate(ang); c.beginPath(); c.roundRect(-2.6, -1.4, 5.2, 2.8, 1.2); c.fillStyle = '#e2553f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = lw * .8; c.stroke(); c.restore(); };
  const braid = (pts, w) => { // kedja av flätsegment längs punkter
    c.save(); if (sw) { c.translate(pts[0][0], pts[0][1]); c.rotate(sw * 1.4); c.translate(-pts[0][0], -pts[0][1]); }
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i], [nx, ny] = pts[Math.min(pts.length - 1, i + 1)], [px, py] = pts[Math.max(0, i - 1)], ang = Math.atan2(ny - py, nx - px) - PI / 2;
      const p = P(); p.ellipse(x, y, w * (1 - i / pts.length * .35), 3.3, ang, 0, 7); fill(p);
      c.strokeStyle = dk; c.lineWidth = .8; c.beginPath(); c.moveTo(x - w * .5, y - 1); c.lineTo(x + w * .2, y + 1.2); c.stroke();
    }
    const [ex, ey] = pts[pts.length - 1]; tie(ex, ey + 2.5); const p = P(); p.moveTo(ex - 2, ey + 3.5); p.lineTo(ex, ey + 8); p.lineTo(ex + 2, ey + 3.5); p.closePath(); fill(p);
    c.restore();
  };
  // långt hår bakom: en form från huvudets topp ner till yb
  const longBack = (w, yb, wave = 0, curly = false) => {
    const p = P(), R = r + w;
    p.moveTo(-R + 1, cy - 4); p.ellipse(0, cy - 2, R - 1, R + 1, 0, PI, PI * 2);
    const Rb = back ? r - 1.5 : R + 2; // bakifrån faller håret på ryggen, mellan armarna
    p.quadraticCurveTo(R + 1, cy + yb * .35, Rb, cy + yb - 2);
    const Wb = 2 * Rb;
    if (curly) { const n = 6; for (let i = 0; i < n; i++) { const x0 = Rb - (i + 1) * Wb / n; p.quadraticCurveTo(x0 + Wb / n / 2, cy + yb + 4, x0, cy + yb - 1); } }
    else if (wave) { const n = 4; for (let i = 0; i < n; i++) { const x0 = Rb - (i + 1) * Wb / n; p.quadraticCurveTo(x0 + Wb / n / 2, cy + yb + 3 * (i % 2 ? -1 : 1) + 1, x0, cy + yb); } }
    else { p.quadraticCurveTo(Rb - 1, cy + yb + 2, Rb - 4, cy + yb + 1); p.lineTo(-Rb + 4, cy + yb + 1); p.quadraticCurveTo(-Rb + 1, cy + yb + 2, -Rb, cy + yb - 2); }
    p.quadraticCurveTo(-R - 1, cy + yb * .35, -R + 1, cy - 4); p.closePath();
    fill(p, back ? hair : dk);
    if (back) { sheen(p, { hr: r - 1, hy: cy, sy: cy + yb, sh: 8 }); strands([[-4, cy - 4, -6, cy + yb * .5, -5, cy + yb - 2], [3, cy - 6, 5, cy + yb * .4, 4, cy + yb - 3], [0, cy + 2, -1, cy + yb * .6, 0, cy + yb]]); if (curly) curlTex(p, 16, 1.3); }
    return p;
  };
  // ----- bakre lagret (bara framifrån) -----
  if (layer === 'bak') {
    if (back) return;
    c.save(); if (sw) { c.translate(0, cy - 4); c.rotate(sw); c.translate(0, -(cy - 4)); }
    switch (st) {
      case 'lang': longBack(2, 24); break;
      case 'lockigt': { const p = longBack(4, 22, 0, true); curlTex(p, 18, .7); break; }
      case 'vagigt': longBack(3, 15, 1); break;
      case 'page': { const p = P(); p.moveTo(-r - 3, cy + 8); p.quadraticCurveTo(-r - 4, cy - 6, 0, cy - 6); p.quadraticCurveTo(r + 4, cy - 6, r + 3, cy + 8); p.quadraticCurveTo(0, cy + 13, -r - 3, cy + 8); fill(p, dk); break; }
      case 'afro': { const p = P(); p.arc(0, cy - 3, r + 7, 0, 7); fill(p); curlTex(p, 30, .4, 2.4); sheen(p, { hr: r + 4, hy: cy - 3, a0: 1.18, a1: 1.4, shadow: false }); break; }
      case 'dreads': for (let i = -4; i <= 4; i++) { const x = i * (r + 2) / 4.2, p = P(); p.roundRect(x - 2.2, cy - 6, 4.4, 16 + (Math.abs(i) < 3 ? 6 : 2) + (i % 2) * 2, 2.2); fill(p, i % 2 ? dk : hair); } break;
      case 'hast': { const p = P(); p.moveTo(-r + 1, cy - 3); p.quadraticCurveTo(-r - 9, cy + 2, -r - 5, cy + 14); p.quadraticCurveTo(-r - 2, cy + 18, -r + 1, cy + 13); p.quadraticCurveTo(-r - 2, cy + 6, -r + 4, cy); p.closePath(); fill(p); strands([[-r - 2, cy + 1, -r - 5, cy + 8, -r - 3, cy + 14]]); break; }
      case 'hogsvans': { const p = P(); p.moveTo(-6, T - 1); p.quadraticCurveTo(-r - 10, T - 2, -r - 6, cy + 10); p.quadraticCurveTo(-r - 3, cy + 15, -r, cy + 9); p.quadraticCurveTo(-r - 3, cy - 2, -3, T + 3); p.closePath(); fill(p); strands([[-r - 1, T + 4, -r - 6, cy + 2, -r - 4, cy + 9]]); break; }
      case 'tofsar': for (const sd of [-1, 1]) { const p = P(); p.moveTo(sd * (r - 2), cy - 6); p.quadraticCurveTo(sd * (r + 11), cy - 8, sd * (r + 7), cy + 9); p.quadraticCurveTo(sd * (r + 4), cy + 12, sd * (r + 1), cy + 6); p.quadraticCurveTo(sd * (r + 3), cy, sd * (r - 1), cy - 1); p.closePath(); fill(p); strands([[sd * (r + 2), cy - 4, sd * (r + 7), cy, sd * (r + 5), cy + 7]]); } break;
      case 'bullar': for (const sd of [-1, 1]) bun(sd * (r - 3), T + 1, 5.5); break;
      case 'flator': break;
      case 'sjal': { const p = P(); p.moveTo(-r - 3, cy - 2); p.quadraticCurveTo(-r - 6, cy + 14, -r - 8, cy + 20); p.lineTo(r + 8, cy + 20); p.quadraticCurveTo(r + 6, cy + 14, r + 3, cy - 2); p.closePath(); fill(p, dk); break; }
    }
    c.restore(); return;
  }
  // ----- främre lagret -----
  let p;
  switch (st) {
    case 'flint': { // blank skalle med glans
      c.save(); c.beginPath(); c.arc(0, cy, r, 0, 7); c.clip(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(-1, cy + 1, r - 3, PI * 1.22, PI * 1.4); c.stroke(); c.restore();
      break;
    }
    case 'tunt': { // hårkrans runt sidor och bak
      if (back) { c.save(); c.beginPath(); c.arc(0, cy, r + .4, 0, 7); c.clip(); p = P(); p.ellipse(0, cy + 7, r + 2, 11, 0, 0, 7); c.fillStyle = hair; c.fill(p); c.strokeStyle = dk; c.lineWidth = .9; c.beginPath(); c.moveTo(-5, cy - 2); c.lineTo(-5.5, cy + 6); c.moveTo(4, cy - 2); c.lineTo(4.5, cy + 6); c.stroke(); c.restore(); c.strokeStyle = OUT; c.lineWidth = lw; c.beginPath(); c.arc(0, cy, r, 0, 7); c.stroke(); }
      else for (const sd of [-1, 1]) { p = P(); p.moveTo(sd * (r - 1.5), cy - 7); p.quadraticCurveTo(sd * (r + 3.5), cy - 7, sd * (r + 2.2), cy - 1); p.quadraticCurveTo(sd * (r + 1.5), cy + 1, sd * (r - .2), cy); p.quadraticCurveTo(sd * (r - 2.5), cy - 3, sd * (r - 1.5), cy - 7); p.closePath(); fill(p); }
      c.save(); c.beginPath(); c.arc(0, cy, r, 0, 7); c.clip(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(-1, cy + 1, r - 3, PI * 1.22, PI * 1.4); c.stroke(); c.restore();
      break;
    }
    case 'snagg': { p = shaved(6); c.strokeStyle = shade(hair, -.1); c.globalAlpha = .6; c.lineWidth = .7; c.stroke(p); c.globalAlpha = 1; break; }
    case 'kort': p = cap(2, 0, 0, frSweep(0)); fill(p); sheen(p); if (!back) strands([[3, cy - 7.5, 6, T, 9, T + 1]]); else strands([[-3, T + 1, -4, cy, -2, cy + 4], [4, T + 2, 5, cy, 3, cy + 4]]); break;
    case 'sidbena': p = cap(2.5, 1, -1, frPart(1)); fill(p); sheen(p, { a0: 1.3, a1: 1.48 }); if (!back) strands([[-4.5, T + 2.5, 2, T - 2, 9, T + 3], [-4.5, T + 2.5, 0, T + 1, 6, cy - 6]]); else strands([[-2, T, -3, cy, -1, cy + 5], [5, T + 1, 6, cy, 4, cy + 5]]); break;
    case 'tupe': {
      p = cap(1.5, 0, 0, frSweep(0)); fill(p);
      if (!back) { const q = P(); q.moveTo(-r + 2, cy - 5); q.quadraticCurveTo(-r, T - 7, 4, T - 7); q.quadraticCurveTo(r + 4, T - 6, r - 1, cy - 6); q.quadraticCurveTo(4, cy - 9, -r + 2, cy - 5); q.closePath(); fill(q); sheen(q, { hr: r - 1, hy: cy - 3, a0: 1.25, a1: 1.55, shadow: false }); strands([[-4, T - 2, 2, T - 6, 9, T - 3], [-6, cy - 7, 0, T - 2, 7, cy - 8]]); }
      else { const q = P(); q.ellipse(0, T, r - 1, 5, 0, PI, PI * 2); fill(q); sheen(p); }
      break;
    }
    case 'undercut': {
      shaved(5);
      const q = P(); q.moveTo(-r + 1, cy - 4); q.quadraticCurveTo(-r, T - 4, 0, T - 4); q.quadraticCurveTo(r + 3, T - 4, r + 3, cy - 4);
      if (!back) { q.quadraticCurveTo(r + 2, cy - 1, r - 1, cy - 2); q.quadraticCurveTo(r - 3, cy - 7, 2, cy - 8); q.quadraticCurveTo(-5, cy - 8, -r + 1, cy - 4); }
      else q.quadraticCurveTo(0, cy - 1, -r + 1, cy - 4);
      q.closePath(); fill(q); sheen(q, { hy: cy - 2, a0: 1.25, a1: 1.5, shadow: false }); strands([[-5, T - 2, 3, T - 3, r, cy - 4], [-7, cy - 6, 0, T, r - 2, cy - 6]]);
      break;
    }
    case 'spikar': {
      p = P(); const n = 7, R1 = r + 6, R0 = r - 1; p.moveTo(-r - .5, cy + (back ? 5 : 0));
      for (let i = 0; i <= n; i++) { const a = PI * (1.02 + i / n * .96), len = R1 - (i % 3 === 1 ? 2 : 0) - (i === 0 || i === n ? 2 : 0), tw = .08; p.lineTo(Math.cos(a + tw) * len, cy - 2 + Math.sin(a + tw) * len); if (i < n) { const a2 = PI * (1.02 + (i + .5) / n * .96); p.lineTo(Math.cos(a2) * R0, cy - 2 + Math.sin(a2) * R0); } }
      p.lineTo(r + .5, cy + (back ? 5 : 0));
      if (back) p.quadraticCurveTo(0, cy + 9, -r - .5, cy + 5); else { p.quadraticCurveTo(r - 2, cy - 6, 3, cy - 7); p.lineTo(1, cy - 4.5); p.lineTo(-2, cy - 7); p.quadraticCurveTo(-6, cy - 6, -r - .5, cy); }
      p.closePath(); fill(p); sheen(p, { hy: cy - 2 }); break;
    }
    case 'tuppkam': {
      shaved(5); p = P(); const n = 5;
      p.moveTo(-4, cy - 6 - (back ? -4 : 0)); for (let i = 0; i <= n; i++) { const x = -4 + i * 8 / n, a = -PI / 2 + (x / r) * .9; p.lineTo(x + Math.cos(a) * 3, T - 8 - (i === 2 || i === 3 ? 2 : 0) + (i === 0 || i === n ? 3 : 0)); if (i < n) p.lineTo(x + 8 / n / 2, T + 1); }
      p.lineTo(4, cy - 6 - (back ? -4 : 0)); p.closePath(); fill(p); sheen(p, { hr: 9, hy: cy - 4, a0: 1.35, a1: 1.55, shadow: false }); break;
    }
    case 'lockar': {
      p = P(); const step = .4; for (let a = PI * .92; a <= PI * 2.09; a += step) { const px = Math.cos(a) * (r + .5), py = cy - 1 + Math.sin(a) * (r + .5); p.moveTo(px + 4.3, py); p.arc(px, py, 4.3, 0, 7); }
      p.moveTo(4.5, T + 3); p.arc(0, T + 3, 4.5, 0, 7);
      if (back) for (let a = .1; a <= PI - .1; a += .55) { const px = Math.cos(a) * (r - 2.5), py = cy + 1 + Math.sin(a) * 4; p.moveTo(px + 4.2, py); p.arc(px, py, 4.2, 0, 7); p.moveTo(px * .5 + 4, py - 6); p.arc(px * .5, py - 6, 4, 0, 7); }
      c.fillStyle = hair; c.fill(p, 'nonzero'); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(p);
      c.fillStyle = hair; c.fill(p, 'nonzero'); // täck inre linjer
      c.strokeStyle = dk; c.lineWidth = .9; c.beginPath(); for (let a = PI * .92; a <= PI * 2.09; a += step) { const px = Math.cos(a) * (r + .5), py = cy - 1 + Math.sin(a) * (r + .5); c.moveTo(px + 2, py + 1); c.arc(px, py + 1, 2, 0, PI * 1.2); } c.stroke();
      sheen(p, { shadow: false, hr: r + 1 }); break;
    }
    case 'pixie': {
      p = cap(2, 3, -1, (q, R) => { q.quadraticCurveTo(R - 2, cy - 4, R - 4, cy - 4); q.quadraticCurveTo(2, cy - 2.8, -5, cy - 4.2); q.quadraticCurveTo(-R + 2, cy - 4, -R + 1.5, cy - 1); q.lineTo(-R + .5, cy + 6); q.lineTo(-R, cy + 3); });
      fill(p); sheen(p, { a0: 1.25, a1: 1.45 }); if (!back) strands([[r - 3, T + 3, 3, cy - 7, -4, cy - 4.5], [r - 6, T + 1, 0, T + 3, -7, cy - 5]]); else strands([[-3, T + 1, -3, cy, -1, cy + 6]]);
      break;
    }
    case 'lugg': p = cap(2, 3, 3, frBangs(3)); fill(p); sheen(p); if (!back) strands([[-6, T + 2, -7, cy - 7, -6, cy - 4], [0, T + 1, 0, cy - 7, 1, cy - 4], [6, T + 2, 7, cy - 7, 6, cy - 4]]); else strands([[-3, T, -4, cy, -3, cy + 6], [4, T, 5, cy, 4, cy + 6]]); break;
    case 'page': {
      if (back) { p = P(); p.moveTo(-r - 3, cy + 9); p.lineTo(-r - 2, cy - 1); p.ellipse(0, cy - 1, r + 2, r + 3, 0, PI, PI * 2); p.lineTo(r + 3, cy + 9); p.quadraticCurveTo(0, cy + 13, -r - 3, cy + 9); fill(p); sheen(p, { sy: cy + 11 }); strands([[-4, T, -6, cy + 2, -5, cy + 9], [4, T, 6, cy + 2, 5, cy + 9]]); break; }
      p = cap(2.5, 9, 9, (q, R) => { q.quadraticCurveTo(R - 1, cy + 10.5, R - 3.5, cy + 7); q.lineTo(R - 3.2, cy - 2); q.lineTo(R - 3.5, cy - 4.5); const n = 5; for (let i = 0; i <= n; i++) q.lineTo(R - 4 - i * (2 * R - 8) / n, cy - 5 + (i % 2 ? .9 : 0)); q.lineTo(-R + 3.5, cy - 2); q.lineTo(-R + 3.2, cy + 7); q.quadraticCurveTo(-R + 1, cy + 10.5, -R, cy + 9); });
      fill(p); sheen(p, { shadow: false }); strands([[-r + 2, cy - 2, -r + 1.5, cy + 3, -r + 2, cy + 7], [r - 2, cy - 2, r - 1.5, cy + 3, r - 2, cy + 7], [0, T + 1, 1, cy - 8, 2, cy - 5]]);
      break;
    }
    case 'vagigt': {
      if (back) { p = longBack(3, 15, 1); break; }
      p = cap(3, 12, 12, (q, R) => { q.quadraticCurveTo(R + 1, cy + 14, R - 3, cy + 12); q.quadraticCurveTo(R - 1, cy + 6, R - 3.5, cy + 3); q.quadraticCurveTo(R - 2, cy - 4, 3, cy - 8); q.quadraticCurveTo(0, T + 3, -1, T + 3); q.quadraticCurveTo(-4, cy - 6, -R + 3.5, cy - 1); q.quadraticCurveTo(-R + 1, cy + 4, -R + 3, cy + 8); q.quadraticCurveTo(-R + 1, cy + 14, -R, cy + 12); });
      fill(p); sheen(p, { shadow: false }); strands([[-1, T + 3, -6, T + 4, -r + 2, cy - 2], [-1, T + 3, 5, T + 4, r - 2, cy - 2], [r - 1, cy, r + 1, cy + 6, r - 1, cy + 11], [-r + 1, cy, -r - 1, cy + 6, -r + 1, cy + 11]]);
      break;
    }
    case 'afro': {
      if (back) { p = P(); p.arc(0, cy - 3, r + 7, 0, 7); fill(p); curlTex(p, 30, .4, 2.4); sheen(p, { hr: r + 4, hy: cy - 3, sy: cy + 10, sh: 9 }); break; }
      p = P(); p.moveTo(-r - 1, cy + 2); p.quadraticCurveTo(-r - 1, T - 1, 0, T - 1.5); p.quadraticCurveTo(r + 1, T - 1, r + 1, cy + 2); const n = 7; for (let i = 0; i <= n; i++) { const x = r - i * 2 * r / n; p.lineTo(x, cy - 5.5 + (i % 2 ? -1.2 : 0) + (i === 0 || i === n ? 5 : (i === 1 || i === n - 1 ? 2 : 0))); } p.closePath();
      fill(p); curlTex(p, 12, 2.1, 1.8); break;
    }
    case 'dreads': {
      p = cap(2, 2, 2, frMiddle(2, 2, r - 1.5)); fill(p); sheen(p, { shadow: false });
      strands([[-1, T + 2, -6, T + 2, -r, cy - 3], [-1, T + 2, 5, T + 2, r, cy - 3]]);
      const locs = back ? [-8, -4, 0, 4, 8].map(x => [x, cy - 2, 18 + (Math.abs(x) < 5 ? 4 : 0)]) : [[-r - 2.5, cy - 3, 18], [-r + .8, cy, 15], [r + 2.5, cy - 3, 18], [r - .8, cy, 15]];
      for (const [x, y, h] of locs) { const q = P(); q.roundRect(x - 2.1, y, 4.2, h, 2.1); fill(q); c.strokeStyle = dk; c.lineWidth = .8; c.beginPath(); for (let yy = y + 4; yy < y + h - 1; yy += 3.5) { c.moveTo(x - 1.8, yy); c.lineTo(x + 1.8, yy + 1); } c.stroke(); }
      break;
    }
    case 'manknut': {
      p = cap(1.5, 1, 1, (q, R) => { q.quadraticCurveTo(R - 1, cy - 6, 3, cy - 8); q.quadraticCurveTo(-5, cy - 8, -R + 1, cy - 2); q.lineTo(-R, cy + 1); });
      if (!back) bun(-2, T - 2, 4.5);
      fill(p); sheen(p, { shadow: !back });
      if (back) { bun(0, cy - 4, 5); strands([[-r + 2, cy + 2, -6, cy - 5, -3, cy - 5], [r - 2, cy + 2, 6, cy - 5, 3, cy - 5]]); }
      else strands([[-4, cy - 8, -2, T + 2, 0, T], [3, cy - 8, 4, T + 2, 4, T]]);
      break;
    }
    case 'lang': case 'lockigt': {
      const curly = st === 'lockigt';
      if (back) { p = longBack(curly ? 4 : 2, curly ? 22 : 24, 0, curly); break; }
      p = cap(curly ? 3.5 : 2.5, 14, 14, (q, R) => {
        q.quadraticCurveTo(R - 1, cy + 16, R - 3.5, cy + 13); q.quadraticCurveTo(R - 2, cy + 6, R - 3.2, cy + 1); q.quadraticCurveTo(R - 3, cy - 5, 4, cy - 7.5); q.quadraticCurveTo(-1, cy - 9, -3.5, T + 2.5);
        q.quadraticCurveTo(-R + 3, cy - 6, -R + 3.2, cy + 1); q.quadraticCurveTo(-R + 2, cy + 6, -R + 3.5, cy + 13); q.quadraticCurveTo(-R + 1, cy + 16, -R, cy + 14);
      });
      fill(p); if (curly) curlTex(p, 14, 2.6, 2); sheen(p, { shadow: false, a0: 1.28, a1: 1.48 });
      strands([[-3.5, T + 2.5, 3, T + 1, r - 2, cy - 2], [r - 1, cy - 1, r, cy + 6, r - 1.5, cy + 13], [-r + 1, cy - 1, -r, cy + 6, -r + 1.5, cy + 13]]);
      break;
    }
    case 'hast': case 'hogsvans': case 'knut': case 'bullar': case 'flata': case 'flator': {
      // bakåtkammat med liten lugg
      if (back) {
        p = capBack(1.5, 4); fill(p); sheen(p);
        if (st === 'hast') { c.save(); if (sw) { c.translate(0, cy + 2); c.rotate(sw * 1.6); c.translate(0, -(cy + 2)); } const q = P(); q.moveTo(-3, cy + 2); q.quadraticCurveTo(-6, cy + 12, -1, cy + 19); q.quadraticCurveTo(1, cy + 20, 3, cy + 18); q.quadraticCurveTo(5, cy + 10, 3, cy + 2); q.closePath(); fill(q); strands([[0, cy + 3, -2, cy + 11, 0, cy + 18]]); c.restore(); tie(0, cy + 2); }
        if (st === 'hogsvans') { c.save(); if (sw) { c.translate(0, cy - 7); c.rotate(sw * 1.6); c.translate(0, -(cy - 7)); } const q = P(); q.moveTo(-3, cy - 7); q.quadraticCurveTo(-7, cy + 6, -1, cy + 13); q.quadraticCurveTo(2, cy + 14, 3, cy + 11); q.quadraticCurveTo(5, cy, 3, cy - 7); q.closePath(); fill(q); strands([[0, cy - 5, -2, cy + 4, 0, cy + 12]]); c.restore(); tie(0, cy - 7); }
        if (st === 'knut') bun(0, T + 1, 6);
        if (st === 'bullar') for (const sd of [-1, 1]) bun(sd * (r - 3), T + 1, 5.5);
        if (st === 'flata') braid([[0, cy + 3], [0, cy + 7.5], [0, cy + 12], [0, cy + 16.5], [0, cy + 21]], 3.4);
        if (st === 'flator') for (const sd of [-1, 1]) braid([[sd * (r - 2), cy + 3], [sd * (r - 1), cy + 7.5], [sd * (r - .5), cy + 12], [sd * (r - .5), cy + 16.5]], 3);
        strands([[-4, T + 1, -5, cy, -3, cy + 4], [4, T + 1, 5, cy, 3, cy + 4]]);
        break;
      }
      const two = st === 'flator' || st === 'tofsar';
      p = cap(1.5, 1, 1, two ? frMiddle(1, 1, r - 1) : (q, R) => { q.quadraticCurveTo(R - 1, cy - 4, R - 4, cy - 5); q.quadraticCurveTo(2, cy - 4, -2, cy - 6.5); q.quadraticCurveTo(-6, cy - 8, -R + 1.5, cy - 2); q.lineTo(-R, cy + 1); });
      if (st === 'knut') bun(0, T - 3, 6);
      fill(p); sheen(p, { shadow: false, hy: cy + 1 });
      if (two) strands([[-1, T + 2.5, -6, T + 3, -r + 1, cy - 2], [-1, T + 2.5, 4, T + 3, r - 1, cy - 2]]);
      else strands([[r - 4, cy - 5, 4, T + 1, -2, T], [-2, cy - 6.5, -4, T + 3, -6, T + 1]]);
      if (st === 'flata') braid([[r - 2, cy + 3], [r - .5, cy + 7.5], [r + .5, cy + 12], [r + 1, cy + 16.5], [r + 1, cy + 21]], 3.4);
      if (st === 'flator') for (const sd of [-1, 1]) braid([[sd * (r - .5), cy + 3], [sd * (r + .5), cy + 7.5], [sd * (r + 1), cy + 12], [sd * (r + 1), cy + 16.5]], 3);
      if (st === 'hast') tie(-r + 1, cy - 1, .6);
      if (st === 'hogsvans') tie(-4, T + 1, -.4);
      break;
    }
    case 'tofsar': {
      if (back) { for (const sd of [-1, 1]) { const q = P(); q.moveTo(sd * (r - 2), cy - 6); q.quadraticCurveTo(sd * (r + 11), cy - 8, sd * (r + 7), cy + 9); q.quadraticCurveTo(sd * (r + 4), cy + 12, sd * (r + 1), cy + 6); q.quadraticCurveTo(sd * (r + 3), cy, sd * (r - 1), cy - 1); q.closePath(); fill(q); } p = capBack(1.5, 4); fill(p); sheen(p); c.strokeStyle = dk; c.lineWidth = 1; c.beginPath(); c.moveTo(0, T - .5); c.lineTo(0, cy + 6); c.stroke(); for (const sd of [-1, 1]) tie(sd * (r - .5), cy - 4, sd * .5); break; }
      p = cap(1.5, 1, 1, frMiddle(1, 1, r - 1)); fill(p); sheen(p, { shadow: false }); strands([[-1, T + 2.5, -6, T + 3, -r + 1, cy - 2], [-1, T + 2.5, 4, T + 3, r - 1, cy - 2]]);
      for (const sd of [-1, 1]) tie(sd * (r + .5), cy - 4, sd * .5);
      break;
    }
    case 'sjal': {
      if (back) { p = P(); p.moveTo(-r - 3, cy - 2); p.ellipse(0, cy - 2, r + 3, r + 3.5, 0, PI, PI * 2); p.quadraticCurveTo(r + 4, cy + 12, r - 1, cy + 20); p.quadraticCurveTo(0, cy + 22, -r + 1, cy + 20); p.quadraticCurveTo(-r - 4, cy + 12, -r - 3, cy - 2); p.closePath(); fill(p); sheen(p, { hr: r, hy: cy - 1, sy: cy + 20, sh: 8 }); strands([[-4, T, -7, cy + 6, -7, cy + 18], [4, T, 7, cy + 6, 7, cy + 18]]); break; }
      p = P(); p.moveTo(-r - 3, cy + 2); p.ellipse(0, cy - 1, r + 3, r + 3.5, 0, PI, PI * 2); p.lineTo(r + 3, cy + 2); p.quadraticCurveTo(r + 2, cy + 12, r + 3, cy + 16); p.quadraticCurveTo(0, cy + 19, -r - 3, cy + 16); p.quadraticCurveTo(-r - 2, cy + 12, -r - 3, cy + 2); p.closePath();
      p.moveTo(.8 + r - 1.5, cy + 1); p.ellipse(.8, cy + 1.5, r - 1.5, r - .5, 0, 0, 7, true);
      c.fillStyle = hair; c.fill(p, 'evenodd'); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(p);
      sheen(p, { shadow: false, hr: r + 1.5, hy: cy - 1 }); c.strokeStyle = dk; c.lineWidth = .9; c.beginPath(); c.moveTo(-r - 1, cy + 6); c.quadraticCurveTo(0, cy + 17, r + 1, cy + 6); c.stroke();
      break;
    }
    default: p = cap(2, 0, 0, frSweep(0)); fill(p); sheen(p);
  }
  if (L.gray && p && !['flint', 'snagg', 'sjal'].includes(st)) { c.save(); c.clip(p); c.strokeStyle = '#e4e2ea'; c.globalAlpha = .75; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-r + 2, cy - 1); c.quadraticCurveTo(-r + 1, T + 2, -3, T - 1); c.moveTo(r - 2, cy + 1); c.quadraticCurveTo(r - 1, T + 3, 3, T); c.moveTo(-6, cy - 4); c.quadraticCurveTo(-5, T + 1, 0, T - 2); c.stroke(); c.restore(); }
}

// skägg — ritas i ansiktet (bara framifrån), före munnen
function beardDraw(c, L, cy, r, hair, mx, lw, after) {
  const b = L.beard; if (!b) return;
  const dk = shade(hair, -.22);
  if (!after) {
    if (b === 'stubb') { c.save(); c.beginPath(); c.arc(0, cy, r, 0, 7); c.clip(); c.fillStyle = hair; c.globalAlpha = .28; c.beginPath(); c.ellipse(mx, cy + 8.5, r - 1, 6.5, 0, 0, 7); c.fill(); c.globalAlpha = .5; for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26); c.fillRect(mx + Math.cos(a) * d * 9 - .4, cy + 8.5 + Math.sin(a) * d * 5 - .4, .8, .8); } c.restore(); }
    if (b === 'kort' || b === 'hel') {
      const big = b === 'hel', p = new Path2D();
      p.moveTo(-r + .3, cy - 1); p.lineTo(-r + 3, cy - 1);
      p.quadraticCurveTo(-r + 3.5, cy + 4, mx - 4.5, cy + 4.6); p.quadraticCurveTo(mx, cy + 3.6, mx + 4.5, cy + 4.6); p.quadraticCurveTo(r - 3.5, cy + 4, r - 3, cy - 1); p.lineTo(r - .3, cy - 1);
      if (big) { p.quadraticCurveTo(r + 1, cy + 10, mx + 5, cy + r + 4); p.quadraticCurveTo(mx, cy + r + 7, mx - 5, cy + r + 4); p.quadraticCurveTo(-r - 1, cy + 10, -r + .3, cy - 1); }
      else { p.quadraticCurveTo(r, cy + 9, mx + 3, cy + r + .5); p.quadraticCurveTo(mx, cy + r + 2, mx - 3, cy + r + .5); p.quadraticCurveTo(-r, cy + 9, -r + .3, cy - 1); }
      p.closePath(); c.fillStyle = hair; c.fill(p); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(p);
      c.save(); c.clip(p); c.strokeStyle = dk; c.lineWidth = .8; c.beginPath(); for (const x of [-6, -2, 2.5, 7]) { c.moveTo(mx + x, cy + 9); c.quadraticCurveTo(mx + x * 1.1, cy + 12, mx + x * .8, cy + (big ? 16 : 13)); } c.stroke(); c.restore();
      // läppar syns genom skägget
      c.fillStyle = shade(SKINS[L.skin % SKINS.length], -.08); c.beginPath(); c.ellipse(mx, cy + 7.2, 4.2, 2.6, 0, 0, 7); c.fill();
    }
    if (b === 'bocka') { const p = new Path2D(); p.ellipse(mx, cy + 10.6, 3.3, 2.8, 0, 0, 7); c.fillStyle = hair; c.fill(p); c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(p); }
    return;
  }
  // mustasch ovanpå munnen
  if (b === 'mustasch' || b === 'bocka' || b === 'kort' || b === 'hel') {
    const p = new Path2D(), y = cy + 5.2;
    p.moveTo(mx, y - .6); p.quadraticCurveTo(mx - 2.5, y - 2.4, mx - 4.6, y - .6); p.quadraticCurveTo(mx - 6.2, y + 1.6, mx - 6.8, y + .6); p.quadraticCurveTo(mx - 5, y + 2.6, mx - 2, y + 1.4); p.lineTo(mx, y + .8);
    p.lineTo(mx + 2, y + 1.4); p.quadraticCurveTo(mx + 5, y + 2.6, mx + 6.8, y + .6); p.quadraticCurveTo(mx + 6.2, y + 1.6, mx + 4.6, y - .6); p.quadraticCurveTo(mx + 2.5, y - 2.4, mx, y - .6); p.closePath();
    c.fillStyle = hair; c.fill(p); c.strokeStyle = OUT; c.lineWidth = lw * .8; c.stroke(p);
  }
}

// bebishår: en liten tofs/lock
function babyHair(c, hair) {
  c.strokeStyle = hair; c.lineWidth = 2.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-1, -14); c.quadraticCurveTo(-1, -18, 2, -18.5); c.quadraticCurveTo(4.5, -18, 3.5, -15.5); c.quadraticCurveTo(2, -14, 1, -16); c.stroke();
  c.beginPath(); c.moveTo(-3.5, -14); c.quadraticCurveTo(-5, -16.5, -6, -15.5); c.stroke();
}
