// REKWIZYTY: większe własne modele składane z kodu (autobus, kabina suwnicy...). Każdy buduje się wokół (0,0,0),
// a scena ustawia go na mapie i dokłada do wspólnych siatek - nie kosztuje to osobnych wywołań rysowania.
(function (G) {
  'use strict';
  const GRA = G.GRA, REK = (GRA.REKWIZYTY = {}), PI = Math.PI;
  const M = (x, y, z, rx, ry, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z);
  // narzędzia dostępne w każdym modelu: g(materiał) zwraca siatkę
  const narz = (g) => {
    const S = GRA.KSZT.S, o = {
      b: (m, x0, y0, z0, x1, y1, z1, kolor) => { S.box(g(m), { x0: Math.min(x0, x1), y0: Math.min(y0, y1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), z1: Math.max(z0, z1), kolor, spod: true }, GRA.SKALA_TEX[m] || 3); return o; },
      p: (m, a, b, r, kolor, seg) => { S.pret(g(m), { a, b, r, kolor, seg }); return o; },
      geo: (m, q, mx, kolor) => { g(m).dodaj(q, mx, kolor); return o; },
      rura: (m, P, mx, kolor, seg) => { let c = kolor; for (let i = 0; i < P.length - 1; i++) { if (P[i][2] !== undefined) c = P[i][2]; g(m).dodaj(new THREE.LatheGeometry([new THREE.Vector2(P[i][0], P[i][1]), new THREE.Vector2(P[i + 1][0], P[i + 1][1])], seg || 24), mx, c); } return o; },
      nak: (n, w, h, mx) => { const q = new THREE.PlaneGeometry(w, h), u = GRA.grafika(n), a = q.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, u[0] + a.getX(i) * (u[2] - u[0]), u[1] + a.getY(i) * (u[3] - u[1])); g('grafika').dodaj(q, mx, 0xffffff); return o; },
      kolo: (x, y, z, r, sz, zn) => { // opona z bieżnikiem, felga z otworami i śrubami; zn = strona zewnętrzna (+x / -x)
        const m = M(x, y, z, 0, 0, -PI / 2 * zn), w = sz / 2, f = r * 0.62; o.rura('guma', [[f, -w * 0.9], [r * 0.86, -w], [r * 0.97, -w * 0.86], [r, -w * 0.55], [r, w * 0.55], [r * 0.97, w * 0.86], [r * 0.86, w], [f, w * 0.9]], m, 0x2a2a2b, 30);
        o.rura('metal', [[f, w * 0.88], [f * 0.94, w * 0.86], [f * 0.86, w * 0.35], [f * 0.52, w * 0.28], [f * 0.46, w * 0.62], [f * 0.28, w * 0.74], [f * 0.24, w * 0.95], [0, w * 1.0]], m, 0xc2c6c9, 24); const mm = new THREE.Matrix4();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; o.geo('metal', OTW || (OTW = new THREE.CircleGeometry(1, 10).rotateX(-PI / 2)), mm.copy(m).multiply(M(Math.cos(a) * f * 0.7, w * 0.335, Math.sin(a) * f * 0.7)).scale(new THREE.Vector3(f * 0.11, 1, f * 0.11)), 0x101112); o.geo('metal', new THREE.CylinderGeometry(f * 0.045, f * 0.05, w * 0.16, 6), mm.copy(m).multiply(M(Math.cos(a + 0.39) * f * 0.36, w * 0.76, Math.sin(a + 0.39) * f * 0.36)), 0x8c9094); } return o; },
    }; return o;
  };
  let OTW = null; GRA.narzedziaRek = narz;

  // ===== AUTOBUS miejski: przód w stronę +z, drzwi po stronie -x. Wymiary w metrach, te same liczby są w mapie (kolizje).
  const B = (GRA.AUTOBUS = {
    X: 1.35, L: 5, F: 0.35, P: 1.6, W: 2.45, S: 2.62, H: 2.95, gr: 0.09, drzwi: [[2.85, 4.15], [-1.15, 0.15]],
    prawe: [[-4.6, -3.55], [-3.45, -2.4], [-2.3, -1.3], [0.3, 1.45], [1.55, 2.7]], lewe: [[-4.6, -3.45], [-3.35, -2.2], [-2.1, -0.95], [-0.85, 0.3], [0.4, 1.55], [1.65, 2.8], [2.95, 4.6]], przod: [-1.02, 1.02, 1.35, 2.5], tyl: [-0.95, 0.95, 1.7, 2.4],
    kola: [2.1, -3.0], fotL: [2.15, 1.3, 0.45, -0.4, -1.25, -2.1, -2.95, -3.8], fotP: [2.1, 1.25, -2.05, -2.9, -3.75],
  });
  REK.autobus = (g, o) => {
    const n = narz(g), { X, L, F, P, W, S, H, gr } = B, K = o.kolor, BI = 0xeeeae0, CZ = 0x1b1d20, SZ = 0xb9bcbc, L_ = 'lakier', R = 0.3, xi = X - gr;
    const pas = (x0, x1, z0, z1, y0, y1, k) => n.b(L_, x0, y0, z0, x1, y1, z1, k);
    // --- boki: dół z wycięciami na koła, pas okienny z czarnymi słupkami, górny pas
    for (const s of [-1, 1]) {
      const okna = s < 0 ? B.prawe : B.lewe, dz = s < 0 ? B.drzwi : [], bok = new THREE.Shape(), luk = (z) => { bok.lineTo(z + 0.59, 0.28); bok.absarc(z, 0.46, 0.60, -0.3, PI + 0.3, false); bok.lineTo(z - 0.59, 0.28); };
      // kształt w płaszczyźnie (z,y); drzwi wycinają cały dół
      const czesci = s < 0 ? [[-L + R, B.drzwi[1][0]], [B.drzwi[1][1], B.drzwi[0][0]], [B.drzwi[0][1], L - R]] : [[-L + R, L - R]];
      for (const [a, b] of czesci) for (const [y0, y1, k] of [[0.28, 1.12, K], [1.12, 1.2, BI], [1.2, P, K]]) {
        const q = new THREE.Shape(); q.moveTo(a, y1); q.lineTo(a, y0); if (y0 < 0.3) for (const kz of B.kola.slice().reverse()) if (kz > a && kz < b) { q.lineTo(kz - 0.57, 0.28); q.absarc(kz, 0.46, 0.6, PI + 0.305, -0.305, true); q.lineTo(kz + 0.57, 0.28); } q.lineTo(b, y0); q.lineTo(b, y1); q.closePath();
        const e = new THREE.ExtrudeGeometry(q, { depth: gr, bevelEnabled: false, curveSegments: 20 }); e.rotateY(-PI / 2); n.geo(L_, e, M(s > 0 ? X : -X + gr, 0, 0), k);
      } void bok; void luk;
      const zaj = [...okna, ...dz].sort((a, b) => a[0] - b[0]); let p = -L + R; for (const [a, b] of [...zaj, [L - R, L - R]]) { if (a - p > 0.005) pas(s * X, s * xi, p, a, P, W, CZ); p = b; } pas(s * X, s * xi, -L + R, L - R, W, 2.6, BI);
      // uszczelki okien i szary odbój
      for (const [a, b] of okna) { const e = 0.03, x0 = s * (X + 0.012), x1 = s * (xi - 0.012); n.b('guma', x0, P, a, x1, P + e, b, 0x141516).b('guma', x0, W - e, a, x1, W, b, 0x141516).b('guma', x0, P, a, x1, W, a + e, 0x141516).b('guma', x0, P, b - e, x1, W, b, 0x141516); if (b - a > 1) n.b('guma', x0, W - 0.24, a, x1, W - 0.215, b, 0x141516); }
      for (const kz of B.kola) { n.geo('guma', new THREE.TorusGeometry(0.605, 0.025, 6, 22, PI + 0.6).rotateZ(-0.3).rotateY(-PI / 2), M(s * X, 0.46, kz), 0x18191b); n.geo('guma', new THREE.RingGeometry(0.3, 0.625, 28).rotateY(s * PI / 2), M(s * (X - 0.075), 0.46, kz), 0x0c0c0d); n.kolo(s * (X - 0.17), 0.48, kz, 0.48, 0.28, s); n.b(L_, s * (X - 0.36), 0.02, kz - 0.64, s * (X - 0.4), 1.08, kz + 0.64, 0x4a4e52).b(L_, s * xi, 1.06, kz - 0.64, s * (X - 0.4), 1.09, kz + 0.64, 0x4a4e52); for (const e of [-1, 1]) n.b(L_, s * xi, 0.02, kz + e * 0.61, s * (X - 0.4), 1.08, kz + e * 0.64, 0x4a4e52); }
      for (const [a, b] of [[-4.7, -3.65], [-2.35, s < 0 ? -1.2 : 1.45], ...(s < 0 ? [[0.2, 1.45]] : []), ...(s > 0 ? [[2.75, 4.7]] : [])]) n.b('guma', s * (X + 0.018), 0.5, a, s * X, 0.58, b, 0x2a2c2f);
    }
    // --- zaokrąglone narożniki i dach
    const naroz = (sx, sz, y0, y1, k) => { const q = new THREE.CylinderGeometry(R, R, y1 - y0, 10, 1, true, sx > 0 ? (sz > 0 ? 0 : PI / 2) : sz > 0 ? -PI / 2 : PI, PI / 2); n.geo(L_, q, M(sx * (X - R), (y0 + y1) / 2, sz * (L - R)), k); const w = new THREE.CylinderGeometry(R - gr, R - gr, y1 - y0, 6, 1, true, sx > 0 ? (sz > 0 ? 0 : PI / 2) : sz > 0 ? -PI / 2 : PI, PI / 2), u = w.index.array; for (let i = 0; i < u.length; i += 3) { const t = u[i]; u[i] = u[i + 1]; u[i + 1] = t; } n.geo(L_, w, M(sx * (X - R), (y0 + y1) / 2, sz * (L - R)), SZ); };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { naroz(sx, sz, 0.28, 1.12, K); naroz(sx, sz, 1.12, 1.2, BI); naroz(sx, sz, 1.2, sz > 0 ? 1.3 : P, K); naroz(sx, sz, sz > 0 ? 1.3 : P, W, CZ); naroz(sx, sz, W, 2.6, BI); }
    { const s = g(L_), c = new THREE.Color(BI), N = 8, ob = []; for (const [cx, cz, a0] of [[X - R, L - R, 0], [-X + R, L - R, PI / 2], [-X + R, -L + R, PI], [X - R, -L + R, PI * 1.5]]) for (let i = 0; i <= N; i++) { const a = a0 + (i / N) * PI / 2; ob.push([cx, cz, Math.cos(a), Math.sin(a)]); }
      const b0 = s.p.length / 3, W2 = 6; for (let j = 0; j <= W2; j++) { const a = (j / W2) * PI / 2, r = R * Math.cos(a) - 0.0, y = 2.6 + (H - 2.6) * Math.sin(a); for (const [cx, cz, nx, nz] of ob) s.w(cx + nx * r, y, cz + nz * r, nx * Math.cos(a), Math.sin(a), nz * Math.cos(a), 0, 0, c, 1); } const O = ob.length; for (let j = 0; j < W2; j++) for (let i = 0; i < O; i++) { const i1 = (i + 1) % O; s.q(b0 + j * O + i1, b0 + j * O + i, b0 + (j + 1) * O + i, b0 + (j + 1) * O + i1); }
      n.b(L_, -X + R, H - 0.03, -L + R, X - R, H, L - R, BI); n.b(L_, -xi, S, -L + gr, xi, S + 0.03, L - gr, 0xd9dbd8); }
    n.b(L_, -0.62, H, -2.6, 0.62, H + 0.2, -0.9, 0xd4d2ca).b('metal', -0.5, H + 0.2, -2.45, 0.5, H + 0.215, -1.05, 0x55595d).b(L_, -0.4, H, 1.2, 0.4, H + 0.07, 2, 0xd4d2ca); for (let i = 0; i < 9; i++) n.b('metal', -0.48, H + 0.215, -2.38 + i * 0.155, 0.48, H + 0.225, -2.32 + i * 0.155, 0x2a2c2f);
    // --- przód: szyba, maska z tablicą, reflektory, zderzak, wycieraczki, lusterka
    const [a0, a1, b0, b1] = B.przod, zf = L - gr; pas(-X + R, X - R, zf, L, 0.28, 1.12, K); pas(-X + R, X - R, zf, L, 1.12, 1.2, BI); pas(-X + R, X - R, zf, L, 1.2, b0, K); pas(-X + R, X - R, zf, L, b1, 2.6, CZ);
    n.b('guma', a0, b0, zf - 0.01, a1, b0 + 0.03, L + 0.012, 0x141516).b('guma', a0, b1 - 0.03, zf - 0.01, a1, b1, L + 0.012, 0x141516).b('guma', a0 - 0.03, b0, zf - 0.01, a0 + 0.02, b1, L + 0.012, 0x141516).b('guma', a1 - 0.02, b0, zf - 0.01, a1 + 0.03, b1, L + 0.012, 0x141516);
    n.b(L_, -0.86, 2.5, L - 0.05, 0.86, 2.76, L + 0.03, CZ).nak('linia', 1.6, 0.2, M(0, 2.63, L + 0.032)); // tablica kierunkowa
    n.b('guma', -X + 0.12, 0.26, L - 0.08, X - 0.12, 0.52, L + 0.05, 0x26282b).nak('tablica' + (o.nr || 1), 0.52, 0.115, M(0, 0.4, L + 0.052)).b(L_, -0.5, 0.66, L, 0.5, 0.96, L + 0.008, 0x2a2c30); for (let i = 0; i < 5; i++) n.b('metal', -0.46, 0.7 + i * 0.05, L + 0.006, 0.46, 0.715 + i * 0.05, L + 0.016, 0x8a8e92);
    for (const s of [-1, 1]) { n.b(L_, s * 0.62, 0.66, L - 0.02, s * 1.12, 0.96, L + 0.012, 0x15171a); for (const [x, r, k] of [[0.76, 0.105, 0xf6f2dc], [0.98, 0.085, 0xe8e6da]]) { n.rura('metal', [[r + 0.018, 0], [r + 0.018, 0.02], [r, 0.022], [r * 0.9, 0.006]], M(s * x, 0.81, L + 0.008, PI / 2), 0xb8bcc0, 20); n.geo('swiatlo', new THREE.CircleGeometry(r * 0.92, 18), M(s * x, 0.81, L + 0.018), k); } n.b('swiatlo', s * 0.64, 0.6, L + 0.0, s * 1.1, 0.64, L + 0.014, 0xd88a28);
      n.p('metal', [s * 0.1, b0 + 0.02, L + 0.03], [s * 0.72, b0 + 0.4, L + 0.03], 0.012, 0x111213).p('guma', [s * 0.38, b0 + 0.08, L + 0.032], [s * 0.98, b0 + 0.62, L + 0.032], 0.012, 0x0c0c0d);
      n.p('metal', [s * 1.25, 2.5, L - 0.1], [s * 1.52, 2.42, L + 0.22], 0.02, 0x1b1d20).b('guma', s * 1.4, 1.92, L + 0.16, s * 1.6, 2.4, L + 0.25, 0x17181a).b('szyba', s * 1.42, 1.95, L + 0.155, s * 1.58, 2.37, L + 0.16, 0xc8d4dc); }
    // --- tył: okno, klapa silnika, lampy
    const [c0, c1, d0, d1] = B.tyl, zt = -L + gr; pas(-X + R, X - R, -L, zt, 0.28, 1.12, K); pas(-X + R, X - R, -L, zt, 1.12, 1.2, BI); pas(-X + R, X - R, -L, zt, 1.2, d0, K); pas(-X + R, c0, -L, zt, d0, d1, CZ); pas(c1, X - R, -L, zt, d0, d1, CZ); pas(-X + R, X - R, -L, zt, d1, 2.6, CZ); n.nak('linia7', 0.42, 0.2, M(0.7, 2.5, -L - 0.004, 0, PI));
    n.b('guma', c0, d0, -L - 0.012, c1, d0 + 0.03, zt + 0.01, 0x141516).b('guma', c0, d1 - 0.03, -L - 0.012, c1, d1, zt + 0.01, 0x141516).b('guma', c0, d0, -L - 0.012, c0 + 0.03, d1, zt + 0.01, 0x141516).b('guma', c1 - 0.03, d0, -L - 0.012, c1, d1, zt + 0.01, 0x141516);
    n.b('guma', -X + 0.12, 0.26, -L - 0.05, X - 0.12, 0.5, -L + 0.08, 0x26282b).nak('tablica' + (o.nr || 1), 0.52, 0.115, M(0, 0.4, -L - 0.052, 0, PI)).b(L_, -0.8, 0.58, -L - 0.008, 0.8, 1.08, -L, new THREE.Color(K).multiplyScalar(0.86).getHex()); for (let i = 0; i < 7; i++) n.b('metal', -0.7, 0.64 + i * 0.055, -L - 0.02, 0.7, 0.665 + i * 0.055, -L - 0.006, 0x33363a);
    for (const s of [-1, 1]) for (const [y, k] of [[1.42, 0xc03020], [1.3, 0xd88a28], [0.92, 0xc03020], [0.8, 0xe4e0d4]]) n.b('swiatlo', s * 0.9, y - 0.045, -L - 0.014, s * 1.1, y + 0.045, -L, k);
    // --- otwarte skrzydła drzwi: złożone na boki, szyby w ramach
    for (const [a, b] of B.drzwi) { n.b('guma', -X - 0.015, F - 0.07, a - 0.02, -xi + 0.015, F, b + 0.02, 0x1b1c1e).b('metal', -X - 0.02, F - 0.02, a, -X + 0.1, F + 0.004, b, 0xd8b030).b('guma', -X - 0.01, W, a - 0.02, -xi + 0.02, W + 0.05, b + 0.02, 0x1b1c1e);
      for (const [z, s] of [[a, 1], [b, -1]]) { n.b('guma', -X - 0.02, F, z, -xi + 0.02, W, z + s * 0.035, 0x1b1c1e); for (const q of [0, 1]) { const zz = z - s * (0.02 + q * 0.055), x0 = -X - 0.02 - 0.0, x1 = -X - 0.60; n.b(L_, x0, F + 0.02, zz - 0.02, x1, F + 0.32, zz + 0.02, K); for (const [u, v] of [[F + 0.32, F + 0.36], [W - 0.1, W - 0.03]]) n.b('guma', x0, u, zz - 0.02, x1, v, zz + 0.02, 0x1b1c1e); n.b('guma', x0, F, zz - 0.02, x0 - 0.05, W - 0.03, zz + 0.02, 0x1b1c1e).b('guma', x1 + 0.05, F, zz - 0.02, x1, W - 0.03, zz + 0.02, 0x1b1c1e); if (!q) n.p('metal', [-X - 0.12, 1.0, zz + s * 0.06], [-X - 0.12, 1.9, zz + s * 0.06], 0.016, 0xe0b030); } } }
    // --- WNĘTRZE: podłoga, ściany, siedzenia, poręcze, kabina kierowcy
    n.b('guma', -xi, F - 0.05, -L + gr, xi, F, L - gr, 0x5c6066); for (const x of [-0.58, 0.58]) n.b('metal', x - 0.012, F, -4.2, x + 0.012, F + 0.006, 2.7, 0xc8a838);
    for (const s of [-1, 1]) for (const [a, b] of s < 0 ? [[-4.9, -1.15], [0.15, 2.85], [4.15, 4.9]] : [[-4.9, 4.9]]) n.b(L_, s * xi, F, a, s * (xi - 0.012), P, b, 0xcfd2cf).b(L_, s * xi, W, a, s * (xi - 0.012), S, b, 0xe2e2dc); n.b(L_, -xi, F, -L + gr, xi, d0, -L + gr + 0.012, 0xcfd2cf).b(L_, -xi, F, L - gr - 0.012, xi, b0, L - gr, 0x3a3d42);
    for (const s of [-1, 1]) n.b('swiatlo', s * 0.55, S - 0.025, -4.4, s * 0.72, S - 0.005, 4.2, 0xe8ecdf);
    const fotel = (x, z, s, kz) => { const T1 = kz ? 0xb04a34 : 0x35588a, T2 = kz ? 0xc8604a : 0x486ea6; n.b(L_, x - 0.23, F + 0.40, z - 0.2, x + 0.23, F + 0.44, z + 0.24, 0x3a3d42).b('tkanina', x - 0.21, F + 0.44, z - 0.18, x + 0.21, F + 0.50, z + 0.22, T1); const mm = M(x, F + 0.44, z - 0.21, -0.14); n.geo(L_, new THREE.BoxGeometry(0.46, 0.62, 0.03), mm.clone().multiply(M(0, 0.31, -0.02)), 0x3a3d42).geo('tkanina', new THREE.BoxGeometry(0.41, 0.52, 0.05), mm.clone().multiply(M(0, 0.29, 0.015)), T1).geo('tkanina', new THREE.BoxGeometry(0.38, 0.10, 0.06), mm.clone().multiply(M(0, 0.49, 0.02)), T2).p('metal', [x - 0.21, F + 1.04, z - 0.32], [x + 0.21, F + 1.04, z - 0.32], 0.016, 0xe0b030).p('metal', [x, F, z], [x, F + 0.42, z], 0.03, 0x55595d); void s; };
    for (const z of B.fotL) fotel(0.93, z, 1); for (const z of B.fotP) fotel(-0.93, z, -1); for (const x of [-0.93, -0.31, 0.31, 0.93]) fotel(x, -4.55, 1, x < 0 && x > -0.5);
    for (const [x, z] of [[-0.6, 2.62], [-0.6, 0.28], [-0.6, -1.3], [0.6, 1.72], [0.6, -0.83], [0.6, -2.5], [-0.6, -3.3]]) n.p('metal', [x, F, z], [x, S, z], 0.018, 0xe0b030); for (const x of [-0.5, 0.5]) { n.p('metal', [x, S - 0.2, -4.2], [x, S - 0.2, 2.7], 0.016, 0xe0b030); for (let z = -4; z < 2.6; z += 0.9) { n.p('metal', [x, S, z], [x, S - 0.2, z], 0.01, 0xe0b030).p('tkanina', [x, S - 0.2, z + 0.4], [x, S - 0.38, z + 0.4], 0.012, 0x222222).geo('guma', new THREE.TorusGeometry(0.05, 0.011, 5, 12), M(x, S - 0.43, z + 0.4), 0x2a2c30); } }
    n.b('metal', -0.68, F + 0.9, 0.2, -0.52, F + 1.2, 0.36, 0xd8a828).nak('bilet', 0.13, 0.2, M(-0.6, F + 1.05, 0.365)); // kasownik
    // kabina kierowcy: ścianka z szybą, fotel, kierownica, pulpit
    n.b(L_, 0.38, F, 2.78, xi, F + 1.1, 2.84, 0x6a7076).b(L_, 0.36, F, 2.78, 0.4, F + 1.1, 3.4, 0x6a7076).p('metal', [0.38, F, 2.81], [0.38, S, 2.81], 0.022, 0xe0b030).p('metal', [0.38, F + 1.9, 2.81], [xi, F + 1.9, 2.81], 0.016, 0xe0b030); fotel(0.82, 3.35, 1); n.b('tkanina', 0.64, F + 1.02, 3.02, 1.0, F + 1.24, 3.1, 0x486ea6);
    n.b(L_, 0.2, F, 4.42, xi, F + 0.86, L - gr, 0x26282c).b(L_, -xi, F, 4.62, 0.2, F + 0.7, L - gr, 0x2e3135).geo(L_, new THREE.BoxGeometry(0.9, 0.05, 0.42), M(0.78, F + 0.92, 4.55, 0.35), 0x1e2023).nak('zegary', 0.44, 0.2, M(0.82, F + 0.985, 4.46, -PI / 2 + 0.72, PI, 0)); n.geo('guma', new THREE.TorusGeometry(0.22, 0.018, 8, 26), M(0.82, F + 0.98, 4.12, 1.05), 0x151617).p('metal', [0.82, F + 0.97, 4.12], [0.82, F + 0.72, 4.5], 0.026, 0x2a2c30); for (const a of [0.5, 2.64, 4.71]) n.p('metal', [0.82 + Math.cos(a) * 0.2, F + 0.98 + Math.sin(a) * 0.2 * 0.5, 4.12 + Math.sin(a) * 0.2 * 0.87], [0.82, F + 0.97, 4.13], 0.012, 0x2a2c30);
  };
  REK.autobus.mat = [];

  // ===== KABINA SUWNICY: wózek na szynach dźwigara, pod nim na słupach przeszklona kabina operatora z balkonem.
  // Początek układu: oś dźwigara (x=0), poziom szyn y=0; kabina wisi po stronie +x.
  REK.kabina = (g) => {
    const n = narz(g), Z = 0xd8a020, C = 0x3a3e42, B0 = 0xe6e3d8, st = 'stal'; // wózek
    n.b(st, -1.95, 0.12, -1.6, 1.95, 0.42, -1.25, Z).b(st, -1.95, 0.12, 1.25, 1.95, 0.42, 1.6, Z).b(st, -1.95, 0.12, -1.6, -1.6, 0.42, 1.6, Z).b(st, 1.6, 0.12, -1.6, 1.95, 0.42, 1.6, Z).b('metal', -1.2, 0.42, -0.9, 0.9, 1.15, 0.7, C).b('metal', -1.25, 1.15, -0.95, 0.95, 1.22, 0.75, 0x26292c); for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) { const m = M(s * 1.5, 0.12, z, 0, 0, PI / 2); n.rura('metal', [[0, -0.09], [0.19, -0.09], [0.19, -0.06], [0.16, -0.05], [0.16, 0.05], [0.19, 0.06], [0.19, 0.09], [0, 0.09]], m, 0x55595d, 18); }
    n.geo('metal', new THREE.CylinderGeometry(0.3, 0.3, 1.5, 18), M(-0.15, 0.8, -1.15, 0, 0, PI / 2), 0x6a6e72);
    for (const z of [-1.05, 0.95]) { n.b(st, 1.95, 0.14, z - 0.12, 3.7, 0.4, z + 0.12, Z); for (const x of [2.15, 3.55]) n.b(st, x - 0.07, -1.05, z - 0.07, x + 0.07, 0.2, z + 0.07, Z); n.p(st, [2.15, 0.1, z], [3.55, -0.95, z], 0.035, Z).p(st, [3.55, 0.1, z], [2.15, -0.95, z], 0.035, Z); }
    // kabina: x 2..3.7, z -1.2..1.1 (przód w -z), y -3.2..-1.05
    const x0 = 2, x1 = 3.7, z0 = -1.25, z1 = 1.1, y0 = -3.2, y1 = -1.05; n.b('lakier', x0 - 0.12, y1, z0 - 0.35, x1 + 0.12, y1 + 0.12, z1 + 0.12, B0).b(st, x0, y0 - 0.1, z0 + 0.3, x1, y0, z1, C).b('lakier', x0, y0, z1 - 0.06, x1, y1, z1, B0); for (const x of [x0, x1 - 0.06]) n.b('lakier', x, y0, z0 + 0.35, x + 0.06, y0 + 0.85, z1, B0).b('lakier', x, y1 - 0.2, z0, x + 0.06, y1, z1, B0).b('szyba', x + 0.02, y0 + 0.85, z0 + 0.1, x + 0.04, y1 - 0.2, z1 - 0.5, 0x9ab4c2).b('lakier', x, y0 + 0.85, z1 - 0.5, x + 0.06, y1 - 0.2, z1, B0);
    for (const x of [x0 + 0.03, x1 - 0.03, (x0 + x1) / 2]) { n.p('metal', [x, y0, z0 + 0.35], [x, y0 + 0.9, z0], 0.035, C).p('metal', [x, y0 + 0.9, z0], [x, y1, z0], 0.035, C); } for (const [y, z] of [[y0, z0 + 0.35], [y0 + 0.9, z0], [y1 - 0.03, z0]]) n.p('metal', [x0, y, z], [x1, y, z], 0.035, C);
    n.b('szyba', x0, y0 + 0.9, z0 - 0.01, x1, y1, z0 + 0.01, 0x9ab4c2).geo('szyba', new THREE.BoxGeometry(x1 - x0, 0.02, 0.965), M((x0 + x1) / 2, y0 + 0.45, z0 + 0.175, 1.2), 0x9ab4c2); n.b('tkanina', 2.6, y0 + 0.35, -0.1, 3.1, y0 + 0.5, 0.4, 0x2a2c30).b('tkanina', 2.6, y0 + 0.5, 0.35, 3.1, y0 + 1.15, 0.45, 0x2a2c30).b('metal', 2.35, y0 + 0.55, -0.5, 2.5, y0 + 0.85, 0.2, C).b('metal', 3.2, y0 + 0.55, -0.5, 3.35, y0 + 0.85, 0.2, C);
    // balkon z drabiną na dźwigar
    n.b(st, x0, y0 - 0.12, z1, x1, y0 - 0.02, z1 + 0.85, C); for (const [a, b] of [[[x1, z1], [x1, z1 + 0.8]], [[x1, z1 + 0.8], [x0, z1 + 0.8]]]) for (const h of [0.5, 1]) n.p('metal', [a[0], y0 + h, a[1]], [b[0], y0 + h, b[1]], 0.02, Z); for (const [x, z] of [[x1, z1 + 0.8], [x0, z1 + 0.8], [2.85, z1 + 0.8]]) n.p('metal', [x, y0, z], [x, y0 + 1, z], 0.02, Z); for (const z of [z1 + 0.25, z1 + 0.65]) n.p('metal', [x0 - 0.02, y0, z], [x0 - 0.02, 0.4, z], 0.022, Z); for (let i = 0; i < 11; i++) n.p('metal', [x0 - 0.02, y0 + 0.25 + i * 0.3, z1 + 0.25], [x0 - 0.02, y0 + 0.25 + i * 0.3, z1 + 0.65], 0.014, Z); n.b('swiatlo', 2.6, y1 - 0.06, -0.3, 3.1, y1 - 0.02, 0.2, 0xfff0c8).b('drzwi', 2.5, y0, z1, 3.2, y1 - 0.25, z1 + 0.02, 0x9aa4a8);
  };
  REK.kabina.mat = ['stal'];
})(window);
