// POLIGON: osobny plac do treningu (strzelnica i samouczek). Nie ma go na liście map, wchodzi się przez przyciski w menu.
// Stanowiska są na zachodzie (x = -28), tarcze ustawiają się na wschód od nich. Z boku plac do ćwiczeń: noże, granaty, bomba.
(function (G) {
  'use strict';
  const GRA = G.GRA, LADA = -28;
  GRA.dodajMape('poligon', 'Poligon', 'Plac treningowy', () => {
    const m = new GRA.Budowa(-0.5), NIE = { kolizja: false }, ST = { kolor: 0x7d868c }, ZO = { kolizja: false, kolor: 0xd8a83a };
    m.ziemia(-42, -22, 44, 24, 'ziemia', { sciany: 'beton', kolor: 0xb4a688 }).okolica(-42, -22, 44, 24, -0.05, 'trawa', 150);
    // ogrodzenie z betonowych płyt, na końcu toru wysoki wał, żeby kule nie leciały w świat
    for (const z of [-22, 23.7]) { m.b(-42, 0, z, 44, 2.7, z + 0.3, 'beton').b(-42, 2.7, z - 0.05, 44, 2.85, z + 0.35, 'beton', { kolor: 0x8c9094 }); for (let x = -42; x <= 44; x += 4.3) m.b(x - 0.14, 0, z - 0.08, x + 0.14, 2.95, z + 0.38, 'beton', { kolizja: false, kolor: 0x9aa0a2 }); }
    m.b(-42.3, 0, -22, -42, 2.7, 24, 'beton'); m.b(41, 0, -22, 44, 1.6, 24, 'trawa').b(42, 1.6, -22, 44, 3.2, 24, 'trawa').b(43, 3.2, -22, 44, 4.8, 24, 'trawa'); m.plot(-43, -23, 45, -21.95).plot(-43, 23.95, 45, 25).plot(-43, -23, -41.95, 25).plot(43.5, -23, 45, 25);
    // stanowiska: posadzka, dach na słupach, lada z przegrodami, tylna ściana
    m.b(-37.6, 0, -8.6, -27.6, 0.03, 8.6, 'beton', { kolizja: false }); m.b(-37.9, 3.25, -9, -27.2, 3.42, 9, 'deski', { spod: true, kolor: 0xb8a68c }).b(-38, 3.05, -9.1, -27.1, 3.27, -8.9, 'stal', NIE).b(-38, 3.05, 8.9, -27.1, 3.27, 9.1, 'stal', NIE).b(-27.3, 3.05, -9, -27.1, 3.27, 9, 'stal', ZO);
    for (const z of [-8.7, -2.9, 2.9, 8.7]) { m.c(-28.4, 0, z, 0.18, 3.25, 0.18, 'stal', ST); m.c(-37.4, 0, z, 0.18, 3.25, 0.18, 'stal', ST); }
    for (const [a, b] of [[-8.7, -3.4], [-2.4, 2.4], [3.4, 8.7]]) m.b(LADA - 0.3, 0.88, a, LADA + 0.3, 0.97, b, 'deski').b(LADA - 0.22, 0, a + 0.1, LADA + 0.22, 0.88, b - 0.1, 'deski', { kolor: 0xcdbb9c });
    for (const z of [-5.7, 5.7]) m.b(LADA - 0.32, 0.97, z - 0.03, LADA + 0.32, 1.55, z + 0.03, 'deski', { kolor: 0xa08a68 });
    m.b(-37.9, 0, -8.9, -37.65, 3.2, 8.9, 'blacha', { kolor: 0x7d8c94 }).wyp('warsztat', -37.6, 0, -5.6, 1, { w: 2.4 }).wyp('regal', -37.6, 0, 6, 1, { w: 1.6 }).gasnica(-37.64, 0.9, 3.2, 1); for (const z of [-5.7, 0, 5.7]) m.jarzeniowka(-32.5, 3.24, z, 1);
    m.wyp('lawka', -36.9, 0, 0, 1).skrzynia(-37, 0, -8, 0.9).beczka(-36.9, 0, 8.2, 0x3a6a9a);
    // linie co 10 m i niskie wały po bokach toru
    for (const d of [10, 20, 30, 40, 50, 60]) m.b(LADA + d - 0.09, 0, -8.6, LADA + d + 0.09, 0.012, 8.6, 'beton', { kolizja: false, kolor: 0xf0ece0 });
    m.b(-26, 0, -9.9, 40, 0.5, -9.3, 'deski', { kolor: 0x9a8668 }); m.b(-14, 0, 9.3, 40, 0.5, 9.9, 'deski', { kolor: 0x9a8668 });
    // szyny dla ruchomych tarcz
    for (const t of GRA.TARCZE.strzelnica) if (t.do) { m.b(t.x - 0.16, 0, Math.min(t.z, t.do) - 0.5, t.x - 0.1, 0.06, Math.max(t.z, t.do) + 0.5, 'stal', NIE).b(t.x + 0.1, 0, Math.min(t.z, t.do) - 0.5, t.x + 0.16, 0.06, Math.max(t.z, t.do) + 0.5, 'stal', NIE); }
    // plac z boku: murek do ćwiczenia granatów i kąt z workami
    m.b(-16.6, 0, 11.4, -16.1, 1.05, 18.6, 'beton', { kolor: 0xa8a498 }).b(-8.4, 0, 11.4, -7.9, 1.8, 18.6, 'beton', { kolor: 0xa8a498 }).b(-16.6, 0, 18.6, -7.9, 1.8, 19.1, 'beton', { kolor: 0xa8a498 }); m.wyp('worki', -18.4, 0, 21.6, 0).wyp('worki', -28.8, 0, 22.4, 0);
    // tło: kontenery i skrzynie za torem oraz wieża obserwacyjna
    for (const [x, z, k] of [[6, 18, 0x64886c], [14, 19.5, 0x54789c], [24, 17.5, 0xb89054], [4, -17, 0xa8604c], [16, -18.5, 0x8c9294], [30, -16.5, 0x5a8488]]) { m.c(x, 0, z, 6, 2.6, 2.4, 'kontener', { kolor: k }); for (const e of [-3, 3]) for (const b of [-1.2, 1.2]) m.c(x + e, 0, z + b, 0.16, 2.64, 0.16, 'stal', { kolizja: false, kolor: 0x5a6064 }); }
    m.c(24, 2.6, 17.5, 6, 2.6, 2.4, 'kontener', { kolor: 0xa8604c }); for (const a of [-1, 1]) for (const b of [-1, 1]) m.c(-20 + a, 0, -16 + b, 0.2, 5, 0.2, 'deski'); m.c(-20, 4, -16, 2.6, 0.18, 2.6, 'deski', { spod: true }).c(-20, 6.6, -16, 3, 0.14, 3, 'blacha', { spod: true }); for (const a of [-1.2, 1.2]) { m.c(-20 + a, 4.18, -16, 0.08, 0.9, 2.5, 'deski').c(-20, 4.18, -16 + a, 2.5, 0.9, 0.08, 'deski'); for (const b of [-1.2, 1.2]) m.c(-20 + a, 4.18, -16 + b, 0.12, 2.45, 0.12, 'deski'); }
    m.skrzynia(-8, 0, -14, 1.3).skrzynia(-6.6, 0, -14.4, 1.2).beczka(-9.6, 0, -13.4).beczka(-38.5, 0, 20.5, 0x3a6a9a).beczka(-39.3, 0, 20.1);
    m.pkt(-34, 0, 0).pkt(-33, 0, 14).pkt(-24, 0, 16).pkt(-20, 0, 0).pkt(0, 0, 0).pkt(20, 0, 0).pkt(-32, 0, -14);
    return {
      dno: -0.5, bryly: m.bryly, szyby: m.szyby, grupy: m.grupy, zapasy: m.zapasy, strefa: () => null, ksztalty: m.ksztalty, punkty: m.punkty, granice: { x0: -42, x1: 44, z0: -22, z1: 24, maxY: 6 }, starty: { A: [[-31, 0], [-31, 0], [-31, 0]], B: [[30, 0], [30, 2], [30, -2]] },
      nieboZ: 'miasto', niebo: { mgla: 0xd4dce2, mglaOd: 70, mglaDo: 260 }, slonce: { x: -30, y: 46, z: 22, kolor: 0xfff0d6, moc: 2.4 }, swiatlo: { gora: 0xc8d8ea, dol: 0x8c867c, moc: 1.75 }, tlo: 'wiatr', mapaTlo: '#6d675d',
    };
  });
  GRA.LISTA_MAP.pop(); // plac treningowy nie jest mapą do meczu

  // Tarcze: x, z; do: drugi koniec szyny (z), v: prędkość; kat: w którą stronę patrzy manekin; bez kata = tarcza zwrócona do stanowisk
  GRA.TARCZE = {
    strzelnica: [
      { x: -20, z: -4.6 }, { x: -20, z: 1.2 }, { x: -13, z: -1.8 }, { x: -13, z: 5.2 }, { x: -3, z: -6.4 }, { x: -3, z: 2.6 }, { x: 12, z: -2.6 }, { x: 12, z: 6.6 }, { x: 32, z: -4.4 }, { x: 32, z: 3.4 },
      { x: -16.5, z: -6.5, do: 6.5, v: 1.7 }, { x: 4, z: 7, do: -7, v: 2.4 }, { x: 22, z: -7.2, do: 7.2, v: 3 },
      { x: -30, z: 15, kat: 0, rodzaj: 'manekin' }, { x: -26, z: 13, kat: Math.PI / 2, rodzaj: 'manekin' }, { x: -13.4, z: 13.4, dol: true }, { x: -12, z: 15.4, dol: true }, { x: -13.8, z: 16.8, dol: true },
    ],
    samouczek: [
      { x: -20, z: 4, krok: 'rozgladanie' }, { x: -33, z: 19, krok: 'rozgladanie', kat: 0.3 },
      { x: -17, z: 8.6, krok: 'strzal' }, { x: -17.6, z: 10.6, krok: 'strzal' }, { x: -13, z: 6, krok: 'strzal' }, { x: 10, z: 3, krok: 'celowanie' },
      { x: -13.4, z: 13.4, krok: 'granat' }, { x: -12, z: 15.4, krok: 'granat' }, { x: -13.8, z: 16.8, krok: 'granat' }, { x: -21, z: 13, krok: 'noz', kat: -Math.PI / 2, rodzaj: 'manekin' },
    ],
  };
  GRA.PLAC = { kolo: { x: -25.5, z: 10.8, r: 1.3 }, dolek: { x: -13, z: 15 }, bomba: { x: -34, z: 14.5, nazwa: 'przy ogrodzeniu' }, kolega: { x: -37.5, z: 11.5 } };
})(typeof window !== 'undefined' ? window : globalThis);
