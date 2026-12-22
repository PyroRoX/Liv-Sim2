# Grafikpolish – genomgång och åtgärder

Prioritet: **1** = trasigt, **2** = stör, **3** = finputs. Status: ☐ kvar, ◐ delvis, ☑ lagad, ➖ medvetet kvar (med förklaring).

## Verktyg
- `node tools/test/galleri.js <hem|stad|tel|ui|bygg|alla> [mobil|liggande|dator] [namn]` ger ett rutnät i `tools/test/ut/` och listar text som klipps, hamnar utanför skärmen eller är mindre än 11 px.
- `node tools/test/mobler.js` ritar alla möbler en och en i `tools/test/ut/mobler.png` och listar dem som ger fel.
- `node tools/test/figurer.js` ritar figurer (åldrar, poser, gång, animationer, frisyrer, kläder) och husdjur i `tools/test/ut/figurer.png` och listar det som ger fel.
- `node tools/test/ritning.js` mäter ritningstiden per bildruta (390×844, DPR 2, med tvingad utritning).

## Ritningstid (ms per bildruta, median / p90, headless utan GPU)
| Vy | Före (v240) | Efter |
|---|---|---|
| Stad sommar dag | 48–52 / 54–56 | v242: 41 / 57 · v243: 36–42 / 48–55 |
| Stad vinter natt snö | 65–66 / 67–72 | v242: 50 / 72 · v243: 47–50 / 58–71 |
| Hemmet dag | 52–60 / 63–64 | v242: 45 / 51 · v243: 45–56 / 65 |

Siffrorna är höga eftersom canvasen ritas i mjukvara i testet. Det är skillnaden före och efter som räknas (brus ca ±10 %).

## Fel och brister

### Gränssnitt
| Plats | Problem | Prio | Status |
|---|---|---|---|
| Toppfältet (mobil) | Knapparna är 29–34 px, tryckytan ska vara minst 40×40 | 2 | ☑ v242: tryckytan är 42×42 px (`::after`), ikonerna är lika stora som förut |
| Toppfältet, klockan | Väderikonen visar sol kl 23, ska visa måne på natten | 2 | ☑ v242: linjeikon, måne efter solnedgången (`wxIc` i glasui.js) |
| Välkomstrutan vid start | Täcker huset (stående och liggande) och byggverktygen i byggläget | 2 | ☑ v242: i liggande läge ligger notiserna längst ned i mitten (uppe till vänster när man inreder). I stående läge täcker rutan gatan ovanför huset, inte huset |
| Porträtten till vänster | Namnen under porträtten är 10 px | 2 | ☑ v242: 11 px |
| Stadsfönstret (`cityModal`) | Undertexterna är 10,5 px; emojier som ikoner; i liggande läge syns bara en rad platser | 2 | ☑ v242: 11 px, linjeikoner, tätare kort i liggande läge (4 per rad) |
| Telefonens hemskärm | "Mina fastig…" klipps | 2 | ☑ v242: appnamnen bryts på två rader |
| Möbelkatalogen | Namnen klipps ("Klädkroka…", "Nattduksb…"), priserna är 10,5 px | 2 | ☑ v242: namnen på två rader, priserna 11 px. v248: trivseln visas som små guldstjärnor (✦) efter priset, så raden ryms även för de dyraste möblerna |
| Inredning | Hjälprutan "Välj en möbel…" ligger över katalogen | 3 | ☑ v248: positionen mäts igen när katalogen har glidit upp klart |
| Byggläget | "Botten" (våningsväljaren) är 10 px | 3 | ☑ v242: 11 px |
| Kalendern | Veckodagarna är 10 px | 3 | ☑ v242: 11 px |
| Telefonen, Butik och Nyheter | Undertexterna till Nätbutiken och Stadsarkivet klipptes | 3 | ☑ v248: kortare texter |
| Banken | Flikraden klipps utan synlig ledtråd om att den går att svepa | 3 | ☑ v247: svepbara rader tonar ut i kanten där det finns mer (`svepMark` i glasui.js) |
| CSS | 29 ställen med text på 8–10,5 px | 2 | ☑ v242: alla är minst 11 px |
| CSS | 41 olika hörnradier och ca 290 färgkoder | 3 | ☑ v242: 5 radievariabler (142 ställen), 9 färgvariabler (88 ställen). Kvar: ca 165 färgkoder som används en eller två gånger. ➖ v248: lämnas, de är unika färger (möbler, skyltar) och en variabel per färg ger inget |

### Ikoner
| Plats | Problem | Prio | Status |
|---|---|---|---|
| Banken, översikten | Emojier i kortens rubriker (💰 🧾 ⭐ 📅) | 3 | ☑ v248: linjeikoner (`.bcard>span` i `IKON_SEL`), även på ekonomins och räkningarnas kort |
| Inställningar (menyn) | Emojier i stället för linjeikoner | 2 | ☑ v242 (`ikoner.js`) |
| Stadsfönstret och kartnålarna | Emojier | 2 | ☑ v242 stadsfönstret, v244 kartnålarna (linjeikon via `ikonPath`, emojin bara som reserv) |
| Katalogens flikar, byggverktygen och verktygsraden i byggläget | Emojier | 2 | ☑ v242 |
| Telefonens listrader (Samtal, Nyheter, Butik, Hemservice m.fl.) | Emojier bredvid apparnas linjeikoner | 2 | ☑ v242 |
| Toppfältet | 💰 och väderemoji bland linjeikonerna | 3 | ☑ v242 |

### Ljus, natt och väder
| Plats | Problem | Prio | Status |
|---|---|---|---|
| Stan på natten | Fönstren i stadens hus lyser inte | 2 | ☑ v243: tända fönster sparas i `R.litWin` (winY/winX) och släpps igenom mörkermasken; lamporna tänds vid solnedgången (`glow`) |
| Stan på natten | Gatlyktorna ger nästan inget ljus | 2 | ☑ v243: lägsta styrka när lamporna är tända, glödlampa och större ljuskägla (`cityGlow`) |
| Klubben Nova | Ser likadan ut kl 23 som på dagen (sommar); vinternatt har ett svagt lila sken | 2 | ☑ v243: neonet lyser med full styrka när klubben är öppen, även sommarnätter. Stängda dagar (t.ex. måndag) är den mörk, som det ska |
| Sommarnatt | Ljus skymning är avsiktlig, behålls | – | ➖ |

### Staden
| Plats | Problem | Prio | Status |
|---|---|---|---|
| Stora platta tak (klubben, biblioteket) | Kala ytor utan detaljer | 3 | ☑ v244: `flatRoofDetail` i `roof()` (gäller alla platta tak) |
| Tomma markytor | Kala | 3 | ☑ v244: `groundDetail` i markens cache (ingen kostnad per bild) |
| Stadsbussen | Dörrarna öppnas inte vid hållplatserna | 2 | ☑ v244: lampsort `door` i modellen, mörk öppning när `dwell > 0`, 2D och 3D. `fordon.js` har läget natt_hallplats |
| Stadsbussen | Destinationsskylten är släckt på natten | 2 | ☑ v244: lampsort `sign` bakom skylttexten, lyser alltid |

### Hemmet
| Plats | Problem | Prio | Status |
|---|---|---|---|
| Runda mattor | Ellipsen var större än mattans yta och syntes utanför ytterväggen, ute på gräset | 2 | ☑ v245: ellipsen läggs i världens rutor (`paintRug`) |
| Figurlistan | Visade fel namn (samma namn två gånger) eftersom listan bara byggdes om när id, ålder eller utseende ändrades | 2 | ☑ v245: namnet ingår i nyckeln (`simsBar`) |
| Busken | En enda liten platt boll | 3 | ☑ v245: klunga av tre bollar |
| Golvlampan vid ytterväggen | Foten syns ovanför den kapade väggen | ➖ | Inget fel: lampan står precis vid väggen och syns rätt i den vinkeln (sorteringen kontrollerad) |
| Alla 275 möbler | Ritade en och en i ett ark | – | Inga fel eller tomma ritningar |

### Figurer och husdjur
| Plats | Problem | Prio | Status |
|---|---|---|---|
| Seniorhusdjur | Såg exakt likadana ut som vuxna djur | 3 | ☑ v246: grå nos och gråa ögonbryn |
| Alla åldrar, poser, gång, 24 animationer, alla frisyrer och kläder, hund och katt i alla åldrar | Ritade i ett ark | – | Inga fel. Proportioner, gång och vändningar är enhetliga |

### 3D och byggläget
| Plats | Problem | Prio | Status |
|---|---|---|---|
| Förstapersonsvyn | Startar rakt mot en vägg | 1 | ☑ v241: `fpRoomYaw` i `fp.js` vänder kameran mot den öppnaste riktningen (väggar, dörrar, möbler och figurer räknas) |
| Förstapersonsvyn | Springa vid dörrkarmen | 2 | ➖ Ingen springa syns i 390×844 vid ytterdörren eller innerdörrarna (v241) |
| Förstapersonsvyn | Konturerna på träd och hus långt bort syntes som tomma streckteckningar mot himlen: fyllningen tonade bort i diset men inte konturen | 2 | ☑ v247: konturskalen (`f3WOlMat`, `f3SOlMat`) har dimma |
| Förstapersonsvyn, natt | Ute var marken lika ljus som på dagen, och inne såg det ut som dagsljus | 2 | ☑ v247: det omgivande ljuset är svagt och blått ute, varmt och dämpat inne när det är tänt |
| Förstapersonsvyn | Testpositionerna i galleriet tittar mot en vägg | ➖ | Inget fel: `fpRoomYaw` väljer det öppnaste hållet, men positionerna står trångt. En vägg 3–4 rutor bort fyller skärmen med det smala synfältet i stående läge |
| Byggläget, Gå runt | Startade med näsan i en väggände | 2 | ☑ v247: startar i en ledig ruta med fritt omkring sig och tittar dit det är längst fritt i en kon, möbler räknas |
| Byggläget, Gå runt (liggande) | Pilkorset låg över möbelkatalogen | 2 | ☑ v247: uppe till vänster |
| Byggläget, Möbler | Möbelnamnen klipptes ("Saccosäck Plo…") | 2 | ☑ v247: två rader |
| Byggläget | 💰 i kostnadsraden och 📐 på Mått på/av var emojier | 3 | ☑ v247: linjeikoner (pengar, hammare, öga) |
| Byggläget | Verktygsraden under Ytor och möbelkatalogen klipps utan ledtråd | 3 | ☑ v247: tonad kant där det finns mer att svepa |
| Byggläget, 2D (liggande) | Ritningen ligger till vänster, eftersom 236 px till höger hålls fria för sidopanelen | ➖ | Medvetet (v203): annars hamnar ritningen under panelen när något väljs |
| Byggläget, 3D | Dockskåpet, Ytor, Mått och Dörr i 2D och 3D, stående och liggande | – | Inga fel. `galleri.js bygg` har nu 8 lägen och `galleri.js fp` har natt och regn |

## Händelsebilder som behöver göras om (ComfyUI)
- `ev-hol-lucia.webp`: bullen är en vriden vetebulle. Lussekatter är gula av saffran och S-formade med russin.
- `intro.webp`: blank 3D-stil med tjocka kanter som inte liknar spelets platta linjestil. Huset och möblerna stämmer inte heller med hur hemmet ser ut i spelet.
- Övriga (avsked, bebis, befordran, bröllop, examen, jul, kanelbulle, midsommar, valborg, lotto, nyhem, pension) håller samma stil och fungerar.
