/* Liv_Sim 2 – budgethuset Granvägen 4: ett grått trevåningshus från 60-talet med två trapphus (4A och 4B)
   och 12 små billiga lägenheter. Själva huset är en layout i BLD_LAYOUTS (bldBudget i byggnader.js).
   Här finns platsen, lägenheterna (id, våning, sida, balkong) och vilka fönster som lyser. */
'use strict';

Object.assign(PLACES, {
  granvagen: { n: 'Granvägen 4', e: '🏢', open: [0, 24], x: 67, y: -46, w: 26.4, d: 8, lot: [65, -48, 98, -29], desc: 'Budgethus med två trapphus och 12 små lägenheter. Billigast i stan.' }
});
SERVICE_LOTS.push(PLACES.granvagen.lot);   // skogen växer inte på tomten
ARROW_Z.granvagen = 290;

// ---- lägenheterna: 2 trapphus × 3 våningar × vänster/höger ---------------------------------------------
// id = trapphus + våning + sida, t.ex. "A2v" = 4A, våning 2, vänster. Lägenhetsnummer som i riktiga hus: 1001, 1002, 1101 …
const GV = {
  street: 'Granvägen', nr: 4, ents: ['A', 'B'],
  apts: ['A', 'B'].flatMap(e => [1, 2, 3].flatMap(fl => ['v', 'h'].map(sd => ({ id: e + fl + sd, ent: e, fl, sd, lnr: 1000 + (fl - 1) * 100 + (sd === 'v' ? 1 : 2) }))))
};
// vissa lägenheter på våning 2 och 3 har balkong
for (const A of GV.apts) { A.bal = A.fl > 1 && ['A2v', 'A3h', 'A3v', 'B2h', 'B3v'].includes(A.id); A.balC = GV.apts.indexOf(A) % 4; }
const gvApt = id => GV.apts.find(A => A.id === id);
// är någon hemma? (tills hyresgästerna flyttar in: ett mönster som följer tiden på dygnet)
function gvHome(A) {
  const h = hourOf(), i = GV.apts.indexOf(A), r = hash(i * 13 + 5, dayOf() % 7 + 3);
  if (h >= 1 && h < 6) return r < .12;
  if (h >= 22 || h < 1) return r < .55;
  return r < .8;
}
// vilket fönster hör till vilken lägenhet (side = väggen, u = läget längs väggen, fl = våningen 0–2)
function gvAptAt(side, u, fl) {
  const { aw, sw } = BUDGET_U, unit = aw * 2 + sw, n = GV.ents.length;
  let k, pos;
  if (side === 'w') { k = 0; pos = 'v'; } else if (side === 'e') { k = n - 1; pos = 'h'; }
  else { k = Math.min(n - 1, Math.floor(u / unit)); const r = u - k * unit; pos = r < aw ? 'v' : r < aw + sw ? 't' : 'h'; }
  return pos === 't' ? { trapp: GV.ents[k] } : gvApt(GV.ents[k] + (fl + 1) + pos);
}
function gvWinAt(side, u, fl) {
  if (!glow()) return null;
  const A = gvAptAt(side, u, fl); if (!A) return null;
  if (A.trapp) return '#f3e3b0';                       // trappbelysningen
  return gvHome(A) ? '#ffd98a' : '#5a6488';
}
// husets utseende: slitage, klotter och trasiga lampor (fasta för huset)
function gvLayout() {
  return { nr: GV.nr, street: GV.street, ents: GV.ents, apts: GV.apts, seed: 51, ext: '#b8b4ac', broken: ['B'],
    stains: [[1.35, 1], [4.05, 2], [9.15, 2], [14.55, 1], [17.25, 2], [22.65, 1], [25.35, 2], [11.85, 1]],
    tags: [[9.6, 'KAOS', 0], [14.98, 'ZAP!', 1]], winAt: gvWinAt };
}
