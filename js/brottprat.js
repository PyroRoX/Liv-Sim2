/* Liv_Sim 2 – grannarna pratar om inbrottet: ett rykte, nyheter i Grannar och grannar som skaffar larm (brottPrat,
   anropas från brott.js), och grannar som hört ryktet frågar familjen hur det gick när de pratar med dem. */
'use strict';
function brottPrat(gripen) {
  if (typeof nlRyStart !== 'function' || !G.npcs || !HB || HB.prat) return;
  HB.prat = 1;
  Object.assign(NL_RY, {
    inbrott: { v: 0, saft: 45, p: .9, t: ['Det var inbrott hos {a}', 'En tjuv bröt sig in hos {a} mitt i natten', 'Hela huset hos {a} blev länsat av tjuvar'] },
    vakthund: { v: 1, saft: 35, p: .8, t: ['Hunden hos {a} skällde bort en inbrottstjuv', 'Hunden hos {a} fångade en tjuv alldeles själv', '{a} har den modigaste hunden i hela stan'] },
  });
  if (typeof NL_RY_TAG !== 'undefined') Object.assign(NL_RY_TAG, { inbrott: 'rykte', vakthund: 'rykte' });
  const a = hh().find(x => isAdult(x) && present(x)) || hh().find(isAdult); if (!a) return;
  const pool = G.npcs.filter(n => isAdult(n) && !G.sims.includes(n)), saw = [];
  for (let i = 0; i < 2 + rnd(2) && pool.length; i++) saw.push(pool.splice(rnd(pool.length), 1)[0]);
  if (!saw.length) return;
  const hund = HB.hund ? petById(HB.hund) : null, nm = saw.map(n => n.name), names = nm.length > 1 ? nm.slice(0, -1).join(', ') + ' och ' + nm[nm.length - 1] : nm[0], ids = saw.map(n => n.id).concat(a.id);
  const R = nlRyStart(hund ? 'vakthund' : 'inbrott', a, null, saw[0]);
  if (R) for (const n of saw.slice(1)) R.hord[n.id] = { t: G.t, ver: 0, tror: 1, fran: null };
  nlLog('🚨', `${names} såg polisen hos familjen ${G.name}. Det var inbrott, och tjuven ${gripen ? 'blev gripen' : 'kom undan'}.`, ids, 'rykte');
  if (hund) nlLog('🐕', `Grannarna berömmer ${hund.name}, som skällde på tjuven hos familjen ${G.name}.`, ids, 'rykte');
  // oroliga grannar skaffar larm (fler om tjuven kom undan)
  const kopare = saw.filter(() => chance(gripen ? .35 : .6));
  for (const n of kopare) nlLog('🔒', `${n.name} har skaffat inbrottslarm efter inbrottet hos familjen ${G.name}.`, [n.id], 'kedja');
  toast(`${names} såg polisbilen. Snart pratar hela kvarteret om inbrottet${hund ? ` och om ${hund.name}` : ''}.`, '🗣️');
}

// grannen som hört om inbrottet frågar hur det är, en gång per rykte (R.fr = vilka som redan frågat)
const BP_FRAGA = {
  inbrott: ['Jag hörde att ni hade inbrott! Hur mår ni?', 'Usch, det där med inbrottet. Har ni fått tillbaka något?', 'Är ni okej efter inbrottet? Säg till om ni behöver hjälp.'],
  vakthund: ['Jag hörde att {h} skällde bort en tjuv! Vilken hjälte.', 'Er hund är visst en riktig vakthund nu!', 'Hela kvarteret pratar om {h} och tjuven!'],
};
Object.assign(MOODLETS, { grannomtanke: { n: 'Grannen brydde sig', e: '🤗', v: 3, emo: 'glad', dur: 180 } });
function bpFraga(npc, s) {
  if (typeof nlRys !== 'function') return false;
  const fam = hh().map(x => x.id);
  const R = nlRys().find(R => (R.k === 'inbrott' || R.k === 'vakthund') && fam.includes(R.a) && R.hord[npc.id] && !(R.fr || {})[npc.id] && G.t - R.t < 5 * 1440);
  if (!R) return false;
  (R.fr = R.fr || {})[npc.id] = 1;
  const hund = (G.pets || []).find(p => p.kind === 'hund' && p.vakthund) || (G.pets || []).find(p => p.kind === 'hund');
  const txt = pick(BP_FRAGA[R.k]).replace('{h}', hund ? hund.name : 'hunden');
  bubble(npc, R.k === 'vakthund' ? '🐕' : '🚨', 2.5); bubble(s, '🤗', 2.5, 'say');
  const r = rel(s, npc); r.f = clamp(r.f + 4, -100, 100);
  addMood(s, 'grannomtanke');
  if (!QUIET) toast(`${npc.name}: "${txt}"`, '🗣️', s);
  return true;
}
{
  const _af = sxAfter;
  sxAfter = function (a, b, D, r, ok) {
    _af.apply(this, arguments);
    try {
      if (!D || !ok || D.mean) return;
      const npc = nlIsNpc(b) ? b : nlIsNpc(a) ? a : null, s = npc === b ? a : b;
      if (npc && s && s.role === 'hh' && chance(.6)) bpFraga(npc, s);
    } catch (e) { console.warn(e); }
  };
}

// ---- inbrott hos grannarna: ibland bryter sig tjuvar in hos en granne på natten, och grannen ber familjen om råd ----
// n.inbrott = när det hände (nytt fält på grannen, saknas = aldrig), n.radT = när grannen senast fick råd
Object.assign(MOODLETS, { gavrad: { n: 'Hjälpte en granne', e: '💡', v: 3, emo: 'glad', dur: 180 } });
function bpGrannInbrott() {
  const C = typeof crime === 'function' ? crime() : null;
  if (!chance(.06 * (C ? clamp(130 - C.safe, 30, 110) / 70 : 1))) return;      // otryggare stad → fler inbrott
  const pool = G.npcs.filter(n => isAdult(n) && !G.sims.includes(n) && !(n.inbrott > G.t - 10 * 1440));
  if (!pool.length) return;
  const n = pick(pool); n.inbrott = G.t;
  nlLog('🚨', `Det var inbrott hos ${n.name} i natt. Tjuven kom undan.`, [n.id], 'kedja');
}
// vad familjen kan tipsa om, efter vad de själva har varit med om
function bpRadText() {
  const egen = typeof crime === 'function' && (crime().cases || []).some(c => c.kind === 'inbrott') || nlRys().some(R => (R.k === 'inbrott' || R.k === 'vakthund') && hh().some(x => x.id === R.a));
  const hund = (G.pets || []).find(p => p.kind === 'hund' && p.vakthund) || (egen && (G.pets || []).find(p => p.kind === 'hund'));
  const o = [];
  if (typeof hasAlarm === 'function' && hasAlarm()) o.push({ t: 'Skaffa ett larm. Sedan vi satte upp vårt sover vi mycket lugnare.', larm: 1 });
  if (hund) o.push({ t: `Skaffa en hund! ${hund.name} skäller så fort någon smyger runt huset.` + (hund.vakthund ? ' Gå en vakthundskurs också.' : ''), hund: 1 });
  if (egen) o.push({ t: 'Vi hade också inbrott. Ring polisen direkt och gör en lista på allt som saknas, det hjälper.', egen: 1 });
  if (!o.length) o.push({ t: 'Lås alltid ytterdörren och be grannarna hålla ett öga på huset när ni är borta.' }, { t: 'Ett larm brukar skrämma bort tjuvar. Det finns att beställa i Hemservice.', larm: 1 });
  return { ...pick(o), egen };
}
function bpRad(npc, s) {
  if (!(npc.inbrott > G.t - 7 * 1440) || npc.radT > npc.inbrott) return false;
  const R = bpRadText(); npc.radT = G.t;
  bubble(npc, '😟', 2.5); bubble(s, '💡', 2.5, 'say');
  const r = rel(s, npc); r.f = clamp(r.f + (R.egen ? 6 : 4), -100, 100);
  addMood(s, 'gavrad');
  if (!QUIET) toast(`${npc.name}: "Vi hade inbrott ${G.t - npc.inbrott < 1440 ? 'i natt' : 'häromnatten'}… Vad ska vi göra?" ${s.name}: "${R.t}"`, '💡', s);
  // grannen följer rådet (oftare om familjen själv har varit med om det)
  if (R.larm && chance(R.egen ? .8 : .5)) nlLog('🔒', `${npc.name} skaffade inbrottslarm på inrådan av ${s.name}.`, [npc.id, s.id], 'kedja');
  else if (R.hund && chance(.4)) nlLog('🐕', `${npc.name} funderar på att skaffa hund efter ett samtal med ${s.name}.`, [npc.id, s.id], 'kedja');
  return true;
}
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    try { if (Math.floor(minOfDay()) === 3 * 60 && G.npcs) bpGrannInbrott(); } catch (e) { console.warn(e); }
  };
  const _af = sxAfter;
  sxAfter = function (a, b, D, r, ok) {
    _af.apply(this, arguments);
    try {
      if (!D || !ok || D.mean) return;
      const npc = nlIsNpc(b) ? b : nlIsNpc(a) ? a : null, s = npc === b ? a : b;
      if (npc && s && s.role === 'hh' && isAdult(s) && npc.inbrott && chance(.7)) bpRad(npc, s);
    } catch (e) { console.warn(e); }
  };
}

// ---- grannvakt: en god vän bland grannarna ska resa bort och ber familjen hålla ett öga på huset ----
// n.resa = { till, vakt (sim-id), koll (kvällar familjen tittat till), d (dagar) } (nytt fält på grannen, saknas = hemma), n.resaT = senaste resan
Object.assign(MOODLETS, { grannvakt: { n: 'Grannen var tacksam', e: '🏡', v: 4, emo: 'glad', dur: 240 } });
function bpResa(npc, s) {
  if (QUIET || npc.resa || (npc.resaT && npc.resaT > G.t - 20 * 1440) || rel(s, npc).f < 15 || !$('#modal').hidden || !chance(.12)) return false;
  const d = 2 + rnd(3); npc.resaT = G.t;
  modal(`<h2>🧳 ${esc(npc.name)} ska resa bort</h2>
    <p class="sub">"Vi åker bort i ${d} dagar. Kan ni hålla ett öga på huset medan vi är borta? Det har ju varit inbrott i kvarteret."</p>
    <div class="row end"><button id="bp-nej">Nej, tyvärr</button><button id="bp-ja" class="primary">Ja, vi vaktar</button></div>`);
  $('#bp-ja').onclick = () => { npc.resa = { till: G.t + d * 1440, vakt: s.id, koll: 0, d }; bpHushall(npc).forEach(m => { m.resa = { till: npc.resa.till, med: npc.id }; }); addMood(s, 'gavrad'); toast(`${s.name} lovade att titta till huset hos ${npc.name} varje kväll.`, '🏡', s); closeModal(); };
  $('#bp-nej').onclick = () => { const r = rel(s, npc); r.f = clamp(r.f - 2, -100, 100); closeModal(); };
  return true;
}
// de som bor ihop med grannen reser med
function bpHushall(n) { return G.npcs.filter(m => m !== n && (typeof nlSameHome === 'function' ? nlSameHome(m, n) : m.sur === n.sur)); }
// varje kväll kl 19: den som lovat (eller någon annan vuxen hemma) går över och tittar till huset
function bpVaktKvall() {
  for (const n of G.npcs) {
    const V = n.resa; if (!V || V.med) { if (V && G.t >= V.till) n.resa = null; continue; }      // familjen följer med (med = vems resa)
    if (G.t >= V.till) { bpResaHem(n); continue; }
    const w = [simById(V.vakt), ...hh().filter(isAdult)].find(x => x && hh().includes(x) && present(x) && !asleep(x));
    if (!w) continue;
    V.koll++; bubble(w, '🏡', 2);
    if (chance(.08)) {      // en tjuv smög runt grannens hus
      V.tjuv = 1; if (typeof crime === 'function') { crime().solved++; safeAdd(2); }
      toast(`${w.name} såg en tjuv smyga runt huset hos ${n.name} och ringde polisen. Tjuven greps!`, '🚔', w);
      nlLog('🚔', `${w.name} stoppade ett inbrott hos ${n.name} medan de var bortresta.`, [w.id, n.id], 'kedja');
    } else if (!QUIET) toast(`${w.name} tittade till huset hos ${n.name}. Allt ser lugnt ut.`, '🏡', w);
  }
}
function bpResaHem(n) {
  const V = n.resa; n.resa = null; bpHushall(n).forEach(m => { m.resa = null; });
  const w = simById(V.vakt) || hh().find(isAdult); if (!w) return;
  const r = rel(w, n);
  if (V.koll >= Math.ceil(V.d / 2)) {
    const gava = 200 + rnd(4) * 100 + (V.tjuv ? 500 : 0);
    r.f = clamp(r.f + (V.tjuv ? 15 : 8), -100, 100); earn(gava);
    for (const x of hh()) if (present(x) && x.stage !== 'bebis') addMood(x, 'grannvakt');
    toast(`${n.name} är hemma igen och tackar för att ni vaktade huset${V.tjuv ? ' och stoppade tjuven' : ''}! Ni fick ${kr(gava)} och en ask choklad.`, '🎁', w);
    nlLog('🏡', `${n.name} tackade familjen ${G.name} för att de vaktade huset.`, [n.id, w.id], 'kedja');
  } else {
    r.f = clamp(r.f - 5, -100, 100);
    if (chance(.3)) { n.inbrott = G.t; nlLog('🚨', `Det var inbrott hos ${n.name} medan de var bortresta. Ingen hade tittat till huset.`, [n.id], 'kedja'); }
    toast(`${n.name} är hemma igen och är lite besviken: ni tittade nästan aldrig till huset.`, '😕', w);
  }
}
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    try { if (Math.floor(minOfDay()) === 19 * 60 && G.npcs) bpVaktKvall(); } catch (e) { console.warn(e); }
  };
  const _af = sxAfter;
  sxAfter = function (a, b, D, r, ok) {
    _af.apply(this, arguments);
    try {
      if (!D || !ok || D.mean) return;
      const npc = nlIsNpc(b) ? b : nlIsNpc(a) ? a : null, s = npc === b ? a : b;
      if (npc && s && s.role === 'hh' && isAdult(s) && isAdult(npc)) bpResa(npc, s);
    } catch (e) { console.warn(e); }
  };
}
