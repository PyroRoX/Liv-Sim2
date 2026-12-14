// ---- djupa samtal: kategorier, chans, ämnen, stämning, uppföljningar och drama ----------------------
// Bygger vidare på SOCIAL/doSocial. All data om relationen sparas i G.rels (r.kn, r.vb, r.gr, r.lst …).

// ---- ämnen och intressen ------------------------------------------------------------------------------
const SX_TOP = {
  sport: ['Sport', '⚽'], musik: ['Musik', '🎵'], mat: ['Mat', '🍝'], bocker: ['Böcker', '📚'], spel: ['Spel', '🎮'],
  natur: ['Natur', '🌲'], mode: ['Mode', '👗'], teknik: ['Teknik', '💻'], djur: ['Djur', '🐶'], resor: ['Resor', '✈️'],
  konst: ['Konst', '🎨'], film: ['Film', '🎬'], vetenskap: ['Vetenskap', '🔭']
};
const SX_TRT = {
  aktiv: ['sport', 'natur'], bokmal: ['bocker', 'vetenskap'], kreativ: ['konst', 'mode'], musikalisk: ['musik'], matalskare: ['mat'],
  genialisk: ['vetenskap', 'teknik'], social: ['resor', 'film'], lat: ['film', 'spel'], romantisk: ['film', 'konst'],
  enstoring: ['bocker', 'spel'], prydlig: ['mode'], skamtare: ['film'], glad: ['djur'], ambitios: ['teknik']
};
function sxH(s, i) { let h = (2166136261 ^ (i * 7919)) >>> 0; for (const c of String(s.id) + '#lik') h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 2654435761); return ((h >>> 0) % 1000) / 1000; }
// vad en person tycker om varje ämne: 1 gillar, -1 ogillar, 0 neutral (bestäms av id och egenskaper)
function sxLikes(s) {
  const o = {}; let i = 0;
  for (const k in SX_TOP) {
    let v = sxH(s, ++i);
    for (const t of s.traits || []) if ((SX_TRT[t] || []).includes(k)) v += .45;
    if ((s.stage === 'barn' || s.stage === 'tonaring') && (k === 'djur' || k === 'spel')) v += .2;
    o[k] = v > .76 ? 1 : v < .17 ? -1 : 0;
  }
  return o;
}
// det a vet om b:s intressen
function sxKn(r, a) { r.kn = r.kn || {}; return r.kn[a.id] || (r.kn[a.id] = {}); }
function sxLearn(a, b, k) { const r = rel(a, b); sxKn(r, a)[k] = sxLikes(b)[k]; }

// ---- stämning i samtalet ------------------------------------------------------------------------------
const SX_VB = { lugn: ['Lugn', '🙂'], rolig: ['Uppsluppen', '😄'], flortig: ['Flörtig', '😘'], djup: ['Förtrolig', '🫶'], spand: ['Spänd', '😬'], kylig: ['Kylig', '🥶'] };
const SX_VBG = { Vänlig: 'lugn', Ämnen: 'rolig', Rolig: 'rolig', Stöd: 'djup', Romantisk: 'flortig', 'Be om': 'lugn', Familj: 'lugn', Drama: 'djup', Elak: 'spand' };
const SX_VBP = {
  Rolig: { rolig: .12, flortig: .04, djup: -.05, spand: -.15, kylig: -.12 },
  Romantisk: { flortig: .15, rolig: .05, djup: .05, spand: -.2, kylig: -.3 },
  Stöd: { djup: .12, spand: .05, kylig: -.08 },
  Vänlig: { rolig: .05, djup: .05, spand: -.08, kylig: -.12 },
  Ämnen: { rolig: .06, djup: .04, spand: -.08, kylig: -.12 },
  'Be om': { djup: .06, rolig: .03, spand: -.1, kylig: -.15 },
  Familj: { rolig: .05, spand: -.08, kylig: -.1 },
  Drama: { djup: .08, rolig: .05, kylig: -.15 }
};
function sxVibe(r) { return r.vb && r.vb.t > G.t ? r.vb.k : 'lugn'; }
function sxSetVibe(r, k) { if (k) r.vb = { k, t: G.t + 90 }; }

// ---- groll: den som blivit illa behandlad är sur tills någon ber om ursäkt ---------------------------
function sxGrudge(r, holder) { const g = r.gr && r.gr[holder.id]; return g && g.until > G.t ? g : null; }
function sxGiveGrudge(r, holder, days, v = 1) {
  r.gr = r.gr || {}; const g = r.gr[holder.id];
  r.gr[holder.id] = { v: Math.min(5, (g && g.until > G.t ? g.v : 0) + v), until: Math.max(g && g.until > G.t ? g.until : 0, G.t + days * 1440) };
}
function sxClearGrudge(r, holder) { if (r.gr) delete r.gr[holder.id]; }

// ---- små hjälpare ---------------------------------------------------------------------------------------
const sxP = id => (typeof simById === 'function' && simById(id)) || (typeof npcById === 'function' && npcById(id)) || null;
const sxHH = (...xs) => xs.some(x => x && x.role === 'hh');
function sxMood(x, k) { if (x && x.moodlets && x.role !== 'walker') addMood(x, k); }
function sxBub(x, e) { if (x && x.state === 'here' && x.x != null && typeof bubble === 'function') bubble(x, e, 2.5, 'say'); }
function sxToast(msg, e, ...xs) { if (sxHH(...xs)) toast(msg, e, xs.find(x => x && x.role === 'hh')); }
function sxAfterOk(r, a, id, mins = 40) { return r.lst && r.lst.id === id && r.lst.by === a.id && G.t - r.lst.t < mins; }
function sxTalkedTo(r, a) { return r.lst && r.lst.by === a.id && G.t - r.lst.t < 40; }
const sxHan = s => s && s.g === 'f' ? 'henne' : s && s.g === 'm' ? 'honom' : 'hen';
const sxHon = s => s && s.g === 'f' ? 'hon' : s && s.g === 'm' ? 'han' : 'hen';
function sxBest(s) { let best = 'charm', v = -1; for (const [k] of SKILLS) if ((s.skills && s.skills[k] || 0) > v) { v = s.skills[k] || 0; best = k; } return best; }
function sxShorten(x, pred, f) { if (!x || !x.moodlets) return 0; let n = 0; for (const m of x.moodlets) { const M = MOODLETS[m.k]; if (M && pred(M, m.k)) { m.until = G.t + (m.until - G.t) * f; n++; } } return n; }
// personer som a känner (utom b), för skvaller
function sxThirds(a, b) {
  const out = [];
  for (const k in G.rels) {
    const ids = k.split('|'); if (!ids.includes(String(a.id))) continue;
    const r = G.rels[k]; if (!r.met) continue;
    const oid = +ids.find(x => x !== String(a.id)); if (oid === b.id) continue;
    const x = sxP(oid); if (!x || x.stage === 'bebis' || x.role === 'service') continue;
    out.push({ x, f: r.f });
  }
  out.sort((p, q) => Math.abs(q.f) - Math.abs(p.f));
  return out.slice(0, 10).map(o => o.x);
}
function sxPend() { G.sx = G.sx || { pend: [] }; return G.sx; }

Object.assign(MOODLETS, {
  sx_amne: { n: 'Gemensamt intresse', v: 10, emo: 'glad', dur: 240 },
  sx_trost: { n: 'Blev tröstad', v: 12, emo: 'glad', dur: 240 },
  sx_lugn: { n: 'Lugnade ner sig', v: 6, emo: 'avslappnad', dur: 180 },
  sx_pepp: { n: 'Peppad!', v: 10, emo: 'energisk', dur: 240 },
  sx_fira: { n: 'Firade tillsammans', v: 12, emo: 'strålande', dur: 240 },
  sx_lyssnad: { n: 'Någon lyssnade på riktigt', v: 9, emo: 'glad', dur: 240 },
  sx_dejt: { n: 'En härlig dejt', v: 18, emo: 'flortig', dur: 600 },
  sx_alskad: { n: '"Jag älskar dig"', v: 24, emo: 'strålande', dur: 1440 },
  sx_obesvarad: { n: 'Obesvarad kärlek', v: -20, emo: 'ledsen', dur: 720 },
  sx_svartsjuk: { n: 'Svartsjuk', v: -18, emo: 'arg', dur: 600 },
  sx_forradd: { n: 'Någon skvallrade om mig', v: -14, emo: 'arg', dur: 600 },
  sx_sarad: { n: 'Sårad', v: -12, emo: 'ledsen', dur: 300 },
  sx_skvaller: { n: 'Saftigt skvaller', v: 7, emo: 'glad', dur: 180 },
  sx_bastis: { n: 'Ny bästis!', v: 18, emo: 'strålande', dur: 1440 },
  sx_ursakt: { n: 'Fick en ursäkt', v: 6, emo: 'glad', dur: 180 },
  sx_forlat: { n: 'Blev förlåten', v: 9, emo: 'glad', dur: 240 },
  sx_rad: { n: 'Fick ett bra råd', v: 6, emo: 'inspirerad', dur: 240 },
  sx_beromd: { n: 'Fick beröm', v: 10, emo: 'glad', dur: 300 },
  sx_hemlis: { n: 'Delade en hemlighet', v: 8, emo: 'glad', dur: 300 },
  sx_hemlis_ute: { n: 'Min hemlighet kom ut!', v: -22, emo: 'generad', dur: 720 },
  sx_bus: { n: 'Lyckat spratt', v: 10, emo: 'glad', dur: 180 },
  sx_lurad: { n: 'Blev lurad', v: -6, emo: 'generad', dur: 120 },
  sx_skuld: { n: 'Är skyldig pengar', v: -5, emo: 'spand', dur: 1440 },
  sx_mys: { n: 'Myste tillsammans', v: 12, emo: 'avslappnad', dur: 300 },
  sx_tyst: { n: 'Pinsam tystnad', v: -5, emo: 'obekvam', dur: 120 }
});

// ---- nya sociala handlingar -----------------------------------------------------------------------------
const sxRomOk = (r, a, b) => romOk(a, b) && r.st !== 'familj';
const sxPartner = r => ['partner', 'forlovad', 'gift'].includes(r.st);
const sxEmo = (b, ...e) => e.includes(b.emo);
const SX_NEW = [
  // Vänlig
  { id: 'vader', n: 'Prata om vädret', e: '🌦️', g: 'Vänlig', f: 2, soc: 8, risk: -.08, req: () => true },
  { id: 'fraga_dag', n: 'Fråga hur dagen varit', e: '🙂', g: 'Vänlig', f: 3, soc: 12, req: r => r.met,
    fx: (a, b, r, ok) => { if (ok && sxEmo(b, 'ledsen', 'spand', 'arg', 'uttrakad')) sxToast(`${b.name} har haft en jobbig dag. Kanske behöver ${sxHon(b)} stöd?`, '🫂', a, b); } },
  { id: 'fraga_jobb', n: 'Fråga om jobbet', e: '💼', g: 'Vänlig', f: 3, soc: 10, req: (r, a, b) => r.met && !!b.job },
  { id: 'karriarrad', n: 'Ge karriärråd', e: '📈', g: 'Vänlig', f: 5, soc: 10, follow: 'fraga_jobb', req: (r, a, b) => sxAfterOk(r, a, 'fraga_jobb') && !!b.job,
    fx: (a, b, r, ok) => { if (ok && b.job) { b.job.perf = clamp((b.job.perf || 0) + 4, 0, 100); sxToast(`${b.name} tog till sig ${a.name}s råd om jobbet.`, '📈', a, b); } } },
  { id: 'klaga_jobb', n: 'Klaga på jobbet tillsammans', e: '😮‍💨', g: 'Vänlig', f: 6, soc: 14, follow: 'fraga_jobb', vb: 'djup', req: (r, a, b) => sxAfterOk(r, a, 'fraga_jobb') },
  { id: 'fraga_skola', n: 'Fråga om skolan', e: '🎒', g: 'Vänlig', f: 3, soc: 10, req: (r, a, b) => r.met && !!b.school },
  { id: 'skola_tips', n: 'Ge pluggtips', e: '💡', g: 'Vänlig', f: 4, soc: 8, follow: 'fraga_skola', req: (r, a, b) => sxAfterOk(r, a, 'fraga_skola') && !!b.school,
    fx: (a, b, r, ok) => { if (ok && b.school) b.school.perf = clamp(b.school.perf + 3, 0, 100); } },
  { id: 'hemlighet', n: 'Berätta en hemlighet', e: '🤫', g: 'Vänlig', f: 10, soc: 16, risk: .1, vb: 'djup', req: r => r.f >= 40,
    fx: (a, b, r, ok) => { if (!ok) return; r.sec = r.sec || {}; r.sec[b.id] = 1; sxMood(a, 'sx_hemlis'); sxMood(b, 'sx_hemlis'); } },
  { id: 'bastis', n: 'Fråga om att bli bästisar', e: '💛', g: 'Vänlig', f: 8, soc: 16, risk: .1, noAuto: 1, req: r => r.f >= 70 && !r.bff,
    fx: (a, b, r, ok) => { if (!ok) return; r.bff = 1; sxMood(a, 'sx_bastis'); sxMood(b, 'sx_bastis'); sxToast(`${a.name} och ${b.name} är nu bästisar!`, '💛', a, b); if (typeof memory === 'function' && sxHH(a, b)) memory([a, b].filter(x => x.role), '💛', `${a.name} och ${b.name} blev bästisar.`, { k: 'vanner' }); } },
  { id: 'ursakt', n: 'Be om ursäkt', e: '🙏', g: 'Vänlig', f: 6, soc: 10, nohalf: 1, req: (r, a, b) => !!sxGrudge(r, b),
    p: (a, b, r) => { const g = sxGrudge(r, b); return .4 + (a.skills.charm || 0) * .03 + r.f / 250 - (g ? g.v : 0) * .08 + (hasTrait(b, 'glad') ? .15 : 0) + (sxVibe(r) === 'djup' ? .1 : 0); },
    fx: (a, b, r, ok) => { if (ok) { sxClearGrudge(r, b); sxMood(a, 'sx_forlat'); sxMood(b, 'sx_ursakt'); sxToast(`${b.name} förlät ${a.name}.`, '🙏', a, b); } else sxToast(`${b.name} är inte redo att förlåta ${a.name} än.`, '😒', a, b); } },
  // Ämnen (lagt till nedan för varje ämne)
  { id: 'fraga_intr', n: 'Fråga vad hen gillar', e: '❓', g: 'Ämnen', f: 3, soc: 10, risk: -.05, req: r => r.met,
    fx: (a, b, r, ok) => {
      if (!ok) return; const kn = sxKn(r, a), L = sxLikes(b);
      const ks = Object.keys(SX_TOP).filter(k => kn[k] === undefined); if (!ks.length) { sxToast(`${a.name} vet redan det mesta om vad ${b.name} gillar.`, '💡', a, b); return; }
      ks.sort((p, q) => Math.abs(L[q]) - Math.abs(L[p]) || Math.random() - .5);
      const got = ks.slice(0, 2); for (const k of got) kn[k] = L[k];
      sxToast(`${b.name} berättade: ${got.map(k => (L[k] > 0 ? 'gillar ' : L[k] < 0 ? 'ogillar ' : 'bryr sig inte om ') + SX_TOP[k][0].toLowerCase()).join(', ')}.`, '💡', a, b);
    } },
  // Rolig
  { id: 'historia', n: 'Berätta en rolig historia', e: '😂', g: 'Rolig', f: 5, soc: 12, fun: 12, risk: .2, mood: 'skrattade', req: r => r.met },
  { id: 'en_till', n: 'Dra en till!', e: '🤣', g: 'Rolig', f: 4, soc: 10, fun: 10, risk: .1, follow: 'historia',
    req: (r, a) => (sxAfterOk(r, a, 'historia', 25) || sxAfterOk(r, a, 'skamta', 25)) && r.lst.ok, mood: 'skrattade' },
  { id: 'harma', n: 'Härma någon', e: '🐒', g: 'Rolig', f: 4, soc: 10, fun: 10, risk: .3, req: r => r.met },
  { id: 'gata', n: 'Berätta en gåta', e: '🧩', g: 'Rolig', f: 4, soc: 10, fun: 8, risk: .15, req: r => r.met,
    p: (a, b, r) => null, fx: (a, b, r, ok) => { if (ok) gainSkill(b, 'logik', 4); } },
  { id: 'spratt', n: 'Spela ett spratt', e: '🃏', g: 'Rolig', f: 6, soc: 10, fun: 14, risk: .4, req: r => r.f >= 15,
    fx: (a, b, r, ok) => { if (ok) { sxMood(a, 'sx_bus'); } else { sxMood(b, 'sx_lurad'); sxGiveGrudge(r, b, .5); sxToast(`${b.name} tyckte inte att sprattet var kul.`, '😠', a, b); } } },
  // Stöd
  { id: 'trosta', n: 'Trösta', e: '🫂', g: 'Stöd', f: 8, soc: 16, req: (r, a, b) => r.met && (sxEmo(b, 'ledsen', 'spand', 'generad') || (b.mood || 0) < -10),
    p: (a, b, r) => .78 + r.f / 300 + (hasTrait(a, 'glad') ? .08 : 0) - (sxGrudge(r, b) ? .3 : 0),
    fx: (a, b, r, ok) => { if (!ok) return; sxShorten(b, M => M.v < 0, .5); sxMood(b, 'sx_trost'); sxBub(b, '🥲'); } },
  { id: 'lugna', n: 'Lugna ner', e: '😌', g: 'Stöd', f: 6, soc: 10, risk: .25, req: (r, a, b) => r.met && sxEmo(b, 'arg', 'spand'),
    fx: (a, b, r, ok) => { if (ok) { sxShorten(b, M => M.emo === 'arg' || M.emo === 'spand', .3); sxMood(b, 'sx_lugn'); } else { sxSetVibe(r, 'spand'); sxToast(`${b.name} ville inte bli lugnad – ${sxHon(b)} blev ännu argare.`, '😤', a, b); } } },
  { id: 'peppa', n: 'Peppa', e: '💪', g: 'Stöd', f: 4, soc: 10, req: r => r.met,
    p: (a, b, r) => .82 + r.f / 300 + (sxEmo(b, 'spand', 'uttrakad') ? .08 : 0) - (b.emo === 'arg' ? .2 : 0),
    fx: (a, b, r, ok) => { if (ok) sxMood(b, 'sx_pepp'); } },
  { id: 'fira', n: 'Fira med', e: '🎉', g: 'Stöd', f: 6, soc: 12, fun: 10, vb: 'rolig', req: (r, a, b) => r.met && sxEmo(b, 'glad', 'strålande', 'inspirerad', 'energisk'),
    fx: (a, b, r, ok) => { if (ok) { sxMood(a, 'sx_fira'); sxMood(b, 'sx_fira'); } } },
  { id: 'lyssna', n: 'Lyssna ordentligt', e: '👂', g: 'Stöd', f: 6, soc: 16, req: r => r.f >= 10,
    p: (a, b, r) => .85 + r.f / 400 + (sxAfterOk(r, a, 'fraga_dag') ? .1 : 0),
    fx: (a, b, r, ok) => { if (ok) { sxMood(b, 'sx_lyssnad'); if (sxAfterOk(r, a, 'fraga_dag', 60)) r.f = clamp(r.f + 3, -100, 100); } } },
  // Romantisk
  { id: 'blinka', n: 'Blinka flörtigt', e: '😉', g: 'Romantisk', f: 1, r: 5, soc: 8, risk: .3, req: (r, a, b) => r.f >= 5 && sxRomOk(r, a, b) },
  { id: 'hand', n: 'Hålla handen', e: '🤝', g: 'Romantisk', f: 3, r: 6, soc: 12, risk: .15, req: (r, a, b) => r.r >= 25 && sxRomOk(r, a, b) },
  { id: 'dejt', n: 'Föreslå en dejt', e: '🌹', g: 'Romantisk', f: 6, r: 14, soc: 18, fun: 10, risk: .2, noAuto: 1, req: (r, a, b) => r.r >= 30 && sxRomOk(r, a, b) && r.dejtD !== dayOf(),
    fx: (a, b, r, ok) => {
      if (!ok) return; r.dejtD = dayOf(); r.dejter = (r.dejter || 0) + 1; sxMood(a, 'sx_dejt'); sxMood(b, 'sx_dejt');
      if (r.dejter === 1) { sxToast(`${a.name} och ${b.name} är på sin första dejt!`, '🌹', a, b); if (typeof memory === 'function' && sxHH(a, b)) memory([a, b].filter(x => x.role), '🌹', `${a.name} och ${b.name} gick på sin första dejt.`, { k: 'karlek' }); }
    } },
  { id: 'godnatt', n: 'Godnattkyss', e: '😚', g: 'Romantisk', f: 3, r: 10, soc: 10, risk: .1, follow: 'dejt', req: (r, a, b) => sxAfterOk(r, a, 'dejt', 60) && sxRomOk(r, a, b), mood: 'kyss' },
  { id: 'slowdans', n: 'Dansa långsamt', e: '💃', g: 'Romantisk', f: 4, r: 8, soc: 14, fun: 10, risk: .15, req: (r, a, b) => r.r >= 40 && sxRomOk(r, a, b) },
  { id: 'mysa', n: 'Mysa', e: '🥰', g: 'Romantisk', f: 4, r: 6, soc: 14, req: (r, a, b) => sxPartner(r) && sxRomOk(r, a, b),
    fx: (a, b, r, ok) => { if (ok) { sxMood(a, 'sx_mys'); sxMood(b, 'sx_mys'); if (a.needs) needAdd(a, 'komfort', 8); } } },
  { id: 'alskar', n: 'Säga "Jag älskar dig"', e: '❤️', g: 'Romantisk', f: 6, r: 10, soc: 16, risk: .1, req: (r, a, b) => r.r >= 60 && sxPartner(r),
    p: (a, b, r) => r.love ? .95 : .35 + r.r / 140 + (hasTrait(b, 'romantisk') ? .1 : 0) + (sxVibe(r) === 'flortig' || sxVibe(r) === 'djup' ? .1 : 0),
    fx: (a, b, r, ok) => {
      if (ok) { sxMood(a, 'sx_alskad'); sxMood(b, 'sx_alskad'); if (!r.love) { r.love = 1; sxToast(`${b.name} sa "Jag älskar dig också!" till ${a.name}.`, '❤️', a, b); if (typeof memory === 'function' && sxHH(a, b)) memory([a, b].filter(x => x.role), '❤️', `${a.name} och ${b.name} sa "Jag älskar dig" för första gången.`, { k: 'karlek' }); } }
      else { sxMood(a, 'sx_obesvarad'); sxToast(`${b.name} blev tyst… ${sxHon(b)} är inte där än.`, '😶', a, b); }
    } },
  // Be om
  { id: 'rad', n: 'Be om råd', e: '🧭', g: 'Be om', f: 4, soc: 10, req: r => r.f >= 20,
    fx: (a, b, r, ok) => { if (!ok) return; const k = sxBest(b); gainSkill(a, k, 12); sxMood(a, 'sx_rad'); sxToast(`${b.name} gav ${a.name} ett bra råd om ${(SKILLS.find(x => x[0] === k) || [0, k])[1].toLowerCase()}.`, '🧭', a, b); } },
  { id: 'lana', n: 'Låna 200 kr', e: '💸', g: 'Be om', f: 0, soc: 6, risk: .2, noAuto: 1, req: (r, a, b) => r.f >= 45 && a.role === 'hh' && b.role !== 'hh' && isAdult(a) && isAdult(b) && !r.debt,
    p: (a, b, r) => .35 + r.f / 160 + (hasTrait(b, 'glad') ? .1 : 0) + (r.bff ? .15 : 0) - (r.paid === -1 ? .3 : 0),
    fx: (a, b, r, ok) => { if (!ok) { sxToast(`${b.name} ville inte låna ut pengar.`, '💸', a, b); return; } r.debt = { who: a.id, amt: 200, t: G.t }; earn(200); sxMood(a, 'sx_skuld'); sxToast(`${b.name} lånade ut 200 kr. Glöm inte att betala tillbaka inom fem dagar!`, '💸', a, b); } },
  { id: 'betala', n: 'Betala tillbaka', e: '💰', g: 'Be om', f: 6, soc: 6, noAuto: 1, nohalf: 1, req: (r, a) => !!r.debt && r.debt.who === a.id && G.money >= r.debt.amt,
    p: () => .98,
    fx: (a, b, r, ok) => { if (!ok || !r.debt) return; spend(r.debt.amt, false); const late = G.t - r.debt.t > 5 * 1440; r.debt = null; r.paid = late ? 0 : 1; if (a.moodlets) a.moodlets = a.moodlets.filter(m => m.k !== 'sx_skuld'); if (late) sxClearGrudge(r, b); sxToast(`${a.name} betalade tillbaka till ${b.name}.`, '💰', a, b); } },
  { id: 'laxa_be', n: 'Be om hjälp med läxan', e: '📖', g: 'Be om', f: 4, soc: 10, req: (r, a, b) => r.met && !!a.school && stageIdx(b) > stageIdx(a),
    fx: (a, b, r, ok) => { if (ok && a.school) { a.school.perf = clamp(a.school.perf + 4, 0, 100); gainSkill(a, 'logik', 8); } } },
  // Familj
  { id: 'beromma', n: 'Berömma', e: '⭐', g: 'Familj', f: 5, soc: 10, req: (r, a, b) => r.met && stageIdx(a) > stageIdx(b),
    fx: (a, b, r, ok) => { if (ok) sxMood(b, 'sx_beromd'); } },
  { id: 'laxhjalp', n: 'Hjälpa med läxan', e: '✏️', g: 'Familj', f: 6, soc: 10, req: (r, a, b) => r.met && !!b.school && stageIdx(a) > stageIdx(b),
    fx: (a, b, r, ok) => { if (ok && b.school) { b.school.perf = clamp(b.school.perf + 5, 0, 100); gainSkill(b, 'logik', 8); } } },
  { id: 'kittla', n: 'Kittla', e: '🤭', g: 'Familj', f: 6, soc: 12, fun: 14, risk: .15, mood: 'skrattade', req: (r, a, b) => r.f >= 20 && !isAdult(b) },
  // Drama
  { id: 'skvallra', n: 'Skvallra om någon', e: '🗣️', g: 'Drama', f: 5, soc: 14, fun: 8, risk: .15, vb: 'rolig', arg: 1, req: (r, a, b) => r.met && sxThirds(a, b).length > 0,
    p: (a, b, r) => { const X = sxP(a._sxArg); if (!X) return null; const rx = rel(b, X); return .75 + r.f / 300 + (rx.f < 0 ? .15 : 0) - (rx.f >= 50 || rx.st ? .4 : 0) + (hasTrait(b, 'social') ? .08 : 0); },
    fx: (a, b, r, ok) => {
      let X = sxP(a._sxArg); a._sxArg = null; if (!X || X === b) X = pick(sxThirds(a, b)); if (!X) return;
      const rx = rel(b, X), S = sxPend();
      if (ok) { rx.f = clamp(rx.f - 5, -100, 100); sxMood(a, 'sx_skvaller'); sxMood(b, 'sx_skvaller'); if (chance(.4)) S.pend.push({ k: 'skv', at: G.t + 120 + rnd(1200), x: X.id, a: a.id, b: b.id }); }
      else { rx.f = clamp(rx.f + 2, -100, 100); sxToast(`${b.name} tog ${X.name}s parti!`, '🛡️', a, b); if (chance(.7)) S.pend.push({ k: 'skv', at: G.t + 60 + rnd(600), x: X.id, a: a.id, b: b.id }); }
    } },
  { id: 'konfrontera', n: 'Konfrontera', e: '😠', g: 'Drama', f: 4, soc: 8, nohalf: 1, req: (r, a, b) => !!sxGrudge(r, a),
    p: (a, b, r) => .45 + r.f / 200 + ((b.skills && b.skills.charm) || 0) * .02 + (hasTrait(b, 'glad') ? .1 : 0) - (hasTrait(b, 'slarvig') ? .05 : 0),
    fx: (a, b, r, ok) => {
      if (ok) { sxClearGrudge(r, a); sxSetVibe(r, 'djup'); sxMood(a, 'sx_ursakt'); sxToast(`${b.name} bad ${a.name} om ursäkt. Nu är det utrett.`, '🙏', a, b); }
      else { r.f = clamp(r.f - 6, -100, 100); sxSetVibe(r, 'spand'); sxMood(a, 'brak'); sxMood(b, 'brak'); sxToast(`${b.name} blev sur och det blev ett gräl.`, '😤', a, b); }
    } },
  // Elak
  { id: 'snasa', n: 'Snäsa av', e: '🙄', g: 'Elak', f: -6, soc: 2, mean: 1, gr: .5, noAuto: 1, req: r => r.met },
  { id: 'retas', n: 'Reta', e: '😝', g: 'Elak', f: -8, soc: 4, fun: 4, mean: 1, gr: 1, noAuto: 1, req: r => r.met },
  { id: 'fornarma', n: 'Förolämpa', e: '🤬', g: 'Elak', f: -14, soc: 4, mean: 1, gr: 3, noAuto: 1, req: r => r.met },
  { id: 'skrika', n: 'Skrika på', e: '📢', g: 'Elak', f: -20, soc: 4, mean: 1, gr: 3, noAuto: 1, mood: 'brak', req: r => r.met && (r.f <= 10 || sxVibe(r) === 'spand') }
];
for (const k in SX_TOP) SX_NEW.push({ id: 'amne_' + k, n: 'Prata om ' + SX_TOP[k][0].toLowerCase(), e: SX_TOP[k][1], g: 'Ämnen', f: 4, soc: 14, topic: k, req: r => r.met });
// lägg in före "Bråka" så att ordningen blir naturlig
SOCIAL.splice(Math.max(0, SOCIAL.findIndex(x => x.id === 'brak')), 0, ...SX_NEW);
// flytta och märk några befintliga
for (const D of SOCIAL) {
  if (D.id === 'saga') D.g = 'Familj';
  if (D.id === 'brak') { D.gr = 2; D.noAuto = 1; }
  if (D.id === 'slut') D.gr = 4;
  if (D.id === 'djupt') D.vb = 'djup';
  if (D.id === 'flytta' || D.id === 'hejda') D.home = 1;
}

// ---- chans att lyckas -----------------------------------------------------------------------------------
// disp = true: räkna bara med det a vet om b (för ikonen i menyn)
function sxChance(a, b, D, r, disp) {
  if (D.mean) return 1;
  if (D.p) { const v = D.p(a, b, r); if (v != null) return clamp(v, .05, .98); }
  const ch = (a.skills && a.skills.charm) || 0, g = D.g;
  let p = .74 - (D.risk || 0) + ch * .025 + ((a.mood || 0) + (b.mood || 0)) / 800 + r.f / 250;
  if (g === 'Romantisk') {
    p += (r.r || 0) / 200 - .05 + (hasTrait(a, 'romantisk') ? .12 : 0) + (hasTrait(b, 'romantisk') ? .05 : 0);
    if (b.emo === 'arg' || b.emo === 'ledsen') p -= .25;
    if (partnersOf(b).some(x => x !== a.id)) p -= .35;
    if (b.emo === 'flortig') p += .1;
  }
  if (D.id === 'skamta' && hasTrait(a, 'skamtare')) p += .25;
  if (g === 'Rolig') { if (hasTrait(a, 'skamtare')) p += .1; if (hasTrait(b, 'skamtare')) p += .06; if (b.emo === 'arg') p -= .2; if (b.emo === 'uttrakad') p += .08; }
  if (D.id === 'gata') p += ((a.skills && a.skills.logik) || 0) * .02;
  if (hasTrait(a, 'klantig')) p -= .08;
  if (hasTrait(b, 'enstoring') && r.f < 30) p -= .1;
  if (hasTrait(b, 'social')) p += .05;
  if (b.emo === 'trott') p -= .08;
  if (b.emo === 'arg' && g !== 'Stöd' && g !== 'Romantisk') p -= .1;
  if (D.id === 'ihop' || D.id === 'fria') p += (r.r || 0) / 250;
  if (D.topic) {
    const kn = sxKn(r, a)[D.topic], L = disp ? (kn === undefined ? 0 : kn) : sxLikes(b)[D.topic];
    p += L > 0 ? .15 : L < 0 ? -.4 : 0;
    if (L > 0 && sxLikes(a)[D.topic] > 0) p += .05;
  }
  p += (SX_VBP[g] || {})[sxVibe(r)] || 0;
  if (sxGrudge(r, b)) p -= .25;
  if (r.f <= -40) p -= .15;
  return clamp(p, .05, .95);
}
const SX = { last: null };
socialSuccess = function (a, b, D, r) {
  const ok = D.mean ? true : Math.random() < sxChance(a, b, D, r);
  SX.last = { id: D.id, a: a.id, ok };
  return ok;
};
function sxIcon(p, D) {
  if (D && D.mean) return '⚠️ Elakt';
  return p >= .75 ? '😊 Troligt' : p >= .45 ? '😐 Osäkert' : '😬 Riskabelt';
}

// ---- efter varje samtal -----------------------------------------------------------------------------------
function sxAfter(a, b, D, r, ok, f0, city) {
  // groll: vänliga handlingar ger bara halva effekten tills man bett om ursäkt
  if (ok && !D.mean && !D.nohalf && sxGrudge(r, b) && r.f > f0) r.f = f0 + (r.f - f0) * .5;
  sxSetVibe(r, ok ? (D.vb || SX_VBG[D.g] || 'lugn') : (D.g === 'Romantisk' ? 'kylig' : D.mean ? 'spand' : (chance(.5) ? 'spand' : sxVibe(r))));
  // ämnen: man lär sig vad den andra tycker
  if (D.topic) {
    const k = D.topic, L = sxLikes(b)[k], known = sxKn(r, a)[k];
    sxLearn(a, b, k);
    if (L < 0) { sxSetVibe(r, 'kylig'); sxMood(a, 'sx_tyst'); if (known === undefined) sxToast(`${b.name} verkar inte gilla ${SX_TOP[k][0].toLowerCase()} alls.`, '👎', a, b); }
    else if (L > 0 && ok) {
      r.shared = r.shared || {};
      if (sxLikes(a)[k] > 0) {
        sxLearn(b, a, k);
        if (!r.shared[k]) { r.shared[k] = 1; r.f = clamp(r.f + 5, -100, 100); sxMood(a, 'sx_amne'); sxMood(b, 'sx_amne'); sxToast(`${a.name} och ${b.name} älskar båda ${SX_TOP[k][0].toLowerCase()}!`, SX_TOP[k][1], a, b); }
        else r.f = clamp(r.f + 2, -100, 100);
      } else if (known === undefined) sxToast(`${b.name} lyste upp – ${sxHon(b)} gillar ${SX_TOP[k][0].toLowerCase()}!`, '👍', a, b);
    }
  }
  // elakheter ger groll och sårar
  if (D.mean) {
    sxGiveGrudge(r, b, D.gr || 1);
    if (!D.mood) sxMood(b, 'sx_sarad');
    if (sxPartner(r) && r.f < -10 && D.id !== 'slut' && chance(.35)) {
      r.st = 'ex'; sxMood(a, 'dumpad'); sxMood(b, 'brak');
      sxToast(`${b.name} fick nog och gjorde slut med ${a.name}!`, '💔', a, b); if (typeof logEv === 'function') logEv(`${b.name} gjorde slut med ${a.name}.`);
    }
  }
  if (D.fx) try { D.fx(a, b, r, ok, city); } catch (e) { console.warn(e); }
  // svartsjuka
  if (ok && D.g === 'Romantisk' && !['slut', 'gifta', 'fria'].includes(D.id) && !city) sxJealous(a, b);
  if (ok && D.g === 'Romantisk' && ['flort', 'kyss', 'romkram', 'dejt', 'slowdans', 'blinka'].includes(D.id)) sxRumor(a, b);
  r.lst = { id: D.id, t: G.t, by: a.id, ok };
}
// en partner som ser på blir svartsjuk
function sxJealous(a, b) {
  for (const [x, y] of [[a, b], [b, a]]) for (const pid of partnersOf(x)) {
    if (pid === y.id) continue; const P = simById(pid);
    if (!P || P.state !== 'here' || !present(P) || asleep(P) || (P.lv | 0) !== (x.lv | 0) || Math.hypot(P.x - x.x, P.y - x.y) > 9) continue;
    if (P._sxJ && P._sxJ > G.t - 30) continue; P._sxJ = G.t;
    sxJealHit(P, x, y, false);
  }
}
function sxJealHit(P, x, y, heard) {
  const rp = rel(P, x); rp.r = clamp((rp.r || 0) - (heard ? 10 : 14), 0, 100); rp.f = clamp(rp.f - 10, -100, 100); sxGiveGrudge(rp, P, 2, 2);
  const ry = rel(P, y); ry.f = clamp(ry.f - 12, -100, 100); sxGiveGrudge(ry, P, 2);
  sxMood(P, 'sx_svartsjuk'); sxBub(P, '😡');
  if (sxHH(P, x, y)) toast(heard ? `${P.name} fick höra att ${x.name} flörtat med ${y.name} – och blev svartsjuk!` : `${P.name} såg ${x.name} och ${y.name} – och blev svartsjuk!`, '😡', [P, x].find(s => s.role === 'hh'));
  if (rp.r < 30 && chance(.5)) {
    rp.st = 'ex'; sxMood(x, 'dumpad'); sxMood(P, 'brak');
    if (sxHH(P, x)) toast(`${P.name} gjorde slut med ${x.name}!`, '💔');
    if (typeof logEv === 'function') logEv(`${P.name} gjorde slut med ${x.name} efter en svartsjukescen.`);
    if (typeof memory === 'function' && sxHH(P, x)) memory([P, x].filter(s => s.role), '💔', `${P.name} gjorde slut med ${x.name} efter en svartsjukescen.`, { k: 'karlek', quiet: true });
  }
}
// rykten: en partner som inte var där kan få höra om flörten senare
function sxRumor(a, b) {
  for (const [x, y] of [[a, b], [b, a]]) for (const pid of partnersOf(x)) {
    if (pid === y.id || !chance(.2)) continue;
    const P = sxP(pid); if (!P || (P.state === 'here' && present(P) && Math.hypot(P.x - x.x, P.y - x.y) <= 9)) continue;
    sxPend().pend.push({ k: 'rykte', at: G.t + 300 + rnd(1500), p: pid, x: x.id, y: y.id });
  }
}

// koppla in i doSocial (utanpå garderob.js:s krok)
{
  const _ds = doSocial;
  doSocial = function (a, b, D) {
    const r = rel(a, b), f0 = r.f;
    SX.last = null;
    _ds.apply(this, arguments);
    const ok = SX.last && SX.last.id === D.id && SX.last.a === a.id ? SX.last.ok : r.f >= f0;
    sxAfter(a, b, D, r, ok, f0, false);
  };
}
// "Bästis" som etikett
{
  const _rl = relLabel;
  relLabel = function (r) { const l = _rl(r); return r && r.bff && r.f >= 50 && (l === 'Bästa vän' || l === 'Vän') ? 'Bästis 💛' : l; };
}

// ---- menyn: kategorier i två steg -------------------------------------------------------------------------
const SX_CATS = [['Vänlig', '😊'], ['Ämnen', '💡'], ['Rolig', '😂'], ['Stöd', '🫂'], ['Romantisk', '💕'], ['Be om', '🙋'], ['Familj', '👨‍👧'], ['Drama', '🗣️'], ['Elak', '😈']];
function sxAvail(s, t, r, city) {
  return SOCIAL.filter(D => { try { return D.req(r, s, t) && !(city && (D.set || D.home || D.id === 'saga' || D.id === 'leka')); } catch (e) { return false; } });
}
function sxItem(s, t, r, D, go) {
  const p = sxChance(s, t, D, r, true);
  let sub = sxIcon(p, D);
  if (D.topic) { const k = sxKn(r, s)[D.topic]; sub = (k === 1 ? '👍 gillar' : k === -1 ? '👎 ogillar' : k === 0 ? '😐 neutral' : '❓ okänt') + ' · ' + sub; }
  if (D.follow) sub = '↪ ' + sub;
  return { n: D.n, e: D.e, sub, tip: `${D.n}: ${sxIcon(p, D)}`, fn: () => go(D) };
}
// förslag: det som passar just nu
function sxSuggest(s, t, r, av) {
  const sc = D => {
    let v = sxChance(s, t, D, r, true) * 10 + Math.random();
    if (D.follow) v += 30;
    if (D.id === 'ursakt') v += 50;
    if (D.id === 'betala') v += 40;
    if (D.id === 'halsa') v += 60;
    if (['trosta', 'lugna'].includes(D.id)) v += 35;
    if (D.id === 'fira') v += 15;
    if (D.id === 'konfrontera') v += 20;
    if (D.topic) { const k = sxKn(r, s)[D.topic]; v += k === 1 ? 14 : k === -1 ? -40 : k === 0 ? -6 : -2; }
    if (['ihop', 'fria', 'gifta', 'bastis', 'alskar'].includes(D.id)) v += 18;
    if (D.mean || D.g === 'Drama' || D.id === 'slut' || D.id === 'lana' || D.home) v -= 60;
    if (D.g === 'Romantisk' && !sxPartner(r) && r.r < 20) v -= 10;
    if (sxTalkedTo(r, s) && r.lst.id === D.id) v -= 12;
    return v;
  };
  return av.map(D => [sc(D), D]).sort((x, y) => y[0] - x[0]).slice(0, 3).map(x => x[1]);
}
function sxStatus(s, t, r) {
  const v = SX_VB[sxVibe(r)], bits = [`Stämning: ${v[1]} ${v[0]}`];
  if (sxGrudge(r, t)) bits.push('😠 Sur på dig');
  if (sxGrudge(r, s)) bits.push(`😤 Du är sur`);
  if (r.debt) bits.push(r.debt.who === s.id ? '💸 Du är skyldig' : '💸 Är skyldig dig');
  if (t.emo && t.emo !== 'neutral' && t.role !== 'walker') bits.push((EMO_IC[t.emo] || '') + ' ' + t.emo.replace('uttrakad', 'uttråkad').replace('spand', 'spänd').replace('obekvam', 'obekväm').replace('flortig', 'flörtig'));
  return bits.join(' · ');
}
const EMO_IC = { glad: '😊', 'strålande': '🤩', ledsen: '😢', arg: '😠', spand: '😬', trott: '😴', uttrakad: '😑', generad: '😳', obekvam: '😣', flortig: '😘', inspirerad: '✨', energisk: '⚡', fokuserad: '🧐', avslappnad: '😌' };
// visa menyn för en person. go(D) utför handlingen, ex = extra rader överst
function sxMenu(s, t, sx, sy, o = {}) {
  const r = rel(s, t), av = sxAvail(s, t, r, o.city), title = o.title || `${t.name} ${t.sur || ''} · ${relLabel(r)}`;
  const go = D => {
    if (D.direct) return D.direct(s, t, o);
    if (D.arg) return sxPickThird(s, t, sx, sy, X => { s._sxArg = X.id; o.go(D); }, () => sxMenu(s, t, sx, sy, o));
    o.go(D);
  };
  const items = [{ sep: sxStatus(s, t, r) }].concat(o.top || []);
  const sug = sxSuggest(s, t, r, av);
  if (sug.length) { items.push({ sep: 'Förslag' }); for (const D of sug) items.push(sxItem(s, t, r, D, go)); }
  items.push({ sep: 'Välj samtal' });
  for (const [g, e] of SX_CATS) {
    const ds = av.filter(D => D.g === g); if (!ds.length) continue;
    const nf = ds.filter(D => D.follow).length;
    items.push({ n: g, e, sub: `${ds.length} val${nf ? ' · ↪ ' + nf + ' ny' : ''} ›`, fn: () => { if (o.lock) o.lock(); sxCat(s, t, sx, sy, g, o, go); } });
  }
  showMenu(sx, sy, title, items);
}
function sxCat(s, t, sx, sy, g, o, go) {
  const r = rel(s, t); let ds = sxAvail(s, t, r, o.city).filter(D => D.g === g);
  if (g === 'Ämnen') { const kn = sxKn(r, s), w = D => D.topic ? ({ 1: 0, undefined: 1, 0: 2, '-1': 3 })[kn[D.topic]] : -1; ds = ds.slice().sort((x, y) => w(x) - w(y)); }
  const items = [{ n: 'Tillbaka', e: '‹', fn: () => { if (o.lock) o.lock(); sxMenu(s, t, sx, sy, o); } }, { sep: `${(SX_CATS.find(c => c[0] === g) || [])[1] || ''} ${g}` }];
  for (const D of ds) items.push(sxItem(s, t, r, D, go));
  showMenu(sx, sy, `${t.name} · ${relLabel(r)}`, items);
}
function sxPickThird(s, t, sx, sy, cb, back) {
  const xs = sxThirds(s, t);
  const items = [{ n: 'Tillbaka', e: '‹', fn: back }, { sep: 'Vem ska ni prata om?' }];
  for (const X of xs) { const rx = rel(s, X); items.push({ n: X.name + (X.sur ? ' ' + X.sur : ''), e: rx.f < 0 ? '😒' : '🙂', sub: relLabel(rx), fn: () => cb(X) }); }
  showMenu(sx, sy, `Skvallra med ${t.name}`, items);
}
// hemma: ersätt den gamla platta listan
{
  const _sm = simMenu;
  simMenu = function (t, sx, sy) {
    const s = selSim();
    if (!s || !t || t === s || t.stage === 'bebis' || t.role === 'service' || (t.role === 'guest' && t.door === 'ringing') || s.state === 'away' || s.stage === 'bebis') return _sm.apply(this, arguments);
    const lock = () => { if (t.role === 'walker') t.lockUntil = G.t + 25; };
    lock();
    const top = t.role === 'hh' ? [{ n: `Styr ${t.name}`, e: '🎮', fn: () => selectSim(t.id) }] : [];
    sxMenu(s, t, sx, sy, { top, lock, go: D => { lock(); queue(s, A.social(t, D.id)); } });
  };
}

// ---- i stan --------------------------------------------------------------------------------------------
function sxCityDef(D) {
  const k = 'x_' + D.id;
  if (!CSOC[k]) Object.defineProperty(CSOC, k, { value: { n: D.n, e: D.e, dur: D.g === 'Romantisk' && D.id === 'dejt' ? 40 : 12, f: [0, 0], soc: D.soc, x: D.id }, enumerable: false, configurable: true });
  return 'soc:' + k;
}
function sxCity(s, id, n) {
  const D = SOCIAL.find(x => x.id === id); if (!D || !n) return;
  const r = rel(s, n); r.met = 1; if (typeof metNpc === 'function') metNpc(s, n);
  const f0 = r.f, ok = D.mean || Math.random() < sxChance(s, n, D, r);
  const mul = (hasTrait(s, 'social') ? 1.2 : 1) * (hasTrait(s, 'enstoring') ? .8 : 1);
  if (ok) {
    r.f = clamp(r.f + D.f * mul, -100, 100);
    if (D.r && isAdult(s) === isAdult(n) && !famRel(s, n)) r.r = clamp((r.r || 0) + D.r * (hasTrait(s, 'romantisk') ? 1.3 : 1), 0, 100);
    needAdd(s, 'socialt', D.soc || 0); if (D.fun) needAdd(s, 'noje', D.fun);
    if (D.mood) sxMood(s, D.mean ? 'brak' : D.mood);
    gainSkill(s, D.skill || 'charm', D.skill ? 15 : 4);
    vlog(s, D.mean ? `${D.e} ${s.name} → ${n.name}: ${D.n}. ${n.name} blev sur. 😠` : `${D.e} ${s.name} → ${n.name}: ${D.n}. ${pick(['😄', '🙂', '😊'])}`);
  } else {
    r.f = clamp(r.f - 4, -100, 100); if (D.r) r.r = clamp((r.r || 0) - 6, 0, 100);
    needAdd(s, 'socialt', (D.soc || 0) * .3);
    if (D.g === 'Romantisk') sxMood(s, 'nobben');
    vlog(s, `${D.e} ${s.name} → ${n.name}: ${D.n}. ${n.name} verkade inte uppskatta det. 😕`);
  }
  sxAfter(s, n, D, r, ok, f0, true);
  emit(s, 'social', { id: D.id, t: n.id });
}
{
  const _sd = socialDone;
  socialDone = function (s, id, n) {
    if (id && id.startsWith('x_')) { const D = CSOC[id]; return sxCity(s, D ? D.x : id.slice(2), n); }
    return _sd.apply(this, arguments);
  };
  personMenu = function (s, n, btn) {
    if (!n) return; const V = s.trip, r = rel(s, n), pk = placeKey(V.p), rc = btn.getBoundingClientRect();
    const top = Object.entries(CSOC).filter(([id, D]) => (!D.at || D.at.includes(pk)) && (!D.adult || (isAdult(s) && isAdult(n))) && (!D.req || D.req(r)) && !(id === 'flirta' && (famRel(s, n) || stageIdx(s) < 3 || stageIdx(n) < 3)))
      .map(([id, D]) => ({ n: D.n + (D.cost ? ` (${D.cost} kr)` : ''), e: D.e, dis: V.leaving || (D.cost && G.money < D.cost), fn: () => startAct(s, 'soc:' + id, n.id) }));
    if (V.leaving) { showMenu(rc.left + rc.width / 2, rc.top, `${n.name} ${n.sur}`, top); return; }
    sxMenu(s, n, rc.left + rc.width / 2, rc.top, {
      city: 1, title: `${n.name} ${n.sur} · ${r.met ? relLabel(r) : 'Okänd'}`,
      top: top.length ? [{ sep: 'Här på platsen' }, ...top] : [],
      go: D => startAct(s, sxCityDef(D), n.id)
    });
  };
}

// ---- över tid: skvaller sprids, rykten, hemligheter, skulder, groll ------------------------------------------
function sxMinute() {
  const S = G.sx; if (S && S.pend && S.pend.length) {
    const mine = p => (p.k === 'skv' || p.k === 'rykte') && p.at <= G.t, due = S.pend.filter(mine); S.pend = S.pend.filter(p => !mine(p));
    for (const p of due) {
      if (p.k === 'skv') {
        const X = sxP(p.x), a = sxP(p.a); if (!X || !a) continue;
        const r = rel(a, X); r.f = clamp(r.f - 12, -100, 100); sxGiveGrudge(r, X, 3, 2); sxMood(X, 'sx_forradd');
        const b = sxP(p.b); if (b) { const rb = rel(X, b); rb.f = clamp(rb.f - 3, -100, 100); }
        if (sxHH(X, a)) toast(`${X.name} fick höra att ${a.name} har skvallrat om ${sxHan(X)}!`, '🗣️', [X, a].find(s => s.role === 'hh'));
      } else if (p.k === 'rykte') {
        const P = sxP(p.p), x = sxP(p.x), y = sxP(p.y); if (!P || !x || !y) continue;
        if (!partnersOf(x).includes(P.id)) continue;
        sxJealHit(P, x, y, true);
      }
    }
  }
  if (Math.floor(G.t) % 60) return;
  for (const k in G.rels) {
    const r = G.rels[k];
    if (r.gr) { for (const h in r.gr) if (r.gr[h].until <= G.t) delete r.gr[h]; if (!Object.keys(r.gr).length) delete r.gr; }
    if (r.vb && r.vb.t <= G.t) delete r.vb;
    // en ovän kan föra en hemlighet vidare
    if (r.sec) for (const kid in r.sec) {
      if (r.f > -15 || !chance(.05)) continue;
      const ids = k.split('|'), owner = sxP(+ids.find(x => x !== kid)), knower = sxP(+kid); delete r.sec[kid];
      if (!owner || !knower) continue;
      sxMood(owner, 'sx_hemlis_ute'); sxGiveGrudge(r, owner, 4, 2);
      if (sxHH(owner, knower)) toast(`${knower.name} spred ${owner.name}s hemlighet! 😱`, '🤫', [owner, knower].find(s => s.role === 'hh'));
    }
    // obetald skuld
    if (r.debt && G.t - r.debt.t > 5 * 1440 && G.t - (r.debt.nag || r.debt.t + 5 * 1440) >= 1440) {
      r.debt.nag = G.t; r.f = clamp(r.f - 4, -100, 100); r.paid = -1;
      const ids = k.split('|'), lender = sxP(+ids.find(x => x !== String(r.debt.who))), dbt = sxP(r.debt.who);
      if (lender) sxGiveGrudge(r, lender, 2);
      if (dbt && lender && sxHH(dbt)) toast(`${lender.name} undrar när ${dbt.name} tänker betala tillbaka de ${r.debt.amt} kronorna.`, '💸', dbt);
    }
  }
}
{
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); try { sxMinute(); } catch (e) { console.warn(e); } };
}
