/* Liv_Sim 2 – resor: dagsutflykter och semestrar med familjen, vykort, souvenirer och minnen.
   Bygger på utflyktssystemet (TRIPS) i health.js. */
'use strict';

// ---- resmål ----------------------------------------------------------------------------------------
const DEST = {
  strand: { n: 'Badstranden', e: '🏖️', hrs: 6, pp: 0, season: ['sommar'], g: ['#7fd3f7', '#f6e3a1'], d: 'Sol, bad och glass. Bara på sommaren.',
    eff: { noje: 45, socialt: 20, hygien: -25, energi: -10 }, skill: ['fitness', 25], mood: 'resa_strand',
    stories: ['{n} byggde ett sandslott med vallgrav.', '{n} vågade hoppa från bryggan!', '{n} åt tre glassar på raken.', '{n} hittade en jättefin snäcka.', '{n} somnade på filten och blev lite röd om näsan.'] },
  nojes: { n: 'Nöjesfältet', e: '🎢', hrs: 7, pp: 350, g: ['#ff7eb6', '#ffd36e'], d: 'Berg- och dalbana, sockervadd och radiobilar.',
    eff: { noje: 70, socialt: 15, energi: -20, hunger: -15 }, mood: 'resa_nojes', minStage: 'barn',
    stories: ['{n} åkte berg- och dalbanan fyra gånger.', '{n} vann en gosedjursnalle på chokladhjulet!', '{n} blev lite grön i ansiktet efter karusellen.', '{n} skrek högst av alla i spökhuset.', '{n} delade en gigantisk sockervadd med familjen.'] },
  museum: { n: 'Museet', e: '🏛️', hrs: 5, pp: 120, g: ['#c9b6e8', '#f4f1ea'], d: 'Dinosaurier, rymden och gamla mästare.',
    eff: { noje: 30, energi: -8 }, skill: ['logik', 45], skill2: ['kreativitet', 30], mood: 'resa_museum',
    stories: ['{n} stod länge framför dinosaurieskelettet.', '{n} provade att styra en rymdraket i simulatorn.', '{n} ritade av en tavla i skissblocket.', '{n} ställde så många frågor att guiden blev imponerad.', '{n} köpte en bok om rymden i museibutiken.'] },
  fjall: { n: 'Fjällstugan', e: '🏔️', days: 2, pp: 1400, g: ['#bfe0ff', '#f4f1ea'], d: 'Två dagar i fjällen med vandring – eller skidor på vintern.',
    eff: { noje: 60, energi: 40, komfort: 30, socialt: 30 }, skill: ['fitness', 90], mood: 'resa_fjall', souvenir: ['dalahast', '🐴', 'Trähäst från fjällen'], winter: ['{n} åkte skidor nerför den största backen!', '{n} gjorde snöänglar i den gnistrande snön.'], summer: ['{n} plockade hjortron på myren.', '{n} badade i en iskall fjällsjö.'],
    stories: ['{n} såg en älg vid stugan i gryningen!', '{n} lärde sig grilla korv över öppen eld.', '{n} kom först upp på toppen.', '{n} somnade framför brasan med en kopp kakao.', '{n} vann över alla i kortspel på kvällen.'] },
  skargard: { n: 'Skärgården', e: '⛵', days: 2, pp: 1600, g: ['#7fd3f7', '#c7e2b2'], d: 'Segling, klippbad och räkor på bryggan.',
    eff: { noje: 60, energi: 35, komfort: 35, socialt: 30, hygien: -10 }, skill: ['matlagning', 50], mood: 'resa_skargard', souvenir: ['fyr', '🗼', 'Liten fyr från skärgården'],
    stories: ['{n} fick en stor abborre på kroken!', '{n} lärde sig knyta pålstek.', '{n} badade från klipporna i det kalla vattnet.', '{n} såg en säl titta upp ur vattnet.', '{n} grillade nyfångad fisk till middag.', '{n} såg solen gå ner över havet.'] },
  stad: { n: 'Storstaden', e: '🏙️', days: 2, pp: 2200, g: ['#9fb4d9', '#ffd98a'], d: 'Shopping, teater och fina restauranger.',
    eff: { noje: 55, socialt: 40, energi: 10 }, skill: ['charm', 50], skill2: ['kreativitet', 40], mood: 'resa_stad', souvenir: ['snoglob', '🔮', 'Snöglob från storstaden'], minStage: 'barn',
    stories: ['{n} såg en musikal och nynnade hela vägen hem.', '{n} hittade en jättefin jacka på rea.', '{n} åt middag på en restaurang högst upp i ett torn.', '{n} gick vilse i tunnelbanan – men hittade rätt till slut.', '{n} fick en autograf av en känd skådis!', '{n} tog hundra bilder från utsiktsplatsen.'] },
  solon: { n: 'Solön', e: '🌴', days: 4, pp: 5200, g: ['#ffc46b', '#7fd3f7'], d: 'Fyra dagar på en solig ö långt borta. Det lyxigaste som finns!',
    eff: { noje: 100, energi: 100, komfort: 100, socialt: 40, hygien: 20 }, skill: ['fitness', 40], mood: 'resa_sol', big: 1, souvenir: ['snacka', '🐚', 'Snäckskal från Solön'],
    stories: ['{n} snorklade bland färgglada fiskar.', '{n} lärde sig surfa – nästan!', '{n} drack kokosmjölk direkt ur nöten.', '{n} dansade på stranden under stjärnorna.', '{n} kom hem solbränd och lycklig.', '{n} hittade en flaskpost på stranden!'] }
};
Object.assign(MOODLETS, {
  resa_strand: { n: 'Stranddag', v: 18, emo: 'glad', dur: 600 },
  resa_nojes: { n: 'Nöjesfältet!', v: 22, emo: 'strålande', dur: 600 },
  resa_museum: { n: 'Inspirerad av museet', v: 14, emo: 'inspirerad', dur: 600 },
  resa_fjall: { n: 'Fjällfrisk', v: 25, emo: 'strålande', dur: 2880 },
  resa_skargard: { n: 'Havsluft i lungorna', v: 25, emo: 'glad', dur: 2880 },
  resa_stad: { n: 'Storstadsglad', v: 25, emo: 'strålande', dur: 2880 },
  resa_sol: { n: 'Semesterlycka', v: 40, emo: 'strålande', dur: 4320 },
  resminne: { n: 'Fina resminnen', v: 10, emo: 'glad', dur: 300 },
  semesterlangtan: { n: 'Längtar efter semester', v: -8, emo: 'spand', dur: 1440 }
});
Object.assign(OBJ, {
  souvenir: { n: 'Souvenir', cat: 'dekor', pr: 0, w: 1, d: 1, b: 3, draw: 'souvenir', cols: ['#c98d5a', '#f4f1ea', '#3b3b48'], use: STAND_FRONT, it: ['minnas_resa'], nobuy: 1 }
});
Object.assign(IT, {
  minnas_resa: { n: 'Minnas resan', e: '📸', dur: 10, auto: 1, eff: { noje: .8 }, score: s => s.needs.noje < 60 ? 9 : 3, done: s => addMood(s, 'resminne') }
});

// ---- bokning ---------------------------------------------------------------------------------------
const destLen = D => D.days ? D.days * 1440 : D.hrs * 60;
const destLenTxt = D => D.days ? `${D.days} dagar` : `${D.hrs} timmar`;
const destOpen = D => !D.season || D.season.includes(seasonOf()[0]);
function canTravel(s, D) { return s.role === 'hh' && s.stage !== 'bebis' && s.state !== 'away' && (!D.minStage || stageIdx(s) >= STAGE_ORDER.indexOf(D.minStage)); }
function tripQuote(D, ids) {
  const go = ids.map(simById).filter(Boolean), stay = hh().filter(s => !ids.includes(s.id));
  const days = Math.max(1, Math.ceil(destLen(D) / 1440));
  const babies = stay.filter(s => s.stage === 'bebis'), carers = stay.filter(s => stageIdx(s) >= 2);
  const sitter = babies.length && !carers.length ? 300 * days : 0;
  const pets = (G.pets || []).filter(p => p.state === 'here'), petCost = pets.length && !stay.some(s => stageIdx(s) >= 1) ? 100 * days * pets.length : 0;
  const kids = stay.filter(s => s.stage === 'barn' || s.stage === 'tonaring').length && !carers.length && !stay.some(s => isAdult(s));
  return { go, travel: D.pp * go.length, sitter, petCost, total: D.pp * go.length + sitter + petCost, kidsAlone: kids, days };
}
function bookTrip(destK, ids, auto) {
  const D = DEST[destK], q = tripQuote(D, ids);
  if (!q.go.length) return false;
  if (q.kidsAlone) { if (!auto) toast('Barnen kan inte vara ensamma hemma – ta med dem eller låt en vuxen stanna.', '🧒'); return false; }
  if (G.money < q.total) { if (!auto) { toast('Ni har inte råd med resan.', '💸'); sfx('fail'); } return false; }
  spend(q.total, false);
  const gid = ++G.nid, until = G.t + 30 + destLen(D);
  G.trips = G.trips || {};
  G.trips[gid] = { dest: destK, ids: q.go.map(s => s.id), until, cost: q.total, start: G.t };
  for (const s of q.go) { clearQueue(s); s.vacUntil = until + 60; queue(s, A.trip('resa', { data: { gid, dest: destK, until } }), true); bubble(s, D.e, 3); }
  if (q.sitter) G.sitterUntil = until + 60;
  if (q.petCost) for (const p of G.pets) if (p.state === 'here') { p.state = 'away'; p.pension = until + 30; p.walker = null; p.act = null; p.path = null; }
  logEv(`${q.go.map(s => s.name).join(', ')} åkte till ${D.n}.`);
  if (!auto) toast(`Trevlig resa! ${q.go.length > 1 ? 'Familjen' : q.go[0].name} åker till ${D.n} ${D.e}`, D.e);
  return true;
}
Object.assign(TRIPS, {
  resa: { n: 'Åka på resa', e: '🧳', where: 'på resa', car: 1, fresh: 1, mins: (s, d) => Math.max(20, (d ? d.until : G.t + 60) - G.t),
    home: (s, d) => travelHome(s, d) }
});
// gruppens hemkomst
function travelHome(s, d) {
  if (!d) return; const D = DEST[d.dest], T = G.trips && G.trips[d.gid];
  for (const k in D.eff) s.needs[k] = clamp((D.days ? 55 : s.needs[k]) + D.eff[k], 5, 100);
  if (D.skill) gainSkill(s, D.skill[0], D.skill[1]); if (D.skill2) gainSkill(s, D.skill2[0], D.skill2[1]);
  addMood(s, D.mood); s.vacUntil = 0;
  if (typeof hd === 'function' && D.days) hd(s).ex += 60;
  if (!T || T.done) return;
  T.done = 1;
  travelPostcard(d.gid);
}
function travelPostcard(gid) {
  const T = G.trips && G.trips[gid]; if (!T) return; const D = DEST[T.dest];
  const who = T.ids.map(simById).filter(Boolean);
  const lines = []; const pool = [...D.stories, ...((seasonOf()[0] === 'vinter' ? D.winter : D.summer) || [])].sort(() => Math.random() - .5);
  who.slice(0, 4).forEach((s, i) => lines.push(pool[i % pool.length].replace('{n}', s.name)));
  if (D.souvenir) {
    const [item, ico, label] = D.souvenir;
    const o = placeSouvenir(who[0]); if (o) { o.item = item; o.ico = ico; o.label = label; lines.push(`Med sig hem fick ni: ${label} ${ico}`); }
  }
  delete G.trips[gid];
  logEv(`${who.map(s => s.name).join(', ')} kom hem från ${D.n}. ${lines[0] || ''}`);
  if (typeof chron === 'function' && D.days) chron(D.e, `${who.map(s => s.name).join(', ')} reste till ${D.n}.`, D.big ? 12 : 6);
  if (G.sitterUntil && G.sitterUntil > G.t) G.sitterUntil = 0;
  for (const p of G.pets || []) if (p.pension) { p.pension = 0; p.state = 'here'; const d = frontDoor(); p.x = d[0] + .5; p.y = d[1] - .5; }
  if (QUIET || UI.mode !== 'live' || !$('#modal').hidden) { toast(`Hemma igen från ${D.n}! ${lines[0] || ''}`, D.e); return; }
  setTimeout(() => { if (!$('#modal').hidden || UI.mode !== 'live') { toast(`Hemma igen från ${D.n}! ${lines[0] || ''}`, D.e); return; }
  modal(`<div class="postcard" style="--g1:${D.g[0]};--g2:${D.g[1]}"><div class="pcimg"><span>${D.e}</span><b>Hälsningar från ${esc(D.n)}!</b></div>
    <div class="pcbody"><div class="pcwho" id="pcwho"></div><ul>${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div></div>
    <div class="row end"><button id="ok" class="primary">Skönt att vara hemma!</button></div>`, 'pcard');
  who.forEach(s => $('#pcwho').appendChild(portrait(s, 44)));
  $('#ok').onclick = closeModal; sfx('wish'); }, 60);
}
function placeSouvenir(near) {
  rebuildWorld();
  const p = near ? [Math.floor(near.x), Math.floor(near.y)] : frontDoor();
  if (G.objs.filter(o => o.t === 'souvenir').length >= 8) return null;
  const cand = [];
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (roomAt(x, y) > 0) for (let r = 0; r < 4; r++) if (canPlace('souvenir', x, y, r).ok && usable('souvenir', x, y, r)) cand.push([Math.hypot(x - p[0], y - p[1]) - wallsBehind('souvenir', x, y, r) * 2, x, y, r]);
  cand.sort((a, b) => a[0] - b[0]);
  const d = frontDoor();
  for (const [, x, y, r] of cand.slice(0, 30)) {
    if (Math.hypot(x - d[0], y - d[1]) < 2.2) continue;
    const o = addObj('souvenir', x, y, r); rebuildWorld();
    if (findPath(d[0], d[1], slotAccess(o, OBJ.souvenir.use[0])) && !blocksOthers(o)) return o;
    removeObj(o); rebuildWorld();
  }
  return null;
}

// ---- reseplaneraren ----------------------------------------------------------------------------------
function travelModal() {
  const st = UI.trav || (UI.trav = { dest: null, ids: null });
  const fam = hh().filter(s => s.stage !== 'bebis');
  if (!st.dest) {
    modal(`<h2>🧳 Vart vill ni åka?</h2><p class="sub">Dagsutflykter är man hemma samma dag. På längre resor tar de vuxna semester från jobbet.</p>
      <div class="dests">${Object.entries(DEST).map(([k, D]) => { const open = destOpen(D); return `<button class="dest" data-d="${k}" ${open ? '' : 'disabled'} style="--g1:${D.g[0]};--g2:${D.g[1]}"><span class="de">${D.e}</span><b>${D.n}</b><small>${destLenTxt(D)} · ${D.pp ? kr(D.pp) + '/person' : 'gratis'}</small><small class="dd">${open ? esc(D.d) : 'Stängt den här årstiden'}</small></button>`; }).join('')}</div>
      <div class="row end"><button id="ok">Stäng</button></div>`, 'wide');
    $('#ok').onclick = () => { UI.trav = null; closeModal(); };
    $$('.dest').forEach(b => b.onclick = () => { st.dest = b.dataset.d; const D = DEST[st.dest]; st.ids = fam.filter(s => canTravel(s, D)).map(s => s.id); travelModal(); });
    return;
  }
  const D = DEST[st.dest], q = tripQuote(D, st.ids);
  modal(`<h2>${D.e} ${esc(D.n)}</h2><p class="sub">${esc(D.d)} · ${destLenTxt(D)}</p><h3>Vilka följer med?</h3>
    <div class="tpick">${fam.map(s => { const ok = canTravel(s, D), on = st.ids.includes(s.id); return `<button data-s="${s.id}" class="${on ? 'on' : ''}" ${ok ? '' : 'disabled'}><span class="rp" data-pid="${s.id}"></span>${esc(s.name)}<small>${ok ? (on ? 'Följer med' : 'Stannar hemma') : s.state === 'away' ? tripWhere(s) : 'För liten'}</small></button>`; }).join('')}</div>
    <div class="tsum"><div><span>Resa (${q.go.length} pers.)</span><b>${kr(q.travel)}</b></div>${q.sitter ? `<div><span>👶 Barnvakt</span><b>${kr(q.sitter)}</b></div>` : ''}${q.petCost ? `<div><span>🐾 Djurpensionat</span><b>${kr(q.petCost)}</b></div>` : ''}<div class="tot"><span>Totalt</span><b>${kr(q.total)}</b></div></div>
    ${q.kidsAlone ? '<p class="sub warn">Barnen kan inte stanna ensamma hemma.</p>' : ''}${q.go.some(s => s.job) && D.days ? '<p class="sub">De som jobbar tar semester – inget avdrag på lönen.</p>' : ''}
    <div class="row end"><button id="back">← Andra resmål</button><button id="go" class="primary" ${!q.go.length || q.kidsAlone || G.money < q.total ? 'disabled' : ''}>Boka resan</button></div>`);
  $$('.tpick .rp').forEach(el => { const s = simById(+el.dataset.pid); if (s) el.appendChild(portrait(s, 40)); });
  $$('.tpick [data-s]').forEach(b => b.onclick = () => { const id = +b.dataset.s; st.ids = st.ids.includes(id) ? st.ids.filter(x => x !== id) : [...st.ids, id]; sfx('click'); travelModal(); });
  $('#back').onclick = () => { st.dest = null; travelModal(); };
  $('#go').onclick = () => { if (bookTrip(st.dest, st.ids)) { UI.trav = null; closeModal(); } };
}

// ---- semesterförslag som livshändelse --------------------------------------------------------------
Object.assign(EVENTS, {
  semester: {
    t: 'Dags för semester?', w: 1.3, cd: 8, who: s => isAdult(s) && G.money >= 3500 && hh().filter(x => x.stage !== 'bebis').every(x => x.state !== 'away'),
    text: s => `${s.name} drömmer sig bort. "Vi borde åka iväg allihop!"`,
    opts: [
      { n: 'Fjällstugan', hint: () => kr(tripQuote(DEST.fjall, famIds('fjall')).total), ok: () => G.money >= tripQuote(DEST.fjall, famIds('fjall')).total, w: s => 2 + T(s, 'aktiv') * 2, fn: s => bookTrip('fjall', famIds('fjall'), true) ? 'Packa ryggsäcken – familjen åker till fjällen! 🏔️' : 'Det gick inte att boka just nu.' },
      { n: 'Skärgården', hint: () => kr(tripQuote(DEST.skargard, famIds('skargard')).total), ok: () => G.money >= tripQuote(DEST.skargard, famIds('skargard')).total, w: s => 2 + T(s, 'lat', 'romantisk'), fn: s => bookTrip('skargard', famIds('skargard'), true) ? 'Flytvästar på – nu bär det av ut i skärgården! ⛵' : 'Det gick inte att boka just nu.' },
      { n: 'En dag på nöjesfältet', hint: () => kr(tripQuote(DEST.nojes, famIds('nojes')).total), ok: () => G.money >= tripQuote(DEST.nojes, famIds('nojes')).total, w: s => 2 + (hh().some(x => x.stage === 'barn') ? 3 : 0), fn: s => bookTrip('nojes', famIds('nojes'), true) ? 'Sockervadd och karuseller väntar! 🎢' : 'Det gick inte att boka just nu.' },
      { n: 'Stanna hemma', w: s => 1 + T(s, 'enstoring') * 3 + (G.money < 8000 ? 2 : 0), fn: s => { addMood(s, 'semesterlangtan'); return 'Hemester i trädgården får duga den här gången.'; } }
    ]
  }
});
function famIds(k) { const D = DEST[k]; return hh().filter(s => canTravel(s, D)).map(s => s.id); }
// ---- krokar ---------------------------------------------------------------------------------------
{
  const _job = jobToday;
  jobToday = function (s, t = G.t) { if (s.vacUntil && t < s.vacUntil) return null; return _job(s, t); };
  const _tb = tickBaby;
  tickBaby = function (b, dt) { _tb(b, dt); if (G.sitterUntil && G.t < G.sitterUntil) for (const k in b.needs) b.needs[k] = Math.max(b.needs[k], 70); };
}

// ---- souvenirer ------------------------------------------------------------------------------------
Object.assign(DRAW, {
  souvenir(B, o, D, col) {
    B.box(.18, .18, 0, .64, .64, 30, col, [B.rect('front', .25, .82, .75, .82, 6, 24, shade(col, .12))]);
    B.custom(.18, .18, .64, .64, 30, 52, (c, P) => {
      const [x, y] = P(.5, .5, 30);
      c.save(); c.font = '17px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(o.ico || '🎁', x, y - 1); c.restore();
    });
  }
});
{
  const _om = objMenu;
  objMenu = function (o, sx, sy) { _om(o, sx, sy); if (o.t === 'souvenir' && o.label) { const h = $('#pie .ph'); if (h) h.textContent = o.label; } };
}
