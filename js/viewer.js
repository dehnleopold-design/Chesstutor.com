// Wiederverwendbarer Partie-Betrachter: Brett, Spielerzeilen, Zugliste, Navigation, Autoplay.
import { Chess } from '../vendor/chess.js';
import { Board } from './board.js';
import { CLS } from './coach.js';
import { h } from './util.js';
import { renderMoveList, playerBar, capturedInfo, createEvalBar } from './ui.js';
import { play, playForMove } from './sound.js';

export function createViewer({ sans, startFen, orientation = 'w', white, black, withEval = false, onChange }) {
  const chess = new Chess(startFen);
  const fens = [chess.fen()];
  const verbose = [];
  for (const s of sans) {
    const mv = chess.move(s);
    verbose.push(mv);
    fens.push(chess.fen());
  }
  const self = { fens, verbose, sans: verbose.map((m) => m.san), ply: 0, annotations: [], legalFn: null, onUserMove: null, timer: null };

  const boardWrap = h('div', { class: 'board-size' });
  const evalBar = withEval ? createEvalBar() : null;
  const topBar = playerBar({ name: '', emoji: '' });
  const botBar = playerBar({ name: '', emoji: '' });
  const setBars = () => {
    const top = orientation === 'w' ? black : white;
    const bottom = orientation === 'w' ? white : black;
    topBar.set({ name: top.name + (top.rating ? ` (${top.rating})` : ''), emoji: top.emoji || '♟' });
    botBar.set({ name: bottom.name + (bottom.rating ? ` (${bottom.rating})` : ''), emoji: bottom.emoji || '♟' });
  };
  self.left = h('div', { class: 'board-col' }, topBar.el, h('div', { class: 'board-area' }, evalBar ? evalBar.el : null, boardWrap), botBar.el);
  if (evalBar) { topBar.el.style.marginLeft = '36px'; botBar.el.style.marginLeft = '36px'; }

  self.board = new Board(boardWrap, {
    orientation,
    legalFrom: (sq) => (self.legalFn ? self.legalFn(sq) : []),
    onMove: (f, t) => (self.onUserMove ? self.onUserMove(f, t) : false),
  });
  self.board.setFen(fens[0], { animate: false });
  self.evalBar = evalBar;

  const moveEl = h('div', { class: 'movelist' });
  const b = (label, title, fn) => h('button', { class: 'icon-btn', title, type: 'button', onclick: fn }, label);
  self.btnFirst = b('⏮', 'Anfang', () => self.goto(0));
  self.btnPrev = b('◀', 'Zurück', () => self.goto(self.ply - 1));
  self.btnPlay = b('⏵', 'Automatisch abspielen', () => (self.timer ? self.stop() : self.autoplay()));
  self.btnNext = b('▶', 'Vor', () => self.goto(self.ply + 1));
  self.btnLast = b('⏭', 'Ende', () => self.goto(fens.length - 1));
  const flip = b('⇅', 'Brett drehen', () => { self.board.flip(); });
  // Steuerung in eigener Box, damit sie auf schmalen Bildschirmen direkt unter dem Brett kleben kann (siehe CSS .nav-box)
  self.ctlBox = h('div', { class: 'box nav-box' }, h('div', { class: 'ctl' }, self.btnFirst, self.btnPrev, self.btnPlay, self.btnNext, self.btnLast, flip));
  self.moveBox = h('div', { class: 'box grow' }, h('div', { class: 'side-title' }, h('h3', {}, 'Züge')), moveEl);

  self.refreshMarks = () => {
    const m = self.ply > 0 ? verbose[self.ply - 1] : null;
    self.board.setLastMove(m?.from, m?.to);
    const c = new Chess(fens[self.ply]);
    let ksq = null;
    if (c.isCheck()) for (const row of c.board()) for (const p of row) if (p && p.type === 'k' && p.color === c.turn()) ksq = p.square;
    self.board.setCheck(ksq);
    const cls = self.annotations[self.ply - 1];
    self.board.setBadge(m && cls ? m.to : null, m && cls ? { text: CLS[cls].sym, cls } : null);
  };
  self.refreshList = () => {
    renderMoveList(moveEl, self.sans, { current: self.ply - 1, onSelect: (i) => self.goto(i + 1), annotations: self.annotations, startColor: new Chess(fens[0]).turn() });
    const cap = capturedInfo(verbose.slice(0, self.ply));
    const adv = cap.score;
    const wIsBottom = orientation === 'w';
    (wIsBottom ? botBar : topBar).set({ caps: cap.w, adv: adv > 0 ? '+' + adv : '' });
    (wIsBottom ? topBar : botBar).set({ caps: cap.b, adv: adv < 0 ? '+' + -adv : '' });
    self.btnFirst.disabled = self.btnPrev.disabled = self.ply === 0;
    self.btnNext.disabled = self.btnLast.disabled = self.ply === fens.length - 1;
    self.btnPlay.textContent = self.timer ? '⏸' : '⏵';
  };
  self.goto = (n, { silent = false, animate = true } = {}) => {
    n = Math.max(0, Math.min(fens.length - 1, n));
    const dir = n - self.ply;
    if (dir === 0 && !silent) return;
    self.ply = n;
    self.board.deselect();
    self.board.setArrows([]);
    self.board.clearMarks('hint', 'wrong', 'right');
    const mv = dir === 1 ? verbose[n - 1] : null;
    self.board.setFen(fens[n], { move: mv ? { from: mv.from, to: mv.to } : null, animate });
    if (!silent) {
      if (mv) playForMove(mv, mv.san.includes('+'), mv.san.includes('#'));
      else if (dir !== 0) play('move');
    }
    self.refreshMarks();
    self.refreshList();
    onChange && onChange(n);
  };
  self.autoplay = (ms = 1200) => {
    self.stop();
    if (self.ply >= fens.length - 1) self.goto(0);
    self.timer = setInterval(() => {
      if (self.ply >= fens.length - 1) return self.stop();
      self.goto(self.ply + 1);
    }, self.speed || ms);
    self.refreshList();
  };
  self.stop = () => {
    if (self.timer) clearInterval(self.timer);
    self.timer = null;
    self.refreshList();
  };
  self.setAnnotations = (a) => {
    self.annotations = a;
    self.refreshMarks();
    self.refreshList();
  };
  const onKey = (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') self.goto(self.ply - 1);
    else if (e.key === 'ArrowRight') self.goto(self.ply + 1);
    else if (e.key === 'ArrowUp') self.goto(0);
    else if (e.key === 'ArrowDown') self.goto(fens.length - 1);
  };
  window.addEventListener('keydown', onKey);
  self.destroy = () => {
    self.stop();
    window.removeEventListener('keydown', onKey);
  };
  setBars();
  self.refreshMarks();
  self.refreshList();
  return self;
}
