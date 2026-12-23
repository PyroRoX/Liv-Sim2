// ---- ljud: mixer, effekter, musik och miljö (WebAudio) ---------------------------------------
// Allt ljud går genom en mixer: Musik (med nedtoning), Effekter, Miljö och Gränssnitt → huvudvolym → limiter.
// sfx('namn') och music(på/av) fungerar som förut.
const AU = (() => { let o = { sfx: true, music: true, vol: 1, amb: true, master: .9, musV: .5, sfxV: .8, ambV: .7, mute: false }; try { Object.assign(o, JSON.parse(localStorage.getItem('livssim2-audio') || '{}')); } catch (e) { } return o; })();
function saveAU() { try { localStorage.setItem('livssim2-audio', JSON.stringify(AU)); } catch (e) { } mixApply(); }
let ACX = null;
// grundnivåer per buss: effekterna ska höras över musiken, miljön ligger lägst
const MIX = { out: null, lim: null, bus: {}, duck: null, voices: 0, ambVoices: 0, MAXV: 16, MAXAMB: 12, BAS: { mus: 1.6, sfx: 2.2, ui: .8, amb: 1.2 } };
const ljudTyst = () => (typeof QUIET !== 'undefined' && QUIET) || document.hidden;
function ac() {
  if (!ACX) { try { ACX = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); mixBuild(); } catch (e) { ACX = null; } }
  // 'suspended' efter start och 'interrupted' på iPhone efter samtal eller låst skärm
  if (ACX && ACX.state !== 'running' && ACX.state !== 'closed' && !document.hidden) { try { const p = ACX.resume(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
  return ACX;
}
function mixBuild() {
  const a = ACX, lim = a.createDynamicsCompressor();
  lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .2;
  const out = a.createGain(); out.connect(lim); lim.connect(a.destination);
  MIX.out = out; MIX.lim = lim;
  MIX.duck = a.createGain(); MIX.duck.connect(out);
  for (const k of ['mus', 'sfx', 'ui', 'amb']) { const g = a.createGain(); g.connect(k === 'mus' ? MIX.duck : out); MIX.bus[k] = g; }
  mixApply(true);
}
const volKurva = v => Math.max(0, Math.min(1, +v || 0)) ** 2;
function mixGains() {
  return {
    out: AU.mute ? 0 : volKurva(AU.master) * (AU.vol == null ? 1 : AU.vol),
    mus: MIX.BAS.mus * volKurva(AU.musV), sfx: MIX.BAS.sfx * volKurva(AU.sfxV), ui: MIX.BAS.ui * volKurva(AU.sfxV), amb: MIX.BAS.amb * volKurva(AU.ambV)
  };
}
// ändringar hörs direkt, även på ljud som redan spelas
function mixApply(now) {
  if (!ACX || !MIX.out) return; const t = ACX.currentTime, g = mixGains();
  const set = (p, v) => { if (now) p.value = v; else { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .04); } };
  set(MIX.out.gain, g.out); for (const k in MIX.bus) set(MIX.bus[k].gain, g[k]);
}
// sänk musiken mjukt vid viktiga ljud och samtal och höj den långsamt igen
function duck(db = -5, hold = 1.2) {
  if (!ACX || !MIX.duck) return; const p = MIX.duck.gain, t = ACX.currentTime, cur = p.value;
  MIX.duckTil = Math.max(MIX.duckTil || 0, t + hold);
  p.cancelScheduledValues(t); p.setValueAtTime(cur, t); p.setTargetAtTime(Math.min(cur, Math.pow(10, db / 20)), t, .08); p.setTargetAtTime(1, MIX.duckTil, 1.1);
}
// en kort ton; bus = 'sfx' | 'ui' | 'amb' | 'mus'
function tone(f, d = .12, type = 'sine', v = .12, when = 0, slide = 0, bus = 'sfx') {
  const a = ACX; if (!a || !MIX.out) return;
  const amb = bus === 'amb'; if (amb ? MIX.ambVoices >= MIX.MAXAMB : MIX.voices >= MIX.MAXV) return;
  const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(MIX.bus[bus] || MIX.bus.sfx); o.start(t); o.stop(t + d + .05);
  if (amb) MIX.ambVoices++; else MIX.voices++;
  o.onended = () => { if (amb) MIX.ambVoices--; else MIX.voices--; o.disconnect(); g.disconnect(); };
}
let NOISE = null;
function noiseBuf() { if (NOISE) return NOISE; const a = ACX, b = a.createBuffer(1, a.sampleRate * .5, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return NOISE = b; }
function noiseHit(t, dur, vol, f0, f1, q = 1.2, bus = 'sfx') {
  const a = ACX; if (!a || !MIX.out) return; const amb = bus === 'amb'; if (amb ? MIX.ambVoices >= MIX.MAXAMB : MIX.voices >= MIX.MAXV) return;
  const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t); if (f1) bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.01, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(bp).connect(g).connect(MIX.bus[bus] || MIX.bus.sfx); s.start(t, Math.random() * .3); s.stop(t + dur + .05);
  if (amb) MIX.ambVoices++; else MIX.voices++;
  s.onended = () => { if (amb) MIX.ambVoices--; else MIX.voices--; s.disconnect(); bp.disconnect(); g.disconnect(); };
}
let lastSfx = {};
const SFX_DUCK = { level: [-5, 1.6], wish: [-4, 1.4], bell: [-5, 1.8], social: [-3, 1], money: [-3, .8], fail: [-3, .8] };
const SFX_UI = new Set(['click', 'pop', 'place']);
function sfx(k) {
  if (ljudTyst()) return;
  if (!AU.sfx || !ac() || !MIX.out) return; const now = performance.now(); if (now - (lastSfx[k] || 0) < 120) return; lastSfx[k] = now;
  const b = SFX_UI.has(k) ? 'ui' : 'sfx', T = (f, d, ty, v, w, s) => tone(f, d, ty, v, w, s, b);
  const S = {
    click: () => T(660, .06, 'triangle', .08),
    pop: () => T(520, .08, 'sine', .1, 0, 1.6),
    social: () => { T(523, .1, 'triangle', .08); T(659, .12, 'triangle', .08, .08); },
    fail: () => { T(330, .14, 'sawtooth', .05); T(262, .2, 'sawtooth', .05, .1); },
    money: () => { T(988, .08, 'square', .05); T(1319, .14, 'square', .05, .07); },
    level: () => [523, 659, 784, 1047].forEach((f, i) => T(f, .14, 'triangle', .08, i * .08)),
    wish: () => [659, 784, 988, 1319].forEach((f, i) => T(f, .18, 'sine', .09, i * .07)),
    bell: () => { T(880, .4, 'sine', .1); T(660, .5, 'sine', .08, .25); },
    build: () => T(180, .09, 'square', .06, 0, .6),
    sell: () => T(400, .12, 'triangle', .08, 0, .5),
    place: () => { T(300, .07, 'triangle', .1); T(450, .07, 'triangle', .07, .05); }
  };
  (S[k] || S.click)();
  if (SFX_DUCK[k]) duck(SFX_DUCK[k][0], SFX_DUCK[k][1]);
}

// ---- musik: schemaläggs en stund i förväg med ljudklockan (timern väcker bara schemaläggaren) ----
const MZ = { bus: null, next: 0, step: 0, timer: null, last: 0, mood: null };
const NT = n => 440 * Math.pow(2, (n - 69) / 12);
const MOODS = {
  morgon: { sp: .42, ch: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], sc: [72, 74, 76, 79, 81], mel: .55, bell: .1 },
  dag: { sp: .36, ch: [[53, 57, 60, 64], [60, 64, 67], [55, 59, 62, 65], [57, 60, 64]], sc: [77, 79, 81, 84, 86], mel: .6, bell: .05 },
  kvall: { sp: .5, ch: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]], sc: [69, 72, 74, 76, 79], mel: .45, bell: .08 },
  natt: { sp: .7, ch: [[50, 53, 57, 60, 64], [46, 50, 53, 57], [48, 52, 55, 59], [45, 48, 52, 55]], sc: [74, 76, 77, 81, 84], mel: .25, bell: .2 }
};
function mzMood() { const h = typeof mdHour === 'function' ? mdHour() : 12; return h >= 5 && h < 10 ? 'morgon' : h >= 10 && h < 17 ? 'dag' : h >= 17 && h < 22 ? 'kvall' : 'natt'; }
function mzBus() {
  const a = ACX; if (MZ.bus) return MZ.bus;
  const g = a.createGain(), d = a.createDelay(1), fb = a.createGain(), lp = a.createBiquadFilter();
  g.gain.value = 1; d.delayTime.value = .31; fb.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 2200;
  g.connect(MIX.bus.mus); g.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(MIX.bus.mus);
  return MZ.bus = g;
}
function mzVoice(f, t, dur, vol, type = 'triangle', att = .02, cut = 3000) {
  const a = ACX, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cut;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setTargetAtTime(0, t + Math.max(att, dur * .6), dur * .25);
  o.connect(lp).connect(g).connect(mzBus()); o.start(t); o.stop(t + dur * 1.6 + .1);
  o.onended = () => { o.disconnect(); lp.disconnect(); g.disconnect(); };
}
function mzStep() {
  const a = ACX; if (!a) return;
  const moodK = mzMood(), M = MOODS[moodK];
  while (MZ.next < a.currentTime + .5) {
    const t = Math.max(MZ.next, a.currentTime + .02), st = MZ.step, ch = M.ch[Math.floor(st / 16) % M.ch.length];
    if (st % 16 === 0) for (const n of ch) { mzVoice(NT(n), t, M.sp * 16, .016, 'sine', M.sp * 3, 1400); mzVoice(NT(n) * 1.004, t, M.sp * 16, .01, 'triangle', M.sp * 4, 900); }
    if (st % 8 === 0) mzVoice(NT(ch[0] - 12), t, M.sp * 7, .045, 'sine', .03, 600);
    if (moodK === 'dag' && st % 4 === 2) mzVoice(NT(ch[st % ch.length] + 12), t, M.sp * 1.2, .018, 'triangle', .01, 2000);
    if (Math.random() < M.mel && st % 2 === 0) { const n = M.sc[Math.floor(Math.random() * M.sc.length)]; mzVoice(NT(n), t, M.sp * (Math.random() < .3 ? 3 : 1.6), .03, 'triangle', .015, 2600); }
    if (Math.random() < M.bell * .25) mzVoice(NT(M.sc[Math.floor(Math.random() * M.sc.length)] + 12), t + M.sp * .5, 1.4, .012, 'sine', .005, 6000);
    MZ.step++; MZ.next = t + M.sp;
  }
}
function music(on) {
  if (MZ.timer) { clearInterval(MZ.timer); MZ.timer = null; }
  if (!on || !ac() || !MIX.out) return;
  MZ.next = ACX.currentTime + .1; MZ.step = 0;
  MZ.timer = setInterval(() => { if (!AU.music || ljudTyst() || ACX.state !== 'running') { MZ.next = ACX ? ACX.currentTime + .1 : 0; return; } mzStep(); }, 150);
}

// ---- knaster från brasor och eldstäder som syns på skärmen ----
const FIRE_DRAWS = new Set(['fireplace', 'stove2', 'firepit']);
let fireNext = 0;
setInterval(() => {
  try {
    if (!G || !AU.amb || !ACX || ACX.state !== 'running' || ljudTyst() || UI.mode !== 'live') return;
    if (typeof mbFireOn !== 'function') return;
    const fires = G.objs.filter(o => FIRE_DRAWS.has(OBJ[o.t].draw) && !o.hidden && mbFireOn(o) && (() => { const [cx, cy] = objCenter(o), [sx, sy] = worldToScreen(cx, cy, 20); return sx > -50 && sy > -50 && sx < R.cw + 50 && sy < R.ch + 50; })());
    if (!fires.length) return;
    const t = ACX.currentTime; if (t < fireNext) return;
    const v = Math.min(1, .6 + R.cam.z * .25) * .05;
    noiseHit(t, .03 + Math.random() * .06, v * (.5 + Math.random()), 1500 + Math.random() * 3000, 0, 2, 'amb');
    if (Math.random() < .3) noiseHit(t + .04, .02, v * .6, 3500, 0, 3, 'amb');
    fireNext = t + .08 + Math.random() * .35;
  } catch (e) { tyst(e); }
}, 90);

// ---- ljudkuliss: regn, vind, sorl, fåglar, syrsor och kyrkklockor ----
const AMB = { on: false, nodes: null, nextBird: 0, nextCricket: 0, bellAt: -1 };
function ambNodes() {
  const a = ac(); if (!a || !MIX.out) return null;
  if (AMB.nodes) return AMB.nodes;
  const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const mk = (type, f, q) => { const src = a.createBufferSource(); src.buffer = buf; src.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = a.createGain(); g.gain.value = 0; src.connect(fl).connect(g).connect(MIX.bus.amb); src.start(); return { g, fl }; };
  AMB.nodes = { rain: mk('bandpass', 1400, .6), wind: mk('lowpass', 380, 1), hum: mk('lowpass', 160, .7) };
  return AMB.nodes;
}
function ambSet(node, v) { const a = ACX; if (!a || !node) return; node.g.gain.setTargetAtTime(v, a.currentTime, .6); }
function ambTick() {
  const quiet = !AU.amb || !G || ljudTyst() || UI.mode !== 'live' || !ACX || ACX.state !== 'running';
  if (quiet) { if (AMB.nodes) for (const k in AMB.nodes) ambSet(AMB.nodes[k], 0); return; }
  const N = ambNodes(); if (!N) return;
  const hr = hourOf(), se = seasonOf()[0], z = R.cam.z, st = wxNow('storm');
  ambSet(N.rain, G.weather === 'regn' ? (AMB.inne ? .012 : .05) : 0);   // inne hörs regnet på rutan (miljo.js)
  ambSet(N.wind, st ? .09 + Math.sin(R.time * .7) * .03 : G.weather === 'sno' ? .025 : .008);
  ambSet(N.hum, (hr > 6 && hr < 22 ? .02 * Math.min(1, 1.2 - z * .4) : .006) * (G.weather === 'sno' ? .45 : 1));   // snön dämpar stan
  const now = ACX.currentTime;
  // fågelkvitter på morgonen och dagen
  if (now > AMB.nextBird) {
    const morning = hr >= 4.5 && hr < 10, day = hr >= 10 && hr < 19;
    if ((morning || day) && se !== 'vinter' && G.weather !== 'regn') { const f = 2200 + Math.random() * 1800, n = 2 + rnd(4); for (let i = 0; i < n; i++) tone(f * (1 + (Math.random() - .5) * .2), .06 + Math.random() * .05, 'sine', morning ? .035 : .02, i * .09, 1.2 + Math.random() * .4, 'amb'); }
    AMB.nextBird = now + ((hr >= 4.5 && hr < 10 ? 1.5 : 4) + Math.random() * 4) * (se === 'var' ? .6 : 1);   // flest fåglar på våren
  }
  // syrsor sommarnätter
  if (now > AMB.nextCricket) {
    if (!AMB.nattFil && (se === 'sommar' || se === 'var') && darkness() > .3 && G.weather !== 'regn') for (let i = 0; i < 3; i++) tone(4600, .025, 'square', .006, i * .05, 0, 'amb');
    AMB.nextCricket = now + .4 + Math.random() * .6;
  }
  // kyrkklockor kl 12 och på söndagsmorgonen (weekday 0 = söndag)
  const m = minOfDay(); if ((m === 12 * 60 || (weekday(G.t) === 0 && m === 10 * 60) || (typeof kyrkaBells === 'function' && kyrkaBells(m))) && AMB.bellAt !== Math.floor(G.t)) { AMB.bellAt = Math.floor(G.t); for (let i = 0; i < 4; i++) { tone(392, 1.6, 'sine', .05, i * 1.1, 0, 'amb'); tone(784, 1.2, 'sine', .015, i * 1.1, 0, 'amb'); } }
}
function ambThunder() {
  if (!AU.amb || !ACX || ljudTyst()) return; const a = ACX, N = ambNodes(); if (!N) return;
  const t = a.currentTime + .4 + Math.random() * 1.2, g = N.wind.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(.02, t); g.linearRampToValueAtTime(.35, t + .15); g.exponentialRampToValueAtTime(.02, t + 2.5);
}

// ---- Inställningar: huvudvolym, musik, effekter, miljö, pladder och tyst-knapp (hörs direkt) ----
const LJUD_INST = [['master', 'Huvudvolym', null], ['musV', 'Musik', 'music'], ['sfxV', 'Effekter', 'sfx'], ['ambV', 'Miljö', 'amb']], LJUD_ID = { music: 's-mus', sfx: 's-sfx', amb: 's-amb' };
function ljudInstHtml() {
  const tog = (id, on, ja = 'På', nej = 'Av') => `<button id="${id}" class="tog ${on ? 'on' : ''}">${on ? ja : nej}</button>`;
  return `<div><span>Ljud</span>${tog('s-mute', !AU.mute, 'På', 'Allt tyst')}</div>` +
    LJUD_INST.map(([k, n, p]) => `<div><span>${n}</span><span class="ljr"><input type="range" min="0" max="100" step="5" id="s-v-${k}" value="${Math.round((AU[k] ?? .7) * 100)}" aria-label="${n}">${p ? tog(LJUD_ID[p], AU[p]) : ''}</span></div>`).join('') +
    `<div><span>Pladder när folk pratar</span>${tog('s-prat', AU.prat !== false)}</div>`;
}
function ljudInstKoppla() {
  const $i = id => document.getElementById(id);
  $i('s-mute').onclick = () => { AU.mute = !AU.mute; saveAU(); ac(); mainMenu(); };
  for (const [k, , p] of LJUD_INST) {
    const r = $i('s-v-' + k); if (r) { r.oninput = () => { AU[k] = r.value / 100; mixApply(); }; r.onchange = () => { saveAU(); if (k !== 'musV' && k !== 'ambV') sfx('click'); }; }
    const b = p && $i(LJUD_ID[p]); if (b) b.onclick = () => { AU[p] = !AU[p]; saveAU(); ac(); if (p === 'music') music(AU.music); if (p === 'sfx') sfx('click'); mainMenu(); };
  }
  $i('s-prat').onclick = () => { AU.prat = AU.prat === false; saveAU(); mainMenu(); };
}

// ---- appen göms och kommer tillbaka (låst skärm, samtal, byte av app) ----
document.addEventListener('visibilitychange', () => {
  if (!ACX) return;
  try { if (document.hidden) { if (ACX.state === 'running') ACX.suspend(); } else ac(); } catch (e) { }
});
// iPhone kräver ett tryck för att starta ljudet igen efter ett samtal ('interrupted')
for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, () => { if (ACX && ACX.state !== 'running') ac(); }, { capture: true, passive: true });
