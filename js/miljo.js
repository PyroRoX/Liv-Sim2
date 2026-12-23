// ---- miljöljud: en ljudbädd per plats (filerna i ljud/miljo/) ovanpå kodljuden i ljud.js ----
// Platsen avgörs av platsfönstret (inne) eller av vad kameran tittar på (ute, svagare). Hemma: regn på rutan när man
// är inzoomad och sommarnatt med syrsor. Saknas filerna blir det bara kodljuden (fåglar, syrsor, vind, regn).
const MILJO = { bad: new Map(), nasta: 0, puls: 0, pip: 0, orgel: null };
// platsens ljudbäddar: [fil, nivå]; kod: dunk (klubb), orgel (kyrka), pip (sjukhus)
const MILJO_PLATS = {
  kafe: { bad: [['kafe', 1]] }, park: { bad: [['park', 1]] }, torg: { bad: [['park', .45], ['kafe', .35]] },
  klubb: { bad: [['kafe', .7]], dunk: 1 }, gym: { bad: [['kafe', .35]], dunk: .5 }, bibliotek: { bad: [] },
  kyrka: { bad: [], orgel: 1 }, sjukhus: { bad: [['kafe', .2]], pip: 1 }
};
function miljoPlats() {
  try {
    if (typeof venueSim !== 'undefined' && venueSim) { const s = simById(venueSim), p = s && s.trip && s.trip.p; if (p) return [p, 1]; }
    if (!R.cw || typeof PLACES === 'undefined') return [null, 0];
    const [wx, wy] = screenToWorld(R.cw / 2, R.ch / 2);
    for (const k in MILJO_PLATS) { const P = PLACES[k]; if (!P) continue; const L = P.lot || [P.x - 2, P.y - 2, P.x + P.w + 2, P.y + P.d + 2]; if (wx >= L[0] && wx <= L[2] && wy >= L[1] && wy <= L[3]) return [k, .5 * Math.max(.4, Math.min(1, R.cam.z))]; }
  } catch (e) { tyst(e); }
  return [null, 0];
}
function miljoTick() {
  const a = ACX, mal = {};
  const tyst2 = !AU.amb || !a || a.state !== 'running' || typeof G === 'undefined' || !G || ljudTyst() || UI.mode !== 'live';
  AMB.inne = false; AMB.nattFil = false;
  if (!tyst2) {
    const [plats, v] = miljoPlats(), P = plats && MILJO_PLATS[plats], hr = hourOf(), se = seasonOf()[0], sno = G.weather === 'sno';
    const oppet = !P || !PLACES[plats] || !PLACES[plats].open || (() => { const [o, c] = PLACES[plats].open; return o < c ? hr >= o && hr < c : hr >= o || hr < c; })();
    if (P && oppet) {
      for (const [n, g] of P.bad) mal[n] = Math.max(mal[n] || 0, g * v * (sno && n === 'park' ? .5 : 1));
      if (P.dunk && a.currentTime > MILJO.puls) { const t = a.currentTime; tone(55, .18, 'sine', .09 * P.dunk * v, 0, .6, 'amb'); MILJO.puls = t + 60 / 118; }
      if (P.pip && a.currentTime > MILJO.pip) { tone(1320, .09, 'sine', .012 * v, 0, 0, 'amb'); MILJO.pip = a.currentTime + 2.5 + Math.random() * 6; }
    } else if (!plats) {
      // hemma: regn på rutan inne, sommarnatt med syrsor ute
      const inne = R.cam.z >= .8 && !(typeof venueSim !== 'undefined' && venueSim);
      if (G.weather === 'regn' && inne) { mal['regn-inne'] = .8; AMB.inne = true; }
      if ((se === 'sommar' || se === 'var') && darkness() > .3 && G.weather !== 'regn') { mal.natt = se === 'var' ? .5 : .8; AMB.nattFil = true; }
      if (se === 'var' && hr >= 5 && hr < 19 && G.weather !== 'regn' && R.cam.z < .8) mal.park = .25;   // vårens fågelkör
    }
    miljoOrgel(P && P.orgel && oppet ? .02 * v : 0);
  } else miljoOrgel(0);
  // tona in det som ska höras och ut det som inte ska det (skarvfria slingor, startar på olika ställen)
  for (const [n, g] of Object.entries(mal)) {
    let B = MILJO.bad.get(n);
    if (!B) { const nod = efSpela(n, { bus: 'amb', loop: true, vol: g }); if (!nod) { if (n === 'natt') AMB.nattFil = false; if (n === 'regn-inne') AMB.inne = false; continue; } MILJO.bad.set(n, B = { nod }); }
    else B.nod.g.gain.setTargetAtTime((LJUD_FILER[n].g ?? 1) * g, a.currentTime, 1.2);
  }
  for (const [n, B] of MILJO.bad) if (!(n in mal)) { efTona(B.nod, 2.5); MILJO.bad.delete(n); }
}
// orgel i kyrkan: ett mjukt ackord som andas
function miljoOrgel(v) {
  const a = ACX; if (!a) return;
  if (v > 0 && !MILJO.orgel) {
    const g = a.createGain(), lp = a.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 900; g.connect(lp).connect(MIX.bus.amb);
    const osc = [130.81, 196, 261.63, 329.63].map((f, i) => { const o = a.createOscillator(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = (Math.random() - .5) * 8; o.connect(g); o.start(); return o; });
    MILJO.orgel = { g, lp, osc };
  }
  if (!MILJO.orgel) return;
  MILJO.orgel.g.gain.setTargetAtTime(v * (1 + .25 * Math.sin(a.currentTime * .4)), a.currentTime, 1.5);
  if (v <= 0 && MILJO.orgel.g.gain.value < .001) { const O = MILJO.orgel; MILJO.orgel = null; for (const o of O.osc) { o.stop(); o.disconnect(); } O.g.disconnect(); O.lp.disconnect(); }
}
setInterval(() => { try { miljoTick(); } catch (e) { tyst(e); } }, 500);
