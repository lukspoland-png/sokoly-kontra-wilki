"""Lżejsze pliki dla telefonu: python narzedzia/dane-telefon.py  (dane/*.js -> dane/tel/*.js, potrzebny Pillow)
Obrazy o połowę mniejsze, bez map wypukłości i połysku, żołnierze i głowy bez najdokładniejszej siatki. Uruchom ponownie po każdej zmianie w dane/."""
import base64, io, json, os, re
from PIL import Image

KAT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dane')
CEL = os.path.join(KAT, 'tel')
BOK = {'zielen': 1024, 'glowy': 1024, 'm_zolnierzA': 1024, 'm_zolnierzB': 1024}  # reszta: najwyżej 512
os.makedirs(CEL, exist_ok=True)
suma = 0
for plik in sorted(os.listdir(KAT)):
    if not plik.endswith('.js') or plik == 'm_lakier.js':  # mapę zużycia broni zmniejsza wypal-bron.py
        continue
    n = plik[:-3]
    s = open(os.path.join(KAT, plik), encoding='utf8').read()
    m = re.match(r'^\s*(?:/\*.*?\*/|//[^\n]*\n)*\s*GRA_DANE\(\s*[\'"]([^\'"]+)[\'"]\s*,\s*(.*?)\s*\)\s*;?\s*$', s, re.S)
    assert m and m[1] == n, plik
    d = json.loads(m[2])
    for k in ('nor', 'rough', 'arm'):
        d.pop(k, None)
    for k in ('diff', 'img'):
        if k not in d:
            continue
        o = Image.open(io.BytesIO(base64.b64decode(d[k].split(',', 1)[1])))
        o = o.convert('RGBA' if 'A' in o.getbands() else 'RGB')
        mx = 1024 if k == 'img' else BOK.get(n, 512)
        if max(o.size) > mx:
            q = mx / max(o.size)
            o = o.resize((round(o.width * q), round(o.height * q)), Image.LANCZOS)
        b = io.BytesIO()
        o.save(b, 'WEBP', quality=80 if n in ('glowy', 'zielen') or k == 'img' else 74, method=6, exact=True)
        d[k] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
    if n.startswith('m_zolnierz'):
        d['cz'].pop('0', None)
    if n == 'glowy':
        d.pop('mo', None)
        for g in d['os'].values():
            g['l'].pop('0', None)
            g.pop('z', None)
    t = 'GRA_DANE(%s,%s);' % (json.dumps(n), json.dumps(d, separators=(',', ':'), ensure_ascii=False))
    open(os.path.join(CEL, plik), 'w', encoding='utf8', newline='').write(t)
    suma += len(t)
    print(n, len(s) >> 10, '->', len(t) >> 10, 'KB')
print('razem', suma >> 10, 'KB')
