// LAS: jar, głęboki strumień z mostem i kładkami, chaty z gankiem, tartak, ambony myśliwskie, powalone pnie i gęsty podszyt.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  GRA.dodajMape('las', 'Las', 'Jar, rzeka z mostem i kładkami, chaty, tartak i ambony', () => {
    const m = new GRA.Budowa(-6), los = GRA.losowy(2024), NIE = { kolizja: false }, LUSTRO = -0.8;
    const gorki = [[-23, 3, 8, 3], [-9, 26, 8, 2.6], [-32, -14, 7, 2.2], [9, 9, 5, 1.7], [-37, 17, 8, 2.4], [-13, -14.5, 5, 1.3], [-40, 30, 8, 2.6]];
    const place = [[-21, -8.6, 6.8, 0.7], [-15.5, 13.5, 6.8, 0.9], [-30, 26, 7, 0.4], [-43.5, 0, 5, 0.3]]; // równe miejsca pod budynki
    const gl = (t) => t * t * (3 - 2 * t), rzeka = (z) => 3 * Math.sin(z / 7), sciezka = (x) => 2.5 * Math.sin(x * 0.12);
    const jarOs = (x) => -26 + 2.6 * Math.sin(x * 0.16); // oś jaru: od x=-41 do x=-9
    const wzor = (x, z) => {
      let h = 0.35 * Math.sin(x * 0.21) * Math.sin(z * 0.21) + 0.12 * Math.cos(x * 0.5) * Math.cos(z * 0.43);
      for (const g of gorki) for (let s = -1; s <= 1; s += 2) { const d = Math.hypot(x - g[0] * s, z - g[1] * s) / g[2]; if (d < 1) h += g[3] * gl(1 - d); }
      for (const p of place) for (let s = -1; s <= 1; s += 2) { const d = Math.hypot(x - p[0] * s, z - p[1] * s); if (d < p[2] + 3) h = GRA.lerp(p[3], h, gl(GRA.clamp((d - p[2]) / 3, 0, 1))); }
      for (let s = -1; s <= 1; s += 2) { const X = x * s, d = Math.abs(z * s - jarOs(X)), k = gl(GRA.clamp((X + 42) / 6, 0, 1)) * gl(GRA.clamp((-8 - X) / 6, 0, 1)); if (k > 0 && d < 4.6) { const w = 1 - gl(GRA.clamp((d - 1.5) / 3.1, 0, 1)); h = GRA.lerp(h, -2.1, w * k); h += 0.55 * k * Math.exp(-(((d - 4.4) / 1) ** 2)); } }
      const rz = Math.abs(x - rzeka(z)); if (rz < 4.6) h = GRA.lerp(-1.85, h, gl(GRA.clamp((rz - 1.1) / 3.5, 0, 1)));
      const br = Math.max(Math.abs(x) - 46.5, Math.abs(z) - 34.5); if (br > 0) h += 8 * gl(Math.min(1, br / 15));
      return h;
    };
    // mapa wysokości co 0,5 m - szybka i identyczna dla kolizji oraz grafiki
    const PX = 74, PZ = 62, TX = PX * 4 + 1, TZ = PZ * 4 + 1, wys = new Float32Array(TX * TZ);
    for (let j = 0; j < TZ; j++) for (let i = 0; i < TX; i++) wys[j * TX + i] = wzor(-PX + i / 2, -PZ + j / 2);
    const teren = (x, z) => {
      const u = GRA.clamp((x + PX) * 2, 0, TX - 1.001), v = GRA.clamp((z + PZ) * 2, 0, TZ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * TX + i;
      return (wys[k] * (1 - a) + wys[k + 1] * a) * (1 - b) + (wys[k + TX] * (1 - a) + wys[k + TX + 1] * a) * b;
    };
    m.k('teren', { x0: -PX, z0: -PZ, x1: PX, z1: PZ }).k('podloga', { x0: -9, z0: -48, x1: 9, z1: 48, y: LUSTRO, mat: 'woda' });
    // gdzie rośnie trawa: nie w budynkach, wodzie, na dnie jaru ani na wydeptanej ścieżce
    const wBud = (x, z) => [1, -1].some((s) => (x * s > -26.2 && x * s < -15.8 && Math.abs(z * s + 8.6) < 4.6) || (x * s > -23 && x * s < -13 && Math.abs(z * s - 13.5) < 2.6) || (x * s > -35.2 && x * s < -24.8 && Math.abs(z * s - 26) < 4.2));
    const wJarze = (x, z) => [1, -1].some((s) => x * s > -40 && x * s < -10 && Math.abs(z * s - jarOs(x * s)) < 1.7);
    const trawa = (x, z) => teren(x, z) > -0.55 && Math.abs(z - sciezka(x)) > 1.5 && !wBud(x, z) && !wJarze(x, z);
    for (const s of [-1, 1]) { m.b(-52, -8, 36 * s, 52, 40, 40 * s, 'skala', { widok: false, mapka: false }); m.b(48 * s, -8, -40, 52 * s, 40, 40, 'skala', { widok: false, mapka: false }); }
    const zajete = [[0, 0, 5.5]], wolne = (x, z, k) => !zajete.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] * (k || 1)), zaj = (x, z, r) => zajete.push([x, z, r], [-x, -z, r]);
    for (const z of [-4, 0, 4]) zaj(-44, z, 3.4);
    zaj(-21, -8.6, 8); zaj(-14, 13.5, 5.8); zaj(-20.5, 13.5, 4); zaj(-30, 26, 7.4); zaj(-1.9, -17, 5.5); zaj(-3, -9.5, 3);
    const os2 = (x, z) => m.T ? teren(-x, -z) : teren(x, z);
    m.oba('obrot', () => {
      // ===== chata z gankiem
      const y = 0.8, dr = 'bale', SZ = { szyby: 1 }, KR = { kruche: 1 }, PK = (x, z) => m.pkt(x, os2(x, z), z);
      m.b(-26, y - 0.6, -12.6, -16, y, -4.6, 'deski').b(-25.4, y - 0.6, -4.6, -16.6, y - 0.1, -2.6, 'deski').b(-23, y - 0.6, -2.6, -20.4, y - 0.35, -1.9, 'deski');
      m.sciana('x', -26, -16, -12.4, 0.4, y, 2.8, dr, [[-22.6, -20, 1.1, 2]], { szyby: 1, wyrwy: [[-19.7, -18.1, 2.2, 'drzwi', undefined, 0.16]] }).sciana('x', -26, -16, -4.8, 0.4, y, 2.8, dr, [[-22.4, -20.2, 0, 2.3], [-25, -23.6, 1, 2], [-18.8, -17.4, 1, 2]], SZ);
      m.sciana('z', -12.2, -5, -25.8, 0.4, y, 2.8, dr, [[-9.6, -7.6, 1.1, 2]], SZ).sciana('z', -12.2, -5, -16.2, 0.4, y, 2.8, dr, [[-11.6, -9.4, 0, 2.3]]).sciana('z', -12.2, -7.4, -20.4, 0.25, y, 2.8, 'deski', [[-10.6, -8.6, 0, 2.3]], KR).b(-16, y - 0.6, -11.7, -15.2, y - 0.35, -9.3, 'deski');
      m.b(-26, y + 2.8, -12.6, -16, y + 2.95, -4.6, 'deski', { spod: true }).k('dach', { x0: -26.6, x1: -15.4, z0: -13.4, z1: -3.8, y: y + 2.9, h: 2.9, mat: 'gont' }).b(-25.6, y + 2.55, -4.6, -16.4, y + 2.7, -2.4, 'gont', { kolizja: false, spod: true }); for (const x of [-25.3, -22.6, -19.4, -16.7]) m.c(x, y - 0.1, -2.75, 0.18, 2.7, 0.18, 'bale');
      m.porecz(-25.3, -2.75, -23.2, -2.75, y - 0.1, 0xe8d0a8, 'bale', 0.9).porecz(-20.2, -2.75, -16.7, -2.75, y - 0.1, 0xe8d0a8, 'bale', 0.9);
      m.mebel(-18.2, y, -7, 1.9, 0.78, 0.95, 'deski', { kolor: 0xc09a70 }).mebel(-18.2, y, -5.9, 1.7, 0.42, 0.35, 'deski', { mapka: false }).mebel(-24.6, y, -10.6, 1, 0.55, 2, 'deski').c(-24.6, y + 0.55, -10.5, 0.92, 0.12, 1.8, 'tkanina', { kolizja: false, kolor: 0x7a3a30 }).c(-24.9, y, -6, 0.9, 1.1, 0.9, 'cegla').c(-24.9, y + 1.1, -6, 0.4, 5.4, 0.4, 'cegla', NIE).beczka(-17, y, -11.8).k('model', { n: 'm_worek', x: -21, y, z: -11.6, h: 0.3, ry: 0.4 });
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4 - (i % 2 ? 1 : 0); j++) m.k('kloda', { x: -27 + (i % 2) * 0.02, y: y - 0.25 + j * 0.24, z: -11.8 + i * 0.25 - (j % 2) * 0.12, r: 0.12, L: 1, os: 'x', mat: 'kora' }); m.c(-27, y - 0.6, -10.8, 1, 1.2, 2.4, 'kora', { widok: false });
      // ===== ambona myśliwska ze schodami
      const p = 0.9; for (const a of [-16.9, -13.1]) for (const b of [11.6, 15.4]) { m.c(a, p - 0.3, b, 0.28, 3.1, 0.28, 'bale').c(a, p + 3.9, b, 0.18, 1.6, 0.18, 'bale', NIE); } for (const b of [11.6, 15.4]) m.k('pret', { a: [-16.9, p, b], b: [-13.1, p + 2.7, b], r: 0.07, mat: 'bale' }).k('pret', { a: [-13.1, p, b], b: [-16.9, p + 2.7, b], r: 0.07, mat: 'bale' });
      m.b(-17.1, p + 2.8, 11.4, -12.9, p + 3, 15.6, 'deski', { spod: true }).schody(-21.9, 13.5, 'x+', 1.9, p, p + 3, 'deski', { azur: true });
      for (const q of [[-17.1, p + 3, 11.4, -15, p + 3.95, 11.55], [-15, p + 3, 11.4, -12.9, p + 3.95, 11.55], [-17.1, p + 3, 15.45, -15, p + 3.95, 15.6], [-15, p + 3, 15.45, -12.9, p + 3.95, 15.6], [-13.05, p + 3, 11.55, -12.9, p + 3.95, 13.5], [-13.05, p + 3, 13.5, -12.9, p + 3.95, 15.45], [-17.1, p + 3, 11.55, -16.95, p + 3.95, 12.5], [-17.1, p + 3, 14.5, -16.95, p + 3.95, 15.45]]) m.kruche('drewno', () => m.b(...q, 'deski')); m.k('stozek4', { x: -15, y: p + 5.5, z: 13.5, w: 5.4, h: 1.8, d: 5.4, mat: 'gont' });
      // ===== tartak: wiata z antresolą na siano i stosy desek
      const t = 0.45; for (const a of [-34.8, -30, -25.2]) for (const b of [22.4, 29.6]) m.c(a, t - 0.3, b, 0.32, 3.7, 0.32, 'bale'); m.sciana('x', -35, -25, 29.8, 0.25, t, 3.2, 'deski', [[-31.4, -29, 0, 2.4]], KR).sciana('z', 22.2, 29.8, -35, 0.25, t, 3.2, 'deski', [[24.6, 26.8, 0, 2.4]], KR).k('dach', { x0: -35.8, x1: -24.2, z0: 21.4, z1: 30.8, y: t + 3.3, h: 2.6, mat: 'gont' }).b(-35, t + 3.2, 22.2, -25, t + 3.35, 30, 'deski', { widok: false, mapka: false });
      m.kruche('drewno', () => m.b(-33.6, t - 0.2, 23.4, -30.6, t + 1, 24.4, 'deski', { kolor: 0xd8b888 }).b(-33.4, t + 1, 23.5, -30.8, t + 1.4, 24.3, 'deski', { kolor: 0xc8a878 })).kruche('drewno', () => m.c(-27.4, t - 0.2, 26, 3.6, 1.05, 1.1, 'deski', { kolor: 0xa88860 }).k('kolo', { x: -27.4, y: t + 1, z: 26, r: 0.55, g: 0.03, os: 'z', mat: 'metal' })).mebel(-33.6, t - 0.2, 28.6, 1.4, 1.2, 1, 'siano').rzecz('m_opona', -25.9, t - 0.05, 29, 0.6, 0.6, 0.3, { luz: true }).k('model', { n: 'm_kanister', x: -28.8, y: t, z: 29.3, h: 0.45, ry: 0.4 });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) m.k('kloda', { x: -29.6, y: os2(-29.6, 19) + 0.3 + j * 0.5, z: 18.2 + i * 0.6 + j * 0.3, r: 0.3, L: 5, os: 'x', mat: 'kora' }); m.c(-29.6, os2(-29.6, 19) - 0.3, 19.1, 5, 1.6, 2.4, 'kora', { widok: false }); 
      // ===== kładka na linach (z=-17) i pień przez rzekę (z=-9.5)
      const rx = rzeka(-17); m.b(rx - 4.8, 0.18, -18, rx + 4.8, 0.32, -16, 'deski', { spod: true }); m.porecz(rx - 4.8, -17.95, rx + 4.8, -17.95, 0.32, 0xe8d0a8, 'bale', 0.9).porecz(rx - 4.8, -16.05, rx + 4.8, -16.05, 0.32, 0xe8d0a8, 'bale', 0.9);
      const r2 = rzeka(-9.5); m.k('kloda', { x: r2, y: 0.14, z: -9.5, r: 0.5, L: 11, os: 'x', mat: 'kora' }).c(r2, -0.4, -9.5, 11, 1.02, 0.95, 'kora', { widok: false });
      // deski nad jarem
      const jx = -24, jz = jarOs(-24); m.b(jx - 0.95, 0.42, jz - 5.4, jx + 0.95, 0.58, jz + 5.4, 'deski', { spod: true }); for (const x of [-0.9, 0.9]) m.porecz(jx + x, jz - 4.6, jx + x, jz + 4.6, 0.58, 0xe8d0a8, 'bale', 0.9); zaj(jx, jz, 5); m.b(jx - 0.9, 0.1, jz - 5.9, jx + 0.9, 0.3, jz - 5.2, 'deski').b(jx - 0.9, 0.1, jz + 5.2, jx + 0.9, 0.3, jz + 5.9, 'deski');
      // ===== powalone pnie (modele) i duże kłody
      const pien = (x, z, L, os, mod) => { const dx = os === 'x' ? L / 2 : 0, dz = os === 'z' ? L / 2 : 0, g = Math.min(os2(x, z), os2(x + dx, z + dz), os2(x - dx, z - dz)), h = mod ? 0.75 : 1.25; m.c(x, g - 0.3, z, os === 'x' ? L * 0.92 : 0.8, h + 0.1, os === 'z' ? L * 0.92 : 0.8, 'kora', { widok: false }); if (mod) m.k('model', { n: mod, x, y: g - 0.12, z, h: L * (mod === 'm_pien' ? 0.16 : 0.256), ry: os === 'x' ? 0 : Math.PI / 2 }); else m.k('kloda', { x, y: g + 0.42, z, r: 0.48, L, os, mat: 'kora' }).k('model', { n: 'm_pniak', x: x + (dx ? dx + 1.3 : 0.3), y: g - 0.1, z: z + (dz ? dz + 1.3 : 0.3), h: 0.62, ry: x }); zaj(x, z, L / 2 + 0.8); };
      pien(-33, -4, 5, 'z'); pien(-8, -4.6, 4.2, 'x', 'm_pien2'); pien(-28, -17.5, 5, 'x', 'm_pien2'); pien(-5.2, 19, 4.6, 'z', 'm_pien2'); pien(-39, 10, 4.4, 'x', 'm_pien2'); pien(-12, -31.5, 5, 'x'); pien(-10, 5.6, 4.6, 'z', 'm_pien2'); pien(-41, -17, 4.6, 'z', 'm_pien2'); pien(-19, 31.5, 4.6, 'x', 'm_pien2');
      const pal = (x0, x1, z) => { const g = os2((x0 + x1) / 2, z); m.kruche('drewno', () => { for (let x = x0; x < x1; x += 0.42) { const h = 2 + (Math.abs(x) * 7 % 1) * 0.25, q = os2(x, z); m.k('walec', { x, y: q - 0.3, z, r0: 0.21, r1: 0.19, h, seg: 7, mat: 'kora' }).k('walec', { x, y: q - 0.3 + h, z, r0: 0.19, r1: 0.01, h: 0.35, seg: 7, mat: 'bale' }); } m.b(x0 - 0.2, g - 1, z - 0.2, x1, g + 1.8, z + 0.2, 'kora', { widok: false }); }); zaj((x0 + x1) / 2, z, 3.2); };
      pal(-10, -7.9, -21.4); pal(-7.7, -5.8, -21.4); pal(-31, -28.9, 8.4); pal(-28.7, -26.8, 8.4);
      const skala = (x, z, w, h, d) => { const g = os2(x, z); m.c(x, g - 0.8, z, w * 0.86, h + 0.72, d * 0.86, 'skala', { widok: false }).k('skala', { x, y: g + h * 0.32, z, rx: w * 0.58, ry: h * 0.72, rz: d * 0.58, mat: 'skala' }); zaj(x, z, Math.max(w, d) / 2 + 0.9); };
      skala(-7, 9.4, 2.6, 1.9, 2.2); skala(-34, -9.5, 3, 2.2, 2.4); skala(-13, -20.6, 3.2, 2.4, 2.6); skala(-19, 22.4, 2.4, 1.6, 2.6); skala(-28.6, 2.6, 2, 1.3, 2.4); skala(-20, -32.6, 2.6, 1.9, 2); skala(-4.4, 30, 2, 1.4, 2); skala(-41, 22.5, 3, 2.3, 2.4); skala(-9.4, -10.8, 2, 1.4, 1.8); skala(-39.6, -8.6, 2.2, 1.7, 2); skala(-24, 33.4, 2.4, 1.8, 2);
      // ===== wyposażenie: chata, ganek, tartak, obejście
      m.wyp('kredens', -20.27, y, -11.4, 1, { w: 1.4 }).wyp('regal', -19.7, y, -5, 2, { w: 0.9 }).wyp('skora', -22.8, y, -8.2, 1).wyp('poroze', -20.53, y + 2, -7.9, 3).wyp('obraz', -25.6, y + 1.6, -11.2, 1, { rys: 'gory', w: 0.8 }).wyp('zastawa', -18.2, y + 0.78, -7, 0, { w: 1.6 }).wyp('krzeslo', -18.6, y, -8.4, 0).wyp('krzeslo', -17.7, y, -8.45, 0).wyp('dywan', -18.3, y, -9.6, 0, { w: 2.4, d: 1.4, kolor: 0x4a6a4a }).wiszaca(-18.4, y + 2.8, -8, { l: 0.8 }).wiszaca(-23, y + 2.8, -8.4, { l: 0.8 }).ogien(-24.9, y + 1.18, -6);
      m.wyp('lawka', -18.1, y - 0.1, -4.58, 0).latarenka(-19.4, y + 2.45, -3).latarenka(-23, y + 2.45, -3).wyp('drabina', -26, y - 0.8, -7, 3, { h: 3.2 }); const na = (n, x, z, k, o, dy) => m.wyp(n, x, os2(x, z) - (dy || 0.03), z, k, o);
      na('siekiera', -28.4, -8.4, 0); na('koziol', -28.8, -5.8, 1); na('pranie', -14.2, -7.4, 1, { w: 3 }); for (const z of [23.6, 24.8, 26]) na('ul', -36.7, z, 3); na('drogowskaz', -7.2, 1.7, 0); na('ognisko', -14.6, 1.6, 0); m.ogien(-14.6, os2(-14.6, 1.6) + 0.25, 1.6); zaj(-14.6, 1.6, 2.6); zaj(-7.2, 1.7, 1); zaj(-28.6, -7, 2.4); m.k('kloda', { x: -14.6, y: os2(-14.6, 3) + 0.16, z: 3, r: 0.2, L: 1.9, os: 'x', mat: 'kora' }).c(-14.6, os2(-14.6, 3) - 0.2, 3, 1.9, 0.56, 0.4, 'kora', { widok: false, mapka: false });
      { const lx = rzeka(-25) - 3.3; na('lodka', lx, -25, 1, {}, 0.1); zaj(lx, -25, 2); } m.wyp('warsztat', -27, t, 29.67, 2, { w: 1.9 }).wyp('koziol', -32.2, t, 27.2, 0).latarenka(-30, t + 3.1, 25.6, { zas: 6 }).latarenka(-26.4, t + 3.1, 25.6).wyp('drabina', -34.88, t, 28.4, 1, { h: 3 }).wyp('krzeslo', -14, p + 3, 15.2, 2).latarenka(-15, p + 5.4, 13.5);
      m.zaop(-13.6, p + 3, 12.1, 'bron', 1).zaop(-23.2, y, -11.85, 'kamizelka').zaop(-27.4, os2(-27.4, 23.3), 23.3, 'amunicja').zaop(-18, os2(-18, jarOs(-18) + 1.1), jarOs(-18) + 1.1, 'granaty');
      PK(-12, -4); PK(-35, -31); PK(-43, 26); PK(-42, -16); PK(-9, 15); m.skrzynia(-10.4, os2(-10.4, 1), 1, 1.2).skrzynia(-24.6, y - 0.1, -3.6, 0.8); m.pkt(-21, y, -8.6).pkt(-15, p + 3, 13.5).pkt(-30, t, 26).pkt(-23, 3, 3).pkt(-9, 2.6, 26).pkt(-28, -2, jarOs(-28)).pkt(-16, -2, jarOs(-16)).pkt(-24, 0.58, jarOs(-24)).pkt(-37, 2.2, 17).pkt(rx, 0.32, -17).pkt(rzeka(12), -1.8, 12);
    });
    // most główny
    m.b(-5.2, 0.25, -1.7, 5.2, 0.45, 1.7, 'deski', { spod: true }).b(-5.2, 0.45, -1.7, 5.2, 1.2, -1.55, 'deski', { widok: false, kule: false, wzrok: false }).b(-5.2, 0.45, 1.55, 5.2, 1.2, 1.7, 'deski', { widok: false, kule: false, wzrok: false });
    for (const z of [-1.62, 1.62]) { m.c(0, 1.12, z, 10.4, 0.1, 0.14, 'bale', NIE).c(0, 0.75, z, 10.4, 0.08, 0.1, 'bale', NIE); for (let x = -5; x <= 5; x += 1.66) m.c(x, -1.9, z, 0.18, 3.1, 0.18, 'bale', NIE); } m.pkt(0, 0.45, 0);
    // ===== drzewa (parami, żeby było sprawiedliwie)
    const drzewo = (x, z, gra) => { const g = teren(x, z), h = los.zakres(7, 12.5), lisc = los() < 0.4, r = los.zakres(0.2, 0.34); if (gra) m.c(x, g - 0.5, z, r * 1.75, 7, r * 1.75, 'kora', { widok: false, mapka: 'drzewo' }); m.k('drzewo', { x, y: g, z, h, r, lisc, gra }); };
    let n = 0; for (let i = 0; i < 1600 && n < 62; i++) { const x = los.zakres(-46.5, 46.5), z = los.zakres(-34.5, 34.5); if (Math.hypot(x, z) < 5 || Math.abs(x - rzeka(z)) < 2.7 || Math.abs(z - sciezka(x)) < 1.4 || wJarze(x, z) || !wolne(x, z)) continue; drzewo(x, z, true); drzewo(-x, -z, true); zaj(x, z, 3.1); n++; }
    for (let i = 0; i < 230; i++) { const a = los() * Math.PI * 2, q = los.zakres(1.05, 1.5), x = GRA.clamp(Math.cos(a) * 75, -49, 49) * q, z = GRA.clamp(Math.sin(a) * 75, -37, 37) * q; if (Math.abs(x) < PX - 3 && Math.abs(z) < PZ - 3) drzewo(x, z, false); }
    // krzaki zasłaniają widok, ale nie zatrzymują kul
    for (let i = 0, c = 0; i < 700 && c < 24; i++) { const x = los.zakres(-44, 44), z = los.zakres(-33, 33); if (Math.abs(x - rzeka(z)) < 3 || wJarze(x, z) || !wolne(x, z, 0.7)) continue; for (const s of [1, -1]) { const g = teren(x * s, z * s); m.c(x * s, g, z * s, 1.8, 1.2, 1.8, 'liscie', { ruch: false, kule: false, widok: false, mapka: false }).k('krzak', { x: x * s, y: g, z: z * s, r: 1.05 }); } zaj(x, z, 2.6); c++; }
    // podszyt bez kolizji: paprocie kępami, małe krzewinki, kamienie, pniaki, gałęzie
    for (let i = 0; i < 70; i++) { const x = los.zakres(-46, 46), z = los.zakres(-34, 34); if (!trawa(x, z)) continue; const ile = 2 + los.int(0, 3); for (let k = 0; k < ile; k++) { const X = x + los.zakres(-1.4, 1.4), Z = z + los.zakres(-1.4, 1.4); if (trawa(X, Z)) m.k('paproc', { x: X, y: teren(X, Z), z: Z, r: los.zakres(0.45, 1) }); } }
    for (let i = 0; i < 46; i++) { const x = los.zakres(-46, 46), z = los.zakres(-34, 34); if (trawa(x, z) && wolne(x, z, 0.5)) m.k('krzak', { x, y: teren(x, z) - 0.1, z, r: los.zakres(0.3, 0.55), maly: true }); }
    for (let i = 0; i < 90; i++) { let x = los.zakres(-46, 46), z = los.zakres(-34, 34); if (i < 34) x = rzeka(z) + los.zakres(2.2, 4.6) * (los() < 0.5 ? -1 : 1); if (Math.abs(z) < 2.4 && Math.abs(x) < 6) continue; if (wBud(x, z)) continue; const r = los.zakres(0.14, 0.42); m.k('skala', { x, y: teren(x, z) + r * 0.25, z, rx: r * 1.3, ry: r * 0.8, rz: r, mat: 'skala' }); }
    for (let i = 0; i < 16; i++) { const x = los.zakres(-44, 44), z = los.zakres(-33, 33); if (trawa(x, z) && wolne(x, z, 0.8)) { m.k('model', { n: i % 2 ? 'm_pniak2' : 'm_pniak', x, y: teren(x, z) - 0.08, z, h: los.zakres(0.4, 0.55), ry: los() * 6 }); m.c(x, teren(x, z) - 0.3, z, 0.7, 0.7, 0.7, 'kora', { widok: false, mapka: false }); } }
    for (let i = 0; i < 44; i++) { const x = los.zakres(-46, 46), z = los.zakres(-34, 34); if (trawa(x, z)) m.wyp('grzyby', x, teren(x, z) - 0.02, z, 0, { kolor: i % 3 ? 0x9a6238 : 0xc03020 }); }
    for (let i = 0; i < 80; i++) { const x = los.zakres(-46, 46), z = los.zakres(-34, 34), a = los() * 6.3, L = los.zakres(0.5, 1.6), X = x + Math.cos(a) * L, Z = z + Math.sin(a) * L; if (teren(x, z) > -0.5 && !wBud(x, z) && !wBud(X, Z)) m.k('pret', { a: [x, teren(x, z) + 0.03, z], b: [X, teren(X, Z) + 0.05, Z], r: 0.025 + los() * 0.03, r2: 0.012, seg: 5, mat: 'kora' }); }
    return {
      dno: -6, czasRundy: 170, woda: { y: LUSTRO }, bryly: m.bryly, szyby: m.szyby, grupy: m.grupy, zapasy: m.zapasy, strefa: (x, y, z) => (y - teren(x, z) > 1.5 && y > 2 ? 'ambona' : y < -1.2 && Math.abs(x) > 9 ? 'jar' : null), ksztalty: m.ksztalty, punkty: m.punkty, teren, trawa,
      granice: { x0: -48, x1: 48, z0: -36, z1: 36, maxY: 7 },
      starty: { A: [[-44, -3.6], [-44.5, 0], [-44, 3.6]], B: [[44, 3.6], [44.5, 0], [44, -3.6]] },
      niebo: { mgla: 0xc4d0b8, mglaOd: 26, mglaDo: 115 },
      slonce: { x: -22, y: 40, z: -26, kolor: 0xffeec0, moc: 2.4 }, swiatlo: { gora: 0xc4dcc8, dol: 0x66704a, moc: 2.1 }, tlo: 'las', mapaTlo: '#4c6238',
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
