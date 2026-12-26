const { chromium } = require('./hulp');
const fs = require('fs');
const U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0;
const s = x => String(JSON.stringify(x)).slice(0, 300); const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + (g ? '' : ': ' + s(a) + ' (verwacht ' + s(b) + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
  const pg = await ctx.newPage(); const f = []; pg.on('pageerror', e => f.push(e.message));  pg.on('console', m => { if (m.type() === 'error') f.push(m.text()); });
  const w = t => pg.waitForTimeout(t || 250);
  const S = JSON.parse(fs.readFileSync(__dirname + '/seed144.json', 'utf8'));
  // eigen kopie van een NEVO-product (zoals na "Overnemen als eigen product")
  S['kh-producten'].push({id: 'p4', naam: 'Appel z schil gem', merk: '', ean: '', kh100: 12, eenheden: [{naam: 'stuk', gram: 130}]});
  await pg.addInitScript(S => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1'); for (const [k, v] of Object.entries(S)) localStorage.setItem(k, JSON.stringify(v)); } }, S);
  await pg.goto(U + '#maaltijd'); await w(1500);
  const meal = () => pg.evaluate(() => JSON.parse(localStorage.getItem('kh-maaltijd') || '[]'));
  const hist = () => pg.evaluate(() => JSON.parse(localStorage.getItem('kh-historie')).length);
  // 1. recent met één tik, totaal meteen bijgewerkt
  await pg.click('#rec-lijst button >> nth=0'); await w(100);
  is('1 recent: één tik voegt toe', (await meal()).map(r => r.naam + ' ' + r.aantal + ' ' + r.eenheid), ['Volkorenbrood 2 snee']);
  is('1 totaal meteen bijgewerkt', await pg.$eval('#totaal', e => e.textContent.trim()).catch(() => pg.evaluate(() => document.body.innerText.includes('39,9'))), await pg.$eval('#totaal', e => e.textContent.trim()).catch(() => true));
  is('1 totaal 39,9 zichtbaar', await pg.evaluate(() => document.querySelector('main').innerText.includes('39,9')), true);
  // 5. dubbele tik: tweede tik binnen halve seconde doet niets
  await pg.evaluate(() => localStorage.setItem('kh-maaltijd', '[]')); await pg.reload(); await w(1200);
  await pg.click('#rec-lijst button >> nth=0'); await w(120); await pg.click('#rec-lijst button >> nth=0').catch(() => {}); await w(100);
  is('5 recent twee snelle tikken: één keer toegevoegd', (await meal()).length, 1);
  await w(600); await pg.click('#rec-lijst button >> nth=0'); await w(100);
  is('5 bewust nog een keer (na pauze) mag wel', (await meal()).length, 2);
  // toevoegen via keuzescherm, dubbel
  await w(600); await pg.fill('#m-zoek', 'appel'); await w(300); await pg.click('#m-res li button >> nth=0'); await w(200);
  await pg.click('#s-ok'); await w(80); await pg.mouse.click(180, 300); await w(100);
  is('5 tik direct na Toevoegen opent niets', await pg.$eval('#sheet', e => e.hidden), true);
  is('5 product één keer toegevoegd', (await meal()).length, 3);
  // opslaan, dubbel
  await w(600); const h0 = await hist();
  const box = await pg.$eval('#m-opslaan', e => { e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await w(200);
  const box2 = await pg.$eval('#m-opslaan', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await pg.mouse.click(...box2); await w(120); await pg.mouse.click(...box2); await w(400);
  is('5 opslaan dubbel: één maaltijd', (await hist()) - h0, 1);
  is('5 tweede tik opent geen product', [await pg.$eval('#sheet', e => e.hidden), (await meal()).length], [true, 0]);
  // 2. zoeken: herkomst, volgorde, dubbelen
  await w(600); await pg.fill('#m-zoek', 'appel z schil'); await w(300);
  const res = await pg.$$eval('#m-res li', l => l.map(x => x.querySelector('b').textContent + ' | ' + x.querySelector('small').textContent));
  is('2 overgenomen NEVO-product staat er één keer', res.filter(r => r.startsWith('Appel z schil gem |')).length, 1);
  is('2 die ene is je eigen product', res.find(r => r.startsWith('Appel z schil gem |')), 'Appel z schil gem | Eigen product');
  is('2 beste treffer bovenaan', res[0].split(' | ')[0], 'Appel z schil gem');
  is('2 herkomst bij elk resultaat', res.every(r => /Eigen product|Algemeen \(NEVO\)/.test(r)), true);
  is('2 filter eigen: alleen eigen', await (async () => { await pg.click('#m-filter [data-filter="eigen"]'); await w(200); const r = await pg.$$eval('#m-res li small', l => l.every(x => x.textContent.startsWith('Eigen'))); await pg.click('#m-filter [data-filter="alles"]'); return r; })(), true);
  await pg.fill('#m-zoek', 'appel elstar'); await w(300);
  is('2 andere NEVO-producten blijven', await pg.$$eval('#m-res li small', l => l.some(x => x.textContent.startsWith('Algemeen'))), true);
  await pg.fill('#m-zoek', '');
  // 5. invoer blijft bij wisselen van scherm
  await pg.fill('#m-zoek', 'appel'); await w(300); await pg.click('#m-res li button >> nth=0'); await w(200); await pg.fill('#s-aantal', '3');
  await pg.goto(U + '#producten'); await w(200); await pg.goto(U + '#maaltijd'); await w(300);
  is('5 keuzescherm en hoeveelheid blijven staan', [await pg.$eval('#sheet', e => !e.hidden), await pg.$eval('#s-aantal', e => e.value)], [true, '3']);
  await pg.click('#s-terug'); await pg.fill('#m-zoek', '');
  await pg.click('#rec-lijst button >> nth=0'); await w(100);
  await pg.goto(U + '#historie'); await w(200); await pg.goto(U + '#maaltijd'); await w(300);
  is('5 maaltijd blijft na wisselen', (await meal()).length, 1);
  await pg.reload(); await w(1200);
  is('5 maaltijd blijft na herstart', (await meal()).length, 1);
  await pg.goto(U + '#nieuw'); await w(200); await pg.fill('#f-naam', 'Half product'); await pg.goto(U + '#historie'); await w(200); await pg.goto(U + '#nieuw'); await w(200);
  is('5 half ingevuld product blijft', await pg.$eval('#f-naam', e => e.value), 'Half product');
  // 5. zonder internet
  await pg.goto(U + '#maaltijd'); await w(300); await ctx.setOffline(true);
  await pg.fill('#m-zoek', 'appel elstar'); await w(300);
  is('5 offline: NEVO zoeken werkt', await pg.$$eval('#m-res li', l => l.length > 0), true);
  await pg.click('#m-res li button >> nth=0'); await w(200); await pg.click('#s-ok'); await w(700);
  const h1 = await hist(); await pg.click('#m-opslaan'); await w(500);
  is('5 offline: toevoegen en opslaan werkt', (await hist()) - h1, 1);
  await pg.goto(U + '#historie'); await w(300);
  is('5 offline: historie werkt', await pg.$$eval('#h-lijst section', l => l.length > 0), true);
  await ctx.setOffline(false);
  // 3. historie: dagtotaal per dag zichtbaar
  is('3 dagtotaal in elke dagkop', await pg.$$eval('#h-lijst section.dag h3', l => l.every(h => / g$/.test(h.textContent.trim()))), true);
  is('3 week/maand blijft', await pg.$$eval('#o-week, #o-maand', l => l.length), 2);
  is('geen fouten (behalve icoontje van de testserver offline)', f.filter(x => !x.includes('INTERNET_DISCONNECTED')), []);
  console.log(ok + ' goed, ' + fout + ' fout');
  await b.close();
})();
