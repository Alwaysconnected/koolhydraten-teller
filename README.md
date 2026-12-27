# Koolhydraten-Teller

Android-app (Capacitor 8, HTML/JS) om koolhydraten te tellen als hulpmiddel bij het invoeren in een insulinepomp of insuline-app (welk merk maakt niet uit).

© 2026 ƒ€€r$oƒt · AlwaysConnected

> **Belangrijk:** Deze app telt alleen koolhydraten. Hij rekent geen insuline uit en geeft geen medisch advies. De insulinedosis bepaal je met je insulinepomp of insuline-app en je diabetesteam. Controleer waarden altijd met het etiket.

## Functies

- **Maaltijd samenstellen:** product zoeken (ook in gewone taal, zoals "2 sneeën volkorenbrood" of "blikje cola"), hoeveelheid kiezen in gram, ml, een RIVM-maat (Portie-online) of eigen eenheid. Inclusief *Deel van de pan* voor zelfgekookte gerechten.
- **Zoeken in NEVO:** 2328 algemene producten uit NEVO-online 2025/9.0 van het RIVM, inclusief gewone namen/synoniemen (bijv. "patat" vindt "Frites bereid gem").
- **Eigen producten & controle:** zelf toevoegen, dupliceren of streepjescode scannen. Elk nieuw of gewijzigd product gaat eerst langs het controlescherm "Klopt dit?".
- **Streepjescode scannen & Open Food Facts:** live met de camera (Google Play-services) of via een foto uit de galerij (fallback: foto maken). Onbekende codes worden optioneel opgezocht via Open Food Facts (API v2) — hiervoor is internet nodig.
- **Offline etiket lezen:** foto van de voedingswaardetabel lokaal uitlezen met Google ML Kit (altijd ter controle).
- **Historie & overzichten:** maaltijden met datum, tijd, moment (Ontbijt, Lunch, Avondeten, Tussendoor en Hypo) en een korte notitie. Dagtotalen, week- en maandoverzicht en gemiddelden per moment. Zoeken in de historie, een opgeslagen maaltijd aanpassen of opnieuw gebruiken, een verwijderde maaltijd 8 seconden lang terugzetten, en een overzicht delen als PDF of CSV.
- **Recent gebruikt, favorieten & gerechten:** veelgebruikte producten en vaste combinaties in één tik toevoegen.
- **Mijn plannen:** eigen Hypo- en Hyper-plan in stappen, met contactpersoon en belknop (alleen weergave van je eigen tekst, geen berekening of advies).
- **Snelkoppelingen:** icoon ingedrukt houden geeft Scannen en Mijn hypoplan.
- **Logboek:** overzicht van alles wat is toegevoegd, gewijzigd, verwijderd of opgeslagen.
- **Weergave:** automatisch (volgt de telefoon), licht of donker, te kiezen in Instellingen.
- **Menu (☰) bovenin:** Instellingen, Help en Over deze app, elk op een eigen scherm.
- **Instellingen & privacy:** optioneel profiel (naam), optionele biometrische/PIN-vergrendeling en handmatige back-up/export (alleen eigen producten, gerechten of volledige back-up) met veiligheidskopie vóór terugzetten. Een volledige back-up bevat ook plannen, notities, Recent gebruikt en de back-upherinnering (instelbaar: elke 7, 14 of 30 dagen, of uit). Automatische Android-cloudback-up staat uit (`allowBackup="false"`).
- **Updates:** optioneel automatisch zoeken via GitHub: bij elke start naar een nieuwe app-versie, en hooguit eens per 20 uur naar nieuwere NEVO-/Portie-lijsten. Een nieuwe app-versie wordt alleen geïnstalleerd als de SHA-256-controlesom klopt met die op GitHub.

Alle gegevens blijven op je telefoon. De app werkt offline, behalve voor Open Food Facts en het controleren/ophalen van updates.

## Verschil met de versie in Claude

De eerste versie is als web-app in Claude gemaakt en bevatte drie extra functies (etiket lezen via Claude, online opzoeken via Claude en bordfoto inschatten). In de Android-app staan die knoppen uit omdat er geen Claude-API wordt gebruikt. Online opzoeken gaat via Open Food Facts en offline etiket lezen via Google ML Kit.

## Installeren en bijwerken

### In de app zelf (vanaf 1.34)

Ga naar **Instellingen > App bijwerken**. Elke build op main wordt als openbare release (`v<versie>`) op GitHub geplaatst; de app haalt de update daar op. Android vraagt altijd zelf om bevestiging bij installeren.

### Handmatig

1. Ga naar **Actions** in deze repository en open de laatste geslaagde run van "APK bouwen" (of download de nieuwste APK bij **Releases**).
2. Download het artifact `koolhydraten-teller-apk` (zip), pak het uit en open `app-debug.apk`.
3. Sta installeren uit onbekende bronnen toe voor je browser of bestandsbeheerder.

> **Let op (signing):** Het is momenteel een debug-APK die vanaf versie 1.2 wordt ondertekend met een vaste sleutel (`KS_BASE64` en `KS_PASS` in repository-secrets). Een nieuwe versie installeer je over de oude heen zodat je gegevens behouden blijven. Zie [SECURITY.md](SECURITY.md) voor aanbevelingen over release-signing en sleutelbeheer.

Alle wijzigingen per versie staan in [CHANGELOG.md](CHANGELOG.md).

## Opbouw van het project

| Map / bestand | Wat |
|---|---|
| `src/index.html` | De app (scherm en werking) |
| `src/kh-core.js` | Rekenregels: koolhydraten, zoeken, controles, historie. Bewust los gehouden zodat het te testen is |
| `test/kh-core.test.js` | 496 controles op de rekenregels met nepdata (`npm test`); dit aantal hoort bij versie 1.49.1 |
| `test/browser/` | Schermtests in Chrome met nepdata, met een vaste datum: `npm run www` en daarna `npm run test:browser`. Draaien mee bij elke bouw |
| `testrapporten/` | Per versie wat er getest is en wat nog op de telefoon getest moet worden (vanaf 1.38.5) |
| `data/nevo.json` | NEVO-producten: code, naam, synoniem, koolhydraten per 100 g of 100 ml |
| `scripts/nevo_naar_json.py` | Zet een nieuw NEVO-bestand van het RIVM om naar `data/nevo.json` |
| `scripts/maak-icoon.py` | Tekent het app-icoon en opstartscherm (Python met Pillow) |
| `assets/icoon-1024.png` | Het app-icoon in groot formaat |
| `scripts/maak-www.js` | Zet de app-bestanden klaar in `www/` (samen met de scanner ZXing) |
| `android/` | Android-project (Capacitor 8) |
| `.github/workflows/apk.yml` | GitHub bouwt bij elke wijziging de APK |

Techniek: de app is HTML en JavaScript, verpakt met [Capacitor](https://capacitorjs.com) als Android-app. Streepjescodes worden gelezen met [ZXing](https://github.com/zxing-js/library), dat in de app zelf zit.

## Versienummer

Het versienummer staat op één plek: `version` in `package.json`. Het verschijnt in de app (rechtsboven en onderaan) en wordt ook het versienummer van de APK. Hoog het bij elke nieuwe versie op, anders kan Android de update niet over de oude heen installeren.

Welk deel ophogen:

| Soort wijziging | Voorbeeld | Nummer |
|---|---|---|
| Nieuwe functie of duidelijk ander uiterlijk | deel van de pan, eigen stijl | middelste: 1.30 → **1.31** |
| Kleine aanpassing of reparatie | kleur iets zachter, tekst verbeterd, foutje opgelost | laatste: 1.30 → **1.30.1** |

Elke APK die wordt uitgegeven krijgt een eigen nummer; hetzelfde nummer wordt nooit twee keer gebruikt. Het APK-versienummer (versionCode) is groot × 10000 + midden × 100 + klein, dus 1.30.1 = 13001 en is hoger dan 1.30 (13000).

## Werkwijze bij wijzigingen

1. Grotere wijzigingen eerst op een aparte tak (bijvoorbeeld `versie-145`). Alles wat op `main` komt, wordt meteen een openbare release.
2. Testen met nepdata: `npm test` moet slagen, plus de schermtests in de browser. Wat getest is staat in `testrapporten/v<versie>.md`.
3. Pas na akkoord naar `main`. GitHub bouwt de APK; installeer die en test met echte producten.
4. Pas daarna de volgende stap.

Zelf lokaal bouwen (alleen nodig zonder GitHub): Node 22, JDK 21 en de Android SDK, dan `npm ci`, `npm run sync` en in `android/` het commando `./gradlew assembleDebug`.

## Belangrijke keuzes

- **Geen insulineberekening.** Een rekenfout in insuline kan gevaarlijk zijn. Daarvoor zijn de pomp of de insuline-app er.
- **Koolhydraten rekent de app zelf uit**, nooit Claude. Ook bij de bordfoto noemt Claude alleen wat er op het bord ligt en hoeveel gram dat geschat is; de app rekent met NEVO.
- **Alles gaat langs controle.** Nieuwe of gewijzigde producten via het scherm "Klopt dit?", een bordfoto pas na een vinkje. Schattingen blijven in historie en logboek als schatting zichtbaar.
- **NEVO-waarden worden niet gewijzigd.** Wel kun je NEVO-dranken in ml invullen: NEVO geeft dranken per 100 g, de app rekent ml om naar gram met een eigen schatting van het soortelijk gewicht (tabel `KH.DICHTHEID` in `src/kh-core.js`, bijvoorbeeld cola met suiker 1,04 g/ml, melk 1,03, bier 1,01, wijn 0,99). Die schatting is van deze app, niet van het RIVM, en staat zo in de app vermeld. Onverdunde siroop en advocaat krijgen geen ml-keuze, omdat het gewicht per ml daar te onzeker is. Wil je eenheden bij een NEVO-product, dan neem je het over als eigen product.

## Rekenregels en `kh-core.js`

`src/kh-core.js` bevat de rekenregels, maar ook andere hulpfuncties: zoeken, controles, back-up, plannen, PDF en CSV. Daarom verandert het bestand bij veel nieuwe versies, ook als de berekeningen gelijk blijven.

Toestand bij 1.45 ten opzichte van 1.37.3:
- **Rekenfuncties ongewijzigd:** koolhydraten per hoeveelheid, omrekenen naar gram, totalen, afronden en deel van de pan zijn niet aangepast.
- **Bijgekomen:** 20 nieuwe functies, onder andere voor plannen, back-up en herinnering, notities, delen als PDF of CSV, zoeken in de historie, de SHA-256-controle en (1.45) `KH.zonderDubbel` voor dubbele zoekresultaten (vergelijkt naam zonder hoofdletters, accenten en dubbele spaties, koolhydraten en basis g/ml).
- **Vervangen:** 2 regels in de back-up, zodat ook de plannen in stappen worden meegenomen.
- **Raakt aan rekenen, maar verandert geen uitkomst:** `KH.hoeveelheidGoed` (1.38) weigert hoeveelheden boven 5 kg. `KH.ontschaal` (1.40) rekent bij het aanpassen van een maaltijd met deel van de pan de portie terug naar de hele pan, met dezelfde bestaande deelfactor.
- **Tests:** de 454 rekentests van vóór 1.44 geven nog precies dezelfde uitkomst; er zijn er 24 bijgekomen (478 bij 1.45.2).

Staat in de changelog "Berekeningen: ongewijzigd", dan gaat dat over de uitkomsten van de berekeningen, niet over het hele bestand.

## Open Food Facts

Gegevens van Open Food Facts worden door gebruikers bijgehouden en kunnen fouten bevatten. Daarom gaat elk gevonden product langs het controlescherm met de melding waar de waarden vandaan komen. De app vraagt alleen het product op dat je scant (API v2, met een eigen User-Agent zoals Open Food Facts vraagt). Bij dranken geeft Open Food Facts meestal de waarde per 100 ml; de app meldt dat dan.

## Portie-online (maten)

Portie-online versie 2.1 (01-12-2026), RIVM, Bilthoven.

Maten zoals snee, stuks, glas en eetlepel komen uit Portie-online van het RIVM, gekoppeld aan NEVO via de NEVO-code (2112 NEVO-producten, 8350 maten). Ook de dichtheid (gram per ml) komt daaruit; die gaat voor de eigen schatting van de app. Volgens de voorwaarden van het RIVM mag Portie-online alleen ongewijzigd en met bron en versienummer gebruikt worden: de hoeveelheden staan ongewijzigd in `data/portie.json`. Maten zonder NEVO-code (1846) zijn niet te koppelen en vallen weg.

Bijwerken: `python3 scripts/portie_ophalen.py data/portie-bron` (haalt per voedingsmiddelengroep de lijsten Maten en Dichtheid op, zoals "Download deze lijst" op de site) en daarna `python3 scripts/portie_naar_json.py data/portie-bron data/portie.json "<versie>"`.

## NEVO-online en bronvermelding

Nederlands Voedingsstoffenbestand, NEVO-online versie 2025/9.0, Rijksinstituut voor Volksgezondheid en Milieu (RIVM). Licentie: CC BY 4.0.

Gebaseerd op gegevens van NEVO-online versie 2025/9.0, RIVM, Bilthoven en andere gegevens.

Aanvulling door deze app (geen RIVM-gegevens): dranken kun je ook in ml invullen; de app rekent ml om naar gram met een eigen schatting van het soortelijk gewicht. De NEVO-waarden zelf zijn niet gewijzigd.

**Twee voorwaardendocumenten van het RIVM.** In de download zit "Copyright & disclaimer NEVO 2025" (versie 11 december 2026): licentie **CC BY 4.0**. Op rivm.nl staat ook "Voorwaarden voor gebruik NEVO-online 2025 databestand": NEVO-waarden niet wijzigen, aanvullingen alleen als duidelijk is dat het aanvullingen zijn, bronvermelding "Gebaseerd op gegevens van NEVO-online versie 2025/9.0, RIVM, Bilthoven en andere gegevens", en geen geld vragen voor de gegevens. De app voldoet aan allebei: de NEVO-waarden blijven ongewijzigd, de ml-omrekening staat los en is als eigen aanvulling vermeld, en beide bronvermeldingen staan erin. Een nieuwe versie download je zelf via de site van het RIVM en zet je om met:

```
python3 scripts/nevo_naar_json.py NEVO2025_v9.0.csv data/nevo.json "2025/9.0"
```

Zet daarna `data/nevo.json` (en eventueel `data/portie.json`) op `main`. De app haalt hem dan op bij Instellingen > *Lijsten NEVO en Portie* > *Zoek nieuwe lijsten* (zie Nieuw in 1.33). Zorg dat `versie` in het bestand hoger is dan de vorige, anders ziet de app hem niet als nieuw.

## Nieuw in 1.11

- **Etiket lezen zonder internet**: foto van de voedingswaardetabel wordt op de telefoon gelezen (Google ML Kit tekstherkenning). Je controleert de waarden altijd zelf op het controlescherm.
- **Overige voedingswaarden** (kcal, eiwit, vet, vezels): uit NEVO, Open Food Facts of het etiket; optioneel in het formulier.
- **Rauw of bereid**: waarschuwing bij rauwe/droge zetmeelproducten, met een knop om de bereide variant te zoeken.
- **Per moment**: gemiddelde koolhydraten per ontbijt, lunch, avondeten enz. over week of maand.
- **Eigen logo** als app-icoon (bron: `assets/logo-bron.png`, opnieuw maken met `python3 scripts/maak-icoon.py`).

## Nieuw in 1.12 en 1.13

- Dranken worden per 100 ml bijgehouden (etiket, Open Food Facts en formulier); het controlescherm toont dan ml.
- Back-up terugzetten controleert elke maaltijdregel; een maaltijd die niet klopt wordt overgeslagen en geteld.
- Vingerafdrukscherm zonder dubbele tekst.
- **Geen automatische Android-back-up** (`allowBackup="false"`, `res/xml/geen_backup.xml`): gegevens blijven op de telefoon en gaan niet ongemerkt naar het Google-account. Back-up maak je zelf via Instellingen > Back-up in de app.

## Nieuw in 1.14 (alleen verbeteringen, geen nieuwe functies)

- **Dranken in historie en logboek in ml**: elke maaltijdregel bewaart nu of hij in gram of ml is. Historie, logboek en gerechten tonen de juiste eenheid. Oude maaltijden zonder deze informatie worden als gram getoond.
- **Formulier schakelt mee met ml**: de uitleg bij eenheden, het invulveld per eenheid, de toelichting bij overige voedingswaarden en de foutmeldingen spreken over ml als je "g per 100 ml" kiest.
- **Wisselen tussen gram en ml**: zijn er al eenheden ingevuld, dan vraagt de app die te controleren. De app rekent niet om, omdat gram en milliliter niet altijd gelijk zijn. Op het controlescherm staat dezelfde waarschuwing als de basis van een bestaand product verandert.
- **Oudere versie over een nieuwere?** Android weigert dat normaal (het versienummer voor Android, `versionCode`, gaat elke versie omhoog: 1.14 = 11400). Gebeurt het toch (bijvoorbeeld na verwijderen en opnieuw installeren), dan toont de app vanaf 1.14 een waarschuwing en noteert dit in het logboek. Ook een back-up van een nieuwere versie geeft een waarschuwing bij terugzetten.

## Nieuw in 1.15

- **Slimmer zoeken**: resultaten staan op volgorde van hoe goed ze passen, eigen producten en NEVO door elkaar. Een heel woord in de naam telt het zwaarst, dan een heel woord in de andere naam (zo vindt "cola" de NEVO-frisdrank met andere naam "Cola" en niet eerst chocolade), dan een samengesteld woord dat op de zoekterm eindigt (tarwebrood bij "brood"), dan het begin van een woord. Gemiddelde producten ("gem") gaan iets voor; rauw of onbereid zakt, tenzij je daar zelf op zoekt. Uitleg staat bij `KH.zoekScore` in `src/kh-core.js`.

## Nieuw in 1.16

- **Dranken uit NEVO in ml**: kies bij een NEVO-drank "ml". De app rekent om naar gram met een eigen schatting van het gewicht per ml (zie hierboven bij NEVO-waarden). In het keuzescherm staat de schatting erbij, bijvoorbeeld "250 ml ≈ 260 g". Historie en logboek tonen beide: "250 ml (260 g)".
- **Bronvermelding NEVO** zoals het RIVM die vraagt (CC BY 4.0), met de aanpassing door deze app.

## Nieuw in 1.17

- **Maten uit Portie-online (RIVM)**: bij 2111 NEVO-producten kies je nu een maat zoals snee, stuks, blikje, glas of eetlepel. De app kiest vooraf een gewone maat (bijvoorbeeld snee) en toont hoeveel gram dat is.
- **Dichtheid van het RIVM**: voor ml gebruikt de app nu de dichtheid uit Portie-online (bijvoorbeeld cola 1,00, melk 1,03). Alleen als het RIVM er geen heeft, gebruikt de app nog de eigen schatting, en dat staat er dan bij.
- **Overnemen als eigen product** neemt de maten in gram uit Portie-online alvast mee.

## Nieuw in 1.18

- **Zoeken in gewone taal**: "brood per snee", "blikje cola", "opscheplepel rijst" of "2 sneeën volkorenbrood" werken nu. Woorden als per/een/de tellen niet mee, een getal wordt het aantal, en een woord dat een maat van het product is (snee, blikje, glas, opscheplepel) wordt in het keuzescherm alvast gekozen. Uitleg bij `KH.leesVraag`, `KH.zoekScore` en `KH.maatUitVraag` in `src/kh-core.js`.
- **Betere volgorde**: het product vooraan in de NEVO-naam telt zwaarder dan de toelichting erachter ("Tosti … v volkoren brood" is geen brood). Light/zero en speciale varianten (glutenvrij, natriumarm) komen pas bovenaan als je daar zelf om vraagt, zodat bij "cola" gewone cola bovenaan staat en niet 0 g.

## Nieuw in 1.19 (uiterlijk)

- **Tabs onderin** met icoontjes, makkelijk met je duim. Tijdens typen verdwijnt de balk, zodat hij niet boven het toetsenbord hangt.
- **Totaal in een ring**: elk product is een gekleurd stuk van de ring, in dezelfde kleur als zijn kaartje eronder.
- **Producten als kaartjes** met naam, hoeveelheid en koolhydraten.
- **Icoontjes** bij zoeken, scannen, galerij, kopiëren, leegmaken en opslaan; rondere kaarten en meer ruimte. De icoontjes zijn eigen tekeningen (SVG in `src/index.html`).

## Nieuw in 1.20 (uiterlijk)

- **Subtieler**: knoppen en invulvelden iets kleiner, de hoofdknop een rustiger groen, tweede knoppen (Leegmaken, Annuleren) als lichte omlijnde knop. Het blok "Open Food Facts / etiket" is een gewone kaart met een groen randje in plaats van een groot groen vlak. Fotoknoppen hebben overal een icoontje.

## Nieuw in 1.21

- Bij Streepjescode staan Scan en Galerij nu onder het invulveld, naast elkaar. Eerder vielen de knoppen buiten hun rand bij grotere letters.

## Nieuw in 1.22

- Actieknoppen onderaan (Controleren, Leegmaken, Toevoegen, Annuleren, Klopt opslaan) zijn compact en staan rechts. De tweede knop is alleen tekst.

## Nieuw in 1.23 (ideeën uit de Eetmeter)

- **Moment bovenaan**: Ontbijt, Lunch, Avondeten, Snack, Tussendoor en Snoep als knopjes bovenaan Maaltijd. Vooraf gekozen op de tijd; kies je zelf, dan blijft dat staan tot je opslaat.
- **Volgend product**: na Toevoegen is het zoekveld leeg en meteen klaar om het volgende product te typen.
- **Filter bij zoeken**: Alles, Mijn producten of Gerechten. Een gerecht tikken voegt het hele gerecht toe.
- **Bron onder de naam**: Algemeen (NEVO) of Eigen product, met merk of andere naam erachter.
- **Niet merkgebonden**: de app noemt geen pompmerk meer ("insulinepomp of insuline-app").

## Nieuw in 1.24 (stap 1 van het layoutvoorstel)

- **Productdetail als volledig scherm** in plaats van een paneel onderin: bovenaan een balk met terugpijl, dan de productnaam en de bron, een kaart met de koolhydraten groot ("27,3 g"), wat je kiest in gewone woorden ("2 snee = 70 g"), koolhydraten per 100 g en de overige voedingswaarden voor die hoeveelheid. Daaronder Eenheid en Aantal onder elkaar, en onderaan een grote knop Toevoegen.
- **Aantal met min- en plusknoppen**: gram en ml per 10, maten (snee, glas…) per 1, onder de 1 per halve (`KH.stap` in `src/kh-core.js`). Het toetsenbord gaat niet meer vanzelf open; tik op het getal om het te typen.
- **Andere eenheid kiezen houdt het gewicht gelijk**: van 2 snee naar gram wordt 70 gram.
- **Terugknop van Android** sluit eerst het productscherm.
- Kleuren en uitstraling zijn niet veranderd.

## Nieuw in 1.25 (stap 2 van het layoutvoorstel)

- **Compactere lijsten**: minder ruimte per regel in de zoekresultaten en bij Mijn producten; de productnaam duidelijk, de bron (Algemeen (NEVO) of Eigen product) kleiner en rustiger. Dunne scheidingslijnen blijven.
- **Zoekbalk blijft bovenaan** tijdens het scrollen, bij Maaltijd (met de filterknopjes eronder) en bij Mijn producten. Scan en Galerij staan als ronde icoonknoppen naast het zoekveld.

## Nieuw in 1.26

- **Help** in Instellingen (boven "Over deze app"), met inklapbare onderwerpen: zoeken en toevoegen; maten, ml en rauw of gekookt; nieuw product toevoegen; maaltijd, gerechten en historie; back-up; vergrendelen en je naam; veilig gebruik. De tekst staat in `src/index.html` (blok `<div class="help">`); pas die aan als de werking van de app verandert.

## Nieuw in 1.27

- **Momenten**: Ontbijt, Lunch, Avondeten, Tussendoor en **Hypo** (was: ook Snack en Snoep, die overlapten). Oude maaltijden met Snack of Snoep blijven zoals ze zijn opgeslagen en tellen in het overzicht bij Tussendoor.
- **Hypo** is voor koolhydraten om een lage suiker op te vangen: apart in historie en overzicht, met een korte uitleg in oranje. De app geeft geen advies over invullen bij de pomp; dat bespreek je met je diabetesteam.

## Nieuw in 1.28

- **Deel van de pan**: zelf gekookt en je eet een deel? Zet alles wat in de pan ging in de maaltijd (gewicht vóór het koken), weeg de hele pan gaar en je portie, en vul die in bij *Ik eet een deel van de pan*. De ring toont dan je portie: koolhydraten van de pan × portie ÷ gewicht pan.
- De lijst blijft de hele pan, zodat je die kunt controleren en als gerecht kunt bewaren. Bij opslaan gaan de omgerekende hoeveelheden de historie in, met een regel "Portie 333 g van een pan van 1000 g".
- Controles: portie zwaarder dan de pan of een half ingevulde pan wordt niet opgeslagen; de app meldt dan dat het nog de hele pan is.

## Nieuw in 1.29 (uiterlijk)

- **Eigen stijl uit het logo**: blauwe kopbalk en totaalkaart met de kleurverloop van het logo, het logo in de kopbalk, "Koolhydraten-Teller" met Teller in geel, en de ringkleuren uit het logo (pasta-geel, blad-groen, appel-rood …).
- **Letter Nunito**: ronde, stevige letter zoals in het logo. Zit in de app zelf (werkt zonder internet). Bron: `@fontsource-variable/nunito`, licentie SIL Open Font License 1.1, gratis te gebruiken en mee te leveren.
- Alleen uiterlijk: rekenregels en opgeslagen gegevens zijn niet veranderd.

## Nieuw in 1.30

- Blauw iets zachter en lichter gemaakt (feedback: te fel).
- **Naam**: in de app en bij Android-instellingen heet hij **Koolhydraten-Teller**; onder het icoon staat **KH-Teller**, omdat de lange naam daar niet past (`title_activity_main` in `android/app/src/main/res/values/strings.xml`).
- Eerder was deze aanpassing ook als 1.29 uitgegeven; vanaf nu krijgt elke uitgegeven APK een eigen nummer.

## 1.30.1 (fix)

- Donker thema: kopbalk en totaalkaart rustiger grijsblauw en zonder gloed, zodat ze op zwart minder uitspringen. Licht thema onveranderd.

## 1.30.2 (fix)

- Donker thema: titel in de kopbalk rustiger (gebroken wit, iets minder vet, gedempt geel), net als versienummer en tandwiel. Licht thema onveranderd.

## Nieuw in 1.31

- **Mijn hyperplan**: knop **Hyper** in de kopbalk opent een eigen scherm. Daar typ je de stappen die je van je diabetesteam hebt gekregen voor een te hoge bloedsuiker (maximaal 4000 tekens). De app toont alleen die tekst: geen berekening, geen dosis, geen eigen advies.
- Het plan staat op de telefoon (`kh-hyperplan`) en gaat mee in de back-up (veld `hyperplan`). Een oudere back-up zonder plan laat het plan op de telefoon staan.
- Opslaan en leegmaken komen in het logboek (alleen het aantal tekens, niet de tekst).
- Versienummer staat nu klein onder de titel, zodat de knop Hyper erbij past. Op smalle schermen is de knop alleen een icoon.

## Nieuw in 1.32

- **Mijn plannen**: naast het hyperplan nu ook een eigen **hypoplan**. De knop in de kopbalk heet nu **Plannen** en opent een scherm met twee tabs: *Hypo (te laag)* en *Hyper (te hoog)*. Het hypoplan heeft een oranje streep.
- De oranje uitleg bij het moment Hypo blijft staan, met daarachter de link **Mijn hypoplan**.
- Opslag op de telefoon: `kh-hypoplan` en `kh-hyperplan`. In de back-up: velden `hypoplan` en `hyperplan`. Een oudere back-up zonder zo'n veld laat dat plan op de telefoon staan.
- Ook hier: de app toont alleen de eigen tekst van de gebruiker en geeft zelf geen advies.

## Nieuw in 1.33

- **Lijsten bijwerken in de app**: bij Instellingen staat *Lijsten NEVO en Portie* met de versies die nu in gebruik zijn. *Zoek nieuwe lijsten* haalt `data/nevo.json` en `data/portie.json` op van `main` in deze repository (raw.githubusercontent.com). Is de versie hoger, dan toont de app de nieuwe versie en het aantal producten; pas na *Bijwerken* wordt hij gebruikt.
- **Controle vooraf** (`KH.controleerNevo`, `KH.controleerPortie`): een lijst zonder versie, met minder dan 1000 producten of met veel onbruikbare regels wordt niet gebruikt.
- De nieuwe lijst staat op de telefoon (`lijst-nevo.json`, `lijst-portie.json` in de app-map) en wordt alleen gebruikt als hij nieuwer is dan de lijst in de APK (`KH.kiesLijst`). Na een app-update met een nieuwere lijst wint dus vanzelf de APK.
- Eigen producten, maaltijden en historie veranderen niet. Bijwerken komt in het logboek.
- **Let op**: dit werkt alleen zolang de repository openbaar is. Bij een privé-repository kan de app de lijst niet ophalen.

## Nieuw in 1.34

- **App bijwerken** bij Instellingen: *Zoek nieuwe versie* kijkt naar de nieuwste release op GitHub (`api.github.com/.../releases/latest`). Is die nieuwer, dan downloadt *Installeren* de APK en start de installatie van Android. Android vraagt altijd zelf om bevestiging.
- De eerste keer moet de app toestemming krijgen om apps te installeren (*Toestemming geven* opent die instelling). Daarvoor staat `REQUEST_INSTALL_PACKAGES` in het manifest.
- Downloaden en installeren doet de eigen plugin `AppBijwerken` (`android/app/src/main/java/nl/koolhydratenteller/app/AppBijwerken.java`). Die accepteert alleen APK's van de releases van deze repository.
- De workflow zet na elke build de APK als openbare release `v<versie>` klaar. Er staan geen gegevens van de gebruiker in de APK.

## 1.34.1 (test)

- Alleen een nieuw versienummer, om *App bijwerken* in de praktijk te testen.

## Nieuw in 1.35

- **Automatisch zoeken naar updates** (Instellingen > App bijwerken, standaard aan): bij opstarten, hooguit eens per 20 uur en alleen met internet.
  - **Lijsten** NEVO en Portie die door de controle komen en nieuwer zijn, installeert de app zelf. Hij meldt dat kort en zet het in het logboek ("Lijst bijgewerkt (automatisch)").
  - **Nieuwe app-versie**: bovenin verschijnt een melding met *Installeren* en *Later*. Installeren zelf moet je altijd bij Android bevestigen; stil installeren kan Android niet.
- Code: `automatischZoeken`, `zoekLijsten`, `installeerLijsten`, `zoekAppVersie` in `src/index.html`. Opslag: `kh-update-auto`, `kh-update-laatst`.

## Nieuw in 1.36 (layout en gebruiksgemak)

- **Kopbalk compacter**: kleinere titel en logo, knop Plannen kleiner (op smalle schermen alleen het icoon). Het versienummer staat nu bij Instellingen (App bijwerken en Over deze app).
- **Maaltijd**: zoekbalk bovenaan, totaalkaart lager en ring kleiner (176 → 140 px). Bovenin de kaart het aantal producten. Nieuwe knop **Bewaar als gerecht**. Leegmaken vraagt nog steeds om een tweede tik.
- **Recent gebruikt** (`KH.recentLijst`, `KH.zetRecent`, opslag `kh-recent`): laatst gebruikte producten met hun hoeveelheid, aangevuld uit de historie, zonder dubbele en zonder fotoschattingen.
- **Producten**: aantal eigen producten, filter Alles of ★ Favorieten (ook NEVO-favorieten), sorteren A-Z of Z-A, ster per product, *+ Maaltijd*, *Dupliceer* (`KH.kopieProduct`, gaat langs het controlescherm) en *Verwijder* (twee tikken). Notatie "57 g KH / 100 g".
- **Gerechten**: totaal koolhydraten (`KH.gerechtTotaal`), *+ Maaltijd*, *Naam wijzigen* en *Verwijder*. Leeg: "Je hebt nog geen gerechten opgeslagen." met knop *Maak je eerste gerecht*.
- **Toevoegen**: korte uitleg en drie knoppen naast elkaar (Zoek online, Lees etiket, Kies foto). Velden: productnaam, merk, streepjescode, koolhydraten per 100 g, **standaardportie** en daaronder de koolhydraten per portie (`KH.khPortie` = per 100 × portie / 100). De portie wordt bewaard als eenheid "portie". Een half ingevuld formulier blijft bewaard na herstarten (`kh-formulier-concept`).
- **Exporteren** bij Instellingen > Back-up: alleen eigen producten, of gerechten met de eigen producten die erin zitten. Terugzetten van zo'n bestand **voegt toe** (`KH.voegSamen`): niets wordt vervangen, dubbele (zelfde id of streepjescode) worden overgeslagen.
- Rekenregels voor koolhydraten zijn niet veranderd.

## Nieuw in 1.37 (afwerking)

- **Cirkel**: getal en "g koolhydraten" als geheel iets hoger en kleiner, zodat ook 125,7 binnen de binnenring past.
- **Recent gebruikt** staat direct op het maaltijdscherm als lijst (maximaal 5, `KH.RECENT_MAX`). Eén tik voegt het product toe met de hoeveelheid van de vorige keer (`voegToe`); kan dat niet, dan opent het keuzescherm. Blijft bewaard na afsluiten.
- Volgorde maaltijdscherm: zoeken, totaalkaart (aantal producten, Kopieer, Leegmaken, Bewaar als gerecht), producten van de maaltijd, opslaan, en daaronder Recent gebruikt, Favorieten en Gerechten.
- **Beveiliging**: kortere uitleg.
- **Back-up**: "Laatste back-up" met datum en tijd, en een uitklapbare lijst wat er in een volledige back-up zit.
- **Help** in drie groepen: Dagelijks gebruik, Gegevens en instellingen, Veiligheid.
- **Tandwiel** bovenin is blauw gemarkeerd als je in Instellingen of Help bent.
- Berekeningen ongewijzigd: totalen worden met niet-afgeronde waarden berekend en pas aan het eind op één decimaal afgerond.

## Vanaf 1.38

Wat er per versie nieuw is, staat in [CHANGELOG.md](CHANGELOG.md), met een testrapport per versie in `testrapporten/`.
