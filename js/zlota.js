// ZŁOTA GODZINA: niebo z wolumetrycznymi chmurami, ich cienie na ziemi, snopy światła, rozbłyski i kinowa tonacja.
// Jedno pole chmur (powtarzalne co L) służy do wszystkiego, więc cień na ziemi, zasłonięte słońce i odbicie w wodzie zawsze do siebie pasują.
// Chmury są liczone naprawdę w trzech wymiarach (promień po promieniu), ale nie co klatkę: karta maluje panoramę nieba po małym kawałku,
// a w tym czasie widać dwie poprzednie panoramy, przesuwane z wiatrem i płynnie przechodzące jedna w drugą.
(function (G) {
  'use strict';
  const GRA = G.GRA, U = GRA.swiatloU, V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z), V4 = () => new THREE.Vector4();
  // L: co ile powtarza się pole chmur, SK: ile jednostek nieba przypada na metr mapy, PAR: jak mocno niebo przesuwa się, gdy gracz idzie, H0 i GR: spód i grubość warstwy
  const L = 8192, SK = 12, PAR = 6, H0 = 1350, GR = 1750, HM = H0 + 420, WIATR = [25, 11], WW = 512;
  // panorama: szerokość, wysokość, kroki wzdłuż promienia, kroki do słońca, co ile sekund nowa
  const JAK = { telO: [768, 192, 26, 4, 60], tel: [1024, 256, 30, 4, 45], niska: [1536, 384, 34, 4, 26], srednia: [3072, 768, 64, 5, 30], wysoka: [4096, 1024, 64, 6, 14], ultra: [5120, 1280, 96, 7, 10] };
  Object.assign(U, { chT: { value: null }, chS: { value: SK / L }, chO: { value: V2(0, 0) }, slV: { value: 1 }, slH: { value: V2(0, 1) }, mgC: { value: V3(0.9, 0.7, 0.5) }, mgZ: { value: V3(0.6, 0.62, 0.7) }, slM: { value: V3(3, 2, 1) }, heG: { value: V3(1, 1, 1) }, heD: { value: V3(1, 1, 1) }, macC: { value: new THREE.Matrix4() }, mapC: { value: null }, sweK: { value: 0 } });

  // ---------------------------------------------------------------- wspólne kawałki shaderów
  // cień chmury w miejscu p: punkt zjeżdża wzdłuż promienia słońca do ziemi i pyta mapę cieni chmur
  GRA.GL_CHMURA = 'uniform sampler2D chT; uniform float chS; uniform vec2 chO; float chmura(vec3 p){ return textureLod(chT, (p.xz - slK.xz * (p.y / slK.y)) * chS + chO, 0.0).r; }\n';
  // barwa mgiełki w danym kierunku (już w barwach ekranu): ciepła od strony słońca, chłodna po przeciwnej
  GRA.GL_MGLA = 'uniform vec3 mgC, mgZ; uniform vec2 slH; uniform float slV; vec3 mglaK(vec3 d){ float w = 0.5 + 0.5 * dot(d.xz, slH) / max(length(d.xz), 0.001); float s = max(dot(d, slK), 0.0); s *= s; s *= s; return mix(mgZ, mgC, w * w) + vec3(0.16, 0.085, 0.02) * (s + s * s * s) * (0.25 + 0.75 * slV); }\n';
  // Ultra: światło w powietrzu liczone krok po kroku wzdłuż promienia wzroku; tam, gdzie słońce zasłania budynek, drzewo albo chmura, powietrze zostaje ciemne
  GRA.GL_SNOP = `uniform highp sampler2DShadow mapC; uniform mat4 macC; vec3 snop(vec3 d, float dl){ float l = min(dl, 70.0), k = l / 14.0, s = k * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), o = 0.0; for (int i = 0; i < 14; i++) { vec3 p = cameraPosition + d * s; vec4 q = macC * vec4(p, 1.0); o += textureLod(mapC, vec3(q.xy, min(q.z - 0.0008, 0.999)), 0.0) * chmura(p) * exp(-max(p.y, 0.0) * 0.045); s += k; } float c = max(dot(d, slK), 0.0); return vec3(1.0, 0.66, 0.34) * (o / 14.0) * (1.0 - exp(-l * 0.030)) * (0.05 + 0.20 * c * c + 0.30 * pow(c, 8.0)); }`;
  // tonacja filmowa: krzywa ACES (ta sama co w reszcie gry), chłodniejsze cienie, cieplejsze światła, odrobinę więcej kontrastu
  GRA.GL_TON = `vec3 tonZ(vec3 c){ c *= 1.75; c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); c = clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
 float l = dot(c, vec3(0.30, 0.59, 0.11)), k = smoothstep(0.0, 0.42, l); return clamp(mix(vec3(l), c, 1.10) * mix(vec3(0.98, 1.0, 1.05), vec3(1.05, 1.0, 0.93), k), 0.0, 1.0); }\n`;
  const SRGB = (GRA.GL_EKRAN = 'vec3 naEkran(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(0.41666)) - 0.055, step(0.0031308, c)); }\n');
  // czyste niebo bez chmur: granat w górze, brzoskwiniowy pas nad horyzontem, żar dookoła słońca
  const TLO = `uniform vec3 slK; vec3 tlo(vec3 d){ float y = max(d.y, 0.0), s = max(dot(d, slK), 0.0), w = 0.5 + 0.5 * dot(d.xz, slK.xz) / max(length(d.xz) * length(slK.xz), 0.001); w *= w;
 vec3 g = mix(vec3(0.050, 0.092, 0.190), vec3(0.070, 0.115, 0.205), w), h = mix(vec3(0.36, 0.27, 0.30), vec3(0.98, 0.50, 0.20), w), m = mix(vec3(0.155, 0.185, 0.270), vec3(0.44, 0.34, 0.27), w); vec3 c = mix(h, m, 1.0 - exp(-y * 8.0)); c = mix(c, g, 1.0 - exp(-y * 2.3));
 float s2 = s * s, s8 = s2 * s2 * s2 * s2, s64 = pow(s8, 8.0); return c + vec3(0.42, 0.22, 0.075) * s8 * 0.20 + vec3(1.0, 0.60, 0.26) * s64 * 0.30 + vec3(1.0, 0.72, 0.42) * pow(s64, 9.0) * 2.0; }\n`;
  // panorama <-> kierunek: poziomo dookoła, pionowo gęściej przy horyzoncie
  const UKL = 'const float PI2_ = 6.28318530718, PIP = 1.57079632679; vec2 doP(vec3 d){ return vec2(atan(d.z, d.x) / PI2_, pow(asin(clamp(d.y, 0.0, 1.0)) / PIP, 0.625)); }\nvec3 zP(vec2 u){ float e = pow(u.y, 1.6) * PIP, a = u.x * PI2_, c = cos(e); return vec3(cos(a) * c, sin(e), sin(a) * c); }\n';

  // ---------------------------------------------------------------- szum: kłęby (R), postrzępienie (G) w kostce 64x64x64, powtarzalne na wszystkich ścianach
  const LOS = 'vec3 los3(vec3 p, float f){ ivec3 m = ivec3(int(f + 0.5)), i3 = ivec3(floor(p + 0.5)); i3 = ((i3 % m) + m) % m; uvec3 q = uvec3(i3) * uvec3(1597334673U, 3812015801U, 2798796415U); uint n = (q.x ^ q.y ^ q.z) * 1597334673U; uvec3 r = n * uvec3(1597334673U, 3812015801U, 2798796415U); return vec3(r) * (1.0 / 4294967295.0); }\n';
  const SZUM = LOS + `uniform float z; varying vec2 u;
 float kom(vec3 p, float f){ p *= f; vec3 i = floor(p), c = fract(p); float m = 1.0; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int k = -1; k < 2; k++) { vec3 o = vec3(float(x), float(y), float(k)), r = o + los3(i + o, f) - c; m = min(m, dot(r, r)); } return 1.0 - sqrt(m); }
 float per(vec3 p, float f){ p *= f;  vec3 i = floor(p), c = fract(p), w = c * c * c * (c * (c * 6.0 - 15.0) + 10.0); float s = 0.0; for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1)), g = los3(i + o + 19.0, f) * 2.0 - 1.0, q = mix(1.0 - w, w, o); s += dot(g, c - o) * q.x * q.y * q.z; } return s; }
 void main(){ vec3 p = vec3(u, z); float w1 = kom(p, 4.0) * 0.62 + kom(p, 8.0) * 0.26 + kom(p, 16.0) * 0.12, pe = clamp(0.5 + per(p, 4.0) * 0.72 + per(p, 8.0) * 0.36 + per(p, 16.0) * 0.18, 0.0, 1.0), k = clamp((pe - (w1 - 1.0)) / (2.0 - w1), 0.0, 1.0); k = clamp((k - 0.38) / 0.52, 0.0, 1.0);
  float d = kom(p + 0.37, 6.0) * 0.55 + kom(p + 0.11, 12.0) * 0.30 + kom(p, 24.0) * 0.15; gl_FragColor = vec4(k, clamp((d - 0.25) / 0.62, 0.0, 1.0), 0.0, 1.0); }`;
  // plan pogody z lotu ptaka: R = ile chmur, G = jak wysoko rosną
  const PLAN = LOS + `varying vec2 u; float w(vec2 p, float f, float z){ p *= f; vec2 i = floor(p), c = fract(p); c = c * c * (3.0 - 2.0 * c); float a = los3(vec3(i, z), f).x, b = los3(vec3(i + vec2(1.0, 0.0), z), f).x, d = los3(vec3(i + vec2(0.0, 1.0), z), f).x, e = los3(vec3(i + 1.0, z), f).x; return mix(mix(a, b, c.x), mix(d, e, c.x), c.y); }
 void main(){ vec2 k = u * 6.2831853, v = vec2(u.x - u.y, u.x + u.y) + vec2(sin(k.y * 2.0 + 0.7) * 0.050 + sin(k.y * 5.0 + k.x * 2.0) * 0.020, sin(k.x * 2.0 + 2.1) * 0.050 + sin(k.x * 5.0 - k.y * 3.0 + 1.0) * 0.020); /* skręt łamie proste linie kratki; całe obroty zostawiają powtarzalność */ float a = w(v, 5.0, 1.0) * 0.50 + w(v, 9.0, 2.0) * 0.32 + w(v, 19.0, 3.0) * 0.18, b = w(v, 4.0, 4.0) * 0.7 + w(v, 8.0, 5.0) * 0.3; float c = smoothstep(0.35, 0.58, a); gl_FragColor = vec4(c * 0.86, clamp(smoothstep(0.28, 0.68, b) * (0.30 + 0.70 * smoothstep(0.42, 0.64, a)), 0.0, 1.0), 0.0, 1.0); }`;

  // ---------------------------------------------------------------- gęstość chmury w punkcie i droga światła
  const POLE = `uniform highp sampler3D szT; uniform sampler2D plT; const float L_ = ${L}.0, H0_ = ${H0}.0, GR_ = ${GR}.0, RZ = 90000.0;
 float na(float h, vec3 d){ float a = (d.x * d.x + d.z * d.z) / (2.0 * RZ); return 2.0 * h / (d.y + sqrt(d.y * d.y + 4.0 * a * h)); }
 float gest(vec3 X, float h, float dok){ if (h <= 0.0 || h >= 1.0) return 0.0; vec2 w = textureLod(plT, X.xz / L_, 0.0).rg; if (w.r < 0.02) return 0.0; float top = mix(0.20, 1.0, w.g), g = smoothstep(0.0, 0.05, h) * smoothstep(top, top * 0.35, h); if (g <= 0.0) return 0.0;
  float n = textureLod(szT, X / 2048.0, 0.0).r * 0.60 + textureLod(szT, X / 1365.333, 0.0).g * 0.40, d = clamp((n * g - (1.0 - w.r)) / w.r, 0.0, 1.0);
  if (d > 0.0 && dok > 0.0) { float e = textureLod(szT, X / 409.6, 0.0).g * 0.65 + textureLod(szT, X / 186.182, 0.0).g * 0.35 * step(0.9, dok) + 0.175 * step(dok, 0.9); e = mix(1.0 - e, e, clamp(h * 6.0, 0.0, 1.0)); d = clamp((d - (1.0 - e) * 0.55 * dok * (1.0 - d)) / 0.62, 0.0, 1.0); } return d * mix(0.6, 1.3, h); }\n`;
  // mapa cieni chmur: dla każdego miejsca na ziemi ile słońca przechodzi przez całą warstwę
  const CIEN = POLE + `uniform vec3 slK; varying vec2 u; void main(){ vec3 X = vec3(u.x * L_, 0.0, u.y * L_); float a = na(H0_, slK), b = na(H0_ + GR_, slK), k = (b - a) / 56.0, o = 0.0, kr = (1.0 - slK.y * slK.y) / (2.0 * RZ); for (int i = 0; i < 56; i++) { float s = a + (float(i) + 0.5) * k; vec3 P = X + slK * s; P.y += kr * s * s; o += gest(P, (P.y - H0_) / GR_, 0.6) * k; } float t = exp(-o * 0.0075); gl_FragColor = vec4(vec3(smoothstep(0.04, 0.80, t)), 1.0); }`;
  // panorama: rgb = gotowe barwy nieba z chmurami (po tonacji, więc na ekranie wystarczy je odczytać), a = ile nieba prześwituje
  const PANO = (n, m) => POLE + TLO + UKL + GRA.GL_TON + SRGB + `uniform vec2 poc; uniform sampler2D ciT; varying vec2 u;
 float hg(float c, float g){ float q = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (q * sqrt(q)); }
 void main(){ vec3 d = zP(u); float a = na(H0_, d), b = na(H0_ + GR_, d), c = dot(d, slK), T = 1.0; vec3 S = vec3(0.0); if (d.y < 0.0) { gl_FragColor = vec4(0.5, 0.4, 0.4, 1.0); return; }
  float k = (b - a) / float(${n}), s = a + k * (0.45 + 0.1 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))), kr = (d.x * d.x + d.z * d.z) / (2.0 * RZ), sr = 0.0, wa = 0.0; bool wew = false; float fz = min(hg(c, 0.78) * 0.30 + hg(c, 0.30) * 0.50 + hg(c, -0.18) * 0.30, 1.45);
  for (int i = 0; i < ${n}; i++) { vec3 X = vec3(poc.x + d.x * s, d.y * s + kr * s * s, poc.y + d.z * s); float h = (X.y - H0_) / GR_, g = gest(X, h, 1.0);
   if (g > 0.001 && !wew && i > 0) { float p = s - k, q = s; for (int j = 0; j < 4; j++) { float m = 0.5 * (p + q); vec3 Y = vec3(poc.x + d.x * m, d.y * m + kr * m * m, poc.y + d.z * m); if (gest(Y, (Y.y - H0_) / GR_, 1.0) > 0.001) q = m; else p = m; } s = q + 0.25 * k; X = vec3(poc.x + d.x * s, d.y * s + kr * s * s, poc.y + d.z * s); h = (X.y - H0_) / GR_; g = gest(X, h, 1.0); } wew = g > 0.001; // dokładny brzeg chmury: bez schodków i bez rastra
   if (g > 0.001) { float o = 0.0, q = 42.0; vec3 P = X; for (int j = 0; j < ${m}; j++) { P += slK * q; o += gest(P, (P.y - H0_) / GR_, j < 2 ? 0.7 : 0.0) * q; q *= 1.75; }
    float e = exp(-o * 0.040) + 0.20 * exp(-o * 0.0080); float pu = 1.0 - 0.80 * exp(-g * 6.0); vec3 J = vec3(2.45, 1.16, 0.44) * e * fz * mix(pu, 1.0, clamp(c * 0.7 + 0.3, 0.0, 1.0)) + mix(vec3(0.034, 0.034, 0.052), vec3(0.082, 0.096, 0.150), h) + vec3(0.030, 0.014, 0.006) * (1.0 - h);
    float t = exp(-g * k * 0.024), w = T * (1.0 - t); S += J * w; sr += s * w; wa += w; T *= t; if (T < 0.012) break; }
   s += k; }
  if (T < 0.012) T = 0.0; float od = wa > 0.0 ? sr / wa : 0.0, mg = 1.0 - exp(-max(od - 2500.0, 0.0) / 15000.0); vec3 tl = tlo(d); S = mix(S, tl * (1.0 - T), mg * 0.86);
  float bl = 0.0, za = min(a, 9000.0) / 18.0; for (int i = 0; i < 18; i++) { float r = (float(i) + 0.5) * za, y = d.y * r; bl += textureLod(ciT, (poc + d.xz * r - slK.xz * (y / slK.y)) / L_, 0.0).r; } bl /= 18.0; /* snopy: słońce wpadające w powietrze pod przerwami w chmurach */
  S += vec3(0.95, 0.53, 0.22) * smoothstep(0.12, 0.85, bl) * (1.0 - exp(-a / 7000.0)) * (0.035 + 0.30 * pow(max(c, 0.0), 5.0)); gl_FragColor = vec4(naEkran(tonZ(tl * T + S)) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0, T); }`;

  // próbka panoramy z chwili, gdy środek był przesunięty o o: kierunek -> punkt na wysokości chmur -> kierunek w tamtej panoramie
  const PROB = UKL + `uniform sampler2D paA, paB; uniform vec2 oA, oB; uniform float paW; vec4 chm(vec3 d){ vec2 q = d.xz / max(d.y, 0.012) * ${HM}.0; vec4 a = textureLod(paA, doP(normalize(vec3(q.x + oA.x, ${HM}.0, q.y + oA.y))), 0.0); if (paW <= 0.0) return a; return mix(a, textureLod(paB, doP(normalize(vec3(q.x + oB.x, ${HM}.0, q.y + oB.y))), 0.0), paW); }\n`;
  const uP = { paA: { value: null }, paB: { value: null }, oA: { value: V2(0, 0) }, oB: { value: V2(0, 0) }, paW: { value: 0 } };

  // ---------------------------------------------------------------- malowanie na teksturach
  const QS = new THREE.Scene(), QK = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), QM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); QM.frustumCulled = false; QS.add(QM);
  const mat = (fr, u, bl) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: bl || THREE.NoBlending, transparent: !!bl, uniforms: u, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; precision highp int;\n' + fr });
  const maluj = (ren, m, cel, w) => { QM.material = m; ren.setRenderTarget(cel, w || 0); ren.render(QS, QK); };
  const cel2 = (w, h, o) => new THREE.WebGLRenderTarget(w, h, Object.assign({ depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }, o));
  let N = null, P = null, stan = null; // N: szum i plan (raz na zawsze), P: trzy panoramy, stan: bieżąca mapa
  const Z = (GRA.zlota = { czas: 0, wl: false });

  // tekstury i shadery; sterownik karty przygotowuje shadery w tle, w czasie gdy pobierają się pliki mapy
  function narzedzia(ren, klucz) {
    const Q = JAK[klucz];
    if (!N) { const a = new THREE.WebGL3DRenderTarget(64, 64, 64, { depthBuffer: false }), b = cel2(256, 256); a.texture.wrapS = a.texture.wrapT = a.texture.wrapR = THREE.RepeatWrapping; a.texture.minFilter = a.texture.magFilter = THREE.LinearFilter; N = { a, b, sz: a.texture, pl: b.texture, mS: mat(SZUM, { z: { value: 0 } }), mP: mat(PLAN, {}), cien: cel2(WW, WW), px: new Uint8Array(WW * WW * 4) }; N.mC = mat(CIEN, { szT: { value: N.sz }, plT: { value: N.pl }, slK: U.slK }); }
    if (!P || P.klucz !== klucz) { if (P) { for (const t of P.t) t.dispose(); P.m.dispose(); } P = { klucz, W: Q[0], H: Q[1], okres: Q[4], t: [0, 1, 2].map(() => cel2(Q[0], Q[1], { wrapT: THREE.ClampToEdgeWrapping })), m: mat(PANO(Q[2], Q[3]), { szT: { value: N.sz }, plT: { value: N.pl }, slK: U.slK, ciT: { value: N.cien.texture }, poc: { value: V2(0, 0) } }) }; }
    robOdbicie(ren);
  }
  Z.szykuj = (ren, klucz) => { narzedzia(ren, klucz); const s = new THREE.Scene(); for (const m of [N.mS, N.mP, N.mC, P.m, mOD]) { const q = new THREE.Mesh(QM.geometry, m); q.frustumCulled = false; s.add(q); } ren.setRenderTarget(N.b); const c = ren.compileAsync(s, QK); ren.setRenderTarget(null); return c; };
  Z.klucz = (jakosc) => (GRA.TEL ? (GRA.TEL.oszczedna ? 'telO' : 'tel') : GRA.ultra ? 'ultra' : jakosc);
  // przygotowanie na raty przy budowie mapy
  Z.przygotuj = function* (ren, mapa, klucz) {
    narzedzia(ren, klucz); Z.wl = true;
    if (!N.gotowe) { for (let i = 0; i < 64; i++) { N.mS.uniforms.z.value = (i + 0.5) / 64; maluj(ren, N.mS, N.a, i); if (i % 16 === 15) { ren.setRenderTarget(null); yield 0; } } maluj(ren, N.mP, N.b); ren.setRenderTarget(null); N.gotowe = true; yield 0; }
    // cienie chmur dla kierunku słońca tej mapy; kopia dla procesora mówi, czy słońce jest akurat zasłonięte
    for (let i = 0; i < 4; i++) { N.cien.scissorTest = true; N.cien.scissor.set(0, i * WW / 4, WW, WW / 4); maluj(ren, N.mC, N.cien); } N.cien.scissorTest = false; ren.setRenderTarget(null); yield 0; ren.readRenderTargetPixels(N.cien, 0, 0, WW, WW, N.px); U.chT.value = N.cien.texture; yield 0;
    stan = { mapa, i: 0, nr: 0, zrob: null }; Z.czas = start(); Z.cx = Z.cz = 0;
    const s = (stan.a = { t: P.t[0], o: srodek(Z.czas) }); P.m.uniforms.poc.value.set(((s.o[0] % L) + L) % L, ((s.o[1] % L) + L) % L); const KW = 512, KH = 64; for (let y = 0; y < P.H; y += KH) { for (let x = 0; x < P.W; x += KW) kawalek(ren, s.t, x, y, KW, KH); ren.setRenderTarget(null); ren.getContext().flush(); yield 0; }
    nastepna(); uP.paA.value = uP.paB.value = s.t.texture; uP.paW.value = 0; Z.krok(ren, 0, null); odbicie(ren); yield 0;
  };
  const kawalek = (ren, t, x, y, w, h) => { t.scissorTest = true; t.scissor.set(x, y, Math.min(w, P.W - x), Math.min(h, P.H - y)); maluj(ren, P.m, t); };
  // środek panoramy w polu chmur: wiatr przesuwa pole, a krok gracza lekko zmienia miejsce, z którego patrzymy
  const srodek = (t) => [(Z.cx || 0) * PAR - WIATR[0] * t, (Z.cz || 0) * PAR - WIATR[1] * t];
  // chwila startowa: słońce świeci przez pierwsze pół minuty z hakiem, a potem przychodzą chmury
  function start() { let naj = 0, w = -1; for (let t = 0; t < 330; t += 3) { let s = 0; for (let k = 0; k < 14; k++) s += slonceW(0, 0, t + k * 3) * (k < 9 ? 1.4 : 0.4); let r = 0; for (const x of [-30, 0, 30]) for (const z of [-20, 0, 20]) r += slonceW(x, z, t + 6); s -= Math.abs(r / 9 - 0.62) * 5; if (s > w) { w = s; naj = t; } } return naj; }
  // ile słońca dociera przez chmury w punkt mapy (x, z na ziemi)
  function slonceW(x, z, t) { const u = ((x * SK - WIATR[0] * t) / L) * WW - 0.5, v = ((z * SK - WIATR[1] * t) / L) * WW - 0.5, a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, w = (i, j) => N.px[((((j % WW) + WW) % WW) * WW + (((i % WW) + WW) % WW)) * 4] / 255; return (w(a, b) * (1 - p) + w(a + 1, b) * p) * (1 - q) + (w(a, b + 1) * (1 - p) + w(a + 1, b + 1) * p) * q; }
  Z.slonce = (x, y, z) => { if (!Z.wl || !N) return 1; const D = U.slK.value; return slonceW(x - (D.x / D.y) * y, z - (D.z / D.y) * y, Z.czas); };
  // kolejna panorama powstaje dla chwili, w której sama zostanie pokazana w całości
  function nastepna() { const t = P.t.find((q) => q !== stan.a.t && (!stan.b || q !== stan.b.t)), cz = Z.czas + (stan.b ? 2 : 1) * P.okres; stan.c = { t, o: srodek(cz), od: Z.czas, x: 0, y: 0 }; }
  Z.krok = (ren, dt, kam) => {
    if (!Z.wl || !stan) return; dt = Math.min(dt, 0.1); Z.czas += dt; if (kam) { Z.cx = kam.position.x; Z.cz = kam.position.z; } const S = srodek(Z.czas), c = stan.c, KW = 64, KH = 16, szt = (P.W / KW) * (P.H / KH);
    U.chO.value.set(((-WIATR[0] * Z.czas) / L) % 1, ((-WIATR[1] * Z.czas) / L) % 1);
    if (dt > 0 && c.y < P.H) { const ma = Math.min(szt, Math.ceil(((Z.czas - c.od) / (P.okres * 0.97)) * szt)), rob = Math.min(ma - (c.y / KH) * (P.W / KW) - c.x / KW, Math.ceil((szt / P.okres / 60) * 4)); if (rob > 0) { P.m.uniforms.poc.value.set(((c.o[0] % L) + L) % L, ((c.o[1] % L) + L) % L); let r = rob; while (r > 0 && c.y < P.H) { const n = Math.min(r, (P.W - c.x) / KW); kawalek(ren, c.t, c.x, c.y, n * KW, KH); r -= n; c.x += n * KW; if (c.x >= P.W) { c.x = 0; c.y += KH; } } ren.setRenderTarget(null); } }
    if (c.y >= P.H && Z.czas - c.od >= P.okres) { if (stan.b) stan.a = stan.b; stan.b = c; stan.t0 = Z.czas; nastepna(); }
    const a = stan.a, b = stan.b; uP.paA.value = a.t.texture; uP.oA.value.set(S[0] - a.o[0], S[1] - a.o[1]); if (b) { uP.paB.value = b.t.texture; uP.oB.value.set(S[0] - b.o[0], S[1] - b.o[1]); let w = Math.min(1, (Z.czas - stan.t0) / P.okres); uP.paW.value = w * w * (3 - 2 * w); } else uP.paW.value = 0;
    // słońce widziane przez gracza: ta sama chmura, która zasłania tarczę na niebie
    const cel = slonceW((Z.cx * PAR) / SK, (Z.cz * PAR) / SK, Z.czas); U.slV.value += (cel - U.slV.value) * (dt ? 1 - Math.exp(-dt * 4) : 1); if (dt && ++stan.nr % 40 === 0) odbicie(ren);
  };
  // mapa cieni słońca dla liści i dla snopów na Ultra
  Z.cien = (sc) => { const d = sc && sc.userData.slonce, S = d && d.castShadow && d.shadow; U.mapC.value = S && S.map ? S.map.depthTexture : null; if (S) U.macC.value.copy(S.matrix); };
  Z.wylacz = () => { Z.wl = false; stan = null; U.mapC.value = null; };

  // ---------------------------------------------------------------- odbicie nieba dla wody, szyb i lakieru: mała panorama z rozmytymi poziomami
  let OD = null, mOD = null;
  function robOdbicie(ren) {
    if (!OD) { OD = cel2(512, 256, { type: ren.extensions.has('EXT_color_buffer_float') || ren.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapT: THREE.ClampToEdgeWrapping }); mOD = mat(PROB + 'varying vec2 u; void main(){ float e = (u.y - 0.5) * 3.14159265, a = u.x * PI2_; vec3 d = vec3(-cos(a) * cos(e), abs(sin(e)), sin(a) * cos(e)); vec3 k = pow(chm(d).rgb, vec3(2.2)); if (u.y < 0.5) k = mix(k, vec3(0.16, 0.13, 0.11), min(1.0, -sin(e) * 6.0)); gl_FragColor = vec4(k, 1.0); }', Object.assign({}, uP)); }
  }
  function odbicie(ren) { maluj(ren, mOD, OD); ren.setRenderTarget(null);
  }
  Z.odbicie = () => OD.texture;

  // ---------------------------------------------------------------- kopuła nieba
  let KOP = null;
  Z.kopula = () => (KOP && KOP.ul === !!GRA.ultra ? KOP : Object.assign((KOP = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: Object.assign({ slK: U.slK, slH: U.slH, slV: U.slV, mgC: U.mgC, mgZ: U.mgZ, chT: U.chT, chS: U.chS, chO: U.chO, mapC: U.mapC, macC: U.macC }, uP), defines: GRA.ultra ? { ULTRA: 1 } : {}, vertexShader: 'varying vec3 d_; void main(){ d_ = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision highp float; uniform vec3 slK;\n' + GRA.GL_MGLA + PROB + '#ifdef ULTRA\n' + GRA.GL_CHMURA + GRA.GL_SNOP + '\n#endif\n' + `varying vec3 d_; void main(){ vec3 d = normalize(d_); vec4 c = chm(d); vec3 k = mix(c.rgb, vec3(1.0, 0.985, 0.93), smoothstep(0.999930, 0.999962, dot(d, slK)) * c.a); if (d.y < 0.4) k = mix(k, mglaK(d), d.y < 0.0 ? 1.0 : exp(-d.y * 13.0) * 0.94);
#ifdef ULTRA
 k += snop(d, 70.0) * (1.0 - k);
#endif
 gl_FragColor = vec4(k + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0, 1.0); }` })), { ul: !!GRA.ultra }));
})(window);
