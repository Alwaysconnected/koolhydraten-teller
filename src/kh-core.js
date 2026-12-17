// Rekenlogica voor de koolhydraten-teller. Geen insuline: alleen koolhydraten.
(function (g) {
  const KH = {};

  // "12,5" of "12.5" -> 12.5; alles wat geen getal is -> NaN
  KH.getal = function (s) {
    if (s === null || s === undefined) return NaN;
    if (typeof s === 'number') return isFinite(s) ? s : NaN;
    s = String(s).trim().replace(/\s/g, '').replace(',', '.');
    if (!/^-?\d*\.?\d+$/.test(s)) return NaN;
    return parseFloat(s);
  };

  KH.norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  KH.rond = x => Math.round(x * 10) / 10;

  // Aantal + eenheid -> grammen. Eenheid 'g' betekent gram.
  KH.grammen = function (p, aantal, eenheid) {
    if (!(aantal > 0)) return NaN;
    if (!eenheid || eenheid === 'g') return aantal;
    const e = (p.eenheden || []).find(x => x.naam === eenheid);
    return e && e.gram > 0 ? aantal * e.gram : NaN;
  };

  // Koolhydraten in grammen voor een hoeveelheid van een product
  KH.kh = function (p, aantal, eenheid) {
    if (!(p && p.kh100 >= 0 && p.kh100 <= 100)) return NaN;
    const gr = KH.grammen(p, aantal, eenheid);
    return isFinite(gr) ? gr * p.kh100 / 100 : NaN;
  };

  KH.totaal = rows => rows.reduce((s, r) => s + (isFinite(r.kh) ? r.kh : 0), 0);

  // Zoeken op naam, merk of streepjescode; alle woorden moeten voorkomen
  KH.zoek = function (lijst, q) {
    const n = KH.norm(q);
    const opNaam = (a, b) => KH.norm(a.naam).localeCompare(KH.norm(b.naam), 'nl');
    if (!n) return lijst.slice().sort(opNaam);
    const w = n.split(/\s+/);
    return lijst
      .filter(p => {
        const h = KH.norm(p.naam + ' ' + (p.merk || '') + ' ' + (p.ean || '') + ' ' + (p.syn || ''));
        return w.every(x => h.includes(x));
      })
      .sort((a, b) => {
        const sa = KH.norm(a.naam).startsWith(n) ? 0 : 1;
        const sb = KH.norm(b.naam).startsWith(n) ? 0 : 1;
        return sa - sb || opNaam(a, b);
      });
  };

  // Controlecijfer van EAN-8, UPC-A (12) en EAN-13/14
  KH.eanGeldig = function (s) {
    s = String(s || '');
    if (!/^(\d{8}|\d{12,14})$/.test(s)) return false;
    const d = s.split('').map(Number);
    const c = d.pop();
    let som = 0;
    d.reverse().forEach((x, i) => { som += x * (i % 2 === 0 ? 3 : 1); });
    return (10 - som % 10) % 10 === c;
  };

  // Zelfde product? Houdt rekening met UPC-A (12) vs EAN-13 met voorloopnul
  KH.zelfdeEan = (a, b) => !!a && !!b && (a === b || '0' + a === b || a === '0' + b);

  KH.valideer = function (p) {
    const f = [];
    if (!p.naam || !String(p.naam).trim()) f.push('Vul een naam in.');
    if (!(p.kh100 >= 0 && p.kh100 <= 100)) f.push('Koolhydraten per 100 g moet een getal tussen 0 en 100 zijn.');
    if (p.ean && !KH.eanGeldig(p.ean)) f.push('De streepjescode klopt niet. Controleer de cijfers.');
    const eh = p.eenheden || [];
    eh.forEach(e => {
      if (!e.naam || !String(e.naam).trim()) f.push('Elke eenheid heeft een naam nodig.');
      else if (!(e.gram > 0 && e.gram <= 5000)) f.push('Vul bij "' + e.naam + '" een gewicht in gram in.');
    });
    const namen = eh.map(e => KH.norm(e.naam)).filter(Boolean);
    if (new Set(namen).size !== namen.length) f.push('Twee eenheden hebben dezelfde naam.');
    if (namen.includes('g') || namen.includes('gram')) f.push('Gram zit er al standaard in.');
    return f;
  };

  // Antwoord van Claude (etiket of online) omzetten naar veilige velden.
  // Onbekend of onzin wordt NaN of leeg; nooit een gok invullen.
  // Eerste getal uit tekst als "57 g" of "ca. 21,5g"; geen getal -> NaN
  KH.getalUit = function (s) {
    if (typeof s === 'number') return isFinite(s) ? s : NaN;
    const m = String(s ?? '').match(/-?\d+(?:[.,]\d+)?/);
    return m ? KH.getal(m[0]) : NaN;
  };

  KH.vanAI = function (o) {
    if (o && typeof o === 'object' && o.product && typeof o.product === 'object') o = { ...o.product, bronnen: o.bronnen };
    if (!o || typeof o !== 'object' || o.gevonden === false) return null;
    let kh = KH.getalUit(o.koolhydraten_per_100g ?? o.koolhydraten_per_100_g ?? o.koolhydraten);
    const r = {
      naam: typeof o.naam === 'string' ? o.naam.trim().slice(0, 80) : '',
      merk: typeof o.merk === 'string' ? o.merk.trim().slice(0, 60) : '',
      kh100: NaN, eenheden: [], berekend: false,
      opmerking: typeof o.opmerking === 'string' ? o.opmerking.trim().slice(0, 300) : ''
    };
    // Alleen per portie bekend? Dan zelf per 100 g uitrekenen (niet door Claude laten rekenen)
    const pKh = KH.getalUit(o.koolhydraten_per_portie), pGr = KH.getalUit(o.portie_gram);
    const portieOk = pKh >= 0 && pGr > 0 && pGr <= 5000 && pKh <= pGr;
    if (!(kh >= 0 && kh <= 100) && portieOk) { kh = pKh / pGr * 100; r.berekend = true; }
    r.kh100 = kh >= 0 && kh <= 100 ? KH.rond(kh) : NaN;
    if (portieOk) {
      const pn = typeof o.portie_naam === 'string' && o.portie_naam.trim() ? o.portie_naam.trim().slice(0, 30) : 'portie';
      r.eenheden.push({ naam: pn, gram: KH.rond(pGr) });
    }
    if (Array.isArray(o.eenheden)) {
      o.eenheden.slice(0, 6).forEach(e => {
        const gr = KH.getalUit(e && e.gram);
        if (e && typeof e.naam === 'string' && e.naam.trim() && gr > 0 && gr <= 5000 && !r.eenheden.some(x => KH.norm(x.naam) === KH.norm(e.naam)))
          r.eenheden.push({ naam: e.naam.trim().slice(0, 30), gram: KH.rond(gr) });
      });
    }
    if (!isFinite(r.kh100)) return null;
    return r;
  };

  // ---------- historie en logboek ----------
  const twee = n => String(n).padStart(2, '0');
  // Lokale datum JJJJ-MM-DD (nooit toISOString: dat is UTC)
  KH.datum = d => d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate());
  // Lokale tijd voor datetime-local veld: JJJJ-MM-DDTUU:MM
  KH.lokaalVeld = d => KH.datum(d) + 'T' + twee(d.getHours()) + ':' + twee(d.getMinutes());

  // Maaltijd vastleggen met de waarden zoals ze op dat moment waren
  KH.MOMENTEN = ['Ontbijt', 'Lunch', 'Avondeten', 'Snack', 'Tussendoor', 'Snoep'];
  // Voorstel op basis van het uur; de gebruiker kan het altijd wijzigen
  KH.momentVoor = function (d) {
    const m = d.getHours() * 60 + d.getMinutes();
    if (m >= 360 && m < 630) return 'Ontbijt';
    if (m >= 690 && m < 840) return 'Lunch';
    if (m >= 1020 && m < 1230) return 'Avondeten';
    return 'Tussendoor';
  };

  KH.maaltijdDoc = function (rows, tijd, moment) {
    const items = rows.map(r => {
      const i = { naam: r.naam, pid: r.pid || '', aantal: r.aantal, eenheid: r.eenheid, gram: KH.rond(r.gram), kh100: r.kh100, kh: KH.rond(r.kh) };
      if (r.schatting) i.schatting = true;
      return i;
    });
    const doc = { tijd: KH.lokaalVeld(tijd), datum: KH.datum(tijd), moment: KH.MOMENTEN.includes(moment) ? moment : KH.momentVoor(tijd), items, totaal: KH.rond(KH.totaal(rows)) };
    if (items.some(i => i.schatting)) doc.fotoschatting = true;
    return doc;
  };

  // Dagtotalen voor de laatste n dagen t/m eindDatum, ook dagen zonder maaltijden
  KH.dagTotalen = function (maaltijden, eind, n) {
    const som = {};
    maaltijden.forEach(x => { if (x && x.datum) som[x.datum] = (som[x.datum] || 0) + (x.totaal || 0); });
    const r = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(eind.getFullYear(), eind.getMonth(), eind.getDate() - i);
      const k = KH.datum(d);
      r.push({ datum: k, totaal: KH.rond(som[k] || 0), heeft: k in som });
    }
    return r;
  };
  // Gemiddelde over de dagen waarop iets is opgeslagen
  KH.gemiddelde = dagen => { const m = dagen.filter(d => d.heeft); return m.length ? KH.rond(m.reduce((s, d) => s + d.totaal, 0) / m.length) : NaN; };

  // Gerecht: vaste combinatie van producten en hoeveelheden (zonder koolhydraten, die rekenen we opnieuw)
  KH.gerechtDoc = (naam, rows) => ({ naam: String(naam).trim().slice(0, 60), items: rows.map(r => ({ pid: r.pid || '', naam: r.naam, aantal: r.aantal, eenheid: r.eenheid })) });

  // Maaltijden groeperen per dag, nieuwste eerst
  KH.perDag = function (maaltijden) {
    const m = new Map();
    maaltijden.forEach(x => { if (!m.has(x.datum)) m.set(x.datum, []); m.get(x.datum).push(x); });
    return [...m.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([datum, lijst]) => ({
        datum,
        maaltijden: lijst.sort((a, b) => b.tijd.localeCompare(a.tijd)),
        totaal: KH.rond(lijst.reduce((s, x) => s + (x.totaal || 0), 0))
      }));
  };

  const tekst = x => (x === undefined || x === null || x === '' || (typeof x === 'number' && isNaN(x))) ? '(leeg)' : String(x).replace('.', ',');
  const ehTekst = eh => (eh || []).map(e => e.naam + ' ' + tekst(e.gram) + ' g').join(', ') || '(geen)';

  // Wat is er veranderd aan een product? Voor het logboek.
  KH.verschil = function (oud, nieuw) {
    const r = [];
    const velden = [['naam', 'Naam'], ['merk', 'Merk'], ['ean', 'Streepjescode'], ['kh100', 'Koolhydraten per 100 g']];
    if (!oud) {
      velden.forEach(([k, l]) => { if (nieuw[k] !== '' && nieuw[k] !== undefined) r.push(l + ': ' + tekst(nieuw[k])); });
      if ((nieuw.eenheden || []).length) r.push('Eenheden: ' + ehTekst(nieuw.eenheden));
      return r;
    }
    velden.forEach(([k, l]) => { if (tekst(oud[k]) !== tekst(nieuw[k])) r.push(l + ': ' + tekst(oud[k]) + ' → ' + tekst(nieuw[k])); });
    if (ehTekst(oud.eenheden) !== ehTekst(nieuw.eenheden)) r.push('Eenheden: ' + ehTekst(oud.eenheden) + ' → ' + ehTekst(nieuw.eenheden));
    return r;
  };

  // Waarschuwingen op het controlescherm: niet blokkeren, wel laten nadenken
  KH.waarschuwingen = function (p) {
    const w = [];
    if (p.kh100 >= 90) w.push('Meer dan 90 g koolhydraten per 100 g is zeldzaam (bijvoorbeeld suiker of snoep). Klopt dit?');
    if (p.kh100 === 0) w.push('0 g koolhydraten. Klopt dit, of is het veld vergeten?');
    (p.eenheden || []).forEach(e => {
      if (e.gram > 500) w.push('1 ' + e.naam + ' weegt meer dan 500 g. Klopt dit?');
    });
    return w;
  };

  // NEVO-regel naar product (alleen-lezen); geeft null bij onbruikbare regel
  KH.vanNevo = function (r) {
    const kh = KH.getal(r.kh100);
    if (!r || !r.naam || !(kh >= 0 && kh <= 100)) return null;
    // Waarde ongewijzigd laten (voorwaarden RIVM): niet afronden
    return { id: 'nevo-' + r.code, naam: String(r.naam), syn: r.syn ? String(r.syn) : '', merk: '', ean: '', kh100: kh, eenheden: [], basis: r.basis === 'ml' ? 'ml' : 'g', bron: 'NEVO', nevo: true };
  };

  // ---------- Open Food Facts ----------
  // Antwoord van de Open Food Facts API (v2, product op streepjescode) omzetten naar dezelfde vorm
  // als een Claude-antwoord, zodat KH.vanAI en het controlescherm het verder afhandelen.
  // Geeft null als het product niet bekend is.
  KH.vanOFF = function (j, code) {
    if (!j || j.status !== 1 || !j.product || typeof j.product !== 'object') return null;
    const p = j.product, n = p.nutriments || {};
    const tekst = v => (typeof v === 'string' ? v : '').trim();
    const eenheid = tekst(n.carbohydrates_unit).toLowerCase();
    const o = {
      gevonden: true,
      naam: tekst(p.product_name_nl) || tekst(p.product_name),
      merk: tekst(p.brands).split(',')[0].trim(),
      // Alleen een waarde in gram per 100 g/ml overnemen; geen eenheid opgegeven betekent bij OFF gram
      koolhydraten_per_100g: (eenheid === '' || eenheid === 'g') ? (n.carbohydrates_100g ?? null) : null,
      eenheden: [],
      opmerking: '',
      bronnen: [{ titel: 'Open Food Facts', url: 'https://world.openfoodfacts.org/product/' + encodeURIComponent(code) }]
    };
    const portie = tekst(p.serving_size), pGr = KH.getalUit(p.serving_quantity);
    if (pGr > 0 && pGr <= 2000 && !/\b(ml|cl|l)\b/i.test(portie)) o.eenheden.push({ naam: 'portie', gram: pGr });
    if (/\d\s*(ml|cl|l)\b/i.test(tekst(p.quantity))) o.opmerking = 'Dit lijkt een drank. Open Food Facts geeft dan meestal de waarde per 100 ml.';
    return o;
  };

  // ---------- back-up ----------
  // Formaat van het back-upbestand. Verhoog FORMAAT als de opbouw verandert.
  KH.BACKUP_FORMAAT = 1;
  KH.maakBackup = function (d, nu, versie) {
    return {
      app: 'koolhydraten-teller', formaat: KH.BACKUP_FORMAAT, versie: versie || '', gemaakt: KH.lokaalVeld(nu),
      producten: d.producten || [], maaltijden: d.maaltijden || [], logboek: d.logboek || {},
      favorieten: d.favorieten || [], gerechten: d.gerechten || [],
      profiel: { naam: (d.profiel && typeof d.profiel.naam === 'string') ? d.profiel.naam : '' }
    };
  };
  // Naam netjes maken: spaties weg, maximaal 40 tekens
  KH.schoneNaam = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  // Back-uptekst controleren. Geeft {ok:false, fout} of {ok:true, data, overgeslagen}.
  // Onbruikbare regels worden overgeslagen en geteld, nooit stilletjes "gerepareerd".
  KH.leesBackup = function (tekst) {
    let o;
    // Een onzichtbaar BOM-teken of witruimte aan het begin (kan gebeuren via Drive of mail) is geen probleem
    const schoon = String(tekst || '').replace(/^\uFEFF/, '').trim();
    try { o = JSON.parse(schoon); } catch (e) { return { ok: false, fout: 'Dit is geen leesbaar back-upbestand.' }; }
    if (!o || typeof o !== 'object' || o.app !== 'koolhydraten-teller') return { ok: false, fout: 'Dit bestand is geen back-up van de Koolhydraten teller.' };
    if (o.formaat !== KH.BACKUP_FORMAAT) return { ok: false, fout: 'Deze back-up heeft een onbekend formaat (' + o.formaat + '). Werk de app eerst bij.' };
    const lijst = x => Array.isArray(x) ? x : [];
    let overgeslagen = 0;
    const producten = lijst(o.producten).filter(p => {
      const goed = p && typeof p === 'object' && typeof p.id === 'string' && p.id && KH.valideer({ ...p, kh100: Number(p.kh100) }).length === 0;
      if (!goed) overgeslagen++;
      return goed;
    });
    const maaltijden = lijst(o.maaltijden).filter(m => {
      const goed = m && typeof m === 'object' && typeof m.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.datum) && Array.isArray(m.items) && isFinite(m.totaal);
      if (!goed) overgeslagen++;
      return goed;
    });
    const gerechten = lijst(o.gerechten).filter(g => {
      const goed = g && typeof g === 'object' && typeof g.id === 'string' && typeof g.naam === 'string' && Array.isArray(g.items);
      if (!goed) overgeslagen++;
      return goed;
    });
    const logboek = {};
    if (o.logboek && typeof o.logboek === 'object' && !Array.isArray(o.logboek)) {
      Object.keys(o.logboek).forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(o.logboek[k])) logboek[k] = o.logboek[k]; });
    }
    const favorieten = lijst(o.favorieten).filter(x => typeof x === 'string');
    return {
      ok: true, overgeslagen,
      data: { producten, maaltijden, gerechten, logboek, favorieten, profiel: { naam: KH.schoneNaam(o.profiel && o.profiel.naam) } },
      gemaakt: typeof o.gemaakt === 'string' ? o.gemaakt : '', versie: typeof o.versie === 'string' ? o.versie : ''
    };
  };

  // ---------- bordfoto ----------
  // Antwoord van Claude over een bord omzetten. Claude geeft alleen onderdelen en gewicht, geen koolhydraten.
  KH.ZEKERHEID = ['laag', 'middel', 'hoog'];
  KH.vanBord = function (o) {
    if (!o || typeof o !== 'object' || o.is_eten === false || !Array.isArray(o.onderdelen)) return null;
    const r = o.onderdelen.slice(0, 12).map(x => {
      if (!x || typeof x !== 'object' || typeof x.naam !== 'string' || !x.naam.trim()) return null;
      const gr = KH.getalUit(x.gram);
      return {
        naam: x.naam.trim().slice(0, 60),
        zoekterm: (typeof x.zoekterm === 'string' && x.zoekterm.trim() ? x.zoekterm : x.naam).trim().slice(0, 60),
        gram: gr > 0 && gr <= 2000 ? Math.round(gr) : NaN,
        zekerheid: KH.ZEKERHEID.includes(x.zekerheid) ? x.zekerheid : 'laag'
      };
    }).filter(Boolean);
    return r.length ? r : null;
  };

  // Beste producten voor een zoekterm, ook als de woorden niet precies gelijk zijn
  // ("gekookte rijst" vindt "Rijst witte gekookt"). Eigen producten gaan voor bij gelijke score.
  const stam = w => w.length > 5 ? w.slice(0, w.length - 2) : w;
  // Bereidingswoorden: NEVO gebruikt vaak "bereid" waar je "gebakken" of "gegrild" zegt
  const BEREIDING = {
    gebakken: ['gebakken', 'bereid'], gegrild: ['gegrild', 'bereid'], gebraden: ['gebraden', 'bereid'],
    gestoofd: ['gestoofd', 'bereid'], gesmoord: ['gesmoord', 'bereid'], gefrituurd: ['gefrituurd', 'bereid'],
    gekookt: ['gekookt', 'bereid'], gestoomd: ['gestoomd', 'gekookt', 'bereid'], bereid: ['bereid', 'gekookt', 'gebakken']
  };
  KH.kandidaten = function (lijst, term, n) {
    n = n || 8;
    const woorden = KH.norm(term).split(/[^a-z0-9]+/).filter(x => x.length >= 3);
    if (!woorden.length) return [];
    const heel = woorden.map(x => BEREIDING[x] || [x]);
    const groepen = heel.map(g => g.map(stam));
    const wilRauw = woorden.some(x => x === 'rauw' || x === 'onbereid');
    const eerste = groepen[0][0];
    return lijst.map(p => {
      const naam = KH.norm(p.naam), h = naam + ' ' + KH.norm(p.syn || '') + ' ' + KH.norm(p.merk || '');
      let score = groepen.filter(g => g.some(x => h.includes(x))).length;
      const losseWoorden = new Set(h.split(/[^a-z0-9]+/));
      const exact = heel.filter(g => g.some(x => losseWoorden.has(x))).length;
      // Rauw of onbereid alleen voorstellen als je daar zelf om vraagt
      if (score > 0 && !wilRauw && /\b(rauw|onbereid)\b/.test(naam)) score -= 0.5;
      return { p, score, exact, begin: naam.startsWith(eerste) ? 1 : 0, gem: /\bgem\b/.test(naam) ? 1 : 0, eigen: p.nevo ? 0 : 1, len: naam.length };
    }).filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score || b.exact - a.exact || b.begin - a.begin || b.eigen - a.eigen || b.gem - a.gem || a.len - b.len)
      .slice(0, n).map(x => x.p);
  };

  g.KH = KH;
  if (typeof module !== 'undefined') module.exports = KH;
})(typeof window !== 'undefined' ? window : globalThis);
