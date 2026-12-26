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
  const shot = n => pg.screenshot({ path: '/tmp/kh-test/r-' + n + '.png' });
  await pg.addInitScript(() => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1');
    const d = new Date(), p = n => String(n).padStart(2, '0'), vd = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    localStorage.setItem('kh-producten', JSON.stringify([{id: 'brood', naam: 'Volkorenbrood', merk: 'Bakker', ean: '', kh100: 57, eenheden: [{naam: 'snee', gram: 35}]}, {id: 'pasta', naam: 'Pasta', merk: '', ean: '', kh100: 72, eenheden: []}, {id: 'melk', naam: 'Melk halfvol', merk: '', ean: '', kh100: 4.7, eenheden: [{naam: 'glas', gram: 250}]}]));
    localStorage.setItem('kh-recent', JSON.stringify([{pid: 'brood', aantal: 2, eenheid: 'snee'}, {pid: 'melk', aantal: 1, eenheid: 'glas'}]));
    localStorage.setItem('kh-historie', JSON.stringify([
      {id: 'm1', datum: vd, tijd: vd + 'T08:00', moment: 'Ontbijt', totaal: 39.9, items: [{naam: 'Volkorenbrood', pid: 'brood', aantal: 2, eenheid: 'snee', gram: 70, kh100: 57, kh: 39.9}]},
      {id: 'm2', datum: vd, tijd: vd + 'T12:30', moment: 'Lunch', totaal: 54, items: [{naam: 'Pasta', pid: 'pasta', aantal: 75, eenheid: 'g', gram: 75, kh100: 72, kh: 54}]},
      {id: 'm3', datum: '2026-12-01', tijd: '2026-12-01T12:30', moment: 'Lunch', totaal: 10, items: [{naam: 'Pasta', pid: 'pasta', aantal: 10, eenheid: 'g', gram: 10, kh100: 72, kh: 10}]}]));
    localStorage.setItem('kh-laatste-backup', JSON.stringify(vd + 'T07:00')); } });
  await pg.goto(U + '#maaltijd'); await w(1500);

  // 2 lege maaltijd compact, 4 vandaag
  is('2 compact bij leeg', await pg.$eval('#top', e => e.classList.contains('leeg')), true);
  const hLeeg = await pg.$eval('#top', e => e.offsetHeight);
  is('2 knoppen weg bij leeg', await vis('#kopieer'), false);
  is('4 vandaag', await pg.$eval('#m-vandaag', e => e.textContent), 'Vandaag al opgeslagen: 93,9 g in 2 maaltijden · Historie');
  await shot('1-leeg');
  // product toevoegen
  await pg.click('[data-recent="brood"]'); await w(400);
  is('2 groot bij inhoud', await pg.$eval('#top', e => e.classList.contains('leeg')), false);
  const hVol = await pg.$eval('#top', e => e.offsetHeight);
  is('2 lege kaart duidelijk lager', hVol - hLeeg > 60, true);
  console.log('   hoogte leeg', hLeeg, 'vol', hVol);
  is('2 knoppen terug', await vis('#kopieer'), true);
  await pg.click('[data-recent="melk"]'); await w(400);
  // 1 balk
  await pg.evaluate(() => scrollTo(0, 0)); await w(400);
  is('1 balk niet bij ring in beeld', await vis('#m-balk'), false);
  await pg.evaluate(() => scrollTo(0, 2000)); await w(400);
  is('1 balk zichtbaar na scrollen', await vis('#m-balk'), true);
  is('1 balk totaal', await pg.$eval('#mb-totaal', e => e.textContent), await pg.$eval('#totaal', e => e.textContent));
  await shot('2-balk');
  await pg.evaluate(() => scrollTo(0, 0)); await w(400);
  is('1 balk weg bovenaan', await vis('#m-balk'), false);
  await pg.goto(U + '#producten'); await w(300);
  is('1 balk niet op ander scherm', await vis('#m-balk'), false);
  // 3 productlijst
  is('3 alleen + Maaltijd en Meer zichtbaar', await pg.$$eval('#p-lijst li:first-child .p-acties button', l => l.filter(x => x.offsetWidth).map(x => x.textContent)), ['+ Maaltijd', '⋮ Meer']);
  await shot('3-producten');
  await pg.click('#p-lijst li:first-child [data-meer]'); await w(150);
  is('3 Meer opent', await pg.$$eval('#p-lijst li:first-child .p-acties button', l => l.filter(x => x.offsetWidth).map(x => x.textContent)), ['+ Maaltijd', '⋮ Minder', 'Wijzig', 'Dupliceer', 'Verwijder']);
  await shot('4-producten-meer');
  await pg.click('#p-lijst li:first-child [data-bewerk]'); await w(300);
  is('3 Wijzig werkt', await pg.evaluate(() => location.hash), '#nieuw');
  await pg.goto(U + '#producten'); await w(300);
  is('3 Meer blijft open na terugkomen', await vis('#p-lijst li:first-child [data-pwis]'), true);
  await pg.click('#p-lijst li:first-child [data-pwis]'); await w(100);
  is('3 Verwijder vraagt nog tweede tik', await pg.$eval('#p-lijst li:first-child [data-pwis]', e => e.textContent), 'Zeker? Tik nog een keer');
  await w(3200);
  is('3 product niet verwijderd', (await ls('kh-producten')).length, 3);
  // 1 opslaan via balk
  await pg.goto(U + '#maaltijd'); await w(300);
  await pg.evaluate(() => scrollTo(0, 2000)); await w(400);
  await pg.click('#mb-opslaan'); await w(500);
  const h = await ls('kh-historie');
  is('1 opslaan via balk', h.length, 4);
  is('1 balk weg na opslaan', await vis('#m-balk'), false);
  is('4 vandaag bijgewerkt', (await pg.$eval('#m-vandaag', e => e.textContent)).includes('in 3 maaltijden'), true);
  // 5 snelkoppelingen (in browser alleen de afhandeling)
  is('5 functie aanwezig in bron', await pg.evaluate(async () => (await (await fetch('index.html')).text()).includes('snelkoppeling(')), true);
  for (const bw of [320, 360, 412]) {
    await pg.setViewportSize({ width: bw, height: 700 });
    await pg.click('[data-recent="brood"]').catch(() => {}); await w(300);
    for (const v of ['maaltijd', 'producten']) { await pg.goto(U + '#' + v); await w(300); await pg.evaluate(() => scrollTo(0, 2000)); await w(300); is(bw + ' ' + v + ' geen zijscroll', await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0); }
    await pg.goto(U + '#maaltijd'); await w(300); await pg.evaluate(() => scrollTo(0, 2000)); await w(300);
    is(bw + ' balk past', await pg.$eval('#m-balk>div', e => e.getBoundingClientRect().right <= innerWidth && e.getBoundingClientRect().left >= 0), true);
  }
  console.log(ok + ' goed, ' + fout + ' fout');
  await b.close();
})();
