// chess.com Public Data API (kostenlos, ohne Login, direkt vom Browser aus abrufbar).
// Doku: https://www.chess.com/news/view/published-data-api
const BASE = 'https://api.chess.com/pub';

async function getJSON(url, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    let res;
    try {
      res = await fetch(url, { headers: { Accept: 'application/json' } });
    } catch (e) {
      lastErr = new Error('network');
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
      continue;
    }
    if (res.status === 404) throw new Error('notfound');
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1200 * (i + 1)));
      lastErr = new Error('ratelimit');
      continue;
    }
    if (!res.ok) throw new Error('http' + res.status);
    return res.json();
  }
  throw lastErr || new Error('network');
}

export const friendlyError = (e) =>
  ({
    notfound: 'Diesen chess.com-Nutzer gibt es nicht. Prüfe die Schreibweise.',
    ratelimit: 'chess.com bremst gerade (zu viele Anfragen). Versuche es in einer Minute nochmal.',
    network: 'Verbindung zu chess.com fehlgeschlagen (Netzwerk oder Blocker). Alternative: PGN unter „Analyse“ einfügen.',
  }[e.message] || 'Unbekannter Fehler: ' + e.message);

const cacheKey = (u) => 'ct:cc:' + u;
function cached(url) {
  try {
    const v = JSON.parse(sessionStorage.getItem(cacheKey(url)) || 'null');
    if (v && Date.now() - v.t < 10 * 60 * 1000) return v.d;
  } catch {}
  return null;
}
async function cget(url) {
  const c = cached(url);
  if (c) return c;
  const d = await getJSON(url);
  try { sessionStorage.setItem(cacheKey(url), JSON.stringify({ t: Date.now(), d })); } catch {}
  return d;
}

export async function loadPlayer(username) {
  const u = encodeURIComponent(username.trim().toLowerCase());
  const [profile, stats, archives] = await Promise.all([cget(`${BASE}/player/${u}`), cget(`${BASE}/player/${u}/stats`).catch(() => ({})), cget(`${BASE}/player/${u}/games/archives`)]);
  return { profile, stats, archives: archives.archives || [] };
}

export async function loadMonth(url) {
  const d = await cget(url);
  return d.games || [];
}

const DRAW = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);
export const resultOf = (code) => (code === 'win' ? 'w' : DRAW.has(code) ? 'd' : 'l');
const RESULT_DE = { win: 'Sieg', checkmated: 'Matt', agreed: 'Remis (Einigung)', repetition: 'Remis (Wiederholung)', timeout: 'Zeitüberschreitung', resigned: 'Aufgabe', stalemate: 'Patt', insufficient: 'Remis (Material)', '50move': 'Remis (50 Züge)', abandoned: 'Verlassen', timevsinsufficient: 'Remis (Zeit)' };
export const resultText = (c) => RESULT_DE[c] || c;

function header(pgn, key) {
  const m = new RegExp(`\\[${key} "([^"]*)"\\]`).exec(pgn || '');
  return m ? m[1] : null;
}

const FAMILY_KEYS = /(Defense|Defence|Game|Opening|Gambit|Attack|System)/;
export function openingFromPgn(pgn) {
  const url = header(pgn, 'ECOUrl');
  let name = null;
  if (url) {
    let slug = decodeURIComponent(url.split('/openings/')[1] || '');
    slug = slug.split(/-\d+\./)[0].split(/\.\.\./)[0];
    name = slug.replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  }
  if (!name) name = header(pgn, 'Opening') || null;
  if (!name) return { eco: header(pgn, 'ECO'), name: null, family: null };
  const words = name.split(' ');
  let end = words.findIndex((w) => FAMILY_KEYS.test(w));
  end = end >= 0 ? Math.min(end + 1, 4) : Math.min(2, words.length);
  return { eco: header(pgn, 'ECO'), name, family: words.slice(0, end).join(' ') };
}

/** Normalisiert ein chess.com-Spiel aus Sicht des gesuchten Nutzers. */
export function normalizeGame(g, username) {
  const me = username.toLowerCase();
  const isWhite = g.white.username.toLowerCase() === me;
  const mine = isWhite ? g.white : g.black;
  const opp = isWhite ? g.black : g.white;
  const op = openingFromPgn(g.pgn);
  return {
    url: g.url,
    pgn: g.pgn,
    time: g.end_time * 1000,
    timeClass: g.time_class,
    control: g.time_control,
    rated: g.rated,
    rules: g.rules,
    color: isWhite ? 'w' : 'b',
    me: mine.username,
    myRating: mine.rating,
    opp: opp.username,
    oppRating: opp.rating,
    result: resultOf(mine.result),
    resultCode: mine.result === 'win' ? opp.result : mine.result,
    opening: op,
    accuracy: g.accuracies ? g.accuracies[isWhite ? 'white' : 'black'] : null,
    white: g.white.username,
    black: g.black.username,
  };
}

export const FAMILY_TO_TRAINER = [
  [/Sicilian/i, ['najdorf', 'dragon', 'sveshnikov']],
  [/French/i, ['french']],
  [/Caro/i, ['caro']],
  [/Italian|Giuoco/i, ['italian', 'evans']],
  [/Ruy|Spanish/i, ['ruy', 'berlin']],
  [/Scandinavian|Center Counter/i, ['scandi']],
  [/Queen'?s Gambit|Queens Gambit/i, ['qgd', 'qgd-b', 'slav']],
  [/Slav/i, ['slav']],
  [/London/i, ['london', 'london-b']],
  [/King'?s Indian|Kings Indian/i, ['kid']],
  [/Nimzo/i, ['nimzo']],
  [/Queen'?s Indian|Queens Indian/i, ['qid']],
  [/Gr[uü]nfeld/i, ['gruenfeld']],
  [/Pirc|Modern/i, ['pirc']],
  [/Petrov|Russian/i, ['petrov']],
  [/Scotch/i, ['scotch']],
  [/Vienna/i, ['vienna']],
  [/King'?s Gambit|Kings Gambit/i, ['kingsgambit']],
  [/English/i, ['english']],
  [/Reti|Zukertort/i, ['reti']],
  [/Catalan/i, ['catalan']],
  [/Evans/i, ['evans']],
  [/Two Knights|Four Knights/i, ['twoknights']],
  [/Colle/i, ['colle']],
  [/Berlin/i, ['berlin']],
];
