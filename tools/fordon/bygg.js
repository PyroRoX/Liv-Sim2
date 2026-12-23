// Bygger fordonsmodellerna i kod till tools/models/*.glb (verktygslådan i verktyg.js).
// Kör: node tools/fordon/bygg.js [namn ...]   (sedan node tools/carsprites.js och node tools/modell3d.js)
const path = require('path'), V = require('./verktyg');
const FORDON = {
  kombi: { fil: 'kombi.glb', bygg: require('./kombi') },
  sport: { fil: 'sport.glb', bygg: require('./sport') },
  liten: { fil: 'liten.glb', bygg: require('./liten') },
  coupe: { fil: 'coupe.glb', bygg: require('./coupe') },
  sedan: { fil: 'sedan.glb', bygg: require('./sedan') },
  brandbil: { fil: 'brandbil.glb', bygg: require('./brandbil') },
  taxi: { fil: 'taxi.glb', bygg: require('./taxi') },
  ambulans: { fil: 'ambulans.glb', bygg: require('./ambulans') },
  sopbil: { fil: 'sopbil.glb', bygg: require('./sopbil') },
  plog: { fil: 'plog.glb', bygg: require('./plog') },
  bargning: { fil: 'bargning.glb', bygg: require('./bargning') },
  matbil: { fil: 'matbil.glb', bygg: require('./matbil') },
  skolbuss: { fil: 'skolbuss.glb', bygg: require('./skolbuss') },
};
(async () => {
  const valda = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(FORDON);
  for (const n of valda) {
    const F = FORDON[n]; if (!F) { console.warn('okänt fordon', n); continue; }
    const M = V.modell(n); F.bygg(M);
    const t = await M.skriv(path.join(__dirname, '..', 'models', F.fil));
    console.log(n, '→ tools/models/' + F.fil, t, 'trianglar', Object.keys(M.mats).length, 'material');
  }
})();
