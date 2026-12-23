# Nya karaktärer – fakta (stil B, Vardag)

Allt som behövs för att bygga in de nya figurerna i spelet senare. **Inget är inbyggt än.**
Beslut av användaren: stil B, mer verklighetstrogen men tecknad, och vuxna kvinnor har byst.

- Förlagor: `b-man.svg` och `b-kvinna.svg`. Alla tre stilarna finns i `oversikt.svg`, men A och C ska inte användas.
- Exakta former: `rita.js` (kör `node tools/karaktarer/rita.js` för att rita om bilderna). Skiljer sig siffrorna åt gäller `rita.js`.
- Förlagorna är ritade framifrån. Bakifrån, från sidan och sittande är inte ritat än.

## 1. Kroppens mått
Enheter i förlagan. Fötterna står på y = 0 och uppåt är minus. Huvudet är 30,4 högt på båda.

| Höjd (y) | Man | Kvinna |
|---|---|---|
| Hjässa (utan hår) | -164,7 | -156,3 |
| Haka | -134,3 | -125,9 |
| Axel | -127,6 | -120,6 |
| Bröst / bystens mitt | -111,0 | -104,9 |
| Armbåge | -99,8 | -94,4 |
| Midja | -96,4 | -91,1 |
| Höft | -82,4 | -77,9 |
| Handled | -78,9 | -74,6 |
| Gren | -69,1 | -65,3 |
| Knä | -41,9 | -39,6 |
| Vrist | -4,9 | -4,6 |

| Bredd | Man | Kvinna |
|---|---|---|
| Axlar, hela bredden | 44 | 35 |
| Bröstkorg | 38 | 34 |
| Midja | 31 | 24 |
| Höfter | 31 | 34 |
| Hals | 15 | 10 |
| Arm: axel / armbåge / handled | 11,5 / 10 / 8 | 9 / 7,6 / 6,2 |
| Ben i byxor: lår / vrist | 15,5 / 11,4 | 15 / 8,4 |
| Bara ben: lår / vrist | – | 13 / 6,2 |

Kvinnan är 95,5 % av mannens längd. "5,6 huvuden" är konstruktionsmåttet. Huvudet är nedsänkt lite över halsen, så den färdiga figuren är ca 5,4 (man) och 5,1 (kvinna) huvuden hög.

## 2. Ansiktet
Huvudets egna enheter: hakan är (0, 0), hjässan är y = -100. Alla ansiktsdelar ligger 3,5 åt höger, så att ansiktet ser lätt vänt ut.

| Del | Läge och mått |
|---|---|
| Ögon | y -45, 15,5 från mitten åt var sida, 17 breda |
| Iris / pupill | radie 4,8 / 2,4, vit glans uppe till vänster |
| Ögonbryn | y -58 (man, tjockare) och -60 (kvinna, smalare och mer böjda) |
| Näsa | y -43 till -24, skugga på höger sida och en kort linje under |
| Mun | y -15, 21 bred (man) och 19 bred (kvinna), fylligare läppar på kvinnan |
| Öron | y -57 till -33 |
| Kinder | y -30, 21 från mitten, täckning 30 % (man) och 50 % (kvinna) |
| Ansiktets bredd | 72 (man) och 69 (kvinna) |
| Käke | man: bred, hakan 18 bred. Kvinna: smalare, hakan 8 bred |

Kvinnans övre ögonkant är tjockare och har en liten ögonfrans ytterst. Skäggstubb är hårfärgen med 42 % täckning.

## 3. Bysten
- Gäller kvinnor i åldrarna `ung`, `vuxen` och `aldre`. **Aldrig `bebis`, `barn` eller `tonaring`**, som har neutrala kroppar.
- Naturlig och vardaglig, inte överdriven.
- Mitt: 20,5 % av sträckan från konstruktionshakan till marken (y -104,9). Två former med mitten 6,9 från kroppens mittlinje, var och en 13 bred.
- Ritas med en mjuk skugga under (ca 7 hög, klädfärgen mörkad 34 %) och en svag ljus linje ovanför. Ingen mörk kontur runt formen.
- Kroppens sidor är bredast vid bysten (34) och går in mot midjan (24).
- Storleken varierar lite mellan personer, följer `smal`/`mellan`/`rund` och räknas fram ur personens id, så att den alltid är likadan.
- Tydligare i klänning, linne, tröja och träningskläder. Mindre i huvtröja, kofta, jacka, dunjacka och morgonrock.
- Badkläder och nattkläder täcker som vanliga kläder. I dusch och bad ska dimman (`steamVeil`) fortfarande täcka.
- Från sidan syns den i siluetten. Bakifrån syns den inte. I 3D ska den vara en riktig form.
- Arm, hår, halsband och halsduk ritas ovanpå.

## 4. Linje, ljus och färg
- Kontur `#33253d`. Ljuset kommer från vänster och skuggan ligger till höger.
- Skugga: blanda färgen med `#2a1a4a`. Hud 20 %, kläder 20–24 %, hår 25–28 %, veck 36–42 %.
- Ljus: blanda färgen med `#fff6e6`, 25–35 %.
- En skuggfärg per yta med skarp kant. Inga övertoningar.
- Förlagans linje är 1,25 av 165 enheter. Se avsnitt 6: i spelet måste den vara tjockare.

| Förlagans färger | Man | Kvinna |
|---|---|---|
| Hud | `#8f5a3a` | `#f3c8a8` |
| Hår | `#2a1c22` | `#a5502c` |
| Iris | `#5a3a22` | `#4d8a5f` |
| Överdel | tröja `#f3ede0`, jacka `#5d7a5e` | klänning `#2f7274`, prickar `#f3dfae` |
| Byxor / läppar | `#39435e` | `#c8544f` |
| Kängor | `#a06a3c` | `#7a4a34` |

## 5. Det som måste finnas kvar i spelet
- **Hud (12):** ffe0c7, f6cfa9, e7b088, c98d62, 9a6442, 6b4330, d9c8ff, bfe8c8, fbe9dc, dba37a, b47650, 4a2e22
- **Hår (18):** 2b1d16, 5a3420, 9c5b2e, e0b25a, f1dfa4, c7442f, 8d8d99, f4f1ea, 5b6cff, ff6fae, 38b28a, 8a4fd1, 7a2e1f, d9875a, cbb68a, 1d2433, b9a3e8, 7fd3e8
- **Kläder (12):** e2553f, f2a541, f6d04d, 5fbf6f, 3fa7d6, 5b6cff, a05bd6, ff7eb6, 3b3b48, f4f1ea, 2f8f83, b5734a
- **Ögon (8):** 3b2a1e, 2f6fd1, 2f9a5a, 7a5a2a, 6b6b7a, 8a4fd1, 4fb6c9, b5651d
- **Frisyrer (26):** flint, tunt, snagg, kort, sidbena, tupe, undercut, spikar, tuppkam, lockar, pixie, lugg, page, vagigt, afro, dreads, manknut, lang, lockigt, hast, hogsvans, flata, flator, tofsar, knut, bullar
- **Klädsatser (37):** tshirt, hoodie, klanning, kavaj, overall, randig, linne, skjorta, stickad, jacka, kjol, pyjamas, nattlinne, trana, overall_tr, smoking, festklanning, baddrakt, bikini, badbyxor, polo, flanell, cardigan, blommig, jeansjacka, tryck, dunjacka, vast, kostym, paljett, fluga, morgonrock, onesie, yogaset, cykeltroja, surfshorts, tankini
- **Hattar (7 och "ingen"):** mossa, keps, hatt, solhatt, harband, basker, blomkrans. `HAT_FLAT` byter till en plattare frisyr under hatten.
- **Skägg (5 och "inget"):** stubb, mustasch, bocka, kort, hel
- **Glasögon:** runda, fyrkantiga, kattöga, solglasögon. **Smycken:** örhängen, halsband. **Smink:** läppstift, rouge, ögonskugga. **Tatueringar:** hjärta, stjärna, ankare, ros. Även fräknar, födelsemärke, gråa hår, kappa och halsduk.
- **Uttryck:** gråter, kär, förvånad och skrattar (`setExpr` i `stil.js`), utöver humöret.
- Alla kläder och frisyrer kan väljas av alla.

Förlagans frisyrer motsvarar `lockar` (mannen) och `vagigt` (kvinnan).

## 6. Storlek i spelet
| Ålder | Skala (`STAGES.s`) | Kropp |
|---|---|---|
| bebis | 0,5 | egen ritning (`drawBaby`) |
| barn | 0,72 | större huvud, kortare ben, ca 4,5 huvuden hög |
| tonaring | 0,9 | smal och neutral, ca 5,2 huvuden hög |
| ung, vuxen | 1 | måtten ovan |
| aldre | 0,97 | rynkor, grått hår, lite böjd rygg |

Huvudmåtten för barn och tonåring är förslag och ska provas.

- Dagens vuxna är 61 enheter höga utan hår (fötter 0, höft -18, axel -37, huvudets mitt -49 med radie 12). Förlagans man ska alltså skalas med ca **0,37**.
- **Viktigt:** huvudet blir då ca 11 högt och 8 brett, mot 24 i dag. Ansiktet blir alltså mycket mindre på mobilen.
  - Prova först 10–15 % högre figur och 10 % större huvud.
  - Under ca 90 pixlars höjd på skärmen: bara ögon, bryn, mun och hårform. Ingen näslinje, inga veck.
  - Gör konturen minst 1,2 skärmpixlar. Med bara skalningen blir den ca 0,5.
- Kontrollera dörrar, stolar, sängar, dusch, badkar, cykel och bil. Sittande har i dag höften på -5.

## 7. Var det ska in i koden
| Del | Fil |
|---|---|
| Ny figur | `js/figur.js` (ny, läggs i `index.html` och `SHELL` i `sw.js`) |
| Dagens figur i 2D, porträtt | `drawSim`, `drawBaby` i `js/render.js` |
| Hår och skägg | `js/har.js` |
| Kläder, smycken, smink, uttryck | `js/stil.js`, `js/garderob.js` |
| Färger och kroppsformer | `js/data.js` |
| 3D | `js/fp3sim.js`, `js/fp3hair.js`, `js/fp3folk.js` |
| Folk på gatan | `person()` i `js/city.js` |
| Fler ställen som ritar figurer | `fp.js`, `inne.js`, `lokaler.js`, `trafik.js`, `city.js` |

- 3D-vyn anropar `drawSim` med `_part` (`'torso'`, `'hair'`, `'hairf'`) för sina texturer. Det måste fungera tills 3D har egna former.
- Lederna ska vara egna punkter: hals, axel, armbåge, handled, höft, knä, vrist. Animationerna behöver dem.
- Graviditeten gör i dag `look.body` till `rund` (`graviditet.js`). Med den nya kroppen bör magen bli en egen form, och `look.body` återställas som i dag.

## 8. Sparfilen
Fält i `look` som finns: `skin, hair, hc, eye, outfit, oc, pc, cc, body, glasses, lash, beard, hat, hatc, jewel, makeup, freckles, mole, tattoo, gray, gene, fits`. Personens kön är `s.g` (`'k'`/`'m'`) och åldern `s.stage`.
- Byt inte namn eller ordning på något. `SAVE_V` ändras inte.
- Nya fält för ansiktsform, näsa, mun och ögonform får standardvärden i `fixState`, beräknade ur personens id. Barn ärver dem genom `gene`.

## 9. Ordning
Karaktärerna → animationerna → optimeringen. Bygg ett prov med en man och en kvinna först och låt användaren godkänna det.

## 10. Inte bestämt än
- Om figuren och huvudet ska bli lite större i spelet (avsnitt 6).
- Hur ansiktet ska se ut från sidan och snett bakifrån.
- Hur många ansiktsformer, näsor, munnar och ögonformer som behövs.
