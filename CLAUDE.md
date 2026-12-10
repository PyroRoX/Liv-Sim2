# Liv_Sim 2 – instruktioner

- Svara på svenska.
- **Innehållslistan:** `SPELINNEHALL.md` är en kategoriserad lista över allt som finns i spelet. Uppdatera den i samma commit varje gång något läggs till, ändras eller tas bort:
  - lägg in det under rätt kategori (eller skapa en ny kategori)
  - justera antal (möbler per kategori, frisyrer, kläder osv.)
  - lägg till en rad överst i ändringsloggen med datum
  - uppdatera "Senast uppdaterad"
- Nya hus och företag byggs som en layout i `BLD_LAYOUTS` i `js/byggnader.js`, och nya möbler som poster i `OBJ` och `DRAW`. Bygg inte egna specialritningar.
- Nya JS-filer läggs till både i `index.html` och i `SHELL` i `sw.js`. Höj också cache-versionen i `sw.js`.
- Committa aldrig Pixabay-modellerna (`tools/models/arunangshubanerjee-*.glb`, `tools/models/waqas-*.glb`).
