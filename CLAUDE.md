# Liv Sim 2 – instruktioner

## 1. Fasta regler
- Svara på svenska. UI, texter och NPC-namn på svenska.
- **Commit och push automatiskt:** när en uppgift är klar och testad, committa och pusha till arbetsgrenen direkt, utan att fråga först. Stage bara de filer som hör till uppgiften.
- Committa aldrig Pixabay-modellerna (`tools/models/arunangshubanerjee-*.glb`, `tools/models/waqas-*.glb`).
- **Innehållslistan:** `SPELINNEHALL.md` är en kategoriserad lista över allt som finns i spelet, och dess ändringslogg är spelets CHANGELOG. Uppdatera den i samma commit varje gång något i spelet läggs till, ändras eller tas bort:
  - lägg in det under rätt kategori (eller skapa en ny kategori)
  - justera antal (möbler per kategori, frisyrer, kläder osv.)
  - lägg till en rad överst i ändringsloggen med datum
  - uppdatera "Senast uppdaterad"
- **STATUS.md:** var vi är just nu (pågår, kända buggar, nästa). Uppdatera i slutet av varje arbetspass. Läs den först i en ny chatt.
- Nya hus och företag byggs som en layout i `BLD_LAYOUTS` i `js/byggnader.js`, och nya möbler som poster i `OBJ` och `DRAW`. Bygg inte egna specialritningar.
- Nya JS-filer läggs till både i `index.html` och i `SHELL` i `sw.js`. Höj cache-versionen i `sw.js` (`const C='livet2-vNNN'`) vid varje ändring som når spelarna. Den är också versionsnumret som syns i Inställningar.
- Sparning (localStorage) ligger alltid i try/catch.

## 2. Får inte ändras utan att fråga
- Grafikstilen: vektorplatserna, figurerna (stil B, förlagan i `tools/karaktarer/`, ritade av `figur.js`, `figurhuvud.js`, `figurklader.js` och `figurgata.js`) och ikonerna i linjestil.
- Spelets namn.
- Sparformatet (`SAVE_V` i `js/core.js`). Gamla sparfiler ska fortsätta fungera, och nya fält får standardvärden i `fixState`.

## 3. Arbetssätt
- **Kort plan** (3–6 punkter) bara vid nya system. Ingen plan för små ändringar.
- **En funktion i taget**, testa och gå sedan vidare.
- **Ändra med Edit** och bara de rader som ändras. Visa inte koden i chatten: säg i 1–2 meningar vad som ändrats.
- **Ny kod i nya moduler** när den hör till ett eget system. Många filer är redan över 1 000 rader, så låt dem inte växa i onödan och dela inte upp dem utan att fråga.
- **Data skild från logik:** föremål, möbler, layouter och texter ligger som data (`data.js`, `OBJ`, `BLD_LAYOUTS` osv.), inte inne i motorn.
- **Fråga bara vid stora vägval** (motor, filstruktur, sparformat, något som är svårt att ändra tillbaka). Annars väljer du det rimligaste och nämner det på en rad.
- **Svara kort**, utan sammanfattning av varje steg. Avsluta med en kort `## Sammanfattning` (2–3 meningar) och föreslå högst en nästa förbättring.

## 4. Spara tokens
- **Ny chatt per större funktion.** Börja med att läsa STATUS.md och den här filen.
- **Hjälpagenter, billigast först.** En agent startar kallt och läser in sig, så den lönar sig bara när den sparar Opus mycket läsning.
  - `kollaren` (Haiku, `.claude/agents/kollaren.md`) läser och kör men ändrar inget: rutinkollar, testskripten med OK/fel-svar och sökningar i många filer.
  - `assistenten` (Sonnet, `.claude/agents/assistenten.md`) skriver: generera data (svenska namn, föremål, dialograder, JSON), mekaniska ändringar efter exakt beskrivning, diffgranskning och uppdatering av `SPELINNEHALL.md`/`STATUS.md`. Den committar inte.
  - **Lämna över bara om** jobbet tar minst 3–4 verktygsanrop eller ger lång utdata som Opus inte själv behöver se. Gör det själv om det tar 1–3 anrop, eller om Opus ändå måste läsa samma kod efteråt för att ändra i den.
  - Ge en exakt uppgift och be om ett kort svar (lista, JSON eller "OK/fel + fil:rad"). Kör oberoende agenter parallellt.
- **Testa med skripten i `tools/test/`** direkt (ett anrop) i stället för att skriva nya testskript eller starta en agent.
- **Läs aldrig hela `SPELINNEHALL.md`** (över 100 kB). Sök efter rätt kategori med grep och ändra bara de raderna, och lägg ändringsloggens rad direkt under rubriken.
- **Läs aldrig hela de genererade filerna** `js/modeller3d.js` (ca 2 MB), `js/carsprites.js` och `img/cars.png`. Sök med grep.
- **Få skärmdumpar:** helst ett samlat rutnät, och kontrollera hellre med testernas siffror.

## 5. Spelets grunder
- **Speltid** (`sim.js`): `G.t` är minuter sedan start. `dayOf()`, `hourOf()`, `weekday()` (0 = söndag, 1 = måndag, 5 = fredag, samma ordning som `WEEKDAYS`) och `seasonOf()[0]` (`var`/`sommar`/`host`/`vinter`). **Kalendern (`kalender.js`) har 365 dagar om året och inga skottår. Dag 0 är 1 juni år 1.** Årstiderna följer månaderna: mars–maj vår, juni–aug sommar, sep–nov höst, dec–feb vinter. Funktioner: `calDate(dag)` ger `{y,m,d,doy}`, `calDay(y,m,d)`, `dateStr()`, `holidayKey(dag)` (`'MM-DD'` eller `'midsommar'`), `easterDay(y)`, `daylight()` (soluppgång/solnedgång) och perioderna `isJultid`/`isPumptid`/`isPasktid`. **Levnadsår (`alder.js`): ett levnadsår är en spelvecka (`LIFE_YEAR = 7`), så ett liv på ca 85 år tar ca 600 dagar.** Kalenderåret styr årstider och högtider. Levnadsåret styr ålder, födelsedagar, graviditet (`graviditet.js`, 5 dagar), lån (`LAN_YEAR = 7`, årsränta per fredag) och Kronofogden. `STAGES.days` är levnadsår × 7, och `ageY(s)` ger åldern i år.
- **Viktiga globaler:** `G` (allt som sparas), `hh()` (familjen), `R` (kamera och ritning, `R.time` i sekunder), `TR` (trafiken i stan: `TR.cars`, `TR.peds`), `CARS` (fordon på hemgatan), `MODELS3D` (fordonsmodellerna i 3D, laddas först med 3D-vyn).

## 6. Verktyg
- **Ny fordonsmodell, checklista:**
  1. `node tools/glb-forbered.js <in.glb> tools/models/<namn>.glb [--lampa material=Lampa_Halvljus ...]` gör texturerna till PNG (högst 512 px) och döper om lampmaterial. Den skriver också ut mått, axel, front, lampor och ett förslag på poster.
  2. Lägg in posten i `CARS` och `MODELS` och kör de två kommandona nedan.
  3. Ställ in `hl` i `TR_KIND` (eller `TRUCKS`) och lägg en reservpost i `VEH` i `folkliv.js`.
  4. Kör `node tools/test/sprites.js` (bara det nya fordonet ska vara ändrat), `fordon.js` och `fordon3d.js`.
  - **`fit` per fordonstyp:** bil 4,5–4,9, glassbil 5,6, flyttbil (lastbil) 7,2, buss 8,4.
- **Fordon, GLB → spelet:** modellerna ligger i `tools/models/`. Kör `node tools/carsprites.js` (2D-sprites → `img/cars.png` + `js/carsprites.js`, posterna i `CARS`) och `node tools/modell3d.js` (3D → `js/modeller3d.js`, posterna i `MODELS`). `fit` = längd i meter, `front: 'z'` om fronten ligger längs +Z, `tex: true` för texturer.
- **Lampor:** material med emissive blir lampor, och sorten kommer från materialnamnet (`lampKind`): Halvljus, Varselljus, Bakljus, Bromsljus, Blinkers_v/_h, Blåljus(_h), Extraljus, Positions, Markering. I spelet: `vehLampState`/`vehLampOn`/`vehLamps` i `city.js`, 3D i `fp3world.js`.
- **Stadsbussen:** `tools/buss3d-modell.js` (design, linje och mål i `LINJE`/`MAL`) → `node tools/buss.js` → `tools/models/buss.glb`, sedan de två kommandona ovan.
- **Ljudet:** källorna står i `tools/ljud/fx.json` (bara CC0, kontrollera licensen på filens sida). `node tools/ljud/bygg.js [fx|musik]` bygger `ljud/` och `js/ljuddata.js`/`js/musikdata.js` och skriver källistan i `LJUDKALLOR.md`. Musiken (nylongitarr, egna instrument): `python3 tools/musik/gitarr.py` → `bygg.js musik`, se `tools/musik/LASMIG.md`. Höj `LJ` i `sw.js` när ljudfilerna ändras. Allt ljud högst ca 8 MB.
- **Trafiken:** `TR_KIND` i `js/trafik.js` (`hl` = halva längden i rutor, ca fit × 0,72 / 2).
- **Tester (Playwright, headless, bilder i `tools/test/ut/`):** en ändring är klar först när spelet startar utan konsolfel.
  - `node tools/test/alla.js [--lang]`: kör de snabba testerna i ett svep (ca 20 s), `--lang` tar med stad, företag och bygghus (ca 1,5 min)
  - **Före varje commit** som rör `js/`, `css/`, `index.html` eller `sw.js` kör `.githooks/pre-commit` `alla.js` automatiskt (slås på av SessionStart-kroken i `.claude/settings.json` med `git config core.hooksPath .githooks`). Misslyckas ett test blir det ingen commit. Laga felet hellre än att använda `--no-verify`.
  - `node tools/test/grannar.js [dagar] [frö]`: grannarna över tid (befolkning, födda och döda, vänner och ovänner, humör, upprepningar i loggen)
  - `node tools/test/krockar.js`: världens krockkontroll, ska ge 0 krockar
  - `node tools/test/trafik.js [sek]`: trafik och bussar rullar utan fel
  - `node tools/test/telefon.js`: varje knapp i telefonens appar fungerar även andra gången
  - `node tools/test/figurbyte.js`: byter mellan alla i familjen (hemma, på jobbet, i stan, i 3D) och kollar panel, kamera, våning, menyer och telefon (ca 40 s, ingår i `alla.js --lang`)
  - `node tools/test/autogiro.js`: autogirot betalar så fort pengarna finns, och strömmen följer elräkningen
  - `node tools/test/ljud.js [sek]`: ljudfilerna (licens, nivå), mixerns nivåer och att ljudnoderna inte växer
  - `node tools/test/dubbletter.js`: ingen global funktion deklareras i två filer (den sista skriver tyst över den första)
  - `node tools/test/flytt.js`: hus i två våningar behåller övervåningen, möblerna och trappan vid flytt och köp, och i alla grannhus och färdiga hus går varje möbel att nå
  - `node tools/test/fordon.js <sort> [col]`: fordon i 2D dag/natt med lamplägen (t.ex. `buss`, `post`, `car polis`)
  - `node tools/test/fordon3d.js <sort>`: fordon i 3D-vyn
  - `node tools/test/handlingar.js ["möbel/handling ..."]`: varje handling vid sin riktiga möbel i 2D och 3D, med möbelns mått i figurens enheter (för att ställa in händerna i `rorelsedata.js`)
  - `node tools/test/sprites.js [commit]`: vilka bilars sprites och lampor som ändrats jämfört med en commit (standard HEAD)

## 7. Projektfakta
**Spelnamn:** Liv Sim 2 (uppföljare till Liv_Sim).

**Pitch:** en modern Tamagotchi med en människa som karaktär och djupare stats i stil med SEED. Du sköter ett liv: behov, ekonomi, relationer och boende.

**Plattform:** installerbar mobil webbapp (PWA) som fungerar offline, via GitHub Pages.
- Repo: `PyroRoX/Liv-Sim2`. Arbetet sker på arbetsgrenen och pushas dit.
- Mobilvänligt: touch, porträtt- och liggande läge (`manifest.json`: `orientation: any`).
- Android-appen byggs med `bash tools/apk/bygg.sh` (→ `apk/LivSim2.apk`) och uppdaterar spelet själv från GitHub Pages. Bygg om APK:n bara när `tools/apk/` ändras, inte för vanliga spelversioner.

**Teknik:** HTML, CSS och vanlig JavaScript utan byggsteg och utan ramverk. Alla skript är globala `<script>` i `index.html`, och ordningen spelar roll. Spelvärlden ritas isometriskt i 2D på canvas. UI och telefonen är DOM med glasstil (`css/glas.css`, `css/telefon.css`). Förstapersonsvyn är riktig 3D med three.js (`js/vendor/three.min.js`), som laddas först när vyn används. En service worker (`sw.js`) cachar allt för offline.

**Filstruktur**
- `index.html`, `manifest.json`, `sw.js`, ikonerna, `css/`, `img/` (händelsebilder `ev-*.webp` och `cars.png`).
- `js/core.js`: tillstånd `G`, sparning och laddning. `js/main.js`: start och spelslinga.
- `js/sim.js`, `stats.js`, `health.js`, `economy.js`, `social.js`, `events.js`: behov, stats, ekonomi, relationer och händelser.
- `js/render.js`, `hemmet.js`, `mobler.js`, `byggnader.js`, `vaningar.js`: hemmet, möbler, layouter och våningar.
- `js/city.js`, `stad.js`, `world.js`, `varld.js`, `trafik.js`, `folkliv.js`, `fordon.js`: staden, trafiken och gatulivet.
- `js/bostad.js`, `fastighet.js`, `hyresratt.js`, `porttelefon.js`: bostadsmarknad, mäklare, hyra och lägenhetshus.
- `js/telefon.js`, `ui.js`, `glasui.js`: telefonens appar, menyer och toppfält.
- `js/npc*.js`, `samtal*.js`, `grann*.js`: NPC:er, rykten, samtal och grannar.
- `js/fp*.js`, `inne3d.js`, `modeller3d.js`, `carsprites.js` (de två sista genereras): 3D-vyn och fordonsmodellerna. `modeller3d.js` står inte i `index.html` utan laddas av `f3Load` i `fp3d.js` tillsammans med three.js.
- `tools/`: byggverktyg (sprites, 3D, bussen, balans) och `tools/test/`.

**Sparning:** localStorage. Spelet sparas i nyckeln `livsim2-g2` (plats 1), `livsim2-g2-2` och `livsim2-g2-3`. Vald plats ligger i `livsim2-g2-slot`. Formatet har `{ app: 'livsim2', v: SAVE_V }`, och `SAVE_V = 2`. Inställningarna ligger i `livsim2-gfx`, `livsim2-tel`, `livsim2-telapps`, `livsim2-help`, `livsim2-katalog`, `livssim2-audio` och `livssim2-cloud`. Export och import sker som JSON-fil.

**Grafik och UI**
- Ritade vektorplatser som bakgrunder. Inga AI-målade bakgrunder.
- Figurerna i stil B (v296, samma i 2D, på gatan och i 3D) och de rena ikonerna i linjestil behålls. Nya kläder, frisyrer och poser ritas på de nya figurerna (`FIG_PLAGG`, `FIG_KONF`), inte som egna figurer.
- Animationer görs i kod, inte med Rive.
- Användaren gör egna bilder i ComfyUI och redigerar i Affinity.
- Grafikändringar görs en bit i taget.
- UI: glasstil (transparent) och kompakt. Hem och Inredning ligger i toppfältet, telefonknappen längst ner. UI-element går att dölja.
- Telefonen är en app-meny med appar, inte textrutor. Mockupen är godkänd.

**Kärnsystem**
- Behov och stats, ekonomi och relationer.
- Slumpade livshändelser kräver en verklig koppling. Ett ex kan bara dyka upp om det funnits en partner.

**Boende och fastighetsmarknad**
- Tomter finns både med och utan hus.
- Mäklarapp i telefonen: objekt dyker upp slumpvis eller när NPC:er flyttar, och spelaren budar mot NPC:er.
- Tomma tomter kan få ett egenbyggt eller färdigt hus, och garage.
- Försäljning av eget hus: priset styrs av skick och läge, och renovering höjer värdet. NPC:er budar. Spelaren måste ha ett annat boende först.
- Lägenhetshus:
  - Lägenheter kan bara hyras, och bara hela huset kan köpas (då hyr spelaren ut lägenheterna).
  - Lägenheter kan inte byggas om, bara möbleras och inredas.
  - En porttelefon visar de boende, och där väljer spelaren vem hen hälsar på.

**Planerat, ska inte byggas än**
- En levande värld där alla karaktärer lever efter sin personlighet och slumpade händelser: rykten, vänskaper och fiendskaper, och spelarens handlingar förändrar världen över tid.
- Delar finns redan (rykte, groll och NPC-minne i `npc*.js`). Bygg vidare så att resten går att lägga till senare, men bygg inte hela systemet utan att det efterfrågas.
