// Eröffnungs-Datenbank. Jede Linie ist eine vollständige SAN-Zugfolge ab Grundstellung.
// style: sharp = taktisch/aggressiv, solid = sicher/stabil, theory = Theorie-Aufwand, pos = strategisch/positionell (je 1–5)
// notes: [Zug (SAN, erstes Auftreten in der Hauptlinie), Erklärung]

const P = (s) => s.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/);

export const OPENINGS = [
  // ====================== WEISS ======================
  {
    id: 'italian', name: 'Italienische Partie', en: 'Italian Game (Giuoco Pianissimo)', eco: 'C54', side: 'w', level: 1,
    style: { sharp: 2, solid: 4, theory: 2, pos: 3 },
    lines: [P('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O O-O 7. Re1 a6 8. a4 Ba7 9. h3'), P('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 O-O 6. O-O d6 7. Re1')],
    desc: 'Eine der ältesten Eröffnungen: Schnelle Entwicklung, Druck auf f7 und ein klarer Plan. Ideal zum Lernen von Grundprinzipien.',
    ideas: ['Der Läufer auf c4 zielt auf den schwachen Punkt f7.', 'c3 und d3 bereiten den Aufbau mit d4 bzw. ruhiges Manövrieren (Sbd2–f1–g3) vor.', 'Nach der Rochade: Te1, a4 und h3 – langsamer, positioneller Aufbau.'],
    notes: [['Bc4', 'Der Läufer zielt auf f7 – den schwächsten Punkt in Schwarz’ Stellung (nur vom König gedeckt).'], ['c3', 'c3 bereitet d4 vor und gibt dem Läufer auf c4 ein Rückzugsfeld auf c2.'], ['d3', 'd3 sichert e4 und hält die Stellung flexibel (Giuoco Pianissimo = „sehr ruhiges Spiel“).'], ['O-O', 'Früh rochieren: König in Sicherheit, Turm kommt ins Spiel.']],
  },
  {
    id: 'evans', name: 'Evans-Gambit', en: 'Evans Gambit', eco: 'C51', side: 'w', level: 2,
    style: { sharp: 5, solid: 1, theory: 4, pos: 2 },
    lines: [P('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d6 8. cxd4 Bb6 9. Nc3')],
    desc: 'Ein Bauernopfer für Tempo und ein starkes Bauernzentrum. Sehr beliebt bei Angriffsspielern – und ein Favorit von Morphy-Fans.',
    ideas: ['Opfere den b-Bauern, um mit c3 und d4 ein breites Zentrum aufzubauen.', 'Die Entwicklungsvorsprung-Tempi sind mehr wert als der Bauer.', 'Achtung: Schwarz kann das Gambit ablehnen (4…Läufer b6) – dann einfach ruhig weiterentwickeln.'],
    notes: [['b4', 'Das Gambit: Der Bauer b4 wird geopfert, um das Tempo für c3 und d4 zu gewinnen.'], ['d4', 'd4! – das Zentrum öffnet sich. Weiß hat die Initiative für den geopferten Bauern.'], ['O-O', 'Nach dem Rochieren stehen die Figuren aktiv; Schwarz muss vorsichtig entwickeln.']],
  },
  {
    id: 'ruy', name: 'Spanische Partie (Ruy Lopez)', en: 'Ruy Lopez – Closed', eco: 'C84', side: 'w', level: 3,
    style: { sharp: 2, solid: 4, theory: 5, pos: 5 },
    lines: [P('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3')],
    desc: 'Die „Königin der Eröffnungen“ auf Spitzenniveau: Langfristiger Druck auf e5, tiefe Strategie und viel Theorie.',
    ideas: ['Der Läufer übt Druck auf den Springer c6 aus, der e5 deckt.', 'Weiß baut mit c3 und d4 das Zentrum auf; h3 verhindert …Lg4.', 'Schwarz bekommt Raum am Damenflügel, Weiß hat Zentrumsinitiative.'],
    notes: [['Bb5', 'Der Läufer greift den Springer c6 an – den Verteidiger von e5.'], ['O-O', 'Rochade: König in Sicherheit. Der Bauer e4 scheint ungedeckt – 5…Sxe4 führt aber zur „Offenen Spanischen“ mit gutem Spiel für Weiß.'], ['Bb3', 'Der Läufer zieht nach b3 – er bleibt auf der starken Diagonale a2–g8.'], ['c3', 'c3 bereitet d4 vor.']],
  },
  {
    id: 'scotch', name: 'Schottische Partie', en: 'Scotch Game', eco: 'C45', side: 'w', level: 2,
    style: { sharp: 3, solid: 3, theory: 3, pos: 3 },
    lines: [P('1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nxc6 bxc6 6. e5 Qe7 7. Qe2 Nd5 8. c4 Ba6 9. b3')],
    desc: 'Weiß öffnet sofort das Zentrum. Gradlinig, aktiv und mit weniger Theorie als die Spanische Partie – von Kasparov wieder populär gemacht.',
    ideas: ['Sofortige Zentrumsöffnung mit d4 – Weiß bekommt aktive Figuren.', 'Der Springer d4 zentralisiert sich, kann aber getauscht werden.', 'Typisches Muster: e5 gewinnt Tempo gegen den Springer f6.'],
    notes: [['d4', 'd4! Weiß öffnet das Zentrum, statt ruhig zu entwickeln.'], ['Nxd4', 'Der Springer steht stark auf d4 – er kontrolliert Schlüsselfelder.'], ['Nxc6', 'Tausch auf c6: Schwarz bekommt Doppelbauern, dafür das Läuferpaar.']],
  },
  {
    id: 'vienna', name: 'Wiener Partie', en: 'Vienna Game', eco: 'C27', side: 'w', level: 2,
    style: { sharp: 3, solid: 3, theory: 2, pos: 3 },
    lines: [P('1. e4 e5 2. Nc3 Nf6 3. f4 d5 4. fxe5 Nxe4 5. Nf3 Be7 6. d4 O-O 7. Bd3 f5 8. exf6 Bxf6')],
    desc: 'Flexible Alternative zur Spanischen Partie: Weiß bereitet f4 vor und kann ein „Königsgambit auf Sparflamme“ spielen.',
    ideas: ['Sc3 stützt e4 und hält f4 als Option offen.', 'Gegen …d5 reagiert Weiß mit fxe5 und holt sich Raum und Entwicklung.', 'Wenig Theorie, aber viel taktisches Potenzial.'],
    notes: [['Nc3', 'Der Springer sichert e4 und bereitet f2–f4 vor.'], ['f4', 'f4 – Weiß greift im Königsgambit-Stil an, hat aber den Springer c3 schon draußen.'], ['fxe5', 'fxe5 gewinnt einen Bauern – Schwarz holt ihn per …Sxe4 zurück.']],
  },
  {
    id: 'kingsgambit', name: 'Königsgambit', en: 'King’s Gambit – Kieseritzky', eco: 'C39', side: 'w', level: 3,
    style: { sharp: 5, solid: 1, theory: 4, pos: 1 },
    lines: [P('1. e4 e5 2. f4 exf4 3. Nf3 g5 4. h4 g4 5. Ne5 Nf6 6. Bc4 d5 7. exd5 Bd6 8. d4 Nh5')],
    desc: 'Die romantische Eröffnung schlechthin: Weiß opfert früh einen Bauern für Angriff. Hochriskant und sehr unterhaltsam.',
    ideas: ['f4 öffnet die f-Linie und lenkt den Bauern e5 ab.', 'Schwarz kann den Bauern behalten – Weiß erwartet Kompensation durch Initiative.', 'Königssicherheit ist ein Risiko für beide Seiten.'],
    notes: [['f4', 'Das Gambit: Weiß opfert f4, um das Zentrum und die f-Linie zu öffnen.'], ['h4', 'Schwarz hält den Mehrbauern mit …g5; Weiß greift mit h4 die Bauernkette an.'], ['Ne5', 'Der Springer stürmt nach e5 und greift g4 an – scharfe Theorie.']],
  },
  {
    id: 'london', name: 'London-System', en: 'London System', eco: 'D02', side: 'w', level: 1,
    style: { sharp: 1, solid: 5, theory: 1, pos: 4 },
    lines: [P('1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nf3 Bd6 5. Bg3 O-O 6. Nbd2 c5 7. c3 Nc6 8. Bd3')],
    desc: 'Ein System, das fast gegen alles funktioniert: Immer derselbe Aufbau, wenig Theorie, solide Stellung. Perfekt für Einsteiger.',
    ideas: ['Der Läufer wird VOR e3 entwickelt – nicht eingesperrt.', 'Standardaufbau: Sf3, e3, Ld3, c3, Sbd2, Rochade.', 'Später Hebel mit e4 oder Angriff am Königsflügel möglich.'],
    notes: [['Bf4', 'Der Läufer geht VOR e3 nach f4 – das ist die Grundidee des Londoners.'], ['e3', 'e3 sichert den Läufer und öffnet die Diagonale für den Läufer f1.'], ['Bg3', 'Gegen …Ld6 zieht sich der Läufer nach g3 zurück und behält die Diagonale.'], ['c3', 'c3 festigt d4 und die Bauernkette.']],
  },
  {
    id: 'qgd', name: 'Damengambit (angenommen/abgelehnt)', en: 'Queen’s Gambit Declined', eco: 'D37', side: 'w', level: 2,
    style: { sharp: 2, solid: 4, theory: 4, pos: 5 },
    lines: [
      P('1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7 7. Rc1 c6 8. Bd3 dxc4 9. Bxc4 Nd5'),
      P('1. d4 d5 2. c4 dxc4 3. Nf3 Nf6 4. e3 e6 5. Bxc4 c5 6. O-O a6 7. a4 Nc6'),
    ],
    desc: 'Der Klassiker auf Meisterniveau. Weiß fordert das Zentrum heraus; Schwarz stützt es solide. Positionell anspruchsvoll, aber logisch.',
    ideas: ['c4 greift d5 an – es ist kein echtes Gambit, den Bauern holt man meist zurück.', 'Weiß strebt Druck auf d5 und später die Minoritätsangriffs-Strukturen an.', 'Der Läufer g5 pinnt Sf6 und erhöht den Druck auf d5.'],
    notes: [['c4', 'c4! Weiß greift das Zentrum an. Nimmt Schwarz den Bauern, holt Weiß ihn zurück.'], ['Bg5', 'Lg5 pinnt den Springer f6 (der d5 deckt) – typische Druckidee.'], ['Rc1', 'Der Turm auf c1 bereitet Druck auf der c-Linie vor.']],
  },
  {
    id: 'catalan', name: 'Katalanische Eröffnung', en: 'Catalan Opening', eco: 'E04', side: 'w', level: 3,
    style: { sharp: 2, solid: 4, theory: 4, pos: 5 },
    lines: [P('1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 5. Nf3 O-O 6. O-O dxc4 7. Qc2 a6 8. Qxc4 b5 9. Qc2 Bb7')],
    desc: 'Eleganter Fianchetto-Aufbau: Der Läufer auf g2 drückt dauerhaft auf das Zentrum und den Damenflügel. Ruhig, aber unangenehm für Schwarz.',
    ideas: ['Der Läufer g2 zielt auf b7 und den Turm a8.', 'Weiß opfert oft einen Bauern temporär und holt ihn zurück.', 'Langfristiger Raum- und Druckvorteil mit geringem Risiko.'],
    notes: [['g3', 'Fianchetto: Der Läufer auf g2 wird zur Waffe gegen den Damenflügel.'], ['dxc4', 'Schwarz nimmt den Bauern c4 – Weiß holt ihn mit Dc2 und Dxc4 zurück.']],
  },
  {
    id: 'english', name: 'Englische Eröffnung', en: 'English Opening – Four Knights', eco: 'A29', side: 'w', level: 2,
    style: { sharp: 2, solid: 4, theory: 3, pos: 5 },
    lines: [P('1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 d5 5. cxd5 Nxd5 6. Bg2 Nb6 7. O-O Be7 8. a3 O-O 9. b4')],
    desc: 'Flexibel, strategisch, kontrollierte Zentrumskontrolle von der Flanke. Oft eine „umgedrehte Sizilianische Verteidigung“ mit Zug Vorsprung.',
    ideas: ['c4 kontrolliert d5 und hält viele Strukturen offen.', 'Fianchetto des Königsläufers, dann Druck gegen d5/Zentrum.', 'Minoritäts- und Flügelspiel statt schneller Taktik.'],
    notes: [['c4', 'c4 – Zentrumskontrolle von der Seite. Weiß lässt sich viele Strukturen offen.'], ['g3', 'g3 und Lg2 – Fianchetto: Der Läufer wirkt über die lange Diagonale.'], ['cxd5', 'Der Tausch auf d5 öffnet das Zentrum – Weiß profitiert vom Druck der Läufer-Diagonale und vom Entwicklungsvorsprung.']],
  },
  {
    id: 'reti', name: 'Réti-Eröffnung', en: 'Réti Opening', eco: 'A09', side: 'w', level: 1,
    style: { sharp: 1, solid: 5, theory: 2, pos: 5 },
    lines: [P('1. Nf3 d5 2. g3 Nf6 3. Bg2 c6 4. O-O Bg4 5. d3 Nbd7 6. Nbd2 e6 7. e4 Bc5 8. h3 Bh5')],
    desc: 'Hypermoderne Idee: Das Zentrum nicht besetzen, sondern von den Flügeln kontrollieren. Flexibel und zugfolgenunempfindlich.',
    ideas: ['Fianchetto, schnelle Rochade, dann e4 oder c4 je nach Schwarz’ Aufbau.', 'Das Zentrum wird erst später mit Bauern besetzt.', 'Sehr gut gegen Spieler, die Theorie auswendig kennen.'],
    notes: [['Nf3', 'Sf3 hält alle Optionen offen: e4, d4 oder c4 – je nachdem, was Schwarz tut.'], ['Bg2', 'Der Läufer zielt auf die lange Diagonale – dort will Weiß später Druck machen.']],
  },
  {
    id: 'colle', name: 'Colle-System', en: 'Colle System', eco: 'D05', side: 'w', level: 1,
    style: { sharp: 3, solid: 4, theory: 1, pos: 3 },
    lines: [P('1. d4 d5 2. Nf3 Nf6 3. e3 e6 4. Bd3 c5 5. c3 Nc6 6. Nbd2 Bd6 7. O-O O-O 8. dxc5 Bxc5 9. e4')],
    desc: 'Einfach zu lernender Aufbau mit dem Ziel e4 – danach oft direkter Angriff auf den schwarzen König.',
    ideas: ['Bauern d4, e3, c3 und Läufer d3 bilden ein stabiles Gerüst.', 'Der Durchbruch e4 ist die Hauptidee.', 'Wenig Theorie, klarer Plan.'],
    notes: [['Bd3', 'Der Läufer d3 zielt auf den Königsflügel – klassisches Colle-Setup mit d4/e3/c3.'], ['e4', 'e4! Der Durchbruch – das Zentrum wird erobert und Weiß hat aktives Spiel.']],
  },

  // ====================== SCHWARZ gegen 1.e4 ======================
  {
    id: 'najdorf', name: 'Sizilianisch – Najdorf', en: 'Sicilian Najdorf', eco: 'B90', side: 'b', vs: 'e4', level: 3,
    style: { sharp: 5, solid: 2, theory: 5, pos: 3 },
    lines: [P('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6 8. f3 Be7 9. Qd2 O-O 10. O-O-O')],
    desc: 'Die Lieblingseröffnung von Fischer und Kasparov. Kampfbetont: Schwarz kämpft um den Sieg, nicht nur um das Remis.',
    ideas: ['Der Zug …a6 verhindert Sb5 und bereitet …b5 vor.', 'Schwarz hat asymmetrische Strukturen und aktives Spiel am Damenflügel.', 'Weiß greift oft am Königsflügel an – Wettlauf der Angriffe.'],
    notes: [['c5', 'Die Sizilianische: Schwarz kontert asymmetrisch statt zu spiegeln – Kampf um den Sieg.'], ['a6', '…a6! Das Markenzeichen des Najdorf: nimmt b5 und bereitet …b5 vor.'], ['e5', '…e5 vertreibt den Springer vom starken Zentrumsfeld d4.']],
  },
  {
    id: 'dragon', name: 'Sizilianisch – Drachenvariante', en: 'Sicilian Dragon', eco: 'B76', side: 'b', vs: 'e4', level: 3,
    style: { sharp: 5, solid: 2, theory: 5, pos: 2 },
    lines: [P('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8')],
    desc: 'Extrem scharf: Der Läufer auf g7 wirkt wie ein Drachen auf der langen Diagonale. Beide Seiten rochieren oft lang/kurz und rennen aufeinander zu.',
    ideas: ['Das Fianchetto auf g7 kontrolliert die Diagonale a1–h8.', 'Schwarz spielt auf Gegenangriff entlang der c-Linie.', 'Hohes Risiko, viel Theorie.'],
    notes: [['g6', '…g6: Schwarz fianchettiert, der Läufer g7 wird der „Drache“ auf der langen Diagonale.'], ['Qd2', 'Weiß bereitet lange Rochade und Bauernsturm am Königsflügel vor – Schwarz kontert über die c-Linie. Wettlauf der Angriffe.']],
  },
  {
    id: 'sveshnikov', name: 'Sizilianisch – Sweschnikow', en: 'Sicilian Sveshnikov', eco: 'B33', side: 'b', vs: 'e4', level: 3,
    style: { sharp: 4, solid: 3, theory: 5, pos: 4 },
    lines: [P('1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 6. Ndb5 d6 7. Bg5 a6 8. Na3 b5 9. Nd5 Be7 10. Bxf6 Bxf6 11. c3 O-O 12. Nc2 Bg5')],
    desc: 'Schwarz akzeptiert eine rückständige d6-Schwäche, bekommt dafür aktive Figuren und Gegenspiel. Sehr theorielastig.',
    ideas: ['…e5 gewinnt Raum und vertreibt den Springer.', 'Das Loch auf d5 wird akzeptiert – dafür Läuferpaar und Dynamik.', 'Oft Tausch der Springer auf d5 und Spiel am Königsflügel.'],
    notes: [['e5', '…e5 sofort! Schwarz akzeptiert das Loch auf d5 für aktive Figuren und Raum.'], ['Nd5', 'Der Springer d5 ist stark, aber Schwarz kann ihn mit …Sxd5 tauschen oder umspielen.']],
  },
  {
    id: 'french', name: 'Französische Verteidigung', en: 'French Defence – Classical', eco: 'C11', side: 'b', vs: 'e4', level: 2,
    style: { sharp: 2, solid: 4, theory: 3, pos: 4 },
    lines: [P('1. e4 e6 2. d4 d5 3. Nc3 Nf6 4. Bg5 Be7 5. e5 Nfd7 6. Bxe7 Qxe7 7. f4 O-O 8. Nf3 c5 9. Qd2 Nc6')],
    desc: 'Solide Bauernkette, Gegenschlag mit …c5. Schwarz muss den Läufer c8 befreien – dafür ein stabiles Zentrum.',
    ideas: ['Die Bauernkette d5–e6 ist stabil; der Läufer c8 ist der „schlechte Läufer“.', 'Typischer Hebel: …c5 greift das weiße Zentrum an.', 'Weiß stürmt am Königsflügel, Schwarz am Damenflügel.'],
    notes: [['e6', '…e6 baut die Bauernkette auf und bereitet …d5 vor – solide, aber der Läufer c8 ist eingesperrt.'], ['d5', '…d5 stellt sich sofort dem weißen Zentrum entgegen.'], ['c5', '…c5! Der wichtigste Hebel der Französischen: Angriff auf die Basis der weißen Bauernkette.']],
  },
  {
    id: 'caro', name: 'Caro-Kann', en: 'Caro-Kann Defence – Classical', eco: 'B19', side: 'b', vs: 'e4', level: 1,
    style: { sharp: 1, solid: 5, theory: 3, pos: 4 },
    lines: [P('1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6')],
    desc: 'Eine der solidesten Antworten auf 1.e4. Schwarz entwickelt den Läufer nach außen, bevor …e6 ihn einsperrt.',
    ideas: ['…c6 stützt …d5 – der Läufer c8 bleibt aber frei.', 'Nach …dxe4 und …Lf5 ist die Struktur gesund.', 'Wenig Risiko, endspieltauglich.'],
    notes: [['c6', '…c6 bereitet …d5 vor, ohne die Diagonale des Läufers c8 zu verbauen (anders als …e6).'], ['Bf5', 'Der Läufer zieht VOR …e6 heraus – das ist der Sinn der Caro-Kann.'], ['Bh7', 'Schwarz braucht keine Angst vor h4–h5: Der Läufer zieht sich nach h7 zurück.']],
  },
  {
    id: 'scandi', name: 'Skandinavische Verteidigung', en: 'Scandinavian Defence', eco: 'B01', side: 'b', vs: 'e4', level: 1,
    style: { sharp: 2, solid: 4, theory: 1, pos: 3 },
    lines: [P('1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5 7. Bd2 e6 8. Nd5 Qd8 9. Nxf6+ Qxf6')],
    desc: 'Direkt und einfach: Schwarz greift sofort das Zentrum an. Wenig Theorie, klare Pläne.',
    ideas: ['Die Dame zieht früh heraus – das ist ok, solange man Tempi vermeidet.', 'Danach: …Sf6, …c6, …Lf5 und solide Entwicklung.', 'Gut für Spieler, die nicht viel auswendig lernen wollen.'],
    notes: [['d5', '…d5! Schwarz greift sofort das Zentrum an.'], ['Qxd5', 'Die Dame nimmt auf d5 zurück – sie steht früh, aber ohne Tempoverlust.'], ['Qa5', 'Rückzug nach a5, damit sie nicht von Sc3 mit Tempo vertrieben wird.']],
  },
  {
    id: 'pirc', name: 'Pirc/Modern-Verteidigung', en: 'Pirc Defence', eco: 'B07', side: 'b', vs: 'e4', level: 2,
    style: { sharp: 3, solid: 3, theory: 3, pos: 3 },
    lines: [P('1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Nf3 Bg7 5. Be2 O-O 6. O-O c6 7. a4 Nbd7 8. Re1 e5')],
    desc: 'Hypermodern: Weiß darf ein großes Zentrum bauen, Schwarz greift es später an. Flexibel, aber man muss das Gegenspiel kennen.',
    ideas: ['Fianchetto g7, Rochade, dann Hebel …e5 oder …c5.', 'Weiß bekommt Raum – Schwarz zielt auf Gegenangriff.', 'Gut, wenn man gern ein „unterschätzter Außenseiter“ ist.'],
    notes: [['Nf6', '…Sf6 greift e4 an und bereitet …g6/…Lg7 vor – Schwarz lässt den Gegner ein Zentrum aufbauen.'], ['Bg7', 'Fianchetto: Der Läufer g7 wirkt später gegen das weiße Zentrum.']],
  },
  {
    id: 'petrov', name: 'Russische Verteidigung (Petrow)', en: 'Petrov’s Defence', eco: 'C42', side: 'b', vs: 'e4', level: 1,
    style: { sharp: 1, solid: 5, theory: 3, pos: 3 },
    lines: [P('1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5 6. Bd3 Nc6 7. O-O Be7 8. c4 Nb4 9. Be2 O-O 10. Nc3 Bf5')],
    desc: 'Symmetrisch und felsenfest. Schwarz kontert sofort statt zu verteidigen – ein Favorit für Remis-sicheres Spiel.',
    ideas: ['Nicht 3.Sxe5 Sxe4?? – erst …d6 vertreibt den Springer.', 'Danach Symmetrie, aber Schwarz hat gesunde Stellung.', 'Schwer zu knacken, aber wenig Gewinnchancen für Schwarz gegen starke Spieler.'],
    notes: [['Nf6', '…Sf6! Schwarz kontert gegen e4 statt e5 zu verteidigen.'], ['d6', 'Wichtig: Erst …d6 vertreibt den Springer – direktes …Sxe4 wäre ein Fehler (Fallen!).']],
  },
  {
    id: 'berlin', name: 'Berliner Verteidigung', en: 'Berlin Defence', eco: 'C67', side: 'b', vs: 'e4', level: 3,
    style: { sharp: 1, solid: 5, theory: 4, pos: 5 },
    lines: [P('1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O Nxe4 5. d4 Nd6 6. Bxc6 dxc6 7. dxe5 Nf5 8. Qxd8+ Kxd8')],
    desc: 'Die „Berliner Mauer“: Kramnik nutzte sie gegen Kasparov. Dame-Tausch früh, Endspiel mit aufgegebenem Rochaderecht – aber extrem solide.',
    ideas: ['Der Tausch der Damen nimmt Weiß die Angriffschancen.', 'Schwarz hat zwar den König auf d8, aber das Läuferpaar.', 'Sehr gut für Defensivspieler.'],
    notes: [['Kxd8', 'Die Damen verschwinden – das „Berliner Endspiel“. Der König auf d8 ist sicher genug, dafür fehlt der Rochade-Anspruch.']],
  },
  {
    id: 'twoknights', name: 'Zweispringerspiel', en: 'Two Knights Defence', eco: 'C57', side: 'b', vs: 'e4', level: 2,
    style: { sharp: 4, solid: 2, theory: 3, pos: 2 },
    lines: [P('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5 6. Bb5+ c6 7. dxc6 bxc6 8. Be2 h6 9. Nf3 e4 10. Ne5 Bd6')],
    desc: 'Aggressive Antwort auf die Italienische Partie: Schwarz opfert einen Bauern für schnelle Entwicklung und Initiative.',
    ideas: ['Auf 4.Sg5 folgt …d5! – nicht …Se4 oder passives Spiel.', '…Sa5 vertreibt den Läufer und gewinnt Zeit.', 'Hoch taktisch.'],
    notes: [['d5', '…d5! Der Gegenschlag. Schwarz opfert einen Bauern für Entwicklungsvorsprung und Initiative.']],
  },

  // ====================== SCHWARZ gegen 1.d4 ======================
  {
    id: 'kid', name: 'Königsindische Verteidigung', en: 'King’s Indian Defence', eco: 'E97', side: 'b', vs: 'd4', level: 3,
    style: { sharp: 5, solid: 2, theory: 5, pos: 3 },
    lines: [P('1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6 8. d5 Ne7 9. Ne1 Nd7 10. Be3 f5')],
    desc: 'Schwarz lässt Weiß ein großes Zentrum bauen und greift es dann mit …e5 und einem Königsangriff an. Lieblingswaffe von Kasparov und Fischer.',
    ideas: ['Fianchetto g7, Rochade, dann …e5.', 'Nach d5 beginnt Schwarz den Bauernsturm mit …f5 und …g5.', 'Weiß spielt am Damenflügel – Wettlauf der Angriffe.'],
    notes: [['Bg7', '…Lg7: Das Fianchetto ist das Herz der Königsindischen.'], ['e5', '…e5! Der Hebel gegen das weiße Zentrum.'], ['f5', '…f5 – der Königsangriff beginnt.']],
  },
  {
    id: 'nimzo', name: 'Nimzo-Indisch', en: 'Nimzo-Indian Defence', eco: 'E32', side: 'b', vs: 'd4', level: 2,
    style: { sharp: 3, solid: 4, theory: 4, pos: 5 },
    lines: [P('1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 O-O 5. Bd3 d5 6. Nf3 c5 7. O-O Nc6 8. a3 Bxc3 9. bxc3 dxc4 10. Bxc4 Qc7')],
    desc: 'Eine der prestigeträchtigsten Eröffnungen: Schwarz pinnt den Springer c3 und kontrolliert e4. Strategisch reich, solide und flexibel.',
    ideas: ['Der Läufer pinnt Sc3 und verhindert e4.', 'Oft Tausch gegen den Springer – Weiß bekommt Doppelbauern auf der c-Linie.', 'Schwarz zielt auf Schwächen im weißen Lager.'],
    notes: [['Bb4', '…Lb4 pinnt den Springer c3 und verhindert so e2–e4.'], ['Bxc3', 'Der Tausch Lxc3: Weiß bekommt Doppelbauern auf der c-Linie – Schwarz bleibt flexibel.']],
  },
  {
    id: 'gruenfeld', name: 'Grünfeld-Indisch', en: 'Grünfeld Defence – Exchange', eco: 'D85', side: 'b', vs: 'd4', level: 3,
    style: { sharp: 4, solid: 3, theory: 5, pos: 4 },
    lines: [P('1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Nf3 c5 8. Rb1 O-O 9. Be2 cxd4 10. cxd4 Qa5+ 11. Qd2 Qxd2+ 12. Bxd2 b6')],
    desc: 'Schwarz gibt Weiß das Zentrum – und zerlegt es dann mit …c5. Dynamisch und theoriereich, sehr beliebt bei Spitzenspielern.',
    ideas: ['…d5 greift das Zentrum früh an.', '…c5 und der Läufer g7 üben Druck auf d4 aus.', 'Weiß bekommt ein großes Bauernzentrum – es ist aber auch ein Angriffsziel.'],
    notes: [['d5', '…d5! Schwarz stellt sich dem weißen Zentrum früh entgegen – das ist die Grünfeld-Idee.'], ['c5', '…c5 greift die Basis von Weiß’ Bauernzentrum an – zusammen mit dem Läufer g7.']],
  },
  {
    id: 'qid', name: 'Damenindische Verteidigung', en: 'Queen’s Indian Defence', eco: 'E15', side: 'b', vs: 'd4', level: 1,
    style: { sharp: 1, solid: 5, theory: 3, pos: 4 },
    lines: [P('1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Bb7 5. Bg2 Be7 6. O-O O-O 7. Nc3 Ne4 8. Qc2 Nxc3 9. Qxc3 c5')],
    desc: 'Ein Fianchetto für den Damenläufer: Schwarz kontrolliert e4 und baut eine kompakte, sichere Stellung auf.',
    ideas: ['Der Läufer b7 kontrolliert die lange Diagonale.', '…Se4 sorgt für Zentrumskontrolle.', 'Solide und strategisch einfach.'],
    notes: [['b6', '…b6 und …Lb7: Schwarz kontrolliert e4 von der Flanke.']],
  },
  {
    id: 'slav', name: 'Slawische Verteidigung', en: 'Slav Defence', eco: 'D17', side: 'b', vs: 'd4', level: 2,
    style: { sharp: 2, solid: 5, theory: 4, pos: 4 },
    lines: [P('1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. e3 e6 7. Bxc4 Bb4 8. O-O Nbd7 9. Qe2 Bg6 10. e4 O-O 11. Bd3 Bh5')],
    desc: 'Ähnlich wie die Caro-Kann gegen 1.e4: Schwarz stützt d5 mit …c6 und bringt den Läufer c8 raus, bevor …e6 ihn einsperrt.',
    ideas: ['…c6 stützt d5 – der Läufer c8 bleibt frei.', 'Nach …dxc4 hält Schwarz mit …Lf5 den Bauern.', 'Sehr solide, ideal für Spieler, die Sicherheit mögen.'],
    notes: [['c6', '…c6: Das ist die Slawische Idee – d5 stützen, ohne den Läufer c8 einzusperren.'], ['Bf5', '…Lf5! Der Läufer geht vor …e6 heraus.']],
  },
  {
    id: 'qgd-b', name: 'Damengambit abgelehnt (Tartakower)', en: 'QGD – Tartakower', eco: 'D58', side: 'b', vs: 'd4', level: 2,
    style: { sharp: 1, solid: 5, theory: 4, pos: 4 },
    lines: [P('1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 h6 7. Bh4 b6 8. Bxf6 Bxf6 9. Rc1 Bb7 10. cxd5 exd5')],
    desc: 'Eine der solidesten Verteidigungen gegen 1.d4. Etwas passiv, aber extrem stabil – dafür gibt es wenig Gewinnchancen für Weiß ohne Risiko.',
    ideas: ['Schwarz hält d5 und entwickelt ruhig.', '…b6 und …Lb7: Fianchetto, später …c5.', 'Perfekt für Spieler, die Fehler vermeiden wollen.'],
    notes: [['Be7', '…Le7 und …O-O: Schwarz entwickelt ruhig und rochiert früh.'], ['b6', '…b6 bereitet …Lb7 und das Fianchetto vor.']],
  },
  {
    id: 'london-b', name: 'Gegen London: …c5-System', en: 'Black vs. London', eco: 'D02', side: 'b', vs: 'd4', level: 1,
    style: { sharp: 2, solid: 4, theory: 1, pos: 3 },
    lines: [P('1. d4 d5 2. Bf4 c5 3. e3 Nc6 4. c3 Nf6 5. Nd2 e6 6. Ngf3 Bd6 7. Bg3 O-O')],
    desc: 'Gegen das London-System: Sofort mit …c5 das Zentrum angreifen, bevor Weiß sich gemütlich einrichtet.',
    ideas: ['…c5 und …Sc6 üben Druck auf d4 aus.', 'Der Läufer d6 trifft den Läufer f4/g3.', 'Wenn Weiß passiv spielt, hat Schwarz gutes Spiel.'],
    notes: [['c5', '…c5! – Schwarz greift die Basis von d4 an, bevor Weiß sich einrichtet.']],
  },

  // ====================== FALLEN (Schwarz/Weiß gewinnt) ======================
  {
    id: 'legal', name: 'Légals Matt', en: 'Légal Trap', eco: 'C41', side: 'w', level: 1, trap: true,
    style: { sharp: 4, solid: 1, theory: 1, pos: 1 },
    lines: [P('1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5#')],
    desc: 'Eine Klassiker-Falle: Weiß opfert die Dame für ein Mattbild mit drei Leichtfiguren. Funktioniert nur, wenn Schwarz gierig die Dame schlägt.',
    ideas: ['Schwarz nimmt auf d1 – dabei verliert er die Kontrolle über f7.', 'Die Läufer/Springer-Kombination setzt auf d5 matt.', 'Merke: Nicht blind Figuren schlagen, wenn der König offen ist.'],
    notes: [['Nxe5', 'Sxe5! Weiß lässt die Dame hängen – der Köder.'], ['Bxf7+', 'Lxf7+! Schach: Der König muss auf e7 ziehen.'], ['Nd5#', 'Sd5 – Matt durch Springer und Läufer. Der Köder hat sich gelohnt.']],
  },
  {
    id: 'elephant', name: 'Elefantenfalle', en: 'Elephant Trap', eco: 'D51', side: 'b', vs: 'd4', level: 1, trap: true,
    style: { sharp: 3, solid: 2, theory: 1, pos: 1 },
    lines: [P('1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Nbd7 5. cxd5 exd5 6. Nxd5 Nxd5 7. Bxd8 Bb4+ 8. Qd2 Bxd2+ 9. Kxd2 Kxd8')],
    desc: 'Weiß will einen Bauern gewinnen (Sxd5) – und verliert dabei eine Figur. Eine Falle im Damengambit für Schwarz.',
    ideas: ['Nach 6.Sxd5? Sxd5 greift der Läufer g5 zwar die Dame an …', 'aber nach 7.Lxd8 folgt …Lb4+! – Schwarz gewinnt die Dame zurück und bleibt eine Figur im Plus.', 'Beim Schlagen immer fragen: „Was passiert mit meiner Dame?“'],
    notes: [['Nxd5', 'Sxd5?? – der gierige Fehler. Weiß nimmt den „vergifteten“ Bauern.'], ['Bxd8', 'Lxd8 greift die Dame – aber …Lb4+ folgt mit Schach!'], ['Bxd2+', 'Nach den Abtäuschen hat Schwarz eine Figur für einen Bauern gewonnen – das ist die Elefantenfalle.']],
  },
  {
    id: 'friedliver', name: 'Fegatello-Angriff (Leberfalle)', en: 'Fried Liver Attack', eco: 'C57', side: 'w', level: 2, trap: true,
    style: { sharp: 5, solid: 1, theory: 3, pos: 1 },
    lines: [P('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. Qe4 c6 10. a3 Na6 11. d4')],
    desc: 'Der Springer opfert sich auf f7 und zerrt den schwarzen König ins Zentrum. Brutal gegen Fehler von Schwarz im Zweispringerspiel.',
    ideas: ['Das Opfer auf f7 lockt den König nach e6.', 'Die Dame bleibt aktiv, Schwarz hat Probleme mit der Entwicklung.', 'Korrekt für Schwarz ist 5…Sa5 – nicht 5…Sxd5?!'],
    notes: [['Nxf7', 'Sxf7!? Das Figurenopfer: Weiß zieht den König ins Zentrum.'], ['Qf3+', 'Df3+ – der König wird mit Tempo gejagt.']],
  },
  {
    id: 'scholars', name: 'Schäfermatt (und wie man sich wehrt)', en: 'Scholar’s Mate', eco: 'C20', side: 'w', level: 1, trap: true,
    style: { sharp: 4, solid: 1, theory: 1, pos: 1 },
    lines: [P('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#')],
    desc: 'Der klassische Anfängertrick: Dame und Läufer gegen f7. Wer ihn kennt, verteidigt mit …g6 oder …Dg5 und lässt Weiß ohne Vorteil zurück.',
    ideas: ['f7 ist am Anfang nur vom König gedeckt – nimm das ernst.', 'Gegen den Trick: …g6 (Dame angreifen) oder …Sh6.', 'Entwickle Leichtfiguren statt die Dame früh herauszuspielen.'],
    notes: [['Nf6', 'Schwarz übersieht die Drohung – …Sf6?? deckt f7 nicht.'], ['Qxf7#', 'Dxf7# – Schäfermatt.']],
  },
];

// ---------- Hilfsfunktionen ----------
export const byId = (id) => OPENINGS.find((o) => o.id === id);

/** Baut einen Zugbaum { children: { san: node } } aus den Linien. */
export function buildTree(lines) {
  const root = { children: {}, line: 0 };
  lines.forEach((ln, li) => {
    let node = root;
    for (const san of ln) {
      node.children[san] ||= { children: {}, line: li };
      node = node.children[san];
    }
  });
  return root;
}

export const STYLE_LABEL = { sharp: 'Taktisch & aggressiv', solid: 'Solide & sicher', theory: 'Theorie-Aufwand', pos: 'Strategisch' };

export const QUIZ = [
  {
    key: 'sharp', q: 'Wie willst du spielen?',
    opts: [
      { t: 'Angriff! Ich will taktische Gefechte und Opfer.', v: 5 },
      { t: 'Aktiv, aber mit Plan – ein bisschen Risiko ist ok.', v: 3.5 },
      { t: 'Ruhig und kontrolliert, ich warte auf Fehler.', v: 2 },
      { t: 'So sicher wie möglich – Verlieren vermeiden.', v: 1 },
    ],
  },
  {
    key: 'solid', q: 'Wie wichtig ist dir eine stabile Stellung?',
    opts: [
      { t: 'Sehr wichtig – keine Schwächen!', v: 5 },
      { t: 'Wichtig, aber ich akzeptiere kleine Schwächen.', v: 3.5 },
      { t: 'Egal, solange ich Initiative habe.', v: 2 },
      { t: 'Ich opfere Sicherheit für Dynamik.', v: 1 },
    ],
  },
  {
    key: 'theory', q: 'Wie viel Eröffnungstheorie willst du lernen?',
    opts: [
      { t: 'So wenig wie möglich – lieber Prinzipien.', v: 1 },
      { t: 'Ein paar Hauptlinien reichen.', v: 2.5 },
      { t: 'Gerne viel, ich lerne gern auswendig.', v: 4 },
      { t: 'Ich will Spitzentheorie beherrschen.', v: 5 },
    ],
  },
  {
    key: 'pos', q: 'Was liegt dir mehr?',
    opts: [
      { t: 'Strategie: Strukturen, Felder, langfristige Pläne.', v: 5 },
      { t: 'Mix aus Strategie und Taktik.', v: 3 },
      { t: 'Reine Taktik: Gabeln, Fesselungen, Mattangriffe.', v: 1.5 },
    ],
  },
  {
    key: 'level', q: 'Wie erfahren bist du?',
    opts: [
      { t: 'Anfänger (unter 800)', v: 1 },
      { t: 'Fortgeschritten (800–1500)', v: 2 },
      { t: 'Stark (1500+)', v: 3 },
    ],
  },
];

/** Passung 0–100 zwischen Antworten und Eröffnung. */
export function matchScore(op, answers) {
  const keys = ['sharp', 'solid', 'theory', 'pos'];
  let dist = 0;
  let n = 0;
  for (const k of keys) {
    if (answers[k] == null) continue;
    dist += Math.abs(op.style[k] - answers[k]) / 4;
    n++;
  }
  let score = n ? 1 - dist / n : 0.5;
  if (answers.level != null) {
    const diff = op.level - answers.level;
    if (diff > 0) score -= 0.12 * diff; // zu schwer
  }
  return Math.round(Math.max(0, Math.min(1, score)) * 100);
}

// Notizen auf Halbzüge abbilden: OPENINGS[i].noteAt = { ply: text }
for (const o of OPENINGS) {
  o.noteAt = {};
  for (const [san, text] of o.notes || []) {
    const i = o.lines[0].indexOf(san);
    if (i < 0) throw new Error(`Notiz ohne Zug: ${o.id} ${san}`);
    o.noteAt[i + 1] = text;
  }
}

// ---------- Übungsmatches ----------
// Zwei Eröffnungen treffen aufeinander: w = Eröffnung der weißen Seite, b = Eröffnung der schwarzen Seite.
// Beide Seiten ziehen ihre Buchzüge, solange die Partie in ihrer Linie bleibt; danach übernimmt die Engine bzw. du.
export const MATCHES = [
  { id: 'ruy-berlin', w: 'ruy', b: 'berlin', title: 'Spanisch gegen Berliner Mauer', desc: 'Der Klassiker auf Topniveau: Weiß drückt auf e5, Schwarz tauscht früh die Damen.' },
  { id: 'italian-twoknights', w: 'italian', b: 'twoknights', title: 'Italienisch gegen Zweispringerspiel', desc: 'Nach 3.Lc4 entscheidet Schwarz: ruhig mit …Lc5 oder aggressiv mit …Sf6.' },
  { id: 'evans-italian', w: 'evans', b: 'italian', title: 'Evans-Gambit gegen die klassische Antwort', desc: 'Weiß opfert einen Bauern, Schwarz nimmt – wer kommt mit der Initiative besser klar?' },
  { id: 'scotch-petrov', w: 'scotch', b: 'petrov', title: 'Schottisch gegen Russisch', desc: 'Offenes Zentrum gegen felsenfeste Symmetrie – je nachdem, was Schwarz im 2. Zug wählt.' },
  { id: 'london-antilondon', w: 'london', b: 'london-b', title: 'London-System gegen …c5', desc: 'Weiß baut sein System auf, Schwarz greift sofort die Basis d4 an.' },
  { id: 'london-slav', w: 'london', b: 'slav', title: 'London-System gegen Slawisch', desc: 'Der ruhige Läuferzug trifft auf die solide Bauernstruktur mit …c6.' },
  { id: 'qgd-slav', w: 'qgd', b: 'slav', title: 'Damengambit gegen Slawisch', desc: 'Weiß fordert d5 heraus – Schwarz stützt mit …c6 und hält den Läufer c8 frei.' },
  { id: 'qgd-tartakower', w: 'qgd', b: 'qgd-b', title: 'Damengambit gegen Tartakower-System', desc: 'Zwei klassische Strategen: lange identische Züge, dann trennen sich die Wege.' },
  { id: 'catalan-qid', w: 'catalan', b: 'qid', title: 'Katalanisch gegen Damenindisch', desc: 'Fianchetto gegen Fianchetto – beide Läufer zielen auf die lange Diagonale.' },
  { id: 'catalan-kid', w: 'catalan', b: 'kid', title: 'Katalanisch gegen Königsindisch', desc: 'Ruhiger Druck gegen dynamisches Gegenspiel: Weiß setzt auf g3, Schwarz auf …g6 und …e5.' },
];

/** Mögliche Buchzüge (SAN) nach der Zugfolge `sans`, aus allen Linien. */
export function bookNext(lines, sans) {
  const out = [];
  for (const l of lines) {
    if (l.length > sans.length && sans.every((s, i) => l[i] === s) && !out.includes(l[sans.length])) out.push(l[sans.length]);
  }
  return out;
}
