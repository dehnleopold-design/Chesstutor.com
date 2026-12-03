// Schachbrett-Komponente: Animationen, Drag & Drop, Klick-Züge, Pfeile, Markierungen, Umwandlungsauswahl.
import { FILES } from './util.js';

const pieceUrl = (c, t) => new URL(`../assets/pieces/${c}${t.toUpperCase()}.svg`, import.meta.url).href;
const NS = 'http://www.w3.org/2000/svg';

function parsePlacement(fen) {
  const map = new Map();
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += +ch;
      else {
        const c = ch === ch.toUpperCase() ? 'w' : 'b';
        map.set(FILES[f] + (8 - i), { c, t: ch.toLowerCase() });
        f++;
      }
    }
  });
  return map;
}

export class Board {
  /**
   * opts: { orientation, interactive, legalFrom(sq)->[{to,capture}], onMove(from,to)->void|Promise, onSelect }
   */
  constructor(parent, opts = {}) {
    this.opts = opts;
    this.orientation = opts.orientation || 'w';
    this.interactive = opts.interactive !== false;
    this.pieces = new Map(); // sq -> { el, c, t }
    this.classes = new Map(); // name -> Set(sq)
    this.userArrows = [];
    this.arrows = [];
    this.badges = new Map();
    this.selected = null;
    this.legal = [];
    this.drag = null;
    this.locked = false;

    this.el = document.createElement('div');
    this.el.className = 'board';
    this.el.innerHTML = `
      <div class="b-squares"></div>
      <div class="b-hl"></div>
      <div class="b-pieces"></div>
      <div class="b-dots"></div>
      <svg class="b-arrows" viewBox="0 0 8 8"></svg>
      <div class="b-badges"></div>
      <div class="b-promo" hidden></div>`;
    parent.append(this.el);
    this.$sq = this.el.querySelector('.b-squares');
    this.$hl = this.el.querySelector('.b-hl');
    this.$pc = this.el.querySelector('.b-pieces');
    this.$dots = this.el.querySelector('.b-dots');
    this.$arrows = this.el.querySelector('.b-arrows');
    this.$badges = this.el.querySelector('.b-badges');
    this.$promo = this.el.querySelector('.b-promo');
    this._buildSquares();
    this._bind();
  }

  // ---------- Geometrie ----------
  _xy(sq) {
    const f = FILES.indexOf(sq[0]);
    const r = +sq[1] - 1;
    return this.orientation === 'w' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
  }

  _sqAt(x, y) {
    const f = this.orientation === 'w' ? x : 7 - x;
    const r = this.orientation === 'w' ? 7 - y : y;
    return FILES[f] + (r + 1);
  }

  _sqFromEvent(e) {
    const rect = this.el.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * 8);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    return this._sqAt(x, y);
  }

  _buildSquares() {
    this.$sq.innerHTML = '';
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const sq = this._sqAt(x, y);
        const light = (FILES.indexOf(sq[0]) + +sq[1]) % 2 === 1;
        const d = document.createElement('div');
        d.className = 'sq ' + (light ? 'light' : 'dark');
        d.style.left = x * 12.5 + '%';
        d.style.top = y * 12.5 + '%';
        if (x === 0) d.append(this._label('rank', sq[1]));
        if (y === 7) d.append(this._label('file', sq[0]));
        this.$sq.append(d);
      }
    }
  }

  _label(kind, text) {
    const s = document.createElement('span');
    s.className = 'coord ' + kind;
    s.textContent = text;
    return s;
  }

  _place(el, sq, animate = true) {
    const { x, y } = this._xy(sq);
    if (!animate) {
      el.classList.add('no-anim');
      el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
      void el.offsetWidth;
      el.classList.remove('no-anim');
    } else {
      el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
    }
  }

  _newPieceEl(p, sq, animate) {
    const el = document.createElement('div');
    el.className = 'piece';
    el.style.backgroundImage = `url(${pieceUrl(p.c, p.t)})`;
    this._place(el, sq, false);
    if (animate) {
      el.style.opacity = '0';
      requestAnimationFrame(() => (el.style.opacity = '1'));
    }
    this.$pc.append(el);
    return el;
  }

  _removeEl(el, fade = true) {
    if (!fade) return el.remove();
    el.classList.add('captured');
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 220);
  }

  // ---------- Stellung ----------
  /** fen setzen. opts.move = {from,to} für eine saubere Zuganimation, opts.animate=false für sofortigen Aufbau. */
  setFen(fen, { move = null, animate = true } = {}) {
    const target = parsePlacement(fen);
    this.fen = fen;
    if (!animate) {
      this.$pc.innerHTML = '';
      this.pieces.clear();
      for (const [sq, p] of target) this.pieces.set(sq, { ...p, el: this._newPieceEl(p, sq, false) });
      return;
    }
    // 1) expliziter Zug
    if (move) {
      const mover = this.pieces.get(move.from);
      const dest = target.get(move.to);
      if (mover && dest && mover.c === dest.c) {
        const victim = this.pieces.get(move.to);
        if (victim) {
          this._removeEl(victim.el);
          this.pieces.delete(move.to);
        }
        this.pieces.delete(move.from);
        const dropped = this._dropped && this._dropped.from === move.from && this._dropped.to === move.to;
        mover.el.classList.add('moving');
        this._place(mover.el, move.to, !dropped);
        setTimeout(() => mover.el.classList.remove('moving'), 220);
        if (mover.t !== dest.t) {
          mover.t = dest.t;
          mover.el.style.backgroundImage = `url(${pieceUrl(dest.c, dest.t)})`;
        }
        this.pieces.set(move.to, mover);
      }
    }
    this._dropped = null;
    // 2) Rest per Diff (Rochade-Turm, en passant, Navigation …)
    const removed = [];
    const added = [];
    for (const [sq, p] of this.pieces) {
      const n = target.get(sq);
      if (!n || n.c !== p.c || n.t !== p.t) removed.push(sq);
    }
    for (const [sq, n] of target) {
      const p = this.pieces.get(sq);
      if (!p || n.c !== p.c || n.t !== p.t) added.push(sq);
    }
    const free = new Set(removed);
    for (const sq of added) {
      const n = target.get(sq);
      let best = null;
      let bd = 99;
      for (const r of free) {
        const p = this.pieces.get(r);
        if (p.c === n.c && p.t === n.t) {
          const a = this._xy(r);
          const b = this._xy(sq);
          const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
          if (d < bd) {
            bd = d;
            best = r;
          }
        }
      }
      if (best) {
        free.delete(best);
        const p = this.pieces.get(best);
        this.pieces.delete(best);
        this._place(p.el, sq, true);
        this.pieces.set(sq, p);
      } else {
        this.pieces.set(sq, { ...n, el: this._newPieceEl(n, sq, true) });
      }
    }
    for (const r of free) {
      const p = this.pieces.get(r);
      if (p && !(target.get(r) && target.get(r).c === p.c && target.get(r).t === p.t)) {
        this._removeEl(p.el);
        this.pieces.delete(r);
      }
    }
    // Sicherheitsnetz: Position muss exakt stimmen
    for (const [sq, n] of target) {
      const p = this.pieces.get(sq);
      if (!p || p.c !== n.c || p.t !== n.t) {
        this.setFen(fen, { animate: false });
        return;
      }
    }
    for (const sq of [...this.pieces.keys()]) if (!target.has(sq)) {
      this.setFen(fen, { animate: false });
      return;
    }
  }

  setOrientation(o) {
    if (o === this.orientation) return;
    this.orientation = o;
    this._buildSquares();
    for (const [sq, p] of this.pieces) this._place(p.el, sq, false);
    this._renderHl();
    this._renderArrows();
    this._renderBadges();
    this._renderDots();
  }

  flip() {
    this.setOrientation(this.orientation === 'w' ? 'b' : 'w');
  }

  // ---------- Markierungen ----------
  setMarks(name, squares) {
    this.classes.set(name, new Set((squares || []).filter(Boolean)));
    this._renderHl();
  }

  clearMarks(...names) {
    for (const n of names.length ? names : [...this.classes.keys()]) this.classes.delete(n);
    this._renderHl();
  }

  _renderHl() {
    this.$hl.innerHTML = '';
    const order = ['last', 'hint', 'right', 'wrong', 'user', 'sel', 'check'];
    const names = [...this.classes.keys()].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    for (const name of names) {
      for (const sq of this.classes.get(name)) {
        const { x, y } = this._xy(sq);
        const d = document.createElement('div');
        d.className = 'hl hl-' + name;
        d.style.left = x * 12.5 + '%';
        d.style.top = y * 12.5 + '%';
        this.$hl.append(d);
      }
    }
  }

  setLastMove(from, to) {
    this.setMarks('last', from ? [from, to] : []);
  }

  setCheck(sq) {
    this.setMarks('check', sq ? [sq] : []);
  }

  setBadge(sq, badge) {
    this.badges.clear();
    if (sq && badge) this.badges.set(sq, badge);
    this._renderBadges();
  }

  _renderBadges() {
    this.$badges.innerHTML = '';
    for (const [sq, b] of this.badges) {
      const { x, y } = this._xy(sq);
      const d = document.createElement('div');
      d.className = 'badge ' + (b.cls || '');
      d.style.left = x * 12.5 + '%';
      d.style.top = y * 12.5 + '%';
      d.innerHTML = `<span>${b.text}</span>`;
      this.$badges.append(d);
    }
  }

  setArrows(arrows) {
    this.arrows = arrows || [];
    this._renderArrows();
  }

  _renderArrows() {
    const svg = this.$arrows;
    svg.innerHTML = '';
    const all = [...this.arrows, ...this.userArrows];
    for (const a of all) {
      const p1 = this._xy(a.from);
      const p2 = this._xy(a.to);
      const x1 = p1.x + 0.5;
      const y1 = p1.y + 0.5;
      const x2 = p2.x + 0.5;
      const y2 = p2.y + 0.5;
      const color = a.color || 'rgba(255,170,0,.85)';
      const w = a.width || 0.17;
      if (x1 === x2 && y1 === y2) continue;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const ux = dx / len;
      const uy = dy / len;
      const head = 0.42;
      const bx = x2 - ux * head;
      const by = y2 - uy * head;
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('opacity', a.opacity ?? 0.85);
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', x1 + ux * 0.18);
      line.setAttribute('y1', y1 + uy * 0.18);
      line.setAttribute('x2', bx);
      line.setAttribute('y2', by);
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', w);
      line.setAttribute('stroke-linecap', 'round');
      const tri = document.createElementNS(NS, 'polygon');
      const px = -uy;
      const py = ux;
      const hw = 0.27;
      tri.setAttribute('points', `${x2 - ux * 0.04},${y2 - uy * 0.04} ${bx + px * hw},${by + py * hw} ${bx - px * hw},${by - py * hw}`);
      tri.setAttribute('fill', color);
      g.append(line, tri);
      svg.append(g);
    }
  }

  // ---------- Legal-Punkte / Auswahl ----------
  select(sq) {
    this.selected = sq;
    this.legal = sq && this.opts.legalFrom ? this.opts.legalFrom(sq) : [];
    this.setMarks('sel', sq ? [sq] : []);
    this._renderDots();
  }

  deselect() {
    this.select(null);
  }

  _renderDots() {
    this.$dots.innerHTML = '';
    for (const l of this.legal) {
      const { x, y } = this._xy(l.to);
      const d = document.createElement('div');
      d.className = 'dot' + (l.capture ? ' capture' : '');
      d.style.left = x * 12.5 + '%';
      d.style.top = y * 12.5 + '%';
      d.innerHTML = '<i></i>';
      this.$dots.append(d);
    }
  }

  // ---------- Eingabe ----------
  setInteractive(v) {
    this.interactive = v;
    if (!v) this.deselect();
  }

  _bind() {
    const el = this.el;
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => this._down(e));
    el.addEventListener('pointermove', (e) => this._move(e));
    el.addEventListener('pointerup', (e) => this._up(e));
    el.addEventListener('pointercancel', () => this._cancelDrag());
  }

  _down(e) {
    if (!this.$promo.hidden) return;
    const sq = this._sqFromEvent(e);
    if (!sq) return;
    if (e.button === 2) {
      this._rc = sq;
      return;
    }
    if (e.button !== 0) return;
    // linke Maustaste löscht eigene Pfeile
    if (this.userArrows.length || this.classes.get('user')?.size) {
      this.userArrows = [];
      this.clearMarks('user');
      this._renderArrows();
    }
    if (!this.interactive || this.locked) return;
    if (this.selected && this.legal.some((l) => l.to === sq)) {
      this._attempt(this.selected, sq, false);
      return;
    }
    const p = this.pieces.get(sq);
    const targets = p && this.opts.legalFrom ? this.opts.legalFrom(sq) : [];
    if (p && targets.length) {
      const was = this.selected === sq;
      this.select(sq);
      const rect = this.el.getBoundingClientRect();
      this.drag = { sq, el: p.el, sx: e.clientX, sy: e.clientY, rect, started: false, was };
      try { this.el.setPointerCapture(e.pointerId); } catch {}
    } else {
      this.deselect();
    }
  }

  _move(e) {
    const d = this.drag;
    if (!d) return;
    if (!d.started && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5) {
      d.started = true;
      d.el.classList.add('dragging');
    }
    if (d.started) {
      const s = d.rect.width / 8;
      const x = e.clientX - d.rect.left - s / 2;
      const y = e.clientY - d.rect.top - s / 2;
      d.el.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  _up(e) {
    if (e.button === 2 && this._rc) {
      const from = this._rc;
      this._rc = null;
      const to = this._sqFromEvent(e);
      if (!to) return;
      if (to === from) {
        const set = this.classes.get('user') || new Set();
        set.has(from) ? set.delete(from) : set.add(from);
        this.classes.set('user', set);
        this._renderHl();
      } else {
        const i = this.userArrows.findIndex((a) => a.from === from && a.to === to);
        if (i >= 0) this.userArrows.splice(i, 1);
        else this.userArrows.push({ from, to, color: 'rgba(235,97,80,.9)' });
        this._renderArrows();
      }
      return;
    }
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    d.el.classList.remove('dragging');
    if (!d.started) {
      if (d.was) this.deselect(); // erneuter Klick auf gewählte Figur
      return;
    }
    const to = this._sqFromEvent(e);
    if (to && to !== d.sq && this.legal.some((l) => l.to === to)) {
      // Figur direkt auf dem Zielfeld "fallen lassen"
      this._place(d.el, to, false);
      this._dropped = { from: d.sq, to };
      this._attempt(d.sq, to, true);
    } else {
      this._place(d.el, d.sq, true);
      if (to === d.sq) return;
      this.deselect();
    }
  }

  _cancelDrag() {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    d.el.classList.remove('dragging');
    this._place(d.el, d.sq, true);
  }

  async _attempt(from, to, dragged) {
    this.deselect();
    if (this.opts.onMove) {
      const ok = await this.opts.onMove(from, to);
      if (ok === false) {
        // Zug abgelehnt → Figur zurück
        const p = this.pieces.get(from);
        if (p) this._place(p.el, from, true);
        this._dropped = null;
      }
    }
  }

  /** Umwandlungsauswahl wie auf chess.com: Spalte von der Zielreihe nach innen. */
  askPromotion(to, color) {
    return new Promise((resolve) => {
      const { x, y } = this._xy(to);
      const dir = y === 0 ? 1 : -1;
      this.$promo.innerHTML = '';
      this.$promo.hidden = false;
      const done = (val) => {
        this.$promo.hidden = true;
        this.$promo.innerHTML = '';
        resolve(val);
      };
      const back = document.createElement('div');
      back.className = 'promo-back';
      back.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        done(null);
      });
      this.$promo.append(back);
      ['q', 'n', 'r', 'b'].forEach((t, i) => {
        const b = document.createElement('button');
        b.className = 'promo-pick';
        b.style.left = x * 12.5 + '%';
        b.style.top = (y + dir * i) * 12.5 + '%';
        b.style.backgroundImage = `url(${pieceUrl(color, t)})`;
        b.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        b.addEventListener('click', () => done(t));
        this.$promo.append(b);
      });
    });
  }

  destroy() {
    this.el.remove();
  }
}
