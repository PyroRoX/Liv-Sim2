/* Liv_Sim 2 – ladda en gammal familj med flyttkoden (LIV2:...) eller synkkoden (molnsparning) från skaparen */
'use strict';

// Plockar ut en sparning ur inklistrad text. Tål radbrytningar och mellanslag som chattappar lägger in,
// och text runt omkring koden. Kastar fel om inget går att läsa.
function readSaveCode(txt) {
  const t = String(txt || '').trim();
  const i = t.indexOf('LIV2:');
  if (i >= 0) return parseSaveText('LIV2:' + t.slice(i + 5).replace(/[^A-Za-z0-9+/=_-]/g, '').replace(/-/g, '+').replace(/_/g, '/'));
  return parseSaveText(t);
}
// Hämtar en sparning från molnet med en synkkod. Ger { o, at, name } eller kastar ett fel med text till spelaren.
async function fetchSyncCode(url, code) {
  url = String(url || '').trim().replace(/\/+$/, ''); code = String(code || '').trim();
  if (!/^https:\/\/.+/.test(url)) throw new Error('Fyll i adressen till din Firebase-databas.');
  if (!code) throw new Error('Fyll i synkkoden.');
  let r; try { r = await fetch(url + '/saves/' + encodeURIComponent(code) + '.json'); } catch (e) { throw new Error('Kunde inte nå molnet just nu.'); }
  if (!r.ok) throw new Error('Molnet svarade med fel ' + r.status + '.');
  const j = await r.json().catch(() => null);
  if (!j || !j.data) throw new Error('Det finns ingen sparning med den synkkoden.');
  return { o: readSaveCode(j.data), at: j.at, name: j.name };
}
// Gör om en sparad familjemedlem till ett utkast för skaparen
function draftFromSaved(s, i) {
  const stage = ['barn', 'tonaring', 'ung', 'vuxen', 'aldre'].includes(s.stage) ? s.stage : 'barn';
  const g = s.g === 'm' ? 'm' : 'k';
  const look = Object.assign(randomLook(g, stage), JSON.parse(JSON.stringify(s.look || {})));
  const traits = (s.traits || []).filter(t => TRAITS[t]).slice(0, stage === 'barn' ? 1 : stage === 'tonaring' ? 2 : 3);
  return { g, stage, name: s.name || 'Namnlös', look, traits, asp: ASPIRATIONS[s.asp] ? s.asp : pick(Object.keys(ASPIRATIONS)), relto: i === 0 ? 'gift' : (['barn', 'tonaring'].includes(stage) ? 'barn' : 'gift') };
}
// Rutan i skaparen. back(): tillbaka till skaparen. take(sur, drafts): personerna förs in i skaparen.
function loadOldFamily(back, take) {
  let found = null;
  const show = () => {
    modal(`<h2>📥 Ladda gammal familj</h2>
    <p class="sub">Klistra in flyttkoden (börjar med LIV2:) från Meny › Sparplatser › Flytta sparning, eller hämta med synkkoden från molnsparningen.</p>
    <label for="lkkod">Flyttkod</label><textarea id="lkkod" rows="4" class="code" placeholder="LIV2:..."></textarea>
    <div class="row"><button id="lkread" class="primary">Läs koden</button></div>
    <details ${CL.url ? 'open' : ''}><summary>Synkkod (molnsparning)</summary>
      <label for="lkurl">Adress till din Firebase-databas</label><input id="lkurl" placeholder="https://ditt-projekt-default-rtdb.europe-west1.firebasedatabase.app" value="${esc(CL.url)}">
      <label for="lksync">Synkkod</label><input id="lksync" value="" placeholder="${esc(CL.code)}" autocomplete="off">
      <div class="row"><button id="lkfetch">☁️ Hämta från molnet</button></div></details>
    <p id="lkmsg" class="sub"></p><div id="lkfam"></div>
    <div class="row end"><button id="lkback">Tillbaka</button></div>`);
    $('#lkback').onclick = back;
    $('#lkread').onclick = () => { try { found = { o: readSaveCode($('#lkkod').value) }; list(); } catch (e) { msg('Koden gick inte att läsa. Kontrollera att hela koden kom med.'); } };
    $('#lkfetch').onclick = async () => {
      const url = $('#lkurl').value, code = $('#lksync').value.trim() || CL.code;
      msg('Hämtar…');
      try { found = await fetchSyncCode(url, code); CL.url = url.trim(); CL.code = code; saveCL(); list(); } catch (e) { msg(e.message || 'Sparningen gick inte att läsa.'); }
    };
  };
  const msg = t => { const e = $('#lkmsg'); if (e) e.textContent = t; };
  const list = () => {
    const o = found.o, fam = (o.sims || []).filter(s => s.role === 'hh');
    if (!fam.length) { msg('Sparningen har ingen familj kvar.'); return; }
    msg(`Familjen ${o.name || ''}${found.at ? ', sparad ' + new Date(found.at).toLocaleString('sv-SE') : ''}.`);
    const box = $('#lkfam');
    box.innerHTML = `<div class="lkfam">${fam.map((s, i) => `<label class="lkp"><input type="checkbox" data-i="${i}" ${i < 4 ? 'checked' : ''}><span class="rp" data-i="${i}"></span><span><b>${esc(s.name)}</b><br><small>${esc((STAGES[s.stage] || {}).n || s.stage || '')}</small></span></label>`).join('')}</div>
      <p class="sub">Spela vidare ersätter familjen på sparplats ${SLOT}. Till skaparen tar med de valda personerna (högst 4) med utseende och egenskaper, och du börjar ett nytt liv med dem.</p>
      <div class="row"><button id="lkplay" class="primary">▶️ Spela vidare med familjen</button><button id="lktake">🎨 Till skaparen</button></div>`;
    box.querySelectorAll('.rp').forEach(el => el.appendChild(portrait({ ...fam[+el.dataset.i], sur: o.name }, 40)));
    $('#lkplay').onclick = () => { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) { msg('Kunde inte spara på den här enheten.'); return; } closeModal(); bootGame(); };
    $('#lktake').onclick = () => {
      const pick4 = [...box.querySelectorAll('input[data-i]:checked')].map(c => fam[+c.dataset.i]).slice(0, 4);
      if (!pick4.length) { msg('Välj minst en person.'); return; }
      take(o.name || '', pick4.map(draftFromSaved));
    };
  };
  show();
}
