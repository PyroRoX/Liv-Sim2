# Liv_Sim 2 – instruktioner

- Svara på svenska.
- **Commit och push automatiskt:** när en uppgift är klar och testad, committa och pusha till arbetsgrenen direkt, utan att fråga först. Stage bara de filer som hör till uppgiften.
- **Innehållslistan:** `SPELINNEHALL.md` är en kategoriserad lista över allt som finns i spelet. Uppdatera den i samma commit varje gång något läggs till, ändras eller tas bort:
  - lägg in det under rätt kategori (eller skapa en ny kategori)
  - justera antal (möbler per kategori, frisyrer, kläder osv.)
  - lägg till en rad överst i ändringsloggen med datum
  - uppdatera "Senast uppdaterad"
- Nya hus och företag byggs som en layout i `BLD_LAYOUTS` i `js/byggnader.js`, och nya möbler som poster i `OBJ` och `DRAW`. Bygg inte egna specialritningar.
- Nya JS-filer läggs till både i `index.html` och i `SHELL` i `sw.js`. Höj också cache-versionen i `sw.js`.
- Committa aldrig Pixabay-modellerna (`tools/models/arunangshubanerjee-*.glb`, `tools/models/waqas-*.glb`).

## Verktyg (läs här i stället för att utforska koden)
- **Läs aldrig hela de genererade filerna** `js/modeller3d.js` (ca 1,8 MB), `js/carsprites.js` och `img/cars.png`. Sök i dem med grep vid behov.
- **Fordon, GLB → spelet:** modellerna ligger i `tools/models/`. Kör `node tools/carsprites.js` (2D-sprites → `img/cars.png` + `js/carsprites.js`, posterna i `CARS`) och `node tools/modell3d.js` (3D → `js/modeller3d.js`, posterna i `MODELS`). `fit` = längd i meter, `front: 'z'` om fronten ligger längs +Z, `tex: true` för texturer.
- **Lampor:** material med emissive blir lampor, och sorten kommer från materialnamnet (`lampKind`): Halvljus, Varselljus, Bakljus, Bromsljus, Blinkers_v/_h, Blåljus(_h), Extraljus, Positions, Markering. I spelet: `vehLampState`/`vehLampOn`/`vehLamps` i `city.js`, 3D i `fp3world.js`.
- **Stadsbussen:** `tools/buss3d-modell.js` (design, linje och mål i `LINJE`/`MAL`) → `node tools/buss.js` → `tools/models/buss.glb`, sedan de två kommandona ovan.
- **Trafiken:** `TR_KIND` i `js/trafik.js` (`hl` = halva längden i rutor, ca fit × 0,72 / 2).
- **Tester (Playwright, bilder i `tools/test/ut/`):**
  - `node tools/test/krockar.js`: världens krockkontroll, ska ge 0 krockar
  - `node tools/test/trafik.js [sek]`: trafik och bussar rullar utan fel
  - `node tools/test/fordon.js <sort> [col]`: fordon i 2D dag/natt med lamplägen (t.ex. `buss`, `post`, `car polis`)
  - `node tools/test/fordon3d.js <sort>`: fordon i 3D-vyn
- **Spara tokens:** ta få skärmdumpar (helst ett samlat rutnät), och kontrollera hellre med testernas siffror.
