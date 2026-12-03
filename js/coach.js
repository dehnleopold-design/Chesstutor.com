// Tutor-Logik: Zugbewertung, Genauigkeit, deutsche Erklärungen aus Engine-Daten.
import { Chess } from '../vendor/chess.js';
import { PIECE_VALUE, PIECE_DE, sanDe } from './util.js';
import { winPct, lineCp, uciToMove, uciLineToSan } from './engine.js';
import { OPENINGS } from './openings.js';

export const CLS = {
  brilliant: { label: 'Brillant', sym: '!!', color: '#1baaa6' },
  great: { label: 'Großartig', sym: '!', color: '#5b8baf' },
  best: { label: 'Bester Zug', sym: '★', color: '#81b64a' },
  excellent: { label: 'Ausgezeichnet', sym: '✓', color: '#96bc4b' },
  good: { label: 'Gut', sym: '✓', color: '#96af8b' },
  book: { label: 'Buchzug', sym: '📖', color: '#a88865' },
  inaccuracy: { label: 'Ungenauigkeit', sym: '?!', color: '#f7c631' },
  mistake: { label: 'Fehler', sym: '?', color: '#e58f2a' },
  blunder: { label: 'Patzer', sym: '??', color: '#ca3431' },
};
export const CLS_ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'blunder'];

/** loss = Verlust an Gewinnwahrscheinlichkeit (in %-Punkten) aus Sicht des Ziehenden. */
export function classifyLoss(loss, isBest) {
  if (isBest || loss <= 0.5) return 'best';
  if (loss <= 2) return 'excellent';
  if (loss <= 5) return 'good';
  if (loss <= 10) return 'inaccuracy';
  if (loss <= 20) return 'mistake';
  return 'blunder';
}

export function moveAccuracy(loss) {
  const a = 103.1668 * Math.exp(-0.04354 * Math.max(0, loss)) - 3.1669;
  return Math.max(0, Math.min(100, a));
}

export const sideCp = (cp, color) => (color === 'w' ? cp : -cp);
export const sideWin = (cp, color) => winPct(sideCp(cp, color));

// ---------- Eröffnungsbuch ----------
const bookLines = OPENINGS.filter((o) => !o.trap).flatMap((o) => o.lines.map((l) => ({ name: o.name, eco: o.eco, id: o.id, line: l })));

export function isBook(sans) {
  return bookLines.some((b) => sans.length <= b.line.length && sans.every((s, i) => b.line[i] === s));
}

/** Längste passende Eröffnung für eine Zugfolge. */
export function openingFor(sans) {
  let best = null;
  for (const b of bookLines) {
    let n = 0;
    while (n < sans.length && n < b.line.length && sans[n] === b.line[n]) n++;
    if (n >= 3 && (!best || n > best.n)) best = { n, name: b.name, eco: b.eco, id: b.id };
  }
  return best;
}

// ---------- Erklärungen ----------
function pieceName(p) {
  return PIECE_DE[p];
}

/** Kurze Begründung, warum ein Zug sinnvoll ist (aus Stellungsmerkmalen). */
export function reasonForMove(fen, uci) {
  const c = new Chess(fen);
  let mv;
  try {
    mv = c.move(uciToMove(uci));
  } catch {
    return '';
  }
  const mover = mv.color;
  const enemy = mover === 'w' ? 'b' : 'w';
  if (c.isCheckmate()) return 'Er setzt matt.';
  const bits = [];
  if (mv.promotion) bits.push(`wandelt den Bauern in ${pieceName(mv.promotion) === 'Dame' ? 'eine Dame' : 'einen ' + pieceName(mv.promotion)} um`);
  if (mv.flags.includes('k') || mv.flags.includes('q')) bits.push('rochiert und bringt den König in Sicherheit');
  if (mv.captured) bits.push('schlägt ' + { p: 'einen Bauern', n: 'einen Springer', b: 'einen Läufer', r: 'einen Turm', q: 'die Dame' }[mv.captured]);
  if (c.isCheck()) bits.push('gibt Schach');
  // Angriffe auf wertvolle/ungedeckte Figuren
  const attacked = [];
  for (const row of c.board()) {
    for (const p of row) {
      if (!p || p.color !== enemy || p.type === 'k' || p.type === 'p') continue;
      if (c.attackers(p.square, mover).includes(mv.to)) {
        const hanging = c.attackers(p.square, enemy).length === 0;
        if (hanging || PIECE_VALUE[p.type] > PIECE_VALUE[mv.piece]) attacked.push(`${pieceName(p.type)} auf ${p.square}${hanging ? ' (ungedeckt)' : ''}`);
      }
    }
  }
  if (attacked.length && !mv.captured) bits.push('greift ' + attacked.slice(0, 2).join(' und ') + ' an');
  const ply = c.history().length;
  if (!bits.length && ply <= 20 && (mv.piece === 'n' || mv.piece === 'b') && (mv.from[1] === '1' || mv.from[1] === '8')) bits.push('entwickelt eine Leichtfigur');
  if (!bits.length && mv.piece === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(mv.to) && ply <= 20) bits.push('besetzt das Zentrum');
  if (!bits.length && mv.piece === 'r' && ply > 10) bits.push('aktiviert den Turm');
  return bits.length ? 'Er ' + bits.join(', ') + '.' : '';
}

/** Materialbilanz (aus Sicht von `color`) nachdem die ersten n Halbzüge der PV gespielt wurden. */
function materialAfterPV(fen, pv, n, color) {
  const c = new Chess(fen);
  const bal = () => {
    let s = 0;
    for (const row of c.board()) for (const p of row) if (p) s += (p.color === color ? 1 : -1) * PIECE_VALUE[p.type];
    return s;
  };
  const start = bal();
  const sans = [];
  for (const u of pv.slice(0, n)) {
    try {
      sans.push(c.move(uciToMove(u)).san);
    } catch {
      break;
    }
  }
  return { delta: bal() - start, sans };
}

const GOOD = {
  best: ['Genau der Zug, den die Engine auch wählt.', 'Perfekt – das ist der beste Zug in dieser Stellung.', 'Top! Besser geht es nicht.'],
  excellent: ['Sehr guter Zug – nahezu so stark wie der beste.', 'Stark gespielt!'],
  good: ['Solider Zug. Es gab eine Kleinigkeit besser, aber nichts Wildes.', 'Okay – die Stellung bleibt gesund.'],
  book: ['Ein bekannter Eröffnungszug – gut gelernt!', 'Das ist Theorie. Weiter so!'],
  great: ['Großartig! Das war der einzige gute Zug.'],
  brilliant: ['Brillant! Ein Opfer, das sich auszahlt.'],
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/**
 * Baut die Tutor-Nachricht.
 * ctx: { fenBefore, played:{san,uci,color}, cls, loss, bestLine (Engine vor dem Zug), afterLine (Engine nach dem Zug) }
 */
export function coachMessage(ctx) {
  const { fenBefore, played, cls, bestLine, afterLine } = ctx;
  const info = CLS[cls];
  const mover = played.color;
  const bestUci = bestLine?.pv?.[0];
  const bestSan = bestUci ? uciLineToSan(fenBefore, [bestUci], 1)[0] : null;
  const head = `<b class="q q-${cls}">${sanDe(played.san)} – ${info.label}</b>`;
  if (['best', 'excellent', 'good', 'book', 'great', 'brilliant'].includes(cls)) {
    let extra = '';
    if (cls === 'good' && bestSan && bestSan !== played.san) extra = ` Noch genauer: <b>${sanDe(bestSan)}</b>.`;
    return `${head}<br>${pick(GOOD[cls] || GOOD.good)}${extra}`;
  }
  // Fehlerfall
  const parts = [];
  const sign = mover === 'w' ? 1 : -1;
  if (afterLine?.mate != null && Math.sign(afterLine.mate) === -sign) {
    parts.push(`Das erlaubt dem Gegner <b>Matt in ${Math.abs(afterLine.mate)}</b>.`);
  } else if (afterLine?.pv?.length) {
    const c = new Chess(fenBefore);
    c.move(uciToMove(played.uci));
    const fenAfter = c.fen();
    const { delta, sans } = materialAfterPV(fenAfter, afterLine.pv, 4, mover);
    if (delta <= -2) {
      const loss = -delta;
      const what = loss >= 8 ? 'die Dame' : loss >= 5 ? 'einen Turm' : loss >= 3 ? 'eine Figur' : 'einen Bauern';
      parts.push(`Danach gewinnt der Gegner mit <b>${sans.slice(0, 3).map(sanDe).join(' ')}</b> ${what}.`);
    }
  }
  if (!parts.length && bestLine?.mate != null && Math.sign(bestLine.mate) === sign) {
    parts.push(`Es gab einen <b>Matt in ${Math.abs(bestLine.mate)}</b>!`);
  }
  if (bestSan) {
    const why = reasonForMove(fenBefore, bestUci);
    parts.push(`Besser war <b>${sanDe(bestSan)}</b>. ${why}`);
  }
  return `${head}<br>${parts.join(' ')}`;
}

/** Static Exchange Evaluation: Wie viel verliert die Seite, die `t` verteidigt, wenn der Angreifer zuerst schlägt? */
function see(t, attackers, defenders) {
  if (!attackers.length) return 0;
  const [a, ...rest] = attackers;
  return Math.max(0, t - see(a, defenders, rest));
}

/**
 * Brillanz-Heuristik: Ein Zug, der (netto) mindestens eine Leichtfigur opfert – die gezogene Figur steht auf einem
 * Feld, auf dem sie bei bestem Schlagen verloren ginge –, dabei aber (fast) der beste Zug ist und die Stellung nicht
 * ohnehin schon gewonnen war. Reine Heuristik, daher bewusst konservativ.
 */
export function looksBrilliant(fenBefore, played, loss, winAfterMover, winBeforeMover) {
  if (loss > 2 || winAfterMover < 45 || winBeforeMover > 90) return false;
  const c = new Chess(fenBefore);
  let mv;
  try {
    mv = c.move(uciToMove(played.uci));
  } catch {
    return false;
  }
  if (mv.piece === 'p' || mv.piece === 'k' || mv.promotion) return false;
  const movedVal = PIECE_VALUE[mv.piece];
  const capVal = mv.captured ? PIECE_VALUE[mv.captured] : 0;
  if (capVal >= movedVal) return false; // gleichwertiger Tausch, kein Opfer
  const enemy = c.turn();
  const vals = (sqs) => sqs.map((sq) => PIECE_VALUE[c.get(sq).type] || 100).sort((a, b) => a - b);
  const oppAtt = vals(c.attackers(mv.to, enemy));
  if (!oppAtt.length) return false;
  const myDef = vals(c.attackers(mv.to, mv.color === 'w' ? 'w' : 'b').filter((sq) => sq !== mv.to));
  const loss2 = see(movedVal, oppAtt, myDef);
  return loss2 - capVal >= 2;
}
