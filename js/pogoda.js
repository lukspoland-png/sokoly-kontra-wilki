// POGODA I PORA DNIA: odmiany map (dzień, noc, deszcz). Ten plik działa też bez obrazu: mówi botom, jak daleko widać i słychać.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  // wzrok = jaką część zwykłej odległości widać, daleko = najwyżej tyle metrów, refleks = o ile wolniej ktoś zauważa wroga, kroki = z jak daleka je słychać
  GRA.POGODY = {
    zlota: { id: 'zlota', nazwa: 'Złota godzina', opis: 'niskie słońce i wielkie chmury' },
    dzien: { id: 'dzien', nazwa: 'Dzień', opis: 'jasno i sucho' },
    noc: { id: 'noc', nazwa: 'Noc', opis: 'księżyc, lampy i pochodnie', wzrok: 0.6, daleko: 30, refleks: 1.2, kroki: 1 },
    deszcz: { id: 'deszcz', nazwa: 'Deszcz', opis: 'mokro, szaro, gorzej słychać kroki', wzrok: 0.78, daleko: 42, refleks: 1.1, kroki: 0.65 },
  };
  GRA.POGODA_MAP = { zamek: ['zlota', 'dzien', 'noc'], miasto: ['zlota', 'dzien', 'noc', 'deszcz'], port: ['zlota', 'dzien', 'deszcz'], poligon: ['zlota', 'dzien'] };
  GRA.jakaPogoda = (mapa, p) => (!p ? 'dzien' : (GRA.POGODA_MAP[mapa] || []).includes(p) ? p : 'zlota'); // czego mapa nie ma, to zastępuje pora domyślna

  const NOC = {
    zamek: { niebo: { mgla: 0x101a2c, mglaOd: 35, mglaDo: 170 }, slonce: { x: -26, y: 40, z: 30, kolor: 0x9fbcff, moc: 0.62 }, swiatlo: { gora: 0x6f8cc8, dol: 0x2a3346, moc: 0.62 }, lampy: 1.55, zas: 1.6 },
    miasto: { niebo: { mgla: 0x121a2a, mglaOd: 35, mglaDo: 170 }, slonce: { x: 24, y: 44, z: 30, kolor: 0x9fbcff, moc: 0.55 }, swiatlo: { gora: 0x6a84bc, dol: 0x2c3344, moc: 0.60 }, lampy: 1.75, zas: 1.35 },
  };
  const DESZCZ = {
    miasto: { niebo: { mgla: 0x87919a, mglaOd: 18, mglaDo: 150 }, slonce: { x: 24, y: 46, z: 30, kolor: 0xdfe8f0, moc: 0.35 }, swiatlo: { gora: 0xaab8c6, dol: 0x6c6a66, moc: 1.95 }, lampy: 1.5, zas: 1.15 },
    port: { niebo: { mgla: 0x7f8a94, mglaOd: 18, mglaDo: 190 }, slonce: { x: 14, y: 40, z: -30, kolor: 0xd8e2ec, moc: 0.35 }, swiatlo: { gora: 0xa2b2c2, dol: 0x64666a, moc: 2.35 }, lampy: 1.6, zas: 1.2 },
  };

  // złota godzina: słońce nisko i z boku mapy, żeby żadna drużyna nie grała cały mecz pod światło; az = kierunek (stopnie, 90 = strona +z), wys = wysokość nad horyzontem
  const ZLOTA = { zamek: { az: 122, wys: 22 }, miasto: { az: 62, wys: 22 }, port: { az: -72, wys: 20 }, lotnisko: { az: 124, wys: 20 }, stacja: { az: 116, wys: 21, ziemia: [2.35, 2.4, 2.55] }, poligon: { az: 118, wys: 22 } };
  function zlota(mapa) {
    const Z = ZLOTA[mapa.id] || {}, a = ((Z.az || 118) * Math.PI) / 180, w = ((Z.wys || 21) * Math.PI) / 180, c = Math.cos(w); mapa.niebo = Object.assign({}, mapa.niebo, { mgla: 0xc4a894, mgC: Z.mgC || [0.93, 0.69, 0.46], mgZ: Z.mgZ || [0.58, 0.60, 0.68] });
    mapa.slonce = { x: Math.cos(a) * c * 55, y: Math.sin(w) * 55, z: Math.sin(a) * c * 55, kolor: 0xffb268, moc: 4.0 }; mapa.swiatlo = { gora: Z.gora || 0xa8b4d0, dol: Z.dol || 0x8c7058, moc: Z.moc || 2.35 }; /* światło w cieniu: na tyle jasne, żeby dało się wypatrzyć wroga */ mapa.lampyMoc = 1.3;
    if (Z.ziemia) for (const k of mapa.ksztalty) if (k.typ === 'podloga' && k.mat === 'ziemia') k.rozjasnij = Z.ziemia; return mapa; // ciemna ziemia przy torach: sam grunt jaśniejszy, reszta bez zmian
  }

  // Za dnia i o złotej godzinie lampy na dworze, pod wiatami i w rękawie samolotu (same okna) są zgaszone. Zostają: wnętrza, piwnice, tunele i pociągi (bez lamp byłoby tam ciemno),
  // pochodnie, światła pojazdów oraz sygnały (semafory, pas startowy, czerwone światła na kominach). q = [|x| albo null, y, |z| albo null, dokładność]
  const DWOR = {
    zamek: [[null, 3, 22.8]], miasto: [[44.5, 2, 30.4]], port: [[null, 9.1, null], [14.8, 3.9, 23.6]],
    lotnisko: [[28.3, 9.9, null], [6.6, 5.8, null]], stacja: [[null, 3.1, 14.4], [29.6, 2.9, 10.9], [null, 2.8, 30.6]],
  }, OPRAWY = { jarz: 0.3, wisi: 0.3, kinkiet: 0.3, latarenka: 0.3 };
  GRA.zgasLampy = (mapa) => {
    const D = DWOR[mapa.id] || [], blisko = (a, b, e) => a === null || Math.abs(a - b) < e, L = [];
    for (const k of mapa.ksztalty) if (k.n === 'zarowka' || k.n === 'lampaP' || k.n === 'kabina') { k.zgas = true; if (k.n === 'lampaP') L.push(k); }
    for (const k of mapa.ksztalty) if (k.typ === 'lampa' && (D.some((q) => blisko(q[0], Math.abs(k.x), 0.2) && blisko(q[1], k.y, 0.25) && blisko(q[2], Math.abs(k.z), 0.2)) || L.some((q) => Math.abs(q.z - k.z) < 0.05 && Math.abs(q.x - k.x) < 0.7 && Math.abs(q.y + 3.42 - k.y) < 0.05))) {
      k.zgas = true; for (const q of mapa.ksztalty) { if (q.typ === 'rek' ? OPRAWY[q.n] && Math.hypot(q.x - k.x, q.z - k.z) < 0.3 && q.y > k.y - 0.3 && q.y < k.y + 2.2 : q.mat === 'swiatlo' && Math.abs((q.x0 + q.x1) / 2 - k.x) < 1 && Math.abs((q.z0 + q.z1) / 2 - k.z) < 1 && Math.abs(q.y0 - k.y) < 0.8) q.zgas = true; }
    }
    return mapa;
  };

  // z mapy dziennej robi wariant: światło, mgła, zapalone latarnie i okna. Bryły (ściany, przejścia) zostają te same.
  GRA.zPogoda = (mapa, pogoda) => {
    const p = GRA.jakaPogoda(mapa.id, pogoda); mapa.pogoda = p; mapa.warunki = GRA.POGODY[p]; if (p === 'dzien' || p === 'zlota') GRA.zgasLampy(mapa); if (p === 'dzien') return mapa; if (p === 'zlota') return zlota(mapa);
    const Z = (mapa.odmiany && mapa.odmiany[p]) || (p === 'noc' ? NOC : DESZCZ)[mapa.id], noc = p === 'noc'; mapa.niebo = Z.niebo; mapa.slonce = Z.slonce; mapa.swiatlo = Z.swiatlo; mapa.lampyMoc = Z.lampy;
    for (const k of mapa.ksztalty) if (k.typ === 'lampa' || k.typ === 'pochodnia') { k.zas = (k.zas || (k.typ === 'pochodnia' ? 6 : 5)) * Z.zas; if (k.typ === 'pochodnia') k.moc = 1.25; }
    const dod = [], lampa = (x, y, z, r, kolor, zas, moc, cicha) => dod.push({ typ: 'lampa', x, y, z, r, kolor, zas, moc, bez: cicha });
    for (const k of mapa.ksztalty) if (k.n === 'm_latarnia') lampa(k.x, k.y + 4.15, k.z, noc ? 1.7 : 1.2, 0xffc478, noc ? 13 : 9, noc ? 1.5 : 1); // latarnie uliczne
    if (mapa.id === 'miasto') { // część okien w kamienicach jest zapalona: marker w barwie (niebieski = 0) czyta shader, a przy niskich oknach pada światło na ulicę
      const los = GRA.losowy(41), mur = (x, y, z) => mapa.bryly.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1);
      for (const k of mapa.ksztalty) if (k.mat === 'okno' && los() < (noc ? 0.4 : 0.22)) { k.kolor = los() < 0.75 ? 0xffff00 : 0x80ff00; if (k.y0 > 5) continue; const x = (k.x0 + k.x1) / 2, y = (k.y0 + k.y1) / 2, z = (k.z0 + k.z1) / 2, os = k.x1 - k.x0 > k.z1 - k.z0; for (const s of [-0.75, 0.75]) { const a = os ? x : x + s, b = os ? z + s : z; if (!mur(a, y, b)) lampa(a, y, b, 0.4, 0xffc070, noc ? 5 : 3.5, noc ? 0.75 : 0.4, true); } }
    }
    mapa.ksztalty.push(...dod); mapa.swiatla = mapa.ksztalty.filter((k) => k.typ === 'lampa' || k.typ === 'pochodnia').map((k) => ({ x: k.x, y: k.y, z: k.z, r: (k.zas || 5) * 0.6 }));
    return mapa;
  };

  // Niskie słońce prosto w oczy: jaka część zwykłego zasięgu zostaje patrzącemu z punktu o na wroga (1 = nic nie przeszkadza, 0,6 = wróg na tle tarczy).
  // Kto stoi w cieniu ściany, tego słońce nie razi. Boty nigdy nie widzą przez to dalej niż w dzień.
  GRA.podSlonce = (s, o, wrog) => {
    if (s.mapa.pogoda !== 'zlota') return 1; const q = s.mapa.slonce, L = Math.hypot(q.x, q.y, q.z), dx = wrog.x - o.x, dy = wrog.y + 1.2 - o.y, dz = wrog.z - o.z, d = Math.hypot(dx, dy, dz) || 1, c = (dx * q.x + dy * q.y + dz * q.z) / (d * L); if (c < 0.80) return 1;
    return s.swiat.widac(o, { x: o.x + (q.x / L) * 90, y: o.y + (q.y / L) * 90, z: o.z + (q.z / L) * 90 }) ? 1 - 0.4 * Math.min(1, (c - 0.80) / 0.12) : 1;
  };
  // jak daleko dana postać widzi wroga w tych warunkach; podstawa = zwykły zasięg, oczy = skąd patrzy (tylko boty)
  GRA.zasiegWzroku = (s, wrog, podstawa, oczy) => {
    if (oczy && s.mapa.pogoda === 'zlota') { const z = podstawa * GRA.podSlonce(s, oczy, wrog); return wrog.ostStrzal !== undefined && s.czas - wrog.ostStrzal < 0.9 ? Math.max(z, Math.min(podstawa, 45)) : z; }
    const w = s.mapa.warunki; if (!w || !w.wzrok) return podstawa; const cien = Math.min(podstawa * w.wzrok, w.daleko);
    if (wrog.ostStrzal !== undefined && s.czas - wrog.ostStrzal < 0.9) return Math.max(cien, Math.min(podstawa, 45)); // błysk z lufy zdradza
    if (s.mapa.pogoda === 'noc') for (const q of s.mapa.swiatla) { const dx = q.x - wrog.x, dz = q.z - wrog.z, dy = q.y - wrog.y - 1; if (dx * dx + dy * dy + dz * dz < q.r * q.r) return Math.min(podstawa * 0.85, w.daleko * 1.35); } // stoi w świetle lampy
    return cien;
  };
})(typeof window !== 'undefined' ? window : globalThis);
