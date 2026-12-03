import { Chess } from '../vendor/chess.js';
import { OPENINGS } from '../js/openings.js';
let bad = 0;
const verbose = process.argv.includes('-v');
for (const o of OPENINGS) {
  o.lines.forEach((ln, li) => {
    const c = new Chess();
    for (const [i, san] of ln.entries()) {
      try { c.move(san, { strict: false }); if (c.history().slice(-1)[0] !== san) { console.log(`${o.id} L${li} ply ${i+1}: SAN normalised ${san} -> ${c.history().slice(-1)[0]}`); bad++; } }
      catch { console.log(`ILLEGAL ${o.id} L${li} ply ${i+1} ${san}`); bad++; break; }
    }
    if (o.trap && li===0) { /* last move */ console.log(`${o.id}: mate=${c.isCheckmate()}`); }
  });
  for (const [ply, text] of Object.entries(o.noteAt)) {
    if (false) { console.log(`NOTE OOR ${o.id} ${ply}`); bad++; }
    else if (verbose) console.log(`  ${o.id} ply ${ply} = ${o.lines[0][ply-1]} :: ${text.slice(0,70)}`);
  }
}
console.log('openings', OPENINGS.length, 'problems', bad);
