// POSTACIE I BROŃ: żołnierz ze szkieletem i animacjami (model CC0), mundury i kamuflaż rysowane kodem,
// ręce same układają się na broni (kinematyka odwrotna) - tak samo u botów i w widoku z oczu gracza.
(function (G) {
  'use strict';
  const GRA = G.GRA, Z = GRA.zasoby;
  GRA.ZASOBY_POSTACI = ['m_postac', 'm_karabin', 'm_pistolet', 'm_odlamkowy', 'm_blysk'];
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
        let st2 = st; k.copy(bia); if (st === 1) { const kc = kosc; k.set(/^(Foot|LowerLeg)/.test(kc) && p.y < 0.3 ? K.but : kc === 'Head' ? K.helm : PALEC.test(kc) ? 0x34363a : K.sprzet); } else if (st === 2) { st2 = 1; k.set(PALEC.test(kosc) ? 0x34363a : 0xc89a78); } else if (st === 3) k.setRGB(...K.wizjer);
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
  const pamB = {}, bezCzesci = (g, f) => { const p = g.attributes.position, ix = [], a = g.index; for (let i = 0; i < a.count; i += 3) { const t = [0, 1, 2].map((k) => V1.fromBufferAttribute(p, a.getX(i + k)) && f(V1.x, V1.y, V1.z)); if (!(t[0] && t[1] && t[2])) ix.push(a.getX(i), a.getX(i + 1), a.getX(i + 2)); } const n = g.clone(); n.setIndex(ix); n.userData.stale = true; return n; };
  const matB = {};
  function materialBroni(n) {
    if (matB[n]) return matB[n]; const t = (k) => Z.tex('m_' + n, k), d = t('diff'); let m;
    if (n === 'pistolet') m = new THREE.MeshStandardMaterial({ map: d, color: 0xb0b0b4, normalMap: t('nor'), normalScale: new THREE.Vector2(1, -1), roughnessMap: t('arm'), metalness: 0.25, roughness: 0.85 });
    else if (d) m = new THREE.MeshStandardMaterial({ map: d, roughness: 0.65 }); else m = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.42, metalness: 0.35 });
    if (n === 'karabin') m.color.setRGB(0.85, 0.87, 0.92); return (matB[n] = m);
  }
  // czesci broni: [nazwa, geometria, materiał]
  function czesciBroni(n) {
    if (pamB[n]) return pamB[n]; const w = []; let g;
    if (n === 'karabin') {
      g = bezCzesci(Z.geo('m_karabin', 'korpus'), (x, y, z) => (y > 0.057 && z > 0.05) || (y > 0.034 && z < -0.272)); w.push(['korpus', g, materialBroni(n)]); // bez fabrycznych przyrządów - zamiast nich kolimator
      const m = Z.geo('m_karabin', 'magazynek').clone(), c = m.attributes.color; for (let i = 0; i < c.count; i++) { const j = (c.getX(i) + c.getY(i) + c.getZ(i)) / 3; c.setXYZ(i, j * 1.1 + 0.02, j + 0.02, j * 0.85 + 0.015); } m.userData.stale = true; w.push(['magazynek', m, materialBroni(n)]);
      const s = new GRA.Siatka(), B = (x, y, z, a, b, d, k) => s.dodaj(new THREE.BoxGeometry(a, b, d), new THREE.Matrix4().makeTranslation(x, y, z), k), C = 0x1a1b1d; B(0, 0.066, 0.03, 0.034, 0.016, 0.075, C); for (const q of [-1, 1]) B(q * 0.0225, 0.097, 0.012, 0.0035, 0.05, 0.03, C); B(0, 0.122, 0.012, 0.048, 0.0035, 0.03, C); B(0.024, 0.08, 0.045, 0.012, 0.014, 0.018, 0x26282b); g = s.geo(); g.userData.stale = true; w.push(['kolimator', g, materialBroni(n)]);
    } else if (n === 'pistolet') for (const k of ['korpus', 'zamek', 'magazynek']) { g = Z.geo('m_pistolet', k).clone(); if (k === 'magazynek') g.translate(0.094, -0.15, 0); g.rotateY(Math.PI / 2); g.scale(1.12, 1.12, 1.12); g.userData.stale = true; w.push([k, g, materialBroni(n)]); }
    else { g = Z.geo('m_' + n, 'a').clone(); g.scale(0.5, 0.5, 0.5); g.userData.stale = true; w.push(['a', g, materialBroni(n)]); }
    return (pamB[n] = w);
  }
  GRA.bronModel = (n) => { const g = new THREE.Group(); for (const [k, geo, m] of czesciBroni(n)) { const s = new THREE.Mesh(geo, m); s.name = k; g.add(s); } return g; };
  // Uchwyty: punkt na broni, kierunek palców (F) i wewnętrznej strony dłoni (P)
  const UCHWYT = {
    karabin: { p: { t: v3(0.012, -0.075, 0.135), F: v3(-0.12, -0.3, -1), P: v3(-1, 0, 0.12), z: 0.95 }, l: { t: v3(0, -0.022, -0.13), F: v3(0.62, 0.05, -0.78), P: v3(-0.12, 1, 0), z: 0.95 }, wylot: v3(0, 0.012, -0.47), mag: v3(0, -0.13, -0.01) },
    pistolet: { p: { t: v3(0.01, 0.0, 0.012), F: v3(-0.1, -0.22, -1), P: v3(-1, 0, 0.1), z: 0.95 }, l: { t: v3(-0.022, -0.012, 0.0), F: v3(0.42, -0.25, -0.88), P: v3(1, 0.1, 0.42), z: 0.8 }, wylot: v3(0, 0.068, -0.21), mag: v3(0, -0.07, 0.02) },
    odlamkowy: { p: { t: v3(0.022, 0, 0.0), F: v3(-0.25, 0.45, -0.85), P: v3(-1, 0.1, 0.25), z: 0.92 }, wylot: v3(), mag: v3() },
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
      this.bron = {}; for (const n of GRA.KOLEJNOSC) { const b = (this.bron[n] = GRA.bronModel(n)); b.visible = false; b.rotation.order = 'YXZ'; this.grupa.add(b); }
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
    karabin: { b: [0.115, -0.135, -0.36], c: [0, -0.0965, -0.27] }, pistolet: { b: [0.115, -0.13, -0.42], c: [0, -0.0905, -0.4] }, odlamkowy: { b: [0.13, -0.12, -0.36], c: [0.13, -0.12, -0.36] },
  }; WIDOK.blysk = WIDOK.odlamkowy;
  const plyn = (t, a, b) => { t = GRA.clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  GRA.Rece = class {
    constructor() {
      this.sc = new THREE.Scene(); this.kam = new THREE.PerspectiveCamera(52, 1, 0.01, 5); this.hemi = new THREE.HemisphereLight(0xffffff, 0x808080, 2.2); this.sc.add(this.hemi); this.sl = new THREE.DirectionalLight(0xffffff, 2.4); this.sl.position.set(-1, 2, 1); this.sc.add(this.sl); this.blysk = new THREE.PointLight(0xffb050, 0, 3); this.blysk.position.set(0.1, 0.05, -0.75); this.sc.add(this.blysk);
      this.x = 0; this.y = 0; this.kick = 0; this.zm = 1; this.faza = 0; this.cel = 0; this.pop = ''; this.og = 0; this.s = null;
    }
    przygotuj() { // raz, gdy modele są już wczytane
      if (this.g) return; this.g = new THREE.Group(); this.sc.add(this.g); this.m = {}; for (const n of GRA.KOLEJNOSC) { const b = (this.m[n] = GRA.bronModel(n)); b.visible = false; this.g.add(b); }
      this.ogien = new THREE.Sprite(new THREE.SpriteMaterial({ map: gwiazda(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); this.ogien.visible = false; this.g.add(this.ogien);
      this.kropka = new THREE.Mesh(new THREE.CircleGeometry(0.0016, 12), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })); this.kropka.position.set(0, 0.0965, 0.005); this.m.karabin.add(this.kropka);
    }
    ustaw(druzyna, jak) {
      this.przygotuj(); if (this.s) { this.sc.remove(this.s.sc); this.s.me.skeleton.dispose(); }
      const s = (this.s = new Szkielet(druzyna, 'rece', jak)); s.skala = 1; s.sc.rotation.y = Math.PI; s.sc.position.set(0, -1.62, 0.06); s.me.frustumCulled = false; this.sc.add(s.sc); this.pop = '';
    }
    strzal() { this.kick = Math.min(1.6, this.kick + 1); this.og = 0.045; this.ogien.material.rotation = Math.random() * 6; }
    aktualizuj(g, dt, mx, my, aspekt) {
      if (!this.s) return; if (this.kam.aspect !== aspekt) { this.kam.aspect = aspekt; this.kam.updateProjectionMatrix(); }
      const n = g.bron, kar = n === 'karabin', B = GRA.BRONIE[n], U = UCHWYT[n], b = this.m[n], W = WIDOK[n], brak = B.granat && g.ammo[n].mag === 0 && g.zmiana > 0.36;
      for (const k in this.m) this.m[k].visible = k === n && !brak;
      if (this.pop !== n) { this.pop = n; this.zm = 1; } this.zm = Math.max(0, this.zm - dt * 3.2);
      const cel = g.celuje && !(g.przel > 0) ? 1 : 0; this.cel += (cel - this.cel) * (1 - Math.exp(-dt * 14)); const c = this.cel, e = 1 - c;
      this.x += (GRA.clamp(-mx * 0.0007, -0.05, 0.05) - this.x) * Math.min(1, dt * 9); this.y += (GRA.clamp(my * 0.0007, -0.05, 0.05) - this.y) * Math.min(1, dt * 9);
      this.kick *= Math.exp(-dt * 15); this.faza += (g.vh || 0) * dt * 2.35; this.odd = (this.odd || 0) + dt; const a = g.naZiemi ? Math.min(1, (g.vh || 0) / 5) * (1 - c * 0.85) : 0, k = this.kick;
      let x = W.b[0] * e + W.c[0] * c, y = W.b[1] * e + W.c[1] * c, z = W.b[2] * e + W.c[2] * c, rx = 0, ry = 0.04 * e, rz = 0;
      x += Math.sin(this.faza) * 0.01 * a + this.x * (0.4 + 0.6 * e); y += -Math.abs(Math.cos(this.faza)) * 0.01 * a + this.y * (0.4 + 0.6 * e) - this.zm * this.zm * 0.3 - (g.naZiemi ? 0 : 0.012) + Math.sin(this.odd * 1.6) * 0.0012 * e; z += k * (kar ? 0.032 : 0.026) * (0.4 + 0.6 * e); rx += k * (kar ? 0.03 : 0.085) * (e * 0.8 + 0.2) - this.zm * 0.7;
      // --- przeładowanie: przechył, lewa dłoń wyjmuje magazynek, wkłada nowy, zamek wraca
      let lew = U.l, prz = null; const mag = b.getObjectByName('magazynek'), zam = b.getObjectByName('zamek'); if (mag) mag.position.set(0, 0, 0); if (zam) zam.position.z = Math.min(0.034, k * 0.04) + (g.ammo[n].mag === 0 && !(g.przel > 0) ? 0.03 : 0);
      if (g.przel > 0) {
        const t = 1 - g.przel / B.przeladowanie, q = plyn(t, 0, 0.16) * (1 - plyn(t, 0.84, 1)); y += q * (kar ? 0.075 : 0.06); x -= q * 0.035; rx += q * 0.34; rz -= q * (kar ? 0.6 : 0.45); ry += q * 0.3; const chw = plyn(t, 0.08, 0.2), wyj = plyn(t, 0.22, 0.4) * (1 - plyn(t, 0.52, 0.7)), pusc = plyn(t, 0.76, 0.92), dm = wyj * 0.3; if (mag) { mag.position.set(-dm * 0.25, -dm, dm * 0.25); mag.visible = true; }
        const w = chw * (1 - pusc); prz = v3().lerpVectors(U.l.t, U.mag, w); lew = { t: prz.add(v3(-dm * 0.25, -dm, dm * 0.25)), F: v3().lerpVectors(U.l.F, v3(0.8, 0.25, -0.5), w), P: v3().lerpVectors(U.l.P, v3(0.2, 1, 0.1), w), z: 0.7 }; if (zam && t < 0.8) zam.position.z = 0.03; y += (plyn(t, 0.66, 0.7) - plyn(t, 0.7, 0.78)) * 0.014;
      }
      if (g.rzut) { const t = 1 - g.rzut.t / 0.28; y += t * 0.13; z += t * 0.14; rx += t * 0.9; }
      b.position.set(x, y, z); b.rotation.set(rx, ry, rz); b.updateMatrixWorld(true);
      this.s.sc.updateMatrixWorld(true); this.s.dlon('R', U.p, b.matrixWorld, LOKP.set(0.6, -1, 0.1), 0.4); this.s.dlon('L', lew || NISKO, lew ? b.matrixWorld : MT.identity(), LOKL.set(-0.7, -1, 0.1), 0.5);
      this.og -= dt; const on = this.og > 0; this.ogien.visible = on; this.blysk.intensity = on ? 2.2 : 0; if (on) { this.ogien.position.copy(U.wylot).applyMatrix4(b.matrix); const r = (kar ? 0.26 : 0.17) * (0.8 + Math.random() * 0.45) * (1 - c * 0.45); this.ogien.scale.set(r, r, 1); }
    }
  };
  const NISKO = { t: v3(-0.25, -0.6, -0.1), F: v3(0.2, 0, -1), P: v3(1, 0, 0), z: 0.5 };
})(window);
