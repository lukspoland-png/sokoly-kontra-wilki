// WŁASNE MODELE BRONI: karabin, celownik, pistolet, strzelba, pistolet maszynowy, butelka zapalająca. Wszystko liczone z kodu.
// Układ: lufa w stronę -z, góra +y, metry. W profilach pierwsza współrzędna to "do przodu" (czyli -z), druga to wysokość.
(function (G) {
  'use strict';
  const GRA = G.GRA, M4 = (x, y, z, rx, ry, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z);
  const STAL = 0x2f2e2c, STALJ = 0x67625a, POL = 0x211f1d, POLJ = 0x2e2b28, CZ = 0x060606;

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
  // --- mapa zużycia: jeden wspólny obraz (dane/m_lakier.js), w nim dla każdej broni widok z boku i z góry. Robi ją narzedzia/wypal-bron.py z tych samych modeli.
  // f, y: lewy górny róg widoku z boku (metry), i: numer pola, x: przesunięcie w polu (piksele)
  const MAPA = { w: 2048, h: 1024, ppm: 900, PW: 1024, PH: 256, BOK: 204, GORA: 210, GH: 45, pola: { karabin: { i: 0, f: 0.560, y: 0.076 }, pm: { i: 1, f: 0.450, y: 0.072 }, strzelba: { i: 2, f: 0.560, y: 0.066 }, kos: { i: 3, f: 0.500, y: 0.072 }, snajperka: { i: 4, f: 0.735, y: 0.114 }, tur: { i: 5, f: 0.620, y: 0.072 }, pistolet: { i: 6, f: 0.170, y: 0.086 }, kolimator: { i: 7, f: 0.040, y: 0.126 } } };
  const NIC = [(MAPA.w - 20) / MAPA.w, (MAPA.h - 20) / MAPA.h]; // miejsce bez śladów: dla ścian, których nie widać w żadnym widoku
  function naMape(id, os, x, y, z) {
    const m = MAPA.pola[id]; if (!m) return null; const u = (m.f + z) * MAPA.ppm, v = os === 0 ? (m.y - y) * MAPA.ppm : MAPA.GORA + (x + 0.025) * MAPA.ppm; if (u < 1 || u > MAPA.PW - 6 || (os === 0 ? v < 0.5 || v > MAPA.BOK : v < MAPA.GORA - 0.5 || v > MAPA.GORA + MAPA.GH)) return null;
    return [((m.i % 2) * MAPA.PW + 2 + u) / MAPA.w, ((m.i >> 1) * MAPA.PH + 1 + v) / MAPA.h];
  }
  let LEKKO = false; // prostsze bryły: broń w rękach botów i na ziemi, w grze własnej na Niskiej
  // kostka ze ściętymi krawędziami (44 trójkąty); na = które trójkąty są ścięciem
  function kostka(w, h, d, r) {
    const p = [], sk = [], t = (a, b, c, s) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = (uy * vz - uz * vy) * (a[0] + b[0] + c[0]) + (uz * vx - ux * vz) * (a[1] + b[1] + c[1]) + (ux * vy - uy * vx) * (a[2] + b[2] + c[2]); if (n < 0) p.push(...a, ...c, ...b); else p.push(...a, ...b, ...c); sk.push(s, s, s); };
    const W = [w / 2, h / 2, d / 2], q = (a, b, c, e, s) => { t(a, b, c, s); t(a, c, e, s); }, P = (os, sg) => { const [i, j, k] = os; const v = [0, 0, 0]; v[i] = sg[i] * W[i]; v[j] = sg[j] * (W[j] - r); v[k] = sg[k] * (W[k] - r); return v; }, S = (a, b, c) => [a, b, c];
    for (let i = 0; i < 3; i++) for (const a of [1, -1]) { const j = (i + 1) % 3, k = (i + 2) % 3, o = [i, j, k], g = (b, c) => { const e = S(0, 0, 0); e[i] = a; e[j] = b; e[k] = c; return P(o, e); }; q(g(1, 1), g(1, -1), g(-1, -1), g(-1, 1), 0); }
    if (r > 0) { for (let k = 0; k < 3; k++) { const i = (k + 1) % 3, j = (k + 2) % 3; for (const a of [1, -1]) for (const b of [1, -1]) { const e = (c) => { const v = S(0, 0, 0); v[i] = a; v[j] = b; v[k] = c; return v; }; q(P([i, j, k], e(1)), P([i, j, k], e(-1)), P([j, i, k], e(-1)), P([j, i, k], e(1)), 1); } } for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) { const e = [a, b, c]; t(P([0, 1, 2], e), P([1, 0, 2], e), P([2, 0, 1], e), 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); g.skos = sk; return g;
  }
  class Model {
    constructor() { this.s = new GRA.Siatka(); this.k = []; }
    // kr: ile gołego metalu na tej części: liczba albo lista na wierzchołek (1 = ścięta krawędź, przeciera się pierwsza)
    dod(g, m, kol, kr) { this.s.dodaj(g, m, kol); const n = g.attributes.position.count; for (let i = 0; i < n; i++) this.k.push(kr === undefined ? 0 : typeof kr === 'number' ? kr : kr[i]); return this; }
    // bok broni wyciągnięty na szerokość w, ze ściętymi krawędziami
    prof(P, w, kol, o) {
      o = o || {}; const f = o.f === undefined ? 0.0014 : o.f, q = ksztalt(P, LEKKO ? Math.min(0.001, o.r === undefined ? 0.002 : o.r) : o.r === undefined ? 0.002 : o.r); for (const h of o.otwory || []) q.holes.push(ksztalt(h, LEKKO ? 0 : o.ro === undefined ? 0.004 : o.ro, new THREE.Path()));
      let g = new THREE.ExtrudeGeometry(q, { depth: Math.max(0.0004, w - 2 * f), bevelEnabled: !LEKKO || f > 0.0012, bevelSize: f, bevelOffset: -f, bevelThickness: f, bevelSegments: LEKKO ? 1 : o.sf || 1, curveSegments: LEKKO ? 1 : o.seg || (o.r || 0) > 0.0045 ? 4 : 2 }); g.translate(0, 0, -w / 2 + f); g.rotateY(Math.PI / 2); g = wygladz(g, o.kat);
      const p = g.attributes.position.array, kr = []; for (let i = 0; i < p.length; i += 9) { const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2], a = uy * vz - uz * vy, b = uz * vx - ux * vz, c = ux * vy - uy * vx, n = Math.abs(a) / (Math.hypot(a, b, c) || 1), s = n > 0.25 && n < 0.93 ? (o.kr === undefined ? Math.max(0.12, Math.min(1, 0.0013 / f)) : o.kr) : 0; kr.push(s, s, s); } // szerokie ścięcie przeciera się słabiej niż ostra krawędź
      return this.dod(g, M4(o.x || 0, 0, 0), kol, kr);
    }
    klocek(f, y, x, df, dy, dx, kol, rx, r, kr) { if (LEKKO && Math.max(df, dy, dx) < 0.009) return this; const g = kostka(dx, dy, df, LEKKO ? 0 : r === undefined ? Math.min(0.0016, Math.min(df, dy, dx) * 0.2) : r); return this.dod(g, M4(x, y, -f, rx || 0), kol, kr === undefined ? g.skos : g.skos.map((q) => q * kr)); }
    // bryła obrotowa wzdłuż lufy: [[f, promień, kolor?]...]
    rura(P, y, kol, o) { o = o || {}; let c = kol; for (let i = 0; i < P.length - 1; i++) { if (P[i][2] !== undefined) c = P[i][2]; const g = new THREE.LatheGeometry([new THREE.Vector2(P[i][1], P[i][0]), new THREE.Vector2(P[i + 1][1], P[i + 1][0])], LEKKO ? 8 : o.seg || 22), dl = Math.abs(P[i + 1][0] - P[i][0]), dr = Math.abs(P[i + 1][1] - P[i][1]); g.rotateX(-Math.PI / 2); this.dod(g, M4(o.x || 0, y, 0), c, dr > 0.0002 && dl > 0.0002 && dl < 0.004 ? 0.8 : 0); } return this; }
    kolek(f, y, x, r, kol, dl) { if (LEKKO) return this; const g = new THREE.CylinderGeometry(r, r, dl || 0.0012, 12); g.rotateZ(Math.PI / 2); return this.dod(g, M4(x, y, -f), kol, 0.25); }
    kolekZ(f, y, x, r, kol) { return this.dod(new THREE.CircleGeometry(r, 10), M4(x, y, -f + 0.0001), kol); }
    // śruba z podkładką i gniazdem; s = strona (1 prawa, -1 lewa), x = powierzchnia, w której siedzi
    sruba(f, y, x, s, r, kol) { if (LEKKO) return this; const kr = (R, b, k, w, n) => { const g = new THREE.CircleGeometry(R, n); g.rotateY(s * Math.PI / 2); this.dod(g, M4(x + s * b, y, -f), k, w); }; kr(r * 1.45, 0.0005, CZ, 0, 12); const g = new THREE.CylinderGeometry(r, r * 1.12, 0.0008, 12, 1, true); g.rotateZ(-s * Math.PI / 2); this.dod(g, M4(x + s * 0.0009, y, -f), kol || 0x4a4640, 1); kr(r, 0.0013, kol || 0x4a4640, 0.75, 12); kr(r * 0.52, 0.00145, 0x0a0908, 0, 6); return this; }
    // zamyka model: trójkąty osobno, kolor + przetarcie w 4 bajtach, normalna w 4, punkt na mapie zużycia w 4
    geo(id) {
      const s = this.s, n = s.i.length, P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), U = new Uint16Array(n * 2), p = s.p; id = id || Model.id;
      for (let i = 0; i < n; i += 3) {
        const a = s.i[i] * 3, b = s.i[i + 1] * 3, c = s.i[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, os = nx < 0 && -nx >= Math.abs(ny) * 0.95 && -nx > Math.abs(nz) ? 0 : ny > 0 && ny > Math.abs(nz) && ny > Math.abs(nx) * 0.6 ? 1 : 2; let uv = os < 2 ? [a, b, c].map((q) => naMape(id, os, p[q], p[q + 1], p[q + 2])) : [null]; if (uv.some((q) => !q)) uv = [NIC, NIC, NIC];
        for (let j = 0; j < 3; j++) { const q = s.i[i + j], o = i + j; for (let k = 0; k < 3; k++) { P[o * 3 + k] = p[q * 3 + k]; N[o * 4 + k] = Math.round(s.n[q * 3 + k] * 127); C[o * 4 + k] = Math.round(Math.sqrt(Math.min(1, s.c[q * 3 + k])) * 255); } C[o * 4 + 3] = Math.round((this.k[q] || 0) * 255); U[o * 2] = Math.round(uv[j][0] * 65535); U[o * 2 + 1] = Math.round(uv[j][1] * 65535); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('lak', new THREE.BufferAttribute(C, 4, true)); g.computeBoundingSphere(); return g;
    }
  }
  const obie = (f) => { f(1); f(-1); };

  // --- barwy lakieru: oliwkowy brąz, cieplejszy brąz, ciemne części, stal
  const LAK = 0x5d4b2b, LAKJ = 0x695533, BRA = 0x523721, BRAC = 0x46301f, CIE = 0x282522, CIEJ = 0x35312c, MET = 0x57534d, METJ = 0x7d776d, DNO = 0x0b0a09;
  // płyta przykręcona do boku (obie strony): osobna blacha ze ściętym brzegiem, szczelina wokół robi linię łączenia
  const plyta = (k, P, x, g, kol, o) => obie((s) => k.prof(P, g, kol, Object.assign({ x: s * (x + g / 2 - 0.0004), f: 0.0009, r: 0.0022 }, o || {})));
  // tył komory: skośna pokrywa z żebrami, szczeliną i czterema śrubami (to widać z biodra i przy celowaniu); od (f0, y0) w dół do (f1, y1)
  function pokrywa(k, f0, y0, f1, y1, w, kol, kol2) {
    const L = Math.hypot(f0 - f1, y0 - y1), a = Math.atan2(y0 - y1, f0 - f1), P = (t, h) => [(f0 + f1) / 2 - Math.cos(a) * t + Math.sin(a) * -h, (y0 + y1) / 2 - Math.sin(a) * t + Math.cos(a) * h], kl = (t, h, x, dl, dh, dx, c, kr) => { const [f, y] = P(t, h); k.klocek(f, y, x, dl, dh, dx, c, a, undefined, kr); };
    kl(0, 0.0001, 0, L * 0.94, 0.0014, w, DNO, 0); kl(-L * 0.24, 0.0008, 0, L * 0.42, 0.0024, w - 0.0016, kol); kl(L * 0.22, 0.0008, 0, L * 0.46, 0.0024, w - 0.0016, kol2 || kol); if (LEKKO) return;
    for (let i = 0; i < 4; i++) kl(L * (0.08 + i * 0.095), 0.0023, 0, L * 0.040, 0.0014, w * 0.46, kol);
    for (const [t, x] of [[-0.24, 0.36], [-0.24, -0.36], [0.36, 0.36], [0.36, -0.36]]) { const [f, y] = P(L * t, 0.0021); srubaG(k, f, y, w * x, a, 0.0017); }
  }
  // śruba w płaszczyźnie górnej, pochylonej o a
  function srubaG(k, f, y, x, a, r) { if (LEKKO) return; for (const [R, h, c, w, n] of [[1.45, 0.0002, CZ, 0, 12], [1.0, 0.0009, 0x5a5248, 0.8, 12], [0.5, 0.0011, 0x0a0908, 0, 6]]) { const g = new THREE.CircleGeometry(r * R, n); g.rotateX(-Math.PI / 2 + a); k.dod(g, M4(x, y + h * Math.cos(a), -f + h * Math.sin(a)), c, w); } }
  // grzbiet kolby: listwa z przetłoczeniem i śrubami
  function grzbiet(k, f0, f1, y, w, kol) { k.klocek((f0 + f1) / 2, y, 0, Math.abs(f1 - f0) + 0.0016, 0.0010, w + 0.0016, DNO, 0, 0, 0).klocek((f0 + f1) / 2, y + 0.0006, 0, Math.abs(f1 - f0), 0.0022, w, kol); if (LEKKO) return; const d = (f1 - f0) / 6; for (let i = 1; i < 5; i++) k.klocek(f0 + d * (i + 0.5), y + 0.0020, 0, Math.abs(d) * 0.55, 0.0012, w * 0.42, kol); for (const t of [0.09, 0.91]) srubaG(k, f0 + (f1 - f0) * t, y + 0.0017, 0, 0, 0.0021); }
  // rząd skośnych żebrowanych wlotów
  const wloty = (k, f0, y, x, n, krok, dy, kol, sk) => obie((s) => { for (let i = 0; i < n; i++) { const f = f0 + i * krok, q = sk || 0, w = krok * 0.44; k.prof([[f, y - dy / 2], [f + w, y - dy / 2], [f + w + q, y + dy / 2], [f + q, y + dy / 2]], 0.0012, DNO, { x: s * x, r: 0.0011, f: 0.0002, kr: 0 }); if (!LEKKO) k.prof([[f + w * 1.05, y - dy / 2], [f + w * 1.55, y - dy / 2], [f + w * 1.55 + q, y + dy / 2], [f + w * 1.05 + q, y + dy / 2]], 0.0020, kol, { x: s * x, r: 0.0005, f: 0.0005 }); } });
  // pole na numer: wgłębienie z ramką; napis jest w mapie zużycia
  const pole = (k, f0, f1, y0, y1, x, kol) => obie((s) => { const c = 0.0045, R = (d) => [[f0 + d, y0 + c], [f0 + c, y0 + d], [f1 - c, y0 + d], [f1 - d, y0 + c], [f1 - d, y1 - c], [f1 - c, y1 - d], [f0 + c, y1 - d], [f0 + d, y1 - c]]; k.prof(R(0), 0.0022, kol, { x: s * x, r: 0.0006, f: 0.0007, otwory: [R(0.0021)], ro: 0.0006 }); });
  // tłumik płomieni: szyjka z pierścieniami, korpus z podłużnymi nacięciami, wylot
  function tlumik(k, f0, f1, y, r, kol) {
    const d = f1 - f0, S = 0.36; k.rura([[f0 - 0.030, r * 0.60, MET], [f0 - 0.022, r * 0.60], [f0 - 0.021, r * 0.92, kol], [f0 - 0.014, r * 0.92], [f0 - 0.013, r * 0.66, MET], [f0 - 0.006, r * 0.66], [f0 - 0.005, r * 0.98, METJ], [f0 + 0.004, r * 0.98], [f0 + 0.005, r * 0.74, kol], [f0 + d * 0.14, r * 0.74], [f0 + d * 0.17, r, kol], [f0 + d * 0.30, r]], y, kol);
    const a0 = f0 + d * 0.30, a1 = f0 + d * 0.86, n = LEKKO ? 6 : 9; if (!LEKKO) k.rura([[a0 - 0.001, r * 0.72, DNO], [a1 + 0.001, r * 0.72]], y, DNO, { seg: 14 }); else k.rura([[a0, r * 0.94], [a1, r * 0.94]], y, DNO);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + 0.2, g = kostka(r * 6.2832 / n * (1 - S), r * 0.34, a1 - a0 + 0.001, LEKKO ? 0 : 0.0007); k.dod(g, new THREE.Matrix4().makeRotationZ(-a).setPosition(Math.sin(a) * r * 0.84, y + Math.cos(a) * r * 0.84, -(a0 + a1) / 2), kol, g.skos); }
    k.rura([[a1, r], [f1 - 0.0015, r], [f1, r * 0.90], [f1, r * 0.48, DNO], [a1, r * 0.46], [a1, 0]], y, kol);
  }

  // karabin „Bielik”: zwarta, kanciasta bryła z płyt; szyna na całej górze, łoże z oknami, osobny tłumik
  function karabin() {
    const k = new Model(), m = new Model(), z = new Model();
    // łoże: sześć okien na wylot, w środku ciemna rura
    const O = []; for (let i = 0; i < 6; i++) O.push([[0.1525 + i * 0.0235, 0.0105], [0.1650 + i * 0.0235, 0.0105], [0.1650 + i * 0.0235, 0.0370], [0.1525 + i * 0.0235, 0.0370]]);
    k.prof([[0.1185, 0.0520], [0.3130, 0.0500], [0.3300, 0.0420], [0.3380, 0.0240], [0.3380, 0.0020], [0.3180, -0.0050], [0.1185, -0.0050]], 0.0470, LAK, { f: 0.0026, r: 0.0010, otwory: O, ro: 0.0022 });
    k.prof([[0.1200, -0.0040], [0.3220, -0.0040], [0.3120, -0.0160], [0.2920, -0.0205], [0.1360, -0.0215], [0.1200, -0.0150]], 0.0400, BRA, { f: 0.0060, r: 0.0010 }); // spód łoża, cieplejszy brąz
    k.klocek(0.224, 0.0235, 0, 0.180, 0.0400, 0.0200, DNO, 0, 0); if (!LEKKO) k.rura([[0.130, 0.0125, CIEJ], [0.320, 0.0125]], 0.0235, CIEJ, { seg: 12 });
    k.prof([[0.3180, 0.0455], [0.3420, 0.0360], [0.3440, 0.0080], [0.3180, 0.0000]], 0.0370, CIE, { f: 0.0030, r: 0.0010 }); // czoło łoża
    // lufa, pierścienie i tłumik płomieni
    k.rura([[0.330, 0.0128, MET], [0.356, 0.0128], [0.358, 0.0092, CIEJ], [0.392, 0.0092], [0.393, 0.0122, MET], [0.404, 0.0122], [0.405, 0.0090, CIEJ], [0.450, 0.0088]], 0.0220, MET); tlumik(k, 0.462, 0.545, 0.0220, 0.0150, CIEJ);
    // komora: rdzeń ze ściętymi krawędziami, na nim płyty; górna ma podłużne wycięcie na rączkę zamka
    k.prof([[0.1170, 0.0550], [-0.0660, 0.0550], [-0.1010, 0.0340], [-0.1060, 0.0040], [0.1170, 0.0040]], 0.0330, LAK, { f: 0.0060, r: 0.0010 });
    k.klocek(0.042, 0.0352, 0, 0.104, 0.0112, 0.0334, DNO, 0, 0); z.klocek(0.030, 0.0352, 0.0163, 0.066, 0.0084, 0.0020, METJ).klocek(0.0680, 0.0352, -0.0163, 0.046, 0.0064, 0.0020, 0x6e6a64); // suwadło widoczne w oknach
    z.klocek(0.0800, 0.0352, -0.0210, 0.0120, 0.0082, 0.0150, CIEJ).klocek(0.0800, 0.0352, -0.0280, 0.0165, 0.0125, 0.0090, BRAC, 0, 0.0022); if (!LEKKO) for (let i = 0; i < 4; i++) z.klocek(0.0745 + i * 0.0037, 0.0352, -0.0328, 0.0016, 0.0110, 0.0014, CIE); // rączka zamka
    // płyty na boku: przednia ze śrubami, środkowa z napisem, tylna z polem na numer
    plyta(k, [[0.1165, 0.0270], [0.0985, 0.0270], [0.0985, 0.0480], [0.1165, 0.0480]], 0.0165, 0.0040, LAKJ);
    plyta(k, [[0.0970, 0.0270], [-0.0980, 0.0270], [-0.0970, 0.0310], [-0.0680, 0.0480], [0.0970, 0.0480]], 0.0165, 0.0036, LAK, { otwory: [[[0.0920, 0.0412], [-0.0060, 0.0412], [-0.0060, 0.0300], [0.0920, 0.0300]]], ro: 0.0020 });
    plyta(k, [[0.1165, 0.0255], [0.1165, 0.0060], [0.0300, 0.0060], [0.0240, 0.0120], [0.0240, 0.0255]], 0.0165, 0.0036, LAK);
    plyta(k, [[0.0225, 0.0255], [0.0225, 0.0120], [0.0165, 0.0060], [-0.1010, 0.0060], [-0.1000, 0.0255]], 0.0165, 0.0042, LAKJ); pole(k, -0.0720, 0.0145, 0.0078, 0.0240, 0.0207, LAKJ);
    obie((s) => { for (const [f, y, x] of [[0.1068, 0.0430, 0.0201], [0.1068, 0.0320, 0.0201], [0.1090, 0.0118, 0.0197], [0.0320, 0.0205, 0.0197], [-0.0870, 0.0160, 0.0203], [-0.0830, 0.0330, 0.0197], [-0.0180, 0.0430, 0.0197], [0.1340, 0.0445, 0.0232], [0.1340, 0.0055, 0.0232], [0.3080, 0.0410, 0.0230]]) k.sruba(f, y, s * x, s, 0.0021); });
    // dolna część z gniazdem magazynka: cieplejszy brąz, wloty, dźwignie
    k.prof([[0.1230, 0.0055], [-0.1120, 0.0055], [-0.1120, -0.0050], [-0.0960, -0.0100], [0.0060, -0.0100], [0.0140, -0.0380], [0.1010, -0.0380], [0.1060, -0.0170]], 0.0350, BRA, { f: 0.0040, r: 0.0010 });
    wloty(k, 0.0400, -0.0165, 0.0176, 5, 0.0102, 0.0140, BRA, 0.0035); k.prof([[0.0100, -0.0330], [0.1045, -0.0330], [0.1030, -0.0405], [0.0120, -0.0405]], 0.0385, CIE, { f: 0.0022, r: 0.0010 }).klocek(0.0580, -0.0402, 0, 0.0560, 0.0012, 0.0250, DNO, 0, 0);
    obie((s) => { k.sruba(0.1140, -0.0010, s * 0.0174, s, 0.0032, METJ).sruba(0.0130, -0.0030, s * 0.0174, s, 0.0024).sruba(-0.1010, -0.0010, s * 0.0174, s, 0.0026); k.klocek(-0.0620, -0.0035, s * 0.0186, 0.0240, 0.0050, 0.0030, METJ, 0.10).kolek(-0.0730, -0.0035, s * 0.0182, 0.0046, MET, 0.0030); });
    szyna(k, -0.0640, 0.3240, 0.0560, 0.0140, CIE);
    if (!LEKKO) { const C = new THREE.CatmullRomCurve3([[0.330, 0.0440], [0.300, 0.0515], [0.255, 0.0500], [0.215, 0.0525], [0.170, 0.0500], [0.126, 0.0480]].map((p) => new THREE.Vector3(-0.0218, p[1], -p[0]))); k.dod(new THREE.TubeGeometry(C, 22, 0.0014, 6), M4(0, 0, 0), 0x15130f); for (const f of [0.285, 0.200]) k.klocek(f, 0.0510, -0.0215, 0.0060, 0.0050, 0.0050, CIEJ); } // przewód wzdłuż łoża
    pokrywa(k, -0.0660, 0.0550, -0.1010, 0.0340, 0.0200, LAKJ, LAK); grzbiet(k, -0.1150, -0.2950, 0.0278, 0.0150, LAKJ); chwyt(k, CIE, CIEJ);
    // kolba: kanciasta, z wybraniem i gumową stopką
    k.prof([[-0.0980, 0.0290], [-0.1500, 0.0270], [-0.3000, 0.0270], [-0.3120, 0.0230], [-0.3160, -0.0760], [-0.3000, -0.0800], [-0.2700, -0.0560], [-0.1900, -0.0100], [-0.1000, -0.0030]], 0.0290, LAK, { f: 0.0060, r: 0.0010, otwory: [[[-0.2000, -0.0020], [-0.2850, -0.0020], [-0.2900, -0.0480]]], ro: 0.0030 }); plyta(k, [[-0.1300, 0.0230], [-0.2920, 0.0230], [-0.2920, 0.0060], [-0.1300, 0.0060]], 0.0142, 0.0020, BRA); obie((s) => k.sruba(-0.1400, 0.0145, s * 0.0156, s, 0.0026).sruba(-0.2820, 0.0145, s * 0.0156, s, 0.0026));
    k.prof([[-0.3130, 0.0280], [-0.3260, 0.0240], [-0.3300, -0.0740], [-0.3150, -0.0800]], 0.0360, 0x171614, { r: 0.0020, f: 0.0030 }); if (!LEKKO) for (let i = 0; i < 8; i++) k.klocek(-0.3285, 0.0160 - i * 0.0115, 0, 0.0040, 0.0050, 0.0300, 0x232120);
    // magazynek: ciemny, pochylony do przodu, przetłoczenia i jaśniejsza obdrapana stopka
    m.prof([[0.0270, 0.0040], [0.0880, 0.0040], [0.0905, -0.0480, 0.03], [0.1120, -0.1640], [0.0530, -0.1700], [0.0300, -0.0560, 0.03]], 0.0230, CIE, { f: 0.0035, r: 0.0010 });
    obie((s) => { for (let i = 0; i < 6; i++) { const y = -0.0560 - i * 0.0165, d = (-y - 0.05) * 0.19; m.prof([[0.0520 + d, y], [0.0830 + d, y + 0.0060], [0.0830 + d, y + 0.0020], [0.0520 + d, y - 0.0040]], 0.0018, CIEJ, { x: s * 0.0117, r: 0.0008, f: 0.0006 }); } m.prof([[0.0410, -0.0480], [0.0440, -0.0480], [0.0660, -0.1580], [0.0630, -0.1580]], 0.0016, CIEJ, { x: s * 0.0116, r: 0.0006, f: 0.0005 }); });
    m.prof([[0.0500, -0.1640], [0.1150, -0.1580], [0.1210, -0.1660], [0.1190, -0.1760], [0.0520, -0.1820], [0.0470, -0.1760]], 0.0300, 0x8a7a58, { f: 0.0030, r: 0.0010 }).klocek(0.0850, -0.1700, 0, 0.0400, 0.0050, 0.0312, BRA, -0.09); m.rura([[0.076, 0], [0.072, 0.0030, 0x9a6a3c], [0.066, 0.0045], [0.046, 0.0046, 0xc09a48], [0.045, 0]], 0.0045, 0xc09a48, { seg: 10 });
    return { korpus: [k.geo(), 'lakier'], magazynek: [m.geo(), 'lakier'], zamek: [z.geo(), 'stal'] };
  }
  // celownik: masywny, kanciasty kaptur ze śrubami; okienko SZ (połowa szerokości, połowa wysokości, położenie) na osi OPT
  const OPT = 0.0985, SZ = { w: 0.0165, h: 0.0136, z: 0.012 };
  function kolimator() {
    const k = new Model(), w = SZ.w, h = SZ.h, yd = OPT - h, yg = OPT + h, C = 0x4a4033, CJ = 0x5a4e3c;
    // podstawa z zaciskiem na szynie i pokrętłem
    k.klocek(0.004, 0.0665, 0, 0.0560, 0.0085, 0.0270, CIE).klocek(0.004, 0.0735, 0, 0.0500, 0.0080, 0.0310, C); obie((s) => k.klocek(-0.0080, 0.0650, s * 0.0150, 0.0160, 0.0090, 0.0044, CIEJ)); k.klocek(0.004, (yd + 0.0765) / 2, 0, 0.0460, Math.max(0.002, yd - 0.0765), 0.0355, C, 0, 0.0008);
    // ściany kaptura: z boku pięciokąt ze ściętym przodem
    const B = [[-0.0210, 0.0790], [0.0260, 0.0790], [0.0310, 0.0900], [0.0230, yg + 0.0024], [-0.0110, yg + 0.0024], [-0.0210, yg - 0.0040]]; obie((s) => { k.prof(B, 0.0030, C, { x: s * (w + 0.0015), f: 0.0009, r: 0.0010 }); k.prof([[-0.0150, 0.0835], [0.0010, 0.0835], [0.0010, 0.1080], [-0.0090, 0.1080], [-0.0150, 0.1030]], 0.0012, CJ, { x: s * (w + 0.0032), f: 0.0005, r: 0.0008 }); k.prof([[0.0045, 0.0835], [0.0235, 0.0835], [0.0270, 0.0905], [0.0215, 0.1080], [0.0045, 0.1080]], 0.0010, C, { x: s * (w + 0.0032), f: 0.0005, r: 0.0008 }); for (const [f, y] of [[-0.0118, 0.0868], [-0.0118, 0.1010], [0.0195, 0.0868], [0.0180, 0.1048]]) k.sruba(f, y, s * (w + 0.0036), s, 0.0014, METJ); });
    k.prof([[0.0225, yg], [0.0225, yg + 0.0026], [-0.0115, yg + 0.0026], [-0.0115, yg]], w * 2 + 0.0030, C, { f: 0.0008, r: 0.0005 }).klocek(0.0060, yg + 0.0027, 0, 0.0200, 0.0012, 0.0200, CJ); // daszek
    if (!LEKKO) { k.klocek(-0.0205, 0.0790, 0, 0.0040, 0.0070, 0.0260, CIEJ); obie((s) => k.kolekZ(-0.0228, 0.0790, s * 0.0075, 0.0022, 0x141210)); }
    k.dod(new THREE.CylinderGeometry(0.0058, 0.0064, 0.0050, 14), M4(-0.0225, 0.0735, -0.0060, 0, 0, Math.PI / 2), CIEJ, 0.5);
    return k.geo('kolimator');
  }

  function pistolet() {
    // --- zamek: ścięty u góry, nacięcia z tyłu i z przodu, okno wyrzutowe z prawej
    const z = new Model(), k = new Model(), m = new Model();
    z.prof([[-0.036, 0.0475], [0.151, 0.0475], [0.1555, 0.0525], [0.1555, 0.069], [0.149, 0.0772], [-0.031, 0.0772], [-0.0372, 0.0705]], 0.0252, STAL, { f: 0.0032, sf: 2 });
    obie((s) => { for (let i = 0; i < 8; i++) z.klocek(-0.0285 + i * 0.0038, 0.0608, s * 0.01255, 0.0019, 0.0215, 0.0012, 0x4a4741, -0.16); for (let i = 0; i < 6; i++) z.klocek(0.117 + i * 0.0038, 0.0608, s * 0.01255, 0.0019, 0.0215, 0.0012, 0x4a4741, -0.16); z.klocek(0.052, 0.0518, s * 0.01262, 0.132, 0.0011, 0.0007, 0x17181a); });
    z.klocek(0.046, 0.0686, 0.0074, 0.034, 0.0176, 0.0106, 0x8b9096).klocek(0.046, 0.0590, 0.0122, 0.036, 0.0018, 0.0013, 0x111213).klocek(0.0625, 0.0675, 0.0124, 0.0022, 0.0170, 0.0011, 0x111213); // komora w oknie wyrzutowym
    obie((s) => { z.prof([[0.0960, 0.0560], [0.1130, 0.0560], [0.1130, 0.0700], [0.1010, 0.0700]], 0.0012, 0x3c3934, { x: s * 0.0128, r: 0.0008, f: 0.0004 }); });
    // przyrządy: szczerbinka i muszka, trzy białe kropki
    z.klocek(-0.0225, 0.0786, 0, 0.0105, 0.0032, 0.0215, 0x151618); obie((s) => z.klocek(-0.0225, 0.0815, s * 0.0068, 0.0082, 0.0044, 0.0078, 0x151618).kolekZ(-0.0268, 0.0818, s * 0.0062, 0.0011, 0xe8ece8)); z.klocek(0.1435, 0.0803, 0, 0.0075, 0.0068, 0.0036, 0x151618).kolekZ(0.1396, 0.0818, 0, 0.0011, 0xe8ece8);
    // lufa i żerdź pod nią
    k.rura([[0.146, 0.0078, STALJ], [0.1595, 0.0078], [0.1605, 0.0070], [0.1605, 0.0048, CZ], [0.150, 0.0046], [0.150, 0]], 0.0628, STALJ); z.rura([[0.150, 0.0042, 0x3a3d42], [0.1568, 0.0042], [0.1572, 0.0030], [0.1572, 0]], 0.0516, STAL, { seg: 14 });
    // --- szkielet z tworzywa: osłona z szyną, kabłąk, chwyt z ogonem
    k.prof([[-0.038, 0.0478], [0.150, 0.0478], [0.150, 0.036], [0.146, 0.0315], [0.076, 0.0315], [0.066, 0.0290], [-0.026, 0.028]], 0.0242, LAK, { f: 0.0022 });
    for (let i = 0; i < 4; i++) k.klocek(0.094 + i * 0.0125, 0.0313, 0, 0.0074, 0.0036, 0.0208, CIEJ); k.klocek(0.066, 0.0452, -0.0125, 0.03, 0.0028, 0.0024, 0x4a4741).klocek(0.012, 0.0432, -0.0128, 0.021, 0.0052, 0.0026, STALJ).klocek(0.0025, 0.0445, -0.0136, 0.0036, 0.0076, 0.0032, STALJ).kolek(0.071, 0.0405, -0.0125, 0.0026, STALJ, 0.0016).kolek(0.030, 0.0375, 0.0122, 0.0018, 0x55595e).kolek(0.030, 0.0375, -0.0122, 0.0018, 0x55595e).kolek(-0.018, 0.0360, 0.0122, 0.0018, 0x55595e);
    k.prof([[0.086, 0.0325], [0.0865, 0.008], [0.076, -0.0045], [0.030, -0.0052], [0.010, -0.002], [0.012, 0.0325]], 0.0122, LAK, { r: 0.007, f: 0.0014, otwory: [[[0.0815, 0.0302], [0.0818, 0.010], [0.073, 0.0004], [0.031, -0.0002], [0.0205, 0.006], [0.0225, 0.0302]]], ro: 0.006 }); // kabłąk
    k.prof([[0.0435, 0.031], [0.0485, 0.031], [0.0470, 0.0195], [0.0510, 0.0068], [0.0474, 0.0058], [0.0420, 0.0190]], 0.0068, 0x33363b, { r: 0.0018, f: 0.0009 }); // spust
    k.prof([[-0.0345, 0.0475], [-0.0485, 0.0452, 0.002], [-0.0465, 0.0415, 0.002], [-0.0350, 0.0345, 0.006], [-0.0290, 0.0200, 0.01], [-0.0325, -0.010, 0.02], [-0.0400, -0.0535, 0.003], [0.0030, -0.0580, 0.003], [0.0050, -0.034, 0.01], [0.0120, -0.006, 0.01], [0.0215, 0.013, 0.008], [0.0215, 0.0475]], 0.0282, LAK, { f: 0.0058, sf: 3, seg: 5, kat: 0.8 });
    // karbowane okładziny
    obie((s) => { k.prof([[-0.0245, 0.0260], [0.0135, 0.0210], [0.0085, -0.004], [0.0005, -0.026], [-0.0005, -0.0465], [-0.0330, -0.0440], [-0.0265, -0.008], [-0.0230, 0.012]], 0.0016, BRAC, { r: 0.004, f: 0.0005, x: s * 0.0141 }); for (let i = 0; i < 17; i++) for (let j = 0; j < 7; j++) { const y = 0.0195 - i * 0.0038, p = (0.0195 - y) / 0.064, a = -0.0225 - p * 0.0085, b = 0.0115 - p * 0.0125, f = a + ((b - a) * (j + (i % 2) * 0.5 + 0.25)) / 7.2; k.dod(PUNKT, M4(s * 0.01485, y, -f, 0.785), 0x3d2b1c); } k.sruba(-0.0230, 0.0170, s * 0.0146, s, 0.0021).sruba(-0.0120, -0.0400, s * 0.0146, s, 0.0021); });
    k.prof([[0.0085, -0.0562], [-0.0410, -0.0512], [-0.0415, -0.0565], [0.0085, -0.0615]], 0.0298, POL, { f: 0.001, r: 0.0015 });
    // --- latarka taktyczna na szynie
    k.prof([[0.0930, 0.0305], [0.1330, 0.0305], [0.1375, 0.0255], [0.1375, 0.0125], [0.1330, 0.0080], [0.0985, 0.0080], [0.0930, 0.0140]], 0.0236, 0x202226, { f: 0.0028, sf: 2 }); k.rura([[0.134, 0.0096, 0x2c2f33], [0.1455, 0.0104], [0.1470, 0.0098], [0.1470, 0.0082, 0x8f98a0], [0.1430, 0.0078, 0xc8d4dc], [0.1430, 0]], 0.0190, 0x2c2f33); obie((s) => k.klocek(0.094, 0.0190, s * 0.0085, 0.0052, 0.0090, 0.0060, 0x4a4741));
    // --- magazynek ze stopką
    m.prof([[-0.0265, 0.034], [0.0150, 0.030], [0.0005, -0.056], [-0.0370, -0.052]], 0.0196, CIEJ, { f: 0.002 }); for (let i = 0; i < 6; i++) m.kolek(-0.012 - i * 0.0014, 0.02 - i * 0.010, 0.0099, 0.0014, CZ, 0.0004); m.prof([[-0.0415, -0.0565], [0.0095, -0.0618], [0.0100, -0.0690], [-0.0420, -0.0640]], 0.0302, POL, { f: 0.0022, r: 0.002 }).klocek(-0.0165, -0.0628, 0, 0.0320, 0.0014, 0.0308, 0x33363b, 0.10); m.rura([[0.022, 0], [0.018, 0.0032, 0x9a6a3c], [0.012, 0.0045], [-0.010, 0.0046, 0xc09a48], [-0.011, 0]], 0.0345, 0xc09a48, { seg: 10 });
    return { korpus: [k.geo(), 'lakier'], zamek: [z.geo(), 'stal'], magazynek: [m.geo(), 'lakier'] };
  }
  let PUNKT = null; // drobny ostrosłup karbowania

  // wspólny chwyt pistoletowy i spust długiej broni (te same miejsca co w karabinie, żeby pasowały dłonie)
  function chwyt(k, kol, jas) {
    kol = kol || POL; jas = jas || POLJ;
    k.prof([[-0.070, -0.005], [-0.124, -0.005], [-0.126, -0.020, 0.008], [-0.112, -0.034, 0.012], [-0.123, -0.080, 0.02], [-0.138, -0.118, 0.004], [-0.100, -0.128, 0.004], [-0.090, -0.098, 0.012], [-0.081, -0.060, 0.01], [-0.066, -0.028, 0.008]], 0.0275, kol, { f: 0.0055, sf: 3, seg: 5, kat: 0.8 });
    obie((s) => { for (let i = 0; i < 9; i++) k.klocek(-0.1005 - i * 0.0027, -0.046 - i * 0.0072, s * 0.0137, 0.022, 0.0030, 0.0014, jas, 0.3); });
    k.prof([[-0.012, -0.006], [-0.014, -0.030], [-0.026, -0.0405], [-0.060, -0.0405], [-0.072, -0.030], [-0.072, -0.006]], 0.011, POL, { r: 0.007, f: 0.0012, otwory: [[[-0.017, -0.009], [-0.0185, -0.028], [-0.028, -0.036], [-0.058, -0.036], [-0.067, -0.028], [-0.067, -0.009]]], ro: 0.006 }); k.prof([[-0.040, -0.008], [-0.045, -0.008], [-0.0445, -0.020], [-0.040, -0.031], [-0.0365, -0.0305], [-0.0395, -0.019]], 0.0068, STALJ, { r: 0.0018, f: 0.0008 });
  }
  function szyna(k, a, b, y, w, kol) { w = w || 0.0155; kol = kol || CIE; k.klocek((a + b) / 2, y, 0, Math.abs(b - a), 0.0044, w, kol); const n = Math.floor(Math.abs(b - a) / 0.0102); if (LEKKO) k.klocek((a + b) / 2, y + 0.0032, 0, Math.abs(b - a), 0.0034, w + 0.0052, kol); else for (let i = 0; i < n; i++) k.klocek(a + (i + 0.5) * 0.0102, y + 0.0038, 0, 0.0056, 0.0046, w + 0.0052, kol, 0, 0.0009); }

  function strzelba() {
    const k = new Model(), c = new Model(), RED = 0x8f2418, ZL = 0xa8823a, ST = 0x3a362f;
    k.prof([[0.105, 0.052], [-0.076, 0.052], [-0.106, 0.036], [-0.110, 0.004], [-0.100, -0.012], [0.080, -0.014], [0.105, -0.006]], 0.0330, ST, { f: 0.0050, r: 0.0010 }); // komora zamkowa z płytami
    plyta(k, [[0.1010, 0.0180], [0.1010, -0.0040], [0.0800, -0.0110], [-0.0960, -0.0090], [-0.1040, 0.0040], [-0.1030, 0.0180]], 0.0165, 0.0026, BRA); plyta(k, [[0.1010, 0.0195], [-0.1020, 0.0195], [-0.1000, 0.0330], [-0.0740, 0.0460], [0.1010, 0.0460]], 0.0165, 0.0024, ST);
    k.rura([[0.10, 0.0132, CIEJ], [0.515, 0.0116], [0.517, 0.0128, MET], [0.548, 0.0128], [0.550, 0.0118], [0.550, 0.0092, CZ], [0.530, 0.0090], [0.530, 0]], 0.0305, CIEJ).rura([[0.10, 0.0136, CIEJ], [0.470, 0.0136], [0.471, 0.0150, MET], [0.500, 0.0150], [0.504, 0.0120], [0.504, 0]], 0.0005, CIEJ);
    k.prof([[0.452, 0.047], [0.466, 0.047], [0.466, -0.017], [0.452, -0.017]], 0.020, CIEJ, { f: 0.002 }); // obejma lufy z magazynkiem
    k.klocek(0.532, 0.0470, 0, 0.022, 0.012, 0.0070, 0x202226).klocek(0.532, 0.0645, 0, 0.0060, 0.026, 0.0026, 0x202226).klocek(0.5285, 0.0775, 0, 0.0030, 0.0046, 0.0030, 0xe8502a); szyna(k, -0.072, 0.098, 0.0535, 0.0140, CIE); // muszka i szyna
    k.klocek(-0.066, 0.0605, 0, 0.026, 0.0080, 0.0200, 0x1f2124).klocek(-0.066, 0.0665, 0, 0.0080, 0.0050, 0.0090, 0x1f2124); obie((s) => k.klocek(-0.066, 0.0700, s * 0.0125, 0.012, 0.018, 0.0022, 0x26282b)); k.dod(new THREE.TorusGeometry(0.0092, 0.0016, 8, 28), M4(0, 0.0800, 0.066), 0x141517); // celownik przeziernikowy: pierścień między osłonami
    k.klocek(0.012, 0.030, 0.0186, 0.070, 0.0205, 0.0016, 0x0e0f10).klocek(0.012, 0.030, 0.0180, 0.052, 0.0150, 0.0024, 0x7d8288).klocek(0.030, -0.0142, 0, 0.066, 0.0014, 0.0205, 0x0c0d0e);
    // ładownica z nabojami na lewym boku
    k.klocek(0.004, 0.018, -0.0212, 0.104, 0.030, 0.0046, POL); for (let i = 0; i < 5; i++) { const f = 0.042 - i * 0.0205, g1 = new THREE.CylinderGeometry(0.0088, 0.0088, 0.042, 14), g2 = new THREE.CylinderGeometry(0.0093, 0.0093, 0.014, 14); k.dod(g1, M4(-0.0305, 0.026, -f), RED); k.dod(g2, M4(-0.0305, -0.001, -f), ZL); }
    pokrywa(k, -0.0780, 0.0510, -0.1060, 0.0360, 0.0200, ST); chwyt(k, BRAC, BRA);
    // osłona lufy: blacha z podłużnymi otworami
    { const O = []; for (let i = 0; i < 6; i++) O.push([[0.1300 + i * 0.0520, 0.0350], [0.1640 + i * 0.0520, 0.0350], [0.1640 + i * 0.0520, 0.0412], [0.1300 + i * 0.0520, 0.0412]]); k.prof([[0.110, 0.0270], [0.440, 0.0270], [0.440, 0.0430], [0.434, 0.0465], [0.110, 0.0465]], 0.0290, ST, { f: 0.0030, r: 0.0010, otwory: O, ro: 0.0026 }); }
    wloty(k, 0.0560, 0.0040, 0.0190, 4, 0.0095, 0.0120, BRA, 0.0030); obie((s) => { for (const [f, y] of [[-0.0930, 0.0050], [-0.0900, 0.0290], [0.0930, 0.0400], [-0.0560, 0.0420]]) k.sruba(f, y, s * 0.0187, s, 0.0023); });
    // kolba szkieletowa
    k.rura([[-0.300, 0.0140, CIEJ], [-0.112, 0.0140]], 0.0185, CIEJ).prof([[-0.200, 0.035], [-0.318, 0.037], [-0.330, 0.033], [-0.334, -0.080], [-0.322, -0.090], [-0.296, -0.086], [-0.262, -0.022], [-0.200, 0.000]], 0.032, BRA, { r: 0.0010, f: 0.0060, otwory: [[[-0.262, 0.004], [-0.300, 0.004], [-0.304, -0.050]]], ro: 0.004 }).prof([[-0.331, 0.034], [-0.345, 0.030], [-0.348, -0.080], [-0.333, -0.088]], 0.034, 0x101112, { r: 0.004, f: 0.003 }); for (let i = 0; i < 9; i++) k.klocek(-0.3455, 0.020 - i * 0.0125, 0, 0.004, 0.0052, 0.030, 0x1d1e21);
    // czółenko: rowkowana osłona, chodzi razem z lewą dłonią
    c.prof([[0.118, 0.018], [0.282, 0.018], [0.290, 0.012], [0.290, -0.018], [0.280, -0.0265], [0.120, -0.0265], [0.110, -0.018], [0.110, 0.012]], 0.0455, BRA, { f: 0.0090, r: 0.0010 }); for (let i = 0; i < 13; i++) { const f = 0.126 + i * 0.0122; obie((s) => c.klocek(f, -0.004, s * 0.0222, 0.0058, 0.026, 0.0030, BRAC)); c.klocek(f, -0.0258, 0, 0.0058, 0.0030, 0.026, BRAC); } obie((s) => c.klocek(0.09, 0.004, s * 0.0125, 0.05, 0.007, 0.0028, METJ));
    return { korpus: [k.geo(), 'lakier'], czolenko: [c.geo(), 'lakier'] };
  }

  // pistolet maszynowy „Osa”: grafitowy korpus, żółte znaki, gruby okrągły tłumik, kolba z prętów
  function pm() {
    const k = new Model(), m = new Model(), z = new Model(), G = 0x3f3b2d, GJ = 0x4b4634, ZO = 0x9a6d1c;
    k.prof([[0.110, 0.0545], [-0.066, 0.0545], [-0.098, 0.0360], [-0.104, 0.0120], [-0.098, -0.0020], [0.026, -0.0080], [0.030, -0.0300], [0.086, -0.0300], [0.092, -0.0040], [0.110, 0.0000]], 0.0330, G, { f: 0.0050, r: 0.0010 });
    plyta(k, [[0.1070, 0.0280], [-0.0940, 0.0280], [-0.0930, 0.0340], [-0.0640, 0.0480], [0.1070, 0.0480]], 0.0165, 0.0034, G, { otwory: [[[0.0980, 0.0420], [0.0240, 0.0420], [0.0240, 0.0320], [0.0980, 0.0320]]], ro: 0.0018 });
    plyta(k, [[0.1070, 0.0265], [0.1070, 0.0030], [0.0980, -0.0020], [-0.0920, 0.0010], [-0.0980, 0.0120], [-0.0960, 0.0265]], 0.0165, 0.0038, GJ); pole(k, -0.0500, 0.0200, 0.0135, 0.0255, 0.0203, GJ);
    k.klocek(0.061, 0.0370, 0, 0.078, 0.0100, 0.0334, DNO, 0, 0); z.klocek(0.054, 0.0370, 0.0163, 0.050, 0.0078, 0.0020, METJ).klocek(0.066, 0.0370, -0.0163, 0.034, 0.0060, 0.0020, MET).klocek(0.0860, 0.0370, -0.0205, 0.0080, 0.0070, 0.0100, CIEJ).klocek(0.0860, 0.0370, -0.0265, 0.0120, 0.0120, 0.0060, ZO, 0, 0.0018);
    wloty(k, 0.0380, -0.0165, 0.0168, 4, 0.0100, 0.0130, G, 0.0030); obie((s) => { for (const [f, y] of [[-0.0820, 0.0160], [0.0980, 0.0130], [0.0380, 0.0090], [-0.0780, 0.0340], [0.0060, 0.0430]]) k.sruba(f, y, s * 0.0198, s, 0.0021); k.klocek(-0.0600, 0.0045, s * 0.0212, 0.0220, 0.0048, 0.0028, METJ, 0.1); });
    // osłona lufy z pięcioma skośnymi oknami, w środku rura
    const O = []; for (let i = 0; i < 5; i++) O.push([[0.1300 + i * 0.0325, 0.0140], [0.1480 + i * 0.0325, 0.0140], [0.1530 + i * 0.0325, 0.0375], [0.1350 + i * 0.0325, 0.0375]]);
    k.prof([[0.1110, 0.0530], [0.2900, 0.0510], [0.3020, 0.0430], [0.3040, 0.0040], [0.2900, -0.0060], [0.1110, -0.0070]], 0.0400, CIE, { f: 0.0024, r: 0.0010, otwory: O, ro: 0.0025 }).klocek(0.205, 0.0250, 0, 0.170, 0.0360, 0.0150, DNO, 0, 0).prof([[0.1110, -0.0040], [0.2880, -0.0040], [0.2780, -0.0150], [0.1160, -0.0165]], 0.0350, GJ, { f: 0.0050, r: 0.0010 });
    if (!LEKKO) k.rura([[0.120, 0.0115, MET], [0.298, 0.0115]], 0.0260, MET, { seg: 14 }); for (let i = 0; i < 9; i++) k.klocek(0.1300 + i * 0.0165, -0.0160, 0, 0.0070, 0.0032, 0.0220, CIEJ);
    obie((s) => { k.sruba(0.1200, 0.0440, s * 0.0197, s, 0.0021).sruba(0.2920, 0.0440, s * 0.0197, s, 0.0021).sruba(0.1200, 0.0010, s * 0.0197, s, 0.0021); k.klocek(0.2100, 0.0045, s * 0.0200, 0.1500, 0.0028, 0.0020, ZO); });
    k.rura([[0.300, 0.0098, MET], [0.322, 0.0098], [0.323, 0.0140, CIEJ], [0.334, 0.0162], [0.352, 0.0162], [0.353, 0.0150, CIE], [0.357, 0.0150], [0.358, 0.0162, CIEJ], [0.424, 0.0162], [0.425, 0.0150, CIE], [0.429, 0.0150], [0.430, 0.0162, CIEJ], [0.434, 0.0154], [0.436, 0.0140], [0.436, 0.0062, DNO], [0.42, 0.0060], [0.42, 0]], 0.026, CIEJ);
    if (!LEKKO) for (let r = 0; r < 8; r++) { const a = r * 0.7854 + 0.39, g = kostka(0.0042, 0.0012, 0.0440, 0); k.dod(g, new THREE.Matrix4().makeRotationZ(-a).setPosition(Math.sin(a) * 0.0160, 0.026 + Math.cos(a) * 0.0160, -0.391), DNO); }
    szyna(k, -0.0620, 0.2900, 0.0560, 0.0140, CIE);
    k.klocek(0.272, 0.0645, 0, 0.026, 0.0060, 0.0150, CIEJ).klocek(0.262, 0.0680, 0, 0.006, 0.0040, 0.0100, CIEJ); // muszka złożona na szynie: nie wchodzi w okienko celownika
    pokrywa(k, -0.0660, 0.0545, -0.0980, 0.0360, 0.0200, GJ, G); chwyt(k, CIE, CIEJ);
    // składana kolba z prętów
    obie((s) => { k.dod(new THREE.CylinderGeometry(0.0040, 0.0040, 0.205, 10), M4(s * 0.0150, 0.0250, 0.212, Math.PI / 2), MET, 0.2); }); k.klocek(-0.106, 0.0230, 0, 0.014, 0.030, 0.038, CIEJ).prof([[-0.308, 0.040], [-0.322, 0.036], [-0.326, -0.056], [-0.314, -0.066], [-0.302, -0.060], [-0.300, 0.034]], 0.034, G, { r: 0.002, f: 0.0035 }); if (!LEKKO) for (let i = 0; i < 7; i++) k.klocek(-0.3245, 0.026 - i * 0.0125, 0, 0.004, 0.0052, 0.028, 0x1d1b19);
    // magazynek: smukły, lekko zakrzywiony, z okienkami i żółtą stopką
    m.prof([[0.036, -0.004], [0.080, -0.004], [0.082, -0.070, 0.05], [0.092, -0.168], [0.049, -0.174], [0.038, -0.074, 0.05]], 0.0215, CIE, { f: 0.0030, r: 0.0010 }); obie((s) => { for (let i = 0; i < 6; i++) m.klocek(0.0590 + i * i * 0.0003, -0.050 - i * 0.018, s * 0.0106, 0.0100, 0.0042, 0.0010, DNO).klocek(0.0730 + i * i * 0.0003, -0.050 - i * 0.018, s * 0.0106, 0.0110, 0.0024, 0.0014, CIEJ); }); m.klocek(0.0705, -0.1735, 0, 0.050, 0.0085, 0.0262, ZO, -0.14); m.rura([[0.076, 0], [0.072, 0.0030, 0x9a6a3c], [0.066, 0.0045], [0.046, 0.0046, 0xc09a48], [0.045, 0]], 0.0005, 0xc09a48, { seg: 10 });
    return { korpus: [k.geo(), 'lakier'], magazynek: [m.geo(), 'lakier'], zamek: [z.geo(), 'stal'] };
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
  const TW = { karabin, pistolet, strzelba, pm, molotow }, PAM = {};
  // prosty = bryła dla botów: mniej trójkątów, bez śrub i drobiazgów
  GRA.modelWlasny = (n, prosty) => {
    const id = n + (prosty ? 'p' : ''); if (PAM[id]) return PAM[id]; if (!PUNKT) { PUNKT = new THREE.ConeGeometry(0.00165, 0.0014, 4, 1); PUNKT.rotateZ(-Math.PI / 2); }
    LEKKO = !!prosty; Model.id = n; try { PAM[id] = n === 'kolimator' ? { a: [kolimator(), 'lakier'] } : TW[n](); } finally { LEKKO = false; } return PAM[id];
  };
  // kształt broni w dwóch liczbach: test sprawdza, czy mapa zużycia powstała z tych samych modeli
  GRA.odciskBroni = (n) => { const q = GRA.modelWlasny(n); let i = 0, s = 0; for (const k in q) { const a = q[k][0].attributes.position.array; for (let j = 0; j < a.length; j += 3) s += Math.abs(a[j]) + 3 * a[j + 1] + 7 * a[j + 2]; i += a.length / 9; } return [i, Math.round(s * 100) / 100]; };
  GRA.wygladz = wygladz; GRA.ksztaltR = ksztalt; GRA.ModelBroni = Model; GRA.MAPA_BRONI = MAPA; GRA.CELOWNIK = { OPT, SZ };
  GRA.bronCzesci = { TW, chwyt, szyna, obie, M4, plyta, wloty, pole, pokrywa, grzbiet, tlumik, kostka, lekko: () => LEKKO, B: { LAK, LAKJ, BRA, BRAC, CIE, CIEJ, MET, METJ, DNO } }; // korzysta z tego arsenal.js
})(window);
