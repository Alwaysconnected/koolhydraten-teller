"""Maakt het app-icoon en het opstartscherm van de Koolhydraten teller.

Staat er een logo in assets/logo-bron.png (vierkant, liefst met doorzichtige achtergrond),
dan wordt dat logo gebruikt. Anders tekent het script een eenvoudig icoon (wit bord met KH).

Gebruik:  python3 scripts/maak-icoon.py [pad/naar/vet-lettertype.ttf]
Nodig:    Python 3 met Pillow (pip install pillow)

Maakt:
- assets/icoon-1024.png (groot voorbeeld, bv. voor GitHub)
- de Android-iconen in android/app/src/main/res/mipmap-*/ (gewoon, rond en adaptief)
- het opstartscherm android/app/src/main/res/drawable*/splash.png
Kleuren komen overeen met de app: donkerblauw, wit en groen.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

NAVY = (19, 41, 75)      # #13294b, balk in de app
GROEN = (47, 158, 95)    # #2f9e5f, accent in de app
WIT = (255, 255, 255)
LICHT = (230, 241, 249)  # #e6f1f9, lichtblauw in de app

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HIER)
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
KANDIDATEN = [
    sys.argv[1] if len(sys.argv) > 1 else '',
    '/usr/share/fonts/truetype/google-fonts/ofl/firasans/FiraSans-ExtraBold.ttf',
    '/usr/share/fonts/truetype/google-fonts/ofl/firasans/FiraSans-Bold.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
]
LETTER = next(p for p in KANDIDATEN if p and os.path.exists(p))
X = 4  # tekenen op 4x en verkleinen, voor zachte randen


def logo(maat, achtergrond=True, schaal=1.0):
    """Wit bord met KH en een groen randje; schaal = deel van het vlak dat het bord inneemt."""
    m = maat * X
    im = Image.new('RGBA', (m, m), NAVY + (255,) if achtergrond else (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = m * schaal / 2
    c = m / 2
    # groene rand van het bord
    d.ellipse([c - r, c - r, c + r, c + r], fill=GROEN)
    # wit bord
    r2 = r * 0.86
    d.ellipse([c - r2, c - r2, c + r2, c + r2], fill=WIT)
    # lichtblauwe binnenrand, zoals een bord
    r3 = r2 * 0.80
    d.ellipse([c - r3, c - r3, c + r3, c + r3], outline=LICHT, width=max(1, int(r * 0.035)))
    # tekst KH in donkerblauw
    f = ImageFont.truetype(LETTER, int(r * 0.78))
    tekst = 'KH'
    bb = d.textbbox((0, 0), tekst, font=f)
    w, h = bb[2] - bb[0], bb[3] - bb[1]
    d.text((c - w / 2 - bb[0], c - h / 2 - bb[1]), tekst, font=f, fill=NAVY)
    return im.resize((maat, maat), Image.LANCZOS)


def rond_masker(im):
    groot = Image.new('L', (im.size[0] * X, im.size[1] * X), 0)
    ImageDraw.Draw(groot).ellipse([0, 0, groot.size[0] - 1, groot.size[1] - 1], fill=255)
    m = groot.resize(im.size, Image.LANCZOS)
    uit = Image.new('RGBA', im.size, (0, 0, 0, 0))
    uit.paste(im, (0, 0), m)
    return uit


def afgerond(im, straal):
    groot = Image.new('L', (im.size[0] * X, im.size[1] * X), 0)
    ImageDraw.Draw(groot).rounded_rectangle([0, 0, groot.size[0] - 1, groot.size[1] - 1], radius=straal * X, fill=255)
    m = groot.resize(im.size, Image.LANCZOS)
    uit = Image.new('RGBA', im.size, (0, 0, 0, 0))
    uit.paste(im, (0, 0), m)
    return uit


BRON = os.path.join(ROOT, 'assets', 'logo-bron.png')
EIGEN_LOGO = os.path.exists(BRON)
if EIGEN_LOGO:
    _bron = Image.open(BRON).convert('RGBA')
    _bron = _bron.crop(_bron.getbbox() or (0, 0, *_bron.size))

    def logo(maat, achtergrond=True, schaal=1.0):
        # Eigen logo, gecentreerd; achtergrond wit als dat gevraagd wordt
        doek = Image.new('RGBA', (maat, maat), (10, 125, 232, 255) if achtergrond else (0, 0, 0, 0))
        z = max(1, int(maat * schaal))
        b = _bron.copy(); b.thumbnail((z, z), Image.LANCZOS)
        doek.alpha_composite(b, ((maat - b.size[0]) // 2, (maat - b.size[1]) // 2))
        return doek

ACHTERGROND = '#0A7DE8' if EIGEN_LOGO else '#13294B'
DICHTHEID = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for naam, f in DICHTHEID.items():
    map_ = os.path.join(RES, 'mipmap-' + naam)
    os.makedirs(map_, exist_ok=True)
    gewoon = int(48 * f)
    if EIGEN_LOGO:
        # het logo is zelf al een afgerond vierkant; rond: blauwe cirkel met het logo erin
        logo(gewoon, False, 1.0).save(os.path.join(map_, 'ic_launcher.png'))
        rond_masker(logo(gewoon, True, 0.98)).save(os.path.join(map_, 'ic_launcher_round.png'))
    else:
        afgerond(logo(gewoon, True, 0.78), int(gewoon * 0.18)).save(os.path.join(map_, 'ic_launcher.png'))
        rond_masker(logo(gewoon, True, 0.78)).save(os.path.join(map_, 'ic_launcher_round.png'))
    # adaptief: 108dp vlak, logo binnen de veilige zone (66dp)
    voor = int(108 * f)
    logo(voor, False, 0.66 if EIGEN_LOGO else 0.56).save(os.path.join(map_, 'ic_launcher_foreground.png'))

with open(os.path.join(RES, 'values', 'ic_launcher_background.xml'), 'w') as fh:
    fh.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">' + ACHTERGROND + '</color>\n</resources>\n')

# opstartscherm: donkerblauw met het logo in het midden, in elke bestaande maat
for map_ in sorted(os.listdir(RES)):
    p = os.path.join(RES, map_, 'splash.png')
    if not os.path.exists(p):
        continue
    w, h = Image.open(p).size
    bg = Image.new('RGBA', (w, h), NAVY + (255,))
    l = logo(int(min(w, h) * (0.62 if EIGEN_LOGO else 0.42)), False, 0.95)
    bg.alpha_composite(l, ((w - l.size[0]) // 2, (h - l.size[1]) // 2))
    bg.convert('RGB').save(p)

os.makedirs(os.path.join(ROOT, 'assets'), exist_ok=True)
if EIGEN_LOGO:
    logo(1024, False, 1.0).save(os.path.join(ROOT, 'assets', 'icoon-1024.png'))
else:
    afgerond(logo(1024, True, 0.78), 180).save(os.path.join(ROOT, 'assets', 'icoon-1024.png'))
# kleinere versie voor in de app (vergrendelscherm, over deze app)
logo(512, False, 1.0).save(os.path.join(ROOT, 'assets', 'logo-512.png'))
print('Klaar.', 'Eigen logo gebruikt.' if EIGEN_LOGO else 'Lettertype: ' + LETTER)
