// Smoke-Test mit Playwright (lokaler Server auf :8123): node tests/e2e-smoke.cjs
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/';
const SH = process.env.SHOTS || '/tmp/shots';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const pos = async (s, o = 'w') => {
    const b = await page.locator('.board').first().boundingBox();
    const f = 'abcdefgh'.indexOf(s[0]);
    const r = +s[1] - 1;
    const x = o === 'w' ? f : 7 - f;
    const y = o === 'w' ? 7 - r : r;
    return [b.x + ((x + 0.5) * b.width) / 8, b.y + ((y + 0.5) * b.height) / 8];
  };
  const click = async (s, o = 'w') => { const [x, y] = await pos(s, o); await page.mouse.click(x, y); };
  const drag = async (a, b2, o = 'w') => {
    const [x1, y1] = await pos(a, o);
    const [x2, y2] = await pos(b2, o);
    await page.mouse.move(x1, y1); await page.mouse.down();
    await page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 });
    await page.mouse.move(x2, y2, { steps: 4 }); await page.mouse.up();
  };
  const movesText = () => page.$$eval('.mv-row .m', (e) => e.map((x) => x.textContent.trim()).filter(Boolean));

  // 1) Home
  await page.goto(BASE); await page.waitForSelector('.hero'); await page.waitForTimeout(2500);
  await page.screenshot({ path: SH + '/01-home.png' });
  console.log('home ok');

  // 2) Play
  await page.goto(BASE + '#/play'); await page.waitForSelector('.bot-grid');
  await page.screenshot({ path: SH + '/02-play-setup.png' });
  await page.click('.bot:has-text("Finn")');
  await page.click('.seg button:has-text("Weiß")');
  await page.click('.btn.primary:has-text("Partie starten")');
  await page.waitForSelector('.board .piece');
  await click('e2'); await page.waitForTimeout(250);
  await page.screenshot({ path: SH + '/03-play-select.png' });
  await click('e4');
  await page.waitForFunction(() => [...document.querySelectorAll('.mv-row .m')].filter((m) => m.textContent.trim()).length >= 2, null, { timeout: 30000 });
  console.log('bot replied:', (await movesText()).join(' '));
  await page.waitForFunction(() => /–/.test(document.querySelector('.bubble')?.textContent || ''), null, { timeout: 30000 });
  console.log('coach:', (await page.textContent('.bubble')).slice(0, 160));
  await drag('g1', 'f3'); await page.waitForTimeout(300);
  await page.waitForFunction(() => [...document.querySelectorAll('.mv-row .m')].filter((m) => m.textContent.trim()).length >= 4, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: SH + '/04-play-game.png' });
  console.log('moves now:', (await movesText()).join(' '));
  await page.click('button:has-text("Tipp")');
  await page.waitForFunction(() => /Tipp:/.test(document.querySelector('.bubble')?.textContent || ''), null, { timeout: 30000 });
  console.log('hint:', (await page.textContent('.bubble')).slice(0, 120));
  await page.screenshot({ path: SH + '/05-play-hint.png' });

  // 3) Openings
  await page.goto(BASE + '#/openings'); await page.waitForSelector('.op-card');
  await page.screenshot({ path: SH + '/06-openings.png' });
  await page.goto(BASE + '#/openings/italian'); await page.waitForSelector('.board .piece');
  for (let i = 0; i < 5; i++) { await page.click('.ctl button:nth-child(4)'); await page.waitForTimeout(250); }
  await page.screenshot({ path: SH + '/07-opening-study.png' });
  await page.click('.seg button:has-text("Üben")'); await page.waitForTimeout(800);
  await click('e2'); await click('e4'); await page.waitForTimeout(1500);
  console.log('practice:', (await page.textContent('.bubble')).slice(0, 100));
  await click('b1'); await click('c3'); await page.waitForTimeout(600);
  console.log('practice wrong:', (await page.textContent('.bubble')).slice(0, 100));
  await page.screenshot({ path: SH + '/08-opening-practice.png' });
  await page.goto(BASE + '#/openings'); await page.click('.tabs button:has-text("Finde deine")');
  for (const q of await page.$$('.quiz-q')) await (await q.$('.quiz-opts button')).click();
  await page.waitForTimeout(300); await page.screenshot({ path: SH + '/09-quiz.png' });

  // 4) Klassiker
  await page.goto(BASE + '#/classics'); await page.waitForSelector('.op-card');
  await page.screenshot({ path: SH + '/10-classics.png' });
  await page.goto(BASE + '#/classics/opera'); await page.waitForSelector('.board .piece');
  await page.click('.ctl button:nth-child(3)'); await page.waitForTimeout(4500);
  await page.screenshot({ path: SH + '/11-classic-watch.png' });
  await page.click('.seg button:has-text("Züge raten")'); await page.click('button:has-text("Als Weiß raten")'); await page.waitForTimeout(500);
  await click('e2'); await click('e4'); await page.waitForTimeout(2500);
  console.log('guess:', (await page.textContent('.bubble')).slice(0, 120));
  await page.screenshot({ path: SH + '/12-classic-guess.png' });

  // 5) Review mit PGN
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/review'); await page.waitForSelector('textarea');
  await page.fill('textarea', '[Event "Test"]\n[White "Anna"]\n[Black "Ben"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. Qe4 c6 10. a3 Na6 11. d4 1-0');
  await page.click('button:has-text("Analyse starten")');
  await page.waitForSelector('button:has-text("⚡ Analyse starten")');
  await page.selectOption('select.input', '9');
  await page.click('button:has-text("⚡ Analyse starten")');
  await page.waitForSelector('.acc-box', { timeout: 90000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: SH + '/13-review.png' });
  console.log('review acc:', await page.$$eval('.acc .v', (e) => e.map((x) => x.textContent)));
  console.log('trainer button:', !!(await page.$('button:has-text("Fehler verbessern")')));

  // 6) Profil mit gemockter API
  const pgn = '[Event "Live Chess"]\n[Site "Chess.com"]\n[Date "2026.11.20"]\n[White "tester"]\n[Black "gegner"]\n[Result "1-0"]\n[ECO "C54"]\n[ECOUrl "https://www.chess.com/openings/Italian-Game-Giuoco-Piano-4.c3-Nf6"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O O-O 1-0';
  await page.route('https://api.chess.com/**', (route) => {
    const u = route.request().url();
    const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
    if (u.endsWith('/games/archives')) return route.fulfill({ headers: cors, body: JSON.stringify({ archives: ['https://api.chess.com/pub/player/tester/games/2026/10', 'https://api.chess.com/pub/player/tester/games/2026/11'] }) });
    if (u.includes('/games/')) {
      const g = (i, res) => ({ url: 'https://chess.com/game/' + i, pgn, time_control: '600', end_time: 1760000000 + i * 86400, rated: true, time_class: 'rapid', rules: 'chess', white: { username: 'tester', rating: 1210, result: res }, black: { username: 'gegner' + i, rating: 1190, result: res === 'win' ? 'resigned' : 'win' } });
      return route.fulfill({ headers: cors, body: JSON.stringify({ games: [g(1, 'win'), g(2, 'resigned'), g(3, 'win'), g(4, 'agreed')] }) });
    }
    if (u.endsWith('/stats')) return route.fulfill({ headers: cors, body: JSON.stringify({ chess_rapid: { last: { rating: 1210 } }, chess_blitz: { last: { rating: 1100 } } }) });
    return route.fulfill({ headers: cors, body: JSON.stringify({ username: 'tester', name: 'Test Er', country: 'https://api.chess.com/pub/country/DE' }) });
  });
  await page.goto(BASE + '#/profile'); await page.waitForSelector('input.input');
  await page.fill('input.input', 'tester'); await page.click('button:has-text("Laden")');
  await page.waitForSelector('.table', { timeout: 15000 }); await page.waitForTimeout(400);
  await page.screenshot({ path: SH + '/14-profile.png' });
  await page.click('tr.click >> nth=0'); await page.waitForSelector('.board .piece'); await page.waitForTimeout(500);
  console.log('profile->review hash:', await page.evaluate(() => location.hash));
  await page.screenshot({ path: SH + '/15-profile-review.png' });

  // Mobile
  const m = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  const mp = await m.newPage(); mp.on('pageerror', (e) => errors.push('mobile pageerror: ' + e.message));
  await mp.goto(BASE + '#/classics/opera'); await mp.waitForSelector('.board .piece'); await mp.waitForTimeout(500);
  await mp.screenshot({ path: SH + '/16-mobile.png' });
  console.log('ERRORS:', errors.length ? errors : 'none');
  await browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
