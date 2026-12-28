// KAFLE (tylko komputer): duże siatki mapy pocięte na kwadraty 12 x 12 m. Rysują się tylko te, które widać, od najbliższych.
// Trójkąty zostają w jednym buforze, zmienia się tylko ich kolejność, a cały zestaw kafli idzie na kartę jednym poleceniem.
(function (G) {
  'use strict';
  const GRA = G.GRA, BOK = 12, DUZY = 18;
  let zak = null, ext = null; // zakresy dla najbliższego rysowania
  GRA.kafleStart = (ren) => {
    const gl = ren.getContext(); if (gl._kafle) return; gl._kafle = true; ext = gl.getExtension('WEBGL_multi_draw'); const rys = gl.drawElements.bind(gl);
    gl.drawElements = (m, c, t, o) => { if (!zak) return rys(m, c, t, o); const z = zak; zak = null; if (!z.n) return; const b = t === gl.UNSIGNED_INT ? 4 : 2; for (let i = 0; i < z.n; i++) z.o[i] = z.s[i] * b; if (ext) ext.multiDrawElementsWEBGL(m, z.c, 0, t, z.o, 0, z.n); else for (let i = 0; i < z.n; i++) rys(m, z.c[i], t, z.o[i]); };
  };
  // Ręce i broń zasłaniają kawał ekranu: najpierw odciskamy sam ich kształt, a karta nie liczy już ścian i ziemi, których i tak nie widać.
  let GL = null; const UKR = [];
  GRA.zaslonRekami = (ren, rece) => {
    GL = GL || new THREE.MeshBasicMaterial({ colorWrite: false }); const gl = ren.getContext(), sc = rece.sc; UKR.length = 0; sc.traverseVisible((o) => { if (o.isSprite || o.isPoints || (o.material && (o.material.transparent || o.material.alphaTest > 0 || !o.material.depthWrite))) UKR.push(o); }); for (const o of UKR) o.visible = false;
    const t = sc.background, e = sc.environment; sc.environment = null; sc.overrideMaterial = GL; gl.depthRange(0, 0); ren.render(sc, rece.kam); gl.depthRange(0, 1); sc.overrideMaterial = null; sc.environment = e; sc.background = t; for (const o of UKR) o.visible = true;
  };
  const F = new THREE.Frustum(), M = new THREE.Matrix4(), P = new THREE.Vector3(), B = new THREE.Box3();
  GRA.Kafle = class {
    constructor(sc, granice) {
      this.x0 = granice.x0 - 24; this.z0 = granice.z0 - 24; this.nx = Math.ceil((granice.x1 + 24 - this.x0) / BOK); this.nz = Math.ceil((granice.z1 + 24 - this.z0) / BOK); this.n = this.nx * this.nz + 1; // kafel 0: rzeczy wielkie, rysowane zawsze
      this.box = new Float32Array(this.n * 6); for (let i = 0; i < this.n; i++) this.box.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9], i * 6); this.kol = []; this.od = new Float32Array(this.n); this.lista = []; sc.userData.kafle = this;
      sc.onBeforeRender = (r, s, k) => this.widok(k);
    }
    kafel(x, z) { return 1 + GRA.clamp(((z - this.z0) / BOK) | 0, 0, this.nz - 1) * this.nx + GRA.clamp(((x - this.x0) / BOK) | 0, 0, this.nx - 1); }
    // p: położenia, ix: indeksy, czesci: [[od, ile]] fragmenty, które muszą zostać w jednym kawałku (dają się zburzyć), dx, dz: przesunięcie siatki
    potnij(p, ix, czesci, dx, dy, dz) {
      const T = ix.length / 3, kf = new Uint16Array(T), ile = new Uint32Array(this.n + 1), box = this.box; dx = dx || 0; dy = dy || 0; dz = dz || 0;
      const mm = (a, b, w) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = a; i < b; i++) { const j = ix[i] * 3, x = p[j], y = p[j + 1], z = p[j + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } w[0] = x0 + dx; w[1] = y0 + dy; w[2] = z0 + dz; w[3] = x1 + dx; w[4] = y1 + dy; w[5] = z1 + dz; };
      const w = [0, 0, 0, 0, 0, 0], wpisz = (k) => { const q = k * 6; for (let i = 0; i < 3; i++) { if (w[i] < box[q + i]) box[q + i] = w[i]; if (w[i + 3] > box[q + i + 3]) box[q + i + 3] = w[i + 3]; } }, jaki = () => (w[3] - w[0] > DUZY || w[5] - w[2] > DUZY ? 0 : this.kafel((w[0] + w[3]) / 2, (w[2] + w[5]) / 2));
      kf.fill(65535); for (const [a, n] of czesci) { mm(a, a + n, w); const k = jaki(); wpisz(k); kf.fill(k, a / 3, (a + n) / 3); }
      for (let t = 0; t < T; t++) { if (kf[t] === 65535) { mm(t * 3, t * 3 + 3, w); const k = jaki(); wpisz(k); kf[t] = k; } ile[kf[t] + 1]++; }
      for (let i = 0; i < this.n; i++) ile[i + 1] += ile[i]; const poz = ile.slice(), nowy = new (p.length / 3 > 65535 ? Uint32Array : Uint16Array)(ix.length), gdzie = new Map(), pocz = new Set(czesci.map((c) => c[0]));
      for (let t = 0; t < T; t++) { const c = poz[kf[t]]++ * 3; if (pocz.has(t * 3)) gdzie.set(t * 3, c); nowy[c] = ix[t * 3]; nowy[c + 1] = ix[t * 3 + 1]; nowy[c + 2] = ix[t * 3 + 2]; }
      const kaf = []; for (let i = 0; i < this.n; i++) if (ile[i + 1] > ile[i]) kaf.push(i, ile[i] * 3, (ile[i + 1] - ile[i]) * 3);
      return { nowy, kaf, gdzie };
    }
    // liście: osiem kopii kolejności trójkątów, po jednej na każdą stronę świata. Z wybranej strony bliższe liście rysują się pierwsze, a zasłonięte za nimi już nic nie kosztują
    zeStron(p, ix, kaf) {
      const N = ix.length, w = new (ix.constructor)(N * 8); for (let s = 0; s < 8; s++) { const a = (s * Math.PI) / 4, c = Math.cos(a), d = Math.sin(a); for (let i = 0; i < kaf.length; i += 3) { const od = kaf[i + 1], T = kaf[i + 2] / 3, g = new Float32Array(T), l = new Uint32Array(T); for (let t = 0; t < T; t++) { let m = 0; for (let q = 0; q < 3; q++) { const j = ix[od + t * 3 + q] * 3; m += p[j] * c + p[j + 2] * d; } g[t] = m; l[t] = t; } l.sort((x, y) => g[x] - g[y]); for (let t = 0; t < T; t++) for (let q = 0; q < 3; q++) w[s * N + od + t * 3 + q] = ix[od + l[t] * 3 + q]; } } return w;
    }
    // podpina pociętą siatkę: przed narysowaniem wybiera widoczne kafle; stron: długość jednej kopii z zeStron
    dodaj(s, kaf, stron) {
      const od = new Int32Array(this.n).fill(-1), ile = new Int32Array(this.n); for (let i = 0; i < kaf.length; i += 3) { od[kaf[i]] = kaf[i + 1]; ile[kaf[i]] = kaf[i + 2]; } const m = kaf.length / 3, z = { n: 0, s: new Int32Array(m), c: new Int32Array(m), o: new Int32Array(m) }; s.frustumCulled = false; let kl = -1;
      s.onBeforeRender = () => { if (kl !== this.klatka) { kl = this.klatka; let n = 0; for (const k of this.lista) { if (od[k] < 0) continue; const o = od[k] + (stron ? this.strona(k) * stron : 0); if (n && z.s[n - 1] + z.c[n - 1] === o) z.c[n - 1] += ile[k]; else { z.s[n] = o; z.c[n++] = ile[k]; } } z.n = n; } zak = z; };
      s.onAfterRender = () => { zak = null; };
    }
    // z której strony widać kafel: kierunek od kamery do jego środka, a dla kafla, w którym stoi gracz, kierunek patrzenia
    strona(k) { const q = k * 6, b = this.box; let x = (b[q] + b[q + 3]) / 2 - P.x, z = (b[q + 2] + b[q + 5]) / 2 - P.z; if (!k || x * x + z * z < 64) { x = this.kx; z = this.kz; } return (Math.round(Math.atan2(z, x) / (Math.PI / 4)) + 8) % 8; }
    widok(k) {
      { const e = k.matrixWorld.elements; this.kx = -e[8]; this.kz = -e[10]; }
      this.klatka = (this.klatka || 0) + 1; F.setFromProjectionMatrix(M.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse), k.coordinateSystem, k.reversedDepth); P.setFromMatrixPosition(k.matrixWorld); const L = this.lista, b = this.box, od = this.od; L.length = 0;
      for (let i = 0; i < this.n; i++) { const q = i * 6; if (b[q] > b[q + 3]) continue; B.min.set(b[q], b[q + 1], b[q + 2]); B.max.set(b[q + 3], b[q + 4], b[q + 5]); if (i && !F.intersectsBox(B)) continue; od[i] = i ? B.distanceToPoint(P) : 14; L.push(i); }
      L.sort((x, y) => od[x] - od[y]);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
