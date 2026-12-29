/* Liv_Sim 2 – livsmål: varje tonåring och vuxen har ett livsmål i fyra steg med tre delmål var.
   Delmål ger lite humör, ett klart steg ger lyckopoäng och ett stort lyft, och den som når hela
   vägen får ett minne, en rad i släktkrönikan, en notis i Lokalbladet och en bestående glädje. */
'use strict';

// ---- hjälpare för att mäta hur det går ----------------------------------------------------------------------
const lmCnt = (s, k) => (s.lmc && s.lmc[k]) || 0;
const lmKids = s => typeof legacy === 'function' ? Object.values(legacy().tree).filter(k => (k.parents || []).includes(s.id)).length : 0;
const lmGrand = s => { if (typeof legacy !== 'function') return 0; const T = legacy().tree, kids = Object.entries(T).filter(([, k]) => (k.parents || []).includes(s.id)).map(([id]) => +id); return Object.values(T).filter(k => (k.parents || []).some(p => kids.includes(p))).length; };
const lmMarried = s => { const id = typeof spouseOf === 'function' ? spouseOf(s) : null; return id != null && rel(s, id).st === 'gift' ? 1 : 0; };
const lmPartner = s => typeof partnersOf === 'function' && partnersOf(s).length ? 1 : 0;
function lmRels(s) { const id = String(s.id); return Object.entries(G.rels || {}).filter(([k]) => k.split('|').includes(id)).map(([, r]) => r); }
const lmFriends = (s, f = 50) => lmRels(s).filter(r => r.f >= f && r.st !== 'familj').length;
const lmMet = s => lmRels(s).filter(r => r.met).length;
const lmSkills = (s, lv) => SKILLS.filter(([k]) => (s.skills[k] || 0) >= lv).length;
const lmJobLv = s => Math.max(s.job ? s.job.lvl : -1, s.topLvl != null ? s.topLvl : -1);
const lmJobN = s => Math.max(0, lmJobLv(s));
const lmJobSk = s => s.job ? Math.min(...CAREERS[s.job.c].sk.map(k => s.skills[k] || 0)) : 0;
const lmRep = () => typeof spar === 'function' ? spar().rep : 0;
const lmKidGrade = s => { const ids = typeof legacy === 'function' ? Object.entries(legacy().tree).filter(([, k]) => (k.parents || []).includes(s.id)).map(([id]) => +id) : []; return G.sims.some(o => ids.includes(o.id) && o.school && o.school.perf >= 75) ? 1 : 0; };

// [emoji, text, nuvarande värde, mål]
const N = (e, t, f, need) => ({ e, t, f, need });
const LM = {
  familj: [
    ['Kärleken', [N('💕', 'Hitta en partner', lmPartner, 1), N('🤗', 'Krama någon', s => lmCnt(s, 'social:kram'), 3), N('🍲', 'Laga mat åt hela familjen', s => lmCnt(s, 'groupmeal'), 1)]],
    ['Ett eget hem', [N('💒', 'Gifta sig', lmMarried, 1), N('👶', 'Få ett barn', lmKids, 1), N('📚', 'Läsa sagor för barnen', s => lmCnt(s, 'social:saga'), 3)]],
    ['Familjeliv', [N('👨‍👩‍👧‍👦', 'Ha två barn', lmKids, 2), N('🍽️', 'Familjemiddagar', s => lmCnt(s, 'groupmeal'), 8), N('🎒', 'Ett barn med betyget B i skolan', lmKidGrade, 1)]],
    ['Släktträdet', [N('👵', 'Få ett barnbarn', lmGrand, 1), N('🧸', 'Ha tre barn', lmKids, 3), N('🏡', 'Fem personer i hushållet', () => hh().length, 5)]]
  ],
  rikedom: [
    ['Första lönen', [N('💼', 'Skaffa ett jobb', s => s.job ? 1 : 0, 1), N('💰', 'Ha 15 000 kr', () => G.money, 15000), N('💵', 'Sälja något man gjort', s => lmCnt(s, 'sell'), 1)]],
    ['Sparbössan', [N('💰', 'Ha 40 000 kr', () => G.money, 40000), N('📈', 'Bli befordrad', s => lmCnt(s, 'promo'), 2), N('🛍️', 'Köpa saker till hemmet', s => lmCnt(s, 'buy'), 8)]],
    ['Välbärgad', [N('💰', 'Ha 90 000 kr', () => G.money, 90000), N('🏢', 'Nå nivå 4 i karriären', s => lmJobLv(s) + 1, 4), N('✨', 'Äga en lyxmöbel', () => G.objs.some(o => lvOf(o.t) >= 4) ? 1 : 0, 1)]],
    ['Förmögen', [N('💰', 'Ha 200 000 kr', () => G.money, 200000), N('🚗', 'Äga en egen bil', () => G.ford && G.ford.car ? 1 : 0, 1), N('🏆', 'Nå toppen av en karriär', s => lmJobLv(s) + 1, 6)]]
  ],
  karriar: [
    ['Första jobbet', [N('💼', 'Skaffa ett jobb', s => s.job ? 1 : 0, 1), N('📈', 'Bli befordrad', lmJobN, 1), N('⭐', 'Jobbets färdigheter på nivå 3', lmJobSk, 3)]],
    ['På väg uppåt', [N('🏢', 'Nå nivå 3 i karriären', s => lmJobLv(s) + 1, 3), N('🔥', 'Prestation över 80 på jobbet', s => s.job && s.job.perf >= 80 ? 1 : 0, 1), N('⭐', 'Jobbets färdigheter på nivå 5', lmJobSk, 5)]],
    ['Chef', [N('🏢', 'Nå nivå 5 i karriären', s => lmJobLv(s) + 1, 5), N('⭐', 'Jobbets färdigheter på nivå 7', lmJobSk, 7), N('🏘️', 'Gott rykte i stan', lmRep, 10)]],
    ['Toppen', [N('🏆', 'Nå toppen av karriären', s => lmJobLv(s) + 1, 6), N('⭐', 'Jobbets färdigheter på nivå 9', lmJobSk, 9), N('💰', 'Ha 100 000 kr', () => G.money, 100000)]]
  ],
  kunskap: [
    ['Nyfiken', [N('⭐', 'En färdighet på nivå 3', s => lmSkills(s, 3), 1), N('📖', 'Läsa böcker', s => lmCnt(s, 'it:las'), 3), N('♟️', 'Spela schack', s => lmCnt(s, 'it:schack'), 1)]],
    ['Läshuvud', [N('⭐', 'Två färdigheter på nivå 5', s => lmSkills(s, 5), 2), N('📖', 'Läsa böcker', s => lmCnt(s, 'it:las'), 10), N('🎓', 'Bli bättre på något', s => lmCnt(s, 'skill'), 10)]],
    ['Expert', [N('⭐', 'Tre färdigheter på nivå 7', s => lmSkills(s, 7), 3), N('📖', 'Läsa böcker', s => lmCnt(s, 'it:las'), 25), N('🧠', 'Logik på nivå 6', s => s.skills.logik || 0, 6)]],
    ['Mästare', [N('🏅', 'En färdighet på nivå 10', s => lmSkills(s, 10), 1), N('⭐', 'Tre färdigheter på nivå 8', s => lmSkills(s, 8), 3), N('📖', 'Läsa böcker', s => lmCnt(s, 'it:las'), 40)]]
  ],
  social: [
    ['Nya ansikten', [N('👋', 'Lära känna folk', lmMet, 5), N('🤝', 'Skaffa en vän', s => lmFriends(s), 1), N('😂', 'Skämta med någon', s => lmCnt(s, 'social:skamta'), 5)]],
    ['Vänkretsen', [N('🤝', 'Ha tre vänner', s => lmFriends(s), 3), N('🏠', 'Bjuda hem någon', s => lmCnt(s, 'invite'), 3), N('😎', 'Charm på nivå 3', s => s.skills.charm || 0, 3)]],
    ['Omtyckt', [N('🤝', 'Ha fem vänner', s => lmFriends(s), 5), N('💛', 'Få en bästa vän', s => lmFriends(s, 90), 1), N('😎', 'Charm på nivå 6', s => s.skills.charm || 0, 6)]],
    ['Stadens favorit', [N('🤝', 'Ha åtta vänner', s => lmFriends(s), 8), N('🏘️', 'Familjen har gott rykte', lmRep, 20), N('😎', 'Charm på nivå 9', s => s.skills.charm || 0, 9)]]
  ],
  kreativ: [
    ['Första penseldraget', [N('🎨', 'Måla tavlor', s => lmCnt(s, 'it:mala'), 3), N('🎸', 'Spela musik', s => lmCnt(s, 'it:gitarr') + lmCnt(s, 'it:piano'), 5), N('🖌️', 'Kreativitet på nivå 4', s => s.skills.kreativitet || 0, 4)]],
    ['Konstnär', [N('💵', 'Sälja konst', s => lmCnt(s, 'sell'), 8), N('🖌️', 'Kreativitet på nivå 6', s => s.skills.kreativitet || 0, 6), N('🎵', 'Musik på nivå 3', s => s.skills.musik || 0, 3)]],
    ['Erkänd', [N('💵', 'Sälja konst', s => lmCnt(s, 'sell'), 35), N('🎵', 'Musik på nivå 6', s => s.skills.musik || 0, 6), N('📕', 'Skriva klart en roman', s => s.novel >= 100 || (G.royalty || []).some(r => r.who === s.name) ? 1 : 0, 1)]],
    ['Mästerverk', [N('🏅', 'Kreativitet på nivå 10', s => s.skills.kreativitet || 0, 10), N('🎼', 'Musik på nivå 9', s => s.skills.musik || 0, 9), N('💵', 'Sälja konst', s => lmCnt(s, 'sell'), 80)]]
  ]
};
const LM_LP = [300, 700, 1200, 2500];
Object.assign(MOODLETS, {
  delmal: { n: 'Kom närmare livsmålet', v: 8, emo: 'glad', dur: 360 },
  livsmal_steg: { n: 'Ett steg närmare drömmen', v: 20, emo: 'strålande', dur: 1440 },
  livsmal_klart: { n: 'Har uppnått sitt livsmål', v: 10, emo: 'glad', dur: 1e9 }
});
// livsmålen gäller från tonåren
const lmOk = s => s && s.role === 'hh' && ['tonaring', 'ung', 'vuxen', 'aldre'].includes(s.stage) && LM[s.asp];
function lmState(s) {
  if (!s.lm || s.lm.asp !== s.asp) s.lm = { asp: s.asp, tier: 0, got: {}, done: (s.lm && s.lm.done) || [] };
  return s.lm;
}

// ---- vad livsmålet får dem att vilja göra -------------------------------------------------------------------
// en rad per steg, ett önskemål per delmål · it: aktiviteter · soc: sociala handlingar · sk: färdigheter
// anysk: vilken färdighet som helst · jobsk: jobbets färdigheter · call: ringa vänner · grupp: laga mat åt alla · th: en tanke
const JOB = { th: 'Jag borde skaffa ett jobb.', btn: ['💼 Sök jobb', s => openJobPicker(s)] }, KID = 'Tips: tryck på dubbelsängen och välj ”Mysa under täcket” tillsammans med partnern.';
const ROM = ['flort', 'romkram', 'kyss', 'ihop', 'komplimang'], VAN = ['prata', 'skamta', 'djupt', 'komplimang', 'kram'], CASH = ['mala', 'skriva', 'programmera'];
const LM_W = {
  familj: [
    [{ soc: ROM, call: 1, th: 'Jag vill hitta någon att dela livet med.' }, { soc: ['kram'], th: 'En kram gör allt bättre.' }, { grupp: 1, th: 'Vi borde äta middag tillsammans, hela familjen.' }],
    [{ soc: ['fria', 'gifta', 'romkram', 'kyss'], th: 'Jag drömmer om ett bröllop.', tip: 'Fria när romantiken är hög – sen kan ni gifta er.' }, { th: 'Jag längtar efter ett barn.', tip: KID }, { soc: ['saga'], th: 'Barnen vill nog höra en saga.' }],
    [{ th: 'Ett syskon till, det vore något.', tip: KID }, { grupp: 1, th: 'Familjemiddagar är det bästa som finns.' }, { th: 'Barnen behöver hjälp med läxorna.', tip: 'Se till att barnen gör läxorna varje dag.' }],
    [{ th: 'Tänk att få bli farförälder eller morförälder!', tip: 'När barnen blir vuxna och får egna barn räknas barnbarnen.' }, { th: 'Ett hus fullt av barn – det är drömmen.', tip: KID }, { th: 'Ju fler vi är hemma, desto roligare.', tip: 'Fler i familjen: barn, eller någon som flyttar in.' }]
  ],
  rikedom: [
    [JOB, { it: CASH, th: 'Varje krona räknas.' }, { it: ['mala', 'skriva'], th: 'Jag skulle kunna sälja något jag gjort.' }],
    [{ it: CASH, th: 'Sparbössan ska bli full.' }, { jobsk: 1, th: 'En befordran skulle ge mer i lönekuvertet.' }, { th: 'Hemmet behöver fler fina saker.', tip: 'Köp nya saker i Inreda-läget.' }],
    [{ it: CASH, th: 'Pengar på banken ger trygghet.' }, { jobsk: 1, th: 'Högre upp på jobbet, högre lön.' }, { th: 'Något riktigt lyxigt till hemmet vore fint.', tip: 'Lyxmöbler (nivå 4 och uppåt) finns i Inreda-läget.' }],
    [{ it: CASH, th: 'Snart är jag riktigt förmögen.' }, { th: 'En egen bil – tänk!', btn: ['🚗 Bilhandeln', () => carModal()] }, { jobsk: 1, th: 'Toppen av karriären är målet.' }]
  ],
  karriar: [
    [JOB, { jobsk: 1, th: 'Jag ska bli befordrad.' }, { jobsk: 1, th: 'Ju bättre jag blir, desto längre kommer jag.' }],
    [{ jobsk: 1, th: 'Steg för steg uppåt på jobbet.' }, { jobsk: 1, th: 'Jag måste ge allt på jobbet.' }, { jobsk: 1, th: 'Jag behöver öva mer.' }],
    [{ jobsk: 1, th: 'Chefsstolen väntar.' }, { jobsk: 1, th: 'Bara de bästa når hela vägen.' }, { th: 'Familjens rykte är viktigt.', tip: 'Ryktet växer med en fin trädgård, lyckade fester och hjälpsamhet mot grannarna.' }],
    [{ jobsk: 1, th: 'Toppen är nära nu!' }, { jobsk: 1, th: 'Jag ska bli bäst i hela stan.' }, { it: CASH, th: 'Lite extra pengar skadar inte.' }]
  ],
  kunskap: [
    [{ anysk: 1, th: 'Jag vill lära mig något nytt.' }, { it: ['las'], th: 'En god bok, det är vad jag behöver.' }, { it: ['schack'], th: 'Ett parti schack vore kul.' }],
    [{ anysk: 1, th: 'Övning ger färdighet.' }, { it: ['las'], th: 'Bokhyllan ska läsas från pärm till pärm.' }, { anysk: 1, th: 'Varje dag ska jag bli lite bättre.' }],
    [{ anysk: 1, th: 'Jag vill bli expert.' }, { it: ['las'], th: 'Det finns så mycket kvar att läsa.' }, { sk: ['logik'], th: 'Logiken behöver tränas.' }],
    [{ anysk: 1, th: 'Mästare – det är målet.' }, { anysk: 1, th: 'Jag vill kunna lite av allt.' }, { it: ['las'], th: 'Femtio böcker! Snart är jag där.' }]
  ],
  social: [
    [{ soc: ['halsa', 'prata'], call: 1, th: 'Det vore kul att lära känna fler.' }, { soc: VAN, call: 1, th: 'Jag vill ha en riktig vän.' }, { soc: ['skamta'], th: 'Har ni hört den om…' }],
    [{ soc: VAN, call: 1, th: 'Fler vänner, fler skratt.' }, { inv: 1, call: 1, th: 'Vi borde bjuda hem några vänner.' }, { sk: ['charm'], it: ['ova_tal'], th: 'Lite mer charm skadar aldrig.' }],
    [{ soc: VAN, call: 1, th: 'Vänner är livets krydda.' }, { soc: ['djupt', 'kram'], call: 1, th: 'Jag vill ha en bästa vän.' }, { sk: ['charm'], it: ['ova_tal'], th: 'Övning ger charm.' }],
    [{ soc: VAN, call: 1, th: 'Hela stan ska känna mig.' }, { th: 'Alla ska prata gott om familjen.', tip: 'Ryktet växer med en fin trädgård, lyckade fester och hjälpsamhet mot grannarna.' }, { sk: ['charm'], it: ['ova_tal'], th: 'Jag vill bli den charmigaste i stan.' }]
  ],
  kreativ: [
    [{ it: ['mala'], th: 'Jag har en tavla i huvudet.' }, { it: ['gitarr', 'piano'], th: 'Musik är livet.' }, { sk: ['kreativitet'], it: ['mala'], th: 'Kreativiteten bubblar.' }],
    [{ it: ['mala', 'skriva'], th: 'Kanske någon vill köpa min konst?' }, { sk: ['kreativitet'], th: 'Jag vill bli en riktig konstnär.' }, { sk: ['musik'], it: ['gitarr', 'piano'], th: 'Lite mer musik i livet.' }],
    [{ it: ['mala'], th: 'Mina verk ska hänga på väggar i hela stan.' }, { sk: ['musik'], it: ['gitarr', 'piano'], th: 'Musiken behöver mer övning.' }, { it: ['skriva'], th: 'Min roman ska bli klar.' }],
    [{ sk: ['kreativitet'], th: 'Mästerverket väntar.' }, { sk: ['musik'], it: ['gitarr', 'piano'], th: 'Jag vill spela som en virtuos.' }, { it: ['mala'], th: 'Konsten ska ut i världen.' }]
  ]
};
// de delmål som är kvar i det aktuella steget
function lmOpen(s) {
  if (!lmOk(s)) return [];
  const L = lmState(s), T = LM[s.asp][L.tier]; if (!T) return [];
  return T[1].map((g, i) => ({ g, i, w: (LM_W[s.asp] && LM_W[s.asp][L.tier] && LM_W[s.asp][L.tier][i]) || {} })).filter(o => !L.got[L.tier + '_' + o.i] && o.g.f(s) < o.g.need);
}
function lmThought(s) {
  const open = lmOpen(s); if (!open.length) return null;
  const o = open.map(o => [o, o.g.f(s) / o.g.need]).sort((a, b) => b[1] - a[1])[0], g = o[0].g, r = o[1];
  if (r >= .7 && g.need > 1) return `Snart i mål: ${g.t.toLowerCase()} (${g.need >= 1000 ? kr(g.f(s)) + ' av ' + kr(g.need) : Math.floor(g.f(s)) + ' av ' + g.need})!`;
  const miss = (o[0].w.it || []).filter(id => IT[id]);
  if (miss.length && !G.objs.some(ob => OBJ[ob.t] && (OBJ[ob.t].it || []).some(id => miss.includes(id)))) {
    const D = Object.values(OBJ).filter(D => !D.nobuy && (D.it || []).some(id => miss.includes(id))).sort((a, b) => a.pr - b.pr)[0];
    if (D) return `Jag vill så gärna ${IT[miss.find(id => (D.it || []).includes(id))].n.toLowerCase()}… Vi borde skaffa ${D.n}.`;
  }
  return o[0].w.th || `Nästa mål: ${g.t.toLowerCase()}.`;
}
// fri vilja: aktiviteter som för livsmålet framåt lockar mer, så länge kroppen inte skriker efter något annat
function lmOptions(s, opts) {
  if (!lmOk(s) || s.state !== 'here') return;
  const N0 = s.needs; if (['hunger', 'energi', 'blasa', 'hygien'].some(k => N0[k] < 30)) return;
  const open = lmOpen(s); if (!open.length) return;
  const focus = (1 + (hasTrait(s, 'ambitios') ? .4 : 0) - (hasTrait(s, 'lat') ? .3 : 0)) * (N0.noje < 25 ? .6 : 1), bonus = 16 * focus;
  lmLocka(s, opts, open, bonus);
}
// gör det som önskemålen i open ({ w: som i LM_W, g: { e } }) pekar på mer lockande (används också av önskningarna, onskningar.js)
function lmLocka(s, opts, open, bonus, trogen) {
  const N0 = s.needs, its = new Map(), socs = new Map(), sks = new Map(); let call = null, grupp = null, anysk = null, inv = null;
  for (const o of open) {
    const w = o.w, e = o.g.e;
    (w.it || []).forEach(id => its.set(id, e)); (w.soc || []).forEach(id => socs.set(id, e)); (w.sk || []).forEach(k => sks.set(k, e));
    if (w.jobsk && s.job) CAREERS[s.job.c].sk.forEach(k => sks.set(k, e));
    if (w.anysk) anysk = e; if (w.call) call = e; if (w.grupp) grupp = e; if (w.inv) inv = e;
  }
  const top = SKILLS.map(([k]) => k).sort((a, b) => (s.skills[b] || 0) - (s.skills[a] || 0)).slice(0, 2);
  for (const o of opts) {
    const a = o.a; let e = null, m = 1;
    if (a.k === 'use' && IT[a.it]) { const sk = IT[a.it].skill; e = its.get(a.it) || (sk && sks.get(sk)) || (sk && anysk); if (e && anysk && !its.has(a.it) && !sks.has(sk)) m = top.includes(sk) ? 1 : .6; }
    else if (a.k === 'social') e = socs.get(a.it);
    if (!e) continue;
    o.sc = o.sc * 1.4 + bonus * m; a.lmE = e;
  }
  // aktiviteter som inte görs av sig själva (som att skriva på romanen) blir också ett alternativ
  for (const [id, e] of its) {
    const I = IT[id]; if (!I || opts.some(o => o.a.k === 'use' && o.a.it === id) || (I.cost && G.money < I.cost)) continue;
    const ob = G.objs.filter(o => !o.hidden && (OBJ[o.t].it || []).includes(id) && itAllowed(s, id, o) && (!OBJ[o.t].use || ['tv', 'tvspel', 'las', 'las_kok'].includes(id) || chooseSlot(s, o) != null))   // tv och böcker har sin plats i soffan
      .sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    if (ob) { const a = A.use(ob, id); a.lmE = e; opts.push({ sc: bonus * 1.1, a }); }
  }
  // sociala mål: leta upp någon att prata med eller ringa
  if (socs.size) {
    let added = 0;
    for (const t of G.sims) {
      if (added >= 2) break;
      if (t === s || !present(t) || t.stage === 'bebis' || !['hh', 'guest'].includes(t.role) || asleep(t) || (t.cur && t.cur.k === 'social')) continue;
      if (Math.hypot(t.x - s.x, t.y - s.y) > 12) continue;
      const r = rel(s, t), ok = SOCIAL.filter(D => socs.has(D.id) && D.req(r, s, t) && !(trogen && D.g === 'Romantisk' && partnersOf(s).length && !r.st)); if (!ok.length) continue;
      // undvik det man nyss gjorde med samma person (annars blir det kram efter kram)
      const fresh = typeof sxRecent === 'function' ? ok.filter(D => !sxRecent(r, D.id)) : ok, pool = fresh.length ? fresh : ok;
      const D = chance(.5) ? pool[pool.length - 1] : pick(pool); // oftast det mest avancerade som går, ibland något annat
      const a = A.social(t, D.id); a.lmE = socs.get(D.id);
      opts.push({ sc: bonus * 1.2 * (N0.socialt < 90 ? 1 : .6) * (D.g === 'Romantisk' && (r.r || 0) >= 20 ? 2 : 1), a }); added++;
    }
  }
  const h = hourOf();
  if (call && h >= 9 && h <= 21 && stageIdx(s) >= 2 && N0.socialt < 92 && typeof A.call === 'function') {
    const fr = G.npcs.filter(n => visible(n) && !atHouse(n) && (G.rels[relKey(s.id, n.id)] || {}).met && ((G.rels[relKey(s.id, n.id)] || {}).f || 0) < 95)
      .sort((a, b) => rel(s, b).f - rel(s, a).f)[0];
    if (fr) { const a = A.call(fr.id); a.lmE = call; opts.push({ sc: bonus * .8, a }); }
  }
  // bjuda hem en vän
  if (inv && h >= 10 && h < 19 && isAdult(s) && !hood().party && !G.arrivals.length && !G.sims.some(x => x.role === 'guest') && N0.socialt < 95) {
    const fr = pick(G.npcs.filter(n => visible(n) && !atHouse(n) && stageIdx(n) >= 2 && ((G.rels[relKey(s.id, n.id)] || {}).f || 0) >= 10).slice(0, 6));
    if (fr) opts.push({ sc: bonus, a: { k: 'lm_invite', nid: fr.id, n: 'Bjuda hem ' + fr.name, e: '📱', lmE: inv } });
  }
  if (grupp && isAdult(s) && ((h >= 11 && h < 13) || (h >= 17 && h < 19.5)) && N0.hunger < 85 && hh().filter(present).length > 1 && G.power && !G.food.some(f => !f.spoiled && f.n > 0)) {
    const f = nearestObj(s, 'laga'); if (f && G.objs.some(o => OBJ[o.t].stove)) { const a = A.use(f, 'grupp'); a.lmE = grupp; opts.push({ sc: bonus * 1.5, a }); }
  }
}
EXTRA_PH.lm_invite = (s, a) => {
  const n = npcById(a.nid); if (!n || atHouse(n)) return null;
  return [{ k: 'do', dur: 8, anim: 'talk', e: '📱', end: s2 => {
    if (atHouse(n) || G.arrivals.some(x => x.id === n.id)) return;
    G.arrivals.push({ id: n.id, at: G.t + 35, inv: 1 }); emit(s2, 'invite', {});
    if (!QUIET) toast(`${s2.name} ringde och bjöd hem ${n.name}.`, '📱', s2);
  } }];
};
{
  const _ac = autoChoose;
  autoChoose = function (s) {
    const a = _ac.apply(this, arguments);
    if (a && a.lmE && s.role === 'hh') { s.lmAct = (s.lmAct || 0) + 1; if (!QUIET && chance(.4)) bubble(s, a.lmE, 2.4); }
    return a;
  };
}

// ---- räkna händelser ----------------------------------------------------------------------------------------
{
  const _em = emit;
  emit = function (s, ev, data = {}) {
    _em.apply(this, arguments);
    if (!s || s.role !== 'hh') return;
    const c = s.lmc || (s.lmc = {}); c[ev] = (c[ev] || 0) + 1;
    if (data.id) { const k = ev + ':' + data.id; c[k] = (c[k] || 0) + 1; }
  };
}

// ---- kolla framstegen var tionde minut ----------------------------------------------------------------------
function lmCheck(s) {
  if (!lmOk(s)) return;
  const L = lmState(s), T = LM[s.asp][L.tier]; if (!T) return;
  T[1].forEach((g, i) => {
    const k = L.tier + '_' + i; if (L.got[k]) return;
    if (g.f(s) >= g.need) { L.got[k] = 1; addMood(s, 'delmal'); toast(`🎯 ${s.name}: ${g.e} ${g.t} – klart!`, '🎯', s); }
  });
  if (!T[1].every((g, i) => L.got[L.tier + '_' + i])) return;
  // steget är klart
  const A0 = ASPIRATIONS[s.asp], lp = LM_LP[L.tier];
  s.lp += lp; addMood(s, 'livsmal_steg'); sfx('wish'); if (present(s)) confetti(s);
  L.tier++;
  if (L.tier >= LM[s.asp].length) {
    if (!L.done.includes(s.asp)) L.done.push(s.asp);
    addMood(s, 'livsmal_klart');
    toast(`🏅 ${s.name} har uppnått sitt livsmål: ${A0.e} ${A0.n}! +${lp} lyckopoäng`, '🏅', s);
    if (typeof memory === 'function') memory([s], '🏅', `{n} uppnådde sitt livsmål: ${A0.n}.`, { k: 'ovrigt', snap: present(s) ? undefined : false });
    if (typeof chron === 'function') chron('🏅', `${s.name} uppnådde sitt livsmål: ${A0.n}.`, 20, s.id);
    if (typeof news === 'function') news('🏅', `${s.name} ${s.sur} har nått sitt stora livsmål ”${A0.n}” efter ett helt liv av strävan. Grattis!`, 'familj');
    notify(`${s.name} har uppnått sitt livsmål: ${A0.n}!`);
    if (!QUIET) setTimeout(() => lmPick(s, true), 600);
  } else {
    toast(`🎯 ${s.name} klarade steg ${L.tier} av 4 i sitt livsmål: ${LM[s.asp][L.tier - 1][0]}! +${lp} lyckopoäng`, A0.e, s);
    if (L.tier === 2 && typeof memory === 'function') memory([s], A0.e, `{n} kom halvvägs mot sitt livsmål: ${A0.n}.`, { k: 'ovrigt', snap: false, quiet: true });
  }
}
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    if (G && Math.floor(G.t) % 10 === 0) for (const s of hh()) { try { lmCheck(s); } catch (e) { console.warn(e); } }
    if (G && Math.floor(G.t) % 10 === 5) { const s = selSim(); if (s && lmOk(s) && !QUIET && present(s) && G.t - (s.lmTh || -1e9) > 1440 && hourOf() >= 9 && hourOf() < 21 && chance(.05)) { const t = lmThought(s); if (t) { s.lmTh = G.t; bubble(s, '💭', 3); toast(`💭 ${s.name}: ”${t}”`, '💭', s); } } }
  };
}

// ---- välja och byta livsmål ---------------------------------------------------------------------------------
function lmPick(s, after) {
  const L = lmState(s);
  modal(`<h2>${after ? '🏅 Vad händer nu?' : '🎯 Byt livsmål'}</h2>
    <p>${after ? `${esc(s.name)} har nått sitt livsmål. Välj ett nytt att sträva efter:` : `Vilket livsmål ska ${esc(s.name)} sträva efter? Framstegen i det nuvarande målet börjar om.`}</p>
    <div class="lm-pick">${Object.entries(ASPIRATIONS).map(([k, A0]) => `<button data-lm="${k}" class="${k === s.asp ? 'on' : ''}"><b>${A0.e} ${A0.n}</b>${L.done.includes(k) ? ' 🏅' : ''}<small>${esc(A0.d)}</small></button>`).join('')}</div>
    <div class="row"><button id="ok" class="ghost">${after ? 'Behåll som det är' : 'Avbryt'}</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-lm]').forEach(b => b.onclick = () => {
    const k = b.dataset.lm; if (k !== s.asp || after) { s.asp = k; s.lm = { asp: k, tier: 0, got: {}, done: L.done }; if (s.wishes) refillWishes(s); }
    closeModal(); panel(true); toast(`${s.name} har ett nytt livsmål: ${ASPIRATIONS[k].e} ${ASPIRATIONS[k].n}.`, ASPIRATIONS[k].e, s);
  });
}

// ---- panelen ------------------------------------------------------------------------------------------------
{
  const i = TABS.findIndex(t => t[0] === 'onsk'); if (i >= 0) TABS[i] = ['onsk', 'Mål', '🎯'];
}
function lmHtml(s) {
  const A0 = ASPIRATIONS[s.asp];
  if (!lmOk(s)) return `<div class="lm"><p class="sub">🎯 ${esc(s.name)} får ett livsmål i tonåren${A0 ? ` (just nu drömmer ${esc(s.name)} om ${A0.e} ${A0.n.toLowerCase()})` : ''}.</p></div>`;
  const L = lmState(s), tiers = LM[s.asp], T = tiers[L.tier];
  const dots = tiers.map((t, i) => `<span class="${i < L.tier ? 'ok' : i === L.tier ? 'now' : ''}" title="${esc(t[0])}"></span>`).join('');
  const goals = T ? T[1].map((g, i) => {
    const cur = Math.min(g.need, Math.max(0, Math.floor(g.f(s)))), ok = L.got[L.tier + '_' + i] || cur >= g.need;
    const prog = g.need > 1 ? `<small>${g.need >= 1000 ? kr(cur) + ' / ' + kr(g.need) : cur + ' / ' + g.need}</small>` : '';
    const w = (LM_W[s.asp] && LM_W[s.asp][L.tier] && LM_W[s.asp][L.tier][i]) || {}, btn = !ok && w.btn && !(w === JOB && (s.job || stageIdx(s) < 2));
    return `<div class="lm-g ${ok ? 'ok' : ''}"><span>${ok ? '✅' : g.e}</span><b>${g.t}</b>${ok ? '' : prog}${!ok && g.need > 1 ? bar(cur / g.need * 100, '#5b6cff') : ''}${!ok && w.tip ? `<small class="lm-tip">💡 ${esc(w.tip)}</small>` : ''}${btn ? `<button class="lm-btn ghost" data-lmb="${i}">${w.btn[0]}</button>` : ''}</div>`;
  }).join('') : `<p>🏅 Livsmålet är uppnått!</p>`;
  return `<div class="lm"><p><b>${A0.e} ${A0.n}</b> <span class="sub">· ${T ? `steg ${L.tier + 1} av 4: ${T[0]}` : 'klart'}</span></p>
    <div class="lm-dots">${dots}</div>${goals}${T && lmThought(s) ? `<p class="lm-th">💭 ”${esc(lmThought(s))}”</p>` : ''}
    <p class="sub">${T ? `Klarar ${esc(s.name)} steget blir det +${LM_LP[L.tier]} lyckopoäng.` : ''}${L.done.length ? ` Uppnådda livsmål: ${L.done.map(k => ASPIRATIONS[k].e).join(' ')}` : ''}</p>
    <div class="row"><button id="lmchange" class="ghost">${T ? 'Byt livsmål' : 'Välj nytt livsmål'}</button></div></div>`;
}
{
  const _th = tabHtml;
  tabHtml = function (s) {
    const h = _th.apply(this, arguments);
    if (UI.tab !== 'onsk' || s.stage === 'bebis') return h;
    return lmHtml(s) + '<h4 class="lm-h">🌠 Önskningar</h4>' + h.replace(/<p class="sub">Livsmål:[^<]*<\/p>$/, '');
  };
  const _wt = wireTab;
  wireTab = function (s) {
    _wt.apply(this, arguments); const b = $('#lmchange'); if (b) b.onclick = () => lmPick(s, !LM[s.asp][lmState(s).tier]);
    $$('[data-lmb]').forEach(el => el.onclick = () => { const w = LM_W[s.asp][lmState(s).tier][+el.dataset.lmb]; if (w && w.btn) w.btn[1](s); });
  };
}
