// POGODA I PORA DNIA: odmiany map (dzień, noc, deszcz). Ten plik działa też bez obrazu: mówi botom, jak daleko widać i słychać.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  // wzrok = jaką część zwykłej odległości widać, daleko = najwyżej tyle metrów, refleks = o ile wolniej ktoś zauważa wroga, kroki = z jak daleka je słychać
  GRA.POGODY = {
    dzien: { id: 'dzien', nazwa: 'Dzień', opis: 'jasno i sucho' },
    noc: { id: 'noc', nazwa: 'Noc', opis: 'księżyc, lampy i pochodnie', wzrok: 0.6, daleko: 30, refleks: 1.2, kroki: 1 },
    deszcz: { id: 'deszcz', nazwa: 'Deszcz', opis: 'mokro, szaro, gorzej słychać kroki', wzrok: 0.78, daleko: 42, refleks: 1.1, kroki: 0.65 },
  };
  GRA.POGODA_MAP = { zamek: ['dzien', 'noc'], miasto: ['dzien', 'noc', 'deszcz'], port: ['dzien', 'deszcz'], las: ['dzien'] };
  GRA.jakaPogoda = (mapa, p) => ((GRA.POGODA_MAP[mapa] || []).includes(p) ? p : 'dzien');

  const NOC = {
    zamek: { niebo: { mgla: 0x101a2c, mglaOd: 35, mglaDo: 170 }, slonce: { x: -26, y: 40, z: 30, kolor: 0x9fbcff, moc: 0.62 }, swiatlo: { gora: 0x6f8cc8, dol: 0x2a3346, moc: 0.62 }, lampy: 1.55, zas: 1.6 },
    miasto: { niebo: { mgla: 0x121a2a, mglaOd: 35, mglaDo: 170 }, slonce: { x: 24, y: 44, z: 30, kolor: 0x9fbcff, moc: 0.55 }, swiatlo: { gora: 0x6a84bc, dol: 0x2c3344, moc: 0.60 }, lampy: 1.75, zas: 1.35 },
  };
  const DESZCZ = {
    miasto: { niebo: { mgla: 0x87919a, mglaOd: 18, mglaDo: 150 }, slonce: { x: 24, y: 46, z: 30, kolor: 0xdfe8f0, moc: 0.35 }, swiatlo: { gora: 0xaab8c6, dol: 0x6c6a66, moc: 1.95 }, lampy: 1.5, zas: 1.15 },
    port: { niebo: { mgla: 0x7f8a94, mglaOd: 18, mglaDo: 190 }, slonce: { x: 14, y: 40, z: -30, kolor: 0xd8e2ec, moc: 0.35 }, swiatlo: { gora: 0xa2b2c2, dol: 0x64666a, moc: 2.35 }, lampy: 1.6, zas: 1.2 },
  };

  // z mapy dziennej robi wariant: światło, mgła, zapalone latarnie i okna. Bryły (ściany, przejścia) zostają te same.
  GRA.zPogoda = (mapa, pogoda) => {
    const p = GRA.jakaPogoda(mapa.id, pogoda); mapa.pogoda = p; mapa.warunki = GRA.POGODY[p]; if (p === 'dzien') return mapa;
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

  // jak daleko dana postać widzi wroga w tych warunkach; podstawa = zwykły zasięg
  GRA.zasiegWzroku = (s, wrog, podstawa) => {
    const w = s.mapa.warunki; if (!w || !w.wzrok) return podstawa; const cien = Math.min(podstawa * w.wzrok, w.daleko);
    if (wrog.ostStrzal !== undefined && s.czas - wrog.ostStrzal < 0.9) return Math.max(cien, Math.min(podstawa, 45)); // błysk z lufy zdradza
    if (s.mapa.pogoda === 'noc') for (const q of s.mapa.swiatla) { const dx = q.x - wrog.x, dz = q.z - wrog.z, dy = q.y - wrog.y - 1; if (dx * dx + dy * dy + dz * dz < q.r * q.r) return Math.min(podstawa * 0.85, w.daleko * 1.35); } // stoi w świetle lampy
    return cien;
  };
})(typeof window !== 'undefined' ? window : globalThis);
