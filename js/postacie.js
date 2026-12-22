// POSTACIE I BROŃ: żołnierz ze szkieletem i animacjami (model CC0), mundury i kamuflaż rysowane kodem,
// ręce same układają się na broni (kinematyka odwrotna) - tak samo u botów i w widoku z oczu gracza.
(function (G) {
  'use strict';
  const GRA = G.GRA, Z = GRA.zasoby;
  GRA.ZASOBY_POSTACI = ['m_postac', 'm_m4', 'm_pistolet', 'm_dlonie', 'skora'];
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), kw = () => new THREE.Quaternion();
  const V1 = v3(), V2 = v3(), V3 = v3(), V4 = v3(), V5 = v3(), V6 = v3(), Q1 = kw(), Q2 = kw(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), OX = v3(1, 0, 0), OY = v3(0, 1, 0);
  const STROJ = {
    A: { plamy: ['#62707e', '#434f5c', '#87939e', '#2a333c'], sprzet: 0x3c4754, helm: 0x4d5f74, but: 0x1d2024, znak: 0x3f8cf0, wizjer: [0.05, 0.08, 0.12] },
    B: { plamy: ['#94795a', '#664d38', '#b39a76', '#3a2c20'], sprzet: 0x54432f, helm: 0x6e5436, but: 0x241c16, znak: 0xf07a28, wizjer: [0.12, 0.07, 0.03] },
  };

  // ---------------------------------------------------------------- tkaniny
  const pamT = {};
  function kamuflaz(d) {
    if (pamT[d]) return pamT[d]; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), l = GRA.losowy(d === 'A' ? 11 : 23), K = STROJ[d].plamy; g.fillStyle = K[0]; g.fillRect(0, 0, N, N);
    for (let w = 1; w < 4; w++) for (let i = 0; i < 34; i++) { // plamy z nakładających się kół, powtarzalne na krawędziach
      let x = l() * N, y = l() * N, a = l() * 6; g.fillStyle = K[w]; const n = 4 + l.int(0, 5); for (let k = 0; k < n; k++) { const r = (w === 3 ? 8 : 15) + l() * (w === 3 ? 10 : 20); for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.beginPath(); g.ellipse(x + dx, y + dy, r * 1.3, r * 0.75, a, 0, 7); g.fill(); } x += Math.cos(a) * r * 1.2; y += Math.sin(a) * r * 0.8; a += l.zakres(-0.9, 0.9); } }
    splot(g, N, l, 14); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (pamT[d] = t);
  }
  function splot(g, N, l, sila) { const o = g.getImageData(0, 0, N, N), p = o.data; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, s = (((x + y) & 3) < 2 ? 0.5 : -0.5) * sila + (l() - 0.5) * sila * 1.6; p[i] += s; p[i + 1] += s; p[i + 2] += s; } g.putImageData(o, 0, 0); }
  function nylon() { // oporządzenie: gruby splot i przeszycia
    if (pamT.n) return pamT.n; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), l = GRA.losowy(4); g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, N, N); for (let y = 0; y < N; y += 64) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, y, N, 5); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, y + 5, N, 2); for (let x = 0; x < N; x += 8) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, y + 11, 4, 1.5); } } splot(g, N, l, 34);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (pamT.n = t);
  }
  function faldy() { // mapa normalnych: zagniecenia materiału
    if (pamT.f) return pamT.f; const N = 256, h = new Float32Array(N * N), l = GRA.losowy(8), f = []; for (let i = 0; i < 26; i++) f.push([l.int(-5, 5), l.int(1, 9), l() * 6.3, 0.4 + l()]);
    const T = (Math.PI * 2) / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (const q of f) s += Math.pow(Math.abs(Math.sin(((q[0] * x + q[1] * y) * T + q[2]) / 1 + Math.sin(x * T + q[2]) * 0.8)), 2) * q[3] / (1 + Math.abs(q[1]) * 0.5); h[y * N + x] = s; }
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), o = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * 3, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * 3, L = Math.hypot(dx, dy, 1); o.data[i] = 127 - (dx / L) * 127; o.data[i + 1] = 127 + (dy / L) * 127; o.data[i + 2] = 127 + 127 / L; o.data[i + 3] = 255; } g.putImageData(o, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return (pamT.f = t);
  }

  // ---------------------------------------------------------------- siatka żołnierza
  const PALEC = /^(Index|Middle|Ring|Pinky|Thumb)/, RAMIE = /^(UpperArm|LowerArm|Wrist|Index|Middle|Ring|Pinky|Thumb)/;
  const baza = {}; let WZOR = null;
  function wzor() { // model w pozycji wyjściowej + zapamiętane ustawienia kości
    if (WZOR) return WZOR; const gl = Z.dane.m_postac.gltf, sc = gl.scene; let me = null; sc.traverse((o) => { if (o.isSkinnedMesh) me = o; }); me.skeleton.pose(); sc.updateMatrixWorld(true);
    const poz = {}, kwSw = {}, kwL = {}, pL = {}; for (const b of me.skeleton.bones) { poz[b.name] = b.getWorldPosition(v3()); kwSw[b.name] = b.getWorldQuaternion(kw()); kwL[b.name] = b.quaternion.clone(); pL[b.name] = b.position.clone(); }
    // zgięcie palców wokół osi poprzecznej dłoni (w pozycji T dłoń leży wzdłuż osi x, wewnętrzna strona w dół)
    const palce = (kat) => { const w = {}; for (const n in kwL) if (PALEC.test(n)) { const s = n.endsWith('L') ? -1 : 1, nr = +n.match(/\d/)[0], kc = n.startsWith('Thumb'), a = kc ? [0.55, 0.45, 0.4, 0][nr - 1] * kat : [0, 1.05, 1.15, 0.7][nr - 1] * kat, os = kc ? v3(0, -0.9, 0.42).normalize() : v3(0, 0, 1); Q1.setFromAxisAngle(os, a * s); Q2.copy(kwSw[n]).invert().multiply(Q1).multiply(kwSw[n]); w[n] = kwL[n].clone().multiply(Q2); } return w; };
    const ruch = {}; for (const k of gl.animations) { const c = k.clone(); c.tracks = c.tracks.filter((t) => !PALEC.test(t.name) && (k.name === 'Death' || !RAMIE.test(t.name))); ruch[k.name] = c; }
    return (WZOR = { sc, me, poz, kwSw, kwL, pL, palce, ruch });
  }
  // cz: 'cale' albo 'rece' (do widoku z oczu)
  function siatka(d, cz) {
    if (baza[d + cz]) return baza[d + cz]; const W = wzor(), g0 = W.me.geometry, K = STROJ[d], kosci = W.me.skeleton.bones.map((b) => b.name), P = g0.attributes.position, U = g0.attributes.uv, SI = g0.attributes.skinIndex, SW = g0.attributes.skinWeight, ix = g0.index, MW = W.me.matrixWorld, inv = MW.clone().invert();
    const sw = []; for (let i = 0; i < P.count; i++) sw.push(v3().fromBufferAttribute(P, i).applyMatrix4(MW));
    const str = (i) => (U.getX(i) > 0.5 ? 1 : 0) + (U.getY(i) > 0.75 ? 2 : 0), kl = (i) => str(i) + '|' + sw[i].toArray().map((q) => Math.round(q * 2000)).join(), nor = new Map(), tr = [];
    const gl = (i) => { let m = 0; for (let k = 1; k < 4; k++) if (SW.getComponent(i, k) > SW.getComponent(i, m)) m = k; return kosci[SI.getComponent(i, m)]; };
    for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; const n = v3().subVectors(sw[t[1]], sw[t[0]]).cross(V1.subVectors(sw[t[2]], sw[t[0]])); if (n.lengthSq() < 1e-16) continue; tr.push([t, n]); for (const q of t) { const k = kl(q); (nor.get(k) || nor.set(k, []).get(k)).push(n); } }
    const o = { p: [], n: [], u: [], c: [], s: [], i: [], w: [] }, k = new THREE.Color(), bia = new THREE.Color(0xffffff), dod = (p, n, u, kol, st, si, wa) => { V2.copy(p).applyMatrix4(inv); o.p.push(V2.x, V2.y, V2.z); V2.copy(n).transformDirection(inv); o.n.push(V2.x, V2.y, V2.z); o.u.push(u[0], u[1]); o.c.push(kol.r, kol.g, kol.b); o.s.push(st); o.i.push(...si); o.w.push(...wa); };
    const rzut = (p, n, sk) => { const a = Math.abs(n.x), b = Math.abs(n.y), c = Math.abs(n.z); return b > a && b > c ? [p.x / sk, p.z / sk] : a > c ? [p.z / sk, p.y / sk] : [p.x / sk, p.y / sk]; };
    for (const [t, n] of tr) {
      const st = str(t[0]), kosc = gl(t[0]); if (cz === 'rece' && !RAMIE.test(kosc)) continue; const nj = n.clone().normalize(), sx = Math.abs(sw[t[0]].x + sw[t[1]].x + sw[t[2]].x) / 3, op = st === 0 && sx > 0.225 && sx < 0.285 && sw[t[0]].y > 1.3; // opaska drużyny na ramieniu
      for (const q of t) {
        const p = sw[q], s = v3(); for (const m of nor.get(kl(q))) if (V3.copy(m).normalize().dot(nj) > 0.45) s.add(m); s.normalize();
        let st2 = st; k.copy(bia); if (st === 1) { const kc = kosc; k.set(/^(Foot|LowerLeg)/.test(kc) && p.y < 0.3 ? K.but : kc === 'Head' ? K.helm : PALEC.test(kc) ? 0x34363a : K.sprzet); } else if (st === 2) { st2 = 1; k.set(RAMIE.test(kosc) ? 0x34363a : 0xc89a78); } else if (st === 3) k.setRGB(...K.wizjer);
        if (op) { st2 = 1; k.set(K.znak); }
        dod(p, s, rzut(p, nj, st2 === 0 ? 0.55 : 0.22), k, st2, [0, 1, 2, 3].map((z) => SI.getComponent(q, z)), [0, 1, 2, 3].map((z) => SW.getComponent(q, z)));
      }
    }
    if (cz === 'cale') { // kieszenie na magazynki, radio i plecak doszyte do kamizelki
      const przod = (x, y, z) => { let m = 0; for (const p of sw) if (Math.abs(p.x - x) < 0.05 && Math.abs(p.y - y) < 0.05 && p.z * z > m) m = p.z * z; return m * z; };
      const pud = (x, y, z, w, h, gr, kosc, kol, rx) => { const r = Math.min(w, h, gr) * 0.22, s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2 + r); s.lineTo(w / 2 - r, -h / 2 + r); s.lineTo(w / 2 - r, h / 2 - r); s.lineTo(-w / 2 + r, h / 2 - r); const e = new THREE.ExtrudeGeometry(s, { depth: gr - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 1 }); e.translate(0, 0, -gr / 2 + r); M1.makeRotationX(rx || 0).setPosition(x, y, z); e.applyMatrix4(M1); const p = e.attributes.position, n = e.attributes.normal, b = kosci.indexOf(kosc); k.set(kol); for (let i = 0; i < p.count; i++) { V4.fromBufferAttribute(p, i); V5.fromBufferAttribute(n, i); dod(V4, V5, rzut(V4, V5, 0.22), k, 1, [b, 0, 0, 0], [1, 0, 0, 0]); } e.dispose(); };
      const jas = new THREE.Color(K.sprzet).multiplyScalar(1.35).getHex(); for (const x of [-0.12, -0.04, 0.04, 0.12]) pud(x, 1.1, przod(x, 1.1, 1) + 0.018, 0.07, 0.13, 0.05, 'Abdomen', jas);
      pud(0.1, 1.36, przod(0.1, 1.36, 1) + 0.012, 0.055, 0.1, 0.04, 'Chest', 0x26282a); pud(0.118, 1.47, przod(0.1, 1.36, 1) + 0.01, 0.009, 0.14, 0.009, 'Chest', 0x141516);
      const t = przod(0, 1.28, -1); pud(0, 1.27, t - 0.055, 0.28, 0.36, 0.13, 'Chest', jas); pud(0, 1.17, t - 0.135, 0.2, 0.13, 0.06, 'Chest', K.sprzet); pud(0, 1.36, t - 0.124, 0.12, 0.05, 0.012, 'Chest', K.znak); pud(0, 1.485, t - 0.05, 0.3, 0.075, 0.085, 'Chest', new THREE.Color(K.plamy[1]).getHex());
    }
    const g = new THREE.BufferGeometry(), a = (n, t, i) => g.setAttribute(n, new THREE.Float32BufferAttribute(t, i)); a('position', o.p, 3); a('normal', o.n, 3); a('uv', o.u, 2); a('color', o.c, 3); a('strefa', o.s, 1); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(o.i, 4)); a('skinWeight', o.w, 4); g.userData.stale = true; g.boundingSphere = new THREE.Sphere(v3(0, 0, 0.009), 0.022); return (baza[d + cz] = g);
  }
  const pamM = {};
  function matPostaci(d, jak) {
    const id = d + (jak === 'wysoka'); if (pamM[id]) return pamM[id]; const o = { map: kamuflaz(d), vertexColors: true, normalMap: faldy(), normalScale: new THREE.Vector2(0.32, 0.32) }, m = jak === 'wysoka' ? new THREE.MeshStandardMaterial(Object.assign(o, { roughness: 0.88 })) : new THREE.MeshLambertMaterial(o);
    m.onBeforeCompile = (s) => {
      s.uniforms.mapaN = { value: nylon() }; s.vertexShader = 'attribute float strefa; varying float vStrefa;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vStrefa = strefa;');
      s.fragmentShader = 'uniform sampler2D mapaN; varying float vStrefa;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec3 tA = texture2D(map, vMapUv).rgb, tB = texture2D(mapaN, vMapUv).rgb * 1.7; diffuseColor.rgb *= vStrefa < 0.5 ? tA : vStrefa < 2.0 ? tB : vec3(1.0);')
        .replace('#include <opaque_fragment>', 'if (vStrefa > 2.0) { vec3 rW = reflect(-normalize(vViewPosition), normalize(vNormal)); outgoingLight = diffuseColor.rgb * 0.4 + mix(vec3(0.03), vec3(0.62, 0.72, 0.85), smoothstep(-0.05, 0.5, rW.y)) * 0.55; }\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'postac'; return (pamM[id] = m);
  }

  // ---------------------------------------------------------------- broń: lufa w stronę -z
  const pamB = {}, matB = {}, lerp = GRA.lerp;
  // swiat = broń w rękach botów na niższych ustawieniach: tańszy materiał bez odbić nieba
  function materialBroni(n, tani) {
    const id = n + (tani ? 't' : ''); if (matB[id]) return matB[id]; const plik = n === 'karabin' ? 'm_m4' : n === 'pistolet' ? 'm_pistolet' : null, t = (k) => Z.tex(plik, k); let m;
    if (tani) m = plik ? new THREE.MeshLambertMaterial({ map: t('diff'), color: new THREE.Color(1.5, 1.5, 1.55) }) : new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.3, 1.3, 1.3) });
    else if (plik) m = new THREE.MeshStandardMaterial({ map: t('diff'), normalMap: t('nor'), normalScale: new THREE.Vector2(1, -1), roughnessMap: t('arm'), metalnessMap: t('arm'), metalness: 0.85, roughness: n === 'karabin' ? 0.9 : 1, color: n === 'karabin' ? new THREE.Color(1.15, 1.17, 1.22) : new THREE.Color(0.5, 0.5, 0.52) });
    else m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: n === 'optyka' ? 0.5 : 0.42, metalness: n === 'optyka' ? 0.45 : 0.5 });
    return (matB[id] = m);
  }
  // pomocnik do własnych, toczonych części: profil [[promień, wysokość, kolor?]...]
  const toczone = (s, prof, m, kol, seg) => { let c = kol; for (let i = 0; i < prof.length - 1; i++) { if (prof[i][2] !== undefined) c = prof[i][2]; const g = new THREE.LatheGeometry([new THREE.Vector2(prof[i][0], prof[i][1]), new THREE.Vector2(prof[i + 1][0], prof[i + 1][1])], seg || 28); s.dodaj(g, m, c); } };
  const MX = (x, y, z, rx, ry, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z);
  const klocek = (s, w, h, d, r, m, k) => { const q = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; q.moveTo(-a, -b - r); q.lineTo(a, -b - r); q.lineTo(a + r, -b); q.lineTo(a + r, b); q.lineTo(a, b + r); q.lineTo(-a, b + r); q.lineTo(-a - r, b); q.lineTo(-a - r, -b); const g = new THREE.ExtrudeGeometry(q, { depth: d - 2 * r, bevelEnabled: true, bevelSize: 0, bevelThickness: r, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -d / 2 + r); s.dodaj(g, m, k); };
  const OPT = 0.0985; // wysokość osi celownika nad osią broni
  function kolimator() { // zwarty kolimator rurowy: pierścienie, pokrętła, szyna z zaciskiem
    const s = new GRA.Siatka(), C = 0x232529, J = 0x34373c, L = MX(0, OPT, 0.035, Math.PI / 2, 0, 0);
    toczone(s, [[0.0178, -0.036, 0x0c0d0e], [0.0212, -0.036, C], [0.0222, -0.034], [0.0222, -0.026], [0.0205, -0.0245, J], [0.0205, 0.0215], [0.0222, 0.023, C], [0.0222, 0.0335], [0.0212, 0.0355], [0.0178, 0.0355, 0x050506], [0.0172, 0.028], [0.0172, -0.028], [0.0178, -0.036]], L, C, 40);
    for (const z of [0.018, 0.022]) toczone(s, [[0.0206, -0.0008], [0.0213, 0], [0.0206, 0.0008]], MX(0, OPT, z, Math.PI / 2), 0x15161a, 40);
    toczone(s, [[0, 0.0135, 0x4a4d52], [0.0055, 0.0135], [0.0082, 0.0125, C], [0.0082, 0.004], [0.0095, 0.003], [0.0095, -0.004]], MX(0, OPT + 0.0195, 0.036), C, 22); // pokrętło góra
    toczone(s, [[0, 0.0135, 0x4a4d52], [0.0055, 0.0135], [0.0082, 0.0125, C], [0.0082, 0.004], [0.0095, 0.003], [0.0095, -0.004]], MX(0.0195, OPT, 0.036, 0, 0, -Math.PI / 2), C, 22);
    toczone(s, [[0, 0.012, J], [0.009, 0.012], [0.0105, 0.0105], [0.0105, 0.001], [0.0105, -0.004]], MX(-0.0185, OPT + 0.006, 0.05, 0, 0, Math.PI / 2 - 0.3), C, 26); // bateria
    klocek(s, 0.021, 0.024, 0.036, 0.0025, MX(0, OPT - 0.0295, 0.035), C); klocek(s, 0.032, 0.0105, 0.044, 0.0022, MX(0, 0.0555, 0.035), J); klocek(s, 0.0075, 0.013, 0.02, 0.002, MX(0.0175, 0.055, 0.035), C); toczone(s, [[0, 0.004], [0.0042, 0.004], [0.0048, 0.003], [0.0048, -0.004]], MX(0.0215, 0.055, 0.035, 0, 0, -Math.PI / 2), 0x5a5d62, 8);
    for (const z of [0.021, 0.049]) toczone(s, [[0, 0.0012, 0x606469], [0.0026, 0.0012], [0.003, 0], [0.003, -0.002]], MX(0.0108, OPT - 0.026, z, 0, 0, -Math.PI / 2), C, 10);
    return s.geo();
  }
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
  // części broni: [nazwa, geometria, materiał]
  function czesciBroni(n, tani) {
    const id = n + (tani ? 't' : ''); if (pamB[id]) return pamB[id]; const w = [], m = materialBroni(n, tani), D = (k, g, mat) => { g.userData.stale = true; w.push([k, g, mat || m]); };
    if (n === 'karabin') { D('korpus', Z.geo('m_m4', 'korpus')); D('magazynek', Z.geo('m_m4', 'magazynek')); D('kolimator', pamB.kol || (pamB.kol = kolimator()), materialBroni('optyka', tani)); }
    else if (n === 'pistolet') for (const k of ['korpus', 'zamek', 'magazynek']) { const g = pamB['p' + k] || (pamB['p' + k] = Z.geo('m_pistolet', k).clone()); if (!g.userData.gotowe) { if (k === 'magazynek') g.translate(0.094, -0.15, 0); g.rotateY(Math.PI / 2); g.userData.gotowe = true; } D(k, g); }
    else D('a', pamB['g' + n] || (pamB['g' + n] = granat(n)));
    return (pamB[id] = w);
  }
  GRA.bronModel = (n, tani) => { const g = new THREE.Group(); for (const [k, geo, m] of czesciBroni(n, tani)) { const s = new THREE.Mesh(geo, m); s.name = k; g.add(s); } return g; };
  // Uchwyty: punkt na broni, kierunek palców (F) i wewnętrznej strony dłoni (P)
  const UCHWYT = {
    karabin: { p: { t: v3(0.012, -0.08, 0.085), F: v3(-0.12, -0.2, -1), P: v3(-1, 0, 0.12), z: 0.95 }, l: { t: v3(0, -0.03, -0.17), F: v3(0.62, 0.05, -0.78), P: v3(-0.12, 1, 0), z: 0.95 }, wylot: v3(0, 0.022, -0.55) },
    pistolet: { p: { t: v3(0.01, 0.0, 0.012), F: v3(-0.1, -0.22, -1), P: v3(-1, 0, 0.1), z: 0.95 }, l: { t: v3(-0.022, -0.012, 0.0), F: v3(0.42, -0.25, -0.88), P: v3(1, 0.1, 0.42), z: 0.8 }, wylot: v3(0, 0.062, -0.19) },
    odlamkowy: { p: { t: v3(0.022, 0, 0.0), F: v3(-0.25, 0.45, -0.85), P: v3(-1, 0.1, 0.25), z: 0.92 }, wylot: v3() },
  };
  UCHWYT.blysk = UCHWYT.odlamkowy;

  // ---------------------------------------------------------------- szkielet
  class Szkielet {
    constructor(d, cz, jak) {
      const W = wzor(); this.W = W; this.sc = THREE.klonujSzkielet(W.sc); this.k = {}; this.sc.traverse((o) => { if (o.isBone) this.k[o.name] = o; if (o.isSkinnedMesh) this.me = o; });
      this.me.geometry = siatka(d, cz); this.me.material = matPostaci(d, jak); this.me.receiveShadow = cz === 'cale'; this.me.boundingSphere = this.me.geometry.boundingSphere;
      this.konce = { WristL: this.koniec('LowerArmL', 'WristL'), WristR: this.koniec('LowerArmR', 'WristR'), FootL: this.koniec('LowerLegL', 'FootL'), FootR: this.koniec('LowerLegR', 'FootR') };
      this.chwyt = -1;
    }
    koniec(b, c) { const W = this.W; return { d1: W.poz[b.replace('Lower', 'Upper')].distanceTo(W.poz[b]), d2: W.poz[b].distanceTo(W.poz[c]), os: v3().subVectors(W.poz[c], W.poz[b]).normalize().applyQuaternion(W.kwSw[b].clone().invert()) }; }
    palce(s, z) { const id = s + z.toFixed(2); this.zg = this.zg || {}; if (this.zg[s] === id) return; this.zg[s] = id; const p = this.W['p' + z] || (this.W['p' + z] = this.W.palce(z)); for (const n in p) if (n.endsWith(s)) this.k[n].quaternion.copy(p[n]); }
    reset(n) { this.k[n].quaternion.copy(this.W.kwL[n]); }
    swiat(b, q) { b.parent.getWorldQuaternion(Q2).invert(); b.quaternion.copy(Q2.multiply(q)); b.updateMatrixWorld(true); } // ustawia obrót kości w świecie
    obroc(n, os, kat) { const b = this.k[n]; b.getWorldQuaternion(Q1).premultiply(kw().setFromAxisAngle(os, kat)); this.swiat(b, Q1); }
    // dwie kości sięgają do punktu T; zgięcie w stronę B; luz = o ile może się przesunąć bark
    siegnij(a, b, c, T, B, luz) {
      const A = this.k[a], D = this.k[b], e = this.konce[c], sk = this.skala || 1, l1 = e.d1 * sk, l2 = e.d2 * sk, p = V1.setFromMatrixPosition(A.matrixWorld); let v = V2.subVectors(T, p), L = v.length(); const mx = (l1 + l2) * 0.985;
      if (L > mx && luz) { const o = Math.min(luz, L - mx); p.addScaledVector(v, o / L); V3.copy(p); A.position.copy(A.parent.worldToLocal(V3)); A.updateMatrixWorld(true); v = V2.subVectors(T, p); L = v.length(); }
      L = Math.min(L, mx); v.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), bok = V3.copy(B).addScaledVector(v, -B.dot(v)).normalize(), lok = V4.copy(p).addScaledVector(v, x).addScaledVector(bok, h), cel = V6.copy(p).addScaledVector(v, L);
      V5.setFromMatrixPosition(D.matrixWorld).sub(p).normalize(); A.getWorldQuaternion(Q1); Q2.setFromUnitVectors(V5, V3.subVectors(lok, p).normalize()); this.swiat(A, Q1.premultiply(Q2));
      D.getWorldQuaternion(Q1); V5.copy(e.os).applyQuaternion(Q1); V1.setFromMatrixPosition(D.matrixWorld); Q2.setFromUnitVectors(V5, V3.subVectors(cel, V1).normalize()); this.swiat(D, Q1.premultiply(Q2));
    }
    // dłoń s ('L'/'R') na uchwycie u broni o macierzy M
    dlon(s, u, M, lok, luz, dt) {
      const F = v3().copy(u.F).transformDirection(M), P = v3().copy(u.P).transformDirection(M); P.addScaledVector(F, -P.dot(F)).normalize(); const T = v3().crossVectors(F, P), sk = this.skala || 1, cel = v3().copy(u.t).applyMatrix4(M); if (dt) cel.add(dt); cel.addScaledVector(F, -0.088 * sk).addScaledVector(P, -0.03 * sk);
      for (const n of ['UpperArm', 'LowerArm', 'Wrist']) this.reset(n + s); this.k['UpperArm' + s].position.copy(this.W.pL['UpperArm' + s]); this.k['UpperArm' + s].updateMatrixWorld(true); this.palce(s, u.z);
      this.siegnij('UpperArm' + s, 'LowerArm' + s, 'Wrist' + s, cel, lok, luz);
      // obrót: układ dłoni z pozycji T -> układ zadany
      const z = s === 'L' ? 1 : -1; M1.makeBasis(F, P, T); M2.makeBasis(V1.set(z, 0, 0), V2.set(0, -1, 0), V3.set(0, 0, -z)); M1.multiply(M2.transpose()); Q1.setFromRotationMatrix(M1).multiply(this.W.kwSw['Wrist' + s]); this.swiat(this.k['Wrist' + s], Q1);
    }
  }

  const LOKP = v3(), LOKL = v3();
  GRA.Postac = class {
    constructor(scena, druzyna, nazwa, swoj, jak) {
      const s = (this.s = new Szkielet(druzyna, 'cale', jak)); this.grupa = new THREE.Group(); this.grupa.rotation.order = 'YXZ'; s.sc.rotation.y = Math.PI; s.sc.scale.setScalar(0.98); s.skala = 0.98; this.grupa.add(s.sc);
      this.mix = new THREE.AnimationMixer(s.sc); this.a = {}; for (const n of ['Idle_Gun', 'Walk', 'Run', 'Run_Back', 'Run_Left', 'Run_Right', 'Death']) { const a = (this.a[n] = this.mix.clipAction(s.W.ruch[n])); if (n === 'Death') { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } else { a.play(); a.setEffectiveWeight(0); } } this.w = { Idle_Gun: 1, Walk: 0, Run: 0, Run_Back: 0, Run_Left: 0, Run_Right: 0 };
      this.bron = {}; for (const n of GRA.KOLEJNOSC) { const b = (this.bron[n] = GRA.bronModel(n, jak !== 'wysoka')); b.visible = false; b.rotation.order = 'YXZ'; this.grupa.add(b); }
      this.cien = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: GRA.teksturaKropki(), color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false })); this.cien.rotation.x = -Math.PI / 2; this.cien.position.y = 0.03; this.grupa.add(this.cien);
      if (swoj) {
        const k = document.createElement('canvas'); k.width = 256; k.height = 80; const g = k.getContext('2d'); g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(nazwa, 128, 36); g.fillStyle = GRA.DRUZYNY[druzyna].kolor; g.fillText(nazwa, 128, 36); g.beginPath(); g.moveTo(112, 48); g.lineTo(144, 48); g.lineTo(128, 68); g.stroke(); g.fill();
        this.znak = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthTest: false, fog: false, toneMapped: false })); this.znak.scale.set(1.25, 0.39, 1); this.znak.position.y = 2.25; this.grupa.add(this.znak);
      }
      this.faza = Math.random(); this.pad = 0; this.kick = 0; this.zyl = true; this.t = Math.random() * 3; this.cel = 'karabin'; this.kuc = 0; scena.add(this.grupa);
    }
    // kości, które po animacji poprawiamy ręcznie: przed następną klatką wracają do stanu z animacji
    zapisz() { if (!this.kop) this.kop = ['Abdomen', 'Torso', 'Head', 'Body', 'UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR'].map((n) => ({ b: this.s.k[n], q: kw(), p: v3() })); for (const o of this.kop) { o.q.copy(o.b.quaternion); o.p.copy(o.b.position); } }
    przywroc() { if (this.kop) for (const o of this.kop) { o.b.quaternion.copy(o.q); o.b.position.copy(o.p); } }
    get wylot() { return this.bron[this.cel].localToWorld(V6.copy(UCHWYT[this.cel].wylot)); }
    // g - stan gracza; x,y,z - pozycja wygładzona między krokami
    aktualizuj(g, x, y, z, dt) {
      const G3 = this.grupa, s = this.s, a = this.a, U = UCHWYT[g.bron]; G3.position.set(x, y, z); G3.rotation.y = g.yaw; if (this.znak) this.znak.visible = g.zywy; this.t += dt;
      const kuc = GRA.clamp((GRA.POSTAC.H_STOI - g.h) / (GRA.POSTAC.H_STOI - GRA.POSTAC.H_KUCA), 0, 1);
      if (!g.zywy) {
        const b = this.bron[this.cel]; if (this.zyl) { this.zyl = false; for (const n in this.w) a[n].stop(); a.Death.reset().setEffectiveWeight(1).play(); for (const S of ['L', 'R']) { s.palce(S, 0.35); s.k['UpperArm' + S].position.copy(s.W.pL['UpperArm' + S]); } this.upB = { p: b.position.clone(), x: b.rotation.x, y: b.rotation.y }; this.pad = 0; }
        this.przywroc(); this.kop = null; this.mix.update(dt * 1.15); this.pad = Math.min(1, this.pad + dt * 2.2); const e = this.pad * this.pad, p = this.upB.p; b.position.set(p.x + 0.35 * this.pad, p.y * (1 - e) + 0.05 * e, p.z - 0.2 * this.pad); b.rotation.set(this.upB.x * (1 - e), this.upB.y + e * 1.1, e * 1.5); this.cien.visible = false; return;
      }
      if (!this.zyl) { this.zyl = true; this.pad = 0; a.Death.stop(); for (const n in this.w) a[n].reset().play(); }
      this.cien.visible = !!g.naZiemi; if (this.cel !== g.bron || !this.bron[g.bron].visible) { this.cel = g.bron; for (const n in this.bron) this.bron[n].visible = n === g.bron; }
      // --- nogi: mieszanie biegów wg kierunku ruchu
      const v = g.vh || 0, c = Math.cos(g.yaw), d = Math.sin(g.yaw), wp = v > 0.2 ? (-d * g.vx - c * g.vz) / v : 0, bok = v > 0.2 ? (c * g.vx - d * g.vz) / v : 0, ruch = GRA.clamp(v / 1.2, 0, 1), bieg = GRA.clamp((v - 1.8) / 1.8, 0, 1), W = this.w, A = Math.abs(wp), B = Math.abs(bok), S = A + B || 1, gl = 1 - Math.exp(-dt * 11), kr = wp < -0.3 ? -1 : 1;
      const cel = { Idle_Gun: 1 - ruch, Walk: (ruch * (1 - bieg) * A) / S, Run: (ruch * bieg * Math.max(0, wp)) / S, Run_Back: (ruch * bieg * Math.max(0, -wp)) / S, Run_Left: (ruch * (bok < 0 ? B : 0)) / S, Run_Right: (ruch * (bok > 0 ? B : 0)) / S };
      this.faza += (v * dt) / (1.7 + bieg * 1.5); const f = ((this.faza % 1) + 1) % 1; let suma = 0; for (const n in W) { W[n] += (cel[n] - W[n]) * gl; suma += W[n]; }
      for (const n in W) { a[n].setEffectiveWeight(W[n] / (suma || 1)); a[n].time = n === 'Idle_Gun' ? this.t % 1.6 : (n === 'Walk' && kr < 0 ? 1 - f : f) * a[n].getClip().duration; } this.przywroc(); this.mix.update(0); this.zapisz();
      this.kick *= Math.exp(-dt * 14); this.kuc += (kuc - this.kuc) * (1 - Math.exp(-dt * 16)); G3.updateMatrixWorld(true);
      // --- przykucnięcie: niżej biodra, stopy zostają
      if (this.kuc > 0.02) { const b = s.k.Body; V1.setFromMatrixPosition(b.matrixWorld); V1.y -= 0.43 * this.kuc; b.position.copy(b.parent.worldToLocal(V1)); b.updateMatrixWorld(true); for (const S2 of ['L', 'R']) { const q = S2 === 'L' ? -1 : 1; s.siegnij('UpperLeg' + S2, 'LowerLeg' + S2, 'Foot' + S2, v3().setFromMatrixPosition(s.k['Foot' + S2].matrixWorld), v3(-d + c * q * 0.35, 0.15, -c - d * q * 0.35), 0); } }
      // --- tułów: pochylenie i celowanie góra/dół
      const pr = v3(c, 0, -d), kar = g.bron === 'karabin', skr = kar ? -0.5 : g.bron === 'pistolet' ? -0.12 : 0.1, poch = g.pitch; s.obroc('Abdomen', pr, poch * 0.25 - 0.06 - this.kuc * 0.32); s.obroc('Torso', pr, poch * 0.3); s.obroc('Torso', OY, skr); s.obroc('Head', OY, -skr * 0.9); s.obroc('Head', pr, poch * 0.25 + this.kuc * 0.25 + 0.05);
      // --- broń przy barku / w wyciągniętych rękach
      const b = this.bron[g.bron], szy = V1.setFromMatrixPosition(s.k.Neck.matrixWorld); G3.worldToLocal(szy); const R = g.przel > 0 ? Math.min(1, g.przel * 4, (GRA.BRONIE[g.bron].przeladowanie - g.przel) * 4) : 0, rz = g.rzut ? 1 : 0, px = poch - R * 0.35 + this.kick * 0.05, cp = Math.cos(px), sp = Math.sin(px), wprz = (kar ? 0.4 : g.bron === 'pistolet' ? 0.46 : 0.26 - rz * 0.3) - this.kick * 0.045, dol = kar ? -0.125 : g.bron === 'pistolet' ? -0.1 : -0.2 + rz * 0.35;
      b.position.set(szy.x + (kar ? 0.1 : g.bron === 'pistolet' ? 0.03 : 0.2), szy.y + dol * cp + wprz * sp - R * 0.05, szy.z - wprz * cp + dol * sp * 0.6); b.rotation.set(px, kar ? 0.05 : 0, R * 0.35); b.updateMatrixWorld(true);
      LOKP.set(c * 0.75 + d * 0.1, -0.8, -d * 0.75 + c * 0.1); LOKL.set(-c * 0.6, -0.9, d * 0.6); s.dlon('R', U.p, b.matrixWorld, LOKP, 0.08);
      if (U.l) s.dlon('L', R > 0 && kar ? MAGU : U.l, b.matrixWorld, LOKL, 0.12, R ? V5b.set(0, -0.09 * R * (0.5 + 0.5 * Math.sin(g.przel * 7)), 0) : null); else s.dlon('L', LUZNA, ukladTulowia(s, G3), LOKL, 0);
    }
    usun(sc) { sc.remove(this.grupa); this.mix.stopAllAction(); this.mix.uncacheRoot(this.s.sc); this.s.me.skeleton.dispose(); this.cien.geometry.dispose(); this.cien.material.dispose(); if (this.znak) { this.znak.material.map.dispose(); this.znak.material.dispose(); } }
  };
  const V5b = v3(), MAGU = { t: v3(0, -0.12, -0.01), F: v3(0.75, 0.1, -0.6), P: v3(0.1, 1, 0.1), z: 0.75 }, LUZNA = { t: v3(-0.17, -0.42, -0.24), F: v3(0.35, -0.2, -0.9), P: v3(0.8, -0.5, 0), z: 0.5 }, MT = new THREE.Matrix4();
  const ukladTulowia = (s, g) => MT.copy(g.matrixWorld).setPosition(V4.setFromMatrixPosition(s.k.Neck.matrixWorld));

  // ---------------------------------------------------------------- widok z oczu gracza (osobna scena rysowana na wierzchu)
  function gwiazda() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); const r = g.createRadialGradient(0, 0, 0, 0, 0, 60); r.addColorStop(0, 'rgba(255,250,225,1)'); r.addColorStop(0.18, 'rgba(255,220,130,.95)'); r.addColorStop(0.5, 'rgba(255,140,40,.4)'); r.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = r; const l = GRA.losowy(6); g.beginPath(); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, q = i % 2 ? 14 + l() * 10 : 30 + l() * 32; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const WIDOK = { // położenie broni przy biodrze i przy celowaniu
    karabin: { b: [0.092, -0.142, -0.325], c: [0, -OPT, -0.2] }, pistolet: { b: [0.1, -0.135, -0.37], c: [0, -0.0835, -0.36] }, odlamkowy: { b: [0.13, -0.12, -0.34], c: [0.13, -0.12, -0.34] },
  }; WIDOK.blysk = WIDOK.odlamkowy;
  // rękawice i rękawy: skóra na dłoni, kamuflaż drużyny na rękawie
  const pamD = {};
  function matDloni(d) {
    if (pamD[d]) return pamD[d]; const t = (k) => { const q = Z.tex('skora', k); q.repeat.set(16, 16); return q; }, sr = Z.dane.skora.sr, j = Math.pow((sr[0] + sr[1] + sr[2]) / 765, 2.2);
    const m = new THREE.MeshStandardMaterial({ map: t('diff'), normalMap: t('nor'), normalScale: new THREE.Vector2(0.9, 0.9), vertexColors: true, roughness: 0.78, metalness: 0, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.mapaK = { value: kamuflaz(d) }; s.vertexShader = 'attribute float strefa; varying float vStrefa;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vStrefa = strefa;');
      s.fragmentShader = 'uniform sampler2D mapaK; varying float vStrefa;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec3 tS = texture2D(map, vMapUv).rgb; float jS = dot(tS, vec3(0.333)); vec3 tK = texture2D(mapaK, vMapUv / 16.0 / 0.42).rgb; vec2 wK = abs(fract(vMapUv * 26.0) - 0.5); tK *= 0.8 + 0.5 * wK.x * wK.y * 2.0; diffuseColor.rgb *= vStrefa < 0.5 ? tK * 0.42 : vec3(0.075, 0.077, 0.078) * mix(1.0, jS / ${j.toFixed(4)}, 0.75);`);
    };
    m.customProgramCacheKey = () => 'dlon'; return (pamD[d] = m);
  }
  const plyn = (t, a, b) => { t = GRA.clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  GRA.Rece = class {
    constructor() {
      this.sc = new THREE.Scene(); this.kam = new THREE.PerspectiveCamera(52, 1, 0.01, 5); this.hemi = new THREE.HemisphereLight(0xffffff, 0x808080, 2.2); this.sc.add(this.hemi); this.sl = new THREE.DirectionalLight(0xffffff, 2.4); this.sl.position.set(-1, 2, 1); this.sc.add(this.sl); this.blysk = new THREE.PointLight(0xffb050, 0, 3); this.blysk.position.set(0.1, 0.05, -0.75); this.sc.add(this.blysk);
      this.x = 0; this.y = 0; this.kick = 0; this.zm = 1; this.faza = 0; this.cel = 0; this.pop = ''; this.og = 0; this.s = null;
    }
    przygotuj() { // raz, gdy modele są już wczytane
      if (this.g) return; this.g = new THREE.Group(); this.sc.add(this.g); this.m = {}; this.dl = []; const dlon = (b, n) => { const g = Z.geo('m_dlonie', n); g.computeBoundingSphere(); const m = new THREE.Mesh(g); m.name = n; m.frustumCulled = false; b.add(m); this.dl.push(m); return m; };
      for (const n of GRA.KOLEJNOSC) { const b = (this.m[n] = new THREE.Group()), br = GRA.bronModel(n); b.br = br; b.add(br); b.visible = false; for (const k of ['magazynek', 'zamek']) b[k] = br.getObjectByName(k); if (n === 'karabin') { b.p = dlon(b, 'kar_p'); b.l = dlon(b, 'kar_l'); b.mg = dlon(b, 'kar_m'); b.mg.visible = false; } else if (n === 'pistolet') { b.p = dlon(b, 'pis_p'); b.l = dlon(b, 'pis_l'); } else b.p = dlon(b, 'gra_p'); this.g.add(b); }
      this.ogien = new THREE.Sprite(new THREE.SpriteMaterial({ map: gwiazda(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); this.ogien.visible = false; this.g.add(this.ogien);
      // czerwona kropka i lekko zabarwione szkło
      const kc = document.createElement('canvas'); kc.width = kc.height = 64; const q = kc.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,170,1)'); gr.addColorStop(0.2, 'rgba(255,50,30,1)'); gr.addColorStop(0.34, 'rgba(255,20,10,.55)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64);
      this.kropka = new THREE.Mesh(new THREE.PlaneGeometry(0.0052, 0.0052), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(kc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.kropka.position.set(0, OPT, 0.008); this.kropka.renderOrder = 3; this.m.karabin.add(this.kropka);
      const sz = new THREE.Mesh(new THREE.CircleGeometry(0.0173, 28), new THREE.MeshBasicMaterial({ color: 0x5a86b8, transparent: true, opacity: 0.1, depthWrite: false })); sz.position.set(0, OPT, 0.006); sz.renderOrder = 2; this.m.karabin.add(sz);
      // odbicia na metalu: proste studio (niebo, horyzont, ziemia) zamiast czerni
      this.oto = {};
    }
    otoczenie(ren, sw) { // mapa odbić z barw światła mapy
      const id = [sw.gora, sw.dol].join(); if (!this.oto[id]) { const s = new THREE.Scene(), g = new THREE.SphereGeometry(5, 24, 16), c = [], p = g.attributes.position, a = new THREE.Color(sw.gora), b = new THREE.Color(sw.dol), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 5, x = p.getX(i) / 5; if (y > 0) k.copy(a).multiplyScalar(0.55 + 1.6 * Math.exp(-Math.pow((y - 0.55) * 4, 2)) + (x < -0.5 ? 1.3 : 0)); else k.copy(b).multiplyScalar(0.35 + 0.3 * (1 + y)); c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const pm = new THREE.PMREMGenerator(ren); this.oto[id] = pm.fromScene(s, 0.03).texture; pm.dispose(); g.dispose(); }
      this.sc.environment = this.oto[id]; this.sc.environmentIntensity = 0.85; this.hemi.intensity = 0.9;
    }
    ustaw(druzyna) { this.przygotuj(); this.s = true; const m = matDloni(druzyna); for (const d of this.dl) d.material = m; this.pop = ''; this.po = 0; this.rz = null; }
    strzal() { this.kick = Math.min(1.6, this.kick + 1); this.og = 0.045; this.bok = (Math.random() - 0.5) * 2; this.ogien.material.rotation = Math.random() * 6; }
    aktualizuj(g, dt, mx, my, aspekt) {
      if (!this.s) return; if (this.kam.aspect !== aspekt) { this.kam.aspect = aspekt; this.kam.updateProjectionMatrix(); }
      // wyrzucony granat: dłoń kończy zamach, zanim zmieni się broń
      if (g.rzut) this.rz = g.bron; else if (this.rz) { this.po = 0.3; this.poB = this.rz; this.rz = null; } this.po = Math.max(0, this.po - dt); const zam0 = this.po > 0 && g.zywy;
      const n = zam0 ? this.poB : g.bron, kar = n === 'karabin', B = GRA.BRONIE[n], U = UCHWYT[n], b = this.m[n], W = WIDOK[n], brak = B.granat && !zam0 && g.ammo[n].mag === 0;
      for (const k in this.m) this.m[k].visible = k === n && !brak; b.br.visible = !zam0;
      if (this.pop !== n) { this.pop = n; this.zm = 1; } if (zam0) this.zm = 0; this.zm = Math.max(0, this.zm - dt * 3.2);
      const cel = g.celuje && !(g.przel > 0) ? 1 : 0; this.cel += (cel - this.cel) * (1 - Math.exp(-dt * 14)); const c = this.cel, e = 1 - c;
      this.x += (GRA.clamp(-mx * 0.0007, -0.05, 0.05) - this.x) * Math.min(1, dt * 9); this.y += (GRA.clamp(my * 0.0007, -0.05, 0.05) - this.y) * Math.min(1, dt * 9);
      this.kick *= Math.exp(-dt * 13); this.faza += (g.vh || 0) * dt * 1.75; this.odd = (this.odd || 0) + dt; const cr = g.naZiemi ? Math.min(1.1, (g.vh || 0) / 4.6) : 0; this.krok = lerp(this.krok || 0, cr, 1 - Math.exp(-dt * 8)); this.pow = lerp(this.pow || 0, g.naZiemi ? 0 : GRA.clamp((g.vy || 0) * 0.006, -0.03, 0.03), 1 - Math.exp(-dt * 10)); const a = this.krok * (1 - c * 0.86), k = this.kick, f = this.faza;
      let x = W.b[0] * e + W.c[0] * c, y = W.b[1] * e + W.c[1] * c, z = W.b[2] * e + W.c[2] * c, rx = 0, ry = 0.035 * e, rz = -0.03 * e;
      // chód: ósemka w rytm kroków, broń lekko opada i przechyla się
      x += Math.sin(f) * 0.0125 * a + this.x * (0.4 + 0.6 * e); y += -Math.abs(Math.cos(f)) * 0.0125 * a + 0.004 * a + this.y * (0.4 + 0.6 * e) - this.zm * this.zm * 0.32 - this.pow * e + Math.sin(this.odd * 1.6) * 0.0014 * e; z += Math.sin(f * 2) * 0.004 * a; rz += Math.sin(f) * 0.022 * a + this.x * 0.7 * e; rx += Math.sin(f * 2 + 0.6) * 0.009 * a - this.y * 0.5 * e; ry += Math.sin(f) * 0.012 * a + this.x * 0.5 * e;
      // odrzut: cofnięcie, podbicie i drobny skręt
      z += k * (kar ? 0.03 : 0.022) * (0.45 + 0.55 * e); rx += k * (kar ? 0.026 : 0.11) * (e * 0.8 + 0.2) - this.zm * 0.75; y += k * (kar ? 0.003 : 0.008) * e; rz += k * (this.bok || 0) * 0.02 * e; ry += k * (this.bok || 0) * 0.008 * e;
      const mag = b.magazynek, zam = b.zamek; if (mag) { mag.position.set(0, 0, 0); mag.visible = true; } if (zam) zam.position.z = Math.min(0.03, k * 0.04) + (g.ammo[n].mag === 0 && !(g.przel > 0) ? 0.026 : 0);
      if (b.l) { b.l.position.set(0, 0, 0); b.l.rotation.set(0, 0, 0); b.l.visible = true; } if (b.mg) b.mg.visible = false;
      if (g.przel > 0) { // przeładowanie: przechył, lewa dłoń zabiera magazynek w dół, wraca z nowym, dobija i chwyta broń
        const t = 1 - g.przel / B.przeladowanie, q = plyn(t, 0, 0.15) * (1 - plyn(t, 0.85, 1)); y += q * (kar ? 0.1 : 0.07); x -= q * (kar ? 0.0 : 0.03); z -= q * 0.02; rx += q * (kar ? 0.3 : 0.34); rz -= q * (kar ? 0.5 : 0.38); ry += q * 0.26;
        const wyj = plyn(t, 0.24, 0.42) * (1 - plyn(t, 0.52, 0.7)), dob = plyn(t, 0.68, 0.72) - plyn(t, 0.72, 0.8), dm = wyj * 0.34; mag.position.set(-dm * 0.22, -dm, dm * 0.3); y += dob * 0.016; rx += dob * 0.03;
        if (kar) { const chw = plyn(t, 0.05, 0.2), pusc = plyn(t, 0.78, 0.94), w = chw * (1 - pusc), wM = w > 0.55, r = 1 - w; if (wM) { b.mg.visible = true; b.l.visible = false; b.mg.position.set(-dm * 0.22 - r * 0.03, -dm - r * 0.05, dm * 0.3 - r * 0.18); } else b.l.position.set(-w * 0.05, -w * 0.13, w * 0.2); }
        else { const w = plyn(t, 0.05, 0.2) * (1 - plyn(t, 0.78, 0.94)); b.l.position.set(-dm * 0.22 - w * 0.012, -dm - w * 0.035, dm * 0.3 + w * 0.012); b.l.rotation.set(0, 0, -w * 0.12); if (t < 0.8 && zam) zam.position.z = 0.026; }
      }
      if (g.rzut) { const t = plyn(1 - g.rzut.t / 0.28, 0, 1); y += t * 0.1; z += t * 0.08; x += t * 0.02; rx += t * 0.7; rz -= t * 0.25; } // zamach
      else if (zam0) { const t = 1 - this.po / 0.3, u = plyn(t, 0, 0.45), d = plyn(t, 0.35, 1); y += 0.1 * (1 - u) - d * 0.42; z += 0.08 * (1 - u) - u * 0.16; x -= u * 0.12 - 0.02; rx += 0.7 * (1 - u) - u * 0.75; rz += u * 0.2; }
      b.position.set(x, y, z); b.rotation.set(rx, ry, rz); b.updateMatrixWorld(true); this.kropka.visible = c > 0.35; this.kropka.material.opacity = GRA.clamp((c - 0.35) * 2.5, 0, 1);
      this.og -= dt; const on = this.og > 0; this.ogien.visible = on; this.blysk.intensity = on ? 2.2 : 0; if (on) { this.ogien.position.copy(U.wylot).applyMatrix4(b.matrix); const r = (kar ? 0.26 : 0.17) * (0.8 + Math.random() * 0.45) * (1 - c * 0.45); this.ogien.scale.set(r, r, 1); }
    }
  };
})(window);
