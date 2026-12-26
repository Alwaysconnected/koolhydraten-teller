const { chromium } = require('./hulp');
const fs = require('fs');
const U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0;
const s = x => String(JSON.stringify(x)).slice(0, 300); const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + (g ? '' : ': ' + s(a) + ' (verwacht ' + s(b) + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 395, height: 820 }, colorScheme: 'dark', acceptDownloads: true });
  const pg = await ctx.newPage();
  const fouten = [];
  pg.on('pageerror', e => fouten.push(e.message)); pg.on('response', r => { if (r.status() >= 400) fouten.push(r.status() + ' ' + r.url()); }); pg.on('console', m => { if (m.type() === 'error') fouten.push(m.text()); });
  const w = t => pg.waitForTimeout(t || 250);
  const SEED = JSON.parse(fs.readFileSync(__dirname + '/seed144.json', 'utf8'));
  await pg.addInitScript(S => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1'); for (const [k, v] of Object.entries(S)) localStorage.setItem(k, JSON.stringify(v)); } }, SEED);
  await pg.goto(U + '#maaltijd'); await w(1500);
  const alles = () => pg.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('kh-')) o[k] = JSON.parse(localStorage.getItem(k)); } return o; });
  // 2. update: oude gegevens (zoals uit 1.38-1.43) worden ongewijzigd ingelezen
  const na = await alles();
  for (const k of ['kh-producten', 'kh-historie', 'kh-gerechten', 'kh-favorieten', 'kh-recent', 'kh-hypoplan', 'kh-plan-hyper', 'kh-profiel', 'kh-logboek', 'kh-backup-herinnering'])
    is('2 bewaard na start: ' + k, k === 'kh-logboek' ? Object.keys(na[k]).includes('2026-12-01') : na[k], k === 'kh-logboek' ? true : SEED[k]);
  is('2 oude hypoplan-tekst zichtbaar', await pg.evaluate(() => { document.getElementById('naar-plan').click(); document.getElementById('hp-kies-hypo').click(); return document.getElementById('hp-tekst').textContent; }), SEED['kh-hypoplan']);
  await pg.click('#hp-terug');
  is('2 historie geladen', await pg.evaluate(() => { location.hash = '#historie'; return document.querySelectorAll('#h-lijst details').length; }), SEED['kh-historie'].length);
  // 1. back-up maken en volledig terugzetten
  await pg.goto(U + '#instellingen'); await w(300);
  const dl = pg.waitForEvent('download'); await pg.click('#bk-maak'); const f = await dl; await f.saveAs('/tmp/kh-test/bk144.json'); await w(300);
  const bk = JSON.parse(fs.readFileSync('/tmp/kh-test/bk144.json', 'utf8'));
  is('1 back-up: producten', bk.producten, SEED['kh-producten']);
  is('1 back-up: maaltijden met notitie', bk.maaltijden, SEED['kh-historie']);
  is('1 back-up: gerechten', bk.gerechten, SEED['kh-gerechten']);
  is('1 back-up: favorieten', bk.favorieten, SEED['kh-favorieten']);
  is('1 back-up: plannen', [bk.hypoplan, bk.plannen.hyper && bk.plannen.hyper.stappen], [SEED['kh-hypoplan'], SEED['kh-plan-hyper'].stappen]);
  is('1 back-up: profiel', bk.profiel.naam, SEED['kh-profiel'].naam);
  is('1 back-up: recent', bk.instellingen && bk.instellingen.recent, SEED['kh-recent']);
  is('1 back-up: herinnering', bk.instellingen && bk.instellingen.backupDagen, 30);
  const voor = await alles();
  // alles wissen (nieuwe telefoon) en terugzetten
  await pg.evaluate(() => { Object.keys(localStorage).filter(k => k.startsWith('kh-')).forEach(k => localStorage.removeItem(k)); });
  await pg.reload(); await w(1200); await pg.goto(U + '#instellingen'); await w(300);
  await pg.setInputFiles('#bk-bestand', '/tmp/kh-test/bk144.json'); await w(400);
  await pg.click('#bk-vervang'); await w(100);
  is('1 terugzetten vraagt tweede tik', (await alles())['kh-producten'] || [], []);
  await pg.click('#bk-vervang'); await w(500);
  const terug = await alles();
  for (const k of ['kh-producten', 'kh-historie', 'kh-gerechten', 'kh-favorieten', 'kh-hypoplan', 'kh-plan-hyper', 'kh-profiel', 'kh-recent', 'kh-backup-herinnering'])
    is('1 hersteld gelijk: ' + k, k === 'kh-backup-herinnering' ? terug[k] && terug[k].dagen : terug[k], k === 'kh-backup-herinnering' ? 30 : voor[k]);
  is('1 logboek hersteld', Object.keys(terug['kh-logboek'] || {}).includes('2026-12-01'), true);
  // terugzetten over bestaande gegevens: veiligheidskopie
  await pg.setInputFiles('#bk-bestand', '/tmp/kh-test/bk144.json'); await w(400);
  await pg.click('#bk-vervang'); await w(100); await pg.click('#bk-vervang'); await w(500);
  is('1 veiligheidskopie bij overschrijven', !!(await alles())['kh-voor-terugzetten'], true);
  // mislukte back-up blijft zichtbaar
  await pg.evaluate(() => localStorage.setItem('kh-backup-mislukt', JSON.stringify({tijd: KH.lokaalVeld(new Date(Date.now() + 60000)), reden: 'test'})));
  await pg.goto(U + '#maaltijd'); await w(100); await pg.goto(U + '#instellingen'); await w(300);
  is('1 mislukt zichtbaar', await pg.$eval('#bk-mislukt', e => !e.hidden), true);
  await pg.evaluate(() => localStorage.removeItem('kh-backup-mislukt'));
  // 3. invoer in het hoeveelheidscherm
  await pg.goto(U + '#maaltijd'); await w(300);
  await pg.fill('#m-zoek', 'Volkoren'); await w(400); await pg.click('#m-res li >> nth=0'); await w(300);
  await pg.selectOption('#s-eenheid', 'g');
  const probeer = async v => { await pg.fill('#s-aantal', v); await pg.dispatchEvent('#s-aantal', 'input'); await w(80); return [await pg.$eval('#s-kh', e => e.textContent), await pg.$eval('#s-ok', e => e.disabled)]; };
  const k1 = await probeer('76,5'), k2 = await probeer('76.5');
  is('3 komma en punt zelfde uitkomst', k1, k2);
  is('3 komma geldig', k1[1], false);
  is('3 leeg', (await probeer(''))[1], true);
  is('3 negatief', (await probeer('-5'))[1], true);
  is('3 letters', (await probeer('abc'))[1], true);
  is('3 twee komma\'s', (await probeer('1,2,3'))[1], true);
  is('3 grens 5000', (await probeer('5000'))[1], false);
  is('3 boven grens', (await probeer('5000,1'))[1], true);
  is('3 klein decimaal geldig', (await probeer('0,5'))[1], false);
  await pg.click('#s-terug');
  // 4. zoeken
  await pg.fill('#m-zoek', 'VOLKOREN'); await w(400);
  is('4 hoofdletters', await pg.$$eval('#m-res li', l => l.length > 0), true);
  await pg.fill('#m-zoek', 'olkore'); await w(400);
  is('4 deel van naam', await pg.$$eval('#m-res li', l => l.length > 0), true);
  await pg.fill('#m-zoek', 'qqqzzz'); await w(400);
  is('4 niets gevonden melding', await pg.$eval('#m-geen', e => !e.hidden), true);
  await pg.fill('#m-zoek', '');
  await pg.goto(U + '#producten'); await w(200); await pg.fill('#p-zoek', 'qqqzzz'); await w(200);
  is('4 producten niets gevonden', await pg.$eval('#p-leeg', e => !e.hidden && e.textContent), 'Geen product gevonden.');
  await pg.fill('#p-zoek', 'APPEL'); await w(200);
  is('4 producten hoofdletters', await pg.$$eval('#p-lijst li', l => l.length), 1);
  await pg.fill('#p-zoek', '');
  // 10. toegankelijkheid: knoppen zonder naam
  for (const v of ['maaltijd', 'producten', 'nieuw', 'historie', 'instellingen']) {
    await pg.goto(U + '#' + v); await w(300);
    const zonder = await pg.$$eval('button, a, input, select, textarea', l => l.filter(e => e.offsetWidth && !e.closest('[hidden]')).filter(e => {
      const naam = (e.getAttribute('aria-label') || '').trim() || (e.textContent || '').trim() || (e.labels && [...e.labels].map(x => x.textContent).join('').trim()) || (e.getAttribute('title') || '') || (e.getAttribute('placeholder') || '');
      return !naam; }).map(e => e.outerHTML.slice(0, 120)));
    is('10 ' + v + ' alles heeft een naam', zonder, []);
  }
  is('geen fouten in console', fouten, []);
  console.log(ok + ' goed, ' + fout + ' fout');
  await b.close();
})();
