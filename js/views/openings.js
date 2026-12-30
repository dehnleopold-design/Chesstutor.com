// Eröffnungstrainer: Katalog, Stil-Quiz, Lernmodus und Übungsmodus.
import { Chess } from '../../vendor/chess.js';
import { Board } from '../board.js';
import { OPENINGS, byId, buildTree, QUIZ, matchScore, STYLE_LABEL, MATCHES } from '../openings.js';
import { legalFrom, pieceGlyphBoard, modal } from '../ui.js';
import { h, store, sanDe, sleep, toast } from '../util.js';
import { play, playForMove } from '../sound.js';

const stars = (n) => '●'.repeat(n) + '○'.repeat(3 - n);
const levelName = ['', 'Einsteiger', 'Fortgeschritten', 'Experte'];
const progress = () => store.get('opProgress', {});
const finalFen = (o) => {
  const c = new Chess();
  for (const s of o.lines[0]) c.move(s);
  return c.fen();
};

export function mount(view, params) {
  let cleanup = null;
  if (params[0]) openDetail(params[0]);
  else showList();
  return () => cleanup?.();

  // ===================== Liste =====================
  function showList(tab = 'all') {
    cleanup?.();
    cleanup = null;
    view.innerHTML = '';
    const prog = progress();
    const answers = store.get('opQuiz', null);
    const tabs = h('div', { class: 'tabs' });
    const TAB = [['all', 'Alle'], ['w', 'Mit Weiß'], ['b', 'Mit Schwarz'], ['trap', 'Fallen'], ['match', '⚔ Übungsmatches'], ['quiz', '🎯 Finde deine Eröffnung']];
    for (const [k, l] of TAB) tabs.append(h('button', { type: 'button', class: tab === k ? 'on' : '', onclick: () => showList(k) }, l));
    view.append(
      h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Eröffnungen'), h('p', {}, 'Lerne Eröffnungen Zug für Zug – der Tutor erklärt die Ideen und korrigiert dich beim Üben.'))),
      tabs
    );
    if (tab === 'quiz') return showQuiz();
    if (tab === 'match') return showMatches();
    const list = OPENINGS.filter((o) => (tab === 'all' ? true : tab === 'trap' ? o.trap : tab === 'w' ? o.side === 'w' && !o.trap : o.side === 'b' && !o.trap));
    const rec = answers && tab !== 'trap' ? list.map((o) => ({ o, m: matchScore(o, answers) })).sort((a, b) => b.m - a.m) : list.map((o) => ({ o, m: null }));
    const grid = h('div', { class: 'op-list' });
    for (const { o, m } of rec) {
      const done = prog[o.id]?.done || 0;
      const mini = h('div', { style: 'width:96px;flex:none' }, pieceGlyphBoard(finalFen(o)));
      grid.append(
        h('a', { class: 'op-card', href: '#/openings/' + o.id },
          h('div', { style: 'display:flex;gap:12px' },
            mini,
            h('div', { style: 'min-width:0;flex:1' },
              h('div', { class: 'top' }, h('span', { class: 'nm' }, o.name), h('span', { class: 'tag ' + (o.side === 'w' ? '' : 'blue') }, o.side === 'w' ? '⚪ Weiß' : '⚫ Schwarz')),
              h('div', { class: 'mv' }, o.eco + ' · ' + o.lines[0].slice(0, 6).map(sanDe).join(' ') + ' …'),
              h('div', { class: 'row', style: 'gap:8px;margin-top:6px;flex-wrap:wrap' },
                h('span', { class: 'stars', title: levelName[o.level] }, stars(o.level)),
                o.trap ? h('span', { class: 'tag orange' }, 'Falle') : null,
                done ? h('span', { class: 'tag green' }, `✓ ${done}× geübt`) : null,
                m != null ? h('span', { class: 'tag green' }, m + '% Match') : null
              )
            )
          ),
          h('p', {}, o.desc)
        )
      );
    }
    view.append(grid);
  }

  // ===================== Quiz =====================
  // ===================== Übungsmatches =====================
  function showMatches() {
    view.append(h('p', { class: 'muted', style: 'margin:0 0 14px;max-width:720px' }, 'Hier treffen zwei Eröffnungen aufeinander: Du spielst eine Seite, der Bot folgt seiner Eröffnung, solange es passt. Mit Tipps siehst du deine Buchzüge als grüne Pfeile – du darfst aber immer frei ziehen.'));
    const grid = h('div', { class: 'op-list' });
    for (const m of MATCHES) {
      const w = byId(m.w), b = byId(m.b);
      grid.append(h('button', { class: 'op-card', type: 'button', style: 'text-align:left;cursor:pointer;font:inherit;color:inherit', onclick: () => matchSetup(m) },
        h('div', { class: 'top' }, h('span', { class: 'nm' }, '⚔ ' + m.title)),
        h('div', { class: 'row', style: 'gap:8px;margin:6px 0;flex-wrap:wrap' }, h('span', { class: 'tag' }, '⚪ ' + w.name), h('span', { class: 'tag blue' }, '⚫ ' + b.name)),
        h('p', {}, m.desc)));
    }
    view.append(grid);
  }
  function matchSetup(m) {
    const cfg = Object.assign({ side: 'r', bot: 'lena', coach: 'hints' }, store.get('matchCfg', {}));
    const box = h('div', { style: 'min-width:min(420px,86vw)' });
    const draw = () => {
      box.innerHTML = '';
      const seg = (key, opts) => {
        const el = h('div', { class: 'seg', style: 'margin:6px 0 14px' });
        for (const [v, l] of opts) el.append(h('button', { type: 'button', class: cfg[key] === v ? 'on' : '', onclick: () => { cfg[key] = v; draw(); } }, l));
        return el;
      };
      box.append(
        h('h2', { style: 'margin:0 0 4px' }, m.title),
        h('p', { class: 'muted small', style: 'margin:0 0 12px' }, `⚪ ${byId(m.w).name} gegen ⚫ ${byId(m.b).name}`),
        h('b', {}, 'Du spielst'), seg('side', [['w', '⚪ ' + byId(m.w).name], ['b', '⚫ ' + byId(m.b).name], ['r', '🎲 Zufall']]),
        h('b', {}, 'Gegner'), seg('bot', [['lena', 'Leicht (Lena)'], ['sara', 'Mittel (Sara)'], ['mira', 'Stark (Mira)']]),
        h('b', {}, 'Tipps'), seg('coach', [['hints', 'An (Pfeile)'], ['off', 'Aus']]),
        h('button', { class: 'btn', type: 'button', onclick: go }, '▶ Match starten'));
    };
    function go() {
      store.set('matchCfg', cfg);
      const color = cfg.side === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : cfg.side;
      sessionStorage.setItem('ct:playStart', JSON.stringify({ sans: [], color, name: m.title, bot: cfg.bot, coach: cfg.coach, match: { id: m.id, title: m.title, w: m.w, b: m.b } }));
      md.close();
      location.hash = '#/play';
    }
    const md = modal(box);
    draw();
  }

  function showQuiz() {
    const ans = Object.assign({}, store.get('opQuiz', {}));
    const wrap = h('div', { class: 'card' });
    const out = h('div', { style: 'margin-top:18px' });
    wrap.append(h('p', { class: 'muted', style: 'margin-top:0' }, 'Fünf kurze Fragen – dann empfiehlt dir der Tutor die Eröffnungen, die zu deinem Spielstil passen.'));
    for (const q of QUIZ) {
      const opts = h('div', { class: 'quiz-opts' });
      const draw = () => {
        opts.innerHTML = '';
        for (const o of q.opts) opts.append(h('button', { type: 'button', class: ans[q.key] === o.v ? 'on' : '', onclick: () => { ans[q.key] = o.v; store.set('opQuiz', ans); draw(); results(); } }, o.t));
      };
      draw();
      wrap.append(h('div', { class: 'quiz-q' }, h('h3', {}, q.q), opts));
    }
    wrap.append(out);
    view.append(wrap);
    function results() {
      out.innerHTML = '';
      if (QUIZ.some((q) => ans[q.key] == null)) return;
      const rank = (arr) => arr.map((o) => ({ o, m: matchScore(o, ans) })).sort((a, b) => b.m - a.m).slice(0, 3);
      const real = OPENINGS.filter((o) => !o.trap);
      const groups = [
        ['Mit Weiß', rank(real.filter((o) => o.side === 'w'))],
        ['Schwarz gegen 1.e4', rank(real.filter((o) => o.side === 'b' && o.vs === 'e4'))],
        ['Schwarz gegen 1.d4', rank(real.filter((o) => o.side === 'b' && o.vs === 'd4'))],
      ];
      out.append(h('h2', { style: 'margin-bottom:12px' }, 'Deine Empfehlungen'));
      const g = h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fit,minmax(260px,1fr))' });
      for (const [title, rows] of groups) {
        g.append(h('div', { class: 'card', style: 'background:#302e2b' },
          h('h3', { style: 'margin-bottom:10px' }, title),
          ...rows.map(({ o, m }, i) => h('a', { href: '#/openings/' + o.id, style: 'display:block;margin-bottom:12px' },
            h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', {}, `${i + 1}. ${o.name}`), h('span', { class: 'muted' }, m + '%')),
            h('div', { class: 'match-bar', style: 'margin-top:5px' }, h('i', { style: `width:${m}%` }))
          ))
        ));
      }
      out.append(g, h('p', { class: 'muted small' }, 'Die Empfehlung vergleicht deine Antworten mit dem Stil jeder Eröffnung (Taktik, Sicherheit, Theorie-Aufwand, Strategie). Das ist eine Heuristik, kein Urteil – probiere ruhig mehrere aus. Mit deinen chess.com-Daten (Tab „Meine Partien“) kann der Tutor zusätzlich zeigen, wo du tatsächlich gut abschneidest.'));
    }
    results();
  }

  // ===================== Detail =====================
  function openDetail(id) {
    const o = byId(id);
    view.innerHTML = '';
    if (!o) {
      view.append(h('div', { class: 'err' }, 'Eröffnung nicht gefunden.'), h('a', { class: 'btn', style: 'margin-top:12px', href: '#/openings' }, '← Zur Übersicht'));
      return;
    }
    let mode = 'study'; // study | practice
    let lineIdx = 0;
    let ply = 0; // Study: angezeigter Halbzug
    let autoplay = null;
    let arrowsOn = store.get('opArrows', true);
    const GREEN = 'rgba(129,182,74,1)';
    const arrowBtn = () => h('button', { class: 'btn small ghost', type: 'button', onclick: () => { arrowsOn = !arrowsOn; store.set('opArrows', arrowsOn); mode === 'study' ? studyShow(ply, false) : (showArrows(), practiceCtl()); } }, arrowsOn ? '➜ Pfeile: an' : '➜ Pfeile: aus');

    const boardWrap = h('div', { class: 'board-size' });
    const infoEl = h('div', { class: 'box' });
    const bubble = h('div', { class: 'bubble' }, '');
    const coach = h('div', { class: 'box coach-box' }, h('div', { class: 'coach' }, h('div', { class: 'face' }, '🎓'), bubble));
    const ctlEl = h('div', { class: 'box nav-box' });
    const lineList = h('div', { class: 'box' });
    const side = h('div', { class: 'side', style: 'height:auto;max-height:none' }, h('div', { class: 'box' }, h('a', { href: '#/openings', class: 'muted small' }, '← Alle Eröffnungen'), h('h2', { style: 'margin:6px 0 2px' }, o.name), h('div', { class: 'muted small' }, `${o.eco} · ${o.en} · ${levelName[o.level]}`)), infoEl, coach, ctlEl, lineList);
    view.append(h('div', { class: 'game-layout' }, h('div', { class: 'board-col' }, h('div', { class: 'board-area' }, boardWrap)), side));

    const chess = new Chess();
    const board = new Board(boardWrap, { orientation: o.side, legalFrom: (sq) => (mode === 'practice' && p.active ? legalFrom(chess)(sq) : []), onMove: (f, t) => practiceMove(f, t) });
    board.setFen(chess.fen(), { animate: false });

    infoEl.append(h('p', { style: 'margin:0 0 8px;line-height:1.5' }, o.desc), h('b', {}, 'Die wichtigsten Ideen'), h('ul', { class: 'ideas' }, ...o.ideas.map((t) => h('li', {}, t))));

    const modeSeg = h('div', { class: 'seg' });
    function drawMode() {
      modeSeg.innerHTML = '';
      for (const [k, l] of [['study', '📖 Lernen'], ['practice', '🎯 Üben']]) modeSeg.append(h('button', { type: 'button', class: mode === k ? 'on' : '', onclick: () => setMode(k) }, l));
    }

    function drawLines() {
      lineList.innerHTML = '';
      lineList.append(h('h3', { style: 'margin-bottom:8px' }, 'Varianten'));
      o.lines.forEach((ln, i) => lineList.append(h('button', { type: 'button', class: 'btn small ' + (i === lineIdx ? '' : 'ghost'), style: 'margin:0 6px 6px 0', onclick: () => { lineIdx = i; setMode('study'); } }, i === 0 ? 'Hauptlinie' : 'Variante ' + (i + 1))));
      const san = (o.lines[lineIdx] || []).map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}. ` : '') + sanDe(m)).join(' ');
      lineList.append(h('div', { class: 'mv small', style: 'font-family:ui-monospace,Menlo,monospace;color:#c3c2c0;line-height:1.7' }, san));
    }

    // ---------- Lernmodus ----------
    function studyShow(n, animate = true) {
      const ln = o.lines[lineIdx];
      n = Math.max(0, Math.min(ln.length, n));
      const dir = n - ply;
      const c = new Chess();
      let mv = null;
      for (let i = 0; i < n; i++) mv = c.move(ln[i]);
      ply = n;
      board.setFen(c.fen(), { move: dir === 1 && mv ? { from: mv.from, to: mv.to } : null, animate });
      board.setLastMove(n ? mv.from : null, n ? mv.to : null);
      if (dir === 1 && mv) playForMove(mv, c.isCheck(), c.isCheckmate());
      board.setArrows([]);
      if (arrowsOn && n < ln.length) {
        const nx = new Chess(c.fen()).move(ln[n]);
        board.setArrows([{ from: nx.from, to: nx.to, color: GREEN, opacity: 0.85 }]);
      }
      const note = lineIdx === 0 ? o.noteAt[n] : null;
      const moveNo = Math.ceil(n / 2);
      const label = n ? `${moveNo}${n % 2 ? '.' : '…'} ${sanDe(ln[n - 1])}` : 'Grundstellung';
      bubble.innerHTML = n === 0
        ? `Los geht’s! Ich zeige dir diese Eröffnung Zug für Zug. Mit <b>▶</b> geht’s weiter.`
        : `<b>${label}</b><br>${note || (n === ln.length ? 'Ende der Hauptlinie – ab hier gibt es einen klaren Plan (siehe „Die wichtigsten Ideen“).' : 'Ein Standardzug in dieser Struktur.')}`;
      studyCtl();
    }
    function studyCtl() {
      const ln = o.lines[lineIdx];
      const b = (l, f, dis) => h('button', { class: 'icon-btn', type: 'button', onclick: f, disabled: dis }, l);
      ctlEl.innerHTML = '';
      ctlEl.append(
        h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:10px' }, modeSeg, h('button', { class: 'icon-btn', title: 'Brett drehen', type: 'button', onclick: () => board.flip() }, '⇅')),
        h('div', { class: 'ctl' }, b('⏮', () => studyShow(0), ply === 0), b('◀', () => studyShow(ply - 1), ply === 0), b(autoplay ? '⏸' : '⏵', toggleAuto, ply >= ln.length && !autoplay), b('▶', () => studyShow(ply + 1), ply >= ln.length), b('⏭', () => studyShow(ln.length), ply >= ln.length)),
        h('div', { class: 'row', style: 'margin-top:12px;justify-content:center;flex-wrap:wrap' },
          h('button', { class: 'btn small', type: 'button', onclick: () => setMode('practice') }, '🎯 Jetzt üben'),
          arrowBtn(),
          h('button', { class: 'btn small', type: 'button', onclick: () => playOn(ln.slice(0, ply)) }, '♟ Ab hier gegen Bot spielen'))
      );
    }
    function toggleAuto() {
      if (autoplay) { clearInterval(autoplay); autoplay = null; return studyCtl(); }
      const ln = o.lines[lineIdx];
      if (ply >= ln.length) studyShow(0, false);
      autoplay = setInterval(() => {
        if (ply >= ln.length) { clearInterval(autoplay); autoplay = null; return studyCtl(); }
        studyShow(ply + 1);
      }, 1400);
      studyCtl();
    }

    // ---------- Übungsmodus ----------
    const p = { active: false, node: null, depth: 0, wrong: 0, mistakes: 0, tree: buildTree(o.lines), done: false, token: 0, off: false };
    async function startPractice() {
      p.token++;
      const my = p.token;
      chess.reset();
      board.setFen(chess.fen(), { animate: false });
      board.setLastMove(null);
      board.setArrows([]); board.clearMarks('wrong', 'hint', 'right');
      p.node = p.tree; p.depth = 0; p.wrong = 0; p.mistakes = 0; p.done = false; p.active = false; p.off = false;
      bubble.innerHTML = `Du spielst <b>${o.side === 'w' ? 'Weiß' : 'Schwarz'}</b>. Ein grüner Pfeil zeigt dir den Buchzug – du darfst aber frei ziehen, ich sage dir dann, was die Eröffnung vorsieht.`;
      practiceCtl();
      await sleep(500);
      if (my !== p.token) return;
      advance();
    }
    async function advance() {
      const my = p.token;
      // Gegner zieht, solange er dran ist und der Baum weitergeht
      while (my === p.token && Object.keys(p.node.children).length && chess.turn() !== o.side) {
        const keys = Object.keys(p.node.children);
        const weights = keys.map((k) => (p.node.children[k].line === 0 ? 3 : 1));
        let r = Math.random() * weights.reduce((a, b) => a + b, 0);
        let san = keys[0];
        for (let i = 0; i < keys.length; i++) { r -= weights[i]; if (r <= 0) { san = keys[i]; break; } }
        await sleep(450);
        if (my !== p.token) return;
        const mv = chess.move(san);
        p.node = p.node.children[san]; p.depth++;
        board.setFen(chess.fen(), { move: { from: mv.from, to: mv.to } });
        board.setLastMove(mv.from, mv.to);
        playForMove(mv, chess.isCheck(), chess.isCheckmate());
      }
      if (my !== p.token) return;
      if (!Object.keys(p.node.children).length) return finish();
      p.active = true;
      showArrows();
      practiceCtl();
    }
    function showArrows() {
      board.setArrows([]);
      if (!arrowsOn || !p.active) return;
      const cur = chess.fen();
      board.setArrows(Object.keys(p.node.children).map((san) => {
        const m = new Chess(cur).move(san);
        return { from: m.from, to: m.to, color: GREEN, opacity: p.node.children[san].line === 0 ? 0.9 : 0.5 };
      }));
    }
    function undoOff() {
      if (!p.off) return;
      chess.undo();
      p.off = false; p.active = true; p.wrong = 0;
      board.setFen(chess.fen(), { animate: true });
      board.setLastMove(null);
      board.clearMarks('wrong');
      bubble.innerHTML = 'Zurückgenommen – versuch es mit dem Buchzug (grüner Pfeil) oder probier etwas anderes.';
      showArrows();
      practiceCtl();
    }
    async function practiceMove(from, to) {
      if (mode !== 'practice' || !p.active) return false;
      const cands = chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
      if (!cands.length) return false;
      let promo;
      if (cands[0].promotion) { promo = await board.askPromotion(to, o.side); if (!promo) return false; }
      const san = cands.find((m) => !promo || m.promotion === promo).san;
      const child = p.node.children[san];
      if (!child) {
        // Freie Wahl: Zug wird gespielt, aber als Abweichung vom Buch markiert
        p.mistakes++; p.off = true; p.active = false;
        const fenPrev = chess.fen();
        const mvOff = chess.move(san);
        play('wrong');
        board.setFen(chess.fen(), { move: { from: mvOff.from, to: mvOff.to } });
        board.setLastMove(mvOff.from, mvOff.to);
        board.clearMarks('hint');
        const bookSans = Object.keys(p.node.children).map(sanDe);
        bubble.innerHTML = `<b class="q q-mistake">${sanDe(san)} ist kein Buchzug.</b><br>Die Eröffnung sieht hier <b>${bookSans.join(' oder ')}</b> vor. Dein Zug ist nicht unbedingt schlecht – aber du verlässt die Theorie. Nimm zurück oder spiel ab hier gegen den Bot weiter.`;
        board.setArrows(Object.keys(p.node.children).map((b2, i) => { const m2 = new Chess(fenPrev).move(b2); return { from: m2.from, to: m2.to, color: GREEN, opacity: i ? 0.5 : 0.85 }; }));
        practiceCtl();
        return true;
      }
      const mv = chess.move(san);
      board.setArrows([]); board.clearMarks('wrong', 'hint');
      p.node = child; p.depth++; p.wrong = 0; p.active = false;
      board.setFen(chess.fen(), { move: { from: mv.from, to: mv.to } });
      board.setLastMove(mv.from, mv.to);
      playForMove(mv, chess.isCheck(), chess.isCheckmate());
      const note = child.line === 0 ? o.noteAt[p.depth] : null;
      bubble.innerHTML = `<b class="q q-best">${sanDe(san)} ✓</b><br>${note || 'Richtig!'}`;
      advance();
      return true;
    }
    function finish() {
      p.active = false; p.done = true;
      const pr = progress();
      pr[o.id] = { done: (pr[o.id]?.done || 0) + 1, last: Date.now(), mistakes: p.mistakes };
      store.set('opProgress', pr);
      play('win');
      bubble.innerHTML = `<b class="q q-best">Linie geschafft! 🎉</b><br>${p.mistakes === 0 ? 'Fehlerfrei – stark!' : `${p.mistakes} Fehlversuch${p.mistakes > 1 ? 'e' : ''}. Beim nächsten Mal sitzt es.`} Mach weiter, indem du gegen den Bot spielst – so lernst du, die Stellung zu verstehen.`;
      practiceCtl();
    }
    function practiceCtl() {
      ctlEl.innerHTML = '';
      ctlEl.append(
        h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:10px' }, modeSeg, h('button', { class: 'icon-btn', type: 'button', onclick: () => board.flip() }, '⇅')),
        h('div', { class: 'row', style: 'justify-content:center;flex-wrap:wrap' },
          h('button', { class: 'btn small', type: 'button', onclick: () => startPractice() }, '↻ Von vorn'),
          p.off ? h('button', { class: 'btn small', type: 'button', onclick: () => undoOff() }, '↶ Zurücknehmen') : null,
          h('button', { class: 'btn small', type: 'button', disabled: !p.active, onclick: () => hintPractice() }, '💡 Tipp'),
          arrowBtn(),
          h('button', { class: 'btn small', type: 'button', onclick: () => playOn(chess.history()) }, '♟ Ab hier gegen Bot spielen'))
      );
    }
    function hintPractice() {
      if (!p.active) return;
      const first = Object.keys(p.node.children)[0];
      const t = new Chess(chess.fen()).move(first);
      board.setMarks('hint', [t.from]);
      bubble.innerHTML = `💡 Bewege die Figur auf <b>${t.from}</b>.`;
    }

    function playOn(sans) {
      sessionStorage.setItem('ct:playStart', JSON.stringify({ sans, color: o.side, name: o.name }));
      location.hash = '#/play';
    }

    function setMode(m) {
      mode = m;
      p.token++;
      p.active = false;
      if (autoplay) { clearInterval(autoplay); autoplay = null; }
      drawMode();
      drawLines();
      board.setArrows([]); board.clearMarks('wrong', 'hint');
      if (m === 'study') { ply = 0; chess.reset(); studyShow(0, false); }
      else startPractice();
    }

    drawMode();
    setMode('study');
    cleanup = () => {
      p.token++;
      if (autoplay) clearInterval(autoplay);
    };
  }
}
