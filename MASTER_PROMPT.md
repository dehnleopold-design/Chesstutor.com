# Master-Prompt (Grundlage dieser Umsetzung)

**Ziel:** Eine eigene, komplett kostenlose Schach-Website im Stil von „Chess Raps“ mit eingebautem Tutor, die statisch über GitHub Pages oder Vercel veröffentlicht wird (kein Backend, keine laufenden Kosten, keine API-Keys).

**Produkt**
1. **Gegen Bots spielen** (400–3000 Elo). Optional mit Tutor: *Aus*, *Tipps* (bester Zug + Begründung) oder *Live-Coaching* (jeder Zug wird bewertet – Bester Zug / Gut / Ungenauigkeit / Fehler / Patzer –, Fehler werden erklärt, bessere Alternative anzeigbar, Bewertungsleiste, Zug zurücknehmen).
2. **Eröffnungstrainer:** viele Eröffnungen (Weiß, Schwarz gegen 1.e4/1.d4, Fallen), Lernmodus mit Erklärungen, Übungsmodus gegen Buchzüge mit Korrektur, **Stil-Quiz**, das die passendsten Eröffnungen empfiehlt.
3. **Klassiker / Weltmeisterpartien:** der Computer spielt berühmte Partien mit Kommentar nach; Modus „Züge raten“; eigene PGN ladbar.
4. **chess.com-Anbindung:** Benutzernamen eingeben → Match History, Ergebnis-/Eröffnungsstatistik, Tutor-Empfehlung aus den eigenen Schwächen, **Partieanalyse** (Stockfish im Browser) mit Genauigkeit, Bewertungsgraph, Fehlerliste und Fehler-Training.

**Design:** schlicht und dunkel wie chess.com (grünes Brett, Seitennavigation, Zugliste, Spielerleisten, Eröffnungsname, Eval-Leiste), flüssige Zuganimationen, Drag & Drop **und** Klickzüge, Legal-Move-Punkte, letzter-Zug-Markierung, Schach-Hervorhebung, Umwandlungsauswahl, Pfeile per Rechtsklick, Sounds (synthetisch), responsiv bis Handy.

**Technik / Randbedingungen**
- Reines HTML/CSS/ES-Module, **kein Build-Schritt**, keine Server. Läuft auf GitHub Pages (Actions-Workflow liegt bei) oder Vercel (Import ohne Einstellungen).
- Engine: Stockfish.js (WASM, single-threaded „lite“) im Web Worker – braucht keine speziellen Header. Regeln: chess.js. Alles ins Repo „vendored“, keine CDN-Abhängigkeit zur Laufzeit.
- Schwache Bots (< 1320 Elo) werden per MultiPV + gewichteter Zufallswahl simuliert.
- Zugbewertung über Gewinnwahrscheinlichkeit (Lichess-Formel), Genauigkeit pro Zug daraus; Erklärungstexte aus Engine-Linien (Materialverlust in der PV, verpasstes Matt, Begründung des besten Zugs).
- Inhalte (Eröffnungen, Partien) werden per Test auf Regelkonformität geprüft (`tests/validate-*.mjs`).
- Rechtliches: Keine Assets von chess.com kopieren (urheberrechtlich geschützt) – Optik nachbauen, Figuren aus einem freien Satz (cburnett, CC BY-SA 3.0/GPL). Wegen Stockfish (GPL-3.0) steht das Projekt unter GPL-3.0.
