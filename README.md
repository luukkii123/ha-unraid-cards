# Unraid Cards

![Unraid-Kacheln: Server, Prozessor, System, GPU, Array und Airflow](docs/preview-uebersicht.png)

Dashboard-Karten für Home Assistant, die das Unraid-Dashboard nachbauen: je
Unraid-Kachel eine Karte (Server, System, Prozessor, GPU, Array und Pools,
Parität, Airflow, Shares, Interfaces, Benutzer, USB-Geräte, Coral TPU, VMs, VM-Nutzung) sowie Steuerkarten für
Compose-Stacks, Container und die Docker-Übersicht. Die Daten kommen aus der
Integration [**Unraid SSH**](https://github.com/luukkii123/ha-unraid-ssh-integrations).

| Karte | Was sie zeigt |
| --- | --- |
| [`busch-unraid-server-card`](#busch-unraid-server-card) | Servername, Uhrzeit und Datum, Laufzeit, Array-Zustand, Mover |
| [`busch-unraid-system-card`](#busch-unraid-system-card) | RAM-Auslastung als Ring, Temperaturen (CPU, Mainboard, weitere Fühler) |
| [`busch-unraid-cpu-card`](#busch-unraid-cpu-card) | Gesamtlast, Load (1 min), CPU-Temperatur, Lastverlauf |
| [`busch-unraid-gpu-card`](#busch-unraid-gpu-card) | Last, Speicher, Temperatur, Leistung und Lüfter der Grafikkarte |
| [`busch-unraid-array-card`](#busch-unraid-array-card) | Platten von Array, Pools und Bootgerät mit Status, Temperatur, Belegung, Schlafzustand |
| [`busch-unraid-parity-card`](#busch-unraid-parity-card) | Paritätsprüfung: läuft/ruht, Fortschritt, Fehler |
| [`busch-unraid-airflow-card`](#busch-unraid-airflow-card) | Lüfter mit Drehzahl und Stufe |
| [`busch-unraid-shares-card`](#busch-unraid-shares-card) | Shares mit Speicher, Sicherheit, Export und offenen Pfaden |
| [`busch-unraid-interface-card`](#busch-unraid-interface-card) | Physische und virtuelle Interfaces mit Zustand und getrennten RX-/TX-Raten |
| [`busch-unraid-users-card`](#busch-unraid-users-card) | Benutzer, Kennwortwarnung und SMB-Shareberechtigungszahlen |
| [`busch-unraid-usb-card`](#busch-unraid-usb-card) | USB-Inventar mit belegten VM-/Remotezuordnungen und optionalem Hubfilter |
| [`busch-unraid-coral-card`](#busch-unraid-coral-card) | PCI-Coral mit Status und Temperatur sowie erkannte USB-Coral-Geräte |
| [`busch-unraid-vm-card`](#busch-unraid-vm-card) | Liste der VMs eines Servers oder eine einzelne VM, mit Aktionen |
| [`busch-unraid-vm-usage-card`](#busch-unraid-vm-usage-card) | CPU und RAM je laufender VM |
| [`busch-unraid-docker-card`](#busch-unraid-docker-card) | alle Docker-Container und Compose-Stacks eines Servers als Kacheln |
| [`busch-unraid-stack-card`](#busch-unraid-stack-card) | ein Compose-Stack mit Containersteuerung und Updates |
| [`busch-unraid-container-card`](#busch-unraid-container-card) | ein einzelner Container |

Jede Karte ist einzeln nutzbar und hat einen eigenen Editor. Bei allen 17
Karten lässt sich wählen, welche Abschnitte angezeigt werden und welche
Kennzahlen eingeklappt in einer Zeile unter dem Kopf stehen (siehe
[Anzeige und Einklappen](#anzeige-und-einklappen)).

## Voraussetzungen

- Home Assistant 2026.9.3 oder neuer.
- Die Integration **Unraid SSH** 0.8.0 oder neuer ist eingerichtet. Die Karten
  lesen nur deren Entitäten und lösen deren Aktionen aus; sie sprechen nie
  direkt mit dem Server. Ohne Server zeigt eine Karte „Kein Unraid-Server
  gefunden. Die Integration Unraid SSH einrichten.“
- Zusatzwerte und Serveraktionen benötigen **Unraid SSH 0.9 oder neuer**.
  Mit 0.8 bleiben bestehende Karten und Konfigurationen verwendbar; ein
  kurzer Hinweis zeigt fehlende Zusatzdaten an. Unbekannte Werte erscheinen
  als „–“, bekannte Nullwerte bleiben sichtbar.
- Benutzer-, USB- und Coral-Karte benötigen **Unraid SSH 0.10 oder neuer**.
  Fehlende Inventarsensoren zeigen einen konkreten Updatehinweis;
  Quellenausfälle und Teilbestände bleiben von erfolgreichen Leerbeständen getrennt.
- Die Prozessor-Karte zeichnet ihren Lastverlauf aus dem Verlauf von Home
  Assistant (Recorder). Ist die Last-Entität vom Recorder ausgenommen, zeigt
  sie „Noch kein Verlauf.“

## Installation

**Über HACS**

1. HACS → ⋮ → *Benutzerdefinierte Repositories* → Repository
   `https://github.com/luukkii123/ha-unraid-cards` hinzufügen, Kategorie
   **Dashboard**.
2. *Unraid Cards* herunterladen und den Browser hart neu laden (Strg+F5),
   sonst bleibt die alte Datei im Cache.

**Manuell**

1. `dist/unraid-cards.js` nach `config/www/unraid-cards.js` kopieren.
2. Unter Einstellungen → Dashboards → ⋮ → Ressourcen die Ressource
   `/local/unraid-cards.js` vom Typ *JavaScript-Modul* hinzufügen.
3. Browser hart neu laden.

Danach erscheinen die Karten in der Kartenauswahl. Alle Felder sind im Editor
mit Beschriftung und Erklärung (deutsch oder englisch, je nach HA-Sprache)
einstellbar, YAML ist optional.

**Umstieg von Busch Cards ≤ 0.21:** Unraid Cards installieren, Busch Cards
auf 0.22 aktualisieren, Seite neu laden — Dashboards bleiben unverändert.
Unraid Cards **vor oder zusammen mit** Busch Cards 0.22.0 installieren: Busch
Cards 0.22 enthält die Unraid-Karten nicht mehr, bis zur Installation zeigen
bestehende Unraid-Karten sonst „Custom element doesn't exist“. Die
Kartentypen `custom:busch-unraid-stack-card`, `-container-card`, `-vm-card`
und `-docker-card` heißen gleich, alte Konfigurationen gelten weiter. Solange
beide Bundles geladen sind, gewinnt das zuerst geladene, ohne Fehler. Bei der
VM-Karte werden die entfallenen Schlüssel `show_uptime`, `show_ip` und
`show_disk` still ignoriert.

## Gemeinsame Parameter der Kacheln

Gelten für Server-, System-, Prozessor-, GPU-, Array-, Paritäts-, Airflow-,
Shares-, Interface-, Benutzer-, USB-, Coral- und VM-Nutzungs-Karte.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `device_id` | Gerät | leer | Unraid-Server (Gerätemodell *Unraid*), dessen Daten die Karte zeigt. Leer: der einzige Server; gibt es mehrere, fordert die Karte zur Auswahl auf. |
| `title` | Text | leer | Überschrift der Karte. Leer: Name der Kachel (siehe unten). |
| `visible_items` | Liste | alle Abschnitte | Abschnitte, die ausgeklappt angezeigt werden (IDs siehe [Anzeige und Einklappen](#anzeige-und-einklappen)) |
| `collapsed_items` | Liste | leer | Kennzahlen, die eingeklappt in einer Zeile unter dem Kopf stehen |

Fehlt ein einzelner Wert, entfällt die Zeile oder zeigt „–“; ist der Server
nicht erreichbar, bleibt der Kopf stehen und der Inhalt zeigt „Nicht
verfügbar“.

## busch-unraid-server-card

Vorgabetitel: der Servername (ersatzweise „Server“), darunter die
Unraid-Version. Zeigt Uhrzeit und Datum (Zeitzone von Home Assistant),
Laufzeit, Array-Zustand, Mover, Servermodell und Registrierungstyp.
Aktionen im Kopf: der beschriftete Knopf *Mover starten* und das Menü ⋮
(*Weitere Serveraktionen*) mit *Server neu starten* und *Server ausschalten*.
Jede Aktion fragt vorher nach. Das Menü schließt mit Escape, Zurück, dem
Kreuz oder einem Klick daneben; am Handy erscheint es als Blatt am unteren
Rand.

Mit `show_refresh: true` steht daneben *Jetzt aktualisieren*. Der Knopf fragt
Unraid ohne Rückfrage sofort ab. Solange die Abfrage läuft, zeigt er
*Fragt ab …* und die Aktionen der Karte sind gesperrt; danach meldet die Karte
*Werte aktualisiert* oder *Aktualisierung fehlgeschlagen*. Der Knopf erscheint
nur, wenn die installierte Version von Unraid SSH ihn anbietet.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `show_clock` | Wahrheitswert | `true` | Älterer Schalter, weiter gültig: wie die ID `clock` in `visible_items` |
| `show_refresh` | Wahrheitswert | `false` | Zeigt im Kopf den Knopf *Jetzt aktualisieren* |
| `admin_actions` | Wahrheitswert | `false` | Blendet die Serveraktionen für Nutzer ohne Adminrechte aus, siehe [Rechte](#rechte) |

```yaml
type: custom:busch-unraid-server-card
```

## busch-unraid-system-card

Vorgabetitel: „System“. RAM-Auslastung als Ring, Mainboard und BIOS sowie
die disjunkte RAM-Aufteilung in System, Cache, Puffer und frei. Verfügbarer
RAM ist eine zusätzliche Kennzahl. Boot, Log und Docker-Image haben eigene
Ringe und Kapazitäten; bei Docker im Verzeichnismodus gibt es keinen
Image-Ring. Temperaturen folgen darunter.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `show_temperatures` | Wahrheitswert | `true` | Älterer Schalter, weiter gültig: wie die ID `temperatures` in `visible_items` (CPU-, Mainboard- und weitere aktive Temperaturfühler) |

```yaml
type: custom:busch-unraid-system-card
```

## busch-unraid-cpu-card

Vorgabetitel: „Prozessor“. Gesamtlast als Balken, Load (1 min),
CPU-Temperatur, CPU-Modell, Package-Leistung und die Gesamtlast als
Verlaufslinie mit Zeitraum sowie Minimum und Maximum. Der Aufklapper
*CPU-Kerne* (mit Pfeil) öffnet ein Raster der Kerne mit ihren numerischen
Linux-IDs. Leistungszeilen ohne Messwert entfallen. Der Verlauf wird nur
geladen, solange die Karte sichtbar und ausgeklappt ist: einmal beim ersten
Anzeigen, danach hängt die Karte jeden neuen Lastwert live an die Linie an.
Neu geladen wird nur bei anderem Zeitraum, nach einem Verbindungsabbruch
oder wenn Werte verpasst wurden (Lücke).

**CPU-Temperatur:** ab 80 °C steht hinter dem Wert „hoch“ mit Warnpunkt, ab
90 °C „kritisch“ mit Fehlerpunkt (auch in der System-Karte). Die Integration
liefert keine Grenzwerte des Prozessors, deshalb sind die Schwellen fest.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `history_minutes` | Auswahl `5` · `10` · `30` · `60` | `10` | Minuten, die die Verlaufslinie zeigt; andere Werte fallen auf 10 zurück |
| `show_history` | Wahrheitswert | `true` | Älterer Schalter, weiter gültig: wie die ID `history` in `visible_items` |

```yaml
type: custom:busch-unraid-cpu-card
history_minutes: "30"
```

## busch-unraid-gpu-card

Vorgabetitel: „GPU“. Last, Speicher, Temperatur, Leistung und Lüfter der
Grafikkarte; alle Werte stehen bündig in einer rechten Spalte, Last und
Speicher zusätzlich als Balken. Der Untertitel nennt Modell und
Treiberversion; ohne GPU „Keine GPU gefunden.“ Keine weiteren Parameter.

```yaml
type: custom:busch-unraid-gpu-card
```

## busch-unraid-array-card

Vorgabetitel: „Array und Pools“. Je Gruppe (Array, jeder Pool, Boot) ein
Untertitel mit gemessener Belegung und Kapazität (z. B. „Array · 768 GiB von
1,5 TiB“) und eine Tabelle Gerät · Status · Temp. · Belegung; schlafende
Platten sind als „schläft“ markiert. Auf schmalen Karten werden die
Tabellenzeilen gestapelt statt seitlich gescrollt. SMART-Textstatus,
Cachezeitpunkt und Warnungsdetails ergänzen die Platten; Poolzustand,
Dateisystem und explizite Mitglieder ergänzen die Gruppen. Die Aktionen
Array starten/stoppen und alle Platten schlafen legen sind immer bestätigt.

Die Kapazitäten benötigen die Sensoren `disk_used` und `disk_total` aus
Unraid SSH ab 0.8.1. Das Array summiert ausschließlich Datenlaufwerke, keine
Paritätsplatten. Je Pool wird das logische Dateisystem einmal gezählt;
weitere Poolmitglieder erhöhen die Kapazität nicht. Boot bleibt separat.
Fehlende, nicht verfügbare oder unvollständige Messwerte erscheinen als „–“;
aus Prozentwerten werden keine Größen geschätzt. Die Anzeige berücksichtigt
die in Home Assistant gewählte Einheit und formatiert binär (KiB bis PiB).

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `show_boot` | Wahrheitswert | `true` | Älterer Schalter, weiter gültig: wie die ID `boot` in `visible_items` (USB-Stick bzw. Bootgerät als eigene Gruppe) |
| `admin_actions` | Wahrheitswert | `false` | Blendet Array starten/stoppen und Schlafenlegen für Nutzer ohne Adminrechte aus, siehe [Rechte](#rechte) |

```yaml
type: custom:busch-unraid-array-card
visible_items: [array, pools, smart]
```

## busch-unraid-parity-card

Vorgabetitel: „Parität“. Zeigt „Prüfung läuft“ oder „Keine Prüfung aktiv“,
„Prüfung pausiert“ oder eine andere Sync-Aktion, den Fortschritt und die
Fehlerzahl; ohne Paritätsplatte „Keine Paritätsplatte
vorhanden.“ Starten prüft ausschließlich ohne Korrektur; Pausieren,
Fortsetzen und Abbrechen verlangen ebenfalls eine Bestätigung.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `admin_actions` | Wahrheitswert | `false` | Blendet die Paritätsaktionen für Nutzer ohne Adminrechte aus, siehe [Rechte](#rechte) |

```yaml
type: custom:busch-unraid-parity-card
```

## busch-unraid-airflow-card

Vorgabetitel: „Airflow“. Lüfter-Raster mit Name, U/min und – bei PWM-Steuerung –
Stufe in Prozent; die Lüfteranzahl steht im Untertitel.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `hide_idle` | Wahrheitswert | `false` | Blendet Lüfter mit 0 U/min aus (nicht verfügbare bleiben sichtbar) |

```yaml
type: custom:busch-unraid-airflow-card
hide_idle: true
```

## busch-unraid-shares-card

Vorgabetitel: „Shares“. Tabelle Name · Belegt · Frei, sortiert nach Name; die
Anzahl steht im Untertitel. Mit aktuellen Zusatzdaten kommen Sicherheit,
Exportstatus und Streams hinzu. Streams zählen offene eindeutige Pfade
wie im Unraid-Dashboard; sie sind keine Anzahl von SMB-Sitzungen.
Keine weiteren Parameter.

```yaml
type: custom:busch-unraid-shares-card
```

## busch-unraid-vm-usage-card

Vorgabetitel: „VM-Nutzung“. Je laufender VM ein Balken für die Gast-CPU und
der RAM; die Gast-CPU bleibt 100 % je vollständig belegtem Hostkern und
kann deshalb über 100 % liegen. Daneben stehen der gesonderte Host-CPU-Anteil,
Netz empfangen/senden und Datenträger lesen/schreiben. Ohne laufende VM
„Keine laufenden VMs.“ Keine weiteren Parameter.

```yaml
type: custom:busch-unraid-vm-usage-card
```

## busch-unraid-interface-card

Vorgabetitel: „Interfaces“. Jedes Interface steht für sich: Name, Zustand,
Typ, Empfang, Senden, Linkgeschwindigkeit und MTU. Empfang und Senden sind
Byte pro Sekunde, keine Bitrate. Überlappende physische, Bond-, Bridge- und
VLAN-Links werden nicht addiert. Namen sind natürlich sortiert.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `show_virtual` | Wahrheitswert | `true` | Zeigt virtuelle Interfaces; ausgeschaltet bleiben nur physische Links |

```yaml
type: custom:busch-unraid-interface-card
show_virtual: true
```

Serveraktionen sind unabhängig von alten Container-/VM-Bestätigungsoptionen
immer bestätigt. Der Dialog nennt den Zielserver und die Auswirkung. Die
Integration prüft den aktuellen Zustand vor dem Ausführen. Nach Annahme
lautet das Feedback „Anfrage gesendet; Verbindung/Serverzustand prüfen“;
Verbindungsabbruch oder Timeout gilt nicht als bestätigter Erfolg und löst
keine automatische Wiederholung aus.

## busch-unraid-users-card

Vorgabetitel: „Benutzer“. Zeigt Benutzeranzahl, Anzahl ohne gesetztes Kennwort
und Benutzer · Beschreibung · Schreiben · Lesen. Die Kennwortwarnung ist
zusätzlich als Text sichtbar. Schreiben/Lesen zählt SMB-Shares mit der jeweiligen
Berechtigung; diese Werte sind keine I/O-Zähler oder Sitzungszahlen. Root und
Benutzer bei deaktiviertem SMB zeigen „–“ für unbekannte Berechtigungszahlen.
Die Quelle berücksichtigt bekannte exportierte User-, Disk- und Flash-Shares;
unsichere oder unvollständige Quellen werden sichtbar bezeichnet. Benutzernamen
und Beschreibungen sind für berechtigte Home-Assistant-Nutzer lesbar.
Keine weiteren Parameter und keine Benutzer- oder Kennwortaktionen.

```yaml
type: custom:busch-unraid-users-card
```

## busch-unraid-usb-card

Vorgabetitel: „USB-Geräte“. Tabelle Port · Name · Zustand · VM/Remote, optional
mit Linkgeschwindigkeit. „Am Host erkannt“ behauptet keine freie Verfügbarkeit.
VM- und Remoteziele erscheinen nur für belegte aktuelle Verbindungen;
fehlendes Mapping bleibt unbekannt. USB-Manager ist optional. Geräte hinter
vollständig per VFIO durchgereichten USB-Controllern sind am Host unsichtbar;
das Inventar kann sie daher nicht vollständig erfassen. Keine USB-Steuerung.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `show_hubs` | Wahrheitswert | `true` | Zeigt USB-Hubs zusätzlich zu den übrigen erkannten Geräten |

```yaml
type: custom:busch-unraid-usb-card
show_hubs: false
```

## busch-unraid-coral-card

Vorgabetitel: „Coral TPU“. Tabelle Gerät · Zustand · Temperatur für PCI-Coral;
nur bekannter Kernelstatus führt zu „Bereit“. Fehlende Temperaturen erscheinen
als „Nicht verfügbar“. USB-Coral erscheint mit „USB erkannt, Status/Temperatur
nicht verfügbar“: Anwesenheit belegt weder Betriebsbereitschaft noch Inferenz.
Ohne Geräte erscheint „Keine Coral TPU gefunden“, bei Quellenfehlern ein
Fehlerhinweis. Keine weiteren Parameter, kein Reset oder Treiberwechsel.

```yaml
type: custom:busch-unraid-coral-card
```

## busch-unraid-vm-card

Zwei Ansichten, je nach `device_id`:

- **Server** (Gerätemodell *Unraid*) oder leer → Liste aller VMs des Servers
  mit Symbol, Name und Zustand. Der Knopf *Alle VMs* blendet gestoppte VMs ein
  oder aus; das ändert nur die Anzeige, nicht die gespeicherte Konfiguration.
- **Einzelne VM** (Gerätemodell *Virtual machine*, so wie in Busch Cards
  ≤ 0.21 konfiguriert) → Einzelansicht: Zustand neben dem Namen, darunter die
  Aktionen in einer Zeile (Umbruch nur, wenn der Platz nicht reicht), CPU und
  RAM nur, solange die VM läuft.

Aktionen je VM: Starten, Herunterfahren (fordert den Gast zum geordneten
Ausschalten auf), Neu starten und Sofort ausschalten (fragt immer mit
Datenverlustwarnung nach). Es erscheinen nur Aktionen, die die Integration
für die VM anbietet.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `device_id` | Gerät | leer | Unraid-Server für die VM-Liste oder eine einzelne VM. Leer: der einzige Server. |
| `title` | Text | leer | Eigener Titel; leer verwendet den VM-Namen bzw. „Virtuelle Maschinen“ |
| `show_all` | Wahrheitswert | `false` | Zeigt auch gestoppte VMs |
| `layout` | `compact` \| `detailed` | `detailed` | Kompakt oder ausführlich |
| `visible_items` | Liste | alle Abschnitte | Angezeigte Abschnitte, siehe [Anzeige und Einklappen](#anzeige-und-einklappen) |
| `collapsed_items` | Liste | leer | Kennzahlen in der Zeile unter dem Kopf, wenn die Karte eingeklappt ist |
| `show_status` | Wahrheitswert | `true` | Älterer Schalter, weiter gültig: wie die ID `status` |
| `show_controls` | Wahrheitswert | `true` | Zeigt unterstützte Aktionen |
| `show_restart` | Wahrheitswert | `true` | Neustart anzeigen; nur mit nativem Neustart-Button der Integration verfügbar |
| `confirm_stop` | Wahrheitswert | `true` | Fragt vor dem Stoppen nach |
| `confirm_restart` | Wahrheitswert | `true` | Fragt vor dem Neustart nach |
| `admin_actions` | Wahrheitswert | `false` | Blendet die VM-Aktionen für Nutzer ohne Adminrechte aus, siehe [Rechte](#rechte) |
| `show_cpu` | Wahrheitswert | `true` | Älterer Schalter, weiter gültig: wie die ID `cpu` (CPU in Prozent je Kern; über 100 % ist möglich) |
| `show_ram` | Wahrheitswert | `true` | Älterer Schalter, weiter gültig: wie die ID `ram` (Gastverbrauch, sonst ausdrücklich zugewiesener RAM) |
| `display_mode` | `auto` \| `image` \| `icon` | `auto` | Automatisch bevorzugt verfügbare Bilder; *Bild* bevorzugt das eigene Bild, *Icon* zeigt nur das Icon |
| `image` | Text | leer | Optionale Bild-URL; leer verwendet vorhandenes Bild oder Icon |
| `icon` | Icon | leer | Optionales `mdi:`-Icon für Anzeige und Bildfehler; leer verwendet das VM-Icon |
| `debug` | Wahrheitswert | `false` | Zeigt zugeordnete IDs zur lokalen Diagnose |

```yaml
type: custom:busch-unraid-vm-card
show_all: true
```

## busch-unraid-docker-card

![Docker-Karte mit Compose-Stacks und Containern neben der VM-Liste mit Aktionen für die VM Windows 11](docs/preview-docker-vm.png)

Docker-Übersicht eines Unraid-Servers, angelehnt an das Docker-Widget des
Unraid-Dashboards: je Compose-Stack eine Kachel, je eigenständigen Container
eine Kachel, mit Containerbild (ersatzweise Symbol), Name und Zustand
(„4/4 gestartet“, „Gestoppt · 0/2“, *Gestartet*, *Gestoppt*, *Pausiert*,
*Nicht verfügbar*, *Update läuft*). Vorgabetitel: „Docker-Container“, der
Untertitel nennt gestartete und alle Container.

- **Ausklappen:** der Pfeil an einer Stack-Kachel blendet dessen Container
  direkt dahinter ein. **Umschalt + Plus** klappt alle Stacks auf,
  **Umschalt + Minus** alle zu.
- **Aktionen:** ein Klick oder Tipp auf eine Kachel öffnet ihr Menü (am Handy
  als Blatt am unteren Rand): Aus-/Einklappen, Starten, Stoppen, Neu starten,
  Update bzw. *Alle aktualisieren* (nur wenn ein Update vorliegt) und Details.
  Escape, Zurück, das Kreuz oder ein Klick daneben schließen das Menü.
- Die Spaltenzahl passt sich an die Kartenbreite an (eine Spalte am Handy,
  bis zu vier auf breiten Karten).

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `device_id` | Auswahl | der einzige Server | Unraid-Server, dessen Container gezeigt werden |
| `title` | Text | „Docker-Container“ | Eigener Kartentitel |
| `hide_stopped` | Wahrheitswert | `false` | Blendet gestoppte Stacks und Container aus |
| `sort` | `name` \| `state` | `name` | Sortiert die Kacheln nach Name oder Zustand |
| `start_expanded` | Wahrheitswert | `false` | Zeigt die Container jedes Stacks schon beim Laden |
| `columns` | `auto` \| `1` … `4` | `auto` | Legt die Spaltenzahl fest; automatisch passt sie an die Kartenbreite an |
| `show_cpu_ram` | Wahrheitswert | `false` | Zeigt in der Unterzeile laufender Container Prozessor und Speicher („Gestartet · 1 % · 180 MiB“); fehlt ein Wert, entfällt nur er; gestoppte Container und Stacks zeigen keine Werte |
| `visible_items` | Liste | alle Abschnitte | Angezeigte Abschnitte: `summary`, `stacks`, `containers` |
| `collapsed_items` | Liste | leer | Eingeklappt: `summary` („Gestartet 3/7“) |
| `confirm_stop` | Wahrheitswert | `true` | Fragt vor dem Stoppen nach |
| `confirm_restart` | Wahrheitswert | `true` | Fragt vor dem Neustart nach |
| `confirm_update_all` | Wahrheitswert | `false` | Fragt vor *Alle aktualisieren* nach |
| `admin_actions` | Wahrheitswert | `false` | Blendet Starten, Stoppen, Neustart und Updates für Nutzer ohne Adminrechte aus, siehe [Rechte](#rechte) |

```yaml
type: custom:busch-unraid-docker-card
hide_stopped: true
```

Mit Prozessor und Speicher je Container:

```yaml
type: custom:busch-unraid-docker-card
show_cpu_ram: true
```

Pausieren, Bearbeiten und Entfernen von Containern bietet die Karte nicht an:
die Integration stellt dafür keine Aktionen bereit.

## Stack- und Container-Karte

Beide werden über `device_id` an ein Gerät der Integration gebunden (Modell
*Compose stack* bzw. *Docker container*). Ist die Zuordnung nicht eindeutig,
bleiben die Steuerungen aus Sicherheitsgründen gesperrt. Ein
Update-Fortschritt erscheint nur, wenn die Integration echte Werte liefert.

Gemeinsame Schlüssel (S = Stack, C = Container):

| Schlüssel | Typ | Vorgabe | S | C | Bedeutung |
| --- | --- | --- | :-: | :-: | --- |
| `title` | Text | Gerätename | ja | ja | Eigener Kartentitel |
| `device_id` | Auswahl | erstes passendes Gerät | ja | ja | Unraid-Gerät; im Kartenvorschlag ist das erste passende vorbelegt |
| `switch_entity` | Entität | automatisch | ja | ja | Ordnet bei älterem Backend einen Schalter ausdrücklich zu |
| `layout` | `compact` \| `detailed` | `detailed` | ja | ja | Bestimmt den Umfang der Angaben |
| `visible_items` | Liste | alle Abschnitte | ja | ja | Angezeigte Abschnitte, siehe [Anzeige und Einklappen](#anzeige-und-einklappen) |
| `collapsed_items` | Liste | leer | ja | ja | Kennzahlen in der Zeile unter dem Kopf, wenn die Karte eingeklappt ist |
| `show_status` | Wahrheitswert | `true` | ja | ja | Älterer Schalter, weiter gültig: wie die ID `status` |
| `show_controls` | Wahrheitswert | `true` | ja | ja | Zeigt verfügbare Start- und Stoppaktionen |
| `show_updates` | Wahrheitswert | `true` | ja | ja | Zeigt zugeordnete verfügbare Updates |
| `show_restart` | Wahrheitswert | `true` | ja | ja | Zeigt ausschließlich native Neustartaktionen; ohne Unterstützung der Integration nicht verfügbar |
| `confirm_stop` | Wahrheitswert | `true` | ja | ja | Fragt vor dem Stoppen nach |
| `confirm_restart` | Wahrheitswert | `true` | ja | ja | Fragt vor dem Neustart nach |
| `confirm_update_all` | Wahrheitswert | `false` | ja | – | Fragt vor *Alle aktualisieren* nach |
| `admin_actions` | Wahrheitswert | `false` | ja | ja | Blendet Steuer- und Update-Knöpfe für Nutzer ohne Adminrechte aus, siehe [Rechte](#rechte) |
| `display_mode` | `auto` \| `image` \| `icon` | `auto` | ja | ja | Automatisch bevorzugt vorhandene Bilder, dann eigenes Bild und Icon |
| `image` | Text | leer | ja | ja | Optionale Bild-URL, kein Docker-Image-Tag |
| `icon` | Icon | leer | ja | ja | Optionales `mdi:`-Icon; Ersatz bei fehlendem oder fehlerhaftem Bild |
| `show_cpu` | Wahrheitswert | `true` | ja | ja | Älterer Schalter, weiter gültig: wie die ID `cpu` (nur zuverlässig zugeordnete Werte) |
| `show_ram` | Wahrheitswert | `true` | ja | ja | Älterer Schalter, weiter gültig: wie die ID `ram` |
| `debug` | Wahrheitswert | `false` | ja | ja | Zeigt die zugeordneten Entity-IDs zur lokalen Diagnose |

### busch-unraid-stack-card

Compose-Stack mit laufenden Containern, Stacksteuerung und zugeordneten
Updates.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `show_containers` | Wahrheitswert | `true` | Älterer Schalter, weiter gültig: wie die ID `containers` (Containerliste des Stacks) |
| `state_filter` | `all` \| `running` \| `stopped` | `all` | Zeigt alle, laufende oder gestoppte Container |
| `sort` | `name` \| `state` | `name` | Sortiert Container nach Name oder Zustand |
| `start_expanded` | Wahrheitswert | `true` | Öffnet die Containerliste beim Laden |

```yaml
type: custom:busch-unraid-stack-card
device_id: YOUR_STACK_DEVICE_ID
```

### busch-unraid-container-card

Einzelner eigenständiger oder Compose-Container.

| Schlüssel | Typ | Vorgabe | Bedeutung |
| --- | --- | --- | --- |
| `container_key` | Auswahl | der einzige Container | Wählt einen Container anhand seiner Backendkennung, wenn das Gerät mehrere hat |
| `update_entity` | Entität | automatisch | Ordnet bei älterem Backend das passende Update ausdrücklich zu |

```yaml
type: custom:busch-unraid-container-card
device_id: YOUR_DEVICE_ID
container_key: YOUR_CONTAINER_KEY
```

## Anzeige und Einklappen

Jede Karte hat im Editor zwei Häkchenlisten:

- **Angezeigt** (`visible_items`): Abschnitte, die bei ausgeklappter Karte zu
  sehen sind. Fehlt der Schlüssel, zeigt die Karte alles wie bisher. Die
  Reihenfolge auf der Karte ist fest, nicht die Reihenfolge der Liste. Sind
  alle Abschnitte abgewählt, bleiben Kopf und Aktionen stehen.
- **Eingeklappt anzeigen** (`collapsed_items`): Kennzahlen, die bei
  eingeklappter Karte in einer Zeile unter dem Kopf stehen, z. B.
  `CPU 12 % · RAM 8 GiB`. Vorgabe: keine, also nur der Kopf. Nicht verfügbare
  Werte entfallen; eine gestoppte VM oder ein gestoppter Container zeigt kein
  CPU/RAM.

Unbekannte IDs werden ignoriert. Die älteren Einzelschalter (`show_clock`,
`show_temperatures`, `show_history`, `show_boot`, `show_status`, `show_cpu`,
`show_ram`, `show_containers`) bleiben gültig, solange `visible_items` fehlt;
steht `visible_items` in der Konfiguration, gilt es. Beim nächsten Speichern
im Editor ersetzt `visible_items` die älteren Schalter. Filter wie
`show_virtual`, `show_hubs`, `hide_idle` oder `show_all` sowie die
Aktionsschalter (`show_controls`, `show_updates`, `show_restart`) bleiben
eigene Optionen.

| Karte | IDs für `visible_items` | davon für `collapsed_items` |
| --- | --- | --- |
| Server | `clock`, `uptime`, `array`, `mover`, `model`, `registration` | `uptime`, `array`, `mover` |
| System | `ram`, `filesystems`, `hardware`, `memory`, `temperatures` | `ram`, `temperatures` (CPU-Temperatur) |
| Prozessor | `temperature`, `load_average`, `load`, `power`, `cores`, `history` | `temperature`, `load_average`, `load`, `power` |
| GPU | `util`, `vram`, `temperature`, `power`, `fan` | alle; bei mehreren GPUs mit Nummer |
| Array und Pools | `array`, `pools`, `boot`, `smart` | `array`, `pools`, `boot` |
| Parität | `state`, `progress`, `errors` | alle |
| Airflow | `summary`, `fans` | `summary` (Anzahl Lüfter) |
| Shares | `summary`, `shares`, `share_details` | `summary` |
| VM-Nutzung | `summary`, `cpu`, `ram`, `host_cpu`, `io` | `summary` (laufende VMs) |
| Interfaces | `state`, `kind`, `rx`, `tx`, `speed`, `mtu` (der Name bleibt immer) | keine |
| Benutzer | `summary`, `permission_help`, `users`, `description` | `summary` |
| USB-Geräte | `summary`, `limits`, `devices` | `summary` |
| Coral TPU | `summary`, `tpus` | `summary` |
| VM (Liste und einzeln) | `status`, `cpu`, `ram`, `vms` | `status`, `cpu`, `ram` (einzeln), `vms` (Liste) |
| Docker-Übersicht | `summary`, `stacks`, `containers` | `summary` |
| Stack | `status`, `update_queue`, `cpu`, `ram`, `containers` | `status`, `cpu`, `ram`, `containers` |
| Container | `status`, `image`, `cpu`, `ram` | `status`, `cpu`, `ram` |

```yaml
type: custom:busch-unraid-cpu-card
visible_items: [temperature, load, cores]
collapsed_items: [load, temperature]
```

## Rechte

Mit `admin_actions: true` (Vorgabe `false`, Editorfeld „Aktionen nur für
Admins“) zeigt eine Karte Nutzern ohne Administratorrechte in Home Assistant
keine Knöpfe mehr, die etwas verändern:

- Server-, Array- und Paritätskarte: Server neu starten und ausschalten,
  Mover starten, *Jetzt aktualisieren*, Array starten und stoppen, alle Platten schlafen legen,
  Paritätsprüfung starten, pausieren, fortsetzen und abbrechen. Das Menü ⋮
  entfällt dann.
- Stack-, Container-, VM- und Docker-Karte: Starten, Stoppen bzw.
  Herunterfahren, Neu starten, Sofort ausschalten, Update und *Alle
  aktualisieren*.
- Server-, Array-, Paritäts- und VM-Karte: *Erneut versuchen*, wenn der
  Unraid-Server nicht erreichbar ist (lädt die Unraid-SSH-Integration neu).

Anzeige, Einklappen und *Details* bleiben. Ein Knopf, der noch aus einer
früheren Anzeige stammt, löst für einen Nicht-Admin ebenfalls nichts aus.
Administratoren sehen alles wie bisher. Die Option gilt je Karte; ohne sie
bleibt alles wie bisher.

**Die Karte ist keine Sicherheitsgrenze.** Sie blendet Knöpfe nur in der
Oberfläche aus. Die Integration `unraid_ssh` prüft serverseitig nicht, ob ein
Aufruf von einem Administrator kommt: Jeder in Home Assistant angemeldete
Nutzer kann ihre Schalter und Knöpfe weiter direkt auslösen, etwa über eine
andere Karte, die Entitätsansicht (auch *Details*) oder die
Entwicklerwerkzeuge.

## Bedienung und Darstellung

![Prozessor- und Array-Karte bei 320 px Breite im dunklen Thema, untereinander](docs/preview-mobil-dunkel.png)

- **Einklappen:** Der Pfeil oben rechts im Kopf jeder Karte (auch Stack,
  Container und einzelne VM) klappt sie bis auf den Kopf und die gewählte
  Kompaktzeile ein. Der Zustand wird je Karte im Browser gemerkt (je
  Kartentyp, Gerät und Titel, beim Container zusätzlich je Container) und
  gilt nur für dieses Gerät. Eingeklappte Server- und Prozessorkarten
  aktualisieren Uhr und Verlauf nicht im Minutentakt.
- **Bestätigungsdialog:** Stoppen, Herunterfahren, Neu starten und Sofort
  ausschalten fragen vorher nach (Sofort ausschalten immer). Der Dialog nennt
  das betroffene Objekt, z. B. „„Nextcloud“ stoppen?“. *Alle
  aktualisieren* fragt nur mit `confirm_update_all: true` nach. Der Dialog schließt mit
  Escape, Browser-Zurück oder *Abbrechen*; ein Klick daneben schließt ihn
  bewusst nicht, damit nichts versehentlich ausgelöst oder verworfen wird.
  Während eine Aktion läuft, ist der Knopf gesperrt; ein Fehler wird mit dem
  nächsten Schritt angezeigt.
- **Zustände:** Solange Home Assistant die Register noch lädt, zeigen die
  Karten „Wird geladen …“ statt eines Leerzustands. Sind die Hauptsensoren
  eines Servers nicht verfügbar, bleibt der Kopf stehen und der Inhalt zeigt
  „Nicht verfügbar“; ein unbekannter Paritäts- oder VM-Zustand wird als
  solcher angezeigt, nicht als „ruht“ bzw. „Keine laufenden VMs“.
- **Tastatur:** Alle Knöpfe sind per Tab erreichbar und haben einen sichtbaren
  Fokus.
- Status wird nie nur über Farbe gezeigt, immer auch als Text. Die Karten
  passen sich schmalen Breiten an (ab 320 px, Sections-Layout).

## Theme-Variablen

Es gibt keine eigenen Variablen. Die Karten übernehmen die Standardvariablen
von Home Assistant: `--primary-text-color`, `--secondary-text-color`,
`--primary-color`, `--card-background-color`,
`--secondary-background-color`, `--divider-color`, `--error-color`,
`--warning-color`, `--success-color`, `--ha-card-border-radius` sowie die
`--ha-space-*`- und `--ha-font-*`-Größen. Das gewählte Theme gilt also auch
hier, hell wie dunkel.

## Entwicklung

`dist/unraid-cards.js` ist Quelltext und Auslieferung zugleich (reines
Vanilla-JS, kein Build). Hinweise zu Aufbau, Tests und Renderprüfung:
[docs/entwicklung.md](docs/entwicklung.md).

## Lizenz

MIT, siehe [LICENSE](LICENSE).
