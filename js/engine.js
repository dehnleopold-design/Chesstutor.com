// Dünner UCI-Wrapper um Stockfish (WASM, läuft komplett im Browser – keine Serverkosten).
import { Chess } from '../vendor/chess.js';

const ENGINE_URL = new URL('../vendor/stockfish/stockfish-19-lite-single.js', import.meta.url).href;

export class Engine {
  constructor(name = 'engine') {
    this.name = name;
    this.worker = null;
    this.ready = null;
    this.queue = Promise.resolve();
    this.current = null; // { resolve, lines, turn, ... }
  }

  init() {
    if (this.ready) return this.ready;
    this.ready = new Promise((resolve, reject) => {
      try {
        this.worker = new Worker(ENGINE_URL);
      } catch (e) {
        reject(e);
        return;
      }
      let gotUci = false;
      this.worker.onerror = (e) => reject(new Error('Engine konnte nicht geladen werden'));
      this.worker.onmessage = (ev) => {
        const line = typeof ev.data === 'string' ? ev.data : String(ev.data);
        if (!gotUci) {
          if (line === 'uciok') {
            gotUci = true;
            this.worker.postMessage('isready');
          }
          return;
        }
        if (line === 'readyok' && !this._isReady) {
          this._isReady = true;
          resolve(this);
          return;
        }
        this._onLine(line);
      };
      this.worker.postMessage('uci');
    });
    return this.ready;
  }

  _send(cmd) {
    this.worker.postMessage(cmd);
  }

  _onLine(line) {
    const cur = this.current;
    if (!cur) return;
    if (line.startsWith('info') && line.includes(' pv ')) {
      const m = /multipv (\d+)/.exec(line);
      const idx = m ? parseInt(m[1], 10) : 1;
      const depth = +(/ depth (\d+)/.exec(line)?.[1] ?? 0);
      const cp = /score cp (-?\d+)/.exec(line);
      const mate = /score mate (-?\d+)/.exec(line);
      const pv = line.split(' pv ')[1].trim().split(/\s+/);
      const sign = cur.turn === 'w' ? 1 : -1; // → Weiß-Perspektive
      cur.lines[idx - 1] = {
        multipv: idx,
        depth,
        cp: cp ? sign * parseInt(cp[1], 10) : null,
        mate: mate ? sign * parseInt(mate[1], 10) : null,
        pv,
      };
      if (cur.onInfo && idx === 1) cur.onInfo(cur.lines.filter(Boolean));
    } else if (line.startsWith('bestmove')) {
      const best = line.split(/\s+/)[1];
      this.current = null;
      cur.resolve({ bestmove: best === '(none)' ? null : best, lines: cur.lines.filter(Boolean) });
    }
  }

  /**
   * Analysiert eine Stellung.
   * opts: { depth, movetime, multipv, elo, skill, onInfo }
   * Rückgabe: { bestmove, lines:[{multipv,depth,cp,mate,pv}] } – Scores aus Sicht von Weiß.
   */
  analyze(fen, opts = {}) {
    const run = async () => {
      await this.init();
      return new Promise((resolve) => {
        const turn = fen.split(' ')[1] || 'w';
        this.current = { resolve, lines: [], turn, onInfo: opts.onInfo };
        const multipv = opts.multipv || 1;
        this._send(`setoption name MultiPV value ${multipv}`);
        if (opts.elo) {
          this._send('setoption name UCI_LimitStrength value true');
          this._send(`setoption name UCI_Elo value ${opts.elo}`);
        } else {
          this._send('setoption name UCI_LimitStrength value false');
        }
        this._send(`setoption name Skill Level value ${opts.skill ?? 20}`);
        this._send(`position fen ${fen}`);
        if (opts.movetime) this._send(`go movetime ${opts.movetime}`);
        else this._send(`go depth ${opts.depth || 12}`);
      });
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => {});
    return p;
  }

  stop() {
    if (this.worker && this.current) this._send('stop');
  }

  terminate() {
    if (this.worker) this.worker.terminate();
    this.worker = null;
    this.ready = null;
    this._isReady = false;
    this.current = null;
    this.queue = Promise.resolve();
  }
}

let analyst = null;
let botEngine = null;
export const getAnalyst = () => (analyst ||= new Engine('analyst'));
export const getBotEngine = () => (botEngine ||= new Engine('bot'));

// ---------- Bots ----------
export const BOTS = [
  { id: 'finn', name: 'Finn', elo: 400, emoji: '🐣', desc: 'Kennt gerade die Regeln. Verschenkt öfter mal Figuren.' },
  { id: 'lena', name: 'Lena', elo: 700, emoji: '🌱', desc: 'Spielt zügig, übersieht aber einfache Taktiken.' },
  { id: 'tom', name: 'Tom', elo: 1000, emoji: '🎒', desc: 'Vereinsanfänger. Bestraft grobe Fehler.' },
  { id: 'sara', name: 'Sara', elo: 1300, emoji: '☕', desc: 'Solider Hobbyspieler mit guter Grundtaktik.' },
  { id: 'jonas', name: 'Jonas', elo: 1600, emoji: '🎯', desc: 'Sieht 2–3 Züge voraus und kennt Eröffnungen.' },
  { id: 'mira', name: 'Mira', elo: 1900, emoji: '🔥', desc: 'Starke Vereinsspielerin. Wenig Geschenke.' },
  { id: 'viktor', name: 'Viktor', elo: 2200, emoji: '🧠', desc: 'Kandidatenmeister-Niveau. Präzise und gnadenlos.' },
  { id: 'magnus', name: 'Großmeister', elo: 2600, emoji: '👑', desc: 'Spielt auf Großmeisterniveau.' },
  { id: 'max', name: 'Stockfish', elo: 3000, emoji: '🤖', desc: 'Volle Stärke. Viel Glück.' },
];

/** Wählt einen Bot-Zug. Unter 1320 Elo (Stockfish-Minimum) wird zusätzlich gewürfelt. */
export async function botMove(fen, bot, engine = getBotEngine()) {
  const t0 = performance.now();
  let uci;
  if (bot.elo >= 1350) {
    const strong = bot.elo >= 2900;
    const res = await engine.analyze(fen, strong ? { movetime: 700 } : { elo: Math.min(bot.elo, 3190), movetime: 450 });
    uci = res.bestmove;
  } else {
    // Schwache Bots: MultiPV + gewichtete Zufallswahl
    const res = await engine.analyze(fen, { multipv: 6, depth: bot.elo < 700 ? 3 : bot.elo < 1000 ? 5 : 7, skill: 0 });
    const temp = bot.elo <= 400 ? 420 : bot.elo <= 700 ? 260 : bot.elo <= 1000 ? 150 : 80; // cp
    const lines = res.lines.filter((l) => l.pv?.length);
    const turn = fen.split(' ')[1];
    const score = (l) => {
      const v = l.mate != null ? Math.sign(l.mate) * (3000 - Math.abs(l.mate)) : l.cp;
      return turn === 'w' ? v : -v;
    };
    const best = Math.max(...lines.map(score));
    const w = lines.map((l) => Math.exp((score(l) - best) / temp));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    let pick = lines[0];
    for (let i = 0; i < lines.length; i++) {
      r -= w[i];
      if (r <= 0) { pick = lines[i]; break; }
    }
    uci = pick?.pv[0] ?? res.bestmove;
  }
  const wait = 450 - (performance.now() - t0);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  return uci;
}

// ---------- Hilfsfunktionen für Bewertung ----------
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** Zentibauern aus Sicht von Weiß, Matt wird auf ±1000 gekappt. */
export function lineCp(line) {
  if (!line) return 0;
  if (line.mate != null) return line.mate > 0 ? 1000 : -1000;
  return clamp(line.cp ?? 0, -1000, 1000);
}

/** Gewinnwahrscheinlichkeit für Weiß in % (Lichess-Formel). */
export function winPct(cp) {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamp(cp, -1000, 1000))) - 1);
}

export function uciToMove(uci) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
}

export function uciLineToSan(fen, pv, max = 6) {
  const c = new Chess(fen);
  const out = [];
  for (const u of pv.slice(0, max)) {
    try {
      out.push(c.move(uciToMove(u)).san);
    } catch {
      break;
    }
  }
  return out;
}
