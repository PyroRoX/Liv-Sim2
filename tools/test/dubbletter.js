// Letar efter globala funktioner som deklareras i fler än en fil. Den som laddas sist skriver tyst över den första
// (så kraschade Sparplatser när bostad.js hade en egen slotInfo). Medvetna överlagringar görs med "namn = function",
// som inte räknas här. Kör: node tools/test/dubbletter.js
const fs = require('fs'), path = require('path');
const rot = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(rot, 'index.html'), 'utf8');
const filer = [...html.matchAll(/<script[^>]*src="([^"]+\.js)"/g)].map(m => m[1]).filter(f => !f.includes('vendor/') && fs.existsSync(path.join(rot, f)));
const var_ = {};
for (const f of filer) {
  fs.readFileSync(path.join(rot, f), 'utf8').split('\n').forEach((rad, i) => {
    const m = rad.match(/^(?:async\s+)?function\s*\*?\s*([\w$]+)\s*\(/); // bara högsta nivån (kolumn 0)
    if (m) (var_[m[1]] = var_[m[1]] || []).push(`${f}:${i + 1}`);
  });
}
const dubbla = Object.entries(var_).filter(([, v]) => v.length > 1);
for (const [n, v] of dubbla) console.log(`${n}: ${v.join(', ')} (den sista gäller)`);
console.log(dubbla.length ? `${dubbla.length} funktion(er) finns i flera filer` : `OK, inga dubbletter bland ${filer.length} filer`);
process.exitCode = dubbla.length ? 1 : 0;
