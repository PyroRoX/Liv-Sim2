/* Liv_Sim 2 – familjen inne i stadens byggnader.
   När någon i familjen är på en plats (klubben, kaféet, parken, ett grannhus …) syns hen i den öppna byggnaden
   i stan: går in genom dörren, går till rätt möbel för det hen gör (dansgolvet, kafébordet, gungan …)
   och folket på platsen står och sitter runt omkring. Platsens meny ligger som en panel bredvid,
   så att man ser byggnaden i stället för ett eget scenfönster. */
'use strict';

// vilka möbler hör till vilken aktivitet (första som finns i byggnaden används)
const INNE_ACT = {
  dansa: ['dansgolv', 'djbord', 'scen'], bar: ['barstol', 'bardisk'], snacks: ['barstol', 'bardisk'],
  fika: ['cafebord', 'stol', 'stol2'], lunch: ['cafebord', 'bank_ute', 'korvkiosk', 'stol'], tidning: ['fatolj', 'fatolj2', 'cafebord', 'stol'],
  promenad: [], leka: ['gunga', 'rutschkana', 'sandlada'], faglar: ['bank_ute', 'damm'], glass: ['glassvagn', 'korvkiosk'],
  dusch_gym: ['dusch', 'dusch2', 'omkladningsskap'], lasa: ['fatolj', 'fatolj2', 'bibliotekshylla', 'stol'], skriva: ['skolbank', 'stol', 'dator', 'dator2'],
  laxor_bib: ['skolbank', 'stol'], shoppa: ['marknadsstand'], blommor: ['marknadsstand', 'blommor'],
  fika_hos: ['stol', 'stol2', 'matbord'], middag_hos: ['stol', 'stol2', 'matbord'], spel_hos: ['soffa', 'soffa2', 'soffa3', 'soffbord'],
  toa: ['toa', 'toa2'], vila: ['bank_ute', 'soffa', 'soffa2', 'soffa3', 'fatolj', 'fatolj2', 'waitbench', 'vantbank', 'barstol', 'stol']
};
const INNE = { pos: new Map() };
const inneB = p => typeof bldAll === 'function' ? bldAll().find(B => B.ref.id === p) : null;
// är figuren framme (inte ute och går eller åker)?
const inneHere = s => s.state === 'away' && s.awayKind === 'stad' && s.trip && s.trip.p && !(typeof TR !== 'undefined' && (TR.peds.some(p => p.fam === s.id) || TR.cars.some(c => c.fam === s.id)));
// möblerna och utomhussakerna i byggnaden
const inneObjs = B => (B.walls === false ? B.oy : [...B.o1, ...(B.oy || [])]) || [];
// en plats vid en möbel: där man sitter/står när man använder den
function inneSlot(o, k) {
  const D = OBJ[o.t], [w, d] = objDims(o);
  if (D.use && D.use.length) {
    const sl = D.use[k % D.use.length], [x, y] = tf(o, ...(sl.p || sl.a)), f = sl.f ? tfDir(o, ...sl.f) : [0, 1];
    return { x, y, dir: f, pose: sl.pose === 'sit' ? 'sit' : 'stand' };
  }
  const [x, y] = tf(o, D.w / 2, D.d + .45); return { x, y, dir: tfDir(o, 0, -1), pose: 'stand' };
}
// en fri punkt i ett rum eller på området (deterministisk per nyckel)
function innePoint(B, key) {
  if (B.walls === false || !B.rooms.length) return { x: B.x + .8 + hash(key, 3) * Math.max(.1, B.w - 1.6), y: B.y + .8 + hash(3, key) * Math.max(.1, B.d - 1.6), dir: [0, 1], pose: 'stand' };
  const big = B.rooms.slice().sort((a, b) => (b.u1 - b.u0) * (b.v1 - b.v0) - (a.u1 - a.u0) * (a.v1 - a.v0))[0];
  return { x: B.x + big.u0 + .6 + hash(key, 5) * Math.max(.1, big.u1 - big.u0 - 1.2), y: B.y + big.v0 + .6 + hash(5, key) * Math.max(.1, big.v1 - big.v0 - 1.2), dir: [0, 1], pose: 'stand' };
}
// var ska figuren vara just nu?
function inneTarget(s, B) {
  const V = s.trip, act = V.act && !V.act.startsWith('soc:') ? V.act : null, objs = inneObjs(B), seed = s.id * 7 + Math.floor((V.actEnd || 0) / 7);
  if (V.leaving) return inneDoor(B);
  if (act) {
    const want = INNE_ACT[act] || [];
    for (const t of want) { const L = objs.filter(o => o.t === t); if (L.length) { const o = L[Math.floor(hash(seed, 11) * L.length)]; return inneSlot(o, s.id); } }
    if (act === 'trana') { const L = objs.filter(o => (OBJ[o.t].it || []).includes('trana')); if (L.length) return inneSlot(L[s.id % L.length], 0); }
  }
  // umgås: stå bredvid personen
  if (V.act && V.act.startsWith('soc:') && V.target) { const n = innePlaceNpc(B, V.target, V); return { x: n.x + .7, y: n.y + .2, dir: [-1, -.2], pose: 'stand' }; }
  return innePoint(B, s.id * 13 + Math.floor(G.t / 20));   // går runt och tittar
}
function inneDoor(B) {
  const dr = B.doors.find(q => q.side === 's');
  return dr ? { x: B.x + dr.at, y: B.y + B.d - .4, dir: [0, 1], pose: 'stand' } : { x: B.x + B.w / 2, y: B.y + B.d - .4, dir: [0, 1], pose: 'stand' };
}
// folket på platsen: en egen plats var, nära möbler som passar platsen
function innePlaceNpc(B, id, V) {
  const objs = inneObjs(B).filter(o => OBJ[o.t].use && !['toa', 'toa2', 'dusch', 'dusch2'].includes(o.t)), i = (V.ppl || []).indexOf(id);
  if (objs.length && hash(id, 2) < .6) { const o = objs[(id * 3 + i) % objs.length]; return inneSlot(o, id + 1); }
  return innePoint(B, id * 31);
}
const INNE_NPC_ANIM = { klubb: n => Math.sin(n.id + R.time * .2) > -.4 ? 'dance' : 'talk', bibliotek: () => 'read', gym: () => 'dance', park: n => n.stage === 'barn' ? 'dance' : 'talk' };

// ---- rita i stan ---------------------------------------------------------------------------------------
function innePrims(list) {
  const seen = new Set(), dt = Math.min(.1, R.time - (INNE.t || R.time)); INNE.t = R.time;
  const speed = 1.6 * Math.max(1, Math.min(3, Math.sqrt(gameRate() || 1)));
  const drawn = new Set();
  for (const s of hh()) {
    if (!inneHere(s)) continue;
    const V = s.trip, B = inneB(V.p); if (!B) continue;
    seen.add(s.id);
    let P = INNE.pos.get(s.id);
    if (!P || P.p !== V.p) { const d = inneDoor(B); P = { p: V.p, x: d.x, y: d.y + .5 }; INNE.pos.set(s.id, P); }
    const T = inneTarget(s, B), dx = T.x - P.x, dy = T.y - P.y, dist = Math.hypot(dx, dy), step = speed * dt;
    const walking = dist > .05;
    if (walking) { const k = Math.min(1, step / dist); P.x += dx * k; P.y += dy * k; P.dir = [dx / dist, dy / dist]; }
    const D = V.act ? (V.act.startsWith('soc:') ? CSOC[V.act.slice(4)] : CACTS[V.act]) : null;
    const anim = walking ? 'walk' : D ? (D.anim === 'walk' ? null : D.anim || 'talk') : null;
    const pose = walking ? 'stand' : T.pose, dir = walking ? P.dir : T.dir;
    inneFig(list, s, P.x, P.y, pose, anim, dir, s.emo, true);
    // folket där familjen är
    if (drawn.has(V.p)) continue; drawn.add(V.p);
    const pk = placeKey(V.p);
    for (const id of V.ppl || []) {
      const n = npcById(id); if (!n) continue;
      const q = innePlaceNpc(B, id, V), soc = V.target === id && V.act && V.act.startsWith('soc:');
      const an = soc ? (V.act === 'soc:dansa_med' ? 'dance' : 'talk') : q.pose === 'sit' ? (D && D.all ? D.anim : 'talk') : (INNE_NPC_ANIM[pk] || (() => 'talk'))(n);
      inneFig(list, n, q.x, q.y, q.pose, an, soc ? [P.x - q.x, P.y - q.y] : q.dir, 'glad', false);
    }
  }
  for (const id of INNE.pos.keys()) if (!seen.has(id)) INNE.pos.delete(id);
}
function inneFig(list, s, x, y, pose, anim, dir, emo, fam) {
  const S = STAGES[s.stage] ? STAGES[s.stage].s : 1, z0 = pose === 'sit' ? 20 : 0;
  const fake = { ...s, pose, anim, dir, carry: null, bub: null, crying: false, sleepUntil: 0, emo: emo || 'glad', gx: 0, gy: 0 };
  list.push({ x0: x - .15, x1: x + .15, y0: y - .15, y1: y + .15, z0, z1: z0 + 64 * S, ref: { k: 'deco' }, draw: c => {
    const [sx, sy] = iso(x, y, z0); drawSim(c, fake, sx, sy, S);
    if (fam && typeof famTag === 'function') famTag(c, x, y, z0 + 64 * S + 22, s.id);
  } });
}
// var figuren är just nu (för kameran)
function innePos(s) { const P = INNE.pos.get(s.id); if (P) return [P.x, P.y]; const B = s.trip && inneB(s.trip.p); return B ? [B.x + B.w / 2, B.y + B.d / 2] : null; }

{
  const _np = neighborPrims;
  neighborPrims = function (list) { _np.apply(this, arguments); try { innePrims(list); } catch (e) { console.warn('inne', e); } };
  // platsens meny som en panel bredvid byggnaden, och kameran åker dit
  const _vo = venueOpen;
  venueOpen = function (id) {
    _vo.apply(this, arguments);
    const el = $('#venue'), s = simById(id); if (!el || !s) return;
    el.classList.add('inline');
    const p = innePos(s);
    if (p && !(typeof GFX !== 'undefined' && GFX.fp)) {
      if (R.cam.z < .8) R.cam.z = .9;
      // figuren hamnar mitt i den del av skärmen som panelen inte täcker
      const [px, py] = iso(p[0], p[1], 30), bx = el.querySelector('.vbox').getBoundingClientRect(), z = R.cam.z, side = innerWidth > 620;
      R.follow = null; R.camT = { x: px + (side ? (bx.width + 16) / 2 / z : 0), y: py + (side ? 0 : (bx.height + 16) / 2 / z) };
    }
    if (!$('#v-scene')) { $('#v-x').insertAdjacentHTML('beforebegin', '<button id="v-scene" title="Visa som eget fönster">🎬</button>'); $('#v-scene').onclick = () => { el.classList.toggle('inline'); }; }
  };
}
