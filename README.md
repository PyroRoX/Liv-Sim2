# Liv_Sim 2 – som app på mobilen

[![Tester](https://github.com/PyroRoX/Liv-Sim2/actions/workflows/test.yml/badge.svg)](https://github.com/PyroRoX/Liv-Sim2/actions/workflows/test.yml)

Den här mappen är spelet paketerat som en installerbar webbapp (PWA). När den ligger på en egen webbadress kan du lägga den på hemskärmen, spela offline och få notiser.

## Lägg upp den gratis på GitHub Pages

1. Logga in på github.com och skapa ett nytt repository, t.ex. `livet`. Det måste vara **Public** för gratis Pages.
2. Klicka **Add file → Upload files** och dra in alla filer i den här mappen: `index.html`, `manifest.json`, `sw.js`, `icon-192.png` och `icon-512.png`. Klicka **Commit changes**.
3. Gå till **Settings → Pages**. Under *Build and deployment* väljer du **Deploy from a branch**, branch **main** och mapp **/(root)**. Spara.
4. Efter någon minut finns appen på `https://DITT-ANVÄNDARNAMN.github.io/livet/`.

## Installera på mobilen

- **Android (Chrome):** öppna adressen och tryck på menyn (⋮) → **Installera app** eller **Lägg till på startskärmen**.
- **iPhone (Safari):** öppna adressen, tryck **Dela** → **Lägg till på hemskärmen**. Notiser kräver iOS 16.4 eller nyare och att appen startas från hemskärmen.

Tryck sedan på **Slå på notiser** längst ner i appen.

## Molnsparning (samma människa på alla enheter)

1. Gå till **console.firebase.google.com** och logga in med ett Google-konto. Klicka **Skapa ett projekt**, ge det ett namn (t.ex. `livet`) och klicka dig igenom. Google Analytics behövs inte.
2. I menyn: **Build → Realtime Database → Skapa databas**. Välj plats **Europa (europe-west1)** och starta i **låst läge**.
3. Öppna fliken **Regler**, ersätt allt med följande och tryck **Publicera**:

```json
{ "rules": { "saves": { "$kod": { ".read": true, ".write": true } } } }
```

4. Kopiera databasens adress längst upp under fliken **Data**. Den ser ut ungefär så här: `https://livet-1234-default-rtdb.europe-west1.firebasedatabase.app`
5. Öppna appen → **Inställningar** → klistra in adressen under **Molnsparning** och tryck **Slå på molnsparning**.
6. På nästa enhet: fyll i **samma adress och samma synkkod** och slå på. Appen frågar om du vill hämta människan från molnet.

Appen sparar till molnet ungefär en gång i minuten och när du lämnar den. Synkkoden fungerar som ett lösenord: den som har både adressen och koden kan läsa och skriva din sparning, så dela den inte. Firebase är gratis i den här storleken.

## Bra att veta

- **Notiser** skickas när din människa blir hungrig, trött eller ensam, när ett barn gråter och när ett val väntar. De fungerar medan appen är igång i bakgrunden. När telefonen stänger ner appen helt kommer inga notiser, men allt som hänt räknas ut och visas när du öppnar den igen. Notiser som kommer även när appen är helt stängd kräver en push-server.
- **Sparning** sker på enheten. Vill du flytta din människa mellan dator och mobil: tryck **Flytta sparning** längst ner, kopiera koden och klistra in den på den andra enheten.
- **Uppdatera spelet:** ladda upp en ny `index.html` på samma sätt. Ändra gärna `livet2-v1` till `livet2-v2` i `sw.js` samtidigt, så hämtar alla den nya versionen direkt.

## Tack

Bilarna i trafiken bygger på lågpolymodeller av Quaternius (CC0). Taxin och polisbilen (arunangshubanerjee) och ambulansen (Waqas Hader) kommer från Pixabay och används enligt Pixabays innehållslicens. Pixabay-modellerna får inte delas som filer och finns därför inte i projektet; deras färdiga bilder ligger i `img/cars.png` och återanvänds när bilderna byggs om. Modellerna ligger i `tools/models` och renderas till `img/cars.png` med `node tools/carsprites.js`.
