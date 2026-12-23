# Fordonsmodeller: källor och licenser

| Fil | Fordon i spelet | Källa | Licens |
|---|---|---|---|
| `kombi.glb` | Familjekombi (kombi_bla, kombi_rod) | egen, byggd i kod: `tools/fordon/kombi.js` | egen (spelets) |
| `sport.glb` | Blixten, Gula faran (sport_orange, sport_gul) | egen, byggd i kod: `tools/fordon/sport.js` | egen (spelets) |
| `liten.glb` | Pyttan (liten_ljusbla, liten_gron) | egen, byggd i kod: `tools/fordon/liten.js` | egen (spelets) |
| `coupe.glb` | Racer (sport_vit, sport_lila) | egen, byggd i kod: `tools/fordon/coupe.js` | egen (spelets) |
| `sedan.glb` | sedan i trafiken (sedan_gra, sedan_svart) | egen, byggd i kod: `tools/fordon/sedan.js` | egen (spelets) |
| `brandbil.glb` | Brandbil (räddningstjänst) | egen, byggd i kod: `tools/fordon/brandbil.js` | egen (spelets) |
| `taxi.glb`, `ambulans.glb` | Taxi, ambulans | egna, byggda i kod: `tools/fordon/taxi.js`, `ambulans.js` | egen (spelets) |
| `sopbil.glb`, `plog.glb`, `bargning.glb` | Sopbil, plogbil, bärgningsbil | egna, byggda i kod: `tools/fordon/sopbil.js`, `plog.js`, `bargning.js` (hytten i `delar.js`) | egen (spelets) |
| `matbil.glb` | Matbilen i sju sorter (matbil_tacos …) | egen, byggd i kod: `tools/fordon/matbil.js` | egen (spelets) |
| `skolbuss.glb` | Skolbussen Skolskjuts | egen, byggd i kod: `tools/fordon/skolbuss.js` | egen (spelets) |
| `buss.glb` | Stadsbussen | egen, byggd i kod: `tools/buss3d-modell.js` + `tools/buss.js` | egen (spelets) |
| `postbil.glb`, `lastbil.glb`, `glassbil.glb` | postbil, flyttbil, glassbilen Frostis | egna modeller | egen (spelets) |
| `polisbil.glb`, `polisbil_3d.glb` | Polisbil | förenklad och omgjord från en Pixabay-modell (arunangshubanerjee) | Pixabay Content License |
| `quaternius_cc0-*.glb` | används inte längre (ersatta av modellerna ovan) | Quaternius | CC0 |
| `arunangshubanerjee-*.glb`, `waqas-*.glb` | används inte längre (taxi och ambulans är egna sedan v313) | Pixabay | Pixabay Content License, **får inte ligga i repot** (ignoreras av git) |

Fordon byggda i kod använder verktygslådan `tools/fordon/verktyg.js` (hjul, fälgar, rutor, lampor, speglar,
stötfångare, dörrspringor, svenska regskyltar och dekaler). Bygg om dem med `node tools/fordon/bygg.js [namn]`,
och kör sedan `node tools/carsprites.js` och `node tools/modell3d.js`. Inga riktiga bilmärken, logotyper eller namn.
