const { chromium } = require('./hulp');
let ok = 0, fout = 0; const is = (n, a, b) => { a === b ? ok++ : fout++; console.log((a === b ? 'OK  ' : 'FOUT') + ' ' + n); };
(async () => {
  const b = await chromium.launch();
  const pg = await (await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true })).newPage();
  await pg.goto('http://127.0.0.1:8099/index.html#instellingen'); await pg.waitForTimeout(900);
  const nav = () => pg.evaluate(() => getComputedStyle(document.querySelector('nav')).display !== 'none');
  for (const [id, w] of [['#weergave', 'light'], ['#bk-interval', '7']]) { await pg.focus(id); await pg.selectOption(id, w); await pg.waitForTimeout(120); is(id + ': menu blijft staan', await nav(), true); }
  await pg.focus('#pr-naam'); await pg.waitForTimeout(120); is('typen: menu weg', await nav(), false);
  await pg.focus('#weergave'); await pg.waitForTimeout(120); is('van typen naar keuzelijst: menu terug', await nav(), true);
  await pg.focus('#pr-naam'); await pg.evaluate(() => document.activeElement.blur()); await pg.waitForTimeout(120); is('na typen: menu terug', await nav(), true);
  await b.close(); console.log(ok + ' goed, ' + fout + ' fout');
})();
