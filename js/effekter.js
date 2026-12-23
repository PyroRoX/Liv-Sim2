// ---- effekter: ljudfiler (ljud/fx), dina valda kodljud, handlingsljud, steg, husdjur, prat och position ----
// Filerna står i LJUD_FILER (js/ljuddata.js, genereras av tools/ljud/bygg.js). Saknas en fil, eller körs spelet
// från file:// där fetch är stoppat, spelas kodljudet i stället eller inget alls, utan fel.
const EF = { buf: {}, laddar: {}, sist: {}, loopar: new Map(), pengar: null, fas: new WeakMap(), steg: new WeakMap(), st: new WeakMap(), sett: new WeakSet(), prat: 0, djur: 0 };
const efFilerOk = () => location.protocol !== 'file:' && typeof LJUD_FILER !== 'undefined';
// undefined = laddas, null = finns inte, annars AudioBuffer
function efLadda(n) {
  if (EF.buf[n] !== undefined) return EF.buf[n];
  if (!efFilerOk() || !LJUD_FILER[n] || !ACX) return null;
  if (!EF.laddar[n]) EF.laddar[n] = fetch(LJUD_FILER[n].f).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then(b => new Promise((ok, fel) => ACX.decodeAudioData(b, ok, fel))).then(b => { EF.buf[n] = b; }).catch(() => { EF.buf[n] = null; });
  return undefined;
}
// gränssnittsljuden laddas först, resten när de behövs
const EF_FORST = ['klick', 'oppna', 'stang', 'pengar-in', 'pengar-ut'];
const vari = (k = .04) => 1 + (Math.random() * 2 - 1) * k;           // tonhöjd ±4 %
const efVol = () => Math.pow(10, (Math.random() * 2 - 1) * 1.5 / 20);  // nivå ±1,5 dB
// spelar ett filljud; o = { bus, vol, pan, loop, nar }. Returnerar noden, eller null om filen inte finns än
function efSpela(n, o = {}) {
  const a = ACX; if (!a || !MIX.out) return null; const b = efLadda(n); if (!b) return null;
  const L = LJUD_FILER[n], bus = o.bus || 'sfx', amb = bus === 'amb';
  if (!o.loop && (amb ? MIX.ambVoices >= MIX.MAXAMB : MIX.voices >= MIX.MAXV)) return null;
  const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime + (o.nar || 0); s.buffer = b;
  let ut = g; if (o.pan != null && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = o.pan; g.connect(p); ut = p; s.pan = p; }
  ut.connect(MIX.bus[bus] || MIX.bus.sfx); s.connect(g); s.g = g;
  const v = (L.g ?? 1) * (o.vol ?? 1);
  if (o.loop && L.slinga) {
    s.loop = true; s.loopStart = L.slinga[0]; s.loopEnd = L.slinga[1];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .4);
    s.start(t, L.slinga[0] + Math.random() * (L.slinga[1] - L.slinga[0]));
  } else {
    s.playbackRate.value = vari(o.tonh ?? .04); g.gain.value = v * efVol();
    const V = L.v || [[0, b.duration]]; let i = Math.floor(Math.random() * V.length);
    if (V.length > 1 && i === EF.sist[n]) i = (i + 1) % V.length; EF.sist[n] = i;   // aldrig samma variant två gånger i rad
    s.start(t, V[i][0], V[i][1]); if (amb) MIX.ambVoices++; else MIX.voices++; s.rakna = 1;
  }
  s.onended = () => { if (s.rakna) { if (amb) MIX.ambVoices--; else MIX.voices--; } s.disconnect(); g.disconnect(); if (s.pan) s.pan.disconnect(); };
  return s;
}
function efTona(s, fade = .4) { if (!s || !ACX) return; const t = ACX.currentTime, g = s.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade); try { s.stop(t + fade + .05); } catch (e) { } }

// ---- dina valda kodljud (B i ljudprovet): lyckat, fel, placera, ny nivå och klocka ----
const MARIMBA = [[1, 1, .45], [3.93, .18, .12], [9.4, .05, .05]], KLOCKA = [[1, 1, 1.4], [2, .35, .9], [2.76, .25, .6], [4.07, .12, .35], [5.4, .06, .2]];
function klang(f, t, delar, v, bus = 'sfx', filter = 0) {
  const a = ACX; if (MIX.voices >= MIX.MAXV) return; const g = a.createGain(); g.gain.value = v; let ut = g;
  if (filter) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = filter; g.connect(lp); ut = lp; }
  ut.connect(MIX.bus[bus]); let max = 0, kvar = delar.length; MIX.voices++;
  for (const [r, s, d] of delar) {
    const o = a.createOscillator(), e = a.createGain(); o.frequency.value = f * r;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(s, t + .005); e.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(e).connect(g); o.start(t); o.stop(t + d + .05); max = Math.max(max, d);
    o.onended = () => { o.disconnect(); e.disconnect(); if (--kvar === 0) { MIX.voices--; g.disconnect(); if (ut !== g) ut.disconnect(); } };
  }
}
function svep(f0, f1, t, d, v, bus = 'sfx') {
  const a = ACX; if (MIX.voices >= MIX.MAXV) return; const o = a.createOscillator(), g = a.createGain();
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(MIX.bus[bus]); o.start(t); o.stop(t + d + .05); MIX.voices++; o.onended = () => { MIX.voices--; o.disconnect(); g.disconnect(); };
}
const EF_KOD = {
  wish: t => { const k = vari(); [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => klang(f * k, t + i * .075, MARIMBA, .075 * efVol() * (i === 3 ? 1.1 : 1))); },
  fail: t => { const k = vari(.02); klang(329.63 * k, t, [[1, 1, .22], [2, .25, .1]], .06, 'sfx', 1400); klang(261.63 * k, t + .13, [[1, 1, .32], [2, .2, .12]], .06, 'sfx', 1200); },
  place: t => { const k = vari(), v = .11 * efVol(); noiseHit(t, .05, v * .7, 950 * k, 0, 3, 'ui'); svep(170 * k, 105 * k, t, .1, v, 'ui'); },
  level: t => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => klang(f, t + i * .09, KLOCKA.map(([r, s, d]) => [r, s, d * .7]), .055)); [261.63, 329.63, 392].forEach(f => klang(f, t + .36, [[1, .5, 1.2], [2, .1, .6]], .03, 'sfx', 1800)); },
  bell: t => { klang(659.25, t, KLOCKA, .07); klang(523.25, t + .42, KLOCKA, .066); }
};
// sfx('namn') väljer filljud, kodljud eller det gamla ljudet (i ljud.js)
const EF_FIL = { click: ['klick', 'ui'], sell: ['pengar-in', 'sfx'] };
{
  const _s = sfx;
  sfx = function (k) {
    if (ljudTyst() || !AU.sfx || !ac() || !MIX.out) return;
    const nu = performance.now(); if (nu - (lastSfx[k] || 0) < 120) return;
    let fil = EF_FIL[k];
    const g = typeof G !== 'undefined' && G;
    if (k === 'money') { const ut = EF.pengar != null && g && g.money < EF.pengar; fil = [ut ? 'pengar-ut' : 'pengar-in', 'sfx']; }
    if (g) EF.pengar = g.money;
    if (fil && efSpela(fil[0], { bus: fil[1] })) { lastSfx[k] = nu; if (SFX_DUCK[k]) duck(SFX_DUCK[k][0], SFX_DUCK[k][1]); return; }
    if (EF_KOD[k]) { lastSfx[k] = nu; EF_KOD[k](ACX.currentTime + .005); if (SFX_DUCK[k]) duck(SFX_DUCK[k][0], SFX_DUCK[k][1]); return; }
    _s.apply(this, arguments);
  };
}
// öppna och stänga rutor (anropas från modern.js); faller tillbaka på det gamla bruset
function efRuta(oppen) { if (!AU.sfx || !ACX || ljudTyst()) return; if (!efSpela(oppen ? 'oppna' : 'stang', { bus: 'ui' }) && oppen) noiseHit(ACX.currentTime, .22, .035, 500, 2200, .8, 'ui'); }

// ---- position: panorering efter läget på skärmen, tystare utzoomat, tyst utanför bild ----
function efPos(wx, wy, z = 0) {
  if (typeof worldToScreen !== 'function' || !R.cw) return null;
  if (typeof venueSim !== 'undefined' && venueSim) return null;
  const [sx, sy] = worldToScreen(wx, wy, z), ux = Math.max(0, -sx, sx - R.cw) / R.cw, uy = Math.max(0, -sy, sy - R.ch) / R.ch, ute = Math.max(ux, uy);
  if (ute > .35) return null;
  const zoom = Math.max(.25, Math.min(1, (R.cam.z - .25) / .75));
  return { pan: Math.max(-1, Math.min(1, (sx / R.cw) * 2 - 1)) * .7, vol: zoom * (1 - ute / .35) };
}

// ---- handlingar: ljud medan någon lagar mat, duschar, diskar, skriver eller tittar på tv ----
const EF_HANDL = {
  laga: 'matlagning', grupp: 'matlagning', grilla: 'matlagning', dusch: 'dusch', bada: ['dusch', .5],
  tvatta_hander: ['disk', .7], borsta: ['disk', .5], diska: 'disk', tvatta_klader: ['disk', .5],
  dator_spela: 'tangentbord', surfa: 'tangentbord', programmera: 'tangentbord', skriva: 'tangentbord', jobb_sok: 'tangentbord',
  tv: 'tv', tvspel: 'tv'
};
// engångsljud när en handling börjar (och för läsning då och då)
const EF_START = { toa: ['toalett', 2.5], klader: ['klader', 0], las: ['bok', 0], las_kok: ['bok', 0] };
function efHandling(s) {
  const a = s.cur, p = a && a.ph && a.ph[a.pi]; if (!p || p.k !== 'do') return null;
  if (a.k === 'social') return 'prat';
  if (a.k === 'mop') return 'skrubb';
  return a.it || null;
}
// tv: dämpat sorl av röster och musik genom en vägg av lågpass
function efTv(vol, pan) {
  const a = ACX, s = a.createBufferSource(), bp = a.createBiquadFilter(), lfo = a.createOscillator(), lg = a.createGain(), g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : null;
  s.buffer = noiseBuf(); s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.6;
  lfo.frequency.value = 3.2; lg.gain.value = 500; lfo.connect(lg).connect(bp.frequency);
  s.connect(bp).connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(MIX.bus.sfx); } else g.connect(MIX.bus.sfx);
  const t = a.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * vol, t + .5); s.start(); lfo.start();
  s.g = g; s.pan = p; s.onended = () => { lfo.stop(); for (const n of [s, bp, lfo, lg, g, p]) if (n) n.disconnect(); };
  return s;
}
// pladder: mjuka stavelser, ljusare röst ju yngre (en egen röst per person)
const EF_ROST = { bebis: 560, barn: 430, tonaring: 300, ung: 240, vuxen: 220, aldre: 200 };
function efPrat(s, pos) {
  const a = ACX; if (MIX.voices >= MIX.MAXV - 2) return;
  const id = String(s.id || s.name || ''), h = [...id].reduce((x, c) => (x * 31 + c.charCodeAt(0)) % 997, 7);
  const f = (EF_ROST[s.stage] || 220) * (.85 + (h % 40) / 100) * vari(.08), t = a.currentTime, d = .06 + Math.random() * .09;
  const o = a.createOscillator(), bp = a.createBiquadFilter(), g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : null;
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (Math.random() < .5 ? 1.12 : .9), t + d);
  bp.type = 'bandpass'; bp.frequency.value = f * (2.5 + Math.random() * 2); bp.Q.value = 2;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06 * pos.vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(bp).connect(g); if (p) { p.pan.value = pos.pan; g.connect(p).connect(MIX.bus.sfx); } else g.connect(MIX.bus.sfx);
  o.start(t); o.stop(t + d + .03); MIX.voices++; o.onended = () => { MIX.voices--; for (const n of [o, bp, g, p]) if (n) n.disconnect(); };
}
// golvet under fötterna avgör stegljudet
function efGolv(s) {
  const x = Math.floor(s.x), y = Math.floor(s.y);
  if (y >= 0 && y < LOT_H && x >= 0 && x < W && typeof lvLot === 'function') {
    const F = lvLot(s.lv | 0).floor, f = F && F[y] ? F[y][x] : -1;
    if (f >= 0 && FLOORS[f]) return { plank: 'steg-tra', carpet: 'steg-matta', tile: 'steg-kakel', check: 'steg-kakel' }[FLOORS[f].p] || 'steg-tra';
  }
  if (y >= SIDEWALK) return 'steg-kakel';
  try { if (seasonOf()[0] === 'vinter' && typeof wxNow === 'function' && /snö/i.test(JSON.stringify(wxNow()))) return 'steg-sno'; } catch (e) { tyst(e); }
  return 'steg-gras';
}
function efTick() {
  const a = ACX; if (!a || !MIX.out || a.state !== 'running' || typeof G === 'undefined' || !G || !AU.sfx || ljudTyst()) { efAllaTyst(); return; }
  EF.pengar = G.money;
  const snabb = (G.speed || 1) > 2, nu = a.currentTime, aktiva = new Set();
  let steg = 0;
  for (const s of (typeof hh === 'function' ? hh() : [])) {
    if (s.state !== 'here') continue;
    const pos = efPos(s.x, s.y, (s.lv | 0) * 2.6); if (!pos) continue;
    const h = efHandling(s), key = s.cur ? (s.cur.uid || s.cur.n) + ':' + s.cur.pi : null;
    // ny fas: engångsljud
    if (key && EF.fas.get(s) !== key) {
      EF.fas.set(s, key);
      const st = h && EF_START[h]; if (st && !snabb) efSpela(st[0], { pan: pos.pan, vol: pos.vol, nar: st[1] });
    }
    if (h === 'las' || h === 'las_kok') { if (!snabb && Math.random() < .5 / 6) efSpela('bok', { pan: pos.pan, vol: pos.vol * .7 }); }
    else if (h === 'prat') { if (AU.prat !== false && nu > EF.prat) { efPrat(s, pos); EF.prat = nu + .12 + Math.random() * .3; } }
    else if (h === 'skrubb') { if (!snabb && Math.random() < .35) noiseHit(nu, .18, .05 * pos.vol, 1800, 900, 1.5); }
    else if (h && EF_HANDL[h]) {
      const [n, v] = Array.isArray(EF_HANDL[h]) ? EF_HANDL[h] : [EF_HANDL[h], 1], k = s.id + ':' + n; aktiva.add(k);
      let L = EF.loopar.get(k);
      if (!L) { const nod = n === 'tv' ? efTv(pos.vol * v, pos.pan) : efSpela(n, { loop: true, pan: pos.pan, vol: pos.vol * v }); if (nod) EF.loopar.set(k, L = { nod, v, n }); }
      else { const g = L.nod.g.gain, mal = (L.n === 'tv' ? .05 : (LJUD_FILER[L.n].g ?? 1)) * pos.vol * L.v; g.setTargetAtTime(mal, nu, .2); if (L.nod.pan) L.nod.pan.pan.setTargetAtTime(pos.pan, nu, .2); }
    }
    // steg: bara i normal fart, högst två personer åt gången
    if (s.anim === 'walk' && s.path && s.path.length && !snabb && steg < 2) {
      steg++; const sen = EF.steg.get(s) || 0;
      if (nu >= sen) { efSpela(efGolv(s), { pan: pos.pan, vol: pos.vol * (s.stage === 'bebis' || s.stage === 'barn' ? .6 : 1) }); EF.steg.set(s, nu + .42 / ((G.speed || 1) > 1 ? 1.4 : 1)); }
    }
  }
  for (const [k, L] of EF.loopar) if (!aktiva.has(k)) { efTona(L.nod); EF.loopar.delete(k); }
  // dörren när någon går hemifrån eller kommer hem
  for (const s of (typeof hh === 'function' ? hh() : [])) {
    const fore = EF.st.get(s); EF.st.set(s, s.state);
    if (fore && fore !== s.state && (fore === 'here' || s.state === 'here') && !snabb && typeof frontDoor === 'function') {
      const d = frontDoor(), pos = d && efPos(d[0] + .5, d[1] + .5); if (pos) { efSpela('dorr-oppna', { pan: pos.pan, vol: pos.vol }); efSpela('dorr-stang', { pan: pos.pan, vol: pos.vol, nar: .9 }); }
    }
  }
  // bilar som kommer till huset och bussar som stannar vid hållplatsen
  if (!snabb) {
    if (typeof CARS !== 'undefined') for (const c of CARS) if (!EF.sett.has(c)) { EF.sett.add(c); const pos = efPos(Math.max(0, c.x + 4), SIDEWALK + 1.5); if (pos) efSpela('bil', { pan: pos.pan, vol: pos.vol * .8 }); }
    if (typeof TR !== 'undefined' && TR.cars) for (const c of TR.cars) {
      if (c.kind !== 'buss') continue;
      if (c.dwell > 4.5 && !EF.sett.has(c)) { EF.sett.add(c); const [x, y] = trXY(c), pos = efPos(x, y); if (pos) efSpela('buss-dorr', { pan: pos.pan, vol: pos.vol }); }
      else if (!(c.dwell > 0)) EF.sett.delete(c);
    }
  }
  // husdjuren låter av sig ibland (inte på natten)
  if (!snabb && nu > EF.djur && typeof petsHere === 'function') {
    EF.djur = nu + 20 + Math.random() * 40; const hr = typeof hourOf === 'function' ? hourOf() : 12;
    const p = petsHere()[Math.floor(Math.random() * petsHere().length)];
    if (p && hr >= 7 && hr < 22) { const pos = efPos(p.x, p.y); if (pos) efSpela(p.kind === 'hund' ? 'hund' : Math.random() < .5 ? 'katt' : 'katt2', { pan: pos.pan, vol: pos.vol * .8 }); }
  }
}
function efAllaTyst() { for (const L of EF.loopar.values()) efTona(L.nod, .2); EF.loopar.clear(); }
setInterval(() => { try { efTick(); } catch (e) { tyst(e); } }, 250);
// ladda gränssnittsljuden vid första trycket
addEventListener('pointerdown', function f() { if (ac()) { for (const n of EF_FORST) efLadda(n); removeEventListener('pointerdown', f); } });
