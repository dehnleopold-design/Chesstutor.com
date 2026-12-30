const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1100, height: 800 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type()==='error' && errs.push(m.text()));
  await pg.goto('http://localhost:8123/#/'); await pg.goto('http://localhost:8123/#/openings/italian'); await pg.waitForSelector('.board');
  const arrows = async () => pg.locator('.board svg line, .board svg path, .board svg polygon').count();
  console.log('study arrow shapes', await arrows());
  await pg.click('text=🎯 Üben'); await pg.waitForTimeout(1500);
  console.log('practice arrow shapes', await arrows());
  // off-book move: a2a3 via click
  const sq = async (s) => { const bb = await pg.locator('.board').boundingBox(); const f='abcdefgh'.indexOf(s[0]), r=+s[1]-1; return [bb.x+bb.width*(f+.5)/8, bb.y+bb.height*(7-r+.5)/8]; };
  let [x,y]=await sq('a2'); await pg.mouse.click(x,y); [x,y]=await sq('a3'); await pg.mouse.click(x,y); await pg.waitForTimeout(600);
  console.log('bubble:', (await pg.locator('.bubble').innerText()).slice(0,120));
  console.log('undo btn', await pg.locator('text=↶ Zurücknehmen').count());
  await pg.click('text=↶ Zurücknehmen'); await pg.waitForTimeout(800);
  console.log('after undo arrows', await arrows());
  await pg.screenshot({ path: '/tmp/shots/m1.png' });
  // matches
  await pg.goto('http://localhost:8123/#/'); await pg.goto('http://localhost:8123/#/openings'); await pg.click('text=⚔ Übungsmatches'); await pg.click('.op-card >> nth=0'); await pg.click('text=▶ Match starten');
  await pg.waitForSelector('.board'); await pg.waitForTimeout(3500);
  console.log('match status:', await pg.locator('.status').innerText(), '|', await pg.locator('.box:has-text("Buchzug")').count());
  console.log('arrows in match', await arrows());
  await pg.screenshot({ path: '/tmp/shots/m2.png' });
  console.log('errors', errs);
  await b.close();
})();
