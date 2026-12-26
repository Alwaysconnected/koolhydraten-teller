const { chromium } = require('./hulp');
let ok = 0, fout = 0; const is = (n, a) => { a ? ok++ : fout++; console.log((a ? 'OK  ' : 'FOUT') + ' ' + n); };
(async () => { const b = await chromium.launch();
  for (const w of [360, 395, 900]) { const pg = await (await b.newContext({ viewport: { width: w, height: 740 }, colorScheme: 'dark', hasTouch: true, deviceScaleFactor: 3 })).newPage();
    await pg.goto('http://127.0.0.1:8099/index.html'); await pg.waitForTimeout(800);
    is(w + ': alleen icoon', (await pg.textContent('#naar-plan')).trim() === '' && await pg.isVisible('#naar-plan svg'));
    is(w + ': past', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (w === 395) await pg.screenshot({ path: '/tmp/kh-test/v1471.png', clip: { x: 0, y: 0, width: 395, height: 330 } });
    await pg.tap('#naar-plan'); await pg.waitForTimeout(100); is(w + ': opent plannen', await pg.isVisible('#hplan')); }
  await b.close(); console.log(ok + ' goed, ' + fout + ' fout'); })();
