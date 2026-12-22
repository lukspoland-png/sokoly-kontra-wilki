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
      const d = y0 <= 0.05 && y1 - y0 > 0.4 ? 0.72 : 0.94;
      const f = (P, n, U) => { const t = P.map((p, i) => s.w(p[0], p[1], p[2], n[0], n[1], n[2], cale ? [0, 1, 1, 0][i] : U[i][0], cale ? [0, 0, 1, 1][i] : U[i][1], k, n[1] ? 1 : p[1] === y0 ? d : 1)); s.q(t[0], t[1], t[2], t[3]); };
      f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[m(x0), m(y0)], [m(x1), m(y0)], [m(x1), m(y1)], [m(x0), m(y1)]]);
      f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[m(-x1), m(y0)], [m(-x0), m(y0)], [m(-x0), m(y1)], [m(-x1), m(y1)]]);
      f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[m(-z1), m(y0)], [m(-z0), m(y0)], [m(-z0), m(y1)], [m(-z1), m(y1)]]);
      f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[m(z0), m(y0)], [m(z1), m(y0)], [m(z1), m(y1)], [m(z0), m(y1)]]);
      f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[m(x0), m(-z1)], [m(x1), m(-z1)], [m(x1), m(-z0)], [m(x0), m(-z0)]]);
      if (y0 > 0.1) f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[m(x0), m(z0)], [m(x1), m(z0)], [m(x1), m(z1)], [m(x0), m(z1)]]);
    },
    podloga(s, o, sk) {
      const k = TH.set(o.kolor === undefined ? 0xffffff : o.kolor), l = GRA.losowy(3), n = 4; // podział z lekką zmianą jasności rozbija powtarzalność
      const nx = Math.ceil((o.x1 - o.x0) / n), nz = Math.ceil((o.z1 - o.z0) / n), b = s.p.length / 3;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = o.x0 + i * n, z = o.z0 + j * n; s.w(x, o.y, z, 0, 1, 0, x / sk, -z / sk, k, 0.8 + l() * 0.22); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; s.q(a, a + nx + 1, a + nx + 2, a + 1); }
    },
    walec(s, o, sk) { const g = new THREE.CylinderGeometry(o.r1, o.r0, o.h, o.seg || 10, 1, o.r1 < 0.06); s.dodaj(g, new THREE.Matrix4().makeTranslation(o.x, o.y + o.h / 2, o.z), o.kolor, [Math.max(1, Math.round((o.r0 * 6.28) / sk)), Math.max(0.5, o.h / sk)]); },
    kolo(s, o) { const g = new THREE.CylinderGeometry(o.r, o.r, o.g, 14), m = new THREE.Matrix4(); if (o.os === 'x') m.makeRotationZ(Math.PI / 2); else m.makeRotationX(Math.PI / 2); m.setPosition(o.x, o.y, o.z); s.dodaj(g, m, o.kolor); const g2 = new THREE.CylinderGeometry(o.r * 0.5, o.r * 0.5, o.g * 1.1, 10); s.dodaj(g2, m, 0xaaaaaa); },
    kloda(s, o) { const g = new THREE.CylinderGeometry(o.r, o.r * 1.08, o.L, 10), m = new THREE.Matrix4(); if (o.os === 'x') m.makeRotationZ(Math.PI / 2); else m.makeRotationX(Math.PI / 2); m.setPosition(o.x, o.y, o.z); s.dodaj(g, m, 0xb09878, [2, o.L / 1.6]); },
    kula(s, o) { const g = o.mat === 'liscie' ? gladka(1, 0.16, o.x + o.z) : new THREE.SphereGeometry(1, 12, 8); s.dodaj(g, new THREE.Matrix4().makeScale(o.rx, o.ry, o.rz).setPosition(o.x, o.y, o.z), o.kolor, [2, 2]); },
    skala(s, o) { const g = gladka(1, 0.2, o.x * 3 + o.z, true); s.dodaj(g, new THREE.Matrix4().makeScale(o.rx, o.ry, o.rz).setPosition(o.x, o.y, o.z), 0xe0ded6, [2, 1]); },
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
    trawka(s, o) { const k = TH.set(o.kolor), w = 0.22; for (let i = 0; i < 2; i++) { const a = o.a + i * 1.6, c = Math.cos(a) * w, d = Math.sin(a) * w; for (const e of [-0.7, 0, 0.7]) { const x = o.x + c * e, z = o.z + d * e; s.i.push(s.w(x - c * 0.3, o.y - 0.05, z - d * 0.3, 0, 1, 0, 0, 0, k, 0.55), s.w(x + c * 0.3, o.y - 0.05, z + d * 0.3, 0, 1, 0, 0.1, 0, k, 0.55), s.w(x + c * e * 0.8, o.y + o.h * (1 - Math.abs(e) * 0.35), z + d * e * 0.8, 0, 1, 0, 0.05, 0.2, k, 1.15)); } } },
    teren(s, o, sk, mapa) {
      const T = mapa.teren, n = 1, nx = (o.x1 - o.x0) / n, nz = (o.z1 - o.z0) / n, b = s.p.length / 3, l = GRA.losowy(8), tr = new THREE.Color(0xffffff), zi = new THREE.Color(0xc09a68), pi = new THREE.Color(0xd8c898), k = new THREE.Color();
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = o.x0 + i * n, z = o.z0 + j * n, y = T(x, z), e = 0.5, ax = T(x - e, z) - T(x + e, z), az = T(x, z - e) - T(x, z + e), L = Math.hypot(ax, 2 * e, az), st = 1 - (2 * e) / L; k.copy(tr).lerp(zi, GRA.clamp(st * 7 + (l() - 0.5) * 0.35, 0, 0.85)); if (y < -0.35) k.lerp(pi, GRA.clamp((-0.35 - y) * 2, 0, 0.9)); const sc = Math.abs(z - 2.5 * Math.sin(x * 0.12)); if (sc < 2) k.lerp(zi, (1 - sc / 2) * 0.8); s.w(x, y, z, ax / L, (2 * e) / L, az / L, x / sk, -z / sk, k, 0.88 + l() * 0.2); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; s.q(a, a + nx + 1, a + nx + 2, a + 1); }
    },
  };
  // nieregularna bryła (liście, skały)
  function gladka(r, sila, z, plaska) {
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; // bez indeksu: ściany płaskie
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), q = p.getZ(i), f = 1 + sila * (Math.sin(x * 5.1 + z) + Math.sin(y * 4.3 + z * 1.7) + Math.sin(q * 5.7 + z * 0.6)) * 0.6; p.setXYZ(i, x * f, y * f, q * f); }
    if (plaska) g.computeVertexNormals(); return g;
  }

  const PAM = {};
  GRA.zbudujScene = (mapa, jakosc) => {
    const sc = new THREE.Scene(), gr = {};
    for (const k of mapa.ksztalty) { const mat = k.typ === 'teren' || k.typ === 'trawka' ? (k.typ === 'teren' ? 'trawa' : 'trawka') : k.typ === 'luk' ? 'beton' : k.mat; (gr[mat] = gr[mat] || new Siatka()) && S[k.typ](gr[mat], k, GRA.SKALA_TEX[mat] || 3, mapa); }
    for (const mat in gr) {
      const o = { map: GRA.tekstura(mat === 'trawka' ? 'swiatlo' : mat), vertexColors: true };
      let m = PAM[mat]; // materiały zostają w pamięci: shadery kompilują się tylko raz
      if (m) { /* gotowy */ } else if (mat === 'swiatlo') m = new THREE.MeshBasicMaterial(o);
      else if (mat === 'woda') m = new THREE.MeshPhongMaterial(Object.assign(o, { transparent: true, opacity: 0.8, shininess: 90, specular: 0x99aabb }));
      else m = new THREE.MeshLambertMaterial(Object.assign(o, mat === 'trawka' ? { side: THREE.DoubleSide } : {}));
      PAM[mat] = m; const s = new THREE.Mesh(gr[mat].geo(), m); s.name = mat; s.castShadow = mat !== 'woda' && mat !== 'trawka' && mat !== 'bruk' && mat !== 'asfalt'; s.receiveShadow = mat !== 'swiatlo'; s.matrixAutoUpdate = false; sc.add(s);
      if (mat === 'woda') sc.userData.woda = s;
    }
    const n = mapa.niebo, sl = mapa.slonce, sw = mapa.swiatlo;
    sc.fog = new THREE.Fog(n.mgla, n.mglaOd, n.mglaDo);
    const kop = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ map: GRA.teksturaNieba(n), side: THREE.BackSide, fog: false, depthWrite: false })); kop.renderOrder = -1; sc.add(kop); sc.userData.niebo = kop;
    sc.add(new THREE.HemisphereLight(sw.gora, sw.dol, sw.moc));
    const d = new THREE.DirectionalLight(sl.kolor, sl.moc); d.position.set(sl.x, sl.y, sl.z); sc.add(d); sc.add(d.target);
    if (jakosc !== 'niska') { d.castShadow = true; const r = jakosc === 'wysoka' ? 4096 : 2048; d.shadow.mapSize.set(r, r); const c = d.shadow.camera; c.left = -46; c.right = 46; c.top = 42; c.bottom = -42; c.near = 1; c.far = 140; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.05; }
    sc.userData.slonce = d;
    return sc;
  };
  GRA.usunScene = (sc) => { if (!sc) return; sc.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite) { if (o.geometry && !o.isSprite && !o.geometry.userData.stale) o.geometry.dispose(); } }); const n = sc.userData.niebo; if (n) { n.material.map.dispose(); n.material.map = null; } if (sc.userData.slonce) sc.userData.slonce.dispose(); };
})(window);
