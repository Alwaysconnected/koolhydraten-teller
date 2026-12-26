const { chromium } = require('./hulp');
const fs = require('fs'), U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0;
const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + (g ? '' : ': ' + JSON.stringify(a) + ' (verwacht ' + JSON.stringify(b) + ')')); };
const L = 'rgb(241, 246, 253)', D = 'rgb(8, 17, 31)';
(async () => {
  const b = await chromium.launch();
  const S = JSON.parse(fs.readFileSync(__dirname + '/seed144.json', 'utf8'));
  for (const tel of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, colorScheme: tel, hasTouch: true, deviceScaleFactor: 2 });
    const pg = await ctx.newPage(), f = []; pg.on('pageerror', e => f.push(e.message)); pg.on('console', m => { if (m.type() === 'error') f.push(m.text()); });
    await pg.addInitScript(S => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1'); for (const [k, v] of Object.entries(S)) localStorage.setItem(k, JSON.stringify(v)); } }, S);
    const bg = () => pg.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const T = 'telefoon ' + tel + ': ';
    await pg.goto(U + '#instellingen'); await pg.waitForTimeout(1000);
    is(T + 'standaard Automatisch', await pg.$eval('#weergave', e => e.value), 'auto');
    is(T + 'Automatisch volgt telefoon', await bg(), tel === 'dark' ? D : L);
    for (const [w, kleur] of [['light', L], ['dark', D]]) {
      await pg.selectOption('#weergave', w); is(T + w + ' meteen', await bg(), kleur);
      await pg.reload({ waitUntil: 'commit' }); await pg.waitForSelector('#weergave', { state: 'attached' });
      is(T + w + ' direct bij herstart', await bg(), kleur);
      await pg.waitForTimeout(700); is(T + w + ' keuze onthouden', await pg.$eval('#weergave', e => e.value), w);
      await pg.emulateMedia({ colorScheme: tel === 'dark' ? 'light' : 'dark' }); is(T + w + ' blijft als telefoon wisselt', await bg(), kleur); await pg.emulateMedia({ colorScheme: tel });
      is(T + w + ' past op 360 px', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (tel !== w) { await pg.evaluate(() => scrollTo(0, 0)); await pg.screenshot({ path: `/tmp/kh-test/${w}-inst.png` }); for (const s of ['maaltijd', 'producten', 'historie']) { await pg.goto(U + '#' + s); await pg.waitForTimeout(300); await pg.screenshot({ path: `/tmp/kh-test/${w}-${s}.png` }); } await pg.goto(U + '#instellingen'); await pg.waitForTimeout(200); }
    }
    await pg.selectOption('#weergave', 'auto'); is(T + 'terug naar Automatisch', await bg(), tel === 'dark' ? D : L);
    await pg.emulateMedia({ colorScheme: tel === 'dark' ? 'light' : 'dark' }); is(T + 'Automatisch wisselt mee', await bg(), tel === 'dark' ? L : D);
    await pg.evaluate(() => localStorage.setItem('kh-weergave', '"raar"')); await pg.reload(); await pg.waitForTimeout(700);
    is(T + 'onbekende waarde wordt Automatisch', await pg.$eval('#weergave', e => e.value), 'auto');
    is(T + 'geen fouten', f, []); await ctx.close();
  }
  // nagebootste app: gaat de Android-kant mee?
  const ctx = await b.newContext({ colorScheme: 'light' }), pg = await ctx.newPage();
  await pg.addInitScript(() => { window.R = []; const P = n => new Proxy({}, { get: (t, k) => k === 'then' ? undefined : a => { if (n === 'Weergave' || n === 'SystemBars') R.push([n, k, a]); return Promise.resolve({}); } }); window.Capacitor = { isNativePlatform: () => true, Plugins: {}, registerPlugin: P }; });
  await pg.goto(U + '#instellingen'); await pg.waitForTimeout(700);
  is('app: Automatisch bij start doet niets extra', await pg.evaluate(() => R), []);
  await pg.selectOption('#weergave', 'dark'); await pg.waitForTimeout(100);
  const v = [['Weergave', 'zet', { stand: 'dark' }], ['SystemBars', 'setStyle', { style: 'DEFAULT' }]];
  is('app: balken gaan mee', await pg.evaluate(() => R), v);
  await pg.reload(); await pg.waitForTimeout(700); is('app: ook na herstart', await pg.evaluate(() => R), v);
  await b.close(); console.log(ok + ' goed, ' + fout + ' fout');
})();
