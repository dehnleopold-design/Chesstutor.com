// Partie-Analyse: Engine bewertet jeden Zug, der Tutor erklärt die Fehler und lässt dich sie verbessern.
import { Chess } from '../../vendor/chess.js';
import { getAnalyst, lineCp, uciToMove, uciLineToSan, winPct } from '../engine.js';
import { CLS, CLS_ORDER, classifyLoss, coachMessage, isBook, looksBrilliant, moveAccuracy, sideWin, openingFor, reasonForMove } from '../coach.js';
import { createViewer } from '../viewer.js';
import { legalFrom } from '../ui.js';
import { h, store, sanDe, toast, sleep, esc } from '../util.js';
import { play } from '../sound.js';

const DEPTHS = [['9', 'Schnell (~10 s)'], ['12', 'Standard (~30 s)'], ['15', 'Tief (~2 min)']];

export function mount(view) {
  let token = 0;
  let viewer = null;
  const stored = store.get('reviewGame', null);
  if (stored) showGame(stored);
  else showInput();
  return () => { token++; getAnalyst().stop(); viewer?.destroy(); };

  // ---------- Eingabe ----------
  function showInput() {
    view.innerHTML = '';
    const ta = h('textarea', { class: 'input', rows: 10, placeholder: 'PGN hier einfügen …', style: 'font-family:ui-monospace,Menlo,monospace;font-size:13px' });
    const file = h('input', { type: 'file', accept: '.pgn,text/plain', class: 'input', onchange: async (e) => { const f = e.target.files[0]; if (f) ta.value = await f.text(); } });
    view.append(
      h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Partie analysieren'), h('p', {}, 'Wähle eine Partie unter „Meine Partien“, spiele gegen einen Bot – oder füge hier eine PGN ein.'))),
      h('div', { class: 'card' }, ta, h('div', { class: 'row wrap', style: 'margin-top:10px' }, file, h('button', { class: 'btn primary', type: 'button', onclick: () => {
        const c = new Chess();
        try { c.loadPgn(ta.value.trim()); } catch (e) { return toast('PGN ungültig: ' + String(e.message || e).slice(0, 80)); }
        if (!c.history().length) return toast('Keine Züge gefunden.');
        const hd = c.getHeaders();
        const g = { pgn: c.pgn(), meta: { white: hd.White, black: hd.Black, result: hd.Result, perspective: 'w' } };
        store.set('reviewGame', g);
        showGame(g);
      } }, 'Analyse starten'))),
      h('div', { class: 'card' }, h('h3', { style: 'margin-bottom:8px' }, 'Tipp: PGN von chess.com'), h('p', { class: 'muted', style: 'margin:0;line-height:1.5' }, 'Öffne eine Partie auf chess.com → „Teilen“ → „PGN“ kopieren. Oder lade sie direkt über „Meine Partien“ mit deinem Benutzernamen.'))
    );
  }

  // ---------- Partie ----------
  function showGame(game) {
    viewer?.destroy();
    view.innerHTML = '';
    const my = ++token;
    const c = new Chess();
    try { c.loadPgn(game.pgn); } catch (e) {
      view.append(h('div', { class: 'err' }, 'Diese PGN konnte nicht gelesen werden.'), h('button', { class: 'btn', style: 'margin-top:12px', type: 'button', onclick: () => { store.set('reviewGame', null); showInput(); } }, 'Andere PGN eingeben'));
      return;
    }
    const hd = c.getHeaders();
    const sans = c.history();
    const startFen = hd.FEN || undefined;
    const meta = game.meta || {};
    const nm = (v, d) => (v && v !== '?' ? v : d);
    const white = { name: nm(meta.white || hd.White, 'Weiß'), rating: meta.whiteRating || hd.WhiteElo, emoji: '⚪' };
    const black = { name: nm(meta.black || hd.Black, 'Schwarz'), rating: meta.blackRating || hd.BlackElo, emoji: '⚫' };
    const orientation = meta.perspective || 'w';
    const result = meta.result || hd.Result || '*';
    let analysis = null; // { res:[], moves:[] }
    const bubble = h('div', { class: 'bubble' }, 'Starte die Analyse – dann erkläre ich dir Zug für Zug, was gut war und was nicht.');
    const actions = h('div', { class: 'actions' });
    bubble.append(actions);
    const coachBox = h('div', { class: 'box coach-box' }, h('div', { class: 'coach' }, h('div', { class: 'face' }, '🎓'), bubble));
    const summary = h('div', { class: 'box' });
    const head = h('div', { class: 'box' },
      h('div', { class: 'row', style: 'justify-content:space-between' }, h('h2', {}, `${white.name} – ${black.name}`), h('button', { class: 'btn small ghost', type: 'button', onclick: () => { store.set('reviewGame', null); location.hash = '#/profile'; } }, 'Andere Partie')),
      h('div', { class: 'muted small', style: 'margin-top:4px' }, [hd.Event, hd.Date && hd.Date !== '????.??.??' ? hd.Date : null, result !== '*' ? 'Ergebnis ' + result.replace('1/2-1/2', '½–½') : null].filter(Boolean).join(' · ')),
      meta.opening ? h('div', { class: 'muted small' }, 'Eröffnung: ' + meta.opening) : (() => { const o = openingFor(sans); return o ? h('div', { class: 'muted small' }, 'Eröffnung: ' + o.name) : null; })()
    );

    viewer = createViewer({ sans, startFen, orientation, white, black, withEval: true, onChange: (n) => onPly(n) });
    view.append(h('div', { class: 'game-layout' }, viewer.left, h('div', { class: 'side', style: 'height:auto;max-height:none' }, head, coachBox, viewer.ctlBox, summary, viewer.moveBox)));
    viewer.moveBox.querySelector('.movelist').style.maxHeight = '260px';

    // ----- Analyse-Steuerung -----
    const depthSel = h('select', { class: 'input', style: 'width:auto' }, ...DEPTHS.map(([v, l]) => h('option', { value: v, selected: v === '12' }, l)));
    const progBar = h('i');
    const progText = h('span', { class: 'muted small' }, '');
    function drawStart() {
      summary.innerHTML = '';
      summary.append(h('div', { class: 'row wrap' }, h('button', { class: 'btn primary', type: 'button', onclick: runAnalysis }, '⚡ Analyse starten'), depthSel),
        h('p', { class: 'muted small', style: 'margin:10px 0 0' }, 'Die Engine (Stockfish) läuft komplett in deinem Browser – nichts wird hochgeladen.'));
    }
    drawStart();

    async function runAnalysis() {
      const depth = +depthSel.value;
      const t = ++token;
      const analyst = getAnalyst();
      summary.innerHTML = '';
      summary.append(h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', {}, 'Analysiere …'), progText), h('div', { class: 'progress', style: 'margin-top:8px' }, progBar),
        h('button', { class: 'btn small ghost', style: 'margin-top:10px', type: 'button', onclick: () => { token++; analyst.stop(); drawStart(); } }, 'Abbrechen'));
      const fens = viewer.fens;
      const res = [];
      try {
        for (let i = 0; i < fens.length; i++) {
          if (t !== token) return;
          const cc = new Chess(fens[i]);
          if (cc.isCheckmate()) res.push({ cp: null, mate: cc.turn() === 'w' ? -0 : 0, terminal: 'mate', loser: cc.turn(), pv: [], bestmove: null });
          else if (cc.isDraw() || cc.isStalemate()) res.push({ cp: 0, mate: null, pv: [], bestmove: null, terminal: 'draw' });
          else {
            const r = await analyst.analyze(fens[i], { depth });
            if (t !== token) return;
            const l = r.lines[0] || { cp: 0, mate: null, pv: [] };
            res.push({ cp: l.cp, mate: l.mate, pv: l.pv, bestmove: r.bestmove, depth: l.depth });
          }
          progBar.style.width = ((i + 1) / fens.length) * 100 + '%';
          progText.textContent = `Stellung ${i + 1} / ${fens.length}`;
          if (i % 3 === 0) { // Zwischenstand: Eval-Leiste live
            const l = res[res.length - 1];
            if (viewer.ply === i) setEval(l);
          }
          await sleep(0);
        }
      } catch (e) {
        console.error(e);
        summary.innerHTML = '';
        summary.append(h('div', { class: 'err' }, 'Engine-Fehler: ' + (e.message || e)));
        return;
      }
      if (t !== token) return;
      analysis = buildAnalysis(res);
      drawSummary();
      viewer.setAnnotations(analysis.moves.map((m) => m.cls));
      onPly(viewer.ply);
      play('win');
    }

    function evalOf(r) {
      if (r.terminal === 'mate') return { cp: r.loser === 'w' ? -1000 : 1000, mate: null, mated: true, loser: r.loser };
      return r;
    }
    function setEval(r) {
      if (!r) return;
      if (r.terminal === 'mate') return viewer.evalBar.set(r.loser === 'w' ? -1500 : 1500, null, orientation);
      viewer.evalBar.set(r.cp ?? 0, r.mate, orientation);
    }

    function buildAnalysis(res) {
      const moves = [];
      const accSum = { w: 0, b: 0 };
      const accN = { w: 0, b: 0 };
      const counts = { w: {}, b: {} };
      for (let i = 0; i < viewer.verbose.length; i++) {
        const mv = viewer.verbose[i];
        const color = mv.color;
        const before = res[i];
        const after = res[i + 1];
        const uci = mv.from + mv.to + (mv.promotion || '');
        const bestUci = before.bestmove;
        const toLine = (r) => (r.terminal === 'mate' ? { cp: null, mate: r.loser === 'w' ? -1 : 1 } : r);
        const winBefore = sideWin(lineCp(toLine(before)), color);
        const winAfter = after.terminal === 'mate' ? (after.loser === color ? 0 : 100) : sideWin(lineCp(toLine(after)), color);
        const isBest = bestUci === uci;
        const loss = isBest ? 0 : Math.max(0, winBefore - winAfter);
        let cls = classifyLoss(loss, isBest);
        if (['best', 'excellent'].includes(cls) && looksBrilliant(viewer.fens[i], { uci }, loss, winAfter, winBefore)) cls = 'brilliant';
        else if (isBook(viewer.sans.slice(0, i + 1)) && loss <= 8) cls = 'book';
        const acc = moveAccuracy(loss);
        accSum[color] += acc; accN[color]++;
        counts[color][cls] = (counts[color][cls] || 0) + 1;
        moves.push({ cls, loss, acc, uci, bestUci, color, winAfter });
      }
      const accuracy = { w: accN.w ? accSum.w / accN.w : null, b: accN.b ? accSum.b / accN.b : null };
      return { res, moves, accuracy, counts };
    }

    function winSeries() {
      return analysis.res.map((r) => {
        if (r.terminal === 'mate') return r.loser === 'w' ? 0 : 100;
        return winPct(lineCp(r));
      });
    }

    function drawSummary() {
      summary.innerHTML = '';
      const acc = analysis.accuracy;
      const accBox = h('div', { class: 'acc-box' },
        h('div', { class: 'acc w' }, h('div', { class: 'muted small' }, white.name), h('div', { class: 'v' }, acc.w != null ? acc.w.toFixed(1) : '–'), h('div', { class: 'muted small' }, 'Genauigkeit')),
        h('div', { class: 'acc b' }, h('div', { class: 'muted small' }, black.name), h('div', { class: 'v' }, acc.b != null ? acc.b.toFixed(1) : '–'), h('div', { class: 'muted small' }, 'Genauigkeit')));
      // Graph
      const W = 360, H = 90;
      const ser = winSeries();
      const x = (i) => (i / Math.max(1, ser.length - 1)) * W;
      const y = (v) => H - (v / 100) * H;
      const pts = ser.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
      const area = `M0,${H} L${pts.join(' L')} L${W},${H} Z`;
      const svg = h('div', { html: `<svg class="graph" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><rect width="${W}" height="${H}" fill="#1f1e1c"/><path d="${area}" fill="#d9d9d9" opacity=".85"/><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#666" stroke-width=".6" stroke-dasharray="3 3"/><line id="gcur" x1="0" x2="0" y1="0" y2="${H}" stroke="#81b64a" stroke-width="1.4"/></svg>` });
      const graph = svg.firstChild;
      graph.addEventListener('click', (e) => {
        const r = graph.getBoundingClientRect();
        viewer.goto(Math.round(((e.clientX - r.left) / r.width) * (ser.length - 1)));
      });
      summary.append(accBox, h('div', { style: 'margin-top:10px' }, graph));
      // Zählung
      const tb = h('table', { class: 'cls-table', style: 'margin-top:10px' });
      for (const k of CLS_ORDER) {
        const cw = analysis.counts.w[k] || 0, cb = analysis.counts.b[k] || 0;
        if (!cw && !cb) continue;
        tb.append(h('tr', {}, h('td', {}, h('span', { class: 'mv-sym', style: `background:${CLS[k].color};color:${k === 'inaccuracy' ? '#333' : '#fff'}` }, CLS[k].sym)), h('td', {}, CLS[k].label), h('td', {}, cw), h('td', {}, cb)));
      }
      summary.append(tb);
      // Schlüsselmomente
      const myColor = orientation;
      const key = analysis.moves.map((m, i) => ({ ...m, i })).filter((m) => m.color === myColor && ['mistake', 'blunder'].includes(m.cls)).sort((a, b) => b.loss - a.loss).slice(0, 5);
      if (key.length) {
        summary.append(h('h3', { style: 'margin:14px 0 8px' }, 'Deine größten Fehler'));
        for (const k of key) {
          summary.append(h('button', { type: 'button', class: 'btn small ghost block', style: 'justify-content:space-between;margin-bottom:6px', onclick: () => viewer.goto(k.i + 1) },
            h('span', {}, `${Math.floor(k.i / 2) + 1}${k.color === 'w' ? '.' : '…'} ${sanDe(viewer.sans[k.i])}`), h('span', { class: 'q-' + k.cls }, CLS[k.cls].label + ' (−' + k.loss.toFixed(0) + '%)')));
        }
        summary.append(h('button', { class: 'btn primary block', style: 'margin-top:10px', type: 'button', onclick: () => startTrainer(key.map((k) => k.i).sort((a, b) => a - b)) }, '🎯 Fehler verbessern (Training)'));
      } else {
        summary.append(h('p', { class: 'muted', style: 'margin:12px 0 0' }, myColor ? 'Keine groben Fehler gefunden – sauber gespielt! 👏' : ''));
      }
      summary.append(h('button', { class: 'btn small ghost', style: 'margin-top:10px', type: 'button', onclick: () => { analysis = null; viewer.setAnnotations([]); drawStart(); bubble.innerHTML = 'Starte die Analyse erneut.'; } }, '↻ Neu analysieren'));
      graphEl = summary.querySelector('#gcur');
      updateGraph(viewer.ply);
    }
    let graphEl = null;
    function updateGraph(n) {
      if (!graphEl || !analysis) return;
      const W = 360;
      const xx = (n / Math.max(1, analysis.res.length - 1)) * W;
      graphEl.setAttribute('x1', xx); graphEl.setAttribute('x2', xx);
    }

    function onPly(n) {
      if (!analysis) { bubble.innerHTML = n === 0 ? 'Starte die Analyse – dann erkläre ich dir Zug für Zug, was gut war und was nicht.' : `Zug ${Math.ceil(n / 2)}${n % 2 ? '.' : '…'} <b>${sanDe(viewer.sans[n - 1])}</b>`; actions.innerHTML = ''; bubble.append(actions); return; }
      setEval(analysis.res[n]);
      updateGraph(n);
      actions.innerHTML = '';
      if (n === 0) { bubble.innerHTML = 'Klick dich durch die Partie – oder spring über die Fehlerliste direkt zu den Schlüsselstellen.'; bubble.append(actions); return; }
      const i = n - 1;
      const m = analysis.moves[i];
      const mv = viewer.verbose[i];
      const before = analysis.res[i];
      const after = analysis.res[n];
      const toLine = (r) => (r.terminal === 'mate' ? { cp: null, mate: r.loser === 'w' ? -1 : 1, pv: [] } : r);
      bubble.innerHTML = coachMessage({ fenBefore: viewer.fens[i], played: { san: mv.san, uci: m.uci, color: m.color }, cls: m.cls, loss: m.loss, bestLine: toLine(before), afterLine: toLine(after) });
      bubble.append(actions);
      if (m.bestUci && m.bestUci !== m.uci && ['inaccuracy', 'mistake', 'blunder'].includes(m.cls)) {
        actions.append(h('button', { class: 'btn small', type: 'button', onclick: () => {
          viewer.board.setArrows([{ from: m.bestUci.slice(0, 2), to: m.bestUci.slice(2, 4), color: 'rgba(129,182,74,.9)' }, { from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), color: 'rgba(229,89,79,.7)' }]);
        } }, '➜ Besser vs. gespielt'));
      }
    }

    // ----- Fehler-Training -----
    async function startTrainer(idxs) {
      viewer.stop();
      let k = 0;
      const t = ++token;
      const analyst = getAnalyst();
      const run = () => {
        if (k >= idxs.length) {
          bubble.innerHTML = '<b>Training fertig! 🎉</b> Du hast alle kritischen Stellungen noch einmal gespielt.';
          viewer.legalFn = null; viewer.onUserMove = null;
          viewer.goto(0, { silent: true });
          return;
        }
        const i = idxs[k];
        const m = analysis.moves[i];
        const fen = viewer.fens[i];
        viewer.goto(i, { silent: true, animate: false });
        viewer.board.setOrientation(m.color);
        let tries = 0;
        bubble.innerHTML = `<b>Fehler ${k + 1}/${idxs.length}</b> – in der Partie spielte ${m.color === 'w' ? white.name : black.name} <b>${sanDe(viewer.sans[i])}</b> (${CLS[m.cls].label}). Finde einen besseren Zug!`;
        actions.innerHTML = '';
        bubble.append(actions);
        actions.append(h('button', { class: 'btn small ghost', type: 'button', onclick: () => { k++; run(); } }, 'Überspringen'));
        viewer.legalFn = legalFrom(new Chess(fen));
        viewer.onUserMove = async (from, to) => {
          const cc = new Chess(fen);
          const cands = cc.moves({ square: from, verbose: true }).filter((x) => x.to === to);
          if (!cands.length) return false;
          let promo;
          if (cands[0].promotion) { promo = await viewer.board.askPromotion(to, m.color); if (!promo) return false; }
          const mv = cands.find((x) => !promo || x.promotion === promo);
          const uci = mv.from + mv.to + (mv.promotion || '');
          if (uci === m.uci) { play('wrong'); bubble.innerHTML = `Das war der Zug aus der Partie. Such etwas Besseres!`; return false; }
          viewer.legalFn = null;
          bubble.innerHTML = '<span class="spinner"></span> Prüfe deinen Zug …';
          cc.move(mv);
          const a = await analyst.analyze(cc.fen(), { depth: 11 });
          if (t !== token) return false;
          const winBefore = m.color === 'w' ? winPct(lineCp(analysis.res[i])) : 100 - winPct(lineCp(analysis.res[i]));
          const line = a.lines[0];
          const winAfter = sideWin(cc.isCheckmate() ? (m.color === 'w' ? 1000 : -1000) : lineCp(line), m.color);
          const loss = Math.max(0, winBefore - winAfter);
          const good = uci === m.bestUci || loss <= 6;
          if (good) {
            viewer.board.setFen(cc.fen(), { move: { from: mv.from, to: mv.to } });
            play('win');
            bubble.innerHTML = `<b class="q q-best">${sanDe(mv.san)} ✓</b><br>${uci === m.bestUci ? 'Das ist der Engine-Zug!' : 'Das ist ebenfalls gut – deutlich besser als der Partiezug.'}`;
            bubble.append(actions);
            actions.innerHTML = '';
            actions.append(h('button', { class: 'btn small', type: 'button', onclick: () => { k++; run(); } }, 'Weiter ▶'));
          } else {
            play('wrong');
            viewer.legalFn = legalFrom(new Chess(fen));
            tries++;
            viewer.board.setFen(fen, { animate: false });
            bubble.innerHTML = `<b class="q q-mistake">${sanDe(mv.san)}</b> ist leider auch nicht gut (−${loss.toFixed(0)}%). ${tries >= 2 && m.bestUci ? `Tipp: Schau dir die Figur auf <b>${m.bestUci.slice(0, 2)}</b> an.` : 'Versuch es nochmal.'}`;
            if (tries >= 2 && m.bestUci) viewer.board.setMarks('hint', [m.bestUci.slice(0, 2)]);
            if (tries >= 3) {
              viewer.board.setArrows([{ from: m.bestUci.slice(0, 2), to: m.bestUci.slice(2, 4), color: 'rgba(91,155,213,.9)' }]);
              bubble.innerHTML += `<br>Die Lösung: <b>${sanDe(uciLineToSan(fen, [m.bestUci], 1)[0])}</b>. ${reasonForMove(fen, m.bestUci)}`;
              actions.innerHTML = '';
              actions.append(h('button', { class: 'btn small', type: 'button', onclick: () => { k++; run(); } }, 'Weiter ▶'));
              bubble.append(actions);
            }
          }
          return good;
        };
      };
      run();
    }
    onPly(0);
  }
}
