// BUDOWA MAP: narzędzia do składania plansz z brył. Ten sam opis zasila kolizje, boty, minimapę i grafikę.
// Połowę mapy pisze się raz, a druga powstaje przez odbicie ('lustro') albo obrót o 180 stopni ('obrot') - żadna drużyna nie ma lepiej.
(function (G) {
  'use strict';
  const GRA = G.GRA;

  class Budowa {
    constructor(dno) { this.bryly = []; this.ksztalty = []; this.punkty = []; this.dno = dno || 0; this.T = null; }
    oba(tryb, f) { this.T = null; f(1); this.T = tryb; f(-1); this.T = null; return this; }
    // Prostopadłościan od (x0,y0,z0) do (x1,y1,z1)
    b(x0, y0, z0, x1, y1, z1, mat, o) {
      o = o || {}; if (this.T) { x0 = -x0; x1 = -x1; if (this.T === 'obrot') { z0 = -z0; z1 = -z1; } }
      const p = { x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), mat };
      if (o.kolizja !== false) this.bryly.push(Object.assign({}, p, { ruch: o.ruch, kule: o.kule, wzrok: o.wzrok, mapka: o.mapka }));
      if (o.widok !== false) this.ksztalty.push(Object.assign({ typ: 'box', kolor: o.kolor, uv: o.uv, spod: o.spod }, p));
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
        if (typ === 'model' || typ === 'pien') q.ry = ob ? (q.ry || 0) + Math.PI : -(q.ry || 0);
        for (const n of ['a', 'b']) if (Array.isArray(q[n])) q[n] = [-q[n][0], q[n][1], ob ? -q[n][2] : q[n][2]];
        if (q.p) { q.p = q.p.map(([x, z]) => [-x, ob ? -z : z]); if (!ob) q.p.reverse(); }
      }
      this.ksztalty.push(q); return this;
    }
    pkt(x, y, z) { const s = this.T ? -1 : 1; this.punkty.push([x * s, y, this.T === 'obrot' ? -z : z]); return this; }
    // Ściana wzdłuż osi 'x' lub 'z' z otworami [[a,b,y0,y1]...] (współrzędne wzdłuż ściany, wysokości od dołu ściany)
    sciana(os, a0, a1, c, gr, y, h, mat, otwory, o) {
      if (a0 > a1) [a0, a1] = [a1, a0];
      const w = (p, q, y0, y1) => {
        if (q - p < 0.01 || y1 - y0 < 0.01) return;
        if (os === 'x') this.b(p, y0, c - gr / 2, q, y1, c + gr / 2, mat, o); else this.b(c - gr / 2, y0, p, c + gr / 2, y1, q, mat, o);
      };
      let p = a0;
      for (const t of (otwory || []).slice().sort((m, n) => m[0] - n[0])) { w(p, t[0], y, y + h); w(t[0], t[1], y, y + t[2]); w(t[0], t[1], y + t[3], y + h); p = t[1]; }
      w(p, a1, y, y + h);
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
    skrzynia(x, y, z, r, kolor) { return this.c(x, y, z, r, r, r, 'skrzynia', { uv: 'cale', kolor }); }
    beczka(x, y, z, kolor) { this.c(x, y, z, 0.7, 1.05, 0.7, 'metal', { widok: false }); return this.k('model', { n: kolor ? 'm_beczka2' : 'm_beczka', x, y, z, h: 1.05, ry: x * 7 + z, kolor }); }
    // Model z dopasowanym prostopadłościanem kolizji
    rzecz(n, x, y, z, w, h, d, o) { o = o || {}; this.c(x, y, z, w, h, d, 'metal', { widok: false, mapka: o.mapka, kule: o.kule }); return this.k('model', { n, x, y, z, w: o.luz ? undefined : w, h, d: o.luz ? undefined : d, ry: 0, kolor: o.kolor }); }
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
  GRA.Budowa = Budowa;
  GRA.MAPY = {}; GRA.LISTA_MAP = [];
  GRA.dodajMape = (id, nazwa, opis, f) => { GRA.MAPY[id] = () => Object.assign({ id, nazwa, opis }, f()); GRA.LISTA_MAP.push({ id, nazwa, opis }); };
})(typeof window !== 'undefined' ? window : globalThis);
