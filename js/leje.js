// LEJE: dziura po wybuchu. Wgłębienie jest złudzeniem liczonym w shaderze (promień wzroku schodzi w głąb misy i zatrzymuje się na jej
// ścianie), a podniesiony brzeg, kamienie, płyty i deski to prawdziwe bryły. Tylko obraz: gracze i boty chodzą po dawnej podłodze.
(function (G) {
  'use strict';
  const GRA = G.GRA, NA = 36, ILE = 12, los = Math.random, R = (s) => (los() - 0.5) * s, Z = (a, b) => a + los() * (b - a);
  // pierścienie: [promień, wysokość]; środek 0-0.6 to misa z shadera, potem wał, potem rozrzucona ziemia i osmalenie
  const PR = [[0, 0.0], [0.30, 0.0], [0.58, 0.015], [0.70, 0.150], [0.80, 0.180], [0.94, 0.100], [1.12, 0.025], [1.45, 0.012], [1.95, 0.010], [2.55, 0.008]];
  // wnętrze i ziemia na wale; g: głębokość; k: 0 ziemia i kamienie, 1 deski, 2 mur
  const RODZAJ = {
    bruk: { c: [0.155, 0.110, 0.070], w: [0.150, 0.118, 0.085], g: 0.40, k: 0 }, asfalt: { c: [0.140, 0.108, 0.078], w: [0.085, 0.076, 0.068], g: 0.40, k: 0 }, trawa: { c: [0.150, 0.090, 0.048], w: [0.175, 0.108, 0.060], g: 0.42, k: 0 }, beton: { c: [0.170, 0.152, 0.130], w: [0.185, 0.170, 0.150], g: 0.36, k: 0 }, deski: { c: [0.050, 0.030, 0.018], w: [0.150, 0.088, 0.046], g: 0.34, k: 1 },
    cegla: { c: [0.200, 0.070, 0.040], w: [0.24, 0.10, 0.065], g: 0.30, k: 2 }, mur: { c: [0.135, 0.115, 0.092], w: [0.22, 0.20, 0.165], g: 0.30, k: 2 }, tynk: { c: [0.200, 0.072, 0.042], w: [0.36, 0.33, 0.27], g: 0.28, k: 2 },
  };
  const DR = ['gont', 'dachowka', 'deski', 'skrzynia', 'bale', 'drzwi', 'kora', 'siano', 'okiennica'];
  GRA.rodzajLeja = (mat, pion) => { if (DR.includes(mat)) return 'deski'; if (!pion) return mat === 'cegla' ? 'cegla' : mat === 'tynk' ? 'tynk' : 'mur'; if (mat === null || mat === undefined || ['trawa', 'ziemia', 'zwir', 'piach', 'piasek', 'sciolka', 'bloto'].includes(mat)) return 'trawa'; if (mat === 'asfalt') return 'asfalt'; if (['bruk', 'chodnik', 'kamien', 'lupek', 'cegla'].includes(mat)) return 'bruk'; return 'beton'; };

  let MAT = null, NR = 0;
  function material() {
    if (MAT) return MAT; const m = new THREE.MeshLambertMaterial({ transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute vec4 lP; attribute vec4 lC; attribute vec4 lW; varying vec4 vP; varying vec4 vC; varying vec4 vW; varying vec3 vO; varying vec3 vS; uniform vec3 slK;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vP = lP; vC = lC; vW = lW; vO = (cameraPosition - (modelMatrix * vec4(transformed, 1.0)).xyz) * mat3(modelMatrix); vS = slK * mat3(modelMatrix);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vP; varying vec4 vC; varying vec4 vW; varying vec3 vO; varying vec3 vS; varying mat3 vL; uniform sampler2D szumT; vec3 lN; float lG;
${GRA.GLSL_SZUM}float brzeg(vec2 p){ float r = length(p); return vC.w > 0.5 && vC.w < 1.5 ? max(abs(p.x) * 1.08, abs(p.y) * (0.80 + 0.55 * fract(sin(floor(p.x * 4.6 + 20.0) * 12.99 + vW.w * 50.0) * 437.5))) : r * (0.93 + 0.34 * (sz(p / max(r, 0.05) * 0.055 + vW.w).r - 0.42)); }
float dol(vec2 p){ float r = brzeg(p); if (vC.w > 0.5 && vC.w < 1.5) return vP.w * smoothstep(0.60, 0.55, r) * (0.80 + 0.35 * step(0.5, fract(p.y * 1.7 + 0.3))); float b = 1.0 - smoothstep(0.02, 0.64, r); b = 1.0 - (1.0 - b) * (1.0 - b); vec2 q = p + vW.w * 9.0; return vP.w * b * (0.86 + 0.42 * (sz(q * 0.17).b - 0.5)) + smoothstep(0.64, 0.5, r) * ((sz(q * 0.42).a - 0.5) * 0.055); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
 vec2 p = vP.xy; float r0 = brzeg(p), gl = 0.0; lN = vec3(0.0, 1.0, 0.0); lG = 0.0; vec3 v = normalize(vO);
 if (r0 < 0.66) { vec2 k = -v.xz / max(v.y, 0.10); float h0 = vP.w * 1.12 / 14.0, y = 0.0, py = 0.0, pd = 0.0, d = dol(p); for (int i = 0; i < 14; i++) { if (y >= d) break; py = y; pd = d; y += h0; d = dol(p + k * y); } float t = clamp((pd - py) / max((pd - py) + (y - d), 1e-4), 0.0, 1.0); gl = y > 0.0 ? mix(py, y, t) : 0.0; p += k * gl; float e = 0.022, a = dol(p + vec2(e, 0.0)) - dol(p - vec2(e, 0.0)), b = dol(p + vec2(0.0, e)) - dol(p - vec2(0.0, e)); lN = normalize(vec3(a, 2.0 * e, b)); lG = 1.0; }
 if (lG < 0.5) { vec2 q = p * 0.9 + vW.w * 9.0; float e = 0.02, a = sz(q * 0.5).a * 0.6 + sz(q * 1.3).b * 0.3, b = sz((q + vec2(e, 0.0)) * 0.5).a * 0.6 + sz((q + vec2(e, 0.0)) * 1.3).b * 0.3, c = sz((q + vec2(0.0, e)) * 0.5).a * 0.6 + sz((q + vec2(0.0, e)) * 1.3).b * 0.3; lN = normalize(vec3((a - b) * 0.16, e, (a - c) * 0.16)); lG = 0.25; }
 float r = brzeg(p), gn = clamp(gl / vP.w, 0.0, 1.0); vec2 q = p * 0.9 + vW.w * 9.0; vec4 n1 = sz(q * 0.16), n2 = sz(q * 0.47), n3 = sz(q * 1.25); float zi = 0.52 + 0.42 * n2.a + 0.34 * n3.b + 0.20 * n1.r;
 vec3 zie = mix(vW.rgb, vC.rgb, smoothstep(0.78, 0.60, r)) * zi; zie = mix(zie, zie * vec3(1.55, 1.5, 1.42), smoothstep(0.70, 0.82, n3.a) * step(vC.w, 0.5)); // jaśniejsze kamyki
 if (vC.w > 0.5 && vC.w < 1.5) zie *= mix(1.0, 0.25 + 0.75 * step(0.18, fract(p.x * 4.6)), smoothstep(0.62, 0.55, r)); if (vC.w > 1.5) { vec2 c = vec2(p.x * 3.4 + 0.5 * step(0.5, fract(p.y * 4.2)), p.y * 8.4); vec2 f = abs(fract(c) - 0.5); zie *= mix(0.62, 1.0, smoothstep(0.49, 0.42, f.x) * smoothstep(0.49, 0.38, f.y)); }
 zie *= mix(1.0, 0.42, gn * gn); float cs = 1.0; if (lG > 0.5 && vS.y > 0.02) { vec2 w = p + vS.xz / vS.y * (gl + 0.10); cs = 1.0 - 0.72 * smoothstep(0.60, 0.80, length(w)) * smoothstep(0.02, 0.10, gl); } zie *= cs;
 float sad = smoothstep(2.6, 0.55, length(vP.xy) + (n1.r - 0.5) * 1.1 + (sz(normalize(vP.xy + 0.001) * 0.16 + vW.w).a - 0.5) * 1.25), srd = smoothstep(0.62, 0.10, r); zie *= 1.0 - 0.50 * srd - 0.42 * smoothstep(0.35, 0.9, sad) * (0.4 + n2.r * 0.8);
 float roz = smoothstep(1.02, 0.86, r + (n2.b - 0.5) * 0.36), sy = smoothstep(0.50, 0.62, n2.a * 0.55 + n3.b * 0.5 - (r - 1.0) * 0.30) * smoothstep(2.0, 1.1, r), az = max(roz, sy * 0.85), as = min(0.86, sad * (0.72 + 0.40 * n1.b)) * vP.z; diffuseColor.rgb = mix(vec3(0.020, 0.018, 0.016), zie, clamp(az * 1.15 - as * 0.18 * (1.0 - roz), 0.0, 1.0)); diffuseColor.a = max(az, as) * vP.z; if (diffuseColor.a < 0.01) discard;`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(lG > 0.5 ? mix(normal, normalize(mat3(viewMatrix) * (vL * lN)), 0.9) : normal + mat3(viewMatrix) * (vL * vec3(lN.x, 0.0, lN.z)) * smoothstep(1.6, 0.9, length(vP.xy)));');
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying mat3 vL; void main() { vL = mat3(modelMatrix);');
    };
    m.customProgramCacheKey = () => 'lej1'; return (MAT = GRA.oprawa(m, {}));
  }

  GRA.Leje = class {
    constructor(sc, swiat, ef) {
      this.sc = sc; this.swiat = swiat; this.ef = ef; this.n = 0; const n = PR.length * (NA + 1), ix = []; for (let j = 0; j < PR.length - 1; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i; ix.push(a, a + NA + 2, a + NA + 1, a, a + 1, a + NA + 2); }
      this.m = Array.from({ length: ILE }, () => { const g = new THREE.BufferGeometry(); for (const [k, r] of [['position', 3], ['normal', 3], ['lP', 4], ['lC', 4], ['lW', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * r), r)); g.setIndex(ix); const m = new THREE.Mesh(g, material()); m.visible = false; m.receiveShadow = true; m.renderOrder = 1; sc.add(m); return m; });
    }
    // p: środek, n: kierunek od powierzchni, mat: materiał podłoża, r: promień wału
    nowy(p, n, mat, r) {
      const m = this.m[(this.n = (this.n + 1) % ILE)], A = m.geometry.attributes, pion = n.y > 0.6, naz = GRA.rodzajLeja(mat, pion), O = RODZAJ[naz], w = this.swiat, T = pion && w && w.teren; this.zwolnij(m); let c = O.w; if (!pion && naz === 'mur') { const b = GRA.barwaGruzu(mat); c = b.map((v) => v * v * 0.62); }
      const Q = m.quaternion.identity(); if (pion && !T && n.y < 0.995) Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(n.x, n.y, n.z)); if (!pion) Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(n.z, 0, -n.x), new THREE.Vector3(n.x, n.y, n.z), new THREE.Vector3(0, -1, 0))); m.position.set(p.x + n.x * 0.006, p.y + n.y * 0.006, p.z + n.z * 0.006); m.updateMatrix(); const l = []; for (let i = 0; i < NA; i++) l.push(1 + R(0.26)); const ls = l.map((_, i) => (l[(i + NA - 1) % NA] + l[i] * 2 + l[(i + 1) % NA]) / 4), zi = los(), V = new THREE.Vector3(), wys = O.k === 1 ? 0.35 : O.k === 2 ? 0.5 : 1;
      // czy pod tym miejscem jest jeszcze ta sama powierzchnia (brzeg podłogi, róg ściany, otwór)
      const jest = (x, y) => { if (!w) return true; V.set(x, 0, y).applyQuaternion(Q); const o = { x: p.x + V.x + n.x * 0.3, y: p.y + V.y + n.y * 0.3, z: p.z + V.z + n.z * 0.3 }, h = w.promien(o, { x: -n.x, y: -n.y, z: -n.z }, 0.6, 'kule'); return !!h && Math.abs(h.t - 0.3) < 0.07; };
      // sprawdzane są trzy pierścienie co drugi punkt, po jednym w klatce: całość naraz zajmowała 10-20 ms
      const mask = [], ZR = { 4: [3, 6], 5: [3, 6], 7: [6, 8] }, praca = []; for (let j = 0; j < 3; j++) mask[j] = new Float32Array(NA).fill(1); for (const j of [3, 6, 8]) praca.push(() => { const M = (mask[j] = new Float32Array(NA).fill(1)); if (T) return; for (let k = 0; k < NA; k += 2) { const a = (k / NA) * 6.28318, q = PR[j][0] * r * (j < 7 ? ls[k] : 1); M[k] = jest(Math.cos(a) * q, Math.sin(a) * q) ? 1 : 0; } for (let k = 1; k < NA; k += 2) M[k] = Math.min(M[k - 1], M[(k + 1) % NA]); });
      praca.push(() => { for (const j in ZR) mask[j] = mask[3].map((_, k) => Math.min(mask[ZR[j][0]][k], mask[ZR[j][1]][k])); mask[9] = new Float32Array(NA);
      for (let j = 0; j < PR.length; j++) for (let i = 0; i <= NA; i++) {
        const k = i % NA, a = (k / NA) * 6.28318, q = PR[j][0] * r * (j > 2 && j < 7 ? ls[k] : j > 6 ? 1 : 1), x = Math.cos(a) * q, z = Math.sin(a) * q, o = j * (NA + 1) + i; let y = PR[j][1] * r * wys * (j > 2 && j < 6 ? 0.62 + 0.75 * Math.abs(Math.sin(k * 1.9 + j * 0.8 + zi * 9)) : 1); if (T) y += T(p.x + x, p.z + z) - p.y + (j < 3 ? 0.012 : 0);
        A.position.setXYZ(o, x, y, z); A.lP.setXYZW(o, (Math.cos(a) * q) / r, (Math.sin(a) * q) / r, mask[j][k], O.g); A.lC.setXYZW(o, O.c[0], O.c[1], O.c[2], O.k); A.lW.setXYZW(o, c[0], c[1], c[2], zi);
      }
      for (const k in A) A[k].needsUpdate = true; m.geometry.computeVertexNormals(); for (let j = 0; j < PR.length; j++) { const N = A.normal, a = j * (NA + 1), b = a + NA; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), d = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / d, y / d, z / d); N.setXYZ(b, x / d, y / d, z / d); }
      m.geometry.computeBoundingSphere(); m.visible = true; });
      m.userData = { x: p.x - n.x * 0.05, y: p.y - n.y * 0.05, z: p.z - n.z * 0.05, res: [] }; const nr = (m.userData.nr = ++NR), D = []; praca.push(() => this.otoczenie(m, p, n, r, naz, c, O, T, jest, mat, D)); for (let i = 0; i < 4; i++) praca.push(() => { for (const f of D.splice(0, 9)) f(); }); return praca.map((f) => () => { if (m.userData.nr === nr) f(); });
    }
    // to, co wybuch wyrwał: kostka brukowa, płyty asfaltu, grudy, deski, kawały betonu ze zbrojeniem
    otoczenie(m, p, n, r, naz, c, O, T, jest, mat, D) {
      const ef = this.ef, Q = m.quaternion, q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), P = (x, y, z) => { V.set(x, y, z).applyQuaternion(Q); return [p.x + V.x, p.y + V.y + (T ? T(p.x + x, p.z + z) - p.y : 0), p.z + V.z]; };
      const kl = (bryla, a, d, h, sx, sy, sz, ex, ey, ez, kol) => D.push(() => { const x = Math.cos(a) * d, z = Math.sin(a) * d; if (!T && d > r * 0.6 && !jest(x, z)) return; q.setFromEuler(E.set(ex, ey, ez, 'YXZ')).premultiply(Q); m.userData.res.push(ef.osadz(bryla, ...P(x, h, z), q, sx, sy, sz, kol)); });
      const odc = (k, j) => k.map((v) => Math.pow(v * j, 1.7)), kat = (i, N) => (i / N) * 6.283 + R(0.5);
      if (naz === 'bruk') for (let i = 0; i < 30; i++) { const b = i < 17, a = kat(i, b ? 17 : 13), d = r * (b ? Z(0.68, 1.0) : Z(1.05, 2.1)), s = Z(0.11, 0.17); kl(0, a, d, b ? r * 0.12 : s * 0.3, s * 1.15, s * 0.85, s, R(1.3), los() * 6, R(1.3), odc(mat === 'chodnik' ? [0.62, 0.60, 0.56] : [0.43, 0.41, 0.38], Z(0.5, 1.0))); }
      else if (naz === 'asfalt') { for (let i = 0; i < 13; i++) { const a = kat(i, 13), L = Z(0.22, 0.42); kl(0, a, r * Z(0.74, 0.92), r * 0.11, L, 0.055, L * Z(0.6, 1), R(0.3), -a, -Z(0.25, 0.75) * -1, odc([0.135, 0.135, 0.14], Z(0.7, 1.25))); } for (let i = 0; i < 18; i++) { const s = Z(0.05, 0.13); kl(1, los() * 6.3, r * Z(0.8, 2.2), s * 0.35, s, s * 0.7, s, R(3), los() * 6, R(3), odc(i % 3 ? [0.17, 0.165, 0.16] : [0.42, 0.38, 0.32], Z(0.7, 1.1))); } }
      else if (naz === 'trawa') for (let i = 0; i < 30; i++) { const s = i < 14 ? Z(0.10, 0.22) : Z(0.05, 0.12), b = i < 14; kl(1, b ? kat(i, 14) : los() * 6.3, r * (b ? Z(0.70, 1.0) : Z(1, 2.3)), b ? r * 0.10 : s * 0.3, s, s * 0.75, s, R(3), los() * 6, R(3), odc(i % 5 === 4 ? [0.42, 0.40, 0.36] : [0.25, 0.165, 0.095], Z(0.6, 1.15))); }
      else if (naz === 'deski') for (let i = 0; i < 22; i++) { const b = i < 13, a = kat(i, 13), L = b ? Z(0.22, 0.5) : Z(0.12, 0.4); kl(0, a, r * (b ? Z(0.58, 0.74) : Z(0.9, 2)), b ? r * 0.08 : 0.02, L, 0.025, Z(0.05, 0.11), 0, b ? -a + R(0.5) : los() * 6, b ? Z(0.15, 0.6) : 0, odc([0.47, 0.33, 0.2], Z(0.55, 1.05))); }
      else if (n.y > 0.6) { for (let i = 0; i < 26; i++) { const b = i < 14, a = kat(i, 14), s = b ? Z(0.14, 0.3) : Z(0.05, 0.14); kl(i % 3 ? 1 : 0, a, r * (b ? Z(0.70, 0.95) : Z(0.95, 2.2)), b ? r * 0.10 : s * 0.3, s, s * 0.6, s * 0.85, R(0.9), los() * 6, R(0.9), odc([0.56, 0.54, 0.51], Z(0.6, 1.05))); } for (let i = 0; i < 5; i++) { const a = los() * 6.3; kl(0, a, r * Z(0.45, 0.66), r * 0.04, Z(0.3, 0.5), 0.018, 0.018, R(0.5), -a + Math.PI + R(0.6), -Z(0.2, 0.9), [0.20, 0.12, 0.08]); } }
      else for (let i = 0; i < 16; i++) { const a = kat(i, 16), ce = O.k === 2 && naz !== 'mur'; kl(ce ? 0 : 1, a, r * Z(0.60, 0.80), 0.01, ce ? Z(0.12, 0.22) : Z(0.10, 0.22), Z(0.05, 0.10), ce ? 0.07 : Z(0.08, 0.18), R(0.3), ce ? R(0.2) : los() * 6, R(0.3), odc(naz === 'tynk' ? [0.50, 0.29, 0.21] : c, Z(0.6, 1.05))); }
    }
    zwolnij(m) { m.visible = false; for (const o of (m.userData && m.userData.res) || []) this.ef.zwolnij(o); m.userData = {}; }
    zdejmij(w) { for (const m of this.m) if (m.visible && w(m.userData)) this.zwolnij(m); }
    czysc() { for (const m of this.m) { m.visible = false; m.userData = {}; } }
    usun(sc) { for (const m of this.m) { sc.remove(m); m.geometry.dispose(); } }
  };
})(window);
