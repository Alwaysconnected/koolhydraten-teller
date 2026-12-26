// Test met nepdata
const KH = require("../src/kh-core.js");
let ok = 0, fout = 0;
function is(naam, a, b) {
  const goed = (typeof b === 'number' && isNaN(b)) ? (typeof a === 'number' && isNaN(a)) : JSON.stringify(a) === JSON.stringify(b);
  if (goed) ok++; else { fout++; console.log('FOUT:', naam, 'kreeg', a, 'verwacht', b); }
}

const brood = { id: 'p1', naam: 'Testbrood volkoren', merk: 'Nepmerk', ean: '4006381333931', kh100: 40, eenheden: [{ naam: 'snee', gram: 35 }] };
const appel = { id: 'p2', naam: 'Test-appel', kh100: 12, eenheden: [{ naam: 'stuk', gram: 150 }] };
const kaas = { id: 'p3', naam: 'Testkaas jong', kh100: 0, eenheden: [] };
const cafe = { id: 'p4', naam: 'Café crème testdrank', kh100: 8.5, eenheden: [{ naam: 'beker', gram: 250 }] };
const lijst = [brood, appel, kaas, cafe];

// getal
is('getal komma', KH.getal('12,5'), 12.5);
is('getal punt', KH.getal('12.5'), 12.5);
is('getal leeg', KH.getal(''), NaN);
is('getal tekst', KH.getal('abc'), NaN);
is('getal spatie', KH.getal(' 40 '), 40);

// rekenen
is('2 sneetjes brood', KH.kh(brood, 2, 'snee'), 28);
is('100 g brood', KH.kh(brood, 100, 'g'), 40);
is('1 appel', KH.kh(appel, 1, 'stuk'), 18);
is('kaas 0', KH.kh(kaas, 50, 'g'), 0);
is('onbekende eenheid', KH.kh(brood, 1, 'plak'), NaN);
is('aantal 0', KH.kh(brood, 0, 'g'), NaN);
is('negatief aantal', KH.kh(brood, -1, 'snee'), NaN);
is('halve beker', KH.rond(KH.kh(cafe, 0.5, 'beker')), 10.6);
is('kh100 ontbreekt', KH.kh({ naam: 'x' }, 10, 'g'), NaN);

const maaltijd = [{ kh: KH.kh(brood, 2, 'snee') }, { kh: KH.kh(appel, 1, 'stuk') }, { kh: KH.kh(kaas, 40, 'g') }];
is('totaal maaltijd', KH.totaal(maaltijd), 46);

// zoeken
is('zoek brood', KH.zoek(lijst, 'brood').map(p => p.id), ['p1']);
is('zoek merk', KH.zoek(lijst, 'nepmerk').map(p => p.id), ['p1']);
is('zoek ean', KH.zoek(lijst, '400638').map(p => p.id), ['p1']);
is('zoek accent', KH.zoek(lijst, 'cafe').map(p => p.id), ['p4']);
is('zoek 2 woorden', KH.zoek(lijst, 'test jong').map(p => p.id), ['p3']);
is('zoek niks', KH.zoek(lijst, 'pizza').length, 0);
is('begint-met eerst', KH.zoek(lijst, 'test')[0].id === 'p2' || KH.zoek(lijst, 'test')[0].naam.toLowerCase().startsWith('test'), true);

// ean
is('ean13 goed', KH.eanGeldig('4006381333931'), true);
is('ean13 fout', KH.eanGeldig('4006381333932'), false);
is('ean8 goed', KH.eanGeldig('96385074'), true);
is('upc-a goed', KH.eanGeldig('036000291452'), true);
is('te kort', KH.eanGeldig('12345'), false);
is('zelfde ean upc/ean13', KH.zelfdeEan('036000291452', '0036000291452'), true);
is('andere ean', KH.zelfdeEan('4006381333931', '96385074'), false);

// validatie
is('geldig product', KH.valideer(brood), []);
is('geen naam', KH.valideer({ naam: '', kh100: 10 }).length, 1);
is('kh boven 100', KH.valideer({ naam: 'x', kh100: 120 }).length, 1);
is('kh NaN', KH.valideer({ naam: 'x', kh100: NaN }).length, 1);
is('foute ean', KH.valideer({ naam: 'x', kh100: 10, ean: '4006381333932' }).length, 1);
is('eenheid zonder gram', KH.valideer({ naam: 'x', kh100: 10, eenheden: [{ naam: 'snee', gram: NaN }] }).length, 1);
is('dubbele eenheid', KH.valideer({ naam: 'x', kh100: 10, eenheden: [{ naam: 'Snee', gram: 30 }, { naam: 'snee', gram: 35 }] }).length, 1);
is('eenheid gram', KH.valideer({ naam: 'x', kh100: 10, eenheden: [{ naam: 'gram', gram: 1 }] }).length, 1);

// AI-antwoord
is('ai normaal', KH.vanAI({ gevonden: true, naam: 'Brood', merk: 'Nep', koolhydraten_per_100g: '41,3', eenheden: [{ naam: 'snee', gram: 35 }], opmerking: '' }),
  { naam: 'Brood', merk: 'Nep', kh100: 41.3, eenheden: [{ naam: 'snee', gram: 35 }], berekend: false, basis: 'g', opmerking: '' });
is('getalUit eenheid', KH.getalUit('57 g'), 57);
is('getalUit komma', KH.getalUit('ca. 21,5g'), 21.5);
is('getalUit niks', KH.getalUit('onbekend'), NaN);
is('ai met g erachter', KH.vanAI({ gevonden: true, koolhydraten_per_100g: '57 g' }).kh100, 57);
is('ai genest product', KH.vanAI({ product: { gevonden: true, naam: 'X', koolhydraten_per_100g: 12 } }).kh100, 12);
const portie = KH.vanAI({ gevonden: true, naam: 'Boterkoekreepjes', koolhydraten_per_100g: null, koolhydraten_per_portie: '21 g', portie_gram: '38 g', portie_naam: 'reepje' });
is('ai portie omgerekend', portie.kh100, 55.3);
is('ai portie berekend vlag', portie.berekend, true);
is('ai portie eenheid', portie.eenheden, [{ naam: 'reepje', gram: 38 }]);
is('ai portie onzin', KH.vanAI({ gevonden: true, koolhydraten_per_portie: 50, portie_gram: 30 }), null);
is('ai per 100 g gaat voor', KH.vanAI({ gevonden: true, koolhydraten_per_100g: 56, koolhydraten_per_portie: 21, portie_gram: 38, portie_naam: 'reepje' }).kh100, 56);
is('ai geen dubbele eenheid', KH.vanAI({ gevonden: true, koolhydraten_per_100g: 56, koolhydraten_per_portie: 21, portie_gram: 38, portie_naam: 'reepje', eenheden: [{ naam: 'Reepje', gram: 38 }] }).eenheden.length, 1);
is('ai niet gevonden', KH.vanAI({ gevonden: false }), null);
is('ai kh null', KH.vanAI({ gevonden: true, naam: 'x', koolhydraten_per_100g: null }), null);
is('ai kh onzin', KH.vanAI({ gevonden: true, naam: 'x', koolhydraten_per_100g: 250 }), null);
is('ai rare eenheid weg', KH.vanAI({ gevonden: true, koolhydraten_per_100g: 10, eenheden: [{ naam: 'stuk', gram: -5 }, { naam: '', gram: 10 }, 'x'] }).eenheden, []);
is('ai geen object', KH.vanAI('tekst'), null);

// historie
const d = new Date(2026, 11, 17, 8, 5);
is('lokale datum', KH.datum(d), '2026-12-17');
is('lokaal veld', KH.lokaalVeld(d), '2026-12-17T08:05');
is('net na middernacht', KH.datum(new Date(2026, 11, 18, 0, 30)), '2026-12-18');
const rows = [{ naam: 'Testbrood', pid: 'p1', aantal: 2, eenheid: 'snee', gram: 70, kh100: 40, kh: 28 }, { naam: 'Test-appel', pid: 'p2', aantal: 150, eenheid: 'g', gram: 150, kh100: 12.5, kh: 18.75 }];
const md = KH.maaltijdDoc(rows, d);
is('maaltijd totaal', md.totaal, 46.8);
is('maaltijd datum', md.datum, '2026-12-17');
is('maaltijd items', md.items.length, 2);
is('maaltijd item kh afgerond', md.items[1].kh, 18.8);
const hist = [
  { tijd: '2026-12-17T08:05', datum: '2026-12-17', totaal: 46.8 },
  { tijd: '2026-12-17T12:30', datum: '2026-12-17', totaal: 60 },
  { tijd: '2026-12-16T18:00', datum: '2026-12-16', totaal: 80.2 }
];
const pd = KH.perDag(hist);
is('perDag aantal dagen', pd.length, 2);
is('perDag nieuwste dag eerst', pd[0].datum, '2026-12-17');
is('perDag dagtotaal', pd[0].totaal, 106.8);
is('perDag nieuwste maaltijd eerst', pd[0].maaltijden[0].tijd, '2026-12-17T12:30');

// verschil voor logboek
is('verschil nieuw', KH.verschil(null, brood), ['Naam: Testbrood volkoren', 'Merk: Nepmerk', 'Streepjescode: 4006381333931', 'Koolhydraten per 100 g: 40', 'Eenheden: snee 35 g']);
is('verschil kh', KH.verschil(brood, { ...brood, kh100: 41.5 }), ['Koolhydraten per 100 g: 40 → 41,5']);
is('verschil eenheid', KH.verschil(brood, { ...brood, eenheden: [{ naam: 'snee', gram: 30 }] }), ['Eenheden: snee 35 g → snee 30 g']);
is('verschil niets', KH.verschil(brood, { ...brood }), []);

// waarschuwingen
is('waarsch normaal', KH.waarschuwingen(brood), []);
is('waarsch hoog', KH.waarschuwingen({ kh100: 99, eenheden: [] }).length, 1);
is('waarsch nul', KH.waarschuwingen({ kh100: 0, eenheden: [] }).length, 1);
is('waarsch zware eenheid', KH.waarschuwingen({ kh100: 10, eenheden: [{ naam: 'pak', gram: 1000 }] }).length, 1);

// NEVO
is('nevo regel', KH.vanNevo({ code: 123, naam: 'Appel zonder schil', kh100: '12,1', basis: 'g' }).kh100, 12.1);
is('nevo ml', KH.vanNevo({ code: 9, naam: 'Melk halfvol', kh100: 4.7, basis: 'ml' }).basis, 'ml');
is('nevo onbruikbaar', KH.vanNevo({ code: 1, naam: 'x', kh100: '' }), null);
is('nevo id', KH.vanNevo({ code: 123, naam: 'Appel', kh100: 12 }).id, 'nevo-123');

// momenten
is('moment ontbijt', KH.momentVoor(new Date(2026, 0, 1, 7, 30)), 'Ontbijt');
is('moment lunch', KH.momentVoor(new Date(2026, 0, 1, 12, 15)), 'Lunch');
is('moment avond', KH.momentVoor(new Date(2026, 0, 1, 18, 0)), 'Avondeten');
is('moment tussendoor', KH.momentVoor(new Date(2026, 0, 1, 15, 0)), 'Tussendoor');
is('moment nacht', KH.momentVoor(new Date(2026, 0, 1, 2, 0)), 'Tussendoor');
is('moment gekozen', KH.maaltijdDoc(rows, d, 'Lunch').moment, 'Lunch');
is('moment onzin wordt voorstel', KH.maaltijdDoc(rows, d, 'Feest').moment, 'Ontbijt');

// overzicht
const dt = KH.dagTotalen(hist, new Date(2026, 11, 17), 7);
is('dagTotalen lengte', dt.length, 7);
is('dagTotalen laatste dag', dt[6], { datum: '2026-12-17', totaal: 106.8, heeft: true });
is('dagTotalen lege dag', dt[0], { datum: '2026-12-11', totaal: 0, heeft: false });
is('gemiddelde', KH.gemiddelde(dt), 93.5);
is('gemiddelde leeg', KH.gemiddelde([{ totaal: 0, heeft: false }]), NaN);
is('maandgrens', KH.dagTotalen([], new Date(2026, 2, 2), 3).map(x => x.datum), ['2026-02-28', '2026-03-01', '2026-03-02']);

// gerecht
is('gerecht', KH.gerechtDoc(' Ontbijt standaard ', rows), { naam: 'Ontbijt standaard', items: [{ pid: 'p1', naam: 'Testbrood', aantal: 2, eenheid: 'snee' }, { pid: 'p2', naam: 'Test-appel', aantal: 150, eenheid: 'g' }] });

console.log(ok + ' goed, ' + fout + ' fout');
// NEVO-zoeken op synoniem en ongewijzigde waarde
const nv = KH.vanNevo({ code: 2107, naam: 'Frites bereid m vloeibaar vet', syn: 'Patat/friet gefrituurd in vlb vet/Frites snackbar', kh100: 28.04, basis: 'g' });
is('nevo waarde ongewijzigd', nv.kh100, 28.04);
is('nevo zoek op synoniem', KH.zoek([nv], 'patat').length, 1);
console.log(ok + ' goed, ' + fout + ' fout (na NEVO-tests)');

// bordfoto
const bord = KH.vanBord({ is_eten: true, onderdelen: [
  { naam: 'Witte rijst', zoekterm: 'rijst gekookt', gram: '150 g', zekerheid: 'middel' },
  { naam: 'Kip', gram: 5000, zekerheid: 'zeker!' },
  { naam: '' }, 'x'
], opmerking: '' });
is('bord aantal', bord.length, 2);
is('bord gram uit tekst', bord[0].gram, 150);
is('bord te zwaar wordt leeg', bord[1].gram, NaN);
is('bord onbekende zekerheid', bord[1].zekerheid, 'laag');
is('bord zoekterm valt terug op naam', bord[1].zoekterm, 'Kip');
is('bord geen eten', KH.vanBord({ is_eten: false, onderdelen: [] }), null);
is('bord leeg', KH.vanBord({ onderdelen: [] }), null);

const nlijst = [
  KH.vanNevo({ code: 1, naam: 'Rijst witte gekookt', kh100: 30.5, basis: 'g' }),
  KH.vanNevo({ code: 2, naam: 'Rijst zilvervlies gekookt', kh100: 28, basis: 'g' }),
  KH.vanNevo({ code: 3, naam: 'Aardappelen gekookt', kh100: 17, basis: 'g' }),
  KH.vanNevo({ code: 4, naam: 'Frites bereid gem', syn: 'Patat/friet bereid gem', kh100: 28, basis: 'g' }),
  { id: 'e1', naam: 'Rijst van mijn eigen merk gekookt', kh100: 31 }
];
is('kandidaat gekookte rijst', KH.kandidaten(nlijst, 'gekookte witte rijst')[0].id, 'nevo-1');
is('kandidaat aardappel meervoud', KH.kandidaten(nlijst, 'aardappelen gekookt')[0].id, 'nevo-3');
is('kandidaat via synoniem', KH.kandidaten(nlijst, 'patat')[0].id, 'nevo-4');
is('kandidaat niets', KH.kandidaten(nlijst, 'broccoli').length, 0);
is('kandidaat max n', KH.kandidaten(nlijst, 'gekookt', 2).length, 2);

const schatRows = [{ naam: 'Rijst', pid: 'nevo-1', aantal: 150, eenheid: 'g', gram: 150, kh100: 30.5, kh: 45.75, schatting: true }, rows[0]];
const sd = KH.maaltijdDoc(schatRows, d, 'Avondeten');
is('maaltijd fotoschatting vlag', sd.fotoschatting, true);
is('item schatting vlag', sd.items[0].schatting, true);
is('item zonder schatting', 'schatting' in sd.items[1], false);
is('gewone maaltijd geen vlag', 'fotoschatting' in KH.maaltijdDoc(rows, d), false);

console.log(ok + ' goed, ' + fout + ' fout (alles)');

// slimmer koppelen bij bordfoto
const kip = [
  KH.vanNevo({ code: 10, naam: 'Kipfilet rauw', kh100: 0 }), KH.vanNevo({ code: 11, naam: 'Kipfilet bereid', kh100: 0 }),
  KH.vanNevo({ code: 12, naam: 'Aardappelen rauw', kh100: 19 }), KH.vanNevo({ code: 13, naam: 'Aardappelen gebakken', kh100: 16.5 }),
  KH.vanNevo({ code: 14, naam: 'Doperwten m wortelen diepvries onbereid', kh100: 8 }), KH.vanNevo({ code: 15, naam: 'Doperwten gekookt', kh100: 11 })
];
is('gebakken kip vindt bereid', KH.kandidaten(kip, 'kipfilet gebakken')[0].naam, 'Kipfilet bereid');
is('gegrilde kip vindt bereid', KH.kandidaten(kip, 'kipfilet gegrild')[0].naam, 'Kipfilet bereid');
is('kip zonder bereiding niet rauw eerst', KH.kandidaten(kip, 'kipfilet')[0].naam, 'Kipfilet bereid');
is('rauw gevraagd geeft rauw', KH.kandidaten(kip, 'kipfilet rauw')[0].naam, 'Kipfilet rauw');
is('gebakken aardappelen', KH.kandidaten(kip, 'aardappelen gebakken')[0].naam, 'Aardappelen gebakken');
is('doperwten niet onbereid eerst', KH.kandidaten(kip, 'doperwten')[0].naam, 'Doperwten gekookt');
is('rauw blijft wel als keuze', KH.kandidaten(kip, 'kipfilet').length, 2);
// momenten
is('hypo geldig', KH.maaltijdDoc(rows, d, 'Hypo').moment, 'Hypo');
is('snack wordt niet meer gekozen', KH.maaltijdDoc(rows, d, 'Snack').moment, KH.momentVoor(d));
is('momenten', KH.MOMENTEN, ['Ontbijt', 'Lunch', 'Avondeten', 'Tussendoor', 'Hypo']);
is('oude snack en snoep tellen bij tussendoor, hypo apart', KH.perMoment([{ datum: '2026-12-17', moment: 'Snack', totaal: 10 }, { datum: '2026-12-17', moment: 'Snoep', totaal: 20 }, { datum: '2026-12-17', moment: 'Hypo', totaal: 15 }], new Date(2026, 11, 17), 7).map(r => [r.moment, r.aantal, r.totaal]), [['Tussendoor', 2, 30], ['Hypo', 1, 15]]);

console.log(ok + ' goed, ' + fout + ' fout (eindtotaal)');

// Open Food Facts (voorbeeldantwoorden in de vorm van de API v2)
const offReep = { status: 1, product: { product_name: 'Boterkoekreepjes', brands: 'AH, Albert Heijn', quantity: '228 g', serving_size: '1 reepje (38 g)', serving_quantity: 38, nutriments: { carbohydrates_100g: 57, carbohydrates_unit: 'g' } } };
const or1 = KH.vanOFF(offReep, '8718907552899');
is('off naam', or1.naam, 'Boterkoekreepjes');
is('off eerste merk', or1.merk, 'AH');
is('off bron link', or1.bronnen[0].url, 'https://world.openfoodfacts.org/product/8718907552899');
const or1k = KH.vanAI(or1);
is('off via vanAI kh', or1k.kh100, 57);
is('off portie eenheid', or1k.eenheden, [{ naam: 'portie', gram: 38 }]);
is('off nl naam gaat voor', KH.vanOFF({ status: 1, product: { product_name: 'Butter bars', product_name_nl: 'Boterreepjes', nutriments: { carbohydrates_100g: 50 } } }, '1').naam, 'Boterreepjes');
is('off niet gevonden', KH.vanOFF({ status: 0, status_verbose: 'product not found' }, '1'), null);
is('off leeg antwoord', KH.vanOFF(null, '1'), null);
const offZonderKh = KH.vanOFF({ status: 1, product: { product_name: 'X', nutriments: {} } }, '1');
is('off zonder koolhydraten geeft geen waarde', KH.vanAI(offZonderKh), null);
is('off andere eenheid niet overnemen', KH.vanAI(KH.vanOFF({ status: 1, product: { product_name: 'X', nutriments: { carbohydrates_100g: 500, carbohydrates_unit: 'mg' } } }, '1')), null);
const offCola = KH.vanOFF({ status: 1, product: { product_name: 'Cola', quantity: '1,5 l', categories_tags: ['en:beverages'], serving_size: '250 ml', serving_quantity: 250, nutriments: { carbohydrates_100g: '10.6' } } }, '1');
is('off drank opmerking', offCola.opmerking.includes('100 ml'), true);
is('off drank portie in ml', offCola.eenheden, [{ naam: 'portie', gram: 250 }]);
is('off kh als tekst', KH.vanAI(offCola).kh100, 10.6);

console.log(ok + ' goed, ' + fout + ' fout (met Open Food Facts)');

// back-up
const bdata = {
  producten: [{ ...brood }, { ...appel }],
  maaltijden: [{ id: 'm1', tijd: '2026-12-17T08:05', datum: '2026-12-17', moment: 'Ontbijt', items: [{ naam: 'Testbrood', aantal: 70, eenheid: 'g', gram: 70, kh: 28 }], totaal: 28 }],
  logboek: { '2026-12-17': [{ tijd: '2026-12-17T08:05', soort: 'Maaltijd opgeslagen', naam: 'x' }] },
  favorieten: ['p1'], gerechten: [{ id: 'g1', naam: 'Ontbijt', items: [] }]
};
const bk = KH.maakBackup(bdata, new Date(2026, 11, 17, 21, 20), '1.7');
is('backup kop', [bk.app, bk.formaat, bk.versie, bk.gemaakt], ['koolhydraten-teller', 1, '1.7', '2026-12-17T21:20']);
const terug = KH.leesBackup(JSON.stringify(bk));
is('backup terug ok', terug.ok, true);
is('backup terug gelijk', terug.data, { producten: bdata.producten, maaltijden: bdata.maaltijden, gerechten: bdata.gerechten, logboek: bdata.logboek, favorieten: ['p1'], profiel: { naam: '' }, hyperplan: '', hypoplan: '', plannen: { hypo: null, hyper: null }, instellingen: { recent: [], backupDagen: 14 } });
is('backup met naam', KH.leesBackup(JSON.stringify(KH.maakBackup({ ...bdata, profiel: { naam: 'Pieter' } }, new Date(), '1.8'))).data.profiel.naam, 'Pieter');
is('backup oude zonder profiel', KH.leesBackup(JSON.stringify({ ...bk, profiel: undefined })).data.profiel.naam, '');
is('naam opschonen', KH.schoneNaam('  Pieter   de  Vries '), 'Pieter de Vries');
is('naam te lang', KH.schoneNaam('x'.repeat(60)).length, 40);
is('backup niets overgeslagen', terug.overgeslagen, 0);
is('backup geen json', KH.leesBackup('hallo').ok, false);
is('backup ander bestand', KH.leesBackup('{"a":1}').fout, 'Dit bestand is geen back-up van de Koolhydraten teller.');
is('backup onbekend formaat', KH.leesBackup(JSON.stringify({ ...bk, formaat: 9 })).ok, false);
const kapot = KH.leesBackup(JSON.stringify({ ...bk, producten: [brood, { id: 'x', naam: 'Fout', kh100: 500 }, { naam: 'zonder id', kh100: 5 }], maaltijden: [{ id: 'm', datum: 'gisteren', items: [], totaal: 1 }] }));
is('backup kapotte regels overgeslagen', [kapot.data.producten.length, kapot.data.maaltijden.length, kapot.overgeslagen], [1, 0, 3]);
is('backup logboek rare sleutel weg', Object.keys(KH.leesBackup(JSON.stringify({ ...bk, logboek: { 'x': [], '2026-12-01': [] } })).data.logboek), ['2026-12-01']);

console.log(ok + ' goed, ' + fout + ' fout (met back-up)');

// back-up via Drive: BOM en witruimte
is('backup met BOM', KH.leesBackup('\uFEFF' + JSON.stringify(bk) + '\n').ok, true);
is('backup lege tekst', KH.leesBackup('').ok, false);

// ---------- etiket uitlezen ----------
const regel = (tekst, x, y, w = 120, h = 20) => ({ tekst, x, y, w, h });
// tabel met drie kolommen: label | per 100 g | per reepje (38 g)
const tabel = [
  regel('Voedingswaarde', 10, 0, 160), regel('per 100 g', 200, 0, 90), regel('per reepje (38 g)', 320, 0, 150),
  regel('Energie', 10, 30), regel('1900 kJ / 455 kcal', 200, 30, 110), regel('722 kJ / 173 kcal', 320, 30, 110),
  regel('Koolhydraten', 10, 60), regel('57 g', 210, 60, 50), regel('22 g', 330, 60, 50),
  regel('waarvan suikers', 10, 90), regel('30 g', 210, 90, 50), regel('11 g', 330, 90, 50)
];
is('etiket tabel', KH.uitEtiket(tabel), { gevonden: true, koolhydraten_per_100g: 57, koolhydraten_per_portie: 22, portie_gram: 38, portie_naam: 'reepje', opmerking: '', kcal100: 455 });
is('etiket echte ocr', KH.uitEtiket(require('./etiket-ocr.json')), { gevonden: true, koolhydraten_per_100g: 57, koolhydraten_per_portie: 22, portie_gram: 38, portie_naam: 'reepje', opmerking: '', kcal100: 455, eiwit100: 6.5, vet100: 21 });
// alles op één regel (zo leest tekstherkenning soms een tabel)
is('etiket op één regel', KH.uitEtiket([regel('Voedingswaarde per 100 g per portie (30 g)', 0, 0, 400), regel('Koolhydraten 65 g 19,5 g', 0, 30, 400)]),
  { gevonden: true, koolhydraten_per_100g: 65, koolhydraten_per_portie: 19.5, portie_gram: 30, portie_naam: 'portie', opmerking: '' });
// alleen per 100 ml
is('etiket per 100 ml', KH.uitEtiket([regel('Gemiddelde voedingswaarde per 100 ml', 0, 0, 300), regel('Koolhydraten 10,6 g', 0, 30, 200)]),
  { gevonden: true, koolhydraten_per_100g: 10.6, koolhydraten_per_portie: null, portie_gram: null, portie_naam: '', opmerking: 'Op het etiket staat per 100 ml. Het product wordt in ml bijgehouden.', basis: 'ml' });
// suikers mogen nooit als koolhydraten tellen
is('etiket alleen suikers', KH.uitEtiket([regel('per 100 g', 0, 0), regel('waarvan suikers 12 g', 0, 30, 200)]), null);
// één getal zonder kolomkop: niet gokken
is('etiket twijfel', KH.uitEtiket([regel('Koolhydraten 12 g', 0, 0, 200)]), null);
// label over twee regels gesplitst
is('etiket gesplitst label', KH.uitEtiket([regel('per 100 g', 200, 0, 90), regel('Kool-', 10, 40, 60, 18), regel('hydraten', 10, 60, 80, 18), regel('48 g', 210, 50, 50, 20)]).koolhydraten_per_100g, 48);
// per 100 g en portie passen niet: extra waarschuwing
is('etiket past niet', /controleer extra goed/.test(KH.uitEtiket([regel('per 100 g per portie (50 g)', 0, 0, 300), regel('Koolhydraten 60 g 10 g', 0, 30, 300)]).opmerking), true);
is('etiket leeg', KH.uitEtiket([]), null);
is('etiket geen lijst', KH.uitEtiket('tekst'), null);
// Engelse etiketten
is('etiket Engels', KH.uitEtiket([regel('per 100g', 0, 0), regel('Carbohydrate 72g', 0, 30, 200)]).koolhydraten_per_100g, 72);
// komma en punt
is('etiket punt', KH.uitEtiket([regel('per 100 g', 0, 0), regel('Koolhydraten 3.4 g', 0, 30, 200)]).koolhydraten_per_100g, 3.4);
// kJ-getallen in de kolom mogen niet meetellen
is('etiket kcal genegeerd', KH.uitEtiket([regel('per 100 g', 0, 0), regel('Koolhydraten', 0, 30), regel('1900 kJ', 200, 30, 60), regel('57 g', 300, 30, 50)]).koolhydraten_per_100g, 57);

// ---------- overige voedingswaarden ----------
const vp = { naam: 'Testbrood', kh100: 40, kcal100: 250, eiwit100: 9, vet100: 3.5, vezel100: 6 };
is('voeding 50 g', KH.voeding(vp, 50), { kcal: 125, eiwit: 4.5, vet: 1.75, vezel: 3 });
is('voeding onbekend', Number.isNaN(KH.voeding({ kh100: 10 }, 50).kcal), true);
is('voeding 0', KH.voeding({ kcal100: 0 }, 100).kcal, 0);
is('extra totaal', KH.extraTotaal([{ extra: KH.voeding(vp, 100) }, { extra: KH.voeding({ kh100: 5 }, 100) }]), { kcal: 250, eiwit: 9, vet: 3.5, vezel: 6, onvolledig: 1, bekend: 1 });
is('extra valideer goed', KH.valideerExtra(vp), []);
is('extra valideer fout', KH.valideerExtra({ kcal100: 1200, vezel100: -1 }).length, 2);
is('extra valideer leeg mag', KH.valideerExtra({ kcal100: '' }), []);

// ---------- rauw of bereid ----------
is('rauw rijst', KH.rauwWaarschuwing({ naam: 'Rijst witte rauw', kh100: 78 }) !== '', true);
is('rauw kip geen waarschuwing', KH.rauwWaarschuwing({ naam: 'Kipfilet rauw', kh100: 0 }), '');
is('gekookt geen waarschuwing', KH.rauwWaarschuwing({ naam: 'Rijst witte gekookt', kh100: 28 }), '');
is('droog pasta', KH.rauwWaarschuwing({ naam: 'Macaroni droog', kh100: 70 }) !== '', true);
is('bereid zoekterm', KH.bereidZoekterm('Rijst witte rauw'), 'Rijst witte');
is('bereid zoekterm gem', KH.bereidZoekterm('Pasta gem droog'), 'Pasta');

// ---------- per moment ----------
const mm = [
  { datum: '2026-12-17', moment: 'Ontbijt', totaal: 40 }, { datum: '2026-12-16', moment: 'Ontbijt', totaal: 50 },
  { datum: '2026-12-17', moment: 'Avondeten', totaal: 70 }, { datum: '2026-11-01', moment: 'Lunch', totaal: 99 },
  { datum: '2026-12-15', moment: 'Raar', totaal: 5 }
];
is('per moment week', KH.perMoment(mm, new Date(2026, 11, 17), 7), [
  { moment: 'Ontbijt', aantal: 2, totaal: 90, gemiddeld: 45 },
  { moment: 'Avondeten', aantal: 1, totaal: 70, gemiddeld: 70 },
  { moment: 'Tussendoor', aantal: 1, totaal: 5, gemiddeld: 5 }
]);
is('per moment leeg', KH.perMoment([], new Date(), 7), []);
is('nevo extra', KH.vanNevo({ code: 1, naam: 'Brood', kh100: 40, basis: 'g', kcal100: 250, eiwit100: 9, vet100: 3.5 }).vet100, 3.5);
is('nevo zonder extra', 'kcal100' in KH.vanNevo({ code: 1, naam: 'Brood', kh100: 40, basis: 'g' }), false);
const offx = KH.vanAI(KH.vanOFF({ status: 1, product: { product_name: 'Koek', nutriments: { carbohydrates_100g: 57, 'energy-kcal_100g': 455, proteins_100g: 6.5, fat_100g: '21', fiber_100g: 2, fiber_unit: 'mg' } } }, '123'));
is('off extra', [offx.kcal100, offx.eiwit100, offx.vet100, offx.vezel100], [455, 6.5, 21, undefined]);
is('ai extra onzin weg', KH.vanAI({ koolhydraten_per_100g: 10, kcal100: 5000, eiwit100: 'x' }).kcal100, undefined);
console.log(ok + ' goed, ' + fout + ' fout (1.11)');
// ---------- review: ml en back-up ----------
const drankEt = KH.uitEtiket([regel('Voedingswaarde per 100 ml', 0, 0, 300), regel('Koolhydraten 4,7 g', 0, 30, 200)]);
is('etiket ml basis', drankEt.basis, 'ml');
is('etiket ml blijft ml na vanAI', KH.vanAI(drankEt).basis, 'ml');
is('etiket g basis', KH.vanAI(KH.uitEtiket(tabel)).basis, 'g');
const cola = KH.vanAI(KH.vanOFF({ status: 1, product: { product_name: 'Cola', quantity: '1,5 l', categories_tags: ['en:beverages'], serving_size: '250 ml', serving_quantity: 250, nutriments: { carbohydrates_100g: 10.6 } } }, '1'));
is('off drank ml met portie', [cola.basis, cola.kh100, cola.eenheden], ['ml', 10.6, [{ naam: 'portie', gram: 250 }]]);
const koekOff = KH.vanAI(KH.vanOFF({ status: 1, product: { product_name: 'Koek', quantity: '300 g', serving_size: '25 ml', serving_quantity: 25, nutriments: { carbohydrates_100g: 60 } } }, '1'));
is('off vast met ml-portie: portie niet overnemen', [koekOff.basis, koekOff.eenheden.length], ['g', 0]);
is('verschil basis', KH.verschil({ naam: 'a', kh100: 1, eenheden: [] }, { naam: 'a', kh100: 1, eenheden: [], basis: 'ml' }), ['Basis: per 100 g → per 100 ml']);
is('verschil nieuw ml', KH.verschil(null, { naam: 'Melk', kh100: 4.7, basis: 'ml', eenheden: [] }).includes('Basis: per 100 ml'), true);
const gm = { id: 'm1', tijd: '2026-12-17T08:05', datum: '2026-12-17', moment: 'Ontbijt', items: [{ naam: 'Brood', aantal: 2, eenheid: 'snee', gram: 70, kh100: 40, kh: 28 }, { naam: 'Melk', aantal: 200, eenheid: 'g', gram: 200, kh: 9.4 }], totaal: 37.4 };
is('maaltijd klopt', KH.maaltijdKlopt(gm), true);
is('maaltijd totaal klopt niet', KH.maaltijdKlopt({ ...gm, totaal: 80 }), false);
is('maaltijd regel zonder naam', KH.maaltijdKlopt({ ...gm, items: [{ ...gm.items[0], naam: '' }, gm.items[1]] }), false);
is('maaltijd regel tekst-kh', KH.maaltijdKlopt({ ...gm, items: [{ ...gm.items[0], kh: '28' }, gm.items[1]], totaal: 37.4 }), false);
is('maaltijd negatief', KH.maaltijdKlopt({ ...gm, items: [{ ...gm.items[0], kh: -5 }], totaal: -5 }), false);
is('maaltijd datum past niet bij tijd', KH.maaltijdKlopt({ ...gm, datum: '2026-12-18' }), false);
is('maaltijd leeg mag', KH.maaltijdKlopt({ ...gm, items: [], totaal: 0 }), true);
const bk2 = KH.leesBackup(JSON.stringify({ ...bk, maaltijden: [gm, { ...gm, id: 'm2', totaal: 99 }] }));
is('backup slechte maaltijd overgeslagen', [bk2.data.maaltijden.length, bk2.overgeslagen], [1, 1]);
// ---------- review 2: ml in historie, logboek en formulier ----------
const mlRows = [{ pid: 'c', naam: 'Cola', aantal: 250, eenheid: 'g', gram: 250, kh100: 10.6, basis: 'ml', kh: 26.5 }, { pid: 'b', naam: 'Brood', aantal: 2, eenheid: 'snee', gram: 70, kh100: 40, basis: 'g', kh: 28 }];
const mlDoc = KH.maaltijdDoc(mlRows, new Date(2026, 11, 17, 12, 0), 'Lunch');
is('maaltijd bewaart ml', [mlDoc.items[0].basis, 'basis' in mlDoc.items[1]], ['ml', false]);
is('hoeveelheid drank', KH.hoeveelheid(mlDoc.items[0]), '250 ml');
is('hoeveelheid eenheid', KH.hoeveelheid(mlDoc.items[1]), '2 snee (70 g)');
is('hoeveelheid oude regel zonder basis', KH.hoeveelheid({ aantal: 150, eenheid: 'g', gram: 150 }), '150 g');
is('hoeveelheid fles ml', KH.hoeveelheid({ aantal: 1, eenheid: 'fles', gram: 500, basis: 'ml' }), '1 fles (500 ml)');
is('hoeveelheid gerecht zonder gram', KH.hoeveelheid({ aantal: 1, eenheid: 'glas', basis: 'ml' }), '1 glas');
is('gerecht bewaart ml', KH.gerechtDoc('Lunch', mlRows).items.map(i => i.basis), ['ml', undefined]);
is('maaltijd met ml klopt voor back-up', KH.maaltijdKlopt({ ...mlDoc, id: 'x' }), true);
is('valideer ml tekst', KH.valideer({ naam: 'Melk', kh100: 200, basis: 'ml', eenheden: [] })[0], 'Koolhydraten per 100 ml moet een getal tussen 0 en 100 zijn.');
is('valideer ml eenheid', KH.valideer({ naam: 'Melk', kh100: 4.7, basis: 'ml', eenheden: [{ naam: 'glas', gram: NaN }] })[0], 'Vul bij "glas" de hoeveelheid in ml in.');
is('valideer ml als eenheid', KH.valideer({ naam: 'Melk', kh100: 4.7, basis: 'ml', eenheden: [{ naam: 'ml', gram: 1 }] })[0], 'Milliliter zit er al standaard in.');
is('verschil eenheden ml', KH.verschil(null, { naam: 'Cola', kh100: 10.6, basis: 'ml', eenheden: [{ naam: 'flesje', gram: 330 }] }).includes('Eenheden: flesje 330 ml'), true);
is('versie 1.14 nieuwer dan 1.9', KH.versieNieuwer('1.14', '1.9'), true);
is('versie 1.6 niet nieuwer dan 1.9', KH.versieNieuwer('1.6', '1.9'), false);
is('versie gelijk', KH.versieNieuwer('1.14', '1.14.0'), false);
is('versie onleesbaar', KH.versieNieuwer('__VERSIE__', '1.9'), false);
is('versie leeg', KH.versieNieuwer('1.9', ''), false);
// ---------- slimmer zoeken (echte NEVO-lijst) ----------
const nevoAlles = require('../data/nevo.json').producten.map(KH.vanNevo).filter(Boolean);
const eerste = (q, n = 1) => KH.zoek(nevoAlles, q).slice(0, n).map(p => p.naam);
is('zoek cola: top 3 allemaal frisdrank', eerste('cola', 3).every(x => /^Frisdrank/.test(x)), true);
is('zoek cola: gewone cola eerst', eerste('cola')[0], 'Frisdrank m suiker m cafeine');
is('zoek rijst: rauw niet bovenaan', /rauw/.test(eerste('rijst')[0]), false);
is('zoek rijst rauw: wel als je erom vraagt', /rauw/.test(eerste('rijst rauw')[0]), true);
// (brood: zie 'zoeken in gewone taal', daar met maten uit Portie-online)
is('zoek patat: gemiddeld bovenaan', eerste('patat')[0], 'Frites bereid gem');
is('zoek cola: geen chocolade in top 3', eerste('cola', 3).some(x => /chocolade/i.test(x)), false);
is('zoek chocolade vindt nog steeds chocolade', /chocolade/i.test(eerste('chocolade')[0]), true);
is('zoek appel: appel bovenaan', /^appel/i.test(eerste('appel')[0]), true);
is('zoek rijst gekookt', eerste('rijst gekookt')[0].toLowerCase().includes('gekookt'), true);
is('zoek eigen product voor gelijke NEVO', KH.zoek([{ naam: 'Cola', id: 'e1' }, { naam: 'Cola', id: 'n1', nevo: true }], 'cola')[0].id, 'e1');
is('zoek exact naam wint van begin', KH.zoek([{ naam: 'Appelsap', id: 'a' }, { naam: 'Appel', id: 'b' }], 'appel')[0].id, 'b');
is('zoek alle woorden nodig', KH.zoek([{ naam: 'Cola zero', id: 'a' }], 'cola light').length, 0);
is('zoek leeg alfabetisch', KH.zoek([{ naam: 'B' }, { naam: 'a' }], '').map(p => p.naam), ['a', 'B']);
console.log('cola top 5:', eerste('cola', 5).join(' | '));
console.log('patat top 3:', eerste('patat', 3).join(' | '));
console.log('melk top 3:', eerste('melk', 3).join(' | '));
// ---------- dranken in ml (eigen schatting soortelijk gewicht) ----------
const nevoNaam = n => nevoAlles.find(p => p.naam === n);
const dw = n => (nevoNaam(n) || {}).gPerMl;
is('ml cola met suiker', dw('Frisdrank m suiker m cafeine'), 1.04);
is('ml cola light', dw('Frisdrank light m cafeine'), 1.00);
is('ml half gezoet', dw('Frisdrank m suiker en zoetstof 5-<8 g KH m cafeine'), 1.02);
is('ml bier', dw('Bier pils'), 1.01);
is('ml wijn', dw('Wijn rode'), 0.99);
is('ml melk', dw('Melk halfvolle'), 1.03);
is('ml chocolademelk', dw('Melk chocolade- volle'), 1.06);
is('ml sojadrink', dw('Drink soja- z suiker'), 1.03);
is('ml whisky', dw('Whisky'), 0.95);
is('ml water', dw('Water gem'), 1.00);
is('ml sinaasappelsap', dw('Sap sinaasappel- gepasteuriseerd'), 1.04);
is('ml citroensap is geen citroenjenever', dw('Sap citroen- vers'), 1.04);
is('ml sportdrank is geen port', dw('Sportdrank Aquarius'), 1.04);
is('ml ranja onverdund: geen ml', dw('Siroop vruchtenlimonade-'), undefined);
is('ml ranja verdund', dw('Siroop vruchtenlimonade- bereid 1 op 7'), 1.02);
is('ml melkpoeder: geen drank', dw('Melkpoeder volle'), undefined);
is('ml gecondenseerde melk: geen ml', dw('Melk gecondenseerde m suiker'), undefined);
is('ml brood: geen drank', dw('Tarwebrood bruin'), undefined);
is('ml rijst: geen drank', dw('Rijst witte gekookt'), undefined);
is('ml koffiepoeder: geen ml', dw('Koffie oplos- poeder'), undefined);
const zonderMl = nevoAlles.filter(p => p.drank && !p.gPerMl).map(p => p.naam);
console.log('dranken zonder ml-keuze (' + zonderMl.length + '):', zonderMl.join(' | '));
console.log('dranken met ml-keuze:', nevoAlles.filter(p => p.gPerMl).length);
const nevoCola = nevoNaam('Frisdrank m suiker m cafeine');
is('250 ml cola in gram', KH.grammen(nevoCola, 250, 'ml'), 260);
is('250 ml cola koolhydraten', KH.rond(KH.kh(nevoCola, 250, 'ml')), 27);
is('ml zonder soortelijk gewicht kan niet', KH.kh(nevoNaam('Rijst witte gekookt'), 100, 'ml'), NaN);
is('ml bij eigen ml-product blijft gewoon', KH.grammen({ basis: 'ml', kh100: 10 }, 250, 'g'), 250);
is('hoeveelheid ml bij gram-product', KH.hoeveelheid({ aantal: 250, eenheid: 'ml', gram: 260 }), '250 ml (260 g)');
is('hoeveelheid ml-product', KH.hoeveelheid({ aantal: 250, eenheid: 'g', gram: 250, basis: 'ml' }), '250 ml');
is('nevo bron CC BY', /Licentie: CC BY 4\.0/.test(require('../data/nevo.json').bron), true);
// ---------- Portie-online (maten en dichtheid van het RIVM) ----------
const portieData = require('../data/portie.json');
const metP = naam => { const p = { ...nevoNaam(naam) }; const code = p.id.replace('nevo-', ''); return KH.metPortie(p, portieData.codes[code]); };
is('portie bron', /^Portie-online versie .*RIVM, Bilthoven\.$/.test(portieData.bron), true);
const tarwe = metP('Tarwebrood bruin');
is('portie snee brood', tarwe.eenheden.find(e => e.naam === 'snee').gram, 35);
is('portie standaard snee', KH.standaardEenheid(tarwe), 'snee');
is('portie kh 2 sneeen', KH.rond(KH.kh(tarwe, 2, 'snee')), KH.rond(70 * tarwe.kh100 / 100));
const pcola = metP('Frisdrank m suiker m cafeine');
is('portie cola dichtheid RIVM', [pcola.gPerMl, pcola.dichtheidBron], [1, 'RIVM']);
is('portie blikje cola in gram', KH.grammen(pcola, 1, 'blikje'), 330);
is('portie blikje cola kh', KH.rond(KH.kh(pcola, 1, 'blikje')), KH.rond(330 * 10.4 / 100));
is('portie cola standaard ml', KH.standaardEenheid(pcola), 'ml');
const pwater = metP('Water gem');
is('portie water: dichtheid van de app als RIVM er geen heeft', [pwater.gPerMl, pwater.dichtheidBron], [1, 'app']);
is('portie ml-maat zonder dichtheid valt weg', KH.metPortie({ naam: 'x', kh100: 1 }, { e: [['glas', 200, 'ml'], ['stuk', 50]] }).eenheden.map(e => e.naam), ['stuk']);
is('portie onzin overgeslagen', KH.metPortie({ naam: 'x', kh100: 1 }, { e: [['', 5], ['gram', 1], ['stuk', -1], 'x', ['stuk', 50], ['Stuk', 60]] }).eenheden, [{ naam: 'stuk', gram: 50, portie: true }]);
is('portie geen gegevens: product blijft gelijk', KH.metPortie({ naam: 'x', eenheden: [] }, undefined).eenheden, []);
is('eigen product: eigen eenheid voorop', KH.standaardEenheid({ eenheden: [{ naam: 'plak', gram: 20 }] }), 'plak');
is('product zonder maten: gram', KH.standaardEenheid({ eenheden: [] }), 'g');
const prijst = metP('Rijst witte gekookt');
is('portie rijst opscheplepel', KH.grammen(prijst, 2, 'opscheplepel'), 120);
// ---------- zoeken in gewone taal met maat ----------
const nevoP = nevoAlles.map(p => KH.metPortie({ ...p }, portieData.codes[p.id.replace('nevo-', '')]));
const top = q => KH.zoek(nevoP, q)[0];
is('vraag lezen', KH.leesVraag('2 sneeën brood'), { woorden: ['sneeen', 'brood'], aantal: 2, stuk: false });
is('vraag lezen komma en punt', KH.leesVraag('opscheplepel rijst.').woorden, ['opscheplepel', 'rijst']);
is('vraag half', KH.leesVraag('half blikje cola').aantal, 0.5);
is('brood per snee vindt brood', /brood/i.test(top('Brood per snee').naam), true);
is('brood per snee: maat snee', KH.maatUitVraag(top('Brood per snee'), 'Brood per snee').eenheid, 'snee');
is('blikje cola vindt gewone cola', top('Blikje cola').naam, 'Frisdrank m suiker m cafeine');
is('cola light vindt light', top('cola light').naam, 'Frisdrank light m cafeine');
is('blikje cola: maat blikje', KH.maatUitVraag(top('Blikje cola'), 'Blikje cola'), { eenheid: 'blikje', aantal: 1 });
is('opscheplepel rijst vindt gekookte rijst', top('opscheplepel rijst.').naam, 'Rijst witte gekookt');
is('opscheplepel rijst: maat', KH.maatUitVraag(top('opscheplepel rijst.'), 'opscheplepel rijst.').eenheid, 'opscheplepel');
is('2 sneeen brood: aantal 2', KH.maatUitVraag(top('2 sneeën brood'), '2 sneeën brood'), { eenheid: 'snee', aantal: 2 });
is('zoek brood: tarwebrood bovenaan, geen tosti of broodje', /^Tarwebrood/.test(top('brood').naam), true);
is('zoek brood: geen maat uit het woord brood', KH.maatUitVraag(top('brood'), 'brood'), null);
is('alleen een maat is geen product', KH.zoek(nevoP, 'snee').length, 0);
is('alleen stopwoorden', KH.zoek(nevoP, 'per een').length, 0);
is('zonder maat in vraag', KH.maatUitVraag(top('appel'), 'appel'), null);
is('gewone zoekvraag werkt nog', top('cola').naam.startsWith('Frisdrank'), true);
console.log('brood per snee top 3:', KH.zoek(nevoP, 'Brood per snee').slice(0, 3).map(p => p.naam).join(' | '));
console.log('glas melk top 3:', KH.zoek(nevoP, 'glas melk').slice(0, 3).map(p => p.naam).join(' | '), '->', JSON.stringify(KH.maatUitVraag(top('glas melk'), 'glas melk')));
// ---------- plus/min bij het aantal ----------
is('stap gram plus', KH.stap(100, 'g', 1), 110);
is('stap gram min', KH.stap(100, 'g', -1), 90);
is('stap gram afronden omhoog', KH.stap(95, 'g', 1), 100);
is('stap gram afronden omlaag', KH.stap(95, 'g', -1), 90);
is('stap gram niet onder 0', KH.stap(5, 'g', -1), 0);
is('stap ml', KH.stap(250, 'ml', 1), 260);
is('stap maat plus', KH.stap(1, 'snee', 1), 2);
is('stap maat min', KH.stap(2, 'snee', -1), 1);
is('stap maat naar half', KH.stap(1, 'snee', -1), 0.5);
is('stap maat niet onder half', KH.stap(0.5, 'snee', -1), 0.5);
is('stap maat vanaf half', KH.stap(0.5, 'snee', 1), 1);
is('stap maat 1,5 plus', KH.stap(1.5, 'snee', 1), 2);
is('stap maat 1,5 min', KH.stap(1.5, 'snee', -1), 1);
is('stap leeg plus', KH.stap(NaN, 'snee', 1), 0.5);
// Deel van de pan
is('deel geen pan', KH.deelFout(333, NaN), 'Vul het gewicht van de hele pan in.');
is('deel geen portie', KH.deelFout(NaN, 1000), 'Vul het gewicht van je portie in.');
is('deel portie te zwaar', KH.deelFout(1200, 1000), 'Je portie is zwaarder dan de hele pan. Controleer de gewichten.');
is('deel pan te zwaar', KH.deelFout(300, 25000), 'Meer dan 20 kilo in de pan? Controleer het gewicht.');
is('deel goed', KH.deelFout(333, 1000), '');
is('deel factor', KH.deelFactor(333, 1000), 0.333);
is('deel factor fout', isNaN(KH.deelFactor(0, 1000)), true);
is('deel hele pan mag', KH.deelFactor(1000, 1000), 1);
{
  const pan = [
    { pid: 'a', naam: 'Spaghetti rauw', aantal: 250, eenheid: 'g', gram: 250, kh100: 70, kh: 175 },
    { pid: 'b', naam: 'Tomatensaus', aantal: 2, eenheid: 'pot', gram: 800, kh100: 8, kh: 64 },
  ];
  const s = KH.schaal(pan, 0.5);
  is('schaal kh', s[0].kh, 87.5);
  is('schaal gram', s[1].gram, 400);
  is('schaal aantal eenheid', s[1].aantal, 1);
  is('schaal origineel blijft', pan[0].kh, 175);
  const d = KH.maaltijdDoc(pan, new Date(2026, 11, 18, 18, 0), 'Avondeten', { portie: 333, pan: 1000 });
  is('deel doc totaal', d.totaal, KH.rond(239 * 0.333));
  is('deel doc regel', d.items[0].kh, KH.rond(175 * 0.333));
  is('deel doc regel gram', d.items[0].gram, KH.rond(250 * 0.333));
  is('deel doc info', JSON.stringify(d.deel), JSON.stringify({ portie: 333, pan: 1000, panTotaal: 239 }));
  is('deel doc klopt', KH.maaltijdKlopt(d), true);
  is('deel doc fout deel', KH.maaltijdKlopt({ ...d, deel: { portie: 2000, pan: 1000, panTotaal: 239 } }), false);
  const z = KH.maaltijdDoc(pan, new Date(2026, 11, 18, 18, 0), 'Avondeten', { portie: 2000, pan: 1000 });
  is('ongeldig deel: hele pan', z.totaal, 239);
  is('ongeldig deel: geen info', z.deel, undefined);
  is('zonder deel geen info', KH.maaltijdDoc(pan, new Date(2026, 11, 18, 18, 0), 'Avondeten').deel, undefined);
}

// Mijn hyperplan
is('plan leeg', KH.schoonPlan(undefined), '');
is('plan geen tekst', KH.schoonPlan(42), '');
is('plan regels', KH.schoonPlan('  1. Meten  \r\n2. Bellen\r\n'), '1. Meten\n2. Bellen');
is('plan veel witregels', KH.schoonPlan('a\n\n\n\n\n\nb'), 'a\n\n\nb');
is('plan maximaal', KH.schoonPlan('x'.repeat(5000)).length, 4000);
{
  const b = KH.maakBackup({ hyperplan: 'Stap 1\nStap 2' }, new Date(2026, 11, 18), '1.31');
  is('backup plan mee', b.hyperplan, 'Stap 1\nStap 2');
  is('backup plan terug', KH.leesBackup(JSON.stringify(b)).data.hyperplan, 'Stap 1\nStap 2');
  const oud = { ...b }; delete oud.hyperplan;
  is('oude backup zonder plan', KH.leesBackup(JSON.stringify(oud)).data.hyperplan, null);
  is('backup plan rare waarde', KH.leesBackup(JSON.stringify({ ...b, hyperplan: { x: 1 } })).data.hyperplan, null);
  is('backup zonder plan', KH.maakBackup({}, new Date(2026, 11, 18), '1.31').hyperplan, '');
  const b2 = KH.maakBackup({ hyperplan: 'Hoog', hypoplan: '15 g snel' }, new Date(2026, 11, 18), '1.32');
  const t2 = KH.leesBackup(JSON.stringify(b2)).data;
  is('backup hypoplan terug', t2.hypoplan, '15 g snel');
  is('backup beide plannen apart', t2.hyperplan, 'Hoog');
  const oud2 = { ...b2 }; delete oud2.hypoplan;
  is('oude backup zonder hypoplan', KH.leesBackup(JSON.stringify(oud2)).data.hypoplan, null);
}

// Lijsten bijwerken
is('versie nieuwer', KH.vergelijkVersie('2027/10.0', '2025/9.0'), 1);
is('versie ouder', KH.vergelijkVersie('2025/9.0', '2027/10.0'), -1);
is('versie gelijk', KH.vergelijkVersie('2025/9.0', '2025/9.0'), 0);
is('versie 10 na 9', KH.vergelijkVersie('2025/10.0', '2025/9.0'), 1);
is('versie portie', KH.vergelijkVersie('2.2 (01-03-2027)', '2.1 (01-12-2026)'), 1);
is('versie leeg', KH.vergelijkVersie('', '2025/9.0'), 0);
{
  const rij = i => ({ code: i, naam: 'Nepproduct ' + i, kh100: 10, basis: 'g' });
  const nevoLijst = (n, versie) => ({ versie, producten: Array.from({ length: n }, (_, i) => rij(i + 1)) });
  const goed = nevoLijst(1200, '2027/10.0');
  is('nevo goed', KH.controleerNevo(goed), { ok: true, versie: '2027/10.0', aantal: 1200 });
  is('nevo te klein', KH.controleerNevo(nevoLijst(10, '2027/10.0')).ok, false);
  is('nevo zonder versie', KH.controleerNevo({ producten: goed.producten }).ok, false);
  is('nevo kapot', KH.controleerNevo('<html>').ok, false);
  is('nevo null', KH.controleerNevo(null).ok, false);
  const rommel = nevoLijst(1200, '2027/10.0'); rommel.producten.push(...Array(200).fill({ naam: 'x', kh100: 'abc' }));
  is('nevo veel rommel', KH.controleerNevo(rommel).ok, false);
  const codes = {}; for (let i = 1; i <= 1100; i++) codes[i] = { e: [['stuk', 50]] };
  is('portie goed', KH.controleerPortie({ versie: '2.2', codes }).ok, true);
  is('portie te klein', KH.controleerPortie({ versie: '2.2', codes: { 1: {} } }).ok, false);
  is('portie geen codes', KH.controleerPortie({ versie: '2.2' }).ok, false);
  const app = nevoLijst(1200, '2025/9.0');
  is('kies nieuwere download', KH.kiesLijst(app, goed, KH.controleerNevo).bron, 'download');
  is('kies app als download ouder', KH.kiesLijst(goed, app, KH.controleerNevo).bron, 'app');
  is('kies app als gelijk', KH.kiesLijst(app, app, KH.controleerNevo).bron, 'app');
  is('kies app als download kapot', KH.kiesLijst(app, { versie: '2099/1' }, KH.controleerNevo).bron, 'app');
  is('kies app zonder download', KH.kiesLijst(app, null, KH.controleerNevo).bron, 'app');
  is('kies download als app-lijst mist', KH.kiesLijst(null, goed, KH.controleerNevo).bron, 'download');
  // De echte lijsten in de repository moeten door de controle komen
  const echt = require('../data/nevo.json'), echtP = require('../data/portie.json');
  is('echte nevo ok', KH.controleerNevo(echt).ok, true);
  is('echte portie ok', KH.controleerPortie(echtP).ok, true);
}

// 1.36: recent, gerechten, kopie, samenvoegen, portie
{
  const hist = [
    { tijd: '2026-12-17T08:00', items: [{ pid: 'p1', aantal: 2, eenheid: 'snee' }, { pid: 'p2', aantal: 1, eenheid: 'stuk' }] },
    { tijd: '2026-12-18T08:00', items: [{ pid: 'p2', aantal: 2, eenheid: 'stuk' }, { pid: 'p9', aantal: 100, eenheid: 'g', schatting: true }] }
  ];
  is('recent uit historie nieuwste eerst', KH.recentLijst([], hist).map(r => r.pid), ['p2', 'p1']);
  is('recent laatste hoeveelheid', KH.recentLijst([], hist)[0].aantal, 2);
  is('recent eigen lijst eerst, geen dubbele', KH.recentLijst([{ pid: 'p1', aantal: 3, eenheid: 'snee' }], hist).map(r => r.pid + r.aantal), ['p13', 'p22']);
  is('recent geen schatting', KH.recentLijst([], hist).some(r => r.pid === 'p9'), false);
  is('recent max', KH.recentLijst(Array.from({ length: 20 }, (_, i) => ({ pid: 'x' + i })), []).length, KH.RECENT_MAX);
  is('recent rommel', KH.recentLijst([null, { pid: 5 }, 'x'], null), []);
  is('zetRecent vooraan', KH.zetRecent([{ pid: 'a' }, { pid: 'b' }], { pid: 'b', aantal: 1, eenheid: 'g' }).map(r => r.pid), ['b', 'a']);
  const zoek = id => lijst.find(p => p.id === id);
  is('gerecht totaal', KH.gerechtTotaal({ items: [{ pid: 'p1', aantal: 2, eenheid: 'snee' }, { pid: 'p2', aantal: 1, eenheid: 'stuk' }] }, zoek), 46);
  is('gerecht totaal ontbreekt', KH.gerechtTotaal({ items: [{ pid: 'weg', aantal: 1, eenheid: 'g' }] }, zoek), NaN);
  const k = KH.kopieProduct(brood);
  is('kopie naam', k.naam, 'Testbrood volkoren (kopie)');
  is('kopie geen ean', k.ean, '');
  is('kopie geen id', 'id' in k, false);
  is('kopie zelfde kh', k.kh100, 40);
  is('kopie van kopie', KH.kopieProduct(k).naam, 'Testbrood volkoren (kopie)');
  is('kopie origineel heel', brood.eenheden.length, 1);
  k.eenheden.push({ naam: 'x', gram: 1 }); is('kopie los van origineel', brood.eenheden.length, 1);
  const s = KH.voegSamen({ producten: [brood], gerechten: [{ id: 'g1' }] }, { producten: [{ ...appel }, { ...brood }, { ...kaas, id: 'nieuw', ean: '04006381333931' }], gerechten: [{ id: 'g1' }, { id: 'g2' }] });
  is('samen producten', s.producten.map(p => p.id), ['p1', 'p2']);
  is('samen gerechten', s.gerechten.map(g => g.id), ['g1', 'g2']);
  is('samen tellers', [s.toegevoegd.producten, s.toegevoegd.gerechten, s.dubbel], [1, 1, 3]);
  is('portie kh', KH.khPortie('57', '40'), 22.8);
  is('portie komma', KH.khPortie('12,5', 200), 25);
  is('portie leeg', KH.khPortie('57', ''), NaN);
  is('portie nul', KH.khPortie('57', 0), NaN);
  const b = KH.maakBackup({ producten: [brood] }, new Date(2026, 11, 19), '1.36'); b.export = true;
  is('export herkend', KH.leesBackup(JSON.stringify(b)).export, true);
  is('gewone backup geen export', KH.leesBackup(JSON.stringify(KH.maakBackup({}, new Date(2026, 11, 19), '1.36'))).export, false);
}

// Controlecode van GitHub
{
  const h = '267ee19fcf7134b062374d7911ee76463439b3cca1a0373753c1ba6eedd7ed05';
  is('digest goed', KH.shaUitDigest('sha256:' + h), h);
  is('digest hoofdletters', KH.shaUitDigest('SHA256:' + h.toUpperCase()), h);
  is('digest leeg', KH.shaUitDigest(undefined), '');
  is('digest te kort', KH.shaUitDigest('sha256:abc'), '');
  is('digest ander soort', KH.shaUitDigest('md5:' + h), '');
}

// Grens per product
{
  is('5000 g mag', KH.hoeveelheidGoed(5000), true);
  is('5001 g te veel', KH.hoeveelheidGoed(5001), false);
  is('0 g niet', KH.hoeveelheidGoed(0), false);
  is('NaN niet', KH.hoeveelheidGoed(NaN), false);
  is('999999999 tabletten te veel', KH.hoeveelheidGoed(999999999 * 3), false);
}

// Mijn plannen in stappen (1.39)
{
  const o = KH.schoonPlanObj({ stappen: ['  Meet je  suiker ', '', 42, 'Neem 15 g'], naam: ' Mama ', tel: '06-12 34 56 78abc', gewijzigd: '2026-12-21', gecontroleerd: 'gisteren' });
  is('plan stappen schoon', JSON.stringify(o.stappen), JSON.stringify(['Meet je suiker', 'Neem 15 g']));
  is('plan naam schoon', o.naam, 'Mama');
  is('plan tel schoon', o.tel, '06-12 34 56 78');
  is('plan datum goed', o.gewijzigd, '2026-12-21');
  is('plan datum fout wordt leeg', o.gecontroleerd, '');
  is('plan rare waarde', JSON.stringify(KH.schoonPlanObj('tekst')), JSON.stringify({ stappen: [], naam: '', tel: '', gewijzigd: '', gecontroleerd: '' }));
  is('plan max stappen', KH.schoonPlanObj({ stappen: Array(80).fill('x') }).stappen.length, 50);
  is('plan stap max lengte', KH.schoonStap('y'.repeat(900)).length, 500);
  is('plan leeg', KH.planLeeg(KH.schoonPlanObj({})), true);
  is('plan alleen contact niet leeg', KH.planLeeg(KH.schoonPlanObj({ tel: '112' })), false);
  is('plan als tekst', KH.planAlsTekst(o), '1. Meet je suiker\n2. Neem 15 g\n\nContact: Mama, 06-12 34 56 78');
  is('leeg plan als tekst', KH.planAlsTekst(KH.schoonPlanObj({})), '');
  is('voorstel nummers weg', JSON.stringify(KH.planVoorstel('1. Meten\n2) Eten\n\n- Wachten 15 min\n• Opnieuw meten\nBellen: 0612345678')), JSON.stringify(['Meten', 'Eten', 'Wachten 15 min', 'Opnieuw meten', 'Bellen: 0612345678']));
  is('voorstel getal in tekst blijft', JSON.stringify(KH.planVoorstel('15 g druivensuiker')), JSON.stringify(['15 g druivensuiker']));
  is('voorstel leeg', KH.planVoorstel('').length, 0);
  const b = KH.maakBackup({ hypoplan: KH.planAlsTekst(o), plannen: { hypo: o } }, new Date(2026, 11, 21), '1.39');
  const t = KH.leesBackup(JSON.stringify(b)).data;
  is('backup plan stappen terug', JSON.stringify(t.plannen.hypo), JSON.stringify(o));
  is('backup hyper zonder stappenplan', t.plannen.hyper, null);
  is('backup tekst voor oude versie', t.hypoplan, '1. Meet je suiker\n2. Neem 15 g\n\nContact: Mama, 06-12 34 56 78');
  const oud = KH.leesBackup(JSON.stringify(KH.maakBackup({ hypoplan: 'oud' }, new Date(), '1.38.5'))).data;
  is('oude backup zonder stappen', oud.plannen.hypo, null);
  is('oude backup tekst blijft', oud.hypoplan, 'oud');
  const raar = { ...b, plannen: { hypo: 'x', hyper: [1] } };
  is('backup rare plannen', KH.leesBackup(JSON.stringify(raar)).data.plannen.hypo, null);
  is('backup rare plannen 2', KH.leesBackup(JSON.stringify(raar)).data.plannen.hyper, null);
}

// 1.40: notitie, back-upherinnering, aanpassen, delen
{
  is('notitie schoon', KH.schoneNotitie('  uit   eten\n gesport '), 'uit eten gesport');
  is('notitie max', KH.schoneNotitie('x'.repeat(300)).length, 200);
  is('notitie geen tekst', KH.schoneNotitie(5), '');
  const nu = new Date(2026, 11, 22, 20, 0);
  is('herinnering nooit back-up', KH.backupHerinnering('', nu, 14, true, ''), { tonen: true, oud: null });
  is('herinnering zonder gegevens niet', KH.backupHerinnering('', nu, 14, false, '').tonen, false);
  is('herinnering 13 dagen niet', KH.backupHerinnering('2026-12-09T10:00', nu, 14, true, ''), { tonen: false, oud: 13 });
  is('herinnering 14 dagen wel', KH.backupHerinnering('2026-12-08T23:59', nu, 14, true, ''), { tonen: true, oud: 14 });
  is('herinnering uit', KH.backupHerinnering('2026-01-01T10:00', nu, 0, true, '').tonen, false);
  is('herinnering later t/m vandaag', KH.backupHerinnering('2026-01-01T10:00', nu, 7, true, '2026-12-22').tonen, false);
  is('herinnering later voorbij', KH.backupHerinnering('2026-01-01T10:00', nu, 7, true, '2026-12-21').tonen, true);
  is('herinnering over jaargrens', KH.backupHerinnering('2026-12-25T10:00', new Date(2027, 0, 8), 14, true, '').oud, 14);
  const pan = [{ naam: 'Pasta', pid: 'a', aantal: 300, eenheid: 'g', gram: 300, kh100: 72, kh: 216 }, { naam: 'Saus', pid: 'b', aantal: 1, eenheid: 'pot', gram: 400, kh100: 8, kh: 32 }];
  const doc = KH.maaltijdDoc(pan, new Date(2026, 11, 22, 18, 0), 'Avondeten', { portie: 333, pan: 1000 });
  const terug = KH.ontschaal(doc.items, doc.deel);
  is('ontschaal pasta aantal', terug[0].aantal, 300);
  const opnieuw = KH.maaltijdDoc(terug, new Date(2026, 11, 22, 18, 0), 'Avondeten', { portie: 333, pan: 1000 });
  is('ontschaal zelfde totaal', opnieuw.totaal, doc.totaal);
  is('ontschaal zelfde regels', opnieuw.items.map(i => i.kh), doc.items.map(i => i.kh));
  is('ontschaal zonder deel ongewijzigd', KH.ontschaal(pan, undefined)[1].kh, 32);
  const ms = [
    { id: '1', datum: '2026-12-21', tijd: '2026-12-21T08:00', moment: 'Ontbijt', totaal: 43.3, items: [{ naam: 'Brood; volkoren', aantal: 76, eenheid: 'g', gram: 76, kh: 43.3 }], notitie: 'uit eten "gezellig"' },
    { id: '2', datum: '2026-12-22', tijd: '2026-12-22T12:30', moment: 'Lunch', totaal: 12, items: [{ naam: '=SOM(A1)', aantal: 250, eenheid: 'g', basis: 'ml', gram: 250, kh: 12 }] },
    { id: '3', datum: '2026-12-10', tijd: '2026-12-10T12:30', moment: 'Lunch', totaal: 5, items: [{ naam: 'Oud', aantal: 1, eenheid: 'g', gram: 1, kh: 5 }] }
  ];
  is('periode filter', KH.inPeriode(ms, '2026-12-16', '2026-12-22').map(m => m.id), ['1', '2']);
  const csv = KH.historieCsv(ms, '2026-12-16', '2026-12-22').split('\r\n');
  is('csv kop', csv[0], 'Datum;Tijd;Moment;Product;Hoeveelheid;Koolhydraten (g);Maaltijd totaal (g);Notitie');
  is('csv regel', csv[1], '21-12-2026;08:00;Ontbijt;"Brood; volkoren";76 g;43,3;43,3;"uit eten ""gezellig"""');
  is('csv formule onschadelijk', csv[2], '22-12-2026;12:30;Lunch;"\'=SOM(A1)";250 ml;12;12;');
  is('datum lang', KH.datumLang('2026-12-22'), 'dinsdag 22 december 2026');
  const rg = KH.historieRegels(ms, '2026-12-16', '2026-12-22', 'Pieter', new Date(2026, 11, 22));
  is('pdf regels kop', rg[1].t, 'Pieter · 16-12-2026 t/m 22-12-2026 · gemaakt 22-12-2026');
  is('pdf regels gemiddelde', rg[4].t, '2 maaltijden op 2 dagen · gemiddeld 27,7 g per dag (dagen met invoer)');
  is('pdf regels notitie', rg.some(r => r.t === 'Notitie: uit eten "gezellig"'), true);
  is('pdf regels geen insuline', rg[2].t.includes('geen insuline'), true);
  is('pdf leeg', KH.historieRegels([], '2026-12-16', '2026-12-22', '', new Date()).pop().t, 'Geen maaltijden in deze periode.');
  const pdf = KH.maakPdf(rg);
  is('pdf begint goed', pdf.slice(0, 8), '%PDF-1.4');
  is('pdf eindigt goed', pdf.trim().endsWith('%%EOF'), true);
  is('pdf alleen bytes', [...pdf].every(c => c.charCodeAt(0) < 256), true);
  const xr = +/startxref\n(\d+)/.exec(pdf)[1];
  is('pdf xref klopt', pdf.slice(xr, xr + 4), 'xref');
  const veel = Array.from({ length: 200 }, (_, i) => ({ t: 'Regel ' + i }));
  is('pdf meerdere paginas', /\/Count (\d+)/.exec(KH.maakPdf(veel))[1] > 1, true);
  is('pdf haakjes ontsnapt', KH.maakPdf([{ t: 'a (b) c\\' }]).includes('(a \\(b\\) c\\\\)'), true);
}

// 1.41: historie zoeken, back-updatum
{
  const m = { moment: 'Avondeten', notitie: 'uit eten', items: [{ naam: 'Pasta gekookt' }, { naam: 'Crème fraîche' }] };
  is('zoek leeg past', KH.maaltijdPast(m, '  '), true);
  is('zoek product', KH.maaltijdPast(m, 'pasta'), true);
  is('zoek zonder accent', KH.maaltijdPast(m, 'creme'), true);
  is('zoek moment', KH.maaltijdPast(m, 'avond'), true);
  is('zoek notitie', KH.maaltijdPast(m, 'Uit Eten'), true);
  is('zoek twee woorden', KH.maaltijdPast(m, 'pasta eten'), true);
  is('zoek niet', KH.maaltijdPast(m, 'rijst'), false);
  const nu = new Date(2026, 11, 22, 21, 0);
  is('datum lang vandaag', KH.datumTijdLang('2026-12-22T19:59', nu), 'dinsdag 22 december 2026 om 19:59 (vandaag)');
  is('datum lang gisteren', KH.datumTijdLang('2026-12-21T08:00', nu), 'maandag 21 december 2026 om 08:00 (gisteren)');
  is('datum lang dagen', KH.datumTijdLang('2026-12-08T08:00', nu), 'dinsdag 8 december 2026 om 08:00 (14 dagen geleden)');
  is('datum lang onleesbaar', KH.datumTijdLang('x', nu), 'x');
}

// 1.44: instellingen in de back-up, invoer
{
  const b = KH.maakBackup({ instellingen: { recent: [{ pid: 'p1', aantal: 2, eenheid: 'snee' }, { pid: 5 }, null], backupDagen: 30 } }, new Date(2026, 11, 23), '1.44');
  const t = KH.leesBackup(JSON.stringify(b)).data;
  is('backup recent terug (fout weg)', t.instellingen.recent, [{ pid: 'p1', aantal: 2, eenheid: 'snee' }]);
  is('backup herinnering terug', t.instellingen.backupDagen, 30);
  const oud = { ...b }; delete oud.instellingen;
  is('oude backup zonder instellingen', KH.leesBackup(JSON.stringify(oud)).data.instellingen, null);
  is('backup rare herinnering', KH.leesBackup(JSON.stringify({ ...b, instellingen: { backupDagen: 3 } })).data.instellingen, { recent: null, backupDagen: null });
  is('backup zonder instellingen standaard', KH.maakBackup({}, new Date(), '1.44').instellingen, { recent: [], backupDagen: 14 });
  is('getal komma', KH.getal('76,5'), 76.5);
  is('getal punt', KH.getal('76.5'), 76.5);
  is('getal spaties', KH.getal(' 1 000 '), 1000);
  is('getal leeg', isNaN(KH.getal('')), true);
  is('getal twee komma', isNaN(KH.getal('1,2,3')), true);
  is('getal letters', isNaN(KH.getal('12a')), true);
  is('getal negatief wordt gelezen maar geweigerd bij hoeveelheid', [KH.getal('-5'), KH.hoeveelheidGoed(-5)], [-5, false]);
  is('getal half', KH.getal(',5'), 0.5);
}

// 1.45: dubbelen in zoekresultaten
{
  const eigen = { id: 'e1', naam: 'Appel z schil gem', kh100: 12 }, n1 = { id: 'n1', naam: 'Appel z schil gem', kh100: 12, nevo: true }, n2 = { id: 'n2', naam: 'Appel m schil gem', kh100: 12, nevo: true }, n3 = { id: 'n3', naam: 'appel z schil gem', kh100: 11, nevo: true };
  is('dubbel: NEVO-kopie weg', KH.zonderDubbel([eigen, n1, n2]).map(p => p.id), ['e1', 'n2']);
  is('dubbel: andere waarde blijft', KH.zonderDubbel([eigen, n3]).map(p => p.id), ['e1', 'n3']);
  is('dubbel: zonder eigen alles', KH.zonderDubbel([n1, n2]).map(p => p.id), ['n1', 'n2']);
  is('dubbel: twee eigen blijven', KH.zonderDubbel([eigen, { ...eigen, id: 'e2' }]).length, 2);
  const melkEigen = { id: 'e3', naam: 'Melk halfvol', kh100: 4.7, basis: 'ml' }, melkNevoG = { id: 'n4', naam: 'Melk halfvol', kh100: 4.7, nevo: true }, melkNevoMl = { ...melkNevoG, id: 'n5', basis: 'ml' };
  is('dubbel: andere basis blijft (ml tegen g)', KH.zonderDubbel([melkEigen, melkNevoG]).map(p => p.id), ['e3', 'n4']);
  is('dubbel: zelfde basis ml weg', KH.zonderDubbel([melkEigen, melkNevoMl]).map(p => p.id), ['e3']);
  is('dubbel: twee spaties en hoofdletters', KH.zonderDubbel([{ ...melkEigen, naam: 'MELK  halfvol' }, melkNevoMl]).map(p => p.id), ['e3']);
  is('dubbel: accenten', KH.zonderDubbel([{ id: 'e9', naam: 'Crème fraîche', kh100: 3 }, { id: 'n9', naam: 'Creme fraiche', kh100: 3, nevo: true }]).map(p => p.id), ['e9']);
  is('dubbel: 4,70 is 4,7', KH.zonderDubbel([{ ...melkEigen, kh100: KH.getal('4,70') }, melkNevoMl]).map(p => p.id), ['e3']);
  is('zoeken: accent maakt niet uit', [KH.norm('Crème fraîche'), KH.norm('PINDAKAAS')], ['creme fraiche', 'pindakaas']);
  is('dubbel: g tegen ml andersom blijft', KH.zonderDubbel([{ ...eigen }, { ...n1, basis: 'ml' }]).map(p => p.id), ['e1', 'n1']);
}

console.log(ok + ' goed, ' + fout + ' fout (eind)');

// ---------- 1.48: gram of ml bij Open Food Facts, hypo in het dagtotaal ----------
{
  const off = x => { const r = KH.vanAI(KH.vanOFF({ status: 1, product: { product_name: 'X', nutriments: { carbohydrates_100g: 22 }, ...x } }, '1')); return [r.basis, !!r.basisOnzeker, r.eenheden.length]; };
  is('off ijs in ml: zelf kiezen', off({ quantity: '900 ml', serving_size: '100 ml', serving_quantity: 100, categories_tags: ['en:frozen-foods', 'en:ice-creams'] }), ['g', true, 0]);
  is('off plantaardig is geen bewijs voor drank', off({ quantity: '250 ml', categories_tags: ['en:plant-based-foods-and-beverages', 'en:sauces'] }), ['g', true, 0]);
  is('off ml zonder categorie: zelf kiezen', off({ quantity: '1 L' }), ['g', true, 0]);
  is('off melk', off({ quantity: '1 l', categories_tags: ['en:dairies', 'en:milks'] }), ['ml', false, 0]);
  is('off blikjes', off({ quantity: '6 x 33 cl', categories_tags: ['en:beverages'] }), ['ml', false, 0]);
  is('off soeppoeder met liter erbij is gram', off({ quantity: '150 g (voor 1 l)' }), ['g', false, 0]);
  is('off drankpoeder is gram', off({ quantity: '500 g', categories_tags: ['en:beverages'] }), ['g', false, 0]);
  is('off zonder hoeveelheid is gram', off({}), ['g', false, 0]);
  const d = '2026-12-25', m = (moment, totaal, uur) => ({ datum: d, tijd: d + 'T' + uur, moment, totaal, items: [] });
  is('hypo apart, dagtotaal gelijk', (x => [x.totaal, x.hypo])(KH.perDag([m('Lunch', 50, '12:00'), m('Hypo', 15, '15:00')])[0]), [65, 15]);
  is('dag zonder hypo', KH.perDag([m('Lunch', 50, '12:00')])[0].hypo, 0);
  is('alleen hypo', KH.hypoTotaal([m('Hypo', 15, '15:00'), m('Hypo', 10.4, '16:00')]), 25.4);
  const pdf = l => KH.historieRegels(l, d, d, '', new Date()).find(r => /dagtotaal/.test(r.t)).t;
  is('pdf hypo erbij', /dagtotaal 65,0? g, waarvan 15,0? g hypo$|dagtotaal 65 g, waarvan 15 g hypo$/.test(pdf([m('Lunch', 50, '12:00'), m('Hypo', 15, '15:00')])), true);
  is('pdf zonder hypo ongewijzigd', /hypo/.test(pdf([m('Lunch', 50, '12:00')])), false);
}
console.log(ok + ' goed, ' + fout + ' fout (1.48)');

// ---------- 1.49: ontbrekende koolhydraten in een back-up zijn niet 0 ----------
{
  const lees = kh100 => { const r = KH.leesBackup(JSON.stringify({ ...bk, producten: [{ id: 'x', naam: 'Test', kh100, eenheden: [] }] })); return [r.data.producten.length, r.overgeslagen]; };
  is('backup kh leeg (null) overgeslagen', lees(null), [0, 1]);
  is('backup kh leeg (tekst) overgeslagen', lees(''), [0, 1]);
  is('backup kh ontbreekt overgeslagen', lees(undefined), [0, 1]);
  is('backup kh echte 0 blijft', lees(0), [1, 0]);
  is('backup kh gewone waarde blijft', lees(12.5), [1, 0]);
}
console.log(ok + ' goed, ' + fout + ' fout (1.49)');
process.exit(fout ? 1 : 0);
