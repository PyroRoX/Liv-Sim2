// Vilka globala funktioner byts ut (kapslas in) i andra filer? Skriver en lista i laddningsordning (index.html):
// funktionen, filen där den deklareras och filerna som byter ut den. Kör: node tools/test/inkapslingar.js [namn]
// Utan namn: alla som byts ut, flest först. Med namn: hela kedjan för den funktionen.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(js\/[^"]+)"/g)].map(m => m[1]);
const decl = {}, wraps = {};
for (const f of files) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of s.matchAll(/^(?:async )?function ([\w$]+)\s*\(/gm)) if (!decl[m[1]]) decl[m[1]] = f;
  // byts ut: "namn = function", "namn = (...) =>" eller "namn = x =>" på en egen rad (inte const/let/var och inte en egenskap)
  for (const m of s.matchAll(/(?:^[ \t]*|[;{)][ \t]*)([\w$]+) = (?:async )?(?:function\b|\([^)]*\) =>|[\w$]+ =>)/gm)) {
    const n = m[1]; if (/\b(?:const|let|var)\s*$/.test(s.slice(Math.max(0, m.index - 12), m.index + m[0].indexOf(n)))) continue; if (!decl[n] && !s.includes('function ' + n + '(')) continue;
    const line = s.slice(0, m.index).split('\n').length;
    (wraps[n] = wraps[n] || []).push(f.replace('js/', '') + ':' + line);
  }
}
const one = process.argv[2];
const list = Object.entries(wraps).filter(([n]) => decl[n] && (!one || n === one)).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
if (one && !list.length) { console.log(`${one} byts inte ut i någon annan fil.`); process.exit(0); }
for (const [n, w] of list) console.log(`${n} (${decl[n].replace('js/', '')}) ← ${w.length}: ${w.join(', ')}`);
if (!one) console.log(`\n${list.length} funktioner byts ut, sammanlagt ${list.reduce((t, [, w]) => t + w.length, 0)} gånger.`);
