// Berühmte Partien. Die Kommentare sind eigene, knappe Zusammenfassungen.
// moves: Zugfolge in SAN; result: '1-0' | '0-1' | '1/2-1/2'; highlights: [Zug (SAN), Kommentar, n-tes Auftreten (Standard 1)]
const P = (s) => s.replace(/\{[^}]*\}/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);

export const GAMES = [
  {
    id: 'opera', cat: 'Klassiker', title: 'Die Opernpartie', white: 'Paul Morphy', black: 'Herzog von Braunschweig & Graf Isouard', event: 'Paris, Oper', year: 1858, result: '1-0',
    blurb: 'Das Lehrbuchbeispiel für Entwicklungsvorsprung. Morphy opfert Material für schnelle Figurenentwicklung und gewinnt mit einem Damenopfer.',
    moves: P('1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#'),
    highlights: [['Bg5', 'Morphy entwickelt mit Tempo – der Läufer fesselt den Springer f6.'], ['Nxb5', 'Das Figurenopfer: Weiß öffnet Linien und gewinnt Tempo.'], ['Rxd7', 'Turmopfer zur Beschleunigung des Angriffs.'], ['Qb8+', 'Das berühmte Damenopfer – der Springer muss schlagen, dann folgt das Matt.'], ['Rd8#', 'Matt! Die Entwicklungsvorteile entscheiden.']],
  },
  {
    id: 'immortal', cat: 'Klassiker', title: 'Die Unsterbliche Partie', white: 'Adolf Anderssen', black: 'Lionel Kieseritzky', event: 'London', year: 1851, result: '1-0',
    blurb: 'Anderssen opfert Läufer, beide Türme und die Dame – und setzt mit nur drei Leichtfiguren matt.',
    moves: P('1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7#'),
    highlights: [['Bc4', 'Das Königsgambit: Weiß opfert früh Bauern für Entwicklung.'], ['Nf5', 'Der Springer wird aktiv, während der Läufer b5 noch hängt.'], ['Bd6', 'Das Läuferopfer – das Fundament für das Matt.'], ['e5', 'e5 – Weiß ignoriert die Drohung gegen den Turm und greift weiter an.', 2], ['Nxg7+', 'Letzte Figur mobilisiert.'], ['Qf6+', 'Das Damenopfer.'], ['Be7#', 'Matt mit Läufer und Springern – Weiß hat fast alles geopfert.']],
  },
  {
    id: 'fischer-byrne', cat: 'Weltmeister', title: 'Die Partie des Jahrhunderts', white: 'Donald Byrne', black: 'Bobby Fischer', event: 'New York (Rosenwald-Turnier)', year: 1956, result: '0-1',
    blurb: 'Der 13-jährige Fischer opfert seine Dame für einen mörderischen Angriff – und gewinnt am Ende klar.',
    moves: P('1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. d4 O-O 5. Bf4 d5 6. Qb3 dxc4 7. Qxc4 c6 8. e4 Nbd7 9. Rd1 Nb6 10. Qc5 Bg4 11. Bg5 Na4 12. Qa3 Nxc3 13. bxc3 Nxe4 14. Bxe7 Qb6 15. Bc4 Nxc3 16. Bc5 Rfe8+ 17. Kf1 Be6 18. Bxb6 Bxc4+ 19. Kg1 Ne2+ 20. Kf1 Nxd4+ 21. Kg1 Ne2+ 22. Kf1 Nc3+ 23. Kg1 axb6 24. Qb4 Ra4 25. Qxb6 Nxd1 26. h3 Rxa2 27. Kh2 Nxf2 28. Re1 Rxe1 29. Qd8+ Bf8 30. Nxe1 Bd5 31. Nf3 Ne4 32. Qb8 b5 33. h4 h5 34. Ne5 Kg7 35. Kg1 Bc5+ 36. Kf1 Ng3+ 37. Ke1 Bb4+ 38. Kd1 Bb3+ 39. Kc1 Ne2+ 40. Kb1 Nc3+ 41. Kc1 Rc2#'),
    highlights: [['Na4', 'Fischer provoziert Komplikationen – Weiß’ Dame wird weit vom Königsflügel weggelockt.'], ['Be6', 'Der Wendepunkt: Mit …Le6!! bietet Fischer die Dame an.'], ['Bxc4+', 'Schwarz bekommt Figuren für die Dame – und einen durchschlagenden Angriff.'], ['Ne2+', 'Das „Windmühlen“-Muster mit Schachs, das Weiß’ Königsstellung zerstört.'], ['Rc2#', 'Matt! Die Partie ist ein Klassiker der Angriffskunst.']],
  },
  {
    id: 'fischer-spassky-6', cat: 'Weltmeister', title: 'Fischer – Spassky, WM 1972, Partie 6', white: 'Bobby Fischer', black: 'Boris Spassky', event: 'Weltmeisterschaft Reykjavik, Partie 6', year: 1972, result: '1-0',
    blurb: 'Fischer eröffnet erstmals mit 1.c4 und liefert ein strategisches Meisterwerk. Selbst Spassky applaudierte.',
    moves: P('1. c4 e6 2. Nf3 d5 3. d4 Nf6 4. Nc3 Be7 5. Bg5 O-O 6. e3 h6 7. Bh4 b6 8. cxd5 Nxd5 9. Bxe7 Qxe7 10. Nxd5 exd5 11. Rc1 Be6 12. Qa4 c5 13. Qa3 Rc8 14. Bb5 a6 15. dxc5 bxc5 16. O-O Ra7 17. Be2 Nd7 18. Nd4 Qf8 19. Nxe6 fxe6 20. e4 d4 21. f4 Qe7 22. e5 Rb8 23. Bc4 Kh8 24. Qh3 Nf8 25. b3 a5 26. f5 exf5 27. Rxf5 Nh7 28. Rcf1 Qd8 29. Qg3 Re7 30. h4 Rbb7 31. e6 Rbc7 32. Qe5 Qe8 33. a4 Qd8 34. R1f2 Qe8 35. R2f3 Qd8 36. Bd3 Qe8 37. Qe4 Nf6 38. Rxf6 gxf6 39. Rxf6 Kg8 40. Bc4 Kh8 41. Qf4'),
    highlights: [['c4', 'Überraschung: Fischer spielte sonst fast nur 1.e4.'], ['Nxd5', 'Weiß vereinfacht und hat strukturelle Vorteile (isolierter d5-Bauer).', 2], ['Nd4', 'Der Springer nimmt das starke Feld d4 ein.'], ['Nxe6', 'Das Läuferpaar von Schwarz fällt weg – Weiß hat die bessere Struktur.'], ['e5', 'Der Zentrumsbauer rückt vor und schnürt Schwarz ein.'], ['e6', 'Der Durchbruch – Weiß’ Figuren dominieren.', 2], ['Qf4', 'Schwarz gab hier auf – Weiß hat strategisch alles gewonnen.']],
  },
  {
    id: 'kasparov-topalov', cat: 'Weltmeister', title: 'Kasparovs Unsterbliche', white: 'Garri Kasparow', black: 'Veselin Topalov', event: 'Wijk aan Zee', year: 1999, result: '1-0',
    blurb: 'Ein Turmopfer auf d4, ein Königsmarsch über das ganze Brett und eine berechnete Kombination mit 40+ Zügen Tiefe.',
    moves: P('1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O 14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5 20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 cxd4 25. Re7+ Kb6 26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7 30. Rxb7 Qc4 31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2 35. Qb2+ Kd1 36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8 Rd3 40. Qa8 c3 41. Qa4+ Ke1 42. f4 f5 43. Kc1 Rd2 44. Qa7'),
    highlights: [['Rxd4', 'Turmopfer auf d4 – der Beginn der berühmten Kombination.', 2], ['Re7+', 'Der Turm bricht ein – die Kombination läuft weiter.'], ['Qxd4+', 'Der König wird in die Zange genommen.'], ['Ra7', 'Ein stiller, starker Zug – das Netz zieht sich zu.'], ['Rd7', 'Zweites Turmopfer: Nach dem Abtausch bleibt Weiß mit entscheidendem Vorteil.'], ['Qa7', 'Weiß steht klar auf Gewinn; Topalov gab auf.']],
  },
  {
    id: 'deepblue', cat: 'Mensch vs. Maschine', title: 'Deep Blue – Kasparov, Partie 6', white: 'Deep Blue', black: 'Garri Kasparow', event: 'Rematch New York, Partie 6', year: 1997, result: '1-0',
    blurb: 'Der historische Moment: Zum ersten Mal besiegt ein Computer einen amtierenden Weltmeister in einem Wettkampf.',
    moves: P('1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7 5. Ng5 Ngf6 6. Bd3 e6 7. N1f3 h6 8. Nxe6 Qe7 9. O-O fxe6 10. Bg6+ Kd8 11. Bf4 b5 12. a4 Bb7 13. Re1 Nd5 14. Bg3 Kc8 15. axb5 cxb5 16. Qd3 Bc6 17. Bf5 exf5 18. Rxe7 Bxe7 19. c4'),
    highlights: [['h6', '7…h6 gilt als der entscheidende Fehler (Zugumstellung): Weiß hat jetzt ein bekanntes Figurenopfer.'], ['Nxe6', '8.Sxe6! – das Springeropfer aus der Theorie. Es zerstört Schwarz’ Königsstellung.'], ['Bg6+', 'Der König wird ins Zentrum gezogen.'], ['Rxe7', 'Turm für Dame – Weiß hat das Material und den Angriff. Kasparov gab hier auf.']],
  },
  {
    id: 'evergreen', cat: 'Klassiker', title: 'Die Immergrüne Partie', white: 'Adolf Anderssen', black: 'Jean Dufresne', event: 'Berlin', year: 1852, result: '1-0',
    blurb: 'Ein Evans-Gambit, das in einem der schönsten Mattbilder der Schachgeschichte endet: Weiß opfert beide Türme und die Dame.',
    moves: P('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 Qxf3 20. Rxe7+ Nxe7 21. Qxd7+ Kxd7 22. Bf5+ Ke8 23. Bd7+ Kf8 24. Bxe7#'),
    highlights: [['b4', 'Das Evans-Gambit: Ein Bauer für Entwicklungsvorsprung.'], ['Ba3', 'Der Läufer zielt auf e7 und verhindert die Rochade.'], ['Nf6+', 'Das Springeropfer öffnet Linien.'], ['Rad1', 'Statt die Dame zu retten, aktiviert Weiß den zweiten Turm.'], ['Rxe7+', 'Turmopfer – der Auftakt zum Matt.'], ['Qxd7+', 'Und jetzt die Dame! Der König wird in die Zange genommen.'], ['Bxe7#', 'Matt mit zwei Läufern und einem Springer. „Immergrün“ – bis heute unvergessen.']],
  },
  {
    id: 'kasparov-karpov-16', cat: 'Weltmeister', title: 'Karpow – Kasparow, WM 1985, Partie 16', white: 'Anatoli Karpow', black: 'Garri Kasparow', event: 'Weltmeisterschaft Moskau, Partie 16', year: 1985, result: '0-1',
    blurb: 'Eine der berühmtesten WM-Partien: Kasparow bringt einen Springer nach d3, wo er Weiß dauerhaft lähmt. Schönes positionelles Opfer, das Karpow in Zugzwang bringt.',
    moves: P('1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 Nc6 5. Nb5 d6 6. c4 Nf6 7. N1c3 a6 8. Na3 d5 9. cxd5 exd5 10. exd5 Nb4 11. Be2 Bc5 12. O-O O-O 13. Bf3 Bf5 14. Bg5 Re8 15. Qd2 b5 16. Rad1 Nd3 17. Nab1 h6 18. Bh4 b4 19. Na4 Bd6 20. Bg3 Rc8 21. b3 g5 22. Bxd6 Qxd6 23. g3 Nd7 24. Bg2 Qf6 25. a3 a5 26. axb4 axb4 27. Qa2 Bg6 28. d6 g4 29. Qd2 Kg7 30. f3 Qxd6 31. fxg4 Qd4+ 32. Kh1 Nf6 33. Rf4 Ne4 34. Qxd3 Nf2+ 35. Rxf2 Bxd3 36. Rfd2 Qe3 37. Rxd3 Rc1 38. Nb2 Qf2 39. Nd2 Rxd1+ 40. Nxd1 Re1+'),
    highlights: [['Nb5', 'Weiß wählt die scharfe Nb5-Variante gegen das Taimanow-System der Sizilianischen Verteidigung.'], ['Nb4', 'Der Springer wird aktiv – Kasparows Stil: Dynamik vor Material.'], ['Nd3', 'Der Springer auf d3 ist unvertreibbar und lähmt Weiß’ Figuren.'], ['Qd4+', 'Schach und Zentralisierung der Dame.'], ['Qf2', 'Der Schlusspunkt: Schwarz hat entscheidenden Angriff, Weiß steht bereits klar auf Verlust.']],
  },
];

// ---------- Hilfsfunktionen ----------
export const gameById = (id) => GAMES.find((g) => g.id === id);

/** Halbzug-Index (1-basiert) des ersten Zuges mit dieser SAN. */
export function highlightAt(game, san, nth = 1) {
  let c = 0;
  for (let i = 0; i < game.moves.length; i++) if (game.moves[i] === san && ++c === nth) return i + 1;
  return null;
}
