// Verktygslåda för fordonsmodeller i kod (Liv Sim 2). Alla nya fordon byggs med samma delar, så att de får
// samma detaljnivå: kaross och kupé (loft av tvärsnitt), hjul med fälgar och hjulhus, rutor, lampor, backspeglar,
// stötfångare, dörrspringor, regskyltar och dekaler (ritade på canvas). Resultatet skrivs som GLB i tools/models/
// och går sedan genom tools/carsprites.js (2D) och tools/modell3d.js (3D) som alla andra modeller.
//
// Koordinater (meter): x längs bilen (0 = bakre änden, L = fronten), y uppåt, z åt höger (vänster sida är z < 0).
// Lampornas materialnamn följer lampKind i carsprites.js/modell3d.js: Lampa_Halvljus, Lampa_Bakljus osv.
// Lacken heter alltid 'Lack' (och 'Lack2' för en andra färg), så att färgen kan bytas utan ny modell.
const fs = require('fs'), path = require('path');

// gemensamma färger: samma däck, fälgar, glas och plast på alla fordon
const FARG = {
  dack: '#1B1E21', dackSida: '#2A2E33', falg: '#C3CAD1', falgMork: '#6E777F', nav: '#8E979F', hjulhus: '#15181C',
  glas: '#2E3D4F', glasLjus: '#4A6078', plast: '#2C3036', svart: '#1E2126', krom: '#D5DBE1', grill: '#23262B',
  skylt: '#F4F5F2', skyltBla: '#1F4FA8', spegel: '#1A1F25', botten: '#202328', inredning: '#3A3D44', sate: '#4B4F58',
};
// lampornas material: namn, släckt färg och lysfärg (emissive, linjär)
const LAMPA = {
  halvljus: ['Lampa_Halvljus', '#E8EEF2', [1, .95, .8]],
  varsel: ['Lampa_Varselljus', '#F6F7F2', [1, 1, 1]],
  bakljus: ['Lampa_Bakljus', '#B3060C', [1, .05, .02]],
  broms: ['Lampa_Bromsljus', '#B3060C', [1, 0, 0]],
  back: ['Lampa_Backljus', '#E4E6E8', [1, 1, 1]],
  blink_v: ['Lampa_Blinkers_v', '#D9820F', [1, .55, 0]],
  blink_h: ['Lampa_Blinkers_h', '#D9820F', [1, .55, 0]],
  bla_v: ['Lampa_Blåljus', '#1C4FD8', [.15, .4, 1]],
  bla_h: ['Lampa_Blåljus_h', '#1C4FD8', [.15, .4, 1]],
  markering: ['Lampa_Markering', '#D9820F', [1, .55, 0]],
  positions: ['Lampa_Positions', '#F2F2EA', [1, .95, .85]],
  skylt: ['Lampa_Skylt', '#FFB21F', [1, .55, .05]],
  extra: ['Lampa_Extraljus', '#EEF1F4', [1, 1, 1]],             // vita blixtljus i blåljusrampen
  varning: ['Lampa_Varningsljus', '#D9820F', [1, .6, 0]],   // orange roterande varningsljus (sopbil, plogbil, bärgningsbil)
  dorr: ['Lampa_Dörr', '#2E3D4F', [.01, .01, .01]],          // dörröppning: syns mörk när bussen står vid hållplatsen
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const hex2lin = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); };

function modell(namn) {
  const parts = [], mats = {}, dekaler = [];
  const M = { namn, parts, mats, dekaler, FARG };
  // material: namn → { col, em, tex }
  M.mat = (n, hex, o = {}) => { if (!mats[n]) mats[n] = { name: n, col: hex, ...o }; return n; };
  M.part = (mat) => { let p = parts.find(q => q.mat === mat && !q.U); if (!p) { p = { mat, P: [], N: [], U: null, I: [] }; parts.push(p); } return p; };
  // konvex polygon (solfjäder) med platt normal; vänds så att den pekar åt n
  M.poly = (mat, ps, n, uv) => {
    const p = uv ? (() => { const q = { mat, P: [], N: [], U: [], I: [] }; parts.push(q); return q; })() : M.part(mat);
    let c = [0, 0, 0]; for (let i = 1; i < ps.length - 1; i++) c = add(c, cross(sub(ps[i], ps[0]), sub(ps[i + 1], ps[0])));
    if (Math.hypot(...c) < 1e-9) return;
    if (n && dot(c, n) < 0) { ps = ps.slice().reverse(); if (uv) uv = uv.slice().reverse(); }
    const fn = nrm(n && Math.hypot(...c) < 1e-9 ? n : c), b = p.P.length;
    ps.forEach((q, i) => { p.P.push(q); p.N.push(fn); if (uv) p.U.push(uv[i]); });
    for (let i = 1; i < ps.length - 1; i++) p.I.push(b, b + i, b + i + 1);
  };
  // låda: mitt och hela storleken
  M.box = (mat, c, s) => {
    const [x, y, z] = c, [a, b, d] = s.map(v => v / 2);
    const P = (i, j, k) => [x + i * a, y + j * b, z + k * d];
    M.poly(mat, [P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)], [1, 0, 0]);
    M.poly(mat, [P(-1, -1, -1), P(-1, 1, -1), P(-1, 1, 1), P(-1, -1, 1)], [-1, 0, 0]);
    M.poly(mat, [P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)], [0, 1, 0]);
    M.poly(mat, [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], [0, -1, 0]);
    M.poly(mat, [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [0, 0, 1]);
    M.poly(mat, [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1)], [0, 0, -1]);
  };
  // låda mellan två punkter (stänger, stegar, armar): t tjocklek
  M.stang = (mat, a, b, t = .04) => {
    const d = sub(b, a), l = Math.hypot(...d), T = nrm(d), u = nrm(cross(T, Math.abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = cross(T, u), r = t / 2;
    const P = (i, j, k) => [0, 1, 2].map(e => a[e] + T[e] * l * i + u[e] * r * j + v[e] * r * k), m = mul(add(a, b), .5);
    const q = [[P(0, -1, -1), P(1, -1, -1), P(1, 1, -1), P(0, 1, -1)], [P(0, -1, 1), P(1, -1, 1), P(1, 1, 1), P(0, 1, 1)],
      [P(0, -1, -1), P(1, -1, -1), P(1, -1, 1), P(0, -1, 1)], [P(0, 1, -1), P(1, 1, -1), P(1, 1, 1), P(0, 1, 1)]];
    for (const ps of q) { const c = mul(ps.reduce((s, z) => add(s, z), [0, 0, 0]), .25); M.poly(mat, ps, sub(c, m)); }
  };
  // cylinder längs z (hjul): mitt, radie, bredd, antal sidor
  M.cylZ = (mat, c, r, w, n = 18, lock = [true, true], matLock) => {
    const ring = (z) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), z]; });
    const A = ring(c[2] - w / 2), B = ring(c[2] + w / 2);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, mid = (i + .5) / n * Math.PI * 2; M.poly(mat, [A[i], A[j], B[j], B[i]], [Math.cos(mid), Math.sin(mid), 0]); }
    if (lock[0]) M.poly(matLock || mat, A, [0, 0, -1]); if (lock[1]) M.poly(matLock || mat, B, [0, 0, 1]);
  };
  // cylinder längs y (lampkupor, rör): mitt, radie, höjd
  M.cylY = (mat, c, r, h, n = 14) => {
    const ring = (y) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [c[0] + r * Math.cos(a), y, c[2] + r * Math.sin(a)]; });
    const A = ring(c[1] - h / 2), B = ring(c[1] + h / 2);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, mid = (i + .5) / n * Math.PI * 2; M.poly(mat, [A[i], A[j], B[j], B[i]], [Math.cos(mid), 0, Math.sin(mid)]); }
    M.poly(mat, A, [0, -1, 0]); M.poly(mat, B, [0, 1, 0]);
  };
  // cylinder längs x (avgasrör, slangrulle)
  M.cylX = (mat, c, r, l, n = 12) => {
    const ring = (x) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x, c[1] + r * Math.cos(a), c[2] + r * Math.sin(a)]; });
    const A = ring(c[0] - l / 2), B = ring(c[0] + l / 2);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, mid = (i + .5) / n * Math.PI * 2; M.poly(mat, [A[i], A[j], B[j], B[i]], [0, Math.cos(mid), Math.sin(mid)]); }
    M.poly(mat, A, [-1, 0, 0]); M.poly(mat, B, [1, 0, 0]);
  };
  // loft: tvärsnitt (lika många punkter [y, z]) vid olika x. matFn(seg, kant, normal, mitt) väljer material per yta.
  // sluten: tvärsnittet är en sluten slinga; annars en öppen kurva (kupén sitter på karossen och har ingen botten).
  // hal = [x0, x1, z]: karossens tak öppnas där kupén sitter, så att inredningen syns genom rutorna
  M.loft = (S, matFn, { sluten = true, lock = true, hal = null } = {}) => {
    const n = S[0].p.length, E = sluten ? n : n - 1;
    const mid = s => { let y = 0, z = 0; for (const [a, b] of s.p) { y += a; z += b; } return [y / n, z / n]; };
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1], ma = mid(a), mb = mid(b);
      for (let j = 0; j < E; j++) {
        const k = (j + 1) % n, P = [[a.x, ...a.p[j]], [a.x, ...a.p[k]], [b.x, ...b.p[k]], [b.x, ...b.p[j]]];
        const cy = (a.p[j][0] + a.p[k][0] + b.p[j][0] + b.p[k][0]) / 4 - (ma[0] + mb[0]) / 2, cz = (a.p[j][1] + a.p[k][1] + b.p[j][1] + b.p[k][1]) / 4 - (ma[1] + mb[1]) / 2;
        // degenererade fyrhörningar (tvärsnitt med noll storlek) blir trianglar
        const Q = P.filter((q, qi) => qi === 0 || Math.hypot(...sub(q, P[qi - 1])) > 1e-6); if (Q.length > 3 && Math.hypot(...sub(Q[0], Q[Q.length - 1])) < 1e-6) Q.pop();
        if (Q.length < 3) continue;
        const C = mul(P.reduce((q, z) => add(q, z), [0, 0, 0]), .25);
        if (hal && cy > .7 * Math.hypot(cy, cz) && C[0] > hal[0] && C[0] < hal[1] && Math.abs(C[2]) < hal[2]) continue;
        M.poly(matFn(i, j, [0, cy, cz], C), Q, [0, cy, cz]);
      }
    }
    if (lock && sluten) { M.poly(matFn(-1, -1, [-1, 0, 0]), S[0].p.map(([y, z]) => [S[0].x, y, z]), [-1, 0, 0]); const e = S[S.length - 1]; M.poly(matFn(S.length - 1, -1, [1, 0, 0]), e.p.map(([y, z]) => [e.x, y, z]), [1, 0, 0]); }
  };
  // tvärsnitt för karossen (punkterna [y, z], vinkeln a: sin = uppåt, cos = höger): rundad rektangel (botten y0, topp y1, halva bredden nere wb och uppe wt, rundning r)
  M.snitt = (y0, y1, wb, wt, r = .12, rb = .06) => {
    const p = [], q = (cy, cz, rr, a0, a1, k = 3) => { for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * i / k; p.push([cy + rr * Math.sin(a), cz + rr * Math.cos(a)]); } };
    q(y0 + rb, wb - rb, rb, -Math.PI / 2, 0, 2);             // höger nere (nedåt → höger)
    q(y1 - r, wt - r, r, 0, Math.PI / 2, 3);                  // höger uppe (höger → uppåt)
    q(y1 - r, -wt + r, r, Math.PI / 2, Math.PI, 3);           // vänster uppe (uppåt → vänster)
    q(y0 + rb, -wb + rb, rb, Math.PI, Math.PI * 1.5, 2);      // vänster nere (vänster → nedåt)
    return p;
  };
  // kupé: öppen kurva från vänster nere över taket till höger nere (wb/wt halva bredden nere/uppe)
  M.kupeSnitt = (y0, y1, wb, wt, r = .1) => {
    const p = [[y0, -wb]]; const q = (cy, cz, a0, a1) => { for (let i = 0; i <= 3; i++) { const a = a0 + (a1 - a0) * i / 3; p.push([cy + r * Math.sin(a), cz + r * Math.cos(a)]); } };
    q(y1 - r, -wt + r, Math.PI, Math.PI / 2); q(y1 - r, wt - r, Math.PI / 2, 0); p.push([y0, wb]); return p; // vänster → uppåt → höger
  };
  // hjul: däck, fälg med ekrar och nav. x och y = navets mitt, z = utsidans läge (med tecken = sida)
  M.hjul = (x, y, zUt, r, w, { ekrar = 5, falg = FARG.falg, falgR = .62, sport = false } = {}) => {
    const s = Math.sign(zUt), zc = zUt - s * w / 2;
    M.cylZ(M.mat('Dack', FARG.dack), [x, y, zc], r, w, 20, [true, true]);
    // däcksidans rundning (en tunn ring utanpå) och fälgen
    const ring = (rr, z, n = 20) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + rr * Math.cos(a), y + rr * Math.sin(a), z]; });
    const zo = zUt + s * .004, F = M.mat('Falg', falg), FM = M.mat('FalgMork', FARG.falgMork), N = M.mat('Nav', FARG.nav);
    M.poly(M.mat('DackSida', FARG.dackSida), ring(r * .93, zo), [0, 0, s]);
    M.poly(F, ring(r * falgR, zo + s * .004), [0, 0, s]);
    M.poly(FM, ring(r * falgR * .82, zo + s * .008), [0, 0, s]);
    for (let k = 0; k < ekrar; k++) { // ekrar: smala fyrhörningar från navet till fälgkanten
      const a = k / ekrar * Math.PI * 2 + .3, bw = sport ? .07 : .12, rr = r * falgR * .84, z = zo + s * .012;
      const P = (rad, da) => [x + rad * Math.cos(a + da), y + rad * Math.sin(a + da), z];
      M.poly(F, [P(r * .14, -bw * 1.6), P(rr, -bw * (sport ? .9 : .6)), P(rr, bw * (sport ? .9 : .6)), P(r * .14, bw * 1.6)], [0, 0, s]);
    }
    M.poly(N, ring(r * .17, zo + s * .016, 10), [0, 0, s]);
  };
  // hjulhus: mörk halvcirkel på karossens sida bakom hjulet (z = karossens sida, med tecken)
  M.hjulhus = (x, y, zSida, r, yBot) => {
    const s = Math.sign(zSida), p = [];
    for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; const yy = y + r * Math.sin(a); p.push([x + r * Math.cos(a), Math.max(yy, yBot), zSida + s * .003]); }
    M.poly(M.mat('Hjulhus', FARG.hjulhus), p, [0, 0, s]);
  };
  // lampa: en liten låda med lampans material (sort från LAMPA)
  M.lampa = (sort, c, s) => { const [n, hex, em] = LAMPA[sort]; M.box(M.mat(n, hex, { em }), c, s); };
  // platt lampa på en yta (polygon i världen) med normal n
  M.lampYta = (sort, ps, n) => { const [nm, hex, em] = LAMPA[sort]; M.poly(M.mat(nm, hex, { em }), ps, n); };
  // svensk regskylt: vit med blått EU-fält till vänster sett framifrån/bakifrån. fram = +1 (fronten, x stort) eller -1
  M.regskylt = (x, y, fram, b = .52, h = .11) => {
    const s = fram, d = .012;
    M.box(M.mat('Skylt', FARG.skylt), [x + s * d / 2, y, 0], [d, h, b]);
    // EU-fältet: till vänster för den som tittar på skylten (fram: +z, bak: -z)
    const z0 = s > 0 ? b / 2 - .05 : -b / 2 + .05;
    M.box(M.mat('SkyltBla', FARG.skyltBla), [x + s * (d + .002), y, z0], [.002, h - .01, .07]);
    // text: tre mörka streck
    for (let i = 0; i < 6; i++) M.box(M.mat('SkyltText', '#25282E'), [x + s * (d + .002), y, (s > 0 ? -1 : 1) * (b / 2 - .12 - i * .055)], [.002, h * .55, .03]);
  };
  // backspegel: arm från dörren och spegelhus i lackens färg, mörkt glas bakåt. s = sida (-1 vänster, 1 höger)
  M.backspegel = (x, y, zSida, s, lack = 'Lack', storlek = 1) => {
    const k = storlek;
    M.stang(M.mat('Plast', FARG.plast), [x, y, zSida], [x - .04 * k, y + .02, zSida + s * .16 * k], .03 * k);
    M.box(lack, [x - .06 * k, y + .04 * k, zSida + s * .2 * k], [.1 * k, .11 * k, .17 * k]);
    M.box(M.mat('Spegel', FARG.spegel), [x - .115 * k, y + .04 * k, zSida + s * .2 * k], [.01, .085 * k, .14 * k]);
  };
  // dörrspringa: en tunn mörk linje på karossens sida (lodrät eller med lutning), z = sidans läge med tecken
  M.springa = (a, b, zSida, bred = .012) => {
    const s = Math.sign(zSida), d = sub(b, a), l = Math.hypot(d[0], d[1]), nx = -d[1] / l * bred, ny = d[0] / l * bred, z = zSida + s * .004;
    M.poly(M.mat('Springa', '#1C1F24'), [[a[0] - nx, a[1] - ny, z], [b[0] - nx, b[1] - ny, z], [b[0] + nx, b[1] + ny, z], [a[0] + nx, a[1] + ny, z]], [0, 0, s]);
  };
  // dörrhandtag
  M.handtag = (x, y, zSida) => { const s = Math.sign(zSida); M.box(M.mat('Krom', FARG.krom), [x, y, zSida + s * .012], [.16, .03, .02]); };
  // stötfångare: en låda tvärs över bilen med rundade hörn (tre lådor)
  M.stotfangare = (x, y, h, djup, hw, mat = M.mat('Plast', FARG.plast)) => {
    M.box(mat, [x, y, 0], [djup, h, hw * 2 - .16]);
    for (const s of [-1, 1]) M.box(mat, [x - Math.sign(x || 1) * .04, y, s * (hw - .1)], [djup * .8, h * .95, .2]);
  };
  // fönsterruta som polygon (en bit utanför ytan): ps i världen, n normal
  M.ruta = (ps, n, ljus = false) => M.poly(M.mat(ljus ? 'GlasLjus' : 'Glas', ljus ? FARG.glasLjus : FARG.glas), ps, n);
  // dekal: textur ritad på canvas (rita: källkod för en funktion (c, w, h)), lagd på en rektangel o + u*a + v*b
  // samma namn igen återanvänder texturen (t.ex. samma dekal på båda sidorna, u åt andra hållet)
  M.dekal = (namn, o, u, v, n, px, rita) => {
    let idx = dekaler.findIndex(d => d.namn === namn); if (idx < 0) { idx = dekaler.length; dekaler.push({ namn, w: px[0], h: px[1], rita }); }
    const P = [o, add(o, u), add(add(o, u), v), add(o, v)];
    M.poly(M.mat('dekal_' + namn, '#FFFFFF', { tex: idx }), P, n, [[0, 1], [1, 1], [1, 0], [0, 0]]);
  };
  // inredning: instrumentbräda, framstolar, baksäte och ratt (syns genom rutorna). Föraren sitter till vänster (z < 0).
  // o = { golv, dash: x för instrumentbrädan, fram: x för framstolarnas sits, bak: x för baksätet (null = inget), hw: halva bredden inne, h: sitthöjd }
  M.inredning = (o) => {
    const IN = M.mat('Inredning', FARG.inredning), SA = M.mat('Sate', FARG.sate), g = o.golv, h = o.h || .3, hw = o.hw;
    M.box(IN, [o.dash, g + h + .2, 0], [.36, .22, hw * 2 - .04]);                       // instrumentbräda
    M.box(M.mat('Golv', '#2A2C31'), [(o.dash + (o.bak ?? o.fram) - .4) / 2, g + .02, 0], [o.dash - (o.bak ?? o.fram) + .4, .04, hw * 2 - .04]);
    for (const zs of [-1, 1]) {
      const z = zs * hw * .5;
      M.box(SA, [o.fram, g + h, z], [.5, .12, .48]);                                    // sits
      M.box(SA, [o.fram - .26, g + h + .32, z], [.1, .6, .46]);                         // rygg
      M.box(SA, [o.fram - .26, g + h + .7, z], [.08, .14, .24]);                        // nackstöd
    }
    if (o.bak != null) { M.box(SA, [o.bak, g + h, 0], [.5, .12, hw * 2 - .1]); M.box(SA, [o.bak - .26, g + h + .3, 0], [.1, .56, hw * 2 - .1]); }
    // ratt: en ring av korta stänger, lutad mot föraren
    const rc = [o.dash - .26, g + h + .36, -hw * .5], R = .17, N = 10, P = [];
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; P.push([rc[0] + Math.sin(a) * R * .45, rc[1] + Math.sin(a) * R * .9, rc[2] + Math.cos(a) * R]); }
    for (let i = 0; i < N; i++) M.stang(M.mat('Ratt', '#1A1C20'), P[i], P[(i + 1) % N], .035);
    M.stang(M.mat('Ratt', '#1A1C20'), [rc[0] + .08, rc[1] - .05, rc[2]], [o.dash - .12, rc[1] - .12, rc[2]], .05);
  };
  // förare: enkel figur på förarplatsen (materialen heter Forare_*, så att spelet kan visa eller dölja föraren)
  M.forare = (o) => {
    const H = M.mat('Forare_Hud', '#E0AC86'), T = M.mat('Forare_Troja', o.troja || '#3F6FB0'), HA = M.mat('Forare_Har', o.har || '#4A3326');
    const g = o.golv, h = o.h || .3, x = o.fram, z = -o.hw * .5, k = o.k || 1;
    M.box(T, [x - .12, g + h + k * .36, z], [.24, .5, .4]);                                // bål
    M.box(T, [x + .08, g + h + k * .5, z - .17], [.36, .1, .1]); M.box(T, [x + .08, g + h + k * .5, z + .17], [.36, .1, .1]); // armar mot ratten
    M.box(H, [x + .28, g + h + k * .5, z - .14], [.07, .08, .08]); M.box(H, [x + .28, g + h + k * .5, z + .14], [.07, .08, .08]); // händer
    M.box(H, [x - .1, g + h + k * .66, z], [.08, .08, .1]);                                 // hals
    M.box(H, [x - .1, g + h + k * .8, z], [.2, .22, .18]);                                  // huvud
    M.box(HA, [x - .14, g + h + k * .92, z], [.2, .07, .2]); M.box(HA, [x - .19, g + h + k * .82, z], [.06, .18, .19]); // hår
  };
  M.triangelAntal = () => parts.reduce((s, p) => s + p.I.length / 3, 0);
  M.skriv = async (fil) => {
    let png = [];
    if (dekaler.length) {
      const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage();
      for (const D of dekaler) png.push(Buffer.from((await pg.evaluate(({ w, h, rita }) => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
        new Function('c', 'w', 'h', rita)(c, w, h); return cv.toDataURL('image/png');
      }, D)).split(',')[1], 'base64'));
      await br.close();
    }
    skrivGLB(fil, parts, mats, png, namn);
    return M.triangelAntal();
  };
  return M;
}

// ---- GLB-skrivare (samma format som tools/buss.js) ---------------------------------------------------------------
function skrivGLB(file, parts, mats, png, namn) {
  const chunks = [], views = [], accs = [];
  let off = 0;
  const addView = (buf, target) => { const pad = (4 - buf.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: buf.length, ...(target ? { target } : {}) }); chunks.push(buf, Buffer.alloc(pad)); off += buf.length + pad; return views.length - 1; };
  const addAcc = (arr, type, ct, target, mm) => {
    const bv = addView(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), target);
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type], a = { bufferView: bv, componentType: ct, count: arr.length / n, type };
    if (mm) { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < arr.length; i += 3) for (let e = 0; e < 3; e++) { mn[e] = Math.min(mn[e], arr[i + e]); mx[e] = Math.max(mx[e], arr[i + e]); } a.min = mn; a.max = mx; }
    accs.push(a); return accs.length - 1;
  };
  const images = png.map(b => ({ bufferView: addView(b), mimeType: 'image/png' }));
  const names = Object.keys(mats), materials = names.map(n => {
    const m = mats[n], o = { name: n, pbrMetallicRoughness: { baseColorFactor: [...hex2lin(m.col), 1], metallicFactor: 0, roughnessFactor: .8 } };
    if (m.em) o.emissiveFactor = m.em;
    if (m.tex != null) { o.pbrMetallicRoughness.baseColorTexture = { index: m.tex }; o.alphaMode = 'MASK'; o.alphaCutoff = .5; }
    return o;
  });
  const meshes = [], nodes = [];
  for (const p of parts) {
    if (!p.I.length) continue;
    if (p.P.length > 65535) throw new Error('för många hörn i ' + p.mat);
    const attributes = { POSITION: addAcc(new Float32Array(p.P.flat()), 'VEC3', 5126, 34962, true), NORMAL: addAcc(new Float32Array(p.N.flat()), 'VEC3', 5126, 34962) };
    if (p.U) attributes.TEXCOORD_0 = addAcc(new Float32Array(p.U.flat()), 'VEC2', 5126, 34962);
    const indices = addAcc(new Uint16Array(p.I), 'SCALAR', 5123, 34963);
    meshes.push({ name: p.mat, primitives: [{ attributes, indices, material: names.indexOf(p.mat) }] });
    nodes.push({ mesh: meshes.length - 1, name: p.mat });
  }
  const bin = Buffer.concat(chunks);
  const json = {
    asset: { version: '2.0', generator: 'Liv_Sim tools/fordon (' + namn + ')' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, materials,
    accessors: accs, bufferViews: views, buffers: [{ byteLength: bin.length }],
  };
  if (png.length) Object.assign(json, { textures: png.map((_, i) => ({ source: i, sampler: 0 })), samplers: [{ magFilter: 9729, minFilter: 9987 }], images });
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const h1 = Buffer.alloc(8); h1.writeUInt32LE(js.length, 0); h1.writeUInt32LE(0x4E4F534A, 4);
  const h2 = Buffer.alloc(8); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004E4942, 4);
  fs.writeFileSync(file, Buffer.concat([head, h1, js, h2, bin]));
}

module.exports = { modell, FARG, LAMPA, hex2lin };
