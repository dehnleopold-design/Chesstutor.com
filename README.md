# Chesstutor

Kostenloser Schach-Tutor im Browser – im Stil von chess.com/Chess Raps: gegen Bots spielen (mit Live-Coaching), Eröffnungen lernen, Weltklasse-Partien nachspielen, eigene chess.com-Partien analysieren. Alles läuft client-seitig (Stockfish als WebAssembly), es gibt **keinen Server, keine Datenbank, keine Kosten**.

➡ Die Grundlage der Umsetzung steht in [`MASTER_PROMPT.md`](MASTER_PROMPT.md).

## Funktionen

| Bereich | Inhalt |
|---|---|
| **Spielen** | 9 Bots (400–3000 Elo), Farbwahl, Tutor *Aus / Tipps / Live-Coaching*, Eval-Leiste, Zug zurücknehmen, Remis/Aufgeben, Partie danach analysieren |
| **Eröffnungen** | 33 Linien (inkl. Fallen), Lernmodus mit Erklärungen, Übungsmodus mit Korrektur, Stil-Quiz mit Empfehlungen, „Ab hier gegen Bot spielen“ |
| **Klassiker** | Opernpartie, Unsterbliche, Immergrüne, Fischer–Byrne, Fischer–Spassky (WM 1972, P. 6), Karpow–Kasparow (WM 1985, P. 16), Kasparow–Topalow, Deep Blue–Kasparow; „Züge raten“-Modus; eigene PGN |
| **Meine Partien** | chess.com-Benutzername → Match History, Filter, Eröffnungsstatistik, Tutor-Empfehlung |
| **Analyse** | Stockfish bewertet jeden Zug (Genauigkeit, Bewertungsgraph, Brillant … Patzer), Erklärungen, Fehler-Training |

## Lokal starten

```bash
python3 -m http.server 8000      # oder: npx serve .
# → http://localhost:8000
```
(ES-Module & Web Worker brauchen einen HTTP-Server; `file://` funktioniert nicht.)

## Kostenlos veröffentlichen

**Option A – GitHub Pages** (Workflow liegt in `.github/workflows/pages.yml`)
1. In GitHub: *Settings → Pages → Build and deployment → Source: **GitHub Actions***.
2. Auf `main` mergen/pushen → die Seite ist unter `https://<user>.github.io/<repo>/` erreichbar.

**Option B – Vercel (Hobby-Plan, kostenlos)**
1. [vercel.com/new](https://vercel.com/new) → Repo importieren.
2. Framework Preset: *Other*, Build Command leer, Output Directory leer (Root). Deploy.

## Tests

```bash
node tests/validate-openings.mjs   # alle Eröffnungslinien legal?
node tests/validate-games.mjs      # alle Klassiker legal, Mattstellungen korrekt?
# Browser-Smoke-Tests (Playwright, Server auf :8123 nötig):
NODE_PATH=$(npm root -g) node tests/e2e-smoke.cjs
NODE_PATH=$(npm root -g) node tests/e2e-edge.cjs
```

## Eigene Inhalte ergänzen
- Eröffnungen: `js/openings.js` (SAN-Linien, Stil-Werte für das Quiz, Notizen pro Zug).
- Partien: `js/games.js` (SAN-Zugfolge + Highlights) – oder zur Laufzeit per PGN-Import.
- Danach `node tests/validate-*.mjs` ausführen: Tippfehler in Zügen fallen sofort auf.

## Bekannte Grenzen
- Die Figuren sind der freie „Cburnett“-Satz, nicht die proprietären von chess.com; Optik und Bedienung sind nachgebaut, nicht kopiert (Urheberrecht).
- Die lite-Engine ist deutlich stärker als jeder Mensch, aber schwächer als Vollversion-Stockfish; Analysen sind Näherungen (Tiefe wählbar).
- Erklärtexte des Tutors sind regelbasiert aus Engine-Linien abgeleitet – hilfreich, aber keine echte „Sprachanalyse“.
- Keine Schachuhr, kein Online-Multiplayer, keine Premoves.
- chess.com-Daten kommen über deren öffentliche Datenschnittstelle; ändert chess.com diese, muss `js/chesscom.js` angepasst werden. Fallback: PGN unter „Analyse“ einfügen.

## Lizenz & Quellen
GPL-3.0 (siehe `LICENSE`), da [Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0) enthalten ist. Regeln: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2). Figuren: „Cburnett“ via Lichess (CC BY-SA 3.0 / GPL). Nicht mit chess.com verbunden.


## Eröffnungstrainer: Pfeile & Übungsmatches

- Lern- und Übungsmodus zeigen den nächsten Buchzug als **grünen Pfeil** (Hauptlinie kräftig, Varianten blass; abschaltbar). Du kannst trotzdem **frei ziehen**: Ein Nicht-Buchzug wird gespielt, der Tutor nennt den Buchzug, du kannst zurücknehmen oder ab hier gegen den Bot weiterspielen.
- Tab **⚔ Übungsmatches**: zwei Eröffnungen treten gegeneinander an (`MATCHES` in `js/openings.js`). Der Bot folgt seiner Eröffnung, solange die Partie in der Linie bleibt, danach zieht die Engine. Mit Tipps siehst du Buchzüge als grüne, später Engine-Tipps als blaue Pfeile.
- Auf schmalen Bildschirmen (iPad hochkant) kleben Zugsteuerung und Tutor-Text direkt unter dem Brett; Pfeiltasten ←/→ funktionieren überall.
- Tests: `node tests/validate-matches.mjs`, `node tests/e2e-match.cjs`.
