# Rabatt Ratten

Angebotsfinder für Supermarkt-Aktionspreise. Die Seite besteht nur aus Dateien (kein Server nötig) und sortiert jeden Morgen abgelaufene Angebote selbst aus.

## Woher die Angebote kommen
Die Seite zeigt nur **bundesweite Wochenangebote** (gültig in jeder Filiale einer Kette), die du in `daten/eigene-angebote.json` einträgst. Quelle sind die offiziellen Angebotsseiten der Händler (z. B. lidl.de, aldi-nord.de, aldi-sued.de). Du überträgst nur Tatsachen in eigenen Worten: Produkt, Menge, Preis, Normalpreis, Gültigkeit, Kette. Keine Texte und keine Bilder der Händler kopieren, und lieber eine Auswahl der besten Angebote (10–20 pro Kette) als den ganzen Prospekt.

Wöchentlicher Ablauf (ca. 30 Minuten, am besten montags): Angebotsseiten ansehen, im Werkzeug `werkzeug/angebote-eintragen.html` die alten Angebote mit „Abgelaufene entfernen“ löschen, neue eintragen, Datei bei GitHub hochladen.

Die früheren Open-Prices-Daten (einzelne Preise aus bestimmten Filialen) sind ausgeschaltet. Einschalten: in `skripte/aktualisieren.mjs` bei `openPrices` `true` eintragen.

Nicht erlaubt und deshalb nicht eingebaut: automatisches Auslesen von Händler- oder Prospektseiten (REWE, Lidl, kaufDA usw. haben keine offene Schnittstelle, ihre Nutzungsbedingungen verbieten das) und das Kopieren von Prospektbildern.

## Einrichten (einmalig, kostenlos, ca. 15 Minuten)
1. Auf **github.com** ein kostenloses Konto anlegen.
2. Oben rechts **+ → New repository**. Name `angebotsradar`, **Public** auswählen (GitHub Pages ist nur für öffentliche Repositorys kostenlos), sonst nichts anhaken, **Create repository**.
3. Auf der neuen Seite **uploading an existing file** anklicken und den **Inhalt** des entpackten Ordners `angebotsradar` hineinziehen (alle Dateien und Ordner, auch `.github`). Unten **Commit changes**.
   Tipp: Falls Windows den Ordner `.github` nicht anzeigt, im Explorer unter **Ansicht → Einblenden → Ausgeblendete Elemente** einschalten.
   Prüfe danach, ob im Repository der Ordner `.github/workflows` zu sehen ist. Falls nicht: **Add file → Create new file**, als Namen `.github/workflows/aktualisieren.yml` eintippen, den Inhalt der gleichnamigen Datei hineinkopieren und **Commit changes**.
4. **Settings → Pages**: Bei „Source“ **GitHub Actions** auswählen.
5. **Actions** → links **Angebote aktualisieren** → **Run workflow**. Nach 1–2 Minuten ist die Seite online unter `https://DEIN-NAME.github.io/angebotsradar/`.

Ab dann läuft alles allein: jeden Morgen werden abgelaufene Angebote aussortiert, und jede hochgeladene Änderung erscheint nach ca. 1 Minute.

## Ortssuche und Umkreis
Besucher geben oben unter „Wo kaufst du ein?“ ihren Ort oder ihre Postleitzahl ein und wählen den Umkreis (2 bis 50 km) oder tippen „Mein Standort“. Dann sehen sie nur Angebote von Ketten, die im Umkreis eine Filiale haben, mit der Entfernung zur nächsten Filiale.
- Die Filialliste (`daten/maerkte.js`) kommt aus **OpenStreetMap** (frei, Lizenz ODbL) und enthält alle eingetragenen Filialen von Lidl, Aldi Nord, Aldi Süd, Edeka, REWE, Netto, Penny, Kaufland und famila in Deutschland. Die Automatik erneuert sie einmal pro Woche selbst (`skripte/maerkte.mjs`). Im Paket ist zunächst nur die Gegend um Itzehoe enthalten. Beim ersten Lauf auf GitHub (Actions → Run workflow) wird ganz Deutschland geladen.
- Fehlt ein Markt (in OpenStreetMap nicht oder unvollständig eingetragen, z. B. famila Itzehoe), trag ihn in `daten/eigene-maerkte.json` ein: Kette, Straße, PLZ, Ort, lat, lon. Er wird bei jedem Lauf übernommen.
- Jede Postleitzahl und jeden Ort findet die Seite über die Ortsliste `daten/orte.js` (aus GeoNames, CC BY 4.0). Die Automatik lädt sie beim ersten Lauf und dann am 1. jedes Monats neu. Nur wenn ein Ort dort fehlt, fragt die Seite die Ortssuche von OpenStreetMap (Nominatim). Das steht in der Datenschutzerklärung.
- In der Claude-Vorschau sind „Mein Standort“ und die Ortssuche im Internet gesperrt. Dort klappt die Suche nur mit Orten aus der vorläufigen Liste rund um Itzehoe. Online klappt alles.
- Bundesweite Angebote (Lidl, Aldi) erscheinen überall, wo die Kette eine Filiale im Umkreis hat. Regionale Angebote (Edeka, REWE, Netto, Kaufland, famila) erscheinen nur, wenn das geprüfte Gebiet in der Nähe liegt. Ein neues Gebiet trägst du in `index.html` bei `GEBIETE` mit Mittelpunkt und Radius ein und nutzt denselben Namen im Feld ort der Angebote.

## Eigene Angebote eintragen
1. `werkzeug/angebote-eintragen.html` auf deinem PC per Doppelklick öffnen (oder online unter `.../angebotsradar/werkzeug/angebote-eintragen.html`).
2. Mit **Datei öffnen** deine aktuelle `daten/eigene-angebote.json` laden, Angebote eintragen, **herunterladen**.
3. Bei GitHub in den Ordner `daten` gehen → **Add file → Upload files** → die neue `eigene-angebote.json` hineinziehen → **Commit changes**. Fertig.

## Nutzermeldungen
- Besucher füllen das Formular aus. Damit Meldungen per E-Mail bei dir ankommen, in `index.html` die Zeile `const MELDE_EMAIL = '';` mit deiner Adresse füllen. Die E-Mail enthält eine Zeile `ANGEBOT:…`, die du im Werkzeug unter „Nutzermeldung übernehmen“ einfügst.

## Vor dem öffentlichen Start: Rechtliches ausfüllen
Die Seiten `impressum.html`, `datenschutz.html` und `nutzungsbedingungen.html` sind fertig geschrieben und passen zur Technik der Seite. Alle gelb markierten Stellen in [eckigen Klammern] musst du ersetzen (die Markierung `<mark>…</mark>` dabei mit löschen):
- **Impressum:** Name, Anschrift (keine Postfachadresse), E-Mail, Telefon. Umsatzsteuer-ID nur, falls du eine hast, sonst den Abschnitt löschen.
- **Datenschutz:** Datum, Name und Anschrift, E-Mail, dein E-Mail-Anbieter, Löschfrist für Meldungen, Datenschutzbehörde deines Bundeslandes. Einmal auf dataprivacyframework.gov prüfen, ob GitHub dort noch als zertifiziert gelistet ist.
- **Nutzungsbedingungen:** Datum und Name.
- In `index.html` bei `MELDE_EMAIL` dieselbe E-Mail-Adresse eintragen, wenn Meldungen per E-Mail kommen sollen.

Gut zu wissen:
- AGB im engeren Sinn brauchst du nicht, weil die Seite nichts verkauft. Die Nutzungsbedingungen regeln Haftung, Meldungen und Lizenzen.
- Ein Cookie-Banner ist nicht nötig, weil die Seite keine Cookies und kein Tracking nutzt. Sobald du Werbung schaltest und dafür ein Meta-Pixel oder Google Analytics einbaust, brauchst du ein Einwilligungs-Banner und eine erweiterte Datenschutzerklärung.
- Wenn deine Privatadresse nicht öffentlich sein soll, gibt es Impressums-Dienste mit ladungsfähiger Geschäftsadresse (ca. 5–15 € im Monat). Ob die rechtlich genügen, ist umstritten.
- Wenn du mit der Seite Geld verdienen willst (z. B. Werbung), melde vorher ein Gewerbe an.
- Diese Texte sind sorgfältig erstellte Vorlagen, aber keine Rechtsberatung. Eine kurze Prüfung durch eine Anwältin, einen Anwalt oder einen Rechtstexte-Dienst (z. B. IT-Recht Kanzlei, Händlerbund, eRecht24) ist vor dem Start sinnvoll.

## Gut zu wissen
- Lidl, Aldi Nord und Aldi Süd gelten bundesweit (ort leer lassen). Aldi Nord und Aldi Süd teilen Deutschland unter sich auf, das steht als Hinweis am Angebot.
- Edeka, Rewe, Netto, Kaufland und famila haben je nach Region oder Markt andere Angebote. Diese tragen wir für **Itzehoe und Umgebung** ein (Feld ort = `Itzehoe und Umgebung`), geprüft auf der Angebotsseite eines Itzehoer Marktes: famila Vor dem Delftor, REWE Edendorfer Str., Netto Brunnenstr., E center Frauen Rotenbrook, Kaufland Rudolf-Diesel-Str. Besucher können oben „Gebiet“ wählen. Weitere Städte gehen genauso, mit eigenem ort-Wert.
- GitHub pausiert geplante Abläufe, wenn 60 Tage lang nichts im Repository passiert. Weil die Automatik täglich neue Daten speichert, passiert das normalerweise nicht. Falls doch: Actions → Workflow → „Enable workflow“.
- Test ohne Internet: `node skripte/aktualisieren.mjs --input beispiel.json`.
