// Stilprover för nya karaktärer: ritar SVG-filerna i den här mappen. Kör: node tools/karaktarer/rita.js
// Bara förlagor för utseendet, används inte av spelet.
const fs = require('fs'), path = require('path');
const OUT = '#33253d', n1 = v => +v.toFixed(1);
let uid = 0;
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');
const dark = (c, t = .2) => mix(c, '#2a1a4a', t), light = (c, t = .2) => mix(c, '#fff6e6', t);
// mjuk kurva genom punkter (Catmull-Rom). En punkt med tredje värdet 1 blir ett hörn.
function kurva(p, stangd = true) {
  const N = p.length, at = i => stangd ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))]; let d = `M${n1(p[0][0])} ${n1(p[0][1])}`;
  for (let i = 0; i < (stangd ? N : N - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2), k = 1 / 6;
    const c1 = b[2] ? b : [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k], c2 = c[2] ? c : [c[0] - (e[0] - b[0]) * k, c[1] - (e[1] - b[1]) * k];
    d += `C${n1(c1[0])} ${n1(c1[1])} ${n1(c2[0])} ${n1(c2[1])} ${n1(c[0])} ${n1(c[1])}`;
  }
  return d + (stangd ? 'Z' : '');
}
const spegla = p => p.concat([...p].reverse().map(([x, y, h]) => [-x, y, h])); // höger halva -> hel form
function form(d, farg, lw, inne = '') { // fyllning, detaljer klippta till formen, linje överst
  const id = 'k' + (++uid);
  return `<path d="${d}" fill="${farg}"/>` + (inne ? `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inne}</g>` : '') + (lw ? `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${lw}" stroke-linejoin="round"/>` : '');
}
const yta = (d, f, o = 1) => `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const linje = (d, f, w, o = 1) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const lem = (p, w) => { // lem med egen bredd i varje punkt
  const v = [], h = []; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; v.push([q[0] - dy / l * w[i] / 2, q[1] + dx / l * w[i] / 2]); h.unshift([q[0] + dy / l * w[i] / 2, q[1] - dx / l * w[i] / 2]); });
  v[v.length - 1][2] = 1; h[0][2] = 1; return v.concat(h);
};
// arm som växer ihop med axeln: ingen linje upptill eller i armhålan
function armform(p, w, sd, axel, farg, lw, inne = '') {
  const L = lem(p, w), n = p.length, v = L.slice(0, n), h = L.slice(n).reverse(), yt = [axel, ...(sd < 0 ? v : h).slice(1)], inn = (sd < 0 ? h : v).slice(1).map(q => q.slice(0, 2));
  const id = 'k' + (++uid), hel = kurva([...yt, ...[...inn].reverse().map((q, i) => i ? q : [...q, 1]), [axel[0] - sd * 5, axel[1] + 6]]);
  return `<path d="${hel}" fill="${farg}"/><clipPath id="${id}"><path d="${hel}"/></clipPath><g clip-path="url(#${id})">${inne}</g>` + linje(kurva([...yt.map(q => q.slice(0, 2)), inn[n - 2]], false).replace(/C[^C]*$/, ` L${n1(inn[n - 2][0])} ${n1(inn[n - 2][1])}`) + kurva([...inn].reverse(), false).replace('M', 'M'), OUT, lw);
}
const flytt = (p, x, y = 0) => p.map(([a, b, h]) => [a + x, b + y, h]);

// ---------- huvudet: 100 enheter högt, hakan i (0,0) ----------
const HAR = {
  sida: { fram: (h, w) => form(kurva([[-35, -46, 1], [-39, -66], [-37, -90], [-20, -108], [6, -113], [30, -104], [40, -84], [38, -62], [35, -46, 1], [32, -60], [31, -72], [20, -83], [-2, -80], [-20, -87], [-29, -76], [-32, -60]]), h, w,
    yta(kurva([[8, -116], [44, -104], [44, -50], [32, -44], [33, -76], [20, -90]]), dark(h, .28)) + linje(kurva([[-24, -90], [-8, -98], [14, -100], [30, -92]], false), light(h, .25), 2.4) + linje(kurva([[-18, -86], [0, -90], [18, -91], [30, -82]], false), dark(h, .35), 1.8)) },
  lockar: { fram: (h, w) => { const b = [[-33, -74, 9], [-31, -88, 11], [-20, -101, 12], [-4, -108, 13], [13, -106, 13], [27, -97, 12], [34, -82, 10], [35, -72, 7]], inr = [[24, -80, 8], [10, -84, 8], [-6, -84, 8], [-21, -81, 8]];
    const alla = b.concat(inr); return yta(kurva([[-36, -44], [-38, -70], [-30, -90], [30, -90], [38, -70], [36, -44], [32, -60], [28, -78], [-28, -78], [-32, -60]]), dark(h, .1), .8) + alla.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${h}" stroke="${OUT}" stroke-width="${w * 2}"/>`).join('') + yta(kurva([[-30, -88], [0, -104], [30, -88], [24, -78], [-22, -80]]), h) + alla.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${x > 14 ? dark(h, .22) : h}"/>` + linje(`M${n1(x - r * .5)} ${n1(y + r * .1)}A${n1(r * .5)} ${n1(r * .5)} 0 0 1 ${n1(x + r * .3)} ${n1(y - r * .4)}`, light(h, .28), 1.8)).join(''); } },
  bakat: { fram: (h, w) => form(kurva([[-35, -44, 1], [-39, -64], [-38, -88], [-24, -106], [0, -112], [24, -106], [38, -88], [39, -64], [35, -44, 1], [32, -62], [27, -78], [12, -86], [-4, -87], [-20, -83], [-30, -72], [-32, -60]]), h, w,
    yta(kurva([[14, -114], [44, -100], [44, -44], [31, -44], [33, -74], [22, -88]]), dark(h, .28)) + [-20, -9, 3, 15].map(x => linje(kurva([[x, -85], [x * .9 + 1, -97], [x * .7 + 5, -108]], false), dark(h, .32), 1.6)).join('') + yta(kurva([[-38, -44], [-40, -66], [-34, -74], [-31, -58]]), light(h, .35), .7)) },
  langt: { bak: (h, w) => form(kurva([[0, -112], [30, -104], [43, -76], [44, -44], [50, -18], [45, 10], [48, 34], [34, 45], [18, 36], [-18, 36], [-34, 46], [-48, 32], [-45, 8], [-50, -18], [-44, -44], [-43, -76], [-30, -104]]), dark(h, .22), w),
    fram: (h, w) => form(kurva([[-10, -96, 1], [-24, -84], [-31, -62], [-33, -38], [-38, -14], [-35, 10], [-40, 30], [-51, 12], [-49, -14], [-44, -40], [-44, -76], [-30, -104], [0, -114], [30, -105], [44, -78], [45, -42], [51, -14], [48, 14], [42, 34], [35, 12], [39, -14], [34, -38], [32, -62], [20, -82]]), h, w,
      yta(kurva([[36, -100], [56, -60], [60, 40], [40, 40], [37, 10], [42, -16], [37, -40], [36, -66], [24, -90]]), dark(h, .25)) + linje(kurva([[-14, -98], [-31, -84], [-38, -58], [-41, -30], [-44, -8]], false), light(h, .28), 2.6) + linje(kurva([[2, -102], [26, -90], [37, -62], [40, -34]], false), dark(h, .4), 1.6) + linje(kurva([[-20, -94], [-35, -72], [-39, -40], [-42, 0]], false), dark(h, .32), 1.4)) },
  page: { bak: (h, w) => form(kurva([[0, -110], [32, -102], [44, -74], [45, -40], [43, -10, 1], [20, -4], [-20, -4], [-43, -10, 1], [-45, -40], [-44, -74], [-32, -102]]), dark(h, .28), w),
    fram: (h, w) => form(kurva([[-29, -56, 1], [-31, -38], [-29, -9, 1], [-44, -8, 1], [-47, -40], [-44, -78], [-30, -104], [0, -113], [30, -104], [44, -78], [47, -40], [44, -8, 1], [30, -9, 1], [32, -38], [30, -58, 1], [14, -64], [-4, -65], [-18, -61]]), h, w,
      yta(kurva([[30, -106], [54, -70], [54, 0], [37, 0], [38, -40], [32, -66], [22, -84]]), dark(h, .26)) + linje(kurva([[-32, -82], [-12, -92], [12, -92], [31, -83]], false), light(h, .35), 4, .8) + [-17, -5, 7, 19].map(x => linje(kurva([[x * .7, -88], [x, -76], [x + 1, -64]], false), dark(h, .35), 1.4)).join('')) },
  knut: { bak: (h, w) => form(kurva([[0, -138], [17, -132], [21, -117], [12, -103], [-12, -103], [-21, -117], [-17, -132]]), h, w, yta(kurva([[4, -140], [26, -130], [24, -100], [4, -100], [13, -118]]), dark(h, .25)) + linje(kurva([[-13, -118], [-2, -128], [10, -122]], false), dark(h, .35), 1.6)),
    fram: (h, w) => form(kurva([[-34, -46, 1], [-39, -66], [-37, -88], [-22, -105], [0, -110], [22, -105], [37, -88], [39, -66], [34, -46, 1], [32, -62], [25, -80], [8, -91], [-10, -88], [-26, -76], [-32, -60]]), h, w,
      yta(kurva([[16, -110], [44, -96], [42, -46], [32, -48], [32, -74], [20, -92]]), dark(h, .26)) + [-22, -8, 8, 21].map(x => linje(kurva([[x, -80 - (22 - Math.abs(x)) * .5], [x * .75, -98], [x * .35, -107]], false), dark(h, .32), 1.5)).join('')) + linje(kurva([[-32, -58], [-38, -42], [-35, -26]], false), h, 2.4) + linje(kurva([[32, -58], [37, -44], [34, -30]], false), h, 2.4) }
};
function huvud(P, w) { // P: person, w: linjebredd i huvudets enheter
  const m = P.kon === 'm', S = P.hud, sk = dark(S, .2), rod = mix(S, '#d8474f', .32), e = P.oga, H = HAR[P.frisyr], T = 3.5; // T: ansiktet lätt vänt åt höger
  const kant = m ? spegla([[0, -100], [28, -92], [36, -66], [34.5, -42], [31, -22], [21, -6], [9, 0]]) : spegla([[0, -99], [27, -91], [34.5, -66], [33, -42], [27, -20], [14, -4.5], [4, 0]]);
  const ora = sd => form(kurva([[sd * 33, -54], [sd * 39, -57], [sd * 42, -49], [sd * 39, -37], [sd * 34, -33]]), sd > 0 ? sk : S, w, linje(kurva([[sd * 35, -50], [sd * 39, -51], [sd * 37, -41]], false), dark(S, .35), 1.3));
  const oga = sd => { const x = sd * 15.5 + T, y = -45, b = 8.2 * e * (sd > 0 ? .95 : 1), h = 5.3 * e * (m ? .88 : 1.02), r = 4.5 * e;
    const f = `M${n1(x - b)} ${n1(y + 1)}Q${n1(x - sd * 1)} ${n1(y - h * 1.9)} ${n1(x + b)} ${n1(y + .2)}Q${n1(x)} ${n1(y + h * 1.35)} ${n1(x - b)} ${n1(y + 1)}Z`;
    return form(f, '#fffdf8', 0, `<circle cx="${n1(x + .6)}" cy="${n1(y - .6)}" r="${n1(r)}" fill="${P.iris}"/><circle cx="${n1(x + .6)}" cy="${n1(y - .6)}" r="${n1(r)}" fill="none" stroke="${dark(P.iris, .5)}" stroke-width="1.1"/><circle cx="${n1(x + .6)}" cy="${n1(y - .6)}" r="${n1(r * .5)}" fill="#1d1426"/>` + yta(`M${x - b - 2} ${y - h * 2}H${x + b + 2}V${n1(y - h * .5)}Q${x} ${n1(y - h * 1.15)} ${x - b - 2} ${n1(y - h * .2)}Z`, '#4a3560', .22) + `<circle cx="${n1(x - r * .3)}" cy="${n1(y - r * .55)}" r="${n1(r * .27)}" fill="#fff"/>`)
      + linje(`M${n1(x - b)} ${n1(y + 1)}Q${n1(x - sd)} ${n1(y - h * 1.9)} ${n1(x + b)} ${n1(y + .2)}`, OUT, m ? 2.2 : 2.8) + (m ? '' : linje(`M${n1(x + sd * b)} ${n1(y + .4)}l${sd * 3.4} -2.8`, OUT, 2)) + linje(`M${n1(x - b * .55)} ${n1(y + h * .72)}Q${n1(x)} ${n1(y + h * .95)} ${n1(x + b * .6)} ${n1(y + h * .55)}`, dark(S, .42), 1.1)
      + linje(`M${n1(x - b * .8)} ${n1(y - h * 1.15)}Q${n1(x)} ${n1(y - h * 1.75)} ${n1(x + b * .8)} ${n1(y - h * 1.2)}`, dark(S, .32), 1.1); };
  const bryn = sd => { const x = sd * 16 + T, y = -45 - 5.3 * e * 1.9 - (m ? 3.2 : 4.6); return yta(kurva(m ? [[x - sd * 9.5, y + 1.6], [x - sd * 8, y - 1.8], [x + sd * 3, y - 3.8], [x + sd * 11, y + .6], [x + sd * 3, y + .4]] : [[x - sd * 8.5, y + 1.4], [x - sd * 7.5, y - .8], [x + sd * 3, y - 3], [x + sd * 10, y + 1], [x + sd * 3, y - .8]]), dark(P.brynFarg || P.har, .22)); };
  const nasa = yta(kurva([[T + 1, -43], [T + 5, -32], [T + 7.5, -27], [T + 2, -24.5], [T + 2.5, -32]]), sk, .75) + linje(`M${T - 5.5} -27.5Q${T - 4.5} -24.6 ${T - 1} -25.4Q${T + 1.6} -23.4 ${T + 4.2} -25.6Q${T + 6.8} -25.4 ${T + 6.6} -28.4`, dark(S, .5), 1.6);
  const lapp = m ? mix(S, '#b04a4a', .34) : P.lapp, mb = m ? 10.5 : 9.5;
  const mun = yta(`M${T - mb} -14.6Q${T - 4} -17.6 ${T} -16.2Q${T + 4} -17.6 ${T + mb} -14.9Q${T + 1} ${m ? -8.6 : -7.2} ${T - mb} -14.6Z`, lapp) + linje(`M${T - mb - 1} -15Q${T - 4} -12.6 ${T} -13.3Q${T + 5} -12.6 ${T + mb + 1} -15.8`, dark(lapp, .6), 1.6) + linje(`M${T - 3.5} -5.4Q${T} -4.2 ${T + 4} -5.4`, sk, 1.5);
  const skagg = !P.skagg ? '' : yta(kurva([[-38, -46], [-32, -40], [-28, -26], [-15 + T, -21.5], [T, -20.5], [15 + T, -21.5], [28, -26], [32, -40], [38, -46], [40, 6], [-40, 6]]), P.skagg, P.skaggO || .95) + (P.skaggO ? '' : yta(kurva([[25, -21], [32, -34], [42, -44], [42, 8], [8, 8], [22, -8]]), dark(P.skagg, .25)) + yta(kurva([[T - 13, -15], [T, -18.8], [T + 13, -15], [T + 8, -7.6], [T - 8, -7.6]]), S));
  const fr = P.fraknar ? [[-20, -33], [-15, -30], [-24, -29], [22, -33], [27, -30], [18, -29]].map(([x, y]) => `<circle cx="${x + T}" cy="${y}" r="1" fill="${dark(S, .4)}" opacity=".6"/>`).join('') : '';
  const skugga = yta(kurva([[20, -104], [42, -90], [42, 6], [0, 6], [17, -6], [28, -24], [29, -60]]), sk, .85) + yta(kurva([[-40, -70], [-28, -76], [0, -78], [26, -76], [40, -70], [40, -110], [-40, -110]]), sk, .6);
  const kind = [-1, 1].map(sd => `<ellipse cx="${sd * 21 + T}" cy="-30" rx="7.5" ry="4.6" fill="${rod}" opacity="${m ? .3 : .5}"/>`).join('');
  const glas = !P.glasogon ? '' : [-1, 1].map(sd => `<rect x="${n1(sd * 15.8 + T - 12)}" y="-55" width="24" height="19" rx="8" fill="#fff" fill-opacity=".14" stroke="${P.glasogon}" stroke-width="2.4"/>`).join('') + linje(`M${T - 4} -47Q${T} -50 ${T + 4} -47M${T - 28} -48L-37 -50M${T + 28} -48L37 -50`, P.glasogon, 2.2);
  return { bak: H.bak ? H.bak(P.har, w) : '', fram: ora(-1) + ora(1) + (m || P.frisyr === 'langt' ? '' : [-1, 1].map(sd => `<circle cx="${sd * 38}" cy="-31" r="2.6" fill="#f0c14b" stroke="${OUT}" stroke-width="1"/>`).join('')) + form(kurva(kant), S, w, skugga + kind + skagg + fr) + nasa + mun + oga(-1) + oga(1) + bryn(-1) + bryn(1) + H.fram(P.har, w) + glas };
}

// ---------- hela figuren: 170 enheter hög, fötterna på y = 0 ----------
function figur(P) {
  const T = 170 * (P.langd || 1), hh = 170 / P.huvuden, B = T - hh, y0 = -T + hh, Y = f => y0 + f * B, m = P.kon === 'm', lw = P.linje, S = P.hud;
  const ax = m ? 22 : 17.5, mid = m ? 15.5 : 11.8, hof = m ? 15.5 : 17, brost = m ? 19 : 17.2;
  const HD = huvud(P, lw * 100 / hh), hs = `transform="translate(0 ${n1(y0 + B * (m ? .038 : .046))}) scale(${n1(hh) / 100})"`;
  let ut = `<ellipse cx="1" cy="1" rx="${m ? 29 : 25}" ry="5" fill="#33253d" opacity=".18"/>`;
  ut += `<g id="${P.id}-har-bak" ${hs}>${HD.bak}</g>`;
  // ben och skor
  const kjol = P.under === 'kjol' || P.over === 'klanning', bw = m ? [15.5, 13.6, 12, 11.4] : kjol ? [13, 11, 8.8, 6.2] : P.vid ? [16, 14.5, 14.5, 15.5] : [15, 12.4, 10, 8.4];
  for (const sd of [-1, 1]) {
    const x0 = sd * hof * .5, x1 = sd * (m ? 9.6 : 8), x2 = sd * (m ? 11 : 8.6), pts = [[x0, Y(.44)], [x1, Y(.7)], [x2, Y(.86)], [x2 + sd * .6, Y(.965)]], c = kjol ? (P.strumpor || S) : P.byxFarg;
    const sko = P.sko, sf = P.skoFarg, xx = x2 + sd * .6, ht = m ? 1.12 : .95;
    const skoP = [[xx - 5.4 * ht, -8.5], [xx + 5.4 * ht, -8.5], [xx + (sd > 0 ? 9.5 : 6.4) * ht, -3], [xx + (sd > 0 ? 10 : 6.6) * ht, .8, 1], [xx - (sd < 0 ? 10 : 6.6) * ht, .8, 1], [xx - (sd < 0 ? 9.5 : 6.4) * ht, -3]];
    ut += `<g id="${P.id}-ben-${sd < 0 ? 'v' : 'h'}">` + (sko === 'kanga' ? form(kurva([[xx - 6 * ht, -18, 1], [xx + 6 * ht, -18, 1], [xx + 5.6 * ht, -9]].concat(skoP.slice(2), [[xx - 5.6 * ht, -9]])), sf, lw, yta(`M${xx - 14} -2.2h28v5h-28z`, dark(sf, .5)) + yta(kurva([[xx + 2, -20], [xx + 9, -20], [xx + 12, 2], [xx + 4, 2]]), dark(sf, .25))) : '');
    const benD = kurva([...lem(pts, bw)]);
    const ben = form(benD, c, lw, yta(kurva(flytt(lem(pts, bw), bw[1] * .58)), dark(c, .24)) + (kjol ? '' : linje(`M${n1(x1 - 4)} ${n1(Y(.69))}q4 2 7 .4M${n1(x1 - 3)} ${n1(Y(.72))}q3 1.6 6 .2`, dark(c, .42), 1) + (P.jeans ? linje(kurva(flytt(pts, sd * 4.6), false), light(c, .3), .7, .8) + yta(`M${n1(x2 - 12)} ${n1(Y(.94))}h24v8h-24z`, light(c, .22)) : '')));
    ut += (sko === 'kanga' ? (kjol ? '' : ben) : '');
    if (sko !== 'kanga') ut += form(kurva(skoP), sf, lw, yta(`M${xx - 14} -2.4h28v5h-28z`, sko === 'sneaker' ? '#fdf8ee' : dark(sf, .5)) + linje(`M${n1(xx - 2.6)} -6.6h5M${n1(xx - 2.4)} -4.6h5`, sko === 'sneaker' ? light(sf, .75) : dark(sf, .3), 1)) + ben;
    else if (kjol) ut = ut.replace(new RegExp(`<g id="${P.id}-ben-${sd < 0 ? 'v' : 'h'}">`), s => s + ben);
    ut += '</g>';
  }
  if (!kjol) ut += form(kurva([[-hof - .4, Y(.36), 1], [hof + .4, Y(.36), 1], [hof + .8, Y(.44)], [hof - 1, Y(.52), 1], [1.4, Y(.53), 1], [0, Y(.505), 1], [-1.4, Y(.53), 1], [-hof + 1, Y(.52), 1], [-hof - .8, Y(.44)]]), P.byxFarg, 0, yta(`M${n1(hof * .45)} ${n1(Y(.3))}h20v40h-14z`, dark(P.byxFarg, .24))) + linje(`M0 ${n1(Y(.4))}V${n1(Y(.505))}M${-hof - .6} ${n1(Y(.4))}L${n1(-hof - .3)} ${n1(Y(.52))}M${hof + .6} ${n1(Y(.4))}L${n1(hof + .3)} ${n1(Y(.52))}`, OUT, lw * .8);
  // hals
  const hb = m ? 7.4 : 5; ut += form(kurva([[-hb, Y(-.05), 1], [hb, Y(-.05), 1], [hb + .4, Y(.05)], [hb + 5, Y(.1), 1], [-hb - 5, Y(.1), 1], [-hb - .4, Y(.05)]]), S, lw, yta(kurva([[-hb - 2, Y(-.07)], [hb + 2, Y(-.07)], [hb + 5, Y(.08)], [0, Y(.045)], [-hb, Y(.02)]]), dark(S, .28)));
  // byst på vuxna kvinnor: skugga under och mellan, i klädernas färg
  const byst = f => [-1, 1].map(sd => { const x = sd * 6.9 + .8, y = Y(.205), b = 6.6; return yta(`M${n1(x - b)} ${n1(y - 1)}Q${n1(x - b * .7)} ${n1(y + 6.6)} ${n1(x + .4)} ${n1(y + 7)}Q${n1(x + b * .85)} ${n1(y + 6.4)} ${n1(x + b)} ${n1(y - 1.5)}Q${n1(x + b * .7)} ${n1(y + 3.6)} ${n1(x)} ${n1(y + 3.9)}Q${n1(x - b * .7)} ${n1(y + 3.6)} ${n1(x - b)} ${n1(y - 1)}Z`, dark(f, .34)) + linje(`M${n1(x - 3.4)} ${n1(y - 4.6)}Q${n1(x - 1)} ${n1(y - 6.6)} ${n1(x + 1.8)} ${n1(y - 6)}`, light(f, .3), 1.3, .7); }).join('');
  // överkropp
  const c = P.trojFarg, lang = P.over === 'klanning';
  const bal = (br = 0, ned = .41, hal = 6.5, djup = .075) => { const h = [[hal, Y(.05), 1], [ax - 4, Y(.085)], [ax - 2.6, Y(.13)], [m ? Math.min(brost + br, ax - 1.6) : brost - .4, Y(.22)], [mid + br, Y(.31)], [hof + br * .7, Y(ned), 1]]; return [[0, Y(djup)], ...h, ...[...h].reverse().map(([x, y, k]) => [-x, y, k])]; };
  const urr = m ? .072 : .1; let kropp = '';
  if (lang) { const h = [[7.5, Y(.05), 1], [ax - 4, Y(.085)], [ax - 2.6, Y(.13)], [brost - .4, Y(.2)], [mid + 2.2, Y(.255)], [mid, Y(.305), 1], [hof + 1.5, Y(.42)], [hof + 7, Y(.68), 1]];
    kropp += form(kurva([[0, Y(.12), 1], ...h, [0, Y(.695)], ...[...h].reverse().map(([x, y, k]) => [-x, y, k])]), c, lw, yta(kurva([[7, Y(.04)], [40, Y(.04)], [40, Y(.72)], [9, Y(.72)], [7, Y(.45)], [6, Y(.3)], [10, Y(.2)]]), dark(c, .22)) + [[-10, .7], [-2, .69], [8, .7]].map(([x, f]) => linje(kurva([[x * .5, Y(.33)], [x * .8, Y(.5)], [x * 1.3, Y(f)]], false), dark(c, .4), 1)).join('') + (P.monster ? [[-13, .16], [-6, .2], [4, .17], [12, .2], [-9, .27], [2, .26], [-13, .39], [-4, .37], [6, .4], [14, .44], [-16, .5], [-8, .47], [0, .52], [9, .54], [18, .58], [-19, .62], [-11, .58], [-2, .63], [6, .65], [15, .67]].map(([x, f]) => `<circle cx="${x}" cy="${n1(Y(f))}" r="1.25" fill="${P.monster}"/>`).join('') : '') + byst(c) + yta(`M-30 ${n1(Y(.295))}h60v3.6h-60z`, dark(c, .45)));
  } else {
    kropp += form(kurva(bal(P.los ? 1.5 : 0, P.instoppad ? .375 : .425, m ? 7.5 : 8, urr)), c, lw, yta(kurva([[9, Y(0)], [40, Y(0)], [40, Y(.5)], [8, Y(.5)], [6, Y(.36)], [11, Y(.2)]]), dark(c, .2)) + (m || P.rander ? '' : byst(c)) + linje(`M${-mid - 1} ${n1(Y(.3))}q5 3 9 1M${mid + 1} ${n1(Y(.33))}q-5 3 -8 1`, dark(c, .36), 1)
      + (P.rander ? [.13, .175, .22, .265, .31, .355, .4].map(f => linje(`M-30 ${n1(Y(f))}Q0 ${n1(Y(f) + 3)} 30 ${n1(Y(f))}`, P.rander, 2.3)).join('') + (m ? '' : byst(c)) : '') + (P.over === 'stickad' ? linje(`M-30 ${n1(Y(.405))}Q0 ${n1(Y(.415))} 30 ${n1(Y(.405))}`, dark(c, .35), 1) + [-12, -8, -4, 0, 4, 8, 12].map(x => linje(`M${x} ${n1(Y(.41))}v7`, dark(c, .3), .8)).join('') : '')) + linje(`M${m ? -7.5 : -8} ${n1(Y(.05))}Q0 ${n1(Y(urr * 2 - .046))} ${m ? 7.5 : 8} ${n1(Y(.05))}`, light(c, .25), 1.8);
    if (P.instoppad) kropp += form(`M${-mid - 2.4} ${n1(Y(.36))}Q0 ${n1(Y(.372))} ${mid + 2.4} ${n1(Y(.36))}L${mid + 3.2} ${n1(Y(.385))}Q0 ${n1(Y(.398))} ${-mid - 3.2} ${n1(Y(.385))}Z`, P.balte || dark(P.byxFarg, .3), lw * .8) + `<rect x="-2.6" y="${n1(Y(.372))}" width="5.2" height="4.4" rx="1" fill="#f0c14b" stroke="${OUT}" stroke-width=".8"/>`;
  }
  if (P.jacka) { const j = P.jacka, ned = P.jackLangd || .455; // öppen jacka: två framstycken
    for (const sd of [-1, 1]) kropp += form(kurva([[sd * 7, Y(.035), 1], [sd * (ax - 4), Y(.078)], [sd * (ax - 2.4), Y(.13)], [sd * (brost + 2.6), Y(.22)], [sd * (mid + 3.6), Y(.31)], [sd * (hof + 3), Y(ned), 1], [sd * 8.2, Y(ned + .008), 1], [sd * 7, Y(.3)], [sd * 8, Y(.17)]]), j, lw, (sd > 0 ? yta(kurva([[15, Y(0)], [40, Y(0)], [40, Y(.7)], [13, Y(.7)], [11.5, Y(.34)], [16, Y(.2)]]), dark(j, .22)) : '') + (P.jackTyp === 'kavaj' ? '' : `<rect x="${sd > 0 ? 10 : -17}" y="${n1(Y(.19))}" width="7" height="8" rx="1" fill="${sd > 0 ? dark(j, .12) : light(j, .1)}" stroke="${dark(j, .45)}" stroke-width=".9"/>`) + (P.jackTyp === 'kavaj' ? linje(`M${sd * 10} ${n1(Y(.385))}h${sd * 8}`, dark(j, .5), 1.3) : ''))
      + form(P.jackTyp === 'kavaj' ? `M${sd * 6.5} ${n1(Y(.03))}L${sd * 11.5} ${n1(Y(.075))}L${sd * 14} ${n1(Y(.15))}L${sd * 11.2} ${n1(Y(.158))}L${sd * 7.4} ${n1(Y(.27))}L${sd * 7} ${n1(Y(.12))}Z` : `M${sd * 6} ${n1(Y(.022))}L${sd * 12.5} ${n1(Y(.066))}L${sd * 10} ${n1(Y(.12))}L${sd * 6.4} ${n1(Y(.085))}Z`, light(j, .12), lw * .85); }
  ut += `<g id="${P.id}-kropp">${kropp}</g>`;
  // armar: vänster hänger, höger i fickan eller hängande
  const af = P.jacka || c, kort = P.arm === 'kort';
  for (const sd of [-1, 1]) {
    const ficka = sd > 0 && P.ficka, a0 = [sd * (ax - 2.2), Y(.128)], a1 = ficka ? [sd * (ax + 6.5), Y(.29)] : [sd * (ax + 1.6), Y(.285)], a2 = ficka ? [sd * (hof + .5), Y(.425)] : [sd * (ax + (sd < 0 ? 1.8 : 2.8)), Y(.435)];
    const b = m ? [11.5, 10, 8] : [9, 7.6, 6.2], halv = [(a0[0] + a1[0]) / 2 + sd * .5, (a0[1] + a1[1]) / 2], h2 = [(a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2], hv = m ? 1.12 : .94;
    const axel = [sd * (ax - 3.6), Y(P.jacka ? .0795 : .0865)]; let g = '';
    if (!ficka) { const [x, y] = [a2[0] + sd * .2, a2[1]]; g += form(kurva([[x - 3 * hv, y - 2], [x + 3 * hv, y - 2], [x + 4.2 * hv, y + 5 * hv], [x + 3.6 * hv, y + 11 * hv], [x + .6 * hv, y + 14.5 * hv], [x - 2.8 * hv, y + 12 * hv], [x - 4 * hv, y + 5 * hv]]), sd > 0 ? mix(S, dark(S, .2), .5) : S, lw, linje(`M${n1(x - .8 * hv)} ${n1(y + 8 * hv)}l.3 ${n1(4.6 * hv)}M${n1(x + 1.6 * hv)} ${n1(y + 8 * hv)}l-.1 ${n1(4 * hv)}`, dark(S, .42), .9)) + form(kurva([[x - sd * 2.4 * hv, y + 1], [x - sd * 5.2 * hv, y + 5.4 * hv], [x - sd * 4.6 * hv, y + 9 * hv], [x - sd * 2.2 * hv, y + 7 * hv]]), S, lw * .85); }
    const hela = [a0, halv, a1, h2, a2], bb = [b[0], (b[0] + b[1]) / 2 + .4, b[1], (b[1] + b[2]) / 2 + .3, b[2]];
    const skugg = f => yta(kurva(flytt(lem(hela, bb), b[1] * .52, 1)), dark(f, sd > 0 ? .28 : .2));
    if (kort) g += form(kurva(lem(hela.slice(1), bb.slice(1).map(v => v * .8))), S, lw, skugg(S)) + armform([a0, halv, [a1[0] * .3 + halv[0] * .7, a1[1] * .3 + halv[1] * .7]], [b[0] + .6, b[0] + 1, b[0] + 1.6], sd, axel, af, lw, skugg(af));
    else g += armform(hela, bb.map(v => v + (P.los ? 1 : 0)), sd, axel, af, lw, skugg(af) + linje(`M${n1(a1[0] - 4)} ${n1(a1[1] - 1)}q4 2.4 7 .4M${n1(a1[0] - 3.4)} ${n1(a1[1] + 3)}q3 1.8 6 0`, dark(af, .42), 1)) + (ficka ? '' : form(kurva(lem([[a2[0] - sd * .1, a2[1] - 4], [a2[0], a2[1] + .6]], [b[2] + 1.2 + (P.los ? 1 : 0), b[2] + 1 + (P.los ? 1 : 0)])), P.mudd || dark(af, .14), lw * .85));
    if (sd < 0 && P.klocka) g += form(kurva(lem([[a2[0], a2[1] - 3.4], [a2[0], a2[1] - .4]], [b[2] * .8 + 1.6, b[2] * .8 + 1.6])), P.klocka, lw * .8);
    ut += `<g id="${P.id}-arm-${sd < 0 ? 'v' : 'h'}">${g}</g>`;
  }
  ut += `<g id="${P.id}-huvud" ${hs}>${HD.fram}</g>`;
  return `<g id="${P.id}">${ut}</g>`;
}

const GEM = {
  A: { huvuden: 4.5, linje: 1.5, oga: 1.22 }, B: { huvuden: 5.6, linje: 1.25, oga: 1.06 }, C: { huvuden: 6.8, linje: 1, oga: .92 }
};
const FOLK = [
  { ...GEM.A, id: 'a-man', kon: 'm', hud: '#f0bf98', har: '#7a4a2b', iris: '#4f86a8', frisyr: 'sida', trojFarg: '#e9b949', byxFarg: '#4a6a9c', jeans: 1, sko: 'sneaker', skoFarg: '#d9574a', arm: 'kort', klocka: '#5a3a28', los: 1 },
  { ...GEM.A, id: 'a-kvinna', kon: 'k', langd: .955, hud: '#a86c46', har: '#2d1f2b', iris: '#6b4326', lapp: '#a8413f', frisyr: 'knut', over: 'stickad', trojFarg: '#e07a5f', byxFarg: '#54709b', jeans: 1, sko: 'sneaker', skoFarg: '#f4efe4', los: 1 },
  { ...GEM.B, id: 'b-man', kon: 'm', hud: '#8f5a3a', har: '#2a1c22', iris: '#5a3a22', frisyr: 'lockar', skagg: '#2a1c22', skaggO: .42, trojFarg: '#f3ede0', jacka: '#5d7a5e', byxFarg: '#39435e', jeans: 1, sko: 'kanga', skoFarg: '#a06a3c', ficka: 1 },
  { ...GEM.B, id: 'b-kvinna', kon: 'k', langd: .955, hud: '#f3c8a8', har: '#a5502c', iris: '#4d8a5f', lapp: '#c8544f', frisyr: 'langt', fraknar: 1, over: 'klanning', trojFarg: '#2f7274', monster: '#f3dfae', arm: 'kort', sko: 'kanga', skoFarg: '#7a4a34', strumpor: '#f3c8a8' },
  { ...GEM.C, id: 'c-man', kon: 'm', hud: '#e3ab82', har: '#4a4450', iris: '#5a6f7c', frisyr: 'bakat', skagg: '#5a525c', glasogon: '#3a2c3a', trojFarg: '#f1ece2', jacka: '#3f5475', jackTyp: 'kavaj', byxFarg: '#8a7a66', sko: 'laderSko', skoFarg: '#5f3c2a', ficka: 1 },
  { ...GEM.C, id: 'c-kvinna', kon: 'k', langd: .955, hud: '#e9b78f', har: '#2b2230', iris: '#5a3d2b', lapp: '#b8434a', frisyr: 'page', trojFarg: '#f5f0e6', rander: '#3f5475', instoppad: 1, balte: '#7a4a34', byxFarg: '#b5654a', vid: 1, sko: 'laderSko', skoFarg: '#33253d', arm: 'lang' }
];
const NAMN = { A: ['A – Mjuk', '4,5 huvuden hög. Närmast dagens figurer.'], B: ['B – Vardag', '5,6 huvuden hög. Tydlig men tecknad.'], C: ['C – Verklig', '6,8 huvuden hög. Mest verklighetstrogen.'] };
const svg = (w, h, i, bg = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Nunito, 'Segoe UI', sans-serif">${bg}${i}</svg>\n`;
for (const P of FOLK) { uid = 0; fs.writeFileSync(path.join(__dirname, P.id + '.svg'), svg(240, 420, `<g transform="translate(120 400) scale(2.15)">${figur(P)}</g>`)); }
uid = 1000;
let o = ''; ['A', 'B', 'C'].forEach((k, i) => { const X = 20 + i * 460; const par = FOLK.filter(p => p.id[0] === k.toLowerCase());
  o += `<rect x="${X}" y="20" width="440" height="640" rx="22" fill="#fffaf0"/><text x="${X + 24}" y="60" font-size="25" font-weight="800" fill="${OUT}">${NAMN[k][0]}</text><text x="${X + 24}" y="84" font-size="15" fill="#6b5b72">${NAMN[k][1]}</text><ellipse cx="${X + 220}" cy="505" rx="195" ry="36" fill="#dfe8cf"/>`;
  par.forEach((P, j) => { o += `<g transform="translate(${X + 122 + j * 196} 508) scale(2.25)">${figur({ ...P, id: 'o-' + P.id })}</g><g transform="translate(${X + 270 + j * 62} 640) scale(.42)">${figur({ ...P, id: 's-' + P.id })}</g>`; });
  o += `<text x="${X + 24}" y="606" font-size="14" fill="#6b5b72">I ungefär spelets storlek:</text>`; });
fs.writeFileSync(path.join(__dirname, 'oversikt.svg'), svg(1400, 680, o, '<rect width="1400" height="680" fill="#e9dfcb"/>'));
