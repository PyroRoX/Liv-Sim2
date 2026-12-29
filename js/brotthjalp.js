/* Liv_Sim 2 – grannar och vänner hjälper till efter ett inbrott. När familjen mår dåligt av ett inbrott hör en vän av sig, någon
   kommer förbi med mat och tröstar, och en granne lovar att hålla extra koll på huset. Den som bor ensam får mer hjälp.
   G.brHjalp = { t, L: [{ k, id, at, klar }], koll } (nytt fält, saknas = ingen hjälp). k = 'hor' (sms eller lapp), 'besok' eller 'vakt'.
   tack = { id, at, k } den familjen vill tacka, mid = { id, sid, at } en bokad tackmiddag (kl 18).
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
  if (!G.brHjalp.tack) G.brHjalp.tack = { id: n.id, at: G.t + 960, k: 'vakt' };   // kom ingen förbi tackar familjen den som vaktar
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
  if (B.klar) return; B.klar = 1; G.brHjalp.tack = { id: B.id, at: G.t + 960, k: 'besok' };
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
  if (H && (H.tack || H.mid)) bhTackTick(H);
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
{ const _mt = minuteTick; minuteTick = function () { const r = _mt.apply(this, arguments); try { if (G && (Math.floor(G.t) % 5 === 2 || (G.brHjalp && G.brHjalp.L.some(b => b.pa && !b.tr && !b.klar) || (G.brHjalp && G.brHjalp.mid && G.brHjalp.mid.pa)))) bhTick(); } catch (e) { console.warn('hjälp efter inbrott', e); } return r; }; }

// ---- familjen tackar den som hjälpte till -----------------------------------------------------------------------
// dagen efter kommer ett valkort: middag, present, ett tackmeddelande eller inget alls
const BH_TACK = { middag: { kr: 150, f: 14 }, present: { kr: 250, f: 9 }, sms: { f: 4 }, tid: 4, prova: 2 };   // pris och vänskap, dagar tacket gäller, försök att få till middagen
const BH_RATT = ['Oxfilé med potatisgratäng', 'Lax med dillsås', 'Tacobuffé', 'Svampstuvning med rotsaker'];
Object.assign(MOODLETS, { tackmiddag: { n: 'Middag med en god vän', e: '🍽️', v: 9, emo: 'glad', dur: 600 }, bh_tackat: { n: 'Tackade för hjälpen', e: '💐', v: 4, emo: 'glad', dur: 360 } });
const bhGranne = x => npcById(x.nid) || simById(x.nid);
function bhTackat(s, n, f, txt) {
  const r = rel(s, n); r.met = 1; r.f = clamp(r.f + f, -100, 100); r.lc = G.t; if (G.brHjalp) G.brHjalp.tack = null;
  if (txt && typeof nlRemember === 'function') { const m = npcById(n.id); if (m) nlRemember(m, s, 'gava', txt); }
}
const bhMidT = () => { const d = dayOf(), t = d * 1440 + 18 * 60; return G.t < t - 180 ? t : t + 1440; };   // i dag kl 18 om det är minst tre timmar kvar, annars i morgon
EVENTS.tack_hjalp = { t: 'Tacka för hjälpen', w: 0, who: () => false,
  text: (s, x) => { const n = bhGranne(x); return n ? `${n.name} ${x.k === 'besok' ? 'kom förbi med mat och tröstade' : 'lovade att hålla koll på huset'} efter inbrottet. ${s.name} vill visa hur mycket det betydde.` : 'Grannen har flyttat, men hjälpen glöms inte bort.'; },
  opts: [
    { n: 'Bjud på middag', hint: () => `${kr(BH_TACK.middag.kr)} · ${bhMidT() < (dayOf() + 1) * 1440 ? 'i kväll' : 'i morgon'} kl 18`, ok: (s, x) => !!bhGranne(x) && G.money >= BH_TACK.middag.kr && !(G.brHjalp && G.brHjalp.mid), w: s => 2 + T(s, 'social', 'matalskare') * 2 - T(s, 'enstoring'),
      fn: (s, x) => { const n = bhGranne(x); spend(BH_TACK.middag.kr, false); G.brHjalp = G.brHjalp || { t: G.t, koll: 0, L: [] }; const at = bhMidT(), idag = at < (dayOf() + 1) * 1440; G.brHjalp.mid = { id: n.id, sid: s.id, at, nr: 0 }; G.brHjalp.tack = null; return `${n.name} kommer gärna på middag ${idag ? 'i kväll' : 'i morgon'} kl 18.`; } },
    { n: 'Ge en present', hint: () => kr(BH_TACK.present.kr), ok: (s, x) => !!bhGranne(x) && G.money >= BH_TACK.present.kr, w: s => 1.6 + (G.money > 8000 ? 1 : 0) + T(s, 'glad'),
      fn: (s, x) => { const n = bhGranne(x); spend(BH_TACK.present.kr, false); bhTackat(s, n, BH_TACK.present.f, `${s.name} gav mig en present som tack för hjälpen`); addMood(s, 'bh_tackat'); return `${n.name} blev rörd och kramade om ${s.name}.`; } },
    { n: 'Skicka ett tack', hint: () => 'Gratis', ok: (s, x) => !!bhGranne(x), w: s => 1.4 + T(s, 'enstoring', 'lat') * 1.5 + (G.money < 1500 ? 1.5 : 0),
      fn: (s, x) => { const n = bhGranne(x), r = rel(s, n); bhTackat(s, n, BH_TACK.sms.f); (r.sms = r.sms || []).push({ from: s.id, txt: 'Tack för att du ställde upp efter inbrottet. Det betydde jättemycket!', t: G.t }); if (r.sms.length > 12) r.sms.splice(0, r.sms.length - 12); addMood(s, 'bh_tackat'); return `${n.name} svarade med ett hjärta.`; } },
    { n: 'Inte nu', ok: () => true, w: s => .3 + T(s, 'lat') * .5, fn: () => { if (G.brHjalp) G.brHjalp.tack = null; return 'Det får bli en annan gång.'; } }
  ] };
function bhTackTick(H) {
  const h = hourOf(), vaken = hh().filter(x => present(x) && x.state === 'here' && !asleep(x) && isAdult(x));
  if (H.tack && G.t >= H.tack.at && h >= 9 && h < 21) {
    const n = npcById(H.tack.id); if (!n || G.t > H.tack.at + BH_TACK.tid * 1440) H.tack = null;
    else if (vaken.length && !HB && G.t >= (H.tack.nasta || 0)) { const s = vaken.sort((a, b) => (rel(b, n).f || 0) - (rel(a, n).f || 0))[0], T0 = H.tack, v = evFire('tack_hjalp', s, { nid: n.id, k: T0.k }); if (v === 'nej' || v === false) T0.nasta = G.t + 120; else if (H.tack === T0) H.tack = null; }
  }
  if (H.mid) bhMiddag(H, H.mid, vaken);
}
// middagen: gästen släpps in, maten ställs fram och alla äter tillsammans
function bhMiddag(H, M, vaken) {
  if (G.t < M.at) return;
  const n = npcById(M.id); if (!n) { H.mid = null; return; }
  const sen = () => { M.pa = 0; if (++M.nr >= BH_TACK.prova) { H.mid = null; toast(`Middagen med ${n.name} blev inte av. Maten åts upp ändå.`, '🍽️'); } else { M.at = bhMidT(); toast(`Middagen med ${n.name} flyttades till i morgon.`, '📅'); } };
  if (!M.pa) {
    if (G.sims.some(s => s.id === n.id)) { if (simById(n.id).role === 'guest') M.pa = G.t; else if (G.t > M.at + 120) sen(); return; }   // redan här på besök
    if (!vaken.length || HB) { if (G.t > M.at + 120) sen(); return; }
    M.pa = G.t; G.arrivals.push({ id: n.id, at: G.t, inv: 1 }); return;
  }
  const g = simById(n.id);
  if (!g || g.role !== 'guest' || g.door === 'gone') { if (G.t - M.pa > 20) sen(); return; }
  if ((g.door && g.door !== 'in') || roomAt(Math.floor(g.x), Math.floor(g.y)) <= 0) { if (G.t - M.pa > 120) sen(); return; }
  H.mid = null;
  const med = hh().filter(x => present(x) && x.state === 'here' && !asleep(x) && x.stage !== 'bebis'), d = frontDoor(), st = nearestObj(g, 'laga'), ratt = pick(BH_RATT);
  const f = placeFood(st || [d[0], d[1] - 1], { n: med.length + 2, q: 88, name: ratt }); worldDirty = true;
  for (const x of [g, ...med]) { x.needs.hunger = Math.min(x.needs.hunger, 55); if (x === g || !x.cur || x.cur.user === false) { if (x === g) x.q = []; cancelCur(x, x !== g); queue(x, A.serving(f), true); } }
  for (const x of med) { addMood(x, 'tackmiddag'); const m = x.moodlets.find(m => m.k === 'tackmiddag'); if (m) m.vem = n.name; needAdd(x, 'socialt', 20); if (x.id !== M.sid) { const r = rel(x, n); r.met = 1; r.f = clamp(r.f + 6, -100, 100); } }
  const s = simById(M.sid) || med[0]; if (s) bhTackat(s, n, BH_TACK.middag.f, `${s.name} bjöd mig på middag som tack för hjälpen`);
  toast(`${n.name} är här på tackmiddag: ${ratt.toLowerCase()}. Vänskapen växer!`, '🍽️', s); logEv(`${n.name} bjöds på middag som tack för hjälpen efter inbrottet.`);
  if (typeof nlLog === 'function') nlLog('🍽️', `Familjen ${G.name} bjöd ${n.name} på middag som tack för hjälpen efter inbrottet.`, [n.id, ...(s ? [s.id] : [])], 'kedja');
}
