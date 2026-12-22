/* Liv_Sim 2 – bakgrund: sparning, sparplatser, sparfiler, flyttkod, molnsparning, notiser, ljud */
'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// fel som fångas utan åtgärd syns i testläge (localStorage 'livsim2-test' = '1', ?test i adressen eller tyst.on = true):
// varje sorts fel loggas en gång och räknas i tyst.n
function tyst(e) {
  if (tyst.on == null) { try { tyst.on = localStorage.getItem('livsim2-test') === '1' || /[?&]test\b/.test(location.search); } catch (er) { tyst.on = false; } }
  if (!tyst.on) return;
  const k = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); tyst.n = tyst.n || {}; tyst.n[k] = (tyst.n[k] || 0) + 1;
  if (tyst.n[k] === 1) console.warn('Tyst fel:', e);
}
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(Math.abs(r), Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };

// ---- sparplatser ------------------------------------------------------------------------
const SAVE_V = 2;
const SLOTK = n => n > 1 ? 'livsim2-g2-' + n : 'livsim2-g2';
let SLOT = 1; try { SLOT = Math.min(3, Math.max(1, +localStorage.getItem('livsim2-g2-slot') || 1)); } catch (e) { }
let K = SLOTK(SLOT);

function packState() {
  const s = JSON.parse(JSON.stringify(G, (k, v) => (typeof v === 'function' ? undefined : v)));
  if (typeof UI !== 'undefined' && UI.build.orig) s.lot = JSON.parse(JSON.stringify(UI.build.orig)); // obetalt bygge sparas inte
  for (const sim of s.sims) {
    const live = G.sims.find(x => x.id === sim.id);
    if (live && live.cur && live.cur.exitPos) { sim.x = live.cur.exitPos[0]; sim.y = live.cur.exitPos[1]; }
    sim.cur = null; sim.path = null; sim.bub = null; sim.anim = null; sim.lockUntil = 0;
    if (sim.stage !== 'bebis') sim.pose = 'stand';
    sim.q = (sim.q || []).filter(a => !a.ph);
    if (sim.role === 'walker' || sim.role === 'service') sim._drop = 1;
  }
  s.sims = s.sims.filter(x => !x._drop);
  for (const p of s.pets || []) { p.path = null; p.act = null; p.lockUntil = 0; p.bub = null; p.anim = null; p.z = 0; }
  s.v = SAVE_V; s.app = 'livsim2'; s.savedAt = Date.now();
  if (G.speed === 0) s.bgPaused = 1; else delete s.bgPaused; // pausat spel står still när du är borta
  return s;
}
function save() {
  if (!G) return;
  try {
    const s = packState(); G.savedAt = s.savedAt; const j = JSON.stringify(s);
    localStorage.setItem(K, j);
    if (!G.over && Date.now() - (save.bk || 0) > 600000) { save.bk = Date.now(); localStorage.setItem(K + '-bak', j); }
  } catch (e) { console.warn('Sparning misslyckades', e); }
}
function validSave(o) { return o && o.v === SAVE_V && o.app === 'livsim2' && Array.isArray(o.sims) && o.lot; }
function fixState(s) {
  const d = { food: [], puddles: [], bills: [], arrivals: [], royalty: [], log: [], rels: {}, npcs: [], stats: { earned: 0 }, power: true, weather: 'sol', speed: 1 };
  for (const k in d) if (s[k] == null) s[k] = d[k];
  s.set = Object.assign({ fw: true, fwl: 'full', aging: 'normal', notify: false, bg: 'lever', walls: 'kap', evAuto: 'borta' }, s.set || {});
  if (!s.ev) s.ev = { q: [], last: {} };
  if (!Array.isArray(s.pets)) s.pets = [];
  for (const o of s.objs || []) delete o.hidden; // en möbel som var lyft när spelet sparades
  if (s.set.bg === 'paus' || s.set.bg === 'fortsatt') s.set.bg = 'lever'; // gamla inställningar
  s.speed = 1;
  // pengar och behov som blivit NaN sparas som null i JSON: laga dem så att de inte smittar vidare
  if (!Number.isFinite(s.money)) s.money = 0;
  for (const sim of s.sims || []) if (sim.needs) for (const k in sim.needs) if (!Number.isFinite(sim.needs[k])) sim.needs[k] = 50;
  if (typeof ageMigrate === 'function') ageMigrate(s);   // ålder i levnadsår (alder.js)
  if (typeof kyrkaMigrate === 'function') kyrkaMigrate(s);   // gravarna på kyrkogården (kyrka.js)
  for (const sim of s.sims) { sim.q = sim.q || []; sim.moodlets = sim.moodlets || []; sim.wishes = sim.wishes || []; sim.rewards = sim.rewards || {}; sim.dir = sim.dir || [0, 1]; sim.state = sim.state || 'here'; if (sim.g !== 'k' && sim.g !== 'm') sim.g = Math.random() < .5 ? 'k' : 'm'; }
  return s;
}
function loadSlot() {
  try { const s = JSON.parse(localStorage.getItem(K)); if (!validSave(s)) return null; return fixState(s); } catch (e) { return null; }
}
function saveSlotInfo(n) {
  try {
    const o = JSON.parse(localStorage.getItem(SLOTK(n)) || 'null'); if (!validSave(o)) return null;
    const m = o.sims.filter(s => s.role === 'hh');
    return { name: o.name, n: m.length, names: m.map(s => s.name).join(', '), day: Math.floor((o.t || 0) / 1440) + 1, money: Math.round(o.money || 0), at: o.savedAt || 0, over: !!o.over };
  } catch (e) { return null; }
}
function useSlot(n) { if (G) save(); SLOT = n; K = SLOTK(n); try { localStorage.setItem('livsim2-g2-slot', n); } catch (e) { } closeModal(); bootGame(); }
function slotModal() {
  if (G) save();
  const rows = [1, 2, 3].map(n => {
    const i = saveSlotInfo(n), cur = n === SLOT;
    return `<div class="slot ${cur ? 'cur' : ''}"><div><b>Plats ${n}${cur ? ' · spelas nu' : ''}</b><br><span class="sub">${i ? `Familjen ${esc(i.name)} · ${esc(i.names)} · dag ${i.day} · ${i.money.toLocaleString('sv-SE')} kr${i.at ? '<br>Sparad ' + new Date(i.at).toLocaleString('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}` : 'Tom'}</span></div>
    <span class="row nowrap">${cur ? '' : `<button data-slot="${n}">${i ? 'Spela' : 'Ny familj'}</button>`}${i && !cur ? `<button data-sdel="${n}" class="ghost">Radera</button>` : ''}</span></div>`;
  }).join('');
  modal(`<h2>Sparplatser</h2><p class="sub">Ha upp till tre familjer samtidigt. De andra står still medan du spelar.</p>${rows}
  <h3>Sparfil</h3><p class="sub">Säkerhetskopia eller flytt till en annan enhet.</p>
  <div class="row"><button id="fexp">Ladda ner sparfil</button><button id="fimp">Läs in sparfil</button><button id="fbak">Återställ automatisk kopia</button><button id="xfer">Flyttkod</button></div>
  <input type="file" id="ffile" accept=".json,.txt,application/json,text/plain" hidden><p id="fmsg" class="sub"></p>
  <div class="row end"><button class="primary" id="ok">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-slot]').forEach(b => b.onclick = () => useSlot(+b.dataset.slot));
  $$('[data-sdel]').forEach(b => b.onclick = () => {
    if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = 'Säker?'; setTimeout(() => { if (b.isConnected) { b.dataset.c = ''; b.textContent = 'Radera'; } }, 3000); return; }
    try { localStorage.removeItem(SLOTK(+b.dataset.sdel)); localStorage.removeItem(SLOTK(+b.dataset.sdel) + '-bak'); } catch (e) { } slotModal();
  });
  $('#fexp').onclick = async () => {
    if (!G) return; save();
    const txt = JSON.stringify({ app: 'livsim2', v: SAVE_V, at: Date.now(), data: packState() }), fn = `liv-sim2-${(G.name || 'familj').toLowerCase().replace(/[^a-zåäö0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.json`;
    if (window.LivApk) { const plats = LivApk.sparaFil(fn, txt); $('#fmsg').textContent = plats ? `Sparfilen sparades i ${plats}. Lägg den på ett säkert ställe.` : 'Sparfilen kunde inte sparas.'; return; }   // appen (js/apk.js)
    try { const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; if (dl) { await dl.save({ filename: fn, data: txt }); $('#fmsg').textContent = 'Sparfilen sparades. Lägg den på ett säkert ställe.'; return; } } catch (err) { $('#fmsg').textContent = 'Sparfilen sparades inte.'; return; }
    const blob = new Blob([txt], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fn; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    $('#fmsg').textContent = 'Sparfilen laddades ner. Spara den på ett säkert ställe.';
  };
  $('#fimp').onclick = () => $('#ffile').click();
  $('#ffile').onchange = e => {
    const f = e.target.files && e.target.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { try { const o = parseSaveText(String(r.result).trim()); localStorage.setItem(K, JSON.stringify(o)); closeModal(); bootGame(); } catch (err) { $('#fmsg').textContent = 'Filen kunde inte läsas. Välj en sparfil från Liv_Sim 2.'; } };
    r.readAsText(f);
  };
  $('#fbak').onclick = () => {
    let b = null; try { b = localStorage.getItem(K + '-bak'); } catch (e) { }
    if (!b) { $('#fmsg').textContent = 'Det finns ingen automatisk kopia för den här platsen ännu.'; return; }
    const o = JSON.parse(b);
    if ($('#fbak').dataset.c !== '1') { $('#fbak').dataset.c = '1'; $('#fbak').textContent = 'Ersätt med kopian?'; $('#fmsg').textContent = `Kopian är från ${new Date(o.savedAt || 0).toLocaleString('sv-SE')} (familjen ${o.name}). Tryck igen för att återställa.`; return; }
    localStorage.setItem(K, b); closeModal(); bootGame();
  };
  $('#xfer').onclick = transferModal;
}
function parseSaveText(t) {
  let o;
  if (t.startsWith('LIV2:')) o = JSON.parse(decodeURIComponent(escape(atob(t.slice(5)))));
  else { const j = JSON.parse(t); o = j && j.app === 'livsim2' && j.data ? j.data : j; }
  if (!validSave(o)) throw new Error('ogiltig');
  return o;
}
const packCode = () => 'LIV2:' + btoa(unescape(encodeURIComponent(JSON.stringify({ ...packState(), log: G.log.slice(0, 40) }))));
function importCode(v) { const o = readSaveCode(v); localStorage.setItem(K, JSON.stringify(o)); bootGame(); }
function transferModal() {
  if (!G) return; save(); let code = ''; try { code = packCode(); } catch (e) { tyst(e); }
  modal(`<h2>Flytta sparning</h2><p>Kopiera koden och klistra in den på den andra enheten, till exempel från datorn till mobilappen.</p>
  <textarea id="xout" readonly rows="4" class="code">${esc(code)}</textarea>
  <div class="row"><button class="primary" id="xcopy">Kopiera koden</button></div>
  <p style="margin-top:18px"><b>Läs in från en annan enhet</b><br><span class="sub">Ersätter familjen på den här sparplatsen.</span></p>
  <textarea id="xin" rows="4" class="code" placeholder="Klistra in koden här"></textarea><p id="xmsg" class="sub"></p>
  <div class="row end"><button id="xload">Läs in</button><button id="xclose">Stäng</button></div>`);
  $('#xcopy').onclick = async () => { try { await navigator.clipboard.writeText(code); $('#xcopy').textContent = 'Kopierad!'; } catch (e) { const t = $('#xout'); t.focus(); t.select(); $('#xcopy').textContent = 'Markerad – kopiera själv'; } };
  $('#xclose').onclick = closeModal;
  $('#xload').onclick = () => { const v = $('#xin').value.trim(); try { const o = readSaveCode(v); localStorage.setItem(K, JSON.stringify(o)); closeModal(); bootGame(); } catch (e) { $('#xmsg').textContent = 'Koden gick inte att läsa. Kontrollera att hela koden kom med och att den kommer från Liv_Sim 2.'; } };
}

// ---- molnsparning (Firebase Realtime Database) ------------------------------------------------
const CL = (() => { let o = { url: '', code: '', on: false, last: 0 }; try { Object.assign(o, JSON.parse(localStorage.getItem('livssim2-cloud') || '{}')); } catch (e) { } if (!o.code) o.code = Array.from({ length: 12 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join(''); return o; })();
const saveCL = () => { try { localStorage.setItem('livssim2-cloud', JSON.stringify(CL)); } catch (e) { } };
const clURL = () => CL.url.replace(/\/+$/, '') + '/saves/' + encodeURIComponent(CL.code) + '.json';
async function cloudPush(force) {
  if (!CL.on || !CL.url || !G) return; if (!force && Date.now() - CL.last < 60000) return; CL.last = Date.now(); saveCL();
  try { const r = await fetch(clURL(), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ at: G.savedAt || Date.now(), name: G.name, data: packCode() }) }); cloudMsg(r.ok ? 'Senast sparad i molnet ' + new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }) : 'Molnet svarade med fel ' + r.status); }
  catch (e) { cloudMsg('Kunde inte nå molnet just nu.'); }
}
async function cloudPull() {
  if (!CL.on || !CL.url) return;
  try {
    const r = await fetch(clURL()); if (!r.ok) return; const o = await r.json();
    if (!o || !o.data || !String(o.data).startsWith('LIV2:')) return cloudPush(true);
    if (!G || o.at > (G.savedAt || 0) + 5000) {
      modal(`<h2>Nyare sparning i molnet</h2><p>Det finns en sparning av familjen <b>${esc(o.name || '')}</b> från en annan enhet, sparad ${new Date(o.at).toLocaleString('sv-SE')}. Vill du använda den?</p><div class="row end"><button class="primary" id="cy">Använd molnets</button><button id="cn">Behåll den här</button></div>`);
      $('#cy').onclick = () => { closeModal(); try { importCode(o.data); } catch (e) { toast('Molnsparningen gick inte att läsa.', '☁️'); } };
      $('#cn').onclick = () => { closeModal(); cloudPush(true); };
    }
  } catch (e) { cloudMsg('Kunde inte nå molnet just nu.'); }
}
function cloudMsg(t) { const e = $('#clmsg'); if (e) e.textContent = t; }

// ---- notiser ------------------------------------------------------------------------------------
function notify(t) {
  try {
    if (!G || !window.PWA || !G.set.notify || !document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
    navigator.serviceWorker.ready.then(r => r.showNotification('Familjen ' + G.name, { body: t, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'ls' + t.length })).catch(() => { });
  } catch (e) { tyst(e); }
}
async function toggleNotify() {
  if (!('Notification' in window)) { toast('Den här webbläsaren stöder inte notiser.', '🔕'); return; }
  try { const r = await Notification.requestPermission(); G.set.notify = r === 'granted' ? !G.set.notify : false; if (r !== 'granted') toast('Notiser är blockerade i webbläsarens inställningar.', '🔕'); save(); } catch (e) { }
}

// ---- ljud (WebAudio, inga filer) --------------------------------------------------------------
const AU = (() => { let o = { sfx: true, music: false, vol: 1 }; try { Object.assign(o, JSON.parse(localStorage.getItem('livssim2-audio') || '{}')); } catch (e) { } return o; })();
function saveAU() { try { localStorage.setItem('livssim2-audio', JSON.stringify(AU)); } catch (e) { } }
let ACX = null;
function ac() { if (!ACX) { try { ACX = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ACX && ACX.state === 'suspended') ACX.resume(); return ACX; }
function tone(f, d = .12, type = 'sine', v = .12, when = 0, slide = 0) {
  const a = ACX; if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * (AU.vol || 1), t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .05);
}
let lastSfx = {};
function sfx(k) {
  if (typeof QUIET !== 'undefined' && (QUIET || document.hidden)) return;
  if (!AU.sfx || !ac()) return; const now = performance.now(); if (now - (lastSfx[k] || 0) < 120) return; lastSfx[k] = now;
  const S = {
    click: () => tone(660, .06, 'triangle', .08),
    pop: () => tone(520, .08, 'sine', .1, 0, 1.6),
    social: () => { tone(523, .1, 'triangle', .08); tone(659, .12, 'triangle', .08, .08); },
    fail: () => { tone(330, .14, 'sawtooth', .05); tone(262, .2, 'sawtooth', .05, .1); },
    money: () => { tone(988, .08, 'square', .05); tone(1319, .14, 'square', .05, .07); },
    level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .14, 'triangle', .08, i * .08)),
    wish: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, .18, 'sine', .09, i * .07)),
    bell: () => { tone(880, .4, 'sine', .1); tone(660, .5, 'sine', .08, .25); },
    build: () => tone(180, .09, 'square', .06, 0, .6),
    sell: () => tone(400, .12, 'triangle', .08, 0, .5),
    place: () => { tone(300, .07, 'triangle', .1); tone(450, .07, 'triangle', .07, .05); }
  };
  (S[k] || S.click)();
}
let musicT = null;
function music(on) {
  if (musicT) { clearInterval(musicT); musicT = null; }
  if (!on || !ac()) return;
  const prog = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]]; let step = 0;
  const play = () => {
    if (!AU.music || document.hidden) return;
    const ch = prog[Math.floor(step / 8) % 4], n = ch[step % 3] * (step % 8 > 3 ? 2 : 1);
    tone(n, .35, 'triangle', .035); if (step % 4 === 0) tone(ch[0] / 2, .6, 'sine', .05);
    if (step % 8 === 6) tone(ch[2] * 2, .2, 'sine', .025, .12);
    step++;
  };
  musicT = setInterval(play, 260);
}

// ---- PWA ------------------------------------------------------------------------------------
document.addEventListener('visibilitychange', () => { if (!G) return; if (document.hidden) { save(); cloudPush(true); } else cloudPull(); });
addEventListener('pagehide', () => { if (G) save(); });
setInterval(() => { if (G && !UI.paused) cloudPush(false); }, 15000);
setInterval(() => { if (G) save(); }, 30000);
