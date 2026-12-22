// MAPY: opis trzech plansz jako lista brył. Ten sam opis zasila kolizje, boty, minimapę i grafikę.
// Mapy są symetryczne obrotowo (180 stopni), żeby żadna drużyna nie miała lepiej.
(function (G) {
  'use strict';
  const GRA = G.GRA;

  class Budowa {
    constructor() { this.bryly = []; this.ksztalty = []; this.r = null; }
    // Prostopadłościan od (x0,y0,z0) do (x1,y1,z1)
    b(x0, y0, z0, x1, y1, z1, mat, o) {
      o = o || {};
      const p = { x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), mat };
      if (o.kolizja !== false) this.bryly.push(Object.assign({}, p, { ruch: o.ruch, kule: o.kule, wzrok: o.wzrok, mapka: o.mapka }));
      if (o.widok !== false) this.ksztalty.push(Object.assign({ typ: 'box', kolor: o.kolor, uv: o.uv }, p));
      return this;
    }
    // Prostopadłościan od środka: x,z środek, y spód, szer, wys, głęb
    c(x, y, z, w, h, d, mat, o) { return this.b(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, mat, o); }
    k(typ, dane) { this.ksztalty.push(Object.assign({ typ }, dane)); return this; }
    // Ściana wzdłuż osi 'x' lub 'z' z otworami [{a,b,y0,y1}] (współrzędne wzdłuż ściany)
    sciana(os, a0, a1, c, gr, y, h, mat, otwory, o) {
      if (a0 > a1) [a0, a1] = [a1, a0];
      const w = (p, q, y0, y1) => {
        if (q - p < 0.01 || y1 - y0 < 0.01) return;
        if (os === 'x') this.b(p, y0, c - gr / 2, q, y1, c + gr / 2, mat, o); else this.b(c - gr / 2, y0, p, c + gr / 2, y1, q, mat, o);
      };
      let p = a0;
      const ot = (otwory || []).map((t) => ({ a: Math.min(t.a, t.b), b: Math.max(t.a, t.b), y0: t.y0 || 0, y1: t.y1 })).sort((m, n) => m.a - n.a);
      for (const t of ot) { w(p, t.a, y, y + h); w(t.a, t.b, y, y + t.y0); w(t.a, t.b, y + t.y1, y + h); p = t.b; }
      w(p, a1, y, y + h);
      return this;
    }
    // Schody: start (x,z) = środek dolnej krawędzi, kier 'x+','x-','z+','z-'
    schody(x, z, kier, szer, y0, y1, mat, o) {
      const n = Math.round((y1 - y0) / 0.25), gl = 0.4, s = kier[1] === '+' ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const a = i * gl * s, b = (i + 1) * gl * s, t = y0 + ((i + 1) * (y1 - y0)) / n;
        if (kier[0] === 'x') this.b(x + a, y0, z - szer / 2, x + b, t, z + szer / 2, mat, o); else this.b(x - szer / 2, y0, z + a, x + szer / 2, t, z + b, mat, o);
      }
      return this;
    }
    // Blanki (zęby muru) wzdłuż ściany
    blanki(os, a0, a1, c, gr, y, mat, o) {
      if (a0 > a1) [a0, a1] = [a1, a0];
      const n = Math.max(1, Math.round((a1 - a0) / 1.6)), k = (a1 - a0) / n;
      for (let i = 0; i < n; i++) {
        const p = a0 + i * k, q = p + k * 0.6;
        if (os === 'x') this.b(p, y, c - gr / 2, q, y + 0.7, c + gr / 2, mat, o); else this.b(c - gr / 2, y, p, c + gr / 2, y + 0.7, q, mat, o);
      }
      return this;
    }
    skrzynia(x, y, z, r, kolor) { return this.c(x, y, z, r, r, r, 'skrzynia', { uv: 'cale', kolor }); }
    beczka(x, y, z, kolor) {
      this.c(x, y, z, 0.7, 1.05, 0.7, 'metal', { widok: false });
      return this.k('model', { n: kolor ? 'm_beczka2' : 'm_beczka', x, y, z, h: 1.05, ry: x * 7 + z, kolor });
    }
  }
  const obie = (f) => { f(1); f(-1); };

  // ------------------------------------------------------------------ ZAMEK
  function zamek() {
    const m = new Budowa(), K = 'kamien', NIE = { kolizja: false };
    m.k('podloga', { x0: -36, z0: -28, x1: 36, z1: 28, y: 0, mat: 'bruk' });
    // mury zewnętrzne
    m.b(-36, 0, -27, 36, 8, -25, K).b(-36, 0, 25, 36, 8, 27, K).b(-36, 0, -25, -34, 8, 25, K).b(34, 0, -25, 36, 8, 25, K);
    m.blanki('x', -34, 34, -25.3, 0.6, 8, K, NIE).blanki('x', -34, 34, 25.3, 0.6, 8, K, NIE);
    m.blanki('z', -25, 25, -34.3, 0.6, 8, K, NIE).blanki('z', -25, 25, 34.3, 0.6, 8, K, NIE);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      m.k('walec', { x: 34.5 * sx, y: 0, z: 25.5 * sz, r0: 3.6, r1: 3.4, h: 12, seg: 14, mat: K, kolor: 0xd8d2c8 });
      m.k('walec', { x: 34.5 * sx, y: 12, z: 25.5 * sz, r0: 4.1, r1: 4.1, h: 0.8, seg: 14, mat: K });
      m.k('walec', { x: 34.5 * sx, y: 12.8, z: 25.5 * sz, r0: 4.3, r1: 0.05, h: 6, seg: 14, mat: 'lupek' });
      m.b(31.7 * sx, 0, 22.7 * sz, 34 * sx, 8, 25 * sz, K, { widok: false });
    }
    // stołp (środek): sala na dole, taras u góry
    const drz = [{ a: -1.5, b: 1.5, y1: 2.7 }];
    m.sciana('x', -8, 8, -6.5, 1, 0, 3.6, K, drz).sciana('x', -8, 8, 6.5, 1, 0, 3.6, K, drz);
    m.sciana('z', -6, 6, -7.5, 1, 0, 3.6, K, drz).sciana('z', -6, 6, 7.5, 1, 0, 3.6, K, drz);
    m.b(-8, 3.6, -7, 8, 4, 7, 'deski', { kolor: 0xb8a088 });
    m.b(-1.5, 0, -1.5, 1.5, 3.6, 1.5, K, { kolor: 0xbcb4a8 });
    m.b(-2, 4, -2, 2, 9, 2, K).k('stozek4', { x: 0, y: 9, z: 0, w: 5, h: 4, d: 5, mat: 'lupek' });
    obie((s) => {
      m.b(4.0 * s, 0, 3.0 * s, 5.0 * s, 3.6, 4.0 * s, K).b(4.0 * s, 0, -3.0 * s, 5.0 * s, 3.6, -4.0 * s, K);
      m.skrzynia(-5.9 * s, 0, 4.9 * s, 1.1);
      // schody na taras i balustrada
      m.schody(-14.4 * s, 5.5 * s, s > 0 ? 'x+' : 'x-', 2.8, 0, 4, K, { kolor: 0xd0c8bc });
      m.b(-14.4 * s, 0, 6.9 * s, -8 * s, 0.9, 7.2 * s, K, NIE);
      m.sciana('x', -8 * s, 8 * s, 6.8 * s, 0.4, 4, 0.8, K).blanki('x', -8 * s, 8 * s, 6.8 * s, 0.4, 4.8, K);
      m.sciana('z', -6.6 * s, 4 * s, -7.8 * s, 0.4, 4, 0.8, K).blanki('z', -6.6 * s, 4 * s, -7.8 * s, 0.4, 4.8, K);
      m.skrzynia(-4.5 * s, 4, 3.6 * s, 1.1);
      // mury dzielące dziedziniec od placów startowych
      m.sciana('z', -21 * s, 25 * s, -23 * s, 1.2, 0, 4.6, K, s > 0
        ? [{ a: -19.5, b: -16, y1: 3 }, { a: -2, b: 2, y1: 3.4 }, { a: 17, b: 20.5, y1: 3 }]
        : [{ a: 19.5, b: 16, y1: 3 }, { a: -2, b: 2, y1: 3.4 }, { a: -17, b: -20.5, y1: 3 }]);
      m.blanki('z', -21 * s, 25 * s, -23 * s, 1.2, 4.6, K, NIE);
      // osłony na placu startowym i dziedzińcu
      m.b(-27.5 * s, 0, -2.2 * s, -26.7 * s, 1.5, 2.2 * s, K, { kolor: 0xc8c0b4 });
      m.skrzynia(-19 * s, 0, 1.2 * s, 1.3).skrzynia(-19 * s, 0, 2.6 * s, 1.3).skrzynia(-19 * s, 1.3, 1.9 * s, 1.1);
      m.skrzynia(-20.8 * s, 0, -9 * s, 1.3).beczka(-19.4 * s, 0, -9.3 * s).beczka(-20.9 * s, 0, -7.6 * s);
      m.beczka(-29 * s, 0, 12 * s).beczka(-28.2 * s, 0, 12.5 * s).skrzynia(-31 * s, 0, 14 * s, 1.4).skrzynia(-31 * s, 0, -12 * s, 1.4);
      // wóz z sianem
      m.c(-13 * s, 0.55, -11.5 * s, 3.4, 0.2, 1.8, 'deski').c(-13 * s, 0.75, -11.5 * s, 3.1, 0.95, 1.6, 'siano').c(-13 * s, 0, -11.5 * s, 3.2, 0.55, 1.6, 'deski', { widok: false });
      for (const dx of [-1.1, 1.1]) for (const dz of [-1, 1]) m.k('kolo', { x: -13 * s + dx, y: 0.5, z: -11.5 * s + dz, r: 0.5, g: 0.14, os: 'z', mat: 'deski', kolor: 0x8a6a48 });
      // murek i kolumna
      m.b(9 * s, 0, 10.6 * s, 13.5 * s, 1.15, 11.4 * s, K).c(17 * s, 0, 8 * s, 1.2, 4.5, 1.2, K).c(17 * s, 4.5, 8 * s, 1.6, 0.4, 1.6, K, NIE);
      m.k('kula', { x: 17 * s, y: 5.3, z: 8 * s, rx: 0.45, ry: 0.45, rz: 0.45, mat: K, kolor: 0xffe0a0 });
      // chorągwie
      for (const z of [-5, 5]) m.c(-23.68 * s, 1.9, z * s, 0.08, 2.3, 1.2, 'tkanina', { kolizja: false, kolor: s > 0 ? 0x2f6fd0 : 0xd0602f }).c(-22.32 * s, 1.9, z * s, 0.08, 2.3, 1.2, 'tkanina', { kolizja: false, kolor: s > 0 ? 0x2f6fd0 : 0xd0602f });
    });
    // północ: ganek obronny (mur, po którym się chodzi)
    m.b(-22, 0, -25, 22, 3, -21, K, { kolor: 0xd4ccc0 });
    m.schody(-26.8, -23, 'x+', 3.6, 0, 3, K).schody(26.8, -23, 'x-', 3.6, 0, 3, K).schody(0, -16.2, 'z-', 3.6, 0, 3, K);
    m.sciana('x', -22, -1.9, -21.2, 0.4, 3, 0.75, K).sciana('x', 1.9, 22, -21.2, 0.4, 3, 0.75, K);
    m.blanki('x', -22, -1.9, -21.2, 0.4, 3.75, K).blanki('x', 1.9, 22, -21.2, 0.4, 3.75, K);
    m.skrzynia(-10, 3, -24.2, 1.2).skrzynia(10, 3, -24.2, 1.2).c(0, 3, -24.2, 3, 1.3, 0.8, K);
    m.k('luk', { x: -12, y: 0, z: -20.95, w: 3, h: 2.4 }).k('luk', { x: 12, y: 0, z: -20.95, w: 3, h: 2.4 });
    // pochodnie na murach i przy bramach
    const og = (x, y, z, nx, nz) => m.k('pochodnia', { x, y, z, nx, nz });
    for (const x of [-27, -9, 9, 27]) og(x, 2.5, 25, 0, -1);
    for (const x of [-16, -6.5, 6.5, 16]) og(x, 1.9, -21, 0, 1);
    obie((s) => { for (const z of [-15, -6, 6, 15]) og(-34 * s, 2.6, z, s, 0); for (const z of [-3.1, 3.1]) { og(-22.4 * s, 2.5, z, s, 0); og(-23.6 * s, 2.5, z, -s, 0); } for (const x of [-2.4, 2.4]) { og(x, 2.3, 7 * s, 0, s); og(x, 2.2, 6 * s, 0, -s); } og(2 * s, 6, 0, s, 0); og(-8 * s, 2.3, 2.4, -s, 0); og(-8 * s, 2.3, -2.4, -s, 0); });
    // południe: stajnia i przejście za nią
    for (let x = -14; x <= 14; x += 4) m.c(x, 0, 14.5, 0.5, 3.2, 0.5, 'deski', { kolor: 0x9a7a58 });
    m.sciana('x', -14.3, 14.3, 21.2, 0.4, 0, 3.2, 'deski', [{ a: -9, b: -6.5, y1: 2.5 }, { a: 6.5, b: 9, y1: 2.5 }, { a: -2, b: 2, y0: 1.1, y1: 2.2 }]);
    m.sciana('z', 14.3, 21.4, -14.3, 0.4, 0, 3.2, 'deski', [{ a: 16.5, b: 19, y1: 2.5 }]).sciana('z', 14.3, 21.4, 14.3, 0.4, 0, 3.2, 'deski', [{ a: 16.5, b: 19, y1: 2.5 }]);
    m.b(-14.6, 3.2, 14, 14.6, 3.45, 21.6, 'deski', { kolor: 0xa08060 }).k('dach', { x0: -15, x1: 15, z0: 13.6, z1: 22, y: 3.45, h: 2.6, os: 'x', mat: 'dachowka' });
    for (const x of [-10.5, 0, 10.5]) m.c(x, 0, 18, 1.6, 1.1, 1.1, 'siano').c(x + 0.2, 1.1, 18, 1.2, 0.7, 1, 'siano');
    m.c(-4.5, 0, 16, 0.3, 1.5, 2.6, 'deski').c(4.5, 0, 16, 0.3, 1.5, 2.6, 'deski').skrzynia(0, 0, 23.6, 1.3).beczka(-12, 0, 24.3).beczka(12, 0, 24.3);
    // studnia
    m.c(0, 0, 11.2, 2.0, 0.95, 2.0, K, { widok: false }).k('walec', { x: 0, y: 0, z: 11.2, r0: 1.15, r1: 1.1, h: 0.95, seg: 12, mat: K });
    m.k('walec', { x: 0, y: 0.8, z: 11.2, r0: 0.8, r1: 0.8, h: 0.17, seg: 12, mat: 'woda' });
    m.c(-0.95, 0.9, 11.2, 0.14, 1.7, 0.14, 'deski', NIE).c(0.95, 0.9, 11.2, 0.14, 1.7, 0.14, 'deski', NIE).k('dach', { x0: -1.4, x1: 1.4, z0: 10.2, z1: 12.2, y: 2.6, h: 0.8, os: 'x', mat: 'dachowka' });
    return {
      id: 'zamek', nazwa: 'Zamek', opis: 'Dziedziniec, stołp z tarasem i mur obronny, po którym można chodzić.',
      kepki: [[-34, -21, -34, 25, 1], [34, -21, 34, 25, -1], [-34, 25, 34, 25, 0, -1], [-22.4, -16, -22.4, 17, 1], [22.4, -17, 22.4, 16, -1], [-8, -6, -8, 6, -1], [8, -6, 8, 6, 1], [-22, -21, 22, -21, 0, 1]],
      granice: { x0: -34, x1: 34, z0: -25, z1: 25, maxY: 7 }, bryly: m.bryly, ksztalty: m.ksztalty,
      starty: { A: [[-31, -4], [-31.5, 0], [-31, 4]], B: [[31, 4], [31.5, 0], [31, -4]] },
      punkty: [[-18, 0, -13], [18, 0, 13], [0, 0, -12], [0, 4, 4.5], [0, 4, -4.5], [-12, 3, -23], [12, 3, -23], [0, 3, -22.7], [-8, 0, 16.5], [8, 0, 16.5], [0, 0, 19.5], [-5, 0, 0], [5, 0, 0], [-17, 0, 10], [17, 0, -11], [0, 0, 24], [-28, 0, 0], [28, 0, 0]],
      niebo: { gora: '#3f6fb0', dol: '#e8c9a0', chmury: 0.55, mgla: 0xd8c8b0, mglaOd: 45, mglaDo: 170 },
      slonce: { x: -30, y: 42, z: 24, kolor: 0xffe2b0, moc: 2.5 }, swiatlo: { gora: 0xbcd0f0, dol: 0x8a7a68, moc: 1.55 }, tlo: 'wiatr', mapaTlo: '#6d675d',
    };
  }

  // ------------------------------------------------------------------ MIASTO
  function miasto() {
    const m = new Budowa(), NIE = { kolizja: false }, los = GRA.losowy(77);
    m.k('podloga', { x0: -50, z0: -42, x1: 50, z1: 42, y: 0, mat: 'asfalt' });
    m.b(-9.5, -0.2, -8, 9.5, 0.06, 8, 'chodnik').b(-23.5, -0.2, -21, -9.5, 0.06, -8, 'chodnik').b(9.5, -0.2, 8, 23.5, 0.06, 21, 'chodnik').b(9.5, -0.2, -21, 23.5, 0.06, -8, 'chodnik').b(-23.5, -0.2, 8, -9.5, 0.06, 21, 'chodnik');
    const kolory = [0xe8c48a, 0xd98f6a, 0xb8c8a0, 0xe0d8c8, 0xa8b8cc, 0xd8a8a0, 0xf0dcae, 0xc4a890];
    const okien = [0x4f7a5a, 0, 0x7a4a38]; let nrS = 0;
    const szyld = (os, zn, p, c) => m.k('szyld', { os, zn, x: os === 'x' ? p : c, z: os === 'x' ? c : p, y: 2.66, w: 2.3, h: 0.56, nr: nrS++ });
    // okna na ścianie: strona 'x+','x-','z+','z-'
    const okna = (os, zn, a0, a1, c, y0, y1, drzwi) => {
      const n = Math.max(1, Math.floor((a1 - a0) / 2.6)), k = (a1 - a0) / n;
      for (let i = 0; i < n; i++) for (let y = y0; y + 1.7 < y1; y += 3) {
        const p = a0 + (i + 0.5) * k, d = 0.07 * zn, dr = drzwi && y === y0 && i === (n >> 1);
        if (dr) szyld(os, zn, p, c);
        const w = dr ? 0.75 : 0.6, h0 = dr ? 0 : y, h1 = dr ? 2.4 : y + 1.7;
        const q = (r, e, a, b, mat, kol) => os === 'x' ? m.b(p - r, a, c, p + r, b, c + e, mat, { kolizja: false, uv: 'cale', kolor: kol }) : m.b(c, a, p - r, c + e, b, p + r, mat, { kolizja: false, uv: 'cale', kolor: kol });
        q(w + 0.13, d, h0 - (dr ? 0 : 0.13), h1 + 0.13, 'beton', 0xf4efe6);
        q(w, d * 1.5, h0, h1, dr ? 'drzwi' : 'okno');
        if (!dr) { q(w + 0.2, d * 3.4, h0 - 0.2, h0 - 0.1, 'beton', 0xe4ded2); if (y > y0 && okien[(Math.abs(a0) * 10 | 0) % 3]) for (const e of [-1, 1]) { const P = p + e * (w + 0.36), r = 0.21, k = okien[(Math.abs(a0) * 10 | 0) % 3]; if (os === 'x') m.b(P - r, h0, c, P + r, h1, c + d * 1.2, 'okiennica', { kolizja: false, uv: 'cale', kolor: k }); else m.b(c, h0, P - r, c + d * 1.2, h1, P + r, 'okiennica', { kolizja: false, uv: 'cale', kolor: k }); } }
      }
    };
    // kamienice dookoła
    const rzad = (os, a0, a1, c0, c1, zn) => {
      let a = a0;
      while (a < a1 - 0.1) {
        let s = los.zakres(8, 12); if (a1 - a - s < 7) s = a1 - a;
        const h = los.zakres(9, 15), kol = los.z(kolory), q = los() < 0.3 ? 'cegla' : 'tynk';
        if (os === 'x') m.b(a, 0, c0, a + s, h, c1, q, { kolor: kol }).b(a, h, c0, a + s, h + 0.4, c1 , 'beton', NIE).b(a, 0, c1, a + s, 0.7, c1 + 0.1 * zn, 'beton', NIE);
        else m.b(c0, 0, a, c1, h, a + s, q, { kolor: kol }).b(c0, h, a, c1, h + 0.4, a + s, 'beton', NIE).b(c1, 0, a, c1 + 0.1 * zn, 0.7, a + s, 'beton', NIE);
        okna(os, zn, a + 0.4, a + s - 0.4, c1, 1.3, h, true);
        a += s;
      }
    };
    rzad('x', -36, 36, -33, -27, 1); rzad('x', -36, 36, 33, 27, -1); rzad('z', -27, 27, -42, -36, 1); rzad('z', -27, 27, 42, 36, -1);
    const auto = (x, z, os, kol) => {
      const L = 4.2, S = 1.8, p = (dx, dz, w, d) => os === 'x' ? [x + dx, z + dz, w, d] : [x + dz, z + dx, d, w];
      const cc = (dx, y, dz, w, h, d, mat, o) => { const t = p(dx, dz, w, d); m.c(t[0], y, t[1], t[2], h, t[3], mat, o); };
      cc(0, 0.32, 0, L, 0.55, S, 'lakier', { widok: false }); cc(0, 0, 0, L - 0.4, 0.32, S - 0.1, 'metal', { widok: false });
      cc(-0.15, 0.87, 0, 2.3, 0.55, S - 0.2, 'szyba', { widok: false }); cc(-0.15, 1.42, 0, 2.1, 0.08, S - 0.24, 'lakier', { widok: false });
      m.k('model', { n: 'm_auto', x, y: 0, z, h: 1.5, ry: os === 'x' ? Math.PI / 2 : 0, kolor: kol });
    };
    const latarnia = (x, z) => {
      m.c(x, 0, z, 0.24, 4.5, 0.24, 'metal', { widok: false }).k('model', { n: 'm_latarnia', x, y: 0, z, h: 4.7, ry: 0 });
    };
    // fontanna
    m.c(0, 0, 0, 5, 0.6, 5, 'kamien', { widok: false }).k('walec', { x: 0, y: 0, z: 0, r0: 2.8, r1: 2.7, h: 0.6, seg: 20, mat: 'kamien' }).k('walec', { x: 0, y: 0.5, z: 0, r0: 2.4, r1: 2.4, h: 0.13, seg: 20, mat: 'woda' });
    m.c(0, 0.6, 0, 1.3, 2.6, 1.3, 'kamien').k('walec', { x: 0, y: 3.2, z: 0, r0: 0.5, r1: 1.2, h: 0.4, seg: 16, mat: 'kamien' }).k('kula', { x: 0, y: 4, z: 0, rx: 0.5, ry: 0.6, rz: 0.5, mat: 'kamien', kolor: 0xb8d0c0 });
    obie((s) => {
      const X = (a) => a * s, w = s > 0 ? 1 : -1;
      const ot = (a, b, y0, y1) => ({ a: a * s, b: b * s, y0, y1 });
      // dom, do którego można wejść (2 piętra)
      const kol = s > 0 ? 0xeed4aa : 0xb4c6d0;
      const elew = (os, a0, a1, c, dol, gora) => {
        m.sciana(os, a0, a1, c, 0.5, 0, 3.25, 'tynk', dol, { kolor: kol }).sciana(os, a0, a1, c, 0.5, 3.25, 3.25, 'tynk', gora, { kolor: kol });
        for (const g of gora) { const p = (g.a + g.b) / 2, d = Math.abs(g.b - g.a) + 0.3; if (os === 'x') m.c(p, 3.25 + g.y0 - 0.12, c, d, 0.12, 0.7, 'beton', NIE); else m.c(c, 3.25 + g.y0 - 0.12, p, 0.7, 0.12, d, 'beton', NIE); }
      };
      elew('x', X(-22), X(-10), X(-9.25), [ot(-17.3, -14.7, 0, 2.6), ot(-21, -18.7, 1.1, 2.4), ot(-13.3, -11, 1.1, 2.4)], [ot(-20.6, -18.6, 1, 2.3), ot(-17, -15, 1, 2.3), ot(-13.4, -11.4, 1, 2.3)]);
      elew('x', X(-22), X(-10), X(-19.75), [], [ot(-13.5, -11.5, 1, 2.3)]);
      elew('z', X(-19.5), X(-9.5), X(-21.75), [ot(-16.3, -13.7, 0, 2.6)], [ot(-14, -12, 1, 2.3)]);
      elew('z', X(-19.5), X(-9.5), X(-10.25), [ot(-17.3, -14.7, 0, 2.6)], [ot(-16.5, -14.5, 1, 2.3), ot(-12.5, -10.8, 1, 2.3)]);
      const pod = { kolor: 0xb89878 };
      m.b(X(-21.5), 3, X(-17.8), X(-10.5), 3.25, X(-9.5), 'deski', pod).b(X(-15.5), 3, X(-19.5), X(-10.5), 3.25, X(-17.8), 'deski', pod).b(X(-21.5), 3, X(-19.5), X(-20.7), 3.25, X(-17.8), 'deski', pod);
      m.schody(X(-20.7), X(-18.65), s > 0 ? 'x+' : 'x-', 1.7, 0, 3.25, 'deski');
      m.b(X(-20.7), 3.25, X(-17.8), X(-16), 4.2, X(-17.65), 'deski');
      m.b(X(-22.2), 6.5, X(-20.2), X(-9.8), 6.8, X(-8.8), 'beton').k('dach', { x0: Math.min(X(-22.4), X(-9.6)), x1: Math.max(X(-22.4), X(-9.6)), z0: Math.min(X(-20.4), X(-8.6)), z1: Math.max(X(-20.4), X(-8.6)), y: 6.8, h: 3, os: 'x', mat: s > 0 ? 'dachowka' : 'lupek' });
      m.b(X(-19.5), 0, X(-13), X(-18.7), 1.1, X(-10.8), 'deski').skrzynia(X(-12), 0, X(-13.5), 1.1).skrzynia(X(-12), 3.25, X(-13.4), 1).c(X(-19), 3.25, X(-12.5), 1.6, 0.9, 1, 'deski', { widok: false }).k('model', { n: 'm_skrzynka', x: X(-19), y: 3.25, z: X(-12.5), w: 1.6, h: 0.9, d: 1 });
      m.b(X(-21.5), 2.75, X(-9), X(-10.5), 2.9, X(-7.6), 'tkanina', { kolor: s > 0 ? 0xc03c3c : 0x2f7a5a, kolizja: false });
      // kamienica z bramą na przelot
      const kk = s > 0 ? 0xc88870 : 0xd8c890;
      m.b(X(10), 0, X(-20), X(22), 11, X(-16.5), 'cegla', { kolor: kk }).b(X(10), 0, X(-13), X(22), 11, X(-9), 'cegla', { kolor: kk }).b(X(10), 3.1, X(-16.5), X(22), 11, X(-13), 'cegla', { kolor: kk });
      m.b(X(9.8), 11, X(-20.2), X(22.2), 11.4, X(-8.8), 'beton', NIE);
      okna('x', w, Math.min(X(10.4), X(21.6)), Math.max(X(10.4), X(21.6)), X(-9), 1.3, 11, true); okna('x', -w, Math.min(X(10.4), X(21.6)), Math.max(X(10.4), X(21.6)), X(-20), 1.3, 11, false);
      okna('z', -w, Math.min(X(-19.6), X(-9.4)), Math.max(X(-19.6), X(-9.4)), X(10), 4.3, 11, false); okna('z', w, Math.min(X(-19.6), X(-9.4)), Math.max(X(-19.6), X(-9.4)), X(22), 4.3, 11, false);
      m.skrzynia(X(16), 0, X(-15.8), 1.2).beczka(X(17.2), 0, X(-15.9), 0x3a7a5a);
      // podest z balustradą między domami
      m.b(X(-6), 0, X(-20), X(6), 2.5, X(-12), 'beton');
      m.schody(X(-4.5), X(-8), s > 0 ? 'z-' : 'z+', 2.8, 0, 2.5, 'beton').schody(X(4.5), X(-24), s > 0 ? 'z+' : 'z-', 2.8, 0, 2.5, 'beton');
      const bal = { kolor: 0xd8d4cc };
      m.b(X(-3), 2.5, X(-12.3), X(6), 3.4, X(-12), 'beton', bal).b(X(-6), 2.5, X(-20), X(3), 3.4, X(-19.7), 'beton', bal).b(X(-6), 2.5, X(-19.7), X(-5.7), 3.4, X(-12), 'beton', bal).b(X(5.7), 2.5, X(-19.7), X(6), 3.4, X(-12.3), 'beton', bal);
      m.c(0, 2.5, X(-16), 2.4, 1.1, 1.2, 'kamien', { widok: false }).c(0, 2.5, X(-16), 2.4, 0.7, 1.2, 'kamien').k('krzak', { x: -0.55, y: 3.1, z: X(-16), r: 0.62 }).k('krzak', { x: 0.55, y: 3.1, z: X(-16), r: 0.62 });
      // autobus zasłaniający start, auta, śmietniki, bariery
      const bk = s > 0 ? 0x3a78c8 : 0xd87838;
      m.c(X(-26), 0.45, 0, 2.5, 1.05, 9, 'lakier', { kolor: bk }).c(X(-26), 1.5, 0, 2.44, 0.95, 8.9, 'szyba', { kolor: 0x7c94a4 }).c(X(-26), 2.45, 0, 2.5, 0.45, 9, 'lakier', { kolor: 0xf0ece0 }).c(X(-26), 0, 0, 2.2, 0.45, 8.6, 'metal', { kolor: 0x222222 });
      for (const z of [-3, 3]) for (const x of [-1.16, 1.16]) m.k('kolo', { x: X(-26) + x, y: 0.48, z, r: 0.48, g: 0.24, os: 'x', mat: 'guma', kolor: 0x222222 });
      for (const e of [-1, 1]) { for (const x of [-0.85, 0.85]) m.c(X(-26) + x, 0.75, 4.52 * e, 0.4, 0.22, 0.06, 'swiatlo', { kolizja: false, kolor: e > 0 ? 0xd8d4b8 : 0xa03024 }); m.c(X(-26), 0.42, 4.53 * e, 2.5, 0.2, 0.14, 'metal', { kolizja: false, kolor: 0x303236 }).c(X(-26), 0.78, 4.52 * e, 0.9, 0.3, 0.05, 'metal', { kolizja: false, kolor: 0x202224 }); }
      for (const x of [-1.255, 1.255]) m.c(X(-26) + x, 1.12, 0, 0.02, 0.12, 9, 'lakier', { kolizja: false, kolor: 0xf0ece0 });
      for (const z of [-2.9, -1, 1, 2.9]) for (const x of [-1.24, 1.24]) m.c(X(-26) + x, 1.5, z, 0.06, 0.95, 0.12, 'lakier', { kolor: bk, kolizja: false });
      auto(X(-14), X(-23.2), 'x', 0xd8b0a0); auto(X(16), X(-24.5), 'x', 0xb8d0b0); auto(X(-17), X(4.2), 'x', 0xffffff); auto(X(-24.5), X(-17), 'z', 0xa8bce0);
      m.c(X(-8), 0, X(-4.6), 0.5, 1.1, 2.6, 'beton', { kolor: 0xe0dcd4 }).c(X(8), 0, X(-5), 2.6, 1.1, 0.5, 'beton', { kolor: 0xe0dcd4 });
      m.c(X(-8.6), 0, X(-22.5), 1.3, 1.35, 2.2, 'metal', { kolor: 0x3f7a50 }).c(X(-8.6), 1.35, X(-22.5), 1.4, 0.1, 2.3, 'metal', { kolor: 0x2c5a3a });
      m.skrzynia(X(-30), 0, X(9), 1.3).skrzynia(X(-30), 0, X(-9), 1.3).c(X(-28.7), 0, X(-9.2), 1.1, 1.1, 1.1, 'metal', { widok: false }).k('model', { n: 'm_kosz', x: X(-28.95), y: 0, z: X(-9.45), h: 1.05, ry: s }).k('model', { n: 'm_kosz', x: X(-28.42), y: 0, z: X(-8.95), h: 1.05, ry: 2 + s });
      m.c(X(-11.5), 0, X(-4), 2.2, 2.5, 2.2, 'deski', { kolor: 0xb4ccb8 }).k('stozek4', { x: X(-11.5), y: 2.5, z: X(-4), w: 3, h: 1, d: 3, mat: 'gont', kolor: 0x9fc4ac });
      latarnia(X(-9), X(7)); latarnia(X(9.2), X(7.4)); latarnia(X(-23), X(-7.3)); latarnia(X(-23), X(7.3));
    });
    return {
      id: 'miasto', nazwa: 'Miasto', opis: 'Rynek z fontanną, piętrowe domy, bramy i ciasne ulice.',
      granice: { x0: -36, x1: 36, z0: -27, z1: 27, maxY: 5.5 }, bryly: m.bryly, ksztalty: m.ksztalty,
      starty: { A: [[-33, -3.5], [-33.5, 0], [-33, 3.5]], B: [[33, 3.5], [33.5, 0], [33, -3.5]] },
      punkty: [[-16, 0, -14], [16, 0, 14], [-13, 3.25, -11], [13, 3.25, 11], [-16, 3.25, -11], [16, 3.25, 11], [0, 2.5, -14], [0, 2.5, 14], [0, 0, -6], [0, 0, 6], [16, 0, -14.4], [-16, 0, 14.4], [0, 0, -25], [0, 0, 25], [-20, 0, 0], [20, 0, 0], [-29, 0, -15], [29, 0, 15], [-29, 0, 15], [29, 0, -15]],
      niebo: { gora: '#5a7fae', dol: '#dfe6ea', chmury: 0.8, mgla: 0xd4dce2, mglaOd: 45, mglaDo: 170 },
      slonce: { x: 24, y: 46, z: 30, kolor: 0xfff2dc, moc: 2.3 }, swiatlo: { gora: 0xc8d8ea, dol: 0x8c867c, moc: 1.7 }, tlo: 'miasto', mapaTlo: '#55585c',
    };
  }

  // ------------------------------------------------------------------ LAS
  function las() {
    const m = new Budowa(), los = GRA.losowy(2024), NIE = { kolizja: false };
    const gorki = [[-19, 3, 7, 2.6], [-8, 20, 7, 2.2], [-22, -20, 7, 2.4], [8, 8.5, 5, 1.6], [-30, 15, 6, 1.8]];
    const place = [[-14, -11, 6.4, 0.7], [-14.5, 12, 6.6, 0.9]]; // równe miejsca pod budynki
    const gl = (t) => t * t * (3 - 2 * t);
    const wzor = (x, z) => {
      let h = 0.35 * Math.sin(x * 0.21) * Math.sin(z * 0.21) + 0.12 * Math.cos(x * 0.5) * Math.cos(z * 0.43);
      for (const g of gorki) for (let s = -1; s <= 1; s += 2) { const d = Math.hypot(x - g[0] * s, z - g[1] * s) / g[2]; if (d < 1) h += g[3] * gl(1 - d); }
      for (const p of place) for (let s = -1; s <= 1; s += 2) { const d = Math.hypot(x - p[0] * s, z - p[1] * s); if (d < p[2] + 3) h = GRA.lerp(p[3], h, gl(GRA.clamp((d - p[2]) / 3, 0, 1))); }
      const rz = Math.abs(x - 3 * Math.sin(z / 7)); if (rz < 4.2) h = GRA.lerp(-1.15, h, gl(GRA.clamp((rz - 0.9) / 3.3, 0, 1)));
      const br = Math.max(Math.abs(x) - 34, Math.abs(z) - 28); if (br > 0) h += 7 * gl(Math.min(1, br / 14));
      return h;
    };
    // mapa wysokości co 0,5 m - szybka i identyczna dla kolizji oraz grafiki
    const TX = 241, TZ = 217, wys = new Float32Array(TX * TZ);
    for (let j = 0; j < TZ; j++) for (let i = 0; i < TX; i++) wys[j * TX + i] = wzor(-60 + i / 2, -54 + j / 2);
    const teren = (x, z) => {
      const u = GRA.clamp((x + 60) * 2, 0, TX - 1.001), v = GRA.clamp((z + 54) * 2, 0, TZ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * TX + i;
      return (wys[k] * (1 - a) + wys[k + 1] * a) * (1 - b) + (wys[k + TX] * (1 - a) + wys[k + TX + 1] * a) * b;
    };
    m.k('teren', { x0: -60, z0: -54, x1: 60, z1: 54 });
    m.k('podloga', { x0: -8, z0: -40, x1: 8, z1: 40, y: -0.72, mat: 'woda' });
    // gdzie rośnie trawa: nie w budynkach, wodzie ani na wydeptanej ścieżce
    const trawa = (x, z) => teren(x, z) > -0.5 && Math.abs(z - 2.5 * Math.sin(x * 0.12)) > 1.5 && ![1, -1].some((s) => (Math.abs(x + 14 * s) < 4.6 && Math.abs(z + 11 * s) < 3.6) || (x * s > -19.4 && x * s < -9.6 && Math.abs(z - 12 * s) < 2.6));
    // niewidzialne granice
    m.b(-40, -5, -34, 40, 30, -30, 'skala', { widok: false, mapka: false }).b(-40, -5, 30, 40, 30, 34, 'skala', { widok: false, mapka: false }).b(-40, -5, -30, -36, 30, 30, 'skala', { widok: false, mapka: false }).b(36, -5, -30, 40, 30, 30, 'skala', { widok: false, mapka: false });
    const zajete = [[0, 0, 5.5], [-33, 0, 4], [33, 0, 4], [-33, -4, 3], [33, 4, 3], [-33, 4, 3], [33, -4, 3]];
    obie((s) => {
      const X = (a) => a * s, ot = (a, b, y0, y1) => ({ a: a * s, b: b * s, y0, y1 });
      // chata
      const y = 0.8, dr = 'bale';
      zajete.push([X(-14), X(-11), 7.5], [X(-12), X(12), 5.6], [X(-17.5), X(12), 4.5]);
      m.b(X(-18), y - 0.5, X(-14), X(-10), y, X(-8), 'deski');
      m.sciana('x', X(-18), X(-10), X(-13.8), 0.4, y, 2.8, dr, [ot(-15.2, -12.8, 1.1, 2)]).sciana('x', X(-18), X(-10), X(-8.2), 0.4, y, 2.8, dr, [ot(-12.7, -10.7, 0, 2.3), ot(-17, -15, 1.1, 2)]);
      m.sciana('z', X(-13.6), X(-8.4), X(-17.8), 0.4, y, 2.8, dr, [ot(-12.3, -9.7, 0, 2.3)]).sciana('z', X(-13.6), X(-8.4), X(-10.2), 0.4, y, 2.8, dr, [ot(-12, -10.4, 1.1, 2)]);
      m.b(X(-18), y + 2.8, X(-14), X(-10), y + 2.95, X(-8), 'deski').k('dach', { x0: Math.min(X(-18.6), X(-9.4)), x1: Math.max(X(-18.6), X(-9.4)), z0: Math.min(X(-14.7), X(-7.3)), z1: Math.max(X(-14.7), X(-7.3)), y: y + 2.9, h: 2.4, os: 'x', mat: 'gont' });
      m.c(X(-13), y, X(-12.9), 2, 0.85, 0.9, 'deski').beczka(X(-16.9), y, X(-9.1)).c(X(-16.3), y + 2.9, X(-12.6), 0.8, 2.6, 0.8, 'kamien', NIE);
      // ambona (wieża z podestem)
      const p = 0.9;
      for (const a of [-13.8, -10.2]) for (const b of [10.2, 13.8]) m.c(X(a), p - 0.3, X(b), 0.3, 3.1, 0.3, 'bale');
      m.b(X(-14), p + 2.8, X(10), X(-10), p + 3, X(14), 'deski').schody(X(-18.8), X(12), s > 0 ? 'x+' : 'x-', 1.8, p, p + 3, 'deski');
      m.b(X(-14), p + 3, X(10), X(-10), p + 3.95, X(10.15), 'deski').b(X(-14), p + 3, X(13.85), X(-10), p + 3.95, X(14), 'deski').b(X(-10.15), p + 3, X(10.15), X(-10), p + 3.95, X(13.85), 'deski').b(X(-14), p + 3, X(10.15), X(-13.85), p + 3.95, X(11), 'deski').b(X(-14), p + 3, X(13), X(-13.85), p + 3.95, X(13.85), 'deski');
      for (const a of [-13.8, -10.2]) for (const b of [10.2, 13.8]) m.c(X(a), p + 4, X(b), 0.18, 1.5, 0.18, 'bale', NIE);
      m.k('stozek4', { x: X(-12), y: p + 5.4, z: X(12), w: 5.2, h: 1.7, d: 5.2, mat: 'gont' });
      // powalone pnie i palisady
      const pien = (x, z, L, os) => { const g = Math.min(teren(x, z), teren(x + (os === 'x' ? L / 2 : 0), z + (os === 'z' ? L / 2 : 0)), teren(x - (os === 'x' ? L / 2 : 0), z - (os === 'z' ? L / 2 : 0))); m.c(x, g - 0.3, z, os === 'x' ? L : 0.8, 1.25, os === 'z' ? L : 0.8, 'kora', { widok: false }).k('kloda', { x, y: g + 0.5, z, r: 0.48, L, os, mat: 'kora' }); zajete.push([x, z, L / 2 + 1]); };
      pien(X(-25), X(-3), 5, 'z'); pien(X(-7), X(-4.5), 4, 'x'); pien(X(-20), X(-17), 5, 'x'); pien(X(-3.5), X(15), 4.5, 'z'); pien(X(-27), X(20), 4, 'x');
      const pal = (x0, x1, z) => { for (let x = x0; x < x1; x += 0.42) m.k('walec', { x: X(x), y: teren(X(x), X(z)) - 0.3, z: X(z), r0: 0.21, r1: 0.19, h: 2 + (x * 7 % 1) * 0.25, seg: 7, mat: 'kora' }).k('walec', { x: X(x), y: teren(X(x), X(z)) + 1.7 + (x * 7 % 1) * 0.25, z: X(z), r0: 0.19, r1: 0.01, h: 0.35, seg: 7, mat: 'bale' }); m.b(X(x0 - 0.2), teren(X((x0 + x1) / 2), X(z)) - 1, X(z - 0.2), X(x1), teren(X((x0 + x1) / 2), X(z)) + 1.8, X(z + 0.2), 'kora', { widok: false }); zajete.push([X((x0 + x1) / 2), X(z), 3.2]); };
      pal(-8, -4, -18); pal(-24, -20, 9);
      // skały
      const skala = (x, z, w, h, d) => { const g = teren(x, z); m.c(x, g - 0.8, z, w * 0.86, h + 0.72, d * 0.86, 'skala', { widok: false }).k('skala', { x, y: g + h * 0.32, z, rx: w * 0.58, ry: h * 0.72, rz: d * 0.58, mat: 'skala' }); zajete.push([x, z, Math.max(w, d) / 2 + 0.9]); };
      skala(X(-6), X(5), 2.6, 1.9, 2.2); skala(X(-28), X(-9), 3, 2.2, 2.4); skala(X(-9), X(-22), 3.2, 2.4, 2.6); skala(X(-16), X(24), 2.4, 1.6, 2.6); skala(X(-24), X(3.5), 2, 1.2, 2.4); skala(X(-19), X(-25), 2.4, 1.7, 2); skala(X(-1.5), X(23), 2, 1.3, 2);
      m.skrzynia(X(-9), teren(X(-9), X(1.5)), X(1.5), 1.2);
    });
    // most
    m.b(-4.6, 0.25, -1.6, 4.6, 0.45, 1.6, 'deski').b(-4.6, 0.45, -1.6, 4.6, 1.2, -1.45, 'deski', { widok: false }).b(-4.6, 0.45, 1.45, 4.6, 1.2, 1.6, 'deski', { widok: false });
    for (const z of [-1.52, 1.52]) { m.c(0, 1.12, z, 9.2, 0.1, 0.14, 'bale', NIE).c(0, 0.75, z, 9.2, 0.08, 0.1, 'bale', NIE); for (let x = -4.5; x <= 4.5; x += 1.5) m.c(x, -1.2, z, 0.16, 2.4, 0.16, 'bale', NIE); }
    // drzewa (parami, żeby było sprawiedliwie)
    const drzewo = (x, z, gra) => {
      const g = teren(x, z), h = los.zakres(6.5, 11), lisc = los() < 0.35, r = los.zakres(0.2, 0.32); los();
      if (gra) m.c(x, g - 0.5, z, r * 1.75, 7, r * 1.75, 'kora', { widok: false, mapka: 'drzewo' });
      m.k('drzewo', { x, y: g, z, h, r, lisc, gra });
      const ozdoba = lisc ? 24 : 0; for (let i = 0; i < ozdoba; i++) los(); // zachowuje kolejność losowania, więc układ mapy się nie zmienia
    };
    let n = 0;
    for (let i = 0; i < 900 && n < 46; i++) {
      const x = los.zakres(-34, 34), z = los.zakres(-28.5, 28.5);
      if (Math.hypot(x, z) < 5 || Math.abs(x - 3 * Math.sin(z / 7)) < 2.5) continue;
      if (zajete.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2])) continue;
      drzewo(x, z, true); drzewo(-x, -z, true); zajete.push([x, z, 3], [-x, -z, 3]); n++;
    }
    for (let i = 0; i < 150; i++) { const a = los() * Math.PI * 2, q = los.zakres(1.06, 1.5); const x = GRA.clamp(Math.cos(a) * 60, -37, 37) * q, z = GRA.clamp(Math.sin(a) * 60, -31, 31) * q; if (Math.abs(x) < 57 && Math.abs(z) < 51) drzewo(x, z, false); }
    // krzaki: zasłaniają widok, ale nie zatrzymują kul
    for (let i = 0, c = 0; i < 400 && c < 14; i++) {
      const x = los.zakres(-32, 32), z = los.zakres(-27, 27);
      if (Math.abs(x - 3 * Math.sin(z / 7)) < 3 || zajete.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] * 0.7)) continue;
      for (const s of [1, -1]) { const g = teren(x * s, z * s); m.c(x * s, g, z * s, 1.8, 1.2, 1.8, 'liscie', { ruch: false, kule: false, widok: false, mapka: false }); for (let k = 0; k < 6; k++) los(); m.k('krzak', { x: x * s, y: g, z: z * s, r: 1.05 }); }
      zajete.push([x, z, 3], [-x, -z, 3]); c++;
    }
    for (let i = 0; i < 90; i++) { const x = los.zakres(-34, 34), z = los.zakres(-28, 28); if (trawa(x, z)) m.k('paproc', { x, y: teren(x, z), z, r: los.zakres(0.5, 0.95) }); }
    return {
      id: 'las', nazwa: 'Las', opis: 'Pagórki, strumień z mostem, chaty i ambony wśród drzew.',
      granice: { x0: -36, x1: 36, z0: -30, z1: 30, maxY: 6 }, bryly: m.bryly, ksztalty: m.ksztalty, teren, trawa,
      starty: { A: [[-33, -4], [-33.5, 0], [-33, 4]], B: [[33, 4], [33.5, 0], [33, -4]] },
      punkty: [[-14, 0.8, -11], [14, 0.8, 11], [-12, 3.9, 12], [12, 3.9, -12], [0, 0.45, 0], [-19, 2.6, 3], [19, 2.6, -3], [-8, 2.2, 19], [8, 2.2, -19], [-22, 2, -21], [22, 2, 21], [0, -1, 9], [0, -1, -9], [-6, 0, -25], [6, 0, 25], [-28, 0, 24], [28, 0, -24]],
      niebo: { gora: '#6f9cc0', dol: '#e6e2c4', chmury: 0.5, mgla: 0xc4d0b8, mglaOd: 22, mglaDo: 95 },
      slonce: { x: -22, y: 40, z: -26, kolor: 0xffeec0, moc: 2.4 }, swiatlo: { gora: 0xc4dcc8, dol: 0x66704a, moc: 1.6 }, tlo: 'las', mapaTlo: '#4c6238',
    };
  }

  GRA.MAPY = { zamek, las, miasto };
  GRA.LISTA_MAP = [
    { id: 'zamek', nazwa: 'Zamek', opis: 'Dziedziniec, stołp z tarasem i mur obronny' },
    { id: 'las', nazwa: 'Las', opis: 'Pagórki, strumień, chaty i ambony' },
    { id: 'miasto', nazwa: 'Miasto', opis: 'Rynek, piętrowe domy i ciasne ulice' },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
