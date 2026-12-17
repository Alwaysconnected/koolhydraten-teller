"""Zet de downloads van Portie-online (RIVM) om naar data/portie.json voor de Koolhydraten teller.

Gebruik:  python3 scripts/portie_naar_json.py data/portie-bron data/portie.json "2.1 (01-12-2026)"

Invoer: per voedingsmiddelengroep de twee downloads van Portie-online
  maten_*.csv      (tabblad Maten:     Productnaam;NEVO-code;NEVO-naam;Maat;Hoeveelheid;Eenheid;Maat-Toelichting)
  dichtheid_*.csv  (tabblad Dichtheid: Productnaam;Dichtheid;Bereiding;Dichtheid_Factor;Factor_Toelichting)
  (ophalen: scripts/portie_ophalen.py)

Wat het doet:
- koppelt maten aan NEVO-producten via de NEVO-code (maten zonder NEVO-code vallen weg: niet te koppelen)
- neemt hoeveelheden ONGEWIJZIGD over (voorwaarde van het RIVM: alleen ongewijzigd, met bron en versie)
- maten in ml blijven ml; de app rekent ze om met de dichtheid van Portie-online
- dichtheid: alleen de gewone dichtheid ("Niet gespecificeerd"), niet geraspt of opgeschuimd.
  Heeft een NEVO-code meerdere Portie-producten met verschillende dichtheid, dan telt het Portie-product
  met dezelfde naam als in NEVO; anders, als ze niet allemaal gelijk zijn, geen dichtheid (liever niets dan gokken).
- stopt met een fout bij een hoeveelheid die geen getal is of een onbekende eenheid
"""
import csv, glob, json, os, sys
from collections import defaultdict

def getal(s, waar, nul_mag=False):
    try:
        v = float(str(s).strip().replace(',', '.'))
    except ValueError:
        raise SystemExit(f'{waar}: geen getal: {s!r}')
    if nul_mag and v == 0:
        return 0.0
    if not v > 0:
        raise SystemExit(f'{waar}: hoeveelheid moet groter dan 0 zijn: {s!r}')
    return v

def lees(patroon):
    rijen = []
    for f in sorted(glob.glob(patroon)):
        with open(f, encoding='utf-8-sig', newline='') as fh:
            for i, r in enumerate(csv.DictReader(fh, delimiter=';'), start=2):
                r['_waar'] = f'{os.path.basename(f)} regel {i}'
                rijen.append(r)
    return rijen

def main(map_, uit, versie):
    maten = lees(os.path.join(map_, 'maten_*.csv'))
    dicht = lees(os.path.join(map_, 'dichtheid_*.csv'))
    if not maten:
        raise SystemExit('Geen maten_*.csv gevonden in ' + map_)
    # dichtheid per Portie-productnaam (alleen gewone dichtheid, alleen als eenduidig)
    per_product = defaultdict(set)
    for r in dicht:
        if (r.get('Dichtheid') or '').strip() == 'Niet gespecificeerd' and (r.get('Dichtheid_Factor') or '').strip():
            d = getal(r['Dichtheid_Factor'], r['_waar'], nul_mag=True)
            if d > 0:  # 0 = geen bruikbare dichtheid
                per_product[r['Productnaam'].strip()].add(d)
    d_prod = {k: next(iter(v)) for k, v in per_product.items() if len(v) == 1}

    codes = defaultdict(lambda: {'e': [], 'namen': set(), 'nevo': '', 'portie': set()})
    zonder_code = 0
    for r in maten:
        code = (r.get('NEVO-code') or '').strip()
        if not code:
            zonder_code += 1
            continue
        eenheid = (r.get('Eenheid') or '').strip().lower()
        if eenheid not in ('gram', 'ml'):
            continue  # onbekende eenheid: overslaan
        maat = ' '.join((r.get('Maat') or '').split())
        if not maat or maat.lower() in ('g', 'gram', 'ml', 'milliliter'):
            continue
        h = getal(r['Hoeveelheid'], r['_waar'])
        c = codes[code]
        c['nevo'] = (r.get('NEVO-naam') or '').strip()
        c['portie'].add(r['Productnaam'].strip())
        c['e'].append((maat, h, eenheid, r['Productnaam'].strip()))

    uitvoer = {}
    for code, c in codes.items():
        # naam van de maat: dubbele namen met een andere hoeveelheid krijgen de Portie-productnaam erbij
        telling = defaultdict(set)
        for maat, h, eh, prod in c['e']:
            telling[maat].add((h, eh))
        gezien, lijst = set(), []
        for maat, h, eh, prod in c['e']:
            naam = maat if len(telling[maat]) == 1 or prod == c['nevo'] else f'{maat} ({prod})'
            sleutel = (naam, h, eh)
            if sleutel in gezien:
                continue
            gezien.add(sleutel)
            lijst.append([naam, h] if eh == 'gram' else [naam, h, 'ml'])
        # dichtheid
        kandidaten = {p: d_prod[p] for p in c['portie'] if p in d_prod}
        d = None
        if c['nevo'] in kandidaten:
            d = kandidaten[c['nevo']]
        elif kandidaten and len(set(kandidaten.values())) == 1:
            d = next(iter(kandidaten.values()))
        item = {'e': lijst}
        if d:
            item['d'] = d
        uitvoer[code] = item

    data = {
        'bron': f'Portie-online versie {versie}, RIVM, Bilthoven.',
        'versie': versie,
        'aantal': len(uitvoer),
        'codes': uitvoer,
    }
    with open(uit, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    n_e = sum(len(v['e']) for v in uitvoer.values())
    n_d = sum(1 for v in uitvoer.values() if 'd' in v)
    print(f'{len(uitvoer)} NEVO-producten met {n_e} maten, {n_d} met dichtheid; {zonder_code} maten zonder NEVO-code overgeslagen')

if __name__ == '__main__':
    if len(sys.argv) != 4:
        raise SystemExit(__doc__)
    main(*sys.argv[1:])
