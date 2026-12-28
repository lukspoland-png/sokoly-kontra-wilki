// ŻOŁNIERZE: ciało na bazie MakeHuman (CC0), mundur z symulacji tkaniny i własny sprzęt, animacje Mesh2Motion (CC0).
// Szkielet ma kości o zerowym obrocie w spoczynku, więc ruchy miesza się wprost na kwaternionach.
// Po animacji poprawki: tułów celuje, ręce sięgają do broni, stopy trzymają się podłoża. Trzy poziomy szczegółowości.
(function (G) {
  'use strict';
  const GRA = G.GRA, Z = GRA.zasoby, clamp = GRA.clamp, lerp = GRA.lerp;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), kw = () => new THREE.Quaternion(), plyn = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const A1 = v3(), A2 = v3(), A3 = v3(), A4 = v3(), A5 = v3(), A6 = v3(), A7 = v3(), Q1 = kw(), Q2 = kw(), Q3 = kw(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), OY = v3(0, 1, 0);

  // ---------------------------------------------------------------- dane wspólne
  let W = null;
  function wzor() {
    if (W) return W; const d = Z.dane.szkielet, n = d.kosci.length, nr = {}; d.kosci.forEach((k, i) => (nr[k] = i)); const poz = d.poz.map((p) => v3(...p)), lok = poz.map((p, i) => (d.rodz[i] < 0 ? p.clone() : p.clone().sub(poz[d.rodz[i]])));
    const ruch = {}; for (const k in d.ruch) { const r = d.ruch[k], s = atob(r.q), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); ruch[k] = { dl: r.dl, n: r.n, petla: r.petla, v: r.v, fz: r.fz, p: r.p, q: Float32Array.from(new Int16Array(u.buffer), (v) => v / 32767) }; }
    // układ dłoni w spoczynku: F wzdłuż palców, P z wnętrza dłoni, S w poprzek
    const dlon = {}; for (const s of ['l', 'r']) { const h = poz[nr['hand_' + s]], F = poz[nr['middle_01_' + s]].clone().sub(h).normalize(), S = poz[nr['pinky_01_' + s]].clone().sub(poz[nr['index_01_' + s]]).normalize(); S.addScaledVector(F, -S.dot(F)).normalize(); const P = v3().crossVectors(F, S).normalize(); if (P.y > 0) P.negate(); const inv = new THREE.Matrix4().makeBasis(F, P, v3().crossVectors(F, P)).transpose(); dlon[s] = { F, P, S, inv, srodek: (poz[nr['middle_01_' + s]].distanceTo(h) * 0.86) }; }
    const odl = (a, b) => poz[nr[a]].distanceTo(poz[nr[b]]); const dl = {}; for (const s of ['l', 'r']) { dl['upperarm_' + s] = odl('upperarm_' + s, 'lowerarm_' + s); dl['lowerarm_' + s] = odl('lowerarm_' + s, 'hand_' + s); dl['thigh_' + s] = odl('thigh_' + s, 'calf_' + s); dl['calf_' + s] = odl('calf_' + s, 'foot_' + s); }
    return (W = { n, nr, rodz: d.rodz, kosci: d.kosci, lanc: d.lanc, poz, lok, ruch, dlon, dl });
  }
  GRA.POZIOMY_SIATKI = GRA.TEL ? ['1', '1', '2'] : ['0', '1', '2']; // telefon nie pobiera najdokładniejszych siatek
  const geoP = {};
  function geo(d, l) {
    if (geoP[d + l]) return geoP[d + l]; const g = Z.geo('m_zolnierz' + d, l).clone(), c = Z.dane['m_zolnierz' + d].cz[l], b = (q) => { const s = atob(q), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
    g.setAttribute('skinIndex', new THREE.BufferAttribute(b(c.b), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(b(c.w), 4, true)); g.userData.stale = true; g.boundingSphere = new THREE.Sphere(v3(0, 0.9, 0), 1.6); return (geoP[d + l] = g);
  }
  // splot tkaniny: drobny skos widoczny dopiero z bliska (mipmapy same go wygaszają)
  let SPL = null;
  function splot() { if (SPL) return SPL; const N = 64, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), o = g.createImageData(N, N), l = GRA.losowy(3); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, a = ((x + y) & 7) / 7, b = (y & 3) / 3, v = 128 + (Math.sin(a * Math.PI) - 0.6) * 90 + (b - 0.5) * 34 + (l() - 0.5) * 40; o.data[i] = o.data[i + 1] = o.data[i + 2] = v; o.data[i + 3] = 255; } g.putImageData(o, 0, 0); SPL = new THREE.CanvasTexture(c); SPL.wrapS = SPL.wrapT = THREE.RepeatWrapping; SPL.anisotropy = 4; return SPL; }
  // kamizelka z płytami: powłoka zdjęta z tułowia modelu i odsunięta na zewnątrz, więc zgina się razem z ciałem
  const KG = {}, KM = {};
  function geoKamizelki(d) {
    if (KG[d]) return KG[d]; const s = geo(d, '1'), w = wzor(), p = s.attributes.position, n = s.attributes.normal, si = s.attributes.skinIndex, sw = s.attributes.skinWeight, ix = s.index, SP = new Set(['spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r'].map((k) => w.nr[k])), y1 = w.poz[w.nr.neck_01].y - 0.035, y0 = w.poz[w.nr.spine_01].y - 0.02, bx = Math.abs(w.poz[w.nr.upperarm_l].x) * 0.93, ok = (i) => { const x = p.getX(i), y = p.getY(i); let t = 0; for (let k = 0; k < 4; k++) if (SP.has(si.getComponent(i, k))) t += sw.getComponent(i, k); return t > 0.6 && y > y0 && y < y1 && Math.abs(x) < bx; };
    const m = new Map(), P = [], N = [], C = [], U_ = [], I = [], WW = [], T = [], sr = (y0 + y1) / 2, wez = (i) => { if (m.has(i)) return m.get(i); const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), e = 0.026 * Math.min(1, (y - y0) * 22, (y1 - y) * 22, (bx - Math.abs(x)) * 30 + 0.3) + 0.004, r = P.length / 3; P.push(x + nx * e, y + ny * e, z + nz * e); N.push(nx, ny, nz); const brzeg = y - y0 < 0.03 || y1 - y < 0.02 ? 0.55 : 1; C.push(brzeg, brzeg, brzeg); U_.push(x * 9 + z * 3, (y - sr) * 9); for (let k = 0; k < 4; k++) { I.push(si.getComponent(i, k)); WW.push(sw.getComponent(i, k)); } m.set(i, r); return r; };
    for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (ok(a) && ok(b) && ok(c)) T.push(wez(a), wez(b), wez(c)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U_, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(WW, 4)); g.setIndex(T); g.userData.stale = true; return (KG[d] = g);
  }
  function matKamizelki(d, jak) { // taśmy nośne (poziome rzędy szwów) na ciemnej tkaninie
    if (KM[d + jak]) return KM[d + jak]; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }), l = GRA.losowy(8); g.fillStyle = d === 'A' ? '#2b323b' : '#4a3b28'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 32) { g.fillStyle = d === 'A' ? '#3d4651' : '#66533a'; g.fillRect(0, y + 6, 128, 18); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y + 24, 128, 3); for (let x = 0; x < 128; x += 32) g.fillRect(x, y + 6, 2, 18); } const o = g.getImageData(0, 0, 128, 128); for (let i = 0; i < o.data.length; i += 4) { const v = (l() - 0.5) * 22; for (let k = 0; k < 3; k++) o.data[i + k] += v; } g.putImageData(o, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (KM[d + jak] = GRA.oprawa(new THREE.MeshLambertMaterial({ map: t, vertexColors: true }), {}));
  }
  const matP = {};
  // własna naszywka na prawym ramieniu, rysowana w shaderze w układzie spoczynku, więc jedzie razem z rękawem
  const NASZ = () => `uniform vec4 nasP; varying vec3 vNas;
float znakN(vec2 p){ int n = int(nasP.w); float r = length(p);
 if (n == 0) return step(abs(p.x - 0.12 + p.y * 0.45 - (p.y > 0.0 ? 0.0 : 0.02)), 0.20 - 0.20 * abs(p.y) + (p.y * p.y < 0.02 ? 0.12 : 0.0)) * step(abs(p.y), 0.80);
 if (n == 1) { float k = mod(atan(p.x, p.y) + 6.9115, 1.25664) - 0.62832; return step(r, 0.74 * mix(1.0, 0.44, abs(k) / 0.62832)); }
 if (n == 2) return step(-0.50, p.y) * max(step(p.y, 0.62 - 1.35 * abs(p.x + 0.18)), step(p.y, 0.22 - 1.25 * abs(p.x - 0.36)));
 if (n == 3) return step(r, 0.68) * step(0.56, length(p - vec2(0.30, 0.16)));
 if (n == 4) return step(length(p - vec2(0.46, 0.0)), 0.80) * step(length(p + vec2(0.46, 0.0)), 0.80) * step(0.045, abs(p.x));
 return max(step(length((p + vec2(0.0, 0.26)) * vec2(0.9, 1.15)), 0.36), max(step(length(vec2(abs(p.x) - 0.42, p.y - 0.22)), 0.17), step(length(p - vec2(0.0, 0.46)), 0.18))); }`;
  const NAS_R = '\n if (vNas.z > 0.25 && abs(vNas.x) < 1.0 && abs(vNas.y) < 1.0) { float rm = step(0.84, max(abs(vNas.x), abs(vNas.y))); diffuseColor.rgb = mix(mix(vec3(0.030, 0.034, 0.040), nasP.rgb, znakN(vNas.xy)), nasP.rgb * 0.7, rm); }';
  function material(d, jak, wy) {
    const id = wy.id + jak; if (matP[id]) return matP[id]; const n = 'm_zolnierz' + d, t = (k) => { const q = Z.tex(n, k); q.anisotropy = GRA.TEL ? 2 : 8; return q; }; let m;
    if (jak === 'niska') m = new THREE.MeshLambertMaterial({ map: t('diff') });
    else m = new THREE.MeshStandardMaterial({ map: t('diff'), normalMap: t('nor'), normalScale: new THREE.Vector2(1, -1), roughnessMap: t('arm'), metalnessMap: t('arm'), aoMap: t('arm'), aoMapIntensity: 0.8, metalness: 1, roughness: 1 });
    m.color.setRGB(...wy.bar); m.onBeforeCompile = (s) => {
      s.uniforms.grubP = { value: wy.grub }; const w0 = wzor(), pa = w0.poz[w0.nr.upperarm_r], os = w0.poz[w0.nr.lowerarm_r].clone().sub(pa), sr = pa.clone().addScaledVector(os, 0.77); os.normalize(); const nz = v3(-0.2, 1, 0).addScaledVector(os, -v3(-0.2, 1, 0).dot(os)).normalize(), bo = v3().crossVectors(os, nz);
      Object.assign(s.uniforms, { nasP: { value: new THREE.Vector4(...(d === 'A' ? [0.42, 0.66, 1.0] : [1.0, 0.50, 0.16]), wy.zn) }, nasS: { value: sr }, nasO: { value: os }, nasB: { value: bo }, nasN: { value: nz } }); s.fragmentShader = NASZ() + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + NAS_R);
      s.vertexShader = 'uniform float grubP; uniform vec3 nasS, nasO, nasB, nasN; varying vec3 vNas;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 dN = position - nasS; vNas = vec3(dot(dN, nasB) / 0.032, -dot(dN, nasO) / 0.032, abs(dot(dN, nasN)) < 0.10 ? dot(normal, nasN) : -1.0); }\n { float kG = grubP * smoothstep(1.50, 1.38, position.y) * smoothstep(0.45, 0.85, position.y); transformed.x += kG * clamp(position.x, -0.17, 0.17); transformed.z += kG * 1.6 * clamp(position.z - 0.02, -0.16, 0.10); }');
      // noc, deszcz i złota godzina: opaski i naszywki drużyny są odblaskowe, a krawędź sylwetki łapie światło księżyca, żeby wroga dało się zobaczyć i rozpoznać
      if (GRA.wariant) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 kO = diffuseColor.rgb; float oP = ${d === 'A' ? 'smoothstep(0.10, 0.30, kO.b - max(kO.r, kO.g * 0.9))' : 'smoothstep(0.16, 0.40, kO.r - kO.b * 1.2 - kO.g * 0.35)'}; float kR = pow(1.0 - max(0.0, dot(normal, normalize(vViewPosition))), 2.5); outgoingLight += ${GRA.wariant === 'N' ? (d === 'A' ? 'kO * oP * 0.40 + vec3(0.016, 0.034, 0.080) * kR + kO * 0.045' : 'kO * oP * 0.38 + vec3(0.070, 0.040, 0.018) * kR + kO * 0.062') : GRA.wariant === 'Z' ? 'kO * oP * 0.22 + vec3(0.085, 0.075, 0.062) * kR + kO * 0.10' : 'kO * oP * 0.22'}; }\n#include <opaque_fragment>`);
      if (jak === 'niska') return; s.uniforms.splot = { value: splot() };
      s.fragmentShader = 'uniform sampler2D splot;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec3 armP = texture2D(roughnessMap, vMapUv).rgb; float tkP = smoothstep(0.7, 0.8, armP.g); float spP = texture2D(splot, vMapUv * 90.0).r - 0.5; diffuseColor.rgb *= 1.0 + spP * 0.42 * tkP;')
        // proste odbicie nieba w szkle i na plastiku, gdy mapa nie ma pełnych odbić
        .replace('#include <opaque_fragment>', '#ifndef USE_ENVMAP\n { vec3 rP = reflect(-normalize(vViewPosition), normal); vec3 rS = (vec4(rP, 0.0) * viewMatrix).xyz; float glP = (1.0 - armP.g) * (1.0 - armP.g); float frP = 0.05 + 0.6 * pow(1.0 - max(0.0, dot(normal, normalize(vViewPosition))), 4.0); outgoingLight += mix(vec3(0.10, 0.09, 0.08), vec3(0.62, 0.72, 0.86) * odbS, smoothstep(-0.15, 0.45, rS.y)) * frP * glP * 1.1; }\n#endif\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'zolnierz' + (jak === 'niska') + (GRA.wariant ? d + GRA.wariant : ''); return (matP[id] = GRA.oprawa(m, {}));
  }

  // ---------------------------------------------------------------- mieszanie ruchu
  class Poza {
    constructor() { this.q = new Float32Array(wzor().lanc.length * 4); this.p = v3(); }
    czysc() { this.q.fill(0); this.p.set(0, 0, 0); this.s = 0; return this; }
    dodaj(nazwa, t, waga) { // t w sekundach (pętla) albo do końca ruchu
      if (waga < 0.004) return this; const r = wzor().ruch[nazwa], N = r.n, L = this.q.length; let f = r.petla ? ((((t / r.dl) % 1) + 1) % 1) * N : clamp(t / r.dl, 0, 1) * (N - 1); const a = Math.floor(f), k = f - a, i0 = (r.petla ? a % N : Math.min(a, N - 1)), i1 = r.petla ? (a + 1) % N : Math.min(a + 1, N - 1), q = r.q, o = this.q, A = i0 * L, B = i1 * L;
      for (let i = 0; i < L; i += 4) { const x = q[A + i] + (q[B + i] - q[A + i]) * k, y = q[A + i + 1] + (q[B + i + 1] - q[A + i + 1]) * k, z = q[A + i + 2] + (q[B + i + 2] - q[A + i + 2]) * k, w = q[A + i + 3] + (q[B + i + 3] - q[A + i + 3]) * k, sg = (o[i] * x + o[i + 1] * y + o[i + 2] * z + o[i + 3] * w < 0 ? -waga : waga); o[i] += x * sg; o[i + 1] += y * sg; o[i + 2] += z * sg; o[i + 3] += w * sg; }
      const p = r.p; this.p.x += (p[i0 * 3] + (p[i1 * 3] - p[i0 * 3]) * k) * waga; this.p.y += (p[i0 * 3 + 1] + (p[i1 * 3 + 1] - p[i0 * 3 + 1]) * k) * waga; this.p.z += (p[i0 * 3 + 2] + (p[i1 * 3 + 2] - p[i0 * 3 + 2]) * k) * waga; this.s += waga; return this;
    }
  }

  // ---------------------------------------------------------------- uchwyty broni: punkt, kierunek palców F, wnętrze dłoni P, zgięcie palców
  const U = {
    karabin: { p: { t: v3(0.004, -0.045, 0.098), F: v3(-0.05, -0.42, -0.9), P: v3(-1, 0, 0.05), z: 1.0, spust: true }, l: { t: v3(0.0, -0.022, -0.2), F: v3(0.50, 0.16, -0.85), P: v3(0.1, 1, 0.1), z: 0.78 }, mag: { t: v3(0, -0.13, -0.06), F: v3(0.55, 0.35, -0.75), P: v3(0.9, 0.1, 0.45), z: 0.8 }, wylot: v3(0, 0.022, -0.55) },
    pistolet: { p: { t: v3(0.004, -0.012, 0.02), F: v3(-0.05, -0.30, -0.95), P: v3(-1, 0, 0.05), z: 1.0, spust: true }, l: { t: v3(-0.012, -0.03, 0.0), F: v3(0.45, -0.25, -0.86), P: v3(0.9, 0.1, 0.42), z: 0.95 }, mag: { t: v3(0, -0.12, 0.03), F: v3(0.6, 0.2, -0.75), P: v3(0.5, 0.8, 0.2), z: 0.8 }, wylot: v3(0, 0.063, -0.165) },
    odlamkowy: { p: { t: v3(0.012, -0.002, 0.0), F: v3(-0.25, 0.45, -0.85), P: v3(-1, 0.1, 0.25), z: 0.85 }, wylot: v3() },
  };
  U.blysk = U.odlamkowy; U.molotow = { p: { t: v3(0.006, -0.03, 0.0), F: v3(-0.25, 0.35, -0.9), P: v3(-1, 0.1, 0.25), z: 0.9 }, wylot: v3() };
  U.strzelba = Object.assign({}, U.karabin, { mag: { t: v3(0, -0.035, -0.03), F: v3(0.55, 0.45, -0.7), P: v3(0.2, 0.95, 0.2), z: 0.5 }, wylot: v3(0, 0.0305, -0.56) }); U.pm = Object.assign({}, U.karabin, { wylot: v3(0, 0.026, -0.45) }); U.kos = Object.assign({}, U.karabin, { wylot: v3(0, 0.0305, -0.5) }); U.snajperka = Object.assign({}, U.karabin, { wylot: v3(0, 0.033, -0.74) }); U.tur = Object.assign({}, U.karabin, { wylot: v3(0, 0.038, -0.62) }); U.noz = { p: Object.assign({}, U.karabin.p, { spust: false }), wylot: v3() };
  const DLUGA = { karabin: 1, strzelba: 1, pm: 1, kos: 1, snajperka: 1, tur: 1 };
  const LUZNA = { F: v3(0.35, -0.25, -0.9), P: v3(0.85, -0.45, 0.1), z: 0.45 }, PALCE = ['index', 'middle', 'ring', 'pinky'], SMIERC = [['smierc1', 'smierc3'], ['smierc2', 'smierc4']];
  const FR = new THREE.Frustum(), MF = new THREE.Matrix4(), KU = new THREE.Sphere(); let frK = -1;
  GRA.nowaKlatka = () => { frK = -1; };
  const widokKam = (kam) => { if (frK === 1) return; frK = 1; kam.updateMatrixWorld(); FR.setFromProjectionMatrix(MF.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse), kam.coordinateSystem, kam.reversedDepth); };
  let LOD = [7, 24], MC = null; const PUDLO = new THREE.BoxGeometry(1, 1, 1);

  GRA.Postac = class {
    constructor(scena, druzyna, nazwa, swoj, jak, nr) {
      const wy = (this.wyglad = GRA.WYGLAD[druzyna][(nr || 0) % 3]), cz = (l) => GRA.cialoPostaci(geo(druzyna, l), druzyna, l, wy.bez, wy.id);
      const w = wzor(); this.k = w.lok.map((p, i) => { const b = new THREE.Bone(); b.name = w.kosci[i]; b.position.copy(p); return b; }); w.rodz.forEach((r, i) => r >= 0 && this.k[r].add(this.k[i])); this.K = {}; w.kosci.forEach((n, i) => (this.K[n] = this.k[i]));
      this.szk = new THREE.Skeleton(this.k, w.poz.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z))); this.grupa = new THREE.Group(); this.grupa.rotation.order = 'YXZ'; this.cialo = new THREE.Group(); this.grupa.add(this.cialo); this.cialo.add(this.k[0]); this.cialo.position.y = 0.027;
      this.lod = GRA.POZIOMY_SIATKI.map((l, i) => { const m = new THREE.SkinnedMesh(cz(l), material(druzyna, jak, wy)); m.bind(this.szk, new THREE.Matrix4()); m.frustumCulled = true; m.boundingSphere = m.geometry.boundingSphere; m.receiveShadow = true; m.visible = i === 1; m.name = 'zolnierz' + l; this.cialo.add(m); return m; }); this.glowa = new GRA.Glowa(wy.id, jak, this.szk, this.cialo);
      this.bron = {}; for (const n of GRA.KOLEJNOSC) { const b = (this.bron[n] = GRA.bronModel(n, jak !== 'wysoka')); b.visible = false; b.rotation.order = 'YXZ'; b.mag = b.getObjectByName('magazynek'); b.czo = b.getObjectByName('czolenko'); this.grupa.add(b); }
      this.kam = new THREE.SkinnedMesh(geoKamizelki(druzyna), matKamizelki(druzyna, jak)); this.kam.bind(this.szk, new THREE.Matrix4()); this.kam.frustumCulled = false; this.kam.visible = false; this.cialo.add(this.kam);
      this.cien = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: GRA.teksturaKropki(), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false })); this.cien.rotation.x = -Math.PI / 2; this.cien.position.y = 0.025; this.grupa.add(this.cien);
      if (jak !== 'niska') { // bryły rzucające cień: widzi je tylko kamera słońca (warstwa 3)
        GRA.cienieRuchome = true; const mc = MC || (MC = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })), c = (this.rzuca = new THREE.SkinnedMesh(GRA.cialoPostaci(geo(druzyna, jak === 'wysoka' ? '1' : '2'), druzyna, jak === 'wysoka' ? '1' : '2', wy.bez.filter((n) => n === 'plecak'), wy.id + 'c'), mc)); c.bind(this.szk, new THREE.Matrix4()); c.frustumCulled = false; c.layers.set(3); this.cialo.add(c);
        const kl = (n, x, y, z, w, h, d) => { const q = new THREE.Mesh(PUDLO, mc); q.scale.set(w, h, d); q.position.set(x, y, z); q.layers.set(3); this.bron[n].add(q); }; kl('karabin', 0, 0.02, -0.42, 0.022, 0.022, 0.34); kl('karabin', 0, 0.02, -0.14, 0.05, 0.06, 0.32); kl('karabin', 0, 0, 0.12, 0.04, 0.085, 0.2); kl('karabin', 0, 0, 0.3, 0.035, 0.09, 0.16); kl('karabin', 0, -0.13, 0, 0.025, 0.17, 0.06); kl('karabin', 0, 0.09, 0.03, 0.04, 0.045, 0.08); kl('pistolet', 0, 0.05, -0.08, 0.03, 0.04, 0.2); kl('noz', 0, 0.08, 0.075, 0.006, 0.17, 0.032); for (const n of ['strzelba', 'pm', 'kos', 'snajperka', 'tur']) { const s = n !== 'pm'; if (n === 'snajperka') { kl(n, 0, 0.033, -0.6, 0.026, 0.026, 0.22); kl(n, 0, 0.088, -0.01, 0.045, 0.045, 0.33); } if (n === 'kos' || n === 'tur') kl(n, 0, -0.08, -0.06, n === 'tur' ? 0.06 : 0.022, 0.13, n === 'tur' ? 0.11 : 0.045); kl(n, 0, 0.018, s ? -0.33 : -0.27, 0.035, 0.045, s ? 0.44 : 0.33); kl(n, 0, 0.02, 0, 0.04, 0.07, 0.22); kl(n, 0, 0, 0.24, 0.035, 0.08, 0.2); if (!s) kl(n, 0, -0.09, -0.065, 0.022, 0.17, 0.045); }
      } else GRA.cienieRuchome = false;
      if (swoj) {
        const k = document.createElement('canvas'); k.width = 256; k.height = 80; const g = k.getContext('2d', { willReadFrequently: true }); g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(nazwa, 128, 36); g.fillStyle = GRA.DRUZYNY[druzyna].kolor; g.fillText(nazwa, 128, 36); g.beginPath(); g.moveTo(112, 48); g.lineTo(144, 48); g.lineTo(128, 68); g.stroke(); g.fill();
        this.znak = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthTest: false, fog: false, toneMapped: false })); this.znak.scale.set(1.25, 0.39, 1); this.znak.position.y = 2.25; this.grupa.add(this.znak);
      }
      this.bliz = jak === 'wysoka' ? 1 : 0.7; this.poza = new Poza(); this.stara = new Float32Array(this.poza.q.length); this.staraP = v3(); this.faza = Math.random(); this.t = Math.random() * 5; this.kick = 0; this.pad = 0; this.zyl = true; this.cel = 'karabin'; this.kuc = 0; this.wv = 0; this.kier = 0; this.dol = null; this.lot = 0; this.zmiana = 0; this.bol = 0; this.stopy = { l: { m: 0, x: 0, z: 0, g: 0 }, r: { m: 0, x: 0, z: 0, g: 0 } }; this.obn = 0; this.palS = {}; scena.add(this.grupa);
    }
    srodek() { return A6.setFromMatrixPosition(this.K.pelvis.matrixWorld); }
    get wylot() { return this.bron[this.cel].localToWorld(A7.copy(U[this.cel].wylot)); }
    swiat(b, q) { b.parent.getWorldQuaternion(Q3).invert(); b.quaternion.copy(Q3.multiply(q)); b.updateMatrixWorld(true); }
    obroc(n, os, kat) { const b = this.K[n]; b.getWorldQuaternion(Q1).premultiply(Q2.setFromAxisAngle(os, kat)); this.swiat(b, Q1); }
    // palce: zgięcie wokół osi w poprzek dłoni, kciuk przeciwstawnie
    palce(s, z, spust) {
      const id = z.toFixed(2) + spust; if (this.palS[s] === id) return; this.palS[s] = id; const w = wzor(), d = w.dlon[s], zn = s === 'l' ? 1 : -1; void zn;
      const os = v3().crossVectors(d.F, d.P).normalize(); // obrót F -> P
      for (const n of PALCE) for (let i = 1; i < 4; i++) { const k = spust && n === 'index' ? [0.25, 0.55, 0.3][i - 1] : [0.95, 1.05, 0.6][i - 1] * z; this.K[`${n}_0${i}_${s}`].quaternion.setFromAxisAngle(os, k); }
      const kc = v3().copy(d.S).multiplyScalar(0.2).addScaledVector(d.F, 1).normalize(), o2 = v3().crossVectors(kc, d.P); this.K['thumb_01_' + s].quaternion.setFromAxisAngle(d.F, (s === 'l' ? -1 : 1) * 0.35 * z).multiply(Q1.setFromAxisAngle(o2.normalize(), 0.25 * z)); for (const i of [2, 3]) this.K[`thumb_0${i}_${s}`].quaternion.setFromAxisAngle(v3().copy(d.P).negate(), (s === 'l' ? 1 : -1) * 0.35 * z);
    }
    // dwie kości sięgają punktu T, zgięcie w stronę B; a-d-c to kolejne stawy
    siegnij(a, d, c, T, B, luz) {
      const w = wzor(), K = this.K, KA = K[a], KD = K[d], l1 = w.dl[a], l2 = w.dl[d], p = A1.setFromMatrixPosition(KA.matrixWorld), v = A2.subVectors(T, p); let L = v.length(); const mx = (l1 + l2) * 0.992;
      if (L > mx && luz) { const o = Math.min(luz, L - mx); p.addScaledVector(v, o / L); KA.position.copy(KA.parent.worldToLocal(A3.copy(p))); KA.updateMatrixWorld(true); v.subVectors(T, p); L = v.length(); }
      L = clamp(L, 0.05, mx); v.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), bok = A3.copy(B).addScaledVector(v, -B.dot(v)).normalize(), lok = A4.copy(p).addScaledVector(v, x).addScaledVector(bok, h), cel = A6.copy(p).addScaledVector(v, L);
      A5.setFromMatrixPosition(KD.matrixWorld).sub(p).normalize(); KA.getWorldQuaternion(Q1); Q2.setFromUnitVectors(A5, A3.subVectors(lok, p).normalize()); this.swiat(KA, Q1.premultiply(Q2));
      A1.setFromMatrixPosition(KD.matrixWorld); A5.setFromMatrixPosition(K[c].matrixWorld).sub(A1).normalize(); KD.getWorldQuaternion(Q1); Q2.setFromUnitVectors(A5, A3.subVectors(cel, A1).normalize()); this.swiat(KD, Q1.premultiply(Q2));
    }
    dlonNa(s, F0, P0, cel, lok, z, spust) { // cel = środek wnętrza dłoni w świecie
      const w = wzor(), d = w.dlon[s], K = this.K, F = v3().copy(F0).normalize(), P = v3().copy(P0); P.addScaledVector(F, -P.dot(F)).normalize(); const S = v3().crossVectors(F, P), T = v3().copy(cel).addScaledVector(F, -d.srodek).addScaledVector(P, -0.026);
      for (const n of ['upperarm_', 'lowerarm_', 'hand_']) K[n + s].quaternion.identity(); K['upperarm_' + s].position.copy(w.lok[w.nr['upperarm_' + s]]); K['upperarm_' + s].updateMatrixWorld(true); this.palce(s, z, !!spust); this.siegnij('upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, T, lok, 0.09);
      M1.makeBasis(F, P, S).multiply(d.inv); Q1.setFromRotationMatrix(M1);
      // skręt nadgarstka rozkłada się na przedramię, żeby rękaw się nie zawijał
      const pr = K['lowerarm_' + s]; pr.getWorldQuaternion(Q2); const os = A5.setFromMatrixPosition(K['hand_' + s].matrixWorld).sub(A1.setFromMatrixPosition(pr.matrixWorld)).normalize(); Q3.copy(Q1).multiply(Q2.invert()); const sk = 2 * Math.atan2(Q3.x * os.x + Q3.y * os.y + Q3.z * os.z, Q3.w), kat = Math.atan2(Math.sin(sk), Math.cos(sk)); const cu = Q1.clone(); this.obroc('lowerarm_' + s, os.clone(), kat * 0.5); this.swiat(K['hand_' + s], cu);
    }
    ustawPoze(rozw) { const w = wzor(), q = this.poza.q, k = this.k; for (let i = 0, j = 0; i < w.lanc.length; i++, j += 4) k[w.lanc[i]].quaternion.set(q[j], q[j + 1], q[j + 2], q[j + 3]).normalize(); k[0].position.copy(w.lok[0]).addScaledVector(this.poza.p, rozw || 1); }
    // g - stan gracza; x,y,z - pozycja wygładzona między krokami; kam - kamera (poziom szczegółów)
    // kogo naprawdę trzeba liczyć w tej klatce: poza widokiem poza zmienia się co 6 klatek, daleko co drugą, a położenie zawsze
    aktualizuj(g, x, y, z, dt, kam, swiat) {
      const G3 = this.grupa; if (!this.wlasne) { const stara = G3.updateMatrixWorld; this.wlasne = true; G3.updateMatrixWorld = (f) => { if (!this.got) stara.call(G3, f); }; }
      this.zal = (this.zal || 0) + dt; this.nk = (this.nk || 0) + 1; let co = 1; this.widac = true;
      if (kam && !GRA.TEL && !GRA.wszyscyWidoczni) { widokKam(kam); KU.center.set(x, y + 1.1, z); KU.radius = 1.7; if (!FR.intersectsSphere(KU)) { this.widac = false; const D = GRA.swiatloU.slK.value; let cien = false; for (let i = 1; i <= 4 && !cien; i++) { KU.center.addScaledVector(D, -1.4); cien = FR.intersectsSphere(KU); } co = cien ? 1 : 6; } else if (kam.position.distanceToSquared(KU.center) * (kam.fov / 75) * (kam.fov / 75) > 400) co = 2; }
      G3.visible = this.widac || co === 1; this.got = false;
      if (this.nk % co === 0 || dt === 0 || this.zylP !== g.zywy || this.bronP !== g.bron || !this.byl) { this.byl = true; this.zylP = g.zywy; this.bronP = g.bron; const d = this.zal; this.zal = 0; this._licz(g, x, y, z, d, kam, swiat); G3.updateMatrixWorld(); } else if (co === 2 && g.zywy) { G3.position.set(x, y, z); G3.rotation.y = g.yaw; G3.updateMatrixWorld(); }
      this.got = true;
    }
    _licz(g, x, y, z, dt, kam, swiat) {
      const G3 = this.grupa, K = this.K, w = wzor(), sc = this.cialo; this.t += dt; const odl = kam ? kam.position.distanceTo(A1.set(x, y + 1, z)) * (kam.fov / 75) : 5, kL = this.bliz, nl = odl < LOD[0] * kL ? 0 : odl < LOD[1] * kL ? 1 : 2; this.lod.forEach((m, i) => (m.visible = i === nl && !this.ukryty)); this.poziom = nl; this.glowa.poziom(nl, !this.ukryty); this.kam.visible = g.pancerz > 0 && !this.ukryty;
      if (!g.zywy) return this.umiera(g, x, y, z, dt, swiat);
      if (!this.zyl) { this.zyl = true; this.pad = 0; this.dol = null; this.palS = {}; for (const n in this.bron) this.bron[n].visible = false; this.stopy.l.m = this.stopy.r.m = 0; }
      const kucC = clamp((GRA.POSTAC.H_STOI - g.h) / (GRA.POSTAC.H_STOI - GRA.POSTAC.H_KUCA), 0, 1), gl = (s) => 1 - Math.exp(-dt * s); this.kuc += (kucC - this.kuc) * gl(13); this.kick *= Math.exp(-dt * 15); this.bol *= Math.exp(-dt * 7);
      // --- kierunek ruchu: biodra i nogi idą tam, gdzie postać, tułów patrzy na cel
      const v = g.vh || 0, c = Math.cos(g.yaw), s = Math.sin(g.yaw), wp = v > 0.15 ? (-s * g.vx - c * g.vz) / v : 1, bk = v > 0.15 ? (c * g.vx - s * g.vz) / v : 0; this.wv += (v - this.wv) * gl(11);
      let kat = v > 0.3 ? Math.atan2(-bk, wp) : 0, tyl = false; if (Math.abs(kat) > 1.85) { kat -= Math.sign(kat) * Math.PI; tyl = true; } if (v > 0.3) this.tyl = tyl;
      // w miejscu stopy zostają, aż tułów skręci się za mocno, wtedy krok w miejscu
      if (this.dol === null) this.dol = g.yaw; if (v > 0.3) { this.dol = g.yaw + this.kier; this.krokM = 0; } else { const r = GRA.katRoznica(g.yaw, this.dol); if (Math.abs(r) > 0.85) this.krokM = 0.34; if (this.krokM > 0) { this.krokM -= dt; this.dol += GRA.katRoznica(g.yaw, this.dol) * gl(11); } }
      const kc = v > 0.3 ? clamp(kat, -1.5, 1.5) : clamp(GRA.katRoznica(this.dol, g.yaw), -1.2, 1.2); this.kier += (kc - this.kier) * gl(v > 0.3 ? 9 : 14); const ob = this.kier;
      // --- wagi ruchu wg prędkości; faza kroku liczona z przebytej drogi, więc stopy się nie ślizgają
      const R = w.ruch, ku = this.kuc, st = 1 - ku, V = this.wv, m1 = this.krokM > 0 ? 0.55 : clamp(V / 0.9, 0, 1), bg = clamp((V - R.chod.v * 1.25) / (R.bieg.v * 0.95 - R.chod.v * 1.25), 0, 1), kr = lerp(lerp(R.chod.v * R.chod.dl, R.bieg.v * R.bieg.dl, bg), R.kucchod.v * R.kucchod.dl * 1.15, ku); this.faza += ((this.tyl ? -1 : 1) * (this.krokM > 0 ? 1.3 : V) * dt) / kr; const f = this.faza;
      this.lot += ((g.naZiemi ? 0 : 1) - this.lot) * gl(g.naZiemi ? 16 : 9); const zi = 1 - this.lot * 0.85, P = this.poza.czysc(), dod = (n, fz, wa) => P.dodaj(n, (fz + R[n].fz) * R[n].dl, wa);
      P.dodaj('postoj', this.t, st * (1 - m1) * zi); dod('chod', f, st * m1 * (1 - bg) * zi); dod('bieg', f, st * m1 * bg * zi); P.dodaj('kucstoj', this.t, ku * (1 - m1) * zi); dod('kucchod', f, ku * m1 * zi); P.dodaj('skok', 1.2, 1 - zi);
      G3.position.set(x, y, z); G3.rotation.y = g.yaw; sc.rotation.y = 0; this.ustawPoze(1); K.pelvis.position.y += this.obn; Q1.setFromAxisAngle(OY, ob); K.pelvis.quaternion.premultiply(Q1); A1.copy(K.pelvis.position); A1.x -= 0; K.pelvis.position.set(A1.x * Math.cos(ob) + A1.z * Math.sin(ob), A1.y, -A1.x * Math.sin(ob) + A1.z * Math.cos(ob)); G3.updateMatrixWorld(true);
      if (nl < 2) this.nogi(g, dt, swiat, V, y, ku);
      // --- tułów: ustawienie do celu niezależne od nóg, z zachowaną resztką kołysania z animacji
      const n = g.bron, kar = !!DLUGA[n], srt = n === 'strzelba', pis = n === 'pistolet', gr = !kar && !pis, poch = g.pitch, pr = A7.set(c, 0, -s).clone(); if (this.cel !== n || !this.bron[n].visible) { if (this.cel !== n) this.zmiana = 1; this.cel = n; for (const q in this.bron) { const b = this.bron[q]; b.visible = q === n; if (q !== n) this.grupa.remove(b); else if (b.parent !== this.grupa) this.grupa.add(b); } } /* w scenie zostaje tylko broń trzymana w ręku: niewidoczne też kosztują */ this.zmiana = Math.max(0, this.zmiana - dt * 3.4);
      const skr = kar ? -0.55 : pis ? -0.08 : 0.2, prz = -0.10 - V * 0.012 - ku * 0.16 - (g.robi ? 0.34 : 0), rz = this.rzutFaza(g, dt), SP = ['spine_01', 'spine_02', 'spine_03'];
      SP.forEach((k, i) => { const wa = [0.45, 0.75, 1][i], b = K[k]; b.getWorldQuaternion(Q1); Q2.setFromAxisAngle(OY, g.yaw + (skr + rz.skr) * wa); Q2.multiply(A_q.setFromAxisAngle(OX, prz * [0.6, 0.9, 1][i] + poch * [0.18, 0.36, 0.55][i] - this.bol * 0.18 * wa)); Q1.slerp(Q2, [0.55, 0.8, 0.9][i]); this.swiat(b, Q1); });
      Q2.setFromAxisAngle(OY, g.yaw + skr * 0.25); Q2.multiply(A_q.setFromAxisAngle(OX, poch * 0.75 - 0.06)); Q2.multiply(A_q.setFromAxisAngle(OZ, kar ? -0.16 : 0)); K.neck_01.getWorldQuaternion(Q1).slerp(Q2, 0.6); this.swiat(K.neck_01, Q1); Q2.setFromAxisAngle(OY, g.yaw).multiply(A_q.setFromAxisAngle(OX, poch * 0.95 - 0.05)).multiply(A_q.setFromAxisAngle(OZ, kar ? -0.13 : 0)); const cel = g.celuje || this.kick > 0.05 || prz_0(g) || V > 1.2; this.glowa.ruch(dt, !cel); Q2.multiply(A_q.setFromAxisAngle(OY, this.glowa.gx)).multiply(A_q.setFromAxisAngle(OX, this.glowa.gy)); this.swiat(K.head, Q2); this.glowa.aktualizuj(dt, g, cel);
      for (const q of ['l', 'r']) { K['clavicle_' + q].quaternion.identity(); K['clavicle_' + q].updateMatrixWorld(true); }
      // --- broń: kolba w dołku barku, oś na linii wzroku
      const b = this.bron[n], bark = G3.worldToLocal(B9.setFromMatrixPosition(K.upperarm_r.matrixWorld)), glo = G3.worldToLocal(A3.setFromMatrixPosition(K.head.matrixWorld)), prz_ = g.przel > 0 ? 1 - g.przel / GRA.BRONIE[n].przeladowanie : -1, pq = srt ? (this.lad = lerp(this.lad || 0, prz_ >= 0 ? 0.8 : 0, gl(10))) : prz_ >= 0 ? plyn(prz_, 0, 0.14) * (1 - plyn(prz_, 0.86, 1)) : 0, zm = this.zmiana * this.zmiana, px = poch - pq * 0.12 + this.kick * 0.035 - zm * 0.8, cp = Math.cos(px), sp = Math.sin(px), kb = this.kick;
      const bieg = kar && V > 4.4 && !g.celuje ? 1 : 0; void bieg;
      if (kar) b.position.set(bark.x * 0.42 + 0.012, lerp(glo.y - 0.045, bark.y, 0.30) - pq * 0.05 - zm * 0.25, bark.z - 0.055); else if (pis) b.position.set(glo.x + 0.015, glo.y - 0.035 - zm * 0.3 - pq * 0.09, glo.z); else b.position.set(bark.x + 0.02 + rz.x, bark.y - 0.16 + rz.y - zm * 0.2, bark.z - 0.22 + rz.z);
      const wy = kar ? 0.30 - kb * 0.035 : pis ? 0.50 - pq * 0.14 - kb * 0.04 : 0; b.position.y += wy * sp; b.position.z -= wy * cp; b.rotation.set(n === 'noz' ? px - 0.75 - rz.l * 0.5 : px, kar ? 0.02 + pq * 0.1 : 0, kar ? pq * 0.42 : pis ? pq * 0.3 : 0); b.updateMatrixWorld(true);
      // --- ręce
      const H = U[n], X = b.matrixWorld, naS = (o, q) => q.copy(o).transformDirection(X), LP = B1.set(c * 0.62 + s * 0.35, -0.95, -s * 0.62 + c * 0.35), LL = B2.set(-c * 0.5, -1, s * 0.5);
      if (rz.puszcz) { G3.localToWorld(B3.copy(b.position)); this.dlonNa('r', naS(H.p.F, B4), naS(H.p.P, B5), B3, LP, 0.25); } else this.dlonNa('r', naS(H.p.F, B4), naS(H.p.P, B5), B3.copy(H.p.t).applyMatrix4(X), LP, H.p.z, H.p.spust); b.visible = !rz.puszcz && !(gr && n !== 'noz' && g.ammo && g.ammo[n].mag === 0);
      if (g.robi) { // przy bombie: broń na bok, obie dłonie nad skrzynką
        b.visible = false; const q = Math.sin(this.t * 6) * 0.025; for (const [z, st] of [[1, 'r'], [-1, 'l']]) { B4.set(-z * 0.25, -0.45, -0.85).transformDirection(G3.matrixWorld); B5.set(-z * 0.55, -0.8, 0.1).transformDirection(G3.matrixWorld); this.dlonNa(st, B4, B5, G3.localToWorld(B3.set(z * 0.11, 0.30 + z * q, -0.52)), z > 0 ? LP : LL, 0.35); }
        this.cien.visible = !!g.naZiemi && !this.ukryty; if (this.znak) this.znak.visible = true; this.zapamietaj(); return;
      }
      if (b.mag) { b.mag.position.set(0, 0, 0); b.mag.visible = true; }
      let pom = 0; if (b.czo) { if (this.kick > 0.95) this.pompa = 0.62; this.pompa = Math.max(0, (this.pompa || 0) - dt); if (this.pompa > 0) { const t = 1 - this.pompa / 0.62; pom = plyn(t, 0.28, 0.52) * (1 - plyn(t, 0.58, 0.86)) * 0.085; } b.czo.position.z = pom; }
      if (gr) { G3.localToWorld(B3.set(-0.2 - rz.l * 0.12, bark.y - 0.38 + rz.l * 0.42, -0.24 - rz.l * 0.22)); B4.copy(LUZNA.F).transformDirection(G3.matrixWorld); B5.copy(LUZNA.P).transformDirection(G3.matrixWorld); this.dlonNa('l', B4, B5, B3, LL, LUZNA.z); }
      else if (prz_ < 0) this.dlonNa('l', naS(H.l.F, B4), naS(H.l.P, B5), B3.copy(H.l.t).setZ(H.l.t.z + pom).applyMatrix4(X), LL, H.l.z);
      else if (srt) { const M = H.mag, w = Math.sin(prz_ * Math.PI), lo = B3.copy(M.t).applyMatrix4(X); lo.lerp(G3.localToWorld(B6.set(-0.03, bark.y - 0.34, -0.23)), w * 0.85); this.dlonNa('l', naS(M.F, B4), naS(M.P, B5), lo, LL, M.z); } // naboje po jednym od spodu
      else { // przeładowanie: chwyt magazynka, do ładownicy po nowy, z powrotem, dobicie, chwyt łoża
        const t = prz_, M = H.mag, pas = B6.set(-0.03, bark.y - 0.34, -0.23), lad = G3.localToWorld(pas), mg = B7.copy(M.t).applyMatrix4(X), lo = B3.copy(H.l.t).applyMatrix4(X), a1 = plyn(t, 0.04, 0.18), dolT = plyn(t, 0.26, 0.42) * (1 - plyn(t, 0.52, 0.68)), a2 = plyn(t, 0.76, 0.93), naM = a1 * (1 - a2); lo.lerp(mg, naM); const przed = v3().copy(lo); lo.lerp(lad, dolT); lo.y -= Math.sin(dolT * Math.PI) * 0.05 - (plyn(t, 0.68, 0.72) - plyn(t, 0.72, 0.78)) * 0.02;
        naS(H.l.F, B4).lerp(naS(M.F, B8), naM).normalize(); naS(H.l.P, B5).lerp(naS(M.P, B8), naM).normalize(); this.dlonNa('l', B4, B5, lo, LL, lerp(H.l.z, M.z, naM)); if (b.mag && dolT > 0) { const d = v3().subVectors(lo, przed); d.transformDirection(M2.copy(X).invert()).multiplyScalar(lo.distanceTo(przed)); b.mag.position.copy(d); b.mag.visible = !(t > 0.42 && t < 0.5); }
      }
      this.cien.visible = !!g.naZiemi && !this.ukryty; if (this.ukrB !== this.ukryty) { this.ukrB = this.ukryty; for (const n in this.bron) this.bron[n].traverse((o) => { if (o.isMesh && o.material !== MC) o.layers.set(this.ukryty ? 4 : 0); }); } this.cien.material.opacity = GRA.cienieRuchome ? 0.32 : 0.5; if (this.znak) this.znak.visible = true; this.zapamietaj();
    }
    zapamietaj() { this.ost = this.ost || {}; const w = wzor(), q = this.stara; for (let i = 0, j = 0; i < w.lanc.length; i++, j += 4) { const k = this.k[w.lanc[i]].quaternion; q[j] = k.x; q[j + 1] = k.y; q[j + 2] = k.z; q[j + 3] = k.w; } this.staraP.copy(this.K.pelvis.position); }
    // rzut granatem: zamach za głowę, wyrzut i odprowadzenie ręki
    rzutFaza(g, dt) {
      const o = this.rz || (this.rz = { skr: 0, x: 0, y: 0, z: 0, l: 0, puszcz: false });
      if (g.bron === 'noz') { this.rzT = 0; o.puszcz = false; o.skr = o.x = o.y = o.z = o.l = 0; if (g.cios) { this.cT = (this.cT || 0) + dt; const T = g.cios.mocny ? 0.62 : 0.36, t = this.cT / T, a = plyn(t, 0, 0.28) * (1 - plyn(t, 0.28, 0.5)), b = plyn(t, 0.28, 0.5) * (1 - plyn(t, 0.6, 1)); o.skr = -0.35 * a + 0.5 * b; o.x = 0.08 * a - 0.14 * b; o.y = 0.12 * a + 0.16 * b; o.z = 0.16 * a - 0.34 * b; o.l = b; } else this.cT = 0; return o; }
      if (g.rzut) { this.rzT = 0.36; const t = plyn(1 - g.rzut.t / 0.28, 0, 1); o.skr = -0.5 * t; o.x = 0.10 * t; o.y = 0.42 * t; o.z = 0.36 * t; o.l = t; o.puszcz = false; }
      else if (this.rzT > 0) { this.rzT -= dt; const t = 1 - Math.max(0, this.rzT) / 0.36, a = plyn(t, 0, 0.4), b = plyn(t, 0.4, 1); o.skr = lerp(-0.5, 0.5, a) * (1 - b); o.x = lerp(0.10, -0.12, a) * (1 - b); o.y = lerp(0.42, 0.24, a) * (1 - b) - b * 0.05; o.z = lerp(0.36, -0.34, a) * (1 - b); o.l = 1 - a; o.puszcz = true; } else { o.skr = o.x = o.y = o.z = o.l = 0; o.puszcz = false; } return o;
    }
    // stopy: trzymane w miejscu, gdy dotykają ziemi; dopasowane do schodów i nierówności
    nogi(g, dt, swiat, V, y0, ku) {
      const K = this.K, w = wzor(), st = this.stopy, yaw = this.grupa.rotation.y + this.kier; let min = 0; const zi = g.naZiemi && this.lot < 0.4; const cele = {};
      for (const s of ['l', 'r']) {
        const F = K['foot_' + s], p = v3().setFromMatrixPosition(F.matrixWorld), q = st[s], wys = p.y - y0 - this.obn - w.poz[w.nr['foot_' + s]].y - 0.027, pal = A1.setFromMatrixPosition(K['ball_' + s].matrixWorld).y - y0 - this.obn - w.poz[w.nr['ball_' + s]].y - 0.027, dot = zi && Math.min(wys, pal) < (V > 2.4 ? 0.035 : 0.022);
        let gr = 0; if (swiat && zi) { const h = swiat.promien({ x: p.x, y: y0 + 0.55, z: p.z }, { x: 0, y: -1, z: 0 }, 1.1, 'kule'); if (h) gr = clamp(0.55 - h.t, -0.42, 0.42); } q.g += (gr - q.g) * (1 - Math.exp(-dt * 18));
        if (dot) { if (!q.na) { q.na = true; q.x = p.x; q.z = p.z; } } else q.na = false; if (q.na && Math.hypot(q.x - p.x, q.z - p.z) > 0.2) { q.na = false; } q.m += ((q.na ? 1 : 0) - q.m) * (1 - Math.exp(-dt * (q.na ? 70 : 14))); if (q.na || q.m > 0.02) { p.x = lerp(p.x, q.x, q.m); p.z = lerp(p.z, q.z, q.m); } p.y += q.g; min = Math.min(min, q.g); cele[s] = p;
      }
      this.obn += ((zi ? min * 0.9 : 0) - this.obn) * (1 - Math.exp(-dt * 12));
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), bx = Math.cos(yaw), bz = -Math.sin(yaw); for (const s of ['l', 'r']) { const F = K['foot_' + s], q = F.getWorldQuaternion(kw()), z = s === 'l' ? -1 : 1, o = 0.12 + ku * 0.25; this.siegnij('thigh_' + s, 'calf_' + s, 'foot_' + s, cele[s], v3(fx + bx * z * o, 0.1, fz + bz * z * o), 0); this.swiat(F, q); }
    }
    umiera(g, x, y, z, dt, swiat) {
      const w = wzor(), G3 = this.grupa, b = this.bron[this.cel]; if (this.znak) this.znak.visible = false; this.cien.visible = false;
      if (this.zyl) { this.zyl = false; this.tS = 0; this.glowa.smierc(); const l = SMIERC[(this.kierPad || 1) > 0 ? 0 : 1]; this.rodz = l[(Math.random() * l.length) | 0]; this.szS = this.rodz === 'smierc1' ? 2 : 1.25; for (const s of ['l', 'r']) { this.palS[s] = ''; this.palce(s, 0.35); this.K['upperarm_' + s].position.copy(w.lok[w.nr['upperarm_' + s]]); } this.K.pelvis.position.copy(w.lok[0]);
        const wys = b.position.y, h = swiat && swiat.promien({ x, y: y + 0.6, z }, { x: 0, y: -1, z: 0 }, 6, 'kule'); void h; this.upB = { p: b.position.clone(), q: b.quaternion.clone(), v: v3((Math.random() - 0.5) * 0.7, 0.5, -0.7 - Math.random() * 0.5), w: v3(-3 - Math.random() * 2, (Math.random() - 0.5) * 3, 5 + Math.random() * 3), lezy: false, wys }; b.visible = !!U[this.cel].l; if (b.mag) { b.mag.position.set(0, 0, 0); b.mag.visible = true; } this.gY = y; }
      this.tS += dt * this.szS; G3.position.set(x, y, z); const P = this.poza.czysc().dodaj(this.rodz, this.tS, 1), k = plyn(this.tS, 0, 0.3); if (k < 1) for (let i = 0; i < P.q.length; i += 4) { const d = P.q[i] * this.stara[i] + P.q[i + 1] * this.stara[i + 1] + P.q[i + 2] * this.stara[i + 2] + P.q[i + 3] * this.stara[i + 3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) P.q[i + j] = lerp(this.stara[i + j] * d, P.q[i + j], k); }
      this.ustawPoze(1); if (k < 1) this.K.pelvis.position.lerp(this.staraP, 1 - k);
      const u = this.upB; if (!u.lezy) { u.v.y -= 9.8 * dt; b.position.addScaledVector(u.v, dt); A1.copy(u.w).multiplyScalar(dt); b.quaternion.multiply(Q1.setFromEuler(new THREE.Euler(A1.x, A1.y, A1.z))); if (b.position.y < 0.05) { u.lezy = true; b.position.y = 0.045; u.kon = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, new THREE.Euler().setFromQuaternion(b.quaternion, 'YXZ').y, Math.PI / 2, 'YXZ')); } } else if (u.kon) b.quaternion.slerp(u.kon, 1 - Math.exp(-dt * 16));
    }
    trafiony() { this.bol = 1; this.glowa.trafiony(); }
    usun(sc) { sc.remove(this.grupa); this.szk.dispose(); this.cien.geometry.dispose(); this.cien.material.dispose(); if (this.znak) { this.znak.material.map.dispose(); this.znak.material.dispose(); } }
  };
  const prz_0 = (g) => g.przel > 0 || !!g.robi || !!g.rzut;
  const B1 = v3(), B2 = v3(), B3 = v3(), B4 = v3(), B5 = v3(), B6 = v3(), B7 = v3(), B8 = v3(), B9 = v3(), A_q = kw(), OX = v3(1, 0, 0), OZ = v3(0, 0, 1);
  GRA.ZOL_LOD = (a, b) => { LOD = [a, b]; };
})(window);
