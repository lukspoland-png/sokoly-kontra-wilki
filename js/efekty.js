// EFEKTY: smugi pocisków, iskry, dym, kule ognia, płomienie, odłamki, leje, ślady po kulach.
// Wszystko z gotowych pul o stałej wielkości: nowe zastępuje najstarsze, więc gra nie zwalnia z czasem.
(function (G) {
  'use strict';
  const GRA = G.GRA, MAX = 520, SM = 28, SL = 90, KL = 150, LEJE = 12, PL = 14; // cząstki, smugi, ślady kul, kłęby, leje, plamy sadzy
  const los = Math.random, R = (s) => (los() - 0.5) * s, Z = (a, b) => a + los() * (b - a), v3 = (x, y, z) => new THREE.Vector3(x, y, z), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = v3(), W = v3(), OZ = v3(0, 0, 1), OY = v3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const DREWNO = ['deski', 'skrzynia', 'kora', 'bale', 'siano', 'drzwi', 'okiennica'];
  const BARWA = { cegla: [0.55, 0.34, 0.26], tynk: [0.78, 0.74, 0.66], kamien: [0.55, 0.53, 0.49], beton: [0.62, 0.61, 0.58], deski: [0.52, 0.39, 0.26], skrzynia: [0.6, 0.46, 0.3], blacha: [0.55, 0.58, 0.6], kontener: [0.5, 0.45, 0.42], szyba: [0.8, 0.9, 0.95], drzwi: [0.42, 0.28, 0.18], siano: [0.7, 0.58, 0.32], tkanina: [0.5, 0.45, 0.42] };
  GRA.barwaGruzu = (m) => BARWA[m] || [0.55, 0.53, 0.5];

  // plamy: osmalenie i ślad po pożarze
  let SADZA = null;
  function sadza() {
    if (SADZA) return SADZA; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), l = GRA.losowy(44); g.translate(N / 2, N / 2);
    for (let i = 0; i < 90; i++) { const a = l() * 6.283, L = 30 + l() * l() * 92, w = 3 + l() * 12, q = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); q.addColorStop(0, 'rgba(8,7,6,.16)'); q.addColorStop(1, 'rgba(8,7,6,0)'); g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke(); }
    const r = g.createRadialGradient(0, 0, 0, 0, 0, N * 0.42); r.addColorStop(0, 'rgba(8,7,6,.42)'); r.addColorStop(0.22, 'rgba(8,7,6,.62)'); r.addColorStop(0.45, 'rgba(12,10,8,.5)'); r.addColorStop(1, 'rgba(10,8,6,0)'); g.fillStyle = r; g.fillRect(-N / 2, -N / 2, N, N); SADZA = new THREE.CanvasTexture(c); SADZA.colorSpace = THREE.SRGBColorSpace; return SADZA;
  }

  // ---------------------------------------------------------------- kłęby: ogień, dym i stojące płomienie w jednym wywołaniu
  const VK = `attribute vec3 iP; attribute vec4 iD; attribute vec4 iK; attribute float iT; varying vec2 u; varying vec4 k; varying vec4 d; varying float t;
void main(){ u = position.xy * 2.0; k = iK; d = iD; t = iT; vec3 pr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), go = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float od = distance(iP, cameraPosition), s = min(iD.x, od * 0.85); vec2 p = position.xy * 2.0;
 if (iT > 1.5) { pr = normalize(vec3(pr.x, 0.0, pr.z)); go = vec3(0.0, 1.0, 0.0); p.y = (p.y + 1.0) * 1.35; p *= 0.5; s = iD.x; } else { float c = cos(iD.y), n = sin(iD.y); p = vec2(c * p.x - n * p.y, n * p.x + c * p.y) * 0.5; }
 k.a *= smoothstep(0.25, 1.3, od); gl_Position = projectionMatrix * viewMatrix * vec4(iP + (pr * p.x + go * p.y) * s, 1.0); if (iD.x <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
  const FK = `uniform sampler2D szumT; uniform float czas; varying vec2 u; varying vec4 k; varying vec4 d; varying float t;
vec3 zar(float h){ return mix(mix(vec3(0.30, 0.04, 0.01), vec3(1.0, 0.36, 0.05), smoothstep(0.0, 0.35, h)), mix(vec3(1.0, 0.62, 0.16), vec3(1.0, 0.90, 0.62), smoothstep(0.65, 1.0, h)), smoothstep(0.30, 0.65, h)); }
void main(){ float s = d.w, w = d.z; vec4 o;
 if (t > 1.5) { vec2 q = vec2(u.x * 0.5 + 0.5, u.y * 0.5 + 0.5); vec4 n = texture2D(szumT, vec2(q.x * 0.30 + s, q.y * 0.34 - czas * 0.85 + s * 3.0)), m = texture2D(szumT, vec2(q.x * 0.62 + s * 2.0, q.y * 0.55 - czas * 1.35)); float x = u.x + (n.r - 0.5) * 1.3 * q.y, f = 1.0 - abs(x) / mix(0.80, 0.18, q.y) ; f = f * 0.85 + (m.b - 0.5) * 1.1 - q.y * q.y * 0.95 + 0.20; f *= smoothstep(0.0, 0.10, q.y); float a = smoothstep(0.02, 0.32, f) * k.a; o = vec4(zar(clamp(f * 1.15 + 0.05, 0.0, 1.0)) * k.rgb * a, a * 0.45); }
 else { float r = length(u); vec4 n = texture2D(szumT, u * 0.17 + s + vec2(0.0, w * 0.10)), m = texture2D(szumT, u * 0.36 + s * 2.3 - vec2(w * 0.06, 0.0)); float q = (n.r - 0.5) * 0.95 + (m.b - 0.5) * 0.55;
  if (t > 0.5) { float a = smoothstep(1.0, 0.25, r + q * 0.75) * k.a; float j = 0.72 + 0.55 * (m.r - 0.5) + 0.22 * u.y; o = vec4(k.rgb * j * a, a); }
  else { float f = 1.0 - r + q * 1.1 - w * 0.55, a = smoothstep(0.0, 0.22, f) * k.a, h = clamp(f * 1.35 + 0.45 - w * 1.25, 0.0, 1.0); vec3 c = mix(vec3(0.045, 0.040, 0.036), zar(h) * 1.15, smoothstep(0.02, 0.22, h)); o = vec4(c * a, a * mix(0.55, 0.95, w)); } }
 if (o.a < 0.004) discard; gl_FragColor = o; }`;
  class Kleby {
    constructor(sc) {
      const g = (this.g = new THREE.InstancedBufferGeometry()), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(KL * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
      this.P = at('iP', 3); this.D = at('iD', 4); this.K = at('iK', 4); this.T = at('iT', 1); g.instanceCount = KL; this.s = Array.from({ length: KL }, () => ({ t: 0 })); this.n = 0;
      this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VK, fragmentShader: FK, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { szumT: GRA.swiatloU.szumT, czas: GRA.swiatloU.czas } })); this.m.frustumCulled = false; this.m.renderOrder = 6; sc.add(this.m); this.zyje = 0;
    }
    // typ: 0 ogień, 1 dym, 2 płomień stojący na ziemi
    daj(typ, x, y, z, vx, vy, vz, r, r2, zycie, kol, alfa, opor, op) { const i = (this.n = (this.n + 1) % KL), s = this.s[i]; Object.assign(s, { t: zycie, z: zycie, vx, vy, vz, r, r2, a: alfa, o: opor || 0, op: op || 0, w: R(1.2), ob: los() * 6.28 }); this.P.setXYZ(i, x, y, z); this.D.setXYZW(i, 0, s.ob, 0, los()); this.K.setXYZW(i, kol[0], kol[1], kol[2], 0); this.T.setX(i, typ); return s; }
    krok(dt) {
      let zy = 0; for (let i = 0; i < KL; i++) { const s = this.s[i]; if (s.t <= 0) { if (this.D.getX(i)) this.D.setX(i, 0); continue; } if (s.op > 0) { s.op -= dt; continue; } zy++; s.t -= dt; const w = 1 - Math.max(0, s.t / s.z), o = Math.exp(-s.o * dt); s.vx *= o; s.vz *= o; s.vy *= o; this.P.setXYZ(i, this.P.getX(i) + s.vx * dt, this.P.getY(i) + s.vy * dt, this.P.getZ(i) + s.vz * dt); s.ob += s.w * dt; const typ = this.T.getX(i); this.D.setXYZW(i, s.t <= 0 ? 0 : s.r + (s.r2 - s.r) * (typ > 1.5 ? 0 : 1 - (1 - w) * (1 - w)), s.ob, typ > 1.5 ? 0 : w, this.D.getW(i)); this.K.setW(i, s.a * (typ > 1.5 ? Math.min(1, w * 6, (1 - w) * 4) : typ > 0.5 ? Math.min(1, w * 7) * (1 - w) : Math.min(1, w * 14, (1 - w) * 2.6))); }
      if (zy || this.zyje) for (const a of [this.P, this.D, this.K, this.T]) a.needsUpdate = true; this.zyje = zy; this.m.visible = zy > 0;
    }
    usun(sc) { sc.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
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

  // lej: pierścień wału i ciemny środek; siatka dopasowana do terenu w chwili wybuchu
  const NA = 26, PR = [[0, 0.012, 0.05], [0.24, 0.016, 0.09], [0.42, 0.03, 0.20], [0.58, 0.085, 0.55], [0.70, 0.105, 0.95], [0.84, 0.05, 0.8], [1, 0.0, 0.62]];
  function siatkaLeja() { const g = new THREE.BufferGeometry(), n = PR.length * (NA + 1), ix = []; for (const [k, r] of [['position', 3], ['color', 3], ['normal', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * r), 3)); for (let j = 0; j < PR.length - 1; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i; ix.push(a, a + NA + 1, a + NA + 2, a, a + NA + 2, a + 1); } g.setIndex(ix); return g; }

  let MLEJ = null, MSAD = null;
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
      // sadza i leje
      if (!MSAD) { MSAD = new THREE.MeshBasicMaterial({ map: sadza(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); MLEJ = GRA.oprawa(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), {}); }
      this.plamy = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), MSAD, PL); this.plamy.frustumCulled = false; this.plamy.renderOrder = 1; this.nP = 0; sc.add(this.plamy);
      this.leje = Array.from({ length: LEJE }, () => { const m = new THREE.Mesh(siatkaLeja(), MLEJ); m.visible = false; m.receiveShadow = true; sc.add(m); return m; }); this.nJ = 0;
      this.kl = new Kleby(sc); this.gruz = new Odlamki(sc, O.gruz, O.mG, 170); this.deski = new Odlamki(sc, O.deska, O.mD, 110); this.resztki = new Odlamki(sc, O.deska, O.mD, 300); for (const o of [this.gruz, this.deski, this.resztki]) o.m.receiveShadow = true; this.szklo = new Odlamki(sc, O.szklo, O.mS, 110); this.szklo.m.renderOrder = 4;
      this.fala = new THREE.Mesh(new THREE.RingGeometry(0.80, 1, 40, 1), new THREE.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); this.fala.rotation.x = -Math.PI / 2; this.fala.visible = false; this.fT = 0; this.fala.renderOrder = 5; sc.add(this.fala);
      this.granaty = new Map(); this.ogT = new Map(); this.bly = []; this.czysc();
    }
    // pierwsza klatka ze wszystkim naraz: karta przygotowuje shadery podczas wczytywania, a nie przy pierwszym wybuchu
    rozgrzej(rysuj) { const w = [this.pt, this.slady, this.plamy, this.fala, this.kl.m, ...this.leje, ...this.smugi, ...[this.gruz, this.deski, this.szklo, this.resztki].map((o) => o.m)], b = w.map((m) => m.visible); for (const m of w) m.visible = true; for (const m of this.leje) { m.userData.fc = m.frustumCulled; m.frustumCulled = false; } rysuj(); w.forEach((m, i) => (m.visible = b[i])); for (const m of this.leje) m.frustumCulled = m.userData.fc; for (const m of this.smugi) m.visible = false; }
    koniec() { this.sc.remove(this.pt, this.slady, this.plamy, this.fala, ...this.leje, ...this.smugi, ...this.granaty.values()); this.geo.dispose(); this.mat.dispose(); this.slady.dispose(); this.slady.geometry.dispose(); this.plamy.dispose(); this.plamy.geometry.dispose(); this.fala.geometry.dispose(); for (const m of this.leje) m.geometry.dispose(); this.smugi[0].geometry.dispose(); this.kl.usun(this.sc); for (const o of [this.gruz, this.deski, this.szklo, this.resztki]) o.usun(this.sc); GRA.swiatloU.ogP.value.forEach((v) => (v.w = 0)); }
    czysc() {
      for (let i = 0; i < SL; i++) this.slady.setMatrixAt(i, ZERO); this.slady.instanceMatrix.needsUpdate = true; this.slady.visible = false; for (let i = 0; i < PL; i++) this.plamy.setMatrixAt(i, ZERO); this.plamy.instanceMatrix.needsUpdate = true; this.plamy.visible = false; this.sl.length = 0; this.pl = []; for (const m of this.leje) m.visible = false;
      this.gruz.czysc(); this.deski.czysc(); this.szklo.czysc(); this.resztki.czysc(); this.ogT.clear(); this.bly.length = 0; for (const s of this.kl.s) s.t = 0;
    }
    cz(x, y, z, vx, vy, vz, r, r2, zycie, kol, alfa, graw, opor) { const i = this.n = (this.n + 1) % MAX, d = this.d[i]; d.t = d.z = zycie; d.vx = vx; d.vy = vy; d.vz = vz; d.r = r; d.r2 = r2; d.a = alfa; d.g = graw; d.o = opor || 0; this.p.set([x, y, z], i * 3); this.k.set([kol[0], kol[1], kol[2], alfa], i * 4); this.r[i] = r; }
    // błysk światła na ścianach i ludziach: siła gaśnie w czasie t
    swiec(x, y, z, r, moc, kol, t) { this.bly.push({ x, y, z, r, moc, kol, t, z0: t }); if (this.bly.length > 6) this.bly.shift(); }
    strzal(od, k, n, mat, krew) {
      const m = this.smugi[(this.nS = (this.nS + 1) % SM)], v = V.set(k.x - od.x, k.y - od.y, k.z - od.z), L = v.length();
      if (L > 2) { m.visible = true; m.userData.t = 0.07; m.position.set((od.x + k.x) / 2, (od.y + k.y) / 2, (od.z + k.z) / 2); m.lookAt(k.x, k.y, k.z); m.scale.z = L; }
      if (krew) { for (let i = 0; i < 7; i++) this.cz(k.x, k.y, k.z, R(2), R(2) + 0.6, R(2), 0.07, 0.16, 0.35, [0.5, 0.07, 0.05], 0.8, 5); return; }
      if (!n) return;
      const zie = mat === null || mat === 'trawa', dr = DREWNO.includes(mat), me = mat === 'metal' || mat === 'lakier' || mat === 'stal' || mat === 'blacha' || mat === 'kontener', c = dr ? [0.62, 0.46, 0.28] : zie ? [0.5, 0.45, 0.36] : [0.75, 0.72, 0.66];
      for (let i = 0; i < 6; i++) this.cz(k.x + n.x * 0.03, k.y + n.y * 0.03, k.z + n.z * 0.03, n.x * 2 + R(2.4), n.y * 2 + R(2.4) + 0.6, n.z * 2 + R(2.4), 0.05, 0.03, 0.4, me ? [1, 0.85, 0.4] : c, 1, 9);
      this.cz(k.x + n.x * 0.08, k.y + n.y * 0.08, k.z + n.z * 0.08, n.x * 0.5, 0.3, n.z * 0.5, 0.12, 0.5, 0.6, c, 0.4, 0, 2);
      Q.setFromUnitVectors(OZ, V.set(n.x, n.y, n.z)); this.nL = (this.nL + 1) % SL; this.sl[this.nL] = { x: k.x - n.x * 0.03, y: k.y - n.y * 0.03, z: k.z - n.z * 0.03 }; this.slady.setMatrixAt(this.nL, M4.compose(V.set(k.x + n.x * 0.012, k.y + n.y * 0.012, k.z + n.z * 0.012), Q, W.set(1, 1, 1))); this.slady.instanceMatrix.needsUpdate = true; this.slady.visible = true;
    }
    dno(x, y, z) { const h = this.swiat && this.swiat.promien({ x, y: y + 0.05, z }, { x: 0, y: -1, z: 0 }, 14, 'kule'); return h ? y + 0.05 - h.t : y - 1; }
    wybuch(p, lekko) {
      const y = p.y + 0.35, K = this.kl;
      // błysk, kula ognia, dym, który z niej zostaje
      for (let i = 0; i < 13; i++) { const a = los() * 6.283, e = los(), s = Z(2.5, 7); K.daj(0, p.x + Math.cos(a) * 0.3, y + e * 0.5, p.z + Math.sin(a) * 0.3, Math.cos(a) * s * (1 - e * 0.5), 1.2 + e * 4.4, Math.sin(a) * s * (1 - e * 0.5), Z(0.9, 1.5), Z(2.4, 3.7), Z(0.45, 0.85), [1, 1, 1], 1, 5); }
      for (let i = 0; i < 4; i++) K.daj(0, p.x + R(0.5), y + 0.4 + i * 0.35, p.z + R(0.5), R(0.8), 3.2 + i * 1.1, R(0.8), 1.2, 2.7, 1 + i * 0.12, [1, 1, 1], 0.95, 2.2, 0.05);
      for (let i = 0; i < 13; i++) { const a = los() * 6.283, s = Z(0.5, 2.6), j = Z(0.10, 0.2); K.daj(1, p.x + Math.cos(a) * 0.5, y + Z(0, 1.4), p.z + Math.sin(a) * 0.5, Math.cos(a) * s, Z(0.7, 2.4), Math.sin(a) * s, Z(1, 1.6), Z(3.2, 5.2), Z(2, 3.8), [j, j * 0.96, j * 0.9], 0.62, 1.5, Z(0.12, 0.4)); }
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + R(0.3); K.daj(1, p.x + Math.cos(a) * 0.6, p.y + 0.25, p.z + Math.sin(a) * 0.6, Math.cos(a) * 9, 0.4, Math.sin(a) * 9, 0.6, 2.3, Z(0.7, 1.2), [0.52, 0.48, 0.42], 0.42, 4.2); } // pył zdmuchnięty po ziemi
      for (let i = 0; i < 46; i++) { const a = los() * 6.283, s = Z(4, 17), e = Z(0.1, 1); this.cz(p.x, p.y + 0.25, p.z, Math.cos(a) * s * (1.1 - e), e * 11, Math.sin(a) * s * (1.1 - e), 0.09, 0.03, Z(0.5, 1.3), i % 3 ? [1, 0.62, 0.2] : [1, 0.9, 0.6], 1, 13, 0.5); }
      this.swiec(p.x, p.y + 1, p.z, 17, 9, [1, 0.62, 0.28], 0.5); this.fala.position.set(p.x, p.y + 0.12, p.z); this.fT = 0.32; this.fala.visible = true;
      if (!lekko) for (let i = 0; i < 16; i++) { const a = los() * 6.283, s = Z(2, 8); this.bryla(p.x + Math.cos(a) * 0.4, p.y + 0.15, p.z + Math.sin(a) * 0.4, Math.cos(a) * s, Z(3, 8), Math.sin(a) * s, Z(0.05, 0.15), [0.3, 0.28, 0.25]); }
    }
    bryla(x, y, z, vx, vy, vz, r, kol) { const T = 0.55; this.gruz.daj(x, y, z, vx, vy, vz, r * Z(0.8, 1.5), r * Z(0.6, 1.1), r * Z(0.8, 1.4), kol, this.dno(x + vx * T * 0.6, y, z + vz * T * 0.6)); }
    // lej w ziemi (n w górę) albo wyrwa w ścianie; teren: dopasowanie do zbocza
    lej(p, n, mat, r) {
      const m = this.leje[(this.nJ = (this.nJ + 1) % LEJE)], g = m.geometry, P = g.attributes.position, C = g.attributes.color, c = GRA.barwaGruzu(mat), pion = n.y > 0.6, T = pion && this.swiat && this.swiat.teren, l = []; for (let i = 0; i < NA; i++) l.push(1 + R(0.36)); l.push(l[0]);
      const ci = mat === null || mat === 'trawa' || mat === 'ziemia' ? [0.36, 0.28, 0.19] : c; m.position.set(p.x + n.x * 0.006, p.y + n.y * 0.006, p.z + n.z * 0.006); if (pion) m.quaternion.identity(); else m.quaternion.setFromUnitVectors(OY, V.set(n.x, n.y, n.z));
      for (let j = 0; j < PR.length; j++) for (let i = 0; i <= NA; i++) { const a = (i / NA) * 6.283, k = i % NA, f = j ? l[k] * (1 + Math.sin(k * 7.3 + j * 2.1) * 0.07) : 1, q = PR[j][0] * r * f, x = Math.cos(a) * q, z = Math.sin(a) * q, w = PR[j][1] * (r / 0.9) * (0.7 + 0.6 * Math.abs(Math.sin(k * 3.7 + j))) * (pion ? 1 : 0.7), o = j * (NA + 1) + i, v = PR[j][2] * (0.8 + 0.35 * Math.sin(k * 5.1 + j * 3)); P.setXYZ(o, x, w + (T ? T(p.x + x, p.z + z) - p.y : 0), z); C.setXYZ(o, ci[0] * v, ci[1] * v, ci[2] * v); }
      P.needsUpdate = C.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); m.visible = true; m.userData = { x: p.x - n.x * 0.05, y: p.y - n.y * 0.05, z: p.z - n.z * 0.05 }; this.plama(p, n, r * 4.2); void ci;
      for (let i = 0; i < 9; i++) { const a = los() * 6.283, q = r * Z(0.7, 1.7); if (pion) this.gruz.daj(p.x + Math.cos(a) * q, p.y + 0.3, p.z + Math.sin(a) * q, 0, 0, 0, Z(0.05, 0.16), Z(0.05, 0.11), Z(0.05, 0.16), ci.map((v) => v * Z(0.6, 1)), this.dno(p.x + Math.cos(a) * q, p.y + 0.3, p.z + Math.sin(a) * q)); else this.bryla(p.x + n.x * 0.2, p.y + R(r), p.z + n.z * 0.2, n.x * Z(1, 4) + R(2), Z(0, 3), n.z * Z(1, 4) + R(2), Z(0.06, 0.16), ci.map((v) => v * Z(0.7, 1.1))); }
    }
    plama(p, n, s) { this.nP = (this.nP + 1) % PL; this.pl[this.nP] = { x: p.x - n.x * 0.05, y: p.y - n.y * 0.05, z: p.z - n.z * 0.05 }; Q.setFromUnitVectors(OZ, V.set(n.x, n.y, n.z)); this.plamy.setMatrixAt(this.nP, M4.compose(V.set(p.x + n.x * 0.014, p.y + n.y * 0.014, p.z + n.z * 0.014), Q, W.set(s, s, 1))); this.plamy.instanceMatrix.needsUpdate = true; this.plamy.visible = true; }
    // usuwa ślady ze zburzonej ściany
    zdejmij(b) { const w = (q) => q && q.x > b.x0 - 0.06 && q.x < b.x1 + 0.06 && q.y > b.y0 - 0.06 && q.y < b.y1 + 0.06 && q.z > b.z0 - 0.06 && q.z < b.z1 + 0.06; this.sl.forEach((q, i) => { if (w(q)) { this.slady.setMatrixAt(i, ZERO); this.slady.instanceMatrix.needsUpdate = true; this.sl[i] = null; } }); this.pl.forEach((q, i) => { if (w(q)) { this.plamy.setMatrixAt(i, ZERO); this.plamy.instanceMatrix.needsUpdate = true; this.pl[i] = null; } }); for (const m of this.leje) if (m.visible && w(m.userData)) m.visible = false; }
    // rozpadająca się ściana, skrzynia, płot: odłamki z całej objętości, odrzut od środka wybuchu, chmura pyłu
    rozpad(b, od) {
      const dr = DREWNO.includes(b.mat), bl = b.mat === 'blacha' || b.mat === 'tkanina', c = GRA.barwaGruzu(b.mat), k0 = b.kolor !== undefined && !dr ? new THREE.Color(b.kolor) : null, w = [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0], obj = w[0] * w[1] * w[2], ile = Math.round(GRA.clamp(6 + Math.sqrt(obj) * 16, 8, dr ? 26 : 34)), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      for (let i = 0; i < ile; i++) {
        const x = b.x0 + los() * w[0], y = b.y0 + los() * w[1], z = b.z0 + los() * w[2]; let dx = x - od.x, dz = z - od.z; const d = Math.hypot(dx, dz) || 1, s = Z(1, 6) / (1 + d * 0.25), vx = (dx / d) * s + R(1.6), vz = (dz / d) * s + R(1.6), vy = Z(0.2, 3.6), j = Z(0.6, 1.12), kol = (k0 && los() < 0.6 ? [k0.r * 0.8, k0.g * 0.8, k0.b * 0.8] : c).map((v) => v * j), dno = this.dno(GRA.clamp(x + vx * 0.4, cx - 4, cx + 4), b.y0 + 0.4, GRA.clamp(z + vz * 0.4, cz - 4, cz + 4));
        if (dr || bl) this.deski.daj(x, y, z, vx, vy, vz, bl ? Z(0.2, 0.5) : Z(0.05, 0.12), bl ? 0.015 : Z(0.02, 0.05), Z(0.25, 0.8), kol, dno); else { const r = i % 4 ? Z(0.08, 0.18) : Z(0.2, 0.4); this.gruz.daj(x, y, z, vx, vy, vz, r * 1.3, r * 0.8, r, kol, dno); }
      }
      const py = dr ? [0.5, 0.42, 0.32] : [0.66, 0.62, 0.56]; for (let i = 0; i < (dr ? 4 : 8); i++) this.kl.daj(1, b.x0 + los() * w[0], b.y0 + los() * w[1], b.z0 + los() * w[2], R(2), Z(0.1, 0.9), R(2), 0.8, Z(2, 3.4), Z(1.3, 2.6), py, 0.5, 1.6, los() * 0.15);
    }
    // nieruchome resztki: nadgryzione cegły i pourywane deski na brzegach wyrwy
    reszta(x, y, z, sx, sy, sz, ry, rz, kol) { const o = this.resztki, i = (o.n = (o.n + 1) % o.N); o.m.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E3.set(R(0.06), ry, rz)), W.set(sx, sy, sz))); o.m.instanceColor.setXYZ(i, kol[0], kol[1], kol[2]); o.m.instanceColor.needsUpdate = o.m.instanceMatrix.needsUpdate = true; o.m.visible = true; }
    zburz(g, od) {
      const w = this.swiat, B = g.b.slice().sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.y1 - a.y0) * (a.z1 - a.z0)).slice(0, 3); for (const b of B) this.rozpad(b, od);
      const pelne = (x, y, z) => w.blisko(x, z, 0.1).some((b) => b.kr !== g.id && b.mat !== 'szyba' && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1);
      for (const b of B) {
        const osX = b.x1 - b.x0 > b.z1 - b.z0, gr = osX ? b.z1 - b.z0 : b.x1 - b.x0, H = b.y1 - b.y0, mur = g.typ === 'mur'; if (H < 0.8 || gr > 0.95) continue; const c = GRA.barwaGruzu(b.mat), kol = () => { const j = Z(0.62, 1.05); return c.map((v) => v * j); }, sr = osX ? (b.z0 + b.z1) / 2 : (b.x0 + b.x1) / 2, a0 = osX ? b.x0 : b.z0, a1 = osX ? b.x1 : b.z1, P = (a, y, q) => (osX ? [a, y, sr + q] : [sr + q, y, a]), ry = osX ? 0 : Math.PI / 2;
        if (mur) {
          for (const [a, s] of [[a0, 1], [a1, -1]]) for (let y = b.y0 + 0.06; y < b.y1; y += 0.125) { if (!pelne(...P(a - s * 0.06, y, 0))) continue; const l = Z(0.05, 0.3) * (los() < 0.75 ? 1 : 0.3); this.reszta(...P(a + s * (l / 2 - 0.04), y, R(gr * 0.12)), l + 0.08, 0.108, gr * Z(0.72, 0.98), ry, R(0.05), kol()); }
          if (pelne(...P((a0 + a1) / 2, b.y1 + 0.06, 0))) for (let a = a0 + 0.12; a < a1; a += 0.24) { const l = Z(0.03, 0.2); this.reszta(...P(a, b.y1 - l / 2 + 0.02, R(gr * 0.1)), 0.225, l + 0.04, gr * Z(0.7, 0.97), ry, R(0.06), kol()); }
          for (let i = 0; i < 12; i++) { const a = a0 + los() * (a1 - a0), r = Z(0.09, 0.24); this.reszta(...P(a, b.y0 + r * 0.25, R(gr + 0.9)), r * 1.3, r * 0.6, r, los() * 3, R(0.5), kol()); }
        } else if (gr < 0.5) for (let a = a0 + 0.08; a < a1; a += Z(0.14, 0.3)) { const h = Z(0.08, 0.5) * (los() < 0.7 ? 1 : 0.2); this.reszta(...P(a, b.y0 + h / 2 - 0.02, 0), 0.12, h, Math.min(gr * 0.8, 0.12), ry, R(0.22), kol()); }
      }
    }
    // pękająca szyba: trójkątne odłamki lecą zgodnie z kierunkiem pocisku
    szyba(s, k, d) {
      const w = [s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0], pole = Math.max(w[0], w[2]) * w[1], ile = Math.round(GRA.clamp(12 + pole * 12, 14, 34)), dl = this.dno((s.x0 + s.x1) / 2 + (d ? d.x * 0.4 : 0), s.y0 - 0.05, (s.z0 + s.z1) / 2 + (d ? d.z * 0.4 : 0));
      for (let i = 0; i < ile; i++) { const x = s.x0 + los() * w[0], y = s.y0 + los() * w[1], z = s.z0 + los() * w[2], b = k ? Math.max(0.15, 1.2 - Math.hypot(x - k.x, y - k.y, z - k.z)) : 1, r = Z(0.05, 0.2); this.szklo.daj(x, y, z, (d ? d.x * b * 4 : 0) + R(1.2), R(1.4) + 0.3, (d ? d.z * b * 4 : 0) + R(1.2), r, r * Z(0.8, 1.6), 0.004, [1, 1, 1].map(() => Z(0.75, 1.1)), dl); }
      for (let i = 0; i < 10; i++) this.cz(s.x0 + los() * w[0], s.y0 + los() * w[1], s.z0 + los() * w[2], R(2) + (d ? d.x * 2 : 0), R(2), R(2) + (d ? d.z * 2 : 0), 0.035, 0.02, Z(0.3, 0.7), [0.9, 0.97, 1], 0.9, 9);
    }
    butelka(p) { this.szyba({ x0: p.x - 0.1, x1: p.x + 0.1, y0: p.y, y1: p.y + 0.2, z0: p.z - 0.1, z1: p.z + 0.1 }, null, null); if (p.gasnie) { for (let i = 0; i < 5; i++) this.kl.daj(1, p.x + R(0.5), p.y + 0.1, p.z + R(0.5), R(0.5), 1, R(0.5), 0.4, 1.6, 1.4, [0.8, 0.8, 0.82], 0.4, 1); return; }
      for (let i = 0; i < 8; i++) { const a = los() * 6.283; this.kl.daj(0, p.x, p.y + 0.25, p.z, Math.cos(a) * 3.4, Z(0.6, 2.4), Math.sin(a) * 3.4, 0.5, Z(1.5, 2.2), Z(0.4, 0.7), [1, 1, 1], 1, 3.5); } for (let i = 0; i < 16; i++) this.cz(p.x, p.y + 0.2, p.z, R(7), Z(1, 5), R(7), 0.09, 0.03, Z(0.5, 0.9), [1, 0.6, 0.18], 1, 10); this.swiec(p.x, p.y + 0.7, p.z, 8, 3.2, [1, 0.55, 0.2], 0.5); }
    blysk(p) { this.swiec(p.x, p.y + 0.8, p.z, 20, 14, [1, 1, 1], 0.3); this.cz(p.x, p.y + 0.3, p.z, 0, 0, 0, 9, 12, 0.16, [1, 1, 1], 1, 0); this.cz(p.x, p.y + 0.3, p.z, 0, 0, 0, 3, 4, 0.3, [1, 1, 1], 1, 0); for (let i = 0; i < 26; i++) this.cz(p.x, p.y + 0.2, p.z, R(14), los() * 7, R(14), 0.08, 0.03, 0.7, [1, 1, 1], 1, 12); for (let i = 0; i < 5; i++) this.kl.daj(1, p.x, p.y + 0.3, p.z, R(2), 0.7, R(2), 0.5, 2, 1.6, [0.85, 0.85, 0.88], 0.4, 2); }
    // płonąca plama: języki ognia rozłożone w kole, dym, światło i sadza na końcu
    ogien(o, dt) {
      let s = this.ogT.get(o.id); if (!s) { s = { t: 0, n: 0, pl: false }; this.ogT.set(o.id, s); } s.t += dt; const roz = Math.min(1, s.t * 3.5), gas = Math.min(1, o.t / 1.2), sila = roz * gas; if (!s.pl && s.t > 0.25) { s.pl = true; this.plama({ x: o.x, y: o.y, z: o.z }, OY, o.r * 2.3); }
      s.n += dt * 25 * (0.35 + 0.65 * gas); while (s.n > 1) { s.n--; const a = los() * 6.283, q = Math.sqrt(los()) * o.r * roz * 0.95, x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q, y = this.swiat && this.swiat.teren ? Math.max(o.y - 0.4, this.swiat.teren(x, z)) : o.y; this.kl.daj(2, x, Math.max(y, o.y - 0.4) - 0.04, z, 0, 0, 0, Z(0.75, 1.45) * (1.15 - 0.45 * q / o.r) * (0.5 + 0.5 * sila), 0, Z(0.5, 0.95), [1, 1, 1], 0.95); }
      s.d = (s.d || 0) - dt; if (s.d <= 0) { s.d = 0.32; this.kl.daj(1, o.x + R(o.r), o.y + 1.3, o.z + R(o.r), R(0.3), Z(1, 1.7), R(0.3), 0.6, 2.4, 2.2, [0.12, 0.11, 0.1], 0.34 * sila, 0.4); this.cz(o.x + R(o.r * 1.4), o.y + 0.4, o.z + R(o.r * 1.4), R(0.7), Z(1.4, 3), R(0.7), 0.04, 0.02, 1.2, [1, 0.6, 0.2], 1, -0.6); }
      return sila;
    }
    aktualizuj(dt, granaty, wys, ognie, kam) {
      this.mat.uniforms.h.value = wys; let zy = 0;
      for (let i = 0; i < MAX; i++) {
        const d = this.d[i], j = i * 3; if (d.t <= 0) { if (this.r[i]) { this.r[i] = 0; this.k[i * 4 + 3] = 0; } continue; }
        zy++; d.t -= dt; const o = Math.exp(-d.o * dt); d.vy -= d.g * dt; d.vx *= o; d.vy *= o; d.vz *= o; this.p[j] += d.vx * dt; this.p[j + 1] += d.vy * dt; this.p[j + 2] += d.vz * dt; const u = Math.max(0, d.t / d.z); this.r[i] = d.r2 + (d.r - d.r2) * u; this.k[i * 4 + 3] = d.a * Math.min(1, u * 1.6);
      }
      if (zy || this.zyje) { const a = this.geo.attributes; a.position.needsUpdate = a.kolor.needsUpdate = a.rozmiar.needsUpdate = true; } this.zyje = zy; this.pt.visible = zy > 0;
      for (const m of this.smugi) if (m.visible) { m.userData.t -= dt; m.material.opacity = Math.max(0, m.userData.t / 0.07) * 0.55; if (m.userData.t <= 0) m.visible = false; }
      if (this.fala.visible) { this.fT -= dt; const u = 1 - this.fT / 0.32; this.fala.scale.setScalar(0.6 + u * 8); this.fala.material.opacity = Math.max(0, 0.42 * (1 - u) * (1 - u)); if (this.fT <= 0) this.fala.visible = false; }
      const byly = new Set(this.granaty.keys());
      for (const n of granaty) { let m = this.granaty.get(n.id); if (!m) { m = GRA.bronModel(n.rodzaj, true); m.scale.setScalar(1.35); this.sc.add(m); this.granaty.set(n.id, m); } byly.delete(n.id); m.position.set(n.x, n.y, n.z); const v = Math.hypot(n.vx, n.vy, n.vz); m.rotation.x += v * dt * (n.rodzaj === 'molotow' ? 0.9 : 1.4); m.rotation.z += v * dt * 0.7; if (n.rodzaj === 'molotow' && dt > 0) { V.set(0.02, 0.13, 0).applyMatrix4(m.matrixWorld); this.kl.daj(0, V.x, V.y, V.z, 0, 0.5, 0, 0.16, 0.34, 0.28, [1, 1, 1], 1, 1); } }
      for (const i of byly) { this.sc.remove(this.granaty.get(i)); this.granaty.delete(i); }
      // światło: dwa najsilniejsze źródła (wybuch, pożar)
      const zr = []; for (const b of this.bly) { b.t -= dt; if (b.t > 0) { const u = b.t / b.z0; zr.push({ x: b.x, y: b.y, z: b.z, r: b.r, moc: b.moc * u * u, kol: b.kol }); } } this.bly = this.bly.filter((b) => b.t > 0);
      for (const o of ognie || []) { const s = this.ogien(o, dt), c = o.id * 2.1 + performance.now() * 0.011; zr.push({ x: o.x, y: o.y + 0.9, z: o.z, r: 8.5, moc: s * (1.5 + 0.35 * Math.sin(c) + 0.25 * Math.sin(c * 2.7)), kol: [1, 0.48, 0.15] }); }
      if (kam) for (const q of zr) q.w = q.moc / (1 + Math.hypot(q.x - kam.x, q.y - kam.y, q.z - kam.z) * 0.06); zr.sort((a, b) => (b.w || b.moc) - (a.w || a.moc)); const U = GRA.swiatloU; for (let i = 0; i < 2; i++) { const q = zr[i], P = U.ogP.value[i]; if (q) { P.set(q.x, q.y, q.z, q.r); U.ogK.value[i].set(q.kol[0] * q.moc, q.kol[1] * q.moc, q.kol[2] * q.moc); } else P.w = 0; }
      this.kl.krok(dt); this.gruz.krok(dt); this.deski.krok(dt); this.szklo.krok(dt);
    }
  };
})(window);
