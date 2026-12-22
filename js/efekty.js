// EFEKTY: smugi pocisków, iskry, dym, wybuchy, ślady po kulach. Wszystko z gotowych pul (bez śmiecenia pamięci).
(function (G) {
  'use strict';
  const GRA = G.GRA, MAX = 700, SM = 24, SL = 90;
  GRA.Efekty = class {
    constructor(sc) {
      this.sc = sc; this.n = 0; const g = (this.geo = new THREE.BufferGeometry());
      this.p = new Float32Array(MAX * 3); this.k = new Float32Array(MAX * 4); this.r = new Float32Array(MAX); this.d = Array.from({ length: MAX }, () => ({ t: 0 }));
      g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('kolor', new THREE.BufferAttribute(this.k, 4)); g.setAttribute('rozmiar', new THREE.BufferAttribute(this.r, 1));
      this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: GRA.teksturaKropki() }, h: { value: 700 } },
        vertexShader: 'attribute vec4 kolor; attribute float rozmiar; varying vec4 vk; uniform float h; void main(){ vk=kolor; vec4 m=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*m; gl_PointSize=min(rozmiar*h/max(0.1,-m.z),420.0); }',
        fragmentShader: 'uniform sampler2D t; varying vec4 vk; void main(){ float a=texture2D(t,gl_PointCoord).a*vk.a; if(a<0.01) discard; gl_FragColor=vec4(vk.rgb,a); }' });
      this.pt = new THREE.Points(g, this.mat); this.pt.frustumCulled = false; this.pt.renderOrder = 5; sc.add(this.pt);
      const sg = new THREE.BoxGeometry(0.022, 0.022, 1); this.smugi = Array.from({ length: SM }, () => { const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.userData = { t: 0 }; sc.add(m); return m; }); this.nS = 0;
      this.slady = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: GRA.teksturaKropki(), color: 0x0c0a08, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), SL); this.slady.frustumCulled = false; this.nL = 0; this.zero = new THREE.Matrix4().makeScale(0, 0, 0); sc.add(this.slady); this.czysc();
      this.granaty = new Map(); this.matG = new THREE.MeshLambertMaterial({ vertexColors: true }); this.trzes = 0;
      this.kula = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.kula.visible = false; this.kT = 0; sc.add(this.kula);
    }
    koniec() { this.sc.remove(this.pt, this.slady, this.kula, ...this.smugi, ...this.granaty.values()); this.geo.dispose(); this.mat.dispose(); this.slady.dispose(); this.slady.geometry.dispose(); this.kula.geometry.dispose(); this.smugi[0].geometry.dispose(); }
    czysc() { for (let i = 0; i < SL; i++) this.slady.setMatrixAt(i, this.zero); this.slady.instanceMatrix.needsUpdate = true; }
    cz(x, y, z, vx, vy, vz, r, r2, zycie, kol, alfa, graw, opor) { const i = this.n = (this.n + 1) % MAX, d = this.d[i]; d.t = d.z = zycie; d.vx = vx; d.vy = vy; d.vz = vz; d.r = r; d.r2 = r2; d.a = alfa; d.g = graw; d.o = opor || 0; this.p.set([x, y, z], i * 3); this.k.set([kol[0], kol[1], kol[2], alfa], i * 4); this.r[i] = r; }
    strzal(od, k, n, mat, krew) {
      const m = this.smugi[(this.nS = (this.nS + 1) % SM)], v = new THREE.Vector3(k.x - od.x, k.y - od.y, k.z - od.z), L = v.length();
      if (L > 2) { m.visible = true; m.userData.t = 0.07; m.position.set((od.x + k.x) / 2, (od.y + k.y) / 2, (od.z + k.z) / 2); m.lookAt(k.x, k.y, k.z); m.scale.z = L; }
      const R = (s) => (Math.random() - 0.5) * s;
      if (krew) { for (let i = 0; i < 7; i++) this.cz(k.x, k.y, k.z, R(2), R(2) + 0.6, R(2), 0.07, 0.16, 0.35, [0.5, 0.07, 0.05], 0.8, 5); return; }
      if (!n) return;
      const zie = mat === null || mat === 'trawa', dr = mat === 'deski' || mat === 'skrzynia' || mat === 'kora' || mat === 'bale' || mat === 'siano', me = mat === 'metal' || mat === 'lakier', c = dr ? [0.62, 0.46, 0.28] : zie ? [0.5, 0.45, 0.36] : [0.75, 0.72, 0.66];
      for (let i = 0; i < 6; i++) this.cz(k.x + n.x * 0.03, k.y + n.y * 0.03, k.z + n.z * 0.03, n.x * 2 + R(2.4), n.y * 2 + R(2.4) + 0.6, n.z * 2 + R(2.4), 0.05, 0.03, 0.4, me ? [1, 0.85, 0.4] : c, 1, 9);
      this.cz(k.x + n.x * 0.08, k.y + n.y * 0.08, k.z + n.z * 0.08, n.x * 0.5, 0.3, n.z * 0.5, 0.12, 0.5, 0.6, c, 0.4, 0, 2);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(n.x, n.y, n.z)); this.slady.setMatrixAt((this.nL = (this.nL + 1) % SL), new THREE.Matrix4().compose(new THREE.Vector3(k.x + n.x * 0.012, k.y + n.y * 0.012, k.z + n.z * 0.012), q, new THREE.Vector3(1, 1, 1))); this.slady.instanceMatrix.needsUpdate = true;
    }
    wybuch(p) {
      const R = (s) => (Math.random() - 0.5) * s;
      for (let i = 0; i < 26; i++) this.cz(p.x, p.y + 0.3, p.z, R(9), Math.random() * 6, R(9), 0.9, 1.9, 0.35 + Math.random() * 0.25, i % 3 ? [1, 0.55, 0.15] : [1, 0.85, 0.5], 0.9, 0, 4);
      for (let i = 0; i < 34; i++) this.cz(p.x + R(1), p.y + 0.3, p.z + R(1), R(5), 1 + Math.random() * 3, R(5), 1, 3.6, 1.5 + Math.random() * 1.4, [0.2, 0.19, 0.18], 0.5, -0.3, 2.4);
      for (let i = 0; i < 40; i++) this.cz(p.x, p.y + 0.2, p.z, R(18), Math.random() * 10, R(18), 0.07, 0.04, 0.9, [1, 0.8, 0.4], 1, 14);
      this.kula.visible = true; this.kula.position.set(p.x, p.y + 0.4, p.z); this.kT = 0.2;
    }
    blysk(p) { const R = (s) => (Math.random() - 0.5) * s; this.cz(p.x, p.y + 0.3, p.z, 0, 0, 0, 9, 12, 0.16, [1, 1, 1], 1, 0); this.cz(p.x, p.y + 0.3, p.z, 0, 0, 0, 3, 4, 0.3, [1, 1, 1], 1, 0); for (let i = 0; i < 26; i++) this.cz(p.x, p.y + 0.2, p.z, R(14), Math.random() * 7, R(14), 0.08, 0.03, 0.7, [1, 1, 1], 1, 12); for (let i = 0; i < 8; i++) this.cz(p.x, p.y + 0.2, p.z, R(2), 0.6, R(2), 0.6, 1.8, 1.4, [0.85, 0.85, 0.88], 0.4, -0.2, 2); }
    aktualizuj(dt, granaty, wys) {
      this.mat.uniforms.h.value = wys;
      for (let i = 0; i < MAX; i++) {
        const d = this.d[i], j = i * 3; if (d.t <= 0) { if (this.r[i]) { this.r[i] = 0; this.k[i * 4 + 3] = 0; } continue; }
        d.t -= dt; const o = Math.exp(-d.o * dt); d.vy -= d.g * dt; d.vx *= o; d.vy *= o; d.vz *= o; this.p[j] += d.vx * dt; this.p[j + 1] += d.vy * dt; this.p[j + 2] += d.vz * dt; const u = Math.max(0, d.t / d.z); this.r[i] = d.r2 + (d.r - d.r2) * u; this.k[i * 4 + 3] = d.a * Math.min(1, u * 1.6);
      }
      const a = this.geo.attributes; a.position.needsUpdate = a.kolor.needsUpdate = a.rozmiar.needsUpdate = true;
      for (const m of this.smugi) if (m.visible) { m.userData.t -= dt; m.material.opacity = Math.max(0, m.userData.t / 0.07) * 0.55; if (m.userData.t <= 0) m.visible = false; }
      if (this.kula.visible) { this.kT -= dt; const u = 1 - this.kT / 0.2; this.kula.scale.setScalar(0.5 + u * 3); this.kula.material.opacity = Math.max(0, 0.8 * (1 - u)); if (this.kT <= 0) this.kula.visible = false; }
      const byly = new Set(this.granaty.keys());
      for (const n of granaty) { let m = this.granaty.get(n.id); if (!m) { m = new THREE.Mesh(GRA.geoBroni(n.rodzaj), this.matG); m.scale.setScalar(1.5); this.sc.add(m); this.granaty.set(n.id, m); } byly.delete(n.id); m.position.set(n.x, n.y, n.z); const v = Math.hypot(n.vx, n.vy, n.vz); m.rotation.x += v * dt * 1.4; m.rotation.z += v * dt; }
      for (const i of byly) { this.sc.remove(this.granaty.get(i)); this.granaty.delete(i); }
    }
  };
})(window);
