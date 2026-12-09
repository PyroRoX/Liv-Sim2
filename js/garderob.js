/* Liv_Sim 2 – garderob och utseende i spelet: klädbyten efter situation, plaskpool, gester (kram, high five,
   arm i arm), ansiktsuttryck kopplade till händelser, ärftliga drag och utseende som förändras med åldern. */
'use strict';

Object.assign(MOODLETS, {
  plaskglad: { n: 'Plaskade i poolen', v: 12, emo: 'glad', dur: 200 },
  high_five: { n: 'High five!', v: 6, emo: 'glad', dur: 120 },
  armkrok: { n: 'Arm i arm', v: 8, emo: 'glad', dur: 160 },
  nystil: { n: 'Ny stil', v: 8, emo: 'glad', dur: 240 }
});

// ---- klädbyten efter situation -----------------------------------------------------------------------
const TRAIN_IT = new Set(['trana', 'lyfta', 'cykla', 'boxas', 'yoga']);
const GEST_ANIM = new Set(['hug', 'kiss', 'hi5', 'armkrok']);
function partyHere(s) {
  const H = typeof hood === 'function' ? hood() : null, P = H && H.party; if (!P || G.t < P.start || G.t > P.end) return false;
  return s.role === 'hh' || (s.role === 'guest' && (P.guests || []).some(g => (g.id || g) === s.id)) || s.role === 'guest';
}
function wantWear(s) {
  const cur = s.cur, it = cur && cur.it, h = hourOf(), doing = !!(cur && cur.ph && cur.ph[cur.pi] && cur.ph[cur.pi].k === 'do');
  if ((it === 'plaska' && doing) || s.anim === 'splash') return 'bad';
  if ((it === 'sova' && doing) || (s.pose === 'lie' && s.anim === 'sleep' && !it)) return 'sov';
  if ((TRAIN_IT.has(it) && doing) || ['lift', 'box', 'bike'].includes(s.anim) || (cur && cur.k === 'trip' && cur.kind === 'jogga')) return 'trana';
  if (partyHere(s)) return 'fest';
  // stanna kvar i pyjamasen en stund på kvällen och morgonen, och i träningskläderna tills man duschat
  if (s.wear === 'sov' && (h >= 21 || h < 7) && (!cur || ['toa', 'tanborste', 'dricka'].includes(it))) return 'sov';
  if (s.wear === 'trana' && G.t < (s.wearUntil || 0) && !(cur && (s.anim === 'shower' || s.pose === 'bath'))) return 'trana';
  if (s.wear === 'bad' && G.t < (s.wearUntil || 0)) return 'bad';
  return 'vardag';
}
function changeWear(s, w, quiet) {
  const was = s.wear || 'vardag'; if (was === w) return;
  s.wear = w; if (w === 'trana' || w === 'bad') s.wearUntil = G.t + 25;
  if (quiet || !present(s)) return;
  for (let i = 0; i < 14; i++) fx('conf', s.x, s.y, 30 + Math.random() * 30, { life: .7, vx: (Math.random() - .5) * 1.4, vy: (Math.random() - .5) * 1.4, vz: 20 + Math.random() * 20, c: pick(['#ffffff', '#f6d04d', '#ff7eb6', '#bfe8f7']) });
}
{
  const _ts = tickSim;
  tickSim = function (s, dt) {
    _ts.apply(this, arguments);
    if (!s || s.stage === 'bebis' || s.role === 'walker' || s.role === 'service') return;
    if (s.gx && !(G.t < (s.gUntil || 0))) { s.gx = 0; s.gy = 0; if (GEST_ANIM.has(s.anim) && !s.cur) s.anim = null; }
    if (G.t < (s._wchk || 0)) return; s._wchk = G.t + .5;
    const w = wantWear(s); if (w !== (s.wear || 'vardag')) changeWear(s, w);
  };
}

// ---- plaskpool -----------------------------------------------------------------------------------------
Object.assign(OBJ, {
  plaskpool: { n: 'Plaskpool Sommarlov', cat: 'ute', pr: 450, w: 2, d: 2, b: 2, draw: 'kiddiepool', cols: ['#3fa7d6', '#ff7eb6', '#5fbf6f'], use: [{ a: [1, 2.5], p: [.75, 1.15], f: [0, 1] }, { a: [2.5, 1], p: [1.25, .8], f: [-1, 0] }], it: ['plaska'], d2: 'Sommarens bästa köp! Plaska och svalka er – badkläderna åker på.' }
});
Object.assign(IT, {
  plaska: { n: 'Plaska i poolen', e: '💦', eff: { noje: 1.2, hygien: .25, komfort: .2 }, dur: 30, auto: 1, anim: 'splash', minStage: 'barn', mood: ['plaskglad'], traits: [['aktiv', 1.5], ['lat', .8]],
    ok: () => seasonOf()[0] === 'sommar' && !['regn', 'storm', 'sno'].includes(G.weather) && hourOf() >= 9 && hourOf() < 20,
    bonus: s => (s.stage === 'barn' ? 18 : 0) + (typeof wxNow === 'function' && wxNow('hetta') ? 30 : 0) + (G.weather === 'sol' ? 8 : 0) }
});
Object.assign(DRAW, {
  kiddiepool(B, o, D, col) {
    const busy = G.sims.some(s => s.cur && s.cur.obj === o.id && present(s) && s.anim === 'splash');
    B.cyl(1, 1, 0, .86, 9, col, { cap: '#9fdcf5', deco: (c, x, y, rx, ry) => {
      c.beginPath(); c.ellipse(x, y, rx * .86, ry * .86, 0, 0, 7); c.fillStyle = '#7fd3f7'; c.fill();
      const tt = R.time * (busy ? 3 : 1); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) { const k = (tt * .4 + i / 3) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(x + (i - 1) * rx * .25, y + (i % 2 ? -1 : 1) * ry * .15, rx * .2 * (1 + k * 1.5), ry * .2 * (1 + k * 1.5), 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
      c.fillStyle = '#f6d04d'; c.beginPath(); c.ellipse(x + rx * .45, y - ry * .2 + Math.sin(tt * 2) * 1.2, 5, 3, 0, 0, 7); c.fill(); c.fillStyle = '#e2553f'; c.beginPath(); c.ellipse(x + rx * .45, y - ry * .2 + Math.sin(tt * 2) * 1.2, 2.5, 1.4, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, rx * .97, ry * .97, 0, Math.PI * 1.1, Math.PI * 1.5); c.stroke();
    } });
  }
});
{ // stänk när någon plaskar
  const _df = drawFx;
  drawFx = function (c, rdt) {
    if (G && Math.random() < rdt * 8) for (const s of G.sims) if (present(s) && s.anim === 'splash') for (let i = 0; i < 3; i++) fx('conf', s.x, s.y, 14, { life: .7, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .5) * 1.6, vz: 40 + Math.random() * 40, c: pick(['#bfe8f7', '#7fd3f7', '#ffffff']) });
    return _df.apply(this, arguments);
  };
}

// ---- gester: kram, kyss, high five, arm i arm ----------------------------------------------------------
SOCIAL.splice(SOCIAL.findIndex(x => x.id === 'leka'), 0,
  { id: 'highfive', n: 'Ge en high five', e: '🙌', g: 'Rolig', f: 5, soc: 10, fun: 8, req: r => r.met && r.f >= 10, risk: .1, mood: 'high_five' },
  { id: 'armkrok', n: 'Krok arm', e: '🤝', g: 'Vänlig', f: 6, soc: 14, req: (r, a, b) => r.f >= 40 || (r.r >= 30 && romOk(a, b)), risk: .1, mood: 'armkrok' });
const GESTURE = { kram: 'hug', romkram: 'hug', kyss: 'kiss', highfive: 'hi5', armkrok: 'armkrok', fria: 'hug', ihop: 'hug' };
{
  const _sp = socialPhases;
  socialPhases = function (s, a) {
    const ph = _sp.apply(this, arguments); const an = GESTURE[a.it];
    if (!ph || !an) return ph;
    const t = simById(a.target), p = { k: 'do', dur: an === 'hi5' ? 2.2 : 3.6, anim: an, faceTo: () => [t.x, t.y] };
    p.start = (s2) => {
      const o = s2._socOk; if (!o || !o.ok || o.t !== t.id || !present(t) || asleep(t)) { p.dur = 0; return; }
      gesture(s2, t, an, p.dur);
    };
    p.end = (s2) => { for (const x of [s2, t]) { x.gx = 0; x.gy = 0; if (GEST_ANIM.has(x.anim)) x.anim = null; } };
    return [...ph, p];
  };
}
function gesture(a, b, an, dur) {
  let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
  const close = an === 'hi5' ? .18 : an === 'armkrok' ? .3 : .34;
  a.gx = dx * close; a.gy = dy * close; b.gx = -dx * close; b.gy = -dy * close; a.gUntil = b.gUntil = G.t + dur + .2;
  b.lockUntil = G.t + dur; b.path = null; b.anim = an; a.anim = an;
  if (an === 'armkrok') { const fwd = [dy, -dx]; a.dir = fwd; b.dir = fwd; }
  else { a.dir = [dx, dy]; b.dir = [-dx, -dy]; }
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  if (an === 'hi5') { for (let i = 0; i < 12; i++) fx('conf', mx, my, 70, { life: .9, vx: (Math.random() - .5) * 2, vy: (Math.random() - .5) * 2, vz: 30 + Math.random() * 30, c: pick(['#f6d04d', '#ffffff', '#ff9b5a']) }); sfx('social'); }
  if (an === 'kiss' || an === 'hug') fx('note', mx, my, 70, { life: 1.8, vz: 18, e: an === 'kiss' ? '💋' : '💗' });
}
// kom ihåg om den senaste sociala handlingen lyckades, och visa ansiktsuttryck
{
  const _ds = doSocial;
  doSocial = function (a, b, D) {
    const r = rel(a, b), f0 = r.f, r0 = r.r || 0;
    _ds.apply(this, arguments);
    const ok = D.mean ? true : (r.f >= f0 && (r.r || 0) >= r0 - .001);
    a._socOk = { id: D.id, ok, t: b.id };
    if (ok) {
      if (D.id === 'skamta' || D.id === 'leka' || D.id === 'highfive') { setExpr(a, 'skrattar', 5); setExpr(b, 'skrattar', 5); }
      else if (D.id === 'fria') { setExpr(b, 'forvanad', 3); setTimeout0(b, 'kar', 3, 8); setExpr(a, 'kar', 8); }
      else if (['flort', 'romkram', 'kyss', 'ihop', 'gifta'].includes(D.id)) { setExpr(a, 'kar', 6); setExpr(b, 'kar', 6); }
      else if (D.id === 'komplimang' && (r.r || 0) >= 30) setExpr(b, 'kar', 4);
      else if (D.id === 'slut') setExpr(b, 'grater', 20);
      else if (D.id === 'saga') setExpr(b, 'forvanad', 3);
    } else if (D.g === 'Romantisk') setExpr(a, 'grater', 5);
  };
}
// byt uttryck efter en stund (spelminuter)
function setTimeout0(s, k, after, len) { s.exprNext = { k, at: G.t + after, len }; }
{
  const _ts2 = tickSim;
  tickSim = function (s) { _ts2.apply(this, arguments); if (s && s.exprNext && G.t >= s.exprNext.at) { setExpr(s, s.exprNext.k, s.exprNext.len); s.exprNext = null; } };
}
// stämningar som syns i ansiktet
const EXPR_MOOD = {
  grater: ['dumpad', 'sorg', 'djur_sorg', 'sorg_granne', 'farval', 'forlorade', 'varslad', 'kronofogd', 'inbrott', 'ingenglass', 'avvisad'],
  kar: ['forlskad', 'kyss', 'gnistor', 'beundrad', 'forlovad', 'gift'],
  forvanad: ['skrap_vinst', 'vann', 'paket', 'stjarnfall', 'norrsken', 'regnbage', 'brandbil', 'bebis', 'trofe', 'arv_minne', 'vykort'],
  skrattar: ['skrattade', 'lekte', 'festhojd', 'lekte_djur', 'plaskglad']
};
const EXPR_OF = {}; for (const [k, l] of Object.entries(EXPR_MOOD)) for (const m of l) EXPR_OF[m] = k;
{
  const _am = addMood;
  addMood = function (s, k) {
    const r = _am.apply(this, arguments);
    const x = EXPR_OF[k]; if (x && s && s.stage !== 'bebis' && !(s.pose === 'lie' && s.anim === 'sleep')) setExpr(s, x, x === 'grater' ? 12 : x === 'forvanad' ? 3 : 5);
    return r;
  };
}

// ---- ärftlighet --------------------------------------------------------------------------------------------
const SKIN_ORD = [8, 0, 1, 2, 9, 3, 10, 4, 5, 11];            // ljus → mörk
const HC_ORD = [15, 0, 1, 12, 2, 13, 5, 14, 3, 4];             // mörk → ljus (naturliga hårfärger)
const CURLY = new Set(['lockar', 'lockigt', 'afro', 'dreads']);
function geneOf(L) {
  if (L.gene) return L.gene;
  return { hc: HC_ORD.includes(L.hc) ? L.hc : 1, curl: CURLY.has(L.hair) ? 1 : 0 };
}
const blendIdx = (ord, a, b) => {
  const ia = ord.indexOf(a), ib = ord.indexOf(b);
  if (ia < 0 && ib < 0) return pick(ord); if (ia < 0) return b; if (ib < 0) return a;
  if (chance(.55)) return chance(.5) ? a : b;
  return ord[clamp(Math.round((ia + ib) / 2 + (Math.random() - .5)), 0, ord.length - 1)];
};
function inheritLook(p1, p2, g, look) {
  const A = p1.look, B = p2.look, ga = geneOf(A), gb = geneOf(B);
  look.skin = blendIdx(SKIN_ORD, A.skin, B.skin);
  const hc = blendIdx(HC_ORD, ga.hc, gb.hc), curl = ga.curl && gb.curl ? 1 : ga.curl || gb.curl ? (chance(.5) ? 1 : 0) : (chance(.04) ? 1 : 0);
  look.gene = { hc, curl }; look.hc = hc;
  look.eye = chance(.1) ? rnd(EYEC.length) : (chance(.5) ? A.eye : B.eye);
  look.body = chance(.5) ? A.body : B.body;
  look.freckles = (A.freckles || B.freckles) && chance(.5) ? 1 : 0;
  look.hair = kidHair(g, curl);
  return look;
}
function kidHair(g, curl) {
  if (g === 'k') return pick(curl ? ['lockigt', 'afro', 'tofsar', 'bullar', 'lockar'] : ['tofsar', 'flator', 'hast', 'page', 'lang', 'bullar', 'lugg']);
  return pick(curl ? ['lockar', 'lockar', 'afro', 'kort'] : ['kort', 'lugg', 'sidbena', 'spikar', 'snagg']);
}
function stageHair(g, stage, curl) {
  if (g === 'k') return pick(curl ? ['lockigt', 'afro', 'lockar', 'dreads', 'hogsvans', 'bullar'] : stage === 'tonaring' ? ['lang', 'hogsvans', 'hast', 'flata', 'page', 'pixie', 'bullar', 'vagigt'] : ['lang', 'vagigt', 'page', 'pixie', 'knut', 'hast', 'flata', 'lugg']);
  return pick(curl ? ['lockar', 'afro', 'dreads', 'kort'] : stage === 'tonaring' ? ['spikar', 'undercut', 'lugg', 'sidbena', 'tuppkam', 'kort'] : ['kort', 'sidbena', 'tupe', 'undercut', 'manknut', 'snagg']);
}
// utseendet förändras när man fyller år
{
  const _gu = growUp;
  growUp = function (s) {
    const before = s.stage; _gu.apply(this, arguments); const L = s.look; if (!L || s.stage === before) return;
    const gene = geneOf(L); L.gene = gene;
    let msg = '';
    if (s.stage === 'barn' && before === 'bebis') { L.fits = genFits(s.g, 'barn', L); L.hair = kidHair(s.g, gene.curl); }
    if (s.stage === 'tonaring') {
      if (['tofsar', 'bullar', 'flator'].includes(L.hair) || chance(.6)) { L.hair = stageHair(s.g, 'tonaring', gene.curl); msg = 'har fixat en ny frisyr inför tonåren'; }
      L.fits = genFits(s.g, 'tonaring', L);
      if (s.g === 'k' && chance(.35)) L.jewel = 'orhangen';
    }
    if (s.stage === 'ung') {
      if (chance(.45)) { L.hair = stageHair(s.g, 'ung', gene.curl); msg = 'har hittat sin egen stil'; }
      if (s.g === 'k' && chance(.3)) L.makeup = pick(['lappstift', 'rouge', 'ogon']);
      if (chance(.08)) L.tattoo = pick(['hjarta', 'stjarna', 'ankare', 'ros']);
      L.fits = genFits(s.g, 'ung', L);
    }
    if (s.stage === 'vuxen' && chance(.3)) { L.gray = 1; msg = 'har fått sina första grå hårstrån'; }
    if (s.stage === 'aldre') { L.gray = 0; if (+L.glasses === 0 && chance(.4)) L.glasses = pick([1, 2]); }
    if (msg) { addMood(s, 'nystil'); logEv(`${s.name} ${msg}.`); }
    UI.simsKey = '';
  };
}
