# Liv_Sim 2 – allt som finns i spelet

En kategoriserad översikt över allt som är byggt hittills. **Listan uppdateras varje gång något läggs till eller ändras.** Siffrorna i parentes visar hur många det finns. Filnamnen visar var i koden saker bor.

Senast uppdaterad: 2026-12-13

---

## 1. Grund och teknik
- Tecknad isometrisk grafik på canvas, med zoom och panorering (`render.js`, `main.js`)
- Installerbar mobilapp (PWA) som fungerar offline (`manifest.json`, `sw.js`)
- Sparning med sparplatser, sparfiler, flyttkod mellan enheter och molnsparning via Firebase (`core.js`)
- Notiser när någon är hungrig, trött eller ensam, när ett barn gråter och när ett val väntar (`core.js`)
- Familjen lever vidare när spelet är stängt, och det som hänt räknas ut när man öppnar igen
- Uppdatera spelet direkt från inställningarna
- Prestanda: marken cachas i rutor och upplösningen anpassas automatiskt. Markcachen frigör minne direkt och krymper sig själv om mobilen får slut på bildminne.
- Stabilitet: ett fel i en enstaka bildruta kan inte frysa spelet, eftersom nästa bildruta alltid beställs först (`main.js`)
- Mobilanpassat gränssnitt där menyerna inte täcker det man tryckte på (`ui.js`)
- Modernare känsla med mjuka skuggor, solstrimmor, färgsättning efter tid på dygnet, animationer, ljud och nya menyer (`modern.js`)
- **Glasgränssnitt** (`css/glas.css`):
  - **Utseende:** halvtransparent glas (glassmorphism) med oskärpa bakom, tunn ljus kant, mjuk skugga och rundade hörn på knappar, paneler, notiser och menyer. De tjocka mörka kanterna och 3D-skuggan under knapparna är borta, och aktiv knapp markeras med en tunn färgad glöd.
  - **Toppbar** (`js/glasui.js`): fristående glaschips utan stor glasplatta bakom – porträtt och namn på den valda personen, pengar, kompakt tid ("08:00 · Lör d6 · ☀️", tryck för hela texten och igen för kalendern), hastighet som segmenterad knapp, Hem och Inreda som små ikonknappar, väggar, zoom, fokusöga och meny. Ikonerna är enkla linjeikoner. Baren anpassar sig automatiskt: alltid två rader i stående läge och en rad i liggande. Får inte allt plats krymps den stegvis (snabbspolning blir bara ⚡, tätare avstånd, namnet bort, zoomen bort, mindre knappar, bara klockslaget, väggknappen bort).
  - **Telefonen:** en rund glasknapp nere till höger, den mest framträdande knappen (flyttar upp till vänster när katalogen tar hela botten i stående läge).
  - **Karaktärspanel:** en liten glasflik nere till vänster med porträtt, namn, humörikon och en tunn humörstapel, och det personen gör just nu som en liten chip ("+2" om fler saker står i kön). Tryck på fliken så glider hela panelen upp, tryck på namnet igen så fälls den ihop.
  - **Visa i gränssnittet** (menyn ☰): glasströmbrytare för att dölja tid och väder, pengar, hastighet, zoom, porträttraden, karaktärspanelen, handlingskön och tankebubblorna. Valen sparas i webbläsaren och delarna tonas in och ut.
  - **Fokusläge:** ögat 👁 i toppbaren (eller tangenten F) döljer allt utom ögat och telefonen. Tryck igen för att få tillbaka allt.
  - **Anpassat efter skärm:** toppbaren tar högst två rader i stående läge och en rad annars. På pekskärmar i mobilstorlek zoomar man med två fingrar och zoomknapparna ger plats. Den utfällda panelen krockar inte med porträttraden eller telefonen, och väggknappen och telefonen har linjeikoner. Kontrollerat på 360×640, 390×844, 667×375, 844×390, 768×1024, 1024×768, 1280×720 och 1920×1080.
  - **Teknik:** all stil styrs av CSS-variabler (`--glass-bg`, `--glass-border`, `--glass-blur`, `--radius`, `--gap`) och klassen `.glass`. Textrika menyer får tätare glas för läsbarhet. Webbläsare utan oskärpa får en nästan ogenomskinlig reserv.
- **Telefonen** (`js/telefon.js`, `css/telefon.css`): en mobil ritad med CSS (mörk ram, rundade hörn, genomskinlig glasskärm där spelvärlden skymtar igenom, statusrad med speltid, kamera-ö och pengar) som glider upp nertill i stående läge och till höger i liggande läge. Stängs med telefonknappen, en svep nedåt, ett tryck utanför eller Escape. Telefonknappen lyser och karaktärskortet göms medan den är öppen. Inställningen "Pausa spelet när telefonen är öppen" (av som standard).
  - **Hemskärm:** 16 appar med egen färg och vit linjeikon i ett rutnät med 4 kolumner, och en docka längst ner (Samtal, Meddelanden, Karta, Jobb). Apparna: Samtal, Meddelanden, Karta, Jobb, Banken, Butik, Mat, Kalender, Nyheter, Hemservice, Husdjur, Inställningar, Mäklaren, Post, Mina fastigheter och Hjärtsvep. Grannskapet finns i Nyheter.
  - **Kontakter (i Samtal):** alla man känner, sorterade i kategorier (Kärlek, Familj, Bästa vänner, Vänner, Bekanta, Ex, Ovänner) med porträtt och relation. Tryck på en person för ett kort med vänskapsmätare och stora knappar: Skicka sms, Ring, Bjud hem och Hälsa på.
  - **Flytta appar:** håll inne en app så börjar alla gunga och den kan dras till en ny plats, till dockan (byter plats om den är full) eller till en ny sida genom att hållas vid kanten. Svep åt sidan för att byta sida, sidprickar visar var man är. Ordningen sparas.
  - **Appar:** öppnas med en kort zoom och har en rubrikrad med tillbakaknapp, ikon och namn, följt av kompakta listrader med telefonens funktioner.
  - **Fönster i telefonen:** det som en app öppnar (banken, meddelanden, staden, jobb, grannskapet, butiken, nyheter, grannuppdrag, husdjur, kalendern och menyn) visas inne i telefonens skärm i mörk glasstil, med appens rubrikrad och en tillbakaknapp som går tillbaka till appen. Fönster som spelet själv öppnar visas som vanligt.
  - **Notisbrickor:** röda brickor med antal på apparna (Banken: olästa banknotiser, Nyheter: olästa nyheter, Hemservice: grannar som väntar på hjälp, Meddelanden: vänner som saknar dig) och på raderna inne i apparna. Telefonknappen visar summan av allt som väntar.
  - **Anpassar sig efter skärmen:** på låga skärmar (liggande mobil) blir ikoner, rader, docka och rubrikrad mindre, och apparna går att scrolla om de inte får plats.

## 2. Familj och figurer
- **Skapa familj:** namn, ålder, kön, hudfärg, frisyr, kläder och egenskaper (`ui.js`)
- **Livsfaser (6):** bebis, barn, tonåring, ung vuxen, vuxen och äldre (`data.js`). Faserna följer åldern i år: bebis 0–2, barn 3–12, tonåring 13–19, ung vuxen 20–29, vuxen 30–66, äldre 67–84.
- **Levnadsår (`alder.js`):** alla har en ålder i år, och ett levnadsår är en spelvecka (7 dagar). Ett liv på ca 85 år tar ca 600 dagar, och en hälsosam livsstil ger upp till ±5 år. `STAGES.days`: bebis 21, barn 70, tonåring 49, ung 70, vuxen 259, äldre 126. Inställningen för åldrande (kort/normal/lång/av) finns kvar. Gamla sparfiler räknas om automatiskt (flaggan `ay` på personer och husdjur).
  - **Födelsedagar:** man fyller år var 7:e dag, får en gratulation och humöret "Födelsedag!". Jämna år (10, 20, 30 …) och fasbyten ger kalas. Födelsedagarna syns i kalendern ("Anna fyller 34 år"), och fliken Om visar "34 år · Vuxen · fyller år om N dagar".
  - **Graviditet (`graviditet.js`):** graviditeten varar 5 dagar (nio månader = 0,75 levnadsår). Mamman får rund mage från dag 2, BVC-besök dag 2 och "kan föda vilken stund som helst" sista dagen. Två föräldrar av samma kön adopterar i stället.
- **Behov (7):** hunger, energi, hygien, blåsa, nöje, socialt och komfort. Nivån visas med siffror 0–100. Nöje och komfort fylls på långsammare ju närmare 100 de är (halv takt vid 85), och komforten sjunker sakta även när man sitter eller ligger, om inte möbeln ger komfort.
- **Humör:** räknas från behoven och stämningarna. Stämningar staplas med avtagande effekt: den starkaste räknas fullt, nästa till 65 %, sedan 45 % och så vidare. Negativa stämningar avtar långsammare. Ett vanligt humör ligger runt 40–60, och fester och högtider ger toppar upp mot 80.
- **Egenskaper (16):** gladlynt, lat, aktiv, bokmal, kreativ, matälskare, utåtriktad, enstöring, romantisk, prydlig, slarvig, ambitiös, klantig, genial, musikalisk och skämtare
- **Färdigheter (6):** matlagning, fitness, logik, kreativitet, charm och musik
- **Livsdrömmar (6):** stor familj, förmögenhet, toppkarriär, mästare, populär och konstnärssjäl
- **Livsmål:** fyra steg med tre delmål var för tonåringar och vuxna. De styr också den fria viljan (`livsmal.js`).
- **Fri vilja och handlingar:** cirka 86 handlingar (bland annat att kasta basket), relationer, romantik och att skaffa barn (`sim.js`)
- Figurerna sitter på riktigt på stolar, soffor och toalett, och pratar inte med den som sover
- **Samtal och relationer (`samtal.js`):** 74 sociala handlingar (plus 24 i `samtal3.js`, 11 dejtingval i `samtal4.js` och 3 om skulder i `foljder.js`) i nio kategorier: Vänlig, Ämnen, Rolig, Stöd, Romantisk, Be om, Familj, Drama och Elak. Menyn har två steg: först tre förslag som passar just nu och kategorierna, sedan handlingarna i kategorin.
  - **Chans att lyckas:** varje val har en ikon, 😊 troligt, 😐 osäkert eller 😬 riskabelt. Chansen beror på charm, humör, relation, egenskaper, den andras känsla, stämningen, groll och om personen redan har en partner.
  - **Ämnen och intressen:** 13 ämnen (sport, musik, mat, böcker, spel, natur, mode, teknik, djur, resor, konst, film och vetenskap). Alla har egna intressen som styrs av deras egenskaper. Man lär sig vad den andra gillar (👍/👎), och ett gemensamt intresse ger en bonus.
  - **Stämning:** samtalet kan bli lugnt, uppsluppet, flörtigt, förtroligt, spänt eller kyligt. Stämningen gör nästa val lättare eller svårare.
  - **Följdfrågor:** till exempel "Fråga om jobbet" → "Ge karriärråd" och "Klaga på jobbet tillsammans", "Fråga om skolan" → "Ge pluggtips", "Föreslå en dejt" → "Godnattkyss" och "Berätta en rolig historia" → "Dra en till!".
  - **Stöd:** trösta, lugna ner, peppa, fira med och lyssna. Det kortar dåliga känslor och ger bra humör.
  - **Romantik (familjevänlig):** blinka, hålla handen, dejt (med minne av första dejten), godnattkyss, dansa långsamt, mysa och "Jag älskar dig", plus flört, kyss, fria och gifta sig.
  - **Be om och familj:** be om råd (lär sig av den andras bästa färdighet), låna och betala tillbaka 200 kr (skulden måste betalas inom fem dagar), läxhjälp, berömma och kittla. Den som frågar om att bli bästisar får etiketten "Bästis 💛".
  - **Drama:**
    - Skvaller om en tredje person kan nå den personen senare.
    - Elakheter (snäsa, reta, förolämpa, skrika) ger groll, som halverar vänliga handlingar tills man ber om ursäkt. Den som är sur kan också konfrontera.
    - Hemligheter kan spridas av en ovän.
    - En partner som ser en flört blir svartsjuk, eller får höra ryktet senare, och kan göra slut.
  - **Upprepning blir tjatigt:** samma handling med samma person inom fyra timmar har sämre chans och ger mindre. Fri vilja och livsmål väljer hellre något nytt, så det blir inte kram efter kram.
  - Samma samtal finns i stan, under "Välj samtal" i personmenyn. Fri vilja använder inte elakheter, lån eller bästisfrågor.
- **Samtal 2 (`samtal2.js`):**
  - **Relationskort:** tryck på en person i Relationer-fliken. Kortet visar vänskap och romantik, stämning, rykte, intressen man vet om (👍/👎/❓, 💞 gemensamma), groll, skulder, hemligheter, bästis, dejter och kyssar, de senaste samtalen och sms. Därifrån kan man skicka sms, ringa eller bjuda ut på dejt.
  - **Andra tar initiativ (7 sorter):** ber om ursäkt, kommer arg och vill prata, vill låna 300 kr (betalar tillbaka beroende på personlighet), har skvaller, behöver tröst, bjuder ut på dejt och vill ses på fika. Man svarar med val som får följder. Vänner skickar också sms ibland.
  - **Romantik bara mellan kvinna och man:** i hela spelet (`romOk` i `data.js`) kan romantik bara uppstå mellan en kvinna och en man. Par som redan finns i gamla sparfiler får vara kvar.
  - **11 nya samtalsval (`samtal4.js`):** Första intrycket (Fråga om hen är singel, Be om numret, Dra en raggningsreplik), I förhållandet (Fråga "vad är vi?", Be att få träffa föräldrarna, Överraska med en present för 150 kr, Gräla om något fånigt, Försonas efter grälet) och Avsluta (Föreslå en paus med den nya statusen 'paus', Göra slut snällt, Försöka bli tillsammans igen). Det gamla "Göra slut" heter nu "Göra slut kallt".
  - **4 nya val under dejten:** Berätta något personligt, Bjuda på notan, Föreslå att dela notan och Föreslå en andra dejt.
  - **Riktiga dejter (6 ställen):** fika, promenad i parken, bio, restaurang, konsert och museum. Ett val mitt under dejten (prata om något ni gillar, skämta, prata om drömmar, försöka kyssa, kolla mobilen) påverkar betyget: 😍 fantastisk, 🙂 trevlig eller 😬 stel. Det kan bli första kyssen och att man blir ihop, och den som dejtar någon annan kan bli avslöjad av ett rykte.
  - **Sms (7 sorter):** hur mår du, skämt, rolig bild, flört, saknar dig, förlåt och pepp. Svaren kommer efter en stund, och den som skriver för mycket eller sent på natten får sämre svar. "Meddelanden" ligger i telefonen. Relationer man inte hör av sig till på en vecka svalnar långsamt, men figurerna skickar också sms själva.
  - **Rykte bland grannarna:** varje person kan bli omtyckt 😊, skvallerbytta 🗣️, bråkstake 😤 eller charmör 😘. Ryktet påverkar hur främlingar tar emot en.
  - **Gruppsamtal:** när tre eller fler är nära varandra (till exempel vid middagsbordet) kan man välja ett ämne. Alla som gillar ämnet kommer närmare varandra, en person kan ta över samtalet och den som ogillar ämnet känner sig utanför. Figurerna startar också gruppsamtal själva.
  - **Gester (5 nya):** skratt, armarna i kors, tröstande arm, arg och ryck på axlarna, i 2D och i 3D-vyn. Pratbubblorna visar ämnets ikon och stämningen.
- **Hjärtsvep (dejtingapp, `hjartsvep.js`, texter i `hjartsvepdata.js`):** telefonapp från 18 år.
  - **Registrering:** profilbild (6 val, t.ex. med hund eller selfie i spegeln), bio (12 val, några bra och några pinsamma) och upp till tre intressen. Bättre profil och charm ger fler matchningar.
  - **Svep:** 8 profiler per dag med porträtt, ålder, bio och intressen (gemensamma markeras). Gilla/Nej-knappar eller svep med fingret. Profilerna är singlar i stan och nya personer som flyttar in i stan när man ses.
  - **Matchning och chatt:** ungefär var fjärde gilla blir en match (svårighet "Mellan"). Chatt i fyra steg med färdiga repliker (öppning, lära känna, föreslå träff), och bra repliker höjer chansen att få ja. Dejten väljs bland de vanliga dejtplatserna.
  - **Drama:** ghosting i chatten, fejkprofiler (catfish) som avslöjas vid träffen och dejter som aldrig dyker upp.
  - **Matchningar hör av sig (`hjartsvep2.js`):** ungefär var tredje dag skriver de först eller påminner, och efter ett tag kan de själva föreslå att ses ("Ja, gärna!" / "Nej tack"). Notis, röd bricka på appen och "🔴 Nytt meddelande" / "💌 Vill träffa dig!" i listan.
  - **Oärliga i förhållanden:** folk i förhållanden är normalt inte på appen. Undantaget är oärliga NPC:er (Ärlig under 40) i ett svagt förhållande, ca 1 av 10 profiler, som ljuger att de är singel. Dejtar man en sådan blir man avslöjad i ca 55 %: partnern dyker upp eller ringer, och man väljer att be om ursäkt och gå, "Jag visste ingenting!" eller stanna kvar och ta striden. Det otrogna paret kan göra slut eller skiljas, och ibland flyttar den ena från stan.
  - **Egen partner:** varning vid registreringen ("Är du säker?"). Med partner och aktiv profil kommer drama: rykten i kvarteret (nyhet, lägre rykte för familjen, skvallret kan nå partnern), och partnern hittar appen eller hör skvallret och konfronterar med fyra val: erkänna och be om förlåtelse (kontot raderas), ljuga ("Det är ett gammalt konto", åker man dit igen inom 14 dagar tar det slut direkt), skylla på en kompis eller göra slut. Groll som håller länge. Gifta par skiljer sig, och bor partnern i familjen flyttar hen ut och blir en vanlig invånare i stan (bara om en annan vuxen finns kvar).
  - **Profilfliken:** ändra, pausa eller ta bort kontot.
- **Samtal 3 (`samtal3.js`):**
  - **24 nya samtalsval:** Vänlig (👗 komplimang för stilen, 📸 minnas något kul ihop, 🌠 framtidsdrömmar, 🤔 filosofera om livet, 💐 tacka för senast), Rolig (🥁 ordvits, 🤪 grimaser, 🐸 härma ett djur, 💪 armbrytning), Stöd (✨ uppmuntra drömmen, 🤲 erbjuda hjälp, 🤗 stor kram, 💭 fråga hur det är på riktigt), Romantisk (👀 fina ögon, 📜 kärleksdikt, 🐻 smeknamn, 🏡 framtiden ihop), Be om (🫶 kram, 📝 tips), Familj (📻 berätta om förr, 🙈 kurragömma), Drama (🎲 slå vad om 50 kr) och Elak (😏 håna ett intresse, 🙉 låtsas inte höra).
  - **Olika reaktioner (33 st):** efter ett samtal reagerar den andra efter personlighet, ålder och humör – skrattar sig till hicka, blir rörd, kramar spontant, ställer följdfrågor, flörtar tillbaka, himlar med ögonen, gäspar, missförstår, skrattar åt en, börjar gråta, går därifrån eller skrattar bort en elakhet. Reaktionen ger en pratbubbla, ibland en notis, och kan ändra vänskap, humör och groll.
  - **Scenarion med val (12 st):** små situationer där man väljer hur man reagerar, med olika utfall beroende på personlighet och färdigheter: en vän är kär i någon, har haft sönder något man lånat ut, har en stor dröm, har bråkat med en annan vän, har ny stil, vill slå vad (100 eller 300 kr), bjuder på fest, vill ha kärleksråd, har goda nyheter eller känner sig ensam. Barnet i familjen kan vara rädd för monster under sängen och tonåringen kan vilja gå på fest. Scenarierna startar via 💭 "Fråga hur det är på riktigt", när grannar tar initiativ, eller när barn och tonåringar själva kommer med sina frågor.
  - **18 nya humör** för reaktioner och scenarion (t.ex. Blev rörd, Rädd för monster, Vann vadet, Riktigt bra fest, Blev hånad, Fick en kärleksdikt).
- Inga kläder i duschen och badet, och byxorna åker ner till knäna på toa

## 3. Utseende och stil
- **Frisyrer (26)** med skuggor och glans, plus **skägg (6)** (`har.js`)
- **Klädsatser (37):** väderkläder, accessoarer, smink, glasögon och **hattar (8)** (`stil.js`)
- **Ansiktsuttryck och gester:** kram, high five med mera (`garderob.js`, `stil.js`)
- **Garderob:** byter kläder efter situation, plus en plaskpool (`garderob.js`)
- Ny stilväljare, och barnen ärver utseende från sina föräldrar
- Färger: 12 hudtoner, 18 hårfärger och 12 klädfärger

## 4. Hemmet och bygga
- **Inreda-meny** med köp och bygg: väggar, golv, dörrar, fönster och rum. Bygget godkänns innan det betalas (`world.js`, `ui.js`).
  - Raden överst är smal: [Köpa | Bygga] som en tunn flikpill, ⋯, — (fäller ihop katalogen till bara raden, ▴ fäller ut igen) och ✕. Kategorierna är låga chips med ikon och text bredvid som man sveper i sidled, och Förråd visar antalet som en liten bricka.
  - Möbelkorten är små (76×92 px, bild 48 px), 4–5 per rad på en stående mobil. Namnet står på en rad och kortas med …; håll inne på kortet för att se hela namnet och beskrivningen. Nivån (Bas, Bra, Fin …) visas som en liten färgprick i hörnet, och det valda kortet har en tunn blå kant.
  - Katalogen har ett **draghandtag** överst och tre lägen: ihopfälld (bara Köpa/Bygga och ▴), normal (en rad kort) och utfälld (rutnät, högst 60 % av skärmen). Byt läge genom att dra eller trycka på handtaget, svepa uppåt/nedåt på korten, eller med —. Läget sparas till nästa gång.
  - När man ställer ut eller flyttar en möbel fälls katalogen ihop av sig själv och kommer tillbaka efteråt. Då visas en flytande rad med runda knappar: Rotera, Sälj, Förråd, Mall, Flera, Avbryt och Klar/Köp.
  - Ångra/gör om är två små runda glasknappar under toppraden till höger, och våningsväljaren är en smal lodrät pill (▲, våningens namn, ▼) under dem. Telefonknappen döljs medan man inreder.
  - På en liggande mobil står katalogen som en smal kolumn till höger (bredare i utfällt läge), korten rullas uppåt och nedåt i ett rutnät, och verktygsraden hamnar nere till vänster. Allt följer telefonens säkra kanter och animationerna stängs av om enheten vill ha mindre rörelse.
  - Raden Köpa/Bygga har en liten **⋯-meny** med "Spara ett område som mall", "Spara hela huset" och Hjälp. Ingen hjälpruta ovanför katalogen längre: första gången man inreder visas en liten tipsbubbla som försvinner efter några sekunder eller vid tryck.
- Vägsökning, och dubbeltryck för att gå både inomhus och utomhus
- **Golv och tapeter (Bygga):** 19 golv och 19 tapeter. Billiga golv: slitet laminat, mörkt laminat, brun och grön linoleum, enkel parkett, mönstrad plastmatta, vitt, ljusblått och rosa 70-talskakel. Budgettapeter: beige randig, blommig 70-tal, ljusgrå, gulnad vit, ljusblå, grönrandig och strukturtapet (mönstren syns på väggarna hemma och i husen i stan)
- **Våningar, hissar och trappor (`vaningar.js`, `world.js`):** huset kan ha upp till tre våningar (bottenvåning och två till).
  - **▲▼-knapparna** till höger byter våning. I Inreda skapar ▲ en ny våning ovanför den översta, och tomma våningar försvinner igen när man går tillbaka till Leva.
  - **Bygga uppe:** golv på en övervåning måste ligga ovanpå golv på våningen under, eller sticka ut högst en ruta från det (balkong). Väggar byggs där det finns golv.
  - **Balkonger och terrasser:** golv uppe som ligger utomhus får automatiskt ett räcke där golvet tar slut, i 2D och 3D.
  - **Husdjuren** går också i trappor och åker hiss. De följer med upp när de följer någon, och syns i trappan.
  - **Natt:** rummen på övervåningen lyser upp på kvällen precis som nere. Allt kostar som vanligt och godkänns innan det betalas.
  - **Hissar** (ny flik 🛗 Våningar i Köpa) går genom alla våningar och stannar där det finns golv framför dörren. Hissrutan måste vara fri på varje våning.
  - **Trappor** (Trappa Furu 900 kr, Spiraltrappa Smide 1 900 kr, Trappa Ek & Stål 2 600 kr) är ett billigare alternativ till hissen. Spiraltrappan tar bara 2×2 rutor, och man går runt mittstolpen upp. En trappa går upp en våning: den står på våningen under och toppen (bakre änden) måste landa på golv på våningen ovanför. Där trappan kommer upp blir det ett hål i golvet.
  - Figurerna tar hiss eller trappa själva när det de ska göra finns på en annan våning, till exempel sängen uppe. De kan byta mellan trappor och hissar på vägen (upp till två våningar). I trappan går de steg för steg och syns hela vägen. Tryck på hissen eller trappan för att åka eller gå till en viss våning.
  - **Övervåningen ritas en våning upp:** bottenvåningen syns som vanligt under med låga väggar, och våningen man tittar på ritas ovanpå med golvbjälklag, väggar, möbler och figurer. Man trycker och bygger direkt på den upphöjda våningen, och kameran flyttas med när man byter våning så att huset står still.
  - När man väljer en figur visas våningen där figuren är, och vyn följer med när figuren åker hiss eller går i trappan.
  - Saker som står på golv som rivs uppe läggs i förrådet. Varje våning har egna rum, och spara hela huset tar med alla våningar.
- **Tak på huset:** väggknappen har ett fjärde läge, 🏘️ Tak på. Då ritas familjens hus stängt med tak, fönster och dörr (med alla våningar), som grannhusen, så att man ser hur huset ser ut utifrån. Det går också att välja under Inställningar → Väggar.
- Möblerna följer med vid flytt, och man kan flytta till nya hus eller lägga saker i förråd
- **Slitage och smuts:** saker går sönder och viktiga saker lagar sig själva. (`hemmet.js`)
- Levande trädgård, post och paket, och grannar som knackar på (`hemmet.js`)
- **Dörrklocka:** besökare ringer på, väntar utanför och går hem om ingen är hemma (`door.js`)
  - Någon i familjen går alltid till dörren och öppnar. Gäster går inte in av sig själva.
  - **Inbjudna gäster** släpps in automatiskt: den som är vaken går direkt och öppnar.
  - **Oinbjudna gäster** ger en ruta: gå och släpp in, prata en stund i dörren eller be dem komma en annan gång.
  - **Fest:** inbjudna festgäster går in själva utan att ringa på.
  - **Alla sover:** rutan ger bara "Stig upp och släpp in" (värden vaknar och blir lite grinig) eller "Fortsätt sova".
- **📐 Mallar (`mallar.js`):** spara något du byggt och ställ ut det igen var som helst.
  - Spara ett helt område (⋯-menyn bredvid Köpa/Bygga → "📐 Spara ett område som mall", tryck sedan på två hörn) eller en enskild möbel (tryck på möbeln och välj "📐 Mall").
  - Färger, vridning och skylttext följer med. Mallen kan vridas, döpas om och tas bort, och kostar lika mycket som sakerna i den.
  - Fliken "📐 Mallar" i Köpa är dold tills den första mallen finns. Mallarna sparas i webbläsaren och finns i alla spel.
  - "📋 Kod" kopierar mallen som rader till `yard`/`objs` i en layout, så att något byggt i spelet kan bli en ny byggnad i koden.
- Taklampor som tänds på natten och mildare kvällsljus, även från tv:n
- **Familjens spår:** teckningar på kylen, längdmätare, fotohylla och minnesträd (`spar.js`)

## 5. Möbler (274 totalt)
Möblerna finns i nivåer: dyrare möbler ger mer och ser lyxigare ut.

| Kategori | Antal | Fil |
|---|---|---|
| 🛏️ Sovrum | 15 | `data.js`, `mobler.js`. Bland annat säng 90 cm Kompis (går att bädda från båda sidor) och klädkrokar för hallen |
| 🍳 Kök | 22 | spisen går att laga mat på. Överskåp och kakel bakom bänken som hängs på väggen, bord med virkad duk. Köksbänken och diskbänken finns också gulnade och ljusgröna |
| 🚿 Badrum | 14 | liten väggspegel med hylla, dusch med draperi |
| 🛋️ Vardagsrum | 24 | liten tv på enkel bänk |
| 🎨 Hobby | 24 | träningsredskap, trumset, karaoke, drejskiva, arkad, biljard, teleskop, odlingslåda m.m. (`hobbygear.js`) |
| 🧸 Barn | 10 | |
| 🪴 Dekor | 32 | gardiner, persienn, vägghylla och golvlampa utan kupa. Slitage som följer med lägenheterna på Granvägen och inte går att köpa (sälj det för att laga): fläck på tapeten, fuktfläck, sprucken kakelplatta, tavelkrok, sliten tröskel och röra på golvet |
| 🌳 Utomhus | 44 | bland annat gatlykta, papperskorg, brandpost, elskåp, brevlåda, marknadsstånd, paviljong, rutschkana, sandlåda, avspärrning, klocktorn, stadsfontän, korvkiosk och glassvagn (`utomhus.js`), miljöhus och cykelställ. Balkong, entrétak med lampa, vägglampa, klotter, fläckar på fasaden, trapplopp i betong, trappräcke, lägenhetsdörr, postboxar (med namn), namntavla och anslagstavla används bara i husen i stan och går inte att köpa (`byggnader.js`). Blomlåda (köpbar), skräp och klottrat elskåp (bara stadsmotorn) i `stadsmotor.js` |
| 🌲 Natur | 13 | lövträd, gran, björk, stor ek, buske, blomrabatt, häck, sten, stenblock, stubbe, damm, ormbunke och vass (`utomhus.js`) |
| 🪧 Skyltar | 4 | skylt på stolpe, väggskylt, gatupratare och husnummer (bara på husen i stan). Tryck på skylten och välj "Skriv på skylten" för att ändra text och textfärg (`utomhus.js`) |
| 🐾 Husdjur | 9 | (`pets.js`) |
| 🏢 Företag | 43 | bensinpump, macktak, luftpump, biltvätt, bardisk, DJ-bord, dansgolv, scen, fotobås, bakverksdisk, kassadisk, menytavla, omklädningsskåp, bastu, bibliotekshylla, skolbänk, kateder, svarta tavlan, arkivskåp, arrestcell, sjukhussäng, brits, droppställ, varuautomat, butikshyllor, frisörstol, arbetsbänk, däckstapel m.m. (`byggnader.js`) |
| 🛗 Våningar | 5 | hiss, glashiss, två raka trappor och en spiraltrappa (`vaningar.js`) |
| ⛪ Kyrka | 12 | kyrktorn, gravsten (fyra former med namn, blommor och gravljus), kyrkmur, grindstolpe, kyrkbank, altare, altartavla, predikstol, orgel, dopfunt, ljusbärare och minneslund (`kyrka.js`) |
| 🔧 Garage | 4 | cykel, förrådshylla, frysbox och basketkorg (`byggnader.js`) |

## 6. Staden
- **Kvarter** med breda gator i två körfält, trottoarer, övergångsställen och gatlyktor (`city.js`)
- **Större värld (ungefär dubbelt så stor stad):** Västra och Östra ringvägen och Södra gatan stänger gatunätet runt hela stan. Alla gator slutar i en korsning, en T-korsning eller ett hörn, och ingen gata leder ut i gräset. Utanför ringvägarna växer skog.
- **Områden (4):** Centrum (butiker, platser, restaurang, frisör, polis och busshållplatser), Stadsparken, Villaområdet (husen söder om gatan vid skolan, djupa trädgårdar med fruktträd) och Utkanten (sjön, Macken, Granvägen 4, ringvägarna och skogen). Skyltar visar var man kommer in i ett område, och läget i Mäklaren följer området (`AREAS`, `areaAt` i `city.js`).
- **Kvarterets hus:** på många lediga tomter står hus där det bor folk som inte är med i spelet, mest i villaområdet och minst i utkanten. Resten av de lediga tomterna har en TILL SALU-skylt (`bostad.js`).
- **Kameran** kan panorera över hela världen och stannar vid kanten.
- **Norra gatan** går längs framsidan av polisen, Salong Saxen, Restaurang Gaffeln, Macken och Granvägen 4, med trottoarer, trafikljus och lyktor. Sjön ligger lite längre norrut, bortom gatan.
- **Väg in till varje byggnad:** gång av plattor från trottoaren till dörren, uppfart till garaget, och företagen har bred entré och parkering. Husen på södra raden (framsidan bort från kameran) har en ytterdörr mot gatan och glasdörr mot trädgården. Familjen och grannarna går fram till dörren i stället för mitt på tomten.
- **Grannhus** i full storlek, byggda efter grannarnas personligheter
- **Platser (15, inklusive Heliga Kors kyrka):** Klubben Nova, Kafé Kanel, Gymmet Puls, Biblioteket, Torget, Stadsparken, skolan, polisstationen, sjukhuset, taxistationen, tre butikslokaler och budgethuset Granvägen 4 (`city.js`, `lokaler.js`, `services.js`, `granvagen.js`)
- **Butiksgatan:** tre butikslokaler (5,4 rutor breda, skylten till vänster om dörren). Butiker öppnar och stänger. Det finns 9 sorter: glassbar, blomsterhandel, bokhandel, pizzeria, second hand, leksaksaffär, spelbutik, bageri och frisör (`stad.js`).
- Staden förändras med byggen, renoveringar, flyttbilar och nyhetstidningen **Lokalbladet**
- Pilar över byggnaderna, och dubbeltryck på en plats för att gå dit
- Familjen syns ute i stan
- **Inne i byggnaderna (`inne.js`):** den som är på en plats syns i den öppna byggnaden. Hen går in genom dörren och går till rätt möbel för det hen gör, till exempel dansgolvet och baren på klubben, kafébordet, gungan i parken eller köksstolen hos grannen. Folket på platsen står och sitter runt omkring och byter plats då och då (ungefär var 30:e spelminut) – de går dit längs vägsökningen. Den man umgås med står kvar.
  - Platsens meny är en panel bredvid byggnaden (längst ner på mobilen), och kameran åker dit. 🎬 visar den gamla scenen i ett eget fönster.
  - **Tryck på möblerna** i byggnaden där familjen är: dansgolvet ger "Dansa", en barstol ger "Ta en drink", "Barmat" och "Sitta och vila", och så vidare. "🚶 Gå hit" fungerar på allt. Figuren går till just den möbeln.
  - **Vägsökning:** figurerna går runt möbler och väggar och använder dörrarna, i alla byggnader och i parken och på torget.
  - **I 3D:** samma sak syns i förstapersonsvyn (se avsnitt 15).
  - **Sitthöjd per möbel:** höga möbler som barstolen har en egen sitthöjd, så figuren sitter uppe på sitsen (både hemma och i stan).
  - **Kameran följer** figuren tills man själv drar i kartan.
- **Nya företag norr om stan (`nyaforetag.js`):**
  - **Restaurang Gaffeln** (öppen 11–23): middag på kvällen, lunch, efterrätt och vinbar (för vuxna)
  - **Salong Saxen** (öppen 9–18): klippning, hårfärg (byter hårfärg), naglar och läsa tidningar
  - **Macken** (öppen dygnet runt): tanka, korv, kaffe, godis och varuautomat. Bensinpumparna och taket står ute på gården.
  - Alla tre lyser på natten och syns inne i 2D och 3D
- **Heliga Kors kyrka och kyrkogården (`kyrka.js`):** platsen `kyrka` nordost om Granvägen 4 vid Norra gatans östra ände (tomt x 99–131, y -51 till -30), öppet 7–21, i stil med kyrkan i Ronneby. Layout i `BLD_LAYOUTS`: vitkalkat långhus med brant rött tegeltak, vitt torn med urtavla och åttkantig kopparspira med guldkors, kyrkogård med vitkalkad stenmur med tegelkrön, grindstolpar, lindar, granar, grusgångar, gatlyktor, bänk, skylt och minneslund. Inne: altartavla, altare, predikstol, dopfunt, 8 kyrkbänkar, orgel och ljusbärare. Kyrkan lyser på kvällen, och pilen och 3D-vyn fungerar.
  - **Gravar:** alla som dör begravs här, både familjen (`passAway`) och stadens invånare. 83 gravplatser, och de som inte får plats vilar i minneslunden. Gamla gravstenar på tomten och i förrådet flyttas hit vid laddning (husdjurens gravar blir kvar hemma). Nytt fält `G.kyrka` med standardvärden i `fixState`, sparformatet är oförändrat.
  - **Aktiviteter (10):** gå på gudstjänst (söndag och högtider 10–13), sitta i stillhet, tända ett ljus (10 kr, ljus på graven), besöka graven (40 kr, blommor, sorgen lättar, ett minne), sjunga i kyrkokören (onsdag 18–20, musik), lyssna på orgeln (12–13), julbön (julafton 14–17), julotta (juldagen 7–9), påskmässa (påskdagen) och gå på ceremonin (begravning eller vigsel). 7 nya stämningar.
  - **Ceremonier:** när en NPC familjen kände dör hålls begravning i kyrkan i övermorgon kl 11 (notis). När NPC-vänner gifter sig blir familjen bjuden till vigsel nästa dag kl 14.
  - **Klockor:** kl 12 och söndag kl 10, före ceremonier, julafton 14.30, juldagen 6.30, nyårsnatten, påskdagen 9.30 och när familjen gifter sig eller begraver någon.
  - **Folkliv:** folk samlas utanför porten före och efter gudstjänsten, några besöker gravar på dagen, och fotgängare är "På väg till kyrkan" på söndagsmorgonen.
- **Budgethuset Granvägen 4 (`granvagen.js`):** ett grått trevåningshus från 60-talet öster om Macken, med 12 små billiga lägenheter. Det byggs i omgångar.
  - Platt tak, grå puts, små fönster och mellanbjälklag mellan våningarna. Två portar, **4A** och **4B**, med husnummer, betongtak och en lampa ovanför varje port
  - Slitet: regnränder under fönstren, klotter på fasaden, en sliten brun port, trasig lampa över 4B och en trasig vägglampa på gaveln
  - Fem små balkonger med plåträcke på våning 2 och 3, med en plaststol eller ett torkställ med tvätt
  - Gården: gräsmatta, bänk, gångar av plattor till portarna, cykelställ med tre gamla cyklar, miljöhus med soptunnor och kartonger, buskar, träd, två gatlyktor och skylten "Granvägen 4"
  - På kvällen lyser fönstren i de lägenheter där någon är hemma (12 lägenheter med id som A2v = 4A, våning 2, vänster), och trapphusen lyser alltid
  - Syns likadant i 3D.
  - **Trapphusen (steg 2):** två trapphus med en betongtrappa i två halvtrappor och vilplan mellan varje våning, och ett räcke runt trappan högst upp. På varje våning finns två lägenhetsdörrar (vänster och höger) med namnskylt, nummer (1001, 1002, 1101 … 1202) och titthål, och "Ledig" på tomma lägenheter. I 2D syns numret på dörrmattan. Bottenvåningen har postboxar och en anslagstavla, och varje trapphus har taklampa och fönster på våning 2 och 3.
  - **Våningsväljare:** när någon i familjen är på Granvägen 4 visas Botten, Våning 2 och Våning 3. Bara våningen man väljer ritas, uppskuren ovanpå de stängda våningarna under. Väljaren följer med när den valda figuren går i trappan.
  - **Gå i trapporna:** familjen och folket på platsen går in genom porten, tar trappan upp och ner (två halvtrappor per våning, i 2D och 3D) och går in i lägenheterna. Grannar möts i trapphuset när de går mellan våningarna.
  - **Lägenheterna (steg 3):** alla 12 är en etta på ca 28 m² (5 × 8 rutor) med samma planlösning, spegelvänd för högerlägenheterna:
    - liten hall med klädkrokar och dörren ut till trapphuset
    - kök längs väggen med köksbänk, diskbänk, spis, kylskåp, två överskåp och ett litet bord med två stolar, med fönster mot gården
    - rum mot gatan med säng 90 cm, liten tv på bänk, tvåsitssoffa, golvlampa, garderob och två fönster
    - toa med toalett, handfat med spegel, en liten dusch och ett litet fönster
    - **Inga lägenheter ser likadana ut (steg 4):** varje lägenhet har egen tapet i köket och rummet, eget golv i köket och rummet, köksluckor (vita, gulnade, trälook eller ljusgröna), kakel bakom bänken, en toa med vitt, beige, ljusblått eller rosa 70-talskakel, ett eget duschdraperi, gardiner i köket och ibland en persienn på toan. Möblerna har olika färger.
    - Slitage, 1–3 per lägenhet: fläck på tapeten, sprucken kakelplatta, sliten tröskel, lampa utan kupa, gamla bruna gardiner, en kvarlämnad hylla, en tavelkrok eller en fuktfläck i toan.
    - Grannarnas lägenheter är inredda efter vem som bor där: pensionärerna (Lindqvist, Sandberg) har virkad duk, gungstol, blommig tapet och tavlor; studenterna (Karlsson, Lund) har saccosäck, dator och pizzakartonger på golvet; Öberg har klösträd och växter; Nyström har skivspelare, växter och tavlor; Persson har gitarr; Ek har yogamatta och hantlar; Ali har dator och saccosäck; Hassan har fåtölj och bokhylla. De två lediga lägenheterna har bara grundmöblerna.
    - Syns i 2D på varje våning och i 3D. Layouten ligger på hela rutor, så att samma lägenhet kan flyttas in i hemmet och möbleras om med Inreda och få nya tapeter och golv med Bygga (används när man hyr, steg 5).
  - **Hyra (steg 5, `gvhyra.js`):** billigast i stan. Hyran är 290 kr i veckan för en etta på bottenvåningen, 20 kr mer för varje våning upp och 30 kr mer med balkong (290–350 kr/vecka), och el och vatten ingår. Det går att ändra i `GV_HYRA`. Spelets räkningar kommer varje vecka, så hyran är också per vecka.
    - **Låga krav:** deposition på en veckohyra, och ingen deposition med betalningsanmärkning, efter en avhysning eller i kö. Inga krav på inkomst.
    - **Mäklaren → fliken Hyra:** lediga lägenheter med nummer, 1 rum och kök, planlösning, våning, trapphus, storlek, balkong, hyra och deposition. Knapparna Visa (stor planlösning med tapet, golv, köksluckor, toa och slitage, och Visa i stan) och Ansök. När man har fått lägenheten blir knappen Skriv kontrakt (sälj hemmet eller flytta direkt, ta med eller sälj möblerna).
    - **Flytta in:** lägenheten blir familjens hem med sin planlösning, sina tapeter och golv och grundmöblerna, och familjens efternamn står på dörren. Ett välkomstbrev med kontraktet kommer i Post.
    - **Hyran som räkning:** boendeavgiften blir "Hyra" från Granvägens Fastigheter AB i Banken och Räkningar, och elräkningen försvinner så länge man hyr.
    - **En hyresrätt är inte familjens egen:** den går inte att sälja, renovera eller belåna, och hemmets värde är bara möblerna.
    - **Flytta ut:** köp ett hus och flytta dit. Lägenheten blir ledig, depositionen kommer tillbaka och familjen får känslan "Har ett eget hem igen".
    - **Efter en avhysning:** familjen får automatiskt en ledig lägenhet och ett brev: "Du kan få en lägenhet på Granvägen 4". Är alla upptagna (eller blev man avhyst från Granvägen) står familjen i kö och bor tillfälligt hos en god vän (matpengar 80 kr/vecka) eller på Härbärget Ljusglimten (120 kr/vecka). När en lägenhet blir ledig reserveras den åt familjen och ett brev kommer.
    - **Ansökan (porttelefon steg 2, `hyresratt.js`):** lediga lägenheter söker man med "Ansök" i fliken Hyra. 1–3 andra söker samma lägenhet, och hyresvärden väljer efter 2 dagar. Inkomsten jämfört med hyran, ryktet i stan, en betalningsanmärkning och grannarna (vänner går i god för en, ovänner drar ner) påverkar chansen, som syns innan man skickar. Svaret kommer som brev. Får man lägenheten har man 3 dagar på sig att skriva kontrakt, annars går den till nästa sökande. Står familjen i kö efter en avhysning får den lägenheten direkt, som förut.
    - **Autogiro:** hyran dras automatiskt varje vecka från kontraktet (går att stänga av i Banken). Räcker inte pengarna kommer påminnelse, varning och uppsägning från Granvägens Fastigheter AB.
    - **Hyresvärdens möbler:** grundmöblerna i lägenheten går att flytta men inte sälja, och de räknas inte till hemmets värde. De stannar när familjen flyttar, och familjens egna möbler följer med. Samma sak gäller möblerna på härbärget och hos vännen.
    - **Uppsägning:** "Säga upp lägenheten" i fliken Hyra, med två veckors uppsägningstid och ett brev som bekräftar den. Hyran dras som vanligt, och uppsägningen kan ångras. Tre dagar innan tiden är slut kommer en påminnelse. Flyttar familjen tidigare (eller utan att säga upp) kommer en slutfaktura på hyran för resten av tiden. Har familjen inte flyttat när tiden är slut bor de tillfälligt hos en vän eller på härbärget, står i kö och får tillbaka depositionen.
    - **Grannarna flyttar:** en gång i veckan kan en granne flytta ut eller någon ny flytta in i en ledig lägenhet (när familjen äger huset väljer de själva vem som flyttar in). Namnen på dörrarna följer med.
  - **Köpa hela huset (porttelefon steg 3, `fastighet.js`):** lägenheterna går bara att hyra, men hela huset är till salu ungefär var fjärde vecka i Mäklaren under fliken Fastigheter, för ca 130 000 kr. Priset räknas fram som för riktiga hyreshus: driftnettot för ett spelår (hyrorna minus drift och underhåll) delat med en direktavkastning på 5,5 % (svenska hyreshus ligger på ca 3–5 %, äldre hus på mindre orter lite högre). Fler tomma lägenheter, ovanliga hyror och olagade fel sänker värderingen. Budgivning i tre dagar mot 2–3 fastighetsbolag, och vinner familjen blir lånelöftet ett bolån med huset som säkerhet. Annonsen visar hyrorna, drift och underhåll (ca 55 % av hyrorna: värme, el och vatten, sophämtning, städning, försäkring, fastighetsskatt och underhåll), räntan per vecka, amorteringen (sparande i huset) och direktavkastningen. Köper ett bolag huset blir bolaget hyresvärd, och dess namn står på hyran och i breven.
    - **Appen Mina fastigheter (i mobilen):** alla 12 lägenheter med nummer, trapphus, våning, hyresgäst, hyra och om hyran är betald, skyldig eller ledig. Hyrorna betalas in varje måndag och underhållet (sophämtning, städning, försäkring) dras samtidigt. Vissa hyresgäster betalar ibland sent och betalar skulden senare.
    - **Ändra hyran:** ±10 % i taget (70–160 % av normalhyran). För hög hyra gör hyresgästerna irriterade, de betalar sämre och kan flytta. Låg hyra ger glada hyresgäster men mindre pengar.
    - **Hyra ut:** en ledig lägenhet får 0–3 sökande varje vecka (färre ju högre hyran är), med inkomst och hur säkert de betalar. Ägaren väljer vem som flyttar in.
    - **Säga upp en hyresgäst:** hyresgästen flyttar, relationen blir dålig och de andra grannarna blir sura. Ryktet sprids i Nyheter, och familjens rykte sjunker (mindre om hyresgästen var skyldig två veckors hyra).
    - **Fel i huset:** klottret på fasaden, den trasiga lampan vid porten 4B och vattenläckor i lägenheter med fuktfläck i toataket. Lagas för 1 500, 600 och 4 000 kr och försvinner då från huset i stan. Olagade fel gör hyresgästerna irriterade, och en läcka kostar extra varje vecka. Nytt klotter och nya fel kan dyka upp igen.
    - **Bo i eget hus:** ägaren kan flytta in i en ledig lägenhet utan hyra och deposition. Lägenheterna går fortfarande inte att bygga om, och hyresgästernas möbler är deras egna.
    - **Sälja huset:** läggs ut i Mäklaren, köparna lägger bud och ägaren accepterar. Bolånet betalas med pengarna, hyresgästerna bor kvar, och bor familjen i huset börjar de betala hyra till den nya ägaren.
  - **Grannarna (steg 6, `gvgrannar.js`):** de 10 hyresgästerna har förnamn, efternamn, ålder, personlighet, något typiskt och en grupp: studenter (Elin Karlsson, Amira Lund), pensionärer (Gunnel Lindqvist, Bertil Sandberg), ensamstående (Samir Hassan, Jonas Persson), folk med skulder (Yusuf Ali, Sara Ek) och folk som bara vill bo billigt (Maj Öberg, Leo Nyström). Nya grannar som flyttar in får allt detta automatiskt. Grannarna åldras från inflyttningen, och över 88 år flyttar de till ett äldreboende och en ny granne flyttar in (nyhet i tidningen).
    - **Rutiner:** pensionärerna är hemma det mesta och lägger sig tidigt, de som jobbar är borta på dagen men hemma på helgen, studenterna pluggar på dagen och är ute på fredagskvällen och nattugglorna är vakna sent. Fönstren lyser bara där någon är hemma och vaken, och lediga lägenheter är mörka.
    - **Namnen:** på dörrarna, på postboxarna i trapphuset och på en namntavla vid varje port (våning för våning, familjens namn också när de bor här).
    - **Grannhändelser när familjen bor här:** hög musik (be dem sänka, festa med, klaga hos hyresvärden eller stå ut), låna socker (låna ut, bjuda på kaffe eller säga nej), en granne behöver hjälp (bära kassar, läsa ett inkassobrev, göra en budget, leta efter katten …), möte i trappan, städdag på lördagar och rykten vid postboxarna, även om familjen själv.
    - **Relationer:** varje val påverkar hur grannen ser på familjen (ovänner, sval, känner lite, trevlig granne, god vän). Grannarna med relation syns i Mäklaren under Hyra, och i Visa syns grannen på samma våning.
    - **På besök:** i trapphuset möter man en granne som berättar om sig själv, knackar man på öppnar den som är hemma (eller yrvaken i morgonrock), namntavlan går att läsa och anslagstavlan har lappar från grannarna.
  - **Porttelefonen (`porttelefon.js`):** en riktig panel i glasstil med högtalargaller, en grön display och en namnskylt med knapp för varje lägenhet, en flik per trapphus (4A, 4B). Öppnas från husets meny i stan, i platsfönstret på Granvägen 4 och i Mäklaren under Hyra.
    - Varje skylt visar lägenhetsnummer, våning och vem som bor där. Okända grannar visar bara efternamnet. Den man har träffat visar hela namnet och relationen (vän, bekant eller ovän) med färg på skylten. Familjens egen lägenhet står överst med "Gå hem", och lediga lägenheter visar "(ledig)" med "Visa hyresannons".
    - **Ringa på:** svaret beror på relationen, tiden och grannens humör för dagen. Är grannen ute svarar ingen. Mitt i natten svarar nästan ingen, och den som svarar är sur. Sent på kvällen släpper bara vänner in, ovänner lägger på, och den som ringer två gånger i rad blir irriterad. Okända säger sitt namn, och sen är de bekanta.
    - **Hälsa på:** blir man insläppt går figuren upp i trapphuset och in i grannens lägenhet (syns med våningsväljaren), och grannen står där. I platsfönstret finns då bara saker man gör hos grannen: prata, fika, skämta, hjälpa till med något och tacka för besöket. Grannen följer en till dörren vid läggdags eller när hen ska gå ut.
    - **Lämna lapp:** hälsa, bjuda på fika, tacka eller klaga på ljud. Grannen kan svara med en egen lapp, och en klagolapp till en nattuggla kan bli en arg lapp tillbaka. En lapp per granne och dag.
    - Är figuren inte vid porten går den dit först. Bebisar och barn går inte på besök själva.
  - **Huset som data:** `gvBuilding()` ger huset (adress, typ, ägare och lägenheter) och `gvUnit()` varje lägenhet (nummer, våning, 28 m², 1 rum, hyresgäst, hyra och om den är ledig). Byggs ur samma sparade data som förut, så gamla sparfiler fungerar.
  - **En hyresrätt går inte att bygga om:** i Bygga finns bara Golv (bara där det redan är golv) och Måla. Väggar, dörrar, fönster, nya våningar, trappor och hissar är låsta. Möbler och dekor väljer man fritt under Köpa. En lägenhet kan bara hyras, aldrig köpas.
  - **Saker att göra:** kolla posten, läsa anslagstavlan (tvättstugan, städdagen, grillkväll, en borttappad katt …), gå upp i trapphuset, knacka på hos en granne, småprata i trapphuset (ofta träffar man någon ny) och titta in i en ledig lägenhet. Tryck på en dörr, postboxarna eller anslagstavlan för att välja.
- **Bygga i stan (`stadsbygge.js`):** på en tomt ni äger väljer ni "Bygg ett hus här…": ett färdigt hus, ett sparat hus eller en sparad mall. Ett uthus kan stå bredvid huset.
  - Huset vänds automatiskt mot gatan
  - Det egna bygget blir en plats i stan med TV, laga mat, toa, vila, bjuda hem vänner och strosa runt. Det är privat: inga främlingar går in.
  - "Riv bygget" i platsens meny ger tillbaka 40 % av priset
- **Rykte i stan och stadens historia** (`spar.js`)

### Världens regler och krockkontroll (`varld.js`)
- **Zoner per ruta:** väg, övergångsställe, trottoar, tomt, park, parkering, byggnad, gång, uppfart, terrass och vatten (`zoneAt(x, y)`)
- **Placeringsregler:** träd bara på tomt eller i park, minst en ruta från väggar och vägar. Lyktstolpar, skyltar och annat på trottoaren bara vid ytterkanten. Inga lyktor på parkeringar eller terrasser. Inget utom fordon på körbanan. Två saker står aldrig på samma plats.
- **Automatisk flytt:** det som står fel flyttas när världen byggs till närmaste lediga plats som följer reglerna, eller tas bort om ingen plats finns. Gatuträden står nu på tomterna längs trottoaren i stället för på den.
- **Krockkontroll:** körs när världen skapas och loggar varje krock som finns kvar i konsolen (t.ex. "Träd på trottoar vid 12,4"). Tjänsternas parkerade fordon kontrolleras också (inte inne i hus, bara på parkering, uppfart eller väg).
- **Trafikljusen** står i trottoarhörnets yttre hörn, och de som väntar på grön gubbe ställer sig på var sin plats bredvid och bakom varandra
- **Busshållplatser:** de som väntar står i en rad framför skärmtaket, och inga lyktstolpar står i taket
- **Gatans detaljer** (layouten `gatudetaljer`): papperskorgar vid korsningarna, brandposter och elskåp längs trottoarernas ytterkant, cykelställ vid biblioteket, gymmet, torget, parken och skolan, buskar i tomternas främre hörn, rabatter på var sida om gången till husen och brevlådor vid tomma hus. Macken har luftpump, papperskorg och biltvätt.
- **Vägslut:** de lodräta gatorna slutar i T-korsningar vid Norra gatan och Södra gatan, och de vågräta vid ringvägarna. Bilarna svänger där. Norr om Norra gatan växer skog bakom företagen. Polisen har en infart från Norra gatan till parkeringen.
- **Områdesskyltar** (skylt på stolpe) vid infarterna till Centrum, Villaområdet och Utkanten
- **Kontroll av väg in:** krockkontrollen letar också efter byggnader där ingen gång leder från trottoaren till en dörr ("Ingen väg in till …")

### Gemensamt byggnadssystem (`byggnader.js`)
- Alla hus och företag beskrivs som data (rum, väggar, dörrar, möbler och skylt) och ritas av samma motor i 2D och 3D
- **Tak eller inredning i 2D:** grannhus och företag visas stängda med tak, fönster och dörrar. När någon i familjen går dit (besök, jobb, skola, sjukhus) öppnas just den byggnaden och inredningen syns. Saker utanför byggnaden, som basketkorgen, syns alltid. Familjens eget hus är alltid uppskuret.
- **Ny byggnad = en ny layout i `BLD_LAYOUTS`.** Väggar, fönster, tak och möbler kommer automatiskt.
- Ombyggt: alla grannhus och deras garage, klubben, kaféet, gymmet, biblioteket, skolan (2 våningar), polisen, sjukhuset, taxistationen med verkstad och butikerna
- **Garage:** varje grannhus har ett eget garage med garageport (i 2D och 3D), fönster, betonggolv, arbetsbänk, förrådshylla, däck och en cykel eller frysbox. Familjer som gillar basket har en basketkorg på uppfarten. Porten vetter alltid mot uppfarten och planlösningen speglas automatiskt.
- Dörrtyper: vanlig dörr, glasdörr och garageport (`port: 1`)
- **Hus som inte är rektanglar:** en layout kan ha `cuts: [[u0, v0, u1, v1]]`, som skär bort hörn så att huset blir L-format eller liknande. Väggar, fönster, golv, grund och tak (ett tak per del) följer formen i 2D och 3D. Dörrar och fönster kan sättas på en inre vägg med `c`.
- **Utomhus i byggsystemet (`utomhus.js`):** en layout kan ha `yard` (föremål ute som alltid syns, till exempel träd, bänkar och skyltar), `ground` (markytor: grus, sand, plattor, trall, asfalt, parkering, gräsmatta) och `walls: false` (ett område utan hus).
  - Stadsparken och Torget är nu områden i byggsystemet, byggda av vanliga föremål ur katalogen, och syns likadant i 2D och 3D
  - Gatuträd, gatlyktor och skogen runt stan är området `natur`, med samma träd och lyktor som i Natur-menyn
  - Träd och lyktor ritas snabbt som en enda bild ute i stan och blir riktiga 3D-träd och 3D-lyktor
- **Familjens hus i samma system (`hemhus.js`):** familjens hus kan göras om till en layout (`bldFromLot`) och en layout kan byggas som familjens hus (`lotFromBld`). Väggar, dörrar, fönster, golv, väggfärger och möbler följer med, och huset blir exakt likadant tillbaka.
  - Explicita fönster i en layout: `wins: [{ side, at, hw, fl }]`, där `fl` väljer vilka våningar fönstret finns på
  - Fler fält i en layout: `dcol` (dörrfärg) och `winAt(side, u, fl)` (färg på varje fönster, till exempel tänt där någon är hemma). Föremål i `yard` med `fac: 1` sitter på fasaden (balkonger, lampor, klotter) och döljs när byggnaden är öppen
  - **Våningar i stadens byggnader:** `objsN: [[…], [...], [...]]` = möbler per våning, `flNames` = namnen i våningsväljaren och `voids` = hål i bjälklaget för trapporna (3D). Ett föremål med `climb` (punkter längs trappan) går upp en våning. Figurerna hittar rätt trappa genom att se vilka delar av varje våning som hänger ihop. En aktivitet kan välja egen plats med `inneAt` (`inne.js`).
  - **Mall för budgethus:** `bldBudget(plats, { nr, street, ents, apts, ... })` bygger ett trevåningshus med två trapphus och fyra lägenheter per våning. Granvägen 4 använder mallen
  - **Fler budgethus (steg 7):** `budgetHouse({ id, street, nr, ents, bal, names })` gör lägenheterna (varje lägenhet är en egen enhet med id, hus, hyresgäst, egna möbler och en fast seed ur husets och lägenhetens id), och `budgetLayout(hus)` gör layouten till `bldBudget`. Ett nytt budgethus i stan är en plats i `PLACES` och en rad i `BLD_LAYOUTS`. Hyran och grannarna (`gvhyra.js`, `gvgrannar.js`) gäller än så länge bara Granvägen 4.
  - **Variationen är datadriven:** listor med tapeter, golv, köksluckor, toa, kakel, draperier, gardiner och slitage. Varje lägenhet väljer sin kombination med sin seed, så samma lägenhet ser likadan ut varje gång spelet laddas. Två lägenheter på samma våning får aldrig exakt samma kombination: krockar det, tas nästa variant av seeden.
  - **Bara våningen man tittar på ritas:** i 2D bara den valda våningen, och i 3D bara möblerna på våningen man står på när man är inne i huset (utifrån syns alla våningar genom fönstren).
  - **Lägenhetsmall:** `bldEtta()` är ettan som layout (rum, mellanväggar, dörr, fönster och möbler på hela rutor) och `bldMirrorU(layout)` spegelvänder en layout i sidled. `bldBudget` tar planlösningen per lägenhet från `plan` (Granvägen: `gvAptDef`), och samma layout går att flytta in i hemmet med `lotFromBld`. I 3D kan `box` hoppa över sidor (färgen `null`).
  - **Rum per våning:** ett rum med `fl` finns bara på den våningen (`bldRoom(B, u, v, fl)`, `bldRoomsOn`), så varje lägenhet kan ha egna tapeter och golv. `pat` ger tapetmönster (`wallPattern` i `render.js`), `bare` tar bort taklampans kupa i 3D. Variationen per lägenhet räknas fram i `gvLook`/`gvAptDef` (`granvagen.js`).
  - **Radhuset** är det första huset att flytta till som är skrivet som en layout (med möbler)
  - **Villa Solgläntan:** stor villa på 16×9 med tre sovrum, ett plan (familjens tomt har inget övre plan ännu)
  - **Vinkelhuset:** L-format hus med bakdörr i vinkeln
  - **Villa Höjden:** villa i två våningar med hiss. Nere finns kök, vardagsrum och toalett, och uppe tre sovrum och badrum runt en hall.
  - **Torpet:** litet rött torp på 8×6 med kakelugn, gungstol, ett sovrum och litet badrum. Billigast att bygga
  - **Stadsradhuset:** smalt radhus på 8×8 i två våningar med hiss och brant tak. Nere kök, vardagsrum och toalett, uppe två sovrum och badrum
  - **Funkisvillan:** vit villa på 12×9 med platt tak. Öppet kök med köksö och barstolar, matplats, vardagsrum, två sovrum och badrum med tvättmaskin
  - **Bungalowen:** låg villa på 12×8 med valmat tak, köksö, öppen spis, sovrum och badrum med badkar
  - **Herrgården:** gul herrgård på 16×10 med salong (piano och kakelugn), kök, matsal, två sovrum och badrum med badkar
  - Nio färdiga hus att flytta till eller bygga på en tom tomt (`HEM_LAYOUTS` i `hemhus.js`). Vilka som passar beror på tomtens storlek
  - Layouter kan ha övervåningar: `up: [{ rooms, parts, wins, objs, cuts }]`. Byggs en sådan i stan blir den en byggnad med flera våningar.
  - Ett L-format hus kan sparas och byggas tillbaka med formen kvar
  - **Bygga och inreda på egna tomter** (`egnatomt.js`): på ett hus, en trädgård eller en tom tomt som familjen äger i stan finns **🛠️ Bygg och inred här…**. Tomten läggs ut i byggläget med vanliga Köpa och Bygga (möbler, väggar, golv, våningar). **✔️ Klar** sparar tillbaka den som hus eller trädgård, och **✖ Avbryt** återställer allt, även pengarna. Tiden står still och familjen syns inte medan man bygger. Sparar spelet mitt i bygget sparas läget från före bygget
  - **Planritning i byggrutan:** varje hus och mall visar en liten planritning (rum, väggar, dörrar och möbler) med mått och antal våningar
  - **🏠 Spara hela huset** (i ⋯-menyn bredvid Köpa/Bygga) sparar ditt hus. Det finns sedan att flytta till under 🚚 Flytta, i alla dina spel. "📋 Kod" kopierar huset som en layout till `BLD_LAYOUTS`, så att det kan bli ett grannhus eller ett företag.

## 6b. Tomter och bostadsmarknad (`bostad.js`)
- **Tomter (45):** 8 tomter i stadens västra och östra kant och vid en sjö i nordväst, med sandstrand, brygga, eka och vass, och 24 tomter i den större världen: resten av västra och östra kvarteren, djupa villatomter norr om Södra gatan och en rad söder om den. Vissa tomter har grannarnas hus, andra kvarterets hus, och resten är till salu. Tomtnumren från förut är desamma, så gamla sparfiler fungerar.
- **Lägen (5):** Nära vatten (dyrast), Centralt, Lugnt villaområde, Mitt i kvarteret och I utkanten (billigast). Läget påverkar priset.
- **Ägare:** varje tomt och hus ägs av en grannfamilj, av någon i stan (skylt PRIVAT eller kvarterets hus), av kommunen (skylt TILL SALU) eller av er (skylt ER TOMT).
- **Till salu:** kommunen och privata ägare lägger ut tomter, och grannfamiljer säljer sina hus, slumpvis över tid. När en granne flyttar blir huset tomt och läggs ut till salu. Tryck på en ledig tomt i stan och fråga om den är till salu.
- **Skick:** husen slits lite varje dag och grannarna renoverar ibland. Skicket (0–100) påverkar priset.
- **Mäklaren (app i mobilen):** flikarna Till salu, Mina bud, Mina bostäder, Hyra (lediga lägenheter på Granvägen 4) och Fastigheter (hela hyreshuset Granvägen 4 när det är till salu, eller ert eget hus). Varje annons har bild, läge, tomtyta, boyta, skick, värdering, utgångspris, säljare och tid kvar.
  - **Hyra ut egna hus** (`uthyrning.js`): i Mina bostäder har varje eget hus i stan knappen **🔑 Hyr ut**, med låg, normal eller hög hyra (ca 6 % av värderingen i månaden). En familj flyttar in efter 1–8 dagar och betalar den 1:a varje månad. Hyresgästerna sliter på huset, trivs efter skicket, tackar för renoveringar, betalar ibland sent när de är missnöjda och flyttar till slut. Man kan säga upp dem. Ett uthyrt hus går inte att flytta till, gå till, bygga om eller riva. Hyresgästerna syns: det lyser i fönstren när de är hemma (släckt efter halv tolv och när de är på jobbet), och på eftermiddagar och helger står de vid dörren eller promenerar framför huset. Egna hus som står tomma är släckta. **🚪 Knacka på** (i husets meny när de är hemma): hör hur de trivs, bjud på fika (60 kr, en gång i veckan, de blir nöjdare), påminn om obetald hyra (de betalar kanske men blir sura) och fixa deras önskemål (grill, gunga, sandlåda, parasoll, bänk eller blommor, som ställs ut framför huset). Ett önskemål som inte uppfylls på en månad gör dem missnöjda
- **Budgivning:** 0–4 andra köpare lägger bud under dagen, med ett tak som de inte går över. Ett bud i slutet förlänger budgivningen med tre timmar. Man får en notis när någon bjuder över, och man måste ha råd med sitt bud. Pengarna dras först när man vinner. Har man inte råd när budgivningen avslutas går bostaden till nästa budgivare.
- **Egen tom tomt:** bygga ett färdigt eller sparat hus, flytta dit och bygga själv i Bygga-läget, eller bygga ett uthus vid kanten: garage, förråd, växthus eller gäststuga.
- **Egna hus:** flytta dit (möblerna följer med eller blir kvar), renovera och sälja. Familjens hem står alltid på samma ställe i stan. När man flyttar byter husen plats, och det gamla huset står kvar som ert på den andra tomten.
- **Sälja:** lägg ut hemmet, ett hus eller en tomt med lågt pris, värderingen eller högt pris. Spekulanterna lägger bud och man väljer själv när man vill acceptera. Hemmet kan bara säljas om man äger ett annat hus att flytta till.
- **Renovering:** gör huset som nytt och höjer värdet mer än den kostar.

## 7. Trafik och fordon
- **Trafikmotor** med egen fart per fordon, avstånd, köer, trafikljus, vänstersvängar och fotgängare vid övergångsställen (`trafik.js`)
- **Slutet gatunät:** bilarna svänger där gatan tar slut, nya fordon dyker upp där det inte syns (oftast strax utanför skärmen), och de som är klara åker iväg när ingen ser dem. Trafikljus i korsningarna i centrum, väjningsplikt i villaområdet, längs ringvägarna och på hemgatan. Bussen kör en slinga runt stan och stannar vid hållplatserna längs gatan vid skolan.
- Bilar ritade från lågpolymodeller som förrenderade sprites (`carsprites.js`, `tools/carsprites.js`)
- **Fordon:** glassbil, brandkår som släcker bränder (man kan också släcka själv), familjens egen bil, matbilar vid torget, taxi, bärgning, bussar, polisbil och ambulans (`fordon.js`)
- **Glassbilen Frostis:** ljusblå glassbil (egen 3D-modell) i både 2D och 3D. Den kommer till hemgatan soliga dagar och säljer glass med varningsblinkers på. På sommaren kör den bussens slinga runt stan onsdag och lördag kväll (17–20, inte i regn) och stannar och säljer längs gatorna, bland annat vid Parken. Den spelar en egen speldosemelodi när den syns.
- **Stadsbussen:** röd elbuss från Länstrafiken (egen 3D-modell, `tools/buss.js`) i både 2D och 3D. Destinationsskylten ovanför framrutan visar "3 Centrum" och skylten bak visar linje 3. Strålkastare, varselljus, bakljus, bromsljus och blinkers tänds som på de andra fordonen.
- **Polisbilen:** en egen 3D-modell av en svensk polisbil (vit kombi med gul-blå rutor, "POLIS" och blåljusramp på taket). I 2D är den förrenderad i fyra riktningar (`tools/models/polisbil.glb`) och i 3D är den en grövre version med riktiga dekaler och regskylt (`tools/models/polisbil_3d.glb`). Strålkastare, varselljus och bakljus lyser alltid. Under utryckning blinkar blåljusen (ljusrampen, grillen och bakrutan) växelvis vänster och höger med dubbelblixtar, de vita blixtljusen i ljusrampen blixtrar emellanåt, och på natten lyser gatan blått i takt med blåljusen. Utan utryckning är blåljusen släckta.
- **Flyttbilen:** en egen 3D-modell av en lastbil med röd hytt och vitt skåp ("NORDVIK" på fronten), skalad till 7,2 m så att den passar bredvid husen. Den står parkerad på gatan när någon flyttar in eller ut, med rampen nere bak där bärarna går med lådorna. I 2D är den förrenderad i fyra riktningar och i 3D är den den riktiga modellen (`tools/models/lastbil.glb`). Lamporna följer modellen: när den står parkerad lyser positionsljus, bakljus och de gula markeringsljusen på sidorna, och varningsblinkersen blinkar fram, bak och på sidorna. Halvljus, helljus, dimljus, bromsljus och backljus är släckta.
- **Postbilen:** en egen 3D-modell (blå skåpbil med "Post" på sidorna) som kör i trafiken på vardagar och stannar vid husen. I 2D är den förrenderad i fyra riktningar och i 3D är den den riktiga modellen (`tools/models/postbil.glb`, `tools/modell3d.js`, `modeller3d.js`). Lamporna följer modellen: halvljus, varselljus, bakljus och gula takljus lyser alltid, bromsljusen (även det höga mitt bak) när den bromsar eller står, blinkers när den svänger och varningsblinkers när den står och lämnar post. Backljuset är släckt. På natten lyser skenet från lamporna.
- Cyklister som sitter på sadeln och trampar runt, på cyklar med hjul i rätt perspektiv, ram, styre och sadel. Varannan har hjälm. Barn cyklar på mindre cyklar (`folkliv.js`)

## 8. Folkliv och grannar
- **Eget företag** (`foretag.js`): familjen kan öppna en butik i en ledig lokal på Butiksgatan (telefonen: Jobb → Eget företag).
  - Välj bland branscherna som inte redan finns på gatan. Startkostnad 25 000 kr. Rutan visar kunder och pris per kund och om det är hög- eller lågsäsong.
  - Varje dag går butikens resultat (intäkt minus kostnad, hyra och moms på 8 % av en vanlig dags omsättning) till eller från familjens pengar, med ett veckobrev på söndagar. En bokhandel ger ca 100 kr om dagen och en glassbar mycket på sommaren men förlust på vintern.
  - Familjens rykte ger upp till 20 % fler kunder. Marknadsföring kostar 2 000 kr och ger 25 % fler kunder i 7 dagar. 🧾 Stå i kassan (2 timmar i butiken) ger fler kunder och tränar charm.
  - Sälja (40 % av startkostnaden plus tre veckors vinst) eller lägga ned (två dagars slutrea). Stadsmotorn stänger aldrig familjens butik, men med minus i kassan i 14 dagar och slut på pengar blir det konkurs.
  - Öppning, försäljning och konkurs syns i nyheterna och i stadskrönikan.
  - Grannar handlar oftare där de känner ägaren eller den anställda (vänskap 30+ ger lite, 60+ mer). Det gäller familjens butik och grannarnas egna butiker.
  - **Anställd granne** (`anstalld.js`): familjen kan anställa en granne utan jobb eller en pensionär (5 sökande med ålder och personlighet). Den anställda står i butiken under öppettiderna utom söndagar och lockar 20–40 % fler kunder (mer ju mer social hen är). Lönen är 30 % av en vanlig dags omsättning (minst 200 kr), så personal lönar sig lagom i alla branscher. Grannen blir gladare, får bättre ekonomi och tycker bättre om familjen. Säger man upp hen blir hen ledsen och tycker sämre om er. Hen slutar om hen får annat jobb, flyttar eller om butiken säljs eller stängs.
    - Ibland är den anställda sjuk (oftare vid dåligt humör). Då stannar hen hemma och butiken får inga extra kunder, men lönen betalas ändå.
    - Efter en månad kan hen be om löneförhöjning (+15 %), oftare om butiken går bra eller hen är ambitiös. Familjen svarar i rutan Eget företag inom 5 dagar. Ja gör hen glad. Nej eller inget svar gör hen besviken, och 30–60 % säger upp sig.
- **Spelaren och stadsdelarnas skick** (`stadsskick.js`): familjen kan göra stan finare när den är ute (4 handlingar). Skicket stiger direkt, ett gott skick höjer trivseln (högst ±4), och insatsen ger rykte och syns i stadskrönikan.
  - 🧤 Plocka skräp i kvarteret (45 min, +3 skick, en gång per dag och stadsdel, när skicket är under 80).
  - 🧽 Tvätta bort klotter (60 min, 80 kr, +5, när skicket är under 60).
  - 🌷 Skänka blomlådor (1 500 kr, +8, en gång i veckan per stadsdel, med en nyhet).
  - 🧹 Ordna städdag med grannarna (lördagar på torget, var 14:e dag): 2–5 grannar hjälper till, Centrum +8 och övriga +4, och man blir bättre vän med dem.
  - Stadsdelarnas skick visas överst i Stadskrönikan.
- **Stadskrönikan – den levande staden, steg 4** (`kronika.js`): stadens historia månad för månad.
  - Stora händelser samlas i `G.stad.kr`: stadsmotorns beslut, grannarnas uppfyllda mål, bröllop, dödsfall och flyttar.
  - Den 1:a varje månad skrivs ett kapitel om månaden som gått. Texten byggs av stadens puls: årstiden, befolkningen, månadens samlingsplats, vem som gick bäst och sämst, var folk trivdes bättre eller sämre, och stämningen. Högst 36 kapitel sparas.
  - Läses i Stadsarkivet (Nyheter-appen), under den nya fliken 🏙️ Stadskrönikan, med den pågående månadens händelser överst.
- **Stadsmotorn – den levande staden, steg 3** (`stadsmotor.js`): staden förändras efter hur det går, med reglerna i `SM`.
  - Butikerna stänger efter kassan i stället för slumpen. En butik som haft öppet minst 14 dagar stänger om kassan gått mer än 50 kr minus per dag de senaste 10 dagarna och trenden inte vänt. En ägare från stan blir nedstämd.
  - Efter 45 dagar kan en butik också stänga av andra skäl: ägaren går i pension eller har flyttat, butiken flyttar eller kontraktet går ut. Svag kassa gör det vanligare. Det blir 6–9 lediga lokaler per år (fördelat på tre lokaler).
  - En ledig lokal står tom 7–14 dagar, och familjen får en notis om att den kan starta eget företag. Sedan tar en NPC som sparat till företag den, annars en kedja som väljer det som passar årstiden (inte samma som nyss stängde). En butik med ägare från stan lockar 25 % fler kunder.
  - Nya hus byggs bara när folk trivs (snitt minst 58), ekonomin är god (minst 45) och det gått 12 dagar sedan förra bygget, eller när stan har färre än 26 invånare.
  - Varje stadsdel har ett skick som följer trivseln (högst 1,5 per dag). Lågt skick ger skräp och klottrade elskåp längs gatorna, högt ger blomlådor och papperskorgar. Husen målas om oftare där folk trivs. Nyheter när skicket tydligt passerar en gräns.
  - Högst 2 stora förändringar per vecka. Allt stort sparas i `G.stad.kr` (för stadskrönikan, steg 4).
- **Mål för NPC:er – den levande staden, steg 2** (`npcmal.js`): grannarna har konkreta planer som styr vardagen.
  - **9 mål:** öppna eget företag 🏪, hitta kärleken 💘, komma i form 💪, skriva en bok 📖, lära känna fler 🤝, ställa ut konst 🎨, engagera sig i kyrkan ⛪, bli befordrad 📈 och spara till en resa ✈️.
  - Målet väljs efter livsdrömmen, personligheten och läget, med högst ett mål åt gången och en vila efteråt.
  - **Styr vardagen:** vissa handlingar väljs oftare och andra mer sällan. Den som sparar till företag jobbar över och går mer sällan på klubben, och den som vill komma i form går till gymmet och parken.
  - **Går framåt** av det personen gör timme för timme, och lyckas eller misslyckas inom en viss tid. Den som letar kärlek går på dejter med singlar som passar.
  - **Eget företag:** den som sparat ihop tar nästa lediga butikslokal och blir ägare. Högst två sparar samtidigt, och den som väntat över 40 dagar ger upp.
  - **Syns** i Kvarteret-appen (ny flik "Mål och drömmar") och i NPC-listan. De stora målen hamnar också i nyheterna.
  - **Samtal (3 nya val):** "Fråga om framtidsplaner", "Uppmuntra planen" och "Låna ut 5 000 kr till företaget". Lånet betalas tillbaka med ränta (6 000 kr) när butiken kommit igång, eller till hälften om den redan stängt.
- **Stadens puls – den levande staden, steg 1** (`stadspuls.js`): mäter varje speldag hur det går för staden. Inget i spelet ändras av mätningen ännu.
  - **Per plats:** besök (NPC:ernas vardag, familjens besök och ett grundflöde från stadens övriga invånare), intäkt och dagskostnad, kassa och trend de senaste 7 dagarna jämfört med veckan innan. Butikerna har pris och grundflöde efter butikstyp.
  - **Grundflödet** styrs av veckodag (klubben lever på helgen, salongen har stängt på söndagar), årstid (glass och torg på sommaren, gym på våren), väder och trivseln i stadsdelen. Utan NPC-besök går en plats ungefär jämnt ut.
  - **Per stadsdel:** trivsel efter de boendes humör och sociala liv, minus andelen ovänskaper.
  - **Befolkning:** antal invånare, arbetslösa och hushållens ekonomi per dag.
  - NPC:erna går nu också till restaurangen, salongen, macken, butikerna och kyrkan (6 nya handlingar).
  - Testskript: `node tools/test/stad.js [dagar]` kör speldagar utan grafik och skriver ut pulsen.
- **NPC-liv – grannarna lever egna liv** (`npcliv.js`):
  - **Personlighet:** varje granne har fem drag 0–100 (🗣️ social, 🤝 ärlig, 🚀 ambitiös, 🌋 temperament, 🔍 nyfiken), som bygger på egenskaperna plus slump.
  - **Behov:** ekonomi, socialt och humör.
  - **Vardag:** varje speltimme väljer grannen en av 18 handlingar utifrån behov, drag och slump. Handlingarna är sova, jobba, skola, vila hemma, umgås med en vän, kafé, park, klubb, gym, bibliotek, torget och söka jobb. Arbetslösa kan få jobb.
  - **I stan:** grannarna syns på den plats de faktiskt är på. De som jobbar, är i skolan eller sover är inte ute.
  - **Relationer mellan alla**, även granne–granne: "gillar" (-100 till 100) och "känner" (0–100). De växer när man träffas på samma ställe, på jobbet, hemma eller när man umgås.
  - **Personkemi:** lika personligheter dras till varandra och olika skaver. Heta temperament grälar oftare, och ovänner undviker varandra.
  - **Trösklar ger händelser:** vänner, bästa vänner, ovänner, fiender, förälskade, glidit isär och slutat vara osams. Familj i samma hushåll räknas inte som vänner eller förälskade.
  - **Glider mot noll:** värdena minskar långsamt om man inte träffats på två dagar.
  - **Ny flik "👀 Vardagen" i Grannskapet:** visar vad varje granne gör just nu, drag, behov, vänner och ovänner samt de senaste händelserna. Relationskortet visar personlighet, hur väl man känner varandra och kemin.
  - **Minnen** (`npcminne.js`): varje granne sparar upp till 12 minnen om andra, till exempel "Ella lånade pengar och betalade aldrig".
    - **15 sorters minnen:** första mötet, gräl, vänner, bästa vänner, förälskelse, ovänner, fiender, blev sams, tröst, lån, betalade tillbaka, betalade aldrig, lögner, och det familjen gjort mot grannen (snällt eller elakt).
    - **Styrka som bleknar:** svaga minnen försvinner på någon vecka. Starka sitter i ungefär en månad.
    - **Påverkar relationen:** minnena blir en grundinställning som gillar-värdet glider mot i stället för mot noll, och de färgar varje nytt möte.
    - **Lån mellan grannar:** den som är pank lånar av en vän. Ärliga betalar tillbaka, oärliga glömmer gärna bort det.
    - **Tröst och lögner:** vänner tröstar den som mår dåligt, och oärliga ljuger ibland och kan bli avslöjade.
    - **Syns i spelet:** under varje granne i fliken Vardagen, och som "Vad X minns om dig" med grundinställning i relationskortet.
  - **Rykten** (`npcrykte.js`): ett rykte handlar om en person (och ibland en till), är sant eller påhittat och har en saftighet 🌶️.
    - **10 sorters rykten:** gräl, fiendskap, obetalda lån, lögner, förälskelse, tröst, flört fast man är upptagen, familjens elaka och snälla handlingar, samt påhitt (snatteri, fusk på jobbet, pratar skit om grannarna).
    - **Föds ur verkliga händelser:** ryktena kommer från minnen. Påhitt kommer bara från oärliga grannar, och bara om någon de är ovänner med.
    - **Sprids när folk träffas:** helst mellan vänner, oftare av sociala personer, och helst om dem man ogillar.
    - **Förvrängs på vägen:** tre versioner, där oärliga och heta temperament gör historien värre, till exempel "grälade" → "skrek på" → "slogs nästan".
    - **Tro eller tvivel:** den som tror på ryktet ändrar sin syn på personen det handlar om, även om det är någon i familjen. Man tror ogärna illa om sina vänner. Den som känner personen väl kan genomskåda ett påhitt och minns då att talaren sprider lögner.
    - **Svartsjuka:** en partner som hör om flört eller förälskelse blir sårad.
    - **Till familjen:** grannar viskar rykten till familjen under samtal.
    - **Syns i spelet:** ryktena som många tror på hamnar i kvarterets logg. Fliken Vardagen listar ryktena, och relationskortet visar vad en granne hört om dig.
  - **Händelsekedjor** (`npckedja.js`): en händelse ger grannen ett tillstånd, och tillståndet gör följdhändelser möjliga. Varje länk har en logisk koppling till den förra.
    - **6 tillstånd:** 💼 arbetslös, 😞 nedstämd, 😠 svartsjuk, 🎉 firar, 💔 nyss gjort slut, 😤 avundsjuk.
    - **Jobbförlust:** förlorar jobbet → nedstämd → grälar med sambon "om pengarna" → grälar allt oftare → relationen sjunker → gör slut eller skiljer sig → nedstämd. Stöd från en vän kan bryta nedstämdheten, och ett nytt jobb avslutar arbetslösheten. Ryktet om att hen fått sparken kan börja gå.
    - **Svartsjuka:** hör ett rykte om partnern → svartsjuk → konfronterar. Om ryktet var sant blir det gräl och kanske uppbrott. Om det var falskt blir hen arg på den som spred det.
    - **Befordran:** befordrad → bjuder vännerna på middag. En ambitiös kollega som inte gillar hen blir avundsjuk och grälar om befordran.
    - **Lagom takt:** högst ett gräl per dag och person från sådana tillstånd, och nedstämdheten klingar av med tiden.
    - **Syns i spelet:** tillstånden visas som etiketter under varje granne, och fliken Vardagen visar kedjorna steg för steg: "Förlorade jobbet → Blev nedstämd → Grälade med Otto om pengarna → …".
  - **Spelarens rykte och konsekvenser** (`npcrepu.js`):
    - **2 nya samtalshandlingar:** 🤥 Ljuga ihop en historia och 🎁 Ge en present (150 kr). En lögn som går igenom kan avslöjas dagar senare.
    - **Familjens handlingar blir minnen och rykten:** hjälp (grannuppdrag, tröst, läxhjälp), presenter, snällhet, elakhet, lögner, svek (skvaller om en vän bakom hens rygg, som vännen kan få höra) och obetalda skulder.
    - **Rykte per person och per grupp:** varje granne har sin egen bild av varje familjemedlem utifrån sina minnen och de rykten hen tror på. Det finns 7 sorters bilder: 🤝 Hjälpsam, 🎁 Generös, 😊 Snäll, 😠 Elak, 🤥 Lögnare, 🐍 Svikare och 💸 Betalar inte sina skulder. Ryktet visas per familj och per åldersgrupp (ungdomar, vuxna, äldre), så det kan skilja sig.
    - **Familjer håller ihop:** är man elak mot någon minns resten av familjen det. Hjälper man en familj minns alla det.
    - **Konsekvenser:**
      - Samtal går lättare med den som tycker man är hjälpsam och generös. Lögnare och svikare får svårt att låna, flörta och dela hemligheter.
      - Grannar som fått mycket hjälp tackar med bullar, blommor, tackkort eller pengar.
      - Grannar som blivit illa behandlade tackar nej till inbjudningar.
    - **Syns i spelet:** fliken Vardagen har avsnittet "⭐ Vad kvarteret tycker om familjen", relationskortet visar grannens bild av din figur, och det samlade ryktet på kortet bygger på grannarnas bild.
  - **Världen ändras själv** (`npcvarld.js`): allt händer av ett skäl.
    - **Blir ihop:** bara grannar som faktiskt blivit förälskade i varandra blir ett par ("De träffades på kaféet"). Den gamla slumpade parbildningen är borttagen.
    - **Gör slut:** par som glidit isär gör slut. Efter en skilsmässa flyttar ofta den ena, men aldrig ifrån sina barn.
    - **Byter jobb:** efter avundsjuka på jobbet, när man vantrivs, när man nått taket, eller för att prova något nytt.
    - **Flyttar ut:** den som varit pank i en vecka flyttar till en billigare lägenhet, och den som har ovänner överallt flyttar. När kvarteret är fullt flyttar den som fått jobb i en annan stad, eller den som bott här i minst tre veckor utan att få en enda vän.
    - **Flyttar in:** när någon flyttar kan ett syskon flytta in i stället, och syskonet känner redan till grannarna.
    - **Får barn:** bara gifta par som mår bra tillsammans.
    - **Logg:** bröllop, bebisar, inflyttningar, dödsfall, studenter och pensioneringar hamnar också i kvarterets logg.
  - **Nyhetsflöde i mobilen – appen 📰 Kvarteret** (`npcnyheter.js`):
    - **Vad som hänt sedan sist:** vänskaper, ovänskaper, förälskelser, nya par, uppbrott, rykten, händelsekedjor, jobb, flyttar, bröllop, bebisar och mer.
    - **Sammanfattning överst,** till exempel "Sedan sist (för 3 dagar sedan): 2 nya bästisar · 2 nya ovänskaper · 1 rykte som går".
    - **Ordning:** "🔔 Nytt" först och sedan "Tidigare", grupperat per dag (Idag, Igår, Dag 9 · Tisdag) med porträtt.
    - **"🗣️ Det pratas om er":** rykten om familjen och hur många som hört dem och tror på dem.
    - **Filter (5):** Allt, Relationer, Rykten, Livet, samt Familjen och vänner. Nyheter som rör familjen eller familjens vänner märks ut.
    - **Olästa:** antalet visas på telefonknappen och på appen i telefonen.
    - **Notiser:** viktiga händelser om familjens vänner kommer som notis, högst en varannan speltimme.
  - Allt sparas i spelet (localStorage).
- Grannar promenerar på trottoarerna med hund, barnvagn eller paraply. Det finns också cyklister och djur (`folkliv.js`).
- **Figurerna på gatan** har armar som pendlar, ansikte och en gångriktning. Man ser dem framifrån eller bakifrån beroende på vart de går (`city.js`)
- **Joggare** lutar sig framåt, lyfter knäna och pumpar med armarna
- **Barnvagnar** med sufflett och fyra hjul. Föräldern håller i handtaget (tryck: "Är ute och går med barnvagnen")
- **Hundar** springer före och drar i kopplet. Ibland stannar de och nosar, och då hänger kopplet slakt
- **Grannar som pratar** vänder sig mot varandra och gestikulerar i tur och ordning (`grannliv.js`)
- **Hage:** efter skolan och på helgen hoppar barn hage på trottoaren, på rosa kritrutor 1–9, medan ett annat barn väntar på sin tur (tryck: "Hoppar hage")
- **Kvällsliv (`kvallsliv.js`):**
  - **Hem från klubben:** fredag och lördag efter kl 22 vinglar små gäng hem längs trottoaren, med armen om varandra, och någon sjunger
  - **Par på kvällspromenad:** grannpar går hand i hand under gatlyktorna på vår-, sommar- och höstkvällar, och ibland syns ett hjärta
  - **Kvällens sista hundpromenad** framför huset, med ett reflexhalsband som lyser i mörkret
  - **Trappan i sommarnatten:** grannar sitter på trappan med en kopp te och ett värmeljus och pratar
  - **Eldflugor** blinkar över parkens gräs sommarnätter
- **Årstiderna på gatan (`arstider.js`):** vad folk gör ute beror på årstiden
  - **Vinter:** pulkabacke i parken där barnen åker ner och drar pulkan upp igen, snöbollskrig mellan två snöborgar, och grannar som skottar uppfarten på morgonen. Fotbollsplanens linjer snöas över
  - **Sommar:** picknickfiltar i parken med korg och termos, där någon solar och någon läser eller äter. Vattenspridare i trädgårdarna som barnen springer igenom
  - **Höst:** barn som flyger drake vid fotbollsplanen, och barn som springer och hoppar i lövhögar så att löven yr
  - **Vår:** grannar som planterar och vattnar rabatten framför huset, och barn som blåser såpbubblor
  - Tryck på en figur för att se vad den gör, till exempel "Åker pulka" eller "Flyger drake"
- Grannarna lever egna liv med dygnsrytm, är ute på tomterna och pratar med varandra (`grannar.js`, `grannliv.js`)
- **Barnfamiljer i stan:** ett nytt spel börjar med tre barnfamiljer (föräldrar med ett eller två barn), ett pensionärspar och några ensamstående. Blir barnen få flyttar barnfamiljer in, grannpar får barn oftare och barnfamiljerna flyttar inte ut (`sim.js`, `social.js`, `stad.js`)
- **Grannskap:** grannöversikt, telefonsamtal, besök, festplanering med betyg, grannhändelser och grannskapsbladet (`social.js`)
- **Grannuppdrag (`grannhjalp.js`):** grannarna ringer och ber om hjälp ungefär en gång om dagen. Säg ja eller nej på händelsekortet.
  - **10 sorters uppdrag:** rasta hunden, vattna blommorna, passa barnen, bära in möbler, skotta uppfarten (vinter, äldre grannar), kratta löv (höst), läxhjälp, fixa datorn, handla mat på torget och lämna matkassen, och leta efter katten i parken och bära hem den
  - **Gör jobbet:** gå dit före tidsgränsen via 🤝 Grannuppdrag i telefonen. Väl framme gör figuren uppdraget själv, eller så trycker man på knappen hos grannen
  - **Belöning:** pengar (utlägg för maten betalas tillbaka), bättre relation med hela grannfamiljen, rykte i stan och humöret "Hjälpte en granne". Missar man tidsgränsen blir grannen besviken (och ryktet sjunker lite)
  - **Grannarna minns:** var tredje gång kommer en tackgåva (bröd och sylt, tårta, blommor eller praliner). Efter fem gånger kallas man kvarterets bästa granne och får ett minne. I grannöversikten visar 🤝 hur många gånger ni hjälpt varje familj
  - **Syns i stan:** den som rastar grannens hund går fram och tillbaka på trottoaren med hunden i koppel. Den som skottar syns på grannens uppfart, och den som krattar syns i trädgården med en lövhög som växer
- Skolan är en riktig plats som barnen går till
- **Prata med folk på gatan (`gatuprat.js`):** tryck på någon som går förbi för att vinka (eller heja på en joggare), gå ut och säga hej eller prata, klappa hunden eller titta på bebisen i vagnen. Grannen stannar på trottoaren framför huset, med hunden eller vagnen bredvid sig. Ger relation, socialt och humör ("Fick klappa en gullig hund", "Hälsade på en ny granne")
- **Grannarnas vardag (`vardag.js`):** på vardagsmorgnar går de vuxna ut till bilen eller mot bussen med portföljen, och på eftermiddagen kommer de hem igen, ibland med matkassar. Pensionärerna hämtar posten på förmiddagen och tar en promenad med rollatorn
- **Kvarterets händelser (`kvarter.js`):**
  - 🎉 **Grannfest i parken** första lördagen i augusti kl 16–23: långbord, grill, ljusslinga och grannar som äter och pratar. Familjen kan gå dit och "Äta och mingla på grannfesten"
  - 🧹 **Städdag i kvarteret** sista lördagen i april kl 10–13: grannar plockar skräp längs gatorna, och en container står i parken. Hjälper man till ökar ryktet
  - 🎃 **Bus eller godis** 31 oktober kl 17–20.30: utklädda barn (spöke, pumpa, häxa, skelett, vampyr) går mellan husen. De ringer på hos familjen också: ge godis (30 kr) eller släck lamporna, och då kan det hänga toapapper i trädet nästa dag
  - 🕯️ **Luciatåg i kvarteret** 13 december kl 17: lucia med ljuskrona, tärnor med ljus, stjärngossar och en tomte som går längs trottoaren och sjunger
  - 🛝 **Nya lekparken:** första våren byggs en lekpark i Stadsparken, med staket, byggarbetare och skylten "Ny lekpark byggs!". Efter fem dagar är den klar, med rutschkana i ett torn, klätterställning, gungbräda och sandlåda, och barnen kan "Leka i nya lekparken"

## 9. Jobb och ekonomi
- **Karriärer (9):** kontor, restaurang, konst, tech, musik, sport, vård, polis och taxi (`data.js`, `akut.js`)
- **Skippa jobbet:** på en arbetsdag innan figuren åkt kan man trycka "🛋️ Skippa idag" i panelens Jobb-flik eller "Skippa jobbet idag" i telefonens Jobb-app. Figuren stannar hemma, blir avslappnad och får ingen lön den dagen. När arbetsdagen tar slut avgörs om det märktes: man kan komma undan, bli ertappad (prestationen sjunker, humöret sjunker) eller, om man skippat ofta de senaste två veckorna, få sparken. Risken ökar med varje skolkdag och med låg prestation. Ambitiösa får dåligt samvete (`economy.js`)
- **Polis:** inbrott (som skyddas av larm, hund och vakna föräldrar), ficktjuvar, brottsplatser och utredningar (`brott.js`)
- **Ambulans** vid olyckor och svår sjukdom (`akut.js`)
- **Ekonomi:** sparkonto, fond, skraplotter, lönesamtal, varsel, a-kassa och Kronofogden (`economy.js`)
- **Pension:** när en vuxen blir äldre frågar jobbet om det är dags att gå i pension. Pensionen är halva den genomsnittliga dagslönen (lönen för en arbetsvecka delad på sju dagar) och betalas varje dag, t.ex. ca 155 kr för en diskare och ca 1 000 kr för en VD.

## 9a. Räkningar och budget (`rakningar.js`, inställningar i `rakdata.js`)
- **Återkommande räkningar (6):** boendeavgift (Ekbacken Bostäder AB), el (Nordel Energi, dyrare på vintern), mobilabonnemang (Ringo Mobil, per person från tonåren), bredband (Fiberlina), hemförsäkring (Trygga Försäkringar) och streaming (Flimmer, bara med tv). De kommer i brevlådan varje måndag kl 9 och förfaller på fredagen. De ersätter den gamla räkningen var tredje dag.
- **Engångsräkningar (6 typer):** tandläkare, reparation, böter, parkeringsavgift, köp på faktura och gamla räkningar. Händelser som skickar räkningar: Tandvärk, Vattenläcka, Parkeringsavgift och Fortkörning.
- **Banken – fliken Räkningar:** obetalt och förfallet, Betala alla, varje obetald räkning med avsändare, förfallodag och knappen Betala (förfallna i rött), autogiro av/på för varje återkommande räkning och de senast betalda. Fliken visar antal obetalda räkningar.
- **Autogiro:** betalar räkningen på förfallodagen om pengarna räcker, annars kommer en notis.
- **Banken – fliken Budget:** inkomster per person, fasta utgifter (räkningarna och lånen), mat och vardag och vad som blir kvar varje vecka, med staplar för in och ut.
- **Strömmen:** stängs av när elräkningen är mer än 3 dagar sen (i stället för vid tre obetalda räkningar) och kommer tillbaka när den är betald.
- **Kedjan när man inte betalar (`inkasso.js`):** dagen efter förfallodagen kommer ett sms och dröjsmålsränta börjar räknas (10,5 % per spelår). Två dagar senare kommer en betalningspåminnelse med påminnelseavgift (60 kr) och fem dagar att betala. Därefter kommer ett inkassokrav från Nordkredit Inkasso AB med inkassoavgift (180 kr), ärendenummer och åtta dagar att betala, och sedan en sista påminnelse inför Kronofogden.
- **Avbetalningsplan:** på ett inkassokrav kan man dela upp skulden på fyra fredagar (avgift 170 kr). Missar man en del hävs planen och hela skulden ska betalas inom tre dagar. Ingen ny plan efter det.
- **Bestrida:** varje krav kan bestridas en gång. Ett riktigt krav kvarstår (med lite längre tid att betala). Ibland kommer en felaktig dubbelfakturering av en räkning som redan är betald, och den återkallas med alla avgifter när man bestrider den.
- **Appen Post (ny i mobilen):** alla brev och sms om räkningar och skulder i myndighets- och företagsstil, med notisbricka för olästa. I varje brev visas att betala, status och sista dag, knapparna Betala, Avbetalningsplan och Bestrid, och en förklaring ("Vad är ett inkassokrav?" m.fl.). Flera brev samma morgon ger en enda notis.
- **Räkningar-fliken** visar skulden med ränta och avgifter och en färgad statusetikett (Förfallen, Påminnelse, Inkassokrav, Avbetalningsplan, Bestridd).
- **Kronofogden (`kronofogden.js`):** två dagar efter sista påminnelsen ansöker inkassobolaget om betalningsföreläggande (avgift 300 kr, sju dagar att betala eller bestrida). Betalar man inte kommer ett utslag (600 kr) och en betalningsanmärkning som syns i två år (ett på Lätt, tre på Realistisk, alltså 1–3 veckor), sänker kreditbetyget och stoppar nya lån.
- **Bestrida ett föreläggande:** målet går till tingsrätten. Efter två dagar kommer en dom: ett riktigt krav blir dyrare (rättegångskostnad 1 000 kr) och går till Kronofogden med anmärkning, en felaktig dubbelfakturering ogillas.
- **Löneutmätning:** varje fredag tar Kronofogden det som blir över av lönen efter förbehållsbeloppet (900 kr per vuxen, 450 kr per barn och boendeavgiften), med ett beslutsbrev första gången.
- **Kronofogdens besök:** räcker inte lönen bokas ett besök (brev två dagar innan, kl 10). Händelsen "Kronofogden på besök" har tre val: samarbeta, betala det som finns på kontot eller bli arg. Saker värda minst 300 kr (högst sex), även i förrådet, och en obelånad bil säljs på auktion för halva värdet. Sängar, bord, stolar, kök, badrum, garderober, skrivbord och barnens saker får stå kvar. Ett protokoll kommer i Post.
- **Avhysning:** när boendeavgiften går till inkasso kommer en varning. Två veckor efter förfallodagen sägs avtalet upp med en sista chans på en vecka. Därefter kommer Kronofogden efter tre dagar, och händelsen "Avhysning" säljer huset för 75 % av värdet. Familjen flyttar till en ledig lägenhet på Granvägen 4 (eller står i kö och bor tillfälligt hos en vän eller på härbärget) med möblerna i förrådet, skulderna betalas och det som blir över sätts in på kontot. Betalar man boendeavgiften innan dess stoppas allt.
- **Post och Räkningar:** nya statusar Betalningsföreläggande, I tingsrätten och Hos Kronofogden med målnummer. Brev från Kronofogden visar skulden och knappen Betala allt till Kronofogden. Nya förklaringar om föreläggande, utslag, löneutmätning, besök, tingsrätten och avhysning. Fem nya känslor (anmärkning, besök, arg på Kronofogden, avhyst, rädd att förlora hemmet).
- **Följder av skulder (`foljder.js`):**
  - **Betalningsanmärkningen stänger dörrar:** jobben polis och taxi kräver kreditkontroll och nekas ("Ansökan nekad – betalningsanmärkning" i Post). Bostadsföreningen nekar bud på hus. Den som behöver ny mobil får kontantkort (89 kr/vecka) i stället för abonnemang. Lån nekas som förut.
  - **Oro och stress:** sena räkningar ger "Oroar sig för räkningarna", inkasso ger "Stressad över skulderna" och Kronofogden ger "Ligger sömnlös över Kronofogden". Vid inkasso och värre sover de vuxna sämre (mindre energi), och barnen märker oron. Gladlynta tar det lite lättare. När allt är betalt: "Skulderna är betalda".
  - **Sociala val (3):** Be om att låna pengar (en vän lånar ut 300–1 500 kr beroende på vänskapen, betalas tillbaka med Betala tillbaka), Erkänna skulderna (lättnad och stöd, eller besvikelse och skvaller) och Ljuga om ekonomin (fungerar en tid, men lögnen kan komma fram och då sjunker vänskapen).
  - **Gräl om räkningarna:** händelse där partnern hittar ett brev från inkasso eller Kronofogden. Välj att erkänna och göra en plan, säga att det är ett misstag eller skylla på den andra.
  - **Rykten:** när Kronofogden kommer eller familjen avhyses ser två grannar det och börjar prata ("Kronofogden var hemma hos …"). Ryktet sprids i kvarteret, ger familjen rykte om skulder, och alla lögner om ekonomin kommer fram.
- **Lån och fällor (`fallor.js`):**
  - **Förlängning av snabblån:** på torsdagen innan dragningen, om pengarna inte räcker, kommer ett sms från Klirr Kredit: "Förläng en vecka för bara 295 kr". Svarar man JA i Post slipper man fredagens dragning, men avgiften läggs på skulden (högst tre gånger).
  - **Sms-reklam för lån:** när pengarna nästan är slut kommer sms från Klirr Kredit, Pengar24 eller SMSkassan med ett exempel på totalkostnaden och knappen "Svara LÅN" som öppnar ansökan.
  - **Nätbutiken (Butik-appen):** till kassan med tre sätt att betala: betala nu, faktura från Kvickbetal (betala om 7 dagar, aviavgift 29 kr) eller delbetalning på fyra fredagar (uppläggningsavgift 95 kr, 19 kr per avi och 19,9 % ränta, från 500 kr). Kassan visar hur mycket mer delbetalningen kostar. Faktura och delbetalning går även när pengarna inte räcker, men nekas med betalningsanmärkning, skulder hos Kronofogden eller för mycket obetalt hos Kvickbetal. Fakturorna kommer i Räkningar och följer samma kedja som andra räkningar.
  - **Vänner & familj (flik i Banken):** be vänner (vänskap minst 30) eller släkt om ett lån utan ränta. Familjen lånar ut mer (upp till 3 000 kr) och ger tio dagar, vänner upp till 1 500 kr och fem dagar. Chansen visas med 😊/😐/😬. Skulderna kan swishas tillbaka direkt i fliken, och betalar man för sent blir de sura.
  - **Förklaringar:** "Varför är snabblån en fälla?" och "Vad är köp på faktura och delbetalning?" i breven.
- **Vägar ut (`vagarut.js`, flik i Banken):**
  - **Läget:** skulder att lösa och vad som blir kvar varje vecka.
  - **Betala till Kronofogden:** delbetala 500 kr, 1 000 kr eller allt, också direkt i breven. Betalar man minst 10 % frivilligt skjuts ett bokat besök upp.
  - **Avbetalningsplan:** de krav som kan delas upp, med knappen Ansök.
  - **Budget- och skuldrådgivning:** gratis möte hos kommunen (figuren är borta 1,5 h). Man får en plan i Post med budget, i vilken ordning skulderna ska betalas och råd. Efteråt går det att få avbetalningsplan även på påminnelser och på krav där planen tidigare hävdes, och oron känns lite mindre den första veckan.
  - **Skuldsanering:** efter rådgivningen, med minst 5 000 kr i skulder som inte går att betala på 8 veckor. Kronofogden beslutar efter tre dagar. Beviljad: alla skulder samlas, man betalar överskottet (minst 100 kr) varje fredag i 8 veckor och sedan skrivs resten av. Två missade betalningar upphäver saneringen och skulden kommer tillbaka. Går bara en gång.
  - **Extrajobb (4):** dela ut reklamblad, barnvakt hos grannen, hjälpa till på kaféet och kvällspass på lagret (2–4 h, 220–560 kr). Ett om dagen per person, tonåringar kan ta de två första.
  - **Sälja saker på Säljtorget:** de sex dyraste sakerna hemma eller i förrådet för halva priset (inte det man behöver för att leva eller växter i trädgården).
  - **Dra ner på kostnader (4):** säga upp streaming eller bredband, spara el (20 % lägre elräkning) och billigare mobilabonnemang.
  - **Skuldfri!:** när alla skulder efter inkasso, Kronofogden eller skuldsanering är betalda kommer en fest med konfetti, ett minne i albumet, en nyhet och känslan Skuldfri!
- **Gränssnittet (`rakui.js`):**
  - **Tidslinje för varje skuld:** under varje obetald räkning (och i breven) går det att fälla ut kedjan Faktura → Förfallen → Påminnelse → Inkasso → Betalningsföreläggande → Kronofogden, med dag för varje steg som har hänt, ungefär när nästa steg kommer och vad det kostar. Avbetalningsplan, bestridande och tingsrätten visas som "kedjan står still".
  - **Varningsikon i toppraden:** gul "Snart" när en räkning förfaller i dag eller i morgon, orange "Förfallen", röd "Inkasso", pulserande röd "Kronofogden" eller "Bostaden" vid uppsägning, och grön under skuldsanering. Ett tryck öppnar rätt flik i Banken.
  - **Svårighetsgrad (3):** Lätt (halva avgifterna, 50 % mer tid, anmärkning i ett år, Kronofogden tar högst tre saker, ingen avhysning), Normal (anmärkning i två år) och Realistisk (30 % högre avgifter, kortare tid, anmärkning i tre år, snålare förbehållsbelopp). Väljs i menyn under "Räkningar och skulder" eller i Räkningar.
  - **Förklaringar:** "Så fungerar räkningar och skulder" överst i Räkningar, förklaringen för varje steg i tidslinjen och ett tips första gången en räkning förfaller, går till inkasso och hamnar hos Kronofogden.
  - **Finputs:** alla knappar i Banken, Post och kassan är minst 44 px höga, långa avsändare kortas med "…", statusen "Föreläggande" får plats och glasstilen gäller även i mobilen.
- **Inställningar:** alla belopp, tider, avsändare, brevtexter, svårighetsgrader och förklaringar ligger i `rakdata.js` (`RAK.diff`, `RAK.kfm`, `RAK.evict`, `RAK.folj`, `RAK.trap`, `RAK.ut`).

## 9b. Lånesystemet och Banken-appen (`lan.js`)
- **Tidsskala:** ett låneår är ett levnadsår (en vecka). Räntan anges per år som i verkligheten (bolån ca 4–6 %) och dras varje fredag med ett års ränta och amortering. Löptid och bindning anges i år (bolån 10–50 år = veckor), och årslönen är veckolönen. Anstånd går en gång vart fjärde år. Riksbanken ändrar räntan ungefär var nionde dag. Gamla lån (utan flaggan `ly`) och snabblån räknas som förut. Hyreshuset Granvägen 4 kostar som förut (ca 130 000 kr), och direktavkastningen visas som ca 1,4 % per år.
- **Banken (app i mobilen):** flikarna Översikt (saldo, sparat, total skuld, kreditbetyg med stapel, nästa dragning, styrränta, lånelöften, vad som påverkar betyget och knappar till sparkonto/fond, räkningar, skraplott och Ring banken), Mina lån, Ansök, Vänner & familj, Vägar ut, Kalkylator, Historik och Notiser. Appikonen visar antal olästa banknotiser.
- **Kreditbetyg 0–1000 (5 nivåer):** Utmärkt, Bra, Okej, Svag och Dålig. Det går upp av fast jobb, lång anställning, betalningar i tid, sparpengar och låg skuld. Det går ner av sena betalningar, många lån samtidigt, hög skuld mot lönen, arbetslöshet och betalningsanmärkning. Betyget styr räntan (upp till +4 %) och om lånet beviljas.
- **Lånetyper (7):**
  - Bolån: minst 10 % kontantinsats, högst 4,5 × årslönen, löptid 10–50 år. Amortering 2 %/år över 70 % belåning, 1 %/år vid 50–70 % och frivillig under 50 %. Huset är säkerhet.
  - Tomtlån: 25 % kontantinsats, högst 15 år. Blir ett bolån när ett hus byggs på tomten.
  - Byggkredit: när man bygger på en egen tomt utan att ha råd. Betalas ut i etapper, bara ränta, och blir ett bolån efter två dagar (tillsammans med tomtlånet).
  - Billån: 20 % kontantinsats, högst 7 år, bilen är säkerhet. Erbjuds direkt hos bilhandlaren.
  - Privatlån: utan säkerhet, upp till 30 000 kr och 12 år.
  - Snabblån (från Klirr Kredit): upp till 3 000 kr direkt även med dåligt betyg eller anmärkning, ränta över 30 % och 15 % avgift, två veckor. Appen varnar först och visar vad man lånar, vad man betalar tillbaka och kostnaden, jämfört med ett privatlån.
  - Restskuld: det som blir kvar när en såld säkerhet inte räckte.
- **Ränta:** styrräntan ändras slumpvis ett par gånger per spelår med en nyhet ("Riksbanken höjer styrräntan"). Kundens ränta = styrränta + påslag för lånetypen (bolån +1,5, tomtlån +3, billån +4, privatlån +7, snabblån +30) + påslag för kreditbetyget. Rörlig ränta följer styrräntan. Bunden 1, 3 eller 5 år är lite dyrare och binds om automatiskt, med en notis två dagar innan.
- **Ansökan:** välj typ, belopp, löptid, bindning och om man söker tillsammans med sambo eller make/maka (båda lönerna räknas). Veckokostnad, total räntekostnad och kvar att leva på visas direkt. Svaret blir Beviljat, Beviljat med lägre belopp eller Avslag, med skäl.
- **Lånelöfte:** för bolån, tomtlån och billån. Gäller en vecka. I Mäklaren visas hur högt man kan bjuda, och när man vinner betalas lånet ut automatiskt.
- **Betalningar:** extra amortering är gratis på rörliga lån. Bundna lån kostar en ränteskillnadsersättning. Om pengarna inte räcker på fredagen: påminnelse och avgift (betyg −20), sedan inkasso och stress (−60), sedan betalningsanmärkning (−150, inga nya lån på ett år). Betalar man ändå inte kommer Kronofogden och säljer huset eller bilen på exekutiv auktion till 70 % av värdet, eller tar möbler om det inte finns någon säkerhet. Det som saknas finns kvar som restskuld.
- **Anstånd:** ring banken efter jobbförlust eller sjukdom och få 1–2 veckor utan amortering, högst en gång per spelår.
- **Kopplingar:** att sälja ett hus eller en bil löser lånet automatiskt (överskott till kontot, underskott blir restskuld). Flyttar man till ett belånat hus följer lånet med. Renovering höjer värdet, och en ny värdering (300 kr) sänker belåningsgraden och amorteringskravet. Köparna i Mäklaren har egen lön och eget kreditbetyg, och deras maxbud begränsas av hur mycket banken lånar ut till dem.
- **Humör:** 8 nya stämningar (Lånet beviljades, Skuldfri!, Oroar sig för skulderna, Betalningspåminnelse, Inkassobrev, Betalningsanmärkning, Har koll på ekonomin, Grälade om pengar). Stora skulder och sena betalningar tär också på sömnen.
- **Händelse:** Bråk om pengarna (bara med partner och skulder): göra en budget, skylla på den andra eller ringa banken om anstånd.
- Det gamla enkla banklånet flyttas automatiskt in som ett privatlån. Allt sparas i sparfilen.

## 10. Hälsa
- Kondition, smittsamma sjukdomar, medicin, vårdcentral, läkarbesök och jogging (`health.js`)

## 11. Hobbyer och tävlingar
- **Hobbyer (7):** matlagning, konst, musik, sport, spel, böcker och trädgård. Entusiasmen växer med tiden (`hobbies.js`).
- Tävlingar i kvarteret med pokaler, och ett troféskåp med prestationer

## 12. Husdjur
- **Hundar och katter** med 4 behov (mat, lek, energi och kärlek), egenskaper, mönster, livsfaser (unge 1 år, vuxen 8 år, senior 4 år, alltså 7/56/28 dagar), trick och promenader (`pets.js`)
- Upp till 3 husdjur, och egna möbler i kategorin Husdjur

## 13. Livet och händelser
- **Livshändelser med val (47):** händelsekort och milstolpar. Valen görs automatiskt i bakgrunden om man inte svarar (`events.js`).
- **Fester för stora livshändelser** (`firande.js`)
- **Begravning och vigsel:** "Ett sista farväl" har tre val: begravning i kyrkan med minnesstund (4 000 kr, nära vänner kommer), enkel begravning i kyrkan (1 500 kr) eller enkel minnesstund hemma (500 kr). Bröllop har valet "Vigsel i Heliga Kors kyrka" (5 000 kr). Se kyrkan under Staden (`kyrka.js`).
- **Minnen:** livets stora ögonblick sparas med ögonblicksbild i ett minnesalbum (`memories.js`)
- **Arv och generationer:** släktträd, krönika, ärvda talanger, arvegods och arvtagare (`legacy.js`)
- **Resor:** dagsutflykter och semestrar, till exempel badstranden, nöjesfältet, museet och fjällstugan, med vykort och souvenirer (`travel.js`)
- **Kalender och statistik:** kalendern visar en månad i taget med bläddring (‹ ›), med högtider, födelsedagar ("Anna fyller 34 år"), jobb och resor, plus diagram över familjens siffror (`stats.js`)

## 14. Tid, väder och natur
- Dygnsrytm och fyra årstider, med säsongspynt och evenemang i staden (`tid.js`)
- **Riktig kalender (`kalender.js`):** 365 dagar om året (inga skottår), och spelet börjar 1 juni år 1. Årstiderna följer månaden: mars–maj vår, juni–aug sommar, sep–nov höst, dec–feb vinter (en årstid är alltså inte längre en spelvecka). Klockraden, räkningar och prislistor visar datum som "12 juni" i stället för "dag N". Livsfaserna tar lika många dagar som förut. Staden fyller år varje 1 juni.
- **Högtider (5) på riktiga datum:** Valborg 30 april, Midsommar (fredagen 19–25 juni), Kanelbullens dag 4 oktober, Lucia 13 december och Julafton 24 december. Påsken räknas fram.
- **Dagsljus efter datum:** korta vinterdagar (ca kl 9–16) och ljusa sommarnätter (sol ca 03:20–21:40, aldrig helt mörkt)
- **Stadsevenemang på datum:** konsert torsdagar maj–aug, loppis lördagar apr–okt, tivoli helger i juli, skördemarknad lördagar i september, julmarknad fre–sön 1–23 dec, skolavslutning fredagen 10–16 juni, Stadens dag lördagen 8–14 juni, grannfest första lördagen i augusti, städdag sista lördagen i april, bus eller godis 31 oktober och luciatåg 13 december
- **Pynt på datum:** julbelysning och julgran på torget 27 nov–13 jan, pumpor 20 okt–5 nov och påskris två veckor före påsk
- Väder: sol, moln, regn, snö, åska, storm, dimma och norrsken, plus pölar, höstlöv och vårblommor (`natur.js`, `tid.js`)
- **Vädret på gatan (`gatuvader.js`):** barn i gula regnställ som hoppar i vattenpölen framför huset, fotspår i snön längs trottoarerna hela vintern, någon som halkar på isgatan, löv eller papper som yr över skärmen i stormen, och tjockare dimma i förstapersonsvyn
- Djurliv efter årstid och en ljudkuliss
- Nattljus i fönster och gatlyktor. Varje fönster har en egen läggdags mellan kl 21 och 01, så ljusen släcks ett i taget, och tänds igen ett i taget på morgonen. Några nattugglor har ljuset tänt hela natten (`city.js`)

## 15. Förstapersonsvy i 3D (three.js)
- Se världen genom figurens ögon. Overview-läget är 2D som vanligt (`fp.js`, `fp3d.js`).
- 3D-möbler för alla möbler, eftersom 2D-ritningarna byggs om automatiskt i 3D
- **3D-simmar** som sitter på rätt höjd, med frisyrer och hattar i 3D (`fp3sim.js`, `fp3hair.js`)
- **Husdjur i 3D** (`fp3pet.js`)
- **Staden i 3D:** bilar, träd, gatlyktor och vägar, samt alla byggnader med fönster, rum, möbler, tak, skyltar och lampor som lyser på natten (`fp3world.js`)
- **Inne på platserna i 3D:** när den valda figuren är på en plats i stan visar förstapersonsvyn platsen inifrån. Kameran går med figuren, och familjen och folket på platsen syns som 3D-figurer som sitter (på rätt höjd, även på barstolar), står, dansar och går runt. Taklamporna lyser på kvällen, och platsens meny ligger kvar bredvid (`inne3d.js`)
- **Våningar i 3D:** alla våningar i huset byggs staplade på varandra, med golv, väggar, möbler och figurer på rätt höjd. Hissen syns på varje våning, trapporna går upp genom ett hål i golvet och figurerna och husdjuren går i dem. Balkonger har räcken.
- **Gatulivet i 3D:** fotgängare, joggare, hundar i koppel, barnvagnar, cyklister, lekande barn, kvällsflanörer och grannar i trädgården syns som 3D-figurer ute i stan. De har samma kläder, färger, riktning och gång som i 2D (`fp3folk.js`)
- **Gatans saker i 3D:** pulkor och pulkabacken, snöborgar, snöbollar, snögubbar, picknickfiltar med korg, drakar med snöre, lövhögar och snöhögar, tvättlinor med tvätt, grillar, studsmattor, vattenpölar, lekparken och grannfesten syns också i förstapersonsvyn. Den som solar ligger på filten och den som åker pulka sitter i pulkan (`fp3folk.js`, `f3Mark` och `drawBox3` i `folkliv.js`)

---

## Ändringslogg
Lägg till en rad överst för varje ny förändring.
- **2026-12-13** – Knacka på hos hyresgästerna: fika, påminna om hyran och fixa deras önskemål på gården.
- **2026-12-13** – Hyresgästerna syns i stan: ljus i fönstren när de är hemma och folk på gården. Tomma egna hus är släckta.
- **2026-12-13** – Hyr ut egna hus i stan till hyresgäster (🔑 Hyr ut i Mina bostäder), med månadshyra, nöjdhet och utflyttning.
- **2026-12-13** – Bygg och inred på tomter man äger i stan, utöver hemmet (🛠️ Bygg och inred här…). Planritningar på husen i byggrutan.
- **2026-12-13** – Fem nya husmallar att bygga på en tom tomt eller flytta till: Torpet, Stadsradhuset (två våningar), Funkisvillan, Bungalowen och Herrgården.
- **2026-12-13** – Balans för eget företag efter en genomspelning: familjen betalar hyra och moms (8 %), den anställdas lön följer butikens storlek och hen lockar 20–40 % fler kunder. En butik ger nu ca 80–200 kr om dagen och betalar tillbaka sig på 4–6 månader (förut 1 månad). Nytt testskript `tools/test/foretag.js` spelar igenom hela kedjan (v178).
- **2026-12-13** – Grannar handlar oftare i butiker där de känner ägaren eller den anställda, så vänskaper lönar sig för familjens butik. Butiksgatan med tre butiker är kontrollerad i 3D-vyn (v177).
- **2026-12-13** – Den anställda i familjens butik kan bli sjuk och be om löneförhöjning. Familjen svarar ja eller nej i rutan Eget företag, och ett nej kan få hen att sluta (v176).
- **2026-12-13** – Butiksgatan har nu tre mindre butikslokaler i stället för två stora. Inredningen är anpassad efter de smalare lokalerna och skyltarna står till vänster om dörren. I äldre sparfiler står den nya lokalen ledig från början (v175).
- **2026-12-13** – Lediga butikslokaler: butiker stänger nu också av naturliga skäl (pension, flytt, kontrakt), så en lokal blir ledig 4–5 gånger per år i stället för ungefär en gång. Lokalen står tom 7–14 dagar och familjen får en notis (v174).
- **2026-12-13** – Anställd i den egna butiken (ny modul `anstalld.js`): anställ en granne utan jobb eller en pensionär, som står i butiken och lockar fler kunder mot 250 kr om dagen i lön. Buggfix: grannar som blivit arbetslösa fick automatiskt ett nytt jobb nästa dag (`grannar.js`), nu måste de söka själva (v173).
- **2026-12-13** – Eget företag (ny modul `foretag.js`): familjen kan öppna en butik i en ledig lokal på Butiksgatan via telefonen (Jobb → Eget företag). Dagens resultat går till familjens pengar, och man kan stå i kassan, marknadsföra, sälja eller lägga ned. Konkurs om pengarna tar slut (v172).
- **2026-12-13** – Spelaren påverkar stadsdelarnas skick (ny modul `stadsskick.js`): plocka skräp, tvätta bort klotter, skänka blomlådor och ordna städdag på torget. Ett gott skick höjer trivseln lite. Skicket visas i Stadskrönikan (v171).
- **2026-12-13** – Balans i den levande staden: platsernas kostnad räknas på veckans snitt (salongen, klubben och andra med lugna dagar gick back förut). NPC:er utan pengar går inte till torget, macken eller butikerna, och tonåringarnas fickpengar får inte längre familjen att flytta. Utflyttningen följer stadens trivsel och taket är 22 invånare i stället för 18. Under 300 testdagar ligger befolkningen på 21–30 (v170).
- **2026-12-13** – Stadskrönikan (ny modul `kronika.js`, steg 4 av den levande staden): ett skrivet kapitel om stan varje månad och en ny flik i Stadsarkivet. Testskriptet `stad.js` visar de senaste kapitlen (v169).
- **2026-12-13** – Stadsmotorn (ny modul `stadsmotor.js`, steg 3 av den levande staden): butiker stänger efter kassan och lediga lokaler tas av NPC:er eller kedjor efter årstiden, nya hus byggs bara när folk trivs och har råd, och stadsdelarnas skick ger skräp och klotter eller blomlådor längs gatorna. 3 nya utomhussaker. Testskriptet `stad.js` visar motorns beslut och går nu fram en dag per varv (v168).
- **2026-12-13** – Mål för NPC:er (ny modul `npcmal.js`, steg 2 av den levande staden): 9 mål som styr grannarnas vardag, lyckas eller misslyckas, och syns i Kvarteret-appen. Den som sparat till företag tar en ledig butikslokal. 3 nya samtalsval. Parken och torget lockar mer vid fint väder och på helger. Testskriptet `stad.js` kör nu även NPC-världens dagliga händelser (v167).
- **2026-12-13** – Stadens puls (ny modul `stadspuls.js`, steg 1 av den levande staden): besök, kassa och trend per plats, trivsel per stadsdel och befolkning sparas per speldag i `G.stad`. NPC:erna går nu också till restaurang, salong, mack, butiker och kyrka. Nytt testskript `tools/test/stad.js` (v166).
- **2026-12-13** – Världen är större åt öster och norr (`GX1`/`GY0` i `city.js`), så att kameran når hela kyrkogården vid Heliga Kors kyrka och skogen växer runt den (v165).
- **2026-12-13** – Heliga Kors kyrka och kyrkogården (ny modul `kyrka.js`): ny plats nordost om Granvägen 4, 12 nya föremål (kategori Kyrka), alla som dör begravs på kyrkogården (83 gravplatser och minneslund), 10 aktiviteter, 7 stämningar, tre val vid begravning, vigsel i kyrkan (5 000 kr), ceremonier för NPC:er, fler kyrkklockor och folkliv vid kyrkan. Version livet2-v164.
- **2026-12-13** – Hjärtsvep lever mer (ny modul `hjartsvep2.js`, texter i `hjartsvepdata.js`): matchningar skriver och föreslår träff själva, oärliga NPC:er i förhållanden ljuger att de är singlar (avslöjas ofta), varning och drama om man själv har partner (rykten, konfrontation, långvarigt groll, skilsmässa och utflytt). Version livet2-v163.
- **2026-12-12** – Dejtingappen Hjärtsvep (16:e appen, från 18 år): profil, svep, matchning, chatt, dejt och drama (ghosting, catfish, partner som hittar appen). 11 nya samtalsval i `samtal4.js` (första intrycket, förhållandet, paus och slut) och 4 nya val under dejten. Romantik bara mellan kvinna och man (`romOk`). Version livet2-v162.
- **2026-12-12** – Levnadsår (livet2-v161): nya `alder.js` och `graviditet.js`. Ett levnadsår är en spelvecka, och ett liv på ca 85 år tar ca 600 dagar. Faserna följer åldern (bebis 0–2, barn 3–12, tonåring 13–19, ung vuxen 20–29, vuxen 30–66, äldre 67–84), hälsosam livsstil ger upp till ±5 år och `STAGES.days` är 21/70/49/70/259/126. Födelsedagar var 7:e dag med gratulation, humöret "Födelsedag!" och kalas vid jämna år och fasbyten, synliga i kalendern och i fliken Om. Husdjur: unge 1 år, vuxen 8 år, senior 4 år. Grannarna i Granvägen och stadens NPC:er åldras, och över 88 år flyttar grannar till äldreboende. Graviditeten varar 5 dagar. Lån räknas per levnadsår (ränta per år, löptid i år, Riksbanken var nionde dag), och betalningsanmärkningen syns 1/2/3 år (veckor). Gamla sparfiler räknas om automatiskt.
- **2026-12-12** – Riktig kalender (livet2-v160): nytt `kalender.js` med 365 dagar om året och start 1 juni år 1, svenska årstider efter månad, helgdagar på riktiga datum (Valborg, Midsommar, Kanelbullens dag, Lucia, Julafton och påsk), dagsljus som följer datumet (korta vinterdagar, ljusa sommarnätter), kalender med månadsbläddring och datum som "12 juni" i klockraden, räkningar och prislistor. Stadsevenemang och pynt på datum, och staden fyller år varje 1 juni. Låneperioden på 28 dagar heter nu "månad". Ekonomin och livsfaserna har samma balans som förut.
- **2026-12-12** – Snabbare start: fordonens 3D-modeller (ca 2 MB) laddas först när 3D-vyn öppnas, tillsammans med three.js. Nya verktyg: `tools/glb-forbered.js` förbereder nya fordonsmodeller och `tools/test/sprites.js` visar vilka bilbilder som ändrats.
- **2026-12-12** – Glassbilen är en ny 3D-modell (Frostis) i både 2D och 3D, på hemgatan och i stan. På sommaren kör den en runda runt stan onsdag och lördag kväll och stannar och säljer längs gatorna. Ny glassbilsmelodi (egen speldosemelodi med klockklang).
- **2026-12-12** – Verktyg: testskript i `tools/test/` (krockkontroll, trafik, fordon i 2D och 3D) och en kort verktygsdel i CLAUDE.md, så att nya ändringar går snabbare att bygga och testa.
- **2026-12-12** – Stadsbussen är en ny 3D-modell (röd elbuss från Länstrafiken) i både 2D och 3D. Skylten ovanför framrutan visar "3 Centrum" och skylten bak visar linje 3. Bussen är kortad till 8,9 m med två axlar så att den passar på gatorna. Strålkastare, varselljus, bakljus, bromsljus och blinkers tänds som på de andra fordonen.
- **2026-12-12** – Polisbilen är en ny 3D-modell (svensk polisbil med gul-blå rutor) i både 2D och 3D. Blåljusen blinkar växelvis med dubbelblixtar under utryckning, blixtljusen i ljusrampen blixtrar och gatan lyser blått på natten. Strålkastare, varselljus och bakljus följer modellen.
- **2026-12-12** – Flyttbilen är nu en riktig lastbilsmodell (röd hytt, vitt skåp) i rätt storlek i både 2D och 3D, med parkeringsljus, markeringsljus och varningsblinkers som tänds rätt. Bärarna går mellan lådorna och rampen bak.
- **2026-12-12** – Balansering av nöje och komfort: båda fylls på långsammare ju närmare 100 de är, komforten sjunker sakta även när man sitter eller ligger, och att sitta vid tv:n, maten eller datorn ger hälften så mycket komfort. I simuleringen sjönk nöjet från ca 90 till ca 85 och komforten från ca 98 till ca 90 i snitt, med ett par poäng lägre humör.
- **2026-12-12** – Balansering (simulering av fyra familjetyper genom ett helt liv): pensionen är nu halva den genomsnittliga dagslönen i stället för halva timlönen (ca 5 gånger mer, gamla sparfiler räknas om). Figurerna klipper gräset själva när det har vuxit vilt, och en vild gräsmatta sänker ryktet hälften så mycket. Ett missat grannuppdrag kostar 1 i rykte i stället för 2, så att en vanlig familj inte glider ner till "Lite omtalade".
- **2026-12-12** – Priset på hela huset Granvägen 4 räknas nu fram ur en direktavkastning på 5,5 % per spelår, som för riktiga hyreshus: ca 130 000 kr för ett fullt hus. Drift och underhåll är ca 55 % av hyrorna (förut ca 20 %). Annonsen och Mina fastigheter visar räntan och amorteringen var för sig, och annonsen visar direktavkastningen.
- **2026-12-12** – Hela huset Granvägen 4 kostar nu ca 200 000 kr i stället för 900 000 kr, så att hyrorna kan bära det mesta av bolånet.
- **2026-12-12** – Köpa hela huset Granvägen 4 (porttelefon steg 3): huset är till salu i Mäklaren under nya fliken Fastigheter ungefär var fjärde vecka (ca 900 000 kr, budgivning mot fastighetsbolag, bolån). Ny app Mina fastigheter: lägenheter med hyresgäst, hyra och betalning, ändra hyran, hyra ut till en av 0–3 sökande, säga upp (rykten), laga klotter, portlampan och vattenläckor. Ägaren bor gratis i huset och kan sälja det igen, hyresgästerna bor kvar.
- **2026-12-12** – Hyra på Granvägen 4 (porttelefon steg 2): lägenheterna söker man, och hyresvärden väljer bland 1–3 andra sökande efter två dagar. Inkomst, rykte, betalningsanmärkning och grannar påverkar chansen. Hyran dras med autogiro, och obetald hyra ger påminnelse, varning och uppsägning från hyresvärden. Hyresvärdens möbler går inte att sälja och stannar vid flytt, och familjens egna följer med. Uppsägning med två veckors uppsägningstid, slutfaktura vid tidig flytt och tillfälligt boende om tiden tar slut. Ny fil `hyresratt.js`.
- **2026-12-12** – Porttelefonen på Granvägen 4, steg 1: en riktig porttelefon med namnskyltar för båda trapphusen. Ringa på (svaret beror på relationen, tiden och grannens humör), Hälsa på (figuren går upp och in i grannens lägenhet där grannen står, med fem saker att göra hos grannen) och Lämna lapp (fyra sorters lappar, ibland med svar). Okända grannar visar bara efternamnet tills man har träffat dem. Huset och lägenheterna finns som data, och en hyresrätt går inte längre att bygga om: bara golv, färger och möbler. Ny fil `porttelefon.js`.
- **2026-12-12** – Världen, steg 4: ungefär dubbelt så stor stad. Västra och Östra ringvägen och Södra gatan stänger gatunätet, så att alla gator slutar i korsningar. 24 nya tomter (45 totalt) i nya kvarter i väst, öst och söder. Fyra områden (Centrum, Stadsparken, Villaområdet och Utkanten) med skyltar vid infarterna. Kvarterets hus på många lediga tomter, och TILL SALU-skylt på de andra. Trafiken svänger vid gatornas slut, och nya bilar dyker upp utom synhåll. Bussen kör en slinga runt stan, och kameran stannar vid världens kant. Gamla sparfiler fungerar, krockkontrollen hittar 0 krockar och ritningstiden per bildruta är oförändrad.
- **2026-12-12** – Världen, steg 3: detaljer och vägslut. Sex nya saker (papperskorg, brandpost, elskåp, brevlåda, luftpump och biltvätt). Stan har fått papperskorgar, brandposter, elskåp, cykelställ, buskar i tomthörnen, rabatter vid husen och brevlådor vid tomma hus. Macken har luftpump och biltvätt. De lodräta gatorna slutar i T-korsningar vid Norra gatan i stället för att fortsätta ut i gräset, bilarna svänger där och det växer skog bakom företagen. Polisens parkering har en infart.
- **2026-12-12** – Världen, steg 2: ny Norra gatan framför företagen i norr (sjön flyttad lite norrut). Restaurang Gaffeln har en gång från uteserveringen ut till trottoaren och parkering, Macken har asfalt ända ut till gatan, parkering, pumparna synliga under taket och prisskylten vid infarten, och Salong Saxen har plattor och parkering. Lyktstolparna står på trottoaren i stället för på terrassen och parkeringen. Husen på södra raden har fått ytterdörr och gång mot gatan, tomma hus till salu har uppfart och gång, och sjukhusets trottoar hänger ihop med gatan. Folk går till dörren, och kontrollen hittar byggnader utan väg in (0 kvar).
- **2026-12-12** – Världen, steg 1: zoner per ruta, placeringsregler och en krockkontroll som körs när världen skapas (`varld.js`). Det som står fel flyttas automatiskt: gatuträden från trottoarerna in på tomterna, lyktstolpar från parkeringar, hus och busshållplatser, och parkens bänkar får plats. Trafikljusen står i trottoarhörnens yttre hörn och de som väntar vid övergångsställen och hållplatser står inte längre i stolpar eller i varandra. Kontrollen gick från 99 krockar till 0.
- **2026-12-12** – Budgethuset Granvägen 4, steg 7 (tekniskt): budgethuset är en återanvändbar mall (`budgetHouse`, `budgetLayout`), varje lägenhet har en fast seed ur sitt id, och två lägenheter på samma våning kan aldrig få samma kombination av tapeter, golv, kök, toa och slitage. I 3D ritas bara möblerna på våningen man är på. Lägenheterna har fått nya kombinationer eftersom de nu räknas ur id i stället för ordningen.
- **2026-12-12** – Budgethuset Granvägen 4, steg 6: grannarna har namn, ålder, personlighet, grupp (studenter, pensionärer, ensamstående, folk med skulder och folk som vill bo billigt) och rutiner som syns i fönstren. Namnen står på dörrarna, postboxarna och en ny namntavla vid porten. Sex grannhändelser: hög musik, låna socker, en granne behöver hjälp, möte i trappan, städdag och rykten, med relationer till varje granne. Ny fil `gvgrannar.js`.
- **2026-12-12** – Budgethuset Granvägen 4, steg 5: hyra en lägenhet. Billigast i stan (290–350 kr/vecka med el och vatten), låg eller ingen deposition och kontrakt även med betalningsanmärkning. Fliken Hyra i Mäklaren med planlösning, Visa och Hyr. Hyran kommer som räkning, och man kan flytta ut till ett eget hus och få tillbaka depositionen. Avhyst av Kronofogden: en ledig lägenhet på Granvägen, annars kö och tillfälligt boende hos en vän eller på härbärget. Grannar flyttar ut och in. Ny fil `gvhyra.js`.
- **2026-12-12** – Budgethuset Granvägen 4, steg 4: alla 12 lägenheter ser olika ut, med egna tapeter, golv, köksluckor, kakel, toa, duschdraperi, gardiner, möbelfärger och 1–3 sorters slitage. Grannarnas lägenheter är inredda efter vem som bor där. Nytt: 9 billiga golv, 7 budgettapeter med mönster (ränder, 70-talsblommor, struktur), 7 nya möbler och 6 sorters slitage. Rum i stadens hus kan höra till en viss våning.
- **2026-12-11** – Budgethuset Granvägen 4, steg 3: en färdig etta (hall med krokar, kök, rum och toa) i alla 12 lägenheter, spegelvänd för högerlägenheterna och byggd så att den kan möbleras om med Inreda och Bygga. Nya möbler: säng 90 cm, klädkrokar, väggspegel, överskåp och liten tv på bänk. 3D: listen mellan våningarna lade sig som ett lock över golven, nu är den bara på fasaden.
- **2026-12-11** – Budgethuset Granvägen 4, steg 2: två trapphus med trappor, vilplan, lägenhetsdörrar med namn och nummer, postboxar och anslagstavla. Våningsväljare (Botten, Våning 2, Våning 3) som bara ritar våningen som visas, figurer som går i trapporna i 2D och 3D, och sex nya saker att göra i trapphuset.
- **2026-12-11** – Budgethuset Granvägen 4, steg 1: ett grått trevåningshus med två portar (4A och 4B), balkonger, klotter, regnränder, trasiga lampor, miljöhus, cykelställ, gräsmatta med bänk och fönster som lyser på kvällen där någon är hemma. Ny återanvändbar mall för budgethus i byggsystemet.
- **2026-12-11** – Räkningar steg 7: tidslinje för varje skuld, varningsikon i toppraden, svårighetsgraderna Lätt, Normal och Realistisk (i menyn och i Räkningar), förklaringar och tips i spelet, och knappar på minst 44 px.
- **2026-12-11** – Räkningar steg 6: vägar ut. Fliken Vägar ut i Banken med delbetalning till Kronofogden, kommunens budget- och skuldrådgivning, skuldsanering, fyra extrajobb, att sälja saker, att dra ner på kostnader och belöningen Skuldfri!
- **2026-12-11** – Räkningar steg 5: lån och fällor. Snabblån visar totalkostnaden och lockar med förlängning, sms-reklam för lån när pengarna tar slut, faktura och delbetalning i Nätbutiken och den nya fliken Vänner & familj i Banken för att låna utan ränta.
- **2026-12-11** – Räkningar steg 4: följder av skulder. Betalningsanmärkningen nekar vissa jobb, bostadsföreningar och mobilabonnemang, oro och stress som växer med skulderna, tre nya sociala val (låna pengar, erkänna skulderna, ljuga om ekonomin), händelsen Gräl om räkningarna och rykten när grannarna ser Kronofogden.
- **2026-12-11** – Räkningar steg 3: Kronofogden med betalningsföreläggande, bestridande till tingsrätten, utslag och betalningsanmärkning, löneutmätning med förbehållsbelopp, besök med utmätning av saker (inte det man behöver för att leva) och avhysning med varning, uppsägning och sista chans.
- **2026-12-11** – Räkningar steg 2: påminnelse- och inkassokedjan med dröjsmålsränta, påminnelseavgift, inkassokrav från Nordkredit Inkasso AB, avbetalningsplan, bestridande (med felaktiga dubbelfaktureringar) och den nya appen Post med brev, sms och förklaringar.
- **2026-12-11** – Räkningar steg 1: sex återkommande räkningar varje vecka med förfallodag, engångsräkningar från fyra nya händelser, autogiro, flikarna Räkningar och Budget i Banken, och strömmen stängs av bara när elräkningen är för sen. Allt justerbart i `rakdata.js`.
- **2026-12-11** – Lånesystem: Banken-appen i mobilen med kreditbetyg 0–1000, styrränta med nyheter, sju lånetyper (bolån, tomtlån, byggkredit, billån, privatlån, snabblån och restskuld), lånelöfte till budgivningen i Mäklaren, billån hos bilhandlaren, byggkredit på egna tomter, dragningar varje fredag, påminnelse → inkasso → betalningsanmärkning → Kronofogden med exekutiv auktion, anstånd, gemensam ansökan, köpare som också lånar, åtta stämningar och händelsen Bråk om pengarna.
- **2026-12-11** – Samtal 3: 24 nya samtalsval, 33 olika reaktioner efter personlighet och humör, och 12 scenarion med val (kär vän, trasig lånad sak, drömmar, bråk, ny stil, vadslagning, fest, kärleksråd, goda nyheter, ensamhet, monster under sängen och tonårsfest).
- **2026-12-11** – Inreda steg 6: finputs för stående och liggande. På en liggande mobil står katalogen som en smal kolumn till höger med rutnät, verktygsraden ligger nere till vänster och ångra/våning flyttar sig så att inget krockar.
- **2026-12-11** – Inreda steg 5: ångra/gör om är små runda glasknappar (36 px) under toppraden, våningsväljaren är en smal lodrät pill på 40 px, och telefonknappen döljs medan man inreder.
- **2026-12-11** – Inreda steg 4: katalogen har ett draghandtag och tre lägen (ihopfälld, normal, utfälld rutnät) som sparas. Den fälls ihop automatiskt medan man ställer ut eller flyttar en möbel, och verktygen visas då som runda glasknappar (Rotera, Sälj, Avbryt, Klar).
- **2026-12-11** – Inreda steg 3: mindre möbelkort med namnet på en rad (håll inne för hela namnet), litet pris, nivån som en prick i hörnet och tunn kant runt det valda kortet. Får plats 4–5 kort i bredd på en stående mobil.
- **2026-12-11** – Inreda steg 2: Köpa/Bygga är en smal flikpill med mjuk markering, ny knapp — som fäller ihop katalogen, och kategorierna är låga chips med ikon och text bredvid. Förråd visar antalet som en bricka.
- **2026-12-11** – Inreda steg 1: rutan med hjälptext och spara-knappar ovanför Köpa/Bygga är borttagen. "Spara ett område som mall", "Spara hela huset" och Hjälp ligger i en ⋯-meny bredvid flikarna, och hjälptexten visas som en tipsbubbla första gången.
- **2026-12-11** – Bostadsmarknad: 8 nya tomter och en sjö med strand, lägen som styr priset, tomter och hus till salu över tid, budgivning mot andra köpare och appen Mäklaren i mobilen. Egna tomter kan bebyggas med hus eller uthus. Egna hus och hemmet kan renoveras och säljas, och man kan flytta mellan sina hus.
- **2026-12-11** – Skippa jobbet: en ledig dag utan lön via panelens Jobb-flik eller telefonens Jobb-app, med risk att chefen märker det (sänkt prestation) eller att man får sparken om man skippar ofta.
- **2026-12-11** – Telefonen: Kontakter ligger nu i Samtal med personer i kategorier och ett personkort med stora knappar. Appen Kontakter är borttagen och Grannskapet finns i Nyheter. Fixat att Hem, Inreda och telefonknappen slutade fungera efter att man öppnat en chatt i Meddelanden.
- **2026-12-11** – Postbilen: ny 3D-modell i både 2D och 3D, med strålkastare, bakljus, bromsljus, blinkers och varningsblinkers som tänds rätt.
- **2026-12-11** – Telefonen steg 5: telefonen anpassar ikoner och rader efter skärmhöjden, så allt får plats även på låga skärmar i liggande läge.
- **2026-12-11** – Telefonen steg 4: röda notisbrickor på apparna, raderna och telefonknappen.
- **2026-12-11** – Telefonen steg 3: fönstren som apparna öppnar visas inne i telefonens skärm i mörk glasstil, med tillbakaknapp till appen.
- **2026-12-11** – Telefonen steg 2: hemskärm med 13 appar, docka med fyra huvudappar och appar som kan flyttas runt (håll inne och dra, även till dockan och till nya sidor).
- **2026-12-11** – Telefonen steg 1: telefonmenyn är en riktig mobil (ram, glasskärm, statusrad) som glider upp, med inställning för att pausa spelet medan den är öppen.
- **2026-12-11** – Toppbaren: den stora glasplattan bakom är borta (bara knapparna har glas), och baren håller sig automatiskt till två rader stående och en rad liggande på alla skärmstorlekar. Notiser och porträtt läggs alltid precis under baren.
- **2026-12-11** – Glasgränssnitt steg 5: finputs för liggande och stående. Toppbaren ryms på alla skärmar, panelen och porträttraden krockar inte, verktygsraden i Inreda hamnar rätt, och väggar och telefon har linjeikoner.
- **2026-12-11** – Glasgränssnitt steg 4: menyavsnittet "Visa i gränssnittet" där varje del kan döljas, och ett fokusläge (ögat eller F) som döljer allt utom ögat och telefonen. Valen sparas.
- **2026-12-11** – Glasgränssnitt steg 3: karaktärspanelen är ihopfälld en liten glasflik med porträtt, namn, humör och aktuell handling, och glider upp till hela panelen vid tryck.
- **2026-12-11** – Glasgränssnitt steg 2: ny toppbar i en glasrad med porträtt, namn, pengar, kompakt tid, hastighet, Hem/Inreda, väggar, zoom och meny. Telefonen är nu en egen rund knapp nere till höger.
- **2026-12-11** – Glasgränssnitt steg 1: ny glasstil med CSS-variabler och klassen .glass. Knappar, paneler, notiser och menyer är halvtransparenta med oskärpa, och tjocka kanter och 3D-skuggor är borta.
- **2026-12-11** – NPC-liv steg 8, nyhetsflöde: ny app 📰 Kvarteret i telefonen med allt som hänt sedan sist, en sammanfattning, "Det pratas om er", filter och märkning av det som rör familjen och vännerna. Antal olästa syns på telefonknappen, och viktiga händelser om vänner kommer som notis.
- **2026-12-11** – NPC-liv steg 7, världen ändras själv: par bildas bara av förälskade grannar (inte slumpvis), olyckliga par gör slut, folk byter jobb, flyttar av ett skäl (pank, ovänner, jobb i annan stad, ensamhet) och syskon kan flytta in. Barn bara till lyckliga par. Gräl och ryktesminnen är nedtonade så att vänskap och ovänskap väger jämnt över tid.
- **2026-12-11** – NPC-liv steg 6, spelarens rykte: hjälp, presenter, lögner, svek och elakhet blir minnen och rykten. Varje granne får sin egen bild av familjen, och ryktet visas per familj och åldersgrupp. Konsekvenser: lättare eller svårare samtal, tack från grannar och nej till inbjudningar. Nya handlingar: Ljuga och Ge en present.
- **2026-12-11** – NPC-liv steg 5, händelsekedjor: jobbförlust, svartsjuka och befordran startar kedjor av följdhändelser (nedstämdhet, gräl med sambon, uppbrott, konfrontationer, avundsjuka kollegor) med logisk koppling mellan stegen. Kedjorna visas steg för steg i Vardagen. Rättat: händelsen "Chefen ringer" kraschade om figuren hunnit förlora jobbet.
- **2026-12-11** – NPC-liv steg 4, rykten: rykten föds ur verkliga händelser (eller påhitt om ovänner), sprids mellan vänner, förvrängs på vägen och ändrar vad folk tycker om personen, även familjen. Påhitt kan genomskådas, partner blir svartsjuka och grannar viskar rykten till familjen.
- **2026-12-11** – NPC-liv steg 3, minnen: grannarna minns upp till 12 saker om andra. Minnena har styrka som bleknar, och starka minnen styr relationen i veckor. Nytt: lån mellan grannar (som ibland aldrig betalas tillbaka), tröst och lögner. Minnena syns i Vardagen och i relationskortet.
- **2026-12-11** – NPC-liv steg 1–2: grannarna har personlighet (fem drag), behov och en egen vardag som väljs varje timme. Alla har relationer med alla (gillar/känner), där lika personligheter dras till varandra och olika skaver. Trösklar ger vänner, bästa vänner, ovänner, fiender och förälskelser, och relationer glider mot noll utan möten. Ny flik: 👀 Vardagen.
- **2026-12-11** – Humör och kramar: stämningar staplas med avtagande effekt så att humöret inte fastnar på 90–100. Gränserna för jobbprestation, skola, hälsa och husdjurstrick är sänkta i samma takt. Samma samtalshandling med samma person blir tjatig, så att livsmålen inte leder till kram efter kram.
- **2026-12-11** – Balansering av samtalen: lägre grundchans så att främlingar och riskabla val kan misslyckas, initiativ väljs per sort med paus mellan samma sort (inte bara tröst längre), relationer svalnar först efter en vecka och långsammare, och figurerna skickar själva sms till vänner.
- **2026-12-10** – Samtal 2: relationskort i Relationer-fliken, andra tar initiativ (ursäkter, gräl, lån, skvaller, tröst, dejtinbjudningar, fika), riktiga dejter med val och betyg, sms i telefonen och relationer som svalnar, rykte bland grannarna per person, gruppsamtal och fem nya gester i 2D och 3D.
- **2026-12-10** – Djupa samtal: 74 sociala handlingar i nio kategorier med en meny i två steg (förslag + kategorier), chansikoner (😊/😐/😬), ämnen och intressen man lär sig, stämning i samtalet, följdfrågor, stöd, mer romantik, lån och skulder, bästisar, samt drama med skvaller som sprids, groll tills man ber om ursäkt, hemligheter, svartsjuka och rykten. Fungerar också i stan.
- **2026-12-10** – Kvarteret lever: gatans saker i 3D (pulkor, backe, filtar, drakar, högar, tvättlinor, grillar, studsmattor och pölar), prata med folk på gatan (vinka, säga hej, klappa hunden), grannarnas vardag (till bilen och bussen, matkassar, posten och rollatorpromenader), vädret på gatan (regnställ i vattenpölar, fotspår i snön, halka och stormlöv) och kvarterets händelser (grannfest, städdag, bus eller godis, luciatåg och en ny lekpark som byggs).
- **2026-12-10** – Gatulivet i 3D: folket ute i stan (fotgängare, joggare, hundar i koppel, barnvagnar, cyklister, barn som leker, grannar och kvällsfolk) syns nu som 3D-figurer i förstapersonsvyn.
- **2026-12-10** – Kvällsliv: gäng på väg hem från klubben, par som promenerar hand i hand, kvällens sista hundpromenad, grannar på trappan i sommarnatten, eldflugor i parken, och fönsterljus som släcks ett i taget.
- **2026-12-10** – Grannuppdragen syns ute: hundpromenad på trottoaren, snöskottning på uppfarten och lövkrattning i grannens trädgård.
- **2026-12-10** – Fler barnfamiljer: stan börjar med riktiga familjer med barn, och när barnen blir få flyttar barnfamiljer in och grannpar får barn oftare.
- **2026-12-10** – Grannuppdrag: grannarna ringer och ber om hjälp (10 sorters uppdrag), man går dit och gör jobbet före tidsgränsen och får pengar, bättre relationer, rykte och tackgåvor.
- **2026-12-10** – Årstiderna på gatan: pulkabacke, snöbollskrig och snöskottning på vintern, picknick och vattenspridare på sommaren, drakflygning och lövhögar på hösten, plantering och såpbubblor på våren.
- **2026-12-10** – Mer liv på gatan: figurer med armar, ansikte och gångriktning, joggare, barnvagnar, hundar som drar och nosar, grannar som gestikulerar när de pratar, barn som hoppar hage, och barncyklar.
- **2026-12-10** – Våningarna fullt ut: nattljus på övervåningen, husdjur i trappor och hissar, balkonger och terrasser med räcke, Spiraltrappa Smide, och trapphål utan tak i 3D.
- **2026-12-10** – Cyklisterna ritade om: riktiga cyklar i färdriktningen och personer som sitter och trampar.
- **2026-12-10** – Trappor och tak: två trappor som figurerna går i själva, övervåningen ritas en våning upp över bottenvåningen, och väggläget 🏘️ Tak på som visar familjens hus stängt med tak.
- **2026-12-10** – Våningar och hissar: bygg upp till tre våningar, hissar som figurerna åker själva, ▲▼ för att byta våning, våningarna i 3D och i sparade hus, och Villa Höjden i två våningar.
- **2026-12-10** – Staden byggs ut: Restaurang Gaffeln, Salong Saxen och Macken, nya hus att flytta till (Villa Solgläntan och L-formade Vinkelhuset), bygga egna hus på tomma tomter och stöd för hus som inte är rektanglar.
- **2026-12-10** – Inne på platserna i stan i 3D: förstapersonsvyn följer med in i byggnaderna och visar familjen och folket där som 3D-figurer.
- **2026-12-10** – Småfixar inne i byggnaderna: figurer sitter på rätt höjd på barstolar, och folket på platserna går runt och byter plats.
- **2026-12-10** – Inne i stadens byggnader: tryck på möblerna för att göra saker, vägsökning runt möbler och väggar och en kamera som följer med.

- **2026-12-10** – Familjen syns och rör sig inne i byggnaderna i stan, och platsens meny är en panel bredvid. Familjens hus kan sparas som en layout och man kan flytta in i hus som är layouter. Nytt hus: Radhuset.

- **2026-12-10** – Mallar: spara ett område eller en möbel (med skylttext) och ställ ut det igen. Dold flik "📐 Mallar" i Köpa.

- **2026-12-10** – Utomhus i byggsystemet: parken, torget, gatuträden och skogen är nu data. Nya möbelkategorier Natur (13) och Skyltar (3, med egen text), samt 10 nya utomhussaker.

- **2026-12-10** – Grannhus och företag visar tak i 2D tills någon i familjen går dit, och då syns inredningen.
- **2026-12-10** – Dörren: familjen går och släpper in gäster, inbjudna släpps in automatiskt, festgäster går in fritt och den som sover måste stiga upp för att öppna.
- **2026-12-10** – Rättat: spelet kunde hänga sig när man drog kartan till stadens utkant (mobilen fick slut på bildminne och spelloopen stannade).
- **2026-12-10** – Garagen ingår i byggnadssystemet, med garageport i 2D och 3D. Ny möbelkategori Garage (4 möbler) och ny handling: kasta basket.
- **2026-12-10** – Den här listan skapades.
- **2026-12-10** – Gemensamt byggnadssystem för alla hus och företag i 2D och 3D. Ny möbelkategori Företag (39 möbler).
- Grannhusen i 3D med fönster, rum och möbler
- 3D-bilar, träd, gatlyktor, vägar och grannhus i first person
- Husdjur, hattar och frisyrer i 3D, och 3D-simmar som sitter rätt
- Förstapersonsvy i riktig 3D med 3D-möbler
- Modernare känsla: ljus, skuggor, animationer, ljud, menyer och byggläge
- Fler möbler, spisen kan laga mat och 17 nya plagg
- Uppgraderat gym, kafé och klubb
- Garderob, accessoarer, ärftlighet, uttryck och gester, och 27 frisyrer
- Livsmål, fester och grannar med egna liv
- Trafikmotor, taxi, polis och ambulans, kriminalitet och jobb som polis och taxichaufför
- Större stad med kvarter, skola, trafik och nattljus
- Natur och väder, folkliv, hemmet, staden som förändras, tid och årstider
- Hobbyer, troféer, kalender, statistik, minnen, grannskap, ekonomi, resor, hälsa, arv, husdjur och livshändelser
- Liv_Sim 2: nytt tecknat livssimulatorspel i isometrisk vy
