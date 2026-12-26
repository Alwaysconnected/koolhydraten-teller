const { chromium } = require('./hulp');
const fs = require('fs'), U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0;
const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + (g ? '' : ': ' + JSON.stringify(a) + ' (verwacht ' + JSON.stringify(b) + ')')); };
(async () => {
  const b = await chromium.launch();
  const S = JSON.parse(fs.readFileSync(__dirname + '/seed144.json', 'utf8'));
  for (const [tel, w] of [['light', 360], ['dark', 360], ['light', 320], ['dark', 900]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 740 }, colorScheme: tel, hasTouch: true, deviceScaleFactor: 2 });
    const pg = await ctx.newPage(), f = []; pg.on('pageerror', e => f.push(e.message)); pg.on('console', m => { if (m.type() === 'error') f.push(m.text()); });
    await pg.addInitScript(S => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1'); for (const [k, v] of Object.entries(S)) localStorage.setItem(k, JSON.stringify(v)); } }, S);
    const T = `${tel} ${w}: `, open = () => pg.isVisible('#menu-lijst'), zicht = () => pg.evaluate(() => [...document.querySelectorAll('main>section')].filter(s => !s.hidden).map(s => s.id));
    const past = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await pg.goto(U); await pg.waitForTimeout(900);
    is(T + 'menu begint dicht', await open(), false); is(T + 'geen tandwiel meer', await pg.$$eval('.appbalk a', a => a.length), 0);
    await pg.tap('#naar-menu'); is(T + 'menu open', await open(), true);
    is(T + 'onderdelen', await pg.$$eval('#menu a', a => a.map(x => x.textContent.trim())), ['Instellingen', 'Help', 'Over deze app']);
    is(T + 'menu binnen het scherm', await pg.evaluate(() => { const r = document.getElementById('menu-lijst').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= document.querySelector('.appbalk').getBoundingClientRect().bottom - 4; }), true);
    is(T + 'tikvlak minstens 44 px', await pg.$$eval('#menu a', a => a.every(x => x.offsetHeight >= 44)), true);
    if (w === 360) await pg.screenshot({ path: `/tmp/kh-test/m-${tel}-menu.png` });
    const voor = await pg.evaluate(() => JSON.stringify([location.hash, localStorage]));
    await pg.touchscreen.tap(60, 500); is(T + 'tik ernaast sluit', await open(), false);
    is(T + 'tik ernaast raakt niets eronder', await pg.evaluate(() => JSON.stringify([location.hash, localStorage])) === voor && !(await pg.isVisible('#sheet')), true);
    await pg.tap('#naar-menu'); await pg.keyboard.press('Escape'); is(T + 'Escape sluit', await open(), false);
    for (const [h, id] of [['instellingen', 'v-instellingen'], ['help', 'v-help'], ['over', 'v-over']]) {
      await pg.evaluate(() => scrollTo(0, 400)); await pg.tap('#naar-menu'); await pg.tap(`#menu a[href="#${h}"]`); await pg.waitForTimeout(120);
      is(T + h + ' opent alleen eigen scherm', await zicht(), [id]); is(T + h + ' menu dicht', await open(), false); is(T + h + ' begint bovenaan', await pg.evaluate(() => scrollY), 0);
      is(T + h + ' knop gemarkeerd', await pg.$eval('#naar-menu', e => e.classList.contains('actief')), true); is(T + h + ' past', await past(), true);
      if (w === 360) await pg.screenshot({ path: `/tmp/kh-test/m-${tel}-${h}.png` });
    }
    await pg.goBack(); is(T + 'terug gaat naar Help', await zicht(), ['v-help']);
    is(T + 'alle 10 onderwerpen staan in Help', await pg.$$eval('#v-help details', d => d.length), 12); is(T + 'Help niet meer in Instellingen', await pg.$$eval('#v-instellingen .help, #v-instellingen .over', d => d.length), 0);
    for (const s of await pg.$$('#v-help summary')) await s.tap(); is(T + 'Help uitgeklapt past', await past(), true);
    is(T + 'verwijst nergens naar hierboven', /hierboven/.test(await pg.textContent('#v-help')), false);
    await pg.goto(U + '#over'); await pg.reload(); await pg.waitForTimeout(900); is(T + 'versie en NEVO-bron in Over', [new RegExp(require('../../package.json').version.replace(/\.0$/, '').replace(/\./g, '\\.')).test(await pg.textContent('#v-over')), await pg.isVisible('#nevo-bron')], [true, true]);
    await pg.tap('nav a[href="#maaltijd"]'); await pg.waitForTimeout(80); is(T + 'terug op Maaltijd, knop niet gemarkeerd', [await zicht(), await pg.$eval('#naar-menu', e => e.classList.contains('actief'))], [['v-maaltijd'], false]);
    is(T + 'geen fouten', f, []); await ctx.close();
  }
  const ctx = await b.newContext({ viewport: { width: 360, height: 740 } }), pg = await ctx.newPage();
  await pg.addInitScript(() => { window.L = {}; window.R = []; const P = n => new Proxy({}, { get: (t, k) => k === 'then' ? undefined : (a, c) => { if (k === 'addListener') L[a] = c; if (k === 'exitApp') R.push(k); return Promise.resolve({}); } }); window.Capacitor = { isNativePlatform: () => true, Plugins: {}, registerPlugin: P }; });
  await pg.goto(U); await pg.waitForTimeout(700); await pg.click('#naar-menu'); await pg.evaluate(() => L.backButton({ canGoBack: false }));
  is('app: terugknop sluit alleen het menu', [await pg.isVisible('#menu-lijst'), await pg.evaluate(() => R)], [false, []]);
  await pg.evaluate(() => L.backButton({ canGoBack: false })); is('app: daarna werkt terugknop als eerst', await pg.evaluate(() => R), ['exitApp']);
  await b.close(); console.log(ok + ' goed, ' + fout + ' fout');
})();
