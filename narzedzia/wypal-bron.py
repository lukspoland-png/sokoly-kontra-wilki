"""Mapa zużycia broni: python narzedzia/wypal-bron.py  (potrzebne: Node, Pillow, numpy)
Rzutuje własne modele broni z boku i z góry, szuka krawędzi i zagłębień i maluje na nich przetarcia, rysy, brud i napisy.
Wynik: dane/m_lakier.js (jasne = goły metal, ciemne = brud, szary = czysty lakier) i mniejsza kopia w dane/tel/. Uruchom po każdej zmianie kształtu broni."""
import base64, io, json, os, subprocess, sys, tempfile
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

KAT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
S = 2  # nadpróbkowanie
rng = np.random.default_rng(714)
# napisy: broń -> [(tekst, przód f, góra y, wysokość w metrach)]
NAPISY = {
    'karabin': [('BIELIK', -0.0010, 0.0225, 0.0105), ('Nr 0317  5,56', 0.0905, 0.0225, 0.0056), ('S K W', -0.0300, 0.0410, 0.0070), ('◄ 25 m ►', 0.3080, 0.0032, 0.0045)],
    'pm': [('OSA', -0.0050, 0.0250, 0.0088), ('Nr 1148  9 mm', 0.0900, 0.0225, 0.0058)],
    'strzelba': [('ŻUBR', -0.0600, 0.0325, 0.0095), ('kal. 12', -0.0620, 0.0110, 0.0060)],
    'kos': [('KOS', -0.0320, 0.0420, 0.0110), ('Nr 2206  5,56', -0.0180, 0.0190, 0.0062)],
    'snajperka': [('PUSZCZYK', 0.0400, 0.0125, 0.0090), ('Nr 0009  7,62', -0.0280, 0.0115, 0.0062)],
    'tur': [('TUR', -0.0300, 0.0300, 0.0130), ('Nr 0441  7,62', -0.0270, 0.0105, 0.0064)],
    'pistolet': [('WRONA', 0.1080, 0.0710, 0.0075), ('Nr 5530', 0.0900, 0.0585, 0.0050)],
    'kolimator': [('OKO-2', 0.0010, 0.0980, 0.0055)],
}


def raster(T, w, h):
    """T: trójkąty (n,3,3) = kolumna, wiersz, wysokość ku patrzącemu; zwraca najwyższą powierzchnię."""
    H = np.full((h, w), -1.0, np.float32)
    lo = np.floor(T[:, :, :2].min(1)).astype(int); hi = np.ceil(T[:, :, :2].max(1)).astype(int)
    for i in np.nonzero((hi[:, 0] >= 0) & (hi[:, 1] >= 0) & (lo[:, 0] < w) & (lo[:, 1] < h))[0]:
        (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = T[i]
        d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(d) < 1e-9: continue
        a, b = max(0, lo[i, 0]), min(w - 1, hi[i, 0]); c, e = max(0, lo[i, 1]), min(h - 1, hi[i, 1])
        X, Y = np.meshgrid(np.arange(a, b + 1), np.arange(c, e + 1))
        u = ((X - x0) * (y2 - y0) - (x2 - x0) * (Y - y0)) / d; v = ((x1 - x0) * (Y - y0) - (X - x0) * (y1 - y0)) / d
        m = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6); z = z0 + u * (z1 - z0) + v * (z2 - z0)
        o = H[c:e + 1, a:b + 1]; o[m & (z > o)] = z[m & (z > o)]
    return H


def rozmyj(A, r):
    """rozmycie zbliżone do Gaussa: trzy razy średnia z sąsiadów"""
    n = max(1, round(r)); A = A.astype(np.float32)
    for os_ in (0, 1):
        for _ in range(3):
            q = [(0, 0), (0, 0)]; q[os_] = (n + 1, n); c = np.cumsum(np.pad(A, q, mode='edge'), axis=os_, dtype=np.float64); L = c.shape[os_]
            A = ((np.take(c, range(2 * n + 1, L), os_) - np.take(c, range(0, L - 2 * n - 1), os_)) / (2 * n + 1)).astype(np.float32)
    return A


def szum(h, w, okr):
    q = rng.random((int(h / okr) + 3, int(w / okr) + 3)).astype(np.float32)
    return np.asarray(Image.fromarray(q).resize((int(q.shape[1] * okr), int(q.shape[0] * okr)), Image.BICUBIC))[:h, :w]


def plamy(h, w):
    return 0.42 * szum(h, w, 26) + 0.30 * szum(h, w, 9) + 0.18 * szum(h, w, 3.6) + 0.10 * rng.random((h, w))


gl = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def rysy(h, w, ile, gl_):
    I = Image.new('L', (w, h), 0); d = ImageDraw.Draw(I)
    for _ in range(ile):
        x, y = rng.random() * w, rng.random() * h; dl = 20 + rng.random() ** 1.8 * 420; a = rng.normal(0.10, 0.24) if rng.random() < 0.80 else rng.random() * 3.1; kr = rng.normal(0, 0.10)
        p = [(x + np.cos(a + kr * t) * dl * t, y + np.sin(a + kr * t) * dl * t) for t in np.linspace(0, 1, 9)]; j = int(110 + rng.random() * 145)
        d.line(p, fill=j, width=2 if rng.random() < 0.42 else 1)
    return np.asarray(I, np.float32) / 255 * gl_


def widok(T, w, h, ppm, napisy, m):
    H = raster(T, w, h); jest = H > -0.9; h0 = np.where(jest, H, -0.9)
    # poza bryłą i w głębokich dziurach różnica ucięta do 2 mm, żeby brzeg nie zalał wszystkiego
    def roz(r):
        o = np.zeros_like(H); n = 0
        for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, .7), (.7, -.7), (-.7, -.7)]:
            q = np.roll(h0, (round(dy * r), round(dx * r)), (0, 1)); o += np.clip(h0 - q, -0.002, 0.002); n += 1
        return o / n / 0.002
    waska, szer, dal = roz(2 * S / 2), roz(5 * S / 2), roz(12 * S / 2)
    pl, pl2 = plamy(h, w), plamy(h, w)
    kraw = rozmyj(np.clip(waska, 0, 1), 0.8); okol = rozmyj(np.clip(szer, 0, 1), 1.6 * S)
    przet = gl(0.10, 0.34, kraw * (0.35 + 1.5 * gl(0.36, 0.62, pl)))              # przetarte krawędzie, miejscami do metalu
    odpr = gl(0.05, 0.12, okol * gl(0.60, 0.76, pl2) * gl(0.50, 0.68, pl)) * 0.6  # odpryski tuż przy krawędziach
    ods = gl(0.80, 0.84, 0.6 * pl + 0.4 * pl2 + 0.06 * rng.random((h, w))) * 0.8   # pojedyncze odpryski na płaskim
    rs = np.maximum(rysy(h, w, int(w * h / 1700), 1.0), rozmyj(rysy(h, w, int(w * h / 5200), 1.0), 0.8) * 0.9)
    jasne = np.clip(np.maximum.reduce([przet, odpr, ods, rs * 0.9]), 0, 1)
    brud = np.clip(np.clip(-waska, 0, 1) * 1.1 + np.clip(-szer, 0, 1) * 0.9 + np.clip(-dal, 0, 1) * 0.65, 0, 1) * (0.6 + 0.6 * pl)
    brud = np.clip(rozmyj(brud, 1.0) + 0.42 * gl(0.46, 0.74, rozmyj(0.6 * pl2 + 0.4 * pl, 2)) , 0, 1)
    if napisy:
        I = Image.new('L', (w, h), 0); d = ImageDraw.Draw(I)
        for t, f, y, wy in napisy:
            cz = ImageFont.truetype('bahnschrift.ttf', round(wy * ppm * 1.32));
            try: cz.set_variation_by_name('Bold SemiCondensed')
            except Exception: pass
            d.text(((m['f'] - f) * ppm, (m['y'] - y) * ppm), t, font=cz, fill=255)
        N = np.asarray(I, np.float32) / 255; N *= 0.72 + 0.28 * gl(0.30, 0.48, pl)
        cien = np.roll(N, (S, S), (0, 1)); brud = np.maximum(brud, N * 0.92); jasne *= 1 - 0.75 * np.clip(rozmyj(N, 2) * 2.5, 0, 1); jasne = np.maximum(jasne * (1 - N), np.clip(cien - N, 0, 1) * 0.75)
    Y = 0.5 + 0.5 * jasne * (1 - 0.35 * brud) - 0.5 * brud * (1 - 0.8 * jasne)
    Y[~jest] = 0.5
    # brzeg wypełniony sąsiednią barwą, żeby mniejsze wersje obrazu nie wciągały tła
    for _ in range(4):
        z = ~jest; a = sum(np.where(np.roll(jest, q, (0, 1)), np.roll(Y, q, (0, 1)), 0) for q in [(1, 0), (-1, 0), (0, 1), (0, -1)]); c = sum(np.roll(jest, q, (0, 1)).astype(np.float32) for q in [(1, 0), (-1, 0), (0, 1), (0, -1)])
        Y = np.where(z & (c > 0), a / np.maximum(c, 1), Y); jest = jest | (z & (c > 0))
    return Y.reshape(h // S, S, w // S, S).mean((1, 3)), H


def pola(a):
    """jedna broń: gotowy widok z boku i z góry"""
    global rng
    n, m, t, M = a; rng = np.random.default_rng(714 + m['i'])
    T = np.array(t, np.float32).reshape(-1, 3, 3); p = M['ppm'] * S; W, B, G = M['PW'] - 8, M['BOK'], M['GH']
    if n == 'kolimator': W = 220
    fx = (m['f'] + T[:, :, 2]) * p - 0.5
    bok, _ = widok(np.stack([fx, (m['y'] - T[:, :, 1]) * p - 0.5, -T[:, :, 0]], 2), W * S, B * S, p, NAPISY.get(n), m)
    gora, _ = widok(np.stack([fx, (T[:, :, 0] + 0.025) * p - 0.5, T[:, :, 1]], 2), W * S, G * S, p, None, m)
    return m, bok, gora


def zapisz(I, plik, q, odcisk):
    b = io.BytesIO(); I.convert('RGB').save(b, 'WEBP', quality=q, method=6)
    t = 'GRA_DANE("m_lakier",{"img":"data:image/webp;base64,%s","odcisk":%s});' % (base64.b64encode(b.getvalue()).decode(), json.dumps(odcisk, separators=(',', ':'))); open(os.path.join(KAT, 'dane', plik), 'w', encoding='utf8', newline='').write(t); print(plik, len(t) >> 10, 'KB')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as kt:
        pl = os.path.join(kt, 'b.json'); subprocess.run(['node', os.path.join(KAT, 'narzedzia', 'bron-siatki.js'), pl], check=True); D = json.load(open(pl))
    M = D['mapa']; A = np.full((M['h'], M['w']), 0.5, np.float32)
    with Pool(3) as P:
        for m, bok, gora in P.imap_unordered(pola, [(n, m, D['bron'][n], M) for n, m in M['pola'].items()]):
            x, y = (m['i'] % 2) * M['PW'] + 2, (m['i'] >> 1) * M['PH'] + 1
            A[y:y + bok.shape[0], x:x + bok.shape[1]] = bok; A[y + M['GORA']:y + M['GORA'] + gora.shape[0], x:x + gora.shape[1]] = gora
    A[-40:, -40:] = 0.5
    I = Image.fromarray((np.clip(A, 0, 1) * 255 + 0.5).astype(np.uint8))
    if len(sys.argv) > 1: I.save(sys.argv[1])
    zapisz(I, 'm_lakier.js', 82, D['odcisk'])
    zapisz(I.resize((1536, 768), Image.LANCZOS), os.path.join('tel', 'm_lakier.js'), 80, D['odcisk'])
