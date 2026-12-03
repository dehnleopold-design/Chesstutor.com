import { h, pairMoves, sanDe } from './util.js';
import { CLS } from './coach.js';

export function legalFrom(chess) {
  return (sq) => {
    const seen = new Set();
    const out = [];
    for (const m of chess.moves({ square: sq, verbose: true })) {
      if (seen.has(m.to)) continue;
      seen.add(m.to);
      out.push({ to: m.to, capture: !!m.captured });
    }
    return out;
  };
}

/** Eval-Leiste (Weiß unten, wenn orientation 'w'). */
export function createEvalBar() {
  const w = h('div', { class: 'w' });
  const top = h('span', { class: 'ev-top' }, '');
  const bot = h('span', { class: 'ev-bot' }, '');
  const el = h('div', { class: 'evalbar' }, w, top, bot);
  return {
    el,
    /** cp aus Weiß-Sicht; mate optional */
    set(cp, mate = null, orientation = 'w') {
      let pct;
      let label;
      if (mate != null) {
        pct = mate > 0 ? 100 : 0;
        label = 'M' + Math.abs(mate);
      } else {
        pct = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp)))) - 1);
        label = (Math.abs(cp) / 100).toFixed(1);
      }
      const whiteBottom = orientation === 'w';
      w.style.height = (whiteBottom ? pct : 100 - pct) + '%';
      w.style.top = whiteBottom ? '' : '0';
      w.style.bottom = whiteBottom ? '0' : '';
      w.style.background = whiteBottom ? '#f2f2f2' : '#f2f2f2';
      const whiteAhead = (mate != null ? mate > 0 : cp >= 0);
      top.textContent = '';
      bot.textContent = '';
      const target = whiteAhead === whiteBottom ? bot : top;
      target.textContent = label;
    },
  };
}

/** Zugliste. annotations[i] = Klassifikation (Halbzug i, 0-basiert). */
export function renderMoveList(el, sans, { current = -1, onSelect, annotations = [], startColor = 'w' } = {}) {
  el.innerHTML = '';
  const rows = pairMoves(sans, 1, startColor);
  for (const r of rows) {
    const cell = (m) => {
      if (!m) return h('div', { class: 'm' });
      const cls = annotations[m.idx];
      const info = cls && CLS[cls];
      return h(
        'div',
        { class: 'm' + (m.idx === current ? ' on' : ''), 'data-i': m.idx, onclick: () => onSelect && onSelect(m.idx) },
        sanDe(m.san),
        info && ['inaccuracy', 'mistake', 'blunder', 'brilliant', 'great'].includes(cls) ? h('span', { class: 'mv-sym', style: `background:${info.color};color:${cls === 'inaccuracy' ? '#333' : '#fff'}` }, info.sym) : null
      );
    };
    el.append(h('div', { class: 'mv-row' }, h('div', { class: 'n' }, r.n + '.'), cell(r.w), cell(r.b)));
  }
  const on = el.querySelector('.m.on');
  if (on) {
    const top = on.offsetTop - el.offsetTop;
    if (top < el.scrollTop || top > el.scrollTop + el.clientHeight - 30) el.scrollTop = top - el.clientHeight / 2;
  } else if (current < 0) el.scrollTop = 0;
  if (current >= sans.length - 1 && current >= 0) el.scrollTop = el.scrollHeight;
}

export function playerBar({ name, rating, emoji = '👤', caps = '', adv = '' }) {
  const capsEl = h('span', { class: 'caps' }, caps);
  const advEl = h('span', { class: 'adv' }, adv);
  const nameEl = h('span', { class: 'nm' }, name, rating ? h('small', {}, `(${rating})`) : null);
  const el = h('div', { class: 'player' }, h('div', { class: 'av' }, emoji), nameEl, capsEl, advEl);
  return {
    el,
    set({ name: n, rating: r, emoji: e, caps: c, adv: a }) {
      if (n != null) nameEl.firstChild.textContent = n;
      if (e != null) el.firstChild.textContent = e;
      if (c != null) capsEl.textContent = c;
      if (a != null) advEl.textContent = a;
    },
  };
}

/** Geschlagene Figuren + Materialvorteil aus chess.js-Zügen. */
export function capturedInfo(history) {
  const val = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const glyph = { w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕' }, b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛' } };
  const cap = { w: [], b: [] }; // von wem geschlagen
  let score = 0;
  for (const m of history) {
    if (m.captured) {
      cap[m.color].push(glyph[m.color === 'w' ? 'b' : 'w'][m.captured]);
      score += (m.color === 'w' ? 1 : -1) * val[m.captured];
    }
    if (m.promotion) score += (m.color === 'w' ? 1 : -1) * (val[m.promotion] - 1);
  }
  const order = '♟♞♝♜♛♙♘♗♖♕';
  const sort = (a) => a.sort((x, y) => order.indexOf(x) - order.indexOf(y)).join('');
  return { w: sort(cap.w), b: sort(cap.b), score };
}

export function modal(contentEl) {
  const back = h('div', { class: 'modal-back' }, h('div', { class: 'modal' }, contentEl));
  back.addEventListener('pointerdown', (e) => {
    if (e.target === back) back.remove();
  });
  document.body.append(back);
  return { close: () => back.remove(), el: back };
}

export function pieceGlyphBoard(fen) {
  // kleines statisches Brett (Unicode) für Karten
  const rows = fen.split(' ')[0].split('/');
  const g = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const wrap = h('div', { style: 'display:grid;grid-template-columns:repeat(8,1fr);aspect-ratio:1;border-radius:3px;overflow:hidden;font-size:11px;line-height:1' });
  rows.forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        for (let i = 0; i < +ch; i++) wrap.append(h('div', { style: `background:${(r + f++) % 2 ? '#739552' : '#ebecd0'}` }));
      } else wrap.append(h('div', { style: `background:${(r + f++) % 2 ? '#739552' : '#ebecd0'};display:flex;align-items:center;justify-content:center;color:#000` }, g[ch]));
    }
  });
  return wrap;
}
