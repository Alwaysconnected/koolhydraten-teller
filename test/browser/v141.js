const { chromium } = require('./hulp');
const U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0;
const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + ': ' + JSON.stringify(a) + (g ? '' : ' (verwacht ' + JSON.stringify(b) + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 395, height: 820 }, colorScheme: 'dark', acceptDownloads: true });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  const w = t => pg.waitForTimeout(t || 250);
  const ls = k => pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
  const vis = sel => pg.$eval(sel, e => !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'));
  const shot = n => pg.screenshot({ path: '/tmp/kh-test/q-' + n + '.png' });
  const vandaag = () => pg.evaluate(() => KH.datum(new Date()));
  await pg.addInitScript(() => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1');
    localStorage.setItem('kh-producten', JSON.stringify([{id: 'brood', naam: 'Volkorenbrood', merk: '', ean: '', kh100: 57, eenheden: [{naam: 'snee', gram: 35}]}, {id: 'pasta', naam: 'Pasta', merk: '', ean: '', kh100: 72, eenheden: []}]));
    localStorage.setItem('kh-historie', JSON.stringify([
      {id: 'm1', datum: '2026-12-20', tijd: '2026-12-20T08:00', moment: 'Ontbijt', totaal: 39.9, items: [{naam: 'Volkorenbrood', pid: 'brood', aantal: 2, eenheid: 'snee', gram: 70, kh100: 57, kh: 39.9}], notitie: 'gesport'},
      {id: 'm2', datum: '2026-12-20', tijd: '2026-12-20T18:00', moment: 'Avondeten', totaal: 54, items: [{naam: 'Pasta', pid: 'pasta', aantal: 75, eenheid: 'g', gram: 75, kh100: 72, kh: 54}]}]));
    localStorage.setItem('kh-laatste-backup', JSON.stringify('2026-12-21T10:00')); } });
  await pg.goto(U + '#historie'); await w(1500);

  // 4. zoeken
  is('4 zoekveld zichtbaar', await vis('#h-zoek'), true);
  await pg.fill('#h-zoek', 'pasta'); await w(200);
  is('4 gevonden 1', await pg.$$eval('#h-lijst details', l => l.length), 1);
  is('4 teller', await pg.$eval('#h-gevonden', e => e.textContent), '1 maaltijd gevonden');
  is('4 opengeklapt', await pg.$eval('#h-lijst details', e => e.open), true);
  await pg.fill('#h-zoek', 'gesport'); await w(200);
  is('4 zoeken op notitie', await pg.$$eval('#h-lijst details', l => l.length), 1);
  await pg.fill('#h-zoek', 'rijst'); await w(200);
  is('4 niets gevonden', await pg.$eval('#h-gevonden', e => e.textContent), 'Niets gevonden voor "rijst"');
  await pg.fill('#h-zoek', ''); await w(200);
  is('4 leeg = alles', await pg.$$eval('#h-lijst details', l => l.length), 2);
  is('4 delen blijft', await vis('#dl-pdf'), true);

  // 2. verwijderen ongedaan maken (geen twee tikken meer)
  await pg.$$eval('#h-lijst details', l => l.forEach(d => d.open = true));
  await pg.click('[data-hwis="m1"]'); await w(300);
  is('2 meteen verwijderd', (await ls('kh-historie')).length, 1);
  is('2 balk ongedaan', await vis('#ongedaan'), true);
  await shot('ongedaan');
  await pg.click('#og-knop'); await w(400);
  const h = await ls('kh-historie'), m1 = h.find(x => x.id === 'm1');
  is('2 teruggezet', h.length, 2);
  is('2 volledig hersteld (notitie, tijd, regels)', m1 && [m1.notitie, m1.tijd, m1.totaal, m1.items[0].aantal], ['gesport', '2026-12-20T08:00', 39.9, 2]);
  is('2 balk weg', await vis('#ongedaan'), false);
  is('2 logboek', JSON.stringify(await ls('kh-logboek')).includes('Verwijderen ongedaan gemaakt'), true);
  await pg.$$eval('#h-lijst details', l => l.forEach(d => d.open = true));
  await pg.click('[data-hwis="m2"]'); await w(300);
  await w(8300);
  is('2 na 8 sec weg', await vis('#ongedaan'), false);
  is('2 echt verwijderd', (await ls('kh-historie')).map(x => x.id), ['m1']);

  // 1. dupliceren + hoeveelheid aanpassen
  await pg.$$eval('#h-lijst details', l => l.forEach(d => d.open = true));
  await pg.click('[data-hergebruik="m1"]'); await w(400);
  is('1 tijd = nu', (await pg.$eval('#m-tijd', e => e.value)).slice(0, 10), await vandaag());
  is('1 regel', await pg.$$eval('#m-lijst li', l => l.length), 1);
  await pg.click('#m-lijst li b'); await w(300);
  is('1 scherm open met hoeveelheid', [await vis('#sheet'), await pg.$eval('#s-eenheid', e => e.value), await pg.$eval('#s-aantal', e => e.value)], [true, 'snee', '2']);
  is('1 knoptekst', await pg.$eval('#s-ok', e => e.textContent), 'Hoeveelheid aanpassen');
  await pg.click('#s-plus'); await w(150);
  await pg.click('#s-ok'); await pg.waitForTimeout(450); await w(300);
  is('1 aangepast, niet toegevoegd', await pg.$$eval('#m-lijst li', l => l.length), 1);
  is('1 nieuw totaal 3 sneeën', await pg.$eval('#totaal', e => e.textContent), '59,9');
  await pg.fill('#m-zoek', 'Pasta'); await w(400); await pg.click('#m-res li >> nth=0'); await w(300);
  is('1 gewoon toevoegen weer Toevoegen', await pg.$eval('#s-ok', e => e.textContent), 'Toevoegen');
  await pg.click('#s-terug'); await w(200);
  await pg.click('#m-opslaan'); await pg.waitForTimeout(450); await w(400);
  let hh = await ls('kh-historie');
  is('1 opgeslagen als nieuwe maaltijd', hh.length, 2);
  is('1 origineel ongewijzigd', hh.find(x => x.id === 'm1').totaal, 39.9);
  // aanpassen + hoeveelheid
  await pg.goto(U + '#historie'); await w(300); await pg.$$eval('#h-lijst details', l => l.forEach(d => d.open = true));
  await pg.click('[data-haanpas="m1"]'); await w(400);
  await pg.click('#m-lijst li b'); await w(300); await pg.click('#s-min'); await w(100); await pg.click('#s-ok'); await pg.waitForTimeout(450); await w(300);
  await pg.click('#m-opslaan'); await pg.waitForTimeout(450); await w(400);
  hh = await ls('kh-historie');
  is('1 aanpassen met hoeveelheid', [hh.length, hh.find(x => x.id === 'm1').totaal, hh.find(x => x.id === 'm1').notitie], [2, 20, 'gesport']);

  // 3. back-upinformatie
  await pg.goto(U + '#instellingen'); await w(300);
  is('3 datum en tijd', (await pg.$eval('#bk-laatst', e => e.textContent)).startsWith('Laatste geslaagde back-up: maandag 21 december 2026 om 10:00'), true);
  is('3 geen fout', await vis('#bk-mislukt'), false);
  await pg.evaluate(() => localStorage.setItem('kh-backup-mislukt', JSON.stringify({tijd: KH.lokaalVeld(new Date()), reden: 'schijf vol'})));
  await pg.reload(); await w(1200); await pg.goto(U + '#instellingen'); await w(300);
  is('3 mislukt zichtbaar', (await pg.$eval('#bk-mislukt', e => e.textContent)).includes('Back-up mislukt op') , true);
  await shot('backup');
  await pg.goto(U + '#maaltijd'); await w(300);
  is('3 melding bovenaan bij mislukt', (await pg.$eval('#bk-h-tekst', e => e.textContent)).startsWith('Je laatste back-up is mislukt'), true);
  await pg.click('#bk-h-later'); await w(200);
  is('3 later werkt ook bij mislukt', await vis('#bk-herinner'), false);
  await pg.evaluate(() => localStorage.setItem('kh-backup-herinnering', JSON.stringify({dagen: 14, later: ''})));
  await pg.goto(U + '#instellingen'); await w(300);
  const d = pg.waitForEvent('download'); await pg.click('#bk-maak'); await d; await w(400);
  is('3 geslaagd: fout weg', await vis('#bk-mislukt'), false);
  is('3 geslaagd: opslag fout weg', await ls('kh-backup-mislukt'), null);
  is('3 herinnering 14 dagen bewaard', (await ls('kh-backup-herinnering')).dagen, 14);

  for (const bw of [320, 360, 412]) {
    await pg.setViewportSize({ width: bw, height: 700 });
    for (const v of ['maaltijd', 'historie', 'instellingen']) { await pg.goto(U + '#' + v); await w(300); is(bw + ' ' + v + ' geen zijscroll', await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0); }
  }
  await pg.goto(U + '#historie'); await w(300); await shot('historie-412');
  console.log(ok + ' goed, ' + fout + ' fout');
  await b.close();
})();
