// Kör de snabba testerna efter varandra och skriver en sammanställning. Kör: node tools/test/alla.js [--lang]
// --lang tar också med de långa genomspelningarna (figurbyte, stad, företag, bygghus).
// fordon.js, fordon3d.js och sprites.js tar en fordonssort och körs för sig.
const { spawnSync } = require('child_process'), path = require('path');
const lang = process.argv.includes('--lang');
const T = [
  ['dubbletter', []], ['krockar', []], ['telefon', []], ['autogiro', []], ['flytt', []], ['trafik', ['10']], ['ljud', ['10']],
  ...(lang ? [['figurbyte', []], ['stad', ['60']], ['foretag', []], ['bygghus', []]] : []),
];
const res = [];
for (const [n, arg] of T) {
  const t0 = Date.now(); process.stdout.write(`${n} … `);
  const r = spawnSync(process.execPath, [path.join(__dirname, n + '.js'), ...arg], { encoding: 'utf8', timeout: 15 * 60e3 });
  const ok = r.status === 0, sek = ((Date.now() - t0) / 1000).toFixed(0);
  console.log(`${ok ? 'OK' : 'FEL'} (${sek} s)`);
  if (!ok) console.log(((r.stdout || '') + (r.stderr || '')).trim().split('\n').slice(-8).map(l => '   ' + l).join('\n'));
  res.push([n, ok]);
}
const fel = res.filter(([, ok]) => !ok).map(([n]) => n);
console.log(fel.length ? `\n${fel.length} av ${res.length} test misslyckades: ${fel.join(', ')}` : `\nAlla ${res.length} test gick igenom`);
process.exitCode = fel.length ? 1 : 0;
