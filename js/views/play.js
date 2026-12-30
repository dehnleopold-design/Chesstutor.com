// Gegen Bots spielen – mit optionalem Live-Coaching durch den Tutor.
import { Chess } from '../../vendor/chess.js';
import { Board } from '../board.js';
import { getAnalyst, getBotEngine, BOTS, botMove, lineCp, uciToMove, uciLineToSan } from '../engine.js';
import { CLS, classifyLoss, coachMessage, isBook, looksBrilliant, reasonForMove, sideWin, openingFor } from '../coach.js';
import { createEvalBar, renderMoveList, playerBar, capturedInfo, legalFrom, modal } from '../ui.js';
import { h, store, sanDe, toast, sleep } from '../util.js';
import { byId, bookNext } from '../openings.js';
import { play, playForMove } from '../sound.js';

export function mount(view) {
  let cleanupGame = null;
  const cfg = Object.assign({ bot: 'sara', color: 'w', coach: 'live' }, store.get('playCfg', {}));
  const preset = (() => {
    try {
      const p = JSON.parse(sessionStorage.getItem('ct:playStart') || 'null');
      sessionStorage.removeItem('ct:playStart');
      return p;
    } catch {
      return null;
    }
  })();

  function setup() {
    view.innerHTML = '';
    const botGrid = h('div', { class: 'bot-grid' });
    const drawBots = () => {
      botGrid.innerHTML = '';
      for (const b of BOTS) {
        botGrid.append(
          h('button', { class: 'bot' + (cfg.bot === b.id ? ' on' : ''), type: 'button', onclick: () => { cfg.bot = b.id; drawBots(); desc.textContent = BOTS.find((x) => x.id === cfg.bot).desc; } },
            h('div', { class: 'e' }, b.emoji), h('div', { class: 'n' }, b.name), h('div', { class: 'r' }, b.elo + ' Elo'))
        );
      }
    };
    const desc = h('p', { class: 'muted', style: 'margin:10px 0 0' }, BOTS.find((x) => x.id === cfg.bot).desc);
    drawBots();
    const seg = (key, opts) => {
      const el = h('div', { class: 'seg' });
      const draw = () => {
        el.innerHTML = '';
        for (const [v, label] of opts) el.append(h('button', { type: 'button', class: cfg[key] === v ? 'on' : '', onclick: () => { cfg[key] = v; draw(); coachHelp.textContent = HELP[cfg.coach]; } }, label));
      };
      draw();
      return el;
    };
    const HELP = {
      off: 'Kein Tutor: Du spielst auf dich allein gestellt – wie ein echtes Spiel.',
      hints: 'Du kannst jederzeit einen Tipp anfordern (zeigt den besten Zug und warum).',
      live: 'Der Tutor bewertet jeden deiner Züge (Bester Zug, Ungenauigkeit, Patzer …), erklärt Fehler und zeigt die Bewertungsleiste.',
    };
    const coachHelp = h('p', { class: 'muted small', style: 'margin:8px 0 0' }, HELP[cfg.coach]);
    view.append(
      h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Gegen Bot spielen'), h('p', {}, 'Wähle einen Gegner, deine Farbe und ob dein Tutor mitcoachen soll.'))),
      h('div', { class: 'grid', style: 'grid-template-columns:minmax(0,2fr) minmax(280px,1fr);align-items:start' },
        h('div', { class: 'card' }, h('h3', { style: 'margin-bottom:12px' }, 'Gegner'), botGrid, desc),
        h('div', {},
          h('div', { class: 'card' },
            h('h3', { style: 'margin-bottom:10px' }, 'Deine Farbe'),
            seg('color', [['w', '♔ Weiß'], ['r', '🎲 Zufall'], ['b', '♚ Schwarz']]),
            h('h3', { style: 'margin:18px 0 10px' }, 'Tutor-Hilfe'),
            seg('coach', [['off', 'Aus'], ['hints', 'Tipps'], ['live', 'Live-Coaching']]),
            coachHelp,
            preset ? h('div', { class: 'info', style: 'margin-top:14px' }, `Start aus der Eröffnung „${preset.name}“ (${preset.sans.length} Halbzüge sind schon gespielt).`) : null,
            h('button', { class: 'btn primary block', style: 'margin-top:18px', type: 'button', onclick: () => { store.set('playCfg', cfg); startGame(); } }, '▶ Partie starten')
          )
        )
      )
    );
  }

  function startGame() {
    view.innerHTML = '';
    const match = preset?.match || null;
    const bot = BOTS.find((b) => b.id === (preset?.bot || cfg.bot));
    const coachMode = preset?.coach ?? cfg.coach;
    const myColor = preset?.color || (cfg.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : cfg.color);
    const analyst = getAnalyst();
    const botEng = getBotEngine();
    let gid = 0;

    const chess = new Chess();
    const fens = [chess.fen()];
    const sansList = [];
    const verbose = [];
    const annotations = [];
    let viewPly = 0;
    let over = false;
    let thinking = false;
    let pre = null; // { fen, promise }
    let lastBest = null;
    let busyCoach = false;
    // Übungsmatch: beide Seiten folgen ihrer Eröffnung, solange die Partie in der Linie bleibt
    const book = match ? { w: byId(match.w).lines, b: byId(match.b).lines } : null;
    const botColor = myColor === 'w' ? 'b' : 'w';
    let arrowsOn = coachMode !== 'off';
    let inBook = !!book;

    // ---------- UI ----------
    const boardWrap = h('div', { class: 'board-size' });
    const evalBar = createEvalBar();
    evalBar.el.hidden = coachMode !== 'live';
    const oppBar = playerBar({ name: bot.name, rating: bot.elo, emoji: bot.emoji });
    const meBar = playerBar({ name: 'Du', emoji: '🙂' });
    const left = h('div', { class: 'board-col' }, oppBar.el, h('div', { class: 'board-area' }, evalBar.el, boardWrap), meBar.el);
    if (coachMode === 'live') { oppBar.el.style.marginLeft = '36px'; meBar.el.style.marginLeft = '36px'; }

    const statusEl = h('div', { class: 'status' }, '');
    const hintLine = h('div', { class: 'small', style: 'text-align:center;color:#9fd35f;min-height:18px;font-weight:600' }, '');
    const arrowBtn = h('button', { class: 'btn small ghost', type: 'button', hidden: !book || coachMode === 'off', onclick: () => { arrowsOn = !arrowsOn; arrowBtn.textContent = arrowsOn ? '➜ Pfeile: an' : '➜ Pfeile: aus'; if (arrowsOn) showBookArrows(); else { board.setArrows([]); hintLine.textContent = ''; } } }, '➜ Pfeile: an');
    const matchBox = match ? h('div', { class: 'box' }, h('b', {}, '⚔ ' + match.title), h('div', { class: 'muted small', style: 'margin:4px 0 8px' }, `Du: ${byId(myColor === 'w' ? match.w : match.b).name} · Gegner: ${byId(myColor === 'w' ? match.b : match.w).name}`), arrowBtn) : null;
    const bubble = h('div', { class: 'bubble' }, 'Hallo! Ich bin dein Tutor. Spiele deinen ersten Zug – ich schaue dir über die Schulter.');
    const actions = h('div', { class: 'actions' });
    bubble.append(actions);
    const coachBox = h('div', { class: 'box coach-box', hidden: coachMode === 'off' }, h('div', { class: 'coach' }, h('div', { class: 'face' }, '🎓'), bubble));
    const moveEl = h('div', { class: 'movelist' });
    const btn = (label, title, fn) => h('button', { class: 'icon-btn', title, type: 'button', onclick: fn }, label);
    const bFirst = btn('⏮', 'Zum Anfang', () => goto(0));
    const bPrev = btn('◀', 'Zurück', () => goto(viewPly - 1));
    const bNext = btn('▶', 'Vor', () => goto(viewPly + 1));
    const bLast = btn('⏭', 'Zur aktuellen Stellung', () => goto(fens.length - 1));
    const bFlip = btn('⇅', 'Brett drehen', () => { board.flip(); refreshMarks(); });
    const hintBtn = h('button', { class: 'btn small', type: 'button', onclick: () => hint(), hidden: coachMode === 'off' }, '💡 Tipp');
    const takebackBtn = h('button', { class: 'btn small', type: 'button', onclick: () => takeback() }, '↶ Zurücknehmen');
    const drawBtn = h('button', { class: 'btn small', type: 'button', onclick: () => offerDraw() }, '½ Remis');
    const resignBtn = h('button', { class: 'btn small danger', type: 'button', onclick: () => resign() }, '⚑ Aufgeben');
    const navBox = h('div', { class: 'box nav-box' }, h('div', { class: 'ctl' }, bFirst, bPrev, bNext, bLast, bFlip));
    const side = h('div', { class: 'side' },
      matchBox,
      h('div', { class: 'box' }, statusEl, hintLine),
      coachBox,
      navBox,
      h('div', { class: 'box grow' }, h('div', { class: 'side-title' }, h('h3', {}, 'Züge'), h('span', { class: 'muted small', id: 'opening-name' }, '')), moveEl),
      h('div', { class: 'box row wrap', style: 'justify-content:center' }, hintBtn, takebackBtn, drawBtn, resignBtn, h('button', { class: 'btn small ghost', type: 'button', onclick: () => { cleanupGame?.(); setup(); } }, '⚙ Neue Einstellung'))
    );
    view.append(h('div', { class: 'game-layout' }, left, side));

    const board = new Board(boardWrap, {
      orientation: myColor,
      legalFrom: (sq) => (canMove() ? legalFrom(chess)(sq) : []),
      onMove: (from, to) => userMove(from, to),
    });
    board.setFen(fens[0], { animate: false });
    const openingEl = side.querySelector('#opening-name');

    const canMove = () => !over && !thinking && chess.turn() === myColor && viewPly === fens.length - 1;

    // ---------- Darstellung ----------
    function refreshMarks() {
      const m = viewPly > 0 ? verbose[viewPly - 1] : null;
      board.setLastMove(m?.from, m?.to);
      const c = new Chess(fens[viewPly]);
      let ksq = null;
      if (c.isCheck()) for (const row of c.board()) for (const p of row) if (p && p.type === 'k' && p.color === c.turn()) ksq = p.square;
      board.setCheck(ksq);
      const cls = annotations[viewPly - 1];
      board.setBadge(m && cls && cls !== 'good' ? m.to : null, m && cls ? { text: CLS[cls].sym, cls } : null);
    }

    function refreshLists() {
      renderMoveList(moveEl, sansList, { current: viewPly - 1, onSelect: (i) => goto(i + 1), annotations });
      const cap = capturedInfo(verbose);
      const mySide = myColor;
      const advMe = (mySide === 'w' ? cap.score : -cap.score);
      meBar.set({ caps: cap[mySide], adv: advMe > 0 ? '+' + advMe : '' });
      oppBar.set({ caps: cap[mySide === 'w' ? 'b' : 'w'], adv: advMe < 0 ? '+' + -advMe : '' });
      const op = openingFor(sansList);
      openingEl.textContent = op ? op.eco + ' · ' + op.name : '';
      const live = viewPly === fens.length - 1;
      bFirst.disabled = bPrev.disabled = viewPly === 0;
      bNext.disabled = bLast.disabled = live;
      takebackBtn.disabled = over || sansList.length < (myColor === 'w' ? 1 : 2);
      drawBtn.disabled = resignBtn.disabled = over;
    }

    function setStatus(t) {
      statusEl.textContent = t;
    }

    function updateStatus() {
      if (over) return;
      if (viewPly !== fens.length - 1) setStatus('Du siehst eine frühere Stellung – ⏭ zur aktuellen Stellung.');
      else if (thinking) setStatus(`${bot.name} denkt nach …`);
      else setStatus(chess.turn() === myColor ? 'Du bist am Zug' : `${bot.name} ist am Zug`);
    }

    function goto(n) {
      n = Math.max(0, Math.min(fens.length - 1, n));
      if (n === viewPly) return;
      const dir = n - viewPly;
      viewPly = n;
      board.deselect();
      board.setArrows([]);
      board.clearMarks('hint');
      const mv = dir === 1 ? verbose[n - 1] : null;
      board.setFen(fens[n], { move: mv ? { from: mv.from, to: mv.to } : null, animate: true });
      if (mv) playForMove(mv, mv.san.includes('+') || mv.san.includes('#'));
      else play('move');
      refreshMarks();
      refreshLists();
      updateStatus();
      if (n === fens.length - 1) showBookArrows();
    }

    // ---------- Zugablauf ----------
    async function userMove(from, to) {
      if (!canMove()) return false;
      const cands = chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
      if (!cands.length) return false;
      let promo;
      if (cands[0].promotion) {
        promo = await board.askPromotion(to, myColor);
        if (!promo) return false;
      }
      const myGid = gid;
      const fenBefore = chess.fen();
      const preP = pre && pre.fen === fenBefore ? pre.promise : null;
      applyMove({ from, to, promotion: promo });
      if (myGid !== gid) return true;
      if (over) { if (coachMode === 'live') coachEval(fenBefore, preP, sansList.length - 1); return true; }
      if (coachMode === 'live') coachEval(fenBefore, preP, sansList.length - 1);
      botTurn();
      return true;
    }

    function applyMove(m) {
      const mv = chess.move(m);
      verbose.push(mv);
      sansList.push(mv.san);
      fens.push(chess.fen());
      annotations.push(null);
      viewPly = fens.length - 1;
      board.deselect();
      board.setArrows([]);
      board.clearMarks('hint');
      board.setFen(chess.fen(), { move: { from: mv.from, to: mv.to } });
      const finished = chess.isGameOver();
      playForMove(mv, chess.isCheck(), finished);
      refreshMarks();
      refreshLists();
      if (finished) endGame();
      else updateStatus();
      return mv;
    }

    async function botTurn() {
      const myGid = gid;
      thinking = true;
      updateStatus();
      board.setInteractive(false);
      let uci;
      const bookOpts = book ? bookNext(book[botColor], sansList) : [];
      if (bookOpts.length) {
        const san = bookOpts[Math.floor(Math.random() * bookOpts.length)];
        const bm = new Chess(chess.fen()).move(san);
        uci = bm.from + bm.to + (bm.promotion || '');
        await sleep(650);
        if (myGid !== gid) return;
      } else {
        try {
          const fenNow = chess.fen();
          uci = await botMove(fenNow, bot, botEng);
          if (myGid !== gid) return;
          if (!uci) throw new Error('kein Zug');
        } catch (e) {
          if (myGid !== gid) return;
          // Notfall-Zug (falls Engine nicht lädt): zufälliger legaler Zug
          const all = chess.moves({ verbose: true });
          const m = all[Math.floor(Math.random() * all.length)];
          uci = m.from + m.to + (m.promotion || '');
          toast('Engine nicht verfügbar – Bot zieht zufällig.');
        }
      }
      thinking = false;
      board.setInteractive(true);
      const mvo = uciToMove(uci);
      applyMove(mvo);
      if (!over) {
        startPre();
        showBookArrows(true);
      }
    }

    /** Übungsmatch: Buchzüge der eigenen Eröffnung als grüne Pfeile (frei wählbar), danach Engine-Tipp. */
    function showBookArrows(announce = false) {
      if (!book || over || !canMove()) return;
      board.setArrows([]);
      hintLine.textContent = '';
      const opts = bookNext(book[myColor], sansList);
      if (opts.length) {
        inBook = true;
        if (!arrowsOn) return;
        const cur = chess.fen();
        board.setArrows(opts.map((san, i) => {
          const m = new Chess(cur).move(san);
          return { from: m.from, to: m.to, color: 'rgba(129,182,74,1)', opacity: i ? 0.5 : 0.9 };
        }));
        hintLine.textContent = `📖 Buchzug${opts.length > 1 ? 'e' : ''}: ${opts.map(sanDe).join(' / ')}`;
      } else {
        if (inBook && announce) {
          toast(`${bot.name} verlässt deine Eröffnung (${sanDe(sansList[sansList.length - 1])}) – ab hier hilft dir die Engine.`, 4200);
        }
        inBook = false;
        if (arrowsOn && pre && pre.fen === chess.fen()) {
          const fen = pre.fen;
          pre.promise.then((r) => {
            if (!arrowsOn || chess.fen() !== fen || !canMove() || !r.bestmove) return;
            board.setArrows([{ from: r.bestmove.slice(0, 2), to: r.bestmove.slice(2, 4), color: 'rgba(91,155,213,1)', opacity: 0.85 }]);
            hintLine.textContent = `💡 Engine-Tipp: ${sanDe(uciLineToSan(fen, [r.bestmove], 1)[0])}`;
          });
        }
      }
    }

    function startPre() {
      if (coachMode === 'off') return;
      const fen = chess.fen();
      const myGid = gid;
      const promise = analyst.analyze(fen, { depth: coachMode === 'live' ? 12 : 10, multipv: 2 });
      pre = { fen, promise };
      if (coachMode === 'live') {
        promise.then((r) => {
          if (myGid !== gid || !r.lines[0]) return;
          if (chess.fen() === fen) evalBar.set(r.lines[0].cp ?? 0, r.lines[0].mate, myColor);
        });
      }
    }

    async function coachEval(fenBefore, preP, idx) {
      const myGid = gid;
      const mv = verbose[idx];
      const uci = mv.from + mv.to + (mv.promotion || '');
      busyCoach = true;
      try {
        const preRes = await (preP || analyst.analyze(fenBefore, { depth: 12, multipv: 2 }));
        if (myGid !== gid) return;
        const afterFen = fens[idx + 1];
        const post = over && chess.isCheckmate() ? null : await analyst.analyze(afterFen, { depth: 12 });
        if (myGid !== gid) return;
        const bestLine = preRes.lines[0];
        const afterLine = post?.lines[0] || null;
        const color = mv.color;
        const winBefore = sideWin(lineCp(bestLine), color);
        let winAfter;
        if (chess.isCheckmate() && fens[idx + 1] === chess.fen()) winAfter = 100;
        else {
          const inPre = preRes.lines.find((l) => l.pv[0] === uci);
          winAfter = sideWin(lineCp(inPre && preRes.lines.length > 1 ? inPre : afterLine), color);
        }
        const isBest = preRes.bestmove === uci;
        let loss = Math.max(0, winBefore - winAfter);
        if (isBest) loss = 0;
        let cls = classifyLoss(loss, isBest);
        const second = preRes.lines[1];
        if (isBest && second && winBefore - sideWin(lineCp(second), color) >= 15 && winBefore < 92) cls = 'great';
        if (['best', 'great', 'excellent'].includes(cls) && looksBrilliant(fenBefore, { uci }, loss, winAfter, winBefore)) cls = 'brilliant';
        else if (isBook(sansList.slice(0, idx + 1)) && loss <= 8 && cls !== 'great') cls = 'book';
        annotations[idx] = cls;
        lastBest = { fenBefore, bestLine, uci, idx };
        if (afterLine) evalBar.set(afterLine.cp ?? 0, afterLine.mate, myColor);
        else evalBar.set(0, mv.color === 'w' ? 1 : -1, myColor);
        const html = coachMessage({ fenBefore, played: { san: mv.san, uci, color }, cls, loss, bestLine, afterLine });
        bubble.innerHTML = html;
        actions.innerHTML = '';
        bubble.append(actions);
        if (['inaccuracy', 'mistake', 'blunder'].includes(cls)) {
          actions.append(
            h('button', { class: 'btn small', type: 'button', onclick: () => showBest() }, '➜ Besseren Zug zeigen'),
          );
        }
        if (viewPly === idx + 1 || viewPly === fens.length - 1) refreshMarks();
        refreshLists();
      } catch (e) {
        console.error(e);
      } finally {
        busyCoach = false;
      }
    }

    function showBest() {
      if (!lastBest?.bestLine?.pv?.[0]) return;
      const u = lastBest.bestLine.pv[0];
      // Pfeil in der Stellung vor dem Zug → dorthin springen
      goto(lastBest.idx);
      board.setArrows([{ from: u.slice(0, 2), to: u.slice(2, 4), color: 'rgba(129,182,74,.9)' }]);
      const san = uciLineToSan(lastBest.fenBefore, [u], 1)[0];
      toast(`Besser: ${sanDe(san)}`);
    }

    async function hint() {
      if (!canMove()) return toast('Gerade kein Tipp möglich.');
      hintBtn.disabled = true;
      bubble.innerHTML = '<span class="spinner"></span> Ich überlege …';
      actions.innerHTML = '';
      bubble.append(actions);
      try {
        const fen = chess.fen();
        const res = pre && pre.fen === fen ? await pre.promise : await analyst.analyze(fen, { depth: 13 });
        const best = res.bestmove;
        if (!best) return;
        const san = uciLineToSan(fen, [best], 1)[0];
        board.setArrows([{ from: best.slice(0, 2), to: best.slice(2, 4), color: 'rgba(91,155,213,.9)' }]);
        board.setMarks('hint', [best.slice(0, 2)]);
        bubble.innerHTML = `💡 Tipp: <b>${sanDe(san)}</b>. ${reasonForMove(fen, best)}`;
        bubble.append(actions);
      } finally {
        hintBtn.disabled = false;
      }
    }

    function takeback() {
      if (over || !sansList.length) return;
      gid++; // laufende Bot-/Coach-Aufgaben verwerfen
      botEng.stop();
      thinking = false;
      const undoOne = () => { chess.undo(); verbose.pop(); sansList.pop(); fens.pop(); annotations.pop(); };
      // so lange zurück, bis der Mensch am Zug ist
      if (chess.turn() !== myColor) undoOne();
      else if (sansList.length) { undoOne(); if (sansList.length && chess.turn() !== myColor) undoOne(); }
      viewPly = fens.length - 1;
      board.setInteractive(true);
      board.setFen(chess.fen(), { animate: true });
      board.setArrows([]);
      board.clearMarks('hint');
      bubble.innerHTML = 'Zug zurückgenommen – versuch es nochmal! ';
      actions.innerHTML = '';
      bubble.append(actions);
      refreshMarks();
      refreshLists();
      updateStatus();
      if (chess.turn() === myColor) { startPre(); showBookArrows(); }
      else botTurn();
    }

    async function offerDraw() {
      if (over) return;
      if (chess.turn() !== myColor || thinking) return toast('Du kannst Remis nur auf deinem Zug anbieten.');
      drawBtn.disabled = true;
      const r = await analyst.analyze(chess.fen(), { depth: 10 });
      const cp = lineCp(r.lines[0]);
      const botScore = myColor === 'w' ? -cp : cp;
      const accept = sansList.length >= 20 && botScore < 40;
      if (accept) endGame('draw-agreed');
      else {
        toast(`${bot.name} lehnt das Remisangebot ab.`);
        drawBtn.disabled = false;
      }
    }

    function resign() {
      if (over) return;
      if (confirm('Wirklich aufgeben?')) endGame('resign');
    }

    function endGame(reason) {
      over = true;
      gid++;
      thinking = false;
      board.setInteractive(false);
      let title;
      let sub = '';
      let result;
      if (reason === 'resign') { title = 'Du hast aufgegeben'; result = myColor === 'w' ? '0-1' : '1-0'; sub = `${bot.name} gewinnt.`; }
      else if (reason === 'draw-agreed') { title = 'Remis'; result = '1/2-1/2'; sub = 'Einigung auf Remis.'; }
      else if (chess.isCheckmate()) {
        const winner = chess.turn() === 'w' ? 'b' : 'w';
        result = winner === 'w' ? '1-0' : '0-1';
        title = winner === myColor ? 'Du hast gewonnen! 🎉' : `${bot.name} hat gewonnen`;
        sub = 'Schachmatt';
      } else {
        result = '1/2-1/2';
        title = 'Remis';
        sub = chess.isStalemate() ? 'Patt' : chess.isThreefoldRepetition() ? 'Dreifache Stellungswiederholung' : chess.isInsufficientMaterial() ? 'Unzureichendes Material' : '50-Züge-Regel';
      }
      const won = (result === '1-0' && myColor === 'w') || (result === '0-1' && myColor === 'b');
      play(won ? 'win' : 'end');
      setStatus(`${title} · ${sub}`);
      // PGN speichern
      const pgnGame = new Chess();
      for (const s of sansList) pgnGame.move(s);
      pgnGame.setHeader('Event', 'Chesstutor – Partie gegen Bot');
      pgnGame.setHeader('Date', new Date().toISOString().slice(0, 10).replace(/-/g, '.'));
      pgnGame.setHeader('White', myColor === 'w' ? 'Du' : bot.name);
      pgnGame.setHeader('Black', myColor === 'b' ? 'Du' : bot.name);
      pgnGame.setHeader('Result', result);
      const pgn = pgnGame.pgn();
      store.set('reviewGame', { pgn, meta: { white: myColor === 'w' ? 'Du' : bot.name, black: myColor === 'b' ? 'Du' : bot.name, result, perspective: myColor } });
      const el = h('div', {},
        h('h2', {}, title), h('p', { class: 'muted' }, sub),
        h('div', { class: 'btns' },
          h('button', { class: 'btn primary', type: 'button', onclick: () => { m.close(); location.hash = '#/review'; } }, '🔍 Partie analysieren lassen'),
          h('button', { class: 'btn', type: 'button', onclick: () => { m.close(); startGame(); } }, '↻ Revanche'),
          h('button', { class: 'btn ghost', type: 'button', onclick: () => { m.close(); cleanupGame?.(); setup(); } }, 'Anderer Gegner')
        )
      );
      const m = modal(el);
      refreshLists();
    }

    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowLeft') goto(viewPly - 1);
      else if (e.key === 'ArrowRight') goto(viewPly + 1);
      else if (e.key === 'ArrowUp') goto(0);
      else if (e.key === 'ArrowDown') goto(fens.length - 1);
    };
    window.addEventListener('keydown', onKey);
    cleanupGame = () => {
      gid++;
      window.removeEventListener('keydown', onKey);
      botEng.stop();
      analyst.stop();
    };

    // ---------- Start ----------
    if (preset) {
      for (const san of preset.sans) {
        const mv = chess.move(san);
        verbose.push(mv); sansList.push(mv.san); fens.push(chess.fen()); annotations.push(null);
      }
      viewPly = fens.length - 1;
      board.setFen(chess.fen(), { animate: false });
    }
    play('start');
    refreshMarks();
    refreshLists();
    updateStatus();
    if (chess.turn() === myColor) { startPre(); showBookArrows(); }
    else botTurn();
  }

  if (preset) startGame();
  else setup();
  return () => cleanupGame?.();
}
