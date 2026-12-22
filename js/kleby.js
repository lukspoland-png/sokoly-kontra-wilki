// KŁĘBY: gładki ogień i dym. Kłąb jest liczony raz, przy starcie gry, z trójwymiarowego szumu (gęstość, światło z góry i z boku, żar),
// a w grze tylko obracany, rozdmuchiwany i "wyżerany" od brzegów. Brzegi miękną też tam, gdzie kłąb dotyka ziemi i ścian.
(function (G) {
  'use strict';
  const GRA = G.GRA, KL = 200, los = Math.random, R = (s) => (los() - 0.5) * s;
  let TEX = null;

  // powtarzalny szum 3D: R = zaokrąglone bąble (kalafior), G = gładkie falowanie
  function szum3() {
    const N = 48, l = GRA.losowy(91), d = new Uint8Array(N * N * N * 4), m = (a, n) => ((a % n) + n) % n;
    const babel = (C) => { const P = new Float32Array(C * C * C * 3); for (let i = 0; i < P.length; i++) P[i] = l(); return (x, y, z) => { x *= C; y *= C; z *= C; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let b = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (m(Z + k, C) * C * C + m(Y + j, C) * C + m(X + i, C)) * 3, a = X + i + P[q] - x, e = Y + j + P[q + 1] - y, f = Z + k + P[q + 2] - z, t = a * a + e * e + f * f; if (t < b) b = t; } return 1 - Math.min(1, Math.sqrt(b)); }; };
    const fala = (C) => { const P = new Float32Array(C * C * C); for (let i = 0; i < P.length; i++) P[i] = l(); return (x, y, z) => { x *= C; y *= C; z *= C; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), g = (t) => t * t * t * (t * (t * 6 - 15) + 10), a = g(x - X), b = g(y - Y), c = g(z - Z), v = (i, j, k) => P[m(Z + k, C) * C * C + m(Y + j, C) * C + m(X + i, C)], L = (p, q, t) => p + (q - p) * t; return L(L(L(v(0, 0, 0), v(1, 0, 0), a), L(v(0, 1, 0), v(1, 1, 0), a), b), L(L(v(0, 0, 1), v(1, 0, 1), a), L(v(0, 1, 1), v(1, 1, 1), a), b), c); }; };
    const A = babel(4), B = babel(9), F = fala(4), H = fala(9);
    for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const a = x / N, b = y / N, c = z / N; d[i] = (A(a, b, c) * 0.68 + B(a, b, c) * 0.32) * 255; d[i + 1] = (F(a, b, c) * 0.65 + H(a, b, c) * 0.35) * 255; d[i + 3] = 255; }
    const t = new THREE.Data3DTexture(d, N, N, N); t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  // cztery różne kłęby po 512 pikseli: R = grubość, G = światło z góry, B = światło z prawej, A = żar w środku
  GRA.klebyTekstura = (ren) => {
    if (TEX) return TEX; const s = szum3(), W = 1024, rt = new THREE.WebGLRenderTarget(W, W, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: { s: { value: s }, z: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `precision highp sampler3D; uniform sampler3D s; uniform vec4 z; varying vec2 u;
float g(vec3 p){ vec3 q = p + (textureLod(s, p * 0.21 + z.xyz, 0.0).g - 0.5) * 0.36; float r = length(q * vec3(1.0, 1.06, 1.0)); if (r > 1.25) return 0.0; float a = textureLod(s, q * 0.30 + z.xyz, 0.0).r, b = textureLod(s, q * 0.74 + z.yzx, 0.0).r, c = textureLod(s, q * 1.9 + z.zxy, 0.0).r; return clamp((0.60 - r + (a - 0.42) * 0.95 + (b - 0.45) * 0.42 + (c - 0.45) * 0.17) * 3.2, 0.0, 1.0); }
float cien(vec3 p, vec3 k){ float su = 0.0; for (int i = 1; i <= 5; i++) su += g(p + k * float(i) * float(i) * 0.034); return exp(-su * 0.62); }
void main(){ float T = 1.0, lg = 0.0, lp = 0.0, za = 0.0, w = 0.0; float o = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 0.055;
 for (int i = 0; i < 40; i++) { vec3 p = vec3(u * 1.12, 1.1 - o - float(i) * 0.055); float d = g(p); if (d > 0.004) { float a = 1.0 - exp(-d * 0.24), q = T * a; lg += q * cien(p, vec3(0.15, 0.98, 0.12)); lp += q * cien(p, vec3(0.98, 0.0, 0.2)); za += q * clamp(d * 0.55 + textureLod(s, p * 0.5 + z.zxy, 0.0).g * 0.75 - 0.12, 0.0, 1.0); w += q; T *= 1.0 - a; if (T < 0.01) break; } }
 float br = smoothstep(1.0, 0.80, length(u)); w += 0.004; gl_FragColor = vec4((1.0 - T) * br, (lg + 0.003) / w, (lp + 0.002) / w, (za + 0.001) / w); }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), sc = new THREE.Scene(), k = new THREE.Camera(), st = ren.getRenderTarget(), ac = ren.autoClear; q.frustumCulled = false; sc.add(q); ren.autoClear = false;
    for (let i = 0; i < 4; i++) { rt.viewport.set((i % 2) * W / 2, (i >> 1) * W / 2, W / 2, W / 2); m.uniforms.z.value.set(i * 0.37 + 0.11, i * 0.61 + 0.27, i * 0.23 + 0.71, 0); ren.setRenderTarget(rt); ren.render(sc, k); }
    ren.setRenderTarget(st); ren.autoClear = ac; q.geometry.dispose(); m.dispose(); GRA.szum3D = s; /* korzysta z niego też pożar */ return (TEX = rt.texture);
  };

  // barwa żaru: od ciemnej czerwieni po prawie białą; szum z wygładzonym przejściem między pikselami tekstury (bez kwadratów)
  GRA.GLSL_ZAR = 'vec3 zar(float h){ vec3 c = mix(vec3(0.16, 0.012, 0.0), vec3(0.86, 0.17, 0.015), smoothstep(0.0, 0.30, h)); c = mix(c, vec3(1.0, 0.46, 0.06), smoothstep(0.22, 0.50, h)); c = mix(c, vec3(1.0, 0.76, 0.27), smoothstep(0.45, 0.75, h)); return mix(c, vec3(1.0, 0.96, 0.80), smoothstep(0.72, 1.0, h)); }\n';
  GRA.GLSL_SZUM = 'vec4 sz(vec2 v){ v = v * 256.0 - 0.5; vec2 i = floor(v), f = v - i; f = f * f * (3.0 - 2.0 * f); return textureLod(szumT, (i + f + 0.5) / 256.0, 0.0); }\n';

  const VK = `attribute vec4 iP; attribute vec4 iD; attribute vec4 iK; attribute vec4 iE; attribute vec4 iW; varying vec2 u; varying vec4 k; varying vec4 d; varying vec4 e; varying vec3 sw; varying float t; varying vec2 ob; varying vec4 wn; varying vec2 wd;
void main(){ u = position.xy * 2.0; k = iK; d = iD; e = iE; t = iP.w; vec3 pr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), go = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float od = distance(iP.xyz, cameraPosition), s = min(iD.x, od * 0.9), c = cos(iD.y), n = sin(iD.y); ob = vec2(c, n);
 vec2 p = vec2(c * position.x - n * position.y, n * position.x + c * position.y); k.a *= smoothstep(0.25, 1.4, od); sw = iP.xyz + (pr * p.x + go * p.y) * s; wn = vec4(cos(iW.x), sin(iW.x), cos(iW.z), sin(iW.z)); wd = iW.yw; gl_Position = projectionMatrix * viewMatrix * vec4(sw, 1.0); }`;
  const FK = `uniform sampler2D szumT, klT; uniform vec3 slB; varying vec2 u; varying vec4 k; varying vec4 d; varying vec4 e; varying vec3 sw; varying float t; varying vec2 ob; varying vec4 wn; varying vec2 wd;
` + GRA.GLSL_ZAR + `void main(){ float r = length(u); if (r > 1.0) discard;
 // miękkie zanikanie przy ziemi i przy najbliższych ścianach
 float mi = smoothstep(-0.03, e.w, sw.y - e.y) * smoothstep(-0.02, 0.45, dot(sw.xz, wn.xy) - wd.x) * smoothstep(-0.02, 0.45, dot(sw.xz, wn.zw) - wd.y);
 if (t > 2.5) { float a = exp(-r * r * 5.0) * smoothstep(1.0, 0.55, r); float x = atan(u.y, u.x), pr = pow(abs(sin(x * 3.5 + d.w * 40.0) * sin(x * 2.0 + d.w * 17.0)), 5.0) * smoothstep(1.0, 0.1, r) * 0.55; a = min(1.0, a * 1.5 + pr) * k.a * mix(mi, 1.0, 0.35); gl_FragColor = vec4(mix(k.rgb, vec3(1.0, 0.98, 0.92), clamp(a * 1.1, 0.0, 1.0)) * a, a * 0.25); return; }
 vec2 q = (texture2D(szumT, u * 0.055 + d.w * 7.3 + vec2(e.z * 0.030, -e.z * 0.022)).rg - 0.5) * (0.10 + 0.22 * e.x), v = clamp(u * 0.97 + q, -0.985, 0.985) * 0.5 + 0.5; float nr = floor(d.w * 3.999); v = (v + vec2(mod(nr, 2.0), floor(nr * 0.5))) * 0.5;
 vec4 A = texture2D(klT, v, -0.4); float g = A.r * smoothstep(1.0, 0.72, r), a = smoothstep(e.x, e.x + 0.42 + 0.25 * e.x, g) * k.a * mi; if (a < 0.003) discard;
 // światło słońca obrócone razem z kłębem
 vec2 s2 = vec2(ob.x * slB.x + ob.y * slB.y, -ob.y * slB.x + ob.x * slB.y); float L = clamp(0.40 + (A.g - 0.42) * s2.y + (A.b - 0.42) * s2.x + (A.g + A.b - 0.8) * 0.28, 0.0, 1.0);
 vec3 dym = k.rgb * (0.42 + 1.25 * L); float h = d.z; dym += vec3(0.50, 0.13, 0.02) * h * (1.0 - h) * (1.0 - L) * 1.6;
 float H = clamp(h * (0.55 + 1.05 * A.a) + (A.a - 0.62) * 0.55 * smoothstep(0.0, 0.25, h) - (1.0 - g) * 0.22 * (1.0 - h * 0.6), 0.0, 1.0); /* póki ogień gorący, brzegi kłębów świecą zamiast robić czarne obwódki */ H = max(H, 0.36 * smoothstep(0.30, 0.75, h)); float o = smoothstep(0.05, 0.34, H); vec3 c = mix(dym, zar(H) * (1.0 + 0.10 * L), o);
 c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 190.0; gl_FragColor = vec4(max(c, 0.0) * a, a * mix(1.0, 0.72, o)); }`;

  GRA.Kleby = class {
    constructor(sc) {
      const g = (this.g = new THREE.InstancedBufferGeometry()), q = new THREE.PlaneGeometry(1, 1), at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(KL * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; g.index = q.index; g.setAttribute('position', q.attributes.position);
      this.A = ['iP', 'iD', 'iK', 'iE', 'iW'].map(at); g.instanceCount = 1; this.s = Array.from({ length: KL }, () => ({ t: 0 })); this.n = 0; this.L = [];
      this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VK, fragmentShader: FK, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { szumT: GRA.swiatloU.szumT, klT: { value: TEX }, slB: { value: new THREE.Vector3(0.4, 1, 0) } } })); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; sc.add(this.m);
    }
    // typ: 0 ogień przechodzący w dym, 1 dym, 3 błysk; og: ile sekund się żarzy; o: { dno, sc: [kąt, odległość, kąt, odległość] }
    daj(typ, x, y, z, vx, vy, vz, r, r2, zycie, kol, alfa, opor, op, og, o) { const s = this.s[(this.n = (this.n + 1) % KL)]; Object.assign(s, { typ, t: zycie, z: zycie, x, y, z0: z, vx, vy, vz, r, r2, a: alfa, o: opor || 0, op: op || 0, og: og === undefined ? (typ ? 0 : zycie * 0.8) : og, w: R(typ > 2 ? 0 : 0.7), ob: los() * 6.28, zi: los(), k: kol, dno: o ? o.dno : -99, sc: o ? o.sc : null, unos: o ? o.unos || 0 : 0 }); return s; }
    krok(dt, kam) {
      const L = this.L; L.length = 0; for (const s of this.s) { if (s.t <= 0) continue; if (s.op > 0) { s.op -= dt; continue; } s.t -= dt; if (s.t <= 0) continue; const p = Math.exp(-s.o * dt), wi = s.z - s.t; s.vx *= p; s.vz *= p; s.vy = s.vy * p + s.unos * dt * Math.min(1, wi * 3); s.x += s.vx * dt; s.y += s.vy * dt; s.z0 += s.vz * dt; s.ob += s.w * dt * Math.exp(-wi); if (kam) { const a = s.x - kam.x, b = s.y - kam.y, c = s.z0 - kam.z; s.d = a * a + b * b + c * c; } L.push(s); }
      const n = L.length; this.m.visible = n > 0; if (!n) return; if (kam) L.sort((a, b) => b.d - a.d); /* od najdalszych: gęsty dym zasłania to, co za nim */ const [P, D, K, E, W] = this.A.map((a) => a.array);
      for (let i = 0, j = 0; i < n; i++, j += 4) {
        const s = L[i], w = 1 - s.t / s.z, wi = s.z - s.t, typ = s.typ, f = typ > 2; P[j] = s.x; P[j + 1] = s.y; P[j + 2] = s.z0; P[j + 3] = typ; const sz = s.r + (s.r2 - s.r) * (f ? w : 0.74 * (1 - Math.exp(-wi * (s.og ? 6.5 : 2.6))) + 0.26 * w);
        D[j] = sz; D[j + 1] = s.ob; D[j + 2] = s.og > 0 ? Math.pow(Math.max(0, 1 - wi / s.og), 0.8) : 0; D[j + 3] = s.zi; K[j] = s.k[0]; K[j + 1] = s.k[1]; K[j + 2] = s.k[2]; K[j + 3] = s.a * (f ? (1 - w) * (1 - w) : Math.min(1, wi * (s.og ? 30 : 6)) * Math.min(1, (1 - w) * 2.2)); E[j] = f ? 0 : 0.02 + 0.50 * Math.pow(w, 1.25); E[j + 1] = s.dno; E[j + 2] = wi; E[j + 3] = Math.min(0.6, sz * 0.28);
        if (s.sc) { W[j] = s.sc[0]; W[j + 1] = s.sc[1]; W[j + 2] = s.sc[2]; W[j + 3] = s.sc[3]; } else { W[j] = W[j + 2] = 0; W[j + 1] = W[j + 3] = -1e4; }
      }
      this.g.instanceCount = n; for (const a of this.A) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
      if (kam && kam.wBok) this.m.material.uniforms.slB.value.copy(kam.wBok);
    }
    czysc() { for (const s of this.s) s.t = 0; this.m.visible = false; }
    usun(sc) { sc.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
  };
})(window);
