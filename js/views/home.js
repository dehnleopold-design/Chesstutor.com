import { Chess } from '../../vendor/chess.js';
import { Board } from '../board.js';
import { GAMES } from '../games.js';
import { h, store } from '../util.js';

export function mount(view) {
  const game = GAMES.find((g) => g.id === 'opera') || GAMES[0];
  const wrap = h('div', { class: 'board-wrap' });
  const user = store.get('ccUser', '');
  const prog = store.get('opProgress', {});
  const practiced = Object.keys(prog).length;

  view.append(
    h('section', { class: 'hero' },
      h('div', {},
        h('h1', {}, 'Lerne Schach mit deinem ', h('em', {}, 'persönlichen Tutor'), '.'),
        h('p', {}, 'Spiele gegen Bots mit Live-Coaching, lerne Eröffnungen Zug für Zug, sieh dir die besten Partien der Weltgeschichte an – und lass deine chess.com-Partien analysieren. Alles kostenlos, direkt im Browser, ohne Anmeldung.'),
        h('div', { class: 'row wrap', style: 'margin-top:22px' },
          h('a', { class: 'btn primary', href: '#/play' }, '▶ Jetzt spielen'),
          h('a', { class: 'btn', href: '#/openings' }, '📖 Eröffnungen lernen')),
        user ? h('p', { class: 'muted small', style: 'margin-top:16px' }, 'Willkommen zurück, ', h('a', { href: '#/profile', style: 'text-decoration:underline' }, user), '! ', practiced ? `${practiced} Eröffnung${practiced > 1 ? 'en' : ''} bereits geübt.` : '') : null
      ),
      wrap
    ),
    h('div', { class: 'feat-grid' },
      feat('♟', 'Gegen Bots spielen', '9 Gegner von 400 bis 3000 Elo. Schalte den Tutor an: Er bewertet jeden Zug, erklärt Fehler und zeigt bessere Alternativen.', '#/play'),
      feat('📖', 'Eröffnungstrainer', 'Lerne Eröffnungen Zug für Zug, übe sie gegen den Computer und finde per Quiz die Eröffnungen, die zu deinem Stil passen.', '#/openings'),
      feat('🏆', 'Klassiker nachspielen', 'Opernpartie, Unsterbliche Partie, Fischer–Spassky, Kasparow–Topalow: Schau zu oder versuche, die Meisterzüge selbst zu finden.', '#/classics'),
      feat('👤', 'Deine chess.com-Partien', 'Benutzernamen eingeben, Match History laden, Eröffnungs-Statistik sehen und jede Partie von Stockfish analysieren lassen.', '#/profile'),
    ),
    h('div', { class: 'footer' },
      'Chesstutor ist ein freies, werbefreies Open-Source-Projekt. Engine: ',
      h('a', { href: 'https://github.com/nmrugg/stockfish.js', target: '_blank', rel: 'noopener' }, 'Stockfish.js (GPL-3.0)'),
      ' · Regeln: chess.js · Figuren: „Cburnett“ (Lichess, CC BY-SA 3.0 / GPL). Nicht mit chess.com verbunden; Daten werden über deren öffentliche API geladen.'
    )
  );

  // Demo-Brett: spielt die Opernpartie in Endlosschleife
  const bw = h('div', { style: 'width:100%;height:100%' });
  wrap.append(bw);
  const board = new Board(bw, { orientation: 'w', interactive: false });
  board.setFen(new Chess().fen(), { animate: false });
  const c = new Chess();
  let i = 0;
  let alive = true;
  const timer = setInterval(() => {
    if (!alive) return;
    if (i >= game.moves.length) {
      i = 0;
      c.reset();
      board.setFen(c.fen(), { animate: false });
      board.setLastMove(null);
      return;
    }
    const mv = c.move(game.moves[i++]);
    board.setFen(c.fen(), { move: { from: mv.from, to: mv.to } });
    board.setLastMove(mv.from, mv.to);
  }, i === 0 ? 1100 : 1100);
  return () => { alive = false; clearInterval(timer); };
}

function feat(icon, title, text, href) {
  return h('a', { class: 'feat', href }, h('div', { class: 'big' }, icon), h('h3', {}, title), h('p', {}, text));
}
