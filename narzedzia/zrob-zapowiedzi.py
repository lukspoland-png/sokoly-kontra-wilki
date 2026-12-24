# Robi zapowiedzi z megafonu na stacji i lotnisku (zapowiedzi/<mapa>/<nr>.mp3) tym samym syntezatorem co okrzyki. Uruchamiane tylko przy tworzeniu gry.
# Użycie: python zrob-zapowiedzi.py <folder z modelami .onnx> <folder zapowiedzi> <folder modeli whisper>
# Nazwy miejscowości, linii i przewoźnika są wymyślone. Głosy darkman i mc_speech: CC0.
import sys, os, difflib, importlib.util
from multiprocessing import get_context
import numpy as np
from scipy import signal
_s = importlib.util.spec_from_file_location('zrob_glosy', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zrob-glosy.py')); Z = importlib.util.module_from_spec(_s); sys.modules['zrob_glosy'] = Z; _s.loader.exec_module(Z)

TEKSTY = {
    'stacja': ('mc_speech', ['Uwaga! Pociąg do stacji Modrzewie odjedzie z toru pierwszego, przy peronie pierwszym. Prosimy zachować ostrożność.', 'Pociąg do stacji Stare Młyny jest opóźniony o piętnaście minut. Za opóźnienie przepraszamy.', 'Pociąg do stacji Kamienny Most został dzisiaj odwołany.', 'Prosimy nie zostawiać bagażu bez opieki.']),
    'lotnisko': ('darkman', ['Zapraszamy pasażerów lecących do Bursztynowa. Prosimy przejść do wyjścia numer jeden.', 'Samolot do Dębowej Góry odleci z opóźnieniem. Przepraszamy za utrudnienia.', 'Ostatnie wezwanie dla pasażerów lecących nad Słoneczną Zatokę. Wyjście numer cztery.', 'Prosimy nie zostawiać bagażu bez opieki.']),
}

def main():
    from piper import PiperVoice, SynthesisConfig
    mod, wy, wh = sys.argv[1:4]; K = get_context('spawn'); rura, druga = K.Pipe(); P = K.Process(target=Z.sluchacz, args=(druga, wh), daemon=True); P.start(); suma = 0
    for mapa, (m, teksty) in TEKSTY.items():
        V = PiperVoice.load(f'{mod}/{m}.onnx'); os.makedirs(f'{wy}/{mapa}', exist_ok=True)
        for i, t in enumerate(teksty):
            naj = None
            for p in range(5):
                a = Z.obrob(np.concatenate([q.audio_float_array for q in V.synthesize(t, SynthesisConfig(length_scale=1.08 + 0.05 * p, noise_scale=0.6 + 0.04 * (p % 3), noise_w_scale=0.75))]), Z.SR, 0, False)
                rura.send(np.concatenate([np.zeros(4000), signal.resample_poly(a, 320, 441), np.zeros(8000)]).astype('f4')); u, pewn = rura.recv(); z = difflib.SequenceMatcher(None, Z.czysc(u), Z.czysc(t)).ratio(); w = z + 0.2 * pewn
                if naj is None or w > naj[0]: naj = (w, z, u.strip(), a)
                if z > 0.985: break
            d = Z.mp3(naj[3]); suma += len(d); open(f'{wy}/{mapa}/{i + 1}.mp3', 'wb').write(d); print(mapa, i + 1, '->', naj[2], f'{naj[1]:.2f}', f'{len(naj[3]) / Z.SR:.1f}s', flush=True)
    rura.send(None); P.join(); print('razem', suma)
if __name__ == '__main__': main()
