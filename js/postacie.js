// BROŃ i widok z oczu gracza: modele, materiały, ręce w rękawicach, ruch broni.
(function (G) {
  'use strict';
  const GRA = G.GRA, Z = GRA.zasoby;
  GRA.ZASOBY_POSTACI = ['m_zolnierzA', 'm_zolnierzB', 'szkielet', 'glowy', 'm_lakier', 'm_dlonie', 'skora'];
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), kw = () => new THREE.Quaternion();

  // ---------------------------------------------------------------- broń: lufa w stronę -z
  const pamB = {}, matB = {}, lerp = GRA.lerp;
  // swiat = broń w rękach botów na niższych ustawieniach: tańszy materiał bez odbić nieba
  // faktura metalu: ziarno anody, rysy i odciski palców; R = jasność, G = szorstkość, B = rysy
  let FM = null;
  function faktura() {
    if (FM) return FM; const N = 512, c = document.createElement('canvas'), l = GRA.losowy(91); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = 'rgb(128,128,0)'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 90; i++) { const x = l() * N, y = l() * N, r = 20 + l() * 70, v = l() < 0.5 ? 165 : 92, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${v},${255 - v},0,.32)`); q.addColorStop(1, `rgba(${v},${255 - v},0,0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 520; i++) { const x = l() * N, y = l() * N, a = (l() - 0.5) * 1.1 + (l() < 0.25 ? 1.57 : 0), L = 6 + l() * l() * 90, v = (60 + l() * 170) | 0; g.strokeStyle = `rgb(${v >> 3},0,${v})`; g.lineWidth = 0.5 + l() * l() * 1.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + l() * 4, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } g.globalCompositeOperation = 'source-over';
    const d = g.getImageData(0, 0, N, N), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = (l() - 0.5) * 62; p[i] += v; p[i + 1] += (l() - 0.5) * 50; } g.putImageData(d, 0, 0); FM = new THREE.CanvasTexture(c); FM.wrapS = FM.wrapT = THREE.RepeatWrapping; FM.anisotropy = 4; return FM;
  }
  // rzut faktury w układzie broni (trójpłaszczyznowo), ziarno odkształca też normalną
  function zFaktura(m, skala, jasno) {
    m.onBeforeCompile = (s) => { s.uniforms.fakt = { value: faktura() }; s.vertexShader = 'varying vec3 vPb; varying vec3 vNb;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPb = position; vNb = normal;');
      s.fragmentShader = 'uniform sampler2D fakt; varying vec3 vPb; varying vec3 vNb; vec3 fK; vec2 fU;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n { vec3 a = abs(vNb); fU = (a.x > a.y && a.x > a.z ? vPb.zy : a.y > a.z ? vPb.zx : vPb.xy) * ${skala.toFixed(1)}; fK = texture2D(fakt, fU).rgb; float dr = texture2D(fakt, fU * 3.7).r; diffuseColor.rgb *= ${jasno.toFixed(2)} * (0.45 + 0.75 * fK.r + 0.45 * (dr - 0.35)); diffuseColor.rgb += vec3(0.20, 0.205, 0.215) * smoothstep(0.35, 0.9, fK.b); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * (0.62 + 0.75 * fK.g) - 0.30 * smoothstep(0.35, 0.9, fK.b), 0.16, 1.0);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float e = 0.004, h0 = texture2D(fakt, fU * 3.7).r; vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); float hx = dFdx(h0), hy = dFdy(h0); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * 0.00022); }'); };
    m.customProgramCacheKey = () => 'fakt' + skala + jasno; return m;
  }
  // lakier broni: barwa i przetarcie krawędzi z wierzchołków (lak), ślady zużycia z mapy (m_lakier: jasne = goły metal, ciemne = brud)
  // rodzaj: 'pelny' = z fakturą, połyskiem i wypukłością; 'prosty' = sama barwa (boty, Niska)
  function lakier(m, prosty) {
    const jak = prosty ? '' : `fakt`; m.onBeforeCompile = (s) => {
      s.uniforms.zuz = { value: Z.tex('m_lakier', 'img') }; if (jak) s.uniforms.fakt = { value: faktura() };
      s.vertexShader = 'attribute vec4 lak; varying vec4 vLak; varying vec2 vZu;' + (jak ? ' varying vec3 vPb; varying vec3 vNb;' : '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLak = vec4(lak.rgb * lak.rgb, lak.a); vZu = uv;' + (jak ? ' vPb = position; vNb = normal;' : ''));
      const wsp = 'uniform sampler2D zuz; varying vec4 vLak; varying vec2 vZu;\n';
      if (!jak) { s.fragmentShader = wsp + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float Y = texture2D(zuz, vZu).r, w = max(smoothstep(0.56, 0.92, Y) * 0.85, vLak.a * 0.50), d = smoothstep(0.47, 0.06, Y); vec3 b = mix(vLak.rgb, vec3(dot(vLak.rgb, vec3(0.35, 0.5, 0.15))), 0.36) * mix(1.0, 0.25, d); diffuseColor.rgb *= mix(b, b * 1.7 + vec3(0.18, 0.142, 0.092) * mix(0.35, 1.0, smoothstep(0.025, 0.075, dot(vLak.rgb, vec3(0.333)))), w); }'); return; }
      s.fragmentShader = wsp + 'uniform sampler2D fakt; varying vec3 vPb; varying vec3 vNb; float zW, zD, zY; vec3 fK; vec2 fU;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 { vec3 a = abs(vNb); fU = (a.x > a.y && a.x > a.z ? vPb.zy : a.y > a.z ? vPb.zx : vPb.xy) * 7.0; fK = texture2D(fakt, fU).rgb; vec3 f2 = texture2D(fakt, fU * 2.7 + 0.31).rgb; zY = texture2D(zuz, vZu).r;
 float kr = vLak.a * smoothstep(0.40, 0.66, 0.5 * fK.r + 0.5 * f2.r + 0.20 * vLak.a - 0.12) * 0.9, ry = smoothstep(0.25, 0.75, fK.b) * 0.75 + smoothstep(0.40, 0.90, f2.b) * 0.35; zD = smoothstep(0.475, 0.05, zY); zW = clamp(max(max(smoothstep(0.55, 0.93, zY), kr), ry * (1.0 - zD)), 0.0, 1.0);
 vec3 b = vLak.rgb * (0.20 + 0.52 * fK.r + 0.32 * f2.r); b *= mix(vec3(1.0), vec3(0.20, 0.17, 0.14), zD); diffuseColor.rgb *= mix(b, b * 1.5 + vec3(0.270, 0.205, 0.120) * mix(0.30, 1.0, smoothstep(0.025, 0.075, dot(vLak.rgb, vec3(0.333)))), zW); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * (0.78 + 0.45 * fK.g) - 0.24 * zW + 0.22 * zD, 0.26, 1.0);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = clamp(metalnessFactor + 0.42 * zW - 0.3 * zD, 0.0, 1.0);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float h0 = texture2D(fakt, fU * 3.7).r; vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); float hx = dFdx(h0) * 0.00012 - dFdx(zY) * 0.00045, hy = dFdy(h0) * 0.00012 - dFdy(zY) * 0.00045; vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2)); }');
    }; m.customProgramCacheKey = () => 'lakier' + jak; return m;
  }
  // WLASNE: rodzaj materiału własnych części -> [szorstkość, metaliczność, skala faktury, jasność]
  const WLASNE = { ostrze: [0.24, 0.85, 8, 1.15], szklo: [0.14, 0.25, 5, 1.05], granat: [0.42, 0.5, 8, 0.9] }, LAKIER = { lakier: [0.62, 0.22], stal: [0.44, 0.62] };
  function materialBroni(n, tani) {
    const id = n + (tani === 'reka' ? 'r' : tani ? 't' : ''), c = tani === 'reka' ? 0.56 : 1.1; if (matB[id]) return matB[id]; const w = WLASNE[n], q = LAKIER[n]; let m;
    if (q) { m = tani ? lakier(new THREE.MeshLambertMaterial({ color: new THREE.Color(c, c, c) }), true) : lakier(new THREE.MeshStandardMaterial({ roughness: q[0], metalness: q[1] }), false); m.userData.lakier = n; }
    else if (tani) m = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.3, 1.3, 1.3), side: n === 'szklo' ? THREE.DoubleSide : THREE.FrontSide });
    else m = zFaktura(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: w[0], metalness: w[1] }), w[2], w[3]); return (matB[id] = m);
  }
  // pomocnik do własnych, toczonych części: profil [[promień, wysokość, kolor?]...]
  const toczone = (s, prof, m, kol, seg) => { let c = kol; for (let i = 0; i < prof.length - 1; i++) { if (prof[i][2] !== undefined) c = prof[i][2]; const g = new THREE.LatheGeometry([new THREE.Vector2(prof[i][0], prof[i][1]), new THREE.Vector2(prof[i + 1][0], prof[i + 1][1])], seg || 28); s.dodaj(g, m, c); } };
  const MX = (x, y, z, rx, ry, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z);
  const klocek = (s, w, h, d, r, m, k) => { const q = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; q.moveTo(-a, -b - r); q.lineTo(a, -b - r); q.lineTo(a + r, -b); q.lineTo(a + r, b); q.lineTo(a, b + r); q.lineTo(-a, b + r); q.lineTo(-a - r, b); q.lineTo(-a - r, -b); const g = new THREE.ExtrudeGeometry(q, { depth: d - 2 * r, bevelEnabled: true, bevelSize: 0, bevelThickness: r, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -d / 2 + r); s.dodaj(g, m, k); };
  const { OPT, SZ } = GRA.CELOWNIK; // wysokość osi celownika nad osią broni i okienko
  function granat(n) { // własne modele: odłamkowy (jajo z rowkami) i oślepiający (perforowany walec)
    const s = new GRA.Siatka(), I = new THREE.Matrix4(), S = 0x8a8d90, D = 0x2b2d30; let yg, rg;
    if (n === 'odlamkowy') {
      const Z1 = 0x4a5236, Z2 = 0x3c432c, pr = [[0, -0.0465, Z2]]; for (let i = 1; i < 24; i++) { const t = -1.42 + (i / 24) * 2.86, c = i % 4 === 0 ? 0.95 : 1; pr.push([Math.cos(t) * 0.0292 * c, -0.008 + Math.sin(t) * 0.0385, i > 16 && i < 19 ? 0xb8952e : i % 4 === 0 ? Z2 : Z1]); } pr.push([0.0125, 0.03]); toczone(s, pr, I, Z1, 36); yg = 0.03; rg = 0.0125;
    } else {
      const K = 0x6f7674, C = 0x1b1d1f; toczone(s, [[0, -0.05, C], [0.0205, -0.05], [0.0238, -0.0475], [0.0238, -0.0395], [0.0212, -0.0375, K], [0.0212, -0.0055], [0.0216, -0.005, 0x9a3f34], [0.0216, 0.001], [0.0212, 0.0015, K], [0.0212, 0.0245], [0.0238, 0.0265, C], [0.0238, 0.0335], [0.0205, 0.036], [0.0118, 0.036]], I, K, 24);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = ((i + (r % 2) * 0.5) / 6) * 6.283, g = new THREE.CircleGeometry(0.0043, 14); s.dodaj(g, MX(Math.sin(a) * 0.02135, [-0.029, -0.0145, 0.0135][r], Math.cos(a) * 0.02135, 0, a, 0), 0x0b0c0d); const o = new THREE.RingGeometry(0.0043, 0.0053, 14); s.dodaj(o, MX(Math.sin(a) * 0.0215, [-0.029, -0.0145, 0.0135][r], Math.cos(a) * 0.0215, 0, a, 0), 0xa8aeae); } yg = 0.036; rg = 0.0118;
    }
    toczone(s, [[rg, yg - 0.001, D], [rg + 0.0008, yg + 0.003], [rg + 0.0008, yg + 0.008], [0.0092, yg + 0.0095, S], [0.0092, yg + 0.021], [0.0075, yg + 0.0235], [0, yg + 0.0235]], I, D, 20);
    // łyżka: wygięta blacha wzdłuż korpusu, zawleczka z kółkiem
    const R0 = n === 'odlamkowy' ? 0.0325 : 0.0262, tor = [[-0.006, yg + 0.0245], [0.006, yg + 0.0255], [0.0145, yg + 0.0225], [R0 * 0.72, yg + 0.013], [R0 * 0.98, yg - 0.004], [R0 * 1.03, yg - 0.02], [R0 * 1.03, yg - 0.044], [R0 * 0.99, yg - 0.056]]; for (let i = 0; i < tor.length - 1; i++) { const a = tor[i], b = tor[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); klocek(s, 0.0105, 0.0016, L + 0.0012, 0.0005, MX(-(a[0] + b[0]) / 2 * 0.35, (a[1] + b[1]) / 2, -(a[0] + b[0]) / 2 * 0.94).multiply(new THREE.Matrix4().makeRotationY(0.355)).multiply(new THREE.Matrix4().makeRotationX(Math.atan2(b[1] - a[1], b[0] - a[0]))), 0x9b9d98); }
    s.dodaj(new THREE.CylinderGeometry(0.0009, 0.0009, 0.027, 8), MX(-0.001, yg + 0.0155, 0.0015, 0, 0, Math.PI / 2), 0xb8bcc0); s.dodaj(new THREE.TorusGeometry(0.0118, 0.0011, 8, 26), MX(-0.0155, yg + 0.0055, 0.0045, 0.25, 1.15, 0), 0xc4c8cc);
    return s.geo();
  }
  // części broni: [nazwa, geometria, materiał]. Zwykła: do rąk gracza; tania: boty i ziemia (prostsza bryła, zamek i celownik w jednym kawałku z korpusem)
  const Z_CELOWNIKIEM = { karabin: 1, pm: 1, tur: 1 }, RUCHOME = { magazynek: 1, czolenko: 1 };
  function razem(L) { // skleja kilka brył o tych samych atrybutach w jedną
    if (L.length === 1) return L[0]; const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv', 'lak']) { const a = L.map((q) => q.attributes[n]), T = a[0].array.constructor, t = new T(a.reduce((s, q) => s + q.array.length, 0)); let o = 0; for (const q of a) { t.set(q.array, o); o += q.array.length; } g.setAttribute(n, new THREE.BufferAttribute(t, a[0].itemSize, a[0].normalized)); } g.computeBoundingSphere(); return g;
  }
  function czesciBroni(n, tani) {
    const id = n + (tani ? 't' : ''); if (pamB[id]) return pamB[id]; const w = [], D = (k, g, mat) => { g.userData.stale = true; w.push([k, g, mat]); };
    if (n === 'odlamkowy' || n === 'blysk') D('a', pamB['g' + n] || (pamB['g' + n] = granat(n)), materialBroni('granat', tani));
    else {
      const q = GRA.modelWlasny(n, tani), kol = Z_CELOWNIKIEM[n] ? GRA.modelWlasny('kolimator', tani).a[0] : null, L = []; for (const k in q) if (tani && LAKIER[q[k][1]] && !RUCHOME[k]) L.push(q[k][0]); else D(k, q[k][0], materialBroni(q[k][1], tani));
      if (kol) { if (tani) L.push(kol); else D('kolimator', kol, materialBroni('lakier')); } if (L.length) D('korpus', razem(L), materialBroni('lakier', true));
    }
    return (pamB[id] = w);
  }
  GRA.bronModel = (n, tani) => { const g = new THREE.Group(); for (const [k, geo, m] of czesciBroni(n, tani)) { const s = new THREE.Mesh(geo, m); s.name = k; g.add(s); } return g; };
  const UCHWYT = { karabin: { wylot: v3(0, 0.022, -0.55) }, strzelba: { wylot: v3(0, 0.0305, -0.56) }, pm: { wylot: v3(0, 0.026, -0.45) }, kos: { wylot: v3(0, 0.0305, -0.5) }, snajperka: { wylot: v3(0, 0.033, -0.74) }, tur: { wylot: v3(0, 0.038, -0.62) }, noz: { wylot: v3() }, molotow: { wylot: v3() }, pistolet: { wylot: v3(0, 0.063, -0.165) }, odlamkowy: { wylot: v3() }, blysk: { wylot: v3() } };

  // ---------------------------------------------------------------- widok z oczu gracza (osobna scena rysowana na wierzchu)
  function gwiazda() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); g.translate(64, 64); const r = g.createRadialGradient(0, 0, 0, 0, 0, 60); r.addColorStop(0, 'rgba(255,250,225,1)'); r.addColorStop(0.18, 'rgba(255,220,130,.95)'); r.addColorStop(0.5, 'rgba(255,140,40,.4)'); r.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = r; const l = GRA.losowy(6); g.beginPath(); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, q = i % 2 ? 14 + l() * 10 : 30 + l() * 32; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const WIDOK = { // położenie broni przy biodrze i przy celowaniu
    karabin: { b: [0.118, -0.175, -0.385], c: [0, -OPT, -0.262] }, pistolet: { b: [0.1, -0.135, -0.37], c: [0, -0.0835, -0.36] }, odlamkowy: { b: [0.13, -0.12, -0.34], c: [0.13, -0.12, -0.34] },
    strzelba: { b: [0.115, -0.161, -0.388], c: [0, -0.080, -0.25] }, pm: { b: [0.107, -0.161, -0.350], c: [0, -OPT, -0.235] }, molotow: { b: [0.13, -0.135, -0.34], c: [0.13, -0.135, -0.34] },
    kos: { b: [0.113, -0.163, -0.388], c: [0, -0.080, -0.25] }, snajperka: { b: [0.120, -0.190, -0.38], c: [0, -0.088, -0.20] }, tur: { b: [0.124, -0.184, -0.375], c: [0, -OPT, -0.250] }, noz: { b: [0.17, -0.125, -0.44], c: [0.17, -0.125, -0.44] },
  }; WIDOK.blysk = WIDOK.odlamkowy; const DLUGA = { karabin: 1, strzelba: 1, pm: 1, kos: 1, snajperka: 1, tur: 1 }, KOLIM = { karabin: 1, pm: 1, tur: 1 }, ZAMEK = 1.15; // ZAMEK: ruch rączki snajperki po strzale (s)
  // rękawice i rękawy: skóra na dłoni, kamuflaż drużyny na rękawie
  const pamD = {};
  // rękawice: gruby ciemny materiał, naszywane wzmocnienia i widoczne szwy; rękaw: ciemna tkanina układająca się w fałdy.
  // uB = punkt na tkaninie w metrach (x w poprzek, y wzdłuż ręki), hF = wysokość faktury w metrach
  function matDloni(d) {
    if (pamD[d]) return pamD[d]; const t = (k) => { const q = Z.tex('skora', k); if (q) q.repeat.set(16, 16); return q; }, sr = Z.dane.skora.sr, j = Math.pow((sr[0] + sr[1] + sr[2]) / 765, 2.2), rek = d === 'A' ? 'vec3(0.030, 0.029, 0.031)' : 'vec3(0.036, 0.030, 0.025)', man = d === 'A' ? 'vec3(0.0130, 0.0155, 0.0215)' : 'vec3(0.0310, 0.0215, 0.0145)', nic = d === 'A' ? 'vec3(0.078, 0.070, 0.060)' : 'vec3(0.095, 0.072, 0.050)';
    const m = new THREE.MeshStandardMaterial({ map: t('diff'), normalMap: t('nor'), normalScale: new THREE.Vector2(1.2, 1.2), vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.fakt = { value: faktura() }; s.vertexShader = 'attribute float strefa; varying float vStrefa;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vStrefa = strefa;');
      s.fragmentShader = `uniform sampler2D fakt; varying float vStrefa; float hF;
 // szew: rowek i przerywana nić; d = odległość od linii, t = wzdłuż linii
 vec2 szew(float d, float t) { d = abs(d); return vec2(smoothstep(0.0030, 0.0004, d), smoothstep(0.0011, 0.0006, abs(d - 0.0021)) * smoothstep(0.30, 0.42, abs(fract(t * 210.0) - 0.5) + 0.12)); }\n` + s.fragmentShader.replace('#include <map_fragment>', `float jS = dot(texture2D(map, vMapUv).rgb, vec3(0.333)) / ${j.toFixed(4)}; vec2 uB = vMapUv / 16.0; float du = texture2D(fakt, uB * 1.7, 4.0).r, dr = texture2D(fakt, uB * 9.0).g; vec3 kT; vec2 sz;
 if (vStrefa < 0.5) { // rękaw
  float a = sin(uB.y * 41.0 + uB.x * 17.0 + du * 17.0), b = abs(sin(uB.y * 63.0 - uB.x * 31.0 + du * 23.0)), f = sqrt(abs(a) + 0.004) * (0.5 + 0.5 * smoothstep(0.35, 0.65, du)); hF = f * 0.0052 + b * 0.0022;
  vec2 w = fract(uB * vec2(420.0, 420.0)) - 0.5; sz = max(szew(uB.y - 0.022, uB.x), szew(abs(fract(uB.x / 0.2 + 0.25) - 0.5) * 0.2, uB.y)); hF -= sz.x * 0.0011;
  kT = ${man} * (0.25 + 1.05 * f + 0.35 * b) * (0.88 + 0.24 * step(0.0, w.x * w.y)) * mix(1.0, jS, 0.4) * (0.75 + 0.5 * dr);
 } else { // rękawica: szwy wzdłuż palców, naszyte wzmocnienie na grzbiecie, opaska na nadgarstku
  sz = max(szew(abs(fract(uB.x / 0.1) - 0.5) * 0.1 - 0.05, uB.y), max(szew(uB.y - 0.048, uB.x), szew(uB.y - 0.001, uB.x))); float lata = smoothstep(0.047, 0.049, uB.y) * smoothstep(0.112, 0.110, uB.y); sz = max(sz, szew(uB.y - 0.111, uB.x) * 0.8);
  vec2 w = abs(fract(uB * 300.0) - 0.5); float sp = smoothstep(0.62, 0.20, w.x + w.y); hF = sp * 0.00030 * (1.0 - lata) + lata * 0.0008 - sz.x * 0.0012 + 0.0010 * sin(uB.y * 260.0 + du * 9.0) * smoothstep(0.5, 0.7, du);
  kT = ${rek} * mix(0.78 + 0.34 * sp, 0.62 + 0.3 * dr, lata) * mix(1.0, jS, 0.6) * (0.65 + 0.75 * dr) * (0.7 + 0.6 * du) * 1.5;
 }
 kT = mix(kT * (1.0 - 0.55 * sz.x), ${nic}, sz.y * 0.85); diffuseColor.rgb *= kT;`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); float hx = dFdx(hF), hy = dFdy(hF); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); normal = normalize(abs(det) * normal + sign(det) * (hx * r1 + hy * r2) * 0.9); }');
    };
    m.customProgramCacheKey = () => 'dlon' + d; return (pamD[d] = m);
  }
  // lewa dłoń jako lustrzane odbicie prawej
  const lustro = (g) => { const h = g.clone(); for (const n of ['position', 'normal']) { const a = h.attributes[n]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); a.needsUpdate = true; } if (h.attributes.tangent) h.deleteAttribute('tangent'); const x = h.index; if (x) for (let i = 0; i < x.count; i += 3) { const t = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, t); } h.computeBoundingSphere(); return h; };
  function cazki() { // szczypce do przewodów: dwa ramiona na sworzniu
    const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.35, metalness: 0.85 }), gu = new THREE.MeshStandardMaterial({ color: 0xc8372a, roughness: 0.7 }); for (const z of [1, -1]) { const r = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.008, 0.055), st), b = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0075, 0.11, 10), gu); a.position.set(z * 0.0055, 0, -0.03); b.rotation.x = Math.PI / 2; b.rotation.z = z * -0.12; b.position.set(z * 0.014, 0, 0.055); r.add(a, b); g.add(r); if (z > 0) g.a = r; else g.d = r; } const s = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 12), st); g.add(s); return g;
  }
  // rękaw zwężony ku łokciowi: przy nożu przedramię jest blisko oczu i w pełnej grubości wyglądało jak nadmuchane
  function chudyRekaw(g0) {
    const g = g0.clone(), p = g.attributes.position, st = g.attributes.strefa, L = []; for (let i = 0; i < p.count; i++) if (st.getX(i) < 0.5) L.push(i); let z0 = 9, z1 = -9; for (const i of L) { z0 = Math.min(z0, p.getZ(i)); z1 = Math.max(z1, p.getZ(i)); }
    const sr = (f) => { const c = v3(); let n = 0; for (const i of L) if (f(p.getZ(i))) { c.x += p.getX(i); c.y += p.getY(i); c.z += p.getZ(i); n++; } return c.divideScalar(n || 1); }, A = sr((z) => z < z0 + 0.05), B = sr((z) => z > z1 - 0.05), D = B.clone().sub(A), l = D.length(); D.divideScalar(l); const q = v3(), o = v3();
    for (const i of L) { q.fromBufferAttribute(p, i); const t = o.copy(q).sub(A).dot(D), k = lerp(0.9, 0.56, GRA.clamp(t / l + 0.1, 0, 1)); o.copy(A).addScaledVector(D, t); q.sub(o).multiplyScalar(k).add(o); p.setXYZ(i, q.x, q.y, q.z); }
    p.needsUpdate = true; g.computeBoundingSphere(); return g;
  }
  const DL_ = v3(-0.02, -0.06, 0.17);
  const plyn = (t, a, b) => { t = GRA.clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  GRA.Rece = class {
    constructor() {
      this.sc = new THREE.Scene(); this.kam = new THREE.PerspectiveCamera(52, 1, 0.01, 5); this.hemi = new THREE.HemisphereLight(0xffffff, 0x808080, 2.2); this.sc.add(this.hemi); this.sl = new THREE.DirectionalLight(0xffffff, 2.4); this.zwykleSwiatlo(); this.sc.add(this.sl); this.blysk = new THREE.PointLight(0xffb050, 0, 3); this.blysk.position.set(0.1, 0.05, -0.75); this.sc.add(this.blysk);
      this.x = 0; this.y = 0; this.kick = 0; this.zm = 1; this.faza = 0; this.cel = 0; this.pop = ''; this.og = 0; this.s = null;
    }
    zwykleSwiatlo() { this.sl.color.setRGB(1.55, 1.20, 0.80); this.sl.position.set(-1.7, 1.5, 0.9); } // miękkie, ciepłe, z lewego boku: wydobywa krawędzie broni
    przygotuj() { // raz, gdy modele są już wczytane
      if (this.g) return; this.g = new THREE.Group(); this.sc.add(this.g); this.m = {}; this.dl = []; const dlon = (b, n) => { const g = Z.geo('m_dlonie', n); g.computeBoundingSphere(); const m = new THREE.Mesh(g); m.name = n; m.frustumCulled = false; b.add(m); this.dl.push(m); return m; };
      for (const n of GRA.KOLEJNOSC) { const b = (this.m[n] = new THREE.Group()), br = GRA.bronModel(n); b.br = br; b.add(br); b.visible = false; for (const k of ['magazynek', 'zamek', 'czolenko']) b[k] = br.getObjectByName(k); if (DLUGA[n]) { b.p = dlon(b, 'kar_p'); b.l = dlon(b, 'kar_l'); b.mg = dlon(b, 'kar_m'); b.mg.visible = false; } else if (n === 'pistolet') { b.p = dlon(b, 'pis_p'); b.l = dlon(b, 'pis_l'); } else if (n === 'noz') { b.p = dlon(b, 'kar_p'); b.p.geometry = chudyRekaw(b.p.geometry); } else b.p = dlon(b, 'gra_p'); this.g.add(b); }
      // bomba w dłoniach (podkładanie) i cążki (rozbrajanie)
      if (GRA.modelBomby) { const b = (this.mb = new THREE.Group()); b.b = GRA.modelBomby(); b.b.zegar('--:--'); b.add(b.b); b.l = dlon(b, 'kar_l'); b.p = dlon(b, 'gra_p'); b.q = dlon(b, 'gra_p'); b.q.geometry = lustro(b.q.geometry); b.c = cazki(); b.add(b.c); b.visible = false; this.g.add(b); }
      this.ogien = new THREE.Sprite(new THREE.SpriteMaterial({ map: gwiazda(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); this.ogien.visible = false; this.g.add(this.ogien);
      // czerwona kropka i lekko zabarwione szkło
      const kc = document.createElement('canvas'); kc.width = kc.height = 64; const q = kc.getContext('2d', { willReadFrequently: true }), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,170,1)'); gr.addColorStop(0.2, 'rgba(255,50,30,1)'); gr.addColorStop(0.34, 'rgba(255,20,10,.55)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64);
      this.kropka = new THREE.Mesh(new THREE.PlaneGeometry(0.0044, 0.0044), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(kc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.kropka.position.set(0, OPT, SZ.z + 0.003); this.kropka.renderOrder = 3;
// szybka: przezroczysta w środku, z powłoką odbijającą niebo i smugą światła
      const sz = (this.szklo = new THREE.Mesh(new THREE.PlaneGeometry(SZ.w * 2, SZ.h * 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { niebo: { value: new THREE.Color(0.6, 0.75, 1) }, faza: { value: 0 } }, vertexShader: 'varying vec2 u; varying vec3 v; varying vec3 n; void main(){ u = uv * 2.0 - 1.0; vec4 p = modelViewMatrix * vec4(position, 1.0); v = normalize(-p.xyz); n = normalize(normalMatrix * vec3(0.0, 0.16, 1.0)); gl_Position = projectionMatrix * p; }',
        fragmentShader: 'uniform vec3 niebo; uniform float faza; varying vec2 u; varying vec3 v; varying vec3 n; void main(){ float f = 0.17 + 0.70 * pow(1.0 - abs(dot(v, n)), 2.2); vec3 r = reflect(-v, n); float sm = smoothstep(0.10, 0.0, abs(u.x * 0.9 + u.y * 0.45 - 0.35 + faza + r.x * 0.6)) * 0.22 + smoothstep(0.04, 0.0, abs(u.x * 0.9 + u.y * 0.45 - 0.08 + faza + r.x * 0.6)) * 0.14; float br = smoothstep(0.80, 1.0, max(abs(u.x), abs(u.y))); vec3 pow_ = mix(vec3(0.35, 0.62, 1.0), vec3(1.0, 0.45, 0.30), clamp(0.5 + u.y * 0.6 + r.x, 0.0, 1.0)); vec3 c = niebo * f + pow_ * (f * 0.55 + br * 0.10) + sm; gl_FragColor = vec4(c, clamp(f * 0.9 + sm + br * 0.22, 0.0, 0.85)); }' }))); sz.position.set(0, OPT, SZ.z + 0.002); sz.renderOrder = 2; this.kolim = new THREE.Group(); this.kolim.add(this.kropka, sz); this.m.karabin.add(this.kolim);
      // odbicia na metalu: proste studio (niebo, horyzont, ziemia) zamiast czerni
      this.oto = {}; this.jasno = 1; // jak jasno jest tam, gdzie stoi gracz (noc, deszcz)
    }
    otoczenie(ren, sw) { // mapa odbić z barw światła mapy
      const id = [sw.gora, sw.dol].join(); if (!this.oto[id]) { const s = new THREE.Scene(), g = new THREE.SphereGeometry(5, 24, 16), c = [], p = g.attributes.position, a = new THREE.Color(sw.gora), b = new THREE.Color(sw.dol), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 5, x = p.getX(i) / 5; if (y > 0) k.copy(a).multiplyScalar(0.55 + 1.6 * Math.exp(-Math.pow((y - 0.55) * 4, 2)) + 0); else k.copy(b).multiplyScalar(0.35 + 0.3 * (1 + y)); { const w = Math.max(0, -x - 0.35) * Math.exp(-Math.pow((y - 0.18) * 3.2, 2)) * 3.4; k.r += w; k.g += w * 0.80; k.b += w * 0.56; } c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const pm = new THREE.PMREMGenerator(ren); this.oto[id] = pm.fromScene(s, 0.03).texture; pm.dispose(); g.dispose(); }
      this.sc.environment = this.oto[id]; this.sc.environmentIntensity = 0.85; this.szklo.material.uniforms.niebo.value.set(sw.gora); this.hemi.intensity = 0.9;
    }
    prosto(tak) { if (this.pr === tak || !this.m) return; this.pr = tak; for (const n in this.m) this.m[n].br.traverse((o) => { if (o.isMesh) { o.userData.mat = o.userData.mat || o.material; const r = tak && o.userData.mat.userData.lakier; o.material = r ? materialBroni(r, 'reka') : o.userData.mat; } }); } // Niska: tańszy materiał broni
    ustaw(druzyna) { this.przygotuj(); this.s = true; const m = matDloni(druzyna); for (const d of this.dl) d.material = m; this.pop = ''; this.po = 0; this.rz = null; }
    cios(mocny) { this.ct = 0; this.cm = mocny; this.strona = mocny ? 1 : -(this.strona || -1); } // kolejne szybkie cięcia na przemian z prawej i z lewej
    _bomba(r, dt) { // podkładanie: dłonie trzymają skrzynkę i wstukują kod; rozbrajanie: cążki przecinają kolejne przewody
      const m = this.mb, k = plyn(this.bo, 0.5, 1); m.visible = this.bo > 0.5 && !!r; if (!m.visible) return; const t = (this.boT = (this.boT || 0) + dt), po = r.co === 'podklada', u = r.t / r.ile; m.b.visible = po; m.l.visible = po; m.q.visible = m.c.visible = !po;
      m.position.set(0, -0.17 - (1 - k) * 0.3 - (po ? plyn(u, 0.75, 1) * 0.07 : 0), -0.46); m.rotation.set(po ? 0.42 : 0.12, 0, 0);
      if (po) { m.b.position.set(-0.01, 0.0, 0); m.b.scale.setScalar(0.56); const s = Math.abs(Math.sin(t * 7)) * 0.012; m.l.position.set(-0.085, 0.045, 0.19); m.l.rotation.set(0, -0.35, 0.1); m.p.position.set(0.040, 0.105 - s, 0.075); m.p.rotation.set(-0.55, 0.25, 0.1); }
      else { const c = Math.sin(t * 2.6), sc = plyn(Math.max(0, Math.sin(t * 2.6)), 0.55, 1); const oz = Math.cos(t * 1.3) * 0.012, ox = c * 0.012, roz = (1 - sc) * 0.022; m.p.position.set(0.062 + roz + ox, -0.005, 0.05 + oz); m.p.rotation.set(-0.5, 0.35, 0.1); m.q.position.set(-0.062 - roz + ox, -0.005, 0.05 + oz); m.q.rotation.set(-0.5, -0.35, -0.1); m.c.scale.setScalar(1.35); m.c.position.set(ox, 0.055, -0.045 + oz); m.c.rotation.set(0.25, 0, 0); m.c.a.rotation.y = 0.05 + (1 - sc) * 0.16; m.c.d.rotation.y = -0.05 - (1 - sc) * 0.16; }
    }
    strzal(b) { this.kick = Math.min(1.6, this.kick + (b === 'strzelba' || b === 'snajperka' ? 1.5 : b === 'tur' ? 0.75 : 1)); this.pompa = b === 'strzelba' ? 0.62 : b === 'snajperka' ? ZAMEK : 0; this.og = 0.045; this.bok = (Math.random() - 0.5) * 2; this.ogien.material.rotation = Math.random() * 6; }
    aktualizuj(g, dt, mx, my, aspekt) {
      if (!this.s) return; if (this.kam.aspect !== aspekt) { this.kam.aspect = aspekt; this.kam.updateProjectionMatrix(); }
      // wyrzucony granat: dłoń kończy zamach, zanim zmieni się broń
      if (g.rzut) this.rz = g.bron; else if (this.rz) { this.po = 0.3; this.poB = this.rz; this.rz = null; } this.po = Math.max(0, this.po - dt); const zam0 = this.po > 0 && g.zywy;
      const n = zam0 ? this.poB : g.bron, kar = !!DLUGA[n], st = n === 'strzelba', snaj = n === 'snajperka', B = GRA.BRONIE[n], U = UCHWYT[n], b = this.m[n], W = WIDOK[n], brak = B.granat && !zam0 && g.ammo[n].mag === 0;
      for (const k in this.m) this.m[k].visible = k === n && !brak; b.br.visible = !zam0;
      { const r = g.robi && this.mb; this.bo = GRA.clamp((this.bo || 0) + (r ? dt : -dt) * 5, 0, 1); if (r) this.boR = g.robi; if (this.mb) this._bomba(this.boR, dt); if (this.bo > 0.5) b.visible = false; this.zm = Math.max(this.zm, this.bo > 0.5 ? 1 : this.bo * 2); }
      if (this.pop !== n) { this.pop = n; this.zm = 1; if (KOLIM[n]) b.add(this.kolim); this.pompa = 0; } if (zam0) this.zm = 0; this.zm = Math.max(0, this.zm - dt * 3.2);
      const cel = g.celuje && !(g.przel > 0) ? 1 : 0; this.cel += (cel - this.cel) * (1 - Math.exp(-dt * 14)); const c = this.cel, e = 1 - c;
      this.x += (GRA.clamp(-mx * 0.0007, -0.05, 0.05) - this.x) * Math.min(1, dt * 9); this.y += (GRA.clamp(my * 0.0007, -0.05, 0.05) - this.y) * Math.min(1, dt * 9);
      this.kick *= Math.exp(-dt * 13); this.faza += (g.vh || 0) * dt * 1.75; this.odd = (this.odd || 0) + dt; const cr = g.naZiemi ? Math.min(1.1, (g.vh || 0) / 4.6) : 0; this.krok = lerp(this.krok || 0, cr, 1 - Math.exp(-dt * 8)); this.pow = lerp(this.pow || 0, g.naZiemi ? 0 : GRA.clamp((g.vy || 0) * 0.006, -0.03, 0.03), 1 - Math.exp(-dt * 10)); const a = this.krok * (1 - c * 0.86), k = this.kick, f = this.faza;
      let x = W.b[0] * e + W.c[0] * c, y = W.b[1] * e + W.c[1] * c, z = W.b[2] * e + W.c[2] * c, rx = 0, ry = (kar ? 0.080 : 0.035) * e, rz = (kar ? -0.075 : -0.03) * e; // długa broń lekko odwrócona: widać jej bok
      // chód: ósemka w rytm kroków, broń lekko opada i przechyla się
      x += Math.sin(f) * 0.0125 * a + this.x * (0.4 + 0.6 * e); y += -Math.abs(Math.cos(f)) * 0.0125 * a + 0.004 * a + this.y * (0.4 + 0.6 * e) - this.zm * this.zm * 0.32 - this.pow * e + Math.sin(this.odd * 1.6) * 0.0014 * e; z += Math.sin(f * 2) * 0.004 * a; rz += Math.sin(f) * 0.022 * a + this.x * 0.7 * e; rx += Math.sin(f * 2 + 0.6) * 0.009 * a - this.y * 0.5 * e; ry += Math.sin(f) * 0.012 * a + this.x * 0.5 * e;
      // odrzut: cofnięcie, podbicie i drobny skręt
      z += k * (st || snaj ? 0.055 : kar ? 0.03 : 0.022) * (0.45 + 0.55 * e); rx += k * (st || snaj ? 0.10 : kar ? 0.026 : 0.11) * (e * 0.8 + 0.2) - this.zm * 0.75; y += k * (kar ? 0.003 : 0.008) * e; rz += k * (this.bok || 0) * 0.02 * e; ry += k * (this.bok || 0) * 0.008 * e;
      const mag = b.magazynek, zam = b.zamek; if (mag) { mag.position.set(0, 0, 0); mag.visible = true; } if (zam && !snaj) zam.position.z = Math.min(0.03, k * 0.04) + (g.ammo[n].mag === 0 && !(g.przel > 0) ? (n === 'pm' ? 0.034 : 0.026) : 0); b.p.position.set(0, 0, 0);
      if (snaj) { // zamek czterotaktowy: rączka w górę, w tył, w przód, w dół; prawa dłoń idzie razem z nią
        this.pompa = g.przel > 0 ? 0 : Math.max(0, (this.pompa || 0) - dt); const t = this.pompa > 0 ? 1 - this.pompa / ZAMEK : 1, gora = plyn(t, 0.20, 0.32) * (1 - plyn(t, 0.76, 0.88)), tyl = plyn(t, 0.32, 0.50) * (1 - plyn(t, 0.56, 0.76)), dl = plyn(t, 0.06, 0.20) * (1 - plyn(t, 0.88, 1)), ob = gora * 1.0; zam.rotation.z = ob; zam.position.set(Math.sin(ob) * 0.033, 0.033 - Math.cos(ob) * 0.033, tyl * 0.075); b.p.position.set(dl * 0.030 + gora * 0.004, dl * 0.052 + gora * 0.030, -dl * 0.055 + tyl * 0.075); rz += dl * 0.34; rx += dl * 0.10 + tyl * 0.04; y += dl * 0.050; x -= dl * 0.030; z -= dl * 0.03;
      }
      if (n === 'noz') { // cięcie po łuku albo pchnięcie
        const T = this.cm ? 0.62 : 0.36; this.ct = this.ct === undefined ? 9 : this.ct + dt; const t = this.ct / T; rx += 0.06; ry += 0.40; rz += 0.52; let wb = -0.12;
        if (t < 1) { if (this.cm) { const c0 = plyn(t, 0, 0.30) * (1 - plyn(t, 0.30, 0.46)), u = plyn(t, 0.30, 0.46) * (1 - plyn(t, 0.60, 1)); z += c0 * 0.08 - u * 0.20; x += c0 * 0.02 - u * 0.12; y += c0 * 0.02 + u * 0.055; rx -= u * 0.18; rz -= u * 0.12; wb -= u * 0.62; } else { const a0 = Math.sin(Math.min(1, t * 1.05) * Math.PI), u = (plyn(t, 0.05, 0.5) - 0.5) * 2, s = this.strona; z -= a0 * 0.13; x += a0 * (-0.075 - s * u * 0.17); y += a0 * (0.035 - u * 0.045); rz += a0 * (0.05 + s * u * 0.34); ry += a0 * (0.02 + s * u * 0.10); rx += a0 * 0.16; wb -= a0 * (0.42 + u * 0.25); } }
        b.br.rotation.x = wb; b.br.position.set(0, -0.065 + 0.065 * Math.cos(wb) + 0.1 * Math.sin(wb), 0.1 - 0.1 * Math.cos(wb) + 0.065 * Math.sin(wb)); // nadgarstek: nóż obraca się w garści
      }
      if (b.l) { b.l.position.set(0, 0, 0); b.l.rotation.set(0, 0, 0); b.l.visible = true; } if (b.mg) b.mg.visible = false;
      if (st) { // strzelba: czółenko w tył i w przód po strzale; naboje wkładane po jednym od spodu
        this.pompa = Math.max(0, (this.pompa || 0) - dt); const t = 1 - this.pompa / 0.62, p = this.pompa > 0 ? plyn(t, 0.28, 0.52) * (1 - plyn(t, 0.58, 0.86)) : 0; b.czolenko.position.z = p * 0.085; b.l.position.z = p * 0.085; rz += p * 0.10; rx += p * 0.05; y -= p * 0.012;
        this.lad = lerp(this.lad || 0, g.przel > 0 ? 1 : 0, 1 - Math.exp(-dt * 11)); const q = this.lad; y += q * 0.075; rx += q * 0.36; rz += q * 0.42; x -= q * 0.02;
        if (g.przel > 0) { const u = 1 - g.przel / B.przeladowanie, w = Math.sin(u * Math.PI), v = plyn(u, 0.5, 0.92); b.l.position.set(-0.035 * w - 0.01, -0.02 - 0.15 * (1 - v) * w - 0.02 * v, 0.19 + 0.05 * w); y += (plyn(u, 0.86, 0.93) - plyn(u, 0.93, 1)) * 0.012; } else b.l.position.addScaledVector(DL_, q);
      } else if (g.przel > 0) { // przeładowanie: przechył, lewa dłoń zabiera magazynek w dół, wraca z nowym, dobija i chwyta broń
        const t = 1 - g.przel / B.przeladowanie, q = plyn(t, 0, 0.15) * (1 - plyn(t, 0.85, 1)); y += q * (kar ? 0.1 : 0.07); x -= q * (kar ? 0.0 : 0.03); z -= q * 0.02; rx += q * (kar ? 0.3 : 0.34); rz -= q * (kar ? 0.5 : 0.38); ry += q * 0.26;
        const wyj = plyn(t, 0.24, 0.42) * (1 - plyn(t, 0.52, 0.7)), dob = plyn(t, 0.68, 0.72) - plyn(t, 0.72, 0.8), dm = wyj * 0.34; mag.position.set(-dm * 0.22, -dm, dm * 0.3); y += dob * 0.016; rx += dob * 0.03;
        if (kar) { const chw = plyn(t, 0.05, 0.2), pusc = plyn(t, 0.78, 0.94), w = chw * (1 - pusc), wM = w > 0.55, r = 1 - w; if (wM) { b.mg.visible = true; b.l.visible = false; b.mg.position.set(-dm * 0.22 - r * 0.03, -dm - r * 0.05, dm * 0.3 - r * 0.18); } else b.l.position.set(-w * 0.05, -w * 0.13, w * 0.2); }
        else { const w = plyn(t, 0.05, 0.2) * (1 - plyn(t, 0.78, 0.94)); b.l.position.set(-dm * 0.22 - w * 0.012, -dm - w * 0.035, dm * 0.3 + w * 0.012); b.l.rotation.set(0, 0, -w * 0.12); if (t < 0.8 && zam) zam.position.z = 0.026; }
      }
      if (g.rzut) { const t = plyn(1 - g.rzut.t / 0.28, 0, 1); y += t * 0.1; z += t * 0.08; x += t * 0.02; rx += t * 0.7; rz -= t * 0.25; } // zamach
      else if (zam0) { const t = 1 - this.po / 0.3, u = plyn(t, 0, 0.45), d = plyn(t, 0.35, 1); y += 0.1 * (1 - u) - d * 0.42; z += 0.08 * (1 - u) - u * 0.16; x -= u * 0.12 - 0.02; rx += 0.7 * (1 - u) - u * 0.75; rz += u * 0.2; }
      b.position.set(x, y, z); b.rotation.set(rx, ry, rz); b.updateMatrixWorld(true); this.kropka.visible = c > 0.35 && !!KOLIM[n]; this.kropka.material.opacity = GRA.clamp((c - 0.35) * 2.5, 0, 1);
      this.og -= dt; const on = this.og > 0; this.ogien.visible = on; this.blysk.intensity = on ? 2.2 : 0; if (on) { this.ogien.position.copy(U.wylot).applyMatrix4(b.matrix); const r = (st ? 0.42 : kar ? 0.26 : 0.17) * (0.8 + Math.random() * 0.45) * (1 - c * 0.45); this.ogien.scale.set(r, r, 1); }
    }
  };
})(window);
