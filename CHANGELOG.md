# Changelog

Alle noemenswaardige wijzigingen in Koolhydraten-Teller worden in dit bestand bijgehouden.

## [1.49.1]
### Gewijzigd
- Over deze app: de makersnaam ƒ€€r$oƒt staat nu groter op een blauw plaatje. De ƒ heeft nu hetzelfde lettertype als de rest.
- Berekeningen: ongewijzigd. Zie [testrapport](testrapporten/v1.49.1.md).

## [1.49.0]
### Gerepareerd
- Back-up maken: na het delen vraagt de app of het bestand bewaard is. Pas bij "Ja, bewaard" verandert de datum van je laatste back-up. Eerst gebeurde dat ook als je in bijvoorbeeld Drive stopte.
- Volle opslag: lukt bewaren niet, dan zegt de app dat nu eerlijk. Je maaltijd of plan blijft dan open staan. Eerst stond er toch "opgeslagen".
- Back-up terugzetten lukt nu helemaal of helemaal niet. Bij te weinig ruimte verandert er niets.
- Een product zonder koolhydraatwaarde in een back-up wordt overgeslagen en geteld. Eerst werd dat 0 g. Een echte 0 blijft gewoon 0.
### Toegevoegd
- Na terugzetten (of een export toevoegen) kun je het 30 seconden ongedaan maken, zolang je niets nieuws bewaart.
- Help: hoe je je hypo- en hyperplan invult en wijzigt, opgeslagen maaltijden aanpassen en delen, notitie, back-upherinnering en licht of donker.
- Bij Back-up staat nu ook wat er niet in zit.
### Techniek
- De browsertests staan in `test/browser/` en draaien mee bij elke bouw (`npm run test:browser`). Mislukt er een, dan komt er geen nieuwe versie.
- Berekeningen: ongewijzigd. Zie [testrapport](testrapporten/v1.49.0.md).

## [1.48.0]
### Gewijzigd
- Open Food Facts: wordt een product in ml verkocht maar is het niet zeker een drank (zoals ijs of saus), dan kies je op het controlescherm zelf of de waarde per 100 g of per 100 ml geldt. Tot die tijd kun je niet opslaan. Dranken gaan nog steeds vanzelf per 100 ml.
- Een hoeveelheid als "150 g (voor 1 l)" wordt niet meer als drank gezien.
- Gerecht met een product dat niet meer bestaat: de waarschuwing dat het totaal te laag kan zijn blijft staan tot je op Begrepen tikt of de maaltijd klaar is, ook na een herstart. Is geen enkel product gevonden, dan wordt er niets toegevoegd.
- Hypo staat nu apart bij het dagtotaal ("65 g, waarvan 15 g hypo") in Historie, bij Maaltijd en in de PDF. Het gemiddelde vermeldt "inclusief hypo". De totalen zelf zijn niet veranderd.
- Berekeningen: ongewijzigd. Producten die je al had, veranderen niet. Zie [testrapport](testrapporten/v1.48.0.md).

## [1.47.1]
### Gewijzigd
- De knop voor je plannen bovenin is nu op elk scherm alleen een icoon. Op bredere telefoons stond er nog "Plannen" bij.
- Berekeningen: ongewijzigd. 478 rekentests, 130/130 (1.47), 9/9 controles van de knop, 35/35 (1.46) en 53/53 (1.44) geslaagd in de browser.

## [1.47.0]
### Gewijzigd
- Bovenin staat nu een menuknop (☰) op de plek van het tandwiel, met Instellingen, Help en Over deze app.
- Help en Over deze app hebben elk een eigen scherm en staan niet meer onderaan Instellingen.
- Tik je naast het menu, dan gaat alleen het menu dicht. De terugknop van je telefoon sluit het ook.
- De teksten in Help verwijzen nu naar Instellingen. Bij App bijwerken stond nog dat de app één keer per dag zoekt; dat is sinds 1.45.3 bij elke start.
- Berekeningen: ongewijzigd. Zie [testrapport](testrapporten/v1.47.0.md).

## [1.46.1]
### Gerepareerd
- Het menu onderin verdween na het kiezen uit een keuzelijst (Weergave, Herinnering back-up) en kwam pas terug na een tik ergens anders. Het blijft nu staan. Bij typen verdwijnt het nog steeds, zodat het niet boven het toetsenbord schuift.
- Berekeningen: ongewijzigd. 478 rekentests, 5/5 controles van het menu, 35/35 (1.46), 25/25 (1.45), 53/53 en 51/51 (1.44) geslaagd in de browser.

## [1.46.0]
### Toegevoegd
- Instellingen > Weergave: kies Automatisch, Licht of Donker. Automatisch volgt je telefoon, zoals de app tot nu toe deed, en is de standaard.
- De keuze werkt meteen, blijft bewaard op deze telefoon en zit niet in de back-up.
- Berekeningen: ongewijzigd. Zie [testrapport](testrapporten/v1.46.0.md).

## [1.45.3]
### Gewijzigd
- Automatisch bijwerken: de app zoekt nu bij elke start naar een nieuwe app-versie (was hooguit eens per 20 uur). Is er een nieuwe, dan staat bovenin de balk met Installeren en Later.
- Tik je op Later, dan komt de balk voor die versie pas na 20 uur terug. Komt er intussen een nog nieuwere versie, dan zie je die meteen.
- De lijsten NEVO en Portie zoekt de app nog steeds hooguit eens per 20 uur.
- Installeren vraagt Android altijd zelf te bevestigen. Berekeningen: ongewijzigd. 478 rekentests, 9/9 controles van het bijwerken (nagebootst in de browser), 25/25 (1.45) en 53/53 (1.44) geslaagd.

## [1.45.2]
### Gerepareerd
- Zoeken: een eigen product met een dubbele spatie in de naam (bijvoorbeeld "Melk  halfvol") wordt nu ook als hetzelfde gezien als het NEVO-product. Hoofdletters, accenten en 4,7 tegen 4,70 gingen al goed.
### Gecontroleerd, ongewijzigd
- Een back-up uit 1.43 terugzetten in 1.45: alles komt terug, zonder fouten. Recent gebruikt en de herinnering op de telefoon blijven staan, omdat die nog niet in een 1.43-back-up zitten.
- Zoeken met en zonder accenten en hoofdletters (Crème fraîche, Creme fraiche, PINDAKAAS) geeft dezelfde resultaten.
- Alle instellingen in de app worden nog gebruikt.
- Berekeningen: ongewijzigd. 478 rekentests (4 nieuw), 25/25 (1.45) en 12/12 (back-up 1.43 terugzetten) geslaagd.

## [1.45.1]
### Gerepareerd
- Zoeken: een NEVO-product wordt alleen als dubbel verborgen als je eigen product dezelfde naam, dezelfde koolhydraten én dezelfde basis heeft (per 100 g of per 100 ml). Een eigen product per 100 ml verbergt dus geen NEVO-product per 100 g meer.
- Berekeningen: ongewijzigd. 474 rekentests (3 nieuw voor de basis), 25/25 (1.45), 53/53 (1.44) en 63/63 (testplan 1.38) geslaagd.

## [1.45.0]
### Gewijzigd
- Dubbele tik: na Toevoegen, een recent product of Opslaan schuift het scherm op. Een tweede tik binnen 0,4 seconde raakte dan soms iets anders (bijvoorbeeld een product dat dan openging). Die tik wordt nu genegeerd.
- Zoeken: heb je een NEVO-product overgenomen als eigen product (zelfde naam en koolhydraten), dan staat alleen je eigen product in de resultaten.
- Verder gecontroleerd en ongewijzigd: recent met één tik, totaal direct bijgewerkt, herkomst bij elk zoekresultaat, dagtotaal in historie, week en maand, productinformatie, invoer bewaren bij wisselen van scherm, werken zonder internet. Berekeningen: ongewijzigd. Zie [testrapport](testrapporten/v1.45.0.md).

## [1.44.0]
### Gewijzigd
- Back-up: neemt nu ook "Recent gebruikt" en de instelling van de back-upherinnering mee. Bij terugzetten komen die terug. Een oudere back-up zonder deze gegevens laat wat op de telefoon staat ongemoeid.
- Geen melding meer in de console over een ontbrekend icoontje.
- Verder is alles gecontroleerd en ongewijzigd gelaten: invoer, zoeken, maaltijden, plannen, schermindeling en snelheid. Berekeningen: ongewijzigd. Zie [testrapport](testrapporten/v1.44.0.md).

## [1.43.0]
### Gewijzigd
- Historie: bij het gemiddelde staat "alleen dagen met invoer". Onder de grafiek staat dat – betekent "niets opgeslagen" en 0 betekent "opgeslagen met 0 g". Tik op een dag in de grafiek om naar de maaltijden van die dag te gaan.
- Nieuw product: Zoek online staat op een eigen regel; Camera en Kies foto staan samen onder "Etiket lezen met een foto". Scan en Galerij blijven bij de streepjescode.
- Mijn producten: naast de koolhydraten per 100 g of 100 ml staat de hoeveelheid per standaardmaat (bijvoorbeeld "11,8 g per glas"), met de gewone rekenregel. Eén sorteerknop A-Z / Z-A. De uitleg over de algemene NEVO-producten is inklapbaar.
- Instellingen: de datum van de laatste back-up wordt opnieuw berekend als je Instellingen opent, zodat "vandaag" en "gisteren" ook na middernacht kloppen. De berekening zelf was al goed (een back-up van 22 december heet op 23 december "gisteren").
- Mijn plannen: lege stappen zijn één regel hoog en groeien mee met de tekst. Een ingevulde stap verwijderen vraagt een tweede tik; een lege stap gaat meteen weg.
- Maaltijd: ring met inhoud iets kleiner; lange productnamen worden helemaal getoond, ook bij Recent gebruikt.
- Berekeningen: ongewijzigd. Zie [testrapport](testrapporten/v1.43.0.md).

## [1.42.0]
### Nieuw
- Totaal altijd in beeld: scrol je de ring uit beeld, dan staat onderin een balkje met het totaal en Opslaan (of Wijziging opslaan).
- Vandaag op het maaltijdscherm: "Vandaag al opgeslagen: … g in … maaltijden", met een link naar Historie. Zelfde dagtotaal als in Historie.
- Snelkoppelingen op het app-icoon (icoon ingedrukt houden): Scannen en Mijn hypoplan. Is de app vergrendeld, dan eerst ontgrendelen.
### Gewijzigd (uiterlijk)
- Lege maaltijd: kleine ring zonder knoppen, zodat Recent gebruikt hoger staat. Zodra er iets in zit, is alles weer zoals voorheen.
- Productlijst: onder een eigen product alleen + Maaltijd en ⋮ Meer. Wijzig, Dupliceer en Verwijder staan achter Meer. Verwijderen vraagt nog steeds een tweede tik.
- Berekeningen: ongewijzigd. Zie [testrapport](testrapporten/v1.42.0.md).

## [1.41.0]
### Nieuw
- Hoeveelheid aanpassen in een maaltijd: tik op een product en pas het aantal of de eenheid aan. Werkt ook bij Opnieuw gebruiken (dupliceren, met de tijd van nu) en bij Aanpassen.
- Verwijderen ongedaan maken: na het verwijderen van een maaltijd in Historie staat 8 seconden de knop Ongedaan maken. De maaltijd komt volledig terug, met tijd, notitie en deel van de pan.
- Historie doorzoeken op product, moment of notitie, zonder op accenten te letten. Gevonden maaltijden staan meteen open.
- Back-up: datum en tijd van de laatste geslaagde back-up voluit. Een mislukte back-up blijft zichtbaar (met reden) in Instellingen en bovenaan, tot de volgende lukt. Annuleren telt niet als mislukt.
### Gewijzigd
- Maaltijd verwijderen in Historie vraagt geen tweede tik meer, omdat je het nu ongedaan kunt maken. Producten en gerechten verwijderen vraagt nog wel een tweede tik.
### Bewust niet gedaan
- Maaltijd dupliceren bestond al (Opnieuw gebruiken). Favoriete maaltijden bestaan al als Gerechten. Een dagdoel zou een nieuwe instelling zijn; het dagtotaal staat al in Historie.
- Berekeningen: ongewijzigd. Zie [testrapport](testrapporten/v1.41.0.md).

## [1.40.0]
### Nieuw
- Back-upherinnering: is je laatste back-up ouder dan de gekozen tijd (standaard 2 weken), of heb je er nog nooit een gemaakt, dan staat er bovenaan een melding met Back-up maken en Later (3 dagen). In te stellen bij Instellingen > Back-up: elke week, 2 weken, maand of uit.
- Opgeslagen maaltijd aanpassen: in Historie de knop Aanpassen. De maaltijd komt terug met zijn eigen tijd, moment, notitie en deel van de pan. Wijziging opslaan vervangt die maaltijd; Stoppen met aanpassen laat hem ongewijzigd. De regels houden hun opgeslagen waarden, alleen wat je verandert verandert. In het logboek staat wat het was.
- Historie delen: in Historie een PDF of CSV (Excel) van de afgelopen 7, 14, 30 of 90 dagen, bijvoorbeeld voor je diabetesteam. Jij kiest waar het bestand naartoe gaat.
- Notitie bij een maaltijd (bijvoorbeeld "uit eten" of "gesport"), zichtbaar in Historie en in het gedeelde overzicht.
### Ongewijzigd
- Berekeningen. De app rekent geen insuline en geeft geen medisch advies. Zie [testrapport](testrapporten/v1.40.0.md).

## [1.39.0]
### Gewijzigd
- Mijn plannen: het grote tekstvak is vervangen door losse stappen. Stappen toevoegen, wijzigen, verwijderen en van volgorde veranderen (maximaal 50).
- Bekijken en bewerken zijn gescheiden. Gewone weergave: genummerde lijst in grote letters, zonder invoervelden. Bewerken: Opslaan en Annuleren blijven onderin in beeld.
- Per plan een contactpersoon met telefoonnummer en een knop Bellen (opent de telefoon met het nummer, je belt zelf).
- Per plan "Laatst aangepast" en "Laatst gecontroleerd" (zelf in te vullen; de app keurt niets goed).
- De app onthoudt welk tabblad (Hypo of Hyper) je het laatst bekeek.
- Weggaan uit bewerken met niet-opgeslagen wijzigingen vraagt eerst een tweede tik.
### Bestaande plannen
- Een plan dat nog als vrije tekst staat, blijft precies zo zichtbaar. Met "Omzetten naar stappen" zie je eerst een voorstel naast je oude tekst. Pas na "Omzetten en opslaan" en een tweede tik wordt de oude tekst vervangen.
- Back-ups bevatten nu de plannen in stappen, en daarnaast nog de tekstvorm, zodat oudere versies ze ook kunnen terugzetten. Een oudere back-up met dezelfde tekst laat je stappenplan staan.
- Berekeningen: ongewijzigd. De app geeft geen advies en rekent geen insuline.

## [1.38.5]
### Opgelost
- Knoppen met twee tikken (Leegmaken, Verwijder, Vervangen door back-up enz.) bleven na de bevestiging "Zeker? Tik nog een keer" heten en verloren hun icoon. Nu komen tekst en icoon terug, na de tweede tik en na 3 seconden.
- Gevonden tijdens het testplan 1.38 (63 automatische controles in een testbrowser, alle geslaagd). Zie [testrapport](testrapporten/v1.38.5.md).
- Berekeningen: ongewijzigd.

## [1.38.4]
### Gewijzigd (uiterlijk)
- Momentknopjes (Ontbijt, Lunch, Avondeten, Tussendoor, Hypo) passen nu alle vijf naast elkaar, zonder schuiven (getest op 320 tot 412 px breed). Alleen deze rij is aangepast; de filterknopjes elders blijven zoals ze waren.

## [1.38.3]
### Opgelost
- Grens per product in een maaltijd: maximaal 5 kg (of 5 liter), net als bij eigen eenheden (`KH.MAX_GRAM`, `KH.hoeveelheidGoed`). Bij meer toont het productscherm "Te veel: maximaal 5 kg per product" en blijft Toevoegen uit. Ook één tik op Recent gebruikt houdt zich hieraan.
- Tests: 390 controles (5 nieuw).
- Berekeningen: ongewijzigd.

## [1.38.2]
### Beveiliging & tests
- Controles van App bijwerken (adres, GitHub-hosts, SHA-256) verplaatst naar `UpdateControle.java`, zonder andere werking.
- 8 Java-unit tests (`UpdateControleTest`): goede code klopt (ook met `sha256:` ervoor en hoofdletters); andere inhoud, andere code, ontbrekende, lege of ongeldige code en ontbrekend bestand worden geweigerd; alleen eigen release-adres en GitHub-hosts.
- Vergelijking van de code in vaste tijd (`MessageDigest.isEqual`).
- De build draait nu ook `testDebugUnitTest`; faalt een test, dan komt er geen nieuwe release.
- Berekeningen: ongewijzigd.

## [1.38.1]
### Test
- Alleen een nieuw versienummer om de SHA-256-controle van App bijwerken in de praktijk te testen.

## [1.38]
### Beveiliging
- App bijwerken controleert de download met de SHA-256-controlecode die GitHub bij het release-bestand geeft (`digest`, via `KH.shaUitDigest`). Klopt die niet of ontbreekt hij, dan wordt er niets geïnstalleerd.
- Doorverwijzingen bij het downloaden alleen naar `github.com` en `*.githubusercontent.com` (https).
- Oude gedownloade APK's worden opgeruimd bij het starten van de app en vóór een nieuwe download.
- Tests: 385 controles (5 nieuw voor `KH.shaUitDigest`).
- Berekeningen: ongewijzigd.

## [1.37.3]
### Gewijzigd
- Maaltijd: staat er één product in de maaltijd, dan gebruikt de kaart de volle breedte (`.kaartjes li:only-child`). Bij meerdere producten blijft het raster zoals het was.
- Zoekveld en invoervelden: na Toevoegen staat het zoekveld meteen klaar om verder te zoeken. Gaat het toetsenbord dicht, dan wordt het veld losgelaten (via `visualViewport`), zodat de blauwe focusrand verdwijnt.
- Berekeningen: ongewijzigd.

## [1.37.2]
### Gewijzigd (uiterlijk)
- Over deze app: makernaam ƒ€€r$oƒt in de huisstijl van de titel (ƒ€€r wit, $oƒt geel, zelfde dikke letter).

## [1.37.1]
### Gewijzigd (uiterlijk)
- Over deze app: maker op een eigen regel (naam groot, AlwaysConnected · © 2026 eronder).
- Bronnen in drie blokjes met kopje: Voedingswaarden, Maten en porties, Scannen. De tekst van de bronvermelding is niet veranderd.

## [1.37]
### Gewijzigd & verbeterd
- Cirkeldiagram: getal en "g koolhydraten" iets hoger en kleiner geplaatst, zodat ook 125,7 binnen de binnenring past.
- Recent gebruikt: staat nu direct als lijst op het maaltijdscherm (maximaal 5, `KH.RECENT_MAX`). Eén tik voegt het product toe met de vorige hoeveelheid (`voegToe`); als dat niet kan, opent het keuzescherm. Blijft bewaard na afsluiten.
- Volgorde maaltijdscherm: zoeken, totaalkaart (aantal producten, Kopieer, Leegmaken, Bewaar als gerecht), producten van de maaltijd, opslaan, en daaronder Recent gebruikt, Favorieten en Gerechten.
- Beveiliging: kortere uitleg.
- Back-up: toont nu "Laatste back-up" met datum en tijd, plus een uitklapbare lijst van wat er in een volledige back-up zit.
- Help: ingedeeld in drie groepen (Dagelijks gebruik, Gegevens en instellingen, Veiligheid).
- Navigatie: tandwiel bovenin wordt blauw gemarkeerd wanneer je in Instellingen of Help bent.
- Berekeningen: ongewijzigd (totalen worden met niet-afgeronde waarden berekend en pas aan het eind op één decimaal afgerond).

## [1.36]
### Toegevoegd & verbeterd
- Kopbalk: compacter met kleinere titel, logo en knop Plannen (op smalle schermen alleen icoon). Versienummer verplaatst naar Instellingen (App bijwerken en Over deze app).
- Maaltijd: zoekbalk bovenaan, lagere totaalkaart en kleinere ring (176 → 140 px), aantal producten bovenin de kaart en nieuwe knop Bewaar als gerecht. Leegmaken vraagt nog steeds om een tweede tik.
- Recent gebruikt: `KH.recentLijst`, `KH.zetRecent` (opslag `kh-recent`) met laatst gebruikte producten en hoeveelheden, aangevuld uit historie, zonder dubbele en zonder fotoschattingen.
- Producten: aantal eigen producten, filter Alles / ★ Favorieten (ook NEVO-favorieten), sorteren A-Z / Z-A, ster per product, + Maaltijd, Dupliceer (`KH.kopieProduct`, via controlescherm) en Verwijder (twee tikken). Notatie: 57 g KH / 100 g.
- Gerechten: totaal koolhydraten (`KH.gerechtTotaal`), + Maaltijd, Naam wijzigen en Verwijder. Lege state met knop Maak je eerste gerecht.
- Toevoegen: korte uitleg en drie knoppen naast elkaar (Zoek online, Lees etiket, Kies foto). Velden voor naam, merk, streepjescode, KH per 100 g, standaardportie en KH per portie (`KH.khPortie`). Concept blijft bewaard na herstart (`kh-formulier-concept`).
- Exporteren / importeren: alleen eigen producten of gerechten met bijbehorende producten exporteren. Terugzetten voegt samen (`KH.voegSamen`) zonder te vervangen; dubbele (zelfde id of streepjescode) worden overgeslagen.

## [1.35]
### Toegevoegd
- Automatisch zoeken naar updates (Instellingen > App bijwerken, standaard aan): bij opstarten, maximaal eens per 20 uur en alleen met internet.
- Nieuwe, gecontroleerde NEVO- en Portie-lijsten worden automatisch geïnstalleerd met melding in het logboek.
- Nieuwe app-versie toont een melding bovenin met Installeren en Later (installatie vereist altijd Android-bevestiging).
- Code: `automatischZoeken`, `zoekLijsten`, `installeerLijsten`, `zoekAppVersie` in `src/index.html`; opslag: `kh-update-auto`, `kh-update-laatst`.

## [1.34.1]
### Test
- Alleen een nieuw versienummer om App bijwerken in de praktijk te testen.

## [1.34]
### Toegevoegd
- App bijwerken in Instellingen: controleert de nieuwste GitHub-release (`releases/latest`), downloadt de APK en start de Android-installatie (`REQUEST_INSTALL_PACKAGES`).
- Eigen plugin AppBijwerken (`android/app/src/main/java/nl/koolhydratenteller/app/AppBijwerken.java`), accepteert alleen APK's uit de releases van deze repository.
- GitHub-workflow publiceert elke build op main als openbare release `v<versie>`.

## [1.33]
### Toegevoegd
- Lijsten bijwerken in de app: Zoek nieuwe lijsten haalt `data/nevo.json` en `data/portie.json` op van main via raw.githubusercontent.com.
- Voorafcontrole via `KH.controleerNevo` en `KH.controleerPortie`.
- Lokale lijsten (`lijst-nevo.json`, `lijst-portie.json`) winnen alleen als ze nieuwer zijn dan de APK (`KH.kiesLijst`).
- Let op: werkt alleen zolang de repository openbaar is.

## [1.32]
### Toegevoegd
- Mijn plannen: naast het hyperplan nu ook een eigen hypoplan. De knop in de kopbalk heet Plannen en opent een scherm met tabs Hypo (oranje streep) en Hyper.
- Link Mijn hypoplan toegevoegd bij het moment Hypo.
- Opslag: `kh-hypoplan` en `kh-hyperplan`; mee in de back-up als `hypoplan` en `hyperplan`.

## [1.31]
### Toegevoegd
- Mijn hyperplan: knop Hyper in de kopbalk om eigen instructies van het diabetesteam op te slaan (max. 4000 tekens, geen berekening of advies door de app).
- Opslag in `kh-hyperplan` en back-upveld `hyperplan`. Logboek bewaart alleen het aantal tekens.
- Versienummer klein onder de titel geplaatst.

## [1.30.2]
### Opgelost
- Donker thema: titel in de kopbalk, versienummer en tandwiel rustiger (gebroken wit, minder vet, gedempt geel).

## [1.30.1]
### Opgelost
- Donker thema: kopbalk en totaalkaart rustiger grijsblauw en zonder gloed.

## [1.30]
### Gewijzigd
- Blauw iets zachter en lichter gemaakt.
- Naam in app en Android-instellingen: Koolhydraten-Teller; onder het icoon: KH-Teller.
- Beleid: elke uitgegeven APK krijgt voortaan een uniek versienummer.

## [1.29]
### Gewijzigd (uiterlijk)
- Eigen stijl uit het logo: blauwe kopbalk/totaalkaart, logo in kopbalk, "Teller" in geel en ringkleuren uit het logo.
- Lokaal meegeleverd lettertype Nunito (`@fontsource-variable/nunito`, SIL Open Font License 1.1).

## [1.28]
### Toegevoegd
- Deel van de pan: hele pan invoeren (gewicht vóór koken), gaar gewicht van pan en eigen portie invullen. Ring en opgeslagen maaltijd rekenen om naar portie, terwijl de lijst de hele pan toont.
- Validatie tegen onvolledige invoer of portie zwaarder dan de pan.

## [1.27]
### Gewijzigd
- Eetmomenten vereenvoudigd naar Ontbijt, Lunch, Avondeten, Tussendoor en Hypo (oude Snack/Snoep blijven behouden en tellen mee bij Tussendoor).
- Hypo wordt apart getoond in historie en overzicht met korte oranje uitleg.

## [1.26]
### Toegevoegd
- Help in Instellingen (boven Over deze app) met inklapbare onderwerpen (blok `<div class="help">` in `src/index.html`).

## [1.25]
### Gewijzigd
- Compactere zoekresultaten en productlijsten.
- Zoekbalk blijft bovenaan plakken tijdens scrollen; Scan en Galerij als ronde icoonknoppen ernaast.

## [1.24]
### Gewijzigd
- Productdetail als volledig scherm met terugpijl, grote KH-weergave, eenheid/aantal onder elkaar en grote knop Toevoegen.
- Min- en plusknoppen voor aantal (`KH.stap` in `src/kh-core.js`).
- Wisselen van eenheid behoudt het gewicht (bijv. 2 snee → 70 g).
- Android-terugknop sluit eerst het productscherm.

## [1.23]
### Toegevoegd
- Momentknopjes bovenaan Maaltijd (vooraf gekozen op basis van de tijd).
- Zoekveld wordt na Toevoegen direct leeggemaakt.
- Zoekfilter: Alles, Mijn producten of Gerechten.
- Bronvermelding onder de productnaam (Algemeen (NEVO) of Eigen product).
- App is niet meer merkgebonden ("insulinepomp of insuline-app").

## [1.22]
### Gewijzigd
- Actieknoppen onderaan (Controleren, Leegmaken, Toevoegen, Annuleren, Klopt opslaan) compacter en rechts uitgelijnd.

## [1.21]
### Opgelost
- Bij Streepjescode staan Scan en Galerij onder het invulveld naast elkaar, zodat ze bij grotere lettergrootte niet buiten de rand vallen.

## [1.20]
### Gewijzigd (uiterlijk)
- Subtielere knoppen, rustiger groen, omlijnde secundaire knoppen en icoontjes bij fotoknoppen.

## [1.19]
### Gewijzigd (uiterlijk)
- Tabs onderin met icoontjes (verbergen tijdens typen).
- Totaal weergegeven in een gekleurde ring gekoppeld aan productkaartjes.
- Eigen SVG-icoontjes in `src/index.html`.

## [1.18]
### Toegevoegd & verbeterd
- Zoeken in gewone taal: zoals "brood per snee", "blikje cola" of "2 sneeën volkorenbrood" (`KH.leesVraag`, `KH.zoekScore`, `KH.maatUitVraag`).
- Betere sortering: product vooraan in de NEVO-naam weegt zwaarder; light/zero en dieetvarianten zakken tenzij expliciet gezocht.

## [1.17]
### Toegevoegd
- Maten uit Portie-online (RIVM): bij 2111 NEVO-producten (snee, stuks, blikje, glas, eetlepel, etc.).
- Dichtheid van het RIVM: gebruikt bij ml-omrekening (bijv. cola 1,00, melk 1,03); eigen schatting dient alleen als fallback.
- Overnemen als eigen product neemt maten in gram uit Portie-online mee.

## [1.16]
### Toegevoegd
- NEVO-dranken invullen in ml met eigen dichtheidsschatting (toont bijv. 250 ml ≈ 260 g en in historie 250 ml (260 g)).
- NEVO-bronvermelding volgens RIVM/CC BY 4.0.

## [1.15]
### Verbeterd
- Slimmer zoeken met relevantiescore (`KH.zoekScore` in `src/kh-core.js`): heel woord in naam, heel woord in synoniem, samengesteld woord, begin van woord.

## [1.14]
### Verbeterd
- Elke maaltijdregel bewaart of hij in gram of ml is (oude regels gelden als gram).
- Formulier en meldingen schakelen mee met g per 100 ml.
- Waarschuwing bij wisselen tussen gram en ml als er al eenheden zijn ingevuld.
- Waarschuwing en logboekmelding bij downgrade of back-up van een nieuwere versie.

## [1.13] & [1.12]
### Toegevoegd & verbeterd
- Dranken per 100 ml bijgehouden in etiket, Open Food Facts en formulier.
- Validatie bij terugzetten van back-up (foutieve maaltijdregels worden overgeslagen en geteld).
- Vingerafdrukscherm zonder dubbele tekst.
- Automatische Android-cloudback-up uitgeschakeld (`allowBackup="false"`, `res/xml/geen_backup.xml`).

## [1.11]
### Toegevoegd
- Offline etiket lezen via Google ML Kit tekstherkenning (altijd via controlescherm).
- Overige voedingswaarden (kcal, eiwit, vet, vezels).
- Waarschuwing bij rauwe/droge zetmeelproducten met knop naar bereide variant.
- Gemiddelde koolhydraten per eetmoment over week of maand.
- Eigen logo als app-icoon (`assets/logo-bron.png`, `scripts/maak-icoon.py`).
