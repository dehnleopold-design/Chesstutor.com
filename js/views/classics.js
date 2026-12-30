// Klassiker: Weltklasse-Partien nachspielen lassen, kommentiert – oder selbst die Züge erraten.
import { Chess } from '../../vendor/chess.js';
import { GAMES, gameById, highlightAt } from '../games.js';
import { createViewer } from '../viewer.js';
import { legalFrom, modal } from '../ui.js';
import { h, sanDe, store, toast, sleep } from '../util.js';
import { play, playForMove } from '../sound.js';

const RES = { '1-0': '1–0', '0-1': '0–1', '1/2-1/2': '½–½' };

export function mount(view, params) {
  let cleanup = null;
  if (params[0]) openGame(params[0]);
  else list();
  return () => cleanup?.();

  function list() {
    view.innerHTML = '';
    const cats = [...new Set(GAMES.map((g) => g.cat))];
    view.append(h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Klassiker & Weltmeisterpartien'), h('p', {}, 'Lass dir berühmte Partien vom Computer vorspielen – mit Kommentar – oder versuche selbst, die Züge der Meister zu finden.'))));
    for (const cat of cats) {
      view.append(h('h2', { style: 'margin:22px 0 12px' }, cat));
      const grid = h('div', { class: 'op-list' });
      for (const g of GAMES.filter((x) => x.cat === cat)) {
        grid.append(h('a', { class: 'op-card', href: '#/classics/' + g.id },
          h('div', { class: 'top' }, h('span', { class: 'nm' }, g.title), h('span', { class: 'tag' }, g.year)),
          h('div', { class: 'mv' }, `${g.white} – ${g.black}`),
          h('p', {}, g.blurb),
          h('div', { class: 'row' }, h('span', { class: 'tag green' }, RES[g.result]), h('span', { class: 'muted small' }, g.event), h('span', { class: 'muted small', style: 'margin-left:auto' }, Math.ceil(g.moves.length / 2) + ' Züge'))
        ));
      }
      view.append(grid);
    }
    // eigene PGN
    const ta = h('textarea', { class: 'input', rows: 6, placeholder: '[Event "…"]\n[White "…"]\n\n1. e4 e5 2. Nf3 …', style: 'font-family:ui-monospace,Menlo,monospace;font-size:13px' });
    view.append(h('div', { class: 'card', style: 'margin-top:28px' },
      h('h2', { style: 'margin-bottom:6px' }, 'Eigene Partie laden (PGN)'),
      h('p', { class: 'muted', style: 'margin-top:0' }, 'Füge eine beliebige PGN ein – z. B. eine WM-Partie von chessgames.com oder lichess – und spiele sie hier nach oder lass sie analysieren.'),
      ta,
      h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn', type: 'button', onclick: () => {
        const c = new Chess();
        try { c.loadPgn(ta.value.trim()); } catch (e) { return toast('PGN konnte nicht gelesen werden: ' + (e.message || e).toString().slice(0, 80)); }
        if (!c.history().length) return toast('Keine Züge gefunden.');
        store.set('customGame', { pgn: c.pgn(), headers: c.getHeaders() });
        location.hash = '#/classics/custom';
      } }, 'Laden & nachspielen'))
    ));
    view.append(h('p', { class: 'footer' }, 'Alle Partien wurden mit chess.js auf Regelkonformität geprüft. Die Kommentare sind kurze eigene Zusammenfassungen; für Details siehe die Fachliteratur.'));
  }

  function openGame(id) {
    let g;
    if (id === 'custom') {
      const c = store.get('customGame');
      if (!c) { location.hash = '#/classics'; return; }
      const ch = new Chess();
      ch.loadPgn(c.pgn);
      const hd = c.headers || {};
      g = { id: 'custom', title: `${hd.White || '?'} – ${hd.Black || '?'}`, white: hd.White || 'Weiß', black: hd.Black || 'Schwarz', event: hd.Event || 'Eigene Partie', year: (hd.Date || '').slice(0, 4), result: hd.Result || '*', blurb: '', moves: ch.history(), highlights: [], pgn: c.pgn(), startFen: hd.FEN };
    } else g = gameById(id);
    view.innerHTML = '';
    if (!g) {
      view.append(h('div', { class: 'err' }, 'Partie nicht gefunden.'), h('a', { class: 'btn', style: 'margin-top:12px', href: '#/classics' }, '← Zur Übersicht'));
      return;
    }
    const hl = new Map();
    for (const [san, text, n] of g.highlights) {
      const p = highlightAt(g, san, n || 1);
      if (p) hl.set(p, text);
    }
    let mode = 'watch'; // watch | guess
    const bubble = h('div', { class: 'bubble' }, '');
    const coach = h('div', { class: 'box coach-box' }, h('div', { class: 'coach' }, h('div', { class: 'face' }, '🎓'), bubble));
    const head = h('div', { class: 'box' },
      h('a', { href: '#/classics', class: 'muted small' }, '← Alle Klassiker'),
      h('h2', { style: 'margin:6px 0 2px' }, g.title),
      h('div', { class: 'muted small' }, `${g.event}${g.year ? ' · ' + g.year : ''} · Ergebnis ${RES[g.result] || g.result}`),
      g.blurb ? h('p', { style: 'margin:10px 0 0;line-height:1.5' }, g.blurb) : null
    );
    const modeBox = h('div', { class: 'box' });
    let v;
    const comment = (n) => {
      if (mode !== 'watch') return;
      if (n === 0) { bubble.innerHTML = 'Drücke ⏵, dann spiele ich dir die Partie vor – oder wechsle in den Rate-Modus und finde die Züge selbst.'; return; }
      const mv = v.verbose[n - 1];
      const t = hl.get(n);
      const no = Math.ceil(n / 2) + (n % 2 ? '.' : '…');
      bubble.innerHTML = `<b>${no} ${sanDe(mv.san)}</b><br>${t || (n === v.fens.length - 1 ? `Ende der Partie: ${RES[g.result] || g.result}.` : '<span class="muted">—</span>')}`;
    };
    const startFen = g.startFen;
    v = createViewer({ sans: g.moves, startFen, orientation: 'w', white: { name: g.white, emoji: '⚪' }, black: { name: g.black, emoji: '⚫' }, onChange: comment });
    v.speed = 1200;

    const speedSel = h('select', { class: 'input', style: 'width:auto;padding:6px 10px', onchange: (e) => { v.speed = +e.target.value; if (v.timer) v.autoplay(); } },
      ...[['2200', 'Langsam'], ['1200', 'Normal'], ['600', 'Schnell']].map(([val, l]) => h('option', { value: val, selected: val === '1200' }, l)));
    function drawMode() {
      modeBox.innerHTML = '';
      const seg = h('div', { class: 'seg' },
        h('button', { type: 'button', class: mode === 'watch' ? 'on' : '', onclick: () => setMode('watch') }, '▶ Zuschauen'),
        h('button', { type: 'button', class: mode === 'guess' ? 'on' : '', onclick: () => setMode('guess') }, '🎯 Züge raten'));
      modeBox.append(h('div', { class: 'row wrap', style: 'justify-content:space-between' }, seg, mode === 'watch' ? speedSel : null));
      if (mode === 'guess') {
        modeBox.append(h('div', { class: 'row wrap', style: 'margin-top:10px' },
          h('button', { class: 'btn small', type: 'button', onclick: () => startGuess('w') }, '⚪ Als Weiß raten'),
          h('button', { class: 'btn small', type: 'button', onclick: () => startGuess('b') }, '⚫ Als Schwarz raten')));
      } else {
        modeBox.append(h('div', { class: 'row wrap', style: 'margin-top:10px' },
          h('button', { class: 'btn small', type: 'button', onclick: () => { store.set('reviewGame', { pgn: pgnOf(), meta: { white: g.white, black: g.black, result: g.result, perspective: 'w' } }); location.hash = '#/review'; } }, '🔍 Mit Engine analysieren'),
          h('button', { class: 'btn small ghost', type: 'button', onclick: () => navigator.clipboard?.writeText(pgnOf()).then(() => toast('PGN kopiert')) }, '📋 PGN kopieren')));
      }
    }
    function pgnOf() {
      const c = new Chess(startFen);
      for (const s of g.moves) c.move(s);
      c.setHeader('White', g.white); c.setHeader('Black', g.black); c.setHeader('Event', g.event); c.setHeader('Result', g.result);
      if (g.year) c.setHeader('Date', g.year + '.??.??');
      return c.pgn();
    }

    // ----- Raten -----
    const G = { side: 'w', ply: 0, tries: 0, score: 0, asked: 0, active: false, token: 0, chess: null };
    async function startGuess(side) {
      v.stop();
      G.token++;
      Object.assign(G, { side, ply: 0, tries: 0, score: 0, asked: 0, active: false });
      v.board.setOrientation(side);
      v.goto(0, { silent: true });
      v.legalFn = (sq) => (G.active ? legalFrom(new Chess(v.fens[G.ply]))(sq) : []);
      v.onUserMove = guessMove;
      bubble.innerHTML = `Du spielst <b>${side === 'w' ? g.white : g.black}</b>. Finde die Züge, die der Meister gespielt hat – ich spiele die Antworten des Gegners.`;
      await next();
    }
    async function next() {
      const my = G.token;
      // Gegnerzüge automatisch abspielen
      while (G.ply < g.moves.length && (G.ply % 2 === 0 ? 'w' : 'b') !== G.side) {
        await sleep(650);
        if (my !== G.token) return;
        G.ply++;
        v.goto(G.ply);
      }
      if (my !== G.token) return;
      if (G.ply >= g.moves.length) return finishGuess();
      G.active = true;
      G.tries = 0;
      const t = hl.get(G.ply + 1);
      bubble.innerHTML = `Dein Zug (${Math.ceil((G.ply + 1) / 2)}${G.side === 'w' ? '.' : '…'})! Treffer: <b>${G.score}/${G.asked}</b>`;
    }
    async function guessMove(from, to) {
      if (!G.active) return false;
      const c = new Chess(v.fens[G.ply]);
      const cands = c.moves({ square: from, verbose: true }).filter((m) => m.to === to);
      if (!cands.length) return false;
      let promo;
      if (cands[0].promotion) { promo = await v.board.askPromotion(to, G.side); if (!promo) return false; }
      const mv = cands.find((m) => !promo || m.promotion === promo);
      const target = g.moves[G.ply];
      if (mv.san === target) {
        G.active = false;
        if (G.tries === 0) G.score++;
        G.asked++;
        G.ply++;
        v.goto(G.ply);
        v.board.setMarks('right', [to]);
        const t = hl.get(G.ply);
        bubble.innerHTML = `<b class="q q-best">${sanDe(mv.san)} ✓ – genau der Meisterzug!</b>${t ? '<br>' + t : ''}`;
        await sleep(t ? 1800 : 500);
        next();
        return true;
      }
      G.tries++;
      play('wrong');
      v.board.setMarks('wrong', [to]);
      setTimeout(() => v.board.clearMarks('wrong'), 600);
      if (G.tries >= 2) {
        const ref = c.move(target);
        v.board.setArrows([{ from: ref.from, to: ref.to, color: 'rgba(91,155,213,.9)' }]);
        bubble.innerHTML = `Nicht ganz. Im Spiel kam <b>${sanDe(target)}</b>.`;
        if (G.tries === 2) { G.asked++; }
        if (G.tries >= 3) { G.active = false; G.ply++; v.goto(G.ply); await sleep(900); next(); }
      } else {
        bubble.innerHTML = `<b class="q q-mistake">${sanDe(mv.san)}</b> war nicht der Zug des Meisters. Versuch es nochmal! (Tipp: Welche Figur ist gerade am aktivsten?)`;
      }
      return false;
    }
    function finishGuess() {
      G.active = false;
      play('win');
      bubble.innerHTML = `<b>Fertig!</b> Du hast <b>${G.score}</b> von <b>${G.asked}</b> Zügen auf Anhieb gefunden (${G.asked ? Math.round((100 * G.score) / G.asked) : 0}%). ${G.asked && G.score / G.asked > 0.5 ? 'Starke Leistung – du denkst wie ein Meister!' : 'Spiel die Partie ruhig nochmal durch – Muster erkennen ist der Schlüssel.'}`;
    }

    function setMode(m) {
      mode = m;
      G.token++;
      G.active = false;
      v.legalFn = null; v.onUserMove = null;
      v.board.setOrientation('w');
      drawMode();
      v.goto(0, { silent: true });
      if (m === 'watch') comment(0);
      else bubble.innerHTML = 'Wähle deine Seite – dann musst du jeden Zug des Siegers selbst finden.';
    }

    view.append(h('div', { class: 'game-layout' }, v.left, h('div', { class: 'side' }, head, coach, v.ctlBox, modeBox, v.moveBox)));
    drawMode();
    comment(0);
    cleanup = () => { G.token++; v.destroy(); };
  }
}
