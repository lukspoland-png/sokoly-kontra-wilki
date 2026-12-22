// WŁASNE MODELE BRONI: pistolet, strzelba, pistolet maszynowy, butelka zapalająca. Wszystko liczone z kodu.
// Układ: lufa w stronę -z, góra +y, metry. W profilach pierwsza współrzędna to "do przodu" (czyli -z), druga to wysokość.
(function (G) {
  'use strict';
  const GRA = G.GRA, M4 = (x, y, z, rx, ry, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z);
  const STAL = 0x2b2e33, STALJ = 0x5d6268, POL = 0x1b1c1f, POLJ = 0x27292d, CZ = 0x060607;

  // wygładza normalne tam, gdzie ściany schodzą się pod małym kątem (obłe krawędzie bez ząbków)
  function wygladz(g, kat) {
    if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), c = Math.cos(kat || 0.62), N = n.array.slice();
    for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`; const t = m.get(k); if (t) t.push(i); else m.set(k, [i]); }
    for (const t of m.values()) for (const i of t) { let x = 0, y = 0, z = 0; for (const j of t) if (N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] > c) { x += N[j * 3]; y += N[j * 3 + 1]; z += N[j * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); }
    return g;
  }
  // wielokąt z zaokrąglonymi narożnikami: [[f, y, promień?]...]
  function ksztalt(P, r0, cel) {
    const q = cel || new THREE.Shape(), n = P.length; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], r = b[2] === undefined ? r0 : b[2], d1 = Math.hypot(a[0] - b[0], a[1] - b[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]), t1 = Math.min(r, d1 * 0.48) / d1, t2 = Math.min(r, d2 * 0.48) / d2, x = [b[0] + (a[0] - b[0]) * t1, b[1] + (a[1] - b[1]) * t1], y = [b[0] + (c[0] - b[0]) * t2, b[1] + (c[1] - b[1]) * t2]; if (i) q.lineTo(...x); else q.moveTo(...x); q.quadraticCurveTo(b[0], b[1], ...y); } q.closePath(); return q;
  }
  class Model {
    constructor() { this.s = new GRA.Siatka(); }
    // bok broni wyciągnięty na szerokość w, ze ściętymi krawędziami
    prof(P, w, kol, o) {
      o = o || {}; const f = o.f === undefined ? 0.0014 : o.f, q = ksztalt(P, o.r === undefined ? 0.002 : o.r); for (const h of o.otwory || []) q.holes.push(ksztalt(h, o.ro === undefined ? 0.004 : o.ro, new THREE.Path()));
      let g = new THREE.ExtrudeGeometry(q, { depth: Math.max(0.0004, w - 2 * f), bevelEnabled: true, bevelSize: f, bevelOffset: -f, bevelThickness: f, bevelSegments: o.sf || 1, curveSegments: o.seg || 4 }); g.translate(0, 0, -w / 2 + f); g.rotateY(Math.PI / 2); g = wygladz(g, o.kat); this.s.dodaj(g, M4(o.x || 0, 0, 0), kol); return this;
    }
    klocek(f, y, x, df, dy, dx, kol, rx) { const r = Math.min(df, dy, dx) * 0.18; const P = [[-df / 2, -dy / 2], [df / 2, -dy / 2], [df / 2, dy / 2], [-df / 2, dy / 2]]; const q = ksztalt(P, r); const g = new THREE.ExtrudeGeometry(q, { depth: Math.max(0.0002, dx - 2 * r), bevelEnabled: true, bevelSize: r, bevelOffset: -r, bevelThickness: r, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -dx / 2 + r); g.rotateY(Math.PI / 2); this.s.dodaj(g, M4(x, y, -f, rx || 0), kol); return this; }
    // bryła obrotowa wzdłuż lufy: [[f, promień, kolor?]...]
    rura(P, y, kol, o) { o = o || {}; let c = kol; for (let i = 0; i < P.length - 1; i++) { if (P[i][2] !== undefined) c = P[i][2]; const g = new THREE.LatheGeometry([new THREE.Vector2(P[i][1], P[i][0]), new THREE.Vector2(P[i + 1][1], P[i + 1][0])], o.seg || 22); g.rotateX(-Math.PI / 2); this.s.dodaj(g, M4(o.x || 0, y, 0), c); } return this; }
    kolek(f, y, x, r, kol, dl) { const g = new THREE.CylinderGeometry(r, r, dl || 0.0012, 12); g.rotateZ(Math.PI / 2); this.s.dodaj(g, M4(x, y, -f), kol); return this; }
    geo() { return this.s.geo(); }
  }
  const obie = (f) => { f(1); f(-1); };

  function pistolet() {
    // --- zamek: ścięty u góry, nacięcia z tyłu i z przodu, okno wyrzutowe z prawej
    const z = new Model(), k = new Model(), m = new Model();
    z.prof([[-0.036, 0.0475], [0.151, 0.0475], [0.1555, 0.0525], [0.1555, 0.069], [0.149, 0.0772], [-0.031, 0.0772], [-0.0372, 0.0705]], 0.0252, STAL, { f: 0.0032, sf: 2 });
    obie((s) => { for (let i = 0; i < 8; i++) z.klocek(-0.0285 + i * 0.0038, 0.0608, s * 0.01255, 0.0019, 0.0215, 0.0012, 0x3a3e44, -0.16); for (let i = 0; i < 6; i++) z.klocek(0.117 + i * 0.0038, 0.0608, s * 0.01255, 0.0019, 0.0215, 0.0012, 0x3a3e44, -0.16); z.klocek(0.052, 0.0518, s * 0.01262, 0.132, 0.0011, 0.0007, 0x17181a); });
    z.klocek(0.046, 0.0686, 0.0074, 0.034, 0.0176, 0.0106, 0x8b9096).klocek(0.046, 0.0590, 0.0122, 0.036, 0.0018, 0.0013, 0x111213).klocek(0.0625, 0.0675, 0.0124, 0.0022, 0.0170, 0.0011, 0x111213); // komora w oknie wyrzutowym
    // przyrządy: szczerbinka i muszka, trzy białe kropki
    z.klocek(-0.0225, 0.0786, 0, 0.0105, 0.0032, 0.0215, 0x151618); obie((s) => z.klocek(-0.0225, 0.0815, s * 0.0068, 0.0082, 0.0044, 0.0078, 0x151618).kolekZ(-0.0268, 0.0818, s * 0.0062, 0.0011, 0xe8ece8)); z.klocek(0.1435, 0.0803, 0, 0.0075, 0.0068, 0.0036, 0x151618).kolekZ(0.1396, 0.0818, 0, 0.0011, 0xe8ece8);
    // lufa i żerdź pod nią
    k.rura([[0.146, 0.0078, STALJ], [0.1595, 0.0078], [0.1605, 0.0070], [0.1605, 0.0048, CZ], [0.150, 0.0046], [0.150, 0]], 0.0628, STALJ); z.rura([[0.150, 0.0042, 0x3a3d42], [0.1568, 0.0042], [0.1572, 0.0030], [0.1572, 0]], 0.0516, STAL, { seg: 14 });
    // --- szkielet z tworzywa: osłona z szyną, kabłąk, chwyt z ogonem
    k.prof([[-0.038, 0.0478], [0.150, 0.0478], [0.150, 0.036], [0.146, 0.0315], [0.076, 0.0315], [0.066, 0.0290], [-0.026, 0.028]], 0.0242, POL, { f: 0.0022 });
    for (let i = 0; i < 4; i++) k.klocek(0.094 + i * 0.0125, 0.0313, 0, 0.0074, 0.0036, 0.0208, POLJ); k.klocek(0.066, 0.0452, -0.0125, 0.03, 0.0028, 0.0024, 0x3a3e44).klocek(0.012, 0.0432, -0.0128, 0.021, 0.0052, 0.0026, STALJ).klocek(0.0025, 0.0445, -0.0136, 0.0036, 0.0076, 0.0032, STALJ).kolek(0.071, 0.0405, -0.0125, 0.0026, STALJ, 0.0016).kolek(0.030, 0.0375, 0.0122, 0.0018, 0x55595e).kolek(0.030, 0.0375, -0.0122, 0.0018, 0x55595e).kolek(-0.018, 0.0360, 0.0122, 0.0018, 0x55595e);
    k.prof([[0.086, 0.0325], [0.0865, 0.008], [0.076, -0.0045], [0.030, -0.0052], [0.010, -0.002], [0.012, 0.0325]], 0.0122, POL, { r: 0.007, f: 0.0014, otwory: [[[0.0815, 0.0302], [0.0818, 0.010], [0.073, 0.0004], [0.031, -0.0002], [0.0205, 0.006], [0.0225, 0.0302]]], ro: 0.006 }); // kabłąk
    k.prof([[0.0435, 0.031], [0.0485, 0.031], [0.0470, 0.0195], [0.0510, 0.0068], [0.0474, 0.0058], [0.0420, 0.0190]], 0.0068, 0x33363b, { r: 0.0018, f: 0.0009 }); // spust
    k.prof([[-0.0345, 0.0475], [-0.0485, 0.0452, 0.002], [-0.0465, 0.0415, 0.002], [-0.0350, 0.0345, 0.006], [-0.0290, 0.0200, 0.01], [-0.0325, -0.010, 0.02], [-0.0400, -0.0535, 0.003], [0.0030, -0.0580, 0.003], [0.0050, -0.034, 0.01], [0.0120, -0.006, 0.01], [0.0215, 0.013, 0.008], [0.0215, 0.0475]], 0.0282, POL, { f: 0.0058, sf: 3, seg: 5, kat: 0.8 });
    // karbowane okładziny
    obie((s) => { k.prof([[-0.0245, 0.0260], [0.0135, 0.0210], [0.0085, -0.004], [0.0005, -0.026], [-0.0005, -0.0465], [-0.0330, -0.0440], [-0.0265, -0.008], [-0.0230, 0.012]], 0.0016, POLJ, { r: 0.004, f: 0.0005, x: s * 0.0141 }); for (let i = 0; i < 17; i++) for (let j = 0; j < 7; j++) { const y = 0.0195 - i * 0.0038, p = (0.0195 - y) / 0.064, a = -0.0225 - p * 0.0085, b = 0.0115 - p * 0.0125, f = a + ((b - a) * (j + (i % 2) * 0.5 + 0.25)) / 7.2; k.s.dodaj(PUNKT, M4(s * 0.01485, y, -f, 0.785), 0x2e3035); } });
    k.prof([[0.0085, -0.0562], [-0.0410, -0.0512], [-0.0415, -0.0565], [0.0085, -0.0615]], 0.0298, POL, { f: 0.001, r: 0.0015 });
    // --- latarka taktyczna na szynie
    k.prof([[0.0930, 0.0305], [0.1330, 0.0305], [0.1375, 0.0255], [0.1375, 0.0125], [0.1330, 0.0080], [0.0985, 0.0080], [0.0930, 0.0140]], 0.0236, 0x202226, { f: 0.0028, sf: 2 }); k.rura([[0.134, 0.0096, 0x2c2f33], [0.1455, 0.0104], [0.1470, 0.0098], [0.1470, 0.0082, 0x8f98a0], [0.1430, 0.0078, 0xc8d4dc], [0.1430, 0]], 0.0190, 0x2c2f33); obie((s) => k.klocek(0.094, 0.0190, s * 0.0085, 0.0052, 0.0090, 0.0060, 0x3a3e44));
    // --- magazynek ze stopką
    m.prof([[-0.0265, 0.034], [0.0150, 0.030], [0.0005, -0.056], [-0.0370, -0.052]], 0.0196, 0x3c4046, { f: 0.002 }); for (let i = 0; i < 6; i++) m.kolek(-0.012 - i * 0.0014, 0.02 - i * 0.010, 0.0099, 0.0014, CZ, 0.0004); m.prof([[-0.0415, -0.0565], [0.0095, -0.0618], [0.0100, -0.0690], [-0.0420, -0.0640]], 0.0302, POL, { f: 0.0022, r: 0.002 }).klocek(-0.0165, -0.0628, 0, 0.0320, 0.0014, 0.0308, 0x33363b, 0.10); m.rura([[0.022, 0], [0.018, 0.0032, 0x9a6a3c], [0.012, 0.0045], [-0.010, 0.0046, 0xc09a48], [-0.011, 0]], 0.0345, 0xc09a48, { seg: 10 });
    return { korpus: [k.geo(), 'polimer'], zamek: [z.geo(), 'stal'], magazynek: [m.geo(), 'polimer'] };
  }
  // drobny ostrosłup karbowania i kropka zwrócona do strzelca
  let PUNKT = null; Model.prototype.kolekZ = function (f, y, x, r, kol) { this.s.dodaj(new THREE.CircleGeometry(r, 10), M4(x, y, -f + 0.0001), kol); return this; };

  // wspólny chwyt pistoletowy i spust długiej broni (te same miejsca co w karabinie, żeby pasowały dłonie)
  function chwyt(k, kol, jas) {
    kol = kol || POL; jas = jas || POLJ;
    k.prof([[-0.070, -0.005], [-0.124, -0.005], [-0.126, -0.020, 0.008], [-0.112, -0.034, 0.012], [-0.123, -0.080, 0.02], [-0.138, -0.118, 0.004], [-0.100, -0.128, 0.004], [-0.090, -0.098, 0.012], [-0.081, -0.060, 0.01], [-0.066, -0.028, 0.008]], 0.0275, kol, { f: 0.0055, sf: 3, seg: 5, kat: 0.8 });
    obie((s) => { for (let i = 0; i < 9; i++) k.klocek(-0.1005 - i * 0.0027, -0.046 - i * 0.0072, s * 0.0137, 0.022, 0.0030, 0.0014, jas, 0.3); });
    k.prof([[-0.012, -0.006], [-0.014, -0.030], [-0.026, -0.0405], [-0.060, -0.0405], [-0.072, -0.030], [-0.072, -0.006]], 0.011, POL, { r: 0.007, f: 0.0012, otwory: [[[-0.017, -0.009], [-0.0185, -0.028], [-0.028, -0.036], [-0.058, -0.036], [-0.067, -0.028], [-0.067, -0.009]]], ro: 0.006 }); k.prof([[-0.040, -0.008], [-0.045, -0.008], [-0.0445, -0.020], [-0.040, -0.031], [-0.0365, -0.0305], [-0.0395, -0.019]], 0.0068, STALJ, { r: 0.0018, f: 0.0008 });
  }
  const szyna = (k, a, b, y, w) => { k.klocek((a + b) / 2, y, 0, Math.abs(b - a), 0.0044, w || 0.0155, STAL); const n = Math.floor(Math.abs(b - a) / 0.0102); for (let i = 0; i < n; i++) k.klocek(a + (i + 0.5) * 0.0102, y + 0.0038, 0, 0.0056, 0.0046, (w || 0.0155) + 0.0052, STAL); };

  function strzelba() {
    const k = new Model(), c = new Model(), RED = 0xa3271c, ZL = 0xb8923e;
    k.prof([[0.105, 0.052], [-0.085, 0.052], [-0.108, 0.040], [-0.112, 0.004], [-0.100, -0.012], [0.080, -0.014], [0.105, -0.006]], 0.0375, STAL, { f: 0.0045, sf: 2, r: 0.004 }); // komora zamkowa
    k.rura([[0.10, 0.0132, STAL], [0.515, 0.0116], [0.517, 0.0128, 0x3a3e44], [0.548, 0.0128], [0.550, 0.0118], [0.550, 0.0092, CZ], [0.530, 0.0090], [0.530, 0]], 0.0305, STAL).rura([[0.10, 0.0136, STAL], [0.470, 0.0136], [0.471, 0.0150, 0x3a3e44], [0.500, 0.0150], [0.504, 0.0120], [0.504, 0]], 0.0005, STAL);
    k.prof([[0.452, 0.047], [0.466, 0.047], [0.466, -0.017], [0.452, -0.017]], 0.020, 0x33363b, { f: 0.002 }); // obejma lufy z magazynkiem
    k.klocek(0.532, 0.0470, 0, 0.022, 0.012, 0.0070, 0x202226).klocek(0.532, 0.0645, 0, 0.0060, 0.026, 0.0026, 0x202226).klocek(0.5285, 0.0775, 0, 0.0030, 0.0046, 0.0030, 0xe8502a); szyna(k, -0.078, 0.078, 0.0535); // muszka i szyna
    k.klocek(-0.066, 0.0605, 0, 0.026, 0.0080, 0.0200, 0x1f2124).klocek(-0.066, 0.0665, 0, 0.0080, 0.0050, 0.0090, 0x1f2124); obie((s) => k.klocek(-0.066, 0.0700, s * 0.0125, 0.012, 0.018, 0.0022, 0x26282b)); k.s.dodaj(new THREE.TorusGeometry(0.0092, 0.0016, 8, 28), M4(0, 0.0800, 0.066), 0x141517); // celownik przeziernikowy: pierścień między osłonami
    k.klocek(0.012, 0.030, 0.0186, 0.070, 0.0205, 0.0016, 0x0e0f10).klocek(0.012, 0.030, 0.0180, 0.052, 0.0150, 0.0024, 0x7d8288).klocek(0.030, -0.0142, 0, 0.066, 0.0014, 0.0205, 0x0c0d0e).kolek(-0.076, 0.012, 0.0190, 0.0034, STALJ).kolek(-0.076, 0.012, -0.0190, 0.0034, STALJ).kolek(0.076, 0.004, 0.0190, 0.0028, STALJ).kolek(0.076, 0.004, -0.0190, 0.0028, STALJ);
    // ładownica z nabojami na lewym boku
    k.klocek(0.004, 0.018, -0.0212, 0.104, 0.030, 0.0046, POL); for (let i = 0; i < 5; i++) { const f = 0.042 - i * 0.0205, g1 = new THREE.CylinderGeometry(0.0088, 0.0088, 0.042, 14), g2 = new THREE.CylinderGeometry(0.0093, 0.0093, 0.014, 14); k.s.dodaj(g1, M4(-0.0305, 0.026, -f), RED); k.s.dodaj(g2, M4(-0.0305, -0.001, -f), ZL); }
    chwyt(k);
    // kolba szkieletowa
    k.rura([[-0.300, 0.0145, POL], [-0.112, 0.0145]], 0.0225, POL).prof([[-0.200, 0.041], [-0.318, 0.045], [-0.330, 0.040], [-0.334, -0.080], [-0.322, -0.090], [-0.296, -0.086], [-0.262, -0.022], [-0.200, 0.000]], 0.032, POL, { r: 0.008, f: 0.0055, sf: 2, otwory: [[[-0.262, 0.004], [-0.300, 0.004], [-0.304, -0.050]]], ro: 0.004 }).prof([[-0.331, 0.042], [-0.345, 0.038], [-0.348, -0.080], [-0.333, -0.088]], 0.034, 0x101112, { r: 0.004, f: 0.003 }); for (let i = 0; i < 9; i++) k.klocek(-0.3455, 0.028 - i * 0.0125, 0, 0.004, 0.0052, 0.030, 0x1d1e21);
    // czółenko: rowkowana osłona, chodzi razem z lewą dłonią
    c.prof([[0.118, 0.018], [0.282, 0.018], [0.290, 0.012], [0.290, -0.018], [0.280, -0.0265], [0.120, -0.0265], [0.110, -0.018], [0.110, 0.012]], 0.0455, POL, { f: 0.011, sf: 3, r: 0.003, kat: 0.8 }); for (let i = 0; i < 13; i++) { const f = 0.126 + i * 0.0122; obie((s) => c.klocek(f, -0.004, s * 0.0222, 0.0058, 0.026, 0.0030, POLJ)); c.klocek(f, -0.0258, 0, 0.0058, 0.0030, 0.026, POLJ); } obie((s) => c.klocek(0.09, 0.004, s * 0.0125, 0.05, 0.007, 0.0028, STALJ));
    return { korpus: [k.geo(), 'polimer'], czolenko: [c.geo(), 'polimer'] };
  }

  function pm() {
    const k = new Model(), m = new Model(), z = new Model();
    k.prof([[0.110, 0.060], [-0.098, 0.060], [-0.112, 0.052], [-0.114, 0.012], [-0.106, -0.002], [0.026, -0.008], [0.030, -0.030], [0.086, -0.030], [0.092, -0.004], [0.110, 0.000]], 0.040, STAL, { f: 0.006, sf: 2, r: 0.003 }); // korpus z gniazdem magazynka
    k.prof([[0.110, 0.058], [0.296, 0.056], [0.304, 0.050], [0.304, -0.006], [0.296, -0.014], [0.110, -0.016]], 0.0425, POL, { f: 0.009, sf: 3, r: 0.003, kat: 0.8 }); // osłona lufy
    obie((s) => { for (let i = 0; i < 5; i++) k.prof([[0.128 + i * 0.034, 0.038], [0.150 + i * 0.034, 0.038], [0.146 + i * 0.034, 0.016], [0.124 + i * 0.034, 0.016]], 0.0016, 0x08090a, { r: 0.004, f: 0.0004, x: s * 0.0212 }); k.klocek(0.206, 0.0045, s * 0.0217, 0.16, 0.0032, 0.0022, POLJ); k.kolek(-0.082, 0.020, s * 0.0202, 0.0036, STALJ).kolek(0.040, 0.012, s * 0.0202, 0.0030, STALJ); k.klocek(-0.060, 0.006, s * 0.0206, 0.022, 0.0052, 0.0026, STALJ); });
    for (let i = 0; i < 10; i++) k.klocek(0.13 + i * 0.0162, -0.0158, 0, 0.0072, 0.0034, 0.0220, POLJ);
    k.rura([[0.300, 0.0098, STAL], [0.326, 0.0098], [0.327, 0.0150, 0x232529], [0.334, 0.0165], [0.430, 0.0165], [0.436, 0.0148], [0.436, 0.0062, CZ], [0.42, 0.0060], [0.42, 0]], 0.026, STAL); for (let i = 0; i < 5; i++) k.rura([[0.348 + i * 0.016, 0.0168, 0x111214], [0.352 + i * 0.016, 0.0168]], 0.026, 0x111214); // tłumik błysku
    szyna(k, -0.094, 0.290, 0.0615); k.klocek(0.020, 0.036, 0.0200, 0.058, 0.0190, 0.0016, 0x0c0d0e); z.klocek(0.022, 0.036, 0.0196, 0.050, 0.0150, 0.0026, 0x81868c); // okno wyrzutowe i zamek
    z.klocek(0.118, 0.0470, -0.0245, 0.012, 0.0090, 0.0150, STALJ);
    k.klocek(0.284, 0.0775, 0, 0.010, 0.022, 0.0036, 0x202226); obie((s) => k.klocek(0.284, 0.0790, s * 0.0085, 0.010, 0.024, 0.0030, 0x202226));
    chwyt(k);
    // składana kolba z rurek
    obie((s) => { k.s.dodaj(new THREE.CylinderGeometry(0.0042, 0.0042, 0.205, 10), M4(s * 0.0165, 0.036, 0.215, Math.PI / 2), STAL); }); k.klocek(-0.112, 0.034, 0, 0.012, 0.040, 0.042, 0x26282c).prof([[-0.312, 0.050], [-0.326, 0.046], [-0.330, -0.056], [-0.318, -0.066], [-0.306, -0.060], [-0.304, 0.044]], 0.040, POL, { r: 0.006, f: 0.004 }); for (let i = 0; i < 8; i++) k.klocek(-0.3285, 0.034 - i * 0.0125, 0, 0.004, 0.0056, 0.034, 0x1d1e21);
    // magazynek: smukły, lekko zakrzywiony, z okienkami
    m.prof([[0.036, -0.004], [0.080, -0.004], [0.082, -0.070, 0.05], [0.092, -0.168], [0.049, -0.174], [0.038, -0.074, 0.05]], 0.0215, 0x232529, { f: 0.0035, sf: 2 }); obie((s) => { for (let i = 0; i < 6; i++) m.klocek(0.0590 + i * i * 0.0003, -0.050 - i * 0.018, s * 0.0106, 0.0100, 0.0042, 0.0010, 0x0b0c0d); }); m.klocek(0.0705, -0.1735, 0, 0.050, 0.0085, 0.0262, POL, -0.14); m.rura([[0.076, 0], [0.072, 0.0030, 0x9a6a3c], [0.066, 0.0045], [0.046, 0.0046, 0xc09a48], [0.045, 0]], 0.0005, 0xc09a48, { seg: 10 });
    return { korpus: [k.geo(), 'polimer'], magazynek: [m.geo(), 'polimer'], zamek: [z.geo(), 'stal'] };
  }

  // butelka zapalająca: szkło z paliwem, szmata w szyjce, sznurek (własny projekt)
  function molotow() {
    const s = new GRA.Siatka(), I = new THREE.Matrix4(), sz = 0x4a3a14, pal = 0x8a5210, T = (P, seg) => { let c = P[0][2]; const pk = P.map((p) => new THREE.Vector2(p[0], p[1])); for (let i = 0; i < P.length - 1; i++) { if (P[i][2] !== undefined) c = P[i][2]; s.dodaj(new THREE.LatheGeometry([pk[i], pk[i + 1]], seg || 24), I, c); } };
    T([[0, -0.098, sz], [0.030, -0.098], [0.0345, -0.093], [0.0350, -0.086, pal], [0.0350, -0.012], [0.0350, 0.008, sz], [0.0335, 0.022], [0.0270, 0.038], [0.0180, 0.052], [0.0140, 0.064], [0.0132, 0.088], [0.0160, 0.090], [0.0160, 0.099], [0.0128, 0.100]]);
    T([[0.0353, -0.066, 0xd8cdb2], [0.0353, -0.020]]); T([[0.0355, -0.058, 0x9c3a26], [0.0355, -0.050]]); T([[0.0355, -0.036, 0x9c3a26], [0.0355, -0.028]]);
    for (let i = 0; i < 3; i++) s.dodaj(new THREE.TorusGeometry(0.0150, 0.0018, 6, 18), M4(0, 0.070 + i * 0.0036, 0, Math.PI / 2), 0xb89a68);
    // szmata: skręcony pas zwisający na bok
    const l = GRA.losowy(9), pt = [[0, 0.096], [0.002, 0.112], [0.012, 0.126], [0.026, 0.124], [0.034, 0.108], [0.036, 0.086], [0.039, 0.066]], B = s.p.length / 3, kol = new THREE.Color(0xcfc4aa), brud = new THREE.Color(0x5a3a1a);
    for (let i = 0; i < pt.length; i++) for (let j = 0; j <= 6; j++) { const w = 0.008 + i * 0.0022, a = (j / 6 - 0.5) * 2, f = Math.sin(j * 2.1 + i * 0.8) * 0.0035, a0 = pt[Math.max(0, i - 1)], a1 = pt[Math.min(pt.length - 1, i + 1)], tx = a1[0] - a0[0], ty = a1[1] - a0[1], L = Math.hypot(tx, ty) || 1, nx = -ty / L, ny = tx / L, c = kol.clone().lerp(brud, Math.max(0, (i < 2 ? 0.55 : 0.12) + (i > 4 ? 0.5 : 0) + l() * 0.2)); s.w(pt[i][0] + nx * f, pt[i][1] + ny * f, a * w, nx, ny, 0.2 * a, j / 6, i / 6, c, 1); }
    for (let i = 0; i < pt.length - 1; i++) for (let j = 0; j < 6; j++) { const a = B + i * 7 + j; s.q(a, a + 1, a + 8, a + 7); s.q(a + 7, a + 8, a + 1, a); }
    return { a: [s.geo(), 'szklo'] };
  }
  const TW = { pistolet, strzelba, pm, molotow }, PAM = {};
  GRA.modelWlasny = (n) => { if (!PUNKT) { PUNKT = new THREE.ConeGeometry(0.00165, 0.0014, 4, 1); PUNKT.rotateZ(-Math.PI / 2); } return PAM[n] || (PAM[n] = TW[n]()); };
  GRA.wygladz = wygladz; GRA.ksztaltR = ksztalt; GRA.ModelBroni = Model; GRA.bronCzesci = { TW, chwyt, szyna, obie, M4 }; // korzysta z tego arsenal.js
})(window);
