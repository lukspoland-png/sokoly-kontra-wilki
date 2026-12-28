// ROZBŁYSKI I SNOPY (złota godzina): smugi światła wychodzące zza przeszkód, odblaski w obiektywie i delikatna poświata.
// Wszystko liczy się na obrazku o szerokości ćwierci ekranu i tylko wtedy, gdy słońce jest w kadrze albo tuż obok, więc zwykle nie kosztuje nic.
// Co zasłania słońce, widać wprost z obrazu: jasne niebo przepuszcza światło, a dom, drzewo czy ciemna chmura nie.
(function (G) {
  'use strict';
  const GRA = G.GRA, U = GRA.swiatloU, V2 = () => new THREE.Vector2(), P = new THREE.Vector3();
  const WIERZ = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const mat = (fr, uni, bl, we) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: bl || THREE.NoBlending, transparent: !!bl, uniforms: uni, vertexShader: we || WIERZ, fragmentShader: fr });
  // odblaski w obiektywie: s = słońce na ekranie, asp = proporcje, moc = ile tarczy widać. Rząd plamek po linii słońce - środek ekranu, promienie wokół tarczy i cienka pozioma smuga.
  const FLARA = `uniform vec2 slo; uniform float asp; float kr(vec2 p, vec2 o, float r, float m){ float d = length(p - o) / r; return smoothstep(1.0, m, d) * (0.45 + 0.55 * smoothstep(0.2, 0.95, d)); }
 vec3 flara(vec2 u, float moc){ vec2 A = vec2(asp, 1.0), p = (u - 0.5) * A, s = (slo - 0.5) * A, q = p - s; float d = length(q), a = atan(q.y, q.x); vec3 c = vec3(0.0);
  c += vec3(1.0, 0.45, 0.16) * kr(p, -s * 0.36, 0.050, 0.86) * 0.085; c += vec3(0.35, 0.85, 0.55) * kr(p, -s * 0.62, 0.028, 0.80) * 0.095; c += vec3(1.0, 0.62, 0.25) * kr(p, s * 0.42, 0.020, 0.75) * 0.10; c += vec3(0.45, 0.55, 1.0) * kr(p, -s * 1.02, 0.095, 0.93) * 0.055; c += vec3(1.0, 0.72, 0.35) * kr(p, -s * 1.42, 0.044, 0.84) * 0.070;
  float g = abs(d - 0.40); c += vec3(0.95, 0.55, 0.30) * smoothstep(0.030, 0.0, g) * 0.030 + vec3(0.40, 0.60, 0.90) * smoothstep(0.024, 0.0, abs(d - 0.425)) * 0.024;
  float pr = pow(abs(cos(a * 3.0 + 0.35)), 26.0) + 0.55 * pow(abs(cos(a * 4.0 + 1.1)), 44.0); c += vec3(1.0, 0.74, 0.42) * pr * exp(-d * 9.0) * 0.26; c += vec3(1.0, 0.70, 0.40) * exp(-abs(q.y) * 75.0 - abs(q.x) * 2.6) * 0.13; return c * moc; }\n`;
  let Q = null, S = null, K = null, B = null, wid = 0, celW = 0, nr = 0;
  function zrob() {
    S = new THREE.Scene(); K = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); Q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); Q.frustumCulled = false; S.add(Q); const t = () => ({ value: null }), w = { slo: { value: V2() }, asp: { value: 1.78 } };
    B = { w, r: [],
      // jasne miejsca (rgb) i odsłonięte niebo koło słońca (a)
      mas: mat('uniform sampler2D t; uniform vec2 k, slo; uniform float s, asp; varying vec2 u; void main(){ vec2 v = u * s; vec3 a = texture2D(t, v + k * vec2(-1.0, -1.0)).rgb, b = texture2D(t, v + k * vec2(1.0, -1.0)).rgb, c = texture2D(t, v + k * vec2(-1.0, 1.0)).rgb, d = texture2D(t, v + k).rgb, e = (a + b + c + d) * 0.25; float j = max(e.r, max(e.g, e.b)), l = dot(e, vec3(0.35, 0.5, 0.15)); vec2 q = (u - slo) * vec2(asp, 1.0); gl_FragColor = vec4(e * smoothstep(0.78, 1.0, j), smoothstep(0.62, 0.95, l) * exp(-dot(q, q) * 3.2)); }', Object.assign({ t: t(), k: { value: V2() }, s: { value: 1 } }, w)),
      // rozmycie w stronę słońca: dwa przejścia po 10 próbek dają gładką smugę
      smu: mat('uniform sampler2D t; uniform vec2 slo; uniform float dl; varying vec2 u; void main(){ vec2 k = (slo - u) * dl / 10.0, v = u; vec4 c = vec4(0.0); float w = 1.0, s = 0.0; for (int i = 0; i < 10; i++) { vec2 g = step(vec2(0.0), v) * step(v, vec2(1.0)); c.a += texture2D(t, v).a * w * g.x * g.y; s += w; w *= 0.93; v += k; } c.a /= s; c.rgb = texture2D(t, u).rgb; gl_FragColor = c; }', Object.assign({ t: t(), dl: { value: 0.6 } }, w)),
      roz: mat('uniform sampler2D t; uniform vec2 k; varying vec2 u; void main(){ vec3 c = texture2D(t, u).rgb * 0.227; c += (texture2D(t, u + k * 1.385).rgb + texture2D(t, u - k * 1.385).rgb) * 0.316; c += (texture2D(t, u + k * 3.231).rgb + texture2D(t, u - k * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }', { t: t(), k: { value: V2() } }),
      // suma: smugi + poświata + odblaski. Widoczność tarczy liczona raz, w wierzchołkach, z kilku miejsc wokół słońca
      sum: mat(FLARA + 'uniform sampler2D sm, po; uniform float mS, mP, mF, czas; varying vec2 u; varying float wi; void main(){ vec2 q = (u - slo) * vec2(asp, 1.0); float d = length(q), r = texture2D(sm, u).a, a = atan(q.y, q.x) * 9.0; r = r * (1.3 - 0.3 * r) * (0.62 + 0.38 * sin(a + sin(a * 1.7 + czas * 0.11) * 1.6 + czas * 0.07) * sin(a * 2.3 - czas * 0.05)); vec3 c = vec3(1.0, 0.66, 0.32) * r * mS * (0.35 + 0.65 * exp(-d * 1.6)) + texture2D(po, u).rgb * mP; gl_FragColor = vec4(c + flara(u, wi * mF), 1.0); }', Object.assign({ sm: t(), po: t(), ma: t(), mS: { value: 0.5 }, mP: { value: 0.2 }, mF: { value: 1 }, czas: U.czas }, w), null,
        'uniform sampler2D ma; uniform vec2 slo; uniform float asp; varying vec2 u; varying float wi; void main(){ u = uv; float s = 0.0; for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = 0.004 + 0.0018 * float(i); vec2 v = slo + vec2(cos(a) / asp, sin(a)) * r; s += textureLod(ma, clamp(v, 0.002, 0.998), 0.0).a; } vec2 e = max(vec2(0.0), max(-slo, slo - 1.0)); wi = smoothstep(0.15, 0.85, s / 12.0) * smoothstep(0.10, 0.0, max(e.x, e.y)); gl_Position = vec4(position.xy, 0.0, 1.0); }'),
      // Niska i telefon: same odblaski, bez kopiowania obrazu; to, czy słońce widać, sprawdza procesor
      sam: mat(FLARA + 'uniform float moc; varying vec2 u; void main(){ vec2 q = (u - slo) * vec2(asp, 1.0); gl_FragColor = vec4(flara(u, moc) + vec3(1.0, 0.62, 0.30) * exp(-length(q) * 5.0) * 0.20 * moc, 1.0); }', Object.assign({ moc: { value: 0 } }, w), THREE.AdditiveBlending) };
  }
  const idz = (ren, m, c) => { Q.material = m; ren.setRenderTarget(c); ren.render(S, K); };
  // karta dostaje te shadery przy wczytywaniu, a nie przy pierwszym spojrzeniu w słońce
  GRA.rozblyskiSzykuj = (ren, lekko) => { if (!B) zrob(); const s = new THREE.Scene(); s.add(new THREE.Mesh(Q.geometry, B.sam)); if (lekko) return ren.compileAsync(s, K); const a = GRA.obraz.szykuj(); const t = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), z = new THREE.Scene(); for (const m of [B.mas, B.smu, B.roz, B.sum]) z.add(new THREE.Mesh(Q.geometry, m)); ren.setRenderTarget(t); const b = ren.compileAsync(z, K); ren.setRenderTarget(null); return Promise.all([a, b]).then(() => t.dispose()); };
  // o: { lekko, skala, flara: 0..1, slab: 0..1 (luneta), widac: funkcja sprawdzająca przeszkody }
  GRA.rozblyski = (ren, kam, o) => {
    if (!B) zrob(); P.copy(kam.position).addScaledVector(U.slK.value, 100).project(kam); const z = P.z < 1 && P.z > -1, x = P.x * 0.5 + 0.5, y = P.y * 0.5 + 0.5, brzeg = Math.max(-x, x - 1, (-y) * 0.8, (y - 1) * 0.8), sila = z ? GRA.clamp(1 - brzeg / 0.55, 0, 1) : 0; GRA.rozblyski.sila = sila; if (sila <= 0) { wid = 0; return null; }
    B.w.slo.value.set(x, y); B.w.asp.value = kam.aspect; const sl = o.slab;
    if (o.lekko) { if (nr++ % 4 === 0) celW = o.widac ? o.widac() : 1; wid += (celW * U.slV.value - wid) * 0.2; const m = wid * o.flara * sl * GRA.clamp(1 - brzeg / 0.1, 0, 1); if (m < 0.02) return; B.sam.uniforms.moc.value = m; idz(ren, B.sam, null); return; }
    const w = ren.domElement.width, h = ren.domElement.height; if (!w || !h) return;
    if (B.W !== w || B.H !== h) { B.W = w; B.H = h; for (const r of B.r) r.dispose(); const T = (d) => new THREE.WebGLRenderTarget(Math.max(1, (w / d) | 0), Math.max(1, (h / d) | 0), { depthBuffer: false }); B.r = [T(4), T(4), T(4), T(12), T(12), T(4)]; }
    const R = B.r, moc = sila * (0.25 + 0.75 * U.slV.value); B.mas.uniforms.t.value = GRA.obraz.kopia(); B.mas.uniforms.s.value = o.skala || 1; B.mas.uniforms.k.value.set(1 / w, 1 / h); idz(ren, B.mas, R[0]);
    B.smu.uniforms.t.value = R[0].texture; B.smu.uniforms.dl.value = 0.72; idz(ren, B.smu, R[1]); B.smu.uniforms.t.value = R[1].texture; B.smu.uniforms.dl.value = 0.085; idz(ren, B.smu, R[2]);
    B.roz.uniforms.t.value = R[0].texture; B.roz.uniforms.k.value.set(1 / R[0].width, 1 / R[0].height); idz(ren, B.roz, R[3]); B.roz.uniforms.t.value = R[3].texture; B.roz.uniforms.k.value.set(1.4 / R[3].width, 0); idz(ren, B.roz, R[4]); B.roz.uniforms.t.value = R[4].texture; B.roz.uniforms.k.value.set(0, 1.4 / R[3].height); idz(ren, B.roz, R[3]);
    const s = B.sum.uniforms; s.sm.value = R[2].texture; s.po.value = R[3].texture; s.ma.value = R[0].texture; s.mS.value = 0.36 * moc * sl; s.mP.value = 0.11 * sila * sl; s.mF.value = o.flara * sl * U.slV.value; idz(ren, B.sum, R[5]); return R[5].texture; // dokłada je js/obraz.js razem z wygładzaniem krawędzi
  };
})(window);
