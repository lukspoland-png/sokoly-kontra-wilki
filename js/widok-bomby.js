// WYGLĄD BOMBY: model (własny projekt: skrzynka z zegarem i dwiema butlami), znaki miejsc podłożenia na ziemi i tablice przy nich.
// Zasady są w js/bomba.js, tu tylko obraz.
(function (G) {
  'use strict';
  const GRA = G.GRA, PI = Math.PI, v3 = (x, y, z) => new THREE.Vector3(x, y, z), M = (x, y, z, rx, ry, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z);
  let PG = null;
  // 0,38 x 0,24 x 0,26 m; ekran zegara patrzy w górę i do przodu (+z)
  function bryla() {
    if (PG) return PG; const s = new GRA.Siatka(), { B } = GRA.malowane(s), od = () => s.p.length / 3, u = GRA.grafika('puste');
    const C = (x, y, z, r, l, k, os, seg) => { const b = od(), g = new THREE.CylinderGeometry(r, r, l, seg || 18); s.dodaj(g, M(x, y, z, os === 'z' ? PI / 2 : 0, 0, os === 'x' ? PI / 2 : 0), k); for (let i = b; i < od(); i++) { s.u[i * 2] = u[0] + (0.2 + 0.5 * s.u[i * 2]) * (u[2] - u[0]); s.u[i * 2 + 1] = u[1] + (0.2 + 0.5 * s.u[i * 2 + 1]) * (u[3] - u[1]); } };
    const GR = 0x33383a, CI = 0x1c1f21, ZO = 0xc9941c, CZ = 0x7d2a1e, ST = 0x9aa0a2;
    B(-0.18, 0.012, -0.12, 0.18, 0.125, 0.12, GR); B(-0.186, 0.018, -0.126, 0.186, 0.034, 0.126, CI); B(-0.186, 0.104, -0.126, 0.186, 0.12, 0.126, CI); for (const x of [-0.15, 0.15]) for (const z of [-0.09, 0.09]) B(x - 0.02, 0, z - 0.02, x + 0.02, 0.014, z + 0.02, CI);
    for (let i = 0; i < 9; i++) for (const z of [-1, 1]) { const x = -0.165 + i * 0.0413; B(x - 0.012, 0.05, Math.min(z * 0.12, z * 0.1225), x + 0.012, 0.088, Math.max(z * 0.12, z * 0.1225), i % 2 ? CI : ZO); } // żółto-czarny pas
    for (const z of [-0.075, -0.012]) { C(-0.03, 0.156, z, 0.03, 0.25, CZ, 'x'); C(0.098, 0.156, z, 0.0308, 0.012, ST, 'x'); C(-0.158, 0.156, z, 0.0308, 0.012, ST, 'x'); C(0.116, 0.156, z, 0.012, 0.03, ST, 'x'); }
    for (const x of [-0.11, 0.045]) B(x - 0.011, 0.12, -0.11, x + 0.011, 0.19, 0.022, CI); // obejmy
    B(-0.12, 0.12, 0.032, 0.10, 0.158, 0.116, CI); B(-0.108, 0.158, 0.042, 0.03, 0.161, 0.106, 0x070808); for (let i = 0; i < 6; i++) B(0.044 + (i % 2) * 0.024, 0.158, 0.046 + (i >> 1) * 0.02, 0.062 + (i % 2) * 0.024, 0.163, 0.06 + (i >> 1) * 0.02, i === 5 ? CZ : ST);
    C(0.15, 0.24, -0.09, 0.0032, 0.24, CI, 'y', 8); C(0.15, 0.363, -0.09, 0.007, 0.012, CZ, 'y', 10); C(0.15, 0.13, -0.09, 0.011, 0.02, ST, 'y', 12);
    const kab = (P, k) => { const b = od(); s.dodaj(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => v3(...p))), 18, 0.0042, 7), new THREE.Matrix4(), k); for (let i = b; i < od(); i++) { s.u[i * 2] = u[0] + 0.4 * (u[2] - u[0]); s.u[i * 2 + 1] = u[1] + 0.4 * (u[3] - u[1]); } };
    kab([[0.13, 0.156, -0.075], [0.165, 0.17, -0.05], [0.16, 0.15, 0.03], [0.1, 0.14, 0.07]], 0xd23b2c); kab([[0.13, 0.156, -0.012], [0.155, 0.185, 0.005], [0.145, 0.16, 0.05], [0.1, 0.146, 0.085]], 0x3d7fd0); kab([[-0.165, 0.156, -0.012], [-0.178, 0.17, 0.02], [-0.16, 0.15, 0.055], [-0.12, 0.142, 0.07]], 0xe5c02a);
    PG = s.geo(); PG.userData.stale = true; return PG;
  }
  // zegar na skrzynce: jedna mała tekstura, przerysowywana najwyżej raz na sekundę
  function zegar() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 60; const g = c.getContext('2d', { willReadFrequently: true }), t = new THREE.CanvasTexture(c); let st = null; t.colorSpace = THREE.SRGBColorSpace;
    const pisz = (n) => { if (st === n) return; st = n; g.fillStyle = '#0a0504'; g.fillRect(0, 0, 128, 60); g.fillStyle = '#ff4a2e'; g.font = 'bold 46px "Consolas","Courier New",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 33); t.needsUpdate = true; }; pisz('--:--');
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.134, 0.061), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(-0.039, 0.1622, 0.074); m.rotation.x = -PI / 2; return { m, pisz };
  }
  const czasTxt = (s) => { const q = Math.max(0, Math.ceil(s)); return `${String((q / 60) | 0).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`; };
  // bomba w całości; rece = wersja do osobnej sceny widoku z oczu
  GRA.modelBomby = (mat) => { const g = new THREE.Group(), k = new THREE.Mesh(bryla(), mat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.25 })), z = zegar(); k.castShadow = k.receiveShadow = true; g.add(k, z.m); g.zegar = z.pisz; return g; };

  // znak na ziemi: przetarty krąg z numerem, malowany od szablonu
  function malunek(nr) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }), los = GRA.losowy(nr * 77 + 5); g.translate(256, 256); g.strokeStyle = g.fillStyle = '#ffb21a';
    g.lineWidth = 26; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(0, 0, 226, i * PI / 6 + 0.06, (i + 1) * PI / 6 - 0.06); g.stroke(); } g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 194, 0, 7); g.stroke();
    g.font = '900 270px "Arial Black","Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nr, 0, 14);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { const r = 1 + los() * los() * 9; g.globalAlpha = 0.25 + los() * 0.6; g.beginPath(); g.ellipse((los() - 0.5) * 512, (los() - 0.5) * 512, r * 2, r * 0.8, los() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function tablica(nr) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#ffb21a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#17191a'; for (let i = -1; i < 9; i++) for (const y of [0, 112]) { g.beginPath(); g.moveTo(i * 24, y); g.lineTo(i * 24 + 12, y); g.lineTo(i * 24 + 24, y + 16); g.lineTo(i * 24 + 12, y + 16); g.fill(); } g.font = '900 84px "Arial Black","Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nr, 64, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

  GRA.WidokBomby = class {
    constructor(sc, sym, jakosc) {
      this.sc = sc; this.s = sym; this.o = new THREE.Group(); this.o.name = 'bomba'; const w = sym.swiat, zas = (this.zas = []), mat = GRA.materialSkrzynek(jakosc);
      for (const m of sym.miejsca) {
        const R = m.r, N = 14, g = new THREE.PlaneGeometry(R * 2, R * 2, N, N); g.rotateX(-PI / 2); g.rotateY(-PI / 2); /* numer czytelny dla nadchodzących z zachodu */ const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = m.x + p.getX(i), z = m.z + p.getZ(i), h = w.promien({ x, y: m.y + 0.9, z }, { x: 0, y: -1, z: 0 }, 1.8, 'kule'); p.setXYZ(i, x, (h ? m.y + 0.9 - h.t : m.y) + 0.018, z); } g.computeVertexNormals(); g.computeBoundingSphere();
        const t = malunek(m.nr), k = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: 0.86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); k.receiveShadow = true; k.renderOrder = 1; this.o.add(k); zas.push(g, t, k.material);
        // tablica na słupku przy brzegu koła, od strony, gdzie jest wolne miejsce
        let kat = 0, naj = -1; for (let i = 0; i < 16; i++) { const a = i * PI / 8, x = m.x + Math.cos(a) * (R + 0.35), z = m.z + Math.sin(a) * (R + 0.35); if (Math.abs(w.podloga(x, m.y + 0.5, z) - m.y) > 0.5 || !w.wolne(x, m.y + 0.45, z, 2)) continue; const v = Math.abs(Math.sin(a)) * 2 + (Math.cos(a) > 0 ? 0.6 : 0); if (v > naj) { naj = v; kat = a; } }
        const x = m.x + Math.cos(kat) * (R + 0.35), z = m.z + Math.sin(kat) * (R + 0.35), y = w.podloga(x, m.y + 0.5, z), sl = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.5, 10), new THREE.MeshLambertMaterial({ color: 0x55595c })), tb = tablica(m.nr), tm = new THREE.MeshLambertMaterial({ map: tb, emissive: 0xffffff, emissiveMap: tb, emissiveIntensity: 0.28, side: THREE.DoubleSide }); sl.position.set(x, y + 1.25, z); sl.castShadow = true; this.o.add(sl); for (const r of [PI / 2, -PI / 2]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), tm); q.position.set(x + Math.sign(r) * 0.032, y + 2.2, z); q.rotation.y = r; q.castShadow = true; this.o.add(q); zas.push(q.geometry); } tm.side = THREE.FrontSide; zas.push(sl.geometry, sl.material, tb, tm);
      }
      this.b = GRA.modelBomby(mat); this.o.add(this.b); this.ls = new THREE.Sprite(new THREE.SpriteMaterial({ map: GRA.teksturaKropki(), color: 0xff3018, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.ls.position.set(0.075, 0.2, 0.095); this.ls.visible = false; this.b.add(this.ls); this.mig = 0; this.q = new THREE.Quaternion(); sc.add(this.o);
    }
    pik() { this.mig = 1; }
    aktualizuj(post, poz, ja, dt) {
      const s = this.s, b = s.bomba, m = this.b; this.mig = Math.max(0, this.mig - dt * 7); m.visible = !!b && b.stan !== 'wybuchla'; if (!m.visible) return; let kat = this.kat || 0;
      if (b.stan === 'niesie') { // na plecach niosącego; podczas podkładania na ziemi między dłońmi
        const g = s.gracze[b.kto], p = poz[b.kto], P = post[b.kto]; if (g === ja) { m.visible = false; this.kat = g.yaw; if (!g.robi) return; } if (g.robi) { const u = Math.min(1, g.robi.t / 0.7); m.position.set(p.x - Math.sin(g.yaw) * 0.6, p.y + 0.42 * (1 - u) + 0.01, p.z - Math.cos(g.yaw) * 0.6); m.rotation.set(0, g.yaw, 0); this.kat = g.yaw; m.visible = g !== ja; return; }
        if (P.ukryty) { m.visible = false; return; } const k = P.K.spine_03; k.updateWorldMatrix(true, false); m.position.setFromMatrixPosition(k.matrixWorld); const px = Math.sin(g.yaw), pz = Math.cos(g.yaw); m.position.x += px * 0.235; m.position.z += pz * 0.235; m.position.y -= 0.02; m.rotation.set(0, g.yaw, 0); m.rotateX(PI / 2); m.rotateY(PI); m.position.y += 0.0; this.kat = g.yaw; return;
      }
      m.position.set(b.x, b.y + 0.005, b.z); m.rotation.set(b.stan === 'lezy' ? 0.05 : 0, kat, b.stan === 'lezy' ? 0.12 : 0);
      const po = b.stan === 'podlozona'; m.zegar(po ? czasTxt(b.lont) : b.stan === 'rozbrojona' ? 'STOP' : '--:--'); this.ls.visible = po && this.mig > 0.02; const r = 0.12 + this.mig * 0.75; this.ls.scale.set(r, r, 1); this.ls.material.opacity = this.mig;
    }
    usun() { this.sc.remove(this.o); for (const q of this.zas) q.dispose(); this.b.zegar && this.b.children[1].material.map.dispose(); }
  };
})(window);
