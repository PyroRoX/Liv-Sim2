// ---- Hemmet: slitage och smuts, trädgården lever, grannar knackar på, post och paket ----
const home2 = () => {
  if (!G.home2) G.home2 = { grass: 15, leaves: 0, snow: 0, mail: [], parcels: [], orders: [], deals: null, mailDay: -1, mailAt: 0, errDay: -1, thanks: [], pile: null };
  return G.home2;
};
Object.assign(MOODLETS, {
  smutsigt: { n: 'Det är skitigt hemma', v: -4, emo: 'obekvam', dur: 120 },
  smutsigt_p: { n: 'Står inte ut med smutsen', v: -8, emo: 'spand', dur: 120 },
  rent_hem: { n: 'Skinande rent', v: 4, emo: 'glad', dur: 300 },
  fixare: { n: 'Lagade det själv!', v: 6, emo: 'glad', dur: 360 },
  stot: { n: 'Fick en stöt', v: -4, emo: 'obekvam', dur: 120 },
  nyklippt: { n: 'Nyklippt gräsmatta', v: 4, emo: 'glad', dur: 360 },
  lovhog: { n: 'Hoppade i lövhögen', v: 7, emo: 'glad', dur: 300 },
  snoskottat: { n: 'Snöskottat och klart', v: 3, emo: 'glad', dur: 300 },
  grannmys: { n: 'Trevlig granne', v: 4, emo: 'glad', dur: 360 },
  hjalpsam: { n: 'Hjälpte en granne', v: 5, emo: 'glad', dur: 480 },
  grannbrak: { n: 'Bråkade med grannen', v: -5, emo: 'arg', dur: 240 },
  vykort: { n: 'Fick ett vykort', v: 4, emo: 'glad', dur: 480 },
  paket: { n: 'Paket på posten!', v: 6, emo: 'glad', dur: 360 }
});

// ---- slitage och smuts --------------------------------------------------------------------------------
const DIRT_RATE = { badrum: .35, kok: .25, barn: .15, vardagsrum: .1, sovrum: .08, hobby: .1, dekor: .05, ute: .05 };
const canBreak = o => { const D = OBJ[o.t]; return D && (D.el || (D.it || []).some(i => i === 'toa' || i === 'dusch')); };
const breakWord = o => (OBJ[o.t].it || []).includes('toa') ? 'Det är stopp i toaletten' : (OBJ[o.t].it || []).includes('dusch') ? 'Duschen läcker' : `${OBJ[o.t].n} har gått sönder`;
function breakObj(o, by) {
  o.broken = 1; o.on = 0; worldDirty = true;
  for (const s of G.sims) if (s.cur && s.cur.obj === o.id) { cancelCur(s); bubble(s, '💥', 3); }
  toast(`${breakWord(o)}! Laga själv eller ring reparatören (tryck på den).`, '🔧', by); logEv(`${breakWord(o)}.`); sfx('bell');
}
function wearMinute() {
  for (const s of G.sims) {
    const a = s.cur; if (!a || a.obj == null || a.k !== 'use' || (s.path && s.path.length)) continue;
    const o = objById(a.obj); if (!o || o.broken) continue; const D = OBJ[o.t]; if (!D) continue;
    o.dirt = Math.min(100, (o.dirt || 0) + (DIRT_RATE[D.cat] || .1) * (s.role === 'guest' ? 1.3 : 1) * (hasTrait(s, 'slarvig') ? 1.4 : 1));
    if (canBreak(o) && chance(.00004 * (4 - Math.min(3, lvOf(o.t))) * (hasTrait(s, 'klantig') ? 2 : 1) * (o.dirt > 70 ? 1.5 : 1)) && !G.objs.some(q => q.broken && G.t - (q.brokeAt || 0) < 720)) { o.brokeAt = G.t; breakObj(o, s); }
  }
}
function dirtHour() {
  const dirty = G.objs.filter(o => (o.dirt || 0) >= 70).length;
  if (dirty < 3) return;
  for (const s of hh()) if (present(s) && stageIdx(s) >= 2 && roomAt(Math.floor(s.x), Math.floor(s.y)) > 0 && !hasTrait(s, 'slarvig')) addMood(s, hasTrait(s, 'prydlig') ? 'smutsigt_p' : 'smutsigt');
}
const freeAround = o => aroundTiles(o).filter(([x, y]) => !OCC[y][x]);
A.cleanobj = o => ({ k: 'cleanobj', oid: o.id, n: 'Göra rent: ' + OBJ[o.t].n.split(' ')[0], e: '🧽' });
A.fixobj = o => ({ k: 'fixobj', oid: o.id, n: 'Laga ' + OBJ[o.t].n.split(' ')[0], e: '🔧' });
A.repair = o => ({ k: 'repair', oid: o.id, n: 'Reparera', e: '🔧' });
EXTRA_PH.cleanobj = (s, a) => {
  const o = objById(a.oid); if (!o) return null; const t = freeAround(o); if (!t.length) return null;
  return [{ k: 'walk', goals: t }, { k: 'do', dur: 8 + (o.dirt || 0) / 8, anim: 'use', e: '🧽', faceTo: objCenter(o), eff: { hygien: -.05 },
    end: s2 => { o.dirt = 0; o.shine = G.t; bubble(s2, '✨', 2); if (hasTrait(s2, 'prydlig') || !G.objs.some(x => (x.dirt || 0) >= 50)) addMood(s2, 'rent_hem'); } }];
};
EXTRA_PH.fixobj = (s, a) => {
  const o = objById(a.oid); if (!o || !o.broken) return null; const t = freeAround(o); if (!t.length) return null;
  return [{ k: 'walk', goals: t }, { k: 'do', dur: Math.max(15, 45 - s.skills.logik * 4), anim: 'use', e: '🔧', faceTo: objCenter(o), skill: 'logik', sk: .6, eff: { noje: -.05 },
    end: s2 => {
      const p = clamp(.4 + s2.skills.logik * .08 + T(s2, 'genialisk') * .2 - T(s2, 'klantig') * .2, .1, .97);
      if (chance(p)) { o.broken = 0; worldDirty = true; addMood(s2, 'fixare'); bubble(s2, '🛠️', 3); toast(`${s2.name} lagade ${OBJ[o.t].n.toLowerCase()}!`, '🔧', s2); }
      else if (OBJ[o.t].el && chance(.35)) { addMood(s2, 'stot'); bubble(s2, '⚡', 3); s2.needs.energi = Math.max(0, s2.needs.energi - 8); toast(`Aj! ${s2.name} fick en stöt. Den är fortfarande trasig.`, '⚡', s2); }
      else { bubble(s2, '😤', 3); toast(`${s2.name} kom inte på hur den skulle lagas. Försök igen eller ring reparatören.`, '🔧', s2); }
    } }];
};
EXTRA_PH.repair = (s, a) => {
  const o = objById(a.oid); if (!o) return null; const t = freeAround(o); if (!t.length) return null;
  return [{ k: 'walk', goals: t }, { k: 'do', dur: 20, anim: 'use', e: '🔧', faceTo: objCenter(o), end: () => { o.broken = 0; o.dirt = Math.min(o.dirt || 0, 30); worldDirty = true; toast(`Reparatören har lagat ${OBJ[o.t].n.toLowerCase()}.`, '🔧'); } }];
};
// viktiga saker (toalett, dusch, kyl, spis) lagas av familjen själv efter ett tag om ingen spelare gör något
const vital = o => { const D = OBJ[o.t]; return D && (D.stove || D.draw === 'fridge' || (D.it || []).some(i => i === 'toa' || i === 'dusch')); };
function autoRepair() {
  if (Math.floor(G.t) % 30 || G.sims.some(x => x.service === 'repair')) return;
  const o = G.objs.find(q => q.broken && vital(q) && G.t - (q.brokeAt || 0) > 240); if (!o) return;
  const s = hh().find(x => present(x) && x.state !== 'away' && isAdult(x) && !asleep(x)); if (!s || G.money < 900) return;
  if (G.objs.filter(q => q.broken && vital(q)).length && hourOf() >= 7 && hourOf() < 21) { toast(`${s.name} tröttnade på att vänta och ringde reparatören.`, '📞', s); callRepair(o); }
}
function callRepair(o) {
  if (G.sims.some(x => x.service === 'repair')) { toast('Reparatören är redan på väg.', '🔧'); return; }
  if (!spend(400)) return;
  const n = newSim({ stage: 'vuxen', role: 'service', name: pick(['Reparatören Rolf', 'Reparatören Rut', 'Reparatören Raj']) });
  n.id = ++G.nid; n.x = .5; n.y = SIDEWALK + .5; n.service = 'repair'; G.sims.push(n);
  queue(n, A.repair(o)); queue(n, A.leave());
  toast('Reparatören är på väg (400 kr).', '📞');
}
{
  const _ia = itAllowed;
  itAllowed = function (s, id, o) { if (o && o.broken) return false; return _ia.apply(this, arguments); };
  // menyn på föremål: laga eller göra rent
  const _om = objMenu;
  objMenu = function (o, sx, sy) {
    const sm = showMenu;
    showMenu = function (x, y, title, items) { showMenu = sm; return sm(x, y, title, homeItems(o, items)); };
    try { return _om.apply(this, arguments); } finally { showMenu = sm; }
  };
}
function homeItems(o, items) {
  const s = selSim(), H = home2(), out = [...items], can = s && s.role === 'hh' && stageIdx(s) >= 2;
  if (o.t === 'brevlada' && (H.mail.length || H.parcels.length)) out.unshift({ n: `Hämta posten`, e: '📬', sub: [H.mail.length ? H.mail.length + ' brev' : '', H.parcels.length ? H.parcels.length + ' paket' : ''].filter(Boolean).join(', '), dis: !can, fn: () => queue(s, A.fetchmail()) });
  if (o.broken) {
    return [{ sep: '⚠️ ' + breakWord(o) }, { n: 'Laga själv', e: '🔧', sub: s ? `Logik ${Math.floor(s.skills.logik)}` : '', dis: !can, fn: () => queue(s, A.fixobj(o)) }, { n: 'Ring reparatören', e: '📞', sub: kr(400), fn: () => callRepair(o) },
      ...out.filter(i => !i.sep).map(i => ({ ...i, dis: 1, sub: 'Trasig' }))];
  }
  if ((o.dirt || 0) >= 35 && can) out.unshift({ n: 'Göra rent', e: '🧽', sub: o.dirt >= 70 ? 'Jätteskitigt' : 'Smutsigt', fn: () => queue(s, A.cleanobj(o)) });
  return out;
}

// ---- trädgården ----------------------------------------------------------------------------------------
function gardenHour() {
  const H = home2(), se = seasonOf()[0], wx = G.weather;
  if (se === 'var' || se === 'sommar') H.grass = Math.min(100, H.grass + (wx === 'regn' ? 1.2 : wx === 'sol' ? .7 : .5));
  else if (se === 'host') H.grass = Math.min(100, H.grass + .15);
  if (se === 'host') H.leaves = Math.min(100, H.leaves + (wx === 'regn' ? 1.3 : .9));
  else if (H.leaves > 0) H.leaves = Math.max(0, H.leaves - (se === 'vinter' ? .2 : 1));
  if (wx === 'sno') H.snow = Math.min(100, H.snow + 3.5);
  else if (se !== 'vinter') H.snow = Math.max(0, H.snow - 5);
  else if (wx === 'sol') H.snow = Math.max(0, H.snow - .3);
  if (H.pile && G.t > H.pile.until) H.pile = null;
  if (H.cut && G.t - H.cut > 600) H.cut = 0;
}
const outdoorTile = (x, y) => y < LOT_H && roomAt(x, y) === 0 && !OCC[y][x];
const lawnTile = (x, y) => outdoorTile(x, y) && G.lot.floor[y][x] < 0;
function gardenTiles(kind) {
  const out = [];
  for (let y = 0; y <= SIDEWALK; y++) for (let x = 0; x < W; x++) {
    if (kind === 'skotta') { if ((y === SIDEWALK) || (outdoorTile(x, y) && G.lot.floor[y][x] >= 0)) out.push([x, y]); }
    else if (lawnTile(x, y)) out.push([x, y]);
  }
  return out;
}
const CHORES = {
  klippa: { n: 'Klippa gräset', e: '🌱', need: H => H.grass >= 35, k: 'grass', mood: 'nyklippt', min: 1 },
  kratta: { n: 'Kratta löven', e: '🍂', need: H => H.leaves >= 25, k: 'leaves', mood: null, min: 0 },
  skotta: { n: 'Skotta snö', e: '❄️', need: H => H.snow >= 20, k: 'snow', mood: 'snoskottat', min: 1 },
  hoppa: { n: 'Hoppa i lövhögen', e: '🍁', need: H => !!H.pile, kids: 1 }
};
A.garden = kind => ({ k: 'garden', kind, n: CHORES[kind].n, e: CHORES[kind].e });
EXTRA_PH.garden = (s, a) => {
  const H = home2(), C = CHORES[a.kind];
  if (a.kind === 'hoppa') {
    const P = H.pile; if (!P) return null;
    return [{ k: 'walk', goals: [[P.x, P.y], [P.x + 1, P.y], [P.x - 1, P.y], [P.x, P.y + 1], [P.x, P.y - 1]] },
      { k: 'do', dur: 20, anim: 'dance', e: '🍁', faceTo: [P.x + .5, P.y + .5], eff: { noje: 1.4, hygien: -.08 }, end: s2 => { addMood(s2, 'lovhog'); bubble(s2, '😆', 3); if (H.pile) H.pile.n = (H.pile.n || 0) + 1; } }];
  }
  const tiles = gardenTiles(a.kind); if (!tiles.length) return null;
  // fyra stopp över tomten, från vänster till höger
  tiles.sort((p, q) => p[0] - q[0]); const n = 4, ph = [], v0 = H[C.k];
  for (let i = 0; i < n; i++) {
    const grp = tiles.slice(Math.floor(i * tiles.length / n), Math.floor((i + 1) * tiles.length / n)); if (!grp.length) continue;
    ph.push({ k: 'walk', goals: grp });
    ph.push({ k: 'do', dur: a.kind === 'skotta' ? 9 : 11, anim: a.kind === 'klippa' ? 'walk' : 'use', e: C.e, skill: 'fitness', sk: .3, eff: { energi: -.06, hygien: -.04 },
      start: () => { if (a.kind === 'klippa') H.mower = s.id; },
      end: () => { H[C.k] = Math.max(0, H[C.k] - v0 / n - 1); if (i === n - 1) H[C.k] = 0; } });
  }
  ph.push({ k: 'fn', fn: s2 => {
    H.mower = null; H[C.k] = 0;
    if (C.mood) addMood(s2, C.mood);
    if (a.kind === 'klippa') H.cut = G.t;
    if (a.kind === 'kratta') { const L = gardenTiles('kratta'); const t = L.find(([x, y]) => Math.abs(x - s2.x) + Math.abs(y - s2.y) < 3) || L[0]; if (t) { H.pile = { x: t[0], y: t[1], until: G.t + 2 * 1440 }; toast(`${s2.name} krattade ihop en stor lövhög. Barnen kan hoppa i den!`, '🍂', s2); } }
    bubble(s2, '😊', 2);
  } });
  ph.forEach(p => { if (p.k === 'do') p.onCancel = () => { H.mower = null; }; });
  return ph;
};
function gardenMenu(s, sx, sy, tx, ty) {
  if (!s || s.role !== 'hh' || s.state === 'away' || ty >= LOT_H) return false;
  const H = home2(), items = [];
  for (const [k, C] of Object.entries(CHORES)) {
    if (!C.need(H)) continue;
    if (C.kids ? stageIdx(s) < 1 : stageIdx(s) < (k === 'klippa' ? 2 : 1)) continue;
    items.push({ n: C.n, e: C.e, sub: k === 'hoppa' ? '' : `${Math.round(H[C.k])} %`, fn: () => queue(s, A.garden(k)) });
  }
  if (!items.length) return false;
  items.push({ n: 'Gå hit', e: '👣', fn: () => queue(s, A.go(tx, ty)) });
  showMenu(sx, sy, '🌳 Trädgården', items); return true;
}
// ritas på marken, under allt annat
function gardenGround(c) {
  const H = home2(), se = seasonOf()[0], T = R.time;
  const g = se === 'vinter' ? 0 : H.grass, lv = H.leaves, sn = H.snow;
  if (g < 30 && lv < 6 && sn < 5 && !H.cut) return;
  for (let y = 0; y <= SIDEWALK; y++) for (let x = 0; x < W; x++) {
    const lawn = y < LOT_H && lawnTile(x, y);
    if (lawn && H.cut && G.t - H.cut < 600 && se !== 'vinter') { c.save(); c.globalAlpha = .12 * (1 - (G.t - H.cut) / 600); poly(c, tilePts(x, y), x % 2 ? '#fff' : '#2f6a2a', null); c.restore(); }
    if (lawn && g >= 30) {
      const h0 = hash(x, y * 3 + 1); if (h0 < (g - 30) / 70 * .95) for (let k = 0; k < 3; k++) {
        const px = x + .2 + hash(x + k, y) * .6, py = y + .2 + hash(y + k, x) * .6, [bx, by] = iso(px, py, 0), hh0 = 5 + g * .12 + hash(k, x + y) * 4, sw = Math.sin(T * 1.5 + px) * 1.5;
        c.strokeStyle = shade(se === 'host' ? '#8a9a3e' : '#4f9a3a', hash(k, y) * .2 - .1); c.lineWidth = 1.4; c.beginPath();
        for (const dx of [-2.5, 0, 2.5]) { c.moveTo(bx + dx, by); c.quadraticCurveTo(bx + dx, by - hh0 * .6, bx + dx * 1.6 + sw, by - hh0); } c.stroke();
        if (g > 65 && hash(x * 7 + k, y) < .18) { c.beginPath(); c.arc(bx + sw, by - hh0, 2.4, 0, 7); c.fillStyle = hash(x, k) < .5 ? '#f6d04d' : '#fff'; c.fill(); }
      }
    }
    if (lawn && lv >= 6) {
      const cnt = Math.floor(lv / 25 + hash(x, y + 9) * 2.2); for (let k = 0; k < cnt; k++) {
        const [lx, ly] = iso(x + hash(k, x * 3 + y) , y + hash(y * 5 + k, x), 1); c.beginPath(); c.ellipse(lx, ly, 3.4, 2, hash(k, y) * 3, 0, 7); c.fillStyle = ['#e98a3f', '#d9583a', '#f2b632', '#a0662e'][(x + y + k) % 4]; c.fill();
      }
    }
    if (sn >= 5 && ((y === SIDEWALK) || (y < LOT_H && outdoorTile(x, y) && G.lot.floor[y][x] >= 0))) {
      c.save(); c.globalAlpha = Math.min(.92, sn / 70); poly(c, tilePts(x, y), '#f4f8fb', null);
      for (let k = 0; k < 2; k++) { const [px, py] = iso(x + .25 + hash(x, k) * .5, y + .25 + hash(k, y) * .5, 0); c.beginPath(); c.ellipse(px, py - 2, 9, 4, 0, 0, 7); c.fillStyle = '#ffffff'; c.fill(); }
      c.restore();
    }
  }
}
{
  const _dg = drawGround;
  drawGround = function (c) { _dg.apply(this, arguments); try { if (G && G.lot) gardenGround(c); } catch (e) { } };
}

// ---- grannar knackar på ----------------------------------------------------------------------------------
const ERRANDS = {
  socker: { w: 3, e: '🥣', stage: n => isAdult(n) },
  kakor: { w: 3, e: '🍪', stage: n => isAdult(n) },
  hjalp: { w: 2, e: '🛋️', stage: n => isAdult(n) && n.stage !== 'aldre' },
  insamling: { w: 2, e: '🎟️', stage: n => n.stage === 'barn' || n.stage === 'tonaring' },
  katt: { w: 1.5, e: '🐈', stage: n => isAdult(n) },
  klagomal: { w: 4, e: '😤', stage: n => isAdult(n), ok: () => home2().grass >= 75 || (hood().party && hourOf() >= 21) }
};
A.errand = kind => ({ k: 'errand', kind, n: 'Knacka på', e: '✊' });
EXTRA_PH.errand = (s, a) => {
  const [x, y] = doorTile();
  return [{ k: 'walk', goals: [[x, y], [x - 1, y], [x + 1, y], [x, y + 1]] },
    { k: 'fn', fn: s2 => { errandRing(s2, a.kind); } },
    { k: 'do', until: s2 => !!s2.errDone, max: 40, anim: 'idle', e: ERRANDS[a.kind].e, faceTo: () => [x + .5, y - .5] }];
};
function errandRing(g, kind) {
  sfx('bell'); const host = doorHost();
  if (!host) { g.errDone = 1; bubble(g, '❓', 3); logEv(`${g.name} knackade på, men ingen var hemma.`); return; }
  const id = 'granne_' + kind, x = { gid: g.id, kind: kind === 'klagomal' ? (home2().grass >= 75 ? 'gras' : 'ljud') : null };
  evFire(id, host, x);
  const e = evState().q.find(q => q.id === id && q.x.gid === g.id);
  if (e) { e.exp = G.t + 38; if (G.set.evAuto !== 'alltid' && !quietNow() && $('#modal').hidden) evShow(e); }
  else g.errDone = 1;
}
function errandSpawn(force) {
  const H = home2(); if (!force && (H.errDay === dayOf() || hood().party && hourOf() < 21)) return null;
  if (G.sims.some(x => x.errand) || !doorHost()) return null;
  const K = H.errK || (H.errK = {}), kinds = Object.entries(ERRANDS).filter(([k, E]) => (!E.ok || E.ok()) && (force || K[k] == null || dayOf() - K[k] >= 7));   // samma ärende högst en gång i veckan
  if (!kinds.length) return null;
  let kind = typeof force === 'string' ? force : null;
  if (!kind) { let r = Math.random() * kinds.reduce((a, [, E]) => a + E.w, 0); for (const [k, E] of kinds) { r -= E.w; if (r <= 0) { kind = k; break; } } kind = kind || kinds[0][0]; }
  const pool = G.npcs.filter(n => visible(n) && !atHouse(n) && ERRANDS[kind].stage(n) && !G.sims.some(x => x.id === n.id));
  const me = hh()[0], sc = n => ((G.rels[relKey(me.id, n.id)] || {}).met ? .5 : 0) + (n.id === H.lastErr ? -1 : 0) + Math.random();
  const n = pool.map(n => [n, sc(n)]).sort((a, b) => b[1] - a[1]).map(a => a[0])[0];
  if (!n) return null;
  const g = npcSpawn(n, 'service'); if (!g) return null;
  g.errand = kind; H.errDay = dayOf(); H.lastErr = n.id; K[kind] = dayOf();
  queue(g, A.errand(kind)); queue(g, A.leave());
  return g;
}
const errandGuest = id => { const g = simById(id); return g && g.errand && !g.errDone ? g : null; };
function errandEnd(x, stayIn) {
  const g = simById(x.gid); if (!g) return; g.errDone = 1;
  if (stayIn) { g.role = 'guest'; g.door = 'in'; g.errand = null; g.leaveAt = G.t + 120 + rnd(60); g.q = []; cancelCur(g); const d = frontDoor(); queue(g, A.go(d[0], d[1] - 1)); }
}
const gname = x => { const g = simById(x.gid); return g ? g.name : 'Grannen'; };
const relG = (s, x, v) => { const g = simById(x.gid); if (!g) return; const r = rel(s, g); r.met = 1; r.f = clamp(r.f + v, -100, 100); };
Object.assign(EVENTS, {
  granne_socker: { t: 'Grannen vill låna socker', w: 0, who: () => false,
    text: (s, x) => `${gname(x)} står i dörren med en tom kopp: ”Hej! Jag håller på att baka och har slut på socker. Kan jag låna lite?”`,
    opts: [
      { n: 'Låna ut gärna', w: s => 3 + T(s, 'glad', 'social') * 2, fn: (s, x) => { relG(s, x, 6); addMood(s, 'hjalpsam'); home2().thanks.push({ nid: x.gid, at: G.t + 1200 + rnd(1440) }); errandEnd(x); return `${gname(x)} blev jätteglad och lovade att komma tillbaka med något gott.`; } },
      { n: 'Tyvärr, vi har slut', w: s => .6 + T(s, 'enstoring') * 2, fn: (s, x) => { relG(s, x, -1); errandEnd(x); return `${gname(x)} går vidare till nästa granne.`; } }
    ] },
  granne_kakor: { t: 'Grannen har bakat', w: 0, who: () => false,
    text: (s, x) => `${gname(x)} knackar på med en plåt nybakade chokladkakor: ”Jag bakade alldeles för många. Vill ni ha?”`,
    opts: [
      { n: 'Tacka och smaka', w: s => 3 + T(s, 'matalskare') * 2, fn: (s, x) => { relG(s, x, 5); needAdd(s, 'hunger', 12); addMood(s, 'grannmys'); errandEnd(x); return `Kakorna var ljuvliga! ${s.name} och ${gname(x)} pratade en stund i dörren.`; } },
      { n: 'Bjud in på kaffe', w: s => 2 + T(s, 'social') * 3, fn: (s, x) => { relG(s, x, 8); addMood(s, 'grannmys'); errandEnd(x, true); return `${gname(x)} kommer gärna in på en kopp kaffe.`; } },
      { n: 'Nej tack', w: s => .4 + T(s, 'enstoring') * 2, fn: (s, x) => { relG(s, x, -2); errandEnd(x); return `${gname(x)} ser lite besviken ut.`; } }
    ] },
  granne_hjalp: { t: 'Grannen behöver hjälp', w: 0, who: () => false,
    text: (s, x) => `${gname(x)} ska bära in en tung soffa och behöver ett par starka armar. ”Det tar bara tio minuter!”`,
    opts: [
      { n: 'Hjälpa till', ok: s => isAdult(s) || s.stage === 'tonaring', w: s => 3 + T(s, 'aktiv', 'glad') * 2, fn: (s, x) => { relG(s, x, 10); needAdd(s, 'energi', -12); gainSkill(s, 'fitness', 8); addMood(s, 'hjalpsam'); errandEnd(x); return `${s.name} bar soffan tillsammans med ${gname(x)}. Tungt, men nu är de bättre vänner!`; } },
      { n: 'Inte idag', w: s => .6 + T(s, 'lat') * 3, fn: (s, x) => { relG(s, x, -3); errandEnd(x); return `${gname(x)} får fråga någon annan.`; } }
    ] },
  granne_insamling: { t: 'Insamling till skolresan', w: 0, who: () => false,
    text: (s, x) => `${gname(x)} säljer lotter och kakor för att samla in pengar till klassens skolresa.`,
    opts: [
      { n: 'Köpa för 60 kr', ok: () => G.money >= 60, w: s => 2 + T(s, 'glad', 'social'), fn: (s, x) => { spend(60, false); relG(s, x, 4); needAdd(s, 'hunger', 6); addMood(s, 'hjalpsam'); errandEnd(x); return `${gname(x)} strålar och tackar så mycket!`; } },
      { n: 'Skänka 20 kr', ok: () => G.money >= 20, w: () => 1.5, fn: (s, x) => { spend(20, false); relG(s, x, 2); errandEnd(x); return 'Varje krona hjälper!'; } },
      { n: 'Nej tack', w: s => .5 + T(s, 'enstoring'), fn: (s, x) => { relG(s, x, -1); errandEnd(x); return `${gname(x)} tackar ändå och går vidare.`; } }
    ] },
  granne_katt: { t: 'Katten har rymt', w: 0, who: () => false,
    text: (s, x) => `${gname(x)} ser orolig ut: ”Vår katt Morris har varit borta sedan i morse. Har ni sett en randig katt?”`,
    opts: [
      { n: 'Hjälpa till att leta', w: s => 2.5 + T(s, 'glad', 'social'), fn: (s, x) => { needAdd(s, 'energi', -6); if (chance(.6 + s.skills.charm * .03)) { relG(s, x, 12); addMood(s, 'hjalpsam'); errandEnd(x); return `${s.name} hittade Morris uppe i ett träd bakom huset! ${gname(x)} kramade om båda två.`; } relG(s, x, 4); errandEnd(x); return `De letade länge utan att hitta Morris. På kvällen kom han hem av sig själv, hungrig och nöjd.`; } },
      { n: 'Lova att hålla utkik', w: () => 1.5, fn: (s, x) => { relG(s, x, 1); errandEnd(x); return `${gname(x)} tackar och fortsätter leta.`; } }
    ] },
  granne_klagomal: { t: 'Grannen klagar', w: 0, who: () => false,
    text: (s, x) => x.kind === 'gras' ? `${gname(x)} pekar på er gräsmatta: ”Ert gräs är ju jättelångt! Maskrosorna sprider sig till hela kvarteret.”` : `${gname(x)} står i morgonrock: ”Kan ni dra ner på ljudet? Vissa av oss försöker sova!”`,
    opts: [
      { n: 'Be om ursäkt och lova bättring', w: s => 3 + T(s, 'glad'), fn: (s, x) => { relG(s, x, 1); errandEnd(x); if (x.kind === 'gras' && stageIdx(s) >= 2) queue(s, A.garden('klippa')); return x.kind === 'gras' ? `${s.name} lovar att klippa gräset direkt.` : `${s.name} lovar att det ska bli tystare.`; } },
      { n: 'Muttra ett förlåt', w: () => 1.5, fn: (s, x) => { relG(s, x, -2); errandEnd(x); return `${gname(x)} går därifrån med en suck.`; } },
      { n: 'Säg åt grannen att sköta sitt', w: s => .3 + T(s, 'elak', 'arg') * 3, fn: (s, x) => { relG(s, x, -10); addMood(s, 'grannbrak'); errandEnd(x); return `Det blev ett riktigt gräl i dörren. ${gname(x)} smällde igen grinden.`; } }
    ] }
});
function thanksMinute() {
  const H = home2();
  for (const t of [...H.thanks]) if (G.t >= t.at) {
    H.thanks.splice(H.thanks.indexOf(t), 1);
    const n = npcById(t.nid); const home = hh().filter(present); if (!n || !home.length) continue;
    toast(`${n.name} kom förbi med nybakade kanelbullar som tack för sockret!`, '🥐');
    for (const s of home) { addMood(s, 'grannmys'); needAdd(s, 'hunger', 8); const r = rel(s, n); r.met = 1; r.f = Math.min(100, r.f + 3); }
  }
}

// ---- post och paket ----------------------------------------------------------------------------------------
const mailbox = () => G.objs.find(o => o.t === 'brevlada');
A.mailrun = () => ({ k: 'mailrun', n: 'Dela ut posten', e: '✉️' });
A.fetchmail = () => ({ k: 'fetchmail', n: 'Hämta posten', e: '📬' });
EXTRA_PH.mailrun = (s) => {
  const b = mailbox(), t = b ? freeAround(b) : [doorTile()];
  return [{ k: 'walk', goals: t.length ? t : [doorTile()] }, { k: 'do', dur: 3, anim: 'use', e: '✉️', faceTo: b ? objCenter(b) : null, end: () => deliverMail() }];
};
EXTRA_PH.fetchmail = (s) => {
  const b = mailbox(); if (!b) return null; const t = freeAround(b); if (!t.length) return null;
  return [{ k: 'walk', goals: t }, { k: 'do', dur: 5, anim: 'use', e: '📬', faceTo: objCenter(b), end: s2 => readMail(s2) }];
};
function deliverMail() {
  const H = home2(), d = dayOf(), friends = G.npcs.filter(n => hh().some(s => (G.rels[relKey(s.id, n.id)] || {}).f >= 30));
  if (chance(.7)) {
    const sh = typeof shops === 'function' ? shops().map((u, i) => shopOf(i)).filter(Boolean) : [];
    const T0 = sh.length ? pick(sh) : null;
    H.mail.push({ k: 'reklam', e: '📰', t: T0 ? `Reklamblad från ${T0.n}${shops().some(u => u.phase === 'rea') ? ' – slutrea!' : '.'}` : 'Ett reklamblad om billig el.' });
  }
  if (friends.length && chance(.28)) { const n = pick(friends); H.mail.push({ k: 'vykort', e: '🏖️', nid: n.id, t: `Vykort från ${n.name} ${n.sur}: ”Hälsningar från ${pick(['Gotland', 'fjällen', 'Kreta', 'Skagen', 'Lofoten', 'Paris'])}! Saknar er!”` }); }
  if (chance(.12)) { const amt = pick([100, 150, 200, 300]); H.mail.push({ k: 'brev', e: '💌', amt, t: `Brev från ${pick(['moster Agda', 'farbror Sven', 'gammelfaster Ruth', 'kusin Lisa'])} med ${amt} kr: ”Köp något roligt!”` }); }
  for (const o of [...H.orders]) if (o.day <= d) { H.orders.splice(H.orders.indexOf(o), 1); H.parcels.push({ t: o.t, c: o.c }); }
  H.mailDay = d;
  if ((H.mail.length || H.parcels.length) && hh().some(present)) toast(`Posten har kommit${H.parcels.length ? ` – och ${H.parcels.length === 1 ? 'ett paket' : H.parcels.length + ' paket'}!` : '!'} Tryck på brevlådan för att hämta den.`, '📬');
}
function readMail(s) {
  const H = home2(), lines = [];
  for (const m of H.mail) {
    if (m.k === 'vykort') { addMood(s, 'vykort'); const n = npcById(m.nid); if (n) { const r = rel(s, n); r.f = Math.min(100, r.f + 2); } }
    if (m.k === 'brev' && m.amt) earn(m.amt);
    lines.push(`${m.e} ${m.t}`); logEv(`${s.name} läste posten: ${m.t}`);
  }
  G.inv = G.inv || [];
  for (const p of H.parcels) { G.inv.push({ t: p.t, c: p.c || 0, extra: {} }); lines.push(`📦 ${OBJ[p.t].n} – ligger i förrådet.`); }
  if (H.parcels.length) addMood(s, 'paket');
  H.mail = []; H.parcels = [];
  if (lines.length) modal(`<h2>📬 Posten</h2><div class="news">${lines.map(l => `<div><p>${esc(l)}</p></div>`).join('')}</div><div class="row end"><button id="ok" class="primary">Okej</button></div>`), ($('#ok').onclick = closeModal);
}
function mailMinute() {
  const H = home2(), d = dayOf();
  if (H.mailDay === d || weekday(G.t) === 6) return;
  if (!H.mailAt || Math.floor(H.mailAt / 1440) !== d) H.mailAt = d * 1440 + 10 * 60 + rnd(120);
  if (G.t < H.mailAt || G.sims.some(x => x.service === 'post')) return;
  H.mailDay = d;
  const n = newSim({ stage: 'ung', role: 'service', name: pick(['Brevbäraren Britt', 'Brevbäraren Bosse', 'Brevbäraren Bea']) });
  n.id = ++G.nid; n.x = W - .5; n.y = SIDEWALK + .5; n.service = 'post'; G.sims.push(n);
  queue(n, A.mailrun()); queue(n, A.leave());
}
// nätbutiken: dagens erbjudanden kommer med posten nästa dag
function dealsToday() {
  const H = home2(), d = dayOf();
  if (!H.deals || H.deals.day !== d) {
    const pool = Object.entries(OBJ).filter(([, D]) => !D.nobuy && !D.fixed && D.pr >= 120 && D.pr <= 4000 && D.cols).map(([t]) => t).sort(() => Math.random() - .5);
    H.deals = { day: d, items: pool.slice(0, 4).map(t => ({ t, off: pick([.2, .25, .3, .4]), bought: 0 })) };
  }
  return H.deals.items;
}
function shopModal() {
  const H = home2(), items = dealsToday(), CAT = { kok: '🍳 Kök', badrum: '🛁 Badrum', vardagsrum: '🛋️ Vardagsrum', sovrum: '🛏️ Sovrum', barn: '🧸 Barn', hobby: '🎨 Hobby', dekor: '🪴 Dekor', ute: '🌳 Ute' };
  const rows = items.map((it, i) => { const D = OBJ[it.t], pr = Math.round(D.pr * (1 - it.off) / 10) * 10;
    return `<div class="job"><span class="big">${CAT[D.cat] ? CAT[D.cat].split(' ')[0] : '📦'}</span><div><b>${esc(D.n)}</b><br><small>${CAT[D.cat] || ''} · <s>${kr(D.pr)}</s> <b style="color:#e2553f">${kr(pr)}</b> · −${Math.round(it.off * 100)} %</small></div><button data-buy="${i}" ${it.bought || G.money < pr ? 'disabled' : ''}>${it.bought ? 'Beställd' : 'Beställ'}</button></div>`; }).join('');
  const pend = H.orders.length ? `<p class="sub">📦 På väg: ${H.orders.map(o => esc(OBJ[o.t].n)).join(', ')}</p>` : '';
  modal(`<h2>🛒 Nätbutiken</h2><p class="sub">Dagens erbjudanden – nya varje dag. Paketet kommer med posten nästa dag (ingen post på söndagar).</p><div class="jobs">${rows}</div>${pend}<div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-buy]').forEach(b => b.onclick = () => { const it = items[+b.dataset.buy], D = OBJ[it.t], pr = Math.round(D.pr * (1 - it.off) / 10) * 10; if (!spend(pr)) return; it.bought = 1; H.orders.push({ t: it.t, c: rnd(D.cols.length), day: dayOf() + 1 }); toast(`${D.n} är beställd! Paketet kommer med posten.`, '🛒'); sfx('click'); shopModal(); });
}

// ---- bilder: föremål, brevlåda, paket, gräsklippare och lövhög ---------------------------------------------
function homeOverlay() {
  if (!G || UI.mode !== 'live' || (typeof venueSim !== 'undefined' && venueSim)) return;
  const c = R.c, z = R.cam.z, T = R.time; if (z < .45) return;
  c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); c.textAlign = 'center';
  for (const o of G.objs) {
    if (o.hidden || (!o.broken && (o.dirt || 0) < 60 && !(o.shine && G.t - o.shine < 20))) continue;
    const [cx, cy] = objCenter(o), [sx, sy] = worldToScreen(cx, cy, 60);
    if (sx < -30 || sx > R.cw + 30 || sy < -30 || sy > R.ch + 30) continue;
    if (o.broken) {
      for (let k = 0; k < 3; k++) { const ph = (T * .6 + k / 3) % 1; c.globalAlpha = .55 * (1 - ph); c.beginPath(); c.arc(sx + Math.sin(T * 2 + k) * 5 * z, sy - ph * 30 * z, (5 + ph * 8) * z, 0, 7); c.fillStyle = '#8a8a96'; c.fill(); }
      c.globalAlpha = 1; const k = Math.max(.9, Math.min(1.3, z)), by = sy - 34 * z + Math.sin(T * 4) * 2, r = 13 * k;
      c.beginPath(); c.arc(sx, by, r, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = '#e2553f'; c.stroke();
      c.beginPath(); c.moveTo(sx - 5 * k, by + r - 2); c.lineTo(sx, by + r + 7 * k); c.lineTo(sx + 5 * k, by + r - 2); c.fillStyle = '#fff'; c.fill();
      c.font = `${Math.round(15 * k)}px sans-serif`; c.textBaseline = 'middle'; c.fillText(OBJ[o.t].el ? '⚡' : '💧', sx, by + 1); c.textBaseline = 'alphabetic';
    } else if (o.shine && G.t - o.shine < 20) {
      c.font = `${Math.round(14 * Math.min(1.3, z))}px sans-serif`; c.globalAlpha = .5 + Math.sin(T * 6) * .5; c.fillText('✨', sx + Math.sin(T * 3) * 8, sy); c.globalAlpha = 1;
    } else {
      const n = o.dirt >= 85 ? 3 : 2;
      for (let k = 0; k < n; k++) { const a = T * (2.4 + k * .7) + k * 2, fx = sx + Math.cos(a) * 12 * z, fy = sy + 10 * z + Math.sin(a * 1.3) * 6 * z; c.fillStyle = '#2a2a33'; c.beginPath(); c.arc(fx, fy, 2.2 * Math.max(1, z), 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(fx - 1.5, fy - 1.5, 1.6, 1, 0, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(120,150,60,.55)'; c.lineWidth = 1.6; c.beginPath();
      for (const dx of [-6, 4]) { const bx = sx + dx * z, by = sy + 26 * z; c.moveTo(bx, by); for (let i = 1; i <= 4; i++) c.lineTo(bx + Math.sin(T * 3 + i + dx) * 2.5, by - i * 5 * z); }
      c.stroke();
    }
  }
  const H = home2(), b = mailbox();
  if (b && (H.mail.length || H.parcels.length)) { const [cx, cy] = objCenter(b), [sx, sy] = worldToScreen(cx, cy, 70 + Math.sin(T * 3) * 4); c.font = `${Math.round(18 * Math.min(1.3, z))}px sans-serif`; c.fillText(H.parcels.length ? '📦' : '📬', sx, sy); }
  c.restore();
}
{
  const _r = render;
  render = function () { _r.apply(this, arguments); try { homeOverlay(); } catch (e) { } };
  const _cp = carPrims;
  carPrims = function (list) {
    _cp.apply(this, arguments);
    const H = G.home2; if (!H) return; const ref = { k: 'deco' };
    // paket vid dörren
    if (H.parcels.length) { const [dx, dy] = doorTile(); H.parcels.slice(0, 3).forEach((p, i) => { const x = dx + .55 + (i % 2) * .3, y = dy + .25 + i * .2, zb = i === 2 ? 10 : 0; list.push({ x0: x - .2, x1: x + .2, y0: y - .15, y1: y + .15, z0: 0, z1: zb + 12, ref, draw: c => { drawBox(c, x - .2, y - .15, zb, x + .2, y + .15, zb + 10, '#c9965a', { top: '#d9b07a' }); const [tx, ty] = iso(x, y, zb + 10); c.strokeStyle = '#8a5a3b'; c.lineWidth = 1; c.beginPath(); c.moveTo(tx - 6, ty - 1); c.lineTo(tx + 6, ty + 1); c.stroke(); } }); }); }
    // lövhögen
    if (H.pile) { const { x, y } = H.pile, cx = x + .5, cy = y + .5; list.push({ x0: cx - .6, x1: cx + .6, y0: cy - .5, y1: cy + .5, z0: 0, z1: 18, ref, draw: c => { const [px, py] = iso(cx, cy, 0); for (let k = 0; k < 44; k++) { const a = hash(k, 3) * 7, r = hash(3, k) * 34, lx = px + Math.cos(a) * r, ly = py - 6 + Math.sin(a) * r * .4 - (34 - r) * .5; c.beginPath(); c.ellipse(lx, ly, 4.5, 2.6, a, 0, 7); c.fillStyle = ['#e98a3f', '#d9583a', '#f2b632', '#a0662e'][k % 4]; c.fill(); } } }); }
    // gräsklippare framför den som klipper
    const m = H.mower && simById(H.mower);
    if (m && m.cur && m.cur.k === 'garden') { const d = m.dir || [1, 0], l = Math.hypot(d[0], d[1]) || 1, x = m.x + d[0] / l * .55, y = m.y + d[1] / l * .55; list.push({ x0: x - .25, x1: x + .25, y0: y - .25, y1: y + .25, z0: 0, z1: 14, ref, draw: c => { drawBox(c, x - .22, y - .18, 3, x + .22, y + .18, 11, '#e2553f', { top: '#f26b55' }); for (const [wx, wy] of [[-.2, -.18], [.2, -.18], [-.2, .18], [.2, .18]]) { const [px, py] = iso(x + wx, y + wy, 3); c.beginPath(); c.arc(px, py, 2.6, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); } const a = iso(x - d[0] / l * .2, y - d[1] / l * .2, 11), b = iso(m.x, m.y, 30); c.strokeStyle = '#3b3b48'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); if (Math.sin(R.time * 30) > 0) { c.fillStyle = 'rgba(95,191,111,.8)'; c.fillRect(a[0] - 8, a[1] + 2, 3, 3); } } }); }
  };
}

// ---- telefon, självständighet och tidsstyrning --------------------------------------------------------------
{
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || $('#ph-shop')) return;
    ph.insertAdjacentHTML('beforeend', '<button id="ph-shop"><span>🛒</span>Nätbutiken<small>Nya varor varje dag</small></button>');
    $('#ph-shop').onclick = () => shopModal();
    const broken = G.objs.filter(o => o.broken);
    if (broken.length) { ph.insertAdjacentHTML('beforeend', `<button id="ph-fix"><span>🔧</span>Ring reparatören<small>400 kr · ${broken.length} trasig${broken.length > 1 ? 'a' : ''} sak${broken.length > 1 ? 'er' : ''}</small></button>`); $('#ph-fix').onclick = () => { callRepair(broken[0]); closeModal(); }; }
  };
  // städhjälpen gör nu också rent föremålen
  const _ps = phoneMenu;
  phoneMenu = function () { _ps.apply(this, arguments); const b = $('#ph-clean'); if (b) { const f = b.onclick; b.onclick = () => { const m = G.money; f(); if (G.money < m) for (const o of G.objs) o.dirt = 0; }; } };
  const _ho = hobbyOptions;
  hobbyOptions = function (s, opts) {
    _ho.apply(this, arguments);
    const H = home2(), si = stageIdx(s);
    if (si >= 2) for (const o of G.objs) if ((o.dirt || 0) >= 60 && !o.broken && !o.hidden) opts.push({ sc: (hasTrait(s, 'prydlig') ? 32 : hasTrait(s, 'slarvig') ? 1 : 7) * o.dirt / 100, a: A.cleanobj(o) });
    if (si >= 2 && (H.mail.length || H.parcels.length) && mailbox()) opts.push({ sc: H.parcels.length ? 22 : 9, a: A.fetchmail() });
    if (si >= 2 && G.objs.some(o => o.broken) && (s.skills.logik >= 4 || hasTrait(s, 'genialisk'))) opts.push({ sc: 14, a: A.fixobj(G.objs.find(o => o.broken)) });
    if (si >= 2) for (const k of ['klippa', 'kratta', 'skotta']) if (CHORES[k].need(H) && H[CHORES[k].k] > 55) opts.push({ sc: (hasTrait(s, 'prydlig') ? 16 : hasTrait(s, 'aktiv') ? 9 : 3) + (H[CHORES[k].k] >= 80 ? 10 : 0), a: A.garden(k) });   // vilt: grannarna tittar
    if (H.pile && (s.stage === 'barn' || s.stage === 'tonaring')) opts.push({ sc: s.stage === 'barn' ? 30 : 10, a: A.garden('hoppa') });
  };
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    if (!G) return;
    wearMinute(); mailMinute(); thanksMinute(); autoRepair();
    const m = minOfDay();
    if (m % 60 === 0) { gardenHour(); dirtHour(); }
    const h = hourOf();
    if (((h >= 10 && h < 19) || (hood().party && h >= 21 && h < 23)) && chance(1 / 700)) errandSpawn();
  };
}
