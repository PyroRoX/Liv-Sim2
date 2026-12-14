// ---- Familjens spår: hemmet minns, minnesträd, rykte i stan och stadens historia ----
const spar = () => { if (!G.spar) G.spar = { draws: [], marks: [], trees: [], rep: 0, repLog: [], statues: [], arch: [] }; return G.spar; };
Object.assign(MOODLETS, {
  teckning: { n: 'Fina teckningar på kylen', v: 4, emo: 'glad', dur: 180 },
  nostalgi: { n: 'Fina minnen', v: 6, emo: 'glad', dur: 240 },
  langd: { n: 'Har vuxit!', v: 6, emo: 'glad', dur: 240 },
  tradet: { n: 'Mitt eget träd', v: 5, emo: 'glad', dur: 240 },
  omtyckt: { n: 'Grannarna gillar oss', v: 5, emo: 'glad', dur: 600 },
  skvaller: { n: 'Grannarna skvallrar', v: -5, emo: 'generad', dur: 480 },
  stadensdag: { n: 'Firade stadens dag', v: 10, emo: 'strålande', dur: 600 },
  staty: { n: 'Stolt över släkten', v: 8, emo: 'glad', dur: 600 }
});
const cityAge = (d = dayOf()) => 125 + Math.floor(d / 365);   // fyller år varje 1 juni

// ---- teckningar på kylskåpet ----------------------------------------------------------------------------------------
const MOTIFS = ['🏠', '🌞', '🐶', '🌈', '🦄', '🚗', '🌳', '👪', '🐱', '🚀', '🌸', '⚽', '🦖', '🏰', '🐠'];
const PAPERS = ['#fff', '#fff8d6', '#e3f4ff', '#ffe6ef'];
{
  const _f = DRAW.fridge;
  DRAW.fridge = function (B, o, D, col) {
    _f.apply(this, arguments);
    const S = G && G.spar; if (!S || !S.draws.length) return;
    B.custom(.1, .9, .8, .06, 12, 72, (c, P) => {
      if (!faceVis(o, 'front')) return;
      S.draws.slice(-6).forEach((d, i) => {
        const u = .2 + (i % 3) * .26, z = 58 - Math.floor(i / 3) * 22, tilt = (hash(i, d.d) - .5) * .25;
        const [x, y] = P(u, .935, z); c.save(); c.translate(x, y); c.rotate(tilt);
        c.fillStyle = PAPERS[i % 4]; c.fillRect(-6, -8, 12, 14); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .6; c.strokeRect(-6, -8, 12, 14);
        c.font = '8px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d.e, 0, -1);
        c.fillStyle = ['#e2553f', '#3fa7d6', '#f6d04d', '#5fbf6f'][i % 4]; c.beginPath(); c.arc(0, -8, 1.6, 0, 7); c.fill(); c.restore();
      });
    });
  };
}
IT.teckningar = { n: 'Titta på teckningarna', e: '🖍️', eff: { noje: .5, komfort: .3 }, dur: 6, anim: 'use', minStage: 'barn', ok: () => !!(G.spar && G.spar.draws.length), mood: ['teckning'] };
for (const D of Object.values(OBJ)) if (D.draw === 'fridge' && D.it && !D.it.includes('teckningar')) D.it.push('teckningar');
function drawingsDay() {
  const S = spar();
  for (const s of hh()) {
    if (s.stage !== 'barn' || !present(s) || !chance(.3)) continue;
    S.draws.push({ by: s.name, sid: s.id, e: pick(MOTIFS), d: dayOf() }); if (S.draws.length > 6) S.draws.shift();
    if (chance(.5)) toast(`${s.name} har ritat en teckning som sitter på kylskåpet nu.`, '🖍️', s);
  }
}

// ---- längdmätaren --------------------------------------------------------------------------------------------------------
Object.assign(OBJ, {
  langdmatt: { n: 'Längdmätare', cat: 'dekor', pr: 120, w: 1, d: 1, b: 1, draw: 'growth', cols: ['#f1e2bf', '#c98d5a', '#f4f1ea'], use: STAND_FRONT, it: ['mata_langd'], d2: 'Märk ut hur barnen växer – strecken sitter kvar i alla år.' },
  fotohylla: { n: 'Fotohylla Minnen', cat: 'dekor', pr: 280, w: 1, d: 1, b: 3, draw: 'photos', cols: ['#8a5a3a', '#f4f1ea', '#3b3b48'], use: STAND_FRONT, it: ['foton'], d2: 'Visar familjens senaste minnesbilder i ramar.' }
});
const simH = s => {
  const st = s.stage, p = clamp((s.age || 0) / (STAGES[st] ? STAGES[st].days : 1), 0, 1), adult = 158 + hash(s.id, 3) * 30;
  return Math.round(st === 'bebis' ? 55 + p * 20 : st === 'barn' ? 80 + p * 60 : st === 'tonaring' ? 142 + p * (adult - 142) : adult);
};
function measure(s, quiet) {
  const S = spar(), h = simH(s), last = S.marks.filter(m => m.sid === s.id).slice(-1)[0];
  if (last && (last.h >= h || dayOf() - last.d < 1)) return last;
  S.marks.push({ sid: s.id, name: s.name, h, d: dayOf(), c: lookCol(s).cloth });
  if (!quiet) toast(`${s.name} är ${h} cm lång${last ? ` – ${h - last.h} cm längre än förra gången!` : '!'}`, '📏', s);
  if (!G.objs.some(o => o.t === 'langdmatt') && !(G.inv || []).some(i => i.t === 'langdmatt')) { G.inv = G.inv || []; G.inv.push({ t: 'langdmatt', c: 0, extra: {} }); toast('En längdmätare ligger i förrådet – ställ den någonstans så syns strecken.', '📏'); }
  return null;
}
IT.mata_langd = { n: 'Mäta längden', e: '📏', dur: 4, anim: 'use', minStage: 'barn', ok: s => !s || s.stage === 'barn' || s.stage === 'tonaring', done: s => { const was = measure(s); if (!was) addMood(s, 'langd'); else toast(`${s.name} har inte vuxit sedan sist (${was.h} cm).`, '📏', s); } };
DRAW.growth = function (B, o, D, col) {
  B.box(.36, .62, 0, .28, .1, 104, col);
  B.custom(.36, .62, .28, .14, 0, 108, (c, P) => {
    if (!faceVis(o, 'front')) return;
    c.strokeStyle = '#8a5a3a'; c.lineWidth = .8;
    for (let cm = 60; cm <= 190; cm += 10) { const a = P(.36, .725, cm * .52), b = P(cm % 50 ? .44 : .5, .725, cm * .52); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    const S = G.spar; if (!S) return;
    S.marks.slice(-14).forEach((m, i) => {
      const a = P(.4, .725, m.h * .52), b = P(.64, .725, m.h * .52); c.strokeStyle = m.c || '#e2553f'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      c.font = 'bold 7px Nunito,sans-serif'; c.fillStyle = m.c || '#e2553f'; c.textAlign = 'left'; c.fillText(m.name[0], b[0] + 1.5, b[1] + 2.5);
      void i;
    });
  });
};

// ---- fotohyllan med riktiga minnesbilder -----------------------------------------------------------------------------------
const IMGC = new Map();
const imgOf = src => { if (!src) return null; let im = IMGC.get(src); if (!im) { im = new Image(); im.src = src; IMGC.set(src, im); if (IMGC.size > 12) IMGC.delete(IMGC.keys().next().value); } return im.complete && im.naturalWidth ? im : null; };
IT.foton = { n: 'Titta på familjefotona', e: '🖼️', eff: { noje: .45, komfort: .4 }, dur: 12, auto: 1, anim: 'use', minStage: 'barn', mood: ['nostalgi'] };
DRAW.photos = function (B, o, D, col) {
  B.box(.08, .3, 0, .84, .5, 30, col, [B.rect('front', .14, .8, .48, .8, 5, 25, shade(col, .1)), B.rect('front', .52, .8, .86, .8, 5, 25, shade(col, .1))]);
  B.custom(.1, .32, .8, .46, 30, 70, (c, P) => {
    const ph = (typeof mems === 'function' ? mems() : []).filter(m => m.snap).slice(-3);
    [[.25, .5, 1], [.5, .45, 1.25], [.75, .52, 1]].forEach(([u, v, k], i) => {
      const [x, y] = P(u, v, 30), w = 13 * k, h = 11 * k, m = ph[ph.length - 1 - i];
      c.fillStyle = ['#c9a23a', '#3b3b48', '#f4f1ea'][i]; c.fillRect(x - w / 2 - 2, y - h - 4, w + 4, h + 4); c.strokeStyle = OUT; c.lineWidth = .8; c.strokeRect(x - w / 2 - 2, y - h - 4, w + 4, h + 4);
      const im = m && imgOf(m.snap);
      if (im) c.drawImage(im, 16, 8, 96, 80, x - w / 2, y - h - 2, w, h);
      else { c.fillStyle = '#bfe0ff'; c.fillRect(x - w / 2, y - h - 2, w, h); c.fillStyle = '#5fbf6f'; c.fillRect(x - w / 2, y - 6, w, 4); c.fillStyle = '#e2553f'; c.beginPath(); c.arc(x - 2, y - h + 3, 2, 0, 7); c.arc(x + 3, y - h + 4, 2, 0, 7); c.fill(); }
    });
  });
};

// ---- minnesträd ----------------------------------------------------------------------------------------------------------------
function treeSpot() {
  const S = spar(), used = S.trees.map(t => [Math.floor(t.x), Math.floor(t.y)]), cand = [];
  for (let y = 0; y < LOT_H - 1; y++) for (let x = 0; x < W; x++) {
    if (roomAt(x, y) !== 0 || OCC[y][x] || G.lot.floor[y][x] >= 0) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (yy >= 0 && yy < LOT_H && xx >= 0 && xx < W && (roomAt(xx, yy) > 0 || OCC[yy][xx])) near = true; }
    if (near || used.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 3)) continue;
    cand.push([(LOT_H - y) * .7 + Math.min(x, W - 1 - x) * .25 + hash(x, y) * 1.5, x, y]);
  }
  cand.sort((a, b) => a[0] - b[0]); return cand.length ? [cand[0][1] + .5, cand[0][2] + .5] : null;
}
function plantTree(s, quiet) {
  const S = spar(); if (S.trees.some(t => t.sid === s.id)) return null;
  const sp = treeSpot(); if (!sp) { if (!quiet) toast('Det finns ingen ledig gräsmatta att plantera på.', '🌱'); return null; }
  const t = { sid: s.id, name: s.name, d: dayOf(), x: sp[0], y: sp[1], k: hash(s.id, 5) > .6 ? 1 : 0 }; S.trees.push(t);
  if (!quiet) toast(`🌱 Familjen planterade ett träd för ${s.name} i trädgården. Det kommer att växa i många år.`, '🌱', s);
  logEv(`🌱 Ett träd planterades för ${s.name}.`); if (typeof chron === 'function') chron('🌱', `Ett träd planterades för ${s.name}.`, 2, s.id);
  worldDirty = true; return t;
}
const treeG = t => clamp((dayOf() - t.d) / 40, 0, 1);
const treeM = t => (.4 + treeG(t) * 6.5).toFixed(1).replace('.', ',');
A.plantera = (sid) => ({ k: 'plantera', n: 'Plantera ett träd', e: '🌱', sid });
EXTRA_PH.plantera = (s, a) => {
  const sp = treeSpot(); if (!sp) return null; const tx = Math.floor(sp[0]), ty = Math.floor(sp[1]);
  return [{ k: 'walk', goals: [[tx, ty + 1], [tx + 1, ty], [tx - 1, ty], [tx, ty - 1]].filter(([x, y]) => y >= 0 && y < LOT_H && x >= 0 && x < W && !OCC[y][x]) },
    { k: 'do', dur: 25, anim: 'garden', e: '🌱', faceTo: sp, start: () => spend(250, false), end: s2 => { const who = simById(a.sid); if (who && plantTree(who)) { addMood(s2, 'tradet'); emit(s2, 'it', { id: 'plantera' }); } } }];
};
function treePrims(list) {
  const S = G.spar; if (!S) return;
  for (const t of S.trees) {
    const g = treeG(t), { x, y } = t;
    list.push({ x0: x - .3, x1: x + .3, y0: y - .3, y1: y + .3, z0: 0, z1: 30 + g * 70, ref: { k: 'deco' }, draw: c => {
      if (g < .15) {
        const [sx, sy] = iso(x, y, 0), h = 14 + g * 80; c.strokeStyle = '#b5946a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx + 4, sy); c.lineTo(sx + 4, sy - h - 4); c.stroke();
        c.strokeStyle = '#6b4a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, sy - h); c.stroke();
        if (seasonOf()[0] !== 'vinter') for (const [dx, dy] of [[-4, -h], [4, -h + 3], [-3, -h + 7], [3, -h - 3]]) { c.beginPath(); c.ellipse(sx + dx, sy + dy, 3.5, 2, dx * .1, 0, 7); c.fillStyle = seasonOf()[0] === 'host' ? '#e98a3f' : '#5fbf6f'; c.fill(); }
      } else tree(c, x, y, .3 + g * .95, t.k);
      // namnskylt
      const [px, py] = iso(x + .35, y + .35, 0); c.fillStyle = '#6b4a2a'; c.fillRect(px - .8, py - 9, 1.6, 9); c.fillStyle = '#e9d3a6'; c.fillRect(px - 9, py - 15, 18, 7); c.strokeStyle = OUT; c.lineWidth = .7; c.strokeRect(px - 9, py - 15, 18, 7);
      c.font = 'bold 5px Nunito,sans-serif'; c.fillStyle = '#3b2a1a'; c.textAlign = 'center'; c.fillText(t.name.slice(0, 8), px, py - 9.6);
    } });
  }
}

// ---- rykte i stan ----------------------------------------------------------------------------------------------------------------
const REP_LV = [[60, 'Stadens favoriter', '🌟'], [30, 'Omtyckta grannar', '😊'], [10, 'Trevliga typer', '🙂'], [-10, 'Helt vanliga', '😐'], [-30, 'Lite omtalade', '🤨'], [-60, 'Ökända på gatan', '🙄'], [-101, 'Stadens skandalfamilj', '😱']];
const repLv = (v = spar().rep) => REP_LV.find(r => v >= r[0]);
function repAdd(v, why) {
  const S = spar(), was = repLv()[1]; S.rep = clamp(S.rep + v, -100, 100);
  S.repLog.unshift({ d: dayOf(), v, why }); if (S.repLog.length > 12) S.repLog.length = 12;
  const now = repLv(); if (now[1] !== was && hh().some(present)) { toast(`${now[2]} Ryktet i stan: familjen ${G.name} är nu ”${now[1]}”.`, now[2]); for (const s of hh()) if (present(s) && isAdult(s)) addMood(s, v > 0 ? 'omtyckt' : 'skvaller'); }
}
function repDay() {
  const S = spar(), H = typeof home2 === 'function' ? home2() : null, C = G.ford && G.ford.car;
  if (H && H.grass >= 85 && seasonOf()[0] !== 'vinter') repAdd(-.5, 'Gräsmattan växer vilt');
  if (H && H.snow >= 60) repAdd(-.5, 'Oskottad trottoar');
  const pretty = G.objs.filter(o => OBJ[o.t] && OBJ[o.t].cat === 'ute' && !OBJ[o.t].fixed && (OBJ[o.t].b || 0) >= 2 && roomAt(o.x, o.y) === 0).length; if (pretty >= 5 && chance(.4)) repAdd(.5, 'Fin trädgård');
  if (C && C.dirt > 80) repAdd(-.5, 'Lerig bil på gatan');
  if (C && /^sport/.test(C.m) && chance(.3)) repAdd(.5, 'Flott bil');
  for (const s of hh()) { if (s.job && s.job.lvl >= (s.topLvl || 0)) { s.topLvl = s.job.lvl; s.topJob = CAREERS[s.job.c].t[s.job.lvl]; } if (s.school && s.school.perf >= 85 && chance(.3)) repAdd(.5, `${s.name} har toppbetyg`); if (s.job && s.job.lvl >= 4 && chance(.2)) repAdd(.5, `${s.name} är ${CAREERS[s.job.c].t[s.job.lvl].toLowerCase()}`); }
  S.rep *= .97;
  // ett gott rykte ger nya vänner
  if (S.rep > 35 && chance(.4)) { const s = pick(hh().filter(o => isAdult(o))), n = pick(G.npcs || []); if (s && n) { const r = rel(s, n); r.f = Math.min(100, r.f + 2); } }
}
{
  const _er = evResolve;
  evResolve = function (e, i) {
    const g = e && e.x && e.x.gid != null ? simById(e.x.gid) : null, s = e && simById(e.sid), before = g && s ? (G.rels[relKey(s.id, g.id)] || {}).f || 0 : null;
    const r = _er.apply(this, arguments);
    try { if (before != null && /^granne_/.test(e.id)) { const after = (G.rels[relKey(s.id, g.id)] || {}).f || 0; if (after > before) repAdd(2, `Hjälpte ${g.name}`); else if (after < before) repAdd(-2, `Nobbade ${g.name}`); } } catch (er) { }
    return r;
  };
  if (typeof startAct === 'function') { const _sa = startAct; startAct = function (s, id) { const r = _sa.apply(this, arguments); if (id === 'volontar') repAdd(3, `${s.name} var volontär i skolan`); return r; }; }
  if (typeof fireOut === 'function') { const _fo = fireOut; fireOut = function (pro) { _fo.apply(this, arguments); repAdd(pro ? -3 : 1, pro ? 'Brandkåren hos er' : 'Släckte branden själv'); }; }
  if (typeof brottArrest === 'function') { const _ba = brottArrest; brottArrest = function () { _ba.apply(this, arguments); repAdd(2, 'Tjuven greps hos er'); }; }
  const _pw = pedWhat;
  pedWhat = function (n, kind) { const t = _pw.apply(this, arguments), v = G && G.spar ? G.spar.rep : 0; return t + (v > 30 ? ' · vinkar glatt åt er' : v < -30 ? ' · viskar om er' : ''); };
}
function repOverlay() {
  const S = G && G.spar; if (!S || Math.abs(S.rep) < 25 || UI.mode !== 'live' || !FL || !FL.peds) return;
  const c = R.c, slot = Math.floor(R.time / 3); c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  FL.peds.forEach((p, i) => {
    if (hash(slot, i * 3 + 1) > .25) return; const [wx, wy] = screenToWorld(p.sx, p.sy); if (wx < -12 || wx > 30 || wy < -8 || wy > 30) return;
    const e = S.rep > 0 ? ['👋', '😊', '👍'][i % 3] : ['🙄', '🤫', '😒'][i % 3], z = R.cam.z, bx = p.sx, by = p.sy - 34 * z;
    c.beginPath(); c.arc(bx, by, 9, 0, 7); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
    c.font = '11px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, bx, by + 1);
  });
  c.restore();
}
function repModal() {
  const S = spar(), L = repLv(), pct = Math.round((S.rep + 100) / 2);
  modal(`<h2>${L[2]} Rykte i stan</h2><p class="sub">Vad grannarna säger om familjen ${esc(G.name)}: <b>${esc(L[1])}</b></p>
    <div class="rep-bar"><i style="left:${pct}%"></i></div>
    <div class="news">${S.repLog.length ? S.repLog.map(r => `<div><p>${r.v > 0 ? '👍' : '👎'} ${esc(r.why)} <small>· dag ${r.d + 1}</small></p></div>`).join('') : '<div><p>Ingen har sagt något särskilt om er ännu.</p></div>'}</div>
    <p class="sub">Hjälp grannarna, håll gräsmattan klippt och var volontär i skolan så blir ni omtyckta. Ett gott rykte ger nya vänner.</p>
    <div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
}

// ---- stadens historia: arkiv, statyer och stadens dag ---------------------------------------------------------------------------
{
  const _nw = news;
  news = function (e, t) { _nw.apply(this, arguments); try { const S = spar(); if (!S.arch.some(a => a.d === dayOf() && a.t === t)) { S.arch.push({ d: dayOf(), e, t }); if (S.arch.length > 400) S.arch.splice(0, S.arch.length - 400); } } catch (er) { } };
}
const fameOf = s => { const top = Math.max(s.topLvl || 0, s.job ? s.job.lvl : 0), sk = Object.values(s.skills || {}); return (top >= 5 ? 2 : top >= 4 ? 1 : 0) + (sk.some(v => v >= 10) ? 1 : 0) + (sk.filter(v => v >= 9).length >= 3 ? 1 : 0); };
function fameWhy(s) {
  if (s.job && s.job.lvl >= 4) return `${CAREERS[s.job.c].t[s.job.lvl]}`; if ((s.topLvl || 0) >= 4 && s.topJob) return s.topJob;
  const [k] = typeof bestSkill === 'function' ? bestSkill(s) : [null]; const SK = typeof SKILLS !== 'undefined' ? SKILLS.find(x => x[0] === k) : null;
  return SK ? `Mästare i ${String(SK[1]).toLowerCase()}` : 'Älskad invånare';
}
if (typeof legacyDeath === 'function') {
  const _ld = legacyDeath;
  legacyDeath = function (s) {
    try { if (s && fameOf(s) >= 2) { const S = spar(); S.statues.push({ name: s.name, sur: G.name, why: fameWhy(s), d: dayOf(), look: lookCol(s) }); news('🗽', `Staden reser en staty i parken till minne av ${s.name} ${G.name} – ${fameWhy(s).toLowerCase()}.`); toast(`🗽 Staden hedrar ${s.name} med en staty i stadsparken.`, '🗽'); for (const o of hh()) if (o !== s && present(o)) addMood(o, 'staty'); } } catch (e) { }
    return _ld.apply(this, arguments);
  };
}
if (typeof legacyBirth === 'function') { const _lb = legacyBirth; legacyBirth = function (b) { _lb.apply(this, arguments); try { if (b && b.role === 'hh') plantTree(b); } catch (e) { } }; }
if (typeof legacyGrowUp === 'function') { const _lg = legacyGrowUp; legacyGrowUp = function (s) { _lg.apply(this, arguments); try { if (s && (s.stage === 'barn' || s.stage === 'tonaring')) measure(s, true); } catch (e) { } }; }
const STATUE_SPOTS = [[6.2, 11.6], [4.2, 10.8], [7.9, 12.8], [3.2, 12.6], [8.6, 11]];
const FOUNDER = { name: 'Agnes', sur: 'Lindqvist', why: 'Stadens grundare', d: -1, look: { cloth: '#7fa69a', skin: '#7fa69a', hair: '#7fa69a' } };
function statueDraw(c, x, y, st, k) {
  drawBox(c, x - .45, y - .45, 0, x + .45, y + .45, 22, '#b9b2a6', { top: '#cfc8bc' });
  const br = '#9c7a3c';
  c.save(); c.translate(0, -22); person(c, x, y, k, 0, { s: 2.1, cloth: br, skin: shade(br, .1), hair: shade(br, -.12) }); c.restore();
  const [px, py] = iso(x, y + .46, 12); c.fillStyle = '#c9a23a'; c.fillRect(px - 15, py - 5, 30, 9); c.strokeStyle = OUT; c.lineWidth = .7; c.strokeRect(px - 15, py - 5, 30, 9);
  c.font = 'bold 5px Nunito,sans-serif'; c.fillStyle = '#3b2a1a'; c.textAlign = 'center'; c.fillText(`${st.name} ${st.sur}`.slice(0, 16), px, py + 1.5);
}
function historyPrims(list) {
  const S = G.spar, P = PLACES.park, ref = { k: 'place', id: 'park' };
  (S ? S.statues : []).slice(-STATUE_SPOTS.length).forEach((st, i) => { const x = P.x + STATUE_SPOTS[i][0], y = P.y + STATUE_SPOTS[i][1]; P1(list, ref, x - .45, y - .45, x + .45, y + .45, 90, c => statueDraw(c, x, y, st, i + 3)); });
  // stadens dag: flaggspel över torget
  if (typeof evToday === 'function' && CITY_EVENTS.stadensdag && evToday('stadensdag')) {
    const T0 = PLACES.torg, r2 = { k: 'place', id: 'torg' };
    for (const [a, b] of [[[T0.x + .5, T0.y + .5], [T0.x + T0.w - .5, T0.y + T0.d - .5]], [[T0.x + .5, T0.y + T0.d - .5], [T0.x + T0.w - .5, T0.y + .5]]]) {
      P1(list, r2, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), 120, c => {
        const p0 = iso(a[0], a[1], 95), p1 = iso(b[0], b[1], 95); c.strokeStyle = '#3b3b48'; c.lineWidth = 1; c.beginPath(); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 30, p1[0], p1[1]); c.stroke();
        for (let k = 1; k < 24; k++) { const u = k / 24, mx = (1 - u) * (1 - u) * p0[0] + 2 * u * (1 - u) * (p0[0] + p1[0]) / 2 + u * u * p1[0], my = (1 - u) * (1 - u) * p0[1] + 2 * u * (1 - u) * ((p0[1] + p1[1]) / 2 + 30) + u * u * p1[1], sw = Math.sin(R.time * 3 + k) * 1.5; c.beginPath(); c.moveTo(mx - 4, my); c.lineTo(mx + 4, my); c.lineTo(mx + sw, my + 10); c.closePath(); c.fillStyle = k % 2 ? '#3fa7d6' : '#f6d04d'; c.fill(); }
      });
    }
  }
}
// grundarstatyn på torget får en skylt
function founderPlaque(list) { const T0 = PLACES.torg, x = T0.x + 7.5, y = T0.y + 8.1; P1(list, { k: 'place', id: 'torg' }, x - .3, y - .1, x + .3, y + .1, 20, c => { const [px, py] = iso(x, y, 10); c.fillStyle = '#c9a23a'; c.fillRect(px - 16, py - 5, 32, 9); c.font = 'bold 5px Nunito,sans-serif'; c.fillStyle = '#3b2a1a'; c.textAlign = 'center'; c.fillText(`${FOUNDER.name} ${FOUNDER.sur}`, px, py + 1.5); }); }
if (typeof CITY_EVENTS !== 'undefined') {
  CITY_EVENTS.stadensdag = { n: 'Stadens dag', e: '🎉', p: 'torg', h: [10, 23], when: d => mOf(d) === 5 && dOf(d) >= 8 && dOf(d) <= 14 && wDay(d) === 6 };
  CACTS.ev_stadensdag = { n: 'Fira stadens dag', e: '🎉', dur: 50, at: ['torg'], eff: { noje: 1, socialt: .6 }, anim: 'dance', mood: 'stadensdag', meet: .35, ok: () => evNow('stadensdag') };
}
function fireworks() {
  if (!G || UI.mode !== 'live' || !CITY_EVENTS.stadensdag || !evToday('stadensdag')) return; const h = hourOf(); if (h < 21.5 || h >= 23) return;
  const c = R.c, T = R.time, W0 = R.cw, H0 = R.ch; c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const per = 2.6 + i * .4, cyc = Math.floor((T + i * .9) / per), u = ((T + i * .9) % per) / per, x = W0 * (.15 + hash(cyc, i) * .7), y = H0 * (.12 + hash(i, cyc) * .2), col = ['#ff5a7a', '#f6d04d', '#5fd0ff', '#9dff7a', '#c38bff'][(cyc + i) % 5];
    if (u < .25) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y + (1 - u / .25) * H0 * .3, 2, 0, 7); c.fill(); continue; }
    if (u > .25 && u < .3 && G.spar) { const key = cyc * 10 + i; if (G.spar.boom !== key && AU.amb && ACX && !quietNow()) { G.spar.boom = key; tone(90, .35, 'sawtooth', .04, .1); } }
    const p = (u - .25) / .75; c.globalAlpha = 1 - p; c.fillStyle = col;
    c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'round'; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, r = p * 110, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r + p * p * 30; c.beginPath(); c.moveTo(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7 + p * p * 22); c.lineTo(ex, ey); c.stroke(); c.beginPath(); c.arc(ex, ey, 3.2, 0, 7); c.fill(); }
    const g = c.createRadialGradient(x, y, 0, x, y, 120); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = (1 - p) * .25; c.fillStyle = g; c.beginPath(); c.arc(x, y, 120, 0, 7); c.fill();
  }
  c.restore();
}
function archiveModal(tab = 'tidning') {
  const S = spar(), L = typeof legacy === 'function' ? legacy() : { chron: [] };
  const tabs = [['tidning', '📰 Tidningsarkivet'], ['kanda', '🗽 Kända invånare'], ['slakt', '📜 Släktkrönikan']].map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('');
  let body = '';
  if (tab === 'tidning') {
    const by = {}; for (const a of S.arch) (by[Math.floor(a.d / 365)] = by[Math.floor(a.d / 365)] || []).push(a);
    body = Object.keys(by).sort((a, b) => b - a).map(y => `<h3>År ${+y + 1} · staden fyllde ${cityAge(+y * 365)}</h3><div class="news">${by[y].slice().reverse().map(a => `<div><p>${a.e} ${esc(a.t)} <small>· dag ${a.d + 1}</small></p></div>`).join('')}</div>`).join('') || '<p class="sub">Arkivet är tomt än så länge – Lokalbladet skriver om allt som händer.</p>';
  } else if (tab === 'kanda') {
    body = `<div class="news">${[FOUNDER, ...S.statues].map(st => `<div><p>🗽 <b>${esc(st.name)} ${esc(st.sur)}</b> – ${esc(st.why)}${st.d >= 0 ? ` <small>· staty rest dag ${st.d + 1}</small>` : ' <small>· statyn vid fontänen på torget</small>'}</p></div>`).join('')}</div><p class="sub">Familjemedlemmar som når toppen i sin karriär eller blir mästare i något hedras med en staty i stadsparken.</p>`;
  } else body = `<div class="news">${(L.chron || []).slice(0, 80).map(e => { const nm = e.sid != null ? ((simById(e.sid) || (L.tree || {})[e.sid] || {}).name || '') : ''; return `<div><p>${e.e || '•'} ${esc(String(e.m || '').replace('{n}', nm))} <small>· dag ${dayOf(e.t) + 1}</small></p></div>`; }).join('') || '<div><p>Släktkrönikan är tom.</p></div>'}</div>`;
  modal(`<h2>📜 Stadsarkivet</h2><p class="sub">Staden grundades av ${FOUNDER.name} ${FOUNDER.sur} och fyller ${cityAge()} år i år.</p><div class="chips">${tabs}</div><div class="arch">${body}</div><div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal; $$('#mbox [data-tab]').forEach(b => b.onclick = () => archiveModal(b.dataset.tab));
}

// ---- krokar --------------------------------------------------------------------------------------------------------------------------
{
  const _cp = carPrims;
  carPrims = function (list) { _cp.apply(this, arguments); try { treePrims(list); } catch (e) { console.warn(e); } };
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { historyPrims(list); founderPlaque(list); } catch (e) { console.warn(e); } };
  const _r = render;
  render = function () { _r.apply(this, arguments); try { repOverlay(); fireworks(); } catch (e) { } };
  const _nd = newDay;
  newDay = function () {
    const last = G.lastDay; _nd.apply(this, arguments); if (G.lastDay === last) return;
    drawingsDay(); repDay();
    if (dayOf() % 365 === 0 && dayOf() > 0) { const S = spar(); news('🎂', `Staden fyller ${cityAge()} år! ${S.rep >= 40 ? `Årets familj blev familjen ${G.name}.` : ''}`); if (S.rep >= 40) S.statues.push({ name: 'Familjen', sur: G.name, why: `Årets familj ${cityAge()}`, d: dayOf(), look: lookCol(hh()[0]) }); }
  };
  const _gm = gardenMenu;
  gardenMenu = function (s, sx, sy, tx, ty) {
    const S = G.spar, t = S && S.trees.find(q => Math.floor(q.x) === tx && Math.floor(q.y) === ty);
    if (t && s) { showMenu(sx, sy, `🌳 ${t.name}s träd`, [{ n: `Planterat dag ${t.d + 1}`, e: '🌱', sub: `${treeM(t)} meter högt`, dis: 1, fn: () => {} }, { n: 'Gå hit', e: '👣', fn: () => queue(s, A.go(tx, ty + 1)) }]); return true; }
    return _gm.apply(this, arguments);
  };
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || $('#ph-rep')) return; const L = repLv();
    ph.insertAdjacentHTML('beforeend', `<button id="ph-rep"><span>${L[2]}</span>Rykte i stan<small>${esc(L[1])}</small></button><button id="ph-arch"><span>📜</span>Stadsarkivet<small>Gamla tidningar, kända invånare och släktkrönikan</small></button>`);
    $('#ph-rep').onclick = () => repModal(); $('#ph-arch').onclick = () => archiveModal();
    const without = hh().filter(o => !spar().trees.some(q => q.sid === o.id)), s = selSim();
    if (without.length && s && isAdult(s) && present(s) && s.state !== 'away') {
      ph.insertAdjacentHTML('beforeend', `<button id="ph-tree"><span>🌱</span>Plantera ett minnesträd<small>250 kr · för ${esc(without.map(o => o.name).slice(0, 3).join(', '))}</small></button>`);
      $('#ph-tree').onclick = () => { closeModal(); showMenu(R.cw / 2, R.ch / 2, '🌱 Vems träd?', without.slice(0, 6).map(o => ({ n: o.name, e: '🌳', sub: '250 kr', fn: () => queue(s, A.plantera(o.id)) }))); };
    }
  };
  if (typeof tidningModal === 'function') {
    const _tm = tidningModal;
    tidningModal = function () {
      _tm.apply(this, arguments);
      const L = repLv(), S = spar(), box = $('#mbox .lb'); if (!box) return;
      box.insertAdjacentHTML('beforeend', `<div class="lb-rep"><b>Skvallerspalten</b> ${L[2]} Folk på stan kallar familjen ${esc(G.name)} för ”${esc(L[1].toLowerCase())}”.${S.repLog[0] ? ` Senast hörde vi: ${esc(S.repLog[0].why.toLowerCase())}.` : ''} <button id="lb-arch">📜 Arkivet</button></div>`);
      const b = $('#lb-arch'); if (b) b.onclick = () => archiveModal();
    };
  }
  const _plm = placeMenu;
  placeMenu = function (id) {
    _plm.apply(this, arguments); const box = $('#pie'); if (!box || box.hidden) return;
    if (id === 'bibliotek') { box.insertAdjacentHTML('beforeend', '<div class="psep"><button id="pm-arch">📜 Stadsarkivet – bläddra i gamla tidningar</button></div>'); $('#pm-arch').onclick = () => { hideMenu(); archiveModal(); }; }
    if (id === 'park' && G.spar && G.spar.statues.length) box.insertAdjacentHTML('beforeend', `<div class="psep">🗽 Statyer: ${G.spar.statues.map(s => esc(s.name + ' ' + s.sur)).join(', ')}</div>`);
  };
}
