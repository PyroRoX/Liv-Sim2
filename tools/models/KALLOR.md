# Fordonsmodeller: källor och licenser

| Fil | Fordon i spelet | Källa | Licens |
|---|---|---|---|
| `kombi.glb` | Familjekombi (kombi_bla, kombi_rod) | egen, byggd i kod: `tools/fordon/kombi.js` | egen (spelets) |
| `sport.glb` | Blixten, Gula faran (sport_orange, sport_gul) | egen, byggd i kod: `tools/fordon/sport.js` | egen (spelets) |
| `brandbil.glb` | Brandbil (räddningstjänst) | egen, byggd i kod: `tools/fordon/brandbil.js` | egen (spelets) |
| `buss.glb` | Stadsbussen | egen, byggd i kod: `tools/buss3d-modell.js` + `tools/buss.js` | egen (spelets) |
| `postbil.glb`, `lastbil.glb`, `glassbil.glb` | postbil, flyttbil, glassbilen Frostis | egna modeller | egen (spelets) |
| `polisbil.glb`, `polisbil_3d.glb` | Polisbil | förenklad och omgjord från en Pixabay-modell (arunangshubanerjee) | Pixabay Content License |
| `quaternius_cc0-normal-car-1191.glb` | Pyttan (liten_ljusbla, liten_gron) | Quaternius | CC0 |
| `quaternius_cc0-sports-car-1371.glb` | Racer (sport_vit, sport_lila) | Quaternius | CC0 |
| `quaternius_cc0-normal-car-1190.glb`, `quaternius_cc0-sports-car-1370.glb` | används inte längre (ersatta av kombi.glb och sport.glb) | Quaternius | CC0 |
| `arunangshubanerjee-*.glb`, `waqas-*.glb` | taxi, ambulans | Pixabay | Pixabay Content License, **får inte ligga i repot** (ignoreras av git) |

Fordon byggda i kod använder verktygslådan `tools/fordon/verktyg.js` (hjul, fälgar, rutor, lampor, speglar,
stötfångare, dörrspringor, svenska regskyltar och dekaler). Bygg om dem med `node tools/fordon/bygg.js [namn]`,
och kör sedan `node tools/carsprites.js` och `node tools/modell3d.js`. Inga riktiga bilmärken, logotyper eller namn.
