const { chromium } = require('./hulp');
const fs = require('fs');
const U = 'http://127.0.0.1:8099/index.html';
const P = [['Volkorenbrood',57,38,1],['Melk',4.8,250,1],['Banaan',20.1,120,0],['Broccoli gekookt',0.7,200,0],['Rijst gekookt',28,150,0],['Cracker',66.6,1,0],['Suikervrije drank',0,330,0],['Testproduct hoog',99.9,999,0],['Havermout',60,45,1],['Yoghurt naturel',4.2,180,1],['Pasta ongekookt',72,75,0],['Amandelen',9,25,0]];
let ok = 0, fout = 0;
const is = (n, a, b) => { const g = a === b; g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + ': ' + JSON.stringify(a) + (g ? '' : ' (verwacht ' + JSON.stringify(b) + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 395, height: 820 }, colorScheme: 'dark', acceptDownloads: true });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  const w = t => pg.waitForTimeout(t || 250);
  const ls = k => pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
  // bestaand eigen product en maaltijd van "gebruiker" (mag niet verloren gaan)
  await pg.addInitScript(() => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1'); localStorage.setItem('kh-producten', JSON.stringify([{id: 'eigen1', naam: 'Mijn eigen brood', merk: '', ean: '', kh100: 45, eenheden: []}])); } });
  await pg.goto(U + '#maaltijd'); await w(1500);

  // 1. producten via formulier
  for (const [n, k, g] of P) {
    await pg.goto(U + '#nieuw'); await w(300);
    await pg.fill('#f-naam', n); await pg.fill('#f-merk', 'Testmerk'); await pg.fill('#f-kh', String(k).replace('.', ',')); await pg.fill('#f-portie', String(g));
    await pg.click('#f-controleer'); await w(300);
    await pg.click('#c-ok'); await w(300);
  }
  const prod = await ls('kh-producten');
  is('12 testproducten + eigen product', prod.length, 13);
  is('eigen product nog aanwezig', prod.some(p => p.id === 'eigen1'), true);
  const portieKh = n => { const p = prod.find(x => x.naam === n); return pg.evaluate(([p]) => KH.rond(KH.kh(p, 1, 'portie')), [p]); };
  const verw = {Volkorenbrood: 21.7, Melk: 12, Banaan: 24.1, 'Broccoli gekookt': 1.4, 'Rijst gekookt': 42, Cracker: 0.7, 'Suikervrije drank': 0, 'Testproduct hoog': 998, Havermout: 27, 'Yoghurt naturel': 7.6, 'Pasta ongekookt': 54, Amandelen: 2.3};
  for (const [n] of P) is('portie ' + n, await portieKh(n), verw[n]);

  // 2. favorieten
  await pg.goto(U + '#producten'); await w(400);
  for (const [n, , , f] of P) if (f) { const id = prod.find(x => x.naam === n).id; await pg.click(`[data-ster="${id}"]`); await w(150); }
  await pg.reload(); await w(1200); await pg.goto(U + '#producten'); await w(300);
  await pg.click('[data-pf="fav"]'); await w(300);
  const favNamen = await pg.$$eval('#p-lijst li b', l => l.map(x => x.textContent).sort());
  is('favorieten na herstart', favNamen.join(','), 'Havermout,Melk,Volkorenbrood,Yoghurt naturel');
  // favoriet uit: product blijft
  const yid = prod.find(x => x.naam === 'Yoghurt naturel').id;
  await pg.click(`[data-ster="${yid}"]`); await w(200);
  is('favoriet weg, product blijft', (await ls('kh-producten')).some(p => p.id === yid), true);
  await pg.click('[data-pf="alles"]'); await w(200); await pg.click(`[data-ster="${yid}"]`); await w(200);
  // sorteren
  await pg.click('#p-sort'); await w(200);
  const za = await pg.$$eval('#p-lijst li b', l => l.map(x => x.textContent));
  await pg.click('#p-sort'); await w(200);
  const az = await pg.$$eval('#p-lijst li b', l => l.map(x => x.textContent));
  is('sorteren A-Z/Z-A', JSON.stringify(az.slice().reverse()), JSON.stringify(za));

  // 3. maaltijden
  const voeg = async (n, g) => {
    await pg.goto(U + '#maaltijd'); await w(200);
    await pg.fill('#m-zoek', n); await w(400);
    const li = pg.locator('#m-res li', { hasText: 'Eigen product' }).first();
    await li.click(); await w(250);
    await pg.selectOption('#s-eenheid', 'g'); await pg.fill('#s-aantal', String(g)); await pg.dispatchEvent('#s-aantal', 'input'); await w(150);
    await pg.click('#s-ok'); await pg.waitForTimeout(450); await w(250);
  };
  const totaal = () => pg.textContent('#totaal').then(t => t.trim());
  const leeg = async () => { await pg.evaluate(() => { localStorage.removeItem('kh-maaltijd'); }); };
  const sla = async (moment) => { await pg.click(`[data-moment="${moment}"]`); await w(100); await pg.click('#m-opslaan'); await pg.waitForTimeout(450); await w(400); };
  await voeg('Volkorenbrood', 38); await voeg('Melk', 250); await voeg('Banaan', 120);
  is('M01 totaal', await totaal(), '57,8');
  is('M01 aantal producten', /3 producten/.test(await pg.textContent('#m-aantal')), true);
  // als gerecht
  await pg.click('#m-gerecht'); await w(300); await pg.fill('#g-naam', 'Testontbijt'); await pg.click('#g-bewaar'); await w(300);
  is('gerecht opgeslagen', ((await ls('kh-gerechten')) || []).some(g => g.naam === 'Testontbijt'), true);
  await sla('Ontbijt');
  is('maaltijd leeg na opslaan', await totaal(), '0');
  await voeg('Broccoli gekookt', 200); await voeg('Rijst gekookt', 150);
  is('M02 totaal', await totaal(), '43,4'); await sla('Lunch');
  await voeg('Cracker', 1); await voeg('Cracker', 1); await voeg('Cracker', 1);
  is('M03 totaal (niet 2,1)', await totaal(), '2'); 
  const crackers = await pg.$$eval('#m-lijst li', l => l.map(x => x.querySelector('.kh').textContent.trim()));
  is('M03 per cracker', crackers.join('|'), '0,7 g|0,7 g|0,7 g');
  await pg.click('#leeg'); await w(200); await pg.click('#leeg'); await w(300);
  await voeg('Suikervrije drank', 330); is('M04 totaal', await totaal(), '0');
  await pg.click('#leeg'); await w(200); await pg.click('#leeg'); await w(300);
  await voeg('Testproduct hoog', 999); is('M05 totaal', await totaal(), '998');
  const ring = await pg.evaluate(() => { const g = document.querySelector('.getal b').getBoundingClientRect(), r = document.querySelector('.ring').getBoundingClientRect(); return g.width < r.width * 0.8; });
  is('M05 past in cirkel', ring, true);
  await pg.screenshot({ path: '/tmp/kh-test/t/plan-m05.png' });
  await pg.click('#leeg'); await w(200); await pg.click('#leeg'); await w(300);
  await voeg('Havermout', 45); is('Tussendoor totaal', await totaal(), '27'); await sla('Tussendoor');
  // brood 76 g -> recent onthoudt
  await voeg('Volkorenbrood', 76); is('brood 76 g', await totaal(), '43,3');
  await pg.click('#leeg'); await w(200); await pg.click('#leeg'); await w(300);

  is('Leegmaken-knop heeft weer zijn tekst', (await pg.textContent('#leeg')).trim(), 'Leegmaken');
  // 4. historie
  await pg.goto(U + '#historie'); await w(500);
  const dag = await pg.$eval('#h-lijst .dag h3', h => h.textContent);
  is('dagtotaal historie', /128,2 g/.test(dag), true);
  const momenten = await pg.$$eval('#h-lijst .dag summary', l => l.map(x => x.textContent));
  is('3 maaltijden met moment', momenten.length === 3 && momenten.some(m => /Ontbijt/.test(m)) && momenten.some(m => /Lunch/.test(m)) && momenten.some(m => /Tussendoor/.test(m)), true);
  const log = await pg.textContent('#h-log');
  is('logboek: product toegevoegd + maaltijd opgeslagen', /Product toegevoegd/.test(log) && /Maaltijd opgeslagen/.test(log), true);

  // 5. recent na herstart
  await pg.reload(); await w(1200); await pg.goto(U + '#maaltijd'); await w(300);
  const rec = await pg.$$eval('#rec-lijst li', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
  console.log('     recent:', rec.join(' | '));
  is('recent max 5, geen dubbele', rec.length <= 5 && new Set(rec.map(r => r.split(' ')[0])).size === rec.length, true);
  is('brood onthoudt 76 g', rec.some(r => /Volkorenbrood/.test(r) && /76 g/.test(r)), true);

  // 6. gerecht: naam wijzigen, toevoegen, verwijderen annuleren
  await pg.goto(U + '#producten'); await w(300);
  const gid = (await ls('kh-gerechten')).find(g => g.naam === 'Testontbijt').id;
  await pg.click(`[data-gnaam="${gid}"]`); await w(150); await pg.fill(`[data-gnaamrij="${gid}"] input`, 'Testontbijt 2'); await pg.click(`[data-gnaamok="${gid}"]`); await w(200);
  is('gerecht hernoemd', (await ls('kh-gerechten')).find(g => g.id === gid).naam, 'Testontbijt 2');
  await pg.click(`[data-ggebruik="${gid}"]`); await w(400);
  is('gerecht in maaltijd', await totaal(), '57,8');
  await pg.click('#leeg'); await w(200); await pg.click('#leeg'); await w(300);
  await pg.goto(U + '#producten'); await w(300);
  await pg.click(`[data-gwis="${gid}"]`); await w(3500);
  is('verwijderen geannuleerd (1 tik, wachten)', (await ls('kh-gerechten')).some(g => g.id === gid), true);

  // 7. back-up, extra product, terugzetten
  await pg.goto(U + '#instellingen'); await w(300);
  const [d1] = await Promise.all([pg.waitForEvent('download'), pg.click('#bk-maak')]);
  const bk = '/tmp/kh-test/t/dl/backup.json'; await d1.saveAs(bk);
  const laatst = await pg.textContent('#bk-laatst');
  is('laatste back-up getoond', /Laatste (geslaagde )?back-up/.test(laatst) && !/nog geen/.test(laatst), true);
  await pg.evaluate(() => { const p = JSON.parse(localStorage.getItem('kh-producten')); p.push({id: 'extra', naam: 'Extra product', merk: '', ean: '', kh100: 10, eenheden: []}); localStorage.setItem('kh-producten', JSON.stringify(p)); });
  await pg.reload(); await w(1200); await pg.goto(U + '#instellingen'); await w(300);
  await pg.setInputFiles('#bk-bestand', bk); await w(500);
  is('samenvatting voor vervangen', /Die worden vervangen/.test(await pg.textContent('#bk-nu')), true);
  await pg.click('#bk-vervang'); await w(200);
  is('1 tik vervangt nog niet', (await ls('kh-producten')).some(p => p.id === 'extra'), true);
  await pg.click('#bk-vervang'); await w(800);
  const na = await ls('kh-producten');
  is('na terugzetten 13 producten, extra weg', na.length === 13 && !na.some(p => p.id === 'extra'), true);
  is('favorieten behouden', ((await ls('kh-favorieten')) || []).length, 4);
  is('gerechten behouden', ((await ls('kh-gerechten')) || []).length, 1);
  is('historie behouden', ((await ls('kh-historie')) || []).length, 3);
  is('veiligheidskopie gemaakt', !!(await pg.evaluate(() => localStorage.getItem('kh-voor-terugzetten'))), true);

  // 8. export + dubbel importeren
  await pg.goto(U + '#instellingen'); await w(300);
  const [d2] = await Promise.all([pg.waitForEvent('download'), pg.click('#bk-exp-p')]);
  const ex = '/tmp/kh-test/t/dl/export.json'; await d2.saveAs(ex);
  await pg.setInputFiles('#bk-bestand', ex); await w(500);
  is('import zelfde export: 0 nieuw', /0 producten en 0 gerechten/.test(await pg.textContent('#bk-samenvatting')), true);
  is('Toevoegen-knop uit', await pg.isDisabled('#bk-vervang'), true);
  await pg.click('#bk-annuleer').catch(()=>{}); await w(200);

  // 9. foutieve invoer
  fs.writeFileSync('/tmp/kh-test/t/dl/kapot.json', '{kapot');
  await pg.setInputFiles('#bk-bestand', '/tmp/kh-test/t/dl/kapot.json'); await w(400);
  is('kapot bestand: melding', ((await pg.textContent('#bk-fout')) || '').length > 10, true);
  is('kapot bestand: niets veranderd', (await ls('kh-producten')).length, 13);
  await pg.goto(U + '#nieuw'); await w(300);
  const fouten = async (naam, kh, portie) => { await pg.fill('#f-naam', naam); await pg.fill('#f-kh', kh); await pg.fill('#f-portie', portie); await pg.click('#f-controleer'); await w(250); const t = await pg.textContent('#f-fout'); return t.trim(); };
  is('lege naam', (await fouten('', '50', '')).length > 0, true);
  is('KH boven 100', (await fouten('X', '101', '')).length > 0, true);
  is('negatieve KH', (await fouten('X', '-5', '')).length > 0, true);
  is('letters als KH', (await fouten('X', 'abc', '')).length > 0, true);
  is('portie 0 g', (await fouten('X', '50', '0')).length > 0, true);
  is('niets opgeslagen bij fouten', (await ls('kh-producten')).length, 13);
  await pg.click('#f-annuleer'); await w(200);
  await pg.goto(U + '#maaltijd'); await w(200);
  await pg.fill('#m-zoek', 'Volkorenbrood'); await w(400);
  await pg.locator('#m-res li', { hasText: 'Eigen product' }).first().click(); await w(250);
  await pg.selectOption('#s-eenheid', 'g');
  for (const [v, n] of [['-10', 'negatieve hoeveelheid'], ['0', 'hoeveelheid 0'], ['abc', 'letters'], ['6000', 'extreem groot']]) { await pg.fill('#s-aantal', v); await pg.dispatchEvent('#s-aantal', 'input'); await w(100); is(n + ': Toevoegen uit', await pg.isDisabled('#s-ok'), true); }
  await pg.goBack().catch(()=>{}); await w(300);

  // 10. layout: horizontaal schuiven per scherm
  for (const bw of [320, 360, 412]) {
    await pg.setViewportSize({ width: bw, height: 780 });
    const over = [];
    for (const v of ['maaltijd', 'producten', 'nieuw', 'historie', 'instellingen']) { await pg.goto(U + '#' + v); await w(300); const s = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (s > 0) over.push(v + ' +' + s); }
    is('geen horizontaal schuiven op ' + bw + ' px', over.join(','), '');
  }
  console.log(`\n${ok} goed, ${fout} fout`);
  await b.close();
})();
