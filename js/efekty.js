// EFEKTY: smugi pocisków, iskry, dym, kule ognia, płomienie, odłamki, leje, ślady po kulach.
// Wszystko z gotowych pul o stałej wielkości: nowe zastępuje najstarsze, więc gra nie zwalnia z czasem.
(function (G) {
  'use strict';
  const GRA = G.GRA, MAX = 520, SM = 28, SL = 90, PL = 14; // cząstki, smugi, ślady kul, plamy sadzy
  const los = Math.random, R = (s) => (los() - 0.5) * s, Z = (a, b) => a + los() * (b - a), v3 = (x, y, z) => new THREE.Vector3(x, y, z), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = v3(), W = v3(), OZ = v3(0, 0, 1), OY = v3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const DREWNO = ['deski', 'skrzynia', 'kora', 'bale', 'siano', 'drzwi', 'okiennica'];
  const BARWA = { cegla: [0.55, 0.34, 0.26], tynk: [0.78, 0.74, 0.66], kamien: [0.55, 0.53, 0.49], beton: [0.62, 0.61, 0.58], deski: [0.52, 0.39, 0.26], skrzynia: [0.6, 0.46, 0.3], blacha: [0.55, 0.58, 0.6], kontener: [0.5, 0.45, 0.42], szyba: [0.8, 0.9, 0.95], drzwi: [0.42, 0.28, 0.18], siano: [0.7, 0.58, 0.32], tkanina: [0.5, 0.45, 0.42] };
  GRA.barwaGruzu = (m) => BARWA[m] || [0.55, 0.53, 0.5];

  const odcien = (k, a, b) => { const j = Z(a, b); return [k[0] * j, k[1] * j, k[2] * j]; }; // ta sama barwa, inna jasność

  // plamy: osmalenie i ślad po pożarze
  let SADZA = null;
  function sadza() {
    if (SADZA) return SADZA; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), o = g.createImageData(N, N), l = GRA.losowy(44);
    const siatka = (m) => { const t = Array.from({ length: m * m }, l), w = (x) => x * x * (3 - 2 * x); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = w(x - X), b = w(y - Y), v = (p, q) => t[(((q % m) + m) % m) * m + (((p % m) + m) % m)]; return (v(X, Y) * (1 - a) + v(X + 1, Y) * a) * (1 - b) + (v(X, Y + 1) * (1 - a) + v(X + 1, Y + 1) * a) * b; }; }, A = siatka(16), B = siatka(32), C = siatka(64);
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const u = (x / N) * 2 - 1, v = (y / N) * 2 - 1, r = Math.hypot(u, v), k = Math.atan2(v, u) / 6.2832 + 0.5, s = (A(k * 16, r * 1.5) - 0.5) * 0.30 + (B(k * 32, r * 2.5) - 0.5) * 0.18 * Math.min(1, r * 3), n = (A(u * 4 + 9, v * 4) - 0.5) * 0.42 + (B(u * 11, v * 11 + 5) - 0.5) * 0.22 + (C(u * 26, v * 26) - 0.5) * 0.12, q = GRA.clamp(1.12 - r * 1.22 + s + n * 0.75, 0, 1), w = GRA.clamp((1 - r) * 5, 0, 1); o.data[i] = 13; o.data[i + 1] = 11; o.data[i + 2] = 9; o.data[i + 3] = 235 * q * q * (3 - 2 * q) * w * (0.86 + 0.28 * n); }
    g.putImageData(o, 0, 0); SADZA = new THREE.CanvasTexture(c); SADZA.colorSpace = THREE.SRGBColorSpace; return SADZA;
  }

  // ---------------------------------------------------------------- odłamki: bryłki gruzu, deski i szkło z prostą fizyką
  class Odlamki {
    constructor(sc, geo, mat, n) { this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.s = Array.from({ length: n }, () => ({ t: -1 })); this.n = 0; this.N = n; this.czysc(); sc.add(this.m); }
    czysc() { for (let i = 0; i < this.N; i++) { this.m.setMatrixAt(i, ZERO); this.s[i].t = -1; } this.m.instanceMatrix.needsUpdate = true; this.m.visible = false; this.ruch = 0; }
    daj(x, y, z, vx, vy, vz, sx, sy, sz, kol, dno) { const i = (this.n = (this.n + 1) % this.N), s = this.s[i]; Object.assign(s, { t: 1, x, y, z, vx, vy, vz, sx, sy, sz, dno: dno + Math.min(sx, sy, sz) * 0.5, wx: R(16), wy: R(16), wz: R(16), od: 0 }); s.q = (s.q || new THREE.Quaternion()).setFromEuler(new THREE.Euler(los() * 6, los() * 6, los() * 6)); this.m.instanceColor.setXYZ(i, kol[0], kol[1], kol[2]); this.m.instanceColor.needsUpdate = true; this.m.visible = true; this.ruch = 1; }
    krok(dt) {
      if (!this.ruch) return; let r = 0; for (let i = 0; i < this.N; i++) { const s = this.s[i]; if (s.t <= 0) continue; r++; s.vy -= 13 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; Q.setFromEuler(E3.set(s.wx * dt, s.wy * dt, s.wz * dt)); s.q.multiply(Q);
        if (s.y < s.dno && s.vy < 0) { s.y = s.dno; s.od++; if (s.od > 3 || Math.abs(s.vy) < 1) { s.t = 0; const e = E3.setFromQuaternion(s.q, 'YXZ'); /* najszersza ściana na ziemi */ const m = Math.min(s.sx, s.sy, s.sz); s.q.setFromEuler(e.set(m === s.sz ? Math.PI / 2 : R(0.2), e.y, m === s.sx ? Math.PI / 2 : R(0.2), 'YXZ')); } else { s.vy *= -0.32; s.vx *= 0.5; s.vz *= 0.5; s.wx *= 0.5; s.wy *= 0.5; s.wz *= 0.5; } }
        this.m.setMatrixAt(i, M4.compose(V.set(s.x, s.y, s.z), s.q, W.set(s.sx, s.sy, s.sz))); }
      this.ruch = r; this.m.instanceMatrix.needsUpdate = true;
    }
    usun(sc) { sc.remove(this.m); this.m.dispose(); }
  }
  const E3 = new THREE.Euler(); let GEO = null;
  function geoOdl() {
    if (GEO) return GEO; const l = GRA.losowy(21), g = new THREE.IcosahedronGeometry(0.62, 0), p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, 0.62 + l() * 0.6); const f = m.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals();
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.5, -0.3, 0, 0.05, 0.6, 0, 0.5, -0.3, 0, 0.42, 0.28, 0, 0.05, 0.6, 0], 3)); s.computeVertexNormals(); const d = new THREE.BoxGeometry(1, 1, 1); for (const q of [g, s, d]) q.userData.stale = true;
    return (GEO = { gruz: g, szklo: s, deska: d, mG: GRA.oprawa(new THREE.MeshLambertMaterial({ flatShading: true }), {}), mD: GRA.oprawa(new THREE.MeshLambertMaterial({}), {}), mS: new THREE.MeshBasicMaterial({ color: 0xd8ecf4, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }) });
  }

  let MSAD = null;
  // krótki błysk musi trafić na ekran także wtedy, gdy klatka trwa dłużej niż on: pierwsza klatka zabiera najwyżej 1/3 życia
  const pierwsza = (q, dt, z) => { const n = q.nowy; q.nowy = false; return n ? Math.min(dt, (z || q.z) / 3) : dt; };
  GRA.Efekty = class {
    constructor(sc, swiat) {
      this.sc = sc; this.swiat = swiat; this.n = 0; const g = (this.geo = new THREE.BufferGeometry()), O = geoOdl();
      this.p = new Float32Array(MAX * 3); this.k = new Float32Array(MAX * 4); this.r = new Float32Array(MAX); this.d = Array.from({ length: MAX }, () => ({ t: 0 }));
      g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('kolor', new THREE.BufferAttribute(this.k, 4)); g.setAttribute('rozmiar', new THREE.BufferAttribute(this.r, 1));
      this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: GRA.teksturaKropki() }, h: { value: 700 } },
        vertexShader: 'attribute vec4 kolor; attribute float rozmiar; varying vec4 vk; uniform float h; void main(){ vk=kolor; vec4 m=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*m; gl_PointSize=min(rozmiar*h/max(0.1,-m.z),300.0); }',
        fragmentShader: 'uniform sampler2D t; varying vec4 vk; void main(){ float a=texture2D(t,gl_PointCoord).a*vk.a; if(a<0.01) discard; gl_FragColor=vec4(vk.rgb,a); }' });
      this.pt = new THREE.Points(g, this.mat); this.pt.frustumCulled = false; this.pt.renderOrder = 5; sc.add(this.pt); this.zyje = 0;
      const sg = new THREE.BoxGeometry(0.022, 0.022, 1); this.smugi = Array.from({ length: SM }, () => { const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.userData = { t: 0 }; sc.add(m); return m; }); this.nS = 0;
      this.slady = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: GRA.teksturaKropki(), color: 0x0c0a08, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), SL); this.slady.frustumCulled = false; this.nL = 0; this.sl = []; sc.add(this.slady);
      // sadza
      if (!MSAD) { MSAD = new THREE.MeshBasicMaterial({ map: sadza(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); }
      this.plamy = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), MSAD, PL); this.plamy.frustumCulled = false; this.plamy.renderOrder = 1; this.nP = 0; sc.add(this.plamy);
      this.leje = new GRA.Leje(sc, swiat, this); this.pozar = new GRA.Pozar(sc, swiat);
      this.kl = new GRA.Kleby(sc); this.gruz = new Odlamki(sc, O.gruz, O.mG, 170); this.deski = new Odlamki(sc, O.deska, O.mD, 110); this.resztki = new Odlamki(sc, O.deska, O.mD, 520); this.kamienie = new Odlamki(sc, O.gruz, O.mG, 260); for (const o of [this.gruz, this.deski, this.resztki, this.kamienie]) o.m.receiveShadow = true; this.szklo = new Odlamki(sc, O.szklo, O.mS, 110); this.szklo.m.renderOrder = 4;
      this.fala = new THREE.Mesh(new THREE.RingGeometry(0.80, 1, 40, 1), new THREE.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); this.fala.rotation.x = -Math.PI / 2; this.fala.visible = false; this.fT = 0; this.fala.renderOrder = 5; sc.add(this.fala);
      this.granaty = new Map(); this.dym = new Map(); this.bly = []; this.kol = []; this.czysc();
    }
    // pierwsza klatka ze wszystkim naraz: karta przygotowuje shadery podczas wczytywania, a nie przy pierwszym wybuchu
    // próbne wybuchy przed meczem (sam procesor), a potem jedno rysowanie wszystkich efektów
    async probne(grupy, oddech) { if (grupy && this.swiat) { for (let i = 0; i < 12; i++) { const g = grupy[(i * 7) % Math.max(1, grupy.length)], p = { x: 0, y: 0, z: 0 }; this.wybuch(p); this.lej(p, { x: 0, y: 1, z: 0 }, 'bruk', 0.9); if (g) this.zburz(g, p); for (let k = 0; k < 12; k++) this.aktualizuj(0.1, [], 700, [], null); await oddech(); } this.czysc(); this.fala.visible = false; } }
    rozgrzej(rysuj) { const w = [this.pt, this.slady, this.plamy, this.fala, this.kl.m, ...this.pozar.pl.flatMap((p) => [p.m, p.f]), ...this.leje.m, ...this.smugi, ...[this.gruz, this.deski, this.szklo, this.resztki, this.kamienie].map((o) => o.m)], b = w.map((m) => m.visible); for (const m of w) m.visible = true; for (const m of this.leje.m) m.frustumCulled = false; rysuj(); w.forEach((m, i) => (m.visible = b[i])); for (const m of this.leje.m) m.frustumCulled = true; for (const m of this.smugi) m.visible = false; }
    koniec() { this.sc.remove(this.pt, this.slady, this.plamy, this.fala, ...this.smugi, ...this.granaty.values()); this.geo.dispose(); this.mat.dispose(); this.slady.dispose(); this.slady.geometry.dispose(); this.plamy.dispose(); this.plamy.geometry.dispose(); this.fala.geometry.dispose(); this.leje.usun(this.sc); this.pozar.usun(this.sc); this.smugi[0].geometry.dispose(); this.kl.usun(this.sc); for (const o of [this.gruz, this.deski, this.szklo, this.resztki, this.kamienie]) o.usun(this.sc); GRA.swiatloU.ogP.value.forEach((v) => (v.w = 0)); }
    czysc() {
      for (const [m, i, w] of this.sciete || []) { m.instanceMatrix.array.set(w, i * 16); m.instanceMatrix.needsUpdate = true; } this.sciete = [];
      for (let i = 0; i < SL; i++) this.slady.setMatrixAt(i, ZERO); this.slady.instanceMatrix.needsUpdate = true; this.slady.visible = false; for (let i = 0; i < PL; i++) this.plamy.setMatrixAt(i, ZERO); this.plamy.instanceMatrix.needsUpdate = true; this.plamy.visible = false; this.sl.length = 0; this.pl = []; this.leje.czysc(); this.pozar.czysc();
      this.gruz.czysc(); this.deski.czysc(); this.szklo.czysc(); this.resztki.czysc(); this.kamienie.czysc(); this.bly.length = 0; this.kol.length = 0; this.kl.czysc();
    }
    cz(x, y, z, vx, vy, vz, r, r2, zycie, kol, alfa, graw, opor) { const i = this.n = (this.n + 1) % MAX, d = this.d[i]; d.t = d.z = zycie; d.nowy = true; d.vx = vx; d.vy = vy; d.vz = vz; d.r = r; d.r2 = r2; d.a = alfa; d.g = graw; d.o = opor || 0; this.p.set([x, y, z], i * 3); this.k.set([kol[0], kol[1], kol[2], alfa], i * 4); this.r[i] = r; }
    // błysk światła na ścianach i ludziach: siła gaśnie w czasie t
    swiec(x, y, z, r, moc, kol, t) { this.bly.push({ x, y, z, r, moc, kol, t, z0: t, nowy: true }); if (this.bly.length > 6) this.bly.shift(); }
    strzal(od, k, n, mat, krew) {
      const cel = !krew && n ? GRA.celnePunkt(od, k) : undefined; if (cel) { k = cel.k; n = cel.n; } // obłe pojazdy: ślad ląduje na prawdziwej blasze
      const m = this.smugi[(this.nS = (this.nS + 1) % SM)], v = V.set(k.x - od.x, k.y - od.y, k.z - od.z), L = v.length();
      if (L > 2) { m.visible = true; m.userData.t = 0.07; m.position.set((od.x + k.x) / 2, (od.y + k.y) / 2, (od.z + k.z) / 2); m.lookAt(k.x, k.y, k.z); m.scale.z = L; }
      if (krew) { for (let i = 0; i < 7; i++) this.cz(k.x, k.y, k.z, R(2), R(2) + 0.6, R(2), 0.07, 0.16, 0.35, [0.5, 0.07, 0.05], 0.8, 5); return; }
      if (!n || cel === null) return;
      const zie = mat === null || mat === 'trawa', dr = DREWNO.includes(mat), me = mat === 'metal' || mat === 'lakier' || mat === 'karoseria' || mat === 'stal' || mat === 'blacha' || mat === 'kontener', c = dr ? [0.62, 0.46, 0.28] : zie ? [0.5, 0.45, 0.36] : [0.75, 0.72, 0.66];
      for (let i = 0; i < 6; i++) this.cz(k.x + n.x * 0.03, k.y + n.y * 0.03, k.z + n.z * 0.03, n.x * 2 + R(2.4), n.y * 2 + R(2.4) + 0.6, n.z * 2 + R(2.4), 0.05, 0.03, 0.4, me ? [1, 0.85, 0.4] : c, 1, 9);
      this.cz(k.x + n.x * 0.08, k.y + n.y * 0.08, k.z + n.z * 0.08, n.x * 0.5, 0.3, n.z * 0.5, 0.12, 0.5, 0.6, c, 0.4, 0, 2);
      Q.setFromUnitVectors(OZ, V.set(n.x, n.y, n.z)); this.nL = (this.nL + 1) % SL; this.sl[this.nL] = { x: k.x - n.x * 0.03, y: k.y - n.y * 0.03, z: k.z - n.z * 0.03 }; this.slady.setMatrixAt(this.nL, M4.compose(V.set(k.x + n.x * 0.012, k.y + n.y * 0.012, k.z + n.z * 0.012), Q, W.set(1, 1, 1))); this.slady.instanceMatrix.needsUpdate = true; this.slady.visible = true;
    }
    dno(x, y, z) { const h = this.swiat && this.swiat.promien({ x, y: y + 0.05, z }, { x: 0, y: -1, z: 0 }, 14, 'kule'); return h ? y + 0.05 - h.t : y - 1; }
    // co jest dookoła wybuchu: odległości w ośmiu kierunkach i dwie najbliższe ściany (przy nich ogień i dym miękną)
    dookola(x, y, z) {
      const w = this.swiat, od = [], sc = []; for (let i = 0; i < 8; i++) { const a = i * 0.7854, d = { x: Math.cos(a), y: 0, z: Math.sin(a) }, h = w && w.promien({ x, y, z }, d, 5, 'kule'); od.push(h ? h.t : 5); if (h && Math.abs(h.ny) < 0.3) { const kat = Math.atan2(h.nz, h.nx), dd = (x + d.x * h.t) * h.nx + (z + d.z * h.t) * h.nz; if (!sc.some((q) => Math.abs(q[0] - kat) < 0.2 && Math.abs(q[1] - dd) < 0.3)) sc.push([kat, dd, h.t]); } }
      sc.sort((a, b) => a[2] - b[2]); const p = [0, -1e4, 0, -1e4]; sc.slice(0, 2).forEach((q, i) => { p[i * 2] = q[0]; p[i * 2 + 1] = q[1]; }); return { od, sc: p, ile: (a) => od[(Math.round(a / 0.7854) + 8) % 8] };
    }
    wybuch(p) {
      const y = p.y + 0.35, W_ = p.wiel || 1, K = W_ === 1 ? this.kl : { daj: (t, X, Y, Z_, vx, vy, vz, a, b, T, ...r) => this.kl.daj(t, X, Y, Z_, vx * W_, vy * W_, vz * W_, a * W_, b * W_, T * (0.6 + W_ * 0.4), ...r) } /* wiel: ile razy większy wybuch niż granat (bomba) */, w = this.swiat, D = this.dookola(p.x, p.y + 0.6, p.z), h = w && w.promien({ x: p.x, y: p.y + 0.3, z: p.z }, { x: 0, y: -1, z: 0 }, 1.2, 'kule'), dno = h ? p.y + 0.3 - h.t : p.y - 9, o = { dno, sc: D.sc }, unos = (u) => ({ dno, sc: D.sc, unos: u }), zi = h ? GRA.rodzajLeja(h.b ? h.b.mat : 'trawa', true) : null;
      const pyl = { trawa: [0.23, 0.165, 0.105], bruk: [0.46, 0.42, 0.36], asfalt: [0.30, 0.285, 0.265], beton: [0.56, 0.54, 0.50], deski: [0.42, 0.34, 0.26] }[zi] || [0.45, 0.43, 0.4], bieg = (a, s, op) => Math.min(s, Math.max(0.3, D.ile(a) - 0.7) * op); // kłąb zatrzymuje się przed ścianą
      K.daj(3, p.x, y + 0.35, p.z, 0, 0, 0, 6.5, 8.5, 0.16, [1, 0.74, 0.36], 1, 0, 0, 0, o); K.daj(3, p.x, y + 0.2, p.z, 0, 0, 0, 3.2, 4.4, 0.30, [1, 0.56, 0.18], 0.9, 0, 0, 0, o);
      // kula ognia: kłęby najpierw się żarzą, potem te same kłęby stygną w ciemny dym
      for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283 + R(0.7), e = los(), s = bieg(a, Z(5, 10.5) * (1 - e * 0.5), 5), j = Z(0.10, 0.19); K.daj(0, p.x + Math.cos(a) * 0.25, y + e * 0.7, p.z + Math.sin(a) * 0.25, Math.cos(a) * s, 0.8 + e * 5.5, Math.sin(a) * s, Z(0.9, 1.4), Z(2.5, 3.6), Z(1.9, 3.3), [j, j * 0.95, j * 0.9], 0.96, 5, 0, Z(0.42, 0.85), unos(1.1)); }
      for (let i = 0; i < 6; i++) { const j = Z(0.10, 0.16); K.daj(0, p.x + R(0.7), y + 0.3 + i * 0.25, p.z + R(0.7), R(1.4), 2.6 + i * 0.75, R(1.4), 1.2, Z(2.7, 3.5), Z(2.6, 4), [j, j * 0.95, j * 0.9], 0.96, 2.4, i * 0.015, 0.65 + i * 0.09, unos(1.3)); }
      // dym, który zostaje i powoli się rozwiewa
      for (let i = 0; i < 9; i++) { const a = los() * 6.283, s = bieg(a, Z(0.5, 2.2), 1.3), j = Z(0.17, 0.27); K.daj(1, p.x + Math.cos(a) * 0.5, y + Z(0.1, 1.7), p.z + Math.sin(a) * 0.5, Math.cos(a) * s, Z(0.6, 1.6), Math.sin(a) * s, Z(1.1, 1.6), Z(3.1, 4.6), Z(3.2, 5.2), [j, j * 0.97, j * 0.93], Z(0.55, 0.78), 1.3, Z(0.08, 0.35), 0, unos(0.35)); }
      // ziemia i pył z podłoża: pióropusz w górę i fala po ziemi
      if (h) { for (let i = 0; i < 5; i++) { const a = los() * 6.283, s = Z(0.6, 2.4); K.daj(1, p.x + Math.cos(a) * 0.3, p.y + 0.3, p.z + Math.sin(a) * 0.3, Math.cos(a) * s, Z(6, 11), Math.sin(a) * s, 0.5, Z(1.3, 2.1), Z(0.9, 1.5), pyl.map((v) => v * 0.75), 0.85, 3.4, 0.03, 0, unos(-6)); }
        for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283 + R(0.3), s = bieg(a, 9.5, 4); K.daj(1, p.x + Math.cos(a) * 0.6, p.y + 0.3, p.z + Math.sin(a) * 0.6, Math.cos(a) * s, 0.5, Math.sin(a) * s, 0.6, 2.2, Z(1.0, 1.9), pyl, 0.5, 4, 0, 0, o); } }
      for (let i = 0; i < 46; i++) { const a = los() * 6.283, s = Z(4, 17), e = Z(0.1, 1); this.cz(p.x, p.y + 0.25, p.z, Math.cos(a) * s * (1.1 - e), e * 11, Math.sin(a) * s * (1.1 - e), 0.07, 0.025, Z(0.5, 1.3), i % 3 ? [1, 0.62, 0.2] : [1, 0.9, 0.6], 1, 13, 0.5); }
      this.swiec(p.x, p.y + 1, p.z, 17, 9, [1, 0.62, 0.28], 0.5); this.fala.position.set(p.x, p.y + 0.12, p.z); this.fT = 0.32; this.fala.visible = true;
      if (h) this.kol.push(() => { for (let i = 0; i < 16; i++) { const a = los() * 6.283, s = Z(2, 8); this.bryla(p.x + Math.cos(a) * 0.4, p.y + 0.15, p.z + Math.sin(a) * 0.4, Math.cos(a) * s, Z(3, 8), Math.sin(a) * s, Z(0.05, 0.15), odcien(pyl, 0.5, 0.95)); } });
    }
    bryla(x, y, z, vx, vy, vz, r, kol) { const T = 0.55; this.gruz.daj(x, y, z, vx, vy, vz, r * Z(0.8, 1.5), r * Z(0.6, 1.1), r * Z(0.8, 1.4), kol, this.dno(x + vx * T * 0.6, y, z + vz * T * 0.6)); }
    // lej w ziemi (n w górę) albo wyrwa w ścianie
    // kępki trawy znikają tam, gdzie wybuch wyrwał ziemię; w nowej rundzie odrastają
    skos(p, r) {
      for (const m of this.sc.children) { if (m.name !== 'kepki') continue; const b = m.boundingSphere; if (b && Math.hypot(b.center.x - p.x, b.center.z - p.z) > b.radius + r) continue; const A = m.instanceMatrix.array; let zm = false; for (let i = 0; i < m.count; i++) { const k = i * 16, x = A[k + 12] - p.x, z = A[k + 14] - p.z; if (x * x + z * z > r * r || Math.abs(A[k + 13] - p.y) > 1 || !A[k + 5]) continue; this.sciete.push([m, i, A.slice(k, k + 12)]); A.fill(0, k, k + 12); zm = true; } if (zm) m.instanceMatrix.needsUpdate = true; }
    }
    lej(p, n, mat, r) {
      if (n.y > 0.6) this.kol.push(() => this.skos(p, r * 1.05));
      const pion = n.y > 0.6; this.kol.push(...this.leje.nowy(p, n, mat, r)); if (pion) return; this.plama(p, n, r * 4.6); const c = GRA.barwaGruzu(mat);
      this.kol.push(() => { for (let i = 0; i < 10; i++) this.bryla(p.x + n.x * 0.2, p.y + R(r), p.z + n.z * 0.2, n.x * Z(1, 4) + R(2), Z(0, 3), n.z * Z(1, 4) + R(2), Z(0.06, 0.16), odcien(c, 0.7, 1.1)); });
    }
    // nieruchoma bryła przy leju (0 kostka, 1 kamień); uchwyt pozwala ją zdjąć razem z lejem
    osadz(k, x, y, z, q, sx, sy, sz, kol) { const o = k ? this.kamienie : this.resztki, i = (o.n = (o.n + 1) % o.N), g = o.gen || (o.gen = new Uint32Array(o.N)); g[i]++; o.m.setMatrixAt(i, M4.compose(V.set(x, y, z), q, W.set(sx, sy, sz))); o.m.instanceColor.setXYZ(i, kol[0], kol[1], kol[2]); o.m.instanceColor.needsUpdate = o.m.instanceMatrix.needsUpdate = true; o.m.visible = true; return [o, i, g[i]]; }
    zwolnij([o, i, g]) { if (o.gen[i] !== g) return; o.m.setMatrixAt(i, ZERO); o.m.instanceMatrix.needsUpdate = true; }
    plama(p, n, s) { this.nP = (this.nP + 1) % PL; this.pl[this.nP] = { x: p.x - n.x * 0.05, y: p.y - n.y * 0.05, z: p.z - n.z * 0.05 }; Q.setFromUnitVectors(OZ, V.set(n.x, n.y, n.z)); this.plamy.setMatrixAt(this.nP, M4.compose(V.set(p.x + n.x * 0.014, p.y + n.y * 0.014, p.z + n.z * 0.014), Q, W.set(s, s, 1))); this.plamy.instanceMatrix.needsUpdate = true; this.plamy.visible = true; }
    // usuwa ślady ze zburzonej ściany
    zdejmij(b) { const w = (q) => q && q.x > b.x0 - 0.06 && q.x < b.x1 + 0.06 && q.y > b.y0 - 0.06 && q.y < b.y1 + 0.06 && q.z > b.z0 - 0.06 && q.z < b.z1 + 0.06; this.sl.forEach((q, i) => { if (w(q)) { this.slady.setMatrixAt(i, ZERO); this.slady.instanceMatrix.needsUpdate = true; this.sl[i] = null; } }); this.pl.forEach((q, i) => { if (w(q)) { this.plamy.setMatrixAt(i, ZERO); this.plamy.instanceMatrix.needsUpdate = true; this.pl[i] = null; } }); this.leje.zdejmij(w); this.pozar.zdejmij(w); }
    // rozpadająca się ściana, skrzynia, płot: odłamki z całej objętości, odrzut od środka wybuchu, chmura pyłu
    rozpad(b, od) {
      const dr = DREWNO.includes(b.mat), bl = b.mat === 'blacha' || b.mat === 'tkanina', c = GRA.barwaGruzu(b.mat), k0 = b.kolor !== undefined && !dr ? new THREE.Color(b.kolor) : null, w = [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0], obj = w[0] * w[1] * w[2], ile = Math.round(GRA.clamp(6 + Math.sqrt(obj) * 16, 8, dr ? 26 : 34)), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      const kawalek = (i) => {
        const x = b.x0 + los() * w[0], y = b.y0 + los() * w[1], z = b.z0 + los() * w[2]; let dx = x - od.x, dz = z - od.z; const d = Math.hypot(dx, dz) || 1, s = Z(1, 6) / (1 + d * 0.25), vx = (dx / d) * s + R(1.6), vz = (dz / d) * s + R(1.6), vy = Z(0.2, 3.6), j = Z(0.6, 1.12), kol = (k0 && los() < 0.6 ? [k0.r * 0.8, k0.g * 0.8, k0.b * 0.8] : c).map((v) => v * j), dno = this.dno(GRA.clamp(x + vx * 0.4, cx - 4, cx + 4), b.y0 + 0.4, GRA.clamp(z + vz * 0.4, cz - 4, cz + 4));
        if (dr || bl) this.deski.daj(x, y, z, vx, vy, vz, bl ? Z(0.2, 0.5) : Z(0.05, 0.12), bl ? 0.015 : Z(0.02, 0.05), Z(0.25, 0.8), kol, dno); else { const r = i % 4 ? Z(0.08, 0.18) : Z(0.2, 0.4); this.gruz.daj(x, y, z, vx, vy, vz, r * 1.3, r * 0.8, r, kol, dno); }
      };
      for (let n = 0; n < ile; n += 7) { const a = n; this.kol.push(() => { for (let i = a; i < Math.min(ile, a + 7); i++) kawalek(i); }); }
      const py = dr ? [0.5, 0.42, 0.32] : [0.66, 0.62, 0.56]; for (let i = 0; i < (dr ? 4 : 8); i++) this.kl.daj(1, b.x0 + los() * w[0], b.y0 + los() * w[1], b.z0 + los() * w[2], R(2), Z(0.1, 0.9), R(2), 0.8, Z(2, 3.4), Z(1.3, 2.6), py, 0.5, 1.6, los() * 0.15);
    }
    // nieruchome resztki: nadgryzione cegły i pourywane deski na brzegach wyrwy
    reszta(x, y, z, sx, sy, sz, ry, rz, kol) { const o = this.resztki, i = (o.n = (o.n + 1) % o.N); if (o.gen) o.gen[i]++; o.m.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E3.set(R(0.06), ry, rz)), W.set(sx, sy, sz))); o.m.instanceColor.setXYZ(i, kol[0], kol[1], kol[2]); o.m.instanceColor.needsUpdate = o.m.instanceMatrix.needsUpdate = true; o.m.visible = true; }
    // proszek z gaśnicy: gęsta biała chmura, która wylatuje w stronę od ściany i powoli siada; środek i czas jak w js/wybuchowe.js
    proszek(p) {
      const c = GRA.WYBUCHOWE.gasnica.chmura, nx = p.nx || 0, nz = p.nz || 0, X = p.x + nx * 1.3, Y = p.y + 0.5, H = p.z + nz * 1.3, D = this.dookola(X, p.y + 0.6, H), o = { dno: this.dno(p.x + nx * 0.4, p.y + 0.3, p.z + nz * 0.4), sc: D.sc };
      this.swiec(p.x, p.y + 0.4, p.z, 7, 7, [1, 0.95, 0.9], 0.12); for (let i = 0; i < 18; i++) this.cz(p.x, p.y + 0.3, p.z, nx * 5 + R(7), Z(0, 5), nz * 5 + R(7), 0.06, 0.02, Z(0.3, 0.6), [1, 1, 1], 1, 10);
      for (let i = 0; i < 32; i++) { const a = i * 2.4 + R(0.5), q = Math.min(Math.sqrt((i + 0.5) / 32) * c.r * 0.72, Math.max(0.2, D.ile(a) - 0.5)), cx = X + Math.cos(a) * q, cz = H + Math.sin(a) * q, cy = Y + (i % 3 ? Z(-0.6, 1.1) * (1.15 - q / c.r) : -1), j = Z(0.60, 0.72), s = 4.2; this.kl.daj(1, p.x + nx * 0.2, p.y + 0.3, p.z + nz * 0.2, (cx - p.x - nx * 0.2) * s, (cy - p.y - 0.3) * s, (cz - p.z - nz * 0.2) * s, 1, i % 5 ? Z(3.6, 4.8) : 6.2, c.t * Z(1.05, 1.3), [j, j, j * 1.03], i % 5 ? 0.97 : 0.5, s, i * 0.004, 0, o); }
    }
    zburz(g, od) {
      if (g.typ === 'butla' || g.typ === 'gasnica') { const b = g.b[0], k = g.typ === 'butla' ? [0.85, 0.38, 0.06] : [0.75, 0.06, 0.05], x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; for (let i = 0; i < (g.typ === 'butla' ? 12 : 6); i++) { const vx = R(9), vz = R(9), j = Z(0.3, 1); this.deski.daj(x, b.y0 + los() * (b.y1 - b.y0), z, vx, Z(1, 6), vz, Z(0.08, 0.22), 0.012, Z(0.1, 0.35), k.map((v) => v * j), this.dno(x + vx * 0.1, b.y0 + 0.4, z + vz * 0.1)); } return; } // kawałki blachy
      const w = this.swiat, B = g.b.slice().sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.y1 - a.y0) * (a.z1 - a.z0)).slice(0, 3); for (const b of B) this.kol.push(() => this.rozpad(b, od)); // praca rozłożona na kolejne klatki (aktualizuj)
      const pelne = (x, y, z) => w.blisko(x, z, 0.1).some((b) => b.kr !== g.id && b.mat !== 'szyba' && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1);
      for (const b of B) this.kol.push(() => {
        const osX = b.x1 - b.x0 > b.z1 - b.z0, gr = osX ? b.z1 - b.z0 : b.x1 - b.x0, H = b.y1 - b.y0, mur = g.typ === 'mur'; if (H < 0.8 || gr > 0.95) return; const c = GRA.barwaGruzu(b.mat), kol = () => { const j = Z(0.62, 1.05); return c.map((v) => v * j); }, sr = osX ? (b.z0 + b.z1) / 2 : (b.x0 + b.x1) / 2, a0 = osX ? b.x0 : b.z0, a1 = osX ? b.x1 : b.z1, P = (a, y, q) => (osX ? [a, y, sr + q] : [sr + q, y, a]), ry = osX ? 0 : Math.PI / 2;
        if (mur) {
          for (const [a, s] of [[a0, 1], [a1, -1]]) for (let y = b.y0 + 0.06; y < b.y1; y += 0.125) { if (!pelne(...P(a - s * 0.06, y, 0))) continue; const l = Z(0.05, 0.3) * (los() < 0.75 ? 1 : 0.3); this.reszta(...P(a + s * (l / 2 - 0.04), y, R(gr * 0.12)), l + 0.08, 0.108, gr * Z(0.72, 0.98), ry, R(0.05), kol()); }
          if (pelne(...P((a0 + a1) / 2, b.y1 + 0.06, 0))) for (let a = a0 + 0.12; a < a1; a += 0.24) { const l = Z(0.03, 0.2); this.reszta(...P(a, b.y1 - l / 2 + 0.02, R(gr * 0.1)), 0.225, l + 0.04, gr * Z(0.7, 0.97), ry, R(0.06), kol()); }
          for (let i = 0; i < 12; i++) { const a = a0 + los() * (a1 - a0), r = Z(0.09, 0.24); this.reszta(...P(a, b.y0 + r * 0.25, R(gr + 0.9)), r * 1.3, r * 0.6, r, los() * 3, R(0.5), kol()); }
        } else if (gr < 0.5) for (let a = a0 + 0.08; a < a1; a += Z(0.14, 0.3)) { const h = Z(0.08, 0.5) * (los() < 0.7 ? 1 : 0.2); this.reszta(...P(a, b.y0 + h / 2 - 0.02, 0), 0.12, h, Math.min(gr * 0.8, 0.12), ry, R(0.22), kol()); }
      });
    }
    // pękająca szyba: trójkątne odłamki lecą zgodnie z kierunkiem pocisku
    szyba(s, k, d) {
      const w = [s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0], pole = Math.max(w[0], w[2]) * w[1], ile = Math.round(GRA.clamp(12 + pole * 12, 14, 34)), dl = this.dno((s.x0 + s.x1) / 2 + (d ? d.x * 0.4 : 0), s.y0 - 0.05, (s.z0 + s.z1) / 2 + (d ? d.z * 0.4 : 0));
      for (let i = 0; i < ile; i++) { const x = s.x0 + los() * w[0], y = s.y0 + los() * w[1], z = s.z0 + los() * w[2], b = k ? Math.max(0.15, 1.2 - Math.hypot(x - k.x, y - k.y, z - k.z)) : 1, r = Z(0.05, 0.2); this.szklo.daj(x, y, z, (d ? d.x * b * 4 : 0) + R(1.2), R(1.4) + 0.3, (d ? d.z * b * 4 : 0) + R(1.2), r, r * Z(0.8, 1.6), 0.004, [1, 1, 1].map(() => Z(0.75, 1.1)), dl); }
      for (let i = 0; i < 10; i++) this.cz(s.x0 + los() * w[0], s.y0 + los() * w[1], s.z0 + los() * w[2], R(2) + (d ? d.x * 2 : 0), R(2), R(2) + (d ? d.z * 2 : 0), 0.035, 0.02, Z(0.3, 0.7), [0.9, 0.97, 1], 0.9, 9);
    }
    butelka(p) { this.szyba({ x0: p.x - 0.1, x1: p.x + 0.1, y0: p.y, y1: p.y + 0.2, z0: p.z - 0.1, z1: p.z + 0.1 }, null, null); if (p.gasnie) { for (let i = 0; i < 5; i++) this.kl.daj(1, p.x + R(0.5), p.y + 0.1, p.z + R(0.5), R(0.5), 1, R(0.5), 0.4, 1.6, 1.4, [0.8, 0.8, 0.82], 0.4, 1); return; }
      for (let i = 0; i < 8; i++) { const a = los() * 6.283; this.kl.daj(0, p.x, p.y + 0.3, p.z, Math.cos(a) * 3.4, Z(0.6, 2.4), Math.sin(a) * 3.4, 0.5, Z(1.4, 2.0), Z(0.5, 0.9), [0.12, 0.11, 0.1], 0.9, 3.5, 0, Z(0.4, 0.6), { dno: p.y - 0.05, sc: null }); } for (let i = 0; i < 16; i++) this.cz(p.x, p.y + 0.2, p.z, R(7), Z(1, 5), R(7), 0.09, 0.03, Z(0.5, 0.9), [1, 0.6, 0.18], 1, 10); this.swiec(p.x, p.y + 0.7, p.z, 8, 3.2, [1, 0.55, 0.2], 0.5); }
    blysk(p) { this.swiec(p.x, p.y + 0.8, p.z, 20, 14, [1, 1, 1], 0.3); this.cz(p.x, p.y + 0.3, p.z, 0, 0, 0, 9, 12, 0.16, [1, 1, 1], 1, 0); this.cz(p.x, p.y + 0.3, p.z, 0, 0, 0, 3, 4, 0.3, [1, 1, 1], 1, 0); for (let i = 0; i < 26; i++) this.cz(p.x, p.y + 0.2, p.z, R(14), los() * 7, R(14), 0.08, 0.03, 0.7, [1, 1, 1], 1, 12); for (let i = 0; i < 5; i++) this.kl.daj(1, p.x, p.y + 0.3, p.z, R(2), 0.7, R(2), 0.5, 2, 1.6, [0.85, 0.85, 0.88], 0.4, 2); }
    // płonąca plama (pozar.js): tu tylko dym i iskry nad nią
    ogien(o, dt) {
      const s = this.pozar.sila(o.id); let d = this.dym.get(o.id); if (!d) { d = { t: 0.15, ob: null }; this.dym.set(o.id, d); } d.t -= dt; if (d.t > 0) return s; d.t = 0.15; if (!d.ob) d.ob = { dno: o.y - 9, sc: this.dookola(o.x, o.y + 0.8, o.z).sc, unos: 0.5 };
      const a = los() * 6.283, q = Math.sqrt(los()) * o.r * 0.62, j = Z(0.06, 0.12); this.kl.daj(1, o.x + Math.cos(a) * q, o.y + Z(1.6, 2.3), o.z + Math.sin(a) * q, R(0.3), Z(1.1, 1.8), R(0.3), 0.7, Z(1.9, 2.8), Z(1.8, 2.8), [j, j * 0.96, j * 0.92], 0.50 * s, 0.3, 0, 0, d.ob);
      for (let i = 0; i < 2; i++) this.cz(o.x + R(o.r * 1.5), o.y + 0.4, o.z + R(o.r * 1.5), R(0.7), Z(1.4, 3.2), R(0.7), 0.035, 0.012, Z(0.8, 1.5), [1, 0.6, 0.2], s, -0.6); return s;
    }
    aktualizuj(dt, granaty, wys, ognie, kam, kamera) {
      this.mat.uniforms.h.value = wys; let zy = 0; if (this.kol.length) { const t = performance.now(); do this.kol.shift()(); while (this.kol.length && performance.now() - t < 1.5); }
      for (let i = 0; i < MAX; i++) {
        const d = this.d[i], j = i * 3; if (d.t <= 0) { if (this.r[i]) { this.r[i] = 0; this.k[i * 4 + 3] = 0; } continue; }
        zy++; d.t -= pierwsza(d, dt); const o = Math.exp(-d.o * dt); d.vy -= d.g * dt; d.vx *= o; d.vy *= o; d.vz *= o; this.p[j] += d.vx * dt; this.p[j + 1] += d.vy * dt; this.p[j + 2] += d.vz * dt; const u = Math.max(0, d.t / d.z); this.r[i] = d.r2 + (d.r - d.r2) * u; this.k[i * 4 + 3] = d.a * Math.min(1, u * 1.6);
      }
      if (zy || this.zyje) { const a = this.geo.attributes; a.position.needsUpdate = a.kolor.needsUpdate = a.rozmiar.needsUpdate = true; } this.zyje = zy; this.pt.visible = zy > 0;
      for (const m of this.smugi) if (m.visible) { m.userData.t -= dt; m.material.opacity = Math.max(0, m.userData.t / 0.07) * 0.55; if (m.userData.t <= 0) m.visible = false; }
      if (this.fala.visible) { this.fT -= dt; const u = 1 - this.fT / 0.32; this.fala.scale.setScalar(0.6 + u * 8); this.fala.material.opacity = Math.max(0, 0.20 * (1 - u) * (1 - u)); if (this.fT <= 0) this.fala.visible = false; }
      this.pozar.aktualizuj(dt, ognie || [], this.kol, kam); if (this.dym.size > 8) this.dym.clear();
      const byly = new Set(this.granaty.keys());
      for (const n of granaty) { let m = this.granaty.get(n.id); if (!m) { m = GRA.bronModel(n.rodzaj, true); m.scale.setScalar(1.35); this.sc.add(m); this.granaty.set(n.id, m); } byly.delete(n.id); m.position.set(n.x, n.y, n.z); const v = Math.hypot(n.vx, n.vy, n.vz); m.rotation.x += v * dt * (n.rodzaj === 'molotow' ? 0.9 : 1.4); m.rotation.z += v * dt * 0.7; if (n.rodzaj === 'molotow' && dt > 0) { V.set(0.02, 0.13, 0).applyMatrix4(m.matrixWorld); this.kl.daj(0, V.x, V.y, V.z, 0, 0.5, 0, 0.16, 0.34, 0.28, [0.2, 0.18, 0.16], 1, 1); } }
      for (const i of byly) { this.sc.remove(this.granaty.get(i)); this.granaty.delete(i); }
      // światło: dwa najsilniejsze źródła (wybuch, pożar)
      const zr = []; for (const b of this.bly) { b.t -= pierwsza(b, dt, b.z0); if (b.t > 0) { const u = b.t / b.z0; zr.push({ x: b.x, y: b.y, z: b.z, r: b.r, moc: b.moc * u * u, kol: b.kol }); } } this.bly = this.bly.filter((b) => b.t > 0);
      for (const o of ognie || []) { const s = this.ogien(o, dt), c = o.id * 2.1 + performance.now() * 0.011; zr.push({ x: o.x, y: o.y + 0.9, z: o.z, r: 8.5, moc: s * (1.75 + 0.35 * Math.sin(c) + 0.28 * Math.sin(c * 2.7) + 0.16 * Math.sin(c * 5.3)), kol: [1, 0.48, 0.15] }); }
      if (kam) for (const q of zr) q.w = q.moc / (1 + Math.hypot(q.x - kam.x, q.y - kam.y, q.z - kam.z) * 0.06); zr.sort((a, b) => (b.w || b.moc) - (a.w || a.moc)); const U = GRA.swiatloU; for (let i = 0; i < 2; i++) { const q = zr[i], P = U.ogP.value[i]; if (q) { P.set(q.x, q.y, q.z, q.r); U.ogK.value[i].set(q.kol[0] * q.moc, q.kol[1] * q.moc, q.kol[2] * q.moc); } else P.w = 0; }
      if (kamera) { V.copy(GRA.swiatloU.slK.value).transformDirection(kamera.matrixWorldInverse); if (kam) kam.wBok = V; } this.kl.krok(dt, kam); this.gruz.krok(dt); this.deski.krok(dt); this.szklo.krok(dt);
    }
  };
})(window);
