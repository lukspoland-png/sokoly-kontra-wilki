// SKRZYNKI Z ZAOPATRZENIEM: wygląd (stalowa skrzynka z barwnym pasem i ikoną, uchylane wieko) i otwieranie.
// Gdzie stoją: m.zaop(...) w plikach map; co dają: symulacja.js.
(function (G) {
  'use strict';
  const GRA = G.GRA, PI = Math.PI, W = 1.06, H = 0.58, D = 0.6, HK = 0.40; // HK: wysokość samej skrzynki, reszta to wieko
  GRA.KOLORY_ZAPASOW = { bron: 0xf0b429, amunicja: 0x57b04a, granaty: 0xd8432f, kamizelka: 0x3f8fe0 };
  const M = (x, y, z, rx, ry, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z);
  // prostopadłościan pomalowany: cała skrzynka korzysta z jednego obrazu (atlas), więc to jedno wywołanie rysowania
  function malowane(s) {
    const u = GRA.grafika('puste'), S = GRA.KSZT.S, B = (x0, y0, z0, x1, y1, z1, k) => { const b = s.p.length / 3; S.box(s, { x0, y0, z0, x1, y1, z1, kolor: k, spod: true }, 0.9); for (let i = b; i < s.p.length / 3; i++) { const f = (v) => v - Math.floor(v); s.u[i * 2] = u[0] + f(s.u[i * 2] * 0.61 + 0.13) * (u[2] - u[0]); s.u[i * 2 + 1] = u[1] + f(s.u[i * 2 + 1] * 0.61 + 0.2) * (u[3] - u[1]); } };
    const N = (n, w, h, mx) => { const q = new THREE.PlaneGeometry(w, h), g = GRA.grafika(n), a = q.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, g[0] + a.getX(i) * (g[2] - g[0]), g[1] + a.getY(i) * (g[3] - g[1])); s.dodaj(q, mx, 0xffffff); };
    return { B, N };
  }
  GRA.malowane = malowane; // korzysta z tego też bomba (js/widok-bomby.js)
  const OL = 0x4d5642, OLC = 0x3a4132, CZ = 0x17191a, ST = 0x9aa09c;
  function korpus(typ) {
    const s = new GRA.Siatka(), { B, N } = malowane(s), K = GRA.KOLORY_ZAPASOW[typ], w = W / 2, d = D / 2, g = 0.03;
    for (const x of [-0.36, 0.36]) B(x - 0.07, 0, -d + 0.03, x + 0.07, 0.05, d - 0.03, CZ);
    B(-w, 0.05, -d, w, 0.08, d, OLC); B(-w, 0.08, -d, w, HK, -d + g, OL); B(-w, 0.08, d - g, w, HK, d, OL); B(-w, 0.08, -d + g, -w + g, HK, d - g, OL); B(w - g, 0.08, -d + g, w, HK, d - g, OL);
    B(-w + g, 0.08, -d + g, w - g, 0.17, d - g, 0x24272a); for (let i = 0; i < 4; i++) B(-w + 0.1 + i * 0.23, 0.17, -d + 0.09, -w + 0.24 + i * 0.23, 0.175, d - 0.09, 0x101214); // pianka z wycięciami
    for (const z of [-1, 1]) { for (const x of [-w + 0.045, w - 0.045]) B(x - 0.045, 0.05, z * d - 0.012, x + 0.045, HK, z * d + 0.012, OLC); B(-w - 0.006, HK - 0.035, z * d - 0.014, w + 0.006, HK, z * d + 0.014, OLC); B(-w + 0.09, 0.11, z * d - 0.010, w - 0.09, HK - 0.06, z * d + 0.010, K); N('z_' + typ, 0.42, 0.21, M(0, 0.225, z * (d + 0.0115), 0, z > 0 ? 0 : PI)); }
    for (const x of [-1, 1]) { B(x * w - 0.012, 0.11, -d + 0.09, x * w + 0.012, HK - 0.06, d - 0.09, K); B(x * w - 0.012 * 1, HK - 0.035, -d, x * w + 0.012, HK, d, OLC); B(Math.min(x * w, x * (w + 0.045)), 0.24, -0.10, Math.max(x * w, x * (w + 0.045)), 0.265, 0.10, CZ); }
    for (const x of [-0.3, 0.3]) B(x - 0.03, HK - 0.10, d + 0.008, x + 0.03, HK - 0.005, d + 0.028, ST);
    return s.geo();
  }
  function wieko(typ) { // zawias z tyłu (z = -D/2), na wysokości HK
    const s = new GRA.Siatka(), { B, N } = malowane(s), K = GRA.KOLORY_ZAPASOW[typ], w = W / 2 + 0.008, h = H - HK, g = 0.028, Z = D;
    B(-w, h - g, -0.008, w, h, Z + 0.008, OL); B(-w, 0, -0.008, w, h - g, g, OL); B(-w, 0, Z - g, w, h - g, Z + 0.008, OL); B(-w, 0, g, -w + g, h - g, Z - g, OL); B(w - g, 0, g, w, h - g, Z - g, OL);
    B(-w + 0.1, h - 0.005, 0.07, w - 0.1, h + 0.008, Z - 0.07, K); for (const x of [-w + 0.05, w - 0.05]) B(x - 0.04, h - 0.01, -0.012, x + 0.04, h + 0.014, Z + 0.012, OLC); N('z_' + typ, 0.62, 0.31, M(0, h + 0.0095, Z / 2, -PI / 2));
    for (const x of [-0.3, 0.3]) B(x - 0.03, 0.005, Z + 0.006, x + 0.03, 0.05, Z + 0.028, ST); return s.geo();
  }
  const PG = {};
  const geo = (typ) => { if (!PG[typ]) { PG[typ] = { k: korpus(typ), w: wieko(typ) }; PG[typ].k.userData.stale = PG[typ].w.userData.stale = true; } return PG[typ]; };
  // ten sam materiał, ale lekko świecący własną barwą: skrzynki widać też w ciemnych kątach
  const JM = {}; const jasny = (j) => { if (JM[j]) return JM[j]; const o = GRA.materialSceny('grafika', j), m = o.clone(), a = o.onBeforeCompile, k = o.customProgramCacheKey(); m.onBeforeCompile = (q, r) => { a.call(m, q, r); q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.30;'); }; m.customProgramCacheKey = () => k + 'zap'; return (JM[j] = m); }; GRA.materialSkrzynek = jasny;
  GRA.Zapasy = class {
    constructor(sc, lista, jakosc) {
      this.sc = sc; this.l = lista; const mat = jasny(jakosc), s = new GRA.Siatka(); this.w = [];
      for (const k of lista) {
        const g = geo(k.typ), ob = new THREE.Matrix4().makeRotationY(k.ry).setPosition(k.x, k.y, k.z); s.dodaj(g.k, ob);
        const q = new THREE.Group(), m = new THREE.Mesh(g.w, mat); q.position.set(k.x, k.y, k.z); q.rotation.y = k.ry; m.position.set(0, HK, -D / 2); m.castShadow = m.receiveShadow = true; q.add(m); sc.add(q); this.w.push({ g: q, m, kat: 0 });
      }
      this.k = new THREE.Mesh(s.geo(), mat); this.k.castShadow = this.k.receiveShadow = true; this.k.name = 'skrzynki'; if (lista.length) sc.add(this.k);
    }
    aktualizuj(stan, dt) { stan.forEach((k, i) => { const w = this.w[i], c = k.otwarta ? 1.95 : 0; if (w && w.kat !== c) { w.kat = Math.abs(c - w.kat) < 0.01 || !k.otwarta ? c : w.kat + (c - w.kat) * (1 - Math.exp(-dt * 9)); w.m.rotation.x = -w.kat; } }); }
    usun() { this.sc.remove(this.k, ...this.w.map((w) => w.g)); this.k.geometry.dispose(); }
  };
})(window);
