// ŚWIATŁO: wspólna oprawa materiałów - cieniowanie zakamarków, prawdziwe cienie postaci, zacieki i mech na ścianach,
// mgiełka ze słońcem, odbicia nieba, woda, pyłki w powietrzu i delikatna poświata (tylko Wysoka).
(function (G) {
  'use strict';
  const GRA = G.GRA, v3 = (x, y, z) => new THREE.Vector3(x, y, z), v4 = () => new THREE.Vector4(), C = (r, g, b) => new THREE.Color(r, g, b);
  const LAMPY = 'reflectedLight.indirectDiffuse += diffuseColor.rgb * mix(vec3(0.62, 0.66, 0.70), vec3(0.95, 0.62, 0.34), zL.y) * zL.x * lamS;';
  const maly = (d) => { const t = new THREE.Data3DTexture(new Uint8Array(d), 1, 1, 1); t.needsUpdate = true; return t; };
  // jedne i te same uniformy dla wszystkich materiałów: zmiana mapy nie wymaga przebudowy shaderów
  const U = { aoT: { value: maly([255, 255, 255, 255]) }, aoA: { value: v3() }, aoB: { value: v3(1, 1, 1) }, aoS: { value: 0.6 }, lamS: { value: 1.15 }, lodB: { value: 0 }, cieT: { value: null }, cieS: { value: [v4(), v4(), v4(), v4(), v4(), v4()] }, cieX: { value: v3(1, 0, 0) }, cieY: { value: v3(0, 1, 0) }, slK: { value: v3(0, 1, 0) }, slC: { value: C(1, 1, 1) }, mglaN: { value: 0.3 }, szumT: { value: null }, faleT: { value: null }, nieT: { value: null }, nieO: { value: 0 }, czas: { value: 0 }, ogP: { value: [v4(), v4()] }, ogK: { value: [v3(), v3()] }, wodaC: { value: C(0.1, 0.2, 0.2) } };
  GRA.swiatloU = U;

  // ---------------------------------------------------------------- szum powtarzalny na krawędziach (plamy, zacieki, drobny brud)
  function szum() {
    if (U.szumT.value) return; const N = 256, l = GRA.losowy(77), d = new Uint8Array(N * N * 4), siatka = (fx, fy) => { const t = new Float32Array(fx * fy); for (let i = 0; i < t.length; i++) t[i] = l(); return (x, y) => { const X = (x / N) * fx, Y = (y / N) * fy, a = Math.floor(X), b = Math.floor(Y); let p = X - a, q = Y - b; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); const v = (i, j) => t[((j + fy) % fy) * fx + ((i + fx) % fx)]; return (v(a, b) * (1 - p) + v(a + 1, b) * p) * (1 - q) + (v(a, b + 1) * (1 - p) + v(a + 1, b + 1) * p) * q; }; };
    const fbm = (fx, fy, n) => { const w = []; for (let i = 0; i < n; i++) w.push(siatka(fx << i, fy << i)); return (x, y) => { let s = 0, a = 0.5, m = 0; for (const f of w) { s += f(x, y) * a; m += a; a *= 0.55; } return s / m; }; }, K = [fbm(4, 4, 5), fbm(20, 3, 3), fbm(6, 6, 4), fbm(9, 9, 5)], P = K.map((f) => { const o = new Float32Array(N * N); let a = 9, b = -9; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = (o[y * N + x] = f(x, y)); a = Math.min(a, v); b = Math.max(b, v); } return o.map((v) => (v - a) / (b - a)); });
    for (let i = 0; i < N * N; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = P[k][i] * 255;
    const T = (dt) => { const t = new THREE.DataTexture(dt, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }; U.szumT.value = T(d);
    const f = fbm(8, 8, 4), h = new Float32Array(N * N), n = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = f(x, y); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, q = (a, b) => h[((b + N) % N) * N + ((a + N) % N)]; n[i] = GRA.clamp(128 + (q(x - 1, y) - q(x + 1, y)) * 900, 0, 255); n[i + 1] = GRA.clamp(128 + (q(x, y - 1) - q(x, y + 1)) * 900, 0, 255); n[i + 3] = 255; } U.faleT.value = T(n);
  }

  // ---------------------------------------------------------------- zakamarki: przestrzenna mapa zasłonięcia liczona z brył mapy
  // R = bliskie zasłonięcie (kąty, styki), G = ile nieba dociera w dane miejsce (wnętrza są ciemniejsze)
  function zakamarki(mapa) {
    const g = mapa.granice, k = 0.5, x0 = g.x0 - 6, z0 = g.z0 - 6, y0 = (mapa.dno || 0) - 0.5, nx = Math.ceil((g.x1 + 6 - x0) / k), nz = Math.ceil((g.z1 + 6 - z0) / k), ny = Math.ceil((11 - y0) / k), n = nx * ny * nz, o = new Float32Array(n), I = (i, j, l) => (l * ny + j) * nx + i;
    const licz = (b, sila) => { const A = [(b.x0 - x0) / k, (b.y0 - y0) / k, (b.z0 - z0) / k], B = [(b.x1 - x0) / k, (b.y1 - y0) / k, (b.z1 - z0) / k]; for (let l = Math.max(0, Math.floor(A[2])); l < Math.min(nz, B[2]); l++) for (let j = Math.max(0, Math.floor(A[1])); j < Math.min(ny, B[1]); j++) for (let i = Math.max(0, Math.floor(A[0])); i < Math.min(nx, B[0]); i++) { const v = (Math.min(i + 1, B[0]) - Math.max(i, A[0])) * (Math.min(j + 1, B[1]) - Math.max(j, A[1])) * (Math.min(l + 1, B[2]) - Math.max(l, A[2])) * sila; if (v > 0) { const q = I(i, j, l); o[q] = Math.min(1, o[q] + v); } } };
    for (const b of mapa.bryly) if (b.y1 < 30 && b.wzrok !== false) licz(b, 1); if (mapa.teren) for (let l = 0; l < nz; l++) for (let i = 0; i < nx; i++) { const h = (mapa.teren(x0 + (i + 0.5) * k, z0 + (l + 0.5) * k) - y0) / k; for (let j = 0; j < ny && j < h; j++) { const q = I(i, j, l); o[q] = Math.max(o[q], Math.min(1, h - j)); } } else for (let l = 0; l < nz; l++) for (let i = 0; i < nx; i++) for (let j = 0; j < 1; j++) o[I(i, j, l)] = 1;
    for (const q of mapa.ksztalty) { if (q.typ === 'drzewo' && q.gra) { const h = q.h, r = h * (q.lisc ? 0.26 : 0.16); licz({ x0: q.x - r, x1: q.x + r, z0: q.z - r, z1: q.z + r, y0: q.y + h * 0.42, y1: q.y + h }, 0.16); } else if (q.typ === 'krzak') licz({ x0: q.x - q.r * 0.7, x1: q.x + q.r * 0.7, z0: q.z - q.r * 0.7, z1: q.z + q.r * 0.7, y0: q.y, y1: q.y + q.r * 0.9 }, 0.35); }
    const roz = (s, os) => { const w = new Float32Array(n), kr = os === 0 ? 1 : os === 1 ? nx : nx * ny, m = os === 0 ? nx : os === 1 ? ny : nz; for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = I(i, j, l), c = os === 0 ? i : os === 1 ? j : l; w[q] = (s[c > 0 ? q - kr : q] + s[q] * 1.4 + s[c < m - 1 ? q + kr : q]) / 3.4; } return w; }; let r = o; for (let p = 0; p < 2; p++) for (const os of [0, 1, 2]) r = roz(r, os);
    // światło nieba spływa z góry na dół i rozlewa się na boki
    const nb = new Float32Array(n).fill(1); let w = new Float32Array(nx * nz).fill(1), t = new Float32Array(nx * nz); for (let j = ny - 1; j >= 0; j--) { for (let l = 0; l < nz; l++) for (let i = 0; i < nx; i++) w[l * nx + i] *= 1 - Math.min(1, o[I(i, j, l)] * 1.6); for (let p = 0; p < 2; p++) { const d = p ? nx : 1; for (let l = 0; l < nz; l++) for (let i = 0; i < nx; i++) { const q = l * nx + i, a = (p ? l : i) > 0 ? w[q - d] : 1, b = (p ? l < nz - 1 : i < nx - 1) ? w[q + d] : 1; t[q] = (a + w[q] * 1.3 + b) / 3.3; } [w, t] = [t, w]; } for (let l = 0; l < nz; l++) for (let i = 0; i < nx; i++) { const q = l * nx + i; nb[I(i, j, l)] = w[q]; } } r.nb = roz(roz(roz(nb, 0), 1), 2);
    /* światło lamp i pochodni: promień z każdej lampy gaśnie na ścianach; B = siła, A = ciepło barwy */
    let la = new Float32Array(n), ci = new Float32Array(n); for (const q of mapa.ksztalty) { if (q.typ !== 'pochodnia' && q.typ !== 'lampa') continue; const po = q.typ === 'pochodnia', kol = po ? 0xffa040 : q.kolor, kr = (kol >> 16) & 255, kg = (kol >> 8) & 255, kb = kol & 255; if (kg < 0x70) continue; const zas = q.zas || (po ? 6 : 5), moc = q.moc || 1, cie = GRA.clamp((kr - kb) / 130, 0, 1), px = ((q.x + (po ? q.nx * 0.35 : 0)) - x0) / k - 0.5, py = (q.y + (po ? 0.3 : -0.15) - y0) / k - 0.5, pz = ((q.z + (po ? q.nz * 0.35 : 0)) - z0) / k - 0.5, z = zas / k;
      for (let l = Math.max(0, Math.ceil(pz - z)); l <= Math.min(nz - 1, pz + z); l++) for (let j = Math.max(0, Math.ceil(py - z)); j <= Math.min(ny - 1, py + z); j++) for (let i = Math.max(0, Math.ceil(px - z)); i <= Math.min(nx - 1, px + z); i++) { const dx = i - px, dy = j - py, dz = l - pz, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= z) continue; let v = 1 - d / z; v = v * v * moc * 1.25; const kk = Math.floor(d); for (let s = 1; s < kk && v > 0.004; s++) { const t = s / kk, w = o[I(Math.round(px + dx * t), Math.round(py + dy * t), Math.round(pz + dz * t))]; if (w > 0.3) v *= 1 - Math.min(1, w * 1.5); } const a = I(i, j, l); la[a] += v; ci[a] += v * cie; } }
    for (const os of [0, 1, 2]) { la = roz(la, os); ci = roz(ci, os); }
    const d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { d[i * 4] = r[i] * 255; d[i * 4 + 1] = r.nb[i] * 255; d[i * 4 + 2] = Math.min(1, la[i]) * 255; d[i * 4 + 3] = la[i] > 0.002 ? (ci[i] / la[i]) * 255 : 0; }
    const T = new THREE.Data3DTexture(d, nx, ny, nz); T.format = THREE.RGBAFormat; T.unpackAlignment = 1; T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; if (U.aoT.value) U.aoT.value.dispose(); U.aoT.value = T; U.aoA.value.set(x0, y0, z0); U.aoB.value.set(1 / (nx * k), 1 / (ny * k), 1 / (nz * k));
  }

  // ---------------------------------------------------------------- oprawa materiału
  const WSP = `uniform highp sampler3D aoT; uniform vec3 aoA, aoB; uniform float aoS; varying vec3 vSw; varying vec3 vNw; uniform vec3 slK, slC; uniform float mglaN;
uniform float lamS; vec2 zL;
vec2 zaslona(){ vec4 a = texture(aoT, (vSw + vNw * 0.62 - aoA) * aoB); zL = vec2(a.b * mix(0.7, 1.0, a.b), a.a); return vec2(1.0 - aoS * smoothstep(0.10, 0.72, a.r), mix(0.50, 1.0, smoothstep(0.02, 0.85, a.g))); }`;
  const CIEN = `uniform highp sampler2DShadow cieT; uniform vec4 cieS[6]; uniform vec3 cieX, cieY;
float cienPostaci(){ float s = 1.0; if (distance(vSw, cameraPosition) < 42.0) { vec3 p = vSw + vNw * 0.02; for (int i = 0; i < 6; i++) { vec4 c = cieS[i]; vec3 d = p - c.xyz; vec2 q = vec2(dot(d, cieX), dot(d, cieY)); float w = -dot(d, slK); if (c.w > 0.5 && max(abs(q.x), abs(q.y)) < 1.42 && w > -1.45 && w < 14.0) { vec2 k = vec2(mod(float(i), 3.0), floor(float(i) / 3.0)); vec2 u = (k + 0.5 + q / 2.9) / vec2(3.0, 2.0); float z = min((w + 1.5) / 3.0 - 0.012, 0.995); s *= textureLod(cieT, vec3(u, z), 0.0); } } } return s; }`;
  // światło wybuchów i pożarów: do dwóch źródeł naraz, bez cieni
  const OGN = 'uniform vec4 ogP[2]; uniform vec3 ogK[2];', OGNK = (n) => `for (int i = 0; i < 2; i++) if (ogP[i].w > 0.0) { vec3 oL = ogP[i].xyz - vSw; float oD = length(oL), oS = max(0.0, 1.0 - oD / ogP[i].w); reflectedLight.directDiffuse += diffuseColor.rgb * ogK[i] * oS * oS * ${n ? '(0.3 + 0.7 * max(dot(vNw, oL / max(oD, 0.01)), 0.0))' : '0.6'}; }`;
  const NIEBO = `uniform sampler2D nieT; uniform float nieO; vec3 niebo(vec3 d, float lod){ float c = cos(nieO), s = sin(nieO); vec3 l = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z); return textureLod(nieT, vec2(fract(atan(l.z, -l.x) / 6.28318530718), asin(clamp(l.y, -1.0, 1.0)) / 3.14159265 + 0.5), lod).rgb; }`;
  const MGLA = `#ifdef USE_FOG
 { float fD = vFogDepth, fF = smoothstep(fogNear, fogFar, fD); vec3 fV = normalize(vSw - cameraPosition); fF += (1.0 - fF) * mglaN * (1.0 - exp(-fD * 0.022)) * exp(-max(vSw.y, 0.0) * 0.16); float fS = max(dot(fV, slK), 0.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + slC * (0.10 * fS * fS + 0.30 * pow(fS, 9.0)), fF); }
#endif`;
  // odmiany powierzchni: plamy barwy, zacieki, mech, ubytki tynku; zac = barwa zacieku
  const ODM = {
    kamien: { pl: 0.42, za: 0.5, me: 0.75, zac: [0.5, 0.49, 0.44] }, tynk: { pl: 0.24, za: 0.55, me: 0.4, ub: 1, zac: [0.62, 0.58, 0.5] }, cegla: { pl: 0.4, za: 0.5, me: 0.35, zac: [0.55, 0.53, 0.5] }, beton: { pl: 0.32, za: 0.62, me: 0.25, zac: [0.55, 0.53, 0.5] }, bruk: { pl: 0.4, za: 0, me: 0.35 }, asfalt: { pl: 0.4, za: 0, me: 0 }, chodnik: { pl: 0.35, za: 0, me: 0.15 }, deski: { pl: 0.32, za: 0.3, me: 0.12, zac: [0.6, 0.58, 0.54] }, bale: { pl: 0.25, za: 0.2, me: 0.3, zac: [0.6, 0.58, 0.54] },
    dachowka: { pl: 0.45, za: 0.2, me: 0.5, zac: [0.5, 0.5, 0.46] }, lupek: { pl: 0.4, za: 0.2, me: 0.35, zac: [0.55, 0.55, 0.5] }, gont: { pl: 0.4, za: 0.3, me: 0.65, zac: [0.5, 0.5, 0.45] }, kontener: { pl: 0.18, za: 0.85, me: 0, zac: [0.62, 0.36, 0.2] }, blacha: { pl: 0.25, za: 0.9, me: 0.05, zac: [0.66, 0.42, 0.26] }, stal: { pl: 0.25, za: 0.6, me: 0, zac: [0.66, 0.46, 0.32] }, metal: { pl: 0.15, za: 0.3, me: 0, zac: [0.62, 0.42, 0.3] }, rdza: { pl: 0.3, za: 0.3, me: 0, zac: [0.6, 0.5, 0.42] }, siano: { pl: 0.3, za: 0, me: 0 }, kora: { pl: 0.2, za: 0, me: 0.5 }, m_glaz: { pl: 0.3, za: 0.2, me: 0.55, zac: [0.55, 0.55, 0.5] }, m_pien: { pl: 0.2, za: 0, me: 0.35 }, m_pien2: { pl: 0.2, za: 0, me: 0.35 },
  };
  const f = (v) => Number(v).toFixed(3), w3 = (a) => `vec3(${a.map(f).join(',')})`;
  function odmiana(q) {
    return `{ vec3 oA = abs(vNw); float oG = step(0.6, oA.y), oB = 1.0 - oG; vec2 oP = oG > 0.5 ? vSw.xz : (oA.x > oA.z ? vSw.zy : vSw.xy); vec4 o1 = texture2D(szumT, oP * 0.041), o2 = texture2D(szumT, oG > 0.5 ? oP * 0.19 : vec2(oP.x * 0.23, oP.y * 0.045));
 ${q.ub ? 'float oU = texture2D(szumT, oP * 0.13 + 0.37).a * 0.62 + o1.b * 0.5 + 0.10 * (1.0 - clamp(vSw.y * 0.6, 0.0, 1.0)); oU = oU * oB; float oK = smoothstep(0.735, 0.75, oU); vec3 oC = texture2D(cegT, oP / 2.2).rgb * vec3(0.95, 0.88, 0.82); diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.45 * smoothstep(0.71, 0.735, oU) * (1.0 - oK)), oC, oK);' : ''}
 diffuseColor.rgb *= (1.0 + (o1.r - 0.5) * ${f(q.pl * 1.5)} + (o2.a - 0.5) * ${f(q.pl * 0.45)}) * mix(vec3(1.05, 1.0, 0.93), vec3(0.95, 1.0, 1.05), o1.b);
 ${q.za ? `float oZ = smoothstep(0.50, 0.86, o2.g) * smoothstep(0.28, 0.62, o1.a) * oB; diffuseColor.rgb *= mix(vec3(1.0), ${w3(q.zac)}, oZ * ${f(q.za)});` : ''}
 ${q.me ? `float oM = smoothstep(0.60, 0.86, o1.b * 0.42 + o2.a * 0.42 + 0.34 * (1.0 - clamp(vSw.y * 0.75, 0.0, 1.0)) * oB + 0.10 * oG); float oL = dot(diffuseColor.rgb, vec3(0.33)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.78, 0.34) * (oL * 0.85 + 0.012), oM * ${f(q.me)});` : ''} }`;
  }
  // p: { odm: nazwa powierzchni, lisc, blask: siła odbicia nieba (bez PBR), bezSwiatla }
  GRA.oprawa = (m, p) => {
    p = p || {}; szum(); const stare = m.onBeforeCompile, klucz = m.customProgramCacheKey ? m.customProgramCacheKey.call(m) : '', q = ODM[p.odm], cien = !p.bezSwiatla && !p.lisc && !p.bezCienia;
    m.onBeforeCompile = function (s, r) {
      if (stare) stare.call(m, s, r); for (const k in U) s.uniforms[k] = U[k]; if (q && q.ub) s.uniforms.cegT = { value: GRA.zasoby.tex('cegla', 'diff') };
      const lz = !!p.lisc; /* liście: zasłonięcie liczone w wierzchołkach, bo jest ich na ekranie najwięcej */ s.vertexShader = 'varying vec3 vSw; varying vec3 vNw;\n' + (lz ? 'uniform highp sampler3D aoT; uniform vec3 aoA, aoB; uniform float aoS; varying float vZs;\n' : '') + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
 { vec4 sW = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n sW = instanceMatrix * sW;\n#endif\n vSw = (modelMatrix * sW).xyz; vNw = ${p.bezSwiatla ? 'vec3(0.0, 1.0, 0.0)' : p.lisc ? 'vec3(0.0, 0.3, 0.0)' : 'normalize(mat3(modelMatrix) * objectNormal)'};${lz ? ' vec2 a = textureLod(aoT, (vSw + vNw * 0.62 - aoA) * aoB, 0.0).rg; vZs = (1.0 - aoS * smoothstep(0.10, 0.72, a.r)) * mix(0.50, 1.0, smoothstep(0.02, 0.85, a.g));' : ''} }`);
      let F = s.fragmentShader; const cz = ['', lz ? 'varying float vZs; varying vec3 vSw; uniform vec3 slK, slC; uniform float mglaN;' : WSP]; if (!p.bezSwiatla) cz.push(OGN); if (cien) cz.push('#if NUM_DIR_LIGHTS > 0\n' + CIEN + '\n#endif'); if (q) cz.push('uniform sampler2D szumT;' + (q.ub ? 'uniform sampler2D cegT;' : '')); if (p.blask) cz.push(NIEBO);
      /* obraz liczony w niższej rozdzielczości bierze ostrzejszy poziom tekstury */ F = F.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, lodB )')); F = F.replace(/texture2D\((map|mapaZ), (vMapUv|uZ)\)/g, 'texture2D($1, $2, lodB)'); cz.push('uniform float lodB;');
      F = F.replace('#include <common>', '#include <common>' + cz.join('\n')); if (q) F = F.replace('#include <color_fragment>', '#include <color_fragment>\n' + odmiana(q));
      if (cien) F = F.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n directLight.color *= cienP;').replace(/^/, '\n#if NUM_DIR_LIGHTS > 0\n float cienP = cienPostaci();\n#endif\n'));
      if (!p.bezSwiatla) F = F.replace('#include <aomap_fragment>', `#include <aomap_fragment>\n { ${lz ? 'float zS = vZs; vec2 zA = vec2(sqrt(zS));' : 'vec2 zA = zaslona(); float zS = zA.x * zA.y;'} reflectedLight.indirectDiffuse *= zS; reflectedLight.directDiffuse *= mix(1.0, zA.x, 0.35); ${lz ? '' : LAMPY} ${OGNK(!lz)}\n#ifdef STANDARD\n reflectedLight.indirectSpecular *= zS;\n#endif\n${p.blask ? ` vec3 bV = normalize(vSw - cameraPosition), bN = normalize((vec4(normal, 0.0) * viewMatrix).xyz), bR = reflect(bV, bN); float bF = ${f(p.blask)} + (1.0 - ${f(p.blask)}) * 0.75 * pow(1.0 - max(dot(-bV, bN), 0.0), 4.0); vec3 bS = niebo(vec3(bR.x, abs(bR.y), bR.z), ${f(p.lod === undefined ? 3 : p.lod)}); reflectedLight.indirectSpecular += mix(bS * bS, vec3(0.16, 0.14, 0.12), smoothstep(0.05, -0.25, bR.y)) * bF * zS;` : ''} }`);
      if (p.blask && !m.isMeshStandardMaterial) F = F.replace('reflectedLight.indirectDiffuse + totalEmissiveRadiance', 'reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular + totalEmissiveRadiance');
      s.fragmentShader = F.replace('#include <fog_fragment>', MGLA);
    };
    m.customProgramCacheKey = () => klucz + '|opr' + (p.odm || '') + (p.lisc ? 'L' : '') + (p.blask || '') + (p.lod || '') + (p.bezSwiatla ? 'B' : '') + (p.bezCienia ? 'C' : ''); return m;
  };

  // ---------------------------------------------------------------- woda: odbicie nieba, zmarszczki, błyski słońca
  let WODA = null;
  GRA.materialWody = () => {
    if (WODA) return WODA; szum(); WODA = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }); WODA.onBeforeCompile = (s) => {
      for (const k in U) s.uniforms[k] = U[k]; s.vertexShader = 'varying vec3 vSw; varying vec3 vNw;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vSw = (modelMatrix * vec4(transformed, 1.0)).xyz; vNw = vec3(0.0, 1.0, 0.0);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WSP + NIEBO + 'uniform sampler2D faleT, szumT; uniform float czas; uniform vec3 wodaC;').replace('#include <map_fragment>', `vec3 wV = vSw - cameraPosition; float wD = length(wV); wV /= wD; vec2 wP = vSw.xz; vec2 w1 = texture2D(faleT, wP * 0.11 + vec2(czas * 0.021, czas * 0.013)).rg - 0.5, w2 = texture2D(faleT, wP * 0.29 + vec2(-czas * 0.034, czas * 0.027)).rg - 0.5, w3 = texture2D(faleT, wP * 0.023 + vec2(czas * 0.004, -czas * 0.006)).rg - 0.5;
 vec2 wG = (w1 + w2 * 0.8 + w3 * 1.2) * mix(0.62, 0.20, clamp(wD / 60.0, 0.0, 1.0)); vec3 wN = normalize(vec3(wG.x, 1.0, wG.y)); vec3 wR = reflect(wV, wN); wR.y = abs(wR.y); wR = normalize(wR); vec2 wZ = zaslona();
 float wF = 0.03 + 0.97 * pow(1.0 - max(dot(-wV, wN), 0.0), 5.0); vec3 wO = niebo(wR, mix(1.5, 5.0, smoothstep(0.72, 0.97, wR.y))); wO = mix(wO, wO * vec3(0.55, 0.56, 0.55), 1.0 - wZ.x * wZ.y); vec3 wB = wodaC * (0.9 + 1.6 * (wG.x + wG.y)) * mix(0.6, 1.0, wZ.y);
 float wL = pow(max(dot(wR, slK), 0.0), 220.0); diffuseColor.rgb = mix(wB, wO, clamp(wF * 0.92, 0.0, 1.0)) + slC * wL * 0.9 * wZ.y; diffuseColor.a = mix(0.80, 0.98, wF);`).replace('#include <colorspace_fragment>', '').replace('#include <fog_fragment>', MGLA);
    }; WODA.customProgramCacheKey = () => 'woda2'; return WODA;
  };

  // ---------------------------------------------------------------- pyłki i kurz w świetle: punkty zawijane wokół kamery
  let PYL = null;
  function pyl(sc, mapa) {
    if (!PYL) { const l = GRA.losowy(5), n = 260, p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n * 3; i++) p[i] = l(); for (let i = 0; i < n; i++) r[i] = l(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('los', new THREE.BufferAttribute(r, 1)); g.userData.stale = true;
      PYL = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { czas: U.czas, h: { value: 700 }, sila: { value: 0.5 }, barwa: { value: C(1, 0.95, 0.85) }, aoT: U.aoT, aoA: U.aoA, aoB: U.aoB, slK: U.slK },
        vertexShader: 'uniform float czas, h; uniform highp sampler3D aoT; uniform vec3 aoA, aoB, slK; attribute float los; varying float a; void main(){ vec3 r = vec3(15.0, 7.0, 15.0), q = position * r + vec3(czas * 0.16 + sin(czas * 0.5 + los * 40.0) * 0.25, -czas * 0.05 + sin(czas * 0.7 + los * 17.0) * 0.2, sin(czas * 0.4 + los * 25.0) * 0.35); vec3 c = cameraPosition - r * 0.5; q = mod(q - c, r) + c; vec4 m = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * m; float d = -m.z; vec3 v = normalize(q - cameraPosition); a = smoothstep(0.3, 1.2, d) * smoothstep(7.5, 4.0, d) * (0.45 + 0.55 * los) * (0.5 + 1.2 * pow(max(dot(v, slK), 0.0), 3.0)) * smoothstep(0.2, 0.9, textureLod(aoT, (q - aoA) * aoB, 0.0).g); gl_PointSize = clamp((0.006 + 0.012 * los) * h / max(d, 0.2), 1.5, 14.0); }',
        fragmentShader: 'uniform float sila; uniform vec3 barwa; varying float a; void main(){ float d = length(gl_PointCoord * 2.0 - 1.0); gl_FragColor = vec4(barwa, a * sila * smoothstep(1.0, 0.1, d)); }' })); PYL.frustumCulled = false; PYL.renderOrder = 5; PYL.name = 'pylki'; }
    PYL.material.uniforms.sila.value = mapa.id === 'las' ? 0.75 : mapa.id === 'port' ? 0.3 : 0.5; sc.add(PYL);
  }

  // przygotowanie oświetlenia wybranej mapy
  const MGLY = { las: 0.55, zamek: 0.30, miasto: 0.22, port: 0.42 }, WODY = { las: [0.115, 0.165, 0.105], port: [0.10, 0.155, 0.17], miasto: [0.18, 0.27, 0.27] };
  GRA.swiatloMapy = (mapa, sc, niebo, obrot, jakosc) => {
    szum(); zakamarki(mapa); const s = mapa.slonce, D = U.slK.value.set(s.x, s.y, s.z).normalize(); U.cieX.value.set(0, 1, 0).cross(D).normalize(); U.cieY.value.copy(D).cross(U.cieX.value).normalize(); U.slC.value.set(s.kolor); U.mglaN.value = MGLY[mapa.id] || 0.3; U.nieT.value = niebo; U.nieO.value = obrot; U.wodaC.value.setRGB(...(WODY[mapa.id] || [0.1, 0.2, 0.2])); for (const c of U.cieS.value) c.w = 0; if (jakosc !== 'niska') pyl(sc, mapa);
  };

  // ---------------------------------------------------------------- cienie postaci: każdy żołnierz ma własny kafel na mapie głębi
  let RT = null, KC = null, rtJ = '';
  const PRZ = new THREE.Vector3();
  GRA.cieniePostaci = (ren, post, jakosc, kam) => {
    if (jakosc === 'niska') return; if (rtJ !== jakosc) { rtJ = jakosc; if (RT) RT.dispose(); const K = jakosc === 'wysoka' ? 512 : 256, dt = new THREE.DepthTexture(K * 3, K * 2, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter; RT = new THREE.WebGLRenderTarget(K * 3, K * 2, { depthTexture: dt }); RT.k = K; U.cieT.value = dt; }
    if (!KC) { KC = new THREE.OrthographicCamera(-1.45, 1.45, 1.45, -1.45, 0, 3); KC.layers.set(3); KC.matrixAutoUpdate = false; }
    const D = U.slK.value, k = RT.k; RT.viewport.set(0, 0, k * 3, k * 2); RT.scissorTest = false; ren.setRenderTarget(RT); ren.clear(); const X = U.cieX.value, Y = U.cieY.value;
    for (let i = 0; i < 6; i++) { const p = post[i], c = U.cieS.value[i]; if (!p || !p.grupa.visible) { c.w = 0; continue; } const s = p.srodek(); /* daleko albo za plecami: tego cienia i tak nie widać */ if (kam) { kam.getWorldDirection(PRZ); const dx = s.x - kam.position.x, dy = s.y - kam.position.y, dz = s.z - kam.position.z; if (dx * dx + dy * dy + dz * dz > 2000 || dx * PRZ.x + dy * PRZ.y + dz * PRZ.z < -9) { c.w = 0; continue; } } c.set(s.x, s.y, s.z, 1); KC.matrix.makeBasis(X, Y, D).setPosition(s.x + D.x * 1.5, s.y + D.y * 1.5, s.z + D.z * 1.5); KC.matrixWorldNeedsUpdate = true; RT.viewport.set((i % 3) * k, ((i / 3) | 0) * k, k, k); ren.setRenderTarget(RT); ren.render(p.grupa, KC); }
    ren.setRenderTarget(null);
  };

  // ---------------------------------------------------------------- cienie po zburzeniu: przeliczany jest tylko wycinek mapy cieni, na który pada zmiana
  const PCW = new THREE.Frustum(), MCW = new THREE.Matrix4(), VCW = new THREE.Vector4();
  GRA.wycinekCieni = (sc, b) => {
    const sl = sc.userData.slonce, S = sl && sl.shadow, T = S && S.map; if (!T) return; if (!S._pelny) S._pelny = S.getFrustum; T.scissorTest = false; S.getFrustum = S._pelny; if (!b) return;
    let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (let i = 0; i < 8; i++) { VCW.set(i & 1 ? b.x1 : b.x0, i & 2 ? b.y1 : b.y0, i & 4 ? b.z1 : b.z0, 1).applyMatrix4(S.matrix); x0 = Math.min(x0, VCW.x); x1 = Math.max(x1, VCW.x); y0 = Math.min(y0, VCW.y); y1 = Math.max(y1, VCW.y); }
    const W = T.width, H = T.height, X0 = Math.max(0, Math.floor(x0 * W) - 8), Y0 = Math.max(0, Math.floor(y0 * H) - 8), X1 = Math.min(W, Math.ceil(x1 * W) + 8), Y1 = Math.min(H, Math.ceil(y1 * H) + 8); if (X1 <= X0 || Y1 <= Y0) return;
    T.scissor.set(X0, Y0, X1 - X0, Y1 - Y0); T.scissorTest = true; const c = S.camera, a = (X0 / W) * 2 - 1, d = (X1 / W) * 2 - 1, e = (Y0 / H) * 2 - 1, f = (Y1 / H) * 2 - 1;
    MCW.set(2 / (d - a), 0, 0, -(d + a) / (d - a), 0, 2 / (f - e), 0, -(f + e) / (f - e), 0, 0, 1, 0, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); PCW.setFromProjectionMatrix(MCW, c.coordinateSystem, c.reversedDepth); S.getFrustum = () => PCW;
  };

  // ---------------------------------------------------------------- poświata jasnych miejsc (Wysoka): kopia ekranu, rozmycie, dodanie
  let B = null; const QS = new THREE.Scene(), QK = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  GRA.poswiata = (ren, skala) => {
    const w = ren.domElement.width, h = ren.domElement.height; if (!w || !h) return;
    if (!B) { const M = (fr, u, bl) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: bl || THREE.NoBlending, transparent: !!bl, uniforms: u, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: fr });
      B = { q: new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), prog: M('uniform sampler2D t; uniform vec2 k; uniform float s; varying vec2 u; void main(){ vec2 v = u; vec3 c = texture2D(t, v * s + k * vec2(-1.0, -1.0)).rgb + texture2D(t, v * s + k * vec2(1.0, -1.0)).rgb + texture2D(t, v * s + k * vec2(-1.0, 1.0)).rgb + texture2D(t, v * s + k).rgb; c *= 0.25; float j = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.66, 1.0, j), 1.0); }', { t: { value: null }, s: { value: 1 }, k: { value: new THREE.Vector2() } }), roz: M('uniform sampler2D t; uniform vec2 k; varying vec2 u; void main(){ vec3 c = texture2D(t, u).rgb * 0.227; c += (texture2D(t, u + k * 1.385).rgb + texture2D(t, u - k * 1.385).rgb) * 0.316; c += (texture2D(t, u + k * 3.231).rgb + texture2D(t, u - k * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }', { t: { value: null }, k: { value: new THREE.Vector2() } }), dod: M('uniform sampler2D a, b; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(a, u).rgb * 0.16 + texture2D(b, u).rgb * 0.26, 1.0); }', { a: { value: null }, b: { value: null } }, THREE.AdditiveBlending) }; B.q.frustumCulled = false; QS.add(B.q); }
    if (B.w !== w || B.h !== h) { B.w = w; B.h = h; for (const r of B.r || []) r.dispose(); if (B.e) B.e.dispose(); B.e = new THREE.FramebufferTexture(w, h); B.e.minFilter = B.e.magFilter = THREE.LinearFilter; const T = (d) => new THREE.WebGLRenderTarget(Math.max(1, w / d | 0), Math.max(1, h / d | 0), { depthBuffer: false }); B.r = [T(4), T(4), T(12), T(12)]; }
    const R = B.r, idz = (m, cel) => { B.q.material = m; ren.setRenderTarget(cel); ren.render(QS, QK); }, roz = (a, b) => { B.roz.uniforms.t.value = a.texture; B.roz.uniforms.k.value.set(1 / a.width, 0); idz(B.roz, b); B.roz.uniforms.t.value = b.texture; B.roz.uniforms.k.value.set(0, 1 / a.height); idz(B.roz, a); };
    ren.copyFramebufferToTexture(B.e); B.prog.uniforms.t.value = B.e; B.prog.uniforms.s.value = skala || 1; B.prog.uniforms.k.value.set(1 / w, 1 / h); idz(B.prog, R[0]); roz(R[0], R[1]); B.roz.uniforms.t.value = R[0].texture; B.roz.uniforms.k.value.set(1 / R[0].width, 0); idz(B.roz, R[2]); roz(R[2], R[3]); roz(R[2], R[3]); B.dod.uniforms.a.value = R[0].texture; B.dod.uniforms.b.value = R[2].texture; idz(B.dod, null);
  };
})(window);
