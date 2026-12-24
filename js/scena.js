// SCENA: zamienia opis mapy (kształty) na siatki 3D. Bryły łączone wg materiału = mało wywołań = płynnie na słabym laptopie.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  class Siatka {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
    w(x, y, z, nx, ny, nz, u, v, k, j) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(k.r * j, k.g * j, k.b * j); return this.p.length / 3 - 1; }
    q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
    // dokłada gotową geometrię z macierzą
    dodaj(geo, mat, kolor, skU) {
      const b = this.p.length / 3, k = new THREE.Color(kolor === undefined ? 0xffffff : kolor), p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, v = new THREE.Vector3(), m = mat || new THREE.Matrix4(), nm = new THREE.Matrix3().getNormalMatrix(m), s = skU || [1, 1], wl = kolor === undefined ? geo.attributes.color : null;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(u ? u.getX(i) * s[0] : 0, u ? u.getY(i) * s[1] : 0); if (wl) this.c.push(wl.getX(i), wl.getY(i), wl.getZ(i)); else this.c.push(k.r, k.g, k.b); }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) this.i.push(b + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) this.i.push(b + i);
    }
  }
  GRA.Siatka = Siatka;
  const TH = new THREE.Color();
  const S = {
    box(s, o, sk) {
      const k = TH.set(o.kolor === undefined ? 0xffffff : o.kolor), { x0, y0, z0, x1, y1, z1 } = o, cale = o.uv === 'cale', m = (v) => v / sk;
      // lekkie przyciemnienie przy ziemi (udaje cień kontaktowy)
      const d = (y0 <= 0.05 && y0 > -0.6 && y1 - y0 > 0.4) || (y0 < -1 && y1 - y0 > 1) ? 0.72 : 0.94;
      const f = (P, n, U) => { const t = P.map((p, i) => s.w(p[0], p[1], p[2], n[0], n[1], n[2], cale ? [0, 1, 1, 0][i] : U[i][0], cale ? [0, 0, 1, 1][i] : U[i][1], k, n[1] ? 1 : p[1] === y0 ? d : 1)); s.q(t[0], t[1], t[2], t[3]); };
      f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[m(x0), m(y0)], [m(x1), m(y0)], [m(x1), m(y1)], [m(x0), m(y1)]]);
      f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[m(-x1), m(y0)], [m(-x0), m(y0)], [m(-x0), m(y1)], [m(-x1), m(y1)]]);
      f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[m(-z1), m(y0)], [m(-z0), m(y0)], [m(-z0), m(y1)], [m(-z1), m(y1)]]);
      f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[m(z0), m(y0)], [m(z1), m(y0)], [m(z1), m(y1)], [m(z0), m(y1)]]);
      f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[m(x0), m(-z1)], [m(x1), m(-z1)], [m(x1), m(-z0)], [m(x0), m(-z0)]]);
      if (y0 > 0.1 || o.spod) f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[m(x0), m(z0)], [m(x1), m(z0)], [m(x1), m(z1)], [m(x0), m(z1)]]);
    },
    podloga(s, o, sk) {
      const k = TH.set(o.kolor === undefined ? 0xffffff : o.kolor), W = o.x1 - o.x0, H = o.z1 - o.z0, n = Math.max(W, H) > 200 ? 20 : 4; // podział z lekką zmianą jasności rozbija powtarzalność
      const nx = Math.ceil(W / n), nz = Math.ceil(H / n), b = s.p.length / 3, j0 = (x, z) => { const q = Math.sin(x * 12.99 + z * 78.23) * 43758.5; return 0.8 + (q - Math.floor(q)) * 0.22; };
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = Math.min(o.x1, o.x0 + i * n), z = Math.min(o.z1, o.z0 + j * n); s.w(x, o.y, z, 0, 1, 0, x / sk, -z / sk, k, o.mat === 'woda' ? 1 : j0(x, z)); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; s.q(a, a + nx + 1, a + nx + 2, a + 1); }
    },
    // pręt między dwoma punktami
    pret(s, o) { const L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]), g = new THREE.CylinderGeometry(o.r2 || o.r, o.r, L, o.seg || (o.r < 0.04 ? 5 : 8), 1, o.r < 0.12), d = VX.set(o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]).normalize(), m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(VY.set(0, 1, 0), d)); m.setPosition((o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2, (o.a[2] + o.b[2]) / 2); s.dodaj(g, m, o.kolor, [Math.max(1, Math.round(o.r * 4)), Math.max(1, L)]); },
    // wielokąt [x,z] wyciągnięty w górę (kadłub statku itp.)
    wyciag(s, o, sk) { const q = new THREE.Shape(o.p.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ExtrudeGeometry(q, { depth: o.y1 - o.y0, bevelEnabled: false, UVGenerator: undefined }); s.dodaj(g, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, o.y0, 0), o.kolor, [1 / sk, 1 / sk]); },
    // płachta straganu: lekko zwisający materiał z falbaną
    plachta(s, o) {
      const k = new THREE.Color(o.kolor), bi = new THREE.Color(0xe8dfcc), n = 8, b = s.p.length / 3, W = (o.x1 - o.x0) / n; void b;
      for (let i = 0; i < n; i++) { const kk = i % 2 ? bi : k, X0 = o.x0 + i * W, X1 = X0 + W, q = (t) => o.y0 + (o.y1 - o.y0) * t - Math.sin(t * Math.PI) * 0.09; for (let j = 0; j < 4; j++) { const t0 = j / 4, t1 = (j + 1) / 4, z0 = o.z0 + (o.z1 - o.z0) * t0, z1 = o.z0 + (o.z1 - o.z0) * t1; for (const g of [1, -1]) { const v = [[X0, q(t1), z1], [X1, q(t1), z1], [X1, q(t0), z0], [X0, q(t0), z0]].map((p) => s.w(p[0], p[1] + g * 0.004, p[2], 0, g, 0.1, p[0], p[2], kk, g > 0 ? 1 : 0.6)); if (g > 0) s.q(...v); else s.q(v[3], v[2], v[1], v[0]); } } for (const [z, y, g] of [[o.z1, o.y1, 1], [o.z0, o.y0, -1]]) for (const h of [1, -1]) { const v = [[X0, y - 0.2, z], [X1, y - 0.2, z], [X1, y, z], [X0, y, z]].map((p) => s.w(p[0], p[1], p[2] + h * g * 0.004, 0, 0, h * g, p[0], p[1], kk, 0.85)); if (h * g > 0) s.q(...v); else s.q(v[3], v[2], v[1], v[0]); } }
    },
    // kamienny sokół/wilk na cokole: prosta rzeźba z kul i stożków
    posag(s, o) { const E = (x, y, z, a, b, c, rz) => s.dodaj(new THREE.SphereGeometry(1, 14, 10), new THREE.Matrix4().makeRotationZ(rz || 0).multiply(new THREE.Matrix4().makeScale(a, b, c)).setPosition(o.x + x, o.y + y, o.z + z), 0xd8d2c6, [1, 1]); E(0, 0.5, 0, 0.26, 0.46, 0.24); E(0, 1.05, 0.02, 0.17, 0.18, 0.18); E(0, 1.02, 0.2, 0.05, 0.05, 0.12); for (const q of [-1, 1]) { E(q * 0.26, 0.55, -0.06, 0.09, 0.42, 0.2, q * 0.28); E(q * 0.1, 0.05, 0.06, 0.07, 0.09, 0.1); } },
    walec(s, o, sk) { const g = new THREE.CylinderGeometry(o.r1, o.r0, o.h, o.seg || 10, 1, o.r1 < 0.06); s.dodaj(g, new THREE.Matrix4().makeTranslation(o.x, o.y + o.h / 2, o.z), o.kolor, [Math.max(1, Math.round((o.r0 * 6.28) / sk)), Math.max(0.5, o.h / sk)]); },
    kolo(s, o) { const g = new THREE.CylinderGeometry(o.r, o.r, o.g, 14), m = new THREE.Matrix4(); if (o.os === 'x') m.makeRotationZ(Math.PI / 2); else m.makeRotationX(Math.PI / 2); m.setPosition(o.x, o.y, o.z); s.dodaj(g, m, o.kolor); const g2 = new THREE.CylinderGeometry(o.r * 0.5, o.r * 0.5, o.g * 1.1, 10); s.dodaj(g2, m, 0xaaaaaa); },
    kloda(s, o) { const g = new THREE.CylinderGeometry(o.r, o.r * 1.08, o.L, 10), m = new THREE.Matrix4(); if (o.os === 'x') m.makeRotationZ(Math.PI / 2); else m.makeRotationX(Math.PI / 2); m.setPosition(o.x, o.y, o.z); s.dodaj(g, m, 0xffffff, [2, o.L / 1.6]); },
    kula(s, o) { const g = new THREE.SphereGeometry(1, 20, 14); s.dodaj(g, new THREE.Matrix4().makeScale(o.rx, o.ry, o.rz).setPosition(o.x, o.y, o.z), o.kolor, [2, 2]); },
    // gotowy model dopasowany do zadanych wymiarów (sama wysokość = bez zniekształceń)
    model(s, o) {
      const g = Z.geo(o.n, o.cz || 'a'); if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, H = b.max.y - b.min.y, sy = o.h / H, sx = o.w ? o.w / (b.max.x - b.min.x) : sy, sz = o.d ? o.d / (b.max.z - b.min.z) : sy;
      const m = new THREE.Matrix4().makeTranslation(o.x, o.y, o.z).multiply(new THREE.Matrix4().makeRotationY(o.ry || 0)).multiply(new THREE.Matrix4().makeScale(sx, sy, sz)).multiply(new THREE.Matrix4().makeTranslation(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2)); s.dodaj(g, m, o.kolor === undefined ? 0xffffff : o.kolor);
    },
    skala(s, o) { if (o.rx < 0.42) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, l = GRA.losowy((Math.abs(o.x * 97 + o.z * 31) * 10) | 0), a = l() * 6, b = l() * 6; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + 0.2 * Math.sin(x * 3.1 + a) * Math.cos(z * 2.7 + b) + 0.1 * Math.sin(y * 5 + a); p.setXYZ(i, x * f, Math.max(-0.5, y * f), z * f); } g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.25 + a * 0.1, u.getY(i) * 0.25 + b * 0.1); s.dodaj(g, new THREE.Matrix4().makeRotationY(a).premultiply(new THREE.Matrix4().makeScale(o.rx, o.ry, o.rz)).setPosition(o.x, o.y, o.z), 0xffffff); return; } S.model(s, { n: 'm_glaz', cz: Math.abs(o.x * 7 | 0) % 2 ? 'a' : 'b', x: o.x, y: o.y - o.ry, z: o.z, w: o.rx * 2.05, h: o.ry * 2, d: o.rz * 2.05, ry: o.x > 0 ? Math.PI : 0 }); },
    // skrzynia: deski w środku, listwy na krawędziach i ukośna belka
    skrzynia(s, o, sk) {
      const { x0, y0, z0, x1, y1, z1 } = o, r = x1 - x0, g = 0.09 * r, w = 0.028 * r, K = o.kolor, B = (a, b, c, d, e, f, k) => S.box(s, { x0: a, y0: b, z0: c, x1: d, y1: e, z1: f, kolor: k }, sk * 0.6), J = 0xf4e0c0; void K;
      B(x0 + w, y0 + w, z0 + w, x1 - w, y1 - w, z1 - w, 0xd8bc94);
      for (const a of [x0, x1 - g]) for (const c of [z0, z1 - g]) B(a, y0, c, a + g, y1, c + g, J);
      for (const y of [y0, y1 - g]) { for (const c of [z0, z1 - g]) B(x0 + g, y, c, x1 - g, y + g, c + g, J); for (const a of [x0, x1 - g]) B(a, y, z0 + g, a + g, y + g, z1 - g, J); }
      const L = (r - 2 * g) * 1.33, q = new THREE.BoxGeometry(L, g * 0.95, w * 1.6), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeRotationY((i * Math.PI) / 2).multiply(new THREE.Matrix4().makeTranslation(0, 0, r / 2 - w * 0.9)).multiply(new THREE.Matrix4().makeRotationZ(0.785)); m.premultiply(new THREE.Matrix4().makeTranslation(cx, cy, cz)); s.dodaj(q, m, J, [0.8, 0.08]); }
    },
    szyld(s, o) {
      const n = o.nr % GRA.SZYLDY.length, u0 = (n % 2) / 2, v1 = 1 - (n >> 1) / 8, k = new THREE.Color(0xffffff), c = new THREE.Color(0x4a4038), e = 0.16 * o.zn, w = o.w / 2, os = o.os === 'x', P = (a, y, g) => (os ? [o.x + a, o.y + y, o.z + g] : [o.x + g, o.y + y, o.z + a]);
      const m = new THREE.Matrix4().makeTranslation(...P(0, o.h / 2, e / 2)); const g = new THREE.BoxGeometry(os ? o.w + 0.08 : Math.abs(e) * 0.96, o.h + 0.08, os ? Math.abs(e) * 0.96 : o.w + 0.08), b = s.p.length / 3; s.dodaj(g, m, c); for (let i = b; i < s.p.length / 3; i++) { s.u[i * 2] = 0.03; s.u[i * 2 + 1] = 0.96; }
      const z = os ? o.zn : -o.zn, N = os ? [0, 0, o.zn] : [o.zn, 0, 0], q = [[-w * z, 0, 0, 0], [w * z, 0, 1, 0], [w * z, o.h, 1, 1], [-w * z, o.h, 0, 1]].map(([a, y, u, v]) => s.w(...P(a, y, e), ...N, u0 + u * 0.5, v1 - (1 - v) * 0.125, k, 1)); s.q(...q);
    },
    stozek4(s, o, sk) {
      const k = TH.set(o.kolor || 0xffffff), A = [[-1, 1], [1, 1], [1, -1], [-1, -1]], T = [o.x, o.y + o.h, o.z];
      for (let i = 0; i < 4; i++) { const a = A[i], b = A[(i + 1) % 4], p = [o.x + (a[0] * o.w) / 2, o.y, o.z + (a[1] * o.d) / 2], q = [o.x + (b[0] * o.w) / 2, o.y, o.z + (b[1] * o.d) / 2], nx = (a[0] + b[0]) / 2, nz = (a[1] + b[1]) / 2, l = Math.hypot(o.h, o.w / 2), W = o.w / sk, H = l / sk, N = [(nx * o.h) / l, o.w / 2 / l, (nz * o.h) / l]; s.i.push(s.w(...p, ...N, 0, 0, k, 1), s.w(...q, ...N, W, 0, k, 1), s.w(...T, ...N, W / 2, H, k, 1)); }
      const t = A.map((a) => s.w(o.x + (a[0] * o.w) / 2, o.y, o.z + (a[1] * o.d) / 2, 0, -1, 0, a[0], a[1], k, 0.6)); s.q(t[3], t[2], t[1], t[0]);
    },
    dach(s, o, sk) { // dwuspadowy, kalenica wzdłuż x
      const k = TH.set(o.kolor || 0xffffff), { x0, x1, z0, z1, y, h } = o, zs = (z0 + z1) / 2, l = Math.hypot(h, (z1 - z0) / 2), ny = (z1 - z0) / 2 / l, nz = h / l, U = (x1 - x0) / sk, V = l / sk;
      s.q(s.w(x0, y, z1, 0, ny, nz, 0, 0, k, 1), s.w(x1, y, z1, 0, ny, nz, U, 0, k, 1), s.w(x1, y + h, zs, 0, ny, nz, U, V, k, 1), s.w(x0, y + h, zs, 0, ny, nz, 0, V, k, 1));
      s.q(s.w(x1, y, z0, 0, ny, -nz, 0, 0, k, 1), s.w(x0, y, z0, 0, ny, -nz, U, 0, k, 1), s.w(x0, y + h, zs, 0, ny, -nz, U, V, k, 1), s.w(x1, y + h, zs, 0, ny, -nz, 0, V, k, 1));
      const w = TH.clone().multiplyScalar(0.8);
      s.i.push(s.w(x1, y, z1, 1, 0, 0, 0, 0, w, 1), s.w(x1, y, z0, 1, 0, 0, 2, 0, w, 1), s.w(x1, y + h, zs, 1, 0, 0, 1, 1, w, 1)); s.i.push(s.w(x0, y, z0, -1, 0, 0, 0, 0, w, 1), s.w(x0, y, z1, -1, 0, 0, 2, 0, w, 1), s.w(x0, y + h, zs, -1, 0, 0, 1, 1, w, 1));
      s.q(s.w(x0, y, z0, 0, -1, 0, 0, 0, k, 0.5), s.w(x1, y, z0, 0, -1, 0, U, 0, k, 0.5), s.w(x1, y, z1, 0, -1, 0, U, 1, k, 0.5), s.w(x0, y, z1, 0, -1, 0, 0, 1, k, 0.5));
    },
    luk(s, o) { const g = new THREE.CircleGeometry(o.w / 2, 14, 0, Math.PI), k = 0x2a2620; s.dodaj(g, new THREE.Matrix4().makeTranslation(o.x, o.y + o.h - o.w / 2, o.z), k); s.dodaj(new THREE.PlaneGeometry(o.w, o.h - o.w / 2), new THREE.Matrix4().makeTranslation(o.x, o.y + (o.h - o.w / 2) / 2, o.z), k); },
    teren(s, o, sk, mapa) {
      const T = mapa.teren, n = 1, nx = (o.x1 - o.x0) / n, nz = (o.z1 - o.z0) / n, b = s.p.length / 3, l = GRA.losowy(8), k = new THREE.Color(); s.z = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = o.x0 + i * n, z = o.z0 + j * n, y = T(x, z), e = 0.5, ax = T(x - e, z) - T(x + e, z), az = T(x, z - e) - T(x, z + e), L = Math.hypot(ax, 2 * e, az), st = 1 - (2 * e) / L, sc = Math.abs(z - 2.5 * Math.sin(x * 0.12));
        let w = GRA.clamp(st * 5 - 0.1, 0, 0.8); if (y < -0.35) w = Math.max(w, GRA.clamp((-0.35 - y) * 2.5, 0, 1)); if (sc < 2.4) w = Math.max(w, 1 - (sc / 2.4) ** 2); if (x > mapa.granice.x0 - 2 && x < mapa.granice.x1 + 2 && z > mapa.granice.z0 - 2 && z < mapa.granice.z1 + 2 && !mapa.trawa(x, z)) w = Math.max(w, 0.8);
        k.setRGB(0.92 + l() * 0.16, 1, 0.92); s.w(x, y, z, ax / L, (2 * e) / L, az / L, x / sk, -z / sk, k, 0.82 + l() * 0.3); s.z.push(w);
      }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; s.q(a, a + nx + 1, a + nx + 2, a + 1); }
    },
  };
  // ---------------------------------------------------------------- bryły z detalem (układane z osobnych elementów)
  // deska/płyta z ośmiu narożników: d = cztery dolne, g = cztery górne (obieg przeciwny do zegara z góry); grub. słoje wzdłuż krawędzi 0-1
  const RA = new THREE.Vector3(), RB = new THREE.Vector3();
  function plyta(s, d, g, kol, sk, los, bezSpodu) {
    const k = new THREE.Color(kol), f = (a, b, c, e, j) => { RA.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); RB.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]); const L = RA.length() / sk, W = RB.length() / sk; RA.cross(RB).normalize(); const n = [RA.x, RA.y, RA.z]; s.q(s.w(...a, ...n, los, los * 1.7, k, j), s.w(...b, ...n, los + L, los * 1.7, k, j), s.w(...c, ...n, los + L, los * 1.7 + W, k, j), s.w(...e, ...n, los, los * 1.7 + W, k, j)); };
    f(g[0], g[1], g[2], g[3], 1); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; f(d[i], d[n], g[n], g[i], 0.78); } if (!bezSpodu) f(d[3], d[2], d[1], d[0], 0.6);
  }
  // prostopadłościan w układzie osi: środek P, półosie A, B, C (C = w górę)
  const belka = (s, P, A, B, C, kol, sk, los) => { const q = (a, b, c) => [P[0] + A[0] * a + B[0] * b + C[0] * c, P[1] + A[1] * a + B[1] * b + C[1] * c, P[2] + A[2] * a + B[2] * b + C[2] * c]; plyta(s, [q(-1, -1, -1), q(1, -1, -1), q(1, 1, -1), q(-1, 1, -1)], [q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1)], kol, sk, los || 0); };
  // połać gontów: rzędy łupanych deseczek zachodzących na siebie. O = lewy dolny róg, U = wzdłuż okapu, W = w górę połaci, N = normalna, zw = zwężanie (dach namiotowy)
  function gonty(s, O, U, W, N, szer, dl, zw, zi) {
    const l = GRA.losowy(zi), h = szer > 8 ? 0.42 : 0.32, sw = szer > 8 ? 0.3 : 0.2, n = Math.ceil(dl / h), k = new THREE.Color(), q = (u, v, e) => [O[0] + U[0] * u + W[0] * v + N[0] * e, O[1] + U[1] * u + W[1] * v + N[1] * e, O[2] + U[2] * u + W[2] * v + N[2] * e];
    for (let j = 0; j < n; j++) { const v0 = j * h - 0.06, v1 = Math.min(dl, v0 + h * 1.25), m = zw ? ((j * h) / dl) * szer * 0.5 : 0; let u = m - (j % 2) * sw * 0.5; while (u < szer - m - 0.02) { const w = sw * (0.7 + l() * 0.6), a = Math.max(m, u) + 0.006, b = Math.min(szer - m, u + w) - 0.006; u += w; if (b - a < 0.03) continue; const e = 0.05 + l() * 0.018, ob = (l() - 0.5) * 0.05, y = 0.62 + l() * 0.42, c = l(); k.setRGB(y * (0.86 + c * 0.12), y * 0.86, y * (0.88 - c * 0.12)); const A = q(a, v0 + ob, e), B = q(b, v0 + ob + (l() - 0.5) * 0.02, e), C2 = q(zw ? Math.min(b, szer - (v1 / dl) * szer * 0.5) : b, v1, 0.014), D = q(zw ? Math.max(a, (v1 / dl) * szer * 0.5) : a, v1, 0.014), A0 = q(a, v0 + ob, e - 0.032), B0 = q(b, v0 + ob, e - 0.032), r = l() * 4, f = (p, uv, nn, jj) => s.w(...p, ...nn, uv[0] + r, uv[1] + r * 1.3, k, jj), L = (v1 - v0) / 2, S2 = (b - a) / 2; s.q(f(A, [0, 0], N, 0.9), f(B, [0, S2], N, 0.9), f(C2, [L, S2], N, 0.72), f(D, [L, 0], N, 0.72)); const nn = [-W[0], -W[1], -W[2]]; s.q(f(A0, [0, 0], nn, 0.6), f(B0, [0, S2], nn, 0.6), f(B, [0.02, S2], nn, 0.8), f(A, [0.02, 0], nn, 0.8)); } }
  }
  const DETAL = {
    // schody: osobne stopnie na policzkach; stalowe z ażurowej kraty, drewniane z desek, betonowe z noskiem
    stopnie(gr, o) {
      const { a, b, szer, n } = o, X = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]), sg = Math.sign(X ? b[0] - a[0] : b[2] - a[2]), D = X ? [sg, 0, 0] : [0, 0, sg], B = X ? [0, 0, 1] : [1, 0, 0], H = b[1] - a[1], w = szer / 2, st = H / n, P = (t, bk, y) => [a[0] + D[0] * t + B[0] * bk, a[1] + y, a[2] + D[2] * t + B[2] * bk], sk = (v, f) => v.map((q) => q * f), ab = (v) => [Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2])], el = (s, t, bk, y, dt, db, dy, kol, k) => belka(s, P(t, bk, y), sk(ab(D), dt), sk(X ? [0, 0, -1] : [0, 0, 0], db).map((q, i) => (X ? q : i === 0 ? 0 : q)), [0, dy, 0], kol, k || 1, 0); void el;
      const pud = (m, t0, t1, b0, b1, y0, y1, kol) => { const p = P(t0, b0, y0), q = P(t1, b1, y1); S.box(gr(m), { x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), y0: p[1], y1: q[1], z0: Math.min(p[2], q[2]), z1: Math.max(p[2], q[2]), kolor: kol, spod: true }, GRA.SKALA_TEX[m]); };
      // policzek: skośna belka z boku biegu
      const pol = (m, bk, gr2, wys, kol) => { const L = 0.4 * n, y = -0.02, e = [[0, y - wys * 0.55], [L, H + y - wys * 0.55], [L, H + y + wys * 0.45], [0, y + wys * 0.45]], q = (i, z) => P(e[i][0], bk + z, Math.max(e[i][1], 0)), lewa = [q(0, -gr2), q(1, -gr2), q(2, -gr2), q(3, -gr2)], prawa = [q(0, gr2), q(1, gr2), q(2, gr2), q(3, gr2)]; if (X === sg > 0) plyta(gr(m), lewa.slice().reverse(), prawa.slice().reverse(), kol, 2, 0); else plyta(gr(m), lewa, prawa, kol, 2, 0); };
      if (o.mat === 'beton') { for (let i = 0; i < n; i++) { const t = i * 0.4, y = (i + 1) * st; pud('beton', t, t + 0.4, -w, w, Math.max(0, o.azur ? y - 0.35 : 0), y - 0.05, 0x9c9a94); pud('beton', t - 0.03, t + 0.4, -w, w, y - 0.05, y, 0xc4c0b6); pud('metal', t - 0.034, t + 0.03, -w + 0.02, w - 0.02, y - 0.03, y + 0.003, i === 0 || i === n - 1 ? 0xc89a28 : 0x6c6e70); } return; }
      if (o.mat === 'deski') { for (let i = 0; i < n; i++) { const t = i * 0.4, y = (i + 1) * st, j = 0.86 + ((i * 7) % 5) * 0.06, c = new THREE.Color(o.kolor || 0xffffff).multiplyScalar(j).getHex(); pud('deski', t - 0.04, t + 0.185, -w, w, y - 0.055, y, c); pud('deski', t + 0.195, t + 0.4, -w, w, y - 0.055, y, new THREE.Color(o.kolor || 0xffffff).multiplyScalar(1.7 - j).getHex()); } for (const z of [-1, 1]) pol('bale', z * (w - 0.06), 0.05, 0.3, 0xb09878); return; }
      const kol = o.kolor || 0x9a9ea0; for (let i = 0; i < n; i++) { const t = i * 0.4, y = (i + 1) * st, s = gr('krata'), c = new THREE.Color(0xffffff), v = [P(t, -w + 0.04, y - 0.004), P(t, w - 0.04, y - 0.004), P(t + 0.4, w - 0.04, y - 0.004), P(t + 0.4, -w + 0.04, y - 0.004)], u = [[0, 0], [szer / 0.62, 0], [szer / 0.62, 0.66], [0, 0.66]]; for (const g of [1, -1]) { const ix = v.map((p, k) => s.w(p[0], p[1], p[2], 0, g, 0, u[k][1], u[k][0], c, g > 0 ? 1 : 0.5)); const zg = (X ? sg > 0 : sg < 0) ? g < 0 : g > 0; if (zg) s.q(ix[0], ix[1], ix[2], ix[3]); else s.q(ix[3], ix[2], ix[1], ix[0]); }
        pud('metal', t - 0.025, t + 0.02, -w + 0.03, w - 0.03, y - 0.055, y + 0.004, i === 0 || i === n - 1 ? 0xd8a828 : 0x8e9194); pud('metal', t + 0.375, t + 0.4, -w + 0.03, w - 0.03, y - 0.05, y - 0.006, 0x6a6d70); }
      for (const z of [-1, 1]) { pol('stal', z * (w - 0.02), 0.02, 0.3, kol); if (H > 1.5) for (const f of [0.52, 0.94]) { const t = 0.4 * n * f; pud('stal', t - 0.05, t + 0.05, z * (w - 0.02) - 0.05, z * (w - 0.02) + 0.05, 0, H * f - 0.12, kol); } }
    },
    // wóz drabiniasty: burty ze szczeblami, koła ze szprychami, usypana kopa siana
    woz(gr, o) {
      const x = o.a[0], z = o.a[2], sg = Math.sign(o.b[0] - o.a[0]) || 1, d = gr('deski'), m = gr('metal'), l = GRA.losowy(12), D1 = 0xb4926c, D2 = 0x8a6c4c, X = (a) => x + a * sg, pr = (a, b, r, kol, g, seg) => S.pret(g || d, { a: [X(a[0]), a[1], z + a[2]], b: [X(b[0]), b[1], z + b[2]], r, kolor: kol, seg: seg || 6 });
      for (let i = 0; i < 6; i++) { const b = -0.75 + i * 0.3; S.box(d, { x0: x - 1.68 - l() * 0.05, x1: x + 1.68 + l() * 0.05, y0: 0.62, y1: 0.665, z0: z + b - 0.14, z1: z + b + 0.14, kolor: new THREE.Color(D1).multiplyScalar(0.8 + l() * 0.35).getHex(), spod: true }, 2); }
      for (const b of [-0.6, 0.6]) S.box(d, { x0: x - 1.6, x1: x + 1.6, y0: 0.5, y1: 0.62, z0: z + b - 0.05, z1: z + b + 0.05, kolor: D2, spod: true }, 2);
      for (const q of [-1, 1]) { const zz = q * 0.8, gz = q * 1.02; pr([-1.72, 0.72, zz], [1.72, 0.72, zz], 0.042, D2); pr([-1.86, 1.5, gz], [1.86, 1.5, gz], 0.045, D2); pr([-1.8, 1.12, (zz + gz) / 2], [1.8, 1.12, (zz + gz) / 2], 0.024, D1); for (let i = 0; i < 13; i++) { const a = -1.62 + i * 0.27; pr([a, 0.7, zz], [a * 1.05, 1.5, gz], i % 6 === 0 ? 0.034 : 0.021, i % 3 ? D1 : D2); } }
      for (const q of [-1, 1]) { pr([q * 1.7, 0.72, -0.78], [q * 1.82, 1.36, -0.92], 0.035, D2); pr([q * 1.7, 0.72, 0.78], [q * 1.82, 1.36, 0.92], 0.035, D2); for (const y of [0.85, 1.08, 1.3]) pr([q * (1.7 + (y - 0.72) * 0.19), y, -0.84], [q * (1.7 + (y - 0.72) * 0.19), y, 0.84], 0.026, D1); }
      for (const a of [-1.1, 1.1]) { pr([a, 0.5, -1.02], [a, 0.5, 1.02], 0.055, D2, d, 8); for (const q of [-1, 1]) { const c = q * 0.98, R = 0.49, M = new THREE.Matrix4().setPosition(X(a), 0.5, z + c); d.dodaj(new THREE.TorusGeometry(R - 0.045, 0.045, 6, 22), M, 0x8a6c4c, [6, 1]); const ob = new THREE.CylinderGeometry(R + 0.005, R + 0.005, 0.07, 26, 1, true); m.dodaj(ob, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(X(a), 0.5, z + c), 0x4a4644, [6, 1]); d.dodaj(new THREE.CylinderGeometry(0.095, 0.095, 0.2, 12), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(X(a), 0.5, z + c), 0x7a5c40); m.dodaj(new THREE.CylinderGeometry(0.05, 0.05, 0.23, 10), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(X(a), 0.5, z + c), 0x3c3a3a); for (let i = 0; i < 10; i++) { const f = (i / 10) * 6.283 + a; S.pret(d, { a: [X(a) + Math.cos(f) * 0.08, 0.5 + Math.sin(f) * 0.08, z + c], b: [X(a) + Math.cos(f) * (R - 0.06), 0.5 + Math.sin(f) * (R - 0.06), z + c], r: 0.024, kolor: 0x9a7a56, seg: 5 }); } } }
      pr([1.6, 0.58, -0.3], [3.1, 0.1, -0.34], 0.045, D2); pr([1.6, 0.58, 0.3], [3.1, 0.1, 0.34], 0.045, D2); pr([2.3, 0.35, -0.33], [2.3, 0.35, 0.33], 0.03, D1);
      // kopa siana: nierówna kopuła i wystające źdźbła
      const s = gr('siano'), NA = 40, NB = 14, b0 = s.p.length / 3, pt = (i, j) => { const f = (i / NA) * 6.283, t = j / NB, c = Math.cos(f), e = Math.sin(f), kw = Math.pow(Math.pow(Math.abs(c), 3.4) + Math.pow(Math.abs(e), 3.4), -1 / 3.4), sz = Math.sin(f * 5 + 1) * 0.05 + Math.sin(f * 11 + t * 9) * 0.045 + Math.sin(f * 3 + t * 14) * 0.05, r = Math.pow(Math.cos((t * Math.PI) / 2), 0.55) * (1 + sz) + t * 0.0; return [1.62 * c * kw * r, 0.70 + 1.16 * Math.pow(Math.sin((t * Math.PI) / 2), 0.8) * (1 + Math.sin(c * 4 + e * 3) * 0.06), (0.80 + 0.14 * Math.min(1, t * 3)) * e * kw * r]; }, kk = new THREE.Color(1.06, 1, 0.86);
      for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) { const p = pt(i, j), q = pt(i + 0.5, j), g = pt(i, Math.min(NB, j + 0.5)), h = pt(i, Math.max(0, j - 0.5)); RA.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); RB.set(g[0] - h[0], g[1] - h[1], g[2] - h[2]); RA.cross(RB); if (RA.lengthSq() < 1e-10) RA.set(0, 1, 0); RA.normalize(); if (RA.x * p[0] * 0.2 + RA.y + RA.z * p[2] < 0) RA.negate(); s.w(x + p[0], p[1], z + p[2], RA.x, RA.y, RA.z, (i / NA) * 5 + p[1] * 0.2, (j / NB) * 1.3, kk, 0.62 + 0.42 * Math.min(1, (j / NB) * 2.2) + (l() - 0.5) * 0.12); }
      for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const a = b0 + j * (NA + 1) + i; s.q(a, a + NA + 1, a + NA + 2, a + 1); }
      const sl = gr('slomka'); for (let i = 0; i < 90; i++) { const f = l() * 40, j = Math.pow(l(), 1.3) * NB * 0.85, p = pt(f, j), q = pt(f, j + 0.6), N = new THREE.Vector3(p[0] * 0.5, 0.5 + p[1] * 0.2, p[2] * 1.1).normalize(), U = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize().multiplyScalar(0.05).addScaledVector(N, 0.16).addScaledVector(new THREE.Vector3(l() - 0.5, -0.4, l() - 0.5), 0.22), B = new THREE.Vector3(l() - 0.5, l() * 0.4, l() - 0.5).cross(N).normalize().multiplyScalar(0.17); karta(sl, new THREE.Vector3(x + p[0], p[1], z + p[2]).addScaledVector(N, -0.03), U, B, N, [0, 0, 1, 1], kk, 0.75, 1.15); }
    },
  };
  GRA.KSZT = { S, DETAL, plyta, belka };
  // własny model z js/rekwizyty.js: budowany wokół zera, potem przesunięty i obrócony na miejsce
  function rekwizyt(gr, k) { const l = {}, g = (m) => l[m] || (l[m] = new Siatka()); GRA.REKWIZYTY[k.n](g, k); const M = new THREE.Matrix4().makeRotationY(k.ry || 0).setPosition(k.x, k.y || 0, k.z); for (const m in l) if (l[m].p.length) gr(m).dodaj(l[m].geo(), M); if (k.celny) GRA.celneDodaj(l, M); }
  // ---------------------------------------------------------------- materiały
  // Docelowa średnia barwa powierzchni: tekstury z różnych źródeł są wyrównywane do wspólnej jasności
  const BARWA = { kamien: 0x9b958a, bruk: 0x7f796e, tynk: 0xdcd6cc, cegla: 0xb49a8a, trawa: 0x6a7048, ziemia: 0x69583f, asfalt: 0x5c5d60, chodnik: 0x98948c, lupek: 0x656a75, dachowka: 0xa2664a, deski: 0x94806a, bale: 0x8c6e4e, beton: 0xb4b0a6, kora: 0x7c6852, skala: 0x86847a, siano: 0xb89c5e, gont: 0x857a6c, kontener: 0xd8d8d8, blacha: 0xb4bcc0, stal: 0xb0b2b4, rdza: 0x8a6250 };
  const POLYSK = { kontener: [0.7, 0.25], blacha: [0.6, 0.4], stal: [0.6, 0.45], metal: [0.55, 0.45], lakier: [0.35, 0.1], karoseria: [0.28, 0.12], szyba: [0.12, 0.2], okno: [0.28, 0], guma: [0.9, 0], tkanina: [0.95, 0], drzwi: [0.6, 0], okiennica: [0.7, 0], szyldy: [0.6, 0], grafika: [0.5, 0] };
  const MOD_BARWA = { m_beczka2: [3, 3, 3], m_auto: [4.4, 4.3, 4.1], m_glaz: [1.5, 1.5, 1.42] };
  const ZIEL = { mat: null, gl: null, trawa: null }, CZAS = { value: 0 }, PAM = {};
  const Z = GRA.zasoby;
  GRA.czasSceny = CZAS;
  const wzmocnij = (mat) => { const d = Z.dane[mat], cel = new THREE.Color(BARWA[mat]), sr = new THREE.Color().setRGB(d.sr[0] / 255, d.sr[1] / 255, d.sr[2] / 255, THREE.SRGBColorSpace); return new THREE.Color(cel.r / sr.r, cel.g / sr.g, cel.b / sr.b); };
  function material(mat, jakosc) {
    const id = mat + jakosc; if (PAM[id]) return PAM[id]; // materiały zostają w pamięci: shadery kompilują się tylko raz
    const norm = jakosc !== 'niska', pbr = jakosc === 'wysoka', plik = BARWA[mat] !== undefined, model = mat.startsWith('m_'); let m;
    if (mat === 'swiatlo') m = new THREE.MeshBasicMaterial({ vertexColors: true });
    else if (mat === 'zielen') m = lisciasty(0.5, false);
    else if (mat === 'krata' || mat === 'slomka') m = new THREE.MeshLambertMaterial({ map: GRA.tekstura(mat), vertexColors: true, alphaTest: 0.45, side: mat === 'slomka' ? THREE.DoubleSide : THREE.FrontSide });
    else if (mat === 'woda') return (PAM[id] = GRA.materialWody());
    else {
      const o = { map: plik || model ? Z.tex(mat, 'diff') : GRA.tekstura(mat), vertexColors: true }; if (plik) o.color = wzmocnij(mat); if (MOD_BARWA[mat]) o.color = new THREE.Color(...MOD_BARWA[mat]);
      if (norm && (plik || model)) { const nm = Z.tex(mat, 'nor'); if (nm) { o.normalMap = nm; o.normalScale = model ? new THREE.Vector2(1, -1) : new THREE.Vector2(1.3, 1.3); } }
      if (!pbr) m = new THREE.MeshLambertMaterial(o);
      else {
        const p = POLYSK[mat]; Object.assign(o, { roughness: p ? p[0] : 1, metalness: p ? p[1] : 0 });
        if (plik) o.roughnessMap = Z.tex(mat, 'rough');
        if (model) { const a = Z.tex(mat, 'arm'); o.roughnessMap = a || Z.tex(mat, 'rough'); if (a) { o.metalnessMap = a; o.metalness = 1; } }
        if (!o.roughnessMap) delete o.roughnessMap;
        m = new THREE.MeshStandardMaterial(o);
      }
      if (mat === 'drzwi' || mat === 'okno' || mat === 'okiennica') { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; } // bez migotania przy zlicowanych ścianach
      if (mat === 'trawa') mieszaj(m); else if (KONTRAST[mat]) zlagodz(m, mat);
    }
    const b = pbr ? null : BLASK[mat]; return (PAM[id] = GRA.oprawa(m, { odm: mat, lisc: mat === 'zielen', bezSwiatla: mat === 'swiatlo', blask: b && norm ? b[0] : 0, lod: b ? b[1] : 0 }));
  }
  GRA.materialSceny = material;
  // odbicie nieba bez pełnego PBR: [siła, rozmycie]
  const BLASK = { gres: [0.10, 2.5], szyba: [0.22, 1], okno: [0.16, 2], lakier: [0.10, 3], karoseria: [0.10, 1.5], metal: [0.08, 4], kontener: [0.04, 5], stal: [0.05, 5], blacha: [0.06, 5], m_auto: [0.06, 3] };
  // zbyt kontrastowe zdjęcia przybliżamy do średniej barwy
  const KONTRAST = { stal: 0.7, kamien: 0.5, bruk: 0.8, dachowka: 0.75, cegla: 0.8, siano: 0.8 };
  function zlagodz(m, mat) {
    const d = Z.dane[mat].sr, c = new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace), k = KONTRAST[mat].toFixed(2), sr = `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec3 tK = texture2D(map, vMapUv).rgb; diffuseColor.rgb *= mix(${sr}, tK, ${k});`); };
    m.customProgramCacheKey = () => 'kontrast' + mat;
  }
  // teren: trawa przechodzi w ziemię na ścieżkach i stromych zboczach (waga w wierzchołkach, brzeg postrzępiony teksturą)
  function mieszaj(m) {
    const w = wzmocnij('ziemia'), t = wzmocnij('trawa'); w.r /= t.r; w.g /= t.g; w.b /= t.b;
    m.onBeforeCompile = (s) => {
      s.uniforms.mapaZ = { value: Z.tex('ziemia', 'diff') }; s.uniforms.barwaZ = { value: w };
      s.vertexShader = 'attribute float ziemia; varying float vZiemia;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vZiemia = ziemia;');
      s.fragmentShader = 'uniform sampler2D mapaZ; uniform vec3 barwaZ; varying float vZiemia;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 tT = texture2D(map, vMapUv); vec2 uZ = vMapUv * 1.37, gZ = dFdx(uZ), hZ = dFdy(uZ); vec3 tZ = vec3(0.0); if (vZiemia > 0.02) tZ = textureGrad(mapaZ, uZ, gZ, hZ).rgb * barwaZ; float mZ = smoothstep(0.35, 0.65, vZiemia + (tT.g - 0.18) * 0.9 * (1.0 - vZiemia) * step(0.02, vZiemia)); diffuseColor.rgb *= mix(tT.rgb, tZ, mZ);');
    };
  }
  // roślinność: wycinanka z atlasu, światło z „kulistych" normalnych, lekkie kołysanie trawy
  function lisciasty(prog, wiatr) {
    const m = new THREE.MeshLambertMaterial({ map: Z.tex('zielen', 'diff'), vertexColors: true, alphaTest: prog, alphaToCoverage: GRA.wygladzanie, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
      if (wiatr) { s.uniforms.czas = CZAS; s.vertexShader = 'uniform float czas;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ku = position.y * position.y * 0.5; transformed.x += sin(czas * 1.7 + instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.4) * ku; transformed.z += cos(czas * 1.3 + instanceMatrix[3].x * 0.5) * ku * 0.6;\n#endif'); }
    };
    m.customProgramCacheKey = () => 'lisc' + wiatr; return m;
  }

  // ---------------------------------------------------------------- roślinność
  const PK = new THREE.Vector3(), UK = new THREE.Vector3(), BK = new THREE.Vector3(), VX = new THREE.Vector3(), VY = new THREE.Vector3(), VZ = new THREE.Vector3();
  // karta: środek dolnej krawędzi P, kierunek w górę karty U (z długością), bok B (pół szerokości), normalna N, wycinek atlasu
  // prz = [z boków, od dołu, od góry]: obcięcie pustych brzegów wycinka - mniej przezroczystych pikseli do liczenia
  function karta(s, P, U, B, N, uv, k, j0, j1, prz) {
    let [u0, v0, u1, v1] = uv; if (prz) { const du = (u1 - u0) * prz[0], dv = v1 - v0; u0 += du; u1 -= du; v1 -= dv * prz[1]; v0 += dv * prz[2]; const b = 1 - 2 * prz[0]; P = PK.copy(P).addScaledVector(U, prz[1]); U = UK.copy(U).multiplyScalar(1 - prz[1] - prz[2]); B = BK.copy(B).multiplyScalar(b); }
    const w = (sb, t) => s.w(P.x + B.x * sb + U.x * t, P.y + B.y * sb + U.y * t, P.z + B.z * sb + U.z * t, N.x, N.y, N.z, sb < 0 ? u0 : u1, t ? v0 : v1, k, t ? j1 : j0);
    s.q(w(-1, 0), w(1, 0), w(1, 1), w(-1, 1));
  }
  const A_IGLA = [0.004, 0.004, 0.496, 0.5], A_LISC = [0.504, 0.004, 0.996, 0.496], A_TRAWA = [0.01, 0.64, 0.49, 0.996];
  const ziarnoXY = (x, z) => GRA.losowy(((x * 137.3 + z * 911.7) * 97) | 0);
  const R = {
    drzewo(gr, o) {
      const l = ziarnoXY(o.x, o.z), s = gr('zielen'), pien = gr('kora'), h = o.h, k = new THREE.Color(), daleko = !o.gra, P = new THREE.Vector3(), U = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
      // pień: lekko wygięta, zwężająca się rura z rozszerzeniem przy ziemi
      const gx = (l() - 0.5) * h * 0.09, gz = (l() - 0.5) * h * 0.09, H = h * (o.lisc ? 0.86 : 0.97), kp = new THREE.Color(o.lisc ? 0xffffff : 0xc8b8a4), sg = daleko ? 5 : 9, pt = daleko ? 3 : 7, os = (t) => [o.x + gx * Math.sin(t * 2.6) * t, o.y - 0.3 + H * t, o.z + gz * Math.sin(t * 2.2 + 0.6) * t], gr_ = (t) => o.r * ((o.lisc ? 1.05 - 0.75 * t : 1.05 - 0.93 * t) + 0.55 * Math.exp(-t * h * 2.2)), b0 = pien.p.length / 3;
      for (let j = 0; j <= pt; j++) { const t = Math.pow(j / pt, 1.5), c = os(t), r = gr_(t); for (let i = 0; i <= sg; i++) { const a = (i / sg) * 6.283, kor = 1 + 0.22 * Math.sin(a * 5 + o.x) * Math.exp(-t * h * 1.6); pien.w(c[0] + Math.cos(a) * r * kor, c[1], c[2] + Math.sin(a) * r * kor, Math.cos(a), 0, Math.sin(a), (i / sg) * 2, (t * H) / 1.5, kp, t < 0.02 ? 0.6 : 1); } }
      for (let j = 0; j < pt; j++) for (let i = 0; i < sg; i++) { const a = b0 + j * (sg + 1) + i; pien.q(a, a + sg + 1, a + sg + 2, a + 1); }
      const galaz = (a, b, r) => S.pret(pien, { a, b, r, r2: r * 0.35, seg: daleko || r < 0.04 ? 3 : 5, kolor: kp });
      if (o.lisc) {
        const ng = daleko ? 6 : 11, rx = h * 0.27, bz = l() < 0.35 ? [0.82, 0.62, 0.42] : [0.56, 0.56, 0.44], cy = o.y + h * 0.7;
        const kepa = (x, y, z, R, n) => { for (let i = 0; i < n; i++) { const a = l() * 6.283, q = l() * 1.7 - 0.7, e = Math.sqrt(Math.max(0, 1 - q * q)), f = R * (0.35 + l() * 0.6), sz = (daleko ? 1.5 : 0.9) * (0.75 + l() * 0.5) * (h / 9); N.set(x + Math.cos(a) * e * f - o.x, (y - cy) * 0.8 + q * f + h * 0.1, z + Math.sin(a) * e * f - o.z).normalize(); P.set(x + Math.cos(a) * e * f, y + q * f * 0.8, z + Math.sin(a) * e * f); VY.copy(N).multiplyScalar(0.9).add(VZ.set(l() - 0.5, l() - 0.35, l() - 0.5)).normalize(); VX.set(l() - 0.5, l() - 0.5, l() - 0.5).cross(VY).normalize(); const j = 0.62 + 0.5 * GRA.clamp((y + q * f - cy) / (h * 0.3) * 0.5 + 0.5, 0, 1); k.setRGB(bz[0] * (0.88 + l() * 0.3), bz[1] * (0.98 + l() * 0.28), bz[2] * 1.0); karta(s, P.addScaledVector(VY, -sz * 0.7), U.copy(VY).multiplyScalar(sz * 1.9), B.copy(VX).multiplyScalar(sz * 0.95), N, A_LISC, k, j * 0.8, j * 1.1, [0.05, 0.13, 0.01]); } };
        for (let i = 0; i < ng; i++) { const t = 0.42 + 0.5 * (i / ng), a = i * 2.4 + l(), c = os(t), L = rx * (1.05 - Math.abs(t - 0.6) * 0.9) * (0.8 + l() * 0.4), x = c[0] + Math.cos(a) * L, z = c[2] + Math.sin(a) * L, y = c[1] + h * (0.07 + l() * 0.08); galaz(c, [x, y, z], gr_(t) * 0.5); kepa(x, y, z, h * 0.13, daleko ? 2 : 6); if (!daleko) kepa((x + c[0]) / 2, (y + c[1]) / 2 + h * 0.06, (z + c[2]) / 2, h * 0.1, 3); }
        const c = os(1); kepa(c[0], c[1] - h * 0.02, c[2], h * 0.14, daleko ? 4 : 11);
      } else {
        const pi = daleko ? 7 : 15, ga = daleko ? 4 : 6, od = Math.max(0.24, 2.5 / h) + l() * 0.06, t0 = 0.8 + l() * 0.35;
        if (!daleko) for (let i = 0; i < 7; i++) { const t = 0.08 + i * 0.022 + l() * 0.02, a = l() * 6.283, c = os(t), L = 0.3 + l() * 0.8; galaz(c, [c[0] + Math.cos(a) * L, c[1] - 0.05 - l() * 0.2, c[2] + Math.sin(a) * L], 0.022); } // suche gałązki u dołu
        for (let i = 0; i < pi; i++) { const f = i / (pi - 1), t = od + (0.95 - od) * f, c = os(t), L = 2.35 * (h / 9) * Math.pow(1 - f, 0.85) + 0.28, fi = l() * 6.3;
          for (let g = 0; g < ga; g++) { const a = fi + (g / ga) * 6.283 + (l() - 0.5) * 0.6, C = Math.cos(a), D = Math.sin(a), LL = L * (0.72 + l() * 0.5), up = -0.02 + f * 0.75 + (l() - 0.5) * 0.2, dw = up - 0.55, w = LL * (0.34 + 0.1 * l()), j = 0.62 + f * 0.42; k.setRGB(1.5 * t0, 1.42 * t0, 1.15 * t0); if (!daleko && i < 7 && g % 2 === i % 2) galaz(c, [c[0] + C * LL * 0.62, c[1] + up * LL * 0.55, c[2] + D * LL * 0.62], 0.028 * (1 - f * 0.6));
            const [u0, v0, u1, v1] = A_IGLA, vm = (v0 + v1) / 2; // gałąź złamana w połowie: opada na końcu
            for (const ro of daleko ? [0.35] : i < 6 ? [0.55, -0.6] : [g % 2 ? 0.5 : -0.5]) { const cr = Math.cos(ro), sr = Math.sin(ro); N.set(C * 0.6, 0.8, D * 0.6).normalize(); B.set(-D * cr, sr, C * cr).multiplyScalar(w); P.set(c[0], c[1], c[2]); U.set(C * LL * 0.55, up * LL * 0.55, D * LL * 0.55); karta(s, P, U, B, N, [u0, vm, u1, v1], k, j * 0.55, j, [0.04, 0.05, 0]); P.add(U); U.set(C * LL * 0.5, dw * LL * 0.5, D * LL * 0.5); karta(s, P, U, B, N, [u0, v0, u1, vm], k, j, j * 1.12, [0.17, 0, 0.03]); } } }
        const c = os(0.9); for (const q of [0, 1.571]) karta(s, P.set(c[0], c[1], c[2]), U.set(0, h * 0.15, 0), B.set(Math.cos(q) * h * 0.035, 0, Math.sin(q) * h * 0.035), N.set(0, 1, 0), A_IGLA, k, 0.85, 1.15);
      }
    },
    krzak(gr, o) {
      const N0 = new THREE.Vector3(), l = ziarnoXY(o.x, o.z), s = gr('zielen'), k = new THREE.Color(0.47, 0.52, 0.36), r = o.r;
      for (let i = 0; i < 20; i++) { const a = i * 2.4, q = i / 20, e = Math.sqrt(1 - q * q), f = 0.55 + l() * 0.25, sz = r * (0.45 + l() * 0.18), N = new THREE.Vector3(Math.cos(a) * e, 0.3 + q, Math.sin(a) * e).normalize(), C = new THREE.Vector3(o.x + Math.cos(a) * e * r * f, o.y + r * (0.3 + q * 0.62), o.z + Math.sin(a) * e * r * f);
        VZ.set(l() - 0.5, l() - 0.5, l() - 0.5).addScaledVector(N, 0.9).normalize(); VX.set(l() - 0.5, l() - 0.2, l() - 0.5).cross(VZ).normalize(); VY.crossVectors(VZ, VX); karta(s, C.addScaledVector(VY, -sz), VY.clone().multiplyScalar(sz * 2), VX.clone().multiplyScalar(sz), N, A_LISC, k, 0.5 + q * 0.4, 0.75 + q * 0.4, [0.05, 0.13, 0.01]); }
      for (let i = 0; i < 17; i++) { const a = i * 0.3696 + l() * 0.25, C = Math.cos(a), D = Math.sin(a), sz = r * (0.42 + l() * 0.16), f = r * (0.62 + l() * 0.22); N0.set(C * 0.8, 0.6, D * 0.8).normalize(); karta(s, VZ.set(o.x + C * f, o.y - 0.03, o.z + D * f), VY.set(C * sz * 0.5, sz * 1.35, D * sz * 0.5), VX.set(-D * sz, 0, C * sz), N0, A_LISC, k, 0.30, 0.62, [0, 0.06, 0.01]); } // wieniec przy ziemi: bez niego krzak wygląda, jakby wisiał
    },
    paproc(gr, o) {
      const l = ziarnoXY(o.x, o.z), s = gr('zielen'), k = new THREE.Color(0.95, 1.2, 0.6);
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + l() * 0.5, c = Math.cos(a), d = Math.sin(a), L = o.r * (0.8 + l() * 0.4), n = (l() * 4) | 0, u0 = (520 + n * 126) / 1024, uv = (p, q) => [u0, (518 + 500 * (1 - q)) / 1024, u0 + 112 / 1024, (518 + 500 * (1 - p)) / 1024], B = new THREE.Vector3(-d, 0, c).multiplyScalar(L * 0.17), N = new THREE.Vector3(c * 0.3, 0.95, d * 0.3);
        const P = new THREE.Vector3(o.x, o.y - 0.02, o.z), U1 = new THREE.Vector3(c * 0.42, 0.62, d * 0.42).multiplyScalar(L * 0.62), P2 = P.clone().add(U1), U2 = new THREE.Vector3(c * 0.75, 0.05, d * 0.75).multiplyScalar(L * 0.62); karta(s, P, U1, B, N, uv(0, 0.5), k, 0.4, 0.85); karta(s, P2, U2, B, N, uv(0.5, 1), k, 0.85, 1.05); }
    },
  };
  // trawa: jedna kępka powielona sprzętowo
  function kepki(sc, mapa, jakosc) {
    const l = GRA.losowy(41), lista = [], ile = { niska: 1100, srednia: 6000, wysoka: 10500 }[jakosc];
    if (mapa.trawa) for (let i = 0; i < ile * 3 && lista.length < ile; i++) { const x = l.zakres(mapa.granice.x0 - 1, mapa.granice.x1 + 1), z = l.zakres(mapa.granice.z0 - 1, mapa.granice.z1 + 1); if (mapa.trawa(x, z)) lista.push([x, mapa.teren(x, z) - 0.04, z, 0.3 + l() * l() * 0.5]); }
    else if (mapa.kepki) for (const [x0, z0, x1, z1, nx, nz] of mapa.kepki) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L * (jakosc === 'niska' ? 0.5 : 1.3)); for (let i = 0; i < n; i++) { const t = l(), o = l() * l() * 0.9 + 0.1; lista.push([x0 + (x1 - x0) * t + (nx || 0) * o, -0.02, z0 + (z1 - z0) * t + (nz || 0) * o, 0.25 + l() * 0.4]); } }
    if (!lista.length) return;
    if (!ZIEL.gl) { const s = new Siatka(), k = new THREE.Color(1.02, 1.12, 0.78), N = new THREE.Vector3(0, 1, 0); for (let i = 0; i < 3; i++) { const a = i * 1.047; karta(s, new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.sin(a) * 0.08, 0.62, Math.cos(a) * 0.08), new THREE.Vector3(Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42), N, A_TRAWA, k, 0.45, 1.1); } ZIEL.gl = s.geo(); ZIEL.gl.userData.stale = true; ZIEL.trawa = GRA.oprawa(lisciasty(0.5, true), { lisc: true }); }
    // siatka 4x3 kawałków, żeby pomijać trawę poza widokiem
    const kaw = {}; for (const q of lista) { const id = ((q[0] + 60) / 20 | 0) + '_' + ((q[2] + 60) / 20 | 0); (kaw[id] = kaw[id] || []).push(q); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), O = new THREE.Vector3(0, 1, 0), K = new THREE.Color();
    for (const id in kaw) { const t = kaw[id], im = new THREE.InstancedMesh(ZIEL.gl, ZIEL.trawa, t.length); t.forEach((q, i) => { im.setMatrixAt(i, M.compose(VX.set(q[0], q[1], q[2]), Q.setFromAxisAngle(O, l() * 6.3), VY.set(q[3], q[3] * (0.8 + l() * 0.5), q[3]))); const j = 0.8 + l() * 0.4; im.setColorAt(i, K.setRGB(j * (0.9 + l() * 0.35), j, j)); }); im.computeBoundingSphere(); im.receiveShadow = jakosc !== 'niska'; im.name = 'kepki'; im.userData.ile = t.length; (sc.userData.kepki = sc.userData.kepki || []).push(im); sc.add(im); }
  }
  // płomienie pochodni: jeden obiekt z punktami, ogień liczony w shaderze
  function ognie(sc, lista) {
    if (!lista.length) return; const g = new THREE.BufferGeometry(), p = []; for (const o of lista) p.push(o.x + o.nx * 0.3, o.y + 0.62, o.z + o.nz * 0.3); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    if (!PAM.ogien) PAM.ogien = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: CZAS, h: { value: 700 } },
      vertexShader: 'uniform float h; varying float f; void main(){ f=position.x*3.1+position.z*1.7; vec4 m=modelViewMatrix*vec4(position,1.0); m.z+=0.12; gl_Position=projectionMatrix*m; gl_PointSize=min(1.5*h/max(0.2,-m.z),512.0); }',
      fragmentShader: 'uniform float t; varying float f; void main(){ vec2 p=gl_PointCoord*2.0-1.0; p.y=-p.y; float d=length(p); float gl=pow(max(0.0,1.0-d),2.5)*(0.30+0.05*sin(t*11.0+f)); vec2 q=p*vec2(4.2,2.1); q.y+=0.55; q.x+=sin(q.y*3.2-t*9.0+f)*0.16*max(0.0,q.y+0.3)+sin(q.y*7.0-t*15.0+f*2.0)*0.06; float w=0.62*(1.0-smoothstep(-0.3,1.25+0.12*sin(t*13.0+f),q.y)); float o=smoothstep(w,w*0.25,abs(q.x)+max(0.0,-q.y-0.2)*1.4)*step(0.001,w); vec3 c=mix(vec3(1.0,0.28,0.04),vec3(1.0,0.85,0.42),o*(1.0-0.45*clamp(q.y,0.0,1.0))); gl_FragColor=vec4(c*o*1.1+vec3(1.0,0.45,0.13)*gl,1.0); }' });
    const pt = new THREE.Points(g, PAM.ogien); pt.renderOrder = 4; pt.name = 'ognie'; sc.add(pt);
  }

  // prawdziwe chorągwie: gęsta siatka tkaniny falująca w shaderze, herb drużyny z płótna
  function choragwie(sc, lista) {
    for (const dr of ['A', 'B', 'N']) for (const wi of [false, true]) {
      const L = lista.filter((q) => q.dr === dr && !!q.wiatr === wi); if (!L.length) continue; const p = [], n = [], u = [], ix = [], f = [], NX = 8, NY = 10;
      for (const o of L) { const b = p.length / 3, ax = wi ? 0.75 : Math.abs(o.nz), az = wi ? 0.66 : Math.abs(o.nx), s = wi ? 1 : o.nz + o.nx * -1, nx = wi ? 0.66 : o.nx, nz = wi ? -0.75 : o.nz; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = i / NX, t = j / NY, e = wi ? a * o.w : (a - 0.5) * o.w * s; p.push(o.x + ax * e + nx * 0.1, o.y - t * o.h, o.z + az * e + nz * 0.1); n.push(nx, 0, nz); u.push(a, wi ? 1 - t * 0.5 - 0.25 : 1 - t); f.push(wi ? a : t, o.x * 1.3 + o.z * 0.7); } for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = b + j * (NX + 1) + i; ix.push(a, a + NX + 1, a + NX + 2, a, a + NX + 2, a + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('fala', new THREE.Float32BufferAttribute(f, 2)); g.setIndex(ix);
      const id = 'flaga' + dr; if (!PAM[id]) { const m = (PAM[id] = new THREE.MeshLambertMaterial({ map: GRA.tekstura(id), side: THREE.DoubleSide, alphaTest: 0.5 })); m.onBeforeCompile = (q) => { q.uniforms.czas = CZAS; q.vertexShader = 'uniform float czas; attribute vec2 fala;\n' + q.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n float fF = fala.x * 7.0 - czas * 3.1 + fala.y; float fG = fala.x * 3.0 - czas * 1.7 + fala.y * 2.0 + uv.x * 3.0; objectNormal = normalize(objectNormal + vec3(objectNormal.z, 0.35, objectNormal.x) * cos(fF) * 0.5 * min(1.0, fala.x * 2.0));').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * (sin(fF) * 0.055 + sin(fG) * 0.05 + 0.03) * min(1.0, fala.x * 1.6);'); }; m.customProgramCacheKey = () => 'flaga'; GRA.oprawa(m, {}); }
      const s = new THREE.Mesh(g, PAM[id]); s.receiveShadow = true; s.name = id; sc.add(s);
    }
  }
  // poświata lamp
  function swiatelka(sc, lista) {
    if (!lista.length) return; const g = new THREE.BufferGeometry(), p = [], c = [], r = [], k = new THREE.Color(); for (const o of lista) { if (o.bez) continue; p.push(o.x, o.y, o.z); k.set(o.kolor); c.push(k.r, k.g, k.b); r.push(o.r); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('barwa', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('prom', new THREE.Float32BufferAttribute(r, 1));
    if (!PAM.lampy) PAM.lampy = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 700 } }, vertexShader: 'uniform float h; attribute float prom; attribute vec3 barwa; varying vec3 b; void main(){ b=barwa; vec4 m=modelViewMatrix*vec4(position,1.0); m.z+=0.15; gl_Position=projectionMatrix*m; gl_PointSize=min(2.6*prom*h/max(0.3,-m.z),420.0); }', fragmentShader: 'varying vec3 b; void main(){ float d=length(gl_PointCoord*2.0-1.0); float a=pow(max(0.0,1.0-d),2.6)*0.55+smoothstep(0.12,0.02,d)*0.9; gl_FragColor=vec4(b*a,1.0); }' });
    const s = new THREE.Points(g, PAM.lampy); s.renderOrder = 4; s.name = 'lampy'; sc.add(s);
  }

  const matKsztaltu = (k) => (k.typ === 'teren' ? 'trawa' : k.typ === 'luk' ? 'beton' : k.typ === 'model' ? k.n : k.typ === 'skala' ? 'm_glaz' : k.typ === 'szyld' ? 'szyldy' : k.typ === 'plachta' ? 'tkanina' : k.typ === 'posag' ? 'kamien' : k.mat === 'skrzynia' ? 'deski' : k.mat);
  // lista plików potrzebnych danej mapie
  GRA.zasobyMapy = (mapa) => { const s = new Set(['niebo_' + (mapa.nieboZ || mapa.id)]); for (const k of mapa.ksztalty) { if (R[k.typ]) { s.add('zielen'); if (k.typ === 'drzewo') s.add('kora'); continue; } if (k.typ === 'pochodnia') { s.add('deski'); continue; } if (k.typ === 'lampa' || k.typ === 'maszt') continue; if (k.typ === 'stopnie') { for (const q of k.mat === 'beton' ? ['beton'] : k.mat === 'deski' ? ['deski', 'bale'] : ['stal']) s.add(q); continue; } if (k.typ === 'rek') { for (const q of GRA.REKWIZYTY[k.n].mat) s.add(q); continue; } if (k.typ === 'woz') { s.add('deski').add('siano'); continue; } if (k.mat === 'gont') s.add('deski'); if (k.typ === 'flaga') { s.add('bale'); continue; } const m = matKsztaltu(k); if (BARWA[m] !== undefined || m.startsWith('m_')) s.add(m); if (m === 'trawa') s.add('ziemia'); if (m === 'tynk') s.add('cegla'); } if (mapa.kepki) s.add('zielen'); return [...s]; };
  // budowa na raty: między kawałkami przeglądarka może odświeżyć ekran i pasek wczytywania
  GRA.zbudujScene = (mapa, jakosc, ren) => { const b = GRA.budujScene(mapa, jakosc, ren); let w; do w = b.next(); while (!w.done); return w.value; };
  GRA.budujScene = function* (mapa, jakosc, ren) { GRA.celneOd(); if (!mapa.pogoda) mapa.pogoda = 'dzien';
    const sc = new THREE.Scene(); GRA.pogodaSceny(mapa, sc, jakosc); const gr = {}, DZIEL = { zielen: 1, kora: 1, tynk: 1, beton: 1, okno: 1, cegla: 1, metal: 1, karoseria: 1, guma: 1, stal: 1, m_glaz: 1, m_auto: 1, m_pien2: 1, m_pniak: 1 }; let sek = ''; const grupa = (m) => { const id = GRA.TEL && DZIEL[m] ? m + sek : m; if (!gr[id]) { gr[id] = new Siatka(); gr[id].mat = m; } return gr[id]; }, pochodnie = [], flagi = [], lampy = [], KR = []; let pop = null; // KR: które trójkąty należą do części mapy, którą można zburzyć
    const domknij = () => { if (!pop) return; const t = KR[pop.kr] || (KR[pop.kr] = []); for (const id in gr) { const a = pop.l[id] || 0, b = gr[id].i.length; if (b > a) t.push([id, a, b - a]); } pop = null; };
    let nrK = 0; for (const k of mapa.ksztalty) {
      if (++nrK % 20 === 0) yield 0.4 * nrK / mapa.ksztalty.length; domknij(); if (k.kr !== undefined) { pop = { kr: k.kr, l: {} }; for (const id in gr) pop.l[id] = gr[id].i.length; }
      const sx = k.x !== undefined ? k.x : k.a ? (k.a[0] + k.b[0]) / 2 : k.x0 !== undefined ? (k.x0 + k.x1) / 2 : 0, sz = k.z !== undefined ? k.z : k.a ? (k.a[2] + k.b[2]) / 2 : k.z0 !== undefined ? (k.z0 + k.z1) / 2 : 0; sek = '|' + (sx < -48 ? 0 : sx < -24 ? 1 : sx < 0 ? 2 : sx < 24 ? 3 : sx < 48 ? 4 : 5) + (sz < -12 ? 0 : sz < 12 ? 1 : 2);
      if (R[k.typ]) { R[k.typ](grupa, k); continue; }
      if (k.typ === 'rek') { rekwizyt(grupa, k); continue; }
      if (DETAL[k.typ]) { DETAL[k.typ](grupa, k); continue; }
      if (k.mat === 'gont' && k.typ === 'dach') { const { x0, x1, z0, z1, y, h } = k, l = Math.hypot(h, (z1 - z0) / 2), c = (z1 - z0) / 2 / l, e = h / l, W = x1 - x0, g = grupa('deski'); gonty(g, [x0, y, z1], [1, 0, 0], [0, e, -c], [0, c, e], W, l, false, 5); gonty(g, [x1, y, z0], [-1, 0, 0], [0, e, c], [0, c, -e], W, l, false, 9); S.box(g, { x0: x0 - 0.05, x1: x1 + 0.05, y0: y + h + 0.005, y1: y + h + 0.075, z0: (z0 + z1) / 2 - 0.13, z1: (z0 + z1) / 2 + 0.13, kolor: 0x9a8a78, spod: true }, 2); for (const x of [x0 - 0.03, x1 - 0.03]) for (const s of [1, -1]) S.pret(g, { a: [x + 0.03, y - 0.04, s > 0 ? z1 : z0], b: [x + 0.03, y + h - 0.02, (z0 + z1) / 2], r: 0.06, kolor: 0x8a7a68, seg: 4 }); }
      if (k.mat === 'gont' && k.typ === 'stozek4') { const l = Math.hypot(k.h, k.w / 2), c = k.w / 2 / l, e = k.h / l, a = k.w / 2, g = grupa('deski'); gonty(g, [k.x - a, k.y, k.z + a], [1, 0, 0], [0, e, -c], [0, c, e], k.w, l, true, 3); gonty(g, [k.x + a, k.y, k.z - a], [-1, 0, 0], [0, e, c], [0, c, -e], k.w, l, true, 4); gonty(g, [k.x + a, k.y, k.z + a], [0, 0, -1], [-c, e, 0], [e, c, 0], k.w, l, true, 5); gonty(g, [k.x - a, k.y, k.z - a], [0, 0, 1], [c, e, 0], [-e, c, 0], k.w, l, true, 6); for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) S.pret(g, { a: [k.x + p * a, k.y + 0.05, k.z + q * a], b: [k.x, k.y + k.h + 0.06, k.z], r: 0.05, kolor: 0x8a7a68, seg: 5 }); }
      if (k.typ === 'flaga') { flagi.push(k); S.pret(grupa('bale'), { a: [k.x - Math.abs(k.nz) * (k.w / 2 + 0.12) + k.nx * 0.09, k.y + 0.03, k.z - Math.abs(k.nx) * (k.w / 2 + 0.12) + k.nz * 0.09], b: [k.x + Math.abs(k.nz) * (k.w / 2 + 0.12) + k.nx * 0.09, k.y + 0.03, k.z + Math.abs(k.nx) * (k.w / 2 + 0.12) + k.nz * 0.09], r: 0.035, kolor: 0x8a6a48 }); continue; }
      if (k.typ === 'maszt') { S.pret(grupa('metal'), { a: [k.x, k.y, k.z], b: [k.x, k.y + k.h, k.z], r: 0.05, kolor: 0x6a665e }); flagi.push({ x: k.x, y: k.y + k.h - 0.05, z: k.z, dr: k.dr, w: 1.9, h: 1.15, wiatr: true }); continue; }
      if (k.typ === 'lampa') { lampy.push(k); continue; }
      if (k.typ === 'pochodnia') { pochodnie.push(k); if (k.bez) continue; const q = (r, y0, y1, a, m, kol) => { const x = k.x + k.nx * a, z = k.z + k.nz * a; S.box(grupa(m), { x0: x - r, x1: x + r, y0: k.y + y0, y1: k.y + y1, z0: z - r, z1: z + r, kolor: kol }, 1); }; q(0.035, -0.12, 0.42, 0.3, 'deski', 0xa08060); q(0.075, 0.36, 0.48, 0.3, 'metal', 0x3a3632); q(0.03, 0.06, 0.12, 0.08, 'metal', 0x3a3632); q(0.03, 0.06, 0.12, 0.14, 'metal', 0x3a3632); q(0.06, 0.04, 0.14, 0.26, 'metal', 0x3a3632); continue; }
      const mat = matKsztaltu(k); if ((mat === 'tynk' || mat === 'cegla') && k.kolor) k.kolor = new THREE.Color(k.kolor).lerp(new THREE.Color(0xc8c4bc), 0.38).getHex(); // stonowane elewacje
      S[k.mat === 'skrzynia' ? 'skrzynia' : k.typ](grupa(mat), k, GRA.SKALA_TEX[mat] || 3, mapa);
    }
    domknij(); const kaf = GRA.TEL ? null : new GRA.Kafle(sc, mapa.granice), CZ = {}; if (kaf) for (const t of KR) for (const q of t || []) (CZ[q[0]] = CZ[q[0]] || []).push([q[1], q[2]]);
    const siatki = {}, pre = []; let ilP = 0, ilI = 0; // najpierw sama głębia całej mapy: zasłonięte ściany nie liczą potem świateł (telefon tego nie potrzebuje: jego układ graficzny sam odrzuca zasłonięte punkty)
    for (const id in gr) {
      yield 0.5; const mat = gr[id].mat, g = gr[id].geo(); siatki[id] = { g, od: -1 }; if (gr[id].z) g.setAttribute('ziemia', new THREE.Float32BufferAttribute(gr[id].z, 1));
      const s = new THREE.Mesh(g, material(mat, jakosc)); s.name = mat; if (kaf && g.index.count > 600) { const k = kaf.potnij(g.attributes.position.array, g.index.array, CZ[id] || []); g.setIndex(new THREE.BufferAttribute(k.nowy, 1)); siatki[id].gdzie = k.gdzie; kaf.dodaj(s, k.kaf); }
      else if (mat === 'zielen') { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); s.position.copy(c); s.updateMatrix(); } /* środek kawałka: rysowanie od najbliższych */ s.castShadow = !['woda', 'bruk', 'asfalt', 'chodnik'].includes(mat); s.receiveShadow = mat !== 'swiatlo' && (mat !== 'zielen' || jakosc === 'wysoka'); if (mat === 'zielen') s.renderOrder = 1; /* liście bez liczenia cieni: dużo tańsze */ s.matrixAutoUpdate = false; sc.add(s);
      if (mat === 'woda') sc.userData.woda = s; else if (kaf && mapa.teren) { if (mat === 'trawa') s.renderOrder = 1.5; } /* Las: bez przebiegu głębi, za to ziemia po drzewach i kamieniach, więc zasłonięta się nie liczy */ else if (kaf && !['zielen', 'krata', 'slomka'].includes(mat)) { pre.push([g, id]); siatki[id].od = ilI; ilP += g.attributes.position.count; ilI += g.index.count; }
    }
    yield 0.6; if (ilI) { const p = new Float32Array(ilP * 3), ix = new Uint32Array(ilI), cz = []; let a = 0, b = 0; for (const [g, id] of pre) { p.set(g.attributes.position.array, a * 3); const q = g.index.array, d = siatki[id].gdzie; for (let i = 0; i < q.length; i++) ix[b + i] = q[i] + a; for (const [od, n] of CZ[id] || []) cz.push([b + (d ? d.get(od) : od), n]); a += g.attributes.position.count; b += q.length; }
      const g = new THREE.BufferGeometry(), k = kaf.potnij(p, ix, cz); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(k.nowy, 1)); siatki.gl = g.index; siatki.gdzie = k.gdzie; if (!PAM.glebia) PAM.glebia = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false }); const s = new THREE.Mesh(g, PAM.glebia); s.name = 'glebia'; s.renderOrder = -1; kaf.dodaj(s, k.kaf); s.matrixAutoUpdate = false; sc.add(s); }
    sc.userData.ruiny = new GRA.Ruiny(sc, mapa, KR.map((t) => t.flatMap(([id, od0, ile]) => { const q = siatki[id], od = q.gdzie ? q.gdzie.get(od0) : od0, w = [{ ix: q.g.index, od, ile }]; if (q.od >= 0) w.push({ ix: siatki.gl, od: siatki.gdzie.get(q.od + od), ile }); return w; })));
    yield 0.7; kepki(sc, mapa, jakosc); yield 0.75; ognie(sc, pochodnie); choragwie(sc, flagi, jakosc); swiatelka(sc, lampy);
    const nn = 'niebo_' + (mapa.nieboZ || mapa.id), np = mapa.pogoda !== 'dzien' && GRA.nieboPogody(mapa), nd = np || Z.dane[nn], sl = mapa.slonce, sw = mapa.swiatlo, n = mapa.niebo, nt = np ? np.t : Z.tex(nn, 'img');
    sc.fog = new THREE.Fog(n.mgla, n.mglaOd, n.mglaDo);
    if (!PAM.niebo) { PAM.niebo = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }); PAM.kopula = new THREE.SphereGeometry(300, 32, 20); PAM.kopula.userData.stale = true; }
    PAM.niebo.map = nt; const kop = new THREE.Mesh(PAM.kopula, PAM.niebo); kop.renderOrder = 2; /* niebo na końcu: tylko tam, gdzie nic go nie zasłania */ sc.add(kop); GRA.gwiazdy(mapa, kop); sc.userData.niebo = kop; sc.userData.granice = mapa.granice;
    const fi = nd.slonceU * Math.PI * 2, obrot = Math.atan2(Math.sin(fi), -Math.cos(fi)) - Math.atan2(sl.z, sl.x); kop.rotation.y = obrot; // słońce na niebie tam, skąd pada światło
    yield 0.8; GRA.swiatloMapy(mapa, sc, nt, obrot, jakosc); yield 1;
    const env = jakosc === 'wysoka' && ren;
    if (env) { if (!nd.env) { const pm = new THREE.PMREMGenerator(ren); nt.mapping = THREE.EquirectangularReflectionMapping; nd.env = pm.fromEquirectangular(nt).texture; nt.mapping = THREE.UVMapping; nt.needsUpdate = true; pm.dispose(); } sc.environment = nd.env; sc.environmentRotation.y = obrot; sc.environmentIntensity = 0.55; }
    const hemi = new THREE.HemisphereLight(sw.gora, sw.dol, sw.moc * (env ? 0.75 : 1.25)); sc.add(hemi);
    const d = new THREE.DirectionalLight(sl.kolor, sl.moc * 1.12); d.position.set(sl.x, sl.y, sl.z).setLength(100); sc.add(d); sc.add(d.target);
    if (jakosc !== 'niska' || (GRA.TEL && !GRA.TEL.oszczedna)) { d.castShadow = true; const r = GRA.TEL ? 2048 : 4096, B = mapa.granice, D = new THREE.Vector3(sl.x, sl.y, sl.z).normalize(), RX = new THREE.Vector3(0, 1, 0).cross(D).normalize(), RY = D.clone().cross(RX); let ex = 0, ey = 0; for (const x of [B.x0 - 2, B.x1 + 2]) for (const z of [B.z0 - 2, B.z1 + 2]) for (const y of [mapa.dno || 0, 9]) { const v = new THREE.Vector3(x, y, z); ex = Math.max(ex, Math.abs(v.dot(RX))); ey = Math.max(ey, Math.abs(v.dot(RY))); } d.shadow.mapSize.set(r, r); const c = d.shadow.camera; c.left = -ex; c.right = ex; c.top = ey; c.bottom = -ey; c.near = 1; c.far = 220; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.05; }
    sc.userData.slonce = d;
    return sc;
  };
  GRA.usunScene = (sc) => { if (!sc) return; sc.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if ((o.isMesh || o.isPoints) && o.geometry && !o.geometry.userData.stale) o.geometry.dispose(); }); if (sc.userData.slonce) sc.userData.slonce.dispose(); };
})(window);
