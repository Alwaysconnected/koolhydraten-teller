"""Haalt per voedingsmiddelengroep de lijsten Maten en Dichtheid op van Portie-online (RIVM).

Gebruik:  python3 scripts/portie_ophalen.py data/portie-bron
Daarna:   python3 scripts/portie_naar_json.py data/portie-bron data/portie.json "<versie>"

Doet hetzelfde als op portie-online.rivm.nl per groep: zoeken, alles aanvinken, Details, "Download deze lijst".
Per keer maximaal 120 producten (grotere selecties lopen vast) en steeds 1 seconde wachten.
"""
import re, urllib.parse, subprocess, time, os, sys
B='https://portie-online.rivm.nl'
import sys
OUT=sys.argv[1] if len(sys.argv) > 1 else 'data/portie-bron'
os.makedirs(OUT, exist_ok=True)
def curl(url, out=None):
    args=['curl','-s','-L','-c','/tmp/portie-jar','-b','/tmp/portie-jar','--max-time','90','-w','%{http_code}']
    if out: args+=['-o',out]
    else: args+=['-o','/tmp/portie-tmp.html']
    r=subprocess.run(args+[url],capture_output=True,text=True)
    return r.stdout
groepen=list(range(1,28))
for g in groepen:
    code=curl(f'{B}/?zoekterm=&groepfilter={g}&btnSubmit=Zoek')
    h=open('/tmp/portie-tmp.html',encoding='utf-8',errors='replace').read()
    ids=re.findall(r'name="productenList" value="(\d+)"',h)
    naam=re.search(r'<option selected="selected" value="%d">([^<]*)'%g,h)
    naam=naam.group(1) if naam else '?'
    print(g, naam, code, len(ids), flush=True)
    if not ids: continue
    for deel,start in enumerate(range(0,len(ids),120)):
        stuk=ids[start:start+120]
        q=urllib.parse.urlencode([('zoekterm',''),('groepfilter',str(g))]+[('productenList',i) for i in stuk]+[('VasthoudenSelectie','false'),('btnSubmit','Details')])
        c1=curl(f'{B}/?{q}'); time.sleep(1)
        c2=curl(f'{B}/Home/DownloadCSV', f'{OUT}/maten_{g:02d}_{deel}.csv'); time.sleep(1)
        c3=curl(f'{B}/Home/DownloadCSVDichtheid', f'{OUT}/dichtheid_{g:02d}_{deel}.csv'); time.sleep(1)
        print('   deel',deel,len(stuk),c1,c2,c3, flush=True)
