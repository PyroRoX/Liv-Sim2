// ---- samtal 4: dejting – första intrycket, under dejten, i förhållandet och att avsluta ------------------
// Bygger vidare på samtal.js–samtal3.js (sx*-funktionerna, SOCIAL och EVENTS.sx_dejtval). Ny relationsstatus: 'paus'.
'use strict';

Object.assign(MOODLETS, {
  sx_nummer: { n: 'Fick ett nummer!', v: 14, emo: 'flortig', dur: 360 },
  sx_upptagen: { n: 'Hen var upptagen', v: -6, emo: 'generad', dur: 240 },
  sx_paus: { n: 'Tar en paus', v: -12, emo: 'ledsen', dur: 720 },
  sx_snallt_slut: { n: 'Det tog slut, men snällt', v: -14, emo: 'ledsen', dur: 720 },
  sx_tillbaka: { n: 'Tillsammans igen', v: 20, emo: 'strålande', dur: 600 }
});
const s4Rom = (r, a, b) => sxRomOk(r, a, b) && isAdult(a) === isAdult(b);
const s4Ended = r => r.st === 'ex' || r.st === 'paus';
const s4Kin = b => (b.parents || []).map(sxP).filter(Boolean);
const S4_RAGG = ['Är du en parkeringsbot? Du har "fin" skrivet över hela dig.', 'Tror du på kärlek vid första ögonkastet, eller ska jag gå förbi en gång till?',
  'Har du en karta? Jag gick vilse i dina ögon.', 'Är det varmt här, eller är det bara du?', 'Jag är ingen fotograf, men jag kan se oss tillsammans.'];

const SX4_NEW = [
  // första intrycket
  { id: 'fraga_singel', n: 'Fråga om hen är singel', e: '💍', g: 'Romantisk', f: 1, r: 3, soc: 8, risk: .1, req: (r, a, b) => !r.st && !r.single && r.r < 45 && s4Rom(r, a, b),
    fx: (a, b, r, ok) => { r.single = 1; const p = partnersOf(b).map(sxP).find(Boolean);
      if (p) { sxToast(`${b.name}: "Jag är faktiskt ihop med ${p.name}."`, '💍', a, b); sxMood(a, 'sx_upptagen'); }
      else { sxToast(`${b.name} log: "Ja, jag är singel. Varför undrar du?" 😉`, '💍', a, b); s3R(r, 4); } } },
  { id: 'be_nummer', n: 'Be om numret', e: '📱', g: 'Romantisk', f: 3, r: 6, soc: 10, risk: .35, req: (r, a, b) => !r.num && !sxPartner(r) && r.f >= 5 && s4Rom(r, a, b) && !partnersOf(b).length,
    p: (a, b, r) => .3 + r.r / 140 + r.f / 400 + s3Sk(a, 'charm') * .04 + (s3T(b, 'romantisk') ? .1 : 0) - (sxGrudge(r, b) ? .4 : 0),
    fx: (a, b, r, ok) => { if (ok) { r.num = 1; r.met = 1; sxMood(a, 'sx_nummer'); sxToast(`${b.name} skrev in sitt nummer i ${a.name}s mobil. 📱`, '📱', a, b); }
      else { sxMood(a, 'sx_genant'); sxToast(`${b.name}: "Vi kanske ses här igen istället."`, '🙅', a, b); } } },
  { id: 'raggning', n: 'Dra en raggningsreplik', e: '😎', g: 'Romantisk', f: 1, r: 5, soc: 10, fun: 8, risk: .5, req: (r, a, b) => r.r < 40 && !sxPartner(r) && s4Rom(r, a, b),
    p: (a, b, r) => .25 + s3Sk(a, 'charm') * .05 + (s3T(b, 'skamtare') ? .2 : 0) + (s3T(a, 'skamtare') ? .1 : 0),
    fx: (a, b, r, ok) => { const l = pick(S4_RAGG); if (ok) { s3R(r, 4); sxMood(b, 'sx_hicka'); sxToast(`${a.name}: "${l}" ${b.name} skrattade så hen fick hicka.`, '😎', a, b); }
      else { sxMood(a, 'sx_genant'); sxToast(`${a.name}: "${l}" ${b.name} himlade med ögonen.`, '🙄', a, b); } } },
  // i förhållandet
  { id: 'vad_ar_vi', n: 'Fråga "vad är vi?"', e: '🤔', g: 'Romantisk', f: 3, r: 8, soc: 12, vb: 'djup', req: (r, a, b) => !r.st && (r.dejter || 0) >= 1 && r.r >= 40 && s4Rom(r, a, b),
    p: (a, b, r) => .35 + r.r / 160 + (r.dejter || 0) * .08 - (partnersOf(b).length ? .6 : 0) - (sxGrudge(r, b) ? .3 : 0),
    fx: (a, b, r, ok) => { if (ok && !partnersOf(a).length && !partnersOf(b).length) { r.st = 'partner'; sxMood(a, 'forlskad'); sxMood(b, 'forlskad'); sxToast(`${b.name}: "Jag trodde aldrig du skulle fråga. Vi är ihop!" 💞`, '💞', a, b); logEv(`${a.name} och ${b.name} blev ihop.`); }
      else { s3R(r, -4); sxToast(`${b.name}: "Jag vill ta det lite lugnt än så länge."`, '🫤', a, b); } } },
  { id: 'foraldrar', n: 'Be att få träffa föräldrarna', e: '👪', g: 'Romantisk', f: 6, r: 6, soc: 12, req: (r, a, b) => sxPartner(r) && !r.parMet && s4Kin(b).length > 0,
    p: (a, b, r) => .45 + r.r / 200 + s3Sk(a, 'charm') * .03,
    fx: (a, b, r, ok) => { const K = s4Kin(b); r.parMet = 1;
      for (const k of K) { const rk = rel(a, k); rk.met = 1; rk.f = clamp(rk.f + (ok ? 12 : -6), -100, 100); }
      sxToast(ok ? `${a.name} träffade ${K.map(k => k.name).join(' och ')} – ${b.name}s föräldrar gillade hen direkt! 👪` : `Middagen med ${b.name}s föräldrar blev stel. ${K[0].name} ställde många frågor om jobbet.`, '👪', a, b); } },
  { id: 'overraska', n: 'Överraska med en present', e: '🎁', g: 'Romantisk', f: 4, r: 8, soc: 10, req: (r, a, b) => sxPartner(r) && a.role === 'hh' && G.money >= 150,
    p: (a, b, r) => .75 + r.r / 400, fx: (a, b, r, ok) => { spend(150, false); if (ok) { sxMood(b, 'sx_rord'); sxToast(`${b.name} blev alldeles rörd av presenten från ${a.name}. 🎁`, '🎁', a, b); } else sxToast(`${b.name} log artigt. Presenten var kanske inte helt rätt.`, '🎁', a, b); } },
  { id: 'gral_par', n: 'Gräla om något fånigt', e: '🙄', g: 'Drama', f: -4, r: -6, soc: 4, mean: 1, req: (r, a, b) => sxPartner(r),
    fx: (a, b, r) => { r.fight = G.t; sxMood(a, 'brak'); sxMood(b, 'brak'); sxToast(`${a.name} och ${b.name} grälade om ${pick(['disken', 'vem som glömde handla', 'fjärrkontrollen', 'var semestern ska bli', 'tvättkorgen'])}.`, '🙄', a, b); } },
  { id: 'forsonas', n: 'Försonas efter grälet', e: '🕊️', g: 'Romantisk', f: 6, r: 10, soc: 12, vb: 'djup', req: (r, a, b) => sxPartner(r) && r.fight && G.t - r.fight < 3 * 1440,
    p: (a, b, r) => .6 + r.r / 250 - (sxGrudge(r, b) ? .3 : 0),
    fx: (a, b, r, ok) => { if (ok) { r.fight = 0; sxMood(a, 'sx_mys'); sxMood(b, 'sx_mys'); sxToast(`${a.name} och ${b.name} blev sams igen. 🕊️`, '🕊️', a, b); } else sxToast(`${b.name}: "Jag behöver lite mer tid."`, '😶', a, b); } },
  // avsluta
  { id: 'paus', n: 'Föreslå en paus', e: '⏸️', g: 'Drama', f: -6, r: -15, soc: 4, req: (r, a, b) => r.st === 'partner',
    fx: (a, b, r) => { r.st = 'paus'; r.pausD = dayOf(); sxMood(a, 'sx_paus'); sxMood(b, 'sx_paus'); sxToast(`${a.name} och ${b.name} tar en paus från förhållandet.`, '⏸️', a, b); logEv(`${a.name} och ${b.name} tar en paus.`); } },
  { id: 'slut_snallt', n: 'Göra slut snällt', e: '🥀', g: 'Drama', f: -10, r: -40, soc: 4, req: (r, a, b) => sxPartner(r) || r.st === 'paus',
    fx: (a, b, r) => { r.st = 'ex'; sxMood(a, 'sx_snallt_slut'); sxMood(b, 'sx_snallt_slut'); sxToast(`${a.name} gjorde slut med ${b.name}, lugnt och ärligt. Det gjorde ont, men de kan nog bli vänner.`, '🥀', a, b); logEv(`${a.name} och ${b.name} gjorde slut.`); } },
  { id: 'tillbaka', n: 'Försöka bli tillsammans igen', e: '🔁', g: 'Romantisk', f: 4, r: 10, soc: 12, risk: .4, req: (r, a, b) => s4Ended(r) && r.r >= 20 && s4Rom(r, a, b) && !partnersOf(a).length,
    p: (a, b, r) => (r.st === 'paus' ? .5 : .2) + r.r / 150 + r.f / 400 - (partnersOf(b).length ? .7 : 0) - (sxGrudge(r, b) ? .3 : 0),
    fx: (a, b, r, ok) => { if (ok) { r.st = 'partner'; sxMood(a, 'sx_tillbaka'); sxMood(b, 'sx_tillbaka'); sxToast(`${a.name} och ${b.name} är tillsammans igen! 💞`, '🔁', a, b); logEv(`${a.name} och ${b.name} blev tillsammans igen.`); }
      else { sxMood(a, 'dumpad'); sxToast(`${b.name}: "Nej. Det är över."`, '💔', a, b); } } }
];
SOCIAL.splice(Math.max(0, SOCIAL.findIndex(x => x.id === 'brak')), 0, ...SX4_NEW);
{ const S = SOCIAL.find(x => x.id === 'slut'); if (S) S.n = 'Göra slut kallt'; }

// under dejten: fler val i pausen
EVENTS.sx_dejtval.opts.push(
  { n: 'Berätta något personligt', w: s => 2 + T(s, 'romantisk'), fn: (s, x) => { const o = sxP(x.nid), ok = chance(.55 + (o ? rel(s, o).f / 300 : 0)); sxDateScore(s, ok ? 18 : -6); return ok ? `${sxName(o)} lyssnade och berättade något personligt tillbaka. Det kändes på riktigt. 🫶` : `${sxName(o)} visste inte riktigt vad hen skulle säga. Lite för mycket för en dejt.`; } },
  { n: 'Bjuda på notan', ok: (s, x) => G.money >= 150, w: s => 1 + T(s, 'romantisk'), fn: (s, x) => { const o = sxP(x.nid); spend(150, false); sxDateScore(s, 12); return `${s.name} bjöd. ${sxName(o)} blev glatt överraskad. 💳`; } },
  { n: 'Föreslå att dela notan', w: () => 1, fn: (s, x) => { const o = sxP(x.nid), r = o && hasTrait(o, 'romantisk'); sxDateScore(s, r ? -6 : 6); return r ? `${sxName(o)} hade nog hoppats på lite mer romantik.` : `${sxName(o)} tyckte det var schysst att dela. 🤝`; } },
  { n: 'Föreslå en andra dejt', w: s => 1 + T(s, 'romantisk'), fn: (s, x) => { const o = sxP(x.nid), sc = s.trip ? s.trip.sc || 0 : 0, ok = chance(.4 + sc / 80); sxDateScore(s, ok ? 14 : -8); if (ok && o) rel(s, o).dejt2 = 1; return ok ? `${sxName(o)}: "Gärna! Jag har redan en idé." 😊` : `${sxName(o)}: "Vi får se…"`; } }
);
