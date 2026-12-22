/* Liv Sim 2 – Android-appen (tools/apk): när spelet körs i appen finns window.LivApk.
   Inställningar visar då appens version, och Uppdatera spelet hämtar den senaste versionen direkt från GitHub
   (samma filer som sw.js listar). Filerna laddas ner i bakgrunden och används först när alla har kommit.
   Tillbakaknappen stänger det som är öppet. Sparfiler sparas i Hämtade filer (core.js). */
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
