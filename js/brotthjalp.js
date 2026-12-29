/* Liv_Sim 2 – grannar och vänner hjälper till efter ett inbrott. När familjen mår dåligt av ett inbrott hör en vän av sig, någon
   kommer förbi med mat och tröstar, och en granne lovar att hålla extra koll på huset. Den som bor ensam får mer hjälp.
   G.brHjalp = { t, L: [{ k, id, at, klar }], koll } (nytt fält, saknas = ingen hjälp). k = 'hor' (sms eller lapp), 'besok' eller 'vakt'.
   koll = hur länge grannarna vaktar (brott.js: hälften så stor risk för ett nytt inbrott). */
'use strict';

const BH = { paus: 10, giltig: 3, koll: 24, hor: .85, vakt: .85, besok: .55 };   // dagar mellan två omgångar, dagar hjälpen gäller, dagar grannarna vaktar, hur mycket av det jobbiga som är kvar efteråt
Object.assign(MOODLETS, { grannhjalp: { n: 'Fick hjälp efter inbrottet', e: '🤝', v: 8, emo: 'glad', dur: 720 } });
const BH_SMS = ['Hörde om inbrottet! Hur mår du? Ring om du vill prata.', 'Vad hemskt med inbrottet. Jag tänker på dig!', 'Usch, inbrott! Säg till om du behöver något, vad som helst.', 'Hoppas du är okej efter inbrottet. Du är inte ensam!'];
const BH_LAPP = ['Vi hörde om inbrottet. Knacka på om ni behöver hjälp!', 'Så tråkigt med inbrottet. Hoppas att allt ordnar sig!'];
const BH_MAT = ['Hemlagad lasagne', 'Köttgryta', 'Grönsakssoppa', 'Äppelpaj', 'Nybakade bullar'];
const bhMood = x => x.moodlets.find(m => m.k === 'inbrott');
const bhLedsna = () => hh().filter(x => x.stage !== 'bebis' && bhMood(x));
const bhBand = n => Math.max(...hh().filter(x => x.stage !== 'bebis').map(x => (G.rels[relKey(x.id, n.id)] || {}).f || 0));
const bhNara = n => hh().filter(x => x.stage !== 'bebis').sort((a, b) => ((G.rels[relKey(b.id, n.id)] || {}).f || 0) - ((G.rels[relKey(a.id, n.id)] || {}).f || 0))[0];
const grannKoll = () => !!(G.brHjalp && G.brHjalp.koll > G.t);
function bhLatta(x, kvar, vem) {
  const m = bhMood(x); if (m && m.until > G.t) m.until = G.t + (m.until - G.t) * kvar;
  if (vem) { addMood(x, 'grannhjalp'); const h = x.moodlets.find(m => m.k === 'grannhjalp'); if (h) h.vem = vem; }
}
function bhStart() {
  // de som tycker bäst om familjen först. Finns inga vänner ställer någon granne upp ändå
  const pool = G.npcs.filter(n => isAdult(n) && !n.resa && bhBand(n) >= 0 && !hh().some(x => (G.rels[relKey(x.id, n.id)] || {}).f < -10)).sort((a, b) => bhBand(b) - bhBand(a) || a.id - b.id).filter((n, i, A) => A.findIndex(m => m.name === n.name) === i);   // två med samma namn skulle se ut som samma person
  const ensam = hh().filter(x => x.stage !== 'bebis').length === 1, plan = ensam ? ['hor', 'besok', 'hor', 'vakt'] : ['hor', 'besok', 'vakt'];
  const om = { hor: () => 40 + rnd(90), besok: () => 180 + rnd(120), vakt: () => 360 + rnd(300) };
  G.brHjalp = { t: G.t, koll: 0, L: plan.slice(0, pool.length).map((k, i) => ({ k, id: pool[i].id, at: G.t + om[k]() * (i === 2 && k === 'hor' ? 6 : 1), klar: 0 })) };
}
function bhHor(n) {
  const s = bhLedsna().sort((a, b) => ((G.rels[relKey(b.id, n.id)] || {}).f || 0) - ((G.rels[relKey(a.id, n.id)] || {}).f || 0))[0]; if (!s) return;
  const r = rel(s, n), van = r.met && r.f >= 10 && stageIdx(s) >= 2, txt = pick((van ? BH_SMS : BH_LAPP).filter(t => t !== G.brHjalp.txt)); G.brHjalp.txt = txt;
  r.f = clamp(r.f + 3, -100, 100); needAdd(s, 'socialt', 10); bhLatta(s, BH.hor, n.name); bubble(s, '🤗', 2.5);
  if (van) { r.sms = r.sms || []; r.sms.push({ from: n.id, txt, t: G.t }); if (r.sms.length > 12) r.sms.splice(0, r.sms.length - 12); r.lc = G.t; }
  toast(van ? `📱 ${n.name}: "${txt}"` : `En lapp från ${n.name} i brevlådan: "${txt}"`, van ? '💬' : '✉️', s);
}
function bhVakt(n) {
  G.brHjalp.koll = G.t + BH.koll * 1440;
  for (const x of bhLedsna()) bhLatta(x, BH.vakt, n.name);
  const s = bhNara(n); if (s) { const r = rel(s, n); r.f = clamp(r.f + 3, -100, 100); }
  toast(`${n.name} och de andra grannarna lovar att hålla extra koll på huset de närmaste veckorna.`, '👀'); logEv(`${n.name} lovade att hålla koll på huset efter inbrottet.`);
}
// besöket: gästen kommer in, ställer fram mat och går till den som har det svårast
function bhBesok(B, n) {
  if (!B.pa) {
    if (G.sims.some(s => s.id === n.id) || HB || !hh().some(x => present(x) && x.state === 'here' && !asleep(x) && isAdult(x))) return;
    B.pa = G.t; G.arrivals.push({ id: n.id, at: G.t, inv: 1 }); return;
  }
  const g = simById(B.id);
  if (!g || g.role !== 'guest' || g.door === 'gone') { if (G.t - B.pa > 20) { if (B.mat) B.klar = 1; else { B.pa = 0; B.at = G.t + 180; if ((B.forsok = (B.forsok || 0) + 1) > 2) B.klar = 1; } } return; }   // ingen öppnade: ett nytt försök senare
  if (g.door !== 'in' || roomAt(Math.floor(g.x), Math.floor(g.y)) <= 0) return;
  if (!B.mat) {
    B.mat = 1; B.inne = G.t; const d = frontDoor(), mat = pick(BH_MAT); placeFood([d[0], d[1] - 1], { n: 4, q: 75 + rnd(20), name: mat }); worldDirty = true;
    const s = bhNara(g); if (s) { const r = rel(s, g); r.met = 1; r.f = clamp(r.f + 6, -100, 100); }
    toast(`${g.name} hörde om inbrottet och kommer förbi med ${mat.toLowerCase()}.`, '🍲'); logEv(`${g.name} kom förbi med mat efter inbrottet.`);
  }
  const x = bhLedsna().filter(x => present(x) && x.state === 'here' && !asleep(x)).sort((a, b) => bhMood(b).until - bhMood(a).until)[0];
  if (!x) { if (G.t - B.inne > 90) B.klar = 1; return; }
  if (!B.tr) { B.tr = x.id; const r = rel(g, x), D = ['trosta', 'krama', 'prata'].map(id => SOCIAL.find(D => D.id === id)).find(D => D && (!D.req || D.req(r, g, x))); if (D) { B.did = D.id; g.q = []; cancelCur(g); queue(g, A.social(x, D.id), true); } }   // trösten går före det gästen annars skulle hitta på
  if (G.t - B.inne > 60) bhTrostad(B, g);   // hann inte fram: sällskapet hjälper ändå
}
function bhTrostad(B, g) {
  if (B.klar) return; B.klar = 1;
  for (const x of bhLedsna()) if (present(x)) bhLatta(x, BH.besok, g.name);
}
{ // samtalet är klart: alla hemma känner sig tryggare
  const _em = emit;
  emit = function (s, ev, data = {}) {
    _em.apply(this, arguments);
    if (ev !== 'social' || !G.brHjalp || !s) return;
    const B = G.brHjalp.L.find(b => b.k === 'besok' && b.mat && !b.klar && b.id === s.id && b.did === data.id); if (B) bhTrostad(B, s);
  };
}
function bhTick() {
  const H = G.brHjalp;
  if (bhLedsna().length && !HB && !(H && G.t - H.t < BH.paus * 1440)) return bhStart();
  if (!H || !H.L.length) return;
  if (G.t - H.t > BH.giltig * 1440) { H.L = []; return; }
  const h = hourOf(); if (h < 9 || h >= 20) return;   // ingen stör på natten
  for (const b of H.L) {
    if (b.klar || G.t < b.at) continue;
    const n = npcById(b.id); if (!n) { b.klar = 1; continue; }
    if (b.k === 'besok') { if (!b.pa && !bhLedsna().length) b.klar = 1; else bhBesok(b, n); } else { if (b.k === 'hor') bhHor(n); else bhVakt(n); b.klar = 1; }
    return;   // en sak i taget
  }
}
{ const _mt = minuteTick; minuteTick = function () { const r = _mt.apply(this, arguments); try { if (G && (Math.floor(G.t) % 5 === 2 || (G.brHjalp && G.brHjalp.L.some(b => b.pa && !b.tr && !b.klar)))) bhTick(); } catch (e) { console.warn('hjälp efter inbrott', e); } return r; }; }
