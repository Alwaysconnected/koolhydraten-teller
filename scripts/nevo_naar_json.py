"""Zet het NEVO-online CSV-bestand (RIVM) om naar nevo.json voor de Koolhydraten teller.

Gebruik:  python3 nevo_naar_json.py NEVO2025_v9.0.csv nevo.json "2025/9.0"

Wat het doet:
- leest het hoofdbestand (scheidingsteken |, UTF-8)
- neemt per voedingsmiddel over: NEVO-code, naam, synoniem, eenheid (per 100 g of per 100 ml)
  en "CHO (g)" = beschikbare koolhydraten; als ze er zijn ook energie (kcal), eiwit, vet en vezels
- de waarden worden ongewijzigd overgenomen (alleen de decimale komma wordt een punt);
  licentie CC BY 4.0: bron vermelden en aangeven wat er is aangepast
- markeert dranken met "drank": 1 (voor invullen in ml in de app)
- stopt met een fout als een kolom ontbreekt of een waarde geen getal is
"""
import csv
import re
import json
import sys

KOLOMMEN = {
    'code': 'NEVO-code',
    'naam': 'Voedingsmiddelnaam/Dutch food name',
    'syn': 'Synoniem',
    'hoeveel': 'Hoeveelheid/Quantity',
    'kh': 'CHO (g)',
    'groep': 'Voedingsmiddelgroep',
}
# Dranken markeren (veld "drank": 1), zodat de app ze ook in ml kan laten invullen.
# Het omrekenen van ml naar gram doet de app met een eigen schatting (zie KH.dichtheid in src/kh-core.js).
DRANKGROEPEN = {'Niet-alcoholische dranken', 'Alcoholische dranken'}
ZUIVELGROEPEN = {'Melk en melkproducten', 'Vleesvervangers en zuivelvervangers'}
ZUIVELDRANK = re.compile(r'^(Melk |Melkdrank|Yoghurtdrank|Zuiveldrank|Drinkontbijt|Drink )')
GEEN_DRANK = re.compile(r'poeder|gecondenseerd|gedroogd', re.I)
# Overige voedingswaarden: mogen leeg zijn (dan weggelaten)
EXTRA = {'kcal100': 'ENERCC (kcal)', 'eiwit100': 'PROT (g)', 'vet100': 'FAT (g)', 'vezel100': 'FIBT (g)'}


def getal(s, regel):
    s = s.strip().replace(',', '.')
    try:
        return float(s)
    except ValueError:
        raise SystemExit(f'Regel {regel}: koolhydraten is geen getal: {s!r}')


def main(invoer, uitvoer, versie):
    with open(invoer, encoding='utf-8-sig', newline='') as f:
        lezer = csv.DictReader(f, delimiter='|')
        ontbreekt = [k for k in list(KOLOMMEN.values()) + list(EXTRA.values()) if k not in lezer.fieldnames]
        if ontbreekt:
            raise SystemExit('Kolommen ontbreken: ' + ', '.join(ontbreekt))
        producten = []
        for i, r in enumerate(lezer, start=2):
            hoeveel = r[KOLOMMEN['hoeveel']].strip().lower().replace(' ', '')
            if hoeveel not in ('per100g', 'per100ml'):
                raise SystemExit(f'Regel {i}: onbekende hoeveelheid {hoeveel!r}')
            kh = getal(r[KOLOMMEN['kh']], i)
            if not 0 <= kh <= 100:
                raise SystemExit(f'Regel {i}: koolhydraten buiten 0-100: {kh}')
            p = {
                'code': int(r[KOLOMMEN['code']]),
                'naam': r[KOLOMMEN['naam']].strip(),
                'kh100': kh,
                'basis': 'ml' if hoeveel == 'per100ml' else 'g',
            }
            naam, groep = p['naam'], r[KOLOMMEN['groep']].strip()
            if (groep in DRANKGROEPEN or (groep in ZUIVELGROEPEN and ZUIVELDRANK.match(naam))) and not GEEN_DRANK.search(naam):
                p['drank'] = 1
            for veld, kolom in EXTRA.items():
                w = r[kolom].strip()
                if w:
                    p[veld] = getal(w, i)
            syn = r[KOLOMMEN['syn']].strip()
            if syn:
                p['syn'] = syn
            producten.append(p)
    codes = [p['code'] for p in producten]
    if len(set(codes)) != len(codes):
        raise SystemExit('Dubbele NEVO-codes gevonden')
    data = {
        # Bronvermelding: voldoet aan beide documenten van het RIVM.
        # - "Copyright & disclaimer NEVO 2025" (in de download, versie 11-12-2026): licentie CC BY 4.0
        # - "Voorwaarden voor gebruik NEVO-online 2025 databestand" (rivm.nl): NEVO-waarden niet wijzigen,
        #   vermelding "Gebaseerd op gegevens van NEVO-online versie ..., RIVM, Bilthoven en andere gegevens"
        # De app wijzigt geen NEVO-waarden; de ml-omrekening is een eigen aanvulling ("andere gegevens").
        'bron': f'Nederlands Voedingsstoffenbestand, NEVO-online versie {versie}, Rijksinstituut voor Volksgezondheid en Milieu (RIVM). Licentie: CC BY 4.0. '
                f'Gebaseerd op gegevens van NEVO-online versie {versie}, RIVM, Bilthoven en andere gegevens. '
                'Aanvulling door deze app (geen RIVM-gegevens): dranken kun je ook in ml invullen; de app rekent ml om naar gram met een eigen schatting van het soortelijk gewicht. De NEVO-waarden zelf zijn niet gewijzigd.',
        'versie': versie,
        'aantal': len(producten),
        'producten': producten,
    }
    with open(uitvoer, 'w', encoding='utf-8') as f:
        f.write('{"bron":' + json.dumps(data['bron'], ensure_ascii=False) +
                ',"versie":' + json.dumps(versie) + ',"aantal":' + str(len(producten)) + ',"producten":[\n')
        f.write(',\n'.join(json.dumps(p, ensure_ascii=False, separators=(',', ':')) for p in producten))
        f.write('\n]}\n')
    print(f'{len(producten)} producten weggeschreven naar {uitvoer}')


if __name__ == '__main__':
    if len(sys.argv) != 4:
        raise SystemExit(__doc__)
    main(*sys.argv[1:])
