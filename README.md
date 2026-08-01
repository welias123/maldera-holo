# Holo-Kabinett · Nationalbank von Maldera

Interaktives Schaukabinett für eine **erfundene** Währung. Acht Banknoten und sechs Münzen,
jedes Stück mit einer eigenen Folienart. Alles läuft ohne Bibliothek und ohne Bilddateien.

**Maldera gibt es nicht.** Sämtliche Stücke sind Muster ohne Zahlungsmitteleigenschaft.

## Was hier passiert

**Die Stücke sind Vektorgrafik, kein Bild.** `art.js` rechnet jeden Schein und jede Münze
zur Laufzeit als SVG aus — Guillochen als Epizykloiden, Wellenraster, Rosetten,
Mikroschrift am Rand, Strahlenkränze, Riffelrand und ein prozeduraler Unterschriftszug.
Dadurch bleibt alles auf jeder Auflösung gestochen scharf, egal wie weit man hineinzoomt.

**Die Folien sind reines CSS.** Neun Arten, jede mit eigenem Blendmodus:

| Folie | Machart |
|---|---|
| Prisma | Spektral-Sweep plus Beugungsgitter |
| Chrom | harte Hell-Dunkel-Bänder wie poliertes Metall |
| Nordlicht | fließende Vorhänge aus zwei Radialverläufen |
| Kristall | konische Facetten mit harten Kanten |
| Plasma | rotierender Kern über einem Zeilenraster |
| Aurum | Goldverlauf mit Guillochierung |
| Ölfilm | weich ineinanderlaufende Interferenzfarben |
| Onyx | dunkle Folie, Farbe nur an den Kanten |
| Moiré | zwei gegeneinander verdrehte Raster |

**Dazu vier laute Sachen:** ein Partikelfeld aus 240 Glimmern, die gegen die Neigung
parallaxen und aufblitzen, wenn das Licht an ihnen vorbeistreicht; ein anamorpher
Lens-Flare am Glanzpunkt; ein Prisma-Burst beim Umdrehen; und ein **UV-Modus**, der
fluoreszierende Sicherheitsfasern und eine verborgene Leuchtprägung aufdeckt.

**Volumen-Modus.** Auf Knopfdruck bekommen die Stücke echte Geometrie statt einer
flachen Ebene:

- Die **Münze** wird zum Zylinder — zwei Deckflächen plus eine Mantelfläche aus
  56 Segmenten, die per `rotateZ · translateY · rotateX(90°)` auf den Umfang gesetzt
  werden. Der Mantel trägt Metallverlauf und Riffelung.
- Der **Schein** zerfällt in neun senkrechte Streifen, die als Sehnen auf einem
  Zylinderbogen sitzen. Position und Winkel kommen aus der Bogengeometrie
  (`R = Breite / Winkel`), damit die Kanten bündig bleiben statt aufzuklaffen.
  Die Grafik läuft durchgehend darüber, jeder Streifen hat Vorder-, Rückseite und
  Schnittkanten, und was sich vom Licht wegdreht wird dunkler.

Ziehen dreht frei in beide Achsen, beim Loslassen läuft die Drehung mit Schwung aus.

## Bedienung

| Eingabe | Wirkung |
|---|---|
| Maus bewegen | kippt das Stück, die Folie wandert mit |
| Klick / `Leertaste` / `F` | umdrehen |
| `←` `→` | Stück wechseln |
| `M` | zwischen Scheinen und Münzen umschalten |
| `U` | UV-Licht |
| `3` | Volumen-Modus |
| Ziehen (im Volumen-Modus) | frei drehen, läuft mit Schwung aus |

Regler für Folienstärke, Glitzer, Lichtwinkel, Neigung und — im Volumen-Modus —
Biegung des Scheins.

## Lokal starten

Die Seite lädt `art.js` als separates Skript, braucht also einen Server —
per Doppelklick auf `index.html` bleibt sie leer.

```bash
python -m http.server 4733
```

Dann `http://localhost:4733` öffnen.

## Aufbau

- `index.html` — Oberfläche, Folien-CSS, Kipp-Logik, Partikelfeld
- `art.js` — die Vektorwerkstatt: `buildNote`, `buildNoteBack`, `buildCoin`, `buildCoinBack`
  plus die Kurvenbausteine `rosette`, `spiro`, `waveField`, `rays`, `star`, `uvFibers`

Neue Stückelung anlegen: einen Eintrag in `NOTES` bzw. `COINS` in `index.html` ergänzen —
Wert, Wortlaut, Folienart, Druckfarbe, Papierton und Akzentfarbe. Der Rest ergibt sich.
