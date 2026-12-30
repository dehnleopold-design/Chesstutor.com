import { MATCHES, byId } from '../js/openings.js';
let bad = 0;
for (const m of MATCHES) {
  const w = byId(m.w), b = byId(m.b);
  if (!w || !b) { console.log('UNKNOWN', m.id); bad++; continue; }
  // erster Halbzug, an dem die Linien auseinanderlaufen
  const a = w.lines[0], c = b.lines[0];
  let i = 0; while (i < Math.min(a.length, c.length) && a[i] === c[i]) i++;
  console.log(m.id.padEnd(22), 'gemeinsam bis Halbzug', i);
}
console.log('matches', MATCHES.length, 'problems', bad);
