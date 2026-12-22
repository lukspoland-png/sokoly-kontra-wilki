// WYPOSAŻENIE: meble i drobiazgi stawiane na mapach. Tu są ich wymiary do kolizji (działa bez przeglądarki), wygląd: js/meble.js
// kier: w którą stronę patrzy przód: 0 = +z, 1 = +x, 2 = -z, 3 = -x; punkt (x,y,z) leży na środku tylnej krawędzi (przy ścianie).
(function (G) {
  'use strict';
  const GRA = G.GRA, B = GRA.Budowa.prototype;
  // bryły w układzie mebla [x0,y0,z0,x1,y1,z1], symetryczne w x; 1. znak: d = drewno (rozpada się), s = stałe, brak wpisu = sama ozdoba
  const T = {
    regal: (o) => ['d', [-o.w / 2, 0, 0, o.w / 2, o.h || 2, 0.36]], kredens: (o) => ['d', [-o.w / 2, 0, 0, o.w / 2, 0.92, 0.48], [-o.w / 2, 0.92, 0, o.w / 2, 1.95, 0.3]],
    kanapa: (o) => ['d', [-o.w / 2, 0, 0, o.w / 2, 0.85, 0.24], [-o.w / 2, 0, 0.24, o.w / 2, 0.45, 0.86]], biurko: (o) => ['d', [-o.w / 2, 0, 0, o.w / 2, 0.76, 0.72]],
    lozko: () => ['d', [-1, 0, 0, 1, 0.55, 0.92]], prycza: () => ['s', [-1, 0, 0, 1, 0.5, 0.85], [-1, 1.35, 0, 1, 1.6, 0.85]], witryna: (o) => ['d', [-o.w / 2, 0, 0, o.w / 2, 1.25, 0.66]],
    wieszak: (o) => ['d', [-o.w / 2, 0.3, 0.1, o.w / 2, 1.6, 0.55]], warzywa: (o) => ['d', [-o.w / 2, 0, 0, o.w / 2, 0.78, 0.9]], lawka: () => ['d', [-0.85, 0, 0.05, 0.85, 0.48, 0.55], [-0.85, 0.48, 0.05, 0.85, 0.9, 0.16]],
    slupO: () => ['s', [-0.5, 0, -0.5, 0.5, 2.7, 0.5]], skrzynkaP: () => ['s', [-0.24, 0, 0, 0.24, 1.35, 0.36]], swietlik: (o) => ['s', [-o.w / 2, 0, -0.7, o.w / 2, 0.75, 0.7]], went: () => ['s', [-0.55, 0, -0.55, 0.55, 0.95, 0.55]],
    beczki: () => ['d', [-0.95, 0, 0, 0.95, 1.35, 0.95]], stojakB: () => ['d', [-0.85, 0, 0, 0.85, 1.1, 0.35]], palenisko: () => ['s', [-0.7, 0, 0, 0.7, 0.8, 0.9], [-0.7, 1.7, 0, 0.7, 2.3, 0.9]], kowadlo: () => ['s', [-0.35, 0, -0.2, 0.35, 0.85, 0.2]], studnia: () => ['s', [-0.8, 0, -0.8, 0.8, 0.85, 0.8]], kufer: () => ['d', [-0.5, 0, 0, 0.5, 0.6, 0.55]],
    pulpit: (o) => ['s', [-o.w / 2, 0, 0, o.w / 2, 1.0, 0.6]], ladunek: () => ['d', [-0.95, 0, -0.75, 0.95, 1.35, 0.75]], worki: () => ['d', [-0.7, 0, -0.45, 0.7, 0.75, 0.45]], warsztat: (o) => ['d', [-o.w / 2, 0, 0, o.w / 2, 0.88, 0.7]],
    koziol: () => ['d', [-0.7, 0, -0.35, 0.7, 0.8, 0.35]], ul: () => ['d', [-0.3, 0, -0.3, 0.3, 1.1, 0.3]], lodka: () => ['d', [-1.6, 0, -0.6, 1.6, 0.55, 0.6]], stolik: () => ['d', [-0.35, 0, 0, 0.35, 0.5, 0.45]], butle: () => ['s', [-0.45, 0, 0, 0.45, 1.5, 0.36]],
  };
  GRA.WYMIARY = T;
  B.wyp = function (n, x, y, z, kier, o) {
    kier = kier || 0; o = Object.assign({ w: 1.6 }, o); const p = T[n] && T[n](o), W = ([a, b, c, d, e, f]) => [[a, b, c, d, e, f], [c, b, -d, f, e, -a], [-d, b, -f, -a, e, -c], [-f, b, a, -c, e, d]][kier];
    const f = () => { if (p) for (const q of p.slice(1)) { const r = W(q); this.b(x + r[0], y + r[1], z + r[2], x + r[3], y + r[4], z + r[5], p[0] === 'd' ? 'deski' : 'metal', { widok: false, mapka: y > (this.dno || 0) + 0.3 && y < 0.5 && p[0] === 's' ? undefined : false }); } this.k('rek', Object.assign({}, o, { n, x, y, z, ry: (kier * Math.PI) / 2, zi: Math.round(Math.abs(x * 31 + z * 17 + y * 7)) })); };
    if (p && p[0] === 'd') this.kruche('drewno', f); else f(); return this;
  };
  // lampy, które naprawdę oświetlają otoczenie; y = sufit (wisząca, jarzeniówka) albo wysokość na ścianie (kinkiet)
  B.wiszaca = function (x, y, z, o) { o = Object.assign({ l: 0.7, kolor: 0xffc880, zas: 5.5, moc: 1 }, o); this.wyp('wisi', x, y, z, 0, { l: o.l, klosz: o.klosz }); return this.k('lampa', { x, y: y - o.l - 0.12, z, r: 0.8, kolor: o.kolor, zas: o.zas, moc: o.moc }); };
  B.jarzeniowka = function (x, y, z, kier, o) { o = Object.assign({ kolor: 0xe8f0ff, zas: 6, moc: 1 }, o); this.wyp('jarz', x, y, z, kier); return this.k('lampa', { x, y: y - 0.16, z, r: 0.7, kolor: o.kolor, zas: o.zas, moc: o.moc }); };
  B.kinkiet = function (x, y, z, kier, o) { o = Object.assign({ kolor: 0xffc880, zas: 4.5, moc: 0.9 }, o); this.wyp('kinkiet', x, y, z, kier); const s = [[0, 1], [1, 0], [0, -1], [-1, 0]][kier]; return this.k('lampa', { x: x + s[0] * 0.2, y: y + 0.12, z: z + s[1] * 0.2, r: 0.7, kolor: o.kolor, zas: o.zas, moc: o.moc }); };
  B.zyrandol = function (x, y, z, o) { o = Object.assign({ l: 0.9, zas: 7, moc: 1.1 }, o); this.wyp('zyrandol', x, y, z, 0, { l: o.l }); return this.k('lampa', { x, y: y - o.l + 0.2, z, r: 0.9, kolor: 0xffb860, zas: o.zas, moc: o.moc }); };
  B.latarenka = function (x, y, z, o) { o = Object.assign({ zas: 5, moc: 0.9 }, o); this.wyp('latarenka', x, y, z, 0); return this.k('lampa', { x, y: y - 0.16, z, r: 0.6, kolor: 0xffb860, zas: o.zas, moc: o.moc }); };
  // żywy ogień bez uchwytu (palenisko, ognisko)
  B.ogien = function (x, y, z) { return this.k('pochodnia', { x, y: y - 0.42, z, nx: 0, nz: 0, bez: 1 }); };
  // roślina w donicy
  B.donica = function (x, y, z, h) { h = h || 0.9; return this.wyp('donica', x, y, z, 0).k('krzak', { x, y: y + 0.42, z, r: h * 0.42, maly: true }); };
  // sznur żarówek albo kabel między dwoma punktami
  B.sznur = function (a, b, zwis, zar, kolor) { const n = 8; let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - zwis * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; this.k('pret', { a: p, b: q, r: 0.012, seg: 3, mat: 'metal', kolor: 0x1c1e20 }); if (zar && i < n) this.k('rek', { n: 'zarowka', x: q[0], y: q[1], z: q[2], ry: 0, kolor }); p = q; } return this; };
})(typeof window !== 'undefined' ? window : globalThis);
