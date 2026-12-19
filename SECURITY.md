# Beveiliging & release-aanbevelingen

Dit document beschrijft de belangrijkste beveiligings- en onderhoudspunten voor de Android-app, de automatische update-flow (`AppBijwerken.java`) en het sleutelbeheer.

## 1. Release-signing (debug-APK → release-APK)

- **Huidige situatie:** De APK die via GitHub Releases en App bijwerken wordt uitgedeeld is een `app-debug.apk`, ondertekend met een vaste sleutel via `KS_BASE64` en `KS_PASS`.
- **Advies:** Schakel voor bredere verspreiding over op `assembleRelease` met een dedicated release-keystore (zonder `android:debuggable="true"`).
- **Sleutelbeheer:** Bewaar de keystore en het wachtwoord op een veilige plek buiten GitHub (bijv. een wachtwoordmanager). Verlies je de keystore, dan kunnen bestaande gebruikers geen updates meer over de geïnstalleerde app heen zetten.

## 2. Integriteitscontrole in AppBijwerken

Omdat de app `REQUEST_INSTALL_PACKAGES` gebruikt om APK's te downloaden en de Android-installer te starten:

- **Broncontrole:** Houd strikte HTTPS-URL-validatie aan (alleen exacte GitHub-release-assets van `Alwaysconnected/koolhydraten-teller`, geen willekeurige redirects naar andere domeinen).
- **SHA-256-verificatie:** Voeg in de release-workflow een `.sha256`-bestand of digest-veld toe en verifieer in `AppBijwerken.java` de SHA-256-hash van de gedownloade APK vóórdat de installatie-intent wordt gestart.
- **Bestandsnaam & opslag:** Sla gedownloade APK's uitsluitend op in de eigen app-cachemap (`getCacheDir()` / FileProvider) en ruim oude APK's na installatie of bij opstarten op.
- **Openbaarheid:** Zowel App bijwerken (api.github.com) als Lijsten bijwerken (raw.githubusercontent.com) vereisen dat de repository openbaar is. Zet automatische update-checks netjes uit of geef een duidelijke foutmelding als de repo ooit privé wordt gezet.

**Stand sinds 1.38:** de app controleert de SHA-256-controlecode die GitHub bij elk release-bestand geeft (veld `digest`). Klopt de download niet, dan wordt hij verwijderd en niet geïnstalleerd. Doorverwijzingen zijn alleen toegestaan naar `github.com` en `*.githubusercontent.com` via https. Downloads staan in de cachemap (`update/`) en worden bij het starten van de app en vóór een nieuwe download opgeruimd.

- De beginadres moet beginnen met `https://github.com/Alwaysconnected/koolhydraten-teller/releases/download/` en eindigen op `.apk`.
- Ontbreekt de controlecode in de release, dan weigert de app de update (bewuste keuze: liever niet bijwerken dan ongecontroleerd installeren). Handmatig installeren via Releases blijft dan mogelijk.
- De overstap naar 1.38 zelf ging nog via de oude updater zonder controle; vanaf 1.38 geldt de controle voor elke volgende update (getest met 1.38.1).
- Vanaf 1.38 ruimt de app bij het starten van de app alle oude downloads op. Wordt de app opnieuw gestart terwijl de installatievraag van Android nog openstaat, dan kan het bestand al weg zijn; installeren lukt dan niet en je tikt opnieuw op Installeren.

## Play Protect en verificatie-ervaring

- **Google Play Protect:** Omdat APK-updates buiten de Google Play Store worden uitgerold, kan Android bij een nieuwe release een Play Protect-melding of scanvraag tonen. Dat komt door het ontbreken van Play Store-reputatie en niet door een falende SHA-256-controle.
- **Eerste praktijktest (1.38 → 1.38.1):** De update-flow via *App bijwerken* van `1.38` naar `1.38.1` is end-to-end getest; de release-digest kwam overeen en opende de Android-installatiedialoog. Dit bevestigt het geslaagde pad, niet automatisch dat een kunstmatige hash-mismatch of ontbrekende digest wordt geblokkeerd (dat is in 1.38.2 met unit tests afgedekt, zie hieronder). Ook 1.38.1 → 1.38.2 is daarna via App bijwerken gelukt.
- **Faalpad getest (1.38.2):** De controles (adres, host, SHA-256 met vergelijking in vaste tijd) zitten sinds 1.38.2 in een aparte helper, `UpdateControle.java`. `UpdateControleTest` (8 JUnit-tests) bewijst met unit tests dat een afwijkende of ontbrekende SHA-256, een ander adres of een andere host wordt geweigerd. Deze tests draaien bij elke build; faalt er één, dan wordt er niets uitgebracht.

## 3. Privacy & lokale opslag

- `allowBackup="false"` is ingeschakeld zodat gezondheids-/maaltijdgegevens niet stilzwijgend naar Google Drive worden gekopieerd.
- Bewaar geen gevoelige inhoud van het hypo-/hyperplan in het logboek (blijf alleen aantallen tekens loggen, zoals nu).
- Controleer bij export/import van back-ups altijd de structuur en versienummers voordat bestaande data wordt overschreven, en behoud de automatische lokale veiligheidskopie.

## 4. Kwetsbaarheid melden

Heb je een beveiligingsprobleem gevonden? Open bij voorkeur geen publiek issue met exploit-details, maar meld het rechtstreeks aan de beheerder van de repository.
