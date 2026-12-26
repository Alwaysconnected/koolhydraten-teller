const { chromium } = require('./hulp');
const U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0;
const s = x => String(JSON.stringify(x)).slice(0, 400); const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + (g ? '' : ': ' + s(a) + ' (verwacht ' + s(b) + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, colorScheme: 'dark' });
  const pg = await ctx.newPage();
  const fouten = []; pg.on('console', m => { if (m.text().startsWith('ONDER')) console.log(m.text()); }); pg.on('pageerror', e => fouten.push(e.message)); pg.on('console', m => { if (m.type() === 'error') fouten.push(m.text()); });
  const w = t => pg.waitForTimeout(t || 250);
  // veel gegevens: 1500 eigen producten, 3000 maaltijden over 2 jaar
  await pg.addInitScript(() => { if (localStorage.getItem('seed')) return; localStorage.setItem('seed', '1');
    const P = [], H = [], p = n => String(n).padStart(2, '0');
    for (let i = 0; i < 1500; i++) P.push({id: 'p' + i, naam: 'Testproduct ' + i + (i % 7 ? '' : ' met een hele lange naam die over meerdere regels loopt'), merk: 'Merk', ean: '', kh100: (i % 90) + 1, eenheden: [{naam: 'stuk', gram: 50}]});
    const d0 = new Date(); for (let i = 0; i < 3000; i++) { const d = new Date(d0); d.setDate(d.getDate() - Math.floor(i / 4)); const ds = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
      H.push({id: 'm' + i, datum: ds, tijd: ds + 'T' + p(7 + (i % 4) * 4) + ':00', moment: ['Ontbijt', 'Lunch', 'Avondeten', 'Tussendoor'][i % 4], totaal: 30, items: [{naam: 'Testproduct ' + (i % 1500), pid: 'p' + (i % 1500), aantal: 1, eenheid: 'g', gram: 50, kh100: 60, kh: 30}], notitie: i % 10 ? '' : 'uit eten'}); }
    localStorage.setItem('kh-producten', JSON.stringify(P)); localStorage.setItem('kh-historie', JSON.stringify(H)); });
  const t0 = Date.now(); await pg.goto(U + '#maaltijd'); await pg.waitForFunction(() => document.querySelectorAll('#h-lijst details').length > 0, null, {timeout: 20000}); const start = Date.now() - t0;
  console.log('   opstarten met 1500 producten en 3000 maaltijden:', start, 'ms');
  is('8 opstarten onder 4 s', start < 4000, true);
  const meet = async (n, f) => { const ms = await pg.evaluate(f); console.log('   ' + n + ':', Math.round(ms), 'ms'); return ms; };
  is('8 historie tekenen < 400 ms', await meet('historie tekenen', () => { const t = performance.now(); tekenHistorie(); return performance.now() - t; }) < 400, true);
  is('8 producten tekenen < 400 ms', await meet('producten tekenen', () => { const t = performance.now(); tekenProducten(); return performance.now() - t; }) < 400, true);
  await pg.goto(U + '#historie'); await w(300);
  let t = Date.now(); await pg.fill('#h-zoek', 'uit eten'); await w(50); const zh = Date.now() - t;
  console.log('   historie zoeken:', zh, 'ms, gevonden', await pg.$eval('#h-gevonden', e => e.textContent));
  is('4 historie zoeken snel', zh < 800, true);
  await pg.fill('#h-zoek', '');
  await pg.goto(U + '#producten'); await w(300);
  t = Date.now(); await pg.fill('#p-zoek', 'product 14'); await w(50); const zp = Date.now() - t;
  console.log('   producten zoeken:', zp, 'ms');
  is('4 producten zoeken snel', zp < 800, true);
  await pg.fill('#p-zoek', '');
  await pg.goto(U + '#maaltijd'); await w(300);
  t = Date.now(); await pg.fill('#m-zoek', 'testprod'); await pg.waitForSelector('#m-res li'); const zm = Date.now() - t;
  console.log('   maaltijd zoeken:', zm, 'ms');
  is('4 maaltijd zoeken snel', zm < 800, true);
  await pg.fill('#m-zoek', '');
  // 6. grote tekst (Android tot 115%) en smalle schermen; onderste balk mag niets afdekken
  for (const [bw, zoom] of [[320, 1], [320, 1.15], [360, 1.15], [412, 1.15]]) {
    await pg.setViewportSize({ width: bw, height: 640 });
    for (const v of ['maaltijd', 'producten', 'nieuw', 'historie', 'instellingen']) {
      await pg.goto(U + '#' + v); await w(200);
      await pg.evaluate(z => { document.documentElement.style.zoom = z; }, zoom); await w(150);
      const r = await pg.evaluate(() => {
        const W = document.documentElement.clientWidth;
        const buiten = [...document.querySelectorAll('main button, main a, main input, main select, main label.scanlab')].filter(e => e.offsetWidth && !e.closest('[hidden]') && !e.closest('details:not([open])')).filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 || r.left < -1; }).map(e => (e.id || e.textContent.trim()).slice(0, 30));
        return {zij: document.documentElement.scrollWidth - W, buiten};
      });
      is(bw + 'px ' + zoom * 100 + '% ' + v + ': niets buiten beeld', r, {zij: 0, buiten: []});
      // onderaan: laatste element is boven de navigatie te scrollen
      const vrij = await pg.evaluate(async () => { document.activeElement && document.activeElement.blur(); await new Promise(r => setTimeout(r, 150)); scrollTo(0, 1e6); const nav = document.querySelector('nav').getBoundingClientRect().top; const sec = document.querySelector('main>section:not([hidden])'); const els = [...sec.querySelectorAll('*')].filter(e => e.offsetHeight && !e.closest('[hidden]')); const laatste = Math.max(...els.map(e => e.getBoundingClientRect().bottom)); if (laatste > nav) console.log('ONDER', JSON.stringify(els.filter(e => e.getBoundingClientRect().bottom > nav).map(e => e.tagName + '#' + e.id + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().top) + '-' + Math.round(e.getBoundingClientRect().bottom) + ' ' + getComputedStyle(e).position + ' nav' + Math.round(nav) + ' y' + scrollY + ' h' + document.documentElement.scrollHeight))); return Math.round(nav - laatste); });
      is(bw + 'px ' + zoom * 100 + '% ' + v + ': onderste deel niet onder de navigatie', vrij >= 0, true);
      await pg.evaluate(() => { document.documentElement.style.zoom = ''; });
    }
  }
  // 10. knopgrootte (aanraakdoel minimaal 32 px hoog) 
  await pg.setViewportSize({ width: 360, height: 740 });
  for (const v of ['maaltijd', 'producten', 'historie', 'instellingen']) {
    await pg.goto(U + '#' + v); await w(250);
    const klein = await pg.$$eval('main button, nav a', l => l.filter(e => e.offsetWidth && !e.closest('[hidden]') && !e.closest('details:not([open])')).filter(e => e.getBoundingClientRect().height < 32 || e.getBoundingClientRect().width < 32).map(e => (e.id || e.textContent.trim() || e.getAttribute('aria-label')).slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)));
    is('10 ' + v + ': knoppen minstens 32 px', [...new Set(klein)].slice(0, 8), []);
  }
  is('geen fouten in console', fouten, []);
  console.log(ok + ' goed, ' + fout + ' fout');
  await b.close();
})();
