# Robi okrzyki żołnierzy (glosy/*/*.mp3) syntezatorem Piper. Uruchamiane tylko przy tworzeniu gry, nigdy u gracza.
# Użycie: python zrob-glosy.py <folder z modelami .onnx> <folder glosy> <folder modeli whisper> [glos1,glos2] [granat,wrog]
# Dwa polskie głosy na licencji CC0 (darkman, mc_speech) dają cztery postacie: inna wielkość krtani i gardła (przesunięcie wysokości razem z barwą) i inne tempo.
# Z kilku prób każdego okrzyku zostaje ta, którą rozpoznawanie mowy rozumie najlepiej.
import sys, os, re, difflib
from multiprocessing import get_context
import numpy as np, lameenc
from scipy import signal

# klucz: (teksty, tempo). Teksty odpowiedzi na rozkazy muszą być te same co MOWI w js/okrzyki.js
OKRZYKI = {
    'granat': ['Granat!', 'Rzucam granat!'], 'uwaga': ['Uwaga, granat!', 'Granat! Kryj się!'], 'oslona': ['Osłaniaj mnie!', 'Osłaniajcie mnie!'],
    'laduje': ['Przeładowuję!', 'Zmieniam magazynek!'], 'wrog': ['Wróg!', 'Widzę wroga!', 'Jest tutaj!'], 'dostalem': ['Dostałem!', 'Trafili mnie!'],
    'mamgo': ['Mam go!', 'Jeden mniej!'], 'padl': ['Straciliśmy człowieka!'], 'podkladam': ['Podkładam bombę!'], 'rozbrajam': ['Rozbrajam bombę!'],
    'podlozona': ['Bomba podłożona!'], 'rozbrojona': ['Bomba rozbrojona!'], 'mambombe': ['Mam bombę!'], 'flaga': ['Mam flagę!', 'Mam ich flagę!'],
    'naszaflaga': ['Zabrali naszą flagę!'], 'wrocila': ['Flaga wróciła!'], 'start': ['Ruszamy!', 'Naprzód!'], 'wygrana': ['Dobra robota!'],
    'zaMna': ['Idę za tobą', 'Jestem tuż za tobą', 'Dobra, prowadź'], 'pilnuj': ['Pilnuję tego miejsca', 'Zajmuję pozycję', 'Stąd nikt nie przejdzie'],
    'odwolaj': ['Działam dalej po swojemu', 'Przyjęte, ruszam'], 'droga': ['Nie dojdę tam'], 'czas': ['Kończy się czas, idę podłożyć!'], 'bomba': ['Bomba podłożona, lecimy rozbroić!'],
}
# pojedyncze krótkie słowa ten głos wymawia niewyraźnie, więc mówi to samo dłuższym zdaniem
ZAMIANY = {'mc_speech': {'start': ['No to ruszamy!', 'Idziemy naprzód!']}, 'darkman': {'start': ['No to ruszamy!', 'Idziemy naprzód!'], 'granat': ['Leci granat!', 'Uwaga, rzucam granat!'], 'uwaga': ['Uwaga, granat!', 'Uciekaj, granat!'], 'wrog': ['Mamy tu wroga!', 'Widzę wroga!', 'Jest tutaj!']}}
SPOKOJNE = {'zaMna', 'pilnuj', 'odwolaj', 'droga', 'wygrana'}
# folder: (model, przesunięcie w półtonach, tempo)
GLOSY = {'glos1': ('darkman', -2.0, 1.0), 'glos2': ('mc_speech', 0.8, 1.0), 'glos3': ('darkman', 1.5, 0.94), 'glos4': ('mc_speech', -2.6, 0.96)}
SR = 22050
czysc = lambda t: re.sub(r'[^a-ząćęłńóśźż ]', '', t.lower()).strip()

def obrob(a, sr, pol, krzyk):
    r = 2 ** (pol / 12)
    a = signal.resample(a, int(len(a) / r))
    b = signal.butter(2, 110, 'hp', fs=SR, output='sos'); a = signal.sosfilt(b, a)
    if krzyk:  # krzyk: więcej środka, mniej dołu, nasycenie
        a = a + 0.7 * signal.sosfilt(signal.butter(1, [1200, 3800], 'bp', fs=SR, output='sos'), a) - 0.35 * signal.sosfilt(signal.butter(1, 260, 'lp', fs=SR, output='sos'), a)
    e = np.sqrt(signal.sosfilt(signal.butter(1, 12, 'lp', fs=SR, output='sos'), a * a).clip(1e-9)); m = e.max(); a = a * (np.maximum(e, 0.06 * m) / m) ** -0.45  # wyrównanie głośności w czasie
    a /= np.abs(a).max(); a = np.tanh(a * (2.2 if krzyk else 1.5))
    e = np.sqrt(np.convolve(a * a, np.ones(220) / 220, 'same')); ok = np.where(e > 0.05 * e.max())[0]; a = a[max(0, ok[0] - 120):ok[-1] + 900]
    n = min(110, len(a)); a[:n] *= np.linspace(0, 1, n); n = 800; a[-n:] *= np.linspace(1, 0, n) ** 2
    a = a * 0.17 / np.sqrt(np.mean(a * a)); s = np.abs(a).max()
    return a * min(1, 0.84 / s)

def mp3(a):
    k = lameenc.Encoder(); k.set_bit_rate(32); k.set_in_sample_rate(SR); k.set_channels(1); k.set_quality(2)
    return bytes(k.encode((a * 32767).astype('<i2').tobytes()) + k.flush())

def sluchacz(rura, wh):  # osobny proces: oba silniki w jednym gryzą się o wątki
    from faster_whisper import WhisperModel
    W = WhisperModel('small', device='cpu',compute_type='int8', download_root=wh, cpu_threads=2)
    while True:
        x = rura.recv()
        if x is None: return
        S = list(W.transcribe(x, language='pl', beam_size=1, temperature=0)[0]); rura.send((' '.join(s.text for s in S), float(np.exp(S[0].avg_logprob)) if S else 0.0))

def main():
    from piper import PiperVoice, SynthesisConfig
    mod, wy, wh = sys.argv[1:4]; V = {}; suma = 0; K = get_context('spawn'); rura, druga = K.Pipe(); P = K.Process(target=sluchacz, args=(druga, wh), daemon=True); P.start()
    tylko = set(sys.argv[5].split(',')) if len(sys.argv) > 5 else None; kto = sys.argv[4].split(',') if len(sys.argv) > 4 else list(GLOSY)
    for g, (m, pol, tempo) in GLOSY.items():
        if g not in kto: continue
        V[m] = V.get(m) or PiperVoice.load(f'{mod}/{m}.onnx'); os.makedirs(f'{wy}/{g}', exist_ok=True)
        for k, teksty in OKRZYKI.items():
            if tylko and k not in tylko: continue
            for i, t in enumerate(ZAMIANY.get(m, {}).get(k, teksty)):
                krzyk = k not in SPOKOJNE; naj = None
                for p in range(6):
                    c = SynthesisConfig(length_scale=tempo * (1 if krzyk else 1.08) * 2 ** (pol / 12) * (1 + 0.05 * p), noise_scale=0.667 + 0.05 * (p % 3), noise_w_scale=0.8)
                    a = obrob(np.concatenate([q.audio_float_array for q in V[m].synthesize(t if k not in SPOKOJNE else t + '.', c)]), SR, pol, krzyk)
                    x = np.concatenate([np.zeros(4000), signal.resample_poly(a, 320, 441), np.zeros(8000)]).astype('f4'); rura.send(x); u, pewn = rura.recv()
                    z = difflib.SequenceMatcher(None, czysc(u), czysc(t)).ratio(); w = z + 0.2 * pewn
                    if naj is None or w > naj[0]: naj = (w, z, u.strip(), a)
                    if z > 0.99: break
                d = mp3(naj[3]); suma += len(d); open(f'{wy}/{g}/{k}-{i + 1}.mp3', 'wb').write(d)
                print(g, k, i + 1, t, '->', naj[2], f'{naj[1]:.2f}', f'{len(naj[3]) / SR:.2f}s', flush=True)
    rura.send(None); P.join(); print('razem', suma)
if __name__ == '__main__': main()
