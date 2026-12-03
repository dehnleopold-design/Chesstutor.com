import { $, $$ } from './util.js';
import { setSound, soundEnabled } from './sound.js';

const routes = {
  '': () => import('./views/home.js'),
  play: () => import('./views/play.js'),
  openings: () => import('./views/openings.js'),
  classics: () => import('./views/classics.js'),
  profile: () => import('./views/profile.js'),
  review: () => import('./views/review.js'),
};

let cleanup = null;
let token = 0;

async function render() {
  const my = ++token;
  const hash = location.hash.replace(/^#\/?/, '');
  const [name, ...params] = hash.split('/').map(decodeURIComponent);
  const loader = routes[name ?? ''] ?? routes[''];
  const view = $('#view');
  if (cleanup) {
    try { cleanup(); } catch (e) { console.error(e); }
    cleanup = null;
  }
  view.innerHTML = '';
  $$('#nav a.item').forEach((a) => a.classList.toggle('active', a.dataset.route === name));
  window.scrollTo(0, 0);
  try {
    const mod = await loader();
    if (my !== token) return;
    cleanup = (await mod.mount(view, params, new URLSearchParams(location.search))) || null;
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="err">Fehler beim Laden: ${String(e.message || e)}</div>`;
  }
}

window.addEventListener('hashchange', render);
const st = $('#sound-toggle');
const syncSound = () => (st.textContent = soundEnabled() ? '🔊 Sound an' : '🔇 Sound aus');
st.addEventListener('click', () => {
  setSound(!soundEnabled());
  syncSound();
});
syncSound();
render();
