const { chromium } = require('./hulp');
const U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0;
const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + ': ' + JSON.stringify(a) + (g ? '' : ' (verwacht ' + JSON.stringify(b) + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 395, height: 820 }, colorScheme: 'dark', deviceScaleFactor: 2 });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  const w = t => pg.waitForTimeout(t || 250);
  const ls = k => pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
  const vis = sel => pg.$eval(sel, e => !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'));
  const shot = n => pg.screenshot({ path: '/tmp/kh-test/s-' + n + '.png' });
  await pg.addInitScript(() => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1');
    const d = new Date(), p = n => String(n).padStart(2, '0'), dag = x => { const t = new Date(d); t.setDate(t.getDate() - x); return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); };
    localStorage.setItem('kh-producten', JSON.stringify([{id: 'brood', naam: 'Volkorenbrood', merk: 'Bakker', ean: '', kh100: 57, eenheden: [{naam: 'snee', gram: 35}]}, {id: 'melk', naam: 'Melk halfvol', merk: '', ean: '', kh100: 4.7, basis: 'ml', eenheden: [{naam: 'glas', gram: 250}]}, {id: 'lang', naam: 'Biologische volkoren speltcrackers met zeezout en rozemarijn van de warme bakker om de hoek', merk: '', ean: '', kh100: 60, eenheden: []}]));
    localStorage.setItem('kh-recent', JSON.stringify([{pid: 'lang', aantal: 20, eenheid: 'g'}, {pid: 'brood', aantal: 2, eenheid: 'snee'}]));
    localStorage.setItem('kh-historie', JSON.stringify([
      {id: 'm1', datum: dag(0), tijd: dag(0) + 'T08:00', moment: 'Ontbijt', totaal: 39.9, items: [{naam: 'Volkorenbrood', pid: 'brood', aantal: 2, eenheid: 'snee', gram: 70, kh100: 57, kh: 39.9}]},
      {id: 'm2', datum: dag(2), tijd: dag(2) + 'T12:30', moment: 'Lunch', totaal: 0, items: [{naam: 'Water', aantal: 250, eenheid: 'g', gram: 250, kh100: 0, kh: 0}]},
      {id: 'm3', datum: dag(3), tijd: dag(3) + 'T18:30', moment: 'Avondeten', totaal: 20, items: [{naam: 'Brood', aantal: 1, eenheid: 'g', gram: 35, kh100: 57, kh: 20}]}]));
    localStorage.setItem('kh-laatste-backup', JSON.stringify(dag(1) + 'T22:13'));
    localStorage.setItem('kh-plan-hypo', JSON.stringify({stappen: ['Meet je bloedsuiker', 'Neem 4 tabletjes druivensuiker'], naam: '', tel: '', gewijzigd: dag(0), gecontroleerd: ''})); } });
  await pg.goto(U + '#historie'); await w(1500);
  // 1/8 historie
  is('1 gemiddelde uitleg', (await pg.$eval('#o-kop', e => e.textContent)).includes('alleen dagen met invoer'), true);
  is('1 gemiddelde ongewijzigd (59,9/3)', (await pg.$eval('#o-kop b', e => e.textContent)), '20 g');
  const bal = await pg.$$eval('#o-balken .bal', l => l.map(x => x.lastElementChild.textContent));
  is('1 0 g zichtbaar als 0, geen invoer als –', [bal[2], bal[1]], ['0', '–']);
  is('1 uitleg onder grafiek', await vis('.o-uitleg'), true);
  is('8 alleen dagen met invoer aantikbaar', await pg.$$eval('#o-balken [data-dag]', l => l.length), 3);
  await pg.fill('#h-zoek', 'xyz'); await w(150);
  await pg.click('#o-balken .bal:nth-child(4)'); await w(800);
  is('8 zoekveld leeg na aantikken', await pg.$eval('#h-zoek', e => e.value), '');
  const top = await pg.$eval('#h-lijst section.dag:nth-child(3)', e => Math.round(e.getBoundingClientRect().top));
  is('8 dag in beeld', top > 40 && top < 300, true);
  is('8 maaltijden open', await pg.$eval('#h-lijst section.dag:nth-child(3) details', e => e.open), true);
  await shot('historie');
  // 4 back-updatum
  await pg.goto(U + '#instellingen'); await w(300);
  is('4 gisteren', (await pg.$eval('#bk-laatst', e => e.textContent)).endsWith('om 22:13 (gisteren)'), true);
  await pg.evaluate(() => localStorage.setItem('kh-laatste-backup', JSON.stringify(KH.lokaalVeld(new Date()))));
  await pg.goto(U + '#producten'); await w(100); await pg.goto(U + '#instellingen'); await w(300);
  is('4 vandaag (vers bij openen)', (await pg.$eval('#bk-laatst', e => e.textContent)).endsWith('(vandaag)'), true);
  is('4 herinnering instelbaar', await vis('#bk-interval'), true);
  // 3/7 producten
  await pg.goto(U + '#producten'); await w(300);
  const kh = await pg.$$eval('#p-lijst li .kh', l => l.map(x => x.textContent));
  is('3 portie brood', kh.some(t => t.includes('20 g per snee')), true);
  is('3 portie melk per glas (ml-product)', kh.some(t => t.includes('per 100 ml') && t.includes('11,8 g per glas')), true);
  is('3 geen portie bij alleen gram', kh.some(t => t === '60 g KHper 100 g'), true);
  is('7 één sorteerknop', await pg.$eval('#p-sort', e => e.textContent), 'A-Z ↓');
  const az = await pg.$$eval('#p-lijst li b', l => l.map(x => x.textContent));
  await pg.click('#p-sort'); await w(150);
  is('7 Z-A', [await pg.$eval('#p-sort', e => e.textContent), JSON.stringify(await pg.$$eval('#p-lijst li b', l => l.map(x => x.textContent)))], ['Z-A ↑', JSON.stringify(az.slice().reverse())]);
  await pg.click('#p-sort'); await w(150);
  is('7 weer A-Z', await pg.$eval('#p-sort', e => e.textContent), 'A-Z ↓');
  await shot('producten');
  // 2 nieuw product
  await pg.goto(U + '#nieuw'); await w(300);
  await pg.evaluate(() => { document.getElementById('ai-blok').hidden = false; document.getElementById('ai-online').hidden = false; document.getElementById('ai-etiket').hidden = false; });
  await w(100);
  const kn = await pg.$$eval('#ai-blok .knoppen > *', l => l.filter(x => x.offsetWidth).map(x => [x.textContent.trim(), Math.round(x.getBoundingClientRect().top)]));
  is('2 zoek online eigen regel, etiket eronder', kn.length === 3 && kn[0][0] === 'Zoek online' && kn[2][1] > kn[0][1], true);
  await shot('nieuw');
  // 5 plannen
  await pg.goto(U + '#maaltijd'); await w(300);
  await pg.click('#naar-plan'); await w(200); await pg.click('#hp-kies-hypo'); await w(200);
  await pg.click('#hp-bewerk'); await w(300);
  await pg.click('#hp-stap-erbij'); await w(200);
  const hs = await pg.$$eval('#hp-lijst textarea', l => l.map(t => t.offsetHeight));
  is('5 lege stap compact', hs[2] <= 46, true);
  await pg.fill('#hp-lijst li:nth-child(3) textarea', 'Na 15 minuten opnieuw meten en als het nog te laag is opnieuw 4 tabletjes nemen en je contactpersoon bellen'); await w(150);
  is('5 groeit mee met tekst', await pg.$eval('#hp-lijst li:nth-child(3) textarea', e => e.offsetHeight) > 50, true);
  await pg.click('#hp-lijst li:nth-child(1) [data-hp=weg]'); await w(100);
  is('5 ingevulde stap: eerst bevestigen', [await pg.$$eval('#hp-lijst li', l => l.length), await pg.$eval('#hp-lijst li:nth-child(1) [data-hp=weg]', e => e.textContent)], [3, 'Stap wissen? Tik nog een keer']);
  await pg.click('#hp-lijst li:nth-child(1) [data-hp=weg]'); await w(100);
  is('5 tweede tik wist', await pg.$$eval('#hp-lijst li', l => l.length), 2);
  await pg.click('#hp-stap-erbij'); await w(100);
  await pg.click('#hp-lijst li:nth-child(3) [data-hp=weg]'); await w(100);
  is('5 lege stap meteen weg', await pg.$$eval('#hp-lijst li', l => l.length), 2);
  await pg.click('#hp-lijst li:nth-child(2) [data-hp=op]'); await w(100);
  is('5 verplaatsen werkt', await pg.$eval('#hp-lijst li:nth-child(1) textarea', e => e.value.slice(0, 9)), 'Na 15 min');
  await shot('plannen');
  await pg.click('#hp-annuleer'); await w(100); await pg.click('#hp-annuleer'); await w(200);
  is('5 plan ongewijzigd na annuleren', (await ls('kh-plan-hypo')).stappen, ['Meet je bloedsuiker', 'Neem 4 tabletjes druivensuiker']);
  await pg.click('#hp-terug'); await w(200);
  // 6 maaltijd
  await pg.click('[data-recent="lang"]'); await w(300);
  await pg.evaluate(() => scrollTo(0, 0)); await w(200);
  is('6 ring kleiner', await pg.$eval('#top .ring', e => e.offsetWidth), 124);
  const naam = await pg.$eval('#m-lijst li b', e => [e.scrollHeight <= e.clientHeight + 1, e.textContent.length]);
  is('6 lange naam helemaal zichtbaar', naam[0], true);
  const rec = await pg.$$eval('#rec-lijst button.rec b', l => l.map(e => e.scrollWidth <= e.clientWidth + 1));
  is('6 recent naam niet afgekapt', rec.every(Boolean), true);
  is('6 totaal klopt', await pg.$eval('#totaal', e => e.textContent), '12');
  await shot('maaltijd');
  for (const bw of [320, 360, 412]) {
    await pg.setViewportSize({ width: bw, height: 700 });
    for (const v of ['maaltijd', 'producten', 'nieuw', 'historie', 'instellingen']) { await pg.goto(U + '#' + v); await w(250); is(bw + ' ' + v + ' geen zijscroll', await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0); }
  }
  console.log(ok + ' goed, ' + fout + ' fout');
  await b.close();
})();
