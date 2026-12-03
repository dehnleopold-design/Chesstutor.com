// Randfälle: Umwandlung, Matt, Fehler-Training, Aufgeben, Zurücknehmen
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/';
const SH = process.env.SHOTS || '/tmp/shots';
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const pos = async (s, o = 'w') => {
    const b = await page.locator('.board').first().boundingBox();
    const f = 'abcdefgh'.indexOf(s[0]); const r = +s[1] - 1;
    const x = o === 'w' ? f : 7 - f; const y = o === 'w' ? 7 - r : r;
    return [b.x + ((x + 0.5) * b.width) / 8, b.y + ((y + 0.5) * b.height) / 8];
  };
  const click = async (s, o = 'w') => { const [x, y] = await pos(s, o); await page.mouse.click(x, y); };
  const moves = () => page.$$eval('.mv-row .m', (e) => e.map((x) => x.textContent.trim()).filter(Boolean));
  const preset = (obj) => page.evaluate((o) => sessionStorage.setItem('ct:playStart', JSON.stringify(o)), obj);

  // Umwandlung mit Schlagen
  await page.goto(BASE); await page.evaluate(() => localStorage.clear());
  await preset({ sans: ['e4', 'd5', 'exd5', 'c6', 'dxc6', 'Nf6', 'cxb7', 'Nc6'], color: 'w', name: 'Test' });
  await page.goto(BASE + '#/play'); await page.waitForSelector('.board .piece');
  await click('b7'); await click('a8'); await page.waitForSelector('.promo-pick');
  await page.screenshot({ path: SH + '/20-promo.png' });
  await page.click('.promo-pick >> nth=0');
  await page.waitForTimeout(500);
  console.log('promotion move list:', (await moves()).slice(-3).join(' '));

  // Matt: Narrenmatt als Schwarz
  await preset({ sans: ['f3', 'e5', 'g4'], color: 'b', name: 'Test' });
  await page.goto(BASE + '#/openings'); await page.goto(BASE + '#/play'); await page.waitForSelector('.board .piece');
  await page.waitForTimeout(300);
  await click('d8', 'b'); await click('h4', 'b');
  await page.waitForSelector('.modal', { timeout: 20000 });
  console.log('mate modal:', (await page.textContent('.modal h2')));
  await page.screenshot({ path: SH + '/21-mate.png' });

  // Analyse der eben gespielten Partie
  await page.click('.modal button:has-text("analysieren")');
  await page.waitForSelector('button:has-text("⚡ Analyse starten")');
  await page.selectOption('select.input', '9');
  await page.click('button:has-text("⚡ Analyse starten")');
  await page.waitForSelector('.acc-box', { timeout: 60000 });
  const tr = await page.$('button:has-text("Fehler verbessern")');
  console.log('trainer available (user=black had no mistakes → expected false):', !!tr);

  // Review mit Fehler als Weiß -> Training
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/'); await page.goto(BASE + '#/review'); await page.waitForSelector('textarea');
  await page.fill('textarea', '1. f3 e5 2. g4 Qh4# 0-1');
  await page.click('button:has-text("Analyse starten")');
  await page.waitForSelector('button:has-text("⚡ Analyse starten")');
  await page.selectOption('select.input', '9');
  await page.click('button:has-text("⚡ Analyse starten")');
  await page.waitForSelector('.acc-box', { timeout: 60000 });
  await page.screenshot({ path: SH + '/22-review-blunder.png' });
  await page.click('button:has-text("Fehler verbessern")');
  await page.waitForTimeout(500);
  console.log('trainer:', (await page.textContent('.bubble')).slice(0, 140));
  await click('e2'); await click('e4'); // besserer Zug
  await page.waitForFunction(() => /✓|nicht gut/.test(document.querySelector('.bubble')?.textContent || ''), null, { timeout: 30000 });
  console.log('trainer after move:', (await page.textContent('.bubble')).slice(0, 140));
  await page.screenshot({ path: SH + '/23-trainer.png' });

  // Takeback / Resign
  await page.goto(BASE + '#/play'); await page.waitForSelector('.bot-grid');
  await page.click('.bot:has-text("Lena")'); await page.click('.seg button:has-text("Weiß")'); await page.click('.seg button:has-text("Aus")');
  await page.click('.btn.primary:has-text("Partie starten")'); await page.waitForSelector('.board .piece');
  await click('d2'); await click('d4');
  await page.waitForFunction(() => [...document.querySelectorAll('.mv-row .m')].filter((m) => m.textContent.trim()).length >= 2, null, { timeout: 30000 });
  await page.click('button:has-text("Zurücknehmen")'); await page.waitForTimeout(500);
  console.log('after takeback:', (await moves()).join(' ') || '(leer)');
  page.once('dialog', (d) => d.accept());
  await page.click('button:has-text("Aufgeben")'); await page.waitForSelector('.modal');
  console.log('resign modal:', await page.textContent('.modal h2'));

  console.log('ERRORS:', errors.length ? errors : 'none');
  await browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
