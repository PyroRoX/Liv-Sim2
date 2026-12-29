/* Liv_Sim 2 – spåren efter ett inbrott: ytterdörren är uppbruten och tjuven har rört om bland sakerna. Familjen städar undan och
   lagar dörren själv, ringer låssmeden, eller låter städaren ta röran.
   G.brSpar = { t, dorr: 1|0, las: när låssmeden bokades, stok: [{ id, x, y, lv, v }] } (nytt fält, saknas = inga spår).
   v = vad som ligger på golvet: 0 papper och böcker, 1 utdragen låda med kläder, 2 vas och kudde. */
'use strict';

const BS = { las: 350, max: 6, stada: 10, laga: 40, ring: 300 };   // låssmedens pris, högst så många högar, minuter att städa en hög, att laga dörren, efter så lång tid ringer familjen själv
Object.assign(MOODLETS, {
  dorr_trasig: { n: 'Dörren går inte att låsa', e: '🚪', v: -5, emo: 'spand', dur: 70 },
  inbrottsstok: { n: 'Stökigt efter inbrottet', e: '🧦', v: -4, emo: 'obekvam', dur: 70 },
  dorr_hel: { n: 'Dörren går att låsa igen', e: '🔒', v: 6, emo: 'avslappnad', dur: 480 },
  stok_klart: { n: 'Allt är på plats igen', e: '✨', v: 5, emo: 'glad', dur: 480 }
});
TJ.las = { e: '🔑', pr: BS.las, namn: ['Låssmeden Bosse', 'Låssmeden Nora', 'Låssmeden Emil'] };
TJ_KLADER.las = { outfit: 'overall', oc: 6, pc: 8 };

const bsSpar = () => G.brSpar || null;
const bsStok = () => (G.brSpar && G.brSpar.stok) || [];
const bsDorr = () => !!(G.brSpar && G.brSpar.dorr);
const bsNy = () => G.brSpar || (G.brSpar = { t: G.t, dorr: 0, las: 0, stok: [] });
const bsHemma = () => hh().filter(x => present(x) && x.state === 'here' && x.stage !== 'bebis');
function bsTomt() { if (G.brSpar && !G.brSpar.dorr && !G.brSpar.stok.length) G.brSpar = null; }

// ---- tjuven ----------------------------------------------------------------------------------------------------
function bsBryt() { if (HB && !HB.bruten) { HB.bruten = 1; const B = bsNy(); B.dorr = 1; B.t = G.t; B.las = 0; worldDirty = true; } }
function bsRor(o, n = 1) { // högar på fria golvrutor nära saken tjuven letade vid
  const l = objLv(o), O = (LVC[l] || {}).OCC || OCC, [cx, cy] = objCenter(o), rum = withLv(l, () => roomAt(Math.floor(cx), Math.floor(cy))), d = frontDoor(), S = bsNy().stok, L = [];
  for (let y = Math.floor(cy) - 2; y <= cy + 2; y++) for (let x = Math.floor(cx) - 2; x <= cx + 2; x++)
    if (withLv(l, () => inWalk(x, y) && roomAt(x, y) === rum) && !O[y][x] && !(x === d[0] && Math.abs(y - d[1]) < 2) && !S.some(q => q.x === x && q.y === y && (q.lv | 0) === l)) L.push([x, y]);
  for (const [x, y] of L.sort(() => Math.random() - .5).slice(0, n)) if (S.length < BS.max) S.push({ id: ++G.nid, x, y, lv: l, v: rnd(3) });
  worldDirty = true;
}
{
  const _bn = brottNext; brottNext = function (th) { // tjuven kom in: dörren är uppbruten, och lådorna dras ut när hen letar
    try { if (HB && !HB.bruten) { bsBryt(); const L = G.objs.filter(o => !o.hidden && !OBJ[o.t].walk && ['shelf', 'bookshelf', 'dresser', 'wardrobe', 'desk', 'counter', 'sofa', 'bed', 'table'].includes(OBJ[o.t].draw) && roomAt(Math.floor(objCenter(o)[0]), Math.floor(objCenter(o)[1])) > 0); for (let i = 0; i < 2 && L.length; i++) bsRor(L.splice(rnd(L.length), 1)[0]); } } catch (e) { console.warn('spår', e); }
    return _bn.apply(this, arguments);
  };
  const _bs = brottSteal; brottSteal = function (th, o) { try { if (HB && G.objs.includes(o)) bsRor(o, 2); } catch (e) { console.warn('spår', e); } return _bs.apply(this, arguments); };
  const _bd = brottDetect; brottDetect = function () { if (HB && !HB.seen && !HB.bruten && chance(.6)) bsBryt(); return _bd.apply(this, arguments); };   // överraskad i dörren: låset hann ofta gå sönder
}

// ---- städa och laga ----------------------------------------------------------------------------------------------
A.stokstad = q => ({ k: 'stokstad', stok: q.id, n: 'Städa upp röran', e: '🧺' });
EXTRA_PH.stokstad = (s, a) => {
  const q = bsStok().find(q => q.id === a.stok); if (!q) return null;
  return [{ k: 'walk', lv: q.lv | 0, goals: [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].map(([dx, dy]) => [q.x + dx, q.y + dy]) }, { k: 'do', dur: BS.stada, anim: 'use', e: '🧺', faceTo: [q.x + .5, q.y + .5], end: s2 => { bsBort(q, s2); } }];
};
function bsBort(q, s) {
  const B = bsSpar(); if (!B || !B.stok.includes(q)) return;
  B.stok = B.stok.filter(x => x !== q); worldDirty = true; if (s) bubble(s, '✨', 2);
  if (!B.stok.length) { for (const x of bsHemma()) { x.moodlets = x.moodlets.filter(m => m.k !== 'inbrottsstok'); addMood(x, 'stok_klart'); } toast('Allt är uppstädat efter inbrottet.', '✨', s && s.role === 'hh' ? s : undefined); logEv('Röran efter inbrottet är uppstädad.'); }
  bsTomt();
}
function bsLagad(txt) {
  const B = bsSpar(); if (!B || !B.dorr) return;
  B.dorr = 0; B.las = 0; worldDirty = true; for (const x of bsHemma()) { x.moodlets = x.moodlets.filter(m => m.k !== 'dorr_trasig'); addMood(x, 'dorr_hel'); }
  toast(txt, '🔒'); logEv(txt); bsTomt();
}
const bsVidDorr = () => { const d = frontDoor(); return { mal: [[d[0], d[1] - 1], [d[0], d[1]], [d[0] - 1, d[1] - 1], [d[0] + 1, d[1] - 1]], mot: [d[0] + .5, d[1]] }; };
A.lagadorr = () => ({ k: 'lagadorr', n: 'Laga ytterdörren', e: '🔨' });
EXTRA_PH.lagadorr = s => { if (!bsDorr()) return null; const V = bsVidDorr();
  return [{ k: 'walk', goals: V.mal }, { k: 'do', dur: Math.max(15, BS.laga - s.skills.logik * 3), anim: 'use', e: '🔨', faceTo: V.mot, skill: 'logik', sk: .6,
    end: s2 => { if (!bsDorr()) return; if (chance(clamp(.4 + s2.skills.logik * .08 + T(s2, 'genialisk') * .2 - T(s2, 'klantig') * .2, .1, .97))) { addMood(s2, 'fixare'); bubble(s2, '🛠️', 3); bsLagad(`${s2.name} lagade ytterdörren.`); } else { bubble(s2, '😤', 3); toast(`${s2.name} fick inte låset att fungera. Försök igen eller ring låssmeden.`, '🔨', s2); } } }]; };
A.lasbyte = () => ({ k: 'lasbyte', n: 'Byta lås', e: '🔑', user: false });
EXTRA_PH.lasbyte = () => { const V = bsVidDorr(); return [{ k: 'walk', goals: V.mal }, { k: 'do', dur: 25, anim: 'use', e: '🔑', faceTo: V.mot, end: s2 => bsLagad(`${s2.name} har lagat ytterdörren och satt i ett nytt lås.`) }]; };
function bsSmedKom() { const n = tjSpawn('las', pick(TJ.las.namn)); tjQ(n, A.lasbyte()); tjQ(n, A.leave()); return n; }
function callLas(av) {
  if (!bsDorr()) { toast('Ytterdörren är hel.', '🔒'); return false; }
  if (bsSpar().las || tjHere('las')) { toast('Låssmeden är redan på väg.', '🔑'); return false; }
  if (!spend(BS.las)) return false;
  bsSpar().las = G.t; const n = bsSmedKom();
  toast(`${av ? av.name + ' ringde. ' : ''}${n.name} är på väg (${kr(BS.las)}).`, '📞', av); return true;
}
{ // städaren tar röran före resten
  const _cc = callCleaner; callCleaner = function () { const r = _cc.apply(this, arguments), n = r && tjHere('stad'); if (n) n.q.unshift(...bsStok().map(q => ({ ...A.stokstad(q), uid: ++G.nid }))); return r; };
}

// ---- familjen gör det själv ----------------------------------------------------------------------------------------
{
  const _ho = hobbyOptions;
  hobbyOptions = function (s, opts) {
    _ho.apply(this, arguments);
    if (!G.brSpar || HB || s.role !== 'hh' || stageIdx(s) < 1) return;
    const upptagna = G.sims.map(x => x !== s && x.cur && x.cur.k === 'stokstad' ? x.cur.stok : null), q = bsStok().filter(q => !upptagna.includes(q.id)).sort((a, b) => ((a.lv | 0) !== simLv(s)) - ((b.lv | 0) !== simLv(s)) || Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    if (q) opts.push({ sc: hasTrait(s, 'prydlig') ? 48 : hasTrait(s, 'slarvig') ? 10 : 30, a: A.stokstad(q) });
    if (bsDorr() && !bsSpar().las && isAdult(s) && (s.skills.logik >= 3 || hasTrait(s, 'genialisk') || G.money < BS.las + 500) && !G.sims.some(x => x.cur && x.cur.k === 'lagadorr')) opts.push({ sc: 28, a: A.lagadorr() });
  };
  const _mt = minuteTick;
  minuteTick = function () { const r = _mt.apply(this, arguments); try { if (G && G.brSpar && Math.floor(G.t) % 10 === 6) bsTick(); } catch (e) { console.warn('spår', e); } return r; };
  const _mh = moveHouse; moveHouse = function () { if (G) G.brSpar = null; return _mh.apply(this, arguments); };   // spåren blir kvar i det gamla huset
}
function bsTick() {
  const B = bsSpar(), hem = bsHemma(), h = hourOf(); if (!B || HB) return;
  // rutor som blivit upptagna eller bortbyggda: högen är borta
  for (const q of [...B.stok]) { const O = (LVC[q.lv | 0] || {}).OCC || OCC; if (!withLv(q.lv | 0, () => inWalk(q.x, q.y) && roomAt(q.x, q.y) > 0) || (O[q.y] && O[q.y][q.x])) { B.stok = B.stok.filter(x => x !== q); worldDirty = true; } }
  bsTomt(); if (!G.brSpar) return;
  for (const s of hem) if (!asleep(s)) { if (B.dorr && stageIdx(s) >= 2) addMood(s, 'dorr_trasig'); if (B.stok.length) addMood(s, 'inbrottsstok'); }
  if (!B.dorr) return;
  if (B.las) { if (!tjHere('las') && G.t - B.las > 15 && h >= 7 && h < 22) bsSmedKom(); return; }   // låssmeden försvann (laddat spel): kommer tillbaka utan ny kostnad
  const s = hem.find(x => isAdult(x) && !asleep(x));
  if (s && fwLv() !== 'av' && h >= 8 && h < 20 && G.t - B.t > BS.ring && G.money >= BS.las + 500 && !G.sims.some(x => x.cur && x.cur.k === 'lagadorr')) callLas(s);
}

// ---- menyer ------------------------------------------------------------------------------------------------------------
function bsMeny(s, sx, sy, tx, ty) { // tryck på röran eller på dörren (anropas från tapAt i main.js)
  if (!G.brSpar || s.role !== 'hh' || s.state === 'away' || stageIdx(s) < 1) return false;
  const q = bsStok().find(q => q.x === tx && q.y === ty && (q.lv | 0) === LV), d = frontDoor();
  if (q) { const L = bsStok(); showMenu(sx, sy, 'Rörigt efter inbrottet', [{ n: 'Städa upp', e: '🧺', fn: () => queue(s, A.stokstad(q)) }, ...(L.length > 1 ? [{ n: 'Städa upp allt', e: '🧹', sub: `${L.length} högar`, fn: () => [q, ...L.filter(x => x !== q)].forEach(x => queue(s, A.stokstad(x))) }] : [])]); return true; }
  if (bsDorr() && LV === 0 && tx === d[0] && (ty === d[1] || ty === d[1] - 1)) {
    showMenu(sx, sy, '⚠️ Ytterdörren är uppbruten', [{ n: 'Laga själv', e: '🔨', sub: `Logik ${Math.floor(s.skills.logik)}`, dis: stageIdx(s) < 2, fn: () => queue(s, A.lagadorr()) }, { n: 'Ring låssmeden', e: '🔑', sub: kr(BS.las), fn: () => callLas() }, { n: 'Gå hit', e: '👣', fn: () => queue(s, A.go(tx, ty)) }]); return true;
  }
  return false;
}
{
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || !bsDorr() || $('#ph-las')) return;
    ph.insertAdjacentHTML('beforeend', `<button id="ph-las"><span>🔑</span>Låssmed<small>${bsSpar().las ? 'På väg' : kr(BS.las) + ' · lagar ytterdörren'}</small></button>`);
    $('#ph-las').onclick = () => { if (callLas()) closeModal(); };
  };
}

// ---- 2D: röran och träflisorna ligger på golvet, och en bricka visar att dörren är trasig --------------------------------------
function bsLapp(c, x, y, w, d, v, fill, z = .4) { // ett platt föremål på golvet, vridet v
  const k = Math.cos(v), n = Math.sin(v); poly(c, [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => iso(x + a * k - b * n, y + a * n + b * k, z)), fill, OUT, 1.1);
}
function bsRitaHog(c, q) {
  const x = q.x + .5, y = q.y + .5, f = (q.id * 37 % 100) / 100;
  if (q.v === 0) { // papper och uppslagna böcker
    for (let i = 0; i < 5; i++) { const a = f * 6 + i * 1.26, r = .16 + (i % 3) * .1; bsLapp(c, x + Math.cos(a) * r, y + Math.sin(a) * r, .1, .13, a * 1.7, i % 2 ? '#ffffff' : '#f4ecd8'); }
    bsLapp(c, x + .08, y + .05, .17, .12, f * 3 + .4, '#c0483f', 2); bsLapp(c, x + .08, y + .05, .14, .1, f * 3 + .4, '#fffaf0', 3.5);
    bsLapp(c, x - .2, y - .12, .13, .1, f * 5, '#3f78c0', 2);
  } else if (q.v === 1) { // en utdragen låda med kläder
    bsLapp(c, x + .22, y - .2, .13, .1, f * 4, '#7fb3e0'); bsLapp(c, x - .27, y + .2, .12, .09, f * 7, '#ef8fb0');
    drawBox(c, x - .24, y - .15, 0, x + .24, y + .17, 9, '#b9814e'); drawBox(c, x - .19, y - .1, 9, x + .19, y + .12, 9.2, '#7a5230');
    bsLapp(c, x - .06, y, .11, .09, f * 3, '#f2c14e', 11); bsLapp(c, x + .1, y + .03, .1, .07, f * 9, '#6fbf8b', 12);
  } else { // en krossad vas och en kudde
    bsLapp(c, x + .17, y + .14, .17, .15, .4 + f, '#e2a14f', 3);
    for (let i = 0; i < 5; i++) { const a = f * 5 + i * 1.3, r = .1 + (i % 2) * .12, px = x - .14 + Math.cos(a) * r, py = y - .1 + Math.sin(a) * r; poly(c, [iso(px - .06, py, .5), iso(px + .05, py - .05, 3), iso(px + .04, py + .06, .5)], i % 2 ? '#5aa7b8' : '#7cc4d2', OUT, 1.1); }
    bsLapp(c, x - .22, y + .1, .09, .025, f * 4, '#4f9a52'); bsLapp(c, x - .05, y - .26, .08, .02, f * 8, '#4f9a52');
  }
}
{
  const _dr = drawRugs;
  drawRugs = function (c) {
    _dr.apply(this, arguments); if (!G.brSpar) return;
    for (const q of bsStok()) if ((q.lv | 0) === LV) bsRitaHog(c, q);
    if (bsDorr() && LV === 0) { const d = frontDoor(), x = d[0] + .5, y = d[1]; for (const [a, b, v, l] of [[-.2, -.3, .5, .13], [.12, -.42, 2.1, .1], [.26, -.2, 1.2, .08], [-.05, .28, .9, .11], [.22, .34, 2.6, .07]]) bsLapp(c, x + a, y + b, l, .025, v, '#d9a26c'); bsLapp(c, x - .1, y - .18, .05, .035, .6, '#e8b931', 1); }
  };
  const _ho = homeOverlay;
  homeOverlay = function () {
    _ho.apply(this, arguments);
    if (!G || !bsDorr() || LV !== 0 || UI.mode !== 'live' || (typeof venueSim !== 'undefined' && venueSim) || R.cam.z < .45) return;
    const c = R.c, d = frontDoor(), z = R.cam.z, [sx, sy] = worldToScreen(d[0] + .5, d[1], 30); if (sx < -30 || sx > R.cw + 30 || sy < -30 || sy > R.ch + 30) return;
    const k = clamp(z, .9, 1.3), r = 13 * k, by = sy - 30 * z + Math.sin(R.time * 4) * 2;
    c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); c.textAlign = 'center'; c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(sx - 5 * k, by + r - 2); c.lineTo(sx, by + r + 7 * k); c.lineTo(sx + 5 * k, by + r - 2); c.fill();
    c.beginPath(); c.arc(sx, by, r, 0, 7); c.fill(); c.lineWidth = 2.2; c.strokeStyle = '#e2553f'; c.stroke();
    c.font = `${Math.round(15 * k)}px sans-serif`; c.textBaseline = 'middle'; c.fillText('🚪', sx, by + 1); c.restore();
  };
}

// ---- 3D ----------------------------------------------------------------------------------------------------------------
function bsF3() {
  const key = G.brSpar ? JSON.stringify([bsDorr(), frontDoor(), bsStok()]) : '';
  if (F3.brKey === key && F3.brScen === F3.scene) { if (F3.brLas && F3.brLas.length) { const d = frontDoor(), op = withLv(0, () => doorOpen('h', d[0], d[1])); for (const q of F3.brLas) q.visible = !op; } return; }   // skadan följer dörrbladet
  if (F3.brG) { F3.scene.remove(F3.brG); F3.brG = null; } F3.brLas = []; F3.brKey = key; F3.brScen = F3.scene; if (!key) return;
  const g = F3.brG = new THREE.Group(), m = (w, h, d, col, x, y, z, v = 0) => { const q = new THREE.Mesh(f3Box(w, h, d), f3Mat(col)); q.position.set(x, z + h / 2, y); q.rotation.y = -v; g.add(q); };
  for (const q of bsStok()) {
    const x = q.x + .5, y = q.y + .5, f = (q.id * 37 % 100) / 100, z = (q.lv | 0) * WALL_H / TZ + .01;
    if (q.v === 0) { for (let i = 0; i < 5; i++) { const a = f * 6 + i * 1.26, r = .16 + (i % 3) * .1; m(.2, .004, .26, i % 2 ? '#ffffff' : '#f4ecd8', x + Math.cos(a) * r, y + Math.sin(a) * r, z + i * .003, a * 1.7); } m(.3, .035, .22, '#c0483f', x + .08, y + .05, z + .02, f * 3 + .4); m(.25, .035, .2, '#3f78c0', x - .2, y - .12, z + .02, f * 5); }
    else if (q.v === 1) { m(.48, .14, .32, '#b9814e', x, y, z, .2); m(.24, .04, .2, '#f2c14e', x - .06, y, z + .14, f * 3); m(.2, .04, .16, '#6fbf8b', x + .1, y + .03, z + .15, f * 9); m(.26, .02, .2, '#7fb3e0', x + .27, y - .22, z, f * 4); m(.24, .02, .18, '#ef8fb0', x - .3, y + .22, z, f * 7); }
    else { m(.34, .09, .3, '#e2a14f', x + .17, y + .14, z, .4 + f); for (let i = 0; i < 5; i++) { const a = f * 5 + i * 1.3, r = .1 + (i % 2) * .12; m(.09, .04, .02, i % 2 ? '#5aa7b8' : '#7cc4d2', x - .14 + Math.cos(a) * r, y - .1 + Math.sin(a) * r, z, a); } }
  }
  if (bsDorr()) { const d = frontDoor(), x = d[0], y = d[1]; // uppbrutet lås: sprucket trä kring handtaget och flisor på golvet
    m(.12, .2, .075, '#5a3a22', x + .72, y, .32); m(.03, .26, .08, '#7a5230', x + .64, y, .28, 0); m(.02, .16, .08, '#7a5230', x + .76, y, .5); F3.brLas = g.children.slice(-3);
    for (const [a, b, v, l] of [[-.2, -.3, .5, .26], [.12, -.42, 2.1, .2], [.26, -.2, 1.2, .16], [-.05, .28, .9, .22]]) m(l, .015, .04, '#d9a26c', x + .5 + a, y + b, .01, v); }
  F3.scene.add(g);
}
if (typeof f3World === 'function') { const _fw = f3World; f3World = function () { _fw.apply(this, arguments); try { bsF3(); } catch (e) { console.warn('spår 3D', e); } }; }
