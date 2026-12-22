// POSTACIE I BROŃ: modele złożone z prostych brył, animacja chodu, kucania i upadku. Własny projekt.
(function (G) {
  'use strict';
  const GRA = G.GRA, M4 = () => new THREE.Matrix4();
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), J = new THREE.Vector3();
  const mac = (x, y, z, rx, ry, rz, sx, sy, sz) => M4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)), J.set(sx || 1, sy || 1, sz || 1));
  class Model extends GRA.Siatka {
    bx(x, y, z, w, h, d, k, rx, ry, rz) { this.dodaj(new THREE.BoxGeometry(w, h, d), mac(x, y, z, rx, ry, rz), k); return this; }
    wz(x, y, z, r, L, k, os, r2) { this.dodaj(new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, L, 10), os === 'z' ? mac(x, y, z, -Math.PI / 2, 0, 0) : os === 'x' ? mac(x, y, z, 0, 0, Math.PI / 2) : mac(x, y, z), k); return this; }
    kp(a, b, r, k) { // kapsuła od a do b
      const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
      this.dodaj(new THREE.CapsuleGeometry(r, L, 3, 8), M4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(1, 1, 1)), k); return this;
    }
    ku(x, y, z, rx, ry, rz, k) { this.dodaj(new THREE.SphereGeometry(1, 12, 9), mac(x, y, z, 0, 0, 0, rx, ry, rz), k); return this; }
  }
  // Broń: lufa w stronę -z, chwyt w punkcie (0,0,0)
  const CZ = 0x3a3e44, SZ = 0x6a7178, DR = 0x9a6238, ZL = 0xc9a24a;
  const modele = {
    karabin(m, s) { // "Bielik"
      m.bx(0, 0.045, -0.1, 0.05, 0.075, 0.34, SZ).bx(0, 0.09, -0.08, 0.036, 0.022, 0.3, CZ); // komora, szyna
      m.bx(0, 0.045, -0.4, 0.046, 0.06, 0.28, DR).bx(0, 0.03, -0.4, 0.052, 0.012, 0.24, CZ); // łoże
      for (let i = 0; i < 4; i++) m.bx(0, 0.055, -0.31 - i * 0.055, 0.05, 0.016, 0.022, CZ);
      m.wz(0, 0.052, -0.66, 0.011, 0.26, CZ, 'z').wz(0, 0.052, -0.8, 0.018, 0.08, CZ, 'z'); // lufa, tłumik płomienia
      m.bx(0, 0.105, -0.52, 0.008, 0.04, 0.014, CZ).bx(0, 0.108, 0.02, 0.03, 0.02, 0.02, CZ); // muszka
      m.bx(-0.024, 0.133, -0.1, 0.004, 0.046, 0.03, CZ).bx(0.024, 0.133, -0.1, 0.004, 0.046, 0.03, CZ).bx(0, 0.158, -0.1, 0.052, 0.004, 0.03, CZ).bx(0, 0.108, -0.1, 0.052, 0.012, 0.05, CZ); // otwarta ramka celownika
      m.bx(0, -0.05, -0.17, 0.034, 0.14, 0.062, CZ, 0.16).bx(0, -0.125, -0.185, 0.036, 0.03, 0.064, ZL, 0.3); // magazynek
      m.bx(0, -0.045, 0.035, 0.034, 0.1, 0.045, DR, -0.35); // chwyt
      m.bx(0, 0.025, 0.2, 0.034, 0.05, 0.2, DR, -0.08).bx(0, 0.01, 0.31, 0.04, 0.12, 0.03, CZ); // kolba
      m.bx(0.03, 0.06, -0.06, 0.012, 0.018, 0.05, CZ);
    },
    pistolet(m) { // "Wrona"
      m.bx(0, 0.055, -0.07, 0.03, 0.036, 0.2, SZ).bx(0, 0.03, -0.06, 0.028, 0.02, 0.17, CZ).wz(0, 0.056, -0.175, 0.008, 0.02, CZ, 'z');
      m.bx(0, -0.025, 0.012, 0.028, 0.1, 0.045, DR, -0.22).bx(0, -0.075, 0.024, 0.031, 0.012, 0.05, CZ, -0.22).bx(0, 0.0, -0.045, 0.008, 0.006, 0.05, CZ).bx(0, 0.013, -0.068, 0.008, 0.028, 0.006, CZ);
      m.bx(0, 0.078, -0.155, 0.005, 0.01, 0.01, 0xff7040).bx(0, 0.078, 0.02, 0.02, 0.01, 0.01, CZ); for (let i = 0; i < 4; i++) m.bx(0, 0.056, 0.0 + i * 0.008, 0.032, 0.026, 0.003, CZ);
    },
    odlamkowy(m) { m.ku(0, 0.02, 0, 0.04, 0.05, 0.04, 0x5a6b35).wz(0, 0.075, 0, 0.016, 0.03, SZ).bx(0.02, 0.06, 0, 0.008, 0.07, 0.014, SZ, 0, 0, 0.25); for (let i = -1; i < 2; i++) m.wz(0, 0.02 + i * 0.022, 0, i ? 0.037 : 0.0415, 0.004, 0x37431f); },
    blysk(m) { m.wz(0, 0.015, 0, 0.03, 0.1, 0xc8ccd0).wz(0, 0.03, 0, 0.0308, 0.018, 0x3f7fd0).wz(0, -0.015, 0, 0.0308, 0.01, 0x3f7fd0).wz(0, 0.078, 0, 0.015, 0.028, CZ).bx(0.02, 0.055, 0, 0.007, 0.075, 0.013, SZ, 0, 0, 0.2); },
  };
  const pamG = {};
  GRA.geoBroni = (n) => { if (!pamG[n]) { const m = new Model(); modele[n](m); pamG[n] = m.geo(); pamG[n].userData.stale = true; } return pamG[n]; };

  const SKORA = 0xd9a880;
  const STROJ = { A: { gl: 0x2f5f9a, ciemny: 0x22384f, spod: 0x54606c, helm: 0x3a6eb0, pasek: 0x9fd0ff }, B: { gl: 0xb4552a, ciemny: 0x4a2f22, spod: 0x6e6250, helm: 0xc06030, pasek: 0xffd090 } };
  const pamP = {};
  const czesci = (d) => {
    if (pamP[d]) return pamP[d];
    const k = STROJ[d], tul = new Model(), gl = new Model(), udo = new Model(), lyd = new Model(), rK = new Model(), rP = new Model();
    // tułów (początek = biodra)
    tul.dodaj(new THREE.CapsuleGeometry(0.17, 0.3, 4, 10), mac(0, 0.32, 0, 0, 0, 0, 1.12, 1, 0.78), k.ciemny);
    tul.bx(0, 0.36, 0, 0.4, 0.36, 0.29, k.gl).bx(0, 0.5, 0, 0.34, 0.1, 0.31, k.gl).bx(0, 0.36, 0.17, 0.27, 0.32, 0.1, k.ciemny).bx(0, 0.47, -0.15, 0.3, 0.035, 0.012, k.pasek).bx(0, 0.47, 0.224, 0.2, 0.035, 0.012, k.pasek);
    for (const x of [-0.12, 0, 0.12]) tul.bx(x, 0.27, -0.165, 0.09, 0.13, 0.05, k.ciemny); // kieszenie na magazynki
    tul.bx(0, 0.08, 0, 0.37, 0.07, 0.27, 0x2a2622).ku(-0.21, 0.52, 0, 0.09, 0.09, 0.1, k.gl).ku(0.21, 0.52, 0, 0.09, 0.09, 0.1, k.gl).wz(0, 0.62, 0, 0.065, 0.1, SKORA);
    // głowa (początek = szyja)
    gl.ku(0, 0.1, -0.005, 0.105, 0.125, 0.12, SKORA).ku(0, 0.15, 0.01, 0.132, 0.115, 0.145, k.helm).bx(0, 0.135, -0.115, 0.2, 0.025, 0.07, k.helm).bx(0, 0.095, -0.105, 0.19, 0.05, 0.05, 0x1c2024).bx(0, 0.097, -0.131, 0.16, 0.03, 0.006, 0x7fc4d8).bx(0, 0.02, -0.075, 0.13, 0.07, 0.08, k.ciemny).bx(-0.125, 0.09, 0.01, 0.025, 0.08, 0.06, 0x24272b).bx(0.125, 0.09, 0.01, 0.025, 0.08, 0.06, 0x24272b);
    udo.kp([0, 0, 0], [0, -0.38, 0], 0.085, k.spod).bx(0.08 * 1, -0.18, 0, 0.03, 0.14, 0.12, k.ciemny);
    lyd.kp([0, 0, 0], [0, -0.32, 0], 0.068, k.spod).bx(0, -0.02, -0.055, 0.12, 0.13, 0.06, k.ciemny).bx(0, -0.4, -0.04, 0.12, 0.11, 0.27, 0x2a2420).kp([0, -0.26, 0], [0, -0.36, 0], 0.075, 0x2a2420);
    // ręce + broń (początek = barki), broń celuje w -z
    const reka = (m, bark, lok, dlon) => { m.kp(bark, lok, 0.056, k.gl).kp(lok, dlon, 0.045, k.ciemny).ku(dlon[0], dlon[1], dlon[2], 0.05, 0.05, 0.055, 0x2b2b2b); };
    reka(rK, [0.21, 0, 0], [0.27, -0.24, -0.12], [0.08, -0.12, -0.32]); reka(rK, [-0.21, 0, 0], [-0.2, -0.2, -0.3], [0.05, -0.1, -0.62]); rK.dodaj(GRA.geoBroni('karabin'), mac(0.07, -0.07, -0.33));
    reka(rP, [0.21, 0, 0], [0.24, -0.14, -0.22], [0.03, -0.06, -0.48]); reka(rP, [-0.21, 0, 0], [-0.2, -0.16, -0.22], [0, -0.08, -0.46]); rP.dodaj(GRA.geoBroni('pistolet'), mac(0.02, -0.02, -0.48, 0, 0, 0, 1.25, 1.25, 1.25));
    const o = { tul: tul.geo(), gl: gl.geo(), udo: udo.geo(), lyd: lyd.geo(), rK: rK.geo(), rP: rP.geo() }; for (const i in o) o[i].userData.stale = true;
    return (pamP[d] = o);
  };

  let MAT = null;
  GRA.Postac = class {
    constructor(scena, druzyna, nazwa, swoj) {
      const c = czesci(druzyna), mat = MAT || (MAT = new THREE.MeshLambertMaterial({ vertexColors: true })), me = (g) => { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; };
      this.mat = mat; this.grupa = new THREE.Group(); this.grupa.rotation.order = 'YXZ'; this.pochyl = new THREE.Group(); this.grupa.add(this.pochyl);
      this.biodra = new THREE.Group(); this.pochyl.add(this.biodra);
      this.tulow = me(c.tul); this.biodra.add(this.tulow); this.glowa = me(c.gl); this.glowa.position.y = 0.66; this.tulow.add(this.glowa);
      this.rece = new THREE.Group(); this.rece.position.y = 0.52; this.tulow.add(this.rece); this.rK = me(c.rK); this.rP = me(c.rP); this.rece.add(this.rK, this.rP);
      this.nogi = [-1, 1].map((s) => { const u = me(c.udo), l = me(c.lyd); u.position.x = 0.105 * s; u.scale.x = s; l.position.y = -0.4; u.add(l); this.biodra.add(u); return { u, l }; });
      this.cien = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: GRA.teksturaKropki(), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false })); this.cien.rotation.x = -Math.PI / 2; this.cien.position.y = 0.03; this.grupa.add(this.cien);
      if (swoj) {
        const k = document.createElement('canvas'); k.width = 256; k.height = 80; const g = k.getContext('2d'); g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(nazwa, 128, 36); g.fillStyle = GRA.DRUZYNY[druzyna].kolor; g.fillText(nazwa, 128, 36); g.beginPath(); g.moveTo(112, 48); g.lineTo(144, 48); g.lineTo(128, 68); g.stroke(); g.fill();
        this.znak = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthTest: false, fog: false })); this.znak.scale.set(1.25, 0.39, 1); this.znak.position.y = 2.2; this.grupa.add(this.znak);
      }
      this.faza = 0; this.pad = 0; this.kick = 0; scena.add(this.grupa);
    }
    // g - stan gracza; x,y,z - pozycja wygładzona między krokami
    aktualizuj(g, x, y, z, dt) {
      const G3 = this.grupa; G3.position.set(x, y, z); G3.rotation.y = g.yaw;
      const kuc = (GRA.POSTAC.H_STOI - g.h) / (GRA.POSTAC.H_STOI - GRA.POSTAC.H_KUCA);
      if (!g.zywy) { this.pad = Math.min(1, this.pad + dt * 2.6); const e = 1 - Math.pow(1 - this.pad, 2); this.pochyl.rotation.x = (this.kierPad || 1) * e * 1.5; this.pochyl.position.y = 0.14 * e; this.rece.rotation.x = -e * 1; if (this.znak) this.znak.visible = false; this.cien.visible = false; return; }
      this.pad = 0; this.pochyl.rotation.x = 0; this.pochyl.position.y = 0; this.cien.visible = g.naZiemi; if (this.znak) this.znak.visible = true;
      const v = g.vh || 0, c = Math.cos(g.yaw), s = Math.sin(g.yaw), wp = v > 0.1 ? (-s * g.vx - c * g.vz) / v : 0, bok = v > 0.1 ? (c * g.vx - s * g.vz) / v : 0;
      this.faza += v * dt * 2.35; const amp = Math.min(1, v / 4.5), H = 0.86 - 0.36 * kuc;
      this.biodra.position.y = H + Math.abs(Math.sin(this.faza)) * 0.035 * amp; this.biodra.rotation.y = 0;
      for (let i = 0; i < 2; i++) {
        const f = this.faza + i * Math.PI, sw = Math.sin(f) * 0.62 * amp, n = this.nogi[i], powiet = g.naZiemi ? 0 : 0.5;
        n.u.rotation.x = sw * wp + kuc * 1.05 + powiet; n.u.rotation.z = sw * bok * 0.55; n.l.rotation.x = -(Math.max(0, Math.cos(f)) * 0.95 * amp + 0.08 + kuc * 1.75 + powiet * 1.6);
      }
      this.tulow.rotation.x = -0.05 - 0.09 * amp * wp - kuc * 0.22 + g.pitch * 0.3; this.tulow.rotation.z = -bok * amp * 0.06;
      this.glowa.rotation.x = g.pitch * 0.6 - this.tulow.rotation.x * 0.6; this.kick *= Math.exp(-dt * 14);
      this.rece.rotation.x = g.pitch * 0.7 + (g.przel > 0 ? -0.55 + Math.sin(g.przel * 6) * 0.12 : 0) + 0.12 * amp + kuc * 0.22; this.rece.position.z = this.kick * 0.07;
      const kar = g.bron === 'karabin'; this.rK.visible = kar; this.rP.visible = !kar;
    }
    usun(sc) { sc.remove(this.grupa); this.cien.geometry.dispose(); this.cien.material.dispose(); if (this.znak) { this.znak.material.map.dispose(); this.znak.material.dispose(); } }
  };

  // Broń w rękach gracza (osobna scena rysowana na wierzchu)
  GRA.Rece = class {
    constructor() {
      this.sc = new THREE.Scene(); this.kam = new THREE.PerspectiveCamera(52, 1, 0.01, 5);
      this.hemi = new THREE.HemisphereLight(0xffffff, 0x808080, 1.8); this.sc.add(this.hemi); this.sl = new THREE.DirectionalLight(0xffffff, 2); this.sl.position.set(-1, 2, 1); this.sc.add(this.sl); this.blysk = new THREE.PointLight(0xffb050, 0, 3); this.blysk.position.set(0.1, -0.05, -1); this.sc.add(this.blysk);
      this.mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 45, specular: 0x3a3a3a }); this.g = new THREE.Group(); this.sc.add(this.g); this.m = {};
      this.x = 0; this.y = 0; this.kick = 0; this.zm = 1; this.faza = 0; this.cel = 0; this.pop = '';
      this.ogien = new THREE.Sprite(new THREE.SpriteMaterial({ map: GRA.teksturaKropki(), color: 0xffc060, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); this.g.add(this.ogien); this.ogien.visible = false; this.og = 0;
    }
    ustaw(druzyna) {
      for (const n in this.m) { this.g.remove(this.m[n]); this.m[n].geometry.dispose(); } this.m = {};
      const k = STROJ[druzyna], rek = 0x30302e;
      for (const n of GRA.KOLEJNOSC) {
        const m = new Model(), b = GRA.geoBroni(n), dl = (x, y, z) => { m.ku(x, y, z, 0.034, 0.04, 0.045, rek); };
        if (n === 'karabin') { dl(0.006, -0.05, 0.045); for (let i = 0; i < 3; i++) m.kp([0.03, -0.03 - i * 0.022, 0.02], [-0.022, -0.032 - i * 0.022, 0.0], 0.011, rek); m.kp([0.025, -0.075, 0.09], [0.16, -0.26, 0.42], 0.046, k.ciemny); dl(-0.012, 0.005, -0.41); for (let i = 0; i < 4; i++) m.kp([-0.034, 0.02, -0.375 - i * 0.024], [-0.03, 0.062, -0.375 - i * 0.024], 0.011, rek); m.kp([-0.035, -0.03, -0.37], [-0.24, -0.27, 0.02], 0.045, k.ciemny); }
        else if (n === 'pistolet') { dl(0.006, -0.03, 0.025); m.kp([0.018, -0.05, 0.06], [0.12, -0.24, 0.4], 0.044, k.ciemny); dl(-0.02, -0.05, 0.01); m.kp([-0.03, -0.07, 0.04], [-0.2, -0.25, 0.32], 0.044, k.ciemny); for (let i = 0; i < 3; i++) m.kp([0.022, -0.018 - i * 0.02, -0.012], [-0.022, -0.02 - i * 0.02, -0.018], 0.011, rek); }
        else { dl(0.01, -0.035, 0.015); m.kp([0.02, -0.06, 0.05], [0.12, -0.26, 0.36], 0.045, k.ciemny); for (let i = 0; i < 3; i++) m.kp([0.036, 0.022 - i * 0.022, 0.012], [-0.02, 0.022 - i * 0.022, -0.036], 0.011, rek); }
        m.dodaj(b, M4());
        const me = new THREE.Mesh(m.geo(), this.mat); me.visible = false; this.g.add(me); this.m[n] = me;
      }
      this.pop = '';
    }
    strzal() { this.kick = Math.min(1.6, this.kick + 1); this.og = 0.045; this.ogien.material.rotation = Math.random() * 6; }
    aktualizuj(g, dt, mx, my, aspekt) {
      if (this.kam.aspect !== aspekt) { this.kam.aspect = aspekt; this.kam.updateProjectionMatrix(); }
      for (const n in this.m) this.m[n].visible = n === g.bron && !(g.zmiana > 0.36 && GRA.BRONIE[n].granat && g.ammo[n].mag === 0);
      if (this.pop !== g.bron) { this.pop = g.bron; this.zm = 1; } this.zm = Math.max(0, this.zm - dt * 3.2);
      const cel = g.celuje ? 1 : 0; this.cel += (cel - this.cel) * (1 - Math.exp(-dt * 14)); const c = this.cel, e = 1 - c;
      this.x += (GRA.clamp(-mx * 0.0007, -0.05, 0.05) - this.x) * Math.min(1, dt * 9); this.y += (GRA.clamp(my * 0.0007, -0.05, 0.05) - this.y) * Math.min(1, dt * 9);
      this.kick *= Math.exp(-dt * 15); this.faza += (g.vh || 0) * dt * 2.35; const a = g.naZiemi ? Math.min(1, (g.vh || 0) / 5) * (1 - c * 0.8) : 0;
      const kar = g.bron === 'karabin', B = GRA.BRONIE[g.bron], bx = kar ? 0.17 : 0.16, by = kar ? -0.215 : -0.17, bz = kar ? -0.5 : -0.5, ox = 0, oy = kar ? -0.137 : -0.088, oz = kar ? -0.26 : -0.36;
      let x = bx * e + ox * c, y = by * e + oy * c, z = bz * e + oz * c, rx = 0, rz = 0, ry = 0;
      x += Math.sin(this.faza) * 0.011 * a + this.x; y += -Math.abs(Math.cos(this.faza)) * 0.011 * a + this.y - this.zm * this.zm * 0.3 - (g.naZiemi ? 0 : 0.015); z += this.kick * 0.03; rx += this.kick * 0.035 * (e * 0.8 + 0.2) - this.zm * 0.7;
      if (g.przel > 0) { const t = 1 - g.przel / B.przeladowanie, q = Math.sin(Math.min(1, t * 1.15) * Math.PI); y -= q * 0.09; rx += q * 0.35; rz += q * 0.5; ry += q * 0.25; if (t > 0.35 && t < 0.6) y -= Math.sin((t - 0.35) * 4 * Math.PI) * 0.03; }
      if (g.rzut) { const t = 1 - g.rzut.t / 0.28; y += t * 0.12; z += t * 0.12; rx += t * 0.9; }
      this.g.position.set(x, y, z); this.g.rotation.set(rx, ry, rz);
      this.og -= dt; const on = this.og > 0; this.ogien.visible = on; this.blysk.intensity = on ? 2.5 : 0; if (on) { this.ogien.position.set(0, kar ? 0.052 : 0.056, kar ? -0.9 : -0.24); const s = (kar ? 0.3 : 0.2) * (0.8 + Math.random() * 0.4); this.ogien.scale.set(s, s, 1); }
    }
  };
})(window);
