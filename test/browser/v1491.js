const { chromium } = require('./hulp');
let ok = 0, fout = 0; const is = (n, a) => { a ? ok++ : fout++; console.log((a ? 'OK  ' : 'FOUT') + ' ' + n); };
(async () => { const b = await chromium.launch();
  for (const w of [320, 395, 900]) for (const kleur of ['dark', 'light']) { const pg = await (await b.newContext({ viewport: { width: w, height: 740 }, colorScheme: kleur, hasTouch: true, deviceScaleFactor: 2 })).newPage();
    await pg.goto('http://127.0.0.1:8099/index.html#over'); await pg.waitForTimeout(800); const n = w + ' ' + kleur + ': ';
    is(n + 'makersnaam zichtbaar', await pg.isVisible('.over .maker') && (await pg.textContent('.over .maker b')) === 'ƒ€€r$oƒt');
    is(n + 'letter voor ƒ geladen', await pg.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some(f => f.unicodeRange === 'U+192' && f.status === 'loaded'); }));
    is(n + 'naam op één regel', await pg.evaluate(() => document.querySelector('.over .maker b').offsetHeight < 45));
    is(n + 'past', await pg.evaluate(() => { const m = document.querySelector('.over .maker'); return document.documentElement.scrollWidth <= innerWidth && m.scrollWidth <= m.clientWidth; }));
    if (w === 395) await pg.screenshot({ path: '/tmp/kh-test/v1491-' + kleur + '.png' });
    await pg.close(); }
  await b.close(); console.log(ok + ' goed, ' + fout + ' fout'); process.exit(fout ? 1 : 0); })();
