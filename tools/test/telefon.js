// Telefonens appar fungerar fler gånger än en: varje knapp ska göra samma sak andra gången som första. Kör: node tools/test/telefon.js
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
      for (const id of (a.rows || []).filter(r => finns.has(r))) {
        const f = klick(a.id, id), s = klick(a.id, id); ut.knappar++;
        if (f && !s) ut.fel.push(a.id + '/' + id);
      }
    }
    return ut;
  });
  console.log(res.fel.length ? 'Kastar ut andra gången: ' + res.fel.join(', ') : `OK, ${res.knappar} knappar provade två gånger`);
  process.exitCode = (await S.klar()) || res.fel.length ? 1 : 0;
})();
