const { chromium } = require('./hulp');
const fs = require('fs'), U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0; const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + (g ? '' : ': ' + JSON.stringify(a) + ' (verwacht ' + JSON.stringify(b) + ')')); };
(async () => {
  const b = await chromium.launch();
  const S = JSON.parse(fs.readFileSync(__dirname + '/seed144.json', 'utf8'));
  const n = new Date(), d = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
  const mk = (id, t, mo, kh) => ({ id, datum: d, tijd: d + 'T' + t, moment: mo, totaal: kh, items: [{ naam: 'Iets', pid: '', aantal: 100, eenheid: 'g', gram: 100, kh100: kh, kh }] });
  S['kh-historie'].push(mk('v1', '08:00', 'Lunch', 50), mk('v2', '09:00', 'Hypo', 15));
  S['kh-gerechten'].push({ id: 'g2', naam: 'Boterham', items: [{ pid: 'p1', naam: 'Volkorenbrood', aantal: 1, eenheid: 'snee' }, { pid: 'weg', naam: 'Hagelslag', aantal: 20, eenheid: 'g' }] }, { id: 'g3', naam: 'Alles weg', items: [{ pid: 'weg', naam: 'Koek', aantal: 20, eenheid: 'g' }] });
  const OFF = { '3017620422003': { product_name: 'Vanille-ijs', quantity: '900 ml', serving_size: '100 ml', serving_quantity: 100, categories_tags: ['en:ice-creams'], nutriments: { carbohydrates_100g: 22 } }, '5449000000996': { product_name: 'Cola', quantity: '1,5 l', serving_size: '250 ml', serving_quantity: 250, categories_tags: ['en:beverages'], nutriments: { carbohydrates_100g: 10.6 } } };
  for (const [tel, w] of [['light', 395], ['dark', 395], ['light', 320]]) {
    const T = `${tel} ${w}: `, ctx = await b.newContext({ viewport: { width: w, height: 800 }, colorScheme: tel, hasTouch: true, deviceScaleFactor: 2 });
    const pg = await ctx.newPage(), f = []; pg.on('pageerror', e => f.push(e.message));
    await pg.addInitScript(([S, OFF]) => {
      if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1'); for (const [k, v] of Object.entries(S)) localStorage.setItem(k, JSON.stringify(v)); }
      const P = nm => new Proxy({}, { get: (t, k) => k === 'then' ? undefined : () => Promise.resolve({}) });
      window.Capacitor = { isNativePlatform: () => true, registerPlugin: P, Plugins: { CapacitorHttp: { request: async o => { window.URLS = (window.URLS || []).concat(o.url); const c = /product\/(\d+)/.exec(o.url)?.[1]; return OFF[c] ? { status: 200, data: { status: 1, product: OFF[c] } } : { status: 404, data: {} }; } } } };
    }, [S, OFF]);
    const foto = nm => pg.screenshot({ path: `/tmp/kh-test/v148-${tel}-${nm}.png` }), past = () => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const P = () => pg.evaluate(() => JSON.parse(localStorage['kh-producten']));
    // 3 hypo
    await pg.goto(U + '#historie'); await pg.waitForTimeout(900);
    const kop = await pg.innerText(`section.dag[data-dag="${d}"] h3`);
    is(T + 'dagtotaal met hypo erbij', [/65 g/.test(kop), /waarvan 15 g hypo/.test(kop)], [true, true]);
    is(T + 'andere dag zonder hypo-regel', /hypo/i.test(await pg.innerText('section.dag[data-dag="2026-12-01"] h3')), false);
    is(T + 'gemiddelde noemt hypo', /inclusief hypo/.test(await pg.innerText('#o-kop')), true); is(T + 'historie past', await past(), true);
    if (w === 395) { await pg.$eval(`section.dag[data-dag="${d}"]`, e => e.scrollIntoView({ block: 'center' })); await foto('hypo'); }
    is(T + 'vandaag-regel', (await pg.textContent('#m-vandaag')).startsWith('Vandaag al opgeslagen: 65 g (waarvan 15 g hypo) in 2 maaltijden'), true);
    // 2 gerecht
    await pg.goto(U + '#producten'); await pg.waitForTimeout(300);
    await pg.tap('[data-ggebruik="g3"]'); await pg.waitForTimeout(150); is(T + 'gerecht zonder gevonden producten voegt niets toe', [await pg.textContent('#totaal'), await pg.isVisible('#m-mist')], ['0', false]);
    await pg.goto(U + '#producten'); await pg.waitForTimeout(500); await pg.tap('[data-ggebruik="g1"]'); await pg.waitForTimeout(500); is(T + 'heel gerecht: geen waarschuwing', await pg.isVisible('#m-mist'), false);
    await pg.goto(U + '#producten'); await pg.waitForTimeout(500); await pg.tap('[data-ggebruik="g2"]'); await pg.waitForTimeout(3300);
    is(T + 'waarschuwing blijft staan', [await pg.isVisible('#m-mist'), /Hagelslag \(uit Boterham\)/.test(await pg.textContent('#m-mist-tekst'))], [true, true]); is(T + 'maaltijd past', await past(), true);
    if (w === 395) await foto('gerecht');
    await pg.reload(); await pg.waitForTimeout(700); is(T + 'waarschuwing ook na herstart', await pg.isVisible('#m-mist'), true);
    await pg.tap('#m-mist-ok'); is(T + 'Begrepen sluit', await pg.isVisible('#m-mist'), false); is(T + 'maaltijd blijft', (await pg.$$('#m-lijst li')).length, 2);
    await pg.goto(U + '#producten'); await pg.waitForTimeout(500); await pg.tap('[data-ggebruik="g2"]'); await pg.waitForTimeout(500); await pg.tap('#m-opslaan'); await pg.waitForTimeout(400); is(T + 'na opslaan weg', await pg.isVisible('#m-mist'), false);
    // 1 gram of ml
    const zoek = async ean => { await pg.goto(U + '#nieuw'); await pg.waitForTimeout(400); await pg.tap('#f-annuleer'); await pg.fill('#f-ean', ean); await pg.tap('#ai-online'); await pg.waitForSelector('#controle:not([hidden])'); await pg.waitForTimeout(150); };
    await zoek('3017620422003');
    is(T + 'categorie wordt opgevraagd', await pg.evaluate(() => URLS.filter(u => u.includes('openfoodfacts')).every(u => u.includes('categories_tags'))), true);
    is(T + 'ijs: keuze verplicht', [await pg.isVisible('#c-basis'), await pg.isDisabled('#c-ok')], [true, true]); is(T + 'ijs: tekst', /22 g per 100 g of ml/.test(await pg.innerText('#c-lijst')), true); is(T + 'controle past', await past(), true);
    if (w === 395) { await pg.$eval('#c-basis', e => e.scrollIntoView({ block: 'center' })); await foto('ijs'); }
    await pg.tap('#c-terug'); await pg.tap('#f-controleer'); is(T + 'terug en opnieuw: keuze blijft nodig', await pg.isDisabled('#c-ok'), true);
    await pg.tap('#c-basis [data-basis="g"]'); await pg.waitForTimeout(100); is(T + 'na keuze verder', [await pg.isVisible('#c-basis'), await pg.isDisabled('#c-ok'), /per 100 g/.test(await pg.innerText('#c-lijst'))], [false, false, true]);
    await pg.tap('#c-ok'); await pg.waitForTimeout(300); { const p = (await P()).find(x => x.naam === 'Vanille-ijs'); is(T + 'ijs opgeslagen per 100 g', [p.kh100, p.basis || 'g'], [22, 'g']); }
    await zoek('5449000000996'); is(T + 'cola: geen keuze, ml', [await pg.isVisible('#c-basis'), await pg.isDisabled('#c-ok'), /per 100 ml/.test(await pg.innerText('#c-lijst'))], [false, false, true]);
    await pg.tap('#c-ok'); await pg.waitForTimeout(300); { const p = (await P()).find(x => x.naam === 'Cola'); is(T + 'cola opgeslagen in ml', [p.basis, p.eenheden], ['ml', [{ naam: 'portie', gram: 250 }]]); }
    is(T + 'geen fouten', f, []); await ctx.close();
  }
  await b.close(); console.log(ok + ' goed, ' + fout + ' fout');
})();
