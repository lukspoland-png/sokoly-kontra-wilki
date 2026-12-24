// WIDOK POGODY: nocne i deszczowe niebo malowane kodem, krople, rozbryzgi, mapa dachów (pod dachem nie pada).
(function (G) {
  'use strict';
  const GRA = G.GRA, U = GRA.swiatloU, NB = {};

  // ---------------------------------------------------------------- niebo: płótno w układzie dookoła świata, księżyc tam, skąd pada światło
  function szum2(l, fx, fy) { const t = new Float32Array(fx * fy); for (let i = 0; i < t.length; i++) t[i] = l(); return (u, v) => { const X = u * fx, Y = Math.min(v * fy, fy - 1.001), a = Math.floor(X), b = Math.floor(Y); let p = X - a, q = Y - b; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); const c = a % fx, d = (a + 1) % fx, e = b * fx, f = (b + 1) * fx; return (t[e + c] * (1 - p) + t[e + d] * p) * (1 - q) + (t[f + c] * (1 - p) + t[f + d] * p) * q; }; }
  GRA.nieboPogody = (mapa) => {
    const id = mapa.id + mapa.pogoda; if (NB[id]) return NB[id]; const noc = mapa.pogoda === 'noc', W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), o = g.createImageData(W, H), l = GRA.losowy(noc ? 19 : 23), S = [[6, 5], [13, 10], [27, 20], [55, 40], [111, 80]].map(([a, b]) => szum2(l, a, b)), m = new THREE.Color(mapa.niebo.mgla), mg = [m.clone().convertLinearToSRGB().r * 255, m.clone().convertLinearToSRGB().g * 255, m.clone().convertLinearToSRGB().b * 255], el = Math.asin(mapa.slonce.y / Math.hypot(mapa.slonce.x, mapa.slonce.y, mapa.slonce.z)), my = (0.5 - el / Math.PI) * H, mx = W / 2;
    for (let y = 0; y < H; y++) { const e = (0.5 - (y + 0.5) / H) * Math.PI, w = Math.max(0, Math.sin(e)), k = Math.min(1, Math.pow(w * 1.9, 0.6)), ce = Math.max(0.05, Math.cos(e)); // k: od mgły na horyzoncie do zenitu
      for (let x = 0; x < W; x++) { const u = x / W, v = y / H, r = 0.35 + 0.65 * w; let f = 0, a = 0.5; for (const s of S) { f += s(u, v * (1 + r * 0.6)) * a; a *= 0.52; } f /= 0.96; const i = (y * W + x) * 4, dx = ((x - mx) / W) * 2 * Math.PI * ce, dy = ((y - my) / H) * Math.PI, dk = Math.sqrt(dx * dx + dy * dy);
        if (noc) { const ch = Math.max(0, Math.min(1, (f - 0.47) * 4.2)) * (0.35 + 0.65 * k), pos = Math.exp(-dk * 3.2) * 0.9 + Math.exp(-dk * 14) * 1.1, bz = [9 + 5 * (1 - k), 14 + 8 * (1 - k), 30 + 12 * (1 - k)], chm = [24 + 78 * pos, 31 + 86 * pos, 48 + 96 * pos]; for (let q = 0; q < 3; q++) o.data[i + q] = mg[q] * (1 - k) + (bz[q] * (1 - ch) + chm[q] * ch + pos * [14, 20, 34][q] * (1 - ch)) * k; }
        else { const j = 0.62 + (f - 0.5) * 1.15 + 0.10 * k; for (let q = 0; q < 3; q++) o.data[i + q] = mg[q] * (1 - k) + Math.max(40, [172, 182, 192][q] * j) * k; }
        o.data[i + 3] = 255; } }
    g.putImageData(o, 0, 0);
    if (noc) { for (let i = 0; i < 0; i++) { const e = Math.asin(l() * 0.96 + 0.04), y = (0.5 - e / Math.PI) * H, x = l() * W, q = (y | 0) * W * 4 + (x | 0) * 4, jas = (o.data[q + 2] < 46 ? 1 : 0.15) * Math.min(1, e * 4) * (0.25 + 0.75 * l() * l()), s = 0.5 + l() * 0.75; g.fillStyle = `rgba(${200 + l() * 55},${210 + l() * 35},255,${jas})`; g.fillRect(x, y, s / Math.max(0.2, Math.cos(e)), s); }
      const r = 11.5, sx = 1 / Math.cos(el); g.save(); g.translate(mx, my); g.scale(sx, 1); g.fillStyle = '#eef2ff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.clip(); for (const [x, y, q, a] of [[-3, -3, 4.5, 0.22], [3, 1, 3.4, 0.2], [-1, 5, 3, 0.16], [5, -5, 2.4, 0.15], [-6, 3, 2.2, 0.14], [1, -7, 1.8, 0.12]]) { g.fillStyle = `rgba(110,125,160,${a})`; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return (NB[id] = { t, slonceU: 0.5 });
  };

  // ---------------------------------------------------------------- mapa dachów: dla każdego miejsca wysokość tego, co je przykrywa
  const K = 0.25; let DACH = null;
  function dachy(mapa) {
    const g = mapa.granice, x0 = g.x0 - 8, z0 = g.z0 - 8, nx = Math.ceil((g.x1 + 8 - x0) / K), nz = Math.ceil((g.z1 + 8 - z0) / K), h = new Float32Array(nx * nz).fill(mapa.dno || 0); if (mapa.teren) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) h[z * nx + x] = mapa.teren(x0 + (x + 0.5) * K, z0 + (z + 0.5) * K);
    const kl = (a, b, c, d, y) => { for (let z = Math.max(0, Math.ceil((b - z0) / K - 0.5)); z < Math.min(nz, (d - z0) / K - 0.5); z++) for (let x = Math.max(0, Math.ceil((a - x0) / K - 0.5)); x < Math.min(nx, (c - x0) / K - 0.5); x++) { const i = z * nx + x; if (y > h[i]) h[i] = y; } };
    for (const b of mapa.bryly) if (b.y1 < 30 && b.wzrok !== false && b.mat !== 'liscie' && b.kr === undefined) kl(b.x0, b.z0, b.x1, b.z1, b.y1);
    for (const k of mapa.ksztalty) if (k.typ === 'dach') kl(k.x0, k.z0, k.x1, k.z1, k.y); else if (k.typ === 'plachta') kl(k.x0, Math.min(k.z0, k.z1), k.x1, Math.max(k.z0, k.z1), Math.min(k.y0, k.y1) - 0.05); else if (k.typ === 'stozek4') kl(k.x - k.w / 2, k.z - (k.d || k.w) / 2, k.x + k.w / 2, k.z + (k.d || k.w) / 2, k.y);
    if (U.dachT.value) U.dachT.value.dispose(); const t = new THREE.DataTexture(h, nx, nz, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; U.dachT.value = t; U.dachO.value.set(x0, z0, 1 / (nx * K), 1 / (nz * K)); DACH = { h, nx, nz, x0, z0 };
  }
  // ile deszczu dociera w dane miejsce: 1 pod gołym niebem, 0 pod dachem (dla szumu)
  GRA.podNiebem = (x, y, z) => { if (!DACH) return 1; let s = 0; for (const [a, b] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) { const i = Math.floor((x + a - DACH.x0) / K), j = Math.floor((z + b - DACH.z0) / K); if (i < 0 || j < 0 || i >= DACH.nx || j >= DACH.nz || DACH.h[j * DACH.nx + i] < y + 0.1) s += a || b ? 0.125 : 0.5; } return s; };

  // ---------------------------------------------------------------- krople i rozbryzgi: liczy je w całości karta graficzna
  let KR = null, RB = null; const N = 2200, M = 420;
  const WSPD = 'uniform float czas; uniform sampler2D dachT; uniform vec4 dachO; float dachH(vec2 p){ return textureLod(dachT, (p - dachO.xy) * dachO.zw, 0.0).r; }';
  function deszcz(sc) {
    if (!KR) {
      const l = GRA.losowy(9), p = new Float32Array(N * 12), r = new Float32Array(N * 8), ix = new Uint16Array(N * 6); for (let i = 0; i < N; i++) { const a = [l(), l(), l()]; for (let k = 0; k < 4; k++) { p.set(a, (i * 4 + k) * 3); r[(i * 4 + k) * 2] = k & 1 ? 1 : -1; r[(i * 4 + k) * 2 + 1] = k >> 1; } ix.set([0, 1, 2, 2, 1, 3].map((q) => q + i * 4), i * 6); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('rog', new THREE.BufferAttribute(r, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.userData.stale = true;
      KR = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { czas: U.czas, dachT: U.dachT, dachO: U.dachO },
        vertexShader: WSPD + ' attribute vec2 rog; varying float a; varying vec2 u; void main(){ vec3 r = vec3(22.0, 13.0, 22.0); float los = fract(position.x * 37.3 + position.z * 11.7); vec3 v = vec3(-1.5, -12.0 - 3.0 * los, 0.7); vec3 q = position * r + v * czas; vec3 c = cameraPosition - r * 0.5 + vec3(0.0, 1.5, 0.0); q = mod(q - c, r) + c; vec3 d = normalize(v); vec3 p = q - d * rog.y * (0.38 + 0.26 * los); vec3 w = cameraPosition - q; float D = length(w); vec3 s = normalize(cross(d, w)); p += s * rog.x * (0.0022 + 0.0008 * D); a = smoothstep(0.4, 1.3, D) * smoothstep(11.0, 7.0, D) * (0.55 + 0.45 * los); u = vec2(rog.x, rog.y); gl_Position = q.y < dachH(q.xz) + 0.05 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'varying float a; varying vec2 u; void main(){ gl_FragColor = vec4(0.78, 0.84, 0.90, a * 0.50 * (1.0 - u.x * u.x) * smoothstep(1.0, 0.2, u.y)); }' })); KR.frustumCulled = false; KR.renderOrder = 6; KR.name = 'krople';
      const e = new Float32Array(M * 3); for (let i = 0; i < M * 3; i++) e[i] = l(); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(e, 3)); h.userData.stale = true;
      RB = new THREE.Points(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { czas: U.czas, dachT: U.dachT, dachO: U.dachO, h: { value: 700 } },
        vertexShader: WSPD + ' uniform float h; varying float a, t; void main(){ float f = czas * (2.2 + position.y) + position.y * 7.0; t = fract(f); float n = floor(f); vec2 r = vec2(20.0), s = fract(position.xz + vec2(n * 0.7548, n * 0.5698)); vec2 c = cameraPosition.xz - r * 0.5, q = mod(s * r - c, r) + c; float y = dachH(q); vec4 m = viewMatrix * vec4(q.x, y + 0.035, q.y, 1.0); float D = -m.z; a = (1.0 - t) * smoothstep(10.0, 6.0, D) * step(0.3, D) * step(y, cameraPosition.y + 2.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp((0.05 + 0.07 * t) * h / max(D, 0.3), 1.0, 48.0); }',
        fragmentShader: 'varying float a, t; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = -p.y; float r = length(vec2(p.x, (p.y + 0.55) * 2.6)), k = smoothstep(0.22, 0.0, abs(r - 0.25 - 0.6 * t)) * 0.8, s = 0.0; for (int i = 0; i < 3; i++) { float x = (float(i) - 1.0) * 0.42 * (0.5 + t); vec2 o = p - vec2(x, -0.4 + (1.5 - abs(x)) * t * (1.0 - t) * 3.0); s += smoothstep(0.16, 0.03, length(o)); } gl_FragColor = vec4(0.82, 0.87, 0.92, a * 0.62 * min(1.0, k + s)); }' })); RB.frustumCulled = false; RB.renderOrder = 6; RB.name = 'rozbryzgi';
    }
    sc.add(KR, RB);
  }

  // wywoływane przy budowie sceny, zanim powstaną shadery
  // gwiazdy: osobne punkty na kopule, ostre przy każdej rozdzielczości; gasną za chmurami i nad horyzontem
  let GW = null; const gwiazdy = () => {
    if (!GW) { const l = GRA.losowy(31), n = 800, p = new Float32Array(n * 3), j = new Float32Array(n); for (let i = 0; i < n; i++) { const y = l() * 0.93 + 0.07, a = l() * 6.2832, r = Math.sqrt(1 - y * y); p.set([Math.cos(a) * r * 290, y * 290, Math.sin(a) * r * 290], i * 3); j[i] = 0.25 + Math.pow(l(), 3) * 0.95; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('jas', new THREE.BufferAttribute(j, 1)); g.userData.stale = true;
      GW = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { czas: U.czas, nieb: U.nieT }, vertexShader: 'uniform float czas; attribute float jas; varying float a; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = 1.2 + 1.5 * jas; a = jas * smoothstep(0.05, 0.35, position.y / 290.0) * (0.85 + 0.15 * sin(czas * (2.0 + jas * 5.0) + position.x)); }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord * 2.0 - 1.0); gl_FragColor = vec4(0.86, 0.91, 1.0, a * smoothstep(1.0, 0.3, d)); }' })); GW.frustumCulled = false; GW.renderOrder = 3; GW.name = 'gwiazdy'; }
    return GW;
  };
  GRA.gwiazdy = (mapa, kop) => { if (mapa.pogoda === 'noc') kop.add(gwiazdy()); };
  GRA.pogodaSceny = (mapa, sc, jakosc) => {
    const p = mapa.pogoda || 'dzien', d = p === 'deszcz', n = p === 'noc'; GRA.wariantSwiatla(p === 'dzien' ? '' : d ? 'D' : 'N'); DACH = null; U.lamS.value = mapa.lampyMoc || 1.15; U.odbS.value = n ? 0.12 : d ? 0.7 : 1; sc.userData.pogoda = p; if (d && jakosc) { dachy(mapa); deszcz(sc); }
  };
})(window);
