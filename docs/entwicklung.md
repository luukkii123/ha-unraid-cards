# Entwicklung

## Aufbau

`dist/unraid-cards.js` ist Quelltext und Auslieferung in einem: Vanilla-JS mit
Custom Elements, kein Bundler, keine Abhängigkeit. HACS liefert für ein
Dashboard-Repo genau diese eine Datei aus; Unterordner erreichen den Browser
nie. Die Datei gliedert sich in Abschnitte (Kommentarköpfe im Code):

| Abschnitt | Inhalt |
| --- | --- |
| `BEGIN/END BUSCH SHARED UI` | gemeinsame UI-Bausteine aller Busch-Kartenrepos (Editorbasis, Medien, Status, Sprache). Wortgleich mit Versions- und Hashkopf; nie von Hand ändern, sondern zentral abgleichen. |
| `BEGIN/END BUSCH SHARED CORE` | `BuschCardsCore`, `ensureBuschCore`, Registercache, Entitätsindex, Abfrage-Engine und die Smart-Abfragen (`BuschSmartQueries`, `buschSmart*`, auto-entities-Attribution mit MIT-Hinweis). Zur Laufzeit gibt es den Kern nur einmal (`globalThis[Symbol.for("busch.cards.core")]`, API 1): wer zuerst lädt, legt ihn an — auch für Busch-Cards-Karten wie Gerät und Smart. Deshalb ist der Block **byte-gleich** zu `busch-cards/dist/busch-cards.js`. Quelle ist `hacs/shared-core/busch-core.js`; nie von Hand im Block ändern, sondern die Quelle ändern und mit `python3 scripts/sync-shared-ui.py --write …` (im hacs-Ordner) in beide Bundles schreiben. Der Hash im Kopf deckt den Blockinhalt; `tests/kern.test.js` und das CI prüfen ihn, der Prüfmodus des Sync-Skripts bzw. `scripts/kern-gleich-pruefen.py` den Vergleich beider Repos. `ensureBuschCore` bleibt eine globale Funktion und wird als `ensureBuschCore(1)` aufgerufen. |
| Kartenliste | Kopfkommentar „Cards in this bundle“: alle 17 Kartentypen in Registrierreihenfolge; `tests/kopfkommentar.test.js` vergleicht ihn mit `window.customCards` (M73). |
| Version und Sprache | `CARD_VERSION`, Konsolenbanner, Sprachwahl nach `hass.locale.language` (im Kartenwähler nach `navigator.language`). |
| Unraid-Familie | Stack-, Container- und VM-Karte samt Modell (`buschUnraidModel`), Editoren und gemeinsamen Vorgaben (`BUSCH_UNRAID_DEFAULTS`). |
| Unraid-Docker-Übersicht | `busch-unraid-docker-card` mit Kachelraster und Aktionsmenü. |
| Kachel-Basis | `BuschUnraidTile` (Kopf, Einklappen mit `localStorage`; `_umschalten` und `_connect` kommen wie bei der Familienkarte aus den Mixins `unraidEinklappbar`/`unraidKernAnbindung` über die Basis `BuschUnraidKartenBasis`, die Editoren über `BuschUnraidEditorBasis`), Bausteine Balken, Ring, Tabelle, Raster, Statuspunkt, das Servermodell und der zentrale Bestätigungsdialog `busch-unraid-confirm`. |
| Kacheln | die dreizehn Kacheln Server, System, Prozessor, GPU, Array, Parität, Airflow, Shares, VM-Nutzung, Netzwerk, Benutzer, USB, Coral mit gemeinsamem Editor `BuschUnraidTileEditor`. |

Feste Verträge:

- `CARD_VERSION = "0.1.0"` muss zum Tag passen; der Release-Workflow liest
  den Wert per Regex (genau diese Schreibweise mit doppelten Anführungszeichen).
- Jedes Element wird über `BuschUI.register(tag,Klasse,karte)` registriert
  (seit M42, #1317): definiert nur, wenn es noch fehlt, und legt je `type`
  genau einen `window.customCards`-Eintrag an. So laufen Unraid Cards und
  ältere Busch Cards (≤ 0.21) ohne Absturz nebeneinander, und ein zweites
  Laden des Bundles wirft nichts; das zuerst geladene Bundle gewinnt.
- Je Karte ein Editor-Schema `SCHEMA_<TAG>` und ein Wörterbuch `TEXTE_<TAG>`
  (Tag groß, `-` → `_`, z. B. `SCHEMA_BUSCH_UNRAID_CPU_CARD`). Jedes
  Schemafeld braucht Label und Helper in Deutsch und Englisch; die Texte
  stehen wörtlich im Literal, weil der statische UI-Regelprüfer nur Literale
  liest.
- Entitäten werden über das Entitätsregister gefunden und über den Suffix
  der `unique_id` (`<config_entry_id>_<suffix>`) zugeordnet, nie über
  Anzeigenamen.
- Farben nur über Theme-Variablen von Home Assistant (Hexwerte höchstens als
  `var()`-Ersatz); Status nie nur über Farbe.
- Der Bestätigungsdialog schließt mit Escape, Zurück und *Abbrechen*, **nicht**
  per Klick daneben (DESIGN_GUIDELINES R04 hat Vorrang vor der allgemeinen
  Popup-Regel).
- Kacheln und VM-Liste bauen nur bei geänderter Render-Signatur neu (Modell,
  Konfiguration, Einklappen, Busy, Fehler, Sprache; die Server-Uhr zusätzlich
  die Minute) und beobachten Server und Kindgeräte per `watchDevice`
  (`unraidBeobachten`), damit Stream-Updates ankommen.
- Seit M49 (#1299) ersetzt kein Render mehr den Schatten-DOM: `unraidAnwenden` gleicht den frisch gebauten Baum
  in die lebende Karte ab (Schlüssel `data-key`+`data-focus-key`, `data-entity-id`, `data-focus-key`, sonst
  Reihenfolge und Tag). `ha-icon`, Bilder, fokussierter Knopf und Hover bleiben dieselben Objekte. Stil einmal je
  Text als `CSSStyleSheet` über `adoptedStyleSheets` (sonst ein bleibendes `<style>`). Klicks laufen über
  `_unraidAct` (`unraidKnopf`/`unraidKlick`), damit ein behaltener Knopf den neuesten Handler hat. Kachelkopf und
  Docker-Kacheln werden nur bei geänderter Teil-Signatur gebaut (`unraidBehalten`); Signaturen serialisieren nur
  das Modell, Konfiguration und Wörterbuch werden per Identität verglichen. Fremde Attribute und eigener Inhalt
  von `ha-card`/`ha-icon` bleiben unangetastet.
- Teile (M49 Nachbesserung): `unraidTeil`/`unraidTeilVon` bauen einen Knoten nur, wenn seine Signatur sich
  geändert hat; sonst hält ein Platzhalter den lebenden Knoten. Die Signatur ist JSON der Eingaben des Teils plus
  eine Epoche der Karte (`unraidTeilEpoche`: neu, sobald `fest` – Konfiguration, Wörterbuch, Sprache, Einklappen,
  Busy, Fehler, Rechte – sich ändert). Teile paaren über ihren Schlüssel; fehlt der lebende Teil, wird der
  Platzhalter doch gebaut. Teile sind: Ringe/Raster/Temperaturen der Systemkarte, Werte-Tabelle und Lastbalken
  der CPU-Karte, Pool-Raster und Gerätetabellen der Array-Karte (Signatur enthält, was die SMART-Relativzeit
  gerade zeigt), Containerzeilen der Stack-Karte, VM-Zeilen und Kopf der VM-Liste, Kopf-Icon und Einklappknopf
  von Familien- und Docker-Karte, Medien der Docker-Kacheln. Wer einen Teil ergänzt, nimmt alles, was der Knoten
  zeigt, in die Eingaben auf (auch Zeitabhängiges). `Intl`-Formatierer entstehen einmal je Art, Sprache und
  Optionen (`unraidIntl`, `unraidFormatNumber`).
- Modelle (M49 Nachbesserung): Die Docker-Karte behält je Stack-/Containergerät das Gerätemodell, solange der Kern
  die Entitäten des Geräts unverändert meldet (`unraidGeraeteModell` über `core.track`/`unchanged`; ohne `track`
  wie bisher jedes Mal). `buschUnraidModel` sucht das Gerät per id (`buschUnraidDevice`) statt alle Geräte zu
  sortieren; im Servermodell entsteht der Index eines Kindgeräts einmal je Modell (`s.von`).

### Anzeige und Einklappen (0.4.0, #642/#643)

Seit 0.4.0 haben alle 17 Karten denselben Einklapp-Knopf oben rechts im Kopf
(`unraidEinklappKnopf`, auch Stack, Container und Einzel-VM; die frühere
Ausnahme R24 für Stack/Container entfällt). Welche Abschnitte ausgeklappt
erscheinen und welche Kennzahlen eingeklappt in der Kompaktzeile stehen,
legen `visible_items`/`collapsed_items` fest; der Katalog `UNRAID_ANZEIGE`
(je Kartenart, IDs sind YAML-Vertrag) und die Leselogik `unraidAnzeige`
werden nur in `setConfig` ausgewertet, die Kompaktwerte (`_kompakt`) nur aus
dem fertigen Modell, ohne zusätzliche Abos oder Abfragen.

### Ausnahme UI-Regel 3.3 / R24: Altschlüssel ohne Editorfeld

Die älteren Schalter `show_clock`, `show_temperatures`, `show_history`,
`show_boot`, `show_status`, `show_cpu`, `show_ram` und `show_containers`
haben kein Editorfeld mehr, bleiben aber gültig, solange `visible_items`
fehlt. Gelesen werden sie **ausschließlich** in `unraidAnzeige` per
Klammerzugriff `config[e.alt]` (Migration, altes Truthy-Verhalten). Der
Editor (`unraidAnzeigeEditor.normalisiere`) entfernt sie beim nächsten
Speichern und schreibt stattdessen `visible_items`; entspricht die Auswahl
genau der Vorgabe, schreibt er gar nichts. Die Ausnahme ist bewusst nicht
durch einen Eintrag im Prüfskript verdeckt.

## Tests

Unit- und Frontendtests mit `node --test` gegen eine `hass`-Attrappe
(`tests/attrappe.js`, `tests/dom-attrappe.js`, `tests/familie-attrappe.js`);
kein Browser, kein Netz. Für den Byte-Vergleich des Kerns zusätzlich
`busch-cards` schreibgeschützt unter `/busch-cards` einhängen
(`-v "$PWD/../busch-cards:/busch-cards:ro"`); fehlt es, überspringt
`tests/kern.test.js` diesen Teil mit Begründung. Node läuft nicht auf dem Host, sondern in einem
Container mit Node ≥ 20, die Quellen werden schreibgeschützt eingehängt und
im Container kopiert:

```bash
docker run --rm --network none \
  -v "$PWD:/src:ro" \
  node:22-alpine \
  sh -c 'cp -r /src /r && cd /r && node --check dist/unraid-cards.js && node --test tests/*.test.js'
```

| Datei | Prüft |
| --- | --- |
| `tests/namensraum.test.js` | keine doppelten Namen auf oberster Ebene im Bundle |
| `tests/vertrag.test.js` | je Kachel Schema und Wörterbuch de/en, `getStubConfig`, Editor, Rasterspalten, Kartenwähler-Eintrag |
| `tests/tile-basis.test.js` | Kachel-Basis, Bausteine, Einklappen, Bestätigungsdialog (Doppelklick, Escape, kein Schließen per Klick daneben) |
| `tests/server-modell.test.js` | Servermodell, Zuordnung über `unique_id`, Rohnamen der Kindgeräte |
| `tests/kacheln.test.js` | die neun Kacheln samt Leer-, Fehl- und Nicht-verfügbar-Zuständen |
| `tests/unraid-cards.test.js` | Stack-, Container- und VM-Karte, Abbildung alter Konfigurationsschlüssel |
| `tests/unraid-docker-card.test.js` | Docker-Übersicht |
| `tests/kern.test.js` | `smartQuery` des Kerns, Byte-Gleichheit des Kerns mit Busch Cards |
| `tests/cpu-verlauf.test.js` | M36: CPU-Verlauf mit Testkit-`hass` und virtueller Uhr: 10 min sichtbar genau ein `history/history_during_period`, letzter Punkt = Zustand; Reconnect, Lücke und Zeitraumwechsel laden neu |
| `tests/editor-versorgung.test.js` | M48: alle 17 Editoren setzen bei fremdem Update kein `schema`/`data`/`computeLabel`/`computeHelper` am `ha-form` (nur `hass`); Sprache, Konfiguration und Geräteliste versorgen weiter |
| `tests/rechte.test.js` | Option `admin_actions` (M16): Nicht-Admin ohne Aktionsknöpfe und ohne `callService` in Server-, Array-, Paritäts-, Stack-, Container-, VM- und Docker-Karte, veraltete Knöpfe nach dem Wechsel Admin → Nicht-Admin, Admin unverändert; Option `confirm_update_all` |
| `tests/xss.test.js` | M19: alle 17 Karten samt Servermenü, Bestätigungsdialog und Docker-Menü mit jedem Eintrag aus `XSS_PAYLOADS` in jedem angezeigten Textfeld; `activeMarkup` leer außer den benannten Elementen (Bild aus `BuschUI.media`, Ring-/Linien-SVG) |
| `tests/teile.test.js` | M49 Nachbesserung: eigenes Update baut nur geänderte Teile (System, Array: Elementzahl; Stack, VM-Liste, Docker: keine `ha-icon` unveränderter Zeilen/Köpfe); Platzhalter ohne lebenden Teil wird gebaut; SMART-Relativzeit in behaltener Tabelle folgt der Uhr; Sprachwechsel baut Teile neu; Docker-Modell mit `core.track` nur für das geänderte Gerät neu, neue Epoche alle |
| `tests/gezielt-aktualisieren.test.js` | M49: je Kartenart (13 Kacheln, Stack, Container, VM-Liste, Docker) eigenes Update ohne neue `ha-icon`, Wert aktualisiert, Fokus bleibt; Zeile weg/dazu, Stack auf/zu; behaltener Knopf mit neuem Handler; geteiltes `adoptedStyleSheets`-Blatt bzw. ein bleibendes `<style>` |
| `tests/unraid-update-bench.cjs` | M49-Bank (kein Test): `node tests/unraid-update-bench.cjs [bundle] [läufe] [--profil] [--karte=System,Docker]`, p50/p95 ms je eigenem Update, Knoten, neue Elemente und `ha-icon` je Update, Icons objektgleich; `DockerCard@track` misst die Docker-Karte auf einer Attrappe mit `core.track`/`unchanged` (Weg des echten Kerns); `--profil` zerlegt die mittlere Zeit in Modell, Signatur, Abgleich und Rest |
| `tests/zustand-baustein.test.js` | M27: Laden/Leer/Fehler/Offline über `BuschUI.stateBlock`, Live-Region (aria-live) in jeder Karte ab dem ersten Render, Offline mit Ursache und „Erneut versuchen“ (genau ein `homeassistant.reload_config_entry`, mit `admin_actions` nur für Admins) |
| `tests/basis-komponenten.test.js` | M62: jeder Aktionsknopf ist `.busch-btn` mit gemeinsamer Variante, keine eigene Knopfvariante im CSS; Editoren mit `editorStyles`, `fieldText`, `validateConfig` |
| `tests/tokens.test.js` | M63: keine feste px-Schrift außerhalb von `var()`-Rückfällen, keine Versalien, eine Innenradius-Stufe |
| `tests/kartenkopf.test.js` | M61: Kartenkopf aller Karten über `BuschUI.header({level:1})`, Abschnitte als `BuschUI.sectionHeading` |
| `tests/dialog-anatomie.test.js` | M28: kein eigenes `pushState`; Bestätigung und Menü über `BuschUI.dialogHistory`/`focusTrap`, Dialoggerüst `.busch-dialog` |
| `tests/array-kompakt.test.js` | M64: Laufwerkstabellen mit gleicher `colgroup`, am Handy eine Zeile je Laufwerk mit Aufklapper, Pool-Fakten unter der Überschrift, Hinweise als `.busch-notice` |
| `tests/registrierung.test.js` | M42: Registrierung nur über `BuschUI.register`, zweites Laden ohne Fehler und ohne doppelte Kartenwähler-Einträge |
| `tests/kontrast.test.js` | M26: Textfarben von Knöpfen, Badges, Fehlertext und Gefahr-Menüeintrag ≥ 4,5:1 in hell und dunkel (THEMA-Werte der Renderskripte); M79: graue Symbole (Menü, neutral, Zustandsbaustein, Hinweis) ≥ 3:1 |
| `tests/render-ha-icon.test.js` | M79: jedes Renderskript des Runners nutzt die gemeinsame `ha-icon`-Attrappe (`regeln.ha_icon_attrappe`, echte MDI-Glyphen) und meldet sie im Bericht; `kontrast-ausnahmen.json` ohne `ha-icon`-Ausnahme (Symbole mit 3:1 gemessen) |
| `tests/schluss-*.test.js` | Schlussrunde #564: Render-Signatur und `watchDevice`, Lade-/Nicht-verfügbar-Zustände, Tabellen am Handy, Balkenkontrast, Ring, VM-Liste (Einklappen, `show_restart`), Kleinigkeiten |

## Renderprüfung (Chromium, erfundene Daten)

Die Skripte in `docs/render/` laden das Bundle in Chromium (Playwright,
Image `mcr.microsoft.com/playwright/python:v1.62.0-noble`), ersetzen die
HA-Bausteine durch Attrappen und arbeiten mit erfundenen Daten. Sie messen
Textüberlauf bei 320/480/960 px hell und dunkel sowie das Schließen der
Popups (Escape, Zurück, Schließen, Klick daneben).

Hinweis: Die Skripte binden das Messmodul `regeln.py` ein, das nicht in
diesem Repo liegt (es gehört zur Verwaltungsumgebung des Autors); ohne es
laufen sie nicht. `ha-icon` kommt dort als gemeinsame Attrappe (`regeln.ha_icon_attrappe`,
echte MDI-Glyphen aus `mdi-pfade.json` neben `regeln.py`); die Kontrastmessung prüft die Symbole mit 3:1 (M79).
Aufruf am Beispiel der Docker-Übersicht:

```bash
docker run --rm --network none \
  -v "$PWD:/repo:ro" \
  -v "<ordner-mit-regeln.py>:/work:ro" \
  --entrypoint bash mcr.microsoft.com/playwright/python:v1.62.0-noble \
  -c 'python3 /repo/docs/render/unraid-docker.py /repo/dist/unraid-cards.js /tmp/out'
```

| Skript | Inhalt |
| --- | --- |
| `unraid-cards.py` | Stack- und Containerkarte, schmale Breiten, lange Namen |
| `unraid-queue.py` | Update-Warteschlange und Fortschritt |
| `unraid-updated-family.py` | Stack/Container/VM im Kachelstil |
| `unraid-docker.py` | Docker-Übersicht, Menü, Bestätigung |
| `kacheln.py` | neun Kacheln und VM-Liste bei 320/480/960 px hell/dunkel, Leerzustände, Bestätigungsdialog (Regel 2, R04), Kontrast; Serverkachel `nicht-admin` (`admin_actions: true`, Nutzer ohne Adminrechte, kein Menüknopf) |
| `stufe2.py`, `stufe3.py` | Telemetrie-, Interface- und Inventarkarten samt Editoren und bestätigten Serveraktionen (Neustart/Ausschalten über das ⋮-Menü) |
| `anzeige.py` | alle 17 Karten aus- und eingeklappt (Einklappschlüssel vorbelegt, `collapsed_items`), Kopf und Einklapp-Knopf, Kompaktzeile, GPU-Spalte, CPU-Temperaturstufen, VM-Kopf, ⋮-Servermenü (Regel 2, Bottom-Sheet, Bestätigung), alle Editoren mit Häkchenlisten |
| `live-ha-unraid-family.py` | echte `ha-form`-Editoren in einem laufenden Home Assistant; braucht eine Zugangsdatei (`base_url`, `token`) außerhalb des Repos, die nie hineingehört |

Ergebnisse landen in `docs/render/ergebnis/` (nicht im Repo).

## Geprüft

**01.01.2027 · 0.12.0, Prozessor und Speicher je Container (Tag `v0.12.0`)** — Option `show_cpu_ram` in der Docker-Karte, Vorgabe aus; Speicherwerte werden nach ihrer Einheit umgerechnet (VM-Karte zeigte „17,2 B“ statt GiB). 8 neue Node-Tests. Abschlusslauf `karten-20270101-001553-dd5443` 20/20 grün (702 Node-Tests, 1510 Bilder), `--beleg-pruefen` gleich (d2ff69e21519). Die eingeschaltete Option wurde mit einer Kopie des Renderskripts bei 320–1280 px hell und dunkel geprüft, der Abschlusslauf zeichnet sie nicht.

**23.12.2026 · 0.11.0, Knopf „Jetzt aktualisieren“ (Tag `v0.11.0`)** — Option `show_refresh` in der Server-Karte, Vorgabe aus. 14 neue Node-Tests (`tests/aktualisieren.test.js`), `anzeige.py` mit fünf Zuständen des Knopfs bei 320/360/390/480/960. Abschlusslauf `karten-20261223-161231-a110ee` 20/20 grün (694 Node-Tests, 1510 Bilder), `--beleg-pruefen` gleich (ca18d8a135ef). Gegen Attrappen geprüft, die echte Integration erst nach der Installation.

**17.12.2026 · 0.10.2, M55-Spielraum (Tag `v0.10.2`)** — geteilte Blöcke ohne Kommentare eingebettet, Zierlinien aus Kommentaren; acorn-AST vorher/nachher gleich bis auf Version (und Kernstempel). Abschlusslauf `karten-20261217-000912-75d7d6` 49/49 grün (1747 Node-Tests), `--beleg-pruefen` gleich (b28401b30b05); Bildvergleich Volllauf vorher `karten-20261216-222724-ae04f0` gegen nachher `karten-20261216-230140-beb75b`: 3055/3055 Bilder pixelgleich.

**24.11.2026 · 0.10.1, Abschlusstor (#1344, Tag `v0.10.1`)** — Kern 1.5.2 (M50). Abschlusslauf `karten-20261124-142858-03d3e9` 58/58 grün (Vorlauf 135414 nur wegen Vacuum-Lastmessung bei Last ≈ 11 rot), Bildprüfung ok, Beleg gleich.

**24.11.2026 · 0.10.0, Nachholetappe J2 (#1344, Tag `v0.10.0`)** — Kern 1.5.1 (M9), alle Dialoge und Editoren bei 360/390 (M76), Kontrast-Helfer als Hilfsmodul (M26). Abschlusslauf `karten-20261124-124054-53d328` 58/58 grün, Bildprüfung ok, Beleg gleich.

**24.11.2026 · 0.9.1, Nachholetappe J (#1327, Tag `v0.9.1`)** — Kontrast/Touch in allen Renderskripten (M26), Pool-Kopf „Mitglieder“ voll (M64), Kopfsymbol 44-px-Platz (M61). Abschlusslauf `karten-20261124-104659-fea696` grün (58/58, Volllauf, 2752 Node-Tests), `--beleg-pruefen` gleich; Bilder am Bild geprüft (Sonnet).

**20.11.2026 · 0.9.0, Buschcheck Etappe I (#1322, Tag `v0.9.0`)** — Hilfsmethoden je einmal als Mixin (M72), Kopfkommentar mit Test (M73), echte MDI-Symbole in allen Renderskripten (M79), Symbole/Diagramme/Fokus ≥ 3:1, Shared UI 0.5.3, CI aus der Vorlage (M45). 668 Node-Tests (2 python3-Tests nur im Alpine-Container rot). Abschlusslauf `karten-20261119-234243-239269` grün (57/57, Volllauf, 2700 Node-Tests, Block `statisch` grün inkl. CI-Vorlage und Zeilenlänge), `--beleg-pruefen` gleich; Bilder am Bild geprüft (Sonnet).

**19.11.2026 · 0.8.0, Buschcheck Etappe H (#1317, Tag `v0.8.0`)** — Shared UI 0.5.0: Zustandsbaustein mit Offline-Ursache und „Erneut versuchen“ (M27), `.busch-btn` und Editor-Primitive (M62), Tokens (M63), Kopf Stufe 1 (M61), Dialoggerüst (M28), Array/Pools kompakt (M64), `BuschUI.register` (M42), Kontrast/Touch (M26). 655 Node-Tests (2 python3-Tests nur im Alpine-Container rot). Abschlusslauf `karten-20261119-195834-aaec84` grün (55/55, 2590 Node-Tests, Block `statisch` grün, Kontrast/Touch gemessen), `--beleg-pruefen` gleich; Bilder zweimal am Bild geprüft (Sonnet), Befunde behoben.

**19.11.2026 · 0.7.0, Buschcheck Etappe F (#1299, Tag `v0.7.0`)** — Kern 1.5.0 (Release-Paar mit busch-cards 0.26.0, M50). CPU-Verlauf einmal laden, Live-Wert anhängen (M36). Editoren ohne Neuversorgung (M48, 0 Sets). Kacheln, Familien-, Docker- und Inventar-Karten gezielt aktualisiert, `adoptedStyleSheets`, Icons objektgleich (M49; Ziel nach Nutzerentscheid angepasst: alle 17 Karten im Paarlauf schneller, z. B. Docker 3,69 → 1,52 ms). 628 Node-Tests (2 python3-Tests nur im Alpine-Container rot). Abschlusslauf `karten-20261119-114355-b75c2d` grün (52/52, 1492 Node-Tests, Block `statisch` grün), `--beleg-pruefen` gleich; Bilder gegen den Vorlauf am Bild geprüft (Sonnet), nur Drehmarken-Rauschen.

**18.11.2026 · 0.6.0, Buschcheck Etappe E (#1296, Tag `v0.6.0`)** — Kern 1.4.0 (Release-Paar mit busch-cards 0.25.0): ein Zustandsstrom (M10), Register gezielt (M11); #641-Wächter fragt `core.synced` statt `streaming`. Sichtbar unverändert. 554 Node-Tests. Abschlusslauf `karten-20261118-193717-bf3a39` grün (38/38, 1072 Node-Tests, Block `statisch` grün), `--beleg-pruefen` gleich; Bilder am Bild geprüft (Sonnet): Unraid bytegleich, busch nur Uhrzeit-Rauschen.

**18.11.2026 · 0.5.1, Buschcheck Etappe D (#1284, Tag `v0.5.1`)** — Kern 1.2.0 (Release-Paar mit busch-cards 0.24.0): Zustandsänderungen je Mikrotask gebündelt (M4), Smart-Vorlage abonniert nach abgelehntem Abo nach 2/10/60 s und bei neuer Verbindung erneut (M38). Sichtbar unverändert, alle 1318 Bilder bytegleich. 552 Node-Tests. Abschlusslauf `karten-20261118-181023-bd0060` grün (49/49, 1235 Node-Tests, Block `statisch` mit `sinks` grün), `--beleg-pruefen` gleich; Bilder gegen Etappe C am Bild geprüft (Sonnet), Abweichungen nur Rauschen (Uhrzeit, Kacheln, Markenlogo aus dem Netz, gegen Zwischenlauf `karten-20261118-173114-993d7a` gegengeprüft).

**18.11.2026 · 0.5.0, Buschcheck Etappe C (#1282, Tag `v0.5.0`)** — Option `admin_actions` für Server-, Array-, Paritäts-, Stack-, Container-, VM- und Docker-Karte (Nicht-Admins ohne Aktionsknöpfe, Schutz auch beim Klick) und `confirm_update_all`, beide Vorgabe aus (M16, E1); README „Rechte“ (unraid_ssh prüft nicht, E2); XSS-Payloadtests und CI-Schritt Sinks (M19); Kern 1.1.2 mit `eval_js`-Warnung (M69), Shared UI 0.4.0. Renderfall `server-nicht-admin`. 551 Node-Tests. Abschlusslauf `karten-20261118-143236-199107` grün (55/55, 2159 Node-Tests, Block `statisch` mit `sinks` grün), `--beleg-pruefen` gleich; Bilder gegen Etappe B am Bild geprüft (Sonnet), Abweichungen gewollt oder Rauschen (Uhrzeit, Kacheln, Markenlogo aus dem Netz).

**18.11.2026 · 0.4.3, Buschcheck Etappe B (#1268, Tag `v0.4.3`)** — Kernpaar mit busch-cards 0.22.4: `BUSCH SHARED CORE 1.1.1`, Kernprüfung auch im GitHub-CI (M8), Konfliktwarnung und lesbare Version (M9), Listener-Warnung (M43); Testkit (M5). 389 Node-Tests. Keine sichtbare Änderung. Abschlusslauf `karten-20261118-131312-6dd1c4` grün (51/51, 1003 Node-Tests, Block `statisch` grün), `--beleg-pruefen` gleich; Bilder gegen Etappe A: 1836/1901 bytegleich, Rest Uhrzeit-/Animationsrauschen.

**18.11.2026 · 0.4.2, Buschcheck Etappe A (#1267, Tag `v0.4.2`)** — Badge-Ton aus dem Update-Zustand (fehlgeschlagen rot, laufend bernstein, je mit Symbol, M3); SMART-Zeile mit lokaler relativer Zeit, Quelle im Tooltip, Status als Badge (M33). 385 Node-Tests (2 brauchen python3, 1 skip); Renderprobe updated-family liest Badge-Text ohne ha-icon. 32-unraid-queue und 36-stufe2 sichtgeprüft. Abschlusslauf `karten-20261118-115150-b741a7` grün (38/38, 908 Node-Tests), `--beleg-pruefen` gleich; `node --check`, `ui-regeln-pruefen.py` (0), `hacs-contract-lint.py` (0), Kern bytegleich.

**12.11.2026 · 0.4.1, Kartenwähler ohne Live-Vorschau (#1011, Tag `v0.4.1`)** — alle 17 Karten: Namen einheitlich „Unraid: …“ (neu: Stack, Container, VM, Docker), Beschreibung je ein Satz mit Verb; `getStubConfig` von Stack/Container/Docker ohne geteilten Kern (`buschUnraidStubCore`: ein Durchlauf, kein WebSocket; vorher abonnierte der erste `attach()` Ereignisse und lud Register). Kern byte-gleich zu Busch Cards.

1. `node --check` grün; neue Tests `tests/kartenwaehler.test.js` (preview false, ein Satz Beschreibung de/en, höchstens ein Durchlauf je Register, kein Netz) zuerst rot, danach grün.
2. `python3 scripts/ui-regeln-pruefen.py`: 0 Verstöße, mit der neuen Prüfung R3.6 (Kartenwähler-Vertrag), die vorher für dieses Repo rot war.
3. Einziger Abnahmelauf `karten-alle.sh` für alle fünf geänderten Kartenrepos (Lauf `karten-20261112-175558-77c23e`): 9/9 Schritte grün, Node 381 Tests grün, 1312 Bilder.
4. Eintrag in `docs/stand.md` der Projektverwaltung, Block 12.11.2026 (#1011).

**27.10.2026 – 0.4.0, Abnahme vor dem Tag (#640–#643):** Anzeige und
Einklappen konfigurierbar (`visible_items`/`collapsed_items`, alle 17 Karten),
Design-Feinschliff, gestoppte VM/Container ohne CPU/RAM, Leistung bei
Stream-Updates. `node --check dist/unraid-cards.js` grün;
`ui-regeln-pruefen.py` 0 Verstöße; Kern byte-gleich zu Busch Cards
(`kern-gleich-pruefen.py`). Zentraler Runner `karten-alle.sh --repo
ha-unraid-cards` (Lauf `karten-20261027-133043-cfdf19`): Node 378/378,
8/9 Schritte grün, 1312 Bilder. Rot war nur `stufe2`: die
Details-Gegenprobe suchte den Text der Kern-Zusammenfassung direkt in
`summary`, seit #643/5 steht er in `span.summary-text` (Prüfskriptfehler);
Skript angepasst, nur dieser Schritt wiederholt und grün
(`karten-20261027-134436-2496d1`, 312 Bilder, 4468 Textprüfungen,
Popup-Prüfungen der zehn Bestätigungen inkl. Neustart/Ausschalten über das
⋮-Menü bestanden). Neues Skript `anzeige.py`: 17 Kartenarten (19 Fälle inkl.
gestoppter VM und VM-Liste) aus- und eingeklappt (Einklappschlüssel
vorbelegt, `collapsed_items` gesetzt) bei 320/480/960 px hell/dunkel,
354 Bilder, 7538 Textprüfungen ohne Überlauf/außerhalb/Überlappung; Titel
ohne Großschreibung, Einklapp-Knopf im Kopf oben rechts mit passendem
`aria-expanded`, Kompaktzeile genau mit den gewählten verfügbaren Werten,
GPU-Werte bündig (±1 px), CPU-Temperatur 52/89/93 °C ohne Punkt/„hoch“/
„kritisch“, VM-Aktionen umbrechen nur bei Platzmangel, kein Leerraum unter
dem Inhalt; ⋮-Servermenü mit genau Neustart/Ausschalten, unter 450 px
Bottom-Sheet, Regel 2 bei 320/480/960 px 15/15 bestanden, Abbrechen ohne
Aufruf, Bestätigen genau ein `button.press`, Fokus zurück auf ⋮, kein
Verlaufsrest; alle 17 Editoren mit beiden Häkchenlisten, Abwählen schreibt
`visible_items` ohne `show_*`. `kacheln.py` wieder grün (Knopfliste des
Dialogs nur noch `.buttons`, das Schließen-X seit 0.2.0 ist kein Fehler).
Gefundener Sichtfehler, behoben mit Test (`feinschliff.test.js`): das
Warn-Badge („Teilweise gestartet“) hatte im HA-Standardthema 1,96:1 Kontrast;
Text jetzt zur Primärtextfarbe gemischt, Punkt in Warnfarbe. Screenshots
gesichtet (Kopf, Kompaktzeile, GPU, CPU-Temperatur, VM 320/480/960,
Servermenü 320/960, Editoren). Grenzen: Icon- und `ha-form`-Attrappen,
keine Sections-Rasterhöhe von HA; die README-Vorschaubilder stammen noch aus
0.3.0.

**23.10.2026 – 0.1.0, Abnahme vor dem ersten Tag (`main` 5510abb, Todo #564):**
`node --check dist/unraid-cards.js` grün; `ui-regeln-pruefen.py` alle Repos
0 Verstöße. Zentraler Runner `karten-alle.sh --repo ha-unraid-cards`
(Lauf `karten-20261023-152420-982b56`): Node 188/188, `unraid-queue` und neues
`kacheln` grün; `unraid-cards`, `unraid-updated-family` und `unraid-docker`
rot, weil ihre E2E-Teile noch den nativen `window.confirm` beantworteten,
den die Karten seit dem eigenen Bestätigungsdialog `busch-unraid-confirm`
(R04) nicht mehr öffnen — Fehler der Prüfskripte, nicht des Kartencodes.
Skripte auf den eigenen Dialog umgestellt (Abbrechen = erster, Bestätigen =
letzter Knopf), nur diese drei Schritte wiederholt: grün
(`karten-20261023-152839-bab508` 41 Bilder, `karten-20261023-152905-71a813`
180 Bilder, `karten-20261023-152929-8c74a4` 35 Bilder).
`docs/render/kacheln.py` (neu; Daten = `tests/attrappe.js` als JSON): 14 Fälle
(9 Kacheln, VM-Liste, VM-Liste „alle“, Leerzustände GPU/Luftstrom/Parität) ×
320/480/960 px × hell/dunkel, 1102 Textprüfungen, 0 Überlauf/außerhalb/
Überlappung, 18 gewollt gekürzt; Selbsttest schlägt an. Bestätigungsdialog
bei 320/480/960 px: Escape, Zurück, Abbrechen, obenauf bestanden, Scrim-Klick
lässt ihn offen (R04); unter 450 px Blatt mit 96 % Höhe, darüber 320 px
Inhaltsbreite; Abbrechen ruft nichts auf, Bestätigen genau
`switch.turn_off switch.win`; kein verwaister Verlaufseintrag. Touchziele
≥ 44 px, kein horizontales Scrollen, 0 Seiten-/Konsolenfehler, keine fremden
Anfragen. Kontrast: nichts unter 2:1; Hinweise unter 4,5:1 nur für Knopfschrift
in `--primary-color` bzw. `--error-color` des Attrappen-Themas (Themasache).
Screenshots gesichtet (je Karte 320 px dunkel und 960 px hell, Dialog 320/960
in beiden Themen).

**23.10.2026 – 0.1.1 = 0.1.0 + README-Bilder (Todo #564):** kein Kartencode
geändert (im Bundle nur `CARD_VERSION`), die Abnahme von 0.1.0 gilt. Bilder
`docs/preview-*.png` aus `docs/render/vorschau.py` (Attrappe von `kacheln.py`,
MDI-Pfaddatei außerhalb des Repos), gesichtet.

**26.10.2026 – gemessene Kapazitätstitel (Todo #581, vor Veröffentlichung):**
Array-/Pool-/Bootgruppen zeigen „belegt von gesamt“. Das Array addiert nur
Datenlaufwerke, Pools zählen den logischen Dateisystemträger einmal. Die
Zuordnung nutzt weiterhin die Registry; HA-Datengrößeneinheiten werden vor
der Summierung nach Bytes umgerechnet. Fehlende/ungültige Werte ergeben „–“.
197/197 Node-Tests bestanden, darunter neun neue Kapazitätsregressionen;
Namensraum und Syntax grün, statische UI-Prüfung 0 Verstöße. Unabhängiger
Review ohne Befund. Abschließender Chromium-Lauf bei 320/480/960 px,
hell/dunkel: `kacheln` grün, 90 Bilder, keine Regelverstöße; die Kapazitätstitel
werden zusätzlich im Browser gegen die gemessenen Fixturewerte geprüft.
Array-Screenshots bei 320 px dunkel und 960 px hell gesichtet. Die parallel
laufende Integrationsmatrix bestand 1011/1011 Tests, 17/17 Suites, keine Skips.
Die synthetischen Daten sind keine Prüfung eines laufenden Unraid-Servers.

**26.10.2026 – 0.1.2:** Die geprüfte Änderung aus PR #1 wird veröffentlicht;
frische GitHub-CI grün. Gegenüber der obigen finalen Browserabnahme ändert
sich im Bundle nur CARD_VERSION. Syntax und statische UI-Prüfung vor dem
Tag erneut grün. Kapazitätssensoren stammen aus Unraid SSH 0.8.1.


**26.10.2026 – 0.2.0, Dashboarddaten und Serveraktionen:**
Erweiterte Kacheln für CPU, RAM, Hardware, Dateisysteme, SMART/Pools, Shares
und VM-Durchsatz sowie die neue Interfacekarte. Zehn Serveraktionen besitzen
eine feste Zielbestätigung; Paritätsstart prüft ausschließlich ohne Korrektur.
Der gemeinsame Dialog hat ein lokalisiertes Schließen-X und umbrechende
Footeraktionen. CPU-Details behalten Offen-Zustand und Fokus auch vor einem
verzögerten nativen Toggle.

276/276 Node-Tests und 6/6 Busch-Namensraumtests ohne Skips; Syntax und
statische UI-Prüfung grün. Shared UI und 46.470-Byte-Core sind bytegleich.
Unabhängige Reviews und gezielte RED/GREEN-Regressionen für Zustände, Ziel-
wechsel, asynchronen Anfragekontext, Dialogabbruch und Detailszustand.
Chromium mit vollständig erfundenen Daten bei 320/480/960 px hell/dunkel:
312 Bilder, 4.462 Textprüfungen, kein Überlauf/außerhalb/Überlappung,
keine Seitenfehler; 150/150 Popup-Prüfungen bestanden. Sechs Gegenproben
unterscheiden geschlossene von offenen Details und erkennen weiterhin
einen absichtlich erzeugten offenen Überlauf. 82 Bilder repräsentativ
gesichtet, einschließlich aller offenen CPU-Varianten und der langen
Dialogaktionen bei 320 px. Frühere fehlerhafte Prüfläufe wurden erst nach
gezielter Korrektur des Prüfers und der gefundenen Produktfehler ersetzt.

Browsernachweise verwenden HA-/Icon-/Formularattrappen; sie belegen keine
native HA-Editor- oder Hardwarebedienung. Serveraktionen werden nur gegen
Attrappen ausgeführt. Reale Installations- und Laufzeitbelege gehören nicht
in diese öffentliche Entwicklungsdokumentation.

## Inventarkarten 0.3.0

Users, USB und Coral verwenden einen eigenen Schema-1-Vertrag mit numerischen
Anzahlen. Legacy, Quellenfehler, Teilbestand und erfolgreich leere Listen sind
getrennte Zustände; die Auflösung bleibt streng beim gewählten Server. Die
Karten liefern keine Services und starten keine Browserpolls. Benutzerrechte
sind SMB-Sharezahlen, USB-Hostanwesenheit bedeutet keine freie Verfügbarkeit,
USB-Coral-Anwesenheit keine angenommene Bereitschaft oder Temperatur.

Lange erfundene Beschreibungen deckten einen visuellen Fehler auf, den eine
reine Überlaufmessung nicht findet: automatische Tabellenbreiten konnten kurze
Feldnamen mitten im Wort zerlegen. Ausschließlich die neuen Inventartabellen
reservieren deshalb relative Spaltenanteile; der vorhandene Stapelmodus bis
420 px, alte Tabellen, Shared UI und Core bleiben unverändert. Zusätzlich
misst der Renderer tatsächliche DOM-Range-Zeilenfragmente kurzer Wörter und
zusammengehöriger Temperaturwerte. Drei vorübergehend zu schmale Testelemente
müssen als Fehler erkannt und vollständig zurückgesetzt werden.

Reproduzierbare Nachweise ausschließlich mit erfundenen Fixtures: 296
Frontendtests vor der begrenzten Layoutkorrektur; danach 48 betroffene
Karten-/Vertragstests sowie sechs Busch-Namensraumtests ohne Fehler. Der finale
Offline-Renderer erzeugt 264 Bilder über drei Breiten, zwei Themen, de/en und
fünf Quellenzustände einschließlich Editoren und Einklappen. Alle 36 Fälle
belegen echten Tab-Fokus, Streamfokus und gespeicherte Einklapppräferenz.
2.408 Textprüfungen melden keine Überlauf-/Außerhalb-/Überlappungsbefunde;
484 nicht beurteilbare Fälle zählen ausdrücklich nicht als bestanden.
664 zusätzliche Wort-/Temperaturprüfungen und drei tatsächliche
Lesbarkeits-Gegenproben bestehen. UI-Regeln ohne Verstöße, fünf Shared-Blöcke
und 46.470-Byte-Core unverändert; Quellhashes vor/nach dem Offline-Lauf gleich.
Die synthetische ha-form-Attrappe belegt keine native HA-Editoroptik, keinen
Screenreader und keine Feldperformance. Reale Installationsdaten gehören
nicht zu diesen Entwicklungsnachweisen.
