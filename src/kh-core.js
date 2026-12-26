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
    // ml bij een product dat per 100 g is: omrekenen met het soortelijk gewicht (alleen NEVO-dranken hebben dat)
    if (eenheid === 'ml' && p.basis !== 'ml') return p.gPerMl > 0 ? aantal * p.gPerMl : NaN;
    const e = (p.eenheden || []).find(x => x.naam === eenheid);
    if (e && e.ml > 0) return p.gPerMl > 0 ? aantal * e.ml * p.gPerMl : NaN;  // maat in ml (Portie-online)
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
  // Zoeken: een product komt mee als elk zoekwoord ergens in naam, merk, streepjescode of andere naam staat.
  // De volgorde gaat op hoe goed het past:
  //  heel woord in de naam (4) > heel woord in andere naam of merk (3) > einde van een samengesteld woord (2,5 / 2)
  //  > begin van een woord (2 / 1,5) > ergens midden in een woord (0,5).
  // Daardoor komt bij "cola" de frisdrank (andere naam "Cola …") boven chocolade.
  // Extra: naam is precies de zoekterm (+5), naam begint met de zoekterm als heel woord (+2), eigen product (+1),
  // gemiddelde "gem" (+0,5), rauw/onbereid zonder dat je erom vraagt (-0,75).
  // Bij gelijke score: kortere naam eerst, dan alfabetisch.
  const woorden = t => KH.norm(t).split(/[^a-z0-9]+/).filter(Boolean);
  // Zoekvraag in gewone taal: "2 sneeen brood", "blikje cola", "opscheplepel rijst."
  // Losse woorden zoals per/een/de en getallen tellen niet mee als zoekwoord; een getal wordt het aantal.
  KH.STOPWOORDEN = new Set(['per', 'een', 'de', 'het', 'met', 'van', 'x', 'en', 'of', 'stuk', 'stuks']);
  const TELWOORD = { twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, half: 0.5, halve: 0.5, anderhalf: 1.5 };
  KH.leesVraag = function (q) {
    const ruw = KH.norm(q).replace(/(\d),(\d)/g, '$1.$2').split(/[^a-z0-9.]+/).map(w => w.replace(/^\.+|\.+$/g, '')).filter(Boolean);
    let aantal = null;
    const woorden = [];
    for (const w of ruw) {
      // een getal is het aantal; lange getallen (streepjescode) blijven zoekwoord
      if (/^\d{1,4}(\.\d+)?$/.test(w)) { if (aantal === null) aantal = Number(w); continue; }
      if (w in TELWOORD) { if (aantal === null) aantal = TELWOORD[w]; continue; }
      if (KH.STOPWOORDEN.has(w)) continue;
      woorden.push(w);
    }
    return { woorden, aantal, stuk: ruw.some(w => w === 'stuk' || w === 'stuks') };
  };
  // Past een zoekwoord bij een maat van het product? ("sneeen" bij snee, "blikjes" bij blikje)
  const maatPast = (x, y) => x === y || (x.length >= 3 && y.length >= 3 && (x.startsWith(y) || y.startsWith(x)));
  KH.zoekScore = function (p, q) {
    const n = KH.norm(q).trim();
    if (!n) return 0;
    const { woorden: w } = KH.leesVraag(q);
    if (!w.length) return -1;
    const naamW = woorden(p.naam), anderW = woorden((p.syn || '') + ' ' + (p.merk || ''));
    // NEVO-namen: het product staat vooraan, na "m" (met), "v" (van/voor), "z" (zonder) of "obv" volgt een toelichting.
    // "Tosti ham-kaas v bruin/volkoren brood" is een tosti, geen brood.
    const knip = naamW.findIndex((y, i) => i > 0 && ['m', 'v', 'z', 'obv'].includes(y));
    const kopW = knip > 0 ? naamW.slice(0, knip) : naamW;
    const maatW = (p.eenheden || []).flatMap(e => woorden(e.naam));
    const alles = KH.norm(p.naam + ' ' + (p.merk || '') + ' ' + (p.ean || '') + ' ' + (p.syn || ''));
    let totaal = 0, product = 0;
    const productW = [];
    for (const x of w) {
      let s = 0;
      if (kopW.includes(x)) s = 4;
      else if (anderW.includes(x)) s = 3;
      else if (naamW.includes(x)) s = 2;   // alleen in de toelichting van de naam
      // Nederlandse samenstellingen eindigen op het hoofdwoord: tarwebrood is brood, broodje is iets anders
      // (alleen met een voorvoegsel van minstens 4 letters: tarwebrood wel, Nicola of chocola niet bij "cola")
      else if (x.length >= 4 && naamW.some(y => y.endsWith(x) && y.length - x.length >= 4)) s = 2.5;
      else if (x.length >= 4 && anderW.some(y => y.endsWith(x) && y.length - x.length >= 4)) s = 2;
      else if (naamW.some(y => y.startsWith(x))) s = 2;
      else if (anderW.some(y => y.startsWith(x))) s = 1.5;
      else if (alles.includes(x)) s = 0.5;
      else if (maatW.some(y => maatPast(x, y))) { totaal += 1; continue; }  // woord is een maat van dit product
      else return -1;
      totaal += s; product++; productW.push(x);
    }
    if (!product) return -1;  // alleen een maat ("snee") is geen product
    const naam = KH.norm(p.naam).trim(), kern = productW.join(' ');
    if (naam === n || naam === kern) totaal += 5;
    else if ((naam + ' ').startsWith(n + ' ') || (naam + ' ').startsWith(kern + ' ')) totaal += 2;
    if (!p.nevo) totaal += 1;
    // Speciale varianten (glutenvrij, natriumarm…) alleen bovenaan als je daarom vraagt
    if (naamW.some(y => /^(glutenvrij|natriumarm|lactosevrij|zoutarm|suikervrij)$/.test(y)) && !w.some(x => /vrij|arm/.test(x))) totaal -= 1;
    // Light/zero/met zoetstof alleen bovenaan als je daarom vraagt: anders staat 0 g bovenaan terwijl je gewone cola bedoelt
    if ([...naamW, ...anderW].some(y => /^(light|zero|zoetstof|sugarfree)$/.test(y)) && !w.some(x => /light|zero|zoet|sugar|suikervrij/.test(x))) totaal -= 1;
    // Veelgebruikte producten hebben in Portie-online meer maten: klein voordeel (max 0,5)
    totaal += Math.min((p.eenheden || []).filter(e => e.portie).length, 10) * 0.05;
    // Gemiddelde ("gem") is meestal de beste algemene keuze; rauw/onbereid alleen bovenaan als je daarom vraagt
    if (naamW.includes('gem')) totaal += 0.5;
    if (naamW.some(y => /^(rauwe?|onbereid|ongekookt)$/.test(y)) && !w.some(x => /^(rauw|onbereid|ongekookt)/.test(x))) totaal -= 0.75;
    return totaal;
  };
  KH.zoek = function (lijst, q) {
    const n = KH.norm(q);
    const opNaam = (a, b) => KH.norm(a.naam).localeCompare(KH.norm(b.naam), 'nl');
    if (!n.trim()) return lijst.slice().sort(opNaam);
    if (!KH.leesVraag(q).woorden.length) return [];
    return lijst
      .map(p => ({ p, s: KH.zoekScore(p, q) }))
      .filter(x => x.s >= 0)
      .sort((a, b) => b.s - a.s || a.p.naam.length - b.p.naam.length || opNaam(a.p, b.p))
      .map(x => x.p);
  };

  // 1.45: een NEVO-product dat je als eigen product hebt overgenomen maar één keer tonen.
  // Dubbel = zelfde naam, zelfde koolhydraten en (sinds 1.45.1) zelfde basis (per 100 g of per 100 ml).
  KH.zonderDubbel = function (lijst) {
    // Hoofdletters, accenten en dubbele spaties tellen niet mee (1.45.2)
    const sleutel = p => KH.norm(p.naam).replace(/\s+/g, ' ') + '|' + p.kh100 + '|' + (p.basis === 'ml' ? 'ml' : 'g');
    const eigen = new Set(lijst.filter(p => !p.nevo).map(sleutel));
    return lijst.filter(p => !p.nevo || !eigen.has(sleutel(p)));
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
    const b = p.basis === 'ml' ? 'ml' : 'g';
    if (!(p.kh100 >= 0 && p.kh100 <= 100)) f.push('Koolhydraten per 100 ' + b + ' moet een getal tussen 0 en 100 zijn.');
    if (p.ean && !KH.eanGeldig(p.ean)) f.push('De streepjescode klopt niet. Controleer de cijfers.');
    const eh = p.eenheden || [];
    eh.forEach(e => {
      if (!e.naam || !String(e.naam).trim()) f.push('Elke eenheid heeft een naam nodig.');
      else if (!(e.gram > 0 && e.gram <= 5000)) f.push(b === 'ml' ? 'Vul bij "' + e.naam + '" de hoeveelheid in ml in.' : 'Vul bij "' + e.naam + '" een gewicht in gram in.');
    });
    const namen = eh.map(e => KH.norm(e.naam)).filter(Boolean);
    if (new Set(namen).size !== namen.length) f.push('Twee eenheden hebben dezelfde naam.');
    if (namen.includes('g') || namen.includes('gram')) f.push('Gram zit er al standaard in.');
    if (namen.includes('ml') || namen.includes('milliliter')) f.push('Milliliter zit er al standaard in.');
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
      kh100: NaN, eenheden: [], berekend: false, basis: o.basis === 'ml' ? 'ml' : 'g',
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
    if (o.basisOnzeker === true) r.basisOnzeker = true;  // gram of ml niet bekend: de gebruiker kiest
    // Overige voedingswaarden per 100 g (optioneel): alleen redelijke getallen overnemen
    [['kcal100', 900], ['eiwit100', 100], ['vet100', 100], ['vezel100', 100]].forEach(([veld, max]) => {
      const v = KH.getalUit(o[veld]);
      if (o[veld] !== undefined && o[veld] !== null && o[veld] !== '' && v >= 0 && v <= max) r[veld] = KH.rond(v);
    });
    return r;
  };

  // ---------- historie en logboek ----------
  const twee = n => String(n).padStart(2, '0');
  // Lokale datum JJJJ-MM-DD (nooit toISOString: dat is UTC)
  KH.datum = d => d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate());
  // Lokale tijd voor datetime-local veld: JJJJ-MM-DDTUU:MM
  KH.lokaalVeld = d => KH.datum(d) + 'T' + twee(d.getHours()) + ':' + twee(d.getMinutes());

  // Maaltijd vastleggen met de waarden zoals ze op dat moment waren
  // Momenten van een maaltijd. Hypo = koolhydraten om een lage suiker op te vangen: apart in historie en statistiek.
  // Oude maaltijden met Snack of Snoep blijven zoals ze zijn opgeslagen en tellen in het overzicht bij Tussendoor.
  KH.MOMENTEN = ['Ontbijt', 'Lunch', 'Avondeten', 'Tussendoor', 'Hypo'];
  // Voorstel op basis van het uur; de gebruiker kan het altijd wijzigen
  KH.momentVoor = function (d) {
    const m = d.getHours() * 60 + d.getMinutes();
    if (m >= 360 && m < 630) return 'Ontbijt';
    if (m >= 690 && m < 840) return 'Lunch';
    if (m >= 1020 && m < 1230) return 'Avondeten';
    return 'Tussendoor';
  };

  // ---------- deel van de pan ----------
  // Zelf gekookt en je eet een deel: in de maaltijd staat de hele pan (gewicht voor het koken),
  // je weegt de hele pan gaar en je portie. Alles in de maaltijd telt dan als de pan.
  KH.deelFout = function (portie, pan) {
    if (!(pan > 0)) return 'Vul het gewicht van de hele pan in.';
    if (!(portie > 0)) return 'Vul het gewicht van je portie in.';
    if (pan > 20000) return 'Meer dan 20 kilo in de pan? Controleer het gewicht.';
    if (portie > pan) return 'Je portie is zwaarder dan de hele pan. Controleer de gewichten.';
    return '';
  };
  KH.deelFactor = (portie, pan) => KH.deelFout(portie, pan) ? NaN : portie / pan;
  // Alle regels naar je portie: aantal, gram en koolhydraten keer de factor
  KH.schaal = (rows, f) => rows.map(r => ({ ...r, aantal: Math.round(r.aantal * f * 100) / 100, gram: r.gram * f, kh: r.kh * f }));

  KH.maaltijdDoc = function (rows, tijd, moment, deel) {
    const f = deel ? KH.deelFactor(deel.portie, deel.pan) : NaN, pan = rows;
    if (isFinite(f)) rows = KH.schaal(rows, f);
    const items = rows.map(r => {
      const i = { naam: r.naam, pid: r.pid || '', aantal: r.aantal, eenheid: r.eenheid, gram: KH.rond(r.gram), kh100: r.kh100, kh: KH.rond(r.kh) };
      if (r.basis === 'ml') i.basis = 'ml';
      if (r.schatting) i.schatting = true;
      return i;
    });
    const doc = { tijd: KH.lokaalVeld(tijd), datum: KH.datum(tijd), moment: KH.MOMENTEN.includes(moment) ? moment : KH.momentVoor(tijd), items, totaal: KH.rond(KH.totaal(rows)) };
    if (items.some(i => i.schatting)) doc.fotoschatting = true;
    if (isFinite(f)) doc.deel = { portie: KH.rond(deel.portie), pan: KH.rond(deel.pan), panTotaal: KH.rond(KH.totaal(pan)) };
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
  KH.gerechtDoc = (naam, rows) => ({ naam: String(naam).trim().slice(0, 60), items: rows.map(r => ({ pid: r.pid || '', naam: r.naam, aantal: r.aantal, eenheid: r.eenheid, ...(r.basis === 'ml' ? { basis: 'ml' } : {}) })) });

  // Hoeveelheid van een maaltijd- of gerechtregel als tekst: "250 ml", "2 snee (70 g)".
  // Regels zonder basis (oude maaltijden) zijn gram.
  KH.hoeveelheid = function (i) {
    const b = i && i.basis === 'ml' ? 'ml' : 'g';
    const f = n => String(KH.rond(n)).replace('.', ',');
    if (i && i.eenheid === 'ml' && b === 'g') return f(i.aantal) + ' ml' + (isFinite(i.gram) && i.gram !== null ? ' (' + f(i.gram) + ' g)' : '');
    if (!i || i.eenheid === 'g' || i.eenheid === 'ml') return f(i ? i.aantal : 0) + ' ' + b;
    return f(i.aantal) + ' ' + i.eenheid + (isFinite(i.gram) && i.gram !== null ? ' (' + f(i.gram) + ' ' + b + ')' : '');
  };

  // Maaltijden groeperen per dag, nieuwste eerst
  KH.perDag = function (maaltijden) {
    const m = new Map();
    maaltijden.forEach(x => { if (!m.has(x.datum)) m.set(x.datum, []); m.get(x.datum).push(x); });
    return [...m.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([datum, lijst]) => ({
        datum,
        maaltijden: lijst.sort((a, b) => b.tijd.localeCompare(a.tijd)),
        totaal: KH.rond(lijst.reduce((s, x) => s + (x.totaal || 0), 0)),
        hypo: KH.hypoTotaal(lijst)
      }));
  };
  // Hoeveel van een lijst maaltijden is Hypo? Telt mee in het dagtotaal en wordt er apart bij gezet (1.48).
  KH.hypoTotaal = lijst => KH.rond(lijst.reduce((s, x) => s + (x && x.moment === 'Hypo' ? x.totaal || 0 : 0), 0));

  const tekst = x => (x === undefined || x === null || x === '' || (typeof x === 'number' && isNaN(x))) ? '(leeg)' : String(x).replace('.', ',');
  const ehTekst = (eh, b) => (eh || []).map(e => e.naam + ' ' + tekst(e.gram) + ' ' + (b || 'g')).join(', ') || '(geen)';

  // Wat is er veranderd aan een product? Voor het logboek.
  KH.verschil = function (oud, nieuw) {
    const r = [];
    const b = x => x && x.basis === 'ml' ? 'ml' : 'g';
    const velden = [['naam', 'Naam'], ['merk', 'Merk'], ['ean', 'Streepjescode'], ['kh100', 'Koolhydraten per 100 ' + b(nieuw)]];
    if (!oud) {
      velden.forEach(([k, l]) => { if (nieuw[k] !== '' && nieuw[k] !== undefined) r.push(l + ': ' + tekst(nieuw[k])); });
      if (b(nieuw) === 'ml') r.push('Basis: per 100 ml');
      if ((nieuw.eenheden || []).length) r.push('Eenheden: ' + ehTekst(nieuw.eenheden, b(nieuw)));
      return r;
    }
    velden.forEach(([k, l]) => { if (tekst(oud[k]) !== tekst(nieuw[k])) r.push(l + ': ' + tekst(oud[k]) + ' → ' + tekst(nieuw[k])); });
    if (b(oud) !== b(nieuw)) r.push('Basis: per 100 ' + b(oud) + ' → per 100 ' + b(nieuw));
    if (ehTekst(oud.eenheden) !== ehTekst(nieuw.eenheden)) r.push('Eenheden: ' + ehTekst(oud.eenheden, b(oud)) + ' → ' + ehTekst(nieuw.eenheden, b(nieuw)));
    return r;
  };

  // Waarschuwingen op het controlescherm: niet blokkeren, wel laten nadenken
  KH.waarschuwingen = function (p) {
    const w = [];
    if (p.kh100 >= 90) w.push('Meer dan 90 g koolhydraten per 100 ' + (p.basis === 'ml' ? 'ml' : 'g') + ' is zeldzaam (bijvoorbeeld suiker of snoep). Klopt dit?');
    if (p.kh100 === 0) w.push('0 g koolhydraten. Klopt dit, of is het veld vergeten?');
    (p.eenheden || []).forEach(e => {
      if (e.gram > 500) w.push('1 ' + e.naam + (p.basis === 'ml' ? ' is meer dan 500 ml.' : ' weegt meer dan 500 g.') + ' Klopt dit?');
    });
    return w;
  };

  // Soortelijk gewicht (gram per ml) van een NEVO-drank: EIGEN SCHATTING van deze app, geen RIVM-gegevens.
  // Gebruikt om ml om te rekenen naar gram, omdat NEVO dranken per 100 g geeft.
  // Alleen voor producten die als drank gemarkeerd zijn; bij twijfel geen waarde (dan geen ml-keuze).
  // Afgeronde waarden voor gewone dranken bij kamertemperatuur.
  KH.DICHTHEID = [
    [/poeder|gedroogd|advocaat|gecondenseerd|kokosmelk/, null],
    [/siroop|diksap/, 'verdund'],             // alleen verdunde (bereide) siroop; onverdund te onzeker
    [/chocolade/, 1.06],                      // chocolademelk
    [/^(melk|melkdrank|yoghurtdrank|zuiveldrank|drinkontbijt|drink )/, 1.03],
    [/ijsthee/, 'light'],                     // met suiker 1,02, light 1,00
    [/m suiker en zoetstof/, 1.02],           // half gezoet: tussen light en gewoon in
    [/light|zoetstof|sugar ?free|water|koffie|thee/, 1.00],
    [/jenever (bessen|citroen)|likeur|jagermeister|berenburg|kruidenbitter/, 1.05],
    [/whisky|wodka|\brum\b|cognac|brandewijn|jenever|vieux/, 0.95],
    [/sherry|\bport\b|madeira|vermouth|muskaat|pleegzuster|campari/, 1.02],
    [/wijn alcoholvrij/, 1.01],
    [/wijn/, 0.99],
    [/bier|radler|shandy|cider|breezer/, 1.01],
    [/smoothie/, 1.05],
    [/sap|vruchtendrank|nectar|frisdrank|limonade|cola|energydrink|sportdrank|taksi|capri/, 1.04]
  ];
  KH.dichtheid = function (p) {
    if (!p || !p.drank) return null;
    const t = KH.norm(p.naam + ' ' + (p.syn || '')).replace(/\s+/g, ' ').trim();
    for (const [re, v] of KH.DICHTHEID) {
      if (!re.test(t)) continue;
      if (v === 'verdund') return /bereid|verdund/.test(t) ? 1.02 : null;
      if (v === 'light') return /light|zoetstof/.test(t) ? 1.00 : 1.02;
      return v;
    }
    return null;
  };

  // Maten en dichtheid uit Portie-online (RIVM) toevoegen aan een NEVO-product.
  // entry: {e: [[naam, gram] of [naam, ml, 'ml']], d: dichtheid in g per ml}. Waarden ongewijzigd.
  // Dichtheid van Portie-online gaat voor de eigen schatting van de app.
  // Maten in ml komen alleen mee als er een dichtheid is (anders zijn ze niet om te rekenen).
  KH.STANDAARDMAAT = ['snee', 'stuks', 'stuk', 'portie', 'broodje/bolletje', 'glas'];
  KH.metPortie = function (p, entry) {
    if (!p || !entry || !Array.isArray(entry.e)) return p;
    if (entry.d > 0 && entry.d < 3) { p.gPerMl = entry.d; p.dichtheidBron = 'RIVM'; }
    else if (p.gPerMl) p.dichtheidBron = 'app';
    const gezien = new Set();
    p.eenheden = [];
    for (const r of entry.e) {
      if (!Array.isArray(r) || typeof r[0] !== 'string' || !(r[1] > 0)) continue;
      const naam = r[0].trim().slice(0, 60), k = KH.norm(naam);
      if (!naam || gezien.has(k) || ['g', 'gram', 'ml'].includes(k)) continue;
      if (r[2] === 'ml') { if (!(p.gPerMl > 0)) continue; p.eenheden.push({ naam, ml: r[1], portie: true }); }
      else p.eenheden.push({ naam, gram: r[1], portie: true });
      gezien.add(k);
    }
    return p;
  };
  // Maat en aantal die in de zoekvraag staan ("2 sneeen brood" -> snee, 2). null als er geen maat in staat.
  KH.maatUitVraag = function (p, q) {
    const { woorden: w, aantal } = KH.leesVraag(q);
    const eh = ((p && p.eenheden) || []).filter(e => isFinite(KH.grammen(p, 1, e.naam)));
    const tekst = KH.norm(p.naam + ' ' + (p.syn || '') + ' ' + (p.merk || ''));
    for (const x of w) {
      if (tekst.includes(x)) continue;  // woord hoort bij het product zelf (brood in tarwebrood), niet bij de maat
      const pas = eh.filter(e => woorden(e.naam).some(y => maatPast(x, y)));
      if (!pas.length) continue;
      // liefst de maat die precies zo heet (snee, niet "snee casinobrood"), anders de kortste naam
      const exact = pas.find(e => woorden(e.naam).length === 1 && maatPast(x, woorden(e.naam)[0]));
      const e = exact || pas.slice().sort((a, b) => a.naam.length - b.naam.length)[0];
      return { eenheid: e.naam, aantal: aantal > 0 ? aantal : 1 };
    }
    return aantal > 0 ? { eenheid: null, aantal } : null;
  };

  // Plus/min-knop bij het aantal: gram en ml per 10 (afgerond op tientallen), maten per 1, onder de 1 per halve.
  // Nooit onder de 0 (gram/ml) of 0,5 (maat).
  KH.stap = function (aantal, eenheid, richting) {
    const a = isFinite(aantal) && aantal > 0 ? aantal : 0, r = richting < 0 ? -1 : 1;
    if (eenheid === 'g' || eenheid === 'ml') {
      const n = r > 0 ? Math.floor(a / 10 + 1e-9) * 10 + 10 : Math.ceil(a / 10 - 1e-9) * 10 - 10;
      return Math.max(0, n);
    }
    if (r > 0) return a < 1 ? (a < 0.5 ? 0.5 : 1) : Math.floor(a + 1e-9) + 1;
    if (a <= 1) return 0.5;
    return Math.ceil(a - 1e-9) - 1;
  };

  // Welke maat staat voorgeselecteerd: een gewone maat (snee, stuks…), anders ml bij dranken, anders gram
  KH.standaardEenheid = function (p) {
    const eh = (p && p.eenheden) || [];
    if (eh.length && !eh.some(e => e.portie)) return eh[0].naam;        // eigen product: eerste eigen eenheid
    for (const m of KH.STANDAARDMAAT) { const e = eh.find(x => KH.norm(x.naam) === m && isFinite(KH.grammen(p, 1, x.naam))); if (e) return e.naam; }
    if (p && p.drank && p.gPerMl) return 'ml';
    return 'g';
  };

  // NEVO-regel naar product (alleen-lezen); geeft null bij onbruikbare regel
  KH.vanNevo = function (r) {
    const kh = KH.getal(r.kh100);
    if (!r || !r.naam || !(kh >= 0 && kh <= 100)) return null;
    // Waarde ongewijzigd laten (voorwaarden RIVM): niet afronden
    const p = { id: 'nevo-' + r.code, naam: String(r.naam), syn: r.syn ? String(r.syn) : '', merk: '', ean: '', kh100: kh, eenheden: [], basis: r.basis === 'ml' ? 'ml' : 'g', bron: 'NEVO', nevo: true };
    KH.EXTRA.forEach(([, veld]) => { const v = Number(r[veld]); if (r[veld] !== undefined && r[veld] !== null && isFinite(v) && v >= 0) p[veld] = v; });
    if (r.drank && p.basis === 'g') { p.drank = true; const d = KH.dichtheid(p); if (d) p.gPerMl = d; }
    return p;
  };

  // ---------- Open Food Facts ----------
  // Antwoord van de Open Food Facts API (v2, product op streepjescode) omzetten naar dezelfde vorm
  // als een Claude-antwoord, zodat KH.vanAI en het controlescherm het verder afhandelen.
  // Geeft null als het product niet bekend is.
  // Categorieën van Open Food Facts die zeker een drank zijn ("en:plant-based-foods-and-beverages" is dat niet)
  KH.OFF_DRANK = new Set(['en:beverages', 'en:waters', 'en:milks', 'en:dairy-drinks', 'en:plant-based-beverages', 'en:plant-based-milk-alternatives', 'en:alcoholic-beverages', 'en:non-alcoholic-beverages']);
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
      ...(() => {
        // Overige waarden alleen als ze per 100 g in gram (kcal voor energie) opgegeven zijn
        const e = {}, w = (v) => { const g = KH.getalUit(v); return isFinite(g) && g >= 0 ? g : null; };
        const kcal = w(n['energy-kcal_100g']); if (kcal !== null) e.kcal100 = kcal;
        [['eiwit100', 'proteins'], ['vet100', 'fat'], ['vezel100', 'fiber']].forEach(([veld, k]) => {
          const u = tekst(n[k + '_unit']).toLowerCase(), v = w(n[k + '_100g']);
          if (v !== null && (u === '' || u === 'g')) e[veld] = v;
        });
        return e;
      })(),
      bronnen: [{ titel: 'Open Food Facts', url: 'https://world.openfoodfacts.org/product/' + encodeURIComponent(code) }]
    };
    const portie = tekst(p.serving_size), pGr = KH.getalUit(p.serving_quantity);
    const hoeveel = tekst(p.quantity);
    // Verkocht in ml? De eerste maat in de hoeveelheid telt: "150 g (voor 1 l)" is gram, "6 x 33 cl" is ml.
    const maat = /\d\s*(kg|mg|g|gr|gram|ml|cl|dl|l|liter)\b/i.exec(hoeveel);
    const inMl = maat ? /l|liter/i.test(maat[1]) : !hoeveel && /\d\s*(ml|cl)\b/i.test(portie);
    // Alleen bij een drank is zeker dat de waarde per 100 ml geldt. IJs, saus en olie staan ook in ml op de verpakking,
    // maar de voedingswaarde kan dan per 100 g zijn. Dan kiest de gebruiker zelf op het controlescherm (1.48).
    const drank = inMl && Array.isArray(p.categories_tags) && p.categories_tags.some(c => KH.OFF_DRANK.has(c));
    if (inMl && !drank) o.basisOnzeker = true;
    const portieMl = /\b(ml|cl|l)\b/i.test(portie);
    // Portie alleen overnemen als de eenheid past bij de basis (gram bij vast, ml bij drank)
    if (pGr > 0 && pGr <= 2000 && !o.basisOnzeker && portieMl === drank && !/\b(cl|l)\b/i.test(portie)) o.eenheden.push({ naam: 'portie', gram: pGr });
    if (drank) { o.basis = 'ml'; o.opmerking = 'Dit is een drank. Open Food Facts geeft dan de waarde per 100 ml; het product wordt in ml bijgehouden.'; }
    return o;
  };

  // Een opgeslagen maaltijd: elke regel heeft een naam en geldige getallen, en het totaal is de som van de regels
  KH.maaltijdKlopt = function (m) {
    if (!m || !Array.isArray(m.items) || !(typeof m.totaal === 'number' && isFinite(m.totaal) && m.totaal >= 0)) return false;
    if (typeof m.tijd !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(m.tijd) || m.tijd.slice(0, 10) !== m.datum) return false;
    const getal = v => typeof v === 'number' && isFinite(v) && v >= 0;
    const regelsOk = m.items.every(i => i && typeof i === 'object' && typeof i.naam === 'string' && i.naam.trim() &&
      getal(i.kh) && i.kh <= 2000 && getal(i.gram) && i.gram <= 20000 && getal(i.aantal) && typeof i.eenheid === 'string' && i.eenheid &&
      (i.kh100 === undefined || (getal(i.kh100) && i.kh100 <= 100)));
    if (!regelsOk) return false;
    if (m.deel !== undefined && !(m.deel && getal(m.deel.panTotaal) && !KH.deelFout(m.deel.portie, m.deel.pan))) return false;
    const som = m.items.reduce((t, i) => t + i.kh, 0);
    return Math.abs(som - m.totaal) <= 0.1 * Math.max(1, m.items.length);
  };

  // ---------- versies ----------
  // Is versie a nieuwer dan versie b? ("1.14" tegen "1.9": 14 is meer dan 9, dus ja). Onleesbaar telt als niet nieuwer.
  KH.versieNieuwer = function (a, b) {
    const d = v => /^\d+(\.\d+){0,2}$/.test(String(v || '').trim()) ? String(v).trim().split('.').map(Number) : null;
    const x = d(a), y = d(b);
    if (!x || !y) return false;
    for (let i = 0; i < 3; i++) { const p = x[i] || 0, q = y[i] || 0; if (p !== q) return p > q; }
    return false;
  };

  // ---------- mijn plannen (hypo en hyper) ----------
  // Eigen tekst van de gebruiker (stappen van het diabetesteam). De app toont hem alleen, rekent niets.
  KH.HYPERPLAN_MAX = 4000;
  KH.schoonPlan = t => String(typeof t === 'string' ? t : '').replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n{4,}/g, '\n\n\n').trim().slice(0, KH.HYPERPLAN_MAX);
  // Sinds 1.39: plan als losse stappen + contact + datums. Alles door de gebruiker zelf ingevuld.
  KH.PLAN_MAX_STAPPEN = 50;
  KH.PLAN_STAP_MAX = 500;
  KH.schoonStap = t => String(typeof t === 'string' ? t : '').replace(/\s+/g, ' ').trim().slice(0, KH.PLAN_STAP_MAX);
  KH.schoonTel = t => String(typeof t === 'string' ? t : '').replace(/[^0-9+()\- ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  const isDag = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
  // Geeft altijd een schoon plan-object; onbekende of foute velden worden leeg
  KH.schoonPlanObj = function (o) {
    o = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    return {
      stappen: (Array.isArray(o.stappen) ? o.stappen : []).map(KH.schoonStap).filter(Boolean).slice(0, KH.PLAN_MAX_STAPPEN),
      naam: String(typeof o.naam === 'string' ? o.naam : '').replace(/\s+/g, ' ').trim().slice(0, 60),
      tel: KH.schoonTel(o.tel),
      gewijzigd: isDag(o.gewijzigd), gecontroleerd: isDag(o.gecontroleerd)
    };
  };
  KH.planLeeg = o => !o || (!o.stappen.length && !o.naam && !o.tel);
  // Als gewone tekst, voor de back-up van oudere app-versies (die kennen alleen tekst)
  KH.planAlsTekst = function (o) {
    if (KH.planLeeg(o)) return '';
    const r = o.stappen.map((s, i) => (i + 1) + '. ' + s);
    if (o.naam || o.tel) r.push('', 'Contact: ' + [o.naam, o.tel].filter(Boolean).join(', '));
    return KH.schoonPlan(r.join('\n'));
  };
  // Voorstel om oude vrije tekst in stappen te zetten: één stap per regel, nummering ervoor weg.
  // Alleen een voorstel: de gebruiker controleert het, de oude tekst blijft tot hij bevestigt.
  KH.planVoorstel = t => KH.schoonPlan(t).split('\n').map(r => KH.schoonStap(r.replace(/^\s*(\d{1,2}\s*[.):-]|[-•*–])\s*/, ''))).filter(Boolean).slice(0, KH.PLAN_MAX_STAPPEN);

  // ---------- lijsten bijwerken (NEVO en Portie-online) ----------
  // Versies vergelijken op hun getallen: "2027/10.0" is nieuwer dan "2025/9.0", "2.1 (01-12-2026)" nieuwer dan "2.0 (…)".
  // Geeft 1 als a nieuwer is, -1 als b nieuwer is, 0 als gelijk of niet te vergelijken.
  // Controlecode van een GitHub-release-bestand ("sha256:<64 hex>") -> 64 kleine hex-tekens, anders ''
  // Grens per product in een maaltijd: 5 kg (of 5 liter), net als bij eigen eenheden.
  // Voorkomt tikfouten zoals 999999999 tabletten; aan de berekening zelf verandert niets.
  KH.MAX_GRAM = 5000;
  KH.hoeveelheidGoed = gr => isFinite(gr) && gr > 0 && gr <= KH.MAX_GRAM;
  KH.shaUitDigest = function (d) {
    const m = /^sha256:([0-9a-f]{64})$/i.exec(String(d || '').trim());
    return m ? m[1].toLowerCase() : '';
  };
  KH.vergelijkVersie = function (a, b) {
    const na = String(a || '').match(/\d+/g) || [], nb = String(b || '').match(/\d+/g) || [];
    if (!na.length || !nb.length) return 0;
    for (let i = 0; i < Math.max(na.length, nb.length); i++) {
      const x = +(na[i] || 0), y = +(nb[i] || 0);
      if (x !== y) return x > y ? 1 : -1;
    }
    return 0;
  };
  // Is een gedownloade NEVO-lijst bruikbaar? Te kleine of kapotte lijsten worden geweigerd,
  // zodat een fout bestand de producten niet laat verdwijnen.
  KH.LIJST_MIN = 1000;
  KH.controleerNevo = function (j) {
    if (!j || typeof j !== 'object' || !Array.isArray(j.producten)) return { ok: false, fout: 'geen NEVO-lijst' };
    if (typeof j.versie !== 'string' || !/\d/.test(j.versie)) return { ok: false, fout: 'versienummer ontbreekt' };
    const goed = j.producten.filter(r => r && KH.vanNevo(r)).length;
    if (goed < KH.LIJST_MIN) return { ok: false, fout: 'te weinig producten (' + goed + ')' };
    if (goed < j.producten.length * 0.95) return { ok: false, fout: 'te veel onbruikbare regels' };
    return { ok: true, versie: j.versie, aantal: goed };
  };
  KH.controleerPortie = function (j) {
    if (!j || typeof j !== 'object' || !j.codes || typeof j.codes !== 'object' || Array.isArray(j.codes)) return { ok: false, fout: 'geen Portie-lijst' };
    if (typeof j.versie !== 'string' || !/\d/.test(j.versie)) return { ok: false, fout: 'versienummer ontbreekt' };
    const n = Object.keys(j.codes).length;
    if (n < KH.LIJST_MIN) return { ok: false, fout: 'te weinig producten (' + n + ')' };
    return { ok: true, versie: j.versie, aantal: n };
  };
  // Welke lijst gebruiken: de bewaarde (gedownloade) alleen als die klopt en nieuwer is dan de lijst in de app.
  // Na een app-update met een nieuwere lijst wint dus vanzelf de lijst in de app.
  KH.kiesLijst = function (inApp, bewaard, controle) {
    const c = bewaard ? controle(bewaard) : { ok: false };
    if (!c.ok) return { lijst: inApp, bron: 'app' };
    const ci = inApp ? controle(inApp) : { ok: false };
    if (!ci.ok || KH.vergelijkVersie(c.versie, ci.versie) > 0) return { lijst: bewaard, bron: 'download' };
    return { lijst: inApp, bron: 'app' };
  };

  // ---------- recent gebruikt, gerechten, export (1.36) ----------
  // Recent gebruikte producten: eerst wat je net hebt toegevoegd, daarna uit de historie (nieuwste eerst).
  // Elk product maar één keer; geeft [{pid, aantal, eenheid}].
  KH.RECENT_MAX = 5;
  KH.recentLijst = function (recent, maaltijden, max) {
    max = max || KH.RECENT_MAX;
    const uit = [], gezien = new Set();
    const neem = r => {
      if (!r || typeof r.pid !== 'string' || !r.pid || gezien.has(r.pid) || uit.length >= max) return;
      gezien.add(r.pid); uit.push({ pid: r.pid, aantal: r.aantal, eenheid: r.eenheid });
    };
    (Array.isArray(recent) ? recent : []).forEach(neem);
    (Array.isArray(maaltijden) ? maaltijden : []).slice().sort((a, b) => String(b.tijd || '').localeCompare(String(a.tijd || '')))
      .forEach(m => (m.items || []).forEach(i => { if (!i.schatting) neem(i); }));
    return uit;
  };
  // Nieuw gebruikt product vooraan zetten (zonder dubbele)
  KH.zetRecent = function (recent, item, max) {
    const l = (Array.isArray(recent) ? recent : []).filter(r => r && r.pid !== item.pid);
    return [{ pid: item.pid, aantal: item.aantal, eenheid: item.eenheid }].concat(l).slice(0, max || KH.RECENT_MAX);
  };
  // Totaal koolhydraten van een gerecht met de huidige productwaarden; NaN als een product ontbreekt
  KH.gerechtTotaal = function (g, zoek) {
    let t = 0;
    for (const i of (g && g.items) || []) { const p = zoek(i.pid), kh = p ? KH.kh(p, i.aantal, i.eenheid) : NaN; if (!isFinite(kh)) return NaN; t += kh; }
    return KH.rond(t);
  };
  // Kopie van een eigen product: zelfde waarden, naam met "(kopie)", zonder streepjescode (die hoort bij één product)
  KH.kopieProduct = function (p) {
    const k = JSON.parse(JSON.stringify(p || {}));
    delete k.id; k.naam = String(k.naam || '').replace(/\s*\(kopie\)$/, '') + ' (kopie)'; k.ean = '';
    return k;
  };
  // Producten en gerechten uit een export toevoegen aan wat er al is. Niets wordt overschreven:
  // een product met hetzelfde id of dezelfde streepjescode, of een gerecht met hetzelfde id, wordt overgeslagen.
  KH.voegSamen = function (huidig, extra) {
    const p0 = huidig.producten || [], g0 = huidig.gerechten || [];
    const ids = new Set(p0.map(p => p.id)), gids = new Set(g0.map(g => g.id));
    const nieuwP = [], nieuwG = []; let dubbel = 0;
    for (const p of extra.producten || []) {
      if (ids.has(p.id) || (p.ean && p0.concat(nieuwP).some(x => KH.zelfdeEan(x.ean, p.ean)))) { dubbel++; continue; }
      ids.add(p.id); nieuwP.push(p);
    }
    for (const g of extra.gerechten || []) { if (gids.has(g.id)) { dubbel++; continue; } gids.add(g.id); nieuwG.push(g); }
    return { producten: p0.concat(nieuwP), gerechten: g0.concat(nieuwG), toegevoegd: { producten: nieuwP.length, gerechten: nieuwG.length }, dubbel };
  };
  // Portie: koolhydraten per portie = koolhydraten per 100 × portie / 100
  KH.khPortie = function (kh100, portie) {
    const a = KH.getal(kh100), b = KH.getal(portie);
    return a >= 0 && b > 0 ? KH.rond(a * b / 100) : NaN;
  };

  // ---------- back-up ----------
  // Formaat van het back-upbestand. Verhoog FORMAAT als de opbouw verandert.
  KH.BACKUP_FORMAAT = 1;
  KH.maakBackup = function (d, nu, versie) {
    return {
      app: 'koolhydraten-teller', formaat: KH.BACKUP_FORMAAT, versie: versie || '', gemaakt: KH.lokaalVeld(nu),
      producten: d.producten || [], maaltijden: d.maaltijden || [], logboek: d.logboek || {},
      favorieten: d.favorieten || [], gerechten: d.gerechten || [],
      profiel: { naam: (d.profiel && typeof d.profiel.naam === 'string') ? d.profiel.naam : '' },
      hyperplan: KH.schoonPlan(d.hyperplan), hypoplan: KH.schoonPlan(d.hypoplan),
      // Sinds 1.39: plannen in stappen. hyperplan/hypoplan blijven als tekst voor oudere versies.
      plannen: d.plannen || {},
      // Sinds 1.44: recent gebruikte producten en de back-upherinnering
      instellingen: { recent: Array.isArray(d.instellingen && d.instellingen.recent) ? d.instellingen.recent : [], backupDagen: d.instellingen && KH.BACKUP_DAGEN.includes(d.instellingen.backupDagen) ? d.instellingen.backupDagen : 14 }
    };
  };
  // Naam netjes maken: spaties weg, maximaal 40 tekens
  KH.schoneNaam = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  // Back-uptekst controleren. Geeft {ok:false, fout} of {ok:true, data, overgeslagen}.
  // Onbruikbare regels worden overgeslagen en geteld, nooit stilletjes "gerepareerd".
  const planUit = (o, k) => o.plannen && typeof o.plannen === 'object' && o.plannen[k] && typeof o.plannen[k] === 'object' && !Array.isArray(o.plannen[k]) ? KH.schoonPlanObj(o.plannen[k]) : null;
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
      const goed = p && typeof p === 'object' && typeof p.id === 'string' && p.id && KH.valideer({ ...p, kh100: KH.getal(p.kh100) }).length === 0;  // leeg is niet 0: dan overslaan (1.49)
      if (!goed) overgeslagen++;
      return goed;
    });
    const maaltijden = lijst(o.maaltijden).filter(m => {
      const goed = m && typeof m === 'object' && typeof m.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.datum) && Array.isArray(m.items) && isFinite(m.totaal) && KH.maaltijdKlopt(m);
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
      data: { producten, maaltijden, gerechten, logboek, favorieten, profiel: { naam: KH.schoneNaam(o.profiel && o.profiel.naam) },
        // Oudere back-ups hebben geen hyperplan: dan null, zodat het plan op de telefoon blijft staan
        hyperplan: typeof o.hyperplan === 'string' ? KH.schoonPlan(o.hyperplan) : null,
        hypoplan: typeof o.hypoplan === 'string' ? KH.schoonPlan(o.hypoplan) : null,
        // Sinds 1.39: per soort een plan in stappen, of null als de back-up er geen heeft
        plannen: { hypo: planUit(o, 'hypo'), hyper: planUit(o, 'hyper') },
        // Sinds 1.44; oudere back-ups hebben dit niet: dan null, zodat wat op de telefoon staat blijft
        instellingen: o.instellingen && typeof o.instellingen === 'object' ? {
          recent: Array.isArray(o.instellingen.recent) ? o.instellingen.recent.filter(r => r && typeof r.pid === 'string' && typeof r.eenheid === 'string' && isFinite(r.aantal) && r.aantal > 0).slice(0, 20) : null,
          backupDagen: KH.BACKUP_DAGEN.includes(o.instellingen.backupDagen) ? o.instellingen.backupDagen : null
        } : null },
      gemaakt: typeof o.gemaakt === 'string' ? o.gemaakt : '', versie: typeof o.versie === 'string' ? o.versie : '',
      // Export van alleen producten en gerechten: wordt toegevoegd, vervangt niets
      export: o.export === true
    };
  };

  // ---------- overige voedingswaarden ----------
  // Optioneel per product: kcal100, eiwit100, vet100, vezel100 (per 100 g of ml).
  KH.EXTRA = [['kcal', 'kcal100', 900], ['eiwit', 'eiwit100', 100], ['vet', 'vet100', 100], ['vezel', 'vezel100', 100]];
  KH.voeding = function (p, gram) {
    const r = {};
    KH.EXTRA.forEach(([k, veld]) => { const v = Number(p && p[veld]); r[k] = (p && p[veld] !== undefined && p[veld] !== null && p[veld] !== '' && isFinite(v) && gram > 0) ? v * gram / 100 : NaN; });
    return r;
  };
  // Totaal van de regels; 'onvolledig' telt regels waarvan een waarde ontbreekt
  KH.extraTotaal = function (rows) {
    const t = { kcal: 0, eiwit: 0, vet: 0, vezel: 0, onvolledig: 0, bekend: 0 };
    rows.forEach(r => {
      const e = r.extra || {};
      let mist = false;
      KH.EXTRA.forEach(([k]) => { if (isFinite(e[k])) t[k] += e[k]; else mist = true; });
      if (mist) t.onvolledig++; else t.bekend++;
    });
    KH.EXTRA.forEach(([k]) => { t[k] = KH.rond(t[k]); });
    return t;
  };
  KH.valideerExtra = function (p) {
    const f = [];
    KH.EXTRA.forEach(([k, veld, max]) => {
      if (p[veld] === undefined || p[veld] === null || p[veld] === '') return;
      const v = Number(p[veld]);
      if (!(isFinite(v) && v >= 0 && v <= max)) f.push('De waarde voor ' + (k === 'vezel' ? 'vezels' : k) + ' klopt niet (0 tot ' + max + ').');
    });
    return f;
  };

  // ---------- rauw of bereid ----------
  // Waarschuwing als een zetmeelrijk product rauw/ongekookt is: per 100 g zit daar veel meer koolhydraat in
  KH.RAUW = /\b(rauw|onbereid|ongekookt|droog)\b/i;
  KH.rauwWaarschuwing = function (p) {
    if (!p || !KH.RAUW.test(String(p.naam || '')) || !(p.kh100 >= 15)) return '';
    return 'Let op: dit is het gewicht van het ongekookte product. Weeg je het gekookt of bereid, kies dan de gekookte of bereide variant.';
  };
  KH.bereidZoekterm = naam => String(naam || '').replace(/\b(rauw|onbereid|ongekookt|droog|gem)\b/gi, ' ').replace(/[^\p{L}\s-]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 2).join(' ');

  // ---------- statistieken per moment ----------
  KH.perMoment = function (maaltijden, eind, n) {
    const dagen = new Set(KH.dagTotalen([], eind, n).map(d => d.datum));
    const m = {};
    maaltijden.forEach(x => {
      if (!x || !dagen.has(x.datum)) return;
      const k = KH.MOMENTEN.includes(x.moment) ? x.moment : 'Tussendoor';
      (m[k] ||= { moment: k, aantal: 0, totaal: 0 });
      m[k].aantal++; m[k].totaal += x.totaal || 0;
    });
    return KH.MOMENTEN.filter(k => m[k]).map(k => ({ ...m[k], totaal: KH.rond(m[k].totaal), gemiddeld: KH.rond(m[k].totaal / m[k].aantal) }));
  };

  // ---------- etiket uitlezen (tekstherkenning op de telefoon) ----------
  // Invoer: regels zoals de tekstherkenning ze geeft: {tekst, x, y, w, h} (linksboven, breedte, hoogte).
  // Uitvoer: {koolhydraten_per_100g, koolhydraten_per_portie, portie_gram, portie_naam, opmerking} of null.
  // Bewust voorzichtig: bij twijfel liever niets dan een verkeerde waarde.
  const grammen = s => {
    const r = [];
    const re = /(?:^|[^\d.,])(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:g|gr|gram)\b/gi;
    let m;
    while ((m = re.exec(s))) r.push(KH.getal(m[1]));
    return r.filter(v => isFinite(v));
  };
  KH.uitEtiket = function (regels) {
    if (!Array.isArray(regels)) return null;
    const R = regels.filter(r => r && typeof r.tekst === 'string' && r.tekst.trim()).map(r => {
      const x = +r.x || 0, y = +r.y || 0, w = +r.w || 0, h = +r.h || 10;
      return { t: r.tekst, n: KH.norm(r.tekst).replace(/\s+/g, ' '), x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
    });
    if (!R.length) return null;
    const isKh = n => /kool\s*-?\s*hydra|koolhydr|carbohydr/.test(n) && !/waarvan|suiker|of which|sugar/.test(n);
    // Label "Koolhydraten" zoeken, ook als het over twee regels staat ("KOOL-" en "HYDRATEN")
    let lab = R.find(r => isKh(r.n));
    if (!lab) {
      const kool = R.find(r => /(^|\s)kool\s*-?$/.test(r.n));
      const hyd = kool && R.filter(r => /^hydra/.test(r.n) && r.y > kool.y && r.y - kool.y < kool.h * 2.5 && Math.abs(r.cx - kool.cx) < Math.max(r.w, kool.w)).sort((a, b) => a.y - b.y)[0];
      if (kool && hyd) {
        const x = Math.min(kool.x, hyd.x), y = kool.y, w = Math.max(kool.x + kool.w, hyd.x + hyd.w) - x, h = hyd.y + hyd.h - y;
        lab = { t: kool.t + hyd.t, n: 'koolhydraten', x, y, w, h, cx: x + w / 2, cy: y + h / 2, gesplitst: true };
      }
    }
    if (!lab) return null;
    // Kolomkoppen: per 100 g/ml en per portie (bv. "per reepje (38 g)")
    let h100 = null, hPort = null, ml = false;
    R.forEach(r => {
      if (/100\s*(g|gr|gram|ml)\b/.test(r.n) && !h100) { h100 = r; ml = /100\s*ml/.test(r.n); }
      if (/per\s+100\s*ml\b/.test(r.n)) ml = true;
      const pm = /(?:per\s+)?([a-z]+)?\s*\(\s*(\d{1,4}(?:[.,]\d)?)\s*(g|ml)\s*\)/.exec(r.n) || /per\s+([a-z]+)\s+(\d{1,4}(?:[.,]\d)?)\s*(g|ml)\b/.exec(r.n);
      if (pm && KH.getal(pm[2]) !== 100 && !hPort) {
        const woord = pm[1] && !/^(per|van|een|1)$/.test(pm[1]) ? pm[1] : 'portie';
        hPort = { r, naam: woord, gram: KH.getal(pm[2]) };
      }
    });
    // Twee koppen op één regel: volgorde in de tekst bepaalt de kolomvolgorde
    const zelfdeRegel = h100 && hPort && h100 === hPort.r;
    let v100 = NaN, vPort = NaN;
    // a) getallen in de labelregel zelf (na het woord koolhydraten)
    const naLabel = lab.t.replace(/^.*?(kool\s*-?\s*hydra\w*|carbohydr\w*)/i, '');
    const inline = lab.gesplitst ? [] : grammen(naLabel);
    // b) losse regels op dezelfde hoogte, rechts van het label
    const rij = R.filter(r => r !== lab && Math.abs(r.cy - lab.cy) < Math.max(lab.h, r.h) * 0.6 && r.x > lab.x + lab.w * 0.5)
      .flatMap(r => grammen(r.t).map(v => ({ v, cx: r.cx }))).sort((a, b) => a.cx - b.cx);
    if (rij.length && h100 && hPort && !zelfdeRegel) {
      const dichtst = cx => rij.slice().sort((a, b) => Math.abs(a.cx - cx) - Math.abs(b.cx - cx))[0];
      v100 = dichtst(h100.cx).v; const p = dichtst(hPort.r.cx); if (p.v !== v100 || rij.length === 1) vPort = rij.length > 1 ? p.v : NaN;
      if (rij.length === 1) { const d100 = Math.abs(rij[0].cx - h100.cx), dP = Math.abs(rij[0].cx - hPort.r.cx); if (dP < d100) { vPort = v100; v100 = NaN; } }
    } else {
      const reeks = inline.length ? inline : rij.map(a => a.v);
      if (reeks.length >= 2) { v100 = reeks[0]; vPort = reeks[1]; }
      else if (reeks.length === 1) {
        if (h100 && !hPort) v100 = reeks[0];
        else if (hPort && !h100) vPort = reeks[0];
        else return null; // één getal en twee (of geen) kolommen: niet te zeggen welke
      } else {
        // c) GDA-blokje: waarde onder het label (meestal per portie)
        const onder = R.filter(r => r.y > lab.y + lab.h * 0.5 && r.y - (lab.y + lab.h) < lab.h * 4 && Math.abs(r.cx - lab.cx) < Math.max(lab.w, r.w) * 0.8)
          .sort((a, b) => a.y - b.y).map(r => grammen(r.t)).find(g => g.length);
        if (!onder) return null;
        if (hPort) vPort = onder[0]; else if (h100) v100 = onder[0]; else return null;
      }
    }
    const o = { gevonden: true, koolhydraten_per_100g: isFinite(v100) ? v100 : null, koolhydraten_per_portie: null, portie_gram: null, portie_naam: '', opmerking: '' };
    if (isFinite(vPort) && hPort) { o.koolhydraten_per_portie = vPort; o.portie_gram = hPort.gram; o.portie_naam = hPort.naam; }
    if (ml) { o.basis = 'ml'; o.opmerking = 'Op het etiket staat per 100 ml. Het product wordt in ml bijgehouden.'; }
    if (isFinite(v100) && isFinite(vPort) && hPort) {
      const verwacht = v100 * hPort.gram / 100;
      if (Math.abs(verwacht - vPort) > Math.max(1.5, verwacht * 0.12)) o.opmerking = (o.opmerking + ' Per 100 g en per portie passen niet goed bij elkaar; controleer extra goed.').trim();
    }
    if (o.koolhydraten_per_100g === null && o.koolhydraten_per_portie === null) return null;
    // Overige waarden per 100 g: alleen als er een kolom per 100 g is en die vooraan staat (eerste getal)
    if (h100 && (!hPort || zelfdeRegel || h100.cx < hPort.r.cx)) {
      const eerste = (re, metG) => {
        const r = R.find(x => re.test(x.n) && !/waarvan|of which/.test(x.n));
        if (!r) return null;
        const zelf = r.t.replace(/^\D*/, '');
        const naast = R.filter(q => q !== r && Math.abs(q.cy - r.cy) < Math.max(r.h, q.h) * 0.6 && q.x > r.x).sort((a, b) => a.x - b.x).map(q => q.t).join(' ');
        const t = (zelf + ' ' + naast);
        if (!metG) { const m = /(\d{1,4}(?:[.,]\d)?)\s*kcal/i.exec(t); return m ? KH.getal(m[1]) : null; }
        const g = grammen(t); return g.length ? g[0] : null;
      };
      const e = { kcal100: eerste(/energie|energy/, false), eiwit100: eerste(/eiwit|protein/, true), vet100: eerste(/^vet|^fat|vetten/, true), vezel100: eerste(/vezel|fibre|fiber/, true) };
      Object.keys(e).forEach(k => { if (e[k] !== null && isFinite(e[k])) o[k] = e[k]; });
    }
    return o;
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

  // ---------- 1.40: notitie, back-upherinnering, aanpassen, delen ----------
  // Notitie bij een maaltijd, bv. "uit eten" of "gesport". Alleen tekst van de gebruiker.
  KH.NOTITIE_MAX = 200;
  KH.schoneNotitie = t => String(typeof t === 'string' ? t : '').replace(/\s+/g, ' ').trim().slice(0, KH.NOTITIE_MAX);

  // Back-upherinnering. laatst: "JJJJ-MM-DDTUU:MM" of ''. dagen: 0 = uit. later: "JJJJ-MM-DD" (uitgesteld t/m die dag).
  // Geeft {tonen, oud}: oud = aantal dagen sinds de laatste back-up, of null als er nog nooit een is gemaakt.
  KH.BACKUP_DAGEN = [7, 14, 30, 0];
  KH.backupHerinnering = function (laatst, nu, dagen, heeftGegevens, later) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(laatst || ''));
    const dag = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    const oud = m ? Math.round((dag(nu) - Date.UTC(+m[1], +m[2] - 1, +m[3])) / 864e5) : null;
    if (!(dagen > 0) || !heeftGegevens) return { tonen: false, oud };
    if (typeof later === 'string' && later >= KH.datum(nu)) return { tonen: false, oud };
    return { tonen: oud === null || oud >= dagen, oud };
  };

  // Opgeslagen maaltijd met "deel van de pan" terug naar de hele pan (voor aanpassen).
  // Opgeslagen regels zijn al naar je portie omgerekend; hier gaan ze terug, zodat de berekening hetzelfde uitkomt.
  KH.ontschaal = function (items, deel) {
    const f = deel ? KH.deelFactor(deel.portie, deel.pan) : NaN;
    return items.map(i => {
      const r = { ...i };
      if (isFinite(f)) { r.aantal = Math.round(i.aantal / f * 100) / 100; r.gram = i.gram / f; r.kh = i.kh / f; }
      return r;
    });
  };

  // Maaltijden in een periode (van t/m tot, "JJJJ-MM-DD"), oudste eerst
  KH.inPeriode = (maaltijden, van, tot) => maaltijden.filter(m => m && typeof m.datum === 'string' && m.datum >= van && m.datum <= tot && Array.isArray(m.items))
    .sort((a, b) => String(a.tijd).localeCompare(String(b.tijd)));
  const komma = n => isFinite(n) ? String(KH.rond(n)).replace('.', ',') : '';
  const DAGEN_NL = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MAANDEN_NL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  KH.datumLang = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return String(d || ''); const t = new Date(+m[1], +m[2] - 1, +m[3]); return DAGEN_NL[t.getDay()] + ' ' + (+m[3]) + ' ' + MAANDEN_NL[+m[2] - 1] + ' ' + m[1]; };
  KH.datumKort = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : String(d || ''); };

  // CSV voor Excel (puntkomma, komma als decimaal). Eén regel per product.
  KH.historieCsv = function (maaltijden, van, tot) {
    const cel = v => { const t = String(v ?? ''); return /[";\n\r]/.test(t) || /^[=+\-@]/.test(t) ? '"' + t.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"' : t; };
    const r = [['Datum', 'Tijd', 'Moment', 'Product', 'Hoeveelheid', 'Koolhydraten (g)', 'Maaltijd totaal (g)', 'Notitie'].join(';')];
    KH.inPeriode(maaltijden, van, tot).forEach(m => m.items.forEach(i => r.push([KH.datumKort(m.datum), String(m.tijd).slice(11, 16), m.moment || '', i.naam + (i.schatting ? ' (schatting)' : ''), KH.hoeveelheid(i), komma(i.kh), komma(m.totaal), m.notitie || ''].map(cel).join(';'))));
    return r.join('\r\n') + '\r\n';
  };

  // Regels voor het PDF-overzicht: [{t, vet, groot, inspring}]
  KH.historieRegels = function (maaltijden, van, tot, naam, nu) {
    const lijst = KH.inPeriode(maaltijden, van, tot), r = [];
    r.push({ t: 'Koolhydraten-Teller: overzicht', groot: true, vet: true });
    r.push({ t: (naam ? naam + ' · ' : '') + KH.datumKort(van) + ' t/m ' + KH.datumKort(tot) + ' · gemaakt ' + KH.datumKort(KH.datum(nu)) });
    r.push({ t: 'Zelf ingevoerde koolhydraten. Deze app rekent geen insuline en geeft geen medisch advies.' });
    r.push({ t: '' });
    if (!lijst.length) { r.push({ t: 'Geen maaltijden in deze periode.' }); return r; }
    const dagen = [...new Set(lijst.map(m => m.datum))];
    const tot2 = KH.rond(lijst.reduce((s, m) => s + (m.totaal || 0), 0));
    r.push({ t: lijst.length + (lijst.length === 1 ? ' maaltijd' : ' maaltijden') + ' op ' + dagen.length + (dagen.length === 1 ? ' dag' : ' dagen') + ' · gemiddeld ' + komma(tot2 / dagen.length) + ' g per dag (dagen met invoer)' });
    dagen.forEach(d => {
      const ms = lijst.filter(m => m.datum === d), som = ms.reduce((s, m) => s + (m.totaal || 0), 0);
      r.push({ t: '' });
      r.push({ t: KH.datumLang(d).replace(/^./, c => c.toUpperCase()) + ' · dagtotaal ' + komma(som) + ' g' + (KH.hypoTotaal(ms) > 0 ? ', waarvan ' + komma(KH.hypoTotaal(ms)) + ' g hypo' : ''), vet: true });
      ms.forEach(m => {
        r.push({ t: String(m.tijd).slice(11, 16) + '  ' + (m.moment || '') + ' · ' + komma(m.totaal) + ' g' + (m.fotoschatting ? ' (fotoschatting)' : ''), vet: true, inspring: 1 });
        m.items.forEach(i => r.push({ t: i.naam + (i.schatting ? ' (schatting)' : '') + ', ' + KH.hoeveelheid(i) + ': ' + komma(i.kh) + ' g', inspring: 2 }));
        if (m.deel) r.push({ t: 'Deel van de pan: ' + komma(m.deel.portie) + ' van ' + komma(m.deel.pan) + ' g', inspring: 2 });
        if (m.notitie) r.push({ t: 'Notitie: ' + m.notitie, inspring: 2 });
      });
    });
    return r;
  };

  // Eenvoudige PDF (A4, Helvetica) zonder extra bibliotheek. Geeft een string met alleen tekens 0-255 (één teken = één byte).
  KH.maakPdf = function (regels) {
    const WIN = { '\u2013': 150, '\u2014': 151, '\u2018': 145, '\u2019': 146, '\u201c': 147, '\u201d': 148, '\u2026': 133, '\u20ac': 128, '\u2022': 149, '\u00b7': 183 };
    const enc = t => [...String(t)].map(c => { const k = c.charCodeAt(0); const v = WIN[c] !== undefined ? WIN[c] : (k < 256 && !(k >= 127 && k < 160) && k >= 32 ? k : 63); return String.fromCharCode(v); }).join('').replace(/[\\()]/g, '\\$&');
    const B = 595, H = 842, L = 50, BREED = B - 2 * L;
    // Woorden afbreken op een geschatte breedte (Helvetica gemiddeld ~0,5 × lettergrootte per teken)
    const wrap = (t, max) => { const w = String(t).split(' '), uit = []; let rg = ''; w.forEach(x => { if ((rg + ' ' + x).trim().length > max && rg) { uit.push(rg); rg = x; } else rg = (rg + ' ' + x).trim(); }); uit.push(rg); return uit; };
    const paginas = []; let ops = [], y = H - L;
    const nieuw = () => { paginas.push(ops); ops = []; y = H - L; };
    regels.forEach(r => {
      const g = r.groot ? 16 : 10, lead = r.groot ? 22 : 14, x = L + (r.inspring || 0) * 14;
      const delen = r.t ? wrap(r.t, Math.floor((BREED - (x - L)) / (g * 0.5))) : [''];
      delen.forEach(d => {
        if (y - lead < L) nieuw();
        y -= lead;
        if (d) ops.push('BT /' + (r.vet ? 'F2' : 'F1') + ' ' + g + ' Tf ' + x + ' ' + y + ' Td (' + enc(d) + ') Tj ET');
      });
    });
    paginas.push(ops);
    const obj = [];
    const n = paginas.length, eerste = 5;
    obj[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    obj[2] = '<< /Type /Pages /Count ' + n + ' /Kids [' + paginas.map((_, i) => (eerste + i * 2) + ' 0 R').join(' ') + '] >>';
    obj[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    obj[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    paginas.forEach((o, i) => {
      const voet = 'BT /F1 8 Tf ' + L + ' 30 Td (' + enc('Koolhydraten-Teller · pagina ' + (i + 1) + ' van ' + n) + ') Tj ET';
      const inhoud = o.concat(voet).join('\n');
      obj[eerste + i * 2] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + B + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (eerste + i * 2 + 1) + ' 0 R >>';
      obj[eerste + i * 2 + 1] = '<< /Length ' + inhoud.length + ' >>\nstream\n' + inhoud + '\nendstream';
    });
    let pdf = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
    const plek = [];
    for (let i = 1; i < obj.length; i++) { plek[i] = pdf.length; pdf += i + ' 0 obj\n' + obj[i] + '\nendobj\n'; }
    const xref = pdf.length;
    pdf += 'xref\n0 ' + obj.length + '\n0000000000 65535 f \n' + plek.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('');
    pdf += 'trailer\n<< /Size ' + obj.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    return pdf;
  };

  // ---------- 1.41: historie zoeken, back-updatum ----------
  // Past een maaltijd bij een zoekterm? Kijkt naar productnamen, moment en notitie; alle woorden moeten ergens voorkomen.
  KH.maaltijdPast = function (m, q) {
    const woorden = KH.norm(q).split(/\s+/).filter(Boolean);
    if (!woorden.length) return true;
    const tekst = KH.norm([m.moment, m.notitie].concat((m.items || []).map(i => i.naam)).join(' '));
    return woorden.every(w => tekst.includes(w));
  };
  // "2026-12-22T19:59" -> "dinsdag 22 december 2026 om 19:59 (vandaag)"
  KH.datumTijdLang = function (t, nu) {
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(String(t || '')); if (!m) return String(t || '');
    const r = KH.backupHerinnering(t, nu, 1, true, '').oud;
    const wanneer = r === 0 ? 'vandaag' : r === 1 ? 'gisteren' : r > 1 ? r + ' dagen geleden' : '';
    return KH.datumLang(m[1]) + ' om ' + m[2] + (wanneer ? ' (' + wanneer + ')' : '');
  };

  g.KH = KH;
  if (typeof module !== 'undefined') module.exports = KH;
})(typeof window !== 'undefined' ? window : globalThis);
