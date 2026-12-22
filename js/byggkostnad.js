/* Liv_Sim 2 – Bygglägets kostnadssammanställning: tryck på kostnadsraden för att se vad bygget kostar,
   uppdelat på väggar, dörrar och fönster, färg, golv, fasad, trappor och hissar och möbler.
   Samma priser som planCost (vaningar.js) och föremålens priser, så summan stämmer med kostnadsraden. */
'use strict';

const BK_ROWS = [['vagg', '🧱 Väggar'], ['open', '🚪 Dörrar och fönster'], ['farg', '🖌️ Väggfärg'], ['golv', '🟫 Golv'], ['fasad', '🏠 Fasad'], ['tak', '🛖 Tak'], ['trappa', '🪜 Trappor och hissar'], ['mobel', '🛋️ Möbler']];
// räknar som planCost men per sort: { sort: [antal, kronor] }, minus = pengar tillbaka
function bkSum() {
  const S = {}; for (const [k] of BK_ROWS) S[k] = [0, 0];
  const SKAL = ['vagg', 'open', 'farg', 'golv', 'fasad', 'tak'];   // samma prisnivå som planCost (PRIS.bygg)
  const add = (k, n, kr) => { S[k][0] += n; S[k][1] += kr * (SKAL.includes(k) ? PRIS.bygg : 1); };
  const O = UI.build.orig;
  if (O) {
    const extra = k => k === 2 ? 120 : k === 3 ? 100 : 0, blank = { hw: grid(0), vw: grid(0), floor: grid(-1) };
    const N = Math.max(1 + ((O.up || []).length), levelsN());
    for (let l = 0; l < N; l++) {
      const A = l === 0 ? O : ((O.up || [])[l - 1] || blank), B = l === 0 ? lvLot(0) : ((G.lot.up || [])[l - 1] || blank);
      for (const k of ['hw', 'vw']) for (let y = 0; y < A[k].length; y++) for (let x = 0; x < A[k][y].length; x++) {
        const a = A[k][y][x], b = B[k][y] && B[k][y][x];
        if (!a && !b) continue;
        if (a && b && a[0] === b[0] && wallSide(a) === wallSide(b) && wallSide(a, 1) === wallSide(b, 1)) continue;
        if (!a) { add('vagg', 1, 40); if (extra(b[0])) add('open', 1, extra(b[0])); if (b[1]) add('farg', 1, 5); }
        else if (!b) add('vagg', 1, -20);
        else { if (a[0] !== b[0]) add('open', 1, extra(b[0])); const p = (wallSide(a) !== wallSide(b)) + (wallSide(a, 1) !== wallSide(b, 1)); if (p) add('farg', p, 5 * p); }
      }
      for (let y = 0; y < A.floor.length; y++) for (let x = 0; x < A.floor[y].length; x++) { const a = A.floor[y][x], b = B.floor[y][x]; if (a !== b) add('golv', 1, b >= 0 ? FLOORS[b].pr : 0); }
    }
    if (O.ext !== G.lot.ext) add('fasad', 1, 200);
    if ((O.roof || ROOF_DEF).join() !== (G.lot.roof || ROOF_DEF).join()) add('tak', 1, 300);
  }
  // föremålen: det som köpts, sålts eller lagts i förrådet sedan bygget började (pengarna är facit)
  const B0 = BL.o0;
  if (B0) {
    const was = new Map(JSON.parse(B0.objs).map(o => [o.id, o])), now = new Map(G.objs.map(o => [o.id, o]));
    const cnt = L => { const m = {}; for (const i of L) m[i.t] = (m[i.t] || 0) + 1; return m; }, inv0 = cnt(JSON.parse(B0.inv || '[]')), inv1 = cnt(G.inv || []);
    let st = 0, stn = 0, n = 0;
    for (const [id, o] of now) if (!was.has(id) && OBJ[o.t]) { if (OBJ[o.t].stair || OBJ[o.t].lift) { st += OBJ[o.t].pr; stn++; } else n++; }
    // en gammal trappa som togs bort: i förrådet = gratis, annars såld för 70 %
    for (const [id, o] of was) if (!now.has(id) && OBJ[o.t]) { if (OBJ[o.t].stair || OBJ[o.t].lift) { stn++; if ((inv1[o.t] || 0) > (inv0[o.t] || 0)) inv1[o.t]--; else st -= Math.round(OBJ[o.t].pr * .7); } else n++; }
    const tot = B0.money - G.money;
    add('trappa', stn, st); add('mobel', n, tot - st);
  }
  return S;
}
function bkModal() {
  const S = bkSum(), rows = BK_ROWS.filter(([k]) => S[k][0] || S[k][1]);
  const tot = rows.reduce((a, [k]) => a + S[k][1], 0), money = v => v < 0 ? `+${kr(-v)}` : kr(v);
  modal(`<h2>🏗️ Vad bygget kostar</h2>${rows.length ? `<table style="width:100%;border-collapse:collapse;font-size:14px">${rows.map(([k, n]) => `<tr><td style="padding:5px 0">${n}</td><td style="text-align:right;opacity:.65">${S[k][0]} st</td><td style="text-align:right;font-weight:700;padding-left:12px">${money(S[k][1])}</td></tr>`).join('')}<tr style="border-top:1px solid rgba(0,0,0,.15)"><td style="padding:7px 0"><b>Totalt</b></td><td></td><td style="text-align:right;padding-left:12px"><b>${tot < 0 ? 'du får ' + kr(-tot) : kr(tot)}</b></td></tr></table>
    <p class="sub">Vägg 40 kr per bit (20 kr tillbaka när en rivs), dörr 120 kr, fönster 100 kr, färg 5 kr per vägg och golv efter sort. Trappor och möbler är redan betalda men räknas in, så Avbryt lämnar tillbaka dem.</p>` : '<p>Inga ändringar än.</p>'}
    <div class="row end"><button class="primary" id="bk-ok">Stäng</button></div>`);
  $('#modal').style.zIndex = 80;
  $('#bk-ok').onclick = () => { closeModal(); $('#modal').style.zIndex = ''; UI.paused = true; };
}
// kostnadsraden går att trycka på
{ const _u = blUi; blUi = function () {
  const r = _u.apply(this, arguments);
  const sp = $('#bygg .bl-cost.has span'); if (sp) { sp.style.cursor = 'pointer'; sp.title = 'Visa vad bygget kostar'; sp.insertAdjacentHTML('beforeend', ' ℹ️'); sp.onclick = bkModal; }
  return r;
}; }
