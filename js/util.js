import { Chess } from '../vendor/chess.js';

export const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const PIECE_DE = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' };
export const FILES = 'abcdefgh';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** SAN (englisch) → deutsche Notation: N→S, B→L, R→T, Q→D. */
export function sanDe(san) {
  if (!san) return san;
  return san.replace(/^[NBRQK]/, (c) => ({ N: 'S', B: 'L', R: 'T', Q: 'D', K: 'K' }[c])).replace(/=([NBRQ])/, (_, c) => '=' + { N: 'S', B: 'L', R: 'T', Q: 'D' }[c]);
}

export const store = {
  get(key, def = null) {
    try {
      const v = localStorage.getItem('ct:' + key);
      return v == null ? def : JSON.parse(v);
    } catch {
      return def;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem('ct:' + key, JSON.stringify(val));
    } catch {}
  },
};

export function fmtEval(line) {
  if (!line) return '0.0';
  if (line.mate != null) return (line.mate > 0 ? '+M' : '-M') + Math.abs(line.mate);
  const v = (line.cp ?? 0) / 100;
  return (v > 0 ? '+' : '') + v.toFixed(1);
}

export function materialDiff(fen) {
  const c = new Chess(fen);
  let w = 0;
  let b = 0;
  for (const row of c.board()) for (const p of row) if (p) (p.color === 'w' ? (w += PIECE_VALUE[p.type]) : (b += PIECE_VALUE[p.type]));
  return w - b;
}

/** Kürzt die Zugliste in Paare für die Anzeige. */
export function pairMoves(sans, startMove = 1, startColor = 'w') {
  const rows = [];
  let n = startMove;
  let i = 0;
  if (startColor === 'b') {
    rows.push({ n, w: null, b: { san: sans[0], idx: 0 } });
    i = 1;
    n++;
  }
  for (; i < sans.length; i += 2) {
    rows.push({ n: n++, w: { san: sans[i], idx: i }, b: sans[i + 1] ? { san: sans[i + 1], idx: i + 1 } : null });
  }
  return rows;
}

export function toast(msg, ms = 2600) {
  let box = $('#toasts');
  if (!box) {
    box = h('div', { id: 'toasts' });
    document.body.append(box);
  }
  const t = h('div', { class: 'toast' }, msg);
  box.append(t);
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 400);
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
