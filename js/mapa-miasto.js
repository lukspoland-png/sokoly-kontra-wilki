// MIASTO: rynek z fontanną i przejściem podziemnym, sklep z balkonem, kawiarnia z dachem do chodzenia, podwórka i bramy.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  GRA.dodajMape('miasto', 'Miasto', 'Rynek, sklepy z wnętrzami, podwórka, dachy i przejście podziemne', () => {
    const D = -3.2, m = new GRA.Budowa(D), NIE = { kolizja: false }, los = GRA.losowy(77);
    // --- jezdnia i przejście podziemne pod rynkiem
    m.ziemia(-52, -38, 52, 38, 'asfalt', {
      sciany: 'beton', podloga: 'chodnik', kolorPod: 0xd4d2cc,
      dziury: [[-21.4, -1.5, -16, 1.5], [16, -1.5, 21.4, 1.5]], pod: [[-16, -1.7, -6, 1.7], [6, -1.7, 16, 1.7], [-6, -4.4, 6, 4.4]],
    });
    const chod = (a, b, c, d) => m.b(a, -0.2, b, c, 0.07, d, 'chodnik');
    m.b(-6, 0, -4.4, 6, 0.07, 4.4, 'chodnik').b(-15.8, 0, -1.7, -6, 0.07, 1.7, 'chodnik').b(6, 0, -1.7, 15.8, 0.07, 1.7, 'chodnik');
    chod(-15.8, -8, -6, -1.7); chod(-15.8, 1.7, -6, 8); chod(6, -8, 15.8, -1.7); chod(6, 1.7, 15.8, 8); chod(-6, -8, 6, -4.4); chod(-6, 4.4, 6, 8);
    const kolory = [0xe8c48a, 0xd98f6a, 0xb8c8a0, 0xe0d8c8, 0xa8b8cc, 0xd8a8a0, 0xf0dcae, 0xc4a890], okien = [0x4f7a5a, 0, 0x7a4a38]; let nrS = 0;
    const szyld = (os, zn, p, c, y) => m.k('szyld', { os, zn, x: os === 'x' ? p : c, z: os === 'x' ? c : p, y: y || 2.66, w: 2.3, h: 0.56, nr: nrS++ });
    // okno na ścianie: framuga, szyba, parapet, okiennice
    const okno = (os, zn, p, c, y, w, h, okien_) => {
      const d = 0.07 * zn, q = (r, e, a, b, mat, kol, P) => { const o = { kolizja: false, uv: 'cale', kolor: kol }, s = P === undefined ? p : P; if (os === 'x') m.b(s - r, a, c, s + r, b, c + e, mat, o); else m.b(c, a, s - r, c + e, b, s + r, mat, o); };
      q(w + 0.13, d, y - 0.13, y + h + 0.13, 'beton', 0xf4efe6); q(w, d * 1.5, y, y + h, 'okno'); q(w + 0.2, d * 3.4, y - 0.2, y - 0.1, 'beton', 0xe4ded2);
      if (okien_) for (const e of [-1, 1]) q(0.21, d * 1.2, y, y + h, 'okiennica', okien_, p + e * (w + 0.36));
    };
    const drzwi = (os, zn, p, c) => { const o = { kolizja: false, uv: 'cale' }, d = 0.14 * zn; if (os === 'x') m.b(p - 0.9, 0, c, p + 0.9, 2.55, c + d * 0.82, 'beton', { kolizja: false, kolor: 0xf0eae0 }).b(p - 0.75, 0, c, p + 0.75, 2.4, c + d, 'drzwi', o); else m.b(c, 0, p - 0.9, c + d * 0.82, 2.55, p + 0.9, 'beton', { kolizja: false, kolor: 0xf0eae0 }).b(c, 0, p - 0.75, c + d, 2.4, p + 0.75, 'drzwi', o); };
    const okna = (os, zn, a0, a1, c, y0, y1, zDrzwiami) => { const n = Math.max(1, Math.floor((a1 - a0) / 2.6)), k = (a1 - a0) / n, ok = okien[(Math.abs(a0) * 10 | 0) % 3]; for (let i = 0; i < n; i++) for (let y = y0; y + 1.7 < y1; y += 3.1) { const p = a0 + (i + 0.5) * k; if (zDrzwiami && y === y0 && i === (n >> 1)) { drzwi(os, zn, p, c); szyld(os, zn, p, c); } else okno(os, zn, p, c, y, 0.6, 1.7, y > y0 && ok); } };
    // obramowania prawdziwych otworów (okna, drzwi) na zewnątrz ściany
    const rama = (os, c, zn, dol, gora) => { const o = { kolizja: false, kolor: 0xf4efe6 }, q = (a, b, y0, y1) => (os === 'x' ? m.b(a, y0, c, b, y1, c + 0.07 * zn, 'beton', o) : m.b(c, y0, a, c + 0.07 * zn, y1, b, 'beton', o)); [[dol, 0], [gora, 3.25]].forEach(([L, y]) => { for (const [a, b, y0, y1] of L) { q(a - 0.16, a, y + y0 - (y0 ? 0.14 : 0), y + y1 + 0.16); q(b, b + 0.16, y + y0 - (y0 ? 0.14 : 0), y + y1 + 0.16); q(a, b, y + y1, y + y1 + 0.16); if (y0) q(a, b, y + y0 - 0.14, y + y0); } }); };
    m.okolica(-52, -38, 52, 38, -0.12, 'asfalt');
    // --- kamienice dookoła (tło)
    const rzad = (os, a0, a1, c0, c1, zn) => {
      let a = a0; while (a < a1 - 0.1) {
        let s = los.zakres(9, 14); if (a1 - a - s < 8) s = a1 - a; const h = los.zakres(9.5, 15), kol = los.z(kolory), q = los() < 0.35 ? 'cegla' : 'tynk', e = Math.min(s, 9) * 0.32;
        if (os === 'x') m.b(a, 0, c0, a + s, h, c1, q, { kolor: kol }).b(a, h, c0, a + s, h + 0.35, c1 + 0.25 * zn, 'beton', NIE).b(a, 3.95, c1, a + s, 4.15, c1 + 0.12 * zn, 'beton', NIE).b(a, 0, c1, a + s, 0.7, c1 + 0.1 * zn, 'beton', NIE).k('dach', { x0: a, x1: a + s, z0: Math.min(c0, c1), z1: Math.max(c0, c1), y: h + 0.35, h: e, mat: los() < 0.6 ? 'dachowka' : 'lupek' });
        else m.b(c0, 0, a, c1, h, a + s, q, { kolor: kol }).b(c0, h, a, c1 + 0.25 * zn, h + 0.35, a + s, 'beton', NIE).b(c1, 3.95, a, c1 + 0.12 * zn, 4.15, a + s, 'beton', NIE).b(c1, 0, a, c1 + 0.1 * zn, 0.7, a + s, 'beton', NIE);
        okna(os, zn, a + 0.4, a + s - 0.4, c1, 1.3, h, true);
        for (let i = 0; i < 2; i++) { const p = a + s * (0.25 + 0.5 * i); if (os === 'x') m.c(p, h + 0.3, (c0 + c1) / 2 - zn, 0.7, e + 0.9, 0.7, 'cegla', NIE); else m.c((c0 + c1) / 2, h + 0.3, p, 0.7, 1.3, 0.7, 'cegla', NIE); }
        a += s;
      }
    };
    rzad('x', -49, 49, -42, -34, 1); rzad('x', -49, 49, 42, 34, -1); rzad('z', -34, 34, -56, -48, 1); rzad('z', -34, 34, 56, 48, -1);
    const auto = (x, z, os, kol) => {
      const cc = (dx, y, dz, w, h, d, mat) => (os === 'x' ? m.c(x + dx, y, z + dz, w, h, d, mat, { widok: false }) : m.c(x + dz, y, z + dx, d, h, w, mat, { widok: false }));
      cc(0, 0.32, 0, 4.2, 0.55, 1.8, 'lakier'); cc(0, 0, 0, 3.8, 0.32, 1.7, 'metal'); cc(-0.15, 0.87, 0, 2.3, 0.55, 1.6, 'szyba'); cc(-0.15, 1.42, 0, 2.1, 0.08, 1.56, 'lakier'); m.k('model', { n: 'm_auto', x, y: 0, z, h: 1.5, ry: os === 'x' ? Math.PI / 2 : 0, kolor: kol });
    };
    const latarnia = (x, z) => m.c(x, 0, z, 0.24, 4.5, 0.24, 'metal', { widok: false }).k('model', { n: 'm_latarnia', x, y: 0, z, h: 4.7, ry: 0 });
    // --- fontanna nad przejściem
    m.c(0, 0, 0, 5, 0.6, 5, 'kamien', { widok: false }).k('walec', { x: 0, y: 0, z: 0, r0: 2.8, r1: 2.7, h: 0.6, seg: 24, mat: 'kamien' }).k('walec', { x: 0, y: 0.5, z: 0, r0: 2.45, r1: 2.45, h: 0.13, seg: 24, mat: 'woda' });
    m.c(0, 0.6, 0, 1.3, 2.6, 1.3, 'kamien').k('walec', { x: 0, y: 3.2, z: 0, r0: 0.5, r1: 1.2, h: 0.4, seg: 18, mat: 'kamien' }).k('walec', { x: 0, y: 1.5, z: 0, r0: 0.7, r1: 1.5, h: 0.35, seg: 18, mat: 'kamien' }).k('posag', { x: 0, y: 3.6, z: 0 });
    for (const [x, z] of [[-4, 0], [4, 0]]) m.c(x, D, z, 0.6, 2.8, 0.6, 'beton', { mapka: false }); for (const x of [-3, 0, 3]) for (const z of [-2.6, 2.6]) m.c(x, -0.52, z, 1.3, 0.05, 0.14, 'swiatlo', { kolizja: false, kolor: 0xfff2d0 }).lampa(x, -0.62, z, 1.1, 0xffe6b0);

    m.oba('obrot', () => {
      const w1 = m.T ? -1 : 1, bal = { kolor: 0xd8d4cc };
      // zejście do przejścia: schody, murki, tablica
      m.schody(-16.1, 0, 'x-', 3, D, 0, 'beton').b(-21.4, 0, -1.9, -15.6, 1, -1.5, 'beton', bal).b(-21.4, 0, 1.5, -15.6, 1, 1.9, 'beton', bal).b(-16, 0, -1.5, -15.6, 1, 1.5, 'beton', bal);
      for (const x of [-13.5, -9]) m.c(x, -0.52, 0, 0.14, 0.05, 1.3, 'swiatlo', { kolizja: false, kolor: 0xfff2d0 }).lampa(x, -0.62, 0, 1, 0xffe6b0);
      m.b(-5.9, D + 0.9, -4.36, -1.6, D + 2.3, -4.28, 'szyba', { kolizja: false, kolor: 0xb8c8d0 }).b(1.6, D + 0.9, -4.36, 5.9, D + 2.3, -4.28, 'szyba', { kolizja: false, kolor: 0xb8c8d0 }).b(-1.2, D, -4.38, 1.2, D + 2.3, -4.28, 'drzwi', { kolizja: false, uv: 'cale' }).c(-4.6, D, -3.5, 1.6, 0.9, 0.7, 'metal', { kolor: 0x6a7a88, mapka: false }).k('szyld', { os: 'x', zn: 1, x: -3.7, z: -4.3, y: D + 2.36, w: 2.1, h: 0.4, nr: nrS++ }).k('model', { n: 'm_kosz', x: 5, y: D, z: -3.6, h: 1, ry: 2 });

      // ===== SKLEP: dwa piętra, balkon od strony rynku (x -25..-9, z -22..-9)
      const kol = w1 > 0 ? 0xeed4aa : 0xb4c6d0, T = { kolor: kol }, mur = (os, a, b, c, dol, gora, wyrwy) => { const Q = Object.assign({ szyby: 1 }, T); m.sciana(os, a, b, c, 0.5, 0, 3.25, 'tynk', dol, Object.assign({ wyrwy }, Q)).sciana(os, a, b, c, 0.5, 3.25, 3.25, 'tynk', gora, Q); for (const g of gora) if (g[2]) { const p = (g[0] + g[1]) / 2, d = g[1] - g[0] + 0.3; if (os === 'x') m.c(p, 3.25 + g[2] - 0.12, c, d, 0.12, 0.7, 'beton', NIE); else m.c(c, 3.25 + g[2] - 0.12, p, 0.7, 0.12, d, 'beton', NIE); } };
      mur('x', -25, -9, -9.25, [[-18.3, -15.7, 0, 2.6], [-24, -20.4, 0.9, 2.5], [-13.6, -10.2, 0.9, 2.5]], [[-18, -16.2, 0, 2.4], [-23.4, -21.6, 1, 2.3], [-12.6, -10.8, 1, 2.3]]);
      mur('x', -25, -9, -21.75, [[-13.4, -11.2, 0, 2.6]], [[-19, -17.2, 1, 2.3], [-13.4, -11.6, 1, 2.3]], [[-16.9, -15.1, 2.4]]);
      mur('z', -21.5, -9.5, -24.75, [[-17.4, -15, 0, 2.6]], [[-13.6, -11.8, 1, 2.3]], [[-12.9, -11.1, 2.4]]); mur('z', -21.5, -9.5, -9.25, [[-18.6, -16.2, 0, 2.6]], [[-17.6, -15.8, 1, 2.3], [-12.6, -10.8, 1, 2.3]], [[-14, -12.2, 2.4]]);
      // strop z otworem na schody, schody wzdłuż tylnej ściany
      const pod = { kolor: 0xe6d2b4, spod: true };
      m.b(-24.5, -0.1, -21.5, -9.5, 0.06, -9.5, 'deski', { kolor: 0xc8a880, mapka: false }).b(9.5, -0.1, -21.5, 23.5, 0.06, -9.5, 'deski', { kolor: 0xa88058, mapka: false });
      rama('x', -9, 1, [[-18.3, -15.7, 0, 2.6], [-24, -20.4, 0.9, 2.5], [-13.6, -10.2, 0.9, 2.5]], [[-18, -16.2, 0, 2.4], [-23.4, -21.6, 1, 2.3], [-12.6, -10.8, 1, 2.3]]); rama('x', -22, -1, [[-13.4, -11.2, 0, 2.6]], [[-19, -17.2, 1, 2.3], [-13.4, -11.6, 1, 2.3]]); rama('z', -25, -1, [[-17.4, -15, 0, 2.6]], [[-13.6, -11.8, 1, 2.3]]); rama('z', -9, 1, [[-18.6, -16.2, 0, 2.6]], [[-17.6, -15.8, 1, 2.3], [-12.6, -10.8, 1, 2.3]]);
      rama('x', -9, 1, [[13, 15.6, 0, 2.6], [9.9, 12.2, 0.8, 2.5], [17, 22.6, 0.8, 2.5]], [[11, 12.8, 1, 2.3], [15.6, 17.4, 1, 2.3], [20.2, 22, 1, 2.3]]); rama('x', -22, -1, [[18.4, 20.8, 0, 2.6]], [[11, 12.8, 1, 2.3], [16, 17.8, 1, 2.3]]); rama('z', 9, -1, [[-18.6, -16.2, 0, 2.6]], [[-14, -12.2, 1, 2.3]]); rama('z', 24, 1, [[-12.6, -10.6, 0.9, 2.4]], [[-16.8, -15, 0, 2.4], [-12, -10.4, 1, 2.3]]);
      for (const [a, b] of [[-25, -9], [9, 24]]) m.b(a, 3.1, -9, b, 3.3, -8.86, 'beton', NIE).b(a, 3.1, -22.14, b, 3.3, -22, 'beton', NIE).b(a, 0, -9, a + 0.35, 6.5, -8.93, 'beton', NIE).b(b - 0.35, 0, -9, b, 6.5, -8.93, 'beton', NIE);
      m.b(-24.5, 3, -19.4, -9.5, 3.25, -9.5, 'deski', pod).b(-17.4, 3, -21.5, -9.5, 3.25, -19.4, 'deski', pod).b(-24.5, 3, -21.5, -22.8, 3.25, -19.4, 'deski', pod);
      m.schody(-22.6, -20.5, 'x+', 1.9, 0, 3.25, 'deski').porecz(-22.6, -19.45, -17, -19.45, 3.25, 0xd8b890, 'bale');
      m.b(-25.2, 6.5, -22.2, -8.8, 6.8, -8.8, 'beton', { spod: true }).k('dach', { x0: -25.5, x1: -8.5, z0: -22.5, z1: -8.5, y: 6.8, h: 3.4, mat: w1 > 0 ? 'dachowka' : 'lupek' });
      // lada, regały, towar
      m.kruche('drewno', () => m.b(-22.6, 0, -13.4, -21.8, 1.05, -10.6, 'deski', { kolor: 0xa07850 })).b(-22.7, 1.05, -13.5, -21.7, 1.12, -10.5, 'beton', { kolizja: false, kolor: 0xe8e2d8 }).k('model', { n: 'm_skrzynkap', x: -22.2, y: 1.12, z: -11.4, h: 0.22, ry: 0.2 });
      for (const z of [-12.2, -15.2]) m.kruche('drewno', () => { m.rzecz('m_regal', -13.4, 0, z, 2.4, 2, 0.62); for (const x of [-14, -12.9]) m.k('model', { n: 'm_skrzynkap', x, y: 0.52, z, h: 0.2, ry: 0 }).k('model', { n: 'm_paka', x, y: 1.02, z, h: 0.2, ry: 1.57 }); });
      m.skrzynia(-10.3, 0, -20.6, 1.1).skrzynia(-10.3, 3.25, -14.2, 1).skrzynia(-20.4, 3.25, -12.4, 1.1).kruche('drewno', () => m.c(-23.4, 3.25, -16.2, 1.6, 0.85, 1, 'deski', { widok: false }).k('model', { n: 'm_skrzynka', x: -23.4, y: 3.25, z: -16.2, w: 1.6, h: 0.85, d: 1 })).mebel(-15, 3.25, -17, 1.8, 0.78, 1, 'deski', { kolor: 0xb08858 });
      // balkon i markiza
      m.b(-20.4, 3, -9, -13.8, 3.25, -7.3, 'beton', { spod: true, kolor: 0xe8e4dc }).porecz(-20.36, -7.36, -13.84, -7.36, 3.25, 0x22262a).porecz(-20.36, -9, -20.36, -7.36, 3.25, 0x22262a).porecz(-13.84, -9, -13.84, -7.36, 3.25, 0x22262a); for (const x of [-20, -14.2]) m.b(x - 0.12, 2.4, -9, x + 0.12, 3, -7.7, 'beton', NIE);
      m.k('plachta', { x0: -24.4, x1: -20.6, z0: -9, z1: -7.5, y0: 2.95, y1: 2.6, kolor: 0xb03838 }).k('plachta', { x0: -13.7, x1: -9.8, z0: -9, z1: -7.5, y0: 2.95, y1: 2.6, kolor: 0xb03838 }); szyld('x', 1, -17, -9, 2.42);

      // ===== KAWIARNIA: sala, piętro i płaski dach z tarasem (x 9..24, z -22..-9)
      const kk = { kolor: w1 > 0 ? 0xc88870 : 0xd8c890 }, C = 'cegla', kks = Object.assign({ szyby: 1 }, kk), scC = (os, a, b, c, dol, gora, wyrwy) => m.sciana(os, a, b, c, 0.5, 0, 3.25, C, dol, Object.assign({ wyrwy }, kks)).sciana(os, a, b, c, 0.5, 3.25, 3.25, C, gora, kks);
      scC('x', 9, 24, -9.25, [[13, 15.6, 0, 2.6], [9.9, 12.2, 0.8, 2.5], [17, 22.6, 0.8, 2.5]], [[11, 12.8, 1, 2.3], [15.6, 17.4, 1, 2.3], [20.2, 22, 1, 2.3]]);
      scC('x', 9, 24, -21.75, [[18.4, 20.8, 0, 2.6]], [[11, 12.8, 1, 2.3], [16, 17.8, 1, 2.3]], [[15.7, 17.4, 2.4]]); scC('z', -21.5, -9.5, 9.25, [[-18.6, -16.2, 0, 2.6]], [[-14, -12.2, 1, 2.3]], [[-14.2, -12.4, 2.4]]); scC('z', -21.5, -9.5, 23.75, [[-12.6, -10.6, 0.9, 2.4]], [[-16.8, -15, 0, 2.4], [-12, -10.4, 1, 2.3]]);
      m.b(9.5, 3, -19.4, 23.5, 3.25, -9.5, 'deski', pod).b(15.1, 3, -21.5, 23.5, 3.25, -19.4, 'deski', pod).b(9.5, 3, -21.5, 9.9, 3.25, -19.4, 'deski', pod);
      m.schody(9.9, -20.5, 'x+', 1.9, 0, 3.25, 'deski').porecz(9.9, -19.45, 15, -19.45, 3.25, 0xd8b890, 'bale');
      // schody zewnętrzne: ulica -> piętro -> dach
      m.schody(25.1, -9.9, 'z-', 1.8, 0, 3.25, 'metal', { azur: true, kolor: 0x54585c }).b(24, 3.05, -17.4, 26, 3.25, -15.1, 'metal', { spod: true, kolor: 0x54585c }).schody(25.1, -17.3, 'z-', 1.8, 3.25, 6.5, 'metal', { azur: true, kolor: 0x54585c }).b(24, 6.3, -24.4, 26, 6.5, -22.4, 'metal', { spod: true, kolor: 0x54585c }).b(22, 6.3, -24.4, 24, 6.5, -21.9, 'metal', { spod: true, kolor: 0x54585c });
      m.porecz(26, -24.4, 26, -22.5, 6.5, 0x3a3e42, 'metal').porecz(26, -17.4, 26, -15.1, 3.25, 0x3a3e42).poreczSkos([25.96, 0, -9.9], [25.96, 3.25, -15.1], 0x3a3e42).poreczSkos([25.96, 3.25, -17.3], [25.96, 6.5, -22.5], 0x3a3e42).porecz(22, -24.4, 26, -24.4, 6.5, 0x3a3e42).porecz(22, -24.4, 22, -22.3, 6.5, 0x3a3e42).porecz(24.05, -21.8, 24.05, -17.6, 6.5, 0x3a3e42);
      for (const [x, z] of [[26, -15.1], [26, -17.4], [26, -24.3], [22.1, -24.3], [24.1, -24.3]]) m.k('pret', { a: [x, 0, z], b: [x, z < -20 ? 6.4 : 3.2, z], r: 0.06, mat: 'metal', kolor: 0x44484c }); m.plot(25.98, -24.4, 26.05, -10, 6.5);
      m.b(9, 6.25, -22, 24, 6.5, -9, 'beton', { spod: true, kolor: 0x9a968e }).b(9, 6.5, -9.3, 24, 7.35, -9, C, kk).b(9, 6.5, -22, 21.9, 7.35, -21.7, C, kk).b(9, 6.5, -21.7, 9.3, 7.35, -9.3, C, kk).b(23.7, 6.5, -21.7, 24, 7.35, -9.3, C, kk).b(21.9, 6.5, -22, 24, 6.52, -21.7, 'beton');
      m.c(12.6, 6.5, -13, 1.6, 1.5, 1.6, C, kk).c(12.6, 8, -13, 1.8, 0.14, 1.8, 'beton', NIE).c(17.8, 6.5, -17.6, 2.2, 1.1, 1.2, 'metal', { kolor: 0xb8bcc0 }).c(20.6, 6.5, -12.2, 1.2, 1, 1.2, 'metal', { kolor: 0xb0b4b8 }).k('pret', { a: [15.2, 6.5, -20], b: [15.2, 10.2, -20], r: 0.035, mat: 'metal' }).k('pret', { a: [14.4, 9.7, -20], b: [16, 9.7, -20], r: 0.02, mat: 'metal' }).k('pret', { a: [14.6, 9.2, -20], b: [15.8, 9.2, -20], r: 0.02, mat: 'metal' });
      // wnętrze kawiarni: bar, stoliki
      for (const [a, b] of [[-19.6, -16.9], [-16.9, -14.2]]) m.kruche('drewno', () => m.b(20.4, 0, a, 21.2, 1.1, b, 'deski', { kolor: 0x7a5236 }).b(20.3, 1.1, a - (a < -19 ? 0.1 : 0), 21.3, 1.17, b + (b > -15 ? 0.1 : 0), 'beton', { kolizja: false, kolor: 0x4a4642 })); m.wyp('regal', 23.5, 0, -18.2, 3, { w: 2.3, towar: 'sloiki', kolor: 0x7a5a42 }).wyp('regal', 23.5, 0, -15.7, 3, { w: 2.3, towar: 'sloiki', kolor: 0x7a5a42 }); const stol = (x, z, y) => m.kruche('drewno', () => stol_(x, z, y)), stol_ = (x, z, y) => { m.c(x, y, z, 0.9, 0.76, 0.9, 'deski', { widok: false, mapka: false }).k('walec', { x, y: y + 0.72, z, r0: 0.5, r1: 0.5, h: 0.05, seg: 16, mat: 'deski', kolor: 0xc09468 }).k('pret', { a: [x, y, z], b: [x, y + 0.72, z], r: 0.045, mat: 'metal', kolor: 0x2a2a2c }).k('walec', { x, y, z, r0: 0.28, r1: 0.2, h: 0.04, seg: 12, mat: 'metal', kolor: 0x2a2a2c }); for (const [a, b] of [[0.75, 0.1], [-0.7, -0.2]]) { m.c(x + a, y + 0.42, z + b, 0.4, 0.05, 0.4, 'deski', { kolizja: false, kolor: 0xa87848 }).c(x + a + Math.sign(a) * 0.19, y + 0.45, z + b, 0.05, 0.45, 0.4, 'deski', { kolizja: false, kolor: 0xa87848 }); for (const p of [-0.16, 0.16]) for (const r of [-0.16, 0.16]) m.k('pret', { a: [x + a + p, y, z + b + r], b: [x + a + p, y + 0.42, z + b + r], r: 0.018, mat: 'metal', kolor: 0x2a2a2c }); } };
      stol(12, -12.4, 0); stol(17.6, -11.8, 0); stol(13, -16.4, 0); stol(17.4, -15.4, 0); stol(12.4, -12, 3.25); stol(18.6, -12, 3.25); m.skrzynia(22.4, 3.25, -19.8, 1).mebel(15.6, 3.25, -15.6, 3, 1.1, 0.4, 'deski', { kolor: 0x8a6a48 });
      m.k('plachta', { x0: 16.6, x1: 23, z0: -9, z1: -7.3, y0: 2.95, y1: 2.6, kolor: 0x2f6a4a }).k('plachta', { x0: 9.4, x1: 12.6, z0: -9, z1: -7.3, y0: 2.95, y1: 2.6, kolor: 0x2f6a4a }); szyld('x', 1, 14.3, -9); stol(18, -7, 0.07); stol(21.4, -6.6, 0);
      for (const y of [4.3]) for (const p of [-19.4]) okno('z', 1, p, 24, y, 0.6, 1.6, 0x4f7a5a);

      // ===== PODEST między domami i podwórko za nim
      m.b(-6, 0, -20, 6, 2.5, -12, 'beton', { kolor: 0xc4beb2 }).wyp('lawka', -3.6, 2.5, -16, 1).wyp('lawka', 3.6, 2.5, -16, 3).donica(-5.2, 2.5, -19, 1.2).donica(5.2, 2.5, -13, 1.2).schody(-4.5, -8, 'z-', 2.8, 0, 2.5, 'beton').schody(4.5, -24, 'z+', 2.8, 0, 2.5, 'beton');
      for (const q of [[-3, -12.3, 0, -12], [0, -12.3, 3, -12], [3, -12.3, 6, -12], [-6, -20, -3, -19.7], [-3, -20, 0, -19.7], [0, -20, 3, -19.7], [-6, -19.7, -5.7, -17], [-6, -17, -5.7, -14.5], [-6, -14.5, -5.7, -12], [5.7, -19.7, 6, -17], [5.7, -17, 6, -14.7], [5.7, -14.7, 6, -12.3]]) m.kruche('mur', () => m.b(q[0], 2.5, q[1], q[2], 3.4, q[3], 'beton', bal));
      m.c(0, 2.5, -16, 2.6, 0.7, 1.3, 'kamien').c(0, 3.2, -16, 2.2, 0.7, 1, 'liscie', { widok: false, ruch: false, kule: false, mapka: false }).k('krzak', { x: -0.6, y: 3.05, z: -16, r: 0.62 }).k('krzak', { x: 0.6, y: 3.05, z: -16, r: 0.62 });

      // ===== PODWÓRKO w narożniku (x -46..-29, z -33..-13): murek z bramami, komórki, trzepak, drzewo
      const Cg = { kolor: 0xb89a88 }, Cz = 0x9a8274; m.sciana('x', -48, -29, -13, 0.4, 0, 2.8, C, [[-35, -31.6, 0, 2.8], [-45.6, -43.4, 0, 2.3]], Object.assign({ wyrwy: [[-42.6, -40.4, 2.8, C, Cz], [-38.6, -36.4, 2.8, C, Cz]] }, Cg)).sciana('z', -34, -13, -29, 0.4, 0, 2.8, C, [[-32.4, -29.6, 0, 2.8], [-21.6, -19.2, 0, 2.3]], Object.assign({ wyrwy: [[-24.2, -22.2, 2.8, C, Cz], [-16.1, -14.2, 2.8, C, Cz]] }, Cg)); m.b(-31.4, 2.8, -13.25, -29.2, 2.95, -12.75, 'beton', NIE).b(-43.2, 2.8, -13.25, -35.2, 2.95, -12.75, 'beton', NIE).b(-29.25, 2.8, -29.4, -28.75, 2.95, -21.8, 'beton', NIE);
      m.sciana('x', -47.8, -41, -27, 0.3, 0, 2.5, 'deski', [[-46, -43.8, 0, 2.2]], { kruche: 1 }).sciana('z', -33.8, -27, -41, 0.3, 0, 2.5, 'deski', [[-32.6, -30.4, 0, 2.2]], { kruche: 1 }).b(-48, 2.5, -34, -40.6, 2.65, -26.6, 'metal', { kolor: 0x7a6a5c, spod: true }).skrzynia(-46.9, 0, -32.8, 1.1).k('model', { n: 'm_opona', x: -42, y: 0, z: -33, h: 0.6, ry: 0.4 }).k('model', { n: 'm_kanister', x: -42.2, y: 0, z: -28, h: 0.45, ry: 1 });
      m.k('drzewo', { x: -36.4, y: 0, z: -23.6, h: 9, r: 0.32, lisc: true, gra: true }).c(-36.4, 0, -23.6, 0.56, 6, 0.56, 'kora', { widok: false, mapka: 'drzewo' }).b(-38, 0, -25.2, -34.8, 0.35, -22, 'beton', { mapka: false, kolor: 0xc8c4bc }).b(-37.8, 0.3, -25, -35, 0.37, -22.2, 'ziemia', NIE);
      for (const z of [-19.2, -16.2]) m.k('pret', { a: [-40.6, 0, z], b: [-40.6, 2, z], r: 0.04, mat: 'metal', kolor: 0x6a5648 }); m.k('pret', { a: [-40.6, 2, -19.2], b: [-40.6, 2, -16.2], r: 0.04, mat: 'metal', kolor: 0x6a5648 }).b(-40.65, 0.95, -18.7, -40.55, 1.98, -16.8, 'tkanina', { kolor: 0x9a3a3a, ruch: false, kule: false, mapka: false });
      m.k('model', { n: 'm_kosz', x: -31, y: 0, z: -25.6, h: 1.05, ry: 1 }).k('model', { n: 'm_kosz', x: -31, y: 0, z: -24.7, h: 1.05, ry: 1.3 }).c(-31, 0, -25.1, 1, 1.1, 1.8, 'metal', { widok: false }).skrzynia(-32.6, 0, -15, 1.2).beczka(-38, 0, -32.6, 0x3a7a5a).k('krzak', { x: -46.6, y: 0, z: -15, r: 1 }).k('krzak', { x: -46.8, y: 0, z: -24.6, r: 0.9 }).rzecz('m_szafka', -29.7, 0, -17, 0.5, 1.1, 0.5, { luz: true });

      // ===== KAMIENICA Z BRAMĄ (x 30..44, z -29..-15)
      const kb = { kolor: w1 > 0 ? 0xa8b8cc : 0xd98f6a }; m.b(30, 0, -29, 35.6, 11, -15, 'tynk', kb).b(39, 0, -29, 44, 11, -15, 'tynk', kb).b(35.6, 3.2, -29, 39, 11, -15, 'tynk', Object.assign({ spod: true }, kb)).b(29.8, 11, -29.2, 44.2, 11.4, -14.8, 'beton', NIE).k('dach', { x0: 29.8, x1: 44.2, z0: -29.2, z1: -14.8, y: 11.4, h: 3.6, mat: 'dachowka' });
      okna('x', 1, 30.4, 35.4, -15, 1.3, 11, true); okna('x', 1, 39.2, 43.8, -15, 1.3, 11, false); okna('x', 1, 35.8, 38.8, -15, 4.4, 11, false); okna('x', -1, 30.4, 35.4, -29, 1.3, 11, false); okna('x', -1, 39.2, 43.8, -29, 1.3, 11, true); okna('z', -1, -28.6, -15.4, 30, 1.3, 11, true); okna('z', 1, -28.6, -15.4, 44, 4.4, 11, false);
      m.skrzynia(36.3, 0, -20.6, 1.1).beczka(38.4, 0, -24, 0x3a7a5a).lampa(37.3, 2.9, -22, 1, 0xffd090);

      // ===== ulice: autobus, auta, bariery, kiosk, drobiazgi
      m.autobus(-35.5, 0, w1 > 0 ? 0x2f6cb8 : 0xc8662c, w1 > 0 ? 1 : 2).pkt(-35.5, 0.35, -0.5).pkt(-35.5, 0.35, 2.5);
      auto(-19, -26.4, 'x', 0xd8b0a0); auto(14, -28.6, 'x', 0xb8d0b0); auto(-26.8, 5.4, 'z', 0xffffff); auto(-31.5, 20, 'z', 0xa8bce0); auto(29, -7.6, 'x', 0xd0d4c0); auto(-3, -29.6, 'x', 0x9aa8c0);
      for (const [x, z, r] of [[-8.4, -5.2, 0], [9.4, -5.4, 1.57], [-25.8, -4.6, 0.2]]) m.c(x, 0, z, r ? 0.7 : 1.9, 0.95, r > 1 ? 1.9 : 0.7, 'beton', { widok: false }).k('model', { n: 'm_bariera', x, y: 0, z, h: 0.95, ry: r > 1 ? 1.57 : 0 });
      m.rzecz('m_bariera', -29.6, 0, -2.4, 0.75, 0.95, 1.9, {}); m.c(-7.4, 0, -25.2, 1.3, 1.35, 2.2, 'metal', { kolor: 0x3f7a50 }).c(-7.4, 1.35, -25.2, 1.4, 0.1, 2.3, 'metal', { kolor: 0x2c5a3a });
      m.skrzynia(-41, 0, 7, 1.3).skrzynia(-41, 0, 8.4, 1.1).skrzynia(-40, 0, -9, 1.3).beczka(-38.7, 0, -9.2, 0x3a7a5a);
      m.kruche('drewno', () => m.c(-13, 0, -4.9, 2.2, 2.5, 2, 'deski', { kolor: 0x9cc0a4 }).k('stozek4', { x: -13, y: 2.5, z: -4.9, w: 3, h: 1, d: 2.8, mat: 'gont', kolor: 0x9fc4ac }).b(-13.9, 1, -3.9, -12.1, 1.9, -3.84, 'szyba', { kolizja: false, kolor: 0x3c4c56 }).b(-14, 0.93, -3.9, -12, 1, -3.62, 'deski', { kolizja: false, kolor: 0xc8b090 }).wyp('plakat', -14.1, 1.35, -4.9, 3, { rys: 'kino', w: 0.8 }).wyp('plakat', -11.9, 1.35, -4.9, 1, { rys: 'koncert', w: 0.8 }).wyp('plakat', -13, 1.35, -5.9, 2, { rys: 'targ', w: 0.8 }));
      latarnia(-7.4, 7.2); latarnia(7.6, 7.2); latarnia(-27.2, -7.6); latarnia(-27.4, 10.4); latarnia(-42.6, -11.4);
      for (const x of [-24.2, -9.8]) m.mebel(x, 0.05, -6.6, 1.3, 0.5, 0.6, 'deski', { kolor: 0x7a5a3c }).k('krzak', { x, y: 0.45, z: -6.6, r: 0.5 });
      // ===== wyposażenie: sklep na dole i mieszkanie nad nim
      m.wyp('regal', -24.5, 0, -14.2, 1, { w: 1 }).wyp('regal', -24.5, 0, -18.6, 1, { w: 1.6, towar: 'pudla' }).wyp('regal', -9.5, 0, -15.1, 3, { w: 1.8, towar: 'sloiki' }).wyp('regal', -9.5, 0, -11, 3, { w: 1.6 }).wyp('wieszak', -14.25, 0, -21.45, 0, { w: 1.4 }).wyp('wieszak', -19.6, 0, -16.6, 0, { w: 1.7 }).wyp('dywan', -17, -0.03 + 0.09, -11.2, 0, { w: 2.4, d: 1.6, kolor: 0x4a5a44 }).wyp('kasa', -21.95, 1.12, -12.7, 3).wiszaca(-20.8, 3, -12.2).wiszaca(-13.4, 3, -13.7).jarzeniowka(-17, 3, -16.4, 0).kinkiet(-20.6, 2.1, -21.5, 0);
      m.wyp('kanapa', -14.4, 3.25, -9.5, 2, { w: 1.9, kolor: 0x6a4a4a }).wyp('dywan', -14.4, 3.25, -11.5, 0, { w: 2.8, d: 2 }).wyp('stolik', -14.4, 3.25, -11.8, 0).wyp('obraz', -14.4, 4.95, -9.5, 2, { rys: 'gory', w: 1.1 }).wyp('regal', -15.4, 3.25, -21.5, 0, { w: 1.8, towar: 'ksiazki' }).wyp('kredens', -24.5, 3.25, -10.6, 1, { w: 1.5 }).wyp('biurko', -24.5, 3.25, -14.5, 1, { w: 1.5 }).wyp('krzeslo', -23.1, 3.25, -14.5, 3).wyp('obraz', -24.5, 4.95, -14.6, 1, { rys: 'plan', w: 1.1, h: 0.75 }).wyp('regal', -9.5, 3.25, -19, 3, { w: 1.6 }).donica(-19.8, 3.25, -9.95, 1).wiszaca(-14.4, 6.5, -12.6, { l: 1.1 }).wiszaca(-21, 6.5, -14.4, { l: 1.1 }).wiszaca(-13.4, 6.5, -18.4, { l: 1.1 });
      // kawiarnia: dół, piętro i dach
      m.wyp('ekspres', 20.42, 1.17, -18.6, 1).wyp('kasa', 20.5, 1.17, -16.2, 1).wyp('witryna', 21.1, 0, -13.35, 3, { w: 1.5 }).wyp('plakat', 23.5, 2.5, -16.95, 3, { rys: 'menu', w: 0.66, h: 0.86 }).wyp('plakat', 9.5, 1.6, -15.2, 1, { rys: 'jazz', w: 0.75 }).wyp('obraz', 9.5, 1.75, -11.1, 1, { rys: 'miasto', w: 1.1 }).donica(16.3, 0.06, -9.95, 1).donica(22.9, 0.06, -9.95, 1); for (const [x, z] of [[12, -12.4], [17.6, -11.8], [13, -16.4], [17.4, -15.4]]) m.wiszaca(x, 3, z, { zas: 4.8, l: 0.8 }); m.wiszaca(20.8, 3, -17.6, { l: 0.6 }).wiszaca(20.8, 3, -14.9, { l: 0.6, zas: 4.5 });
      m.wyp('kanapa', 9.5, 3.25, -16.8, 1, { w: 2, kolor: 0x3f5f56 }).wyp('obraz', 9.5, 4.95, -16.8, 1, { rys: 'zagiel', w: 1.2 }).wyp('dywan', 11.4, 3.25, -16.8, 1, { w: 2.6, d: 1.9, kolor: 0x34507a }).wyp('stolik', 11, 3.25, -16.8, 1).wyp('kredens', 23.5, 3.25, -13.5, 3, { w: 1.5 }).wyp('regal', 19.6, 3.25, -21.5, 0, { w: 2, towar: 'ksiazki' }).wyp('kanapa', 14.2, 3.25, -9.5, 2, { w: 1.7, kolor: 0x8a6a3a }).wyp('obraz', 14.2, 5, -9.5, 2, { rys: 'kwiaty', w: 0.7, h: 0.9 }).wyp('plakat', 23.5, 5, -20.4, 3, { rys: 'jazz', w: 0.8 }).wiszaca(12.4, 6.25, -12, { l: 1.1 }).wiszaca(18.6, 6.25, -12, { l: 1.1 }).wiszaca(16.6, 6.25, -17.8, { l: 0.9 });
      m.wyp('swietlik', 16.6, 6.5, -11.3, 0, { w: 2.4 }).wyp('went', 11.3, 6.5, -19.9, 0).wyp('antena', 22.8, 6.5, -10.2, 0).wyp('rury', 14.4, 6.72, -9.3, 2, { w: 7 }).donica(9.8, 6.5, -9.8, 1.1).donica(23.2, 6.5, -20.8, 1.1);
      // ściany z zewnątrz: rynny, klimatyzatory, skrzynki, plakaty
      for (const x of [-24.7, -9.3, 9.3]) m.wyp('rynna', x, 0, -22, 2, { h: 6.5 }); m.wyp('rynna', 30.3, 0, -15, 0, { h: 11 }).wyp('rynna', 43.7, 0, -15, 0, { h: 11 }).wyp('rynna', 30.3, 0, -29, 2, { h: 11 });
      m.wyp('klima', -15.2, 4.3, -22, 2).wyp('klima', 14.3, 4.3, -22, 2).wyp('klima', 20.6, 4.3, -22, 2).wyp('klima', -25, 4.3, -18.6, 3).wyp('elektr', -25, 0.5, -19.6, 3).wyp('elektr', 13.6, 0.5, -22, 2).wyp('kratka', -19.6, 0.4, -22, 2, { w: 0.9 }).wyp('kratka', 11, 0.4, -22, 2, { w: 0.9 });
      m.wyp('znak', 1.4, 1.2, -12, 0, { rys: 'graffiti', w: 3.2, h: 1.28 }).wyp('znak', -6, 1.2, -16, 3, { rys: 'graffiti', w: 3, h: 1.2 }); ['cyrk', 'koncert', 'cyrk'].forEach((r, i) => m.wyp('plakat', 6, 1.35, -17 + i * 1.08, 1, { rys: r, w: 0.95, kat: (i - 1) * 0.03 })); ['targ', 'kino', 'jazz', 'targ'].forEach((r, i) => m.wyp('plakat', -2.6 + i * 1.05, 1.3, -20, 2, { rys: r, w: 0.9, kat: (i % 2) * 0.04 }));
      // rynek i ulice
      m.sznur([-7.4, 4.35, 7.2], [7.6, 4.35, 7.2], 0.7, 1).sznur([-7.4, 4.35, 7.2], [-7.6, 4.35, -7.2], 0.7, 1).sznur([-7.6, 4.35, -7.2], [-9, 5.6, -10], 0.1, 0).wyp('lawka', 3.6, 0.07, 6.2, 2).wyp('lawka', -3.6, 0.07, 6.2, 2).wyp('slupO', -11.2, 0.07, 5.4, 0).wyp('skrzynkaP', -19.3, 0, -8.92, 0).wyp('hydrant', -28.4, 0, -6.2, 0).wyp('rower', -12, 0, -8.55, 0).wyp('rower', 23.2, 0, -8.6, 0, { kolor: 0xa83a34 }).wyp('parasol', 21.4, 0, -6.3, 0, { kolor: 0x2f6a4a }).wyp('warzywa', -22.2, 0, -8.88, 0, { w: 2.6 }).donica(-15.2, 0.05, -8.5, 1).donica(-18.7, 0.05, -8.5, 1).donica(12.7, 0.05, -8.6, 1).donica(16, 0.05, -8.6, 1).wyp('wlaz', -22, 0, 4, 0).wyp('wlaz', -31, 0, -11, 0).wyp('wlaz', 27, 0, -13, 0);
      for (const [x, z] of [[-6.8, -5.9], [-9.8, -4.5], [-24.3, -4.3], [-27.2, -5], [10.2, -6.8]]) m.wyp('pacholek', x, x > -16 && x < 16 ? 0.07 : 0, z, 0);
      // podwórko, komórka, brama kamienicy
      m.wyp('pranie', -44.4, 0, -18.6, 0, { w: 3.4 }).wyp('lawka', -36.4, 0, -21.6, 0).wyp('warsztat', -47.8, 0, -30.4, 1, { w: 2 }).wiszaca(-44.5, 2.5, -30.4, { l: 0.4 }).wyp('rower', -40.85, 0, -30, 1, { kolor: 0x4a6a3a }).wyp('drabina', -29.2, 0, -26.6, 3, { h: 2.7 });
      m.kinkiet(35.6, 2.2, -19, 1).kinkiet(39, 2.2, -25.4, 3).wyp('elektr', 35.6, 0.7, -17, 1).wyp('plakat', 39, 1.5, -18, 3, { rys: 'koncert', w: 0.9 }).wyp('plakat', 39, 1.5, -19.1, 3, { rys: 'jazz', w: 0.9 }).wyp('rower', 39, 0, -21.4, 3, { kolor: 0xc8a030 }).wyp('rury', 35.6, 2.6, -24.5, 1, { w: 8 });
      // przejście podziemne
      ['kino', 'cyrk', 'targ', 'koncert', 'jazz'].forEach((r, i) => m.wyp('plakat', -15 + i * 1.7, D + 1.4, -1.66, 0, { rys: r, w: 0.95 })); m.wyp('znak', -11, D + 1.3, 1.66, 2, { rys: 'graffiti', w: 3, h: 1.2 }).wyp('rury', -11, D + 2.35, -1.66, 0, { w: 9.6 }).wyp('obraz', -5.96, D + 1.45, 3, 1, { rys: 'plan', w: 1.7, h: 1.16, kolor: 0x4a4e52 }).wyp('znak', -5.96, D + 2.4, -2.3, 1, { rys: 'wyjscie', w: 0.8, h: 0.4 }).wyp('znak', -5.96, D + 1.3, -3.1, 1, { rys: 'graffiti', w: 2, h: 0.8 }).wyp('lawka', -5.95, D, 2.9, 1);
      m.zaop(-10.6, 3.25, -20.9, 'bron').zaop(10, 6.5, -15, 'kamizelka', 1).zaop(22.3, 0, -20.95, 'amunicja').zaop(3.4, D, -3.95, 'granaty');
      m.pkt(-17, 0, -13).pkt(-19, 3.25, -14).pkt(-17, 3.25, -8.2).pkt(15.2, 0, -14).pkt(16, 3.25, -17.6).pkt(16, 6.5, -14).pkt(21, 6.5, -20).pkt(0.5, 2.5, -14).pkt(-38, 0, -17).pkt(-34, 0, -29).pkt(-44.6, 0, -29.6).pkt(37.4, 0, -18).pkt(37.4, 0, -31).pkt(0, 0, -26).pkt(-31, 0, 0).pkt(27.4, 0, -20).pkt(-27, 0, -16).pkt(-10, D, 0).pkt(-3, 0, -6.2);
    });
    m.pkt(0, D, 0);
    return {
      dno: D, czasRundy: 170, bryly: m.bryly, szyby: m.szyby, grupy: m.grupy, zapasy: m.zapasy, strefa: (x, y) => (y >= 6 ? 'dach' : y >= 3 ? 'pietro' : y < -2.5 ? 'przejscie' : null), ksztalty: m.ksztalty, punkty: m.punkty,
      granice: { x0: -48, x1: 48, z0: -34, z1: 34, maxY: 7 },
      starty: { A: [[-44, -3.5], [-44.5, 0], [-44, 3.5]], B: [[44, 3.5], [44.5, 0], [44, -3.5]] },
      niebo: { mgla: 0xd4dce2, mglaOd: 60, mglaDo: 210 },
      slonce: { x: 24, y: 46, z: 30, kolor: 0xfff2dc, moc: 2.3 }, swiatlo: { gora: 0xc8d8ea, dol: 0x8c867c, moc: 1.7 }, tlo: 'miasto', mapaTlo: '#55585c',
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
