// Deine chess.com-Partien: Match History, Statistik, Eröffnungs-Auswertung, Analyse-Einstieg.
import { loadPlayer, loadMonth, normalizeGame, friendlyError, resultText, FAMILY_TO_TRAINER } from '../chesscom.js';
import { byId } from '../openings.js';
import { h, store, toast, esc } from '../util.js';

const TC = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Schnellschach', daily: 'Täglich' };
const MONTH_DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const fmtDate = (t) => { const d = new Date(t); return `${d.getDate()}. ${MONTH_DE[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`; };

export function mount(view) {
  let alive = true;
  const state = { user: store.get('ccUser', ''), data: null, games: [], monthsLoaded: 0, filter: { tc: 'all', color: 'all', res: 'all' } };

  const input = h('input', { class: 'input', placeholder: 'chess.com-Benutzername', value: state.user, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', style: 'max-width:320px', onkeydown: (e) => e.key === 'Enter' && load() });
  const out = h('div', { style: 'margin-top:18px' });
  view.append(
    h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Meine Partien'), h('p', {}, 'Gib deinen chess.com-Namen ein – der Tutor holt deine Match History, wertet deine Eröffnungen aus und analysiert jede Partie.'))),
    h('div', { class: 'row wrap' }, input, h('button', { class: 'btn primary', type: 'button', onclick: () => load() }, 'Laden'), state.user ? h('button', { class: 'btn ghost', type: 'button', onclick: () => { store.set('ccUser', ''); input.value = ''; out.innerHTML = ''; } }, 'Vergessen') : null),
    h('p', { class: 'muted small' }, 'Es werden nur öffentliche Daten von chess.com abgerufen (kein Passwort nötig). Der Name wird nur lokal in deinem Browser gespeichert.'),
    out
  );
  if (state.user) load();
  return () => { alive = false; };

  async function load() {
    const u = input.value.trim();
    if (!u) return toast('Bitte einen Benutzernamen eingeben.');
    out.innerHTML = '<div class="card"><span class="spinner"></span> Lade Profil …</div>';
    try {
      const data = await loadPlayer(u);
      if (!alive) return;
      state.user = u;
      store.set('ccUser', u);
      state.data = data;
      state.games = [];
      state.monthsLoaded = 0;
      await loadMore(3);
      if (!alive) return;
      draw();
    } catch (e) {
      if (!alive) return;
      out.innerHTML = '';
      out.append(h('div', { class: 'err' }, friendlyError(e)));
    }
  }

  async function loadMore(n) {
    const arch = state.data.archives;
    const end = arch.length - state.monthsLoaded;
    const start = Math.max(0, end - n);
    const urls = arch.slice(start, end).reverse(); // neueste zuerst
    for (const url of urls) {
      const month = await loadMonth(url);
      if (!alive) return;
      for (const g of month) {
        if (g.rules && g.rules !== 'chess') continue;
        if (!g.pgn) continue;
        state.games.push(normalizeGame(g, state.user));
      }
      state.monthsLoaded++;
    }
    state.games.sort((a, b) => b.time - a.time);
  }

  function draw() {
    const { profile, stats } = state.data;
    out.innerHTML = '';
    // Kopf
    const ratings = ['chess_rapid', 'chess_blitz', 'chess_bullet', 'chess_daily'].filter((k) => stats[k]?.last);
    out.append(h('div', { class: 'card' },
      h('div', { class: 'row wrap' },
        profile.avatar ? h('img', { src: profile.avatar, width: 64, height: 64, alt: '', style: 'border-radius:6px' }) : h('div', { class: 'av', style: 'width:64px;height:64px;font-size:34px;background:#3d3a37;border-radius:6px;display:flex;align-items:center;justify-content:center' }, '👤'),
        h('div', {}, h('h2', {}, profile.username), h('div', { class: 'muted small' }, [profile.name, profile.country ? profile.country.split('/').pop() : null].filter(Boolean).join(' · '))),
        h('div', { class: 'stat-cards', style: 'margin-left:auto;flex:1;min-width:280px' }, ...ratings.map((k) => h('div', { class: 'stat-card' }, h('div', { class: 'v' }, stats[k].last.rating), h('div', { class: 'l' }, TC[k.replace('chess_', '')] || k)))))
    ));
    drawOpenings();
    drawGames();
  }

  function drawOpenings() {
    const by = new Map();
    for (const g of state.games) {
      const fam = g.opening.family;
      if (!fam) continue;
      const key = fam + '|' + g.color;
      const e = by.get(key) || { fam, color: g.color, n: 0, w: 0, d: 0, l: 0 };
      e.n++; e[g.result]++;
      by.set(key, e);
    }
    const rows = [...by.values()].sort((a, b) => b.n - a.n);
    if (!rows.length) return;
    const score = (e) => (e.w + e.d / 2) / e.n;
    const eligible = rows.filter((e) => e.n >= 3);
    const best = [...eligible].sort((a, b) => score(b) - score(a))[0];
    const worst = [...eligible].sort((a, b) => score(a) - score(b))[0];
    const card = h('div', { class: 'card', style: 'margin-top:14px' }, h('h2', { style: 'margin-bottom:4px' }, 'Deine Eröffnungen'), h('p', { class: 'muted small', style: 'margin-top:0' }, `Auswertung deiner letzten ${state.games.length} Partien (${state.monthsLoaded} Monate).`));
    if (best && worst && best !== worst && score(worst) < 0.5) {
      const tips = FAMILY_TO_TRAINER.filter(([re]) => re.test(worst.fam)).flatMap(([, ids]) => ids).map(byId).filter(Boolean);
      card.append(h('div', { class: 'info', style: 'margin-bottom:14px' },
        h('b', {}, '🎓 Tutor-Empfehlung: '),
        `Mit ${esc(best.fam)} (${best.color === 'w' ? 'Weiß' : 'Schwarz'}) holst du ${Math.round(score(best) * 100)}% der Punkte – das ist dein Stärkster. Dein schwächster Bereich ist ${worst.fam} mit ${worst.color === 'w' ? 'Weiß' : 'Schwarz'} (${Math.round(score(worst) * 100)}% aus ${worst.n} Partien). `,
        tips.length ? h('span', {}, 'Übe dazu: ', ...tips.map((o, i) => [i ? ', ' : '', h('a', { href: '#/openings/' + o.id, style: 'text-decoration:underline' }, o.name)]).flat(), '.') : 'Analysiere deine Verluste in dieser Eröffnung – oft wiederholt sich derselbe Fehler.'
      ));
    }
    const t = h('table', { class: 'table' }, h('thead', {}, h('tr', {}, ...['Eröffnung', 'Farbe', 'Partien', 'Ergebnis', 'Punkte'].map((x) => h('th', {}, x)))));
    const tb = h('tbody');
    for (const e of rows.slice(0, 10)) {
      tb.append(h('tr', {}, h('td', {}, e.fam), h('td', {}, e.color === 'w' ? '⚪' : '⚫'), h('td', {}, e.n),
        h('td', {}, h('div', { class: 'wdl' }, h('i', { style: `flex:${e.w}` }), h('i', { style: `flex:${e.d}` }), h('i', { style: `flex:${e.l}` }))),
        h('td', {}, Math.round(score(e) * 100) + '%')));
    }
    t.append(tb);
    card.append(t);
    out.append(card);
  }

  function drawGames() {
    const card = h('div', { class: 'card', style: 'margin-top:14px' });
    const f = state.filter;
    const sel = (key, opts) => h('select', { class: 'input', style: 'width:auto;padding:7px 10px', onchange: (e) => { f[key] = e.target.value; refresh(); } }, ...opts.map(([v, l]) => h('option', { value: v, selected: f[key] === v }, l)));
    const tcs = ['all', ...new Set(state.games.map((g) => g.timeClass))];
    card.append(h('div', { class: 'page-head', style: 'margin-bottom:10px' }, h('h2', {}, 'Match History'),
      h('div', { class: 'row wrap' }, sel('tc', tcs.map((t) => [t, t === 'all' ? 'Alle Modi' : TC[t] || t])), sel('color', [['all', 'Beide Farben'], ['w', '⚪ Weiß'], ['b', '⚫ Schwarz']]), sel('res', [['all', 'Alle Ergebnisse'], ['w', 'Siege'], ['d', 'Remis'], ['l', 'Niederlagen']]))));
    const holder = h('div', { style: 'overflow-x:auto' });
    card.append(holder);
    const more = h('div', { style: 'text-align:center;margin-top:12px' }, h('button', { class: 'btn small', type: 'button', disabled: state.monthsLoaded >= state.data.archives.length, onclick: async (e) => {
      e.target.disabled = true; e.target.textContent = 'Lade …';
      try { await loadMore(2); } catch (err) { toast(friendlyError(err)); }
      if (alive) { out.innerHTML = ''; draw(); }
    } }, 'Ältere Partien laden'));
    card.append(more);
    out.append(card);
    function refresh() {
      const list = state.games.filter((g) => (f.tc === 'all' || g.timeClass === f.tc) && (f.color === 'all' || g.color === f.color) && (f.res === 'all' || g.result === f.res));
      holder.innerHTML = '';
      if (!list.length) return holder.append(h('p', { class: 'muted' }, 'Keine Partien für diese Filter.'));
      const w = list.filter((g) => g.result === 'w').length, d = list.filter((g) => g.result === 'd').length;
      holder.append(h('p', { class: 'muted small' }, `${list.length} Partien · ${w} Siege · ${d} Remis · ${list.length - w - d} Niederlagen`));
      const t = h('table', { class: 'table' }, h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Farbe'), h('th', {}, 'Gegner'), h('th', { class: 'hide-m' }, 'Eröffnung'), h('th', { class: 'hide-m' }, 'Modus'), h('th', { class: 'hide-m' }, 'Datum'), h('th', {}, ''))));
      const tb = h('tbody');
      for (const g of list.slice(0, 60)) {
        tb.append(h('tr', { class: 'click', onclick: () => analyse(g) },
          h('td', {}, h('span', { class: 'res ' + g.result, title: resultText(g.resultCode) }, g.result === 'w' ? '+' : g.result === 'l' ? '−' : '=')),
          h('td', {}, g.color === 'w' ? '⚪' : '⚫'),
          h('td', {}, g.opp, h('span', { class: 'muted' }, ` (${g.oppRating})`), g.accuracy ? h('div', { class: 'small muted' }, `Genauigkeit ${g.accuracy.toFixed(0)}%`) : null),
          h('td', { class: 'hide-m' }, g.opening.name ? g.opening.name.slice(0, 40) : g.opening.eco || '–'),
          h('td', { class: 'hide-m' }, (TC[g.timeClass] || g.timeClass) + (g.rated ? '' : ' · unwertet')),
          h('td', { class: 'hide-m' }, fmtDate(g.time)),
          h('td', {}, h('button', { class: 'btn small', type: 'button' }, '🔍 Analysieren'))));
      }
      t.append(tb);
      holder.append(t);
    }
    refresh();
  }

  function analyse(g) {
    store.set('reviewGame', { pgn: g.pgn, meta: { white: g.white, black: g.black, whiteRating: g.color === 'w' ? g.myRating : g.oppRating, blackRating: g.color === 'b' ? g.myRating : g.oppRating, result: null, perspective: g.color, url: g.url, resultCode: g.resultCode, opening: g.opening.name } });
    location.hash = '#/review';
  }
}
