/* Liv Sim 2 – Android-appen (tools/apk): när spelet körs i appen finns window.LivApk.
   Inställningar visar då appens version, och Uppdatera spelet hämtar den senaste versionen direkt från GitHub
   (samma filer som sw.js listar). Filerna laddas ner i bakgrunden och används först när alla har kommit.
   Tillbakaknappen stänger det som är öppet. Sparfiler sparas i Hämtade filer (core.js).
   Dessutom: Androids notiser och vibration, helskärm, tyst ljud i bakgrunden och påminnelser när appen är stängd
   (bara sådant som säkert händer: födelsedagar, högtider, bebisen, räkningar och en "titta in"). */
'use strict';
const APK = { svar: {}, n: 0 };
// svaren från appen kommer hit: apkSvar(id, { ok, version, fel } eller { steg, klara, av })
function apkSvar(id, o) { const f = APK.svar[id]; if (!f) return; if (!o || !o.steg) delete APK.svar[id]; try { f(o || {}); } catch (e) { tyst(e); } }
function apkAnrop(cmd, steg) {
  return new Promise(res => {
    const id = 'a' + (++APK.n); APK.svar[id] = o => { if (o.steg) { if (steg) steg(o); } else res(o); };
    try { LivApk[cmd](id); } catch (e) { delete APK.svar[id]; res({ ok: false, fel: String(e) }); }
  });
}
// påminnelser medan appen är stängd: [{ om: minuter, titel, text }] (Notiser.java planerar dem)
const APK_HOGTID = ['12-24', '12-31', 'midsommar'];
function apkPaminnelser() {
  if (typeof G === 'undefined' || !G || !G.set || !G.set.notify || G.over) return [];
  const r = typeof bgRate === 'function' ? bgRate() : 0, fam = 'Familjen ' + G.name, ut = [];
  const add = (gt, text) => { const om = (gt - G.t) / r; if (om >= 5 && om <= 7 * 1440) ut.push({ om, text }); };
  if (r > 0) {
    const d0 = dayOf(), d1 = d0 + Math.min(14, Math.ceil(7 * r));   // familjen hinner leva 7*r dygn på en vecka
    for (let d = d0; d <= d1; d++) for (const e of dayEvents(d)) {
      if (e.c === 'bd') add(d * 1440 + 9 * 60, `🎂 ${e.t} i dag!`);
      else if (e.c === 'hol' && APK_HOGTID.includes(holidayKey(d))) add(d * 1440 + 9 * 60, `${e.e} ${e.t} hos familjen i dag.`);
    }
    if (G.stork && G.stork.at) add(G.stork.at - 60, '🍼 Bebisen är på väg!');
    const auto = (typeof rak === 'function' && rak().auto) || {};
    // räkningar utan autogiro: en påminnelse per förfallodag
    const dag = {}; for (const b of (typeof rakOpen === 'function' ? rakOpen() : [])) if (!auto[b.k] && b.due != null) (dag[b.due] = dag[b.due] || []).push(b);
    for (const d in dag) { const L = dag[d], sum = L.reduce((a, b) => a + (b.amt || 0), 0); add((+d - 1) * 1440 + 10 * 60, L.length > 1 ? `🧾 ${L.length} räkningar på sammanlagt ${kr(sum)} förfaller i morgon.` : `🧾 ${L[0].n} på ${kr(sum)} förfaller i morgon.`); }
  }
  ut.sort((a, b) => a.om - b.om); ut.length = Math.min(ut.length, 8);
  ut.push(r > 0 ? { om: 2 * 1440, text: `${fam} har levt vidare utan dig. Titta in och se hur de mår!` } : { om: 3 * 1440, text: `${fam} väntar på dig.` });
  // inga notiser mitt i natten: flytta till halv nio på morgonen
  return ut.map(x => {
    let at = new Date(Date.now() + x.om * 60000); const h = at.getHours();
    if (h >= 22 || h < 8) { if (h >= 22) at.setDate(at.getDate() + 1); at.setHours(8, 30, 0, 0); }
    return { om: Math.max(5, Math.round((at - Date.now()) / 60000)), titel: fam, text: x.text };
  });
}
// appen går i bakgrunden: tyst ljud och påminnelser; tillbaka: ljudet igen
function apkPaus() {
  try { if (typeof ACX !== 'undefined' && ACX && ACX.state === 'running') { APK.ljud = true; ACX.suspend(); } } catch (e) { tyst(e); }
  try { LivApk.planera(JSON.stringify(apkPaminnelser())); } catch (e) { tyst(e); }
}
function apkFortsatt() {
  try { if (APK.ljud && typeof ACX !== 'undefined' && ACX) ACX.resume(); } catch (e) { tyst(e); }
  APK.ljud = false;
}
// en ny version av själva appen (APK:n) på GitHub
function apkSokApp() { return apkAnrop('sokApp'); }
async function apkInstalleraApp(b, v) {
  b.disabled = true; b.textContent = '⏳ Laddar ner…';
  try { save(); } catch (e) { tyst(e); }
  const o = await apkAnrop('installeraApp', s => { if (b.isConnected) b.textContent = `⏳ Laddar ner ${s.procent} %`; });
  if (!b.isConnected) return;
  b.disabled = false;
  if (o.ok) { b.textContent = '📦 Installera ny app'; v.textContent = 'Godkänn installationen i Androids ruta. Appen startar om med samma sparning.'; }
  else { b.textContent = o.tillstand ? '📦 Tryck igen när du har tillåtit' : '📦 Försök igen'; v.textContent = o.fel || 'Det gick inte att hämta appen.'; }
}
function apkAppFel(t) { toast(t, '📦'); const v = document.getElementById('s-appv'); if (v) v.textContent = t; }
// en gång om dagen: säg till i spelet om en ny app finns
function apkAppKoll() {
  let sist = 0; try { sist = +localStorage.getItem('livsim2-appkoll') || 0; } catch (e) { }
  if (Date.now() - sist < 20 * 3600 * 1000) return;
  apkSokApp().then(o => {
    if (!o.ok) return;
    try { localStorage.setItem('livsim2-appkoll', String(Date.now())); } catch (e) { }
    if (o.ny) toast(`📦 En ny version av appen finns (${o.namn}). Installera den under ☰ → Inställningar.`, '📦');
  });
}
// tillbakaknappen: stäng det översta som är öppet, annars får appen läggas i bakgrunden
function apkTillbaka() {
  const vis = id => { const e = document.getElementById(id); return e && !e.hidden; };
  if (typeof CATCH !== 'undefined' && CATCH.on) return true;
  if (typeof TEL !== 'undefined' && TEL.open && !vis('modal')) { telClose(); return true; }
  if (vis('modal') && typeof G !== 'undefined' && G && G.sims && G.sims.length) { closeModal(); return true; }
  if (vis('pie')) { hideMenu(); return true; }
  if (typeof BL !== 'undefined' && BL.on) { setMode('live'); return true; }
  if (typeof venueSim !== 'undefined' && venueSim) { venueClose(); return true; }
  if (typeof UI !== 'undefined' && UI.mode && UI.mode !== 'live') { setMode('live'); return true; }
  return false;
}
if (window.LivApk) {
  // vibration genom appen (WebView vibrerar inte själv)
  try { Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { try { LivApk.vibrera(JSON.stringify(p)); } catch (e) { tyst(e); } return true; } }); } catch (e) { tyst(e); }
  // notiser: Androids egna (spelets inställning Notiser styr, appen frågar om lov första gången)
  notify = function (t) { try { if (G && G.set.notify && document.hidden) LivApk.notis('Familjen ' + G.name, String(t)); } catch (e) { tyst(e); } };
  toggleNotify = async function () {
    if (G.set.notify) { G.set.notify = false; save(); return; }
    const o = await apkAnrop('begarNotiser');
    if (o.ok) { G.set.notify = true; toast('Notiser är på. Appen påminner om födelsedagar, bebisar och räkningar när den är stängd.', '🔔'); }
    else toast('Notiser är avstängda för appen i telefonens inställningar.', '🔕');
    save();
  };
  // Inställningar: helskärm
  { const _mm = mainMenu; mainMenu = function () {
    _mm.apply(this, arguments);
    const at = $('#s-upd') && $('#s-upd').parentElement; if (!at) return;
    let pa = true; try { pa = LivApk.helskarm(); } catch (e) { tyst(e); }
    at.insertAdjacentHTML('beforebegin', `<div><span>Helskärm</span><button id="s-hel" class="tog ${pa ? 'on' : ''}">${pa ? 'På' : 'Av'}</button></div>`);
    $('#s-hel').onclick = () => { try { LivApk.sattHelskarm(!pa); } catch (e) { tyst(e); } mainMenu(); };
    // själva appen: knappen syns när det finns en nyare APK på GitHub
    let app = '?'; try { app = LivApk.appVersion(); } catch (e) { tyst(e); }
    ($('#s-ver') || at).insertAdjacentHTML('afterend', `<div><span>Appen</span><button id="s-app" class="tog" hidden>📦 Installera ny app</button></div><p class="sub" id="s-appv">Appen version ${esc(app)}. Kollar efter en ny app…</p>`);
    apkSokApp().then(o => { const v = $('#s-appv'), b = $('#s-app'); if (!v || !b) return;
      if (!o.ok) { v.textContent = `Appen version ${app}. Kunde inte kolla efter en ny app just nu.`; return; }
      if (!o.ny) { v.textContent = `Appen version ${app} är den senaste.`; return; }
      v.textContent = `Ny app (version ${o.namn}, ${String(o.mb).replace('.', ',')} MB) finns. Du har ${app}. Sparningen ligger kvar.`;
      b.hidden = false; b.classList.add('new', 'on'); b.onclick = () => apkInstalleraApp(b, v);
    });
  }; }
  setTimeout(apkAppKoll, 8000);   // när spelet har startat
  // Inställningar: versionen som körs och den senaste på GitHub
  appVersions = async function () {
    let cur = null, latest = null;
    try { cur = LivApk.version(); } catch (e) { tyst(e); }
    const o = await apkAnrop('sok'); if (o.ok) latest = o.version;
    return { cur, latest };
  };
  const _cu = checkUpdate;
  checkUpdate = async function () {
    await _cu.apply(this, arguments);
    const el = $('#s-ver'); if (!el) return;
    let app = '?'; try { app = LivApk.appVersion(); } catch (e) { tyst(e); }
    el.textContent += ` (Appen ${app}, uppdateras från GitHub.)`;
  };
  updateGame = async function () {
    const b = $('#s-upd'), el = $('#s-ver');
    if (b) { b.disabled = true; b.textContent = '⏳ Hämtar…'; }
    try { save(); } catch (e) { tyst(e); }
    try { if (typeof cloudPush === 'function') cloudPush(true); } catch (e) { tyst(e); }
    const o = await apkAnrop('uppdatera', s => { const t = `⏳ Hämtar ${s.klara} av ${s.av} filer…`; if (b && b.isConnected) b.textContent = t; });
    if (o.ok) {
      if (b && b.isConnected) b.textContent = '✔ Klar, startar om…';
      try { save(); } catch (e) { tyst(e); }
      setTimeout(() => LivApk.starta(), 400);
    } else {
      if (b && b.isConnected) { b.disabled = false; b.textContent = '🔄 Uppdatera spelet'; }
      if (el && el.isConnected) el.textContent = `Uppdateringen misslyckades: ${o.fel || 'okänt fel'}. Kontrollera anslutningen och försök igen. Spelet fungerar som förut.`;
    }
  };
}
