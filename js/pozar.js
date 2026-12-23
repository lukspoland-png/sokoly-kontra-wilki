// POŻAR po koktajlu Mołotowa: jedna ciągła płonąca plama. Ogień to bryła, przez którą shader prowadzi promień wzroku i zbiera żar po drodze
// (niskie płomienie wszędzie, wyższe w środku). Zasięg jest taki sam jak obszar, który rani: to samo koło, ucięte na ścianach.
// Pod spodem żar i osmalenie dopasowane do podłoża.
(function (G) {
  'use strict';
  const GRA = G.GRA, POL = 4, RI = 9, KA = 40, KI = 24, los = Math.random;
  const SZ = GRA.GLSL_SZUM, ZAR = GRA.GLSL_ZAR;
  // ziemia: żar w szczelinach, rozlane paliwo z niskim ogniem, brzeg poszarpany szumem; osmalenie zostaje po zgaśnięciu
  const VZ = 'attribute vec3 iL; varying vec2 p; varying float m; varying float od; uniform float zi; void main(){ p = iL.xy; m = iL.z; od = distance(position, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }';
  const FZ = `uniform sampler2D szumT; uniform float czas, zi, sila, roz, prom, sadza; varying vec2 p; varying float m; varying float od;
${SZ}${ZAR}void main(){ float r = length(p); vec2 q = p + zi * 13.0; float b = (sz(q * 0.045).r - 0.5) * 0.62 + (sz(q * 0.16).b - 0.5) * 0.30, br = r + b * 1.05; float w = smoothstep(prom * roz + 0.06, prom * roz - 0.34, br);
 float sa = smoothstep(prom + 0.75, prom - 0.75, br + (sz(q * 0.33).a - 0.5) * 0.35) * sadza * (0.60 + 0.34 * sz(q * 0.21).g);
 float n1 = sz(q * 0.13 + vec2(czas * 0.035, -czas * 0.05)).r, n2 = sz(q * 0.34 - vec2(czas * 0.09, czas * 0.06)).b, n3 = sz(q * 0.75 + vec2(-czas * 0.05, czas * 0.12)).a; float h = n1 * 0.45 + n2 * 0.38 + n3 * 0.34;
 float zw = smoothstep(0.40, 0.80, h) * w * sila, sr = smoothstep(prom, 0.0, r); float H = clamp(zw * (0.36 + 0.24 * sr) + 0.13 * w * sila, 0.0, 1.0); vec3 c = zar(H) * (0.35 + 0.75 * smoothstep(0.05, 0.6, H)); float a = max(sa * (1.0 - 0.55 * zw), w * sila * smoothstep(0.02, 0.35, H) * 0.85) * m; vec3 o = mix(vec3(0.018, 0.015, 0.013), c, clamp(w * sila * smoothstep(0.03, 0.30, H), 0.0, 1.0)); if (a < 0.004) discard; gl_FragColor = vec4(o, a); }`;
  const VP = 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }';
  const FP = `precision highp sampler3D; uniform sampler3D s3; uniform float czas, zi, sila, roz, prom, wew, zas[${KI + 1}]; uniform vec3 sr; uniform vec2 sp; varying vec3 w;
${ZAR}float zasieg(vec2 p){ float a = (atan(p.y, p.x) / 6.2831853 + 0.5) * ${KI}.0; int i = int(min(floor(a), ${KI - 1}.0)); return mix(zas[i], zas[i + 1], a - float(i)); }
void main(){ if ((wew > 0.5) == gl_FrontFacing) discard; vec3 o = cameraPosition - sr, d = normalize(w - cameraPosition); float Rm = prom + 0.25, H = 2.1, A = dot(d.xz, d.xz) + 1e-6, B = dot(o.xz, d.xz), D = B * B - A * (dot(o.xz, o.xz) - Rm * Rm); if (D <= 0.0) discard; D = sqrt(D); float nach = 0.35 + abs(sp.x) * 2.5 + abs(sp.y) * 2.5, dy = abs(d.y) < 1e-4 ? 1e-4 : d.y, a0 = (-nach - o.y) / dy, a1 = (H - o.y) / dy, t0 = max(max((-B - D) / A, min(a0, a1)), 0.05), t1 = min((-B + D) / A, max(a0, a1)); if (t1 <= t0) discard;
 float N = 17.0, h = (t1 - t0) / N, T = 1.0, j = 0.5 + 0.24 * (fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588 * floor(mod(czas * 60.0, 64.0)), vec2(0.06711056, 0.00583715)))) - 0.5); vec3 C = vec3(0.0);
 for (int i = 0; i < 17; i++) { float t = t0 + (float(i) + 0.15 + j * 0.7) * h; vec3 p = o + d * t; float y = p.y - dot(p.xz, sp); if (y < -0.04) continue; float r = length(p.xz), e = min(prom * roz, zasieg(p.xz)); if (r > e + 0.25) continue;
  float n0 = textureLod(s3, vec3(p.x * 0.27 + zi, czas * 0.16, p.z * 0.27 + zi * 2.0), 0.0).g, sw = max(0.0, 1.0 - r / prom), hg = (0.42 + 1.55 * sw * sqrt(sw) + 0.35 * sw) * (0.60 + 0.90 * n0) * (0.5 + 0.5 * sila), v = y / hg; if (v > 1.7) continue;
  vec3 q = vec3(p.x * 0.40, y * 0.24 - czas * 0.62, p.z * 0.40) + zi; vec4 n1 = textureLod(s3, q, 0.0); float k0 = (0.86 - v) + (n1.g - 0.5) * (1.1 + 1.5 * v) - smoothstep(e - 0.38, e + 0.10, r + (n1.r - 0.5) * 0.5) * 1.6 - smoothstep(1.45, 2.05, y) * 1.3; if (k0 < -0.45) continue; vec4 n2 = textureLod(s3, vec3(p.x * 1.02, y * 0.50 - czas * 1.25, p.z * 1.02) + (n1.g - 0.5) * 0.35, 0.0);
  float k = k0 + (n2.g - 0.5) * (0.55 + 0.8 * v); k = clamp(k * 1.7, 0.0, 1.0) * smoothstep(0.15, 0.8, t) * smoothstep(-0.04, 0.10, y); if (k < 0.01) continue;
  float a = 1.0 - exp(-k * k * h * 4.0), z = clamp(k * 0.74 - v * 0.26 + 0.07 + (n2.g - 0.5) * 0.45, 0.0, 1.0); C += T * a * zar(z) * (0.80 + 0.45 * z); T *= 1.0 - a * 0.82; if (T < 0.03) break; }
 float al = 1.0 - T; if (al < 0.004) discard; gl_FragColor = vec4(C * sila, al * sila); }`;

  const FPT = GRA.TEL ? FP.replace('float N = 17.0', 'float N = 9.0').replace('i < 17', 'i < 9') : FP; // telefon: mniej próbek w płomieniu
  GRA.Pozar = class {
    constructor(sc, swiat) {
      this.sc = sc; this.swiat = swiat; this.m = new Map(); const U = GRA.swiatloU; let nr = 0;
      this.pl = Array.from({ length: POL }, () => {
        const g = new THREE.BufferGeometry(), n = RI * (KA + 1), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('iL', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let j = 0; j < RI - 1; j++) for (let i = 0; i < KA; i++) { const a = j * (KA + 1) + i; ix.push(a, a + KA + 1, a + KA + 2, a, a + KA + 2, a + 1); } g.setIndex(ix);
        const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VZ, fragmentShader: FZ, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10, uniforms: { szumT: U.szumT, czas: U.czas, zi: { value: 0 }, sila: { value: 0 }, roz: { value: 0 }, prom: { value: 2.3 }, sadza: { value: 0 } } })); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; sc.add(m); return { m, id: null, nr: nr++, t: 0, wolny: true };
      });
      this.g = new THREE.CylinderGeometry(2.75, 2.75, 3.2, 14, 1); for (const p of this.pl) { const f = (p.f = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ vertexShader: VP, fragmentShader: FPT, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { s3: { value: GRA.szum3D }, czas: U.czas, zi: { value: 0 }, sila: { value: 0 }, roz: { value: 0 }, prom: { value: 2.3 }, wew: { value: 0 }, zas: { value: new Float32Array(KI + 1).fill(9) }, sr: { value: new THREE.Vector3() }, sp: { value: new THREE.Vector2() } } }))); f.renderOrder = 7; f.visible = false; sc.add(f); }
    }
    // podłoga pod punktem (x, z); null = tu ogień nie sięga (ściana na drodze albo inny poziom)
    _dno(o, x, z) {
      const w = this.swiat, dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); if (!w) return o.y; if (d > 0.05) { const h = w.promien({ x: o.x, y: o.y + 0.5, z: o.z }, { x: dx / d, y: 0, z: dz / d }, d, 'kule'); if (h) return null; }
      const h = w.promien({ x, y: o.y + 0.9, z }, { x: 0, y: -1, z: 0 }, 2, 'kule'), y = h ? o.y + 0.9 - h.t : null; return y === null || y - o.y > 0.75 || y - o.y < -0.6 ? null : y;
    }
    nowy(o, kol) {
      let p = this.pl.find((q) => q.wolny) || this.pl.reduce((a, b) => (b.kon !== undefined && (a.kon === undefined || b.kon < a.kon) ? b : a)); p.wolny = false; p.id = o.id; p.t = 0; p.kon = undefined; p.o = { x: o.x, y: o.y, z: o.z, r: o.r }; const u = p.m.material.uniforms; u.zi.value = los(); u.prom.value = o.r + 0.02; u.sila.value = u.roz.value = u.sadza.value = 0; p.m.visible = false; const zi = u.zi.value;
      const f = p.f.material.uniforms, w = this.swiat, T = w && w.teren; f.zi.value = zi; f.prom.value = o.r + 0.05; f.sila.value = f.roz.value = 0; f.sr.value.set(o.x, o.y, o.z); p.f.position.set(o.x, o.y + 0.9, o.z); f.sp.value.set(T ? (T(o.x + 1.2, o.z) - T(o.x - 1.2, o.z)) / 2.4 : 0, T ? (T(o.x, o.z + 1.2) - T(o.x, o.z - 1.2)) / 2.4 : 0);
      kol.push(() => { for (let i = 0; i <= KI; i++) { const a = ((i % KI) / KI - 0.5) * 6.2831853, h = w && w.promien({ x: o.x, y: o.y + 0.5, z: o.z }, { x: Math.cos(a), y: 0, z: Math.sin(a) }, o.r + 0.6, 'kule'); let e = h ? h.t - 0.02 : 9; if (w && !T) for (const q of [0.4, 0.7, 1]) if (e > o.r * q && this._dno(o, o.x + Math.cos(a) * o.r * q, o.z + Math.sin(a) * o.r * q) === null) { e = o.r * (q - 0.2); break; } f.zas.value[i] = e; } });
      // siatka żaru i osmalenia: podłoga sprawdzana co drugi pierścień i co drugi punkt, jeden pierścień na klatkę
      const A = p.m.geometry.attributes, Rm = o.r + 0.85, Y = [], stare = () => p.o !== mojO, mojO = p.o, za = (i) => f.zas.value[Math.round((((i / KA) + 0.5) % 1) * KI)];
      for (let j = 0; j < RI; j += 2) kol.push(() => { if (stare()) return; const r = (j / (RI - 1)) * Rm, W = (Y[j] = []); for (let i = 0; i < KA; i += T ? 1 : 2) { const a = (i / KA) * 6.28318, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (T) { W[i] = T(x, z); continue; } let y = null; if (!w) y = o.y; else if (r < za(i) + 0.06) { const h = w.promien({ x, y: o.y + 0.9, z }, { x: 0, y: -1, z: 0 }, 1.6, 'kule'); if (h && Math.abs(h.t - 0.9) < 0.6) y = o.y + 0.9 - h.t; } W[i] = y; } if (!T) for (let i = 1; i < KA; i += 2) { const a = W[i - 1], b = W[(i + 1) % KA]; W[i] = a === null || b === null ? null : (a + b) / 2; } });
      kol.push(() => { if (stare()) return; for (let j = 0; j < RI; j++) for (let i = 0; i <= KA; i++) { const n = j * (KA + 1) + i, k = i % KA, a = (k / KA) * 6.28318, r = (j / (RI - 1)) * Rm, x = Math.cos(a) * r, z = Math.sin(a) * r; let y; if (j % 2) { const q = Y[j - 1][k], s = Y[j + 1][k]; y = q === null || s === null ? null : T ? T(o.x + x, o.z + z) : (q + s) / 2; } else y = Y[j][k]; A.iL.setXYZ(n, x, z, y === null ? 0 : 1); A.position.setXYZ(n, o.x + x, y === null ? o.y - 0.02 : y + 0.018, o.z + z); } A.position.needsUpdate = A.iL.needsUpdate = true; p.m.visible = true; });
      return p;
    }
    // zwraca siłę ognia (0-1) dla światła i dźwięku
    aktualizuj(dt, ognie, kol, kam) {
      const b = new Map(); for (const o of ognie) { b.set(o.id, o); if (!this.m.has(o.id)) this.m.set(o.id, this.nowy(o, kol)); } const czas = GRA.swiatloU.czas.value;
      for (const p of this.pl) {
        if (p.wolny || p.id === null) continue; const o = b.get(p.id), u = p.m.material.uniforms; p.t += dt; if (!o && p.kon === undefined) { p.kon = czas; this.m.delete(p.id); } p.gas = o ? Math.min(1, 0.25 + o.t / 1.1) : Math.max(0, (p.gas || 0) - dt * 1.6); u.roz.value = Math.min(1, 0.25 + p.t * 3.2); u.sadza.value = Math.min(0.92, p.t * 0.9); u.sila.value = p.gas;
        const f = p.f.material.uniforms; f.sila.value = p.gas; f.roz.value = u.roz.value; if ((p.f.visible = p.gas > 0) && kam) { const w = Math.hypot(kam.x - p.o.x, kam.z - p.o.z) < 2.95 && Math.abs(kam.y - p.o.y - 0.9) < 1.8; f.wew.value = w ? 1 : 0; p.f.material.depthTest = !w; }
      }
    }
    sila(id) { const p = this.m.get(id); return p ? Math.min(1, p.t * 3.5) * (p.gas || 0) : 0; }
    zdejmij(w) { for (const p of this.pl) if (!p.wolny && p.kon !== undefined && w(p.o)) { p.wolny = true; p.m.visible = p.f.visible = false; } }
    czysc() { this.m.clear(); for (const p of this.pl) { p.wolny = true; p.id = null; p.gas = 0; p.m.visible = p.f.visible = false; } }
    usun(sc) { this.g.dispose(); for (const p of this.pl) { sc.remove(p.m, p.f); p.f.material.dispose(); p.m.geometry.dispose(); p.m.material.dispose(); } }
  };
})(window);
