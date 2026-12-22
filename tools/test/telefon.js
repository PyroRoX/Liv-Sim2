// Telefonens appar fungerar fler gånger än en: varje knapp (och Kalender, Inställningar) ska göra samma sak andra gången som första. Kör: node tools/test/telefon.js
const { starta } = require('./spel');
(async () => {
  const S = await starta();
  const res = await S.p.evaluate(() => {
    const klick = (app, id) => { // öppnar appen, trycker på knappen och svarar om ett fönster öppnades
      telOpen(app); const b = document.querySelector(`#tel .tel-list > .tel-row[id="${id}"]`);
      if (!b) { telClose(); return null; }
      b.click(); const ok = !document.getElementById('modal').hidden;
      closeModal(); hideMenu(); telClose(); return ok;
    };
    const ut = { knappar: 0, fel: [] };
    telOpen(); const finns = new Set([...document.querySelectorAll('#telsrc .phone > button[id]')].map(b => b.id)); telClose(); // hemskärmen, inga appar öppnade än
    for (const a of TEL_APPS) {
      if (a.open) { // Kalender och Inställningar visar sitt fönster inne i telefonen
        const vy = () => { telOpen(a.id); const ok = !document.getElementById('modal').hidden && !document.getElementById('tel-view').hidden; closeModal(); telClose(); return ok; };
        const f = vy(), s = vy(); ut.knappar++;
        if (a.id === 'kalender') for (let i = 0; i < 2; i++) { // bläddra, välj en dag och byt flik, inne i telefonen
          telOpen('kalender'); const mb = document.getElementById('mbox'), man = () => (mb.querySelector('.calnav b') || {}).textContent;
          const m0 = man(); mb.querySelector('[data-cm="1"]').click(); const m1 = man(); mb.querySelector('[data-cm="-1"]').click();
          const dag = mb.querySelector('[data-d]'); if (dag) dag.click();
          mb.querySelector('[data-t="stat"]').click(); mb.querySelector('[data-t="kal"]').click();
          const kvar = !document.getElementById('tel-view').hidden && TEL.open;
          ut.knappar++; if (!m0 || m0 === m1 || man() !== m0 || !kvar) ut.fel.push(`kalender/bläddra (${i + 1}: ${m0} → ${m1} → ${man()}${kvar ? '' : ', utkastad'})`);
          closeModal(); telClose();
        }
        if (a.id === 'installningar') for (let i = 0; i < 2; i++) { // ofarliga knappar, inget som rör sparfilerna
          const iTel = () => !document.getElementById('modal').hidden && !document.getElementById('tel-view').hidden && TEL.open;
          for (const id of ['m-log', 'm-tree', 'm-hood', 'm-mem', 'm-cal', 'm-tro', 'm-help', 'm-slots']) {
            telOpen('installningar'); const b = document.getElementById(id); ut.knappar++;
            if (!b) ut.fel.push(`installningar/${id} saknas`); else { b.click(); if (!iTel()) ut.fel.push(`installningar/${id} (${i + 1})`); }
            closeModal(); telClose();
          }
          for (const id of ['s-fw', 's-ev', 's-sfx', 's-mus']) { // av och på igen, så inställningen blir som förut
            telOpen('installningar'); const txt = () => (document.getElementById(id) || {}).textContent;
            const t0 = txt(); document.getElementById(id).click(); const t1 = txt();
            for (let k = 0; k < 4 && txt() !== t0; k++) document.getElementById(id).click();   // knappar med fler än två lägen (t.ex. fri vilja)
            ut.knappar++; if (t0 === t1 || txt() !== t0 || !iTel()) ut.fel.push(`installningar/${id} (${i + 1}: ${t0} → ${t1} → ${txt()})`);
            closeModal(); telClose();
          }
        } if (!f || !s) ut.fel.push(a.id + (f ? '' : ' (första gången)')); continue;
      }
      const egna = [...(a.top || []), ...(a.extra || [])].filter(x => !x.when || x.when()).map(x => x.id);
      for (const id of [...(a.rows || []).filter(r => finns.has(r)), ...egna]) {
        const f = klick(a.id, id), s = klick(a.id, id); ut.knappar++;
        if (f && !s) ut.fel.push(a.id + '/' + id);
      }
    }
    return ut;
  });
  console.log(res.fel.length ? 'Kastar ut andra gången: ' + res.fel.join(', ') : `OK, ${res.knappar} knappar provade två gånger`);
  process.exitCode = (await S.klar()) || res.fel.length ? 1 : 0;
})();
