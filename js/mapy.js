// BUDOWA MAP: narzędzia do składania plansz z brył. Ten sam opis zasila kolizje, boty, minimapę i grafikę.
// Połowę mapy pisze się raz, a druga powstaje przez odbicie ('lustro') albo obrót o 180 stopni ('obrot') - żadna drużyna nie ma lepiej.
(function (G) {
  'use strict';
  const GRA = G.GRA;

  class Budowa {
    constructor(dno) { this.bryly = []; this.ksztalty = []; this.punkty = []; this.szyby = []; this.zapasy = []; this.grupy = []; this.dno = dno || 0; this.T = null; }
    oba(tryb, f) { this.T = null; f(1); this.T = tryb; f(-1); this.T = null; return this; }
    // Prostopadłościan od (x0,y0,z0) do (x1,y1,z1)
    b(x0, y0, z0, x1, y1, z1, mat, o) {
      o = o || {}; if (this.T) { x0 = -x0; x1 = -x1; if (this.T === 'obrot') { z0 = -z0; z1 = -z1; } }
      const p = { x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), mat };
      if (o.kolizja !== false) this.bryly.push(Object.assign({}, p, { ruch: o.ruch, kule: o.kule, wzrok: o.wzrok, mapka: o.mapka, bezBotow: o.bezBotow, kr: this._kr }));
      if (o.widok !== false) this.ksztalty.push(Object.assign({ typ: 'box', kolor: o.kolor, uv: o.uv, spod: o.spod, kr: this._kr }, p));
      return this;
    }
    // Prostopadłościan od środka: x,z środek, y spód, szer, wys, głęb
    c(x, y, z, w, h, d, mat, o) { return this.b(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, mat, o); }
    k(typ, dane) { // sam wygląd, bez kolizji
      const q = Object.assign({ typ }, dane), T = this.T;
      if (T) {
        const ob = T === 'obrot', zam = (a, b) => { if (q[a] !== undefined) { const t = -q[a]; q[a] = -q[b]; q[b] = t; } };
        if (q.x !== undefined) q.x = -q.x; zam('x0', 'x1'); if (q.nx !== undefined) q.nx = -q.nx;
        if (ob) { if (q.z !== undefined) q.z = -q.z; zam('z0', 'z1'); if (q.nz !== undefined) q.nz = -q.nz; }
        if (q.zn !== undefined && (ob || q.os === 'z')) q.zn = -q.zn;
        if (typ === 'model' || typ === 'pien' || typ === 'rek') q.ry = ob ? (q.ry || 0) + Math.PI : -(q.ry || 0);
        for (const n of ['a', 'b']) if (Array.isArray(q[n])) q[n] = [-q[n][0], q[n][1], ob ? -q[n][2] : q[n][2]];
        if (q.p) { q.p = q.p.map(([x, z]) => [-x, ob ? -z : z]); if (!ob) q.p.reverse(); }
      }
      if (this._kr !== undefined) q.kr = this._kr; this.ksztalty.push(q); return this;
    }
    pkt(x, y, z) { const s = this.T ? -1 : 1; this.punkty.push([x * s, y, this.T === 'obrot' ? -z : z]); return this; }
    // Ściana wzdłuż osi 'x' lub 'z' z otworami [[a,b,y0,y1]...] (współrzędne wzdłuż ściany, wysokości od dołu ściany)
    // o.szyby: szyby w oknach; o.kruche: cała ściana z desek do rozwalenia; o.wyrwy [[a,b,wys,mat?,kolor?,grub?]]: zamurowane przejścia, które otwiera wybuch
    sciana(os, a0, a1, c, gr, y, h, mat, otwory, o) {
      if (a0 > a1) [a0, a1] = [a1, a0]; const W = (o && o.wyrwy) || [], okna = otwory || []; if (W.length) otwory = okna.concat(W.map((q) => [q[0], q[1], 0, q[2]]));
      const w = (p, q, y0, y1) => {
        if (q - p < 0.01 || y1 - y0 < 0.01) return;
        if (os === 'x') this.b(p, y0, c - gr / 2, q, y1, c + gr / 2, mat, o); else this.b(c - gr / 2, y0, p, c + gr / 2, y1, q, mat, o);
      };
      let p = a0; if (o && o.kruche) { const T = okna.slice().sort((m, n) => m[0] - n[0]); T.push([a1, a1, 0, 0]); let nad = null; for (const t of T) { const n = Math.max(1, Math.ceil((t[0] - p) / 2.7)), k = (t[0] - p) / n; for (let i = 0; i < n; i++) this.kruche('drewno', () => { w(p + i * k, p + (i + 1) * k, y, y + h); if (!i && nad) w(...nad); }); nad = t[1] > t[0] ? [t[0], t[1], y + t[3], y + h] : null; p = t[1]; } return this; }
      for (const t of (otwory || []).slice().sort((m, n) => m[0] - n[0])) { w(p, t[0], y, y + h); w(t[0], t[1], y, y + t[2]); w(t[0], t[1], y + t[3], y + h); p = t[1]; }
      w(p, a1, y, y + h);
      for (const q of W) this.kruche(q[3] === 'drzwi' || q[3] === 'deski' ? 'drewno' : 'mur', () => { const g = (q[5] || gr - 0.12) / 2, O = { kolor: q[4], uv: q[3] === 'drzwi' ? 'cale' : undefined }, m = q[3] || (mat === 'cegla' ? 'tynk' : 'cegla'); if (os === 'x') this.b(q[0], y, c - g, q[1], y + q[2], c + g, m, O); else this.b(c - g, y, q[0], c + g, y + q[2], q[1], m, O); });
      if (o && o.szyby) for (const t of okna) if (t[2] > 0.3) { const e = 0.006; if (os === 'x') this.szyba(t[0], y + t[2], c - e, t[1], y + t[3], c + e, { rama: 1 }); else this.szyba(c - e, y + t[2], t[0], c + e, y + t[3], t[1], { rama: 1 }); }
      return this;
    }
    // Schody: start (x,z) = środek dolnej krawędzi, kier 'x+','x-','z+','z-'; stopień 0,25 x 0,4 m
    schody(x, z, kier, szer, y0, y1, mat, o) {
      const n = Math.round((y1 - y0) / 0.25), gl = 0.4, s = kier[1] === '+' ? 1 : -1, azur = !!(o && o.azur);
      const ladne = o && o.widok === undefined && (mat === 'stal' || mat === 'deski' || mat === 'beton'); // wygląd: osobne stopnie z belkami, kolizje bez zmian
      if (ladne) { o = Object.assign({}, o, { widok: false }); const D = n * gl * s; this.k('stopnie', { a: [x, y0, z], b: kier[0] === 'x' ? [x + D, y1, z] : [x, y1, z + D], szer, n, mat, kolor: o.kolor, azur }); }
      for (let i = 0; i < n; i++) {
        const a = i * gl * s, b = (i + 1) * gl * s, t = y0 + ((i + 1) * (y1 - y0)) / n, d = azur ? Math.max(y0, t - 0.3) : y0;
        if (kier[0] === 'x') this.b(x + a, d, z - szer / 2, x + b, t, z + szer / 2, mat, o); else this.b(x - szer / 2, d, z + a, x + szer / 2, t, z + b, mat, o);
      }
      return this;
    }
    // Poręcz z prętów: kolizja to cienka ścianka przepuszczająca kule i wzrok
    porecz(x0, z0, x1, z1, y, kolor, mat, h) {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.4)), M = mat || 'metal', H = h || 1;
      this.b(Math.min(x0, x1) - 0.04, y, Math.min(z0, z1) - 0.04, Math.max(x0, x1) + 0.04, y + H, Math.max(z0, z1) + 0.04, M, { widok: false, kule: false, wzrok: false, mapka: false });
      for (const q of [H, H * 0.55]) this.k('pret', { a: [x0, y + q, z0], b: [x1, y + q, z1], r: q === H ? 0.035 : 0.022, mat: M, kolor });
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; this.k('pret', { a: [x, y, z], b: [x, y + H, z], r: 0.028, mat: M, kolor }); }
      return this;
    }
    // Poręcz wzdłuż schodów: a = dół, b = góra (punkty na krawędzi stopni); słupki stoją na stopniach
    poreczSkos(a, b, kolor, mat, dz) { // dz: przesunięcie samej kolizji w bok, gdy schody są wąskie
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.2)), M = mat || 'metal', P = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h, a[2] + (b[2] - a[2]) * t];
      for (const q of [1, 0.55]) this.k('pret', { a: P(0.02, q), b: P(0.98, q), r: q === 1 ? 0.035 : 0.022, mat: M, kolor });
      for (let i = 0; i <= n; i++) { const t = 0.02 + (0.96 * i) / n; this.k('pret', { a: P(t, 0.02), b: P(t, 1), r: 0.028, mat: M, kolor }); }
      const m = Math.max(1, Math.round(L / 0.4)); for (let i = 0; i < m; i++) { const p = P(i / m, 0.1), q = P((i + 1) / m, 1); p[2] += dz || 0; q[2] += dz || 0; this.b(Math.min(p[0], q[0]) - 0.03, Math.min(p[1], q[1]), Math.min(p[2], q[2]) - 0.03, Math.max(p[0], q[0]) + 0.03, q[1], Math.max(p[2], q[2]) + 0.03, M, { widok: false, kule: false, wzrok: false, mapka: false }); }
      return this;
    }
    // Ziemia za granicą mapy, ułożona DOOKOŁA placu gry. Nigdy pod nim: jedna wielka płaszczyzna zakrywała zejścia do podziemi.
    okolica(X0, Z0, X1, Z1, y, mat, R) {
      R = R || 170; for (const [x0, z0, x1, z1] of [[-R, -R, R, Z0], [-R, Z1, R, R], [-R, Z0, X0, Z1], [X1, Z0, R, Z1]]) this.k('podloga', { x0, z0, x1, z1, y, mat }); return this;
    }
    // Blanki (zęby muru) wzdłuż ściany
    blanki(os, a0, a1, c, gr, y, mat, o) {
      if (a0 > a1) [a0, a1] = [a1, a0];
      const n = Math.max(1, Math.round((a1 - a0) / 1.6)), k = (a1 - a0) / n;
      for (let i = 0; i < n; i++) {
        const p = a0 + i * k, q = p + k * 0.6;
        if (os === 'x') this.b(p, y, c - gr / 2, q, y + 0.7, c + gr / 2, mat, o); else this.b(c - gr / 2, y, p, c + gr / 2, y + 0.7, q, mat, o);
      }
      return this;
    }
    skrzynia(x, y, z, r, kolor) { return this.kruche('drewno', () => this.c(x, y, z, r, r, r, 'skrzynia', { uv: 'cale', kolor })); }
    // drewniany mebel: jak c(), ale rozpada się od wybuchu
    mebel(...a) { return this.kruche('drewno', () => this.c(...a)); }
    beczka(x, y, z, kolor) { this.c(x, y, z, 0.7, 1.05, 0.7, 'metal', { widok: false }); return this.k('model', { n: kolor ? 'm_beczka2' : 'm_beczka', x, y, z, h: 1.05, ry: x * 7 + z, kolor }); }
    // Model z dopasowanym prostopadłościanem kolizji
    rzecz(n, x, y, z, w, h, d, o) { o = o || {}; this.c(x, y, z, w, h, d, 'metal', { widok: false, mapka: o.mapka, kule: o.kule }); return this.k('model', { n, x, y, z, w: o.luz ? undefined : w, h, d: o.luz ? undefined : d, ry: 0, kolor: o.kolor }); }
    // skrzynka z zaopatrzeniem (typ: bron, amunicja, granaty, kamizelka); ry = 0: dłuższy bok wzdłuż x, 1: wzdłuż z. Wygląd: js/zapasy.js
    zaop(x, y, z, typ, ry) { const s = this.T ? -1 : 1, zz = this.T === 'obrot' ? -z : z; this.c(x, y, z, ry ? 0.6 : 1.06, 0.58, ry ? 1.06 : 0.6, 'metal', { widok: false, mapka: false }); this.zapasy.push({ x: x * s, y, z: zz, typ, ry: ry ? Math.PI / 2 : 0, pol: this.T ? 1 : 0, nr: this.zapasy.filter((q) => q.typ === typ && q.pol === (this.T ? 1 : 0)).length }); return this; }
    // szyba w oknie: przepuszcza wzrok i kule (pęka), zatrzymuje ruch, dopóki jest cała
    szyba(x0, y0, z0, x1, y1, z1, o) { if (this.T) { x0 = -x0; x1 = -x1; if (this.T === 'obrot') { z0 = -z0; z1 = -z1; } } this.szyby.push(Object.assign({ x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1) }, o)); const s = this.szyby[this.szyby.length - 1]; s.b = { x0: s.x0, y0: s.y0, z0: s.z0, x1: s.x1, y1: s.y1, z1: s.z1, mat: 'szyba', kule: false, wzrok: false, mapka: false }; this.bryly.push(s.b); return this; }
    // autobus z otwartymi drzwiami i wnętrzem: przód w +z, drzwi od strony -x (wymiary: js/rekwizyty.js, REK.autobus)
    autobus(x, z, kolor, nr) {
      const X = 1.35, xi = 1.26, L = 5, F = 0.35, P = 1.6, W = 2.45, N = { widok: false }, NM = { widok: false, mapka: false }, q = (a, y0, b, c, y1, d, m, o) => this.b(x + a, y0, z + b, x + c, y1, z + d, m || 'lakier', o || N), DP = [[-1.15, 0.15], [2.85, 4.15]], pr = [[-4.6, -3.55], [-3.45, -2.4], [-2.3, -1.3], [0.3, 1.45], [1.55, 2.7]], le = [[-4.6, -3.45], [-3.35, -2.2], [-2.1, -0.95], [-0.85, 0.3], [0.4, 1.55], [1.65, 2.8], [2.95, 4.6]];
      q(-X, 0, -L, X, F, L, 'guma'); q(xi, F, -L, X, P, L); q(-X, F, -L, -xi, P, -1.15); q(-X, F, 0.15, -xi, P, 2.85); q(-X, F, 4.15, -xi, P, L); q(-xi, F, L - 0.09, xi, 1.35, L); q(-xi, F, -L, xi, 1.7, -L + 0.09);
      for (const [s, t] of [[-1, [...pr, ...DP].sort((a, b) => a[0] - b[0])], [1, le]]) { let p = -L; for (const [a, b] of [...t, [L, L]]) { if (a - p > 0.01) q(s * X, P, p, s * xi, W, a); p = b; } }
      for (const s of [-1, 1]) { q(s * 1.02, 1.35, L - 0.09, s * xi, 2.5, L); q(s * 0.95, 1.7, -L, s * xi, 2.4, -L + 0.09); } q(-X, W, -L, X, 2.95, L, 'lakier', N);
      for (const [a, b] of pr) this.szyba(x - 1.31, P + 0.02, z + a + 0.02, x - 1.3, W - 0.02, z + b - 0.02); for (const [a, b] of le) this.szyba(x + 1.3, P + 0.02, z + a + 0.02, x + 1.31, W - 0.02, z + b - 0.02); this.szyba(x - 1.0, 1.37, z + 4.955, x + 1.0, 2.48, z + 4.965).szyba(x - 0.93, 1.72, z - 4.965, x + 0.93, 2.38, z - 4.955);
      q(0.68, F, -4.05, xi, 0.85, 2.4, 'tkanina', NM); q(-xi, F, 1.0, -0.68, 0.85, 2.35, 'tkanina', NM); q(-xi, F, -4.05, -0.68, 0.85, -1.8, 'tkanina', NM); q(-xi, F, -4.91, xi, 0.85, -4.3, 'tkanina', NM);
      for (const [s, t] of [[1, [2.15, 1.3, 0.45, -0.4, -1.25, -2.1, -2.95, -3.8]], [-1, [2.1, 1.25, -2.05, -2.9, -3.75]]]) for (const k of t) q(s * 0.7, 0.85, k - 0.3, s * 1.16, 1.36, k - 0.2, 'tkanina', NM);
      q(0.38, F, 2.78, xi, 1.45, 2.84, 'lakier', NM); q(0.36, F, 2.78, 0.4, 1.45, 3.4, 'lakier', NM); q(0.6, F, 3.1, 1.06, 0.85, 3.6, 'tkanina', NM); q(0.2, F, 4.42, xi, 1.21, 4.91, 'lakier', NM); q(-xi, F, 4.62, 0.2, 1.05, 4.91, 'lakier', NM);
      return this.k('rek', { n: 'autobus', x, y: 0, z, ry: 0, kolor, nr });
    }
    pochodnia(x, y, z, nx, nz) { return this.k('pochodnia', { x, y, z, nx, nz }); }
    lampa(x, y, z, r, kolor) { return this.k('lampa', { x, y, z, r: r || 1, kolor: kolor || 0xffc070 }); }
    plot(x0, z0, x1, z1, y0) { return this.b(x0, y0 === undefined ? this.dno : y0, z0, x1, 40, z1, 'kamien', { widok: false, mapka: false, kule: false, wzrok: false }); }
    // Ziemia z dziurami: dziury (schody w dół), pod (sala pod ziemią pod stropem), woda (basen do samego dna)
    ziemia(X0, Z0, X1, Z1, mat, o) {
      const { dziury = [], pod = [], woda = [], sciany = mat, strop = 0.4, podloga = sciany, dnoWody = 'ziemia', kolorPod = 0x9a948c, lite = [], kolor } = o || {}, D = this.dno, ob = (r) => ({ x0: Math.min(r[0], r[2]), z0: Math.min(r[1], r[3]), x1: Math.max(r[0], r[2]), z1: Math.max(r[1], r[3]) });
      const L = [[woda.map(ob), 'w'], [dziury.map(ob), 'd'], [lite.map(ob), 'z'], [pod.map(ob), 'p']], xs = new Set([X0, X1]), zs = new Set([Z0, Z1]);
      for (const [rs] of L) for (const r of rs) { xs.add(r.x0).add(r.x1); zs.add(r.z0).add(r.z1); }
      const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b), nx = X.length - 1, nz = Z.length - 1;
      const typ = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return 'z'; const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; for (const [rs, t] of L) for (const r of rs) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return t; return 'z'; };
      const byl = new Set(), BM = { widok: false, mapka: false };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        if (byl.has(j * nx + i)) continue; const t = typ(i, j); let a = i + 1; while (a < nx && typ(a, j) === t && !byl.has(j * nx + a)) a++;
        let b = j + 1; for (; b < nz; b++) { let ok = true; for (let q = i; q < a; q++) if (typ(q, b) !== t || byl.has(b * nx + q)) ok = false; if (!ok) break; }
        for (let q = j; q < b; q++) for (let p = i; p < a; p++) byl.add(q * nx + p);
        const r = [X[i], Z[j], X[a], Z[b]], pl = (y, m, k) => this.k('podloga', { x0: r[0], z0: r[1], x1: r[2], z1: r[3], y, mat: m, kolor: k });
        if (t === 'z') { this.b(r[0], D, r[1], r[2], 0, r[3], mat, BM); pl(0, mat, kolor); }
        else if (t === 'p') { this.b(r[0], -strop, r[1], r[2], 0, r[3], mat, BM); pl(0, mat); this.b(r[0], -strop, r[1], r[2], -0.012, r[3], sciany, { kolizja: false, spod: true, kolor: kolorPod }); pl(D, podloga, kolorPod); }
        else pl(D, t === 'w' ? dnoWody : podloga, t === 'w' ? 0x7a8078 : kolorPod);
      }
      // okładzina ścian w dołach, tam gdzie sąsiaduje z nimi lita ziemia
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const t = typ(i, j); if (t === 'z') continue; const g = t === 'p' ? -strop : -0.012, e = 0.04, k = { kolizja: false, kolor: kolorPod };
        if (typ(i - 1, j) === 'z' && i > 0) this.b(X[i], D, Z[j], X[i] + e, g, Z[j + 1], sciany, k); if (typ(i + 1, j) === 'z' && i < nx - 1) this.b(X[i + 1] - e, D, Z[j], X[i + 1], g, Z[j + 1], sciany, k);
        if (typ(i, j - 1) === 'z' && j > 0) this.b(X[i], D, Z[j], X[i + 1], g, Z[j] + e, sciany, k); if (typ(i, j + 1) === 'z' && j < nz - 1) this.b(X[i], D, Z[j + 1] - e, X[i + 1], g, Z[j + 1], sciany, k); }
      return this;
    }
  }
  GRA.woda = (m, x, z) => { const w = m.woda, s = w && w.sucho; return !!w && !(s && x > s[0] && x < s[2] && z > s[1] && z < s[3]); }; // czy w tym miejscu jest woda
  GRA.Budowa = Budowa;
  GRA.MAPY = {}; GRA.LISTA_MAP = [];
  GRA.dodajMape = (id, nazwa, opis, f) => { GRA.MAPY[id] = () => { const m = Object.assign({ id, nazwa, opis }, f()); return GRA.domknijMape ? GRA.domknijMape(m) : m; }; if (!GRA.LISTA_MAP.some((q) => q.id === id)) GRA.LISTA_MAP.push({ id, nazwa, opis }); };
})(typeof window !== 'undefined' ? window : globalThis);
