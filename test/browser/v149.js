// 1.49: back-updatum pas na bevestiging, volle opslag, terugzetten helemaal of niet, ongedaan maken, lege koolhydraatwaarde
const { chromium } = require('./hulp');
const fs = require('fs'), U = 'http://127.0.0.1:8099/index.html';
let ok = 0, fout = 0; const is = (n, a, b) => { const g = JSON.stringify(a) === JSON.stringify(b); g ? ok++ : fout++; console.log((g ? 'OK  ' : 'FOUT') + ' ' + n + (g ? '' : ': ' + String(JSON.stringify(a)).slice(0, 300) + ' (verwacht ' + String(JSON.stringify(b)).slice(0, 300) + ')')); };
const S = JSON.parse(fs.readFileSync(__dirname + '/seed144.json', 'utf8'));
(async () => {
  const b = await chromium.launch();
  const open = async (seed, app, w = 395) => {
    const p = await (await b.newContext({ viewport: { width: w, height: 800 } })).newPage(); p.f = []; p.on('pageerror', e => p.f.push(e.message));
    await p.addInitScript(([S, app]) => {
      if (!localStorage.getItem('seed')) { localStorage.setItem('seed', '1'); for (const [k, v] of Object.entries(S)) localStorage.setItem(k, JSON.stringify(v)); }
      if (!app) return;
      const P = nm => new Proxy({}, { get: (t, k) => k === 'then' ? undefined : async o => { if (nm === 'Filesystem' && k === 'writeFile') window.BK = o.data; if (nm === 'Share' && window.DEEL) throw new Error(window.DEEL); return {}; } });
      window.Capacitor = { isNativePlatform: () => true, registerPlugin: P, Plugins: {} };
    }, [seed, app]);
    await p.goto(U + '#instellingen'); await p.waitForTimeout(900); return p;
  };
  const ls = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k), w = (p, t = 300) => p.waitForTimeout(t);
  const kies = async (p, o) => { await p.setInputFiles('#bk-bestand', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)) }); await w(p); };
  const terug = async (p, o) => { await kies(p, o); await p.click('#bk-vervang'); await p.click('#bk-vervang'); await w(p, 500); };
  const data = p => p.evaluate(() => { const r = {}; Object.keys(localStorage).filter(k => /producten|historie|favorieten|gerechten|plan|profiel|recent|herinnering/.test(k)).sort().forEach(k => r[k] = localStorage.getItem(k)); return r; });
  // zoveel vullen dat er minder dan een paar tekens over zijn
  const vul = p => p.evaluate(() => { let s = 'x'.repeat(100000); for (let i = 0; s; i++) try { localStorage.setItem('vul' + i, s); } catch (e) { s = s.slice(0, s.length >> 1); } });

  // C1
  { const p = await open(S, true, 320);
    await p.evaluate(() => window.DEEL = 'Share canceled'); await p.click('#bk-maak'); await w(p); is('deelmenu gesloten: geen vraag, geen datum', [await p.isVisible('#bk-vraag'), await ls(p, 'kh-laatste-backup')], [false, null]);
    await p.evaluate(() => window.DEEL = 'schijf vol'); await p.click('#bk-maak'); await w(p); is('fout: geen datum, wel gemeld', [await p.isVisible('#bk-vraag'), await ls(p, 'kh-laatste-backup'), await p.isVisible('#bk-mislukt')], [false, null, true]);
    await p.evaluate(() => window.DEEL = ''); await p.click('#bk-maak'); await w(p); is('gedeeld: eerst de vraag, nog geen datum', [await p.isVisible('#bk-vraag'), await ls(p, 'kh-laatste-backup')], [true, null]);
    const r = await p.locator('#bk-vraag').boundingBox(); is('vraag past op 320', r.x >= 0 && r.x + r.width <= 320, true); await p.screenshot({ path: '/tmp/kh-test/v149-vraag.png' });
    await p.click('#bk-vraag-nee'); await w(p); is('nee: geen datum, fout blijft staan', [await ls(p, 'kh-laatste-backup'), await p.isVisible('#bk-mislukt')], [null, true]);
    await p.click('#bk-maak'); await w(p); await p.click('#bk-vraag-ja'); await w(p); is('ja: datum vandaag, fout weg', [String(await ls(p, 'kh-laatste-backup')).slice(0, 10), await p.isVisible('#bk-mislukt'), await p.isVisible('#bk-vraag')], ['2026-12-26', false, false]);
    is('logboek één keer', Object.values(await ls(p, 'kh-logboek')).flat().filter(x => x.soort === 'Back-up gemaakt').length, 1); is('geen fouten', p.f, []);
    // heen en terug, en ongedaan maken
    const bk = await p.evaluate(() => window.BK), q = await open({ 'kh-producten': [{ id: 'oud', naam: 'Oud product', kh100: 5, eenheden: [] }] }, false), voor = await data(q);
    await terug(q, bk); const na = await data(q); for (const k of ['kh-producten', 'kh-historie', 'kh-favorieten', 'kh-gerechten', 'kh-plan-hyper', 'kh-recent', 'kh-profiel']) is('teruggezet: ' + k, JSON.parse(na[k]), S[k]);
    is('balk ongedaan', [await q.isVisible('#ongedaan'), await q.textContent('#og-tekst')], [true, 'Back-up teruggezet']); await q.screenshot({ path: '/tmp/kh-test/v149-ongedaan.png' });
    await q.click('#og-knop'); await w(q); is('ongedaan: alles precies als eerst', await data(q), voor); await q.goto(U + '#producten'); is('ongedaan: ook op het scherm', /Oud product/.test(await q.innerText('#p-lijst')), true);
    await q.goto(U + '#instellingen'); await terug(q, bk); await q.goto(U + '#producten'); await q.click('[data-ster="p2"]'); await w(q); is('zelf iets bewaard: ongedaan verdwijnt', await q.isVisible('#ongedaan'), false);
    // export toevoegen en ongedaan
    await q.goto(U + '#instellingen'); const e = { ...JSON.parse(bk), export: true, producten: [{ id: 'exp', naam: 'Uit export', kh100: 7, eenheden: [] }], gerechten: [] }, v2 = await data(q);
    await kies(q, e); await q.click('#bk-vervang'); await w(q); is('export toegevoegd', (await ls(q, 'kh-producten')).length, 4); await q.click('#og-knop'); await w(q); is('export ongedaan', await data(q), v2);
    // C3
    const leeg = JSON.parse(bk); leeg.producten[0].kh100 = null; leeg.producten[1].kh100 = ''; leeg.producten[2].kh100 = 0; await kies(q, leeg);
    is('lege waarde overgeslagen en gemeld', /1 producten.*2 onbruikbare regels/.test(await q.textContent('#bk-samenvatting')), true); await q.click('#bk-vervang'); await q.click('#bk-vervang'); await w(q); is('echte 0 blijft', (await ls(q, 'kh-producten')).map(x => [x.id, x.kh100]), [['p3', 0]]);
    is('geen fouten 2', q.f, []); }

  // C2: volle opslag
  { const p = await open(S, false), voor = await data(p); await vul(p); const melding = () => p.textContent('#melding');
    await p.goto(U + '#producten'); await p.click('[data-pgebruik="p1"]'); await p.click('#s-ok'); await w(p, 700); await p.click('#m-opslaan'); await w(p);
    is('vol: maaltijd niet opgeslagen en gemeld', [/opslag is vol/.test(await melding()), (await ls(p, 'kh-historie')).length, await p.isVisible('#m-lijst li')], [true, 2, true]);
    await p.goto(U + '#historie'); is('vol: ook niet in Historie op het scherm', (await p.$$('#h-lijst details')).length, 2);
    await p.goto(U + '#producten'); await p.click('[data-ster="p2"]'); await w(p); is('vol: favoriet niet gezet', [/opslag is vol/.test(await melding()), await p.getAttribute('[data-ster="p2"]', 'aria-pressed')], [true, 'false']);
    await p.click('#naar-plan'); await p.click('#hp-bewerk'); await p.fill('#hp-lijst textarea', 'Nieuwe tekst '.repeat(30)); await p.click('#hp-opslaan'); await w(p);
    is('vol: plan niet opgeslagen, bewerken blijft open', [/opslag is vol/.test(await melding()), await p.isVisible('#hp-schrijf')], [true, true]);
    const na = await data(p); delete na['kh-plan-tab']; is('vol: bestaande gegevens ongewijzigd', { ...na, 'kh-recent': 0 }, { ...voor, 'kh-recent': 0 }); is('geen fouten 3', p.f, []); }
  { const p = await open(S, false), groot = JSON.parse(await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('kh-historie'))[0], mk = (c, n) => Array.from({ length: n }, (_, i) => ({ ...m, id: c + i })); const j = JSON.stringify({ ok: KH.maakBackup({ maaltijden: mk('b', 12000) }, new Date(), '1.48'), teGroot: KH.maakBackup({ maaltijden: mk('b', 25000) }, new Date(), '1.48') }); localStorage.setItem('kh-historie', JSON.stringify(mk('o', 11000))); return j; }));
    await p.reload(); await w(p, 900); const voor = await data(p);
    await terug(p, groot.teGroot); is('te grote back-up: niets veranderd en gemeld', [JSON.stringify(await data(p)) === JSON.stringify(voor), /Er is niets veranderd/.test(await p.textContent('#bk-fout')), await p.isVisible('#ongedaan')], [true, true, false]);
    await terug(p, groot.ok); is('grote back-up: helemaal teruggezet', [(await ls(p, 'kh-historie')).length, await ls(p, 'kh-producten')], [12000, []]);
    await p.click('#og-knop'); await w(p, 600); is('grote back-up: ongedaan', JSON.stringify(await data(p)) === JSON.stringify(voor), true); is('geen fouten 4', p.f, []); }

  // Help
  { const p = await open(S, false); await p.goto(U + '#help'); const t = await p.evaluate(() => document.getElementById('v-help').textContent);
    for (const x of ['Plan invullen', 'Bewerken', 'Stap toevoegen', 'Opnieuw gebruiken', 'Ongedaan maken', 'notitie', 'PDF', 'CSV', 'Weergave', 'Ja, bewaard']) is('Help noemt ' + x, t.includes(x), true);
    is('back-up noemt wat er niet in zit', /Niet in de back-up/.test(await p.evaluate(() => document.querySelector('.bk-inhoud').textContent)), true);
    for (const br of [320, 395, 800]) { await p.setViewportSize({ width: br, height: 800 }); await p.$$eval('#v-help details', d => d.forEach(x => x.open = true)); is('Help past op ' + br, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); } }
  await b.close(); console.log(ok + ' goed, ' + fout + ' fout');
})();
