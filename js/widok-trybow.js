// WYGLĄD NOWYCH TRYBÓW: flagi z własnymi godłami, koła baz i poświata ochrony po powrocie do gry. Zasady są w js/tryby.js.
(function (G) {
  'use strict';
  const GRA = G.GRA, PI = Math.PI, SZ = 1.15, WY = 0.74, NX = 12, NY = 5;
  const TLO = { A: '#2f7fd6', B: '#e06a22' }, CIEMNE = { A: '#123a68', B: '#6b2a08' };
  // godła rysowane od zera: głowa sokoła z profilu i głowa wilka z przodu, w polu 100 x 100
  const GODLO = {
    A: (g) => { g.beginPath(); g.moveTo(22, 84); g.bezierCurveTo(12, 46, 30, 12, 60, 14); g.bezierCurveTo(76, 15, 84, 26, 86, 38); g.bezierCurveTo(95, 42, 95, 54, 86, 62); g.bezierCurveTo(84, 53, 78, 51, 70, 52); g.bezierCurveTo(64, 60, 66, 72, 76, 84); g.closePath(); g.fill(); g.fillStyle = g.ciemny; g.beginPath(); g.arc(64, 33, 5.2, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = g.ciemny; g.beginPath(); g.moveTo(52, 25); g.lineTo(74, 27); g.stroke(); g.beginPath(); g.moveTo(58, 44); g.quadraticCurveTo(52, 58, 56, 70); g.moveTo(44, 40); g.quadraticCurveTo(36, 58, 42, 76); g.stroke(); },
    B: (g) => { g.beginPath(); for (const [x, y] of [[14, 8], [36, 26], [64, 26], [86, 8], [90, 48], [74, 66], [62, 90], [38, 90], [26, 66], [10, 48]]) g.lineTo(x, y); g.closePath(); g.fill(); g.fillStyle = g.ciemny; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(50 + s * 12, 52); g.lineTo(50 + s * 31, 42); g.lineTo(50 + s * 25, 55); g.closePath(); g.fill(); g.beginPath(); g.moveTo(50 + s * 31, 18); g.lineTo(50 + s * 22, 29); g.lineTo(50 + s * 34, 34); g.closePath(); g.fill(); } g.beginPath(); g.moveTo(41, 74); g.lineTo(59, 74); g.lineTo(50, 84); g.closePath(); g.fill(); },
  };
  const plotno = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true })); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const godlo = (g, d, x, y, s) => { g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = '#f7f3e8'; g.ciemny = CIEMNE[d]; GODLO[d](g); g.restore(); };
  const material = (d) => plotno(256, 164, (g) => { g.fillStyle = TLO[d]; g.fillRect(0, 0, 256, 164); g.fillStyle = CIEMNE[d]; g.fillRect(0, 0, 256, 15); g.fillRect(0, 149, 256, 15); g.fillStyle = '#f7f3e8'; g.fillRect(0, 19, 256, 4); g.fillRect(0, 141, 256, 4); godlo(g, d, 76, 30, 104); });
  const kolo = (d) => plotno(512, 512, (g) => { const los = GRA.losowy(d === 'A' ? 5 : 9); g.translate(256, 256); g.strokeStyle = TLO[d]; g.lineWidth = 30; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(0, 0, 232, i * PI / 4 + 0.08, (i + 1) * PI / 4 - 0.08); g.stroke(); } g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 196, 0, 7); g.stroke(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 700; i++) { g.globalAlpha = 0.2 + los() * 0.6; g.beginPath(); g.ellipse((los() - 0.5) * 512, (los() - 0.5) * 512, 2 + los() * los() * 16, 1 + los() * 6, los() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; });

  GRA.WidokTrybow = class {
    constructor(sc, sym, rece) {
      this.sc = sc; this.s = sym; this.o = new THREE.Group(); this.o.name = 'tryby'; this.zas = []; this.t = 0; this.fl = {}; const Z = (...q) => { this.zas.push(...q); return q[0]; }, w = sym.swiat;
      if (sym.flagi) for (const d of ['A', 'B']) {
        const f = sym.flagi[d], R = GRA.FLAGA.baza, kg = Z(new THREE.PlaneGeometry(R * 2, R * 2, 12, 12)); kg.rotateX(-PI / 2); const p = kg.attributes.position; for (let i = 0; i < p.count; i++) { const x = f.bx + p.getX(i), z = f.bz + p.getZ(i), h = w.promien({ x, y: f.by + 0.8, z }, { x: 0, y: -1, z: 0 }, 1.6, 'kule'); p.setXYZ(i, x, (h ? f.by + 0.8 - h.t : f.by) + 0.02, z); } kg.computeVertexNormals(); kg.computeBoundingSphere();
        const kt = Z(kolo(d)), km = Z(new THREE.MeshLambertMaterial({ map: kt, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), k = new THREE.Mesh(kg, km); k.receiveShadow = true; k.renderOrder = 1; this.o.add(k);
        const st = new THREE.Mesh(Z(new THREE.CylinderGeometry(0.16, 0.24, 0.16, 16)), Z(new THREE.MeshLambertMaterial({ color: 0x4a4f53 }))); st.position.set(f.bx, f.by + 0.08, f.bz); st.castShadow = st.receiveShadow = true; this.o.add(st);
        const g = new THREE.Group(), drz = new THREE.Mesh(Z(new THREE.CylinderGeometry(0.02, 0.024, 2.6, 10)), Z(new THREE.MeshLambertMaterial({ color: 0xb9a98a }))); drz.position.y = 1.3; drz.castShadow = true; g.add(drz); const gal = new THREE.Mesh(Z(new THREE.SphereGeometry(0.045, 12, 8)), Z(new THREE.MeshLambertMaterial({ color: 0xe8c15a }))); gal.position.y = 2.63; g.add(gal);
        const mg = Z(new THREE.PlaneGeometry(SZ, WY, NX, NY)); mg.translate(SZ / 2 + 0.02, 2.18, 0); const t = Z(material(d)), m = new THREE.Mesh(mg, Z(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }))); m.castShadow = true; mg.boundingSphere = new THREE.Sphere(new THREE.Vector3(SZ / 2, 2.18, 0), 0.9); g.add(m); g.rotation.order = 'YXZ'; this.o.add(g); if (rece && d === 'B') this.wReku = new GRA.FlagaWReku(rece, m.material); /* gracz nosi tylko flagę Wilków */ this.fl[d] = { g, mg, x0: mg.attributes.position.array.slice(), v: 0, px: f.x, pz: f.z };
      }
      if (sym.odrodzenia) { const g = Z(new THREE.CapsuleGeometry(0.46, 1.0, 4, 14)), m = Z(new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.och = sym.gracze.map(() => { const q = new THREE.Mesh(g, m); q.visible = false; q.renderOrder = 3; this.o.add(q); return q; }); }
      sc.add(this.o);
    }
    aktualizuj(post, poz, ja, dt) {
      if (this.wReku) this.wReku.aktualizuj(ja, dt); const s = this.s, T = (this.t += dt); if (this.och) s.gracze.forEach((g, i) => { const z = g.ochrona - s.czas, q = this.och[i]; q.visible = g.zywy && z > 0 && g !== ja && (z > 0.7 || Math.sin(z * 26) > 0); if (q.visible) q.position.set(poz[i].x, poz[i].y + 0.95, poz[i].z); });
      for (const d in this.fl) {
        const f = s.flagi[d], F = this.fl[d], g = F.g; g.visible = true; let bieg = 0;
        if (f.stan === 'niesie') { // drzewce na plecach, płótno nad głową powiewa do tyłu
          const n = s.gracze[f.kto], p = poz[f.kto]; if (n === ja || post[f.kto].ukryty) { g.visible = false; continue; } bieg = Math.min(1, (n.vh || 0) / 5); g.position.set(p.x + Math.sin(n.yaw) * 0.27 + Math.cos(n.yaw) * 0.08, p.y + n.h - 1.42, p.z + Math.cos(n.yaw) * 0.27 - Math.sin(n.yaw) * 0.08); g.rotation.set(0.1 + bieg * 0.1, n.yaw - PI / 2, 0); g.rotation.set(0, n.yaw - PI / 2, -0.12 - bieg * 0.12);
        } else { g.position.set(f.x, f.y, f.z); g.rotation.set(f.stan === 'lezy' ? 0.42 : 0, d === 'A' ? -0.5 : PI - 0.5, f.stan === 'lezy' ? -0.3 : 0); }
        const a = F.mg.attributes.position, X = F.x0, sz = 5 + bieg * 6; for (let i = 0; i < a.count; i++) { const x = X[i * 3] / SZ, y = X[i * 3 + 1], q = x * (0.6 + 0.4 * x); a.setXYZ(i, X[i * 3] * (0.97 - 0.05 * (1 - bieg)), y - q * 0.13 * (1 - bieg), Math.sin(x * 6.5 - T * sz + y * 1.6) * 0.085 * q + Math.sin(x * 11 - T * sz * 1.7) * 0.02 * q); } a.needsUpdate = true; F.mg.computeVertexNormals();
      }
    }
    usun() { if (this.wReku) this.wReku.usun(); this.sc.remove(this.o); for (const q of this.zas) q.dispose(); }
  };
})(window);
