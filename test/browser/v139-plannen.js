const { chromium } = require('./hulp');
const U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0;
const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + ': ' + JSON.stringify(a) + (g ? '' : ' (verwacht ' + JSON.stringify(b) + ')')); };
const OUD = '1. Meet je bloedsuiker\n2. Neem 4 tabletjes druivensuiker\n\n3. Na 15 minuten opnieuw meten\nBellen: 0612345678';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 395, height: 820 }, colorScheme: 'dark', acceptDownloads: true });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  const w = t => pg.waitForTimeout(t || 250);
  const ls = k => pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
  await pg.addInitScript(([OUD]) => { if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1');
    localStorage.setItem('kh-producten', JSON.stringify([{id: 'eigen1', naam: 'Mijn eigen brood', merk: '', ean: '', kh100: 45, eenheden: []}]));
    localStorage.setItem('kh-hypoplan', JSON.stringify(OUD)); } }, [OUD]);
  await pg.goto(U + '#maaltijd'); await w(1500);
  const vis = sel => pg.$eval(sel, e => !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'));
  const shot = async n => pg.screenshot({ path: '/tmp/kh-test/' + n + '.png' });

  // 13. bestaand vrijetekstplan blijft
  await pg.click('#m-hypoplan').catch(async () => { await pg.click('#naar-plan'); await pg.click('#hp-kies-hypo'); });
  await w(300);
  if (await pg.$eval('#hplan', e => e.hidden)) { await pg.click('#naar-plan'); await w(200); await pg.click('#hp-kies-hypo'); await w(200); }
  is('13 oude tekst zichtbaar', await pg.$eval('#hp-tekst', e => e.textContent), OUD);
  is('13 knop omzetten', await pg.$eval('#hp-bewerk', e => e.textContent), 'Omzetten naar stappen');
  is('13 geen invoervelden in weergave', await vis('#hp-schrijf'), false);
  await shot('1-oud');
  // 14. omzetten: voorstel, annuleren laat oude tekst staan
  await pg.click('#hp-bewerk'); await w(300);
  is('14 voorstel stappen', await pg.$$eval('#hp-lijst textarea', l => l.map(t => t.value)), ['Meet je bloedsuiker', 'Neem 4 tabletjes druivensuiker', 'Na 15 minuten opnieuw meten', 'Bellen: 0612345678']);
  is('14 oude tekst ter controle', await pg.$eval('#hp-orig-tekst', e => e.textContent), OUD);
  await shot('2-omzetten');
  await pg.click('#hp-annuleer'); await w(300);
  is('14 annuleren: oude tekst ongewijzigd', await ls('kh-hypoplan'), OUD);
  is('14 annuleren: geen stappenplan', await ls('kh-plan-hypo'), null);
  // omzetten: laatste stap naar contact
  await pg.click('#hp-bewerk'); await w(300);
  await pg.click('#hp-lijst li:nth-child(4) [data-hp=weg]'); await w(100); await pg.click('#hp-lijst li:nth-child(4) [data-hp=weg]'); await w(100);
  await pg.fill('#hp-naam', 'Diabetesverpleegkundige'); await pg.fill('#hp-tel', '06 12 34 56 78');
  await pg.click('#hp-opslaan'); await w(200);
  is('14 eerst bevestigen', await pg.$eval('#hp-opslaan', e => e.textContent), 'Oude tekst vervangen? Tik nog een keer');
  is('14 nog niet opgeslagen', await ls('kh-plan-hypo'), null);
  await pg.click('#hp-opslaan'); await w(300);
  const hypo = await ls('kh-plan-hypo');
  is('14 omgezet', hypo && hypo.stappen, ['Meet je bloedsuiker', 'Neem 4 tabletjes druivensuiker', 'Na 15 minuten opnieuw meten']);
  is('7 contact', hypo && [hypo.naam, hypo.tel], ['Diabetesverpleegkundige', '06 12 34 56 78']);
  is('5 laatst aangepast vandaag', hypo && hypo.gewijzigd, await pg.evaluate(() => KH.datum(new Date())));
  is('oude sleutel = tekstvorm', await ls('kh-hypoplan'), '1. Meet je bloedsuiker\n2. Neem 4 tabletjes druivensuiker\n3. Na 15 minuten opnieuw meten\n\nContact: Diabetesverpleegkundige, 06 12 34 56 78');
  is('weergave genummerd', await pg.$$eval('#hp-stappen li', l => l.length), 3);
  is('8 belknop', await pg.$eval('#hp-bel', e => e.getAttribute('href')), 'tel:0612345678');
  is('contact zichtbaar', await vis('#hp-contact'), true);
  is('5 gecontroleerd niet ingevuld', (await pg.$eval('#hp-data', e => e.textContent)).includes('Laatst gecontroleerd: nog niet ingevuld'), true);
  await shot('3-hypo-weergave');

  // 2. nieuw hyperplan, 3 meerdere stappen
  await pg.click('#hp-kies-hyper'); await w(200);
  is('hyper leeg', await vis('#hp-leeg'), true);
  is('hyper geen contact', await vis('#hp-contact'), false);
  await pg.click('#hp-bewerk'); await w(200);
  is('3 lege velden', await pg.$$eval('#hp-lijst textarea', l => l.length), 3);
  const ta = i => '#hp-lijst li:nth-child(' + i + ') textarea';
  await pg.fill(ta(1), 'Stap A'); await pg.fill(ta(2), 'Stap B'); await pg.fill(ta(3), 'Stap C');
  await pg.click('#hp-stap-erbij'); await w(100); await pg.fill(ta(4), 'Stap D');
  await pg.click('#hp-vandaag');
  await shot('4-hyper-bewerk');
  await pg.click('#hp-opslaan'); await w(300);
  let hy = await ls('kh-plan-hyper');
  is('2 hyper opgeslagen', hy && hy.stappen, ['Stap A', 'Stap B', 'Stap C', 'Stap D']);
  is('5 gecontroleerd vandaag', hy && hy.gecontroleerd, await pg.evaluate(() => KH.datum(new Date())));
  is('3 hypo niet beïnvloed', (await ls('kh-plan-hypo')).stappen.length, 3);
  // 4 wijzigen, 5 verwijderen, 6 volgorde
  await pg.click('#hp-bewerk'); await w(200);
  await pg.fill(ta(2), 'Stap B gewijzigd');
  await pg.click('#hp-lijst li:nth-child(3) [data-hp=weg]'); await w(100); await pg.click('#hp-lijst li:nth-child(3) [data-hp=weg]'); await w(100);
  await pg.click('#hp-lijst li:nth-child(3) [data-hp=op]'); await w(100);
  await pg.click('#hp-opslaan'); await w(300);
  hy = await ls('kh-plan-hyper');
  is('4/5/6 wijzigen, verwijderen, volgorde', hy.stappen, ['Stap A', 'Stap D', 'Stap B gewijzigd']);
  // 10 annuleren met wijzigingen vraagt bevestiging
  await pg.click('#hp-bewerk'); await w(200);
  await pg.fill(ta(1), 'Niet bewaren');
  await pg.click('#hp-annuleer'); await w(150);
  is('10 bevestiging gevraagd', await pg.$eval('#hp-annuleer', e => e.textContent), 'Weggooien? Tik nog een keer');
  is('10 nog in bewerkmodus', await vis('#hp-schrijf'), true);
  await pg.click('#hp-annuleer'); await w(200);
  is('10 geannuleerd', (await ls('kh-plan-hyper')).stappen[0], 'Stap A');
  is('10 knoptekst terug', await pg.$eval('#hp-annuleer', e => e.textContent), 'Annuleren');
  // wisselen tijdens bewerken met wijzigingen
  await pg.click('#hp-bewerk'); await w(200); await pg.fill(ta(1), 'X');
  await pg.click('#hp-kies-hypo'); await w(150);
  is('wissel tijdens bewerken vraagt eerst', await vis('#hp-schrijf'), true);
  await pg.click('#hp-annuleer'); await w(200);
  is('na bevestigen hyper zonder X', (await ls('kh-plan-hyper')).stappen[0], 'Stap A');
  // annuleren zonder wijzigingen: meteen terug
  await pg.click('#hp-bewerk'); await w(200); await pg.click('#hp-annuleer'); await w(200);
  is('annuleren zonder wijziging direct', await vis('#hp-lezen'), true);

  // 11/12 herstart, laatst bekeken tabblad
  await pg.click('#hp-kies-hyper'); await w(100);
  await pg.reload(); await w(1200);
  await pg.click('#naar-plan'); await w(300);
  is('12 laatst bekeken tab', await pg.$eval('#hp-kies-hyper', e => e.getAttribute('aria-pressed')), 'true');
  is('11 plan meteen zichtbaar', await pg.$$eval('#hp-stappen li', l => l.map(x => x.textContent)), ['Stap A', 'Stap D', 'Stap B gewijzigd']);
  await pg.click('#hp-kies-hypo'); await w(150);
  is('12 één tik naar hypo', await pg.$$eval('#hp-stappen li', l => l.length), 3);
  await pg.click('#hp-terug'); await w(200);

  // 15/16 back-up en terugzetten
  const snap = await pg.evaluate(() => JSON.stringify(KH.maakBackup(verzamel(), new Date(), 'test')));
  const bk = JSON.parse(snap);
  is('15 back-up hypo stappen', bk.plannen.hypo.stappen.length, 3);
  is('15 back-up hyper contr', !!bk.plannen.hyper.gecontroleerd, true);
  is('15 back-up tekst voor oude versies', bk.hypoplan.startsWith('1. Meet je bloedsuiker'), true);
  // wijzig plan, zet back-up terug
  await pg.evaluate(() => { localStorage.setItem('kh-plan-hyper', JSON.stringify({stappen: ['Anders'], naam: '', tel: '', gewijzigd: '', gecontroleerd: ''})); });
  await pg.goto(U + '#instellingen'); await w(400);
  await pg.setInputFiles('#bk-bestand', { name: 'koolhydraten-teller-backup.json', mimeType: 'application/json', buffer: Buffer.from(snap) }); await w(400);
  is('16 samenvatting noemt plannen', (await pg.$eval('#bk-samenvatting', e => e.textContent)).includes('hypoplan en hyperplan'), true);
  await pg.click('#bk-vervang'); await w(100); await pg.click('#bk-vervang'); await w(400);
  hy = await ls('kh-plan-hyper');
  is('16 terugzetten stappen', hy && hy.stappen, ['Stap A', 'Stap D', 'Stap B gewijzigd']);
  is('16 terugzetten contact hypo', (await ls('kh-plan-hypo')).naam, 'Diabetesverpleegkundige');
  // oude back-up (alleen tekst) met dezelfde tekst laat stappenplan staan
  await pg.evaluate(() => planUitBackup('hypo', null, localStorage.getItem('kh-hypoplan') && JSON.parse(localStorage.getItem('kh-hypoplan'))));
  is('oude back-up zelfde tekst: stappen blijven', (await ls('kh-plan-hypo')).stappen.length, 3);
  await pg.evaluate(() => planUitBackup('hypo', null, 'Andere oude tekst'));
  is('oude back-up andere tekst: wordt vrije tekst', [await ls('kh-plan-hypo'), await ls('kh-hypoplan')], [null, 'Andere oude tekst']);
  is('20 eigen product blijft', (await ls('kh-producten')).some(p => p.id === 'eigen1'), true);

  // 9 belknop zonder nummer verborgen, contact weg als leeg
  await pg.evaluate(() => planBewaar('hyper', KH.schoonPlanObj({stappen: ['A'], naam: 'Alleen naam'})));
  await pg.goto(U + '#maaltijd'); await w(300); await pg.click('#naar-plan'); await w(200); await pg.click('#hp-kies-hyper'); await w(200);
  is('alleen naam: geen belknop', await vis('#hp-bel'), false);
  is('alleen naam: contact zichtbaar', await vis('#hp-contact'), true);

  // 19 berekening ongewijzigd
  is('19 berekening', await pg.evaluate(() => KH.rond(57 * 76 / 100)), 43.3);

  // 18 smalle schermen: geen horizontaal scrollen, knoppen in beeld
  await pg.evaluate(() => planBewaar('hypo', KH.schoonPlanObj({stappen: ['Meet je bloedsuiker met de meter en schrijf de waarde op in het logboek van je pomp-app', 'Neem 4 tabletjes druivensuiker', 'Wacht 15 minuten'], naam: 'Diabetesverpleegkundige Ziekenhuis Noord', tel: '+31 (0)20 123 45 67', gewijzigd: '2026-12-21', gecontroleerd: '2026-12-21'})));
  for (const bw of [320, 360, 412]) {
    await pg.setViewportSize({ width: bw, height: 640 }); await w(200);
    await pg.click('#hp-kies-hyper'); await w(100); await pg.click('#hp-kies-hypo'); await w(200);
    const brd = () => pg.$eval('#hplan .s-inhoud', e => e.scrollWidth - e.clientWidth);
    is(bw + ' weergave geen zijscroll', await brd(), 0);
    await shot('5-weergave-' + bw);
    await pg.click('#hp-bewerk'); await w(200);
    is(bw + ' bewerk geen zijscroll', await brd(), 0);
    const balk = await pg.$eval('#hp-opslaan', e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; });
    is(bw + ' Opslaan in beeld bovenaan', balk, true);
    await pg.$eval('#hplan .s-inhoud', e => e.scrollTop = 99999); await w(150);
    is(bw + ' Opslaan in beeld onderaan', await pg.$eval('#hp-opslaan', e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }), true);
    await shot('6-bewerk-' + bw);
    await pg.click('#hp-annuleer'); await w(200);
  }
  console.log(ok + ' goed, ' + fout + ' fout');
  await b.close();
})();
