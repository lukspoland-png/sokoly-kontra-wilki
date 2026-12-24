// WYGLĄD TRENINGU: tarcze, manekiny, tabliczki z odległością, żółte koło i karta samouczka. Zasady są w js/trening.js.
(function (G) {
  'use strict';
  const GRA = G.GRA, PI = Math.PI, $ = (i) => document.getElementById(i);
  const plotno = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true })); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  // wspólne kształty i farby: 18 tarcz korzysta z tych samych
  let W = null;
  const farba = () => plotno(256, 512, (g) => { // przód tarczy: 0,8 x 1,85 m
    const los = GRA.losowy(11), X = (x) => (x / 0.8 + 0.5) * 256, Y = (y) => 512 - (y / 1.85) * 512, S = 512 / 1.85; g.fillStyle = '#e9e3d2'; g.fillRect(0, 0, 256, 512);
    for (const [r, k] of [[0.235, '#c9402c'], [0.175, '#f1ecdd'], [0.115, '#c9402c'], [0.055, '#f1ecdd']]) { g.fillStyle = k; g.beginPath(); g.arc(X(0), Y(1.1), r * S, 0, 7); g.fill(); } g.fillStyle = '#c9402c'; g.beginPath(); g.arc(X(0), Y(1.63), 0.1 * S, 0, 7); g.fill(); g.fillStyle = '#f1ecdd'; g.beginPath(); g.arc(X(0), Y(1.63), 0.045 * S, 0, 7); g.fill();
    for (let i = 0; i < 60; i++) { const x = los() * 256, y = los() * 512, r = 1 + los() * 2.6; g.fillStyle = '#6d6a62'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#35322e'; g.beginPath(); g.arc(x, y, r * 0.5, 0, 7); g.fill(); } // ślady po dawnych strzałach
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(96,84,66,${0.05 + los() * 0.16})`; g.lineWidth = 1 + los() * 3; g.beginPath(); const x = los() * 256, y = los() * 512; g.moveTo(x, y); g.lineTo(x + (los() - 0.5) * 12, y + 20 + los() * 80); g.stroke(); }
  });
  const plamaTex = () => plotno(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  function wspolne() {
    if (W) return W; const s = new THREE.Shape(); s.moveTo(-0.2, 0.06); s.lineTo(-0.24, 0.9); s.lineTo(-0.29, 1.0); s.lineTo(-0.29, 1.3); s.quadraticCurveTo(-0.28, 1.43, -0.1, 1.47); s.lineTo(-0.085, 1.5); s.absarc(0, 1.63, 0.165, PI * 1.32, PI * 1.68, true); s.lineTo(0.085, 1.5); s.lineTo(0.1, 1.47); s.quadraticCurveTo(0.28, 1.43, 0.29, 1.3); s.lineTo(0.29, 1.0); s.lineTo(0.24, 0.9); s.lineTo(0.2, 0.06); s.closePath();
    const b = new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: false, curveSegments: 14 }), p = b.attributes.position, u = b.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 - p.getX(i) / 0.8, p.getY(i) / 1.85); b.translate(0, 0, -0.012); // przód tarczy patrzy w stronę -z
    const stal = new THREE.MeshLambertMaterial({ color: 0x5c6165 }), biel = new THREE.MeshLambertMaterial({ map: farba() }), pod = new THREE.BoxGeometry(0.7, 0.07, 0.34); pod.translate(0, 0.035, 0); const cg = new THREE.PlaneGeometry(1.25, 0.8); cg.rotateX(-PI / 2);
    const cien = new THREE.MeshBasicMaterial({ map: plamaTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // manekin: tułów z tkaniny, głowa, ręce, słupek i podstawa
    const cial = new THREE.CapsuleGeometry(0.19, 0.36, 6, 18); cial.scale(1.16, 1, 0.82); cial.translate(0, 1.13, 0); const mied = new THREE.CapsuleGeometry(0.16, 0.12, 5, 16); mied.scale(1.1, 1, 0.85); mied.translate(0, 0.82, 0); const glo = new THREE.SphereGeometry(0.125, 20, 16); glo.scale(0.92, 1.16, 1); glo.translate(0, 1.65, 0); const szy = new THREE.CylinderGeometry(0.055, 0.065, 0.14, 12); szy.translate(0, 1.5, 0);
    const slu = new THREE.CylinderGeometry(0.035, 0.035, 0.75, 10); slu.translate(0, 0.4, 0); const tal = new THREE.CylinderGeometry(0.25, 0.28, 0.05, 20); tal.translate(0, 0.025, 0); const rece = [-1, 1].map((k) => { const r = new THREE.CapsuleGeometry(0.052, 0.4, 4, 10); r.rotateZ(k * 0.14); r.translate(k * 0.285, 1.1, 0); return r; });
    const znak = (tyl) => { const g = new THREE.CylinderGeometry(0.225, 0.225, 0.32, 18, 1, true, tyl ? -0.85 : PI - 0.85, 1.7); g.scale(1.0, 1, 0.74); g.translate(0, 1.14, 0); return g; }, nap = (f) => new THREE.MeshLambertMaterial({ map: plotno(192, 192, f), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const przod = nap((g) => { g.fillStyle = '#f4efe0'; g.font = '900 46px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PRZÓD', 96, 96); }), tyl = nap((g) => { for (const [r, k] of [[70, '#d23a26'], [47, '#f4efe0'], [24, '#d23a26']]) { g.fillStyle = k; g.beginPath(); g.arc(96, 96, r, 0, 7); g.fill(); } });
    return (W = { b, stal, biel, pod, cg, cien, man: [[cial, 'tk'], [mied, 'tk'], [glo, 'sk'], [szy, 'sk'], [slu, 'st'], ...rece.map((r) => [r, 'tk'])], tal, tk: new THREE.MeshLambertMaterial({ color: 0x4d5f78 }), sk: new THREE.MeshLambertMaterial({ color: 0xcfa87f }), zp: znak(false), zt: znak(true), przod, tyl });
  }
  // zachowuje się jak GRA.Postac, więc gra obchodzi się z tarczą tak samo jak z żołnierzem
  GRA.Tarcza = class {
    constructor(sc, g) {
      const w = wspolne(), man = g.tarcza.rodzaj === 'manekin'; this.o = new THREE.Group(); this.z = new THREE.Group(); this.o.add(this.z); this.grupa = { visible: false }; this.glowa = { strzal() {}, mow() {} }; this.u = g.zywy ? 0 : 1; this.drga = 0; this.man = man; const M = (geo, mat, do_) => { const m = new THREE.Mesh(geo, mat); do_.add(m); return m; };
      const c = M(w.cg, w.cien, this.o); c.position.y = 0.015; c.renderOrder = 1; c.scale.setScalar(man ? 0.8 : 1);
      if (man) { M(w.tal, w.stal, this.o); for (const [geo, k] of w.man) M(geo, k === 'st' ? w.stal : w[k], this.z); M(w.zp, w.przod, this.z).renderOrder = 2; M(w.zt, w.tyl, this.z).renderOrder = 2; } else { M(w.pod, w.stal, this.o); M(w.b, [w.biel, w.stal], this.z); }
      this.o.rotation.order = 'YXZ'; sc.add(this.o);
    }
    srodek() { return this.o.position; }
    trafiony() { this.drga = 1; }
    aktualizuj(g, x, y, z, dt) {
      this.o.visible = g.zywy || !!g.pada; /* w samouczku tarcze z innych kroków są schowane */ const kr = g.zywy ? 0 : 1; if (kr > this.u) this.u = Math.min(1, this.u + dt * (1.5 + this.u * 9)); else this.u = Math.max(0, this.u - dt * 2.4); this.drga = g.zywy ? this.drga * Math.exp(-dt * 6) : 1;
      const o = g.zywy && this.drga > 0.02 ? Math.sin(this.drga * 14) * 0.05 * this.drga : 0; this.o.position.set(x, y, z); this.o.rotation.y = g.yaw; this.z.rotation.x = this.u * (this.man ? 1.35 : 1.5) + o; this.z.position.y = this.man ? this.u * 0.22 : 0.02;
    }
    usun(sc) { sc.remove(this.o); }
  };

  // tabliczki z odległością, żółte koło celu i karta na ekranie
  GRA.WidokTreningu = class {
    constructor(sc, sym) {
      this.sc = sc; this.s = sym; this.o = new THREE.Group(); this.zas = []; this.t = 0; this.pam = {}; const Z = (q) => { this.zas.push(q); return q; };
      if (sym.trening === 'strzelnica') { const sg = Z(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8)), sm = Z(new THREE.MeshLambertMaterial({ color: 0x5c6165 })), tg = Z(new THREE.BoxGeometry(0.03, 0.62, 1.15)); for (const [x, t] of [[-18, 10], [-3, 25], [12, 40], [32, 60]]) for (const z of [-8.3]) { const tx = Z(plotno(256, 138, (g) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, 256, 138); g.strokeStyle = '#1d1d1b'; g.lineWidth = 8; g.strokeRect(9, 9, 238, 120); g.fillStyle = '#1d1d1b'; g.font = '900 84px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t + ' m', 128, 73); })), m = new THREE.Mesh(tg, Z(new THREE.MeshLambertMaterial({ map: tx }))), k = x > 0 ? 1.5 : 1; m.scale.set(1, k, k); m.position.set(x, 1.15 * k, z); const s = new THREE.Mesh(sg, sm); s.position.set(x + 0.03, 0.55, z); this.o.add(m, s); } }
      if (sym.kurs) { const r = GRA.PLAC.kolo, kg = Z(new THREE.RingGeometry(0.82, 1, 48)); kg.rotateX(-PI / 2); this.kolo = new THREE.Group(); this.km = Z(new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); const k = new THREE.Mesh(kg, this.km), sl = new THREE.Mesh(Z(new THREE.CylinderGeometry(1, 1, 1.6, 40, 1, true)), Z(new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))); sl.position.y = 0.8; this.kolo.add(k, sl); this.kolo.scale.set(r.r, 1, r.r); this.kolo.position.set(r.x, 0.03, r.z); this.kolo.renderOrder = 2; this.kolo.visible = false; this.o.add(this.kolo); }
      sc.add(this.o); $('trening').className = sym.trening; $('trening').innerHTML = '';
    }
    aktualizuj(dt, U) {
      const s = this.s, k = s.kurs; this.t += dt; if (this.kolo) { this.kolo.visible = !!k.kolo; if (k.kolo) this.km.opacity = 0.65 + 0.3 * Math.sin(this.t * 5); }
      const h = k ? this.karta(k) : this.wynik(s, U); if (this.h !== h) { this.h = h; $('trening').innerHTML = h; }
    }
    karta(k) {
      const q = k.teraz, d = GRA.dotyk; if (!q) return ''; const tr = d ? (k.czesc > 1 && q.dotyk2) || q.dotyk : (k.czesc > 1 && q.mysz2) || q.mysz, kr = Array.from({ length: k.ile }, (_, i) => `<i class="${i < k.i || (i === k.i && k.zrobione) ? 'z' : i === k.i ? 't' : ''}"></i>`).join('');
      return `<div class="kroki">${kr}</div><header><b>${q.nazwa}</b><small>krok ${k.i + 1} z ${k.ile}</small></header>${k.zrobione ? '<p class="ok">✓ Dobrze!</p>' : `<p>${tr}</p>${k.licznik ? `<p class="li">${k.licznik}</p>` : ''}${k.uwaga ? `<p class="uw">${k.uwaga}</p>` : ''}`}${d ? '' : '<footer><kbd>N</kbd> pomiń ten krok <kbd>Esc</kbd> przerwij samouczek</footer>'}`;
    }
    wynik(s, U) {
      const p = s.proba, w = p || s.wolne, d = GRA.dotyk, L = [['Punkty', w.pkt], ['Celność', w.strzaly ? GRA.celnosc(w) + '%' : '–'], ['Z rzędu', w.seria], p ? ['Czas', `<em class="${p.t < 10 ? 'malo' : ''}">${Math.ceil(p.t)} s</em>`] : ['Rekord', U.rekord ? U.rekord : '–']];
      return `<div class="pola">${L.map(([n, v]) => `<div><small>${n}</small><b>${v}</b></div>`).join('')}</div>${d ? '' : `<footer><kbd>E</kbd> ${p ? 'przerwij próbę' : 'próba na czas: 60 s'} <kbd>B</kbd> broń za darmo <kbd>Esc</kbd> wyjście</footer>`}`;
    }
    usun() { this.sc.remove(this.o); for (const q of this.zas) q.dispose(); $('trening').innerHTML = ''; $('trening').className = ''; }
  };

  // własna flaga w rękach: drzewce i płótno z lewej strony ekranu, z dala od celownika
  GRA.FlagaWReku = class {
    constructor(rece, mat) {
      this.r = rece; this.g = new THREE.Group(); this.g.visible = false; this.t = 0; this.w = 0; this.drz = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 1.1, 12), new THREE.MeshLambertMaterial({ color: 0xb9a98a })); this.drz.position.y = -0.55; this.gal = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 10), new THREE.MeshLambertMaterial({ color: 0xe8c15a })); this.gal.position.y = 0.008;
      const p = (this.p = new THREE.PlaneGeometry(0.36, 0.23, 14, 6)); p.translate(-0.188, -0.135, 0); this.x0 = p.attributes.position.array.slice(); const u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); this.pl = new THREE.Mesh(p, mat); this.pl.frustumCulled = false; this.g.scale.setScalar(0.78); this.g.add(this.drz, this.gal, this.pl); rece.sc.add(this.g);
    }
    aktualizuj(ja, dt) {
      const on = !!ja && !!ja.flaga; this.w += ((on ? 1 : 0) - this.w) * (1 - Math.exp(-dt * 7)); if (!on) this.w = 0; this.g.visible = on; if (!on) return; const b = Math.min(1, (ja.vh || 0) / 5); this.t += dt * (0.8 + b); const T = this.t, a = this.r.kam.aspect, hw = Math.tan((this.r.kam.fov * PI) / 360) * 0.85 * a, k = Math.sin(T * 6) * b, wys = GRA.dotyk ? 0.17 : 0.13;
      this.g.position.set(-hw * (ja.celuje ? 0.66 : 0.5) + k * 0.006, wys - (1 - this.w) * 0.5 + Math.abs(Math.cos(T * 6)) * b * 0.012, -0.85); this.g.rotation.set(-0.1, 0.22, 0.09 + k * 0.012);
      const q = this.p.attributes.position, X = this.x0, sz = 4 + b * 7; for (let i = 0; i < q.count; i++) { const x = -X[i * 3] / 0.36, y = X[i * 3 + 1], c = x * (0.55 + 0.45 * x); q.setXYZ(i, X[i * 3] * (0.97 - 0.06 * (1 - b)), y - c * 0.045 * (1 - b), (Math.sin(x * 6.3 - T * sz + y * 5) * 0.03 + Math.sin(x * 11 - T * sz * 1.7) * 0.007) * c); } q.needsUpdate = true; this.p.computeVertexNormals();
    }
    usun() { this.r.sc.remove(this.g); this.drz.geometry.dispose(); this.gal.geometry.dispose(); this.p.dispose(); this.drz.material.dispose(); this.gal.material.dispose(); }
  };
})(window);
