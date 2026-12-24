// DŹWIĘK: w całości syntezowany (Web Audio). Żadnych plików.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  // Wzory wszystkich odgłosów. Ta funkcja nie zależy od reszty gry, bo jej treść dostaje też osobny wątek (niżej), który liczy próbki, nie zatrzymując obrazu.
  function wytworz() {
  const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, los = Math.random;

  // --- Synteza próbka po próbce. Każdy dźwięk powstaje w kilku wariantach, żeby seria nie brzmiała jak zapętlenie.
  const bufor = (c, sek, kan, f) => { const b = c.createBuffer(kan, Math.ceil(sek * c.sampleRate), c.sampleRate); for (let k = 0; k < kan; k++) f(b.getChannelData(k), c.sampleRate, k); return b; };
  // szum przez filtr dolnoprzepustowy (2 bieguny), którego próg opada z czasem - jak gaz uciekający z lufy
  const szumOpad = (d, sr, o) => {
    let a = 0, b = 0, k = 0, w = 0; const n0 = (o.od * sr) | 0, KR = 32, N = Math.min(d.length, n0 + ((o.ta * 9 * sr) | 0)), at = o.at || 0.0004;
    for (let i = n0; i < N; i++) {
      if ((i - n0) % KR === 0) { const t = (i - n0) / sr, f = o.f1 + (o.f0 - o.f1) * Math.exp(-t / o.tf); k = 1 - Math.exp((-TAU * f) / sr); w = o.g * Math.sqrt(sr / (f * 4)) * Math.exp(-t / o.ta); }
      a += k * (los() * 2 - 1 - a); b += k * (a - b); const r = (i - n0) / (sr * at); d[i] += b * w * (r < 1 ? r : 1);
    }
  };
  // fala uderzeniowa: skok ciśnienia i podciśnienie zaraz po nim
  const fala = (d, sr, od, T, g) => { for (let i = (od * sr) | 0; i < d.length; i++) { const t = i / sr - od; if (t > T * 9) break; d[i] += g * (1 - t / T) * Math.exp(-t / T) * Math.min(1, t / 0.00008); } };
  // niskie uderzenie: sinus zjeżdżający w dół
  const dol = (d, sr, f0, f1, tf, ta, g, od) => { let p = 0; for (let i = ((od || 0) * sr) | 0; i < d.length; i++) { const t = i / sr - (od || 0); p += (TAU * (f1 + (f0 - f1) * Math.exp(-t / tf))) / sr; d[i] += g * Math.sin(p) * Math.min(1, t / 0.002) * Math.exp(-t / ta); } };
  // metaliczny klik: krótki stuk + kilka szybko gasnących rezonansów
  const metal = (d, sr, od, fs, ta, g) => { const n = (od * sr) | 0, m = fs.map((f) => [f * R(0.97, 1.03), R(0.5, 1), los() * TAU]); for (let i = n; i < d.length; i++) { const t = (i - n) / sr; if (t > ta * 8) break; let v = (los() * 2 - 1) * Math.exp(-t / 0.0014) * 1.2; for (const q of m) v += q[1] * Math.sin(TAU * q[0] * t + q[2]) * Math.exp(-t / ta); d[i] += (v * g) / fs.length; } };
  const metalik = (d, sr, od, f, ta, g) => { const n = (od * sr) | 0; let a = 0; const k = 1 - Math.exp((-TAU * f) / sr); for (let i = 0; i < ta * 7 * sr && n + i < d.length; i++) { a += k * (los() * 2 - 1 - a); d[n + i] += a * g * 2.4 * Math.exp(-i / sr / ta); } };
  // szorowanie metalu (magazynek, zamek)
  const suw = (d, sr, od, dl, f, g) => { let a = 0, b = 0; const n = (od * sr) | 0, N = (dl * sr) | 0, k = Math.min(1.4, (TAU * f) / sr); for (let i = 0; i < N && n + i < d.length; i++) { const x = los() * 2 - 1; a += k * (x - a - b * 0.7); b += k * a; d[n + i] += a * g * Math.sin((Math.PI * i) / N) * (0.6 + 0.4 * Math.sin(i * 0.02)); } };
  // przesterowanie i wyrównanie szczytu
  const nasyc = (d, moc, szczyt) => { let m = 1e-6; for (let i = 0; i < d.length; i++) { d[i] = Math.tanh(d[i] * moc); m = Math.max(m, Math.abs(d[i])); } const n = Math.min(d.length, 400); for (let i = 0; i < d.length; i++) d[i] *= (szczyt / m) * Math.min(1, (d.length - i) / n); };

  // bas słyszalny też na głośnikach laptopa: do niskiego uderzenia dochodzą jego ciche krotności (ucho samo dopowiada sobie dół)
  const bas = (d, sr, f0, f1, tf, ta, g, od) => { let p = 0; for (let i = ((od || 0) * sr) | 0; i < d.length; i++) { const t = i / sr - (od || 0); if (t > ta * 8) break; p += (TAU * (f1 + (f0 - f1) * Math.exp(-t / tf))) / sr; const e = Math.min(1, t / 0.0015) * Math.exp(-t / ta), h = Math.exp(-t / (ta * 0.55)); d[i] += g * e * (Math.sin(p) + 0.42 * h * Math.sin(2 * p + 0.4) + 0.26 * h * Math.sin(3 * p + 0.9)); } };
  // wymiana magazynka rozciągnięta do T sekund; w = wysokość brzmienia
  const pMag = (T, w) => { const q = T / 2.3, h = w || 1, F = (...f) => f.map((x) => x * h); return [2, T, (d, sr) => { metal(d, sr, 0.16 * q, F(1900, 3100, 4300), 0.012, 0.7); suw(d, sr, 0.19 * q, 0.17, 2600 * h, 0.22); metal(d, sr, 0.36 * q, F(700, 1250), 0.02, 0.4); suw(d, sr, 0.98 * q, 0.15, 2100 * h, 0.24); dol(d, sr, 190 * h, 90, 0.01, 0.022, 0.6, 1.14 * q); metal(d, sr, 1.14 * q, F(950, 1700, 2900), 0.017, 0.95); metal(d, sr, 1.3 * q, F(1300, 2300), 0.011, 0.4); suw(d, sr, 1.66 * q, 0.12, 3400 * h, 0.32); metal(d, sr, 1.77 * q, F(1600, 2800, 4400), 0.012, 0.7); suw(d, sr, 1.88 * q, 0.06, 4000 * h, 0.32); dol(d, sr, 230 * h, 110, 0.008, 0.018, 0.5, 1.94 * q); metal(d, sr, 1.94 * q, F(1400, 2500, 3900, 5600), 0.018, 1.2); nasyc(d, 1.1, 0.8); }]; };
  const WZOR = {
    karabin: [5, 0.75, (d, sr) => { fala(d, sr, 0, R(0.0026, 0.0032), 1.5); szumOpad(d, sr, { od: 0, f0: 14000, f1: 4200, tf: 0.008, ta: 0.012, g: 5.6 }); szumOpad(d, sr, { od: 0.001, f0: R(4300, 5300), f1: 520, tf: 0.034, ta: R(0.05, 0.06), g: 4.3 }); szumOpad(d, sr, { od: 0.010, f0: 800, f1: 130, tf: 0.12, ta: 0.17, g: 1.05, at: 0.01 }); bas(d, sr, R(235, 265), 92, 0.02, 0.075, 1.3); dol(d, sr, R(96, 108), 44, 0.035, 0.11, 0.72); metal(d, sr, R(0.05, 0.058), [2000, 3150, 4500], 0.009, 0.42); nasyc(d, 1.35, 0.95); }],
    pistolet: [5, 0.42, (d, sr) => { fala(d, sr, 0, R(0.0011, 0.0014), 1.25); szumOpad(d, sr, { od: 0, f0: 16000, f1: 7000, tf: 0.006, ta: 0.009, g: 6.2 }); szumOpad(d, sr, { od: 0.0005, f0: R(6300, 7400), f1: 1000, tf: 0.018, ta: R(0.027, 0.033), g: 4.1 }); szumOpad(d, sr, { od: 0.006, f0: 1000, f1: 190, tf: 0.06, ta: 0.085, g: 0.75, at: 0.005 }); bas(d, sr, R(265, 300), 112, 0.014, 0.05, 1.1); dol(d, sr, 128, 58, 0.024, 0.065, 0.5); metal(d, sr, R(0.04, 0.047), [2650, 4000, 5900], 0.007, 0.45); nasyc(d, 1.35, 0.95); }],
    // strzelba: szeroki, ciężki huk z długim dołem
    strzelba: [4, 1.0, (d, sr) => { fala(d, sr, 0, R(0.0038, 0.0046), 1.8); szumOpad(d, sr, { od: 0, f0: 12000, f1: 3200, tf: 0.010, ta: 0.018, g: 5.2 }); szumOpad(d, sr, { od: 0.001, f0: R(3300, 3900), f1: 330, tf: 0.05, ta: R(0.085, 0.1), g: 4.2 }); szumOpad(d, sr, { od: 0.012, f0: 620, f1: 95, tf: 0.16, ta: 0.25, g: 1.3, at: 0.012 }); bas(d, sr, R(190, 210), 74, 0.026, 0.11, 1.55); dol(d, sr, 84, 36, 0.05, 0.18, 0.95); nasyc(d, 1.4, 0.97); }],
    // pistolet maszynowy: krótki, suchy, z wyraźnym stukiem zamka
    pm: [6, 0.36, (d, sr) => { fala(d, sr, 0, R(0.0013, 0.0016), 1.2); szumOpad(d, sr, { od: 0, f0: 13000, f1: 5200, tf: 0.006, ta: 0.009, g: 5.2 }); szumOpad(d, sr, { od: 0.0005, f0: R(4600, 5400), f1: 760, tf: 0.02, ta: R(0.028, 0.034), g: 3.5 }); bas(d, sr, R(240, 265), 104, 0.014, 0.05, 1.15); dol(d, sr, 112, 54, 0.022, 0.06, 0.45); metal(d, sr, R(0.030, 0.036), [1700, 2900, 4300], 0.008, 0.6); nasyc(d, 1.35, 0.93); }],
    // karabinek: lżejszy od Bielika, ale z drewnianym, pełnym dołem
    kos: [5, 0.6, (d, sr) => { fala(d, sr, 0, R(0.0018, 0.0022), 1.4); szumOpad(d, sr, { od: 0, f0: 13500, f1: 5000, tf: 0.007, ta: 0.011, g: 5.4 }); szumOpad(d, sr, { od: 0.0008, f0: R(4600, 5400), f1: 640, tf: 0.028, ta: R(0.042, 0.05), g: 4.1 }); szumOpad(d, sr, { od: 0.008, f0: 760, f1: 140, tf: 0.1, ta: 0.13, g: 1.0, at: 0.008 }); bas(d, sr, R(225, 250), 88, 0.018, 0.07, 1.3); dol(d, sr, R(98, 108), 46, 0.03, 0.09, 0.65); metal(d, sr, R(0.058, 0.066), [1500, 2500, 3800], 0.010, 0.5); nasyc(d, 1.35, 0.95); }],
    // snajperka: ostre pęknięcie powietrza i potężny, długi dół
    snajperka: [3, 1.9, (d, sr) => { fala(d, sr, 0, R(0.0042, 0.005), 2.1); szumOpad(d, sr, { od: 0, f0: 15000, f1: 4200, tf: 0.010, ta: 0.018, g: 6 }); szumOpad(d, sr, { od: 0.001, f0: R(3600, 4300), f1: 300, tf: 0.055, ta: R(0.095, 0.11), g: 4.6 }); szumOpad(d, sr, { od: 0.014, f0: 560, f1: 70, tf: 0.24, ta: 0.4, g: 1.55, at: 0.014 }); bas(d, sr, R(172, 190), 60, 0.032, 0.15, 1.75); dol(d, sr, 74, 30, 0.07, 0.3, 1.2); nasyc(d, 1.45, 0.98); }],
    // karabin maszynowy: ciężkie, krótkie uderzenia i brzęk taśmy
    tur: [6, 0.62, (d, sr) => { fala(d, sr, 0, R(0.003, 0.0036), 1.6); szumOpad(d, sr, { od: 0, f0: 12000, f1: 3600, tf: 0.008, ta: 0.012, g: 5.2 }); szumOpad(d, sr, { od: 0.001, f0: R(3500, 4300), f1: 420, tf: 0.034, ta: R(0.052, 0.062), g: 4.2 }); szumOpad(d, sr, { od: 0.010, f0: 640, f1: 100, tf: 0.12, ta: 0.15, g: 1.15, at: 0.01 }); bas(d, sr, R(198, 220), 76, 0.022, 0.085, 1.5); dol(d, sr, R(84, 92), 40, 0.04, 0.12, 0.85); metal(d, sr, R(0.044, 0.05), [1250, 2100, 3300], 0.012, 0.55); metalik(d, sr, R(0.055, 0.075), 5200, 0.012, 0.28); nasyc(d, 1.4, 0.95); }],
    zamekS: [2, 1.2, (d, sr) => { metal(d, sr, 0.26, [1500, 2600, 3900], 0.012, 0.8); suw(d, sr, 0.37, 0.17, 1900, 0.34); dol(d, sr, 210, 105, 0.01, 0.02, 0.5, 0.56); metal(d, sr, 0.56, [900, 1700, 2900], 0.016, 0.9); metalik(d, sr, 0.62, 5600, 0.02, 0.3); suw(d, sr, 0.66, 0.17, 2200, 0.34); dol(d, sr, 250, 120, 0.008, 0.02, 0.6, 0.88); metal(d, sr, 0.88, [1200, 2200, 3500], 0.018, 1.1); metal(d, sr, 1.0, [1700, 3000], 0.010, 0.6); nasyc(d, 1.1, 0.75); }],
    noz: [5, 0.26, (d, sr) => { let a = 0, b = 0; const T = R(0.13, 0.17); for (let i = 0; i < d.length; i++) { const t = i / sr / T; if (t > 1.5) break; const e = Math.exp(-Math.pow((t - 0.5) / 0.24, 2)), k = Math.min(1.2, (TAU * (900 + 2600 * e)) / sr), x = los() * 2 - 1; a += k * (x - a - b * 0.55); b += k * a; d[i] += a * e * 0.9; } nasyc(d, 1, 0.6); }],
    nozCialo: [4, 0.4, (d, sr) => { szumOpad(d, sr, { od: 0, f0: 2600, f1: 300, tf: 0.03, ta: 0.05, g: 2.4, at: 0.003 }); dol(d, sr, R(130, 160), 62, 0.02, 0.06, 1.1); suw(d, sr, 0.02, 0.09, 1500, 0.25); nasyc(d, 1.2, 0.85); }],
    nozSciana: [4, 0.5, (d, sr) => { metal(d, sr, 0, [R(2500, 2900), R(4100, 4700), R(6100, 6900)], 0.045, 1.1); dol(d, sr, 260, 120, 0.008, 0.02, 0.6); suw(d, sr, 0.01, 0.1, 3600, 0.25); nasyc(d, 1.1, 0.75); }],
    kasa: [2, 0.4, (d, sr) => { metal(d, sr, 0, [R(3300, 3500), 5150, 7400], 0.03, 0.8); metal(d, sr, 0.07, [R(4300, 4500), 6400, 8300], 0.05, 0.9); suw(d, sr, 0.1, 0.12, 2600, 0.12); nasyc(d, 1, 0.5); }],
    wybuch: [3, 5.2, (d, sr) => { fala(d, sr, 0, 0.012, 2.2); szumOpad(d, sr, { od: 0, f0: 10000, f1: 1500, tf: 0.03, ta: 0.07, g: 4.4 }); szumOpad(d, sr, { od: 0.002, f0: 2100, f1: 95, tf: 0.24, ta: 0.6, g: 2.5 }); szumOpad(d, sr, { od: 0.06, f0: 300, f1: 52, tf: 0.9, ta: 1.45, g: 1.25, at: 0.06 }); bas(d, sr, 98, 36, 0.12, 0.42, 1.25); dol(d, sr, 60, 22, 0.2, 0.95, 1.5); dol(d, sr, 46, 26, 0.3, 0.8, 0.7, 0.16); for (let i = 0; i < 38; i++) szumOpad(d.subarray(0, Math.min(d.length, ((0.55 + i * 0.085) * sr) | 0)), sr, { od: 0.28 + i * 0.075 + los() * 0.06, f0: R(1200, 4600), f1: 800, tf: 0.01, ta: R(0.004, 0.016), g: 0.42 * Math.exp(-i / 14) }); nasyc(d, 1.25, 0.98); }],
    // waląca się ściana: tąpnięcie, sypiący się gruz, pojedyncze cegły i szelest pyłu
    gasnica: [2, 3.6, (d, sr) => { fala(d, sr, 0, 0.004, 1.5); szumOpad(d, sr, { od: 0, f0: 9000, f1: 1200, tf: 0.03, ta: 0.05, g: 3 }); bas(d, sr, 150, 60, 0.04, 0.12, 1); metal(d, sr, 0.004, [620, 1480, 2350], 0.05, 0.5); szumOpad(d, sr, { od: 0.02, f0: 9500, f1: 3000, tf: 1.3, ta: 0.85, g: 0.95, at: 0.03 }); nasyc(d, 1.2, 0.9); }],
    sciana: [3, 2.6, (d, sr) => { bas(d, sr, 88, 40, 0.06, 0.2, 1.1); szumOpad(d, sr, { od: 0, f0: 1500, f1: 180, tf: 0.3, ta: 0.42, g: 1.5, at: 0.03 }); for (let i = 0; i < 46; i++) { const t = 0.05 + Math.pow(los(), 1.5) * 1.7, g = (1 - t / 2) * R(0.25, 1); dol(d.subarray(0, Math.min(d.length, ((t + 0.25) * sr) | 0)), sr, R(150, 420), R(70, 130), 0.012, R(0.012, 0.035), g * 0.7, t); metalik(d, sr, t, R(700, 2600), R(0.006, 0.02), g * 0.8); } szumOpad(d, sr, { od: 0.25, f0: 5200, f1: 1800, tf: 0.8, ta: 0.55, g: 0.22, at: 0.2 }); nasyc(d, 1.2, 0.92); }],
    // pękające drewno: trzask włókien i spadające deski
    trzask: [4, 1.3, (d, sr) => { bas(d, sr, 170, 80, 0.02, 0.06, 0.9); for (let i = 0; i < 16; i++) { const t = Math.pow(los(), 2.2) * 0.4; metalik(d, sr, t, R(1200, 5200), R(0.003, 0.014), R(0.5, 1.4) * (1 - t)); } for (let i = 0; i < 9; i++) { const t = 0.22 + los() * 0.7, f = R(240, 620); metal(d, sr, t, [f, f * 2.3, f * 3.9], R(0.012, 0.03), R(0.4, 1) * (1.1 - t)); } nasyc(d, 1.2, 0.88); }],
    // ogień: niski szum i trzaski; 3 s w pętli
    ogien: [1, 3, (d, sr) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { a += 0.035 * (los() * 2 - 1 - a); b += 0.004 * (los() * 2 - 1 - b); d[i] = (a * 1.5 + b * 5) * (0.75 + 0.25 * Math.sin(i / sr * TAU / 1.5)); } for (let i = 0; i < 95; i++) { const t = los() * 2.9; metalik(d, sr, t, R(900, 5200), R(0.002, 0.012), R(0.05, 0.42)); } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[d.length - 2000 + i] * (1 - k); } nasyc(d, 1, 0.7); }],
    // tłuczone szkło: trzask i sypiące się odłamki
    szklo: [4, 1.1, (d, sr) => { szumOpad(d, sr, { od: 0, f0: 15000, f1: 6000, tf: 0.01, ta: 0.02, g: 2.4 }); metal(d, sr, 0, [3100, 4700, 6900, 8800], 0.03, 1.1); for (let i = 0; i < 26; i++) { const t = 0.02 + Math.pow(los(), 1.7) * 0.75; metal(d, sr, t, [R(2600, 5200), R(5200, 9500)], R(0.008, 0.03), R(0.1, 0.5) * (1 - t)); } nasyc(d, 1.2, 0.85); }],
    p_strzelba: [3, 0.45, (d, sr) => { suw(d, sr, 0.05, 0.08, 1900, 0.2); dol(d, sr, 210, 100, 0.01, 0.02, 0.4, 0.24); metal(d, sr, 0.24, [1300, 2300, 3300], 0.012, 0.8); suw(d, sr, 0.26, 0.05, 2600, 0.2); nasyc(d, 1.1, 0.7); }],
    pompka: [3, 0.6, (d, sr) => { suw(d, sr, 0.17, 0.12, 1700, 0.34); dol(d, sr, 220, 110, 0.01, 0.022, 0.5, 0.29); metal(d, sr, 0.29, [900, 1600, 2700], 0.016, 0.9); suw(d, sr, 0.36, 0.1, 2100, 0.34); dol(d, sr, 260, 120, 0.008, 0.02, 0.6, 0.46); metal(d, sr, 0.46, [1150, 2100, 3400], 0.018, 1.1); nasyc(d, 1.1, 0.75); }],
    skrzynka: [2, 0.8, (d, sr) => { metal(d, sr, 0, [1500, 2600, 3900], 0.012, 0.8); metal(d, sr, 0.09, [1650, 2800, 4200], 0.012, 0.7); suw(d, sr, 0.14, 0.3, 900, 0.18); dol(d, sr, 120, 62, 0.02, 0.06, 0.9, 0.48); metal(d, sr, 0.48, [420, 760, 1300], 0.04, 0.8); nasyc(d, 1.1, 0.75); }],
    // czasy kliknięć zgrane z długością przeładowania w grze (2,3 s i 1,6 s)
    p_karabin: pMag(2.3), p_kos: pMag(2.1, 0.94), p_pm: pMag(1.9, 1.12), p_snajperka: pMag(3, 0.88),
    // karabin maszynowy: pokrywa w górę, stara skrzynka, nowa skrzynka, taśma, pokrywa, naciąg
    p_tur: [2, 4.2, (d, sr) => { metal(d, sr, 0.25, [900, 1700, 2600], 0.02, 0.9); suw(d, sr, 0.32, 0.2, 1500, 0.26); metal(d, sr, 1.05, [620, 1150, 1900], 0.03, 0.7); suw(d, sr, 1.1, 0.24, 1300, 0.28); dol(d, sr, 150, 75, 0.015, 0.035, 0.8, 2.2); metal(d, sr, 2.2, [560, 1050, 1900], 0.03, 1); for (let i = 0; i < 9; i++) metal(d, sr, 2.45 + i * 0.06 + los() * 0.02, [R(2600, 3600), R(4300, 5600)], 0.008, 0.32); dol(d, sr, 190, 90, 0.01, 0.03, 0.8, 3.08); metal(d, sr, 3.08, [760, 1500, 2500], 0.026, 1.15); suw(d, sr, 3.42, 0.14, 2000, 0.36); suw(d, sr, 3.6, 0.08, 2600, 0.34); dol(d, sr, 210, 95, 0.01, 0.025, 0.7, 3.7); metal(d, sr, 3.7, [1050, 1900, 3100], 0.02, 1.2); nasyc(d, 1.1, 0.82); }],
    p_pistolet: [2, 1.6, (d, sr) => { metal(d, sr, 0.14, [2600, 4100], 0.009, 0.6); suw(d, sr, 0.16, 0.12, 3600, 0.2); suw(d, sr, 0.7, 0.1, 3000, 0.2); dol(d, sr, 260, 130, 0.008, 0.015, 0.4, 0.8); metal(d, sr, 0.8, [1500, 2600, 4200], 0.012, 0.9); suw(d, sr, 1.16, 0.08, 4600, 0.28); metal(d, sr, 1.28, [2100, 3500, 5300, 7000], 0.013, 1.1); nasyc(d, 1.1, 0.7); }],
  };
  return { R, TAU, los, bufor, szumOpad, WZOR };
  }
  const { R, TAU, los, bufor, szumOpad, WZOR } = wytworz();

  // --- Pogłos zależny od mapy: odpowiedź pomieszczenia/przestrzeni liczona z kodu
  const MIEJSCE = {
    // kamienny dziedziniec: gęsty, długi, dość jasny
    wiatr: { dl: 2.6, poz: 0.5, ogon: { od: 0.012, ta: 0.55, f0: 6500, f1: 900, tf: 0.7, g: 0.5 }, odb: [[0.017, 0.9, 7000], [0.029, 0.75, 6000], [0.041, 0.7, 5500], [0.058, 0.55, 5000], [0.083, 0.45, 4000]] },
    // las: prawie bez bliskich odbić, miękkie dalekie echo
    las: { dl: 2.4, poz: 0.36, ogon: { od: 0.09, ta: 0.5, f0: 1500, f1: 350, tf: 0.5, g: 0.2, at: 0.14 }, odb: [[0.24, 0.34, 1300], [0.41, 0.26, 1000], [0.67, 0.17, 750]], miekko: 0.045 },
    // miasto: wyraźne odbicia od ścian budynków i krótszy ogon
    miasto: { dl: 1.9, poz: 0.46, ogon: { od: 0.03, ta: 0.28, f0: 4200, f1: 700, tf: 0.4, g: 0.26 }, odb: [[0.052, 1, 5500], [0.094, 0.8, 4500], [0.151, 0.62, 3600], [0.226, 0.44, 2800], [0.335, 0.28, 2000]] },
    // port: twarde odbicia od blach kontenerów i długie echo znad wody
    // hala z posadzką i szkłem, dalej otwarta płyta
    lotnisko: { dl: 2.4, poz: 0.42, ogon: { od: 0.04, ta: 0.4, f0: 4200, f1: 600, tf: 0.55, g: 0.24 }, odb: [[0.034, 0.8, 6200], [0.071, 0.62, 5200], [0.16, 0.42, 3200], [0.38, 0.26, 1500]] },
    // perony pod blaszanym dachem i długi budynek dworca
    stacja: { dl: 2.2, poz: 0.45, ogon: { od: 0.03, ta: 0.34, f0: 3800, f1: 600, tf: 0.45, g: 0.27 }, odb: [[0.026, 0.9, 6000], [0.048, 0.75, 5200], [0.097, 0.6, 4200], [0.21, 0.4, 2600], [0.36, 0.25, 1700]] },
    port: { dl: 2.6, poz: 0.46, ogon: { od: 0.05, ta: 0.42, f0: 3400, f1: 500, tf: 0.5, g: 0.24 }, odb: [[0.021, 0.9, 6500], [0.037, 0.75, 6000], [0.062, 0.6, 5200], [0.19, 0.4, 2400], [0.44, 0.24, 1300]] },
  };
  const poglosBuf = (c, m) => bufor(c, m.dl, 2, (d, sr, k) => { szumOpad(d, sr, m.ogon); for (const [t, g, f] of m.odb) szumOpad(d, sr, { od: t * (k ? 1.07 : 0.96), f0: f, f1: f * 0.5, tf: 0.03, ta: m.miekko || 0.006, g: g * (k ? 0.9 : 1), at: m.miekko ? 0.03 : 0.0005 }); });

  // Próbki powstają raz: po jednej, gdy gracz jest w menu, a reszta na ekranie wczytywania. W trakcie gry nic się już nie liczy.
  const GOTOWE = {}, CZEKA = Object.keys(WZOR), CZ = { sampleRate: 48000, createBuffer: (k, l, s) => new AudioBuffer({ numberOfChannels: k, length: l, sampleRate: s }) };
  function jeden(n, reszta) { const t = GOTOWE[n] || (GOTOWE[n] = []); do t.push(bufor(CZ, WZOR[n][1], 1, WZOR[n][2])); while (reszta && t.length < WZOR[n][0]); return t; }
  GRA.dzwiekiKrok = () => { const n = CZEKA.find((q) => !GOTOWE[q] || GOTOWE[q].length < WZOR[q][0]); if (!n) return false; jeden(n); return true; };
  const zwykle = () => { const dalej = () => { if (GRA.dzwiekiKrok()) setTimeout(dalej, 60); }; setTimeout(dalej, 400); }; // zapas, gdy przeglądarka nie da osobnego wątku
  let watek = null, zostalo = 0, naKoniec = null;
  if (G.AudioBuffer) try {
    const kod = `(${wytworz})()`, url = URL.createObjectURL(new Blob([`const W = ${kod}; onmessage = (e) => { for (const n of e.data) for (let i = 0; i < W.WZOR[n][0]; i++) { let d; W.bufor({ sampleRate: 48000, createBuffer: (k, l) => { d = new Float32Array(l); return { getChannelData: () => d }; } }, W.WZOR[n][1], 1, W.WZOR[n][2]); postMessage([n, d], [d.buffer]); } };`], { type: 'text/javascript' }));
    watek = new Worker(url); zostalo = CZEKA.reduce((s, n) => s + WZOR[n][0], 0); const koniec = () => { watek = null; URL.revokeObjectURL(url); if (naKoniec) naKoniec(); };
    watek.onmessage = (e) => { const [n, d] = e.data, t = GOTOWE[n] || (GOTOWE[n] = []); zostalo--; if (t.length < WZOR[n][0]) { const b = CZ.createBuffer(1, d.length, 48000); b.copyToChannel(d, 0); t.push(b); } if (!zostalo && watek) { watek.terminate(); koniec(); } };
    watek.onerror = (e) => { e.preventDefault && e.preventDefault(); if (watek) { watek.terminate(); koniec(); zwykle(); } };
    watek.postMessage(CZEKA);
  } catch (e) { watek = null; zwykle(); }
  // na ekranie wczytywania: poczekaj na resztę próbek; gdy wątek zawiedzie, policz je tutaj
  GRA.dzwiekiGotowe = async (oddech) => { if (!G.AudioBuffer) return; if (watek) await new Promise((ok) => { naKoniec = ok; setTimeout(ok, 9000); }); while (GRA.dzwiekiKrok()) await oddech(); };

  class Dzwiek {
    constructor() { this.c = null; this.glos = 0.7; this.uszy = { x: 0, y: 0, z: 0, yaw: 0 }; this.swiat = null; }
    start() { // przeglądarka pozwala włączyć dźwięk dopiero po kliknięciu
      if (this.c) { if (this.c.state === 'suspended' || this.c.state === 'interrupted') this.c.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.zbuduj(new AC());
    }
    // osobno od start(), żeby test mógł podać OfflineAudioContext
    zbuduj(c) {
      this.c = c; this.wyj = c.createGain(); this.wyj.gain.value = this.glos; const k = c.createDynamicsCompressor(); k.threshold.value = -9; k.ratio.value = 8; k.attack.value = 0.002; k.release.value = 0.14; this.wyj.connect(k); k.connect(c.destination); this.ogr = k;
      this.gluchy = c.createBiquadFilter(); this.gluchy.type = 'lowpass'; this.gluchy.frequency.value = 20000; this.gluchy.connect(this.wyj);
      const b = (this.szum = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.pog = c.createConvolver(); this.pogG = c.createGain(); this.pog.connect(this.pogG); this.pogG.connect(this.gluchy); this.miejsce('wiatr');
      this.nagr = {}; this.ostW = {};
      if (this._tlo) this.tlo(this._tlo);
    }
    wez(n) { if (!this.test) return GOTOWE[n] && GOTOWE[n].length === WZOR[n][0] ? GOTOWE[n] : jeden(n, true); return this.nagr[n] || (this.nagr[n] = Array.from({ length: WZOR[n][0] }, () => bufor(this.c, WZOR[n][1], 1, WZOR[n][2]))); }
    uspij(tak) { if (this.c && this.c.state !== 'closed') (tak ? this.c.suspend() : this.c.resume()).catch(() => 0); } // telefon w kieszeni nie gra
    glosnosc(v) { this.glos = v; if (this.c) this.wyj.gain.value = v; if (this.muzGl > 0 && this.glosnoscMuzyki) this.glosnoscMuzyki(this.muzGl); }
    miejsce(n) { const m = MIEJSCE[n] || MIEJSCE.wiatr; this.irP = this.irP || {}; this.pog.buffer = this.irP[n] = this.irP[n] || poglosBuf(this.c, m); this.pogG.gain.value = m.poz; }
    // Odtwarza gotowy wariant: inny niż poprzednio, z lekko losową wysokością, głośnością i barwą
    probka(n, p, o) {
      const c = this.c, W = this.wez(n); let i = (los() * W.length) | 0; if (i === this.ostW[n]) i = (i + 1) % W.length; this.ostW[n] = i;
      const s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(), suchy = c.createGain(); s.buffer = W[i]; s.playbackRate.value = R(1 - o.los, 1 + o.los); b.type = 'lowpass'; let v = o.g * R(0.86, 1.08), f = R(15000, 19000), pan = 0, l = 0, sch = 1;
      if (p) {
        const u = this.uszy, dx = p.x - u.x, dz = p.z - u.z; l = Math.hypot(dx, dz, (p.y || 0) - u.y); const z = Math.max(0, 1 - l / o.zasieg); v *= (z * z * 1.0) / (1 + l * 0.035); if (v < 0.003) return;
        pan = l > 0.5 ? GRA.clamp((dx * Math.cos(u.yaw) - dz * Math.sin(u.yaw)) / l, -1, 1) * 0.85 : 0; f = Math.max(350, 15000 * Math.exp(-l / 17)); // powietrze zjada wysokie tony
        if (this.swiat && l > 4 && !this.swiat.widac(u, { x: p.x, y: (p.y || 0) + 0.3, z: p.z }, 'kule')) { f = Math.max(260, f * 0.35); v *= 0.7; }
        sch = 1 / (1 + l * 0.02); // im dalej, tym więcej echa, a mniej dźwięku wprost
      }
      b.frequency.value = f; g.gain.value = v; suchy.gain.value = sch; s.connect(b); b.connect(g); g.connect(suchy); let w = suchy; if (c.createStereoPanner) { const q = c.createStereoPanner(); q.pan.value = pan; suchy.connect(q); w = q; } w.connect(this.gluchy);
      if (o.echo) { const e = c.createGain(); e.gain.value = o.echo; g.connect(e); e.connect(this.pog); }
      s.start(c.currentTime + l / 340); // dźwięk z daleka dociera chwilę później
    }
    // kanał wyjściowy z panoramą i tłumieniem; p = null => dźwięk "w głowie"
    kan(p, zasieg, echo) {
      const c = this.c, g = c.createGain(); let v = 1, pan = 0, f = 20000;
      if (p) { const u = this.uszy, dx = p.x - u.x, dz = p.z - u.z, l = Math.hypot(dx, dz, (p.y || 0) - u.y); v = Math.pow(Math.max(0, 1 - l / zasieg), 2); if (v < 0.004) return null; pan = l > 0.5 ? GRA.clamp((dx * Math.cos(u.yaw) - dz * Math.sin(u.yaw)) / l, -1, 1) * 0.8 : 0; f = 16000 / (1 + l * 0.07); if (this.swiat && l > 4 && l < 45 && !this.swiat.widac(u, { x: p.x, y: (p.y || 0) + 1.2, z: p.z }, 'kule')) { f *= 0.28; v *= 0.75; } }
      g.gain.value = v; let w = g; if (p) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; g.connect(b); w = b; } if (c.createStereoPanner) { const s = c.createStereoPanner(); s.pan.value = pan; w.connect(s); w = s; } w.connect(this.gluchy); if (echo) { const e = c.createGain(); e.gain.value = echo; w.connect(e); e.connect(this.pog); }
      return g;
    }
    sz(o, typ, f0, f1, q, v, a, op) { const c = this.c, t = c.currentTime + (op || 0), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.szum; b.type = typ; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + a); s.connect(b); b.connect(g); g.connect(o); s.start(t, Math.random() * 1.4, a + 0.05); }
    ton(o, typ, f0, f1, v, a, op) { const c = this.c, t = c.currentTime + (op || 0), s = c.createOscillator(), g = c.createGain(); s.type = typ; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(15, f1), t + a); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + a); s.connect(g); g.connect(o); s.start(t); s.stop(t + a + 0.03); }
    graj(n, p, moj) {
      if (!this.c || (this.c.state !== 'running' && !this.test)) return; let o;
      if (n === 'szklo' || n === 'trzask' || n === 'sciana') { const t = this.c.currentTime, q = (this._tlok = this._tlok || {}); q[n] = (q[n] || []).filter((v) => t - v < 0.12); if (q[n].length > 1) return; q[n].push(t); } // wiele rzeczy naraz: nie nakładamy dziesięciu takich samych trzasków
      switch (n) {
        case 'karabin': this.probka('karabin', moj ? null : p, { g: moj ? 0.95 : 0.8, zasieg: 110, echo: 0.55, los: 0.045 }); break;
        case 'pistolet': this.probka('pistolet', moj ? null : p, { g: moj ? 0.95 : 0.8, zasieg: 95, echo: 0.42, los: 0.05 }); break;
        case 'strzelba': this.probka('strzelba', moj ? null : p, { g: moj ? 1 : 0.9, zasieg: 115, echo: 0.6, los: 0.04 }); this.probka('pompka', moj ? null : p, { g: 0.32, zasieg: 20, echo: 0.05, los: 0.02 }); break;
        case 'pm': this.probka('pm', moj ? null : p, { g: moj ? 0.85 : 0.75, zasieg: 90, echo: 0.4, los: 0.05 }); break;
        case 'kos': this.probka('kos', moj ? null : p, { g: moj ? 0.92 : 0.8, zasieg: 105, echo: 0.5, los: 0.045 }); break;
        case 'snajperka': this.probka('snajperka', moj ? null : p, { g: moj ? 1 : 0.95, zasieg: 150, echo: 0.8, los: 0.03 }); this.probka('zamekS', moj ? null : p, { g: 0.34, zasieg: 20, echo: 0.05, los: 0.02 }); break;
        case 'tur': this.probka('tur', moj ? null : p, { g: moj ? 0.92 : 0.82, zasieg: 120, echo: 0.52, los: 0.04 }); break;
        case 'cios': this.probka('noz', moj ? null : p, { g: moj ? (p.mocny ? 0.5 : 0.4) : 0.45, zasieg: 9, echo: 0.03, los: 0.1 }); break;
        case 'ciosTraf': this.probka(p.cel >= 0 ? 'nozCialo' : 'nozSciana', moj ? null : p, { g: p.cel >= 0 ? 0.75 : 0.4, zasieg: 12, echo: 0.08, los: 0.08 }); break;
        case 'zakup': case 'zwrot': this.probka('kasa', null, { g: n === 'zakup' ? 0.4 : 0.25, zasieg: 1, echo: 0, los: 0.05 }); break;
        case 'tarcza': { o = this.kan(moj ? null : p, 90, 0.22); if (!o) break; const w = 1 + Math.random() * 0.12; for (const [f, v, a] of [[1240, 0.3, 0.5], [2790, 0.2, 0.34], [4480, 0.1, 0.2]]) this.ton(o, 'sine', f * w, f * w * 0.995, v, a); this.sz(o, 'highpass', 3000, 2000, 0.7, 0.3, 0.025); break; } // kula w stalową tarczę
        case 'zakupNie': o = this.kan(null); this.ton(o, 'triangle', 220, 180, 0.2, 0.12); break;
        case 'skrzynka': this.probka('skrzynka', moj ? null : p, { g: 0.5, zasieg: 22, echo: 0.1, los: 0.03 }); break;
        case 'sciana': this.probka('sciana', p, { g: 1.15, zasieg: 85, echo: 0.35, los: 0.07 }); break;
        case 'trzask': this.probka('trzask', p, { g: 0.85, zasieg: 65, echo: 0.22, los: 0.1 }); break;
        case 'szklo': this.probka('szklo', p, { g: 1.5, zasieg: 55, echo: 0.2, los: 0.09 }); break;
        case 'butelka': this.probka('szklo', p, { g: 1.5, zasieg: 60, echo: 0.25, los: 0.06 }); break;
        case 'zaplon': if (!(o = this.kan(p, 60, 0.25))) return; this.sz(o, 'lowpass', 300, 1500, 0.7, 0.9, 0.5); this.sz(o, 'lowpass', 1400, 160, 0.8, 0.9, 0.9, 0.22); this.ton(o, 'sine', 70, 38, 0.6, 0.4); break;
        case 'krok': if (!(o = this.kan(moj ? null : p, this.pada ? 13 : 19))) return; if (this.pada && !(this.podDachem > 0.5)) this.sz(o, 'bandpass', R(1500, 2400), 700, 0.8, moj ? 0.05 : 0.2, 0.13); /* chlupnięcie */ this.sz(o, 'lowpass', R(600, 900), 150, 1, moj ? 0.13 : 0.55, 0.09); this.ton(o, 'sine', R(85, 105), 50, moj ? 0.08 : 0.3, 0.06); break;
        case 'skok': if (!(o = this.kan(moj ? null : p, 16))) return; this.sz(o, 'bandpass', 500, 1100, 1, 0.14, 0.13); break;
        case 'ladowanie': if (!(o = this.kan(moj ? null : p, 20))) return; this.sz(o, 'lowpass', 700, 120, 1, 0.4, 0.14); this.ton(o, 'sine', 90, 40, 0.4, 0.1); break;
        case 'przeladowanie': this.probka(WZOR['p_' + p.bron] ? 'p_' + p.bron : 'p_karabin', moj ? null : p, { g: moj ? 0.34 : 0.4, zasieg: 18, echo: 0.05, los: 0.02 }); break;
        case 'zmiana': o = this.kan(null); this.sz(o, 'bandpass', 1500, 2600, 3, 0.18, 0.07); this.sz(o, 'bandpass', 2600, 1900, 5, 0.2, 0.04, 0.14); break;
        case 'pusty': o = this.kan(null); this.sz(o, 'bandpass', 3000, 2400, 7, 0.4, 0.03); break;
        case 'zamach': if (!(o = this.kan(moj ? null : p, 12))) return; this.ton(o, 'triangle', 2600, 2100, 0.12, 0.06); this.sz(o, 'bandpass', 700, 1600, 1.2, 0.22, 0.2, 0.2); break;
        case 'odbicie': if (!(o = this.kan(p, 26))) return; this.ton(o, 'triangle', R(900, 1100), 500, 0.35, 0.06); this.sz(o, 'bandpass', 2200, 900, 3, 0.3, 0.04); break;
        case 'gasnica': this.probka('gasnica', p, { g: 1.0, zasieg: 80, echo: 0.6, los: 0.06 }); break;
        case 'wybuch': this.probka('wybuch', p, { g: 1.55, zasieg: 150, echo: 0.85, los: 0.06 }); break;
        case 'bomba': this.probka('wybuch', p, { g: 2.1, zasieg: 260, echo: 1, los: 0.02 }); if ((o = this.kan(p, 260, 0.8))) { this.ton(o, 'sine', 48, 19, 1.1, 2.6); this.ton(o, 'triangle', 74, 26, 0.7, 1.3, 0.05); this.sz(o, 'lowpass', 700, 60, 0.8, 1.5, 2.4, 0.12); } break;
        case 'pik': if (!(o = this.kan(p, 62, 0.12))) return; { const f = p.lont < 8 ? 1560 : 1180; this.ton(o, 'square', f, f, 0.17, 0.075); this.ton(o, 'sine', f * 2, f * 2, 0.07, 0.06); } break;
        case 'robi': if (!(o = this.kan(moj ? null : p, 20))) return; for (let i = 0; i < 4; i++) { const f = [880, 990, 880, 1175][i]; this.ton(o, 'square', f, f, moj ? 0.05 : 0.13, 0.05, 0.35 + i * 0.22); } this.sz(o, 'bandpass', 1800, 900, 2, 0.2, 0.16); break;
        case 'podlozona': o = this.kan(null, 1, 0.3); this.ton(o, 'triangle', 330, 330, 0.2, 0.2); this.ton(o, 'triangle', 247, 247, 0.22, 0.5, 0.2); break;
        case 'rozbrojona': o = this.kan(null, 1, 0.2); this.ton(o, 'square', 1180, 420, 0.1, 0.3); this.ton(o, 'triangle', 523, 523, 0.16, 0.2, 0.32); break;
        case 'bombaLezy': if (!(o = this.kan(moj ? null : p, 24))) return; this.ton(o, 'sine', 120, 58, 0.5, 0.12); this.sz(o, 'bandpass', 1500, 700, 2, 0.35, 0.08); break;
        case 'bombaWzieta': if (!(o = this.kan(moj ? null : p, 18))) return; this.sz(o, 'bandpass', 900, 2200, 2, 0.3, 0.15); this.ton(o, 'triangle', 660, 880, 0.1, 0.09, 0.06); break;
        case 'flagaWzieta': o = this.kan(null, 1, 0.2); (p.nasza ? [392, 523, 659] : [494, 392, 494]).forEach((f, i) => this.ton(o, 'triangle', f, f, 0.17, 0.16, i * 0.1)); break;
        case 'flagaWrocila': o = this.kan(null, 1, 0.15); this.ton(o, 'triangle', 440, 440, 0.13, 0.12); this.ton(o, 'triangle', 587, 587, 0.13, 0.22, 0.11); break;
        case 'flagaPunkt': o = this.kan(null, 1, 0.3); (p.nasza ? [523, 659, 784] : [392, 330, 262]).forEach((f, i) => { this.ton(o, 'triangle', f, f, 0.18, 0.3, i * 0.11); this.ton(o, 'sine', f / 2, f / 2, 0.1, 0.3, i * 0.11); }); break;
        case 'powrot': o = this.kan(null); this.sz(o, 'bandpass', 500, 1900, 1.5, 0.16, 0.24); this.ton(o, 'triangle', 330, 494, 0.12, 0.2, 0.05); break;
        case 'rozkaz': o = this.kan(null); this.ton(o, 'triangle', 700, 700, 0.12, 0.05); this.ton(o, 'triangle', 940, 940, 0.12, 0.07, 0.07); break;
        case 'odpowiedz': o = this.kan(null); this.sz(o, 'bandpass', 2300, 1700, 6, 0.16, 0.05); this.ton(o, 'triangle', 520, 520, 0.07, 0.05, 0.05); this.ton(o, 'triangle', 640, 640, 0.07, 0.06, 0.12); this.sz(o, 'bandpass', 2100, 1500, 6, 0.12, 0.04, 0.2); break;
        case 'blysk': if (!(o = this.kan(p, 90, 0.8))) return; this.sz(o, 'highpass', 1400, 700, 0.5, 1.2, 0.24); this.ton(o, 'square', 720, 150, 0.35, 0.09); break;
        case 'dzwon': { o = this.c.createGain(); o.connect(this.wyj); const t = p.sila; this.ton(o, 'sine', 3950, 3880, 0.13 * t, 1 + 3.4 * t); const f = this.gluchy.frequency, c = this.c.currentTime; f.cancelScheduledValues(c); f.setValueAtTime(20000 - 19400 * Math.min(1, t * 1.5), c); f.exponentialRampToValueAtTime(20000, c + 1 + 3 * t); break; }
        case 'trafil': o = this.kan(null); this.ton(o, 'triangle', 1500, 1200, 0.16, 0.05); break;
        case 'glowa': o = this.kan(null); this.ton(o, 'triangle', 2300, 1900, 0.22, 0.09); this.ton(o, 'sine', 3450, 3000, 0.1, 0.12, 0.01); break;
        case 'zabil': o = this.kan(null); this.ton(o, 'triangle', 880, 860, 0.18, 0.1); this.ton(o, 'triangle', 1320, 1300, 0.18, 0.16, 0.07); break;
        case 'bol': o = this.kan(null); this.sz(o, 'lowpass', 900, 200, 1, 0.5, 0.12); this.ton(o, 'sine', 140, 60, 0.4, 0.12); break;
        case 'padl': if (!(o = this.kan(p, 26))) return; this.sz(o, 'lowpass', 500, 90, 1, 0.6, 0.28, 0.28); this.ton(o, 'sine', 70, 38, 0.5, 0.16, 0.3); break;
        case 'swist': if (!(o = this.kan(p, 12))) return; this.sz(o, 'bandpass', 3400, 1100, 5, 0.5, 0.11); break;
        case 'klik': o = this.kan(null); this.ton(o, 'triangle', 620, 820, 0.12, 0.05); break;
        case 'start': o = this.kan(null); this.ton(o, 'triangle', 392, 392, 0.2, 0.12); this.ton(o, 'triangle', 587, 587, 0.22, 0.28, 0.13); break;
        case 'wygrana': o = this.kan(null, 1, 0.3); [523, 659, 784, 1047].forEach((f, i) => { this.ton(o, 'triangle', f, f, 0.18, 0.42, i * 0.12); this.ton(o, 'sine', f / 2, f / 2, 0.12, 0.42, i * 0.12); }); break;
        case 'przegrana': o = this.kan(null, 1, 0.3); [440, 370, 311, 233].forEach((f, i) => this.ton(o, 'triangle', f, f * 0.98, 0.17, 0.5, i * 0.17)); break;
      }
    }
    pozar() { /* zapętlony ogień włącza ogien() */ }
    // zapętlony odgłos każdej płonącej plamy, z głośnością i kierunkiem zależnymi od miejsca słuchacza
    ogien(lista) {
      if (!this.c || this.c.state !== 'running') return; this.og = this.og || new Map(); const c = this.c, t = c.currentTime, zyje = new Set();
      for (const o of lista) { zyje.add(o.id); let q = this.og.get(o.id); if (!q) { const s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(), w = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = this.wez('ogien')[0]; s.loop = true; s.playbackRate.value = R(0.92, 1.08); b.type = 'lowpass'; g.gain.value = 0; s.connect(b); b.connect(g); if (w) { g.connect(w); w.connect(this.gluchy); } else g.connect(this.gluchy); s.start(0, los() * 2.5); q = { s, g, b, w }; this.og.set(o.id, q); }
        const u = this.uszy, dx = o.x - u.x, dz = o.z - u.z, l = Math.hypot(dx, dz, o.y - u.y), k = Math.max(0, 1 - l / 26); q.g.gain.setTargetAtTime(k * k * 0.75 * Math.min(1, o.t), t, 0.08); q.b.frequency.setTargetAtTime(9000 / (1 + l * 0.2), t, 0.1); if (q.w) q.w.pan.setTargetAtTime(l > 0.6 ? GRA.clamp((dx * Math.cos(u.yaw) - dz * Math.sin(u.yaw)) / l, -1, 1) * 0.7 : 0, t, 0.05); }
      for (const [i, q] of this.og) if (!zyje.has(i)) { q.g.gain.setTargetAtTime(0, t, 0.12); q.s.stop(t + 0.6); this.og.delete(i); }
    }
    // deszcz: szum i pojedyncze krople; pod dachem głuchy łomot o dach, w podziemiach prawie cisza. k = ile nieba nad głową (0..1)
    deszcz(k, podZiemia) {
      const c = this.c; if (!c || !this.ds) return; const t = c.currentTime, n = this.ds, g = podZiemia ? 0.025 : 0.05 + 0.10 * k; n.g.gain.setTargetAtTime(g, t, 0.25); n.b.frequency.setTargetAtTime(podZiemia ? 260 : 620 + 8400 * k * k, t, 0.25);
    }
    _deszczStart() {
      const c = this.c, b = (this.dBuf = this.dBuf || bufor(c, 3.1, 2, (d, sr) => {
        let a = 0; for (let i = 0; i < d.length; i++) { a += 0.55 * (los() * 2 - 1 - a); d[i] = a * 0.34; }
        for (let i = 0; i < 1500; i++) { const o = (los() * (d.length - 900)) | 0, f = R(1400, 5200), v = 0.12 + 0.5 * Math.pow(los(), 4), n = (sr * R(0.004, 0.014)) | 0; for (let j = 0; j < n; j++) d[o + j] += v * Math.sin((TAU * f * j) / sr) * Math.exp((-5 * j) / n); }
        const p = (sr * 0.1) | 0, N = d.length - p; for (let i = 0; i < p; i++) d[i] = d[i] * (i / p) + d[N + i] * (1 - i / p); // koniec przechodzi w początek bez trzasku
      })), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = 3; f.type = 'lowpass'; f.frequency.value = 7000; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.gluchy); s.start(); this.ds = { g, b: f }; return s;
    }
    // cichy podkład otoczenia; na stacji i lotnisku co jakiś czas zapowiedź z megafonu i ruch w oddali
    tlo(n, pada) {
      this._tlo = n; if (pada !== undefined) this.pada = pada; if (!this.c || !n) return; this.stopTlo(); this.miejsce(n); const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = this.szum; s.loop = true; b.type = 'lowpass'; b.frequency.value = n === 'miasto' ? 190 : n === 'port' ? 620 : 420; g.gain.value = n === 'miasto' ? 0.09 : n === 'port' ? 0.05 : 0.035; l.frequency.value = n === 'port' ? 0.21 : 0.13; lg.gain.value = n === 'port' ? 0.03 : 0.014; l.connect(lg); lg.connect(g.gain); s.connect(b); b.connect(g); g.connect(this.gluchy); s.start(); l.start(); this._t = [s, l]; this.ds = null; if (this.pada) this._t.push(this._deszczStart());
      if (n === 'stacja' || n === 'lotnisko') { let k = 0, nast = 9 + los() * 8; this._pt = setInterval(() => { if (this.c.state !== 'running' || (nast -= 1) > 0) return; nast = 24 + los() * 20; if (k++ % 2 === 0) this.zapowiedz(); else this.daleko(n); }, 1000); }
      if (n === 'las') this._pt = setInterval(() => { if (Math.random() < 0.55 && this.c.state === 'running') { const o = this.kan({ x: this.uszy.x + R(-20, 20), y: 6, z: this.uszy.z + R(-20, 20) }, 45); if (!o) return; const f = R(2300, 3900), k = 2 + (Math.random() * 4 | 0); for (let i = 0; i < k; i++) this.ton(o, 'sine', f * R(0.9, 1.2), f * R(0.8, 1.3), 0.05, 0.09, i * 0.13); } }, 1900);
    }
    // daleki odlatujący samolot albo pociąg za stacją: cichy szum, który narasta i mija
    daleko(n) { const c = this.c, t = c.currentTime + 0.05, L = n === 'lotnisko' ? 11 : 9, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null, z = los() < 0.5 ? 1 : -1; s.buffer = this.szum; s.loop = true; b.type = 'lowpass'; b.frequency.setValueAtTime(140, t); b.frequency.linearRampToValueAtTime(n === 'lotnisko' ? 620 : 340, t + L * 0.45); b.frequency.linearRampToValueAtTime(120, t + L); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(n === 'lotnisko' ? 0.13 : 0.09, t + L * 0.45); g.gain.linearRampToValueAtTime(0, t + L); s.connect(b); b.connect(g); if (p) { p.pan.setValueAtTime(-0.7 * z, t); p.pan.linearRampToValueAtTime(0.7 * z, t + L); g.connect(p); p.connect(this.gluchy); } else g.connect(this.gluchy); s.start(t); s.stop(t + L);
      if (n === 'stacja') { const o = this.kan(null); if (o) for (let i = 0; i < 14; i++) for (const q of [0, 0.17]) this.sz(o, 'lowpass', 300, 120, 1, 0.12 * Math.sin((Math.PI * (i + 1)) / 15), 0.09, L * 0.12 + i * 0.52 + q); } }
    stopTlo() { if (this._t) for (const s of this._t) s.stop(); this._t = null; clearInterval(this._pt); }
  }
  GRA.dzwiek = new Dzwiek();
})(window);
