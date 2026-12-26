const { chromium } = require('./hulp');
const fs = require('fs');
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
  const shot = n => pg.screenshot({ path: '/tmp/kh-test/n-' + n + '.png' });
  await pg.addInitScript(() => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1');
    localStorage.setItem('kh-producten', JSON.stringify([{id: 'brood', naam: 'Volkorenbrood', merk: '', ean: '', kh100: 57, eenheden: [{naam: 'snee', gram: 35}]}, {id: 'pasta', naam: 'Pasta', merk: '', ean: '', kh100: 72, eenheden: []}]));
    localStorage.setItem('kh-laatste-backup', JSON.stringify('2026-11-01T10:00')); } });
  await pg.goto(U + '#maaltijd'); await w(1500);

  // 1. back-upherinnering
  is('1 herinnering zichtbaar (oude back-up)', await vis('#bk-herinner'), true);
  is('1 tekst', (await pg.$eval('#bk-h-tekst', e => e.textContent)).includes('dagen oud'), true);
  await shot('herinnering');
  await pg.click('#bk-h-later'); await w(200);
  is('1 later: weg', await vis('#bk-herinner'), false);
  await pg.reload(); await w(1200);
  is('1 later: blijft weg na herstart', await vis('#bk-herinner'), false);
  await pg.evaluate(() => localStorage.setItem('kh-backup-herinnering', JSON.stringify({dagen: 14, later: ''}))); await pg.reload(); await w(1200);
  is('1 terug na uitstel', await vis('#bk-herinner'), true);
  await pg.goto(U + '#instellingen'); await w(300);
  await pg.selectOption('#bk-interval', '0'); await w(200);
  await pg.goto(U + '#maaltijd'); await w(300);
  is('1 uit: weg', await vis('#bk-herinner'), false);
  await pg.goto(U + '#instellingen'); await w(200); await pg.selectOption('#bk-interval', '14'); await w(200);
  await pg.goto(U + '#maaltijd'); await w(300); is('1 weer aan', await vis('#bk-herinner'), true);
  const dl = pg.waitForEvent('download'); await pg.click('#bk-h-maak'); await dl; await w(400);
  is('1 back-up maken via herinnering: weg', await vis('#bk-herinner'), false);
  is('1 laatste back-up bijgewerkt', (await ls('kh-laatste-backup')).slice(0, 10), await pg.evaluate(() => KH.datum(new Date())));

  // 4. notitie + opslaan
  await pg.goto(U + '#maaltijd'); await w(300);
  const voeg = async (zoek, n) => { await pg.fill('#m-zoek', zoek); await w(400); await pg.click('#m-res li >> nth=0'); await w(300); await pg.selectOption('#s-eenheid', 'g'); await pg.fill('#s-aantal', String(n)); await pg.dispatchEvent('#s-aantal', 'input'); await w(150); await pg.click('#s-ok'); await pg.waitForTimeout(450); await w(300); };
  await voeg('Volkorenbrood', 76);
  await pg.fill('#m-notitie', 'uit eten');
  await pg.reload(); await w(1200);
  is('4 notitie blijft na herstart', await pg.$eval('#m-notitie', e => e.value), 'uit eten');
  await pg.click('[data-moment="Ontbijt"]');
  await pg.fill('#m-tijd', '2026-12-22T08:15');
  await pg.click('#m-opslaan'); await pg.waitForTimeout(450); await w(400);
  let h = await ls('kh-historie');
  is('4 notitie opgeslagen', h[0].notitie, 'uit eten');
  is('4 totaal ongewijzigd', h[0].totaal, 43.3);
  is('4 notitieveld leeg na opslaan', await pg.$eval('#m-notitie', e => e.value), '');
  await pg.goto(U + '#historie'); await w(300);
  await pg.click('#h-lijst details summary'); await w(200);
  is('4 notitie in historie', (await pg.$eval('#h-lijst details', e => e.textContent)).includes('Notitie: uit eten'), true);

  // 2. aanpassen
  await pg.click('[data-haanpas]'); await w(400);
  is('2 naar maaltijd', await pg.evaluate(() => location.hash), '#maaltijd');
  is('2 regels geladen', await pg.$$eval('#m-lijst li', l => l.length), 1);
  is('2 tijd behouden', await pg.$eval('#m-tijd', e => e.value), '2026-12-22T08:15');
  is('2 notitie geladen', await pg.$eval('#m-notitie', e => e.value), 'uit eten');
  is('2 knop', (await pg.$eval('#m-opslaan', e => e.textContent)).trim(), 'Wijziging opslaan');
  is('2 balk zichtbaar', await vis('#m-aanpas'), true);
  await voeg('Pasta', 75);
  await pg.fill('#m-notitie', 'uit eten, gesport');
  await pg.reload(); await w(1200);
  is('2 na herstart nog aanpassen', (await pg.$eval('#m-opslaan', e => e.textContent)).trim(), 'Wijziging opslaan');
  is('2 na herstart tijd behouden', await pg.$eval('#m-tijd', e => e.value), '2026-12-22T08:15');
  await shot('aanpassen');
  await pg.click('#m-opslaan'); await pg.waitForTimeout(450); await w(400);
  h = await ls('kh-historie');
  is('2 geen extra maaltijd', h.length, 1);
  is('2 nieuw totaal', h[0].totaal, 97.3);
  is('2 notitie aangepast', h[0].notitie, 'uit eten, gesport');
  is('2 tijd en moment', [h[0].tijd, h[0].moment], ['2026-12-22T08:15', 'Ontbijt']);
  is('2 knop terug', (await pg.$eval('#m-opslaan', e => e.textContent)).trim(), 'Opslaan in historie');
  const log = await ls('kh-logboek');
  is('2 logboek aangepast', JSON.stringify(log).includes('Maaltijd aangepast'), true);
  // stoppen met aanpassen laat de maaltijd ongewijzigd
  await pg.goto(U + '#historie'); await w(300); await pg.click('#h-lijst details summary'); await w(200);
  await pg.click('[data-haanpas]'); await w(300);
  await pg.click('#m-lijst [data-del="0"]'); await w(200);
  await pg.click('#m-aanpas-stop'); await w(100);
  is('2 stoppen vraagt tweede tik', await pg.$eval('#m-aanpas-stop', e => e.textContent), 'Wijzigingen weggooien? Tik nog een keer');
  await pg.click('#m-aanpas-stop'); await w(300);
  h = await ls('kh-historie');
  is('2 stoppen: historie ongewijzigd', [h.length, h[0].totaal], [1, 97.3]);
  is('2 stoppen: maaltijd leeg', await pg.$$eval('#m-lijst li', l => l.length), 0);
  // deel van de pan aanpassen
  await voeg('Pasta', 300); await pg.click('#d-blok summary'); await pg.fill('#d-pan', '1000'); await pg.fill('#d-portie', '333'); await w(200);
  await pg.click('#m-opslaan'); await pg.waitForTimeout(450); await w(400);
  h = await ls('kh-historie'); const deelM = h.find(m => m.deel);
  is('2 deel opgeslagen', deelM.totaal, 71.9);
  await pg.goto(U + '#historie'); await w(300);
  await pg.click(`[data-haanpas="${deelM.id}"]`).catch(async () => { await pg.$$eval('#h-lijst details', l => l.forEach(d => d.open = true)); await pg.click(`[data-haanpas="${deelM.id}"]`); }); await w(400);
  is('2 deel: pan terug', [await pg.$eval('#d-pan', e => e.value), await pg.$eval('#d-portie', e => e.value)], ['1000', '333']);
  is('2 deel: totaal zelfde', await pg.$eval('#totaal', e => e.textContent), '71,9');
  await pg.click('#m-opslaan'); await pg.waitForTimeout(450); await w(400);
  h = await ls('kh-historie');
  is('2 deel: ongewijzigd opgeslagen', [h.length, h.find(m => m.id === deelM.id).totaal], [2, 71.9]);

  // 3. delen
  await pg.goto(U + '#historie'); await w(300);
  for (const s of ['pdf', 'csv']) {
    const d = pg.waitForEvent('download'); await pg.click('#dl-' + s); const f = await d;
    const p = '/tmp/kh-test/overzicht.' + s; await f.saveAs(p);
    is('3 ' + s + ' naam', /koolhydraten-teller-overzicht-.*\.(pdf|csv)$/.test(f.suggestedFilename()), true);
  }
  is('3 pdf begint', fs.readFileSync('/tmp/kh-test/overzicht.pdf').slice(0, 8).toString(), '%PDF-1.4');
  const csv = fs.readFileSync('/tmp/kh-test/overzicht.csv', 'utf8');
  is('3 csv BOM', csv.charCodeAt(0), 0xFEFF);
  is('3 csv notitie', csv.includes('uit eten, gesport'), true);
  await pg.selectOption('#dl-periode', '7');
  await pg.evaluate(() => { localStorage.setItem('kh-historie', '[]'); lokaal(); });
  await pg.click('#dl-pdf'); await w(300);
  is('3 lege periode melding', await pg.$eval('#melding', e => e.textContent), 'Geen maaltijden in deze periode');

  // smalle schermen
  await pg.evaluate(() => localStorage.setItem('kh-backup-herinnering', JSON.stringify({dagen: 7, later: ''})));
  await pg.evaluate(() => localStorage.setItem('kh-laatste-backup', JSON.stringify('2026-11-01T10:00')));
  for (const bw of [320, 360, 412]) {
    await pg.setViewportSize({ width: bw, height: 700 });
    for (const v of ['maaltijd', 'historie', 'instellingen']) { await pg.goto(U + '#' + v); await w(400); is(bw + ' ' + v + ' geen zijscroll', await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0); if (bw === 360) await shot(v + '-' + bw); }
  }
  console.log(ok + ' goed, ' + fout + ' fout');
  await b.close();
})();
