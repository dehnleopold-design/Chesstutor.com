import { Chess } from '../vendor/chess.js';
import { GAMES, highlightAt } from '../js/games.js';
for (const g of GAMES) {
  const c = new Chess(); let bad = null;
  for (const [i, san] of g.moves.entries()) { try { c.move(san); } catch { bad = `ply ${i+1} ${san}`; break; } }
  console.log(g.id.padEnd(20), bad ? 'ILLEGAL ' + bad : `ok ${g.moves.length} plies, mate=${c.isCheckmate()}`);
  for (const [san, t, n] of g.highlights) { const ply = highlightAt(g, san, n || 1); console.log('   ', ply ? `ply ${ply} (${Math.ceil(ply/2)}${ply%2?'.':'...'}${san})` : 'MISSING ' + san); }
}
