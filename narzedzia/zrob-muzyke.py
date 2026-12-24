# Muzyka do menu, w całości policzona wzorami (własna kompozycja, bez cudzych nagrań i sampli). Użycie: python zrob-muzyke.py ../muzyka/menu.mp3
# 32 takty, 100 uderzeń na minutę, d-moll. Bufor jest kołowy: wybrzmienia z końca wchodzą na początek, więc zapętlenie nie ma szwu.
# Plik ma po bokach pół sekundy zapasu; gra odtwarza w kółko kawałek od 0,5 s do 0,5 s + długość (js/muzyka.js).
import sys
import numpy as np, lameenc
from scipy import signal
SR = 32000; BPM = 100; TAKT = 4 * 60 / BPM; N_T = 32; L = int(round(TAKT * N_T * SR)); los = np.random.default_rng(7)
mix = np.zeros((2, L)); poglos = np.zeros((2, L))
f = lambda n: 440 * 2 ** ((n - 69) / 12)
def daj(t, x, g=1.0, pan=0.0, p=0.0):  # t w taktach
    i = (int(t * TAKT * SR) + np.arange(len(x))) % L; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    for k, w in ((0, l), (1, r)): np.add.at(mix[k], i, x * g * w); np.add.at(poglos[k], i, x * g * w * p)
def czas(s): return np.arange(int(s * SR)) / SR
def pila(fr, t, ile=5, roz=0.006): return sum(signal.sawtooth(2 * np.pi * fr * (1 + roz * (k - ile // 2) / (ile // 2 or 1)) * t + los.uniform(0, 6)) for k in range(ile)) / ile
def filtr(x, a, typ='lp', r=2): return signal.sosfilt(signal.butter(r, a, typ, fs=SR, output='sos'), x)
def zmienny(x, od, do):  # filtr otwierany w czasie: przejście między dwiema wersjami
    a = np.linspace(0, 1, len(x)) ** 1.5; return filtr(x, od) * (1 - a) + filtr(x, do) * a
def beben(s=1.0, wys=52):  # duży bęben: opadający ton, uderzenie i skóra
    t = czas(1.5); fr = wys + 46 * np.exp(-t / 0.035); x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / 0.38); x += filtr(los.normal(size=len(t)), 900) * np.exp(-t / 0.03) * 0.9 + filtr(los.normal(size=len(t)), [120, 420], 'bp') * np.exp(-t / 0.16) * 0.5; return np.tanh(x * 1.5) * s
def werbel(s=1.0):
    t = czas(0.28); return (filtr(los.normal(size=len(t)), [900, 6500], 'bp') * np.exp(-t / 0.055) + np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.045) * 0.7) * s
def tyk(s=1.0): t = czas(0.07); return filtr(los.normal(size=len(t)), 6000, 'hp') * np.exp(-t / 0.014) * s
def smyk(n, d, g=1.0, jas=1500):  # krótki smyczek do ostinata
    t = czas(d + 0.12); o = np.minimum(1, t / 0.012) * np.exp(-t / (d * 0.62)); return filtr(pila(f(n), t, 3, 0.004), jas) * o * g
def tlo(n, d, a=0.8, jas=(500, 1400), ile=7):  # długi dźwięk smyczków
    t = czas(d + a); o = np.minimum(1, t / a) * np.minimum(1, (t[-1] - t) / a); return zmienny(pila(f(n), t, ile, 0.007) * (1 + 0.05 * np.sin(2 * np.pi * 5.1 * t)), *jas) * o
def rog(n, d, g=1.0):  # waltornia: ciemna, narasta i lekko się otwiera
    t = czas(d + 0.5); o = np.minimum(1, t / 0.16) * np.minimum(1, (t[-1] - t) / 0.5); x = pila(f(n), t, 3, 0.003); return (filtr(x, 420) * 0.7 + filtr(x, 1100) * o * 0.6) * o * g
# akordy po dwa takty: Dm  B  Gm  A(sus)  |  Dm  F  C  A
AK = [(38, [50, 57, 62, 65]), (34, [50, 58, 62, 65]), (31, [50, 55, 58, 62]), (33, [52, 57, 61, 64])]; AK2 = [(38, [50, 57, 62, 65]), (41, [53, 57, 60, 65]), (36, [52, 55, 60, 64]), (33, [52, 57, 61, 64])]
OST = [0, 0, 12, 0, 7, 0, 12, 0, 0, 0, 13, 12, 7, 0, 5, 7]
for t in range(N_T):
    cz = t // 8; A = (AK if cz != 2 else AK2)[(t % 8) // 2]; bas, akord = A
    if t % 2 == 0:
        d = 2 * TAKT; x = czas(d + 0.6); o = np.minimum(1, x / 0.3) * np.minimum(1, (x[-1] - x) / 0.6); daj(t, (np.sin(2 * np.pi * f(bas) * x) * 0.8 + filtr(pila(f(bas), x, 3), 190) * 0.9) * o, 0.24)
        for i, n in enumerate(akord): daj(t, tlo(n, d, 0.9, (380, 900) if cz == 0 else (500, 1700)), (0.05, 0.07, 0.085, 0.065)[cz], (-0.6, 0.45, -0.25, 0.65)[i], 0.5)
    if cz > 0 or t >= 4:  # ostinato szesnastkowe
        for i, k in enumerate(OST):
            ak = 1.25 if i % 4 == 0 else 0.8; k = k if not (k == 13 and t % 4 != 3) else 12; g = (0.10, 0.15, 0.17, 0.12)[cz] * ak; daj(t + i / 16 + los.uniform(0, 0.0012), smyk(bas + 12 + k, 0.13, 1, (900, 1500, 2000, 1200)[cz] * ak), g, -0.35, 0.18)
            if cz in (1, 2) and i % 2 == 0: daj(t + i / 16, smyk(akord[(i // 2) % 4] + 12, 0.15, 1, 1700), 0.055, 0.5, 0.35)
    # bębny
    W = {0: [(0, 1.0)] if t % 2 == 0 else [(0.75, 0.45), (0.875, 0.6)], 1: [(0, 1), (0.375, 0.55), (0.75, 0.7)], 2: [(0, 1), (0.1875, 0.4), (0.375, 0.7), (0.5, 0.85), (0.75, 0.7), (0.875, 0.55)], 3: [(0, 0.9), (0.625, 0.45)]}[cz]
    for q, s in W: daj(t + q, beben(s, 52 if q in (0, 0.5) else 66), 0.40, los.uniform(-0.25, 0.25), 0.4)
    if cz in (1, 2):
        for i in range(16):
            s = {4: 0.9, 12: 1.0, 7: 0.35, 10: 0.3, 15: 0.4}.get(i, 0.12); daj(t + i / 16 + los.uniform(0, 0.0015), werbel(s), 0.085 if cz == 1 else 0.12, 0.18, 0.3)
    if cz in (1, 2, 3):
        for i in range(8): daj(t + i / 8 + los.uniform(0, 0.001), tyk(0.9 if i % 2 else 0.45), 0.035, 0.6, 0.1)
    if t % 8 == 7:  # narastający werbel przed zmianą
        for i in range(32): daj(t + i / 32, werbel(0.15 + 0.85 * (i / 31) ** 2), 0.10 if cz != 3 else 0.05, 0.1, 0.4)
# temat waltorni: krótki, powraca
M = [(0, 62, 1.5), (1.5, 65, 0.5), (2, 69, 1.5), (3.5, 67, 0.5), (4, 65, 1), (5, 62, 1), (6, 64, 1.4), (7.4, 61, 0.6)]; M2 = [(0, 69, 1.5), (1.5, 70, 0.5), (2, 72, 1.5), (3.5, 69, 0.5), (4, 67, 1), (5, 64, 1), (6, 69, 2)]
for od, T, g, okt in ((8, M, 0.17, 0), (16, M2, 0.18, 0), (16, M, 0.11, -12)):
    for q, n, d in T: daj(od + q, rog(n + okt, d * TAKT * 0.95), g, 0.12 if okt == 0 else -0.3, 0.7)
for q, n in ((4, 74), (12, 77), (24, 74), (28, 73)): x = tlo(n, 3 * TAKT, 2.2, (900, 2600), 5); daj(q, x, 0.035, -0.7, 0.9)  # wysoki, niespokojny dźwięk w tle
for q in (0, 16): x = czas(4.5); daj(q, filtr(los.normal(size=len(x)), [300, 5000], 'bp') * np.exp(-x / 1.1), 0.05, 0, 0.8)  # blacha
for q in (15, 23): x = czas(TAKT); daj(q, filtr(los.normal(size=len(x)), [500, 6000], 'bp') * (x / x[-1]) ** 3, 0.07, 0, 0.5)  # wciągnięcie przed uderzeniem
# pogłos dużej hali, też kołowy
n = int(2.8 * SR); x = np.arange(n) / SR; H = [filtr(los.normal(size=n), 3800) * np.exp(-x / 0.62) * np.minimum(1, x / 0.012) for _ in range(2)]
for k in range(2): h = np.zeros(L); h[:n] = H[k] / np.sqrt(np.sum(H[k] ** 2)); mix[k] += 0.55 * np.fft.irfft(np.fft.rfft(poglos[k]) * np.fft.rfft(h), L)
tr = np.concatenate([mix[:, -SR * 2:], mix, mix[:, :SR * 2]], axis=1); tr = signal.sosfiltfilt(signal.butter(2, 32, 'hp', fs=SR, output='sos'), tr, axis=1)
# brzmienie: małe głośniki (laptop, telefon) nie grają basu, więc dół jest ciszej, dostaje słyszalne krotności, a środek idzie do przodu
f0 = lambda a, typ: signal.butter(1, a, typ, fs=SR, output='sos')
dol = signal.sosfiltfilt(f0(170, 'lp'), tr, axis=1); reszta = tr - dol; d0 = dol / np.sqrt(np.mean(dol ** 2))
krot = signal.sosfiltfilt(signal.butter(2, [220, 1400], 'bp', fs=SR, output='sos'), np.tanh(d0 * 1.6 + 0.35), axis=1); krot *= np.sqrt(np.mean(reszta ** 2)) / np.sqrt(np.mean(krot ** 2))
srodek = signal.sosfiltfilt(signal.butter(1, [450, 3200], 'bp', fs=SR, output='sos'), reszta, axis=1); gora = signal.sosfiltfilt(f0(3500, 'hp'), reszta, axis=1)
tr = 0.42 * dol + reszta + 0.55 * krot + 1.9 * srodek + 0.5 * gora
# wyrównanie głośności i miękkie ścięcie szczytów (przy 4-krotnym próbkowaniu, żeby nie było słychać przesteru)
def lagodnie(x, moc):
    e = np.sqrt(signal.sosfiltfilt(signal.butter(1, 3, 'lp', fs=SR, output='sos'), (x ** 2).mean(0)).clip(1e-9)); return x / (1 + (e / e.mean()) ** 1.0) ** moc
tr = lagodnie(tr, 0.7); tr /= np.sqrt(np.mean(tr ** 2)); SUFIT, CEL = 0.84, 0.205
def szczyty(x):  # ogranicznik z wyprzedzeniem: przycisza na chwilę cały dźwięk zamiast obcinać falę
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    p = np.abs(signal.resample_poly(x, 4, 1, axis=1)).max(0); p = p[: x.shape[1] * 4].reshape(-1, 4).max(1); g = np.minimum(1, SUFIT / np.maximum(p, 1e-6)); n = int(0.006 * SR); g = minimum_filter1d(g, 2 * n + 1); return x * uniform_filter1d(uniform_filter1d(g, n), n)
wz = CEL
for _ in range(6): w = szczyty(tr * wz); wz *= CEL / np.sqrt(np.mean(w ** 2))
tr = szczyty(tr * wz); w = tr[:, SR * 2 - SR // 2: SR * 2 + L + SR // 2]
k = lameenc.Encoder(); k.set_bit_rate(64); k.set_in_sample_rate(SR); k.set_channels(2); k.set_quality(2); d = bytes(k.encode((w.T * 32767).astype('<i2').tobytes()) + k.flush()); open(sys.argv[1], 'wb').write(d)
print('długość pętli', L / SR, 's; szczyt', round(float(np.abs(w).max()), 3), 'rms', round(float(np.sqrt(np.mean(w ** 2))), 3), 'bajtów', len(d))
