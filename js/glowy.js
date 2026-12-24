// GŁOWY: sześć zmyślonych twarzy (kształt i skóra z MakeHuman, CC0) z własnymi nakryciami, zarostem i mimiką.
// Każdy żołnierz dostaje stały wygląd na cały mecz. Strefy trafień liczy symulacja i są dla wszystkich identyczne.
(function (G) {
  'use strict';
  const GRA = G.GRA, Z = GRA.zasoby, clamp = GRA.clamp, bajty = (q) => { const s = atob(q), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  // wygląd: bez = części ciała do schowania, grub = szerokość tułowia, bar = odcień munduru, zn = naszywka na prawym ramieniu (błyskawica, gwiazda, góry, księżyc, liść, łapa)
  const WYG = (GRA.WYGLAD = {
    A: [
      { id: 'A0', zn: 0, bez: ['kaptur', 'oko'], grub: 0.02, bar: [1, 1, 1], opis: 'hełm z goglami, słuchawki' },
      { id: 'A1', zn: 1, bez: ['kaptur', 'oko', 'helm', 'gogle', 'plecak'], grub: -0.05, bar: [0.80, 0.84, 0.92], opis: 'czapka z daszkiem, krótka broda, radio' },
      { id: 'A2', zn: 2, bez: ['kaptur', 'oko', 'helm', 'gogle'], grub: 0.05, bar: [1.10, 1.08, 1.04], opis: 'dziana czapka, okulary, siwe wąsy, chusta' },
    ],
    B: [
      { id: 'B0', zn: 3, bez: ['kaptur', 'oko', 'gogle'], grub: -0.05, bar: [1, 1, 1], opis: 'hełm, chusta na szyi' },
      { id: 'B1', zn: 4, bez: ['kaptur', 'oko', 'helm', 'gogle'], grub: 0.07, bar: [1.10, 1.02, 0.90], opis: 'kapelusz, ruda broda, koc na plecaku' },
      { id: 'B2', zn: 5, bez: ['kaptur', 'oko', 'helm', 'gogle', 'plecak'], grub: 0, bar: [0.86, 0.80, 0.74], opis: 'chustka na głowie, ciemne okulary, wąsy, radio' },
    ],
  });
  const dane = () => Z.dane.glowy, MIN = (GRA.MINY = { mrug: 0, usta: 1, o: 2, grymas: 3, brwi: 4, okoX: 5, okoY: 6 });

  // ---------------------------------------------------------------- siatka jednej głowy: skóra, oczy, zęby, sprzęt i warstwy zarostu
  const geoP = {};
  function roz(q, k) { const s = new Uint16Array(bajty(q.d)), o = new Float32Array(s.length); for (let i = 0; i < s.length; i++) o[i] = q.lo[i % k] + (s[i] / 65535) * (q.hi[i % k] - q.lo[i % k]); return o; }
  function geo(id, l) {
    if (geoP[id + l]) return geoP[id + l]; const D = dane(), os = D.os[id], c = os.l[l], g = new THREE.BufferGeometry(), F = l === '0' && os.z, was = id === 'B2', war = F ? (id === 'B1' ? 14 : was ? 12 : 8) : 0;
    const p0 = roz(c.p, 3), u0 = roz(c.u, 2), n0 = new Int8Array(bajty(c.n)), k0 = new Uint8Array(bajty(c.k)), x0 = new Uint8Array(bajty(c.x)), i0 = new Uint16Array(bajty(c.i)), b0 = l === '0' ? new Uint16Array(bajty(c.b)) : null, N0 = p0.length / 3, zp = F && roz(F.p, 3), Nz = F ? zp.length / 3 : 0, N = N0 + Nz * war, iz = F ? new Uint16Array(bajty(F.i)) : [];
    const P = new Float32Array(N * 3), NN = new Int8Array(N * 4), UV = new Float32Array(N * 2), K = new Uint8Array(N * 4), ZR = new Uint8Array(N * 4), SI = new Uint8Array(N * 4), SW = new Uint8Array(N * 4), I = N > 65535 ? new Uint32Array(i0.length + iz.length * war) : new Uint16Array(i0.length + iz.length * war), B = new Uint16Array(N).fill(65535);
    P.set(p0); UV.set(u0); I.set(i0); if (b0) B.set(b0); const w = Z.dane.szkielet.kosci, K3 = [w.indexOf('head'), w.indexOf('neck_01'), w.indexOf('spine_03')], waga = (i, a, b) => { SI[i * 4] = K3[0]; SI[i * 4 + 1] = K3[1]; SI[i * 4 + 2] = K3[2]; SW[i * 4] = a; SW[i * 4 + 1] = b; SW[i * 4 + 2] = Math.max(0, 255 - a - b); };
    for (let i = 0; i < N0; i++) { for (let k = 0; k < 3; k++) { NN[i * 4 + k] = n0[i * 3 + k]; K[i * 4 + k] = k0[i * 3 + k]; } K[i * 4 + 3] = 255; ZR[i * 4 + 1] = x0[i * 3]; if (x0[i * 3] === 76) { ZR[i * 4 + 1] = 250; K[i * 4] = 112; K[i * 4 + 1] = 95; K[i * 4 + 2] = 72; } /* zęby w cieniu ust: matowe, bez odbicia nieba */ waga(i, x0[i * 3 + 1], x0[i * 3 + 2]);
      if (id === 'B2' && l !== '0' && k0[i * 3] < 16 && Math.abs(p0[i * 3]) < 0.036 && p0[i * 3 + 1] > 1.619 && p0[i * 3 + 1] < 1.64 && p0[i * 3 + 2] > -0.175 && p0[i * 3 + 2] < -0.14) { // ten sam wąs widziany z dalszej odległości: ciemny brąz i cieńsza warstwa zamiast czarnej płytki
        const j = 0.8 + 0.5 * Math.abs(Math.sin(i * 12.9)), br = clamp(Math.abs(p0[i * 3]) / 0.028, 0, 1); [46, 28, 18].forEach((v, k) => (K[i * 4 + k] = v * j * (1 + br * 0.9))); for (let k = 0; k < 3; k++) P[i * 3 + k] -= (n0[i * 3 + k] / 127) * 0.0018; } }
    if (F) { // zarost: kolejne warstwy odsuwane od skóry, każda rzadsza od poprzedniej
      const zu = roz(F.u, 2), zn = new Int8Array(bajty(F.n)), zd = new Uint16Array(bajty(F.d)), zm = new Uint8Array(bajty(F.m)), zw = new Uint8Array(bajty(F.w)), zb = new Uint16Array(bajty(F.b)), wisi = id === 'B1';
      for (let s = 0; s < war; s++) { const h = (s + 1) / war, o = N0 + s * Nz, kF = was ? [0.062, 0.034, 0.02] : F.k; for (let i = 0; i < Nz; i++) { const j = o + i, d = (zd[i] / 1e6) * h; for (let k = 0; k < 3; k++) { P[j * 3 + k] = zp[i * 3 + k] + (zn[i * 3 + k] / 127) * d; NN[j * 4 + k] = zn[i * 3 + k]; K[j * 4 + k] = clamp(kF[k] * (0.5 + 0.8 * h), 0, 1) * 255; } if (wisi) { P[j * 3 + 1] -= d * h * 0.75; P[j * 3 + 2] += d * h * 0.12; } K[j * 4 + 3] = 255; UV[j * 2] = zu[i * 2]; UV[j * 2 + 1] = zu[i * 2 + 1]; ZR[j * 4] = clamp(h * 0.72 + (1 - Math.min(1, (zm[i] / 255) * 1.5)) * 0.6, 0.02, 1) * 255; ZR[j * 4 + 1] = 215;
        if (was) { // wąs: krótkie włoski zaczesane w dół i na boki, rzadsze przy brzegu, żeby przechodziły w zarost na policzkach
          const x = zp[i * 3], g = zm[i] / 255, bok = clamp(Math.abs(x) / 0.006, 0, 1) * Math.sign(x); P[j * 3] += bok * d * h * 0.55; P[j * 3 + 1] -= d * h * 0.8; for (let k = 0; k < 3; k++) P[j * 3 + k] -= (zn[i * 3 + k] / 127) * d * 0.42; ZR[j * 4] = clamp(0.22 + h * 0.46 + Math.pow(1 - g, 1.4) * 0.62, 0.02, 1) * 255; ZR[j * 4 + 1] = 235; ZR[j * 4 + 2] = 255;
        }
        waga(j, zw[i * 2], zw[i * 2 + 1]); B[j] = zb[i]; } for (let i = 0; i < iz.length; i++) I[i0.length + s * iz.length + i] = iz[i] + o; }
    }
    const A = (n, a, k, z) => g.setAttribute(n, new THREE.BufferAttribute(a, k, z)); A('position', P, 3); A('normal', NN, 4, true); A('uv', UV, 2); A('color', K, 4, true); A('zar', ZR, 4, true); A('skinIndex', SI, 4); A('skinWeight', SW, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1));
    if (l === '0') { // miny: przesunięcia wierzchołków; oczy obracają się wokół własnych środków
      const M = D.mo, n = M.n, d = M.t || (M.t = new Int16Array(bajty(M.d))), T = []; for (let m = 0; m < 5; m++) { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) if (B[i] < n) for (let k = 0; k < 3; k++) a[i * 3 + k] = (d[(m * n + B[i]) * 3 + k] / 32767) * M.m; T.push(a); }
      const ox = new Float32Array(N * 3), oy = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const o = B[i] === 65000 ? os.okL : B[i] === 65001 ? os.okP : null; if (!o) continue; const x = P[i * 3] - o[0], y = P[i * 3 + 1] - o[1], z = P[i * 3 + 2] - o[2]; ox[i * 3] = -z; ox[i * 3 + 2] = x; oy[i * 3 + 1] = -z; oy[i * 3 + 2] = y; } T.push(ox, oy); g.morphAttributes.position = T.map((a) => new THREE.BufferAttribute(a, 3)); g.morphTargetsRelative = true;
    }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.4, 0.1), 0.75); g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.4, 0.9, -0.3), new THREE.Vector3(0.4, 1.9, 0.5)); g.userData.stale = true; return (geoP[id + l] = g);
  }

  // ---------------------------------------------------------------- materiał wspólny dla wszystkich głów
  let SZ = null; const matP = {};
  function wlosy() { if (SZ) return SZ; const N = 128, l = GRA.losowy(12), d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { d[i * 4] = l() * 255; d[i * 4 + 3] = 255; } SZ = new THREE.DataTexture(d, N, N); SZ.wrapS = SZ.wrapT = THREE.RepeatWrapping; SZ.magFilter = THREE.LinearFilter; SZ.minFilter = THREE.LinearMipmapLinearFilter; SZ.generateMipmaps = true; SZ.needsUpdate = true; return SZ; }
  function material(jak) {
    if (matP[jak]) return matP[jak]; const t = Z.tex('glowy', 'diff'); t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; const ni = jak === 'niska', m = ni ? new THREE.MeshLambertMaterial({ map: t, vertexColors: true }) : new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 1, metalness: 0 });
    m.onBeforeCompile = (s) => {
      s.uniforms.wloT = { value: wlosy() }; s.vertexShader = 'attribute vec4 zar; varying vec3 vZar;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vZar = zar.xyz;');
      s.fragmentShader = 'uniform sampler2D wloT; varying vec3 vZar;\n' + s.fragmentShader.replace('#include <map_fragment>', 'if (vZar.x > 0.01) { float wl = texture2D(wloT, vMapUv * vec2(11.0, 15.0)).r; if (wl < vZar.x) discard; }\n#include <map_fragment>\n if (vZar.x > 0.01) diffuseColor.rgb = vec3(1.0 + vZar.z * (1.5 * texture2D(wloT, vMapUv * vec2(11.0, 3.0)).r - 0.55));')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(0.06, vZar.y);')
        // ciepła granica cienia na skórze i błysk oka
        .replace('#include <opaque_fragment>', ni ? '#include <opaque_fragment>' : '#ifndef USE_ENVMAP\n { vec3 rP = reflect(-normalize(vViewPosition), normal); vec3 rS = (vec4(rP, 0.0) * viewMatrix).xyz; float glP = (1.0 - vZar.y) * (1.0 - vZar.y); float frP = 0.05 + 0.5 * pow(1.0 - max(0.0, dot(normal, normalize(vViewPosition))), 4.0); outgoingLight += mix(vec3(0.10, 0.09, 0.08), vec3(0.62, 0.72, 0.86) * odbS, smoothstep(-0.15, 0.45, rS.y)) * frP * glP; }\n#endif\n#include <opaque_fragment>');
      if (GRA.wariant === 'N') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float kR = pow(1.0 - max(0.0, dot(normal, normalize(vViewPosition))), 2.5); outgoingLight += diffuseColor.rgb * (0.02 + 0.12 * kR); }\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'glowa' + ni; return (matP[jak] = GRA.oprawa(m, {}));
  }

  // ciało bez części, których dany żołnierz nie nosi: wspólne wierzchołki, własna lista trójkątów
  const cialP = {};
  GRA.cialoPostaci = (g, d, l, bez, id) => {
    const kl = id + l; if (cialP[kl]) return cialP[kl]; const z = dane().zak[d][l], wyt = bez.flatMap((n) => z[n] || []).sort((a, b) => a[0] - b[0]), ix = g.index.array, o = new Uint16Array(ix.length - 3 * wyt.reduce((s, w) => s + w[1], 0)); let j = 0, p = 0; for (const [a, n] of wyt) { o.set(ix.subarray(p * 3, a * 3), j); j += (a - p) * 3; p = a + n; } o.set(ix.subarray(p * 3), j);
    const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.BufferAttribute(o, 1)); q.boundingSphere = g.boundingSphere; q.userData.stale = true; return (cialP[kl] = q);
  };

  // ---------------------------------------------------------------- twarz: miny i ruch oczu, liczone tylko z bliska
  GRA.Glowa = class {
    constructor(id, jak, szk, cialo) {
      this.id = id; this.m = GRA.POZIOMY_SIATKI.map((l, i) => { const m = new THREE.SkinnedMesh(geo(id, l), material(jak)); m.bind(szk, new THREE.Matrix4()); m.boundingSphere = m.geometry.boundingSphere; m.receiveShadow = true; m.visible = i === 1; m.name = 'glowa' + l; cialo.add(m); return m; });
      this.w = this.m[0].morphTargetInfluences; this.mrugT = 1 + Math.random() * 3; this.mr = 0; this.mowi = 0; this.gry = 0; this.boli = 0; this.ox = this.oy = this.cx = this.cy = 0; this.okT = 0; this.sy = Math.random() * 9; this.oddech = 0; this.gx = this.gy = this.hx = this.hy = 0; this.gT = 1;
    }
    poziom(nl, widac) { this.m.forEach((m, i) => (m.visible = i === nl && widac)); this.blisko = nl === 0 && widac && !!this.w; }
    mow(t) { this.mowi = Math.max(this.mowi, t); }
    strzal() { this.gry = Math.max(this.gry, 0.55); }
    trafiony() { this.gry = 1; this.boli = 1; }
    // rozglądanie się: mały obrót głowy, gdy żołnierz stoi spokojnie
    ruch(dt, spokoj) { this.gT -= dt; if (this.gT < 0) { this.gT = 1.2 + Math.random() * 3; const s = spokoj ? 1 : 0; this.hx = (Math.random() - 0.5) * 0.5 * s; this.hy = (Math.random() - 0.5) * 0.12 * s; } const k = 1 - Math.exp(-dt * 5); if (!spokoj) this.hx = this.hy = 0; this.gx += (this.hx - this.gx) * k; this.gy += (this.hy - this.gy) * k; }
    aktualizuj(dt, g, pom) {
      this.mowi = Math.max(0, this.mowi - dt); this.gry *= Math.exp(-dt * 5); this.boli *= Math.exp(-dt * 1.6); if (!this.blisko) return; const w = this.w, k = (s) => 1 - Math.exp(-dt * s); this.sy += dt;
      this.mrugT -= dt; if (this.mrugT < 0) { this.mrugT = (g.oslep > 0.2 ? 0.3 : 1.6) + Math.random() * 4; this.mr = 1; if (Math.random() < 0.15) this.mrugT = 0.22; } this.mr = Math.max(0, this.mr - dt / 0.17); const mr = this.mr > 0 ? Math.sin(Math.min(1, (1 - this.mr) * 1.0) * Math.PI) : 0;
      // oczy skaczą między punktami, a potem chwilę stoją, jak prawdziwe
      this.okT -= dt; if (this.okT < 0) { this.okT = 0.35 + Math.random() * 1.6; const s = pom ? 0.25 : 1; this.cx = (Math.random() - 0.5) * 0.62 * s; this.cy = (Math.random() - 0.45) * 0.26 * s; } this.ox += (this.cx - this.gx * 0.6 - this.ox) * k(38); this.oy += (this.cy - this.oy) * k(38);
      const mo = this.mowi > 0 ? 1 : 0, sy = this.sy, a = Math.max(0, Math.sin(sy * 19) * 0.55 + Math.sin(sy * 11.3 + 1) * 0.45), o = Math.max(0, Math.sin(sy * 7.7 + 2) * 0.8), cel = (i, v, s) => (w[i] += (v - w[i]) * k(s)), gr = Math.min(1, this.gry + this.boli * 0.7), zm = Math.min(1, (g.hpMax ? 1 - g.hp / g.hpMax : 1 - g.hp / 100) * 0.6 + (g.vh > 4 ? 0.35 : 0));
      cel(MIN.usta, mo * a * 0.62 * (1 - o * 0.5) + (1 - mo) * zm * (0.14 + 0.06 * Math.sin(sy * 5)), 26); cel(MIN.o, mo * o * 0.7, 22); cel(MIN.grymas, clamp(gr + (pom ? 0.18 : 0), 0, 1), 24); cel(MIN.brwi, mo * (0.35 + 0.3 * Math.sin(sy * 2.3)) * (1 - gr), 7); w[MIN.okoX] = this.ox; w[MIN.okoY] = this.oy; w[MIN.mrug] = clamp(mr + (pom ? 0.10 : 0) + Math.max(0, -this.oy) * 0.7 + this.boli * 0.35, 0, 1 - 0.65 * w[MIN.grymas] * (1 - mr) * 0.5);
    }
    // po śmierci: twarz nieruchoma, powieki prawie zamknięte, usta lekko rozchylone
    smierc() { const w = this.w; if (!w) return; w.fill(0); w[MIN.mrug] = 0.82; w[MIN.usta] = 0.24; this.mowi = this.gry = this.boli = 0; }
  };
})(window);
