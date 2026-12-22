// ---- samtal 3: fler val, olika reaktioner och små scenarion med val -------------------------------------
// Bygger vidare på samtal.js och samtal2.js (sx*-funktionerna, SOCIAL, SX_INI och EVENTS).

const s3F = (r, v) => { r.f = clamp(r.f + v, -100, 100); };
const s3R = (r, v) => { r.r = clamp((r.r || 0) + v, 0, 100); };
const s3T = (s, ...ts) => ts.some(t => hasTrait(s, t));
const s3Sk = (s, k) => (s && s.skills && s.skills[k]) || 0;

Object.assign(MOODLETS, {
  sx_rord: { n: 'Blev rörd', v: 10, emo: 'glad', dur: 240 },
  sx_hicka: { n: 'Skrattade så jag fick hicka', v: 9, emo: 'glad', dur: 120 },
  sx_trygg: { n: 'Kände sig trygg', v: 10, emo: 'avslappnad', dur: 360 },
  sx_radd: { n: 'Rädd för monster', v: -10, emo: 'spand', dur: 240 },
  sx_vann: { n: 'Vann vadet!', v: 10, emo: 'strålande', dur: 240 },
  sx_forlorade: { n: 'Förlorade vadet', v: -6, emo: 'generad', dur: 180 },
  sx_fest: { n: 'Riktigt bra fest', v: 14, emo: 'strålande', dur: 480 },
  sx_festtrott: { n: 'För mycket folk', v: -6, emo: 'trott', dur: 240 },
  sx_hanad: { n: 'Blev hånad', v: -14, emo: 'ledsen', dur: 480 },
  sx_ignorerad: { n: 'Blev ignorerad', v: -8, emo: 'ledsen', dur: 240 },
  sx_smeknamn: { n: 'Fick ett gulligt smeknamn', v: 9, emo: 'flortig', dur: 480 },
  sx_dikt: { n: 'Fick en kärleksdikt', v: 14, emo: 'flortig', dur: 480 },
  sx_avund: { n: 'Lite avundsjuk', v: -6, emo: 'spand', dur: 240 },
  sx_drom: { n: 'Någon tror på min dröm', v: 12, emo: 'inspirerad', dur: 600 },
  sx_armbryt: { n: 'Vann armbrytningen', v: 8, emo: 'energisk', dur: 180 },
  sx_kram: { n: 'Fick en stor kram', v: 10, emo: 'glad', dur: 240 },
  sx_arlig: { n: 'Uppskattade ärligheten', v: 6, emo: 'glad', dur: 240 },
  sx_genant: { n: 'Det där var genant', v: -8, emo: 'generad', dur: 240 }
});

// ================= 1. fler val i samtalsmenyn =================
const SX3_NEW = [
  // Vänlig
  { id: 'kompl_stil', n: 'Ge en komplimang för stilen', e: '👗', g: 'Vänlig', f: 4, soc: 10, risk: .05, req: r => r.met,
    p: (a, b, r) => null, fx: (a, b, r, ok) => { if (ok && s3T(b, 'prydlig', 'kreativ')) s3F(r, 2); } },
  { id: 'minnas', n: 'Minnas något kul ihop', e: '📸', g: 'Vänlig', f: 6, soc: 14, vb: 'djup', req: r => r.f >= 30 && (r.hist || []).length >= 3,
    fx: (a, b, r, ok) => { if (ok) { sxMood(a, 'sx_rord'); sxMood(b, 'sx_rord'); } } },
  { id: 'framtid', n: 'Prata om framtidsdrömmar', e: '🌠', g: 'Vänlig', f: 5, soc: 12, vb: 'djup', req: r => r.f >= 20,
    fx: (a, b, r, ok) => { if (ok && b.asp && typeof ASPIRATIONS !== 'undefined' && ASPIRATIONS[b.asp]) sxToast(`${b.name} drömmer om: ${ASPIRATIONS[b.asp].n.toLowerCase()} ${ASPIRATIONS[b.asp].e}`, '🌠', a, b); } },
  { id: 'filosofera', n: 'Filosofera om livet', e: '🤔', g: 'Vänlig', f: 6, soc: 12, risk: .2, vb: 'djup', req: r => r.f >= 15,
    p: (a, b, r) => .6 + r.f / 300 + (s3T(b, 'bokmal', 'genialisk') ? .2 : 0) - (s3T(b, 'skamtare', 'aktiv') ? .1 : 0) + s3Sk(a, 'logik') * .015,
    fx: (a, b, r, ok) => { if (ok) { gainSkill(a, 'logik', 4); gainSkill(b, 'logik', 4); } } },
  { id: 'tacka', n: 'Tacka för senast', e: '💐', g: 'Vänlig', f: 4, soc: 8, risk: -.1, req: (r, a) => r.f >= 10 && !!r.lc && G.t - r.lc > 600 },
  // Rolig
  { id: 'ordvits', n: 'Dra en ordvits', e: '🥁', g: 'Rolig', f: 3, soc: 8, fun: 8, risk: .3, req: r => r.met,
    p: (a, b, r) => .45 + r.f / 300 + (s3T(b, 'skamtare') ? .25 : 0) + (s3T(a, 'skamtare') ? .1 : 0) + (b.stage === 'aldre' ? .1 : 0) },
  { id: 'grimas', n: 'Göra roliga grimaser', e: '🤪', g: 'Rolig', f: 4, soc: 8, fun: 12, risk: .2, mood: 'skrattade', req: r => r.met,
    p: (a, b, r) => (!isAdult(b) ? .9 : .5 + r.f / 300 + (s3T(b, 'skamtare', 'glad') ? .15 : 0)) },
  { id: 'harma_djur', n: 'Härma ett djur', e: '🐸', g: 'Rolig', f: 4, soc: 8, fun: 10, risk: .25, req: r => r.met },
  { id: 'armbryt', n: 'Utmana på armbrytning', e: '💪', g: 'Rolig', f: 4, soc: 10, fun: 12, risk: .1, req: (r, a, b) => r.f >= 10 && stageIdx(a) >= 1 && stageIdx(b) >= 1,
    fx: (a, b, r, ok) => {
      const pa = s3Sk(a, 'fitness') + (s3T(a, 'aktiv') ? 2 : 0) + Math.random() * 4, pb = s3Sk(b, 'fitness') + (s3T(b, 'aktiv') ? 2 : 0) + Math.random() * 4;
      const [w, l] = pa >= pb ? [a, b] : [b, a]; sxMood(w, 'sx_armbryt'); gainSkill(a, 'fitness', 3); sxBub(w, '💪');
      sxToast(pick([`${w.name} vann armbrytningen mot ${l.name}!`, `Efter en lång kamp vann ${w.name}.`, `${l.name} gav upp – ${w.name} är starkast!`]) + (ok ? '' : ` ${l.name} tyckte inte det var så kul att förlora.`), '💪', a, b);
      if (!ok && l === b) s3F(r, -2);
    } },
  // Stöd
  { id: 'uppmuntra_drom', n: 'Uppmuntra drömmen', e: '✨', g: 'Stöd', f: 6, soc: 12, follow: 'framtid', req: (r, a) => sxAfterOk(r, a, 'framtid', 60),
    fx: (a, b, r, ok) => { if (ok) { sxMood(b, 'sx_drom'); if (b.needs) needAdd(b, 'noje', 6); } } },
  { id: 'erbjud_hjalp', n: 'Erbjuda hjälp', e: '🤲', g: 'Stöd', f: 6, soc: 10, req: (r, a, b) => r.met && (sxEmo(b, 'spand', 'uttrakad', 'trott') || (b.needs && b.needs.energi < 30)),
    fx: (a, b, r, ok) => { if (!ok) { sxToast(`${b.name}: "Tack, men jag klarar mig själv."`, '🙅', a, b); return; } if (b.needs) needAdd(b, 'energi', 6); sxShorten(b, M => M.emo === 'spand', .3); sxMood(a, 'sx_hjalpsam'); } },
  { id: 'krama', n: 'Ge en stor kram', e: '🤗', g: 'Stöd', f: 6, soc: 14, risk: .1, req: r => r.f >= 35,
    p: (a, b, r) => .8 + r.f / 400 - (s3T(b, 'enstoring') && r.f < 60 ? .3 : 0) - (sxGrudge(r, b) ? .4 : 0),
    fx: (a, b, r, ok) => { if (ok) { sxMood(b, 'sx_kram'); if (b.needs) needAdd(b, 'komfort', 6); } else sxMood(b, 'sx_genant'); } },
  // Romantisk
  { id: 'kompl_ogon', n: 'Säga att hen har fina ögon', e: '👀', g: 'Romantisk', f: 2, r: 6, soc: 10, risk: .2, req: (r, a, b) => r.r >= 15 && sxRomOk(r, a, b) },
  { id: 'dikt', n: 'Läsa en kärleksdikt', e: '📜', g: 'Romantisk', f: 3, r: 12, soc: 12, risk: .3, req: (r, a, b) => r.r >= 35 && sxRomOk(r, a, b),
    p: (a, b, r) => .4 + r.r / 200 + s3Sk(a, 'kreativitet') * .04 + (s3T(b, 'romantisk') ? .2 : 0) - (s3T(b, 'skamtare') ? .1 : 0),
    fx: (a, b, r, ok) => { if (ok) { sxMood(b, 'sx_dikt'); gainSkill(a, 'kreativitet', 4); } else sxMood(a, 'sx_genant'); } },
  { id: 'smeknamn', n: 'Hitta på ett smeknamn', e: '🐻', g: 'Romantisk', f: 3, r: 6, soc: 10, risk: .2, req: (r, a, b) => (sxPartner(r) || r.r >= 45) && sxRomOk(r, a, b),
    fx: (a, b, r, ok) => {
      if (!ok) { sxToast(`${b.name}: "Kalla mig ALDRIG det igen."`, '😬', a, b); return; }
      const n = pick(['Gosegris', 'Sötnos', 'Hjärtat', 'Gullunge', 'Nalle', 'Pumpan', 'Stjärnan', 'Kanelbullen']); r.nick = r.nick || {}; r.nick[b.id] = n; sxMood(b, 'sx_smeknamn');
      sxToast(`${a.name} kallar nu ${b.name} för "${n}". ${b.name} fnissade.`, '🐻', a, b);
    } },
  { id: 'framtid_ihop', n: 'Prata om framtiden ihop', e: '🏡', g: 'Romantisk', f: 4, r: 8, soc: 14, vb: 'djup', req: (r, a, b) => sxPartner(r) && sxRomOk(r, a, b),
    p: (a, b, r) => .55 + r.r / 200 + (r.love ? .15 : 0) - (sxGrudge(r, b) ? .3 : 0),
    fx: (a, b, r, ok) => { if (ok) { sxMood(a, 'sx_mys'); sxMood(b, 'sx_mys'); } else sxToast(`${b.name} blev tyst. Framtiden kändes lite läskig att prata om.`, '😶', a, b); } },
  // Be om
  { id: 'be_kram', n: 'Be om en kram', e: '🫶', g: 'Be om', f: 4, soc: 12, req: r => r.f >= 25,
    fx: (a, b, r, ok) => { if (ok) { sxMood(a, 'sx_kram'); if (a.needs) needAdd(a, 'komfort', 8); } } },
  { id: 'be_tips', n: 'Be om tips', e: '📝', g: 'Be om', f: 3, soc: 8, req: r => r.f >= 10,
    fx: (a, b, r, ok) => { if (!ok) return; const k = sxBest(b); gainSkill(a, k, 6); sxToast(`${b.name} gav ${a.name} ett tips om ${(SKILLS.find(x => x[0] === k) || [0, k])[1].toLowerCase()}.`, '📝', a, b); } },
  // Familj
  { id: 'forr', n: 'Berätta om förr i tiden', e: '📻', g: 'Familj', f: 5, soc: 10, fun: 6, risk: .15, req: (r, a, b) => r.met && stageIdx(a) >= 4 && stageIdx(b) < stageIdx(a),
    p: (a, b, r) => .65 + r.f / 300 + (b.stage === 'barn' ? .15 : 0) - (b.stage === 'tonaring' ? .2 : 0),
    fx: (a, b, r, ok) => { if (ok) gainSkill(b, 'logik', 3); else sxToast(`${b.name}: "Ja ja, och då gick ni tio mil till skolan i snöstorm…"`, '🙄', a, b); } },
  { id: 'kurragomma', n: 'Leka kurragömma', e: '🙈', g: 'Familj', f: 6, soc: 12, fun: 18, mood: 'skrattade', req: (r, a, b) => r.f >= 10 && b.stage === 'barn',
    fx: (a, b, r, ok) => { if (ok && b.needs) needAdd(b, 'noje', 10); } },
  // Drama
  { id: 'vad_smatt', n: 'Slå vad om 50 kr', e: '🎲', g: 'Drama', f: 2, soc: 10, fun: 10, noAuto: 1, req: (r, a, b) => r.f >= 15 && isAdult(a) && isAdult(b) && a.role === 'hh' && G.money >= 50,
    p: () => .97,
    fx: (a, b, r, ok) => {
      if (chance(.5 + s3Sk(a, 'logik') * .02)) { earn(50); sxMood(a, 'sx_vann'); sxToast(pick([`${a.name} vann vadet och 50 kr!`, `${b.name} fick hosta upp 50 kr. ${a.name} hade rätt!`]), '🎲', a, b); }
      else { spend(50, false); sxMood(a, 'sx_forlorade'); sxToast(pick([`${a.name} förlorade vadet och 50 kr.`, `${b.name} hade rätt – ${a.name} fick betala 50 kr.`]), '🎲', a, b); }
    } },
  // Elak
  { id: 'hana', n: 'Håna hens intresse', e: '😏', g: 'Elak', f: -10, soc: 2, mean: 1, gr: 1.5, noAuto: 1,
    req: (r, a, b) => r.met && Object.keys(SX_TOP).some(k => sxKn(r, a)[k] > 0),
    fx: (a, b, r) => { const k = Object.keys(SX_TOP).find(k => sxKn(r, a)[k] > 0); sxMood(b, 'sx_hanad'); if (k) sxToast(`${a.name} hånade ${b.name}s kärlek till ${SX_TOP[k][0].toLowerCase()}. Det sved.`, '😏', a, b); } },
  { id: 'ignorera', n: 'Låtsas inte höra', e: '🙉', g: 'Elak', f: -4, soc: 0, mean: 1, gr: .3, noAuto: 1, req: r => r.met,
    fx: (a, b) => sxMood(b, 'sx_ignorerad') },
  // scenario: fråga hur det egentligen är (öppnar ett litet val)
  { id: 'livet', n: 'Fråga hur det är på riktigt', e: '💭', g: 'Stöd', f: 4, soc: 12, noAuto: 1, vb: 'djup', req: r => r.f >= 15,
    p: (a, b, r) => .8 + r.f / 300 - (sxGrudge(r, b) ? .4 : 0),
    fx: (a, b, r, ok) => {
      if (!ok) { sxToast(`${b.name}: "Det är bra… allt är bra." Hen ville inte prata.`, '🤐', a, b); return; }
      if (a.role !== 'hh') return;
      const ids = Object.keys(SX3_SC).filter(id => { try { return SX3_SC[id].can(a, b, r); } catch (e) { return false; } });
      if (!ids.length) { sxToast(`${b.name} berättade lite om sin vecka. Inget särskilt, men skönt att prata.`, '💬', a, b); return; }
      const id = pick(ids), I = SX3_SC[id];
      evFire('sx_ini_' + id, a, { nid: b.id, ...(I.mk ? I.mk(a, b) : {}), tvinga: 1 });   // spelaren frågade: alltid ett kort
      if (typeof evPump === 'function') setTimeout(() => { try { evPump(); } catch (e) { tyst(e); } }, 50);
    } }
];
SOCIAL.splice(Math.max(0, SOCIAL.findIndex(x => x.id === 'brak')), 0, ...SX3_NEW);

// ================= 2. olika reaktioner =================
// Efter varje samtal reagerar den andra på sitt eget sätt: efter personlighet, humör och hur det gick.
// w: vikt (0 = inte aktuell), t: text, e: bubbla, f: extra vänskap, m: humör för b, ma: humör för a, vb: stämning
const SX3_RX = [
  // det gick bra
  { ok: 1, g: ['Rolig'], w: (a, b) => s3T(b, 'skamtare') ? 3 : 1, e: '🤣', f: 2, m: 'sx_hicka', t: (a, b) => `${b.name} skrattade så mycket att ${sxHon(b)} fick hicka!` },
  { ok: 1, g: ['Rolig'], w: (a, b) => s3T(b, 'skamtare') ? 2.5 : .5, e: '😆', f: 1, t: (a, b) => `${b.name} svarade med ett ännu sämre skämt. Nu skrattar båda.` },
  { ok: 1, g: ['Rolig'], w: (a, b) => b.stage === 'aldre' ? 2 : .6, e: '😄', f: 1, t: (a, b) => `${b.name}: "Den har jag inte hört sen 70-talet!"` },
  { ok: 1, g: ['Stöd'], w: (a, b) => s3T(b, 'romantisk', 'glad') ? 2.5 : 1, e: '🥲', f: 3, m: 'sx_rord', t: (a, b) => `${b.name} blev rörd och fick tårar i ögonen.` },
  { ok: 1, g: ['Stöd', 'Vänlig'], w: (a, b) => s3T(b, 'social') ? 2.5 : .8, e: '🤗', f: 2, m: 'sx_kram', t: (a, b) => `${b.name} gav ${a.name} en spontan kram.` },
  { ok: 1, g: ['Stöd'], w: (a, b) => s3T(b, 'enstoring') ? 2.5 : .6, e: '🙂', f: 2, t: (a, b) => `${b.name} sa inte så mycket, men log tacksamt.` },
  { ok: 1, g: ['Ämnen'], w: (a, b) => s3T(b, 'bokmal', 'genialisk') ? 2.5 : 1, e: '🧐', f: 2, t: (a, b) => `${b.name} blev nyfiken och ställde massor av följdfrågor.` },
  { ok: 1, g: ['Ämnen', 'Vänlig'], w: (a, b) => s3T(b, 'kreativ') ? 2 : .7, e: '💡', f: 1, t: (a, b) => `${b.name} fick en idé mitt i samtalet och började skissa i luften.` },
  { ok: 1, g: ['Ämnen', 'Vänlig'], w: (a, b) => s3T(b, 'ambitios') ? 2 : .5, e: '📈', f: 1, t: (a, b) => `${b.name} tog genast upp telefonen och skrev ner det ${a.name} sa.` },
  { ok: 1, g: ['Romantisk'], w: (a, b) => s3T(b, 'romantisk') ? 2.5 : 1, e: '😊', r: 2, t: (a, b) => `${b.name} rodnade och fnissade.` },
  { ok: 1, g: ['Romantisk'], w: (a, b) => s3T(b, 'social', 'skamtare') ? 2 : .7, e: '😏', r: 2, vb: 'flortig', t: (a, b) => `${b.name} flörtade tillbaka direkt.` },
  { ok: 1, g: ['Romantisk'], w: (a, b) => s3T(b, 'enstoring', 'bokmal') ? 2 : .5, e: '😳', r: 1, t: (a, b) => `${b.name} blev alldeles tyst – men på ett bra sätt.` },
  { ok: 1, g: ['Vänlig', 'Familj'], w: (a, b) => b.stage === 'barn' ? 3 : 0, e: '🥰', f: 2, t: (a, b) => `${b.name} strålade och ville berätta allt om sin dag.` },
  { ok: 1, g: ['Vänlig', 'Familj', 'Rolig'], w: (a, b) => b.stage === 'tonaring' ? 1.5 : 0, e: '😌', f: 1, t: (a, b) => `${b.name} försökte se oberörd ut, men log lite i smyg.` },
  { ok: 1, g: ['Drama'], w: () => 1.5, e: '🫢', f: 1, t: (a, b) => `${b.name}: "Nej! Det trodde jag aldrig!"` },
  { ok: 1, g: ['Be om'], w: (a, b) => s3T(b, 'glad', 'social') ? 2 : 1, e: '😊', f: 1, t: (a, b) => `${b.name}: "Klart jag hjälper dig, det är ju det vänner är till för!"` },
  // det gick dåligt
  { ok: 0, g: ['Rolig'], w: (a, b) => s3T(b, 'prydlig', 'ambitios') ? 2 : 1, e: '🙄', f: -1, t: (a, b) => `${b.name} himlade med ögonen.` },
  { ok: 0, g: ['Rolig'], w: (a, b) => s3T(b, 'skamtare') ? 2 : .4, e: '😑', f: -1, t: (a, b) => `${b.name}: "Den var dålig. Jag kan bättre."` },
  { ok: 0, g: ['Rolig', 'Vänlig', 'Ämnen'], w: (a, b) => b.emo === 'trott' ? 3 : 0, e: '🥱', f: -1, t: (a, b) => `${b.name} gäspade stort mitt i alltihop.` },
  { ok: 0, g: ['Vänlig', 'Ämnen', 'Stöd'], w: (a, b) => s3T(b, 'enstoring') ? 2 : .6, e: '😶', f: -1, t: (a, b) => `${b.name} svarade bara "mm" och tittade bort.` },
  { ok: 0, g: ['Vänlig', 'Ämnen'], w: () => 1, e: '💬', f: -1, t: (a, b) => `${b.name} bytte snabbt ämne.` },
  { ok: 0, g: ['Vänlig', 'Rolig', 'Ämnen'], w: a => s3T(a, 'klantig') ? 2.5 : .4, e: '😠', f: -3, gr: .3, t: (a, b) => `${b.name} missförstod och blev stött.` },
  { ok: 0, g: ['Romantisk'], w: (a, b) => s3T(b, 'skamtare') ? 2 : .6, e: '😂', f: -1, ma: 'sx_genant', t: (a, b) => `${b.name} skrattade – åt ${a.name}, inte med.` },
  { ok: 0, g: ['Romantisk'], w: () => 1.2, e: '😬', r: -2, t: (a, b) => `${b.name} tog ett steg bakåt: "Öh… vi är väl bara vänner?"` },
  { ok: 0, g: ['Romantisk'], w: (a, b) => s3T(b, 'enstoring', 'bokmal') ? 2 : .5, e: '😳', ma: 'sx_genant', t: (a, b) => `${b.name} blev knallröd och visste inte var ${sxHon(b)} skulle titta.` },
  { ok: 0, g: ['Stöd'], w: (a, b) => b.emo === 'arg' ? 2.5 : .8, e: '😤', f: -2, t: (a, b) => `${b.name}: "Jag vill inte prata om det nu!"` },
  { ok: 0, g: ['Be om'], w: () => 1, e: '🤷', f: -1, t: (a, b) => `${b.name}: "Sorry, inte den här gången."` },
  { ok: 0, g: ['Familj', 'Vänlig'], w: (a, b) => b.stage === 'tonaring' ? 2 : 0, e: '🙄', f: -1, t: (a, b) => `${b.name}: "Pinsamt. Kan du sluta?"` },
  // elakheter
  { mean: 1, w: (a, b) => s3T(b, 'social', 'ambitios') ? 2 : .7, e: '🗯️', f: -2, ma: 'sx_sarad', t: (a, b) => `${b.name} svarade med en ännu elakare kommentar!` },
  { mean: 1, w: (a, b) => !isAdult(b) || b.emo === 'ledsen' ? 3 : .4, e: '😭', ma: 'daligt_samvete', t: (a, b) => `${b.name} började gråta. ${a.name} fick genast dåligt samvete.` },
  { mean: 1, w: (a, b) => s3T(b, 'enstoring', 'prydlig') ? 2 : .8, e: '🚶', f: -1, t: (a, b) => `${b.name} vände sig om och gick utan ett ord.` },
  { mean: 1, w: (a, b) => s3T(b, 'glad', 'skamtare') ? 2.5 : .3, e: '😅', f: 2, ungr: 1, t: (a, b) => `${b.name} skrattade bort det: "Har du sovit dåligt, eller?"` },
  { mean: 1, w: (a, b) => sxThirds(a, b).length ? 1 : 0, e: '📣', f: -1, rk: 1, t: (a, b) => `${b.name}: "Det här ska jag berätta för alla!"` }
];
function sx3PickRx(a, b, D, ok) {
  const pool = SX3_RX.filter(x => D.mean ? x.mean : !x.mean && x.ok === (ok ? 1 : 0) && (x.g || []).includes(D.g));
  const ws = pool.map(x => { try { return Math.max(0, x.w(a, b)); } catch (e) { return 0; } });
  let w = Math.random() * ws.reduce((s, v) => s + v, 0); if (w <= 0) return null;
  for (let i = 0; i < pool.length; i++) { w -= ws[i]; if (w <= 0) return pool[i]; }
  return null;
}
{
  const _af3 = sxAfter;
  sxAfter = function (a, b, D, r, ok, f0, city) {
    _af3.apply(this, arguments);
    try {
      if (!a || !b || D.id === 'livet' || D.id === 'halsa' || D.id === 'presentera') return;
      // inte varje gång: annars blir det tjatigt
      if (!chance(D.mean ? .8 : .55)) return;
      const X = sx3PickRx(a, b, D, ok); if (!X) return;
      if (X.f) s3F(r, X.f); if (X.r) s3R(r, X.r);
      if (X.m) sxMood(b, X.m); if (X.ma) sxMood(a, X.ma);
      if (X.vb) sxSetVibe(r, X.vb);
      if (X.gr) sxGiveGrudge(r, b, X.gr);
      if (X.ungr) { const g = sxGrudge(r, b); if (g) g.until = G.t + (g.until - G.t) * .5; }
      if (X.rk && typeof sxRkAdd === 'function') sxRkAdd(a, 'b', .5);
      sxBub(b, X.e);
      r.rx = { t: G.t, by: a.id, txt: X.t(a, b) };
      // visa texten ibland (alltid för starka reaktioner), högst en gång i kvarten per par
      const strong = Math.abs(X.f || 0) >= 2 || X.m || X.ma || X.gr;
      if ((strong || chance(.35)) && (!r._rxT || G.t - r._rxT > 15)) { r._rxT = G.t; sxToast(r.rx.txt, X.e, a, b); }
    } catch (e) { console.warn(e); }
  };
}

// ================= 3. scenarion: små situationer där man väljer hur man reagerar =================
// Samma form som SX_INI i samtal2.js: t, text, can(s, o, r), mk(s, o), opts [{ n, hint, w, ok, fn }]
const s3O = x => sxP(x.nid);
const s3Y = x => sxP(x.yid);
function s3Crush(s, o) { return sxThirds(o, s).find(y => y.id !== s.id && romOk(o, y) && !partnersOf(o).length && rel(o, y).r >= 10 && y.stage !== 'barn'); }
function s3Fight(s, o) { return sxThirds(o, s).find(y => y.id !== s.id && rel(o, y).f < 0 && rel(s, y).met); }
const SX3_DREAMS = [['öppna ett eget café', '☕'], ['resa jorden runt', '🌍'], ['bli musiker', '🎸'], ['skriva en bok', '📚'], ['springa ett maraton', '🏃'], ['starta ett eget företag', '💼'], ['bo på en båt', '⛵']];
const SX3_BETS = [['armbrytning', 'fitness'], ['vem som kan flest huvudstäder', 'logik'], ['vem som sjunger bäst', 'musik'], ['vem som lagar godast omelett', 'matlagning']];

const SX3_SC = {
  forelskad: {
    t: (s, x) => `💘 ${sxName(s3O(x))} är kär`,
    text: (s, x) => `${sxName(s3O(x))} viskar: "Lova att inte säga något… men jag tror jag är kär i ${sxName(s3Y(x))}. Vad ska jag göra?"`,
    can: (s, o, r) => r.f >= 25 && stageIdx(o) >= 2 && !!s3Crush(s, o),
    mk: (s, o) => ({ yid: s3Crush(s, o).id }),
    opts: [
      { n: '"Säg det till hen!"', hint: 'Mod kan löna sig – eller bli pinsamt', w: s => 2 + T(s, 'romantisk', 'social') * 2, fn: (s, x) => {
        const o = s3O(x), y = s3Y(x); s3F(rel(s, o), 4); if (!o || !y) return '';
        if (chance(.45 + rel(o, y).r / 150 + s3Sk(o, 'charm') * .03)) { s3R(rel(o, y), 15); s3F(rel(o, y), 6); sxMood(o, 'sx_dejt'); return pick([`${o.name} tog mod till sig – och ${y.name} kände likadant! 💕`, `Det gick vägen! ${o.name} och ${y.name} ska ses i helgen.`]); }
        s3R(rel(o, y), -5); sxMood(o, 'sx_obesvarad'); return pick([`${y.name} ville bara vara vänner. ${o.name} är lite ledsen, men glad att ${sxHon(o)} vågade.`, `Det blev pinsamt… ${y.name} visste inte vad ${sxHon(y)} skulle säga.`]);
      } },
      { n: '"Vänta lite och se"', hint: 'Säkert, men inget händer', w: s => 1.5 + T(s, 'enstoring', 'prydlig'), fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), 2); return `${sxName(o)} nickade. "Du har nog rätt, jag tar det lugnt."`; } },
      { n: 'Erbjud dig att fixa en träff', hint: 'Kräver charm', w: s => 1 + s3Sk(s, 'charm') * .4 + T(s, 'social'), fn: (s, x) => {
        const o = s3O(x), y = s3Y(x); if (!o || !y) return '';
        if (chance(.4 + s3Sk(s, 'charm') * .06)) { s3R(rel(o, y), 20); s3F(rel(s, o), 10); s3F(rel(s, y), 3); gainSkill(s, 'charm', 6); return `${s.name} ordnade en "slumpmässig" fika. ${o.name} och ${y.name} pratade i tre timmar! ☕💕`; }
        s3F(rel(s, o), -3); sxMood(s, 'sx_genant'); return `${s.name}s plan var lite för uppenbar. ${y.name} förstod direkt, och alla blev generade.`;
      } },
      { n: 'Skvallra vidare 🤭', hint: 'Roligt nu, men risk att det kommer ut', w: s => .5 + T(s, 'social') * 1.2, fn: (s, x) => {
        const o = s3O(x), r = rel(s, o); sxMood(s, 'sx_skvaller'); if (typeof sxRkAdd === 'function') sxRkAdd(s, 's', 1.5);
        if (chance(.55)) { s3F(r, -18); sxGiveGrudge(r, o, 3, 2); sxMood(o, 'sx_forradd'); return `Det dröjde inte länge förrän ${o.name} fick höra att ${s.name} hade skvallrat. ${sxHon(o)[0].toUpperCase() + sxHon(o).slice(1)} är rasande! 😡`; }
        return `Skvallret spred sig, men ingen vet att det kom från ${s.name}… än.`;
      } }
    ]
  },
  trasig: {
    t: (s, x) => `💔 ${sxName(s3O(x))} har en bekännelse`,
    text: (s, x) => `${sxName(s3O(x))} ser skyldig ut: "Du vet ${x.thing} jag lånade av dig? Den… gick sönder. Förlåt!"`,
    can: (s, o, r) => r.f >= 20 && isAdult(s) && stageIdx(o) >= 1,
    mk: () => ({ thing: pick(['paraplyet', 'boken', 'cykelpumpen', 'kaffekoppen', 'hörlurarna', 'spelet']) }),
    opts: [
      { n: 'Förlåta direkt', hint: 'Snällt', w: s => 2 + T(s, 'glad', 'social') * 2, fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, 6); sxMood(o, 'sx_forlat'); sxMood(s, 'gjorde_ratt'); return `${sxName(o)} såg så lättad ut. "Du är bäst!"`; } },
      { n: 'Be hen ersätta den', hint: '+150 kr, men lite stelt', w: s => 1 + T(s, 'ambitios', 'prydlig') * 2, fn: (s, x) => { const o = s3O(x), r = rel(s, o); earn(150); s3F(r, -3); return chance(.6) ? `${sxName(o)} swishade 150 kr direkt. "Självklart."` : `${sxName(o)} betalade, men muttrade något om att det ju bara var en sak.`; } },
      { n: 'Bli arg', hint: 'Risk för gräl', w: s => .5 + T(s, 'prydlig') * 1.5, fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, -10); sxGiveGrudge(r, o, 1); sxMood(s, 'brak'); return pick([`Det blev ett gräl. ${sxName(o)} gick hem med tårar i ögonen.`, `${sxName(o)}: "Det var ju en olycka!" Stämningen blev iskall.`]); } },
      { n: 'Skämta bort det', hint: 'Fungerar bäst för skämtare', w: s => 1 + T(s, 'skamtare') * 3, fn: (s, x) => {
        const o = s3O(x), r = rel(s, o);
        if (chance(T(s, 'skamtare') ? .85 : .5)) { s3F(r, 7); sxMood(o, 'skrattade'); return `"Den var ändå ful", sa ${s.name}. Båda skrattade så de grät. 😂`; }
        s3F(r, -2); return `Skämtet landade fel. ${sxName(o)} visste inte om ${s.name} var arg eller inte.`;
      } }
    ]
  },
  drom: {
    t: (s, x) => `🌠 ${sxName(s3O(x))} har en dröm`,
    text: (s, x) => `${sxName(s3O(x))} har stjärnor i ögonen: "Jag har tänkt på det länge… jag vill ${x.d}! ${x.e} Tycker du att jag är galen?"`,
    can: (s, o, r) => r.f >= 20 && isAdult(o),
    mk: () => { const [d, e] = pick(SX3_DREAMS); return { d, e }; },
    opts: [
      { n: 'Peppa: "Kör!"', w: s => 2 + T(s, 'glad', 'social') * 2, fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, 6); sxMood(o, 'sx_drom'); return `${sxName(o)} lyste upp. "Tack! Det betyder jättemycket att du tror på mig."`; } },
      { n: 'Vara realistisk', hint: 'Vissa uppskattar ärlighet', w: s => 1 + T(s, 'ambitios', 'prydlig') * 2, fn: (s, x) => {
        const o = s3O(x), r = rel(s, o);
        if (chance(s3T(o, 'ambitios', 'genialisk', 'prydlig') ? .75 : .35)) { s3F(r, 4); sxMood(o, 'sx_arlig'); return `${sxName(o)} nickade eftertänksamt. "Du har rätt, jag behöver en plan först."`; }
        s3F(r, -5); sxMood(o, 'sx_sarad'); return `${sxName(o)} blev tyst. "Okej… jag trodde du skulle bli glad för min skull."`;
      } },
      { n: 'Skratta åt det', hint: 'Elakt', w: s => .3 + T(s, 'skamtare') * .8, fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, -10); sxGiveGrudge(r, o, 1.5); sxMood(o, 'sx_hanad'); return `${sxName(o)} såg sårad ut och bytte ämne. Det där glömmer ${sxHon(o)} inte i första taget.`; } },
      { n: 'Erbjud dig att hjälpa till', hint: 'Kostar lite energi', w: s => 1 + T(s, 'social', 'ambitios', 'kreativ'), fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, 10); sxMood(o, 'sx_drom'); sxMood(s, 'sx_hjalpsam'); if (s.needs) needAdd(s, 'energi', -10); return `${s.name} och ${sxName(o)} satt uppe och planerade länge. Drömmen känns plötsligt möjlig! ${x.e}`; } }
    ]
  },
  brak_van: {
    t: (s, x) => `😤 ${sxName(s3O(x))} har bråkat`,
    text: (s, x) => `${sxName(s3O(x))} suckar: "Jag och ${sxName(s3Y(x))} har bråkat igen. Jag fattar inte hur ${sxHon(s3Y(x))} kan vara så dum!"`,
    can: (s, o, r) => r.f >= 20 && !!s3Fight(s, o),
    mk: (s, o) => ({ yid: s3Fight(s, o).id }),
    opts: [
      { n: `Ta hens parti`, w: s => 2 + T(s, 'social'), fn: (s, x) => { const o = s3O(x), y = s3Y(x); s3F(rel(s, o), 6); if (y) s3F(rel(s, y), -6); return `"Precis! Du har helt rätt", sa ${s.name}. ${sxName(o)} kände sig förstådd.`; } },
      { n: 'Försöka medla', hint: 'Kräver charm – kan göra ihop dem igen', w: s => 1 + s3Sk(s, 'charm') * .3 + T(s, 'glad'), fn: (s, x) => {
        const o = s3O(x), y = s3Y(x); if (!o || !y) return '';
        if (chance(.35 + s3Sk(s, 'charm') * .06)) { const ry = rel(o, y); s3F(ry, 18); sxClearGrudge(ry, o); sxClearGrudge(ry, y); s3F(rel(s, o), 5); s3F(rel(s, y), 5); gainSkill(s, 'charm', 6); return `${s.name} fick ${o.name} och ${y.name} att prata ut. Nu är de sams igen! 🕊️`; }
        s3F(rel(s, o), -3); return `${o.name} ville inte lyssna: "Du förstår inte. Det är inte så enkelt."`;
      } },
      { n: 'Hålla dig utanför', w: s => 1 + T(s, 'enstoring', 'lat') * 2, fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), -1); return `"Det där får ni lösa själva", sa ${s.name}. ${sxName(o)} ryckte på axlarna.`; } },
      { n: 'Säga att den andra har en poäng', hint: 'Ärligt, men riskabelt', w: s => .5 + T(s, 'prydlig') * 1.5, fn: (s, x) => {
        const o = s3O(x), y = s3Y(x);
        if (chance(.4)) { s3F(rel(s, o), 3); if (y) s3F(rel(o, y), 6); sxMood(o, 'sx_arlig'); return `${sxName(o)} tänkte efter. "Kanske… kanske var jag lite orättvis."`; }
        s3F(rel(s, o), -8); if (y) s3F(rel(s, y), 4); return `${sxName(o)} blev arg: "Så du står på ${sxName(y)}s sida nu?!"`;
      } }
    ]
  },
  stil: {
    t: (s, x) => `💇 ${sxName(s3O(x))} har ny stil`,
    text: (s, x) => `${sxName(s3O(x))} snurrar runt: "Har du sett? Jag har ${x.what}! Vad tycker du – ärligt?"`,
    can: (s, o, r) => r.f >= 10 && stageIdx(o) >= 2,
    mk: () => ({ what: pick(['klippt mig', 'färgat håret', 'köpt en ny jacka', 'börjat ha hatt', 'skaffat glasögon']) }),
    opts: [
      { n: '"Snyggt!"', hint: 'Säkert kort', w: s => 2 + T(s, 'glad', 'social'), fn: (s, x) => { const o = s3O(x), r = rel(s, o); if (chance(.8)) { s3F(r, 4); sxMood(o, 'sx_beromd'); return `${sxName(o)} sken upp. "Eller hur!"`; } s3F(r, -1); return `${sxName(o)} kisade misstänksamt. "Det säger du bara…"`; } },
      { n: 'Säga ärligt att det inte är hens grej', hint: 'Vissa tycker om ärlighet', w: s => 1 + T(s, 'prydlig', 'ambitios') * 1.5, fn: (s, x) => {
        const o = s3O(x), r = rel(s, o);
        if (chance(s3T(o, 'glad', 'ambitios', 'prydlig') ? .7 : .3)) { s3F(r, 4); sxMood(o, 'sx_arlig'); return `${sxName(o)} skrattade. "Tack för att du är ärlig. Jag tyckte samma sak."`; }
        s3F(r, -6); sxMood(o, 'sx_sarad'); return `${sxName(o)} blev tyst och gick och tittade sig i spegeln en lång stund.`;
      } },
      { n: 'Skämta: "Gick du igenom en tvättmaskin?"', hint: 'Bara för skämtare', w: s => .5 + T(s, 'skamtare') * 2.5, fn: (s, x) => {
        const o = s3O(x), r = rel(s, o);
        if (chance(s3T(o, 'skamtare') ? .85 : T(s, 'skamtare') ? .55 : .3)) { s3F(r, 5); sxMood(o, 'skrattade'); return `${sxName(o)} skrattade högt och knuffade till ${s.name}. 😂`; }
        s3F(r, -5); sxGiveGrudge(r, o, .5); return `${sxName(o)} tyckte inte det var roligt alls.`;
      } },
      { n: 'Ge ett stiltips', hint: 'Bättre med kreativitet', w: s => .8 + T(s, 'kreativ') * 2 + s3Sk(s, 'kreativitet') * .2, fn: (s, x) => {
        const o = s3O(x), r = rel(s, o);
        if (chance(.45 + s3Sk(s, 'kreativitet') * .06)) { s3F(r, 6); sxMood(o, 'inspirerad'); gainSkill(s, 'kreativitet', 4); return `${s.name}s tips var klockrent. ${sxName(o)} ser fantastisk ut nu! ✨`; }
        s3F(r, -2); return `${sxName(o)}: "Hm, jag gillar det nog som det är."`;
      } }
    ]
  },
  vad: {
    t: (s, x) => `🎲 ${sxName(s3O(x))} vill slå vad`,
    text: (s, x) => `${sxName(s3O(x))} flinar: "Jag slår vad om 100 kr att jag vinner över dig i ${x.what}. Vågar du?"`,
    can: (s, o, r) => r.f >= 15 && isAdult(s) && isAdult(o) && G.money >= 300,
    mk: () => { const [what, sk] = pick(SX3_BETS); return { what, sk }; },
    opts: [
      { n: 'Anta (100 kr)', hint: (s, x) => `Beror på ${(SKILLS.find(k => k[0] === x.sk) || [0, 'färdighet'])[1].toLowerCase()}`, w: s => 1.5 + T(s, 'social', 'aktiv'), fn: (s, x) => s3Bet(s, x, 100) },
      { n: 'Höj till 300 kr!', hint: 'Högt spel', w: s => .4 + T(s, 'ambitios') * 1.2, fn: (s, x) => s3Bet(s, x, 300) },
      { n: 'Avböj', w: s => 1 + T(s, 'prydlig', 'enstoring', 'lat'), fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), -1); return pick([`"Fegis!" skrattade ${sxName(o)}.`, `${sxName(o)} kacklade som en höna. ${s.name} låtsades inte höra.`]); } }
    ]
  },
  fest: {
    t: (s, x) => `🎉 ${sxName(s3O(x))} har fest`,
    text: (s, x) => `${sxName(s3O(x))}: "Jag har ${x.what} i kväll! Det blir musik och tilltugg. Kom du med?"`,
    can: (s, o, r) => r.f >= 25 && stageIdx(s) >= 2 && stageIdx(o) >= 2 && !sxIsHH(o) && hourOf() < 19,
    mk: () => ({ what: pick(['inflyttningsfest', 'grillfest', 'födelsedagsfest', 'karaokekväll', 'spelkväll']) }),
    opts: [
      { n: 'Ja, självklart!', hint: 'Kul, men tröttande', w: s => 2 + T(s, 'social') * 3 - T(s, 'enstoring') * 1.5, ok: s => s.state === 'here', fn: (s, x) => {
        const o = s3O(x), r = rel(s, o); s3F(r, 8); if (s.needs) { needAdd(s, 'socialt', 30); needAdd(s, 'noje', 25); needAdd(s, 'energi', -15); }
        if (s3T(s, 'enstoring') && chance(.5)) { sxMood(s, 'sx_festtrott'); return `${s.name} gick dit, men det var väldigt mycket folk. ${sxHon(s)[0].toUpperCase() + sxHon(s).slice(1)} smet hem tidigt.`; }
        sxMood(s, 'sx_fest'); return pick([`Festen var jättekul! ${s.name} dansade hela kvällen. 💃`, `${s.name} vann karaoketävlingen och fick tre nya vänner. 🎤`, `Det blev sent – och väldigt roligt. 🎉`]);
      } },
      { n: 'Kanske nästa gång', w: s => 1 + T(s, 'enstoring', 'lat') * 2, fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), -2); return `"Okej, synd!" sa ${sxName(o)}.`; } },
      { n: 'Bjud hit festen istället', hint: 'Gästerna kommer hem till er', w: s => .6 + T(s, 'social') * 1.2, fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), 4); if (o && typeof inviteNpc === 'function' && !sxIsHH(o)) inviteNpc(o, 40 + rnd(30)); return `${sxName(o)} tyckte det var en toppenidé och kommer över snart. 🎉`; } }
    ]
  },
  karleksrad: {
    t: (s, x) => `💬 ${sxName(s3O(x))} vill ha kärleksråd`,
    text: (s, x) => `${sxName(s3O(x))} ser bekymrad ut: "Jag och ${sxName(s3Y(x))} bråkar jämt nu för tiden. Vad tycker du att jag ska göra?"`,
    can: (s, o, r) => r.f >= 30 && partnersOf(o).some(id => id !== s.id && sxP(id)),
    mk: (s, o) => ({ yid: partnersOf(o).find(id => id !== s.id && sxP(id)) }),
    opts: [
      { n: '"Prata ut med varandra"', w: s => 2 + T(s, 'glad'), fn: (s, x) => { const o = s3O(x), y = s3Y(x); s3F(rel(s, o), 4); if (!o || !y) return ''; if (chance(.6)) { s3R(rel(o, y), 10); s3F(rel(o, y), 8); return `${o.name} och ${y.name} pratade ut. Det blev mycket bättre. 💞`; } return `${o.name} försökte, men ${y.name} ville inte prata just då.`; } },
      { n: '"Överraska med något fint"', hint: 'Bättre om du är romantisk', w: s => 1 + T(s, 'romantisk') * 3, fn: (s, x) => { const o = s3O(x), y = s3Y(x); s3F(rel(s, o), 4); if (!o || !y) return ''; if (chance(.45 + T(s, 'romantisk') * .3)) { s3R(rel(o, y), 14); return `${o.name} fixade frukost på sängen till ${y.name}. Romantiken är tillbaka! 🥐❤️`; } return `Överraskningen blev lite fel – ${y.name} är allergisk mot rosor. 🤧`; } },
      { n: '"Gör slut!"', hint: 'Dramatiskt', w: s => .3 + T(s, 'skamtare') * .5, fn: (s, x) => {
        const o = s3O(x), y = s3Y(x); if (!o || !y) return '';
        if (chance(.35)) { const ry = rel(o, y); ry.st = 'ex'; sxMood(o, 'brak'); sxMood(y, 'dumpad'); if (typeof logEv === 'function') logEv(`${o.name} gjorde slut med ${y.name} efter ett råd från ${s.name}.`); s3F(rel(s, y), -15); return `${o.name} gjorde faktiskt slut med ${y.name}. Det blev ett riktigt drama. 💔`; }
        s3F(rel(s, o), -6); return `${o.name} blev chockad: "Gör slut? Jag älskar ju ${sxHan(y)}!"`;
      } },
      { n: '"Det ordnar sig"', w: s => 1 + T(s, 'lat'), fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), 1); return `${sxName(o)} suckade. "Hoppas det."`; } }
    ]
  },
  nyheter: {
    t: (s, x) => `🎊 ${sxName(s3O(x))} har goda nyheter`,
    text: (s, x) => `${sxName(s3O(x))} kan knappt stå still: "Gissa vad! ${x.what}"`,
    can: (s, o, r) => r.f >= 15 && isAdult(o),
    mk: () => ({ what: pick(['Jag har fått ett nytt jobb!', 'Jag vann en tävling!', 'Jag ska bli moster!', 'Jag har sparat ihop till en resa!', 'Jag fick löneförhöjning!']) }),
    opts: [
      { n: 'Fira tillsammans', w: s => 2 + T(s, 'glad', 'social') * 2, fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), 8); sxMood(s, 'sx_fira'); sxMood(o, 'sx_fira'); return `${s.name} och ${sxName(o)} hoppade upp och ner av glädje! 🎉`; } },
      { n: '"Grattis…" (lite avundsjuk)', hint: 'Ärligt men surt', w: s => .5 + T(s, 'ambitios') * 2, fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), -3); sxMood(s, 'sx_avund'); return `${sxName(o)} märkte att ${s.name} inte var helt glad. Det blev lite stelt.`; } },
      { n: 'Ställa massor av frågor', w: s => 1 + T(s, 'bokmal', 'genialisk', 'social'), fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), 5); sxMood(o, 'sx_lyssnad'); return `${sxName(o)} berättade allt in i minsta detalj. ${sxHon(o)[0].toUpperCase() + sxHon(o).slice(1)} älskade att någon brydde sig.`; } }
    ]
  },
  ensam: {
    t: (s, x) => `🌧️ ${sxName(s3O(x))} känner sig ensam`,
    text: (s, x) => `${sxName(s3O(x))} tittar ner: "Jag har känt mig rätt ensam på sistone. Alla verkar ha så mycket för sig."`,
    can: (s, o, r) => r.f >= 20 && stageIdx(o) >= 2 && !sxIsHH(o),
    opts: [
      { n: 'Bjud hem på middag', hint: 'Hen kommer över', w: s => 2 + T(s, 'social', 'matalskare') * 2, fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), 10); if (o && typeof inviteNpc === 'function') inviteNpc(o, 60 + rnd(40)); sxMood(s, 'sx_hjalpsam'); return `${sxName(o)} blev så glad! ${sxHon(o)[0].toUpperCase() + sxHon(o).slice(1)} kommer över till middagen. 🍝`; } },
      { n: 'Föreslå en ny hobby', w: s => 1 + T(s, 'aktiv', 'kreativ', 'musikalisk'), fn: (s, x) => { const o = s3O(x); s3F(rel(s, o), 4); const h = pick(['en körgrupp', 'en löparklubb', 'en målarkurs', 'en bokcirkel', 'en klätterhall']); return `${sxName(o)} tänkte gå med i ${h}. "Bra idé, där kan jag träffa folk!"`; } },
      { n: 'Bara lyssna', w: s => 1.5 + T(s, 'glad', 'enstoring'), fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, 6); sxMood(o, 'sx_lyssnad'); sxSetVibe(r, 'djup'); return `${s.name} lyssnade länge. ${sxName(o)} sa att det kändes mycket bättre efteråt.`; } }
    ]
  },
  monster: {
    t: (s, x) => `👾 ${sxName(s3O(x))} är rädd`,
    text: (s, x) => `${sxName(s3O(x))} kommer smygande med nallen i famnen: "Det finns ett monster under min säng… jag hörde det!"`,
    can: (s, o, r) => o.stage === 'barn' && stageIdx(s) >= 2 && !!r.met,
    opts: [
      { n: 'Kolla under sängen tillsammans', w: s => 2 + T(s, 'glad') * 2, fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, 8); sxMood(o, 'sx_trygg'); return pick([`Under sängen fanns bara en gammal strumpa och ett dammtroll. ${sxName(o)} somnade lugnt. 🧦`, `${s.name} lyste med ficklampan: inga monster! Bara en borttappad legobit.`]); } },
      { n: 'Berätta en lugnande saga', hint: 'Bättre med kreativitet', w: s => 1 + T(s, 'kreativ', 'bokmal') * 2, fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, 6); gainSkill(s, 'kreativitet', 4); if (chance(.6 + s3Sk(s, 'kreativitet') * .05)) { sxMood(o, 'sx_trygg'); return `Sagan om det snälla monstret som var rädd för barn fick ${sxName(o)} att fnissa och somna. 📖`; } return `Sagan blev lite för spännande… ${sxName(o)} vill sova i ${s.name}s säng i natt.`; } },
      { n: '"Monster finns inte"', w: s => 1 + T(s, 'prydlig', 'genialisk', 'lat'), fn: (s, x) => { const o = s3O(x), r = rel(s, o); if (chance(.5)) { s3F(r, 2); return `${sxName(o)} nickade tveksamt och gick och la sig.`; } s3F(r, -3); sxMood(o, 'sx_radd'); return `${sxName(o)} trodde inte på det. Hen låg vaken med lampan tänd halva natten.`; } },
      { n: 'Skoja: "BU!"', hint: 'Riskabelt…', w: s => .3 + T(s, 'skamtare') * 1.5, fn: (s, x) => { const o = s3O(x), r = rel(s, o); if (chance(.4)) { s3F(r, 6); sxMood(o, 'skrattade'); return `${sxName(o)} skrek – och började sedan skratta så hen kiknade. 😂`; } s3F(r, -8); sxMood(o, 'sx_radd'); sxMood(s, 'daligt_samvete'); return `${sxName(o)} började gråta. Det tog en halvtimme att trösta. 😭`; } }
    ]
  },
  tonfest: {
    t: (s, x) => `🎧 ${sxName(s3O(x))} vill gå på fest`,
    text: (s, x) => `${sxName(s3O(x))}: "Alla från klassen ska till ${x.who} i kväll. Snälla, får jag gå? Jag lovar att vara försiktig!"`,
    can: (s, o, r) => o.stage === 'tonaring' && isAdult(s) && r.st === 'familj',
    mk: () => ({ who: pick(['Alva', 'Noah', 'Elsa', 'Liam', 'Maja', 'Hugo']) }),
    opts: [
      { n: 'Ja, men hemma kl 22', w: s => 2 + T(s, 'glad', 'social'), fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, 6); if (o && o.needs) { needAdd(o, 'socialt', 25); needAdd(o, 'noje', 20); } if (chance(.25)) { s3F(r, -4); return `${sxName(o)} kom hem 22.47 med en lång förklaring om en försenad buss. 🙄`; } return `${sxName(o)} kom hem prick kl 22, glad och nöjd. 🎉`; } },
      { n: 'Bara om läxan är klar', w: s => 1.5 + T(s, 'ambitios', 'prydlig') * 2, fn: (s, x) => { const o = s3O(x), r = rel(s, o); if (o && o.school) { o.school.perf = clamp(o.school.perf + 3, 0, 100); } s3F(r, 2); return `${sxName(o)} gjorde läxan på rekordtid – och hann till festen ändå. 📚🎉`; } },
      { n: 'Nej', hint: 'Tonåringar kan bli sura', w: s => .8 + T(s, 'prydlig', 'enstoring'), fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, -8); sxGiveGrudge(r, o, .5); sxMood(o, 'sx_sarad'); return `${sxName(o)} smällde igen dörren. "Det är SÅ orättvist!" 🚪`; } },
      { n: 'Följ med som förälder', hint: 'Pinsamt…', w: s => .3 + T(s, 'skamtare', 'social') * .8, fn: (s, x) => { const o = s3O(x), r = rel(s, o); s3F(r, -5); sxMood(o, 'sx_genant'); if (s.needs) needAdd(s, 'noje', 10); return `${s.name} dansade på festen. ${sxName(o)} vill aldrig visa sig i skolan igen. 😱`; } }
    ]
  }
};
function s3Bet(s, x, amt) {
  const o = s3O(x), r = rel(s, o); if (G.money < amt) return `${s.name} hade inte råd med insatsen.`;
  const ps = s3Sk(s, x.sk) + Math.random() * 5, po = s3Sk(o, x.sk) + Math.random() * 5; s3F(r, 3);
  if (ps >= po) { earn(amt); sxMood(s, 'sx_vann'); return pick([`${s.name} vann ${x.what}! ${sxName(o)} fick betala ${amt} kr. 🏆`, `Det var jämnt, men ${s.name} vann och fick ${amt} kr.`]); }
  spend(amt, false); sxMood(s, 'sx_forlorade'); return pick([`${sxName(o)} vann ${x.what}. ${s.name} fick betala ${amt} kr. 😩`, `${s.name} förlorade ${amt} kr. ${sxName(o)} kommer att tjata om det i veckor.`]);
}
// in i SX_INI så att andra kan ta initiativ, och som händelsekort
for (const [k, I] of Object.entries(SX3_SC)) {
  if (k !== 'monster' && k !== 'tonfest') SX_INI[k] = I;
  EVENTS['sx_ini_' + k] = { t: I.t, text: I.text, w: 0, who: () => false, opts: I.opts };
}
// barn och tonåringar i familjen kommer själva med sina frågor ibland
function sx3Family() {
  const h = hourOf(), S = sxPend(); S.fam = S.fam || {};
  const kids = hh().filter(s => s.state === 'here' && present(s) && !asleep(s) && (s.stage === 'barn' || s.stage === 'tonaring'));
  for (const o of kids) {
    const id = o.stage === 'barn' ? 'monster' : 'tonfest';
    if (id === 'monster' && (h < 19 || h > 22)) continue;
    if (id === 'tonfest' && (h < 15 || h > 19)) continue;
    if (S.fam[id] && G.t - S.fam[id] < 3 * 1440) continue;
    if (!chance(.12)) continue;
    const s = pick(hh().filter(a => a !== o && a.state === 'here' && present(a) && !asleep(a) && isAdult(a))); if (!s) continue;
    const r = rel(s, o); if (!SX3_SC[id].can(s, o, r)) continue;
    S.fam[id] = G.t; evFire('sx_ini_' + id, s, { nid: o.id, ...(SX3_SC[id].mk ? SX3_SC[id].mk(s, o) : {}) }); return;
  }
}
{
  const _mt3 = minuteTick;
  minuteTick = function () {
    _mt3.apply(this, arguments);
    try { if (G && Math.floor(G.t) % 60 === 15) sx3Family(); } catch (e) { console.warn(e); }
  };
}
