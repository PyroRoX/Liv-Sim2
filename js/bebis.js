/* Liv_Sim 2 – bebistiden (21 dagar, 0–2 år): dygnsrytm, första gångerna, lek på golvet, promenad med vagnen, små stunder och valkort.
   bebisen.bb = { ms: { leende: G.t, ... }, mt: senaste första gången, p: { x, y, x0, y0, lv, til } | null (på golvet), v: id på den som går
   med vagnen, vack: vem som gick upp senast, st: dag för senaste lilla stunden, tand: tänder till, natt } (nytt fält som skapas vid behov).
   Skötseln i spjälsängen (mata, byta, gosa, vagga) ligger kvar i sim.js. */
'use strict';

const BB = { gap: .45, lek: 40, kvar: 50, vagn: 55, sen: 1.2 };   // minst så lång tid (dagar) mellan två första gånger, minuter lek, så länge kan bebisen sitta kvar på golvet, promenaden, dagar tills en försenad händer vid vilken skötsel som helst
// första gångerna: d = tidigast (dagar gammal), vid = vad som sätter igång den (golv = av sig själv på filten), t = beskedet, kan = i fliken
const BB_MIL = [
  { k: 'leende', d: 1, e: '😊', n: 'Första leendet', vid: ['b_gosa', 'b_mata', 'b_lek'], t: (b, s) => `${b.name} log mot ${s.name} för första gången!` },
  { k: 'skratt', d: 2, e: '😄', n: 'Första skrattet', vid: ['b_gosa', 'b_blojor', 'b_lek'], t: (b, s) => `${b.name} skrattade högt för första gången, åt ${s.name}!` },
  { k: 'vander', d: 3, e: '🙃', n: 'Vända sig själv', vid: ['golv', 'b_lek'], t: b => `${b.name} rullade över från mage till rygg för första gången!` },
  { k: 'grot', d: 4, e: '🥣', n: 'Första gröten', vid: ['b_mata'], t: (b, s) => `${s.name} gav ${b.name} gröt för första gången. Det mesta hamnade på hakan.` },
  { k: 'tand', d: 5, e: '🦷', n: 'Första tanden', vid: ['b_mata', 'b_gosa', 'b_vagga'], t: (b, s) => `${s.name} kände något vasst: ${b.name} har fått sin första tand!`, fn: b => { b.bb.tand = G.t + 1440 * 1.2; } },
  { k: 'kryper', d: 6, e: '🐛', n: 'Krypa', vid: ['golv', 'b_lek'], t: (b, s) => `${b.name} kröp för första gången, rakt mot ${s.name}!` },
  { k: 'ord', d: 7.3, e: '💬', n: 'Första ordet', vid: ['b_gosa', 'b_lek', 'b_blojor'], t: (b, s) => `${b.name} sa sitt första ord: "${b.bb.ord}!"`, fn: (b, s) => { b.bb.ord = bbOrd(b, s); }, fore: 1 },
  { k: 'star', d: 8, e: '🧍', n: 'Stå själv', vid: ['golv', 'b_lek'], t: b => `${b.name} reste sig och stod själv för första gången!` },
  { k: 'steg', d: 9, e: '👣', n: 'Första stegen', vid: ['golv', 'b_lek'], t: (b, s) => `${b.name} tog sina första steg, från soffkanten till ${s.name}!`, film: 1 },
  { k: 'dans', d: 11, e: '🎵', n: 'Dansa till musik', vid: ['golv', 'b_lek'], t: b => `${b.name} gungade i takt och klappade händerna för första gången!` },
  { k: 'kram', d: 12.3, e: '🤗', n: 'Ge en egen kram', vid: ['b_gosa', 'b_lek'], t: (b, s) => `${b.name} sträckte ut armarna och kramade ${s.name} för första gången!` },
  { k: 'nej', d: 13.5, e: '😤', n: 'Säga nej', vid: ['b_blojor', 'b_mata', 'b_vagga'], t: (b, s) => `"NEJ!" ${b.name} har lärt sig säga nej för första gången, och sa det till ${s.name}.` },
  { k: 'ritar', d: 15, e: '🖍️', n: 'Första teckningen', vid: ['golv', 'b_lek'], t: b => `${b.name} ritade sin första teckning. Lite av den hamnade på papperet.` },
  { k: 'potta', d: 16.5, e: '🚽', n: 'Använda pottan', vid: ['b_blojor'], t: (b, s) => `${b.name} använde pottan för första gången! ${s.name} jublade.` },
  { k: 'mening', d: 18, e: '🗣️', n: 'Första meningen', vid: ['b_gosa', 'b_lek', 'b_vagga'], t: (b, s) => `${b.name} sa sin första hela mening: "${pick(['Titta, månen!', 'Jag kan själv!', 'Mera saga nu!', 'Var är nallen?'])}"` },
  { k: 'sang', d: 19.5, e: '🎤', n: 'Sjunga en hel sång', vid: ['golv', 'b_lek', 'b_vagga'], t: (b, s) => `${b.name} sjöng en hel sång för första gången, bara för ${s.name}.` }
];
// små stunder, högst en om dagen: från och till (dagar), krav, text
const BB_STUND = [
  { a: 0, z: 5, e: '👃', t: (b, s) => `${s.name} luktade på ${b.name}s huvud. Bästa lukten i världen.` },
  { a: 0, z: 6, e: '🤏', t: (b, s) => `${b.name} höll hårt i ${s.name}s finger och ville inte släppa.` },
  { a: 1, z: 8, e: '🤧', t: b => `${b.name} nös och blev alldeles förvånad över sig själv.` },
  { a: 2, z: 9, e: '🦶', t: b => `${b.name} upptäckte sina egna fötter och tittade på dem länge.` },
  { a: 3, z: 12, e: '🐶', ok: b => bbDjur('hund'), t: b => `${bbDjur('hund').name} slickade ${b.name} på kinden, och ${b.name} tjöt av glädje.` },
  { a: 3, z: 21, e: '🐱', ok: b => bbDjur('katt'), t: b => `${bbDjur('katt').name} lade sig bredvid ${b.name} och spann.` },
  { a: 4, z: 12, e: '🥕', t: (b, s) => `${b.name} smakade morotspuré och prickade ${s.name} mitt på tröjan.` },
  { a: 5, z: 14, e: '🙈', t: (b, s) => `${s.name} lekte tittut. ${b.name} skrattade lika mycket varje gång.` },
  { a: 6, z: 15, e: '📱', ok: b => b.bb.ms.kryper, t: (b, s) => `${b.name} fick tag i ${s.name}s telefon och ringde nästan chefen.` },
  { a: 6, z: 16, e: '📚', ok: b => b.bb.ms.kryper, t: b => `${b.name} drog ut alla böcker ur hyllan, en i taget.` },
  { a: 7, z: 21, e: '🧑‍🤝‍🧑', ok: b => bbSyskon(b), t: b => `${bbSyskon(b).name} byggde torn och ${b.name} välte dem. Båda var nöjda.` },
  { a: 9, z: 18, e: '🧦', ok: b => b.bb.ms.steg, t: b => `${b.name} gömde en strumpa i kylskåpet.` },
  { a: 10, z: 21, e: '🌙', t: (b, s) => `${b.name} pekade på månen genom fönstret och vinkade god natt.` },
  { a: 12, z: 21, e: '🥾', ok: b => b.bb.ms.steg, t: (b, s) => `${b.name} klampade runt i ${s.name}s skor.` },
  { a: 14, z: 21, e: '❓', t: (b, s) => `${b.name} frågade "va e de?" tjugo gånger, och ${s.name} svarade varje gång.` },
  { a: 16, z: 21, e: '🧹', t: (b, s) => `${b.name} hjälpte ${s.name} att städa. Det tog dubbelt så lång tid.` },
  { a: 17, z: 21, e: '🧸', t: b => `${b.name} matade nallen med låtsassoppa.` }
];
Object.assign(MOODLETS, {
  bb_forsta: { n: 'Bebisens första gång', e: '🍼', v: 12, emo: 'glad', dur: 1200 },
  bb_film: { n: 'Fick en film på bebisen', e: '📱', v: 6, emo: 'glad', dur: 600 },
  bb_stund: { n: 'En fin stund med bebisen', e: '🥰', v: 5, emo: 'glad', dur: 360 },
  bb_vackt: { n: 'Väckt av bebisen', e: '😪', v: -4, emo: 'obekvam', dur: 300 },
  bb_sovit: { n: 'Bebisen sov hela natten', e: '😴', v: 6, emo: 'avslappnad', dur: 480 },
  bb_vagn: { n: 'Promenad med vagnen', e: '🌳', v: 6, emo: 'avslappnad', dur: 480 },
  bb_syskon: { n: 'Känner sig bortglömd', e: '🥺', v: -8, emo: 'ledsen', dur: 720 },
  bb_storasyskon: { n: 'Stolt storasyskon', e: '🏅', v: 10, emo: 'glad', dur: 1440 }
});
Object.assign(IT, {
  b_lek: { n: 'Leka på golvet', e: '🧸', special: 'bblek', minStage: 'barn' },
  b_vagn: { n: 'Promenad med vagnen', e: '🌳', special: 'bbvagn', adultTeen: 1 }
});

const bbAll = () => hh().filter(b => b.stage === 'bebis');
const bbNy = b => { const q = b.bb || (b.bb = { ms: {}, mt: -1e9, p: null, v: null, tand: 0 }); if (!q.ms) q.ms = {}; return q; };
const bbSang = b => G.objs.find(o => o.baby === b.id);
const bbSover = b => b.sleepUntil > G.t;
const bbDjur = k => (G.pets || []).find(p => p.kind === k && p.state === 'here');
const bbSyskon = b => hh().find(s => s !== b && ['barn', 'tonaring'].includes(s.stage) && present(s));
const bbVakna = b => hh().filter(s => stageIdx(s) >= 1 && present(s) && s.state === 'here' && !asleep(s) && !(b && b.bb && b.bb.p && simLv(s) !== b.bb.p.lv));
const bbStora = () => hh().filter(s => stageIdx(s) >= 2 && present(s) && s.state === 'here');
const bbNat = h => h >= 19.5 || h < 5.5;
function bbOrd(b, s) { const p = (b.parents || []).includes(s.id), D = (G.pets || [])[0]; return D && chance(.25) ? (D.kind === 'hund' ? 'Vovve' : 'Katt') : p ? (s.g === 'k' ? 'Mamma' : 'Pappa') : chance(.5) ? 'Lampa' : s.name; }

// ---- dygnsrytmen: korta pass som nyfödd, hela natten mot slutet ----------------------------------------------------------
{
  const _tb = tickBaby;
  tickBaby = function (b, dt) {
    _tb.apply(this, arguments);
    const q = bbNy(b), N = b.needs, sov = bbSover(b);
    if (sov) { N.hunger = clamp(N.hunger + .1 * dt, 0, 100); N.hygien = clamp(N.hygien + .07 * dt, 0, 100); if (N.hunger < 10 || N.hygien < 6) b.sleepUntil = 0; }
    else { N.energi = clamp(N.energi - (b.age < 7 ? .1 : .04) * dt, 0, 100); N.noje = clamp((N.noje == null ? 100 : N.noje) - .08 * dt, 0, 100); if (N.noje < 15 || q.tand > G.t) N.socialt = clamp(N.socialt - .05 * dt, 0, 100); }
    const P = q.p; if (P) { if (P.x == null || sov || b.crying && G.t > P.t0 + 5) q.p = null; else bbRor(b, P, dt); }
  };
}
function bbSomna(b) { // en gång var tionde minut
  if (bbSover(b) || b.crying) return; const q = b.bb, N = b.needs, h = hourOf(), a = b.age, tand = q.tand > G.t;
  if (bbNat(h)) {
    if (N.energi > (a < 7 ? 80 : 72) || N.hunger < 40 || N.hygien < 28 || q.p) return;
    const hel = ((h < 5.5 ? 6.4 - h : 30.4 - h) + Math.random() * .8) * 60, d = a < 3 ? 170 + rnd(60) : a < 7 ? 260 + rnd(80) : a < 12 ? 420 : 720;
    b.sleepUntil = G.t + Math.min(hel, tand ? 150 : d); if (h > 12 || q.natt == null) q.natt = 0;
  } else if (N.energi < 42 && N.hunger > 25 && !q.p) b.sleepUntil = G.t + (a < 7 ? 120 : 90);
}
function bbNatt(b) { // bebisen gråter och alla som kan hjälpa sover: någon går upp, turas om
  if (!b.crying || fwLv() === 'av') return; const L = bbStora(), o = bbSang(b); if (!o || !L.length || L.some(s => !asleep(s))) return;
  const F = L.filter(isAdult), K = F.length ? F : L, s = K.find(x => x.id !== b.bb.vack && x.needs.energi > 12) || K[0]; if (!s || s.cur && s.cur.k === 'passout') return;
  const [k, id] = [['hunger', 'b_mata'], ['hygien', 'b_blojor'], ['socialt', 'b_gosa'], ['energi', 'b_vagga']].sort((x, y) => b.needs[x[0]] - b.needs[y[0]])[0];
  b.bb.vack = s.id; b.bb.natt = (b.bb.natt || 0) + 1; cancelCur(s); addMood(s, 'bb_vackt'); bubble(s, '😪', 3);
  if (id !== 'b_vagga') queue(s, A.use(o, 'b_vagga'), true); queue(s, A.use(o, id), true);
}

// ---- första gångerna ------------------------------------------------------------------------------------------------------
function bbForsta(b, s, vid) {
  const q = bbNy(b); if (!s || G.t - q.mt < BB.gap * 1440 || s.role !== 'hh') return false;
  const M = BB_MIL.find(m => !q.ms[m.k] && b.age >= m.d); if (!M) return false;   // en i taget, i ordning
  if (!M.vid.includes(vid) && !(b.age > M.d + BB.sen && vid !== 'golv')) return false;
  if (M.fore) M.fn(b, s); const t = M.t(b, s); q.ms[M.k] = G.t; q.mt = G.t; if (M.fn && !M.fore) M.fn(b, s);
  for (const x of bbVakna(b)) if (x === s || roomAt(Math.floor(x.x), Math.floor(x.y)) === roomAt(Math.floor(s.x), Math.floor(s.y))) addMood(x, 'bb_forsta');
  const r = rel(s, b); r.met = 1; r.f = clamp(r.f + 6, -100, 100);
  memory([s, b], M.e, t, { k: 'liv', at: s, quiet: 1 }); logEv(t); toast(t, M.e, s); bubble(b, M.e, 4); sfx('wish'); emit(s, 'bebis', { id: M.k });
  if (M.film) for (const p of (b.parents || []).map(simById)) if (p && p !== s && !present(p) && p.role === 'hh') { addMood(p, 'bb_film'); toast(`${s.name} skickade en film till ${p.name}.`, '📱', p); }
  return true;
}
function bbStund(b) {
  const q = b.bb, h = hourOf(); if (q.st === dayOf() || h < 9 || h >= 19 || bbSover(b) || b.crying || !chance(.12)) return;
  const F = bbVakna(b).filter(x => !x.cur || x.cur.user === false), s = pick(F.some(isAdult) ? F.filter(isAdult) : F); if (!s) return;
  const L = BB_STUND.map((m, i) => [m, i]).filter(([m, i]) => b.age >= m.a && b.age < m.z && !(q.sett || []).includes(i) && (!m.ok || m.ok(b))); if (!L.length) return;
  const [m, i] = pick(L); q.st = dayOf(); (q.sett = q.sett || []).push(i); addMood(s, 'bb_stund'); bubble(b, m.e, 3); const t = m.t(b, s); toast(t, m.e, s); logEv(t);
}

// ---- lek på golvet: bebisen sitter på filten, kryper och går ---------------------------------------------------------------------
function bbLedig(x, y, lv, rum) { const O = (LVC[lv] || {}).OCC || OCC; return withLv(lv, () => inWalk(x, y) && roomAt(x, y) === rum) && !O[y][x]; }
function bbPlats(o) { // närmaste fria ruta i spjälsängens rum med en fri ruta bredvid sig
  const lv = objLv(o), [cx, cy] = objCenter(o), X = Math.floor(cx), Y = Math.floor(cy), rum = withLv(lv, () => roomAt(X, Y)), d = frontDoor(), L = []; if (!(rum > 0)) return null;
  for (let y = Y - 4; y <= Y + 4; y++) for (let x = X - 4; x <= X + 4; x++) if (y >= 0 && x >= 0 && y < LOT_H && x < W && bbLedig(x, y, lv, rum) && !(x === d[0] && Math.abs(y - d[1]) < 2)) { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => bbLedig(x + a, y + b, lv, rum)).length; if (n) L.push([Math.hypot(x - X, y - Y) - n * .25, x, y]); }
  L.sort((a, b) => a[0] - b[0]); return L.length ? { x: L[0][1] + .5, y: L[0][2] + .5, x0: L[0][1], y0: L[0][2], lv, rum, t0: G.t } : null;
}
const bbSatt = b => b.bb.ms.steg ? 'ga' : b.bb.ms.kryper ? 'kryp' : 'sitt';
function bbRor(b, P, dt) {
  b.x = P.x; b.y = P.y; b.lv = P.lv; b.pose = 'stand'; P.ror = 0; const satt = bbSatt(b); if (satt === 'sitt') return;
  if (P.mx == null) { if (chance(dt * .09)) { const L = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, c]) => [Math.floor(P.x) + a, Math.floor(P.y) + c]).filter(([x, y]) => Math.hypot(x - P.x0, y - P.y0) < 3 && bbLedig(x, y, P.lv, P.rum)); if (L.length) { const [x, y] = pick(L); P.mx = x + .5; P.my = y + .5; } } return; }
  const dx = P.mx - P.x, dy = P.my - P.y, d = Math.hypot(dx, dy), v = (satt === 'ga' ? .38 : .24) * dt; b.dir = [dx, dy]; P.ror = 1;
  if (d <= v) { P.x = P.mx; P.y = P.my; P.mx = null; } else { P.x += dx / d * v; P.y += dy / d * v; }
}
function bbLekFas(s, a, o, b) {
  const q = bbNy(b); if (b.state === 'away') return null; if (!q.p && !bbPlats(o)) { a.failMsg = '⛔'; return null; }
  const i = chooseSlot(s, o); if (i == null) return null;
  const upp = walkUse(s, o, i, { dur: 2, anim: 'use', e: '🧸', end: () => { if (!q.p) q.p = bbPlats(o); b.sleepUntil = 0; } }); if (!upp) return null;
  return [...upp, { k: 'walk', lv: objLv(o), goals: () => { const P = q.p; return P ? [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [Math.floor(P.x) + x, Math.floor(P.y) + y]).filter(([x, y]) => bbLedig(x, y, P.lv, P.rum)) : [[Math.floor(s.x), Math.floor(s.y)]]; } },
    { k: 'do', dur: BB.lek, anim: 'use', e: '🧸', eff: { noje: .35, socialt: .5 }, faceTo: () => q.p ? [q.p.x, q.p.y] : [s.x, s.y + 1], skill: 'kreativitet', sk: .2,
      tick: (s2, a2, dt) => { const P = q.p; if (!P) return; P.til = G.t + BB.kvar; b.needs.noje = clamp(b.needs.noje + dt * 1.8, 0, 100); b.needs.socialt = clamp(b.needs.socialt + dt * .8, 0, 100); s2.dir = [P.x - s2.x, P.y - s2.y]; },
      end: s2 => { const r = rel(s2, b); r.met = 1; r.f = clamp(r.f + 4, -100, 100); bubble(b, '💕', 3); bbForsta(b, s2, 'b_lek'); } }];
}
function bbVagnFas(s, b) {
  if (b.state === 'away' || G.weather === 'storm') return null; const q = bbNy(b);
  return [{ k: 'walk', goals: () => { const d = frontDoor(); return [[d[0], d[1]], [d[0], d[1] + 1]]; } }, { k: 'walk', goals: [[0, SIDEWALK], [W - 1, SIDEWALK]] },
    { k: 'fn', fn: s2 => { s2.state = 'away'; s2.awayKind = 'promenad'; s2.awayStart = G.t; s2.awayUntil = G.t + BB.vagn; s2.bbVagn = b.id; q.p = null; q.v = s2.id; b.state = 'away'; b.awayKind = 'vagn'; b.awayStart = G.t; b.awayUntil = 1e12; clearQueue(s2); } }];
}
function bbHem(b) { b.state = 'here'; b.awayUntil = 0; b.awayKind = null; if (b.bb) b.bb.v = null; }
{
  const _ia = itAllowed;
  itAllowed = function (s, id, o) {
    if ((id === 'b_lek' || id === 'b_vagn') && (!_ia.apply(this, arguments) || s.role !== 'hh' || !(o && o.baby))) return false;
    if (id === 'b_lek') { const b = simById(o.baby); return !!b && b.state !== 'away' && !(b.bb && b.bb.p); }
    if (id === 'b_vagn') { const b = simById(o.baby); return !!b && b.state !== 'away' && G.weather !== 'storm'; }
    return _ia.apply(this, arguments);
  };
  const _bp = buildPhases;
  buildPhases = function (s, a) {
    if (a.it === 'b_lek' || a.it === 'b_vagn') { const o = objById(a.obj), b = o && o.baby && simById(o.baby); return !b ? null : a.it === 'b_lek' ? bbLekFas(s, a, o, b) : bbVagnFas(s, b); }
    const r = _bp.apply(this, arguments);
    if (r && String(a.it).startsWith('b_')) { // skötseln: bebisen lyfts tillbaka till sängen när någon är framme, och kan göra något för första gången
      const o = objById(a.obj), b = o && o.baby && simById(o.baby), f = r[r.length - 1];
      if (b && f && f.k === 'do') { const _s = f.start, _e = f.end; f.start = (...x) => { bbNy(b).p = null; if (_s) _s(...x); }; f.end = (...x) => { if (_e) _e(...x); if (simById(b.id) && b.stage === 'bebis') bbForsta(b, x[0], a.it); }; }
    }
    return r;
  };
  for (const t of ['spjals', 'spjals2']) if (!OBJ[t].it.includes('b_lek')) OBJ[t].it = [...OBJ[t].it, 'b_lek', 'b_vagn'];
  if (typeof ROR_USE === 'object') { ROR_USE.b_lek = 'leka'; }
  const _rh = returnHome;
  returnHome = function (s) {
    const id = s.bbVagn; s.bbVagn = null; const r = _rh.apply(this, arguments); if (!id) return r;
    const b = simById(id); s.needs.noje = clamp(s.needs.noje + 18, 0, 100); addMood(s, 'bb_vagn'); gainSkill(s, 'fitness', 14);
    if (b) { bbHem(b); b.needs.noje = clamp(b.needs.noje + 45, 0, 100); b.needs.socialt = clamp(b.needs.socialt + 25, 0, 100); const q = rel(s, b); q.met = 1; q.f = clamp(q.f + 3, -100, 100); if (b.needs.energi < 65) b.sleepUntil = G.t + 60; toast(`${s.name} och ${b.name} är hemma från promenaden.${bbSover(b) ? ` ${b.name} somnade i vagnen.` : ''}`, '🌳', s); }
    return r;
  };
  const _ho = hobbyOptions;
  hobbyOptions = function (s, opts) {
    _ho.apply(this, arguments); if (s.role !== 'hh' || stageIdx(s) < 1) return;
    for (const b of bbAll()) {
      const o = bbSang(b), h = hourOf(), N = b.needs; if (!o || b.state === 'away' || bbSover(b) || b.crying || h < 7.5 || h >= 19 || Math.min(N.hunger, N.hygien) < 35 || b.age < 1 || G.sims.some(x => x !== s && x.cur && x.cur.obj === o.id)) continue;
      const foralder = (b.parents || []).includes(s.id) ? 8 : 0;
      if (N.noje < 62 && itAllowed(s, 'b_lek', o) && (stageIdx(s) >= 2 || bbStora().length)) opts.push({ sc: (70 - N.noje) * .9 + foralder + T(s, 'glad', 'social') * 4, a: A.use(o, 'b_lek') });
      if (h >= 9 && h < 17 && s.bbVd !== dayOf() && N.noje < 70 && (G.weather === 'sol' || G.weather === 'moln') && s.needs.energi > 40 && itAllowed(s, 'b_vagn', o) && hh().filter(x => x !== s && x !== b && ['barn', 'bebis'].includes(x.stage) && present(x)).length === 0) opts.push({ sc: 20 + foralder + T(s, 'aktiv') * 8, a: A.use(o, 'b_vagn') });
    }
  };
  const _sa = startAction; startAction = function (s, a) { if (a && a.it === 'b_vagn') s.bbVd = dayOf(); return _sa.apply(this, arguments); };
  const _mt = minuteTick;
  minuteTick = function () { const r = _mt.apply(this, arguments); try { if (G && Math.floor(G.t) % 10 === 3) for (const b of bbAll()) bbTick(b); } catch (e) { tyst(e); } return r; };
  const _mh = moveHouse; moveHouse = function () { if (G) for (const b of bbAll()) if (b.bb) b.bb.p = null; return _mh.apply(this, arguments); };
  const _gu = growUp; growUp = function (s) { if (s && s.stage === 'bebis' && s.bb) { if (s.bb.v || s.state === 'away' && s.awayKind === 'vagn') bbHem(s); s.bb.p = null; } return _gu.apply(this, arguments); };
}
function bbTick(b) {
  const q = bbNy(b), P = q.p;
  if (b.state === 'away') { if (b.awayKind === 'vagn') { const v = simById(q.v); if (!v || v.state !== 'away' || v.bbVagn !== b.id) bbHem(b); } return; }
  bbSomna(b); bbNatt(b);
  if (P && (G.t > (P.til || P.t0 + 90) || !bbVakna(b).some(s => stageIdx(s) >= 2) || !bbLedig(Math.floor(P.x), Math.floor(P.y), P.lv, P.rum) || hourOf() >= 20)) q.p = null;
  else if (P && G.t > P.t0 + 12) { const s = bbVakna(b).sort((x, y) => Math.hypot(x.x - P.x, x.y - P.y) - Math.hypot(y.x - P.x, y.y - P.y))[0]; if (s && Math.hypot(s.x - P.x, s.y - P.y) < 5 && chance(.3)) bbForsta(b, s, 'golv'); }
  if (hourOf() >= 7 && hourOf() < 8 && q.nd !== dayOf()) { q.nd = dayOf(); if (b.age >= 3 && !q.natt && q.natt != null) for (const s of bbStora()) if (isAdult(s)) addMood(s, 'bb_sovit'); q.natt = 0; }
  bbStund(b);
}

// ---- valkort ---------------------------------------------------------------------------------------------------------------
const bbKort = (a, z) => bbAll().find(b => b.state !== 'away' && b.age >= a && b.age < z);
const bbForalder = (s, a, z) => { const b = bbKort(a, z); return !!b && isAdult(s) && s.role === 'hh' && ((b.parents || []).includes(s.id) || !(b.parents || []).some(simById)); };
const bbN = (a, z) => (bbKort(a, z) || bbAll()[0] || { name: 'bebisen', needs: {} });
const bbRel = (s, b, f) => { if (!b.id) return; const r = rel(s, b); r.met = 1; r.f = clamp(r.f + f, -100, 100); };
Object.assign(EVENTS, {
  bb_bvc: { t: 'Dags för BVC', w: 9, cd: 30, who: s => bbForalder(s, 2, 9),
    text: () => `${bbN(2, 9).name} ska vägas, mätas och få sin första vaccination på barnavårdscentralen.`,
    opts: [
      { n: 'Gå dit och ställa alla frågor', w: s => 3 + T(s, 'ambitios'), fn: s => { const b = bbN(2, 9); bbRel(s, b, 4); gainSkill(s, 'logik', 25); addMood(s, 'gjorde_ratt'); return `Sköterskan svarade på allt. ${b.name} följer sin kurva fint och grät bara en kort stund.`; } },
      { n: 'Hålla handen och sjunga', w: s => 2 + T(s, 'glad', 'romantisk') * 2, fn: s => { const b = bbN(2, 9); bbRel(s, b, 8); b.needs.socialt = 100; return `${b.name} tittade på ${s.name} hela tiden och märkte knappt sprutan.`; } }
    ] },
  bb_nattvak: { t: 'Bebisen vill inte sova', w: 7, cd: 30, who: s => bbForalder(s, 3, 13),
    text: s => `${bbN(3, 13).name} har varit vaken halva natten, och ${s.name} är så trött att kaffet hamnade i flingorna.`,
    opts: [
      { n: 'Dela upp nätterna', hint: 'Kräver en vuxen till', ok: s => hh().some(x => x !== s && isAdult(x) && present(x)), w: () => 4, fn: s => { const p = hh().find(x => x !== s && isAdult(x) && present(x)), r = rel(s, p); r.f = clamp(r.f + 5, -100, 100); s.needs.energi = clamp(s.needs.energi + 25, 0, 100); return `${s.name} och ${p.name} gör ett schema. Redan att veta vems tur det är hjälper.`; } },
      { n: 'Sova när bebisen sover', w: s => 2 + T(s, 'lat') * 2, fn: s => { s.needs.energi = clamp(s.needs.energi + 35, 0, 100); return 'Disken får vänta. Två timmar på soffan gjorde underverk.'; } },
      { n: 'Ringa BVC om råd', w: s => 2, fn: s => { const b = bbN(3, 13); if (b.id) bbNy(b).tand = 0; b.needs.energi = Math.min(b.needs.energi, 40); return 'Samma sång, samma tid, varje kväll. Rådet lät för enkelt, men det fungerade.'; } }
    ] },
  bb_klader: { t: 'En kasse med bebiskläder', w: 6, cd: 30, who: s => bbForalder(s, 0, 10) && bbGranne(s),
    text: s => `${(bbGranne(s) || { name: 'En granne' }).name} har rensat på vinden och undrar om ni vill ha en kasse med små kläder.`,
    opts: [
      { n: 'Tacka ja', hint: 'Sparar 300 kr', w: () => 4, fn: s => { const n = bbGranne(s); earn(300); if (n) bbRel(s, n, 5); return `Två pyjamasar, en mössa med öron och nästan nya overaller. Det sparade minst 300 kr.`; } },
      { n: 'Tacka ja och bjuda på fika', w: s => 2 + T(s, 'social') * 2, fn: s => { const n = bbGranne(s), b = bbN(0, 10); if (n) bbRel(s, n, 10); s.needs.socialt = clamp(s.needs.socialt + 30, 0, 100); return `${n ? n.name : 'Grannen'} fick hålla ${b.name} hela fikan och ville knappt gå hem.`; } },
      { n: 'Nej tack, vi har så det räcker', w: s => .8 + T(s, 'enstoring'), fn: () => 'Kassen går vidare till någon annan i kvarteret.' }
    ] },
  bb_avundsjuk: { t: 'Ett syskon vill också synas', w: 8, cd: 30, who: s => bbForalder(s, 1, 14) && hh().some(x => x.stage === 'barn' && present(x)),
    text: () => `"Allt handlar om ${bbN(1, 14).name}", säger ${(hh().find(x => x.stage === 'barn') || { name: 'syskonet' }).name} och stirrar ner i golvet.`,
    opts: [
      { n: 'Hitta på något på tu man hand', hint: '150 kr', ok: () => G.money >= 150, w: s => 3 + T(s, 'glad'), fn: s => { const k = hh().find(x => x.stage === 'barn'); spend(150, false); if (!k) return 'Det blev en lugn dag.'; bbRel(s, k, 10); k.needs.noje = 100; k.needs.socialt = 100; return `${s.name} och ${k.name} åt pannkakor på stan, bara de två.`; } },
      { n: 'Låta syskonet hjälpa till', w: () => 3, fn: s => { const k = hh().find(x => x.stage === 'barn'), b = bbN(1, 14); if (!k) return 'Det blev en lugn dag.'; addMood(k, 'bb_storasyskon'); bbRel(k, b, 15); return `${k.name} fick välja pyjamas och hålla flaskan. ${b.name} släppte inte ${k.name} med blicken.`; } },
      { n: 'Säga att det går över', w: s => .8 + T(s, 'slarvig') * 1.5, fn: s => { const k = hh().find(x => x.stage === 'barn'); if (!k) return 'Det blev en lugn dag.'; addMood(k, 'bb_syskon'); bbRel(s, k, -6); return `${k.name} gick in på sitt rum och stängde dörren.`; } }
    ] },
  bb_oppna: { t: 'Öppna förskolan', w: 7, cd: 8, who: s => bbForalder(s, 5, 20) && weekday() >= 1 && weekday() <= 5 && bbGranne(s),
    text: s => `Det är sångstund på öppna förskolan i dag. ${(bbGranne(s) || { name: 'En granne' }).name} brukar vara där.`,
    opts: [
      { n: 'Gå dit och sjunga', w: s => 3 + T(s, 'social', 'glad') * 2 - T(s, 'enstoring'), fn: s => { const n = bbGranne(s), b = bbN(5, 20); if (n) bbRel(s, n, 8); b.needs.noje = 100; b.needs.socialt = 100; s.needs.socialt = clamp(s.needs.socialt + 35, 0, 100); return `Imse Vimse Spindel fyra gånger om. ${b.name} klappade händerna och ${s.name} fick prata med ${n ? n.name : 'andra föräldrar'}.`; } },
      { n: 'Stanna hemma och läsa bok', w: s => 1.5 + T(s, 'enstoring', 'bokmal') * 2, fn: s => { const b = bbN(5, 20); bbRel(s, b, 5); b.needs.noje = clamp((b.needs.noje || 0) + 50, 0, 100); return `Samma pekbok elva gånger. ${b.name} skrattade åt kon varje gång.`; } }
    ] },
  bb_trots: { t: 'Kan själv!', w: 8, cd: 30, who: s => bbForalder(s, 14, 21),
    text: s => `${bbN(14, 21).name} ligger på hallgolvet och vägrar overallen. ${s.name} skulle ha gått för tio minuter sedan.`,
    opts: [
      { n: 'Vänta och låta barnet försöka', w: s => 3 + T(s, 'lat'), fn: s => { const b = bbN(14, 21); bbRel(s, b, 7); return `Det tog en kvart, och overallen satt bak och fram. ${b.name} var stoltast i stan.`; } },
      { n: 'Göra det till en lek', w: s => 2 + T(s, 'glad', 'kreativ') * 2, fn: s => { const b = bbN(14, 21); bbRel(s, b, 5); b.needs.noje = 100; gainSkill(s, 'kreativitet', 25); return `Overallen blev en rymddräkt. Tio, nio, åtta – ut genom dörren!`; } },
      { n: 'Bära ut ett skrikande knyte', w: s => 1 + T(s, 'ambitios') * 1.5, fn: s => { const b = bbN(14, 21); bbRel(s, b, -3); b.needs.socialt = Math.min(b.needs.socialt, 40); return 'Hela kvarteret hörde. En granne nickade förstående.'; } }
    ] }
});
function bbGranne(s) { const L = (G.npcs || []).filter(n => isAdult(n) && !n.resa && rel(s, n).met && rel(s, n).f > 5); return L.length ? L[(dayOf() + s.id) % L.length] : null; }

// ---- fliken: vad bebisen kan och vad som är på väg ----------------------------------------------------------------------------
function bbHtml(b) {
  const q = bbNy(b), K = BB_MIL.filter(m => q.ms[m.k]), N = BB_MIL.find(m => !q.ms[m.k]);
  return `<h4 class="lm-h">🍼 Första gångerna (${K.length} av ${BB_MIL.length})</h4>
    ${N ? `<p class="sub">Nästa: ${N.e} <b>${N.n.toLowerCase()}</b>${b.age < N.d ? `, om ${Math.ceil(N.d - b.age) === 1 ? 'en dag' : 'ca ' + Math.ceil(N.d - b.age) + ' dagar'}` : '. Umgås med bebisen så händer det!'}</p>` : '<p class="sub">Alla första gånger är gjorda!</p>'}
    <div class="log bblog">${K.reverse().map(m => `<div>${m.e} ${m.n}${m.k === 'ord' && q.ord ? `: "${esc(q.ord)}"` : ''} <small>${dateStr(q.ms[m.k])}</small></div>`).join('')}</div>`;
}

// ---- 2D: filten, armar och ben --------------------------------------------------------------------------------------------------
const BB_FILT = ['#f7d9a8', '#bfe3d0', '#c9d6f5'];
{
  const _dr = drawRugs;
  drawRugs = function (c) {
    _dr.apply(this, arguments); if (!G) return;
    for (const b of bbAll()) { const P = b.bb && b.bb.p; if (!P || P.lv !== LV) continue; const x = P.x0 + .5, y = P.y0 + .5, q = (r, z) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, d]) => iso(x + a, y + d, z));
      poly(c, q(.46, .3), BB_FILT[b.id % 3], OUT, 1.3); poly(c, q(.36, .4), null, 'rgba(255,255,255,.8)', 1.6);
      drawBox(c, x + .2, y - .38, .4, x + .34, y - .24, 6, '#e2553f'); drawBox(c, x - .38, y + .2, .4, x - .24, y + .34, 6, '#5a9fd4'); drawBox(c, x + .24, y + .2, .4, x + .36, y + .32, 5, '#f2c14e'); }
  };
  const _db = drawBaby;
  drawBaby = function (c, s, S, skin, hair) {
    const P = !s._ui && s.bb && s.bb.p; if (!P) return _db.apply(this, arguments);
    const satt = bbSatt(s), t = R.time * 9, g = P.ror ? 1 : 0, k = s.dir && s.dir[0] - s.dir[1] < 0 ? -1 : 1, kr = s.g === 'k' ? '#ffc4d8' : '#bcd9f7', w = Math.sin(t) * g;
    const lem = (x, y, r1, r2, f, v = 0) => { c.beginPath(); c.ellipse(x, y, r1, r2, v, 0, 7); c.fillStyle = f; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke(); };
    c.save(); c.scale(S, S);
    if (satt === 'ga') { lem(-4, -3 - Math.max(0, w) * 2.5, 3.4, 4, kr); lem(4, -3 - Math.max(0, -w) * 2.5, 3.4, 4, kr); c.restore(); c.save(); c.translate(0, -4 * S); c.rotate(w * .07); c.save(); c.scale(S, S); lem(-11, -13 + w, 2.6, 3, skin); lem(11, -13 - w, 2.6, 3, skin); c.restore(); }
    else if (satt === 'kryp') { lem(-9 * k, -4 + w, 4.2, 3, kr); lem(-3 * k, -3 - w, 4, 2.8, kr); lem(9 * k, -3 + w * 1.2, 2.8, 2.4, skin); lem(5 * k, -2 - w * 1.2, 2.8, 2.4, skin); c.restore(); c.save(); c.translate(3 * k * S, 0); c.rotate((.12 + w * .04) * k); }
    else { c.restore(); c.save(); c.rotate(Math.sin(R.time * 1.7) * .03); }
    _db.apply(this, arguments);   // skalar och flyttar själv
    if (satt === 'sitt') { lem(-6.5, 9.5, 4.6, 3, kr, .3); lem(6.5, 9.5, 4.6, 3, kr, -.3); const v = Math.sin(R.time * 3) * 1.2; lem(-10.5, 2 + v, 2.4, 2.4, skin); lem(10.5, 2 - v, 2.4, 2.4, skin); }
    c.restore();
  };
}

// ---- 3D ----------------------------------------------------------------------------------------------------------------------------
if (typeof f3Sim === 'function') {
  const _fs = f3Sim;
  f3Sim = function (s) {
    const r = _fs.apply(this, arguments); if (s.stage !== 'bebis') return r;
    const e = F3.sims.get(s.id), P = s.bb && s.bb.p; if (!e || !e.head) return r;
    if (!e.bbL) { const f = s.g === 'k' ? '#ffc4d8' : '#bcd9f7', sk = SKINS[s.look.skin % SKINS.length]; e.bbL = [[-5, f, 3.6], [5, f, 3.6], [-9, sk, 2.6], [9, sk, 2.6]].map(([x, col, rr]) => { const m = f3SMesh(f3SBall(), f3Mat(col), x, 4, 0, rr, rr, rr * 1.2); e.body.add(m); return m; }); }
    const satt = P ? bbSatt(s) : '', w = P && P.ror ? Math.sin(R.time * 9) : 0, L = e.bbL; for (const m of L) m.visible = !!P;
    if (satt === 'kryp') { e.head.position.set(0, 17, 10); L[0].position.set(-5, 4, -6 + w * 2); L[1].position.set(5, 4, -6 - w * 2); L[2].position.set(-5, 3, 9 - w * 2); L[3].position.set(5, 3, 9 + w * 2); }
    else if (satt === 'ga') { e.head.position.set(0, 26, 0); e.body.position.y += 3; L[0].position.set(-4, 2 + Math.max(0, w) * 2, w * 3); L[1].position.set(4, 2 + Math.max(0, -w) * 2, -w * 3); L[2].position.set(-11, 14, 1); L[3].position.set(11, 14, 1); }
    else { e.head.position.set(0, 22, 0); L[0].position.set(-6, 4, 9); L[1].position.set(6, 4, 9); L[2].position.set(-10, 12, 4); L[3].position.set(10, 12, 4); }
    return r;
  };
}
function bbF3() {
  const L = bbAll().filter(b => b.bb && b.bb.p), key = L.map(b => [b.id, b.bb.p.x0, b.bb.p.y0, b.bb.p.lv].join()).join('|');
  if (F3.bbKey === key && F3.bbScen === F3.scene) return; if (F3.bbG) { F3.scene.remove(F3.bbG); F3.bbG = null; } F3.bbKey = key; F3.bbScen = F3.scene; if (!key) return;
  const g = F3.bbG = new THREE.Group(), m = (w, h, d, col, x, y, z) => { const q = new THREE.Mesh(f3Box(w, h, d), f3Mat(col)); q.position.set(x, z + h / 2, y); g.add(q); };
  for (const b of L) { const P = b.bb.p, x = P.x0 + .5, y = P.y0 + .5, z = P.lv * WALL_H / TZ + .008; m(.92, .015, .92, BB_FILT[b.id % 3], x, y, z); m(.13, .13, .13, '#e2553f', x + .27, y - .31, z); m(.13, .13, .13, '#5a9fd4', x - .31, y + .27, z); m(.11, .11, .11, '#f2c14e', x + .3, y + .26, z); }
  F3.scene.add(g);
}
if (typeof f3World === 'function') { const _fw = f3World; f3World = function () { _fw.apply(this, arguments); try { bbF3(); } catch (e) { tyst(e); } }; }
