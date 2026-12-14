// Buss3D – stadsbussen i Liv_Sim (från buss-3d.html). Används av tools/buss.js som bygger tools/models/buss.glb.
// Spelversion: kortad till 8,9 m med två axlar så att den passar på stadens gator (originalet är 13,5 m med tre axlar).
// Modellen är i meter: x = framåt (0 = bak, L = front), y = upp, z = höger sida (dörrsidan).
// Buss3D.render({yaw, pitch, dist, hjulVinkel}) returnerar en komplett SVG-sträng (viewBox 0 0 480 240).
const Buss3D = (() => {
  // destinationsskylten fram (svarta rutan ovanför framrutan) och linjenumret bak
  const LINJE = '3', MAL = 'Centrum';
  const L = 8.9, HW = 1.275, YB = 0.32, YT = 3.15, E = 0.006;
  const AXLAR = [2.05, 6.65];
  const W = 480, Hh = 240;

  // ---------- vektorer ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const centroid = ps => mul(ps.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / ps.length);
  const LJUS = norm([0.45, 0.85, 0.4]);

  // ---------- färg ----------
  function shade(hex, f) {
    let h = hex.slice(1); if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const ljusFaktor = n => 0.55 + 0.5 * Math.max(0, dot(n, LJUS));

  // ---------- geometri ----------
  // Rundad rektangel-profil i (y,z) vid x. Lika många punkter för alla profiler.
  function profil(x, hw, yb, yt, rt, rb, n = 5) {
    const pts = [];
    const arc = (cz, cy, r, a0, a1) => {
      for (let i = 0; i <= n; i++) {
        const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
        pts.push([x, cy + r * Math.sin(a), cz + r * Math.cos(a)]);
      }
    };
    arc(hw - rb, yb + rb, rb, -90, 0);
    arc(hw - rt, yt - rt, rt, 0, 90);
    arc(-hw + rt, yt - rt, rt, 90, 180);
    arc(-hw + rb, yb + rb, rb, 180, 270);
    return pts;
  }

  // Bygger konvex kropp av profilringar. Normaler orienteras utåt mot kroppens mittlinje.
  function loft(rings, color, midY, tagga) {
    const faces = [];
    const orient = (ps, ref) => {
      let n = norm(cross(sub(ps[1], ps[0]), sub(ps[2], ps[0])));
      if (dot(n, sub(centroid(ps), ref)) < 0) { n = mul(n, -1); ps = ps.slice().reverse(); }
      return { ps, n };
    };
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], B = rings[i + 1], m = A.length;
      for (let j = 0; j < m; j++) {
        const k = (j + 1) % m;
        const ps = [A[j], A[k], B[k], B[j]];
        const c = centroid(ps);
        const f = orient(ps, [c[0], midY, 0]);
        f.color = color; f.tag = tagga ? tagga(i, f.n) : null;
        faces.push(f);
      }
    }
    const c0 = centroid(rings[0]), c1 = centroid(rings[rings.length - 1]);
    const bak = orient(rings[0].slice(), add(c0, [1, 0, 0]));
    const fram = orient(rings[rings.length - 1].slice(), sub(c1, [1, 0, 0]));
    bak.color = fram.color = color;
    bak.tag = tagga ? 'back' : null; fram.tag = tagga ? 'front' : null;
    faces.push(bak, fram);
    return faces;
  }

  const KROPP = loft([
    profil(0, HW - 0.06, YB, YT - 0.05, 0.42, 0.04),
    profil(0.14, HW, YB, YT, 0.36, 0.04),
    profil(L - 0.16, HW, YB, YT, 0.36, 0.04),
    profil(L, HW - 0.08, YB, YT - 0.06, 0.4, 0.04),
  ], '#D7191F', (YB + YT) / 2, (i, n) => {
    if (i !== 1) return null;
    if (n[2] > 0.99) return 'side+';
    if (n[2] < -0.99) return 'side-';
    if (n[1] < -0.99) return 'botten';
    return null;
  });
  KROPP.forEach(f => { if (f.tag === 'botten') f.color = '#3A0608'; });

  const TAKKÅPA = loft([
    profil(2.0, 0.82, YT - 0.03, YT + 0.22, 0.12, 0.0),
    profil(2.35, 0.95, YT - 0.03, YT + 0.33, 0.16, 0.0),
    profil(6.5, 0.95, YT - 0.03, YT + 0.33, 0.16, 0.0),
    profil(6.9, 0.82, YT - 0.03, YT + 0.22, 0.12, 0.0),
  ], '#D7191F', YT + 0.15);

  function box(c, s, color) {
    const [x, y, z] = c, [a, b, d] = s.map(v => v / 2);
    const v = (i, j, k) => [x + i * a, y + j * b, z + k * d];
    const q = (ps, n) => ({ ps, n, color });
    return [
      q([v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), v(1, -1, 1)], [1, 0, 0]),
      q([v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), v(-1, -1, -1)], [-1, 0, 0]),
      q([v(-1, 1, -1), v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1)], [0, 1, 0]),
      q([v(-1, -1, 1), v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1)], [0, -1, 0]),
      q([v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)], [0, 0, 1]),
      q([v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1)], [0, 0, -1]),
    ];
  }

  function däck(x, s, bredd) {
    const n = 18, r = 0.5, zo = s * HW, zi = s * (HW - bredd);
    const ring = z => Array.from({ length: n }, (_, i) => {
      const a = i / n * Math.PI * 2;
      return [x + r * Math.cos(a), 0.5 + r * Math.sin(a), z];
    });
    const O = ring(zo), I = ring(zi), faces = [];
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n, ps = [O[i], O[k], I[k], I[i]];
      const c = centroid(ps);
      faces.push({ ps, n: norm([c[0] - x, c[1] - 0.5, 0]), color: '#1B1E21' });
    }
    faces.push({ ps: I.slice(), n: [0, 0, -s], color: '#121416' });
    return faces;
  }

  // ---------- dekaler på ytor (lokala koordinater a,b i meter) ----------
  const YTA = {
    'side+': { map: (a, b) => [a, b, HW + E], u: [1, 0, 0] },
    'side-': { map: (a, b) => [a, b, -HW - E], u: [-1, 0, 0] },
    front: { map: (a, b) => [L + E, b, -a], u: [0, 0, -1] },
    back: { map: (a, b) => [-E, b, a], u: [0, 0, 1] },
  };
  const rekt = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
  const cirkel = (a, b, r, n = 22) => Array.from({ length: n }, (_, i) => {
    const t = i / n * Math.PI * 2; return [a + r * Math.cos(t), b + r * Math.sin(t)];
  });
  function rundRekt(a0, a1, b0, b1, r, n = 4) {
    const p = [], hörn = [[a1 - r, b0 + r, -90], [a1 - r, b1 - r, 0], [a0 + r, b1 - r, 90], [a0 + r, b0 + r, 180]];
    for (const [ca, cb, s] of hörn) for (let i = 0; i <= n; i++) {
      const t = (s + 90 * i / n) * Math.PI / 180; p.push([ca + r * Math.cos(t), cb + r * Math.sin(t)]);
    }
    return p;
  }

  function dekaler() {
    const D = [];
    const d = (yta, grupp, poly, fill, extra = {}) => D.push({ yta, grupp, poly, fill, ...extra });
    const t = (yta, grupp, a, b, text, size, fill, extra = {}) => D.push({ yta, grupp, text, a, b, size, fill, ...extra });

    for (const s of ['side+', 'side-']) {
      const dörrsida = s === 'side+';
      d(s, 'kaross-dekor', rekt(0.14, L - 0.16, YB, 0.46), '#000', { op: 0.22 });
      for (const x of AXLAR) {
        const p = []; for (let i = 0; i <= 16; i++) { const t2 = Math.PI * i / 16; p.push([x + 0.62 * Math.cos(t2), 0.5 + 0.62 * Math.sin(t2)]); }
        p.push([x - 0.62, YB], [x + 0.62, YB]);
        d(s, 'kaross-dekor', [...p.slice(0, 17), [x - 0.62, YB], [x + 0.62, YB]], '#6E090D');
      }
      d(s, 'kaross-dekor', rekt(0.3, L - 0.3, 3.0, 3.04), '#fff', { op: 0.35 });
      // fönsterband
      d(s, 'fönster', rekt(0.36, L - 1.42, 1.24, 2.8), '#0B0F12');
      const P = [0.4, 1.8, 3.15, 4.3, 5.9, L - 1.46];
      for (let i = 0; i < P.length - 1; i++) {
        d(s, 'fönster', rekt(P[i] + 0.06, P[i + 1] - 0.06, 1.3, 2.74), '#1D2830', { glas: true });
        d(s, 'fönster', [[P[i] + 0.5, 2.74], [P[i] + 0.9, 2.74], [P[i] + 0.55, 1.3], [P[i] + 0.15, 1.3]], '#fff', { op: 0.09 });
      }
      if (!dörrsida) {
        d(s, 'fönster', rekt(L - 1.42, L - 0.22, 1.24, 2.8), '#0B0F12');
        d(s, 'fönster', rekt(L - 1.36, L - 0.28, 1.3, 2.74), '#1D2830');
      } else {
        for (const [id, x0, x1] of [['dörr-mitt', 3.15, 4.3], ['dörr-fram', L - 1.38, L - 0.24]]) {
          d(s, 'dörrar', rekt(x0, x1, YB + 0.04, 2.84), '#05080A', { id });
          const m = (x0 + x1) / 2;
          for (const [a0, a1, sida] of [[x0 + 0.05, m - 0.02, 'v'], [m + 0.02, x1 - 0.05, 'h']]) {
            d(s, 'dörrar', rekt(a0, a1, YB + 0.08, 2.78), '#1D2830', { klass: 'bu-dörrblad-' + sida });
            d(s, 'dörrar', rekt(a0, a1, 1.42, 1.5), '#05080A');
            d(s, 'dörrar', [[a0 + 0.08, 2.7], [a0 + 0.3, 2.7], [a0 + 0.08, 1.9]], '#fff', { op: 0.1 });
          }
        }
        for (let i = 0; i < 2; i++) {
          const a = 3.44 + i * 0.31; // på mittdörren
          d(s, 'text', rekt(a, a + 0.27, 0.95, 1.22), '#1E5FC8');
          d(s, 'text', cirkel(a + 0.135, 1.07, 0.07, 12), '#fff');
          d(s, 'text', cirkel(a + 0.135, 1.07, 0.04, 12), '#1E5FC8');
        }
      }
      t(s, 'text', dörrsida ? 5.17 : 4.35, 0.98, 'Länstrafiken', 0.2, '#ffffff');
    }

    // Front
    d('front', 'kaross-dekor', rekt(-1.2, 1.2, YB, 0.4), '#000', { op: 0.25 });
    d('front', 'fönster', rundRekt(-1.12, 1.12, 0.98, 2.66, 0.12), '#0B0F12');
    d('front', 'fönster', rundRekt(-1.08, 1.08, 1.01, 2.63, 0.1), '#2B3943', { glas: true });
    d('front', 'fönster', [[-0.2, 2.62], [0.2, 2.62], [-0.35, 1.02], [-0.75, 1.02]], '#fff', { op: 0.12 });
    d('front', 'fönster', cirkel(-0.55, 1.85, 0.13, 14), '#3B2A22', { op: 0.6 });
    d('front', 'fönster', [[-0.85, 1.3], [-0.25, 1.3], [-0.4, 1.68], [-0.7, 1.68]], '#2E3D4A', { op: 0.6 });
    d('front', 'ljus', rekt(-0.95, 0.95, 2.72, 2.98), '#0A0A0A');
    t('front', 'ljus', 0, 2.79, LINJE + ' ' + MAL, 0.2, '#FF9A1F', { mono: true });
    d('front', 'ljus', rekt(-1.19, 1.19, 0.58, 0.88), '#14191E');
    for (const sgn of [-1, 1]) {
      d('front', 'ljus', rekt(sgn > 0 ? 0.6 : -1.06, sgn > 0 ? 1.06 : -0.6, 0.73, 0.8), '#E8EEF2', { klass: 'bu-strålkastare' });
      for (let k = 0; k < 3; k++) d('front', 'ljus', cirkel(sgn * (0.7 + k * 0.13), 0.65, 0.035, 10), '#F6F7F2');
    }
    t('front', 'text', 0, 0.905, 'Länstrafiken', 0.085, '#ffffff');
    d('front', 'text', rekt(-0.27, 0.27, 0.36, 0.52), '#fff');
    d('front', 'text', rekt(-0.27, -0.22, 0.36, 0.52), '#1E4FB4');
    t('front', 'text', 0.025, 0.4, 'LIV 021', 0.12, '#111111');

    // Bak
    d('back', 'kaross-dekor', rekt(-1.15, 1.15, YB, 0.42), '#000', { op: 0.25 });
    d('back', 'fönster', rundRekt(-0.95, 0.95, 2.0, 2.85, 0.08), '#1D2830', { glas: true });
    d('back', 'ljus', rekt(-0.85, -0.35, 2.55, 2.78), '#0A0A0A');
    t('back', 'ljus', -0.6, 2.6, LINJE, 0.17, '#FF9A1F', { mono: true });
    for (const sgn of [-1, 1]) d('back', 'ljus', rundRekt(sgn > 0 ? 0.98 : -1.12, sgn > 0 ? 1.12 : -0.98, 0.6, 1.9, 0.05), '#B3060C');
    d('back', 'kaross-dekor', rekt(-0.7, 0.7, 0.6, 1.7), '#000', { op: 0.08 });
    t('back', 'text', 0, 1.1, 'Länstrafiken', 0.16, '#ffffff');
    return D;
  }
  const DEKALER = dekaler();

  // ---------- kamera & projektion ----------
  function kamera(o) {
    const yaw = o.yaw * Math.PI / 180, pitch = o.pitch * Math.PI / 180, D = o.dist || 24;
    const T = [L / 2, 1.55, 0];
    const C = add(T, [D * Math.cos(pitch) * Math.cos(yaw), D * Math.sin(pitch), D * Math.cos(pitch) * Math.sin(yaw)]);
    const f = norm(sub(T, C)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    const F = o.F || 760;
    const P = p => { const q = sub(p, C), z = dot(q, f); return [W / 2 + F * dot(q, r) / z, Hh * 0.53 - F * dot(q, u) / z]; };
    return { C, P };
  }
  const synlig = (face, C) => dot(face.n, sub(C, centroid(face.ps))) > 0;
  const pstr = ps => ps.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');

  // Skär sträckan C->P kroppens låda? (för att avgöra om ett objekt ritas bakom eller framför)
  function skymd(C, P) {
    const lo = [0.02, YB + 0.02, -HW + 0.02], hi = [L - 0.02, YT - 0.02, HW - 0.02];
    let t0 = 0, t1 = 1; const d = sub(P, C);
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (C[i] < lo[i] || C[i] > hi[i]) return false; continue; }
      let a = (lo[i] - C[i]) / d[i], b = (hi[i] - C[i]) / d[i];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 > t1) return false;
    }
    return true;
  }

  function render(o = {}) {
    o = { yaw: 38, pitch: 12, dist: 24, hjulVinkel: 0, ...o };
    const { C, P } = kamera(o);
    const out = [];
    const poly = (ps3, fill, attrs = '') => `<polygon points="${pstr(ps3.map(P))}" fill="${fill}" stroke="${fill}" stroke-width=".35" stroke-linejoin="round"${attrs}/>`;
    const facesSvg = faces => faces.filter(f => synlig(f, C)).map(f => poly(f.ps, shade(f.color, ljusFaktor(f.n)))).join('');

    // Skugga
    const sk = [[-0.35, 0.01, -HW - 0.35], [L + 0.35, 0.01, -HW - 0.35], [L + 0.35, 0.01, HW + 0.35], [-0.35, 0.01, HW + 0.35]];
    out.push(`<g id="skugga"><polygon points="${pstr(sk.map(P))}" fill="#000" opacity=".32" filter="url(#bu-mjuk)"/></g>`);

    // Extra objekt: däck, takkåpa, backspeglar
    const objekt = [];
    for (const x of AXLAR) for (const s of [1, -1]) {
      const f = däck(x, s, 0.32);
      objekt.push({ id: 'däck', svg: () => facesSvg(f), c: [x, 0.5, s * (HW - 0.2)] });
    }
    objekt.push({ id: 'tak', svg: () => facesSvg(TAKKÅPA), c: [6.6, YT + 0.2, 0] });
    for (const s of [1, -1]) {
      const arm = [[L - 0.1, 2.98, s * 1.1], [L + 0.18, 3.12, s * 1.22], [L + 0.42, 3.05, s * 1.36], [L + 0.46, 2.88, s * 1.4]];
      const huvud = box([L + 0.46, 2.6, s * 1.42], [0.09, 0.46, 0.24], '#14191E');
      objekt.push({
        id: 'backspegel', c: [L + 0.46, 2.6, s * 1.42], svg: () => {
          const z = dot(sub(arm[1], C), norm(sub([L / 2, 1.55, 0], C)));
          const sw = (0.05 * (o.F || 760) / z).toFixed(2);
          return `<polyline points="${pstr(arm.map(P))}" fill="none" stroke="#14191E" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>` + facesSvg(huvud);
        }
      });
    }
    const avst = ob => Math.hypot(...sub(ob.c, C));
    const bakom = objekt.filter(ob => skymd(C, ob.c)).sort((a, b) => avst(b) - avst(a));
    const framför = objekt.filter(ob => !skymd(C, ob.c)).sort((a, b) => avst(b) - avst(a));
    out.push(`<g id="bakom-kaross">${bakom.map(ob => `<g class="bu-${ob.id}">${ob.svg()}</g>`).join('')}</g>`);

    // Kaross (konvex: bara baksidesgallring behövs)
    const synligaTaggar = new Set();
    const kaross = [];
    for (const f of KROPP) if (synlig(f, C)) {
      kaross.push(poly(f.ps, shade(f.color, ljusFaktor(f.n))));
      if (f.tag) synligaTaggar.add(f.tag);
    }
    out.push(`<g id="kaross">${kaross.join('')}</g>`);

    // Dekaler per grupp, bara på synliga ytor
    const ytNormal = { 'side+': [0, 0, 1], 'side-': [0, 0, -1], front: [1, 0, 0], back: [-1, 0, 0] };
    const grupper = ['kaross-dekor', 'fönster', 'dörrar', 'ljus', 'text'];
    for (const g of grupper) {
      const delar = [];
      for (const dk of DEKALER) {
        if (dk.grupp !== g || !synligaTaggar.has(dk.yta)) continue;
        const Y = YTA[dk.yta], lf = ljusFaktor(ytNormal[dk.yta]);
        if (dk.text) {
          const O = Y.map(dk.a, dk.b), p0 = P(O), pu = P(add(O, Y.u)), pv = P(add(O, [0, 1, 0]));
          const m = [pu[0] - p0[0], pu[1] - p0[1], -(pv[0] - p0[0]), -(pv[1] - p0[1]), p0[0], p0[1]].map(v => v.toFixed(3));
          const font = dk.mono ? "Consolas,'Courier New',monospace" : "system-ui,'Segoe UI',Arial,sans-serif";
          const fill = dk.fill === '#FF9A1F' ? dk.fill : shade(dk.fill, Math.min(1, lf));
          delar.push(`<text transform="matrix(${m.join(',')})" font-family="${font}" font-size="${dk.size}" font-weight="700" fill="${fill}" text-anchor="middle">${dk.text}</text>`);
        } else {
          const fill = (dk.op || dk.fill === '#FF9A1F') ? dk.fill : shade(dk.fill, lf);
          let attrs = dk.op ? ` opacity="${dk.op}"` : '';
          if (dk.id) attrs += ` id="${dk.id}-${dk.yta === 'side+' ? 'h' : 'v'}"`;
          if (dk.klass) attrs += ` class="${dk.klass}"`;
          delar.push(`<polygon points="${pstr(dk.poly.map(([a, b]) => P(Y.map(a, b))))}" fill="${fill}"${attrs}/>`);
        }
      }
      out.push(`<g id="${g}">${delar.join('')}</g>`);
    }

    // Hjulens utsidor (fälgar) på synliga sidor
    const hjul = [];
    for (const s of ['side+', 'side-']) {
      if (!synligaTaggar.has(s)) continue;
      const Y = YTA[s], lf = ljusFaktor(s === 'side+' ? [0, 0, 1] : [0, 0, -1]);
      AXLAR.forEach((x, i) => {
        const g = [];
        const pp = pts => pstr(pts.map(([a, b]) => P(Y.map(a, b))));
        g.push(`<polygon points="${pp(cirkel(x, 0.5, 0.5, 28))}" fill="${shade('#1B1E21', lf)}"/>`);
        g.push(`<polygon points="${pp(cirkel(x, 0.5, 0.46, 28))}" fill="none" stroke="#2C3136" stroke-width=".8"/>`);
        g.push(`<polygon points="${pp(cirkel(x, 0.5, 0.3, 24))}" fill="${shade('#C3CAD1', lf)}" stroke="#5E666E" stroke-width=".5"/>`);
        g.push(`<polygon points="${pp(cirkel(x, 0.5, 0.25, 24))}" fill="${shade('#A9B1B9', lf)}"/>`);
        for (let k = 0; k < 8; k++) {
          const t = (o.hjulVinkel + k * 45) * Math.PI / 180;
          g.push(`<polygon points="${pp(cirkel(x + 0.17 * Math.cos(t), 0.5 + 0.17 * Math.sin(t), 0.028, 8))}" fill="#5E666E"/>`);
        }
        g.push(`<polygon points="${pp(cirkel(x, 0.5, 0.09, 14))}" fill="${shade('#8E979F', lf)}" stroke="#5E666E" stroke-width=".4"/>`);
        hjul.push(`<g id="hjul-${s === 'side+' ? 'h' : 'v'}${i + 1}">${g.join('')}</g>`);
      });
    }
    out.push(`<g id="hjul">${hjul.join('')}</g>`);
    out.push(`<g id="framför-kaross">${framför.map(ob => `<g class="bu-${ob.id}">${ob.svg()}</g>`).join('')}</g>`);

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}"><defs><filter id="bu-mjuk" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs><g id="buss">${out.join('')}</g></svg>`;
  }

  return { render, profil, L, HW, YB, YT, E, AXLAR, KROPP, TAKKÅPA, DEKALER, däck, box, YTA, cirkel };
})();
module.exports = Buss3D;
