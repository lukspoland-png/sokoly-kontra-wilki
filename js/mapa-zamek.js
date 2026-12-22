// ZAMEK: mury z chodnikiem dookoła, stołp z tarasem, baszta, budynek z dachem do chodzenia, lochy pod dziedzińcem.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  GRA.dodajMape('zamek', 'Zamek', 'Mury z chodnikiem, stołp, baszta i lochy pod dziedzińcem', () => {
    const D = -3.4, m = new GRA.Budowa(D), K = 'kamien', NIE = { kolizja: false }, J = { kolor: 0xd4ccc0 }, W = 4; // W - wysokość chodnika na murach
    // --- ziemia z lochami: sala pod stołpem, korytarze na boki i na południe, cele
    m.ziemia(-52, -37, 52, 37, 'bruk', {
      sciany: K, podloga: 'bruk', kolorPod: 0xe2d6c4,
      dziury: [[-1.15, -2.6, 1.15, 3.2], [-1.4, 11, 1.4, 16.6], [-39.9, 3.8, -34.3, 6.4], [34.3, 3.8, 39.9, 6.4]],
      pod: [[-9, -7, 9, 7], [-34.3, 3.8, -9, 6.4], [9, 3.8, 34.3, 6.4], [-1.4, 7, 1.4, 11], [-30, 0.2, -26, 3.8], [-22, 0.2, -18, 3.8], [26, 0.2, 30, 3.8], [18, 0.2, 22, 3.8], [-16, 6.4, -12.5, 10], [12.5, 6.4, 16, 10]],
    });
    m.schody(0, -2.4, 'z+', 2.3, D, 0, K).schody(0, 11, 'z+', 2.8, D, 0, K);
    m.pochodnia(-1.36, D + 2, 9.2, 1, 0).latarenka(0, -0.4, -4.2, { zas: 6, moc: 1.2 }); // światło na dole schodów, żeby było widać, dokąd prowadzą
    m.okolica(-52, -37, 52, 37, -0.1, 'trawa');
    // --- mur obwodowy z chodnikiem i przedpiersiem
    const MUR = 'kamien';
    for (const z of [-1, 1]) {
      m.b(-48, 0, 30 * z, 48, W, 33.4 * z, MUR, J).b(-50, 0, 33.4 * z, 50, W + 1.15, 34.4 * z, MUR).blanki('x', -48, 48, 33.9 * z, 1, W + 1.15, MUR, NIE);
      m.plot(-52, 34 * z, 52, 36 * z, W + 1); m.b(-50, W + 0.02, 34.4 * z, 50, W + 0.2, 34.6 * z, MUR, NIE);
    }
    m.oba('lustro', (s) => {
      m.b(-48.4, 0, -30, -45, W, 30, MUR, J).b(-49.4, 0, -34, -48.4, W + 1.15, 34, MUR).blanki('z', -33, 33, -48.9, 1, W + 1.15, MUR, NIE).plot(-51, -36, -49, 36, W + 1);
      // narożne wieże
      for (const z of [-1, 1]) { m.k('walec', { x: -48.6, y: 0, z: 34 * z, r0: 4.3, r1: 4, h: 10.5, seg: 18, mat: K, kolor: 0xe0dad0 }).k('walec', { x: -48.6, y: 10.5, z: 34 * z, r0: 4.6, r1: 4.6, h: 0.9, seg: 18, mat: K }).k('walec', { x: -48.6, y: 11.4, z: 34 * z, r0: 4.9, r1: 0.05, h: 6.4, seg: 18, mat: 'lupek' }).b(-49, W, 29.6 * z, -44.9, 10, 34 * z, K, { widok: false }); m.k('maszt', { x: -48.6, y: 17, z: 34 * z, h: 2.6, dr: 'A' }); }
      // schody na mury przy bazie i na dziedzińcu (wzdłuż muru) z podestem
      m.schody(-43.4, -28.7, 'x+', 2.6, 0, W, K).b(-37, 0, -30, -35, W, -27.4, K);
      m.schody(-22.4, 28.7, 'x+', 2.6, 0, W, K).b(-16, 0, 27.4, -14.4, W, 30, K);
      m.schody(-43.7, 12.6, 'z+', 2.4, 0, W, K).b(-45, 0, 19, -42.5, W, 20.6, K);
      // niskie przedpiersie od strony dziedzińca, z przerwami na schody
      m.b(-34.8, W, -30.3, -29.6, W + 0.85, -30, MUR).b(-26.4, W, -30.3, -12.2, W + 0.85, -30, MUR).b(-45.3, W, -29.6, -45, W + 0.85, 18.8, MUR).b(-44.6, W, 30, -29.6, W + 0.85, 30.3, MUR).b(-13.9, W, 30, -5.2, W + 0.85, 30.3, MUR);
      // --- mur działowy między bazą a dziedzińcem: trzy bramy, górą chodnik
      m.sciana('z', -30, 30, -28, 2.6, 0, W, K, [[-22.5, -19.3, 0, 3], [-2.2, 2.2, 0, 3.2], [17, 20.4, 0, 3]], Object.assign({ wyrwy: [[-12.4, -10, 2.7, 'cegla', 0xb8a898, 0.7], [9.4, 11.8, 2.7, 'cegla', 0xb8a898, 0.7]] }, J));
      m.sciana('z', -30, 30, -29.15, 0.3, W, 0.85, K).sciana('z', -30, 30, -26.85, 0.3, W, 0.85, K).blanki('z', -29.5, 29.5, -26.85, 0.3, W + 0.85, K, NIE);
      for (const z of [-20.9, 0, 18.7]) { m.k('flaga', { x: -26.62, y: 3.75, z: z + (z ? 3 : 3.6), nx: 1, nz: 0, w: 1.35, h: 2.7, dr: 'A' }); m.k('flaga', { x: -29.38, y: 3.75, z: z - (z ? 3 : 3.6), nx: -1, nz: 0, w: 1.35, h: 2.7, dr: 'A' }); m.pochodnia(-26.7, 2.3, z - 2.5, 1, 0).pochodnia(-29.3, 2.3, z + 2.5, -1, 0); }
      for (const [a, b, h] of [[-22.5, -19.3, 3], [-2.2, 2.2, 3.2], [17, 20.4, 3]]) for (const x of [-26.62, -29.38]) { m.b(x - 0.08, 0, a - 0.35, x + 0.08, h + 0.35, a, K, { kolizja: false, kolor: 0xb0a89a }).b(x - 0.08, 0, b, x + 0.08, h + 0.35, b + 0.35, K, { kolizja: false, kolor: 0xb0a89a }).b(x - 0.08, h, a, x + 0.08, h + 0.35, b, K, { kolizja: false, kolor: 0xb0a89a }); }
      // --- baza: osłona, zejście do lochów, koszary
      m.kruche('mur', () => m.b(-37, 0, -2.4, -36.2, 1.5, 0, K, { kolor: 0xc8c0b4 })).kruche('mur', () => m.b(-37, 0, 0, -36.2, 1.5, 2.4, K, { kolor: 0xc8c0b4 })).skrzynia(-36.6, 0, -3.4, 1.2).beczka(-33.5, 0, -2.6);
      m.schody(-34.3, 5.1, 'x-', 2.6, D, 0, K).b(-39.9, 0, 3.4, -34, 0.95, 3.8, K).b(-39.9, 0, 6.4, -34, 0.95, 6.8, K).b(-34.3, 0, 3.8, -33.9, 0.95, 6.4, K);
      m.sciana('x', -43, -34, -9.2, 0.5, 0, 3.4, 'tynk', [[-39.6, -37.4, 0, 2.6], [-42, -40.8, 1.1, 2.3], [-36.2, -35, 1.1, 2.3]]).sciana('x', -43, -34, -19, 0.5, 0, 3.4, 'tynk', [[-36.8, -34.8, 0, 2.6], [-41, -39.8, 1.1, 2.3]]);
      m.sciana('z', -18.75, -9.45, -42.75, 0.5, 0, 3.4, 'tynk').sciana('z', -18.75, -9.45, -34.25, 0.5, 0, 3.4, 'tynk', [[-13.8, -11.6, 0, 2.6]], { wyrwy: [[-18.2, -16.9, 2.3]] });
      for (const x of [-42.95, -39.9, -37.1, -34.05]) for (const z of [-8.92, -19.28]) m.c(x, 0, z, 0.22, 3.4, 0.1, 'bale', NIE); for (const z of [-8.92, -19.28]) m.b(-43, 3.2, z - 0.05, -34, 3.42, z + 0.05, 'bale', NIE);
      m.b(-43, 3.4, -19.25, -34, 3.6, -8.95, 'deski').k('dach', { x0: -43.6, x1: -33.4, z0: -19.9, z1: -8.3, y: 3.6, h: 3.2, mat: 'dachowka' }).b(-43, 3.6, -19.25, -34, 6.2, -8.95, K, { widok: false, mapka: false });
      for (const z of [-17.6, -15.6, -13.6]) m.mebel(-41.4, 0, z, 2, 0.55, 0.95, 'deski').c(-41.4, 0.55, z, 1.95, 0.12, 0.9, 'tkanina', { kolizja: false, kolor: 0x8a7a5a }).c(-42.2, 0.62, z, 0.35, 0.14, 0.7, 'tkanina', { kolizja: false, kolor: 0xd8d0c0 });
      m.mebel(-37.4, 0, -15, 1, 0.85, 2.2, 'deski').skrzynia(-35.1, 0, -16.2, 0.9).pochodnia(-38.5, 2.2, -18.75, 0, 1).beczka(-42.1, 0, -10.2);
      m.beczka(-43.8, 0, 9.4).beczka(-43.7, 0, 10.3).skrzynia(-33, 0, 12, 1.3).skrzynia(-33, 0, 13.4, 1.1).skrzynia(-38.2, 0, 24, 1.4).skrzynia(-36.8, 0, 24.2, 1.1).k('model', { n: 'm_worek', x: -36.7, y: 1.1, z: 24.2, h: 0.24, ry: 0.4 });
      woz(-37.5, 17.5);
      // --- dziedziniec: stajnia, stragany, murki, drzewo
      const sx = -24.4, sk = -13.8;
      for (const x of [sx + 0.2, sx + 3.6, sx + 7, sk - 0.2]) m.c(x, 0, 20.4, 0.4, 3.2, 0.4, 'bale');
      m.sciana('x', sx, sk, 26, 0.35, 0, 3.2, 'deski', [[-20.4, -18, 0, 2.5]], { kruche: 1 }).sciana('z', 20.2, 26, sx + 0.17, 0.35, 0, 3.2, 'deski', [[22, 24.2, 0, 2.5]], { kruche: 1 }).sciana('z', 20.2, 26, sk - 0.17, 0.35, 0, 3.2, 'deski', [[21.6, 23.8, 0, 2.5]], { kruche: 1 });
      m.b(sx - 0.2, 3.2, 20, sk + 0.2, 3.45, 26.3, 'deski', { kolor: 0xa08060 }).k('dach', { x0: sx - 0.6, x1: sk + 0.6, z0: 19.4, z1: 26.9, y: 3.45, h: 2.4, mat: 'gont' });
      for (const x of [sx + 3.6, sx + 7]) m.mebel(x, 0, 22.2, 0.16, 1.3, 3.2, 'deski'); m.mebel(-15.4, 0, 25.2, 1.6, 1, 1, 'siano').mebel(-22.8, 0, 25.2, 1.7, 1, 1, 'siano').mebel(-22.7, 1, 25.2, 1.3, 0.7, 0.9, 'siano').c(-17.6, 0.4, 21, 1.6, 0.35, 0.6, 'deski', NIE);
      stragan(-20.5, -13.5, 0x9a3a30); stragan(-15.2, -13.5, 0x2f5a7a);
      woz(-19.5, 10.8); m.skrzynia(-23.8, 0, -7.6, 1.3).skrzynia(-23.8, 0, -6.2, 1.1).skrzynia(-23.8, 1.3, -7.5, 1).beczka(-25.6, 0, -9.4).beczka(-25.5, 0, -8.4);
      for (const q of [[-19, 0, -3.4, -18.2, 1.15, -1.1], [-19, 0, -1.1, -18.2, 1.15, 1.2], [-18.2, 0, 0.4, -15.6, 1.15, 1.2], [-14.6, 0, 12.6, -13.8, 2.3, 14.2], [-14.6, 0, 14.2, -13.8, 1.7, 15.7], [-14.6, 0, 15.7, -13.8, 1.7, 17.2]]) m.kruche('mur', () => m.b(...q, K));
      m.c(-13.8, 0, -4.6, 1.3, 0.5, 1.3, K).c(-13.8, 0.5, -4.6, 0.95, 1.3, 0.95, K).c(-13.8, 1.8, -4.6, 1.3, 0.16, 1.3, K, NIE).k('posag', { x: -13.8, y: 1.96, z: -4.6 });
      m.k('drzewo', { x: -22, y: 0, z: 3.6, h: 8.5, r: 0.3, lisc: true, gra: true }).c(-22, 0, 3.6, 0.55, 6, 0.55, 'kora', { widok: false, mapka: 'drzewo' }).k('walec', { x: -22, y: 0, z: 3.6, r0: 1.3, r1: 1.25, h: 0.42, seg: 14, mat: K }).c(-22, 0, 3.6, 2.2, 0.42, 2.2, K, { widok: false, mapka: false });
      m.k('krzak', { x: -25.6, y: 0, z: -25.6, r: 0.9 }).k('krzak', { x: -25.4, y: 0, z: 15, r: 0.8 }).k('krzak', { x: -43.6, y: 0, z: 23.5, r: 1 });
      // --- stołp: sala na dole, schody na taras z zachodu i wschodu
      m.schody(-16.4, 6.6, 'x+', 2.8, 0, W, K, { kolor: 0xd0c8bc }).sciana('z', -8, 8, -9.5, 1, 0, 3.6, K, [[-1.6, 1.6, 0, 2.8], [-5.4, -4.2, 1.2, 2.5]]);
      m.b(-10, W, -8, -9.6, W + 0.85, 5.1, K).blanki('z', -8, 5, -9.8, 0.4, W + 0.85, K).c(-5, 0, 4.4, 1, 3.6, 1, K).c(-5, 0, -4.4, 1, 3.6, 1, K);
      m.b(-1.6, 0, -2.7, -1.15, 0.95, 3.2, K).skrzynia(-7.7, 0, -6.2, 1.2).beczka(-8.3, 0, 6.6).skrzynia(-6.4, W, 3.4, 1.2).mebel(-6.8, 0, 1.4, 1, 0.8, 2.6, 'deski').pochodnia(-9, 2.2, 3.3, 1, 0).pochodnia(-10, 2.4, -3, -1, 0).pochodnia(-10, 2.4, 3, -1, 0);
      // --- budynek północny (wozownia): hala na dole, dach do chodzenia połączony z murem
      m.sciana('z', -30, -17, -11.7, 0.6, 0, 3.7, 'cegla', [[-24.4, -21.6, 0, 2.7]], { wyrwy: [[-20.4, -18.6, 2.5, 'drzwi', undefined, 0.2]] }).c(-5, 0, -23.5, 0.8, 3.7, 0.8, K).skrzynia(-9.8, 0, -27.8, 1.4).skrzynia(-8.4, 0, -28.2, 1.2).skrzynia(-9.8, 1.4, -28, 1).mebel(-8.6, 0, -18.4, 3, 0.9, 0.9, 'deski').beczka(-10.8, 0, -25.6).pochodnia(-12, 2.3, -20.6, -1, 0).pochodnia(-11.4, 2.3, -21, 1, 0);
      m.b(-12, W, -30, -11.6, W + 0.85, -17, K).blanki('z', -29.6, -17, -11.8, 0.4, W + 0.85, K).b(-12, W, -17.4, -1.7, W + 0.85, -17, K).blanki('x', -11.6, -1.7, -17.2, 0.4, W + 0.85, K).skrzynia(-7, W, -22, 1.3).c(-4, W, -26.6, 2.6, 1.2, 0.8, K);
      // --- baszta: boki
      m.sciana('z', 19, 30, -4.7, 0.6, 0, W, K, [[24, 25.4, 1.1, 2.4]]).sciana('z', 19, 30, -4.7, 0.6, W, W, K, [[22.6, 23.8, 1.1, 2.6]]);
      m.b(-5, 2 * W, 19, -4.6, 2 * W + 0.9, 30, K).blanki('z', 19, 30, -4.8, 0.4, 2 * W + 0.9, K).pochodnia(-4, 2.3, 18.98, 0, -1).pochodnia(-4.4, W + 2, 26.5, 1, 0);
      // --- lochy
      for (const x of [-28, -20]) { m.b(x - 2, D, 3.6, x - 0.9, -0.4, 3.8, 'metal', { widok: false, kule: false, wzrok: false, mapka: false }).b(x + 0.9, D, 3.6, x + 2, -0.4, 3.8, 'metal', { widok: false, kule: false, wzrok: false, mapka: false }); for (const a of [-1.9, -1.65, -1.4, -1.15, -0.92, 0.92, 1.15, 1.4, 1.65, 1.9]) m.k('pret', { a: [x + a, D, 3.7], b: [x + a, -0.4, 3.7], r: 0.025, mat: 'metal', kolor: 0x3a3632 }); m.k('pret', { a: [x - 2, D + 1.4, 3.7], b: [x - 0.9, D + 1.4, 3.7], r: 0.03, mat: 'metal', kolor: 0x3a3632 }).k('pret', { a: [x + 0.9, D + 1.4, 3.7], b: [x + 2, D + 1.4, 3.7], r: 0.03, mat: 'metal', kolor: 0x3a3632 }).c(x + 0.9, D, 0.8, 1.8, 0.45, 0.8, 'deski', { kolor: 0x8a7860, mapka: false }); }
      for (const x of [-28, -20]) m.pochodnia(x + 1, D + 1.9, 0.24, 0, 1); for (const x of [-32, -24, -15]) m.pochodnia(x, D + 1.8, 3.84, 0, 1); m.pochodnia(-8.95, D + 1.9, -3, 1, 0).pochodnia(-5, D + 1.9, 6.95, 0, -1).c(-5, D, -3.6, 0.9, 3, 0.9, K, { kolor: 0xe2d6c4, mapka: false }).c(-5, D, 3, 0.9, 3, 0.9, K, { kolor: 0xe2d6c4, mapka: false }).beczka(-8.3, D, -6.3).beczka(-7.5, D, -6.4).skrzynia(-8.2, D, 1.4, 1.1).beczka(-13.2, D, 9.4).skrzynia(-15.2, D, 9.2, 1.1).k('model', { n: 'm_worek', x: -14, y: D, z: 9.4, h: 0.3, ry: 1 });
      // ===== wyposażenie: koszary, stołp, kuźnia w wozowni, lochy, dziedziniec
      const TA = s > 0 ? 0x1f4f96 : 0xa8421c;
      m.wyp('kredens', -42.5, 0, -12, 1, { w: 1.5 }).wyp('kufer', -40.35, 0, -17.6, 1).wyp('kufer', -40.35, 0, -13.6, 1).wyp('stojakB', -34.5, 0, -10.5, 3).zyrandol(-38.4, 3.4, -14.2).wyp('zastawa', -37.4, 0.85, -15, 1, { w: 2 }).wyp('skora', -38.8, 0, -11.6, 0).wyp('tarcza', -42.5, 2.2, -16.6, 1, { kolor: TA }).wyp('tarcza', -42.5, 2.2, -14.6, 1, { kolor: TA }); for (const z of [-16.4, -14.6, -13.4]) m.wyp('krzeslo', -36.3, 0, z, 3);
      m.wyp('beczki', -3.5, 0, 7, 2).wyp('stojakB', -3.7, 0, -7, 0).zyrandol(-5, 3.6, -0.6, { l: 0.8 }).wyp('zastawa', -6.8, 0.8, 1.4, 1, { w: 2.4 }).wyp('tarcza', -9, 2.3, -3, 1, { kolor: TA }).wyp('tarcza', -9, 2.3, 2.4, 1, { kolor: TA }).wyp('krzeslo', -5.7, 0, 0.8, 3).wyp('krzeslo', -5.7, 0, 2, 3).wyp('tarcza', -3.7, 2.3, -7, 0, { kolor: TA });
      m.wyp('palenisko', -3.4, 0, -30, 0).ogien(-3.4, 0.9, -29.5).wyp('kowadlo', -3.4, 0, -27.7, 0).wyp('warsztat', -4.2, 0, -17.6, 2, { w: 2.2 }).zyrandol(-7.4, 3.7, -21.4, { l: 0.8 }).wyp('drabina', -12, 0, -28.2, 3, { h: 3.6 });
      m.wyp('studnia', -17.6, 0, -23.6, 0).wyp('beczki', -26.68, 0, 6, 1).wyp('stojakB', -29.32, 0, -7, 3).wyp('drabina', -29.32, 0, 6.8, 3, { h: 3.6 }).wyp('tarcza', -26.68, 2.5, -6.6, 1, { kolor: TA }).wyp('tarcza', -26.68, 2.5, 12.8, 1, { kolor: TA }).wyp('tarcza', -29.32, 2.5, -8.6, 3, { kolor: TA }).wyp('lawka', -26.68, 0, -5, 1).wyp('kufer', -13.2, 0, -29.9, 0).wyp('worki', -25.9, 0, 25.2, 1).latarenka(-19, 3.15, 22.8).latarenka(-22.6, 3.15, 22.8).wyp('drabina', -14.2, 0, 24.4, 3, { h: 3 });
      m.wyp('kajdany', -28, D + 1.8, 0.24, 0).wyp('kajdany', -19.4, D + 1.8, 0.24, 0).wyp('regal', -4.2, D, -6.96, 0, { w: 1.9, towar: 'sloiki' }).wyp('beczki', -3.5, D, 6.96, 2).wyp('kufer', -8.96, D, -4.6, 1).wyp('kajdany', -15.96, D + 1.8, 8.2, 1).wyp('worki', -8.3, D, 3.4, 1).pochodnia(-14.2, D + 1.8, 9.96, 0, -1).pochodnia(-3.4, D + 1.9, -6.96, 0, 1);
      // skrzynki z zaopatrzeniem
      m.zaop(-6.2, 0, -29.5, 'bron').zaop(-18, 0, 22.4, 'amunicja', 1).zaop(-21.4, D, 0.6, 'granaty').zaop(-8.9, W, -5.5, 'kamizelka', 1);
      // punkty patrolowe
      m.pkt(-22, 0, -12).pkt(-22, 0, 14).pkt(-24, W, -31.6).pkt(-24, W, 31.6).pkt(-46.6, W, 0).pkt(-28, W, 8).pkt(-28, W, -10).pkt(-7, 0, 0.5).pkt(-7, W, -5).pkt(-7, 0, -22).pkt(-7, W, -25).pkt(-20, D, 5).pkt(-7, D, 0).pkt(-38, 0, -14).pkt(-38, 0, 14).pkt(-19, 0, 23.4).pkt(-8.6, 0, 13).pkt(-18, 0, -20);
    });
    function woz(x, z) { m.kruche('drewno', () => woz_(x, z)); }
    function stragan(x, z, k) { m.kruche('drewno', () => stragan_(x, z, k)); m.skrzynia(x + 1.1, 0, z - 1.7, 0.9); }
    function woz_(x, z) { m.c(x, 0.55, z, 3.4, 0.2, 1.8, 'deski', { widok: false }).c(x, 0.75, z, 3.1, 0.95, 1.6, 'siano', { widok: false }).c(x, 0, z, 3.2, 0.55, 1.6, 'deski', { widok: false }).k('woz', { a: [x, 0, z], b: [x + 1, 0, z], mat: 'deski' }); }
    function stragan_(x, z, kolor) { m.c(x, 0, z, 3.2, 0.95, 1.1, 'deski').c(x, 0.95, z, 3.4, 0.08, 1.3, 'deski', { kolizja: false, kolor: 0xc8a878 }); for (const a of [-1.55, 1.55]) { m.k('pret', { a: [x + a, 0, z - 0.9], b: [x + a, 2.7, z - 0.9], r: 0.05, mat: 'bale' }).k('pret', { a: [x + a, 0, z + 1.1], b: [x + a, 2.2, z + 1.1], r: 0.05, mat: 'bale' }); } m.k('plachta', { x0: x - 1.8, x1: x + 1.8, z0: z - 1.1, z1: z + 1.4, y0: 2.72, y1: 2.15, kolor }); for (let i = 0; i < 4; i++) m.k('model', { n: 'm_paka', x: x - 1.1 + i * 0.75, y: 1.03, z: z + (i % 2) * 0.15, h: 0.24, ry: i * 1.57 }); m.k('model', { n: 'm_worek', x: x - 0.8, y: 0, z: z - 1.5, h: 0.3, ry: x }); }
    // --- części na osi mapy
    const okH = [[-1.6, 1.6, 0, 2.8], [-6.6, -5.4, 1.2, 2.5], [5.4, 6.6, 1.2, 2.5]];
    m.sciana('x', -9, 9, -7.5, 1, 0, 3.6, K, okH).sciana('x', -9, 9, 7.5, 1, 0, 3.6, K, okH);
    m.b(-10, 3.6, -8, 10, W, 8, K, { kolor: 0xb8b0a4, spod: true }).b(-1.6, 0, -3.1, 1.6, 0.95, -2.65, K);
    m.b(-10, W, 7.6, 10, W + 0.85, 8, K).blanki('x', -9.6, 9.6, 7.8, 0.4, W + 0.85, K).b(-10, W, -8, -1.5, W + 0.85, -7.6, K).b(1.5, W, -8, 10, W + 0.85, -7.6, K).blanki('x', -9.6, -1.5, -7.8, 0.4, W + 0.85, K).blanki('x', 1.5, 9.6, -7.8, 0.4, W + 0.85, K);
    m.b(-2.4, W, -1.6, 2.4, W + 6, 3.2, K).b(-2.7, W + 6, -1.9, 2.7, W + 6.4, 3.5, K, NIE).k('stozek4', { x: 0, y: W + 6.4, z: 0.8, w: 5.8, h: 4.4, d: 5.8, mat: 'lupek' }).k('maszt', { x: 0, y: W + 10.6, z: 0.8, h: 2.8, dr: 'N' });
    for (const [z, n] of [[-1.62, -1], [3.22, 1]]) m.k('flaga', { x: 0, y: W + 5.4, z, nx: 0, nz: n, w: 1.7, h: 3.6, dr: 'N' });
    for (const [z, n] of [[8.02, 1], [-8.02, -1]]) { m.k('flaga', { x: -3.6, y: 3.5, z, nx: 0, nz: n, w: 1.3, h: 2.5, dr: 'A' }).k('flaga', { x: 3.6, y: 3.5, z, nx: 0, nz: n, w: 1.3, h: 2.5, dr: 'B' }); for (const x of [-2.2, 2.2]) m.pochodnia(x, 2.2, z, 0, n); }
    // most ze stołpu na dach wozowni
    m.b(-1.5, 3.7, -17.2, 1.5, W, -7.8, 'deski', { spod: true, kolor: 0xb09878 }); for (const x of [-1.42, 1.42]) m.porecz(x, -17, x, -8, W, 0xe8d0a8, 'bale');
    m.sciana('x', -11.4, 11.4, -17.3, 0.6, 0, 3.7, 'cegla', [[-8.4, -5.8, 0, 2.7], [5.8, 8.4, 0, 2.7], [-2.6, -1.2, 1.2, 2.4], [1.2, 2.6, 1.2, 2.4]]).b(-12, 3.7, -30, 12, W, -17, 'deski', { spod: true, kolor: 0xa89078 }).c(0, 0, -23.5, 0.8, 3.7, 0.8, K).skrzynia(0, 0, -28.6, 1.4);
    // osłona zejścia do lochów
    m.b(-1.8, 0, 10.6, -1.4, 0.95, 16.6, K).b(1.4, 0, 10.6, 1.8, 0.95, 16.6, K).b(-1.8, 0, 10.6, 1.8, 0.95, 11, K);
    // baszta: trzy poziomy połączone schodami, wejście z dziedzińca i z muru
    m.sciana('x', -4.4, 4.4, 19.3, 0.6, 0, W, K, [[-1.4, 1.4, 0, 2.7]]).sciana('x', -4.4, 4.4, 19.3, 0.6, W, W, K, [[-0.7, 0.7, 1, 2.6]]).sciana('x', -4.4, 4.4, 29.7, 0.6, 0, W, K).sciana('x', -4.4, 4.4, 29.7, 0.6, W, W, K, [[-1.3, 1.3, 0, 2.7]]);
    m.schody(-3.4, 21.9, 'z+', 2, 0, W, K).b(-2.4, W - 0.3, 19.6, 4.4, W, 29.4, 'deski', { spod: true }).b(-4.4, W - 0.3, 28.3, -2.4, W, 29.4, 'deski', { spod: true }).b(-4.4, W - 0.3, 19.6, -2.4, W, 21.6, 'deski', { spod: true }).porecz(-2.4, 21.6, -2.4, 28.2, W, 0xe0c8a0, 'bale').porecz(-4.4, 21.6, -2.4, 21.6, W, 0xe0c8a0, 'bale');
    m.schody(3.4, 27.9, 'z-', 2, W, 2 * W, 'deski', { azur: true }).b(-5, 2 * W - 0.3, 19, 2.4, 2 * W, 30, 'deski', { spod: true }).b(2.4, 2 * W - 0.3, 19, 5, 2 * W, 21.5, 'deski', { spod: true }).b(2.4, 2 * W - 0.3, 28.2, 5, 2 * W, 30, 'deski', { spod: true }).porecz(2.4, 21.6, 2.4, 28.1, 2 * W, 0xe0c8a0, 'bale').porecz(2.4, 28.1, 4.4, 28.1, 2 * W, 0xe0c8a0, 'bale');
    for (const z of [19.2, 29.8]) m.b(-4.6, 2 * W, z - 0.2, 4.6, 2 * W + 0.9, z + 0.2, K).blanki('x', -4.6, 4.6, z, 0.4, 2 * W + 0.9, K);
    m.skrzynia(1.2, 2 * W, 24.6, 1.1).skrzynia(3.5, 0, 28.6, 1.3).beczka(3.9, 0, 27.2).skrzynia(0.6, W, 28.6, 0.9).k('maszt', { x: 0, y: 2 * W + 0.9, z: 29.8, h: 4, dr: 'N' }).k('flaga', { x: 0, y: 2 * W - 0.4, z: 18.95, nx: 0, nz: -1, w: 1.8, h: 3, dr: 'N' });
    m.wyp('regal', 4.4, 0, 23, 3, { w: 1.8, towar: 'sloiki' }).wyp('kufer', 4.4, 0, 25, 3).zyrandol(1.4, 3.7, 24.4, { l: 0.8 }).wyp('stojakB', 3.3, W, 19.6, 0).wyp('dywan', 0, W, 24.6, 1, { w: 3.4, d: 2 }).zyrandol(0, 2 * W - 0.3, 24.4, { l: 0.8 }).wyp('tarcza', -4.4, W + 2, 25.5, 1).wyp('tarcza', -4.4, W + 2, 27.4, 1, { kolor: 0xa8421c }).wyp('zyrandol', 0, 3.7, -23.5 + 2.6, 0, { l: 0.8 });
    m.zaop(0, 2 * W, 28.9, 'kamizelka');
    // drzewa za murem
    const l = GRA.losowy(9); for (let i = 0; i < 130; i++) { const a = l() * 6.283, r = 62 + l() * 60; m.k('drzewo', { x: Math.cos(a) * r, y: -0.1, z: Math.sin(a) * r * 0.85, h: l.zakres(8, 13), r: 0.28, lisc: l() < 0.6, gra: false }); }
    m.pkt(0, 0, 14.3 + 3).pkt(0, W, 24).pkt(0, 2 * W, 22).pkt(0, W, -5).pkt(0, W, 31.6).pkt(0, W, -28).pkt(0, 0, -12).pkt(0, D, 5.5).pkt(0, 0, 21.5);
    return {
      dno: D, czasRundy: 170, bryly: m.bryly, szyby: m.szyby, grupy: m.grupy, zapasy: m.zapasy, strefa: (x, y) => (y >= 7 ? 'baszta' : y >= 3.5 ? 'mury' : y < -2.5 ? 'lochy' : null), ksztalty: m.ksztalty, punkty: m.punkty,
      kepki: [[-45, -26, -45, 12, 1, 0], [45, -26, 45, 12, -1, 0], [-26.7, -29, -26.7, 29, 1, 0], [26.7, -29, 26.7, 29, -1, 0], [-29.3, -29, -29.3, 29, -1, 0], [29.3, -29, 29.3, 29, 1, 0], [-34, -30, -13, -30, 0, 1], [13, -30, 34, -30, 0, 1], [-44, 30, -24, 30, 0, -1], [24, 30, 44, 30, 0, -1]],
      granice: { x0: -48, x1: 48, z0: -33, z1: 33, maxY: 9.5 },
      starty: { A: [[-43, -3.4], [-43.5, 0], [-43, 2.6]], B: [[43, 2.6], [43.5, 0], [43, -3.4]] },
      niebo: { mgla: 0xd8c8b0, mglaOd: 60, mglaDo: 210 },
      slonce: { x: -30, y: 42, z: 24, kolor: 0xffe2b0, moc: 2.5 }, swiatlo: { gora: 0xbcd0f0, dol: 0x8a7a68, moc: 1.5 }, tlo: 'wiatr', mapaTlo: '#6d675d',
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
