// FIZYKA: kolizje z bryłami (prostopadłościany + opcjonalny teren), promienie, ruch postaci.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  const R = 0.34, H_STOI = 1.8, H_KUCA = 1.25, STOPIEN = 0.52, SIATKA = 4;
  GRA.POSTAC = { R, H_STOI, H_KUCA, STOPIEN };

  class Swiat {
    // mapa.bryly: [{x0,y0,z0,x1,y1,z1, ruch, kule, wzrok}]
    constructor(mapa) {
      this.mapa = mapa;
      this.teren = mapa.teren || null;
      this.dno = mapa.dno || 0; // najniższy poziom: pod nim nie ma już nic (lochy, dno basenu)
      this.bryly = mapa.bryly;
      this.ruch = mapa.bryly.filter((b) => b.ruch !== false);
      this.kule = mapa.bryly.filter((b) => b.kule !== false);
      this.wzrok = mapa.bryly.filter((b) => b.wzrok !== false);
      this.kosz = new Map();
      for (const b of this.ruch)
        for (let i = Math.floor(b.x0 / SIATKA); i <= Math.floor(b.x1 / SIATKA); i++)
          for (let j = Math.floor(b.z0 / SIATKA); j <= Math.floor(b.z1 / SIATKA); j++) {
            const k = i * 4096 + j;
            if (!this.kosz.has(k)) this.kosz.set(k, []);
            this.kosz.get(k).push(b);
          }
      this._t = []; if (this.zerujZmiany) this.zerujZmiany(); // zniszczenia.js
    }
    grunt(x, z) { return this.teren ? this.teren(x, z) : this.dno; }
    blisko(x, z, r) {
      const t = this._t; t.length = 0;
      const i0 = Math.floor((x - r) / SIATKA), i1 = Math.floor((x + r) / SIATKA);
      const j0 = Math.floor((z - r) / SIATKA), j1 = Math.floor((z + r) / SIATKA);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const k = this.kosz.get(i * 4096 + j);
        if (k) for (const b of k) t.push(b);
      }
      return t;
    }
    // Czy postać o wysokości h zmieści się ze stopami w (x,y,z)?
    wolne(x, y, z, h) {
      for (const b of this.blisko(x, z, R))
        if (x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1 && y + h > b.y0 + 1e-4 && y < b.y1 - 1e-4) return false;
      return true;
    }
    // Najwyższa podłoga pod stopami, nie wyżej niż y
    podloga(x, y, z) {
      const g = this.grunt(x, z);
      let n = g; // teren jest zawsze najniższą podłogą
      for (const b of this.blisko(x, z, R))
        if (x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1 && b.y1 <= y + 1e-3 && b.y1 > n) n = b.y1;
      return n;
    }
    sufit(x, y, z) {
      let n = 1e9;
      for (const b of this.blisko(x, z, R))
        if (x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1 && b.y0 >= y - 1e-3 && b.y0 < n) n = b.y0;
      return n;
    }
    // Ruch w poziomie jedną osią, z wchodzeniem na stopnie. Zwraca true, gdy się udało.
    _os(p, dx, dz, h, naZiemi) {
      const nx = p.x + dx, nz = p.z + dz;
      const gr = this.grunt(nx, nz);
      let y = p.y;
      if (gr > y) { if (gr - y > STOPIEN) return false; y = gr; }
      if (this.wolne(nx, y, nz, h)) { p.x = nx; p.z = nz; p.y = y; return true; }
      if (!naZiemi) return false;
      const wys = this.podloga(nx, p.y + STOPIEN, nz);
      if (wys > p.y && this.wolne(nx, wys, nz, h) && this.wolne(p.x, wys, p.z, h)) { p.x = nx; p.z = nz; p.y = wys; return true; }
      return false;
    }
    // g: {x,y,z,vx,vy,vz,h,naZiemi}
    przesun(g, dt) {
      const ile = Math.max(1, Math.ceil(Math.hypot(g.vx, g.vz) * dt / 0.2));
      for (let i = 0; i < ile; i++) {
        if (g.vx && !this._os(g, g.vx * dt / ile, 0, g.h, g.naZiemi)) g.vx = 0;
        if (g.vz && !this._os(g, 0, g.vz * dt / ile, g.h, g.naZiemi)) g.vz = 0;
      }
      const byl = g.naZiemi;
      g.vy -= 18 * dt;
      const dol = this.podloga(g.x, g.y + 0.01, g.z);
      let ny = g.y + g.vy * dt;
      if (g.vy <= 0) {
        // przyklejenie do schodów/zbocza przy schodzeniu
        if (ny <= dol || (byl && g.y - dol < STOPIEN && g.vy > -2)) { ny = dol; g.naZiemi = true; g.vy = 0; } else g.naZiemi = false;
      } else {
        g.naZiemi = false;
        const s = this.sufit(g.x, g.y + g.h - 0.01, g.z);
        if (ny + g.h > s) { ny = s - g.h; g.vy = 0; }
        if (ny < dol) { ny = dol; g.naZiemi = true; g.vy = 0; }
      }
      g.y = ny;
    }
    // Promień. Zwraca {t, nx,ny,nz, b} albo null. rodzaj: 'kule' | 'wzrok' | 'ruch'
    promien(o, d, max, rodzaj) {
      let best = max, hit = null, os = 0, zn = 0;
      const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
      for (const b of this[rodzaj || 'kule']) {
        let a = (b.x0 - o.x) * ix, c = (b.x1 - o.x) * ix, t0 = a < c ? a : c, t1 = a < c ? c : a, ax = 0;
        a = (b.y0 - o.y) * iy; c = (b.y1 - o.y) * iy;
        let lo = a < c ? a : c, hi = a < c ? c : a;
        if (lo > t0) { t0 = lo; ax = 1; } if (hi < t1) t1 = hi;
        if (t0 > t1) continue;
        a = (b.z0 - o.z) * iz; c = (b.z1 - o.z) * iz; lo = a < c ? a : c; hi = a < c ? c : a;
        if (lo > t0) { t0 = lo; ax = 2; } if (hi < t1) t1 = hi;
        if (t0 > t1 || t1 < 0 || t0 >= best || t0 < 0) continue;
        best = t0; hit = b; os = ax;
      }
      let n = null;
      if (hit) {
        zn = -Math.sign(os === 0 ? d.x : os === 1 ? d.y : d.z) || 1;
        n = { t: best, nx: os === 0 ? zn : 0, ny: os === 1 ? zn : 0, nz: os === 2 ? zn : 0, b: hit };
      }
      const te = this._terenPromien(o, d, best);
      return te || n;
    }
    _terenPromien(o, d, max) {
      if (!this.teren) {
        if (d.y >= 0 || o.y < this.dno) return null;
        const t = (this.dno - o.y) / d.y;
        return t < max ? { t, nx: 0, ny: 1, nz: 0, b: null } : null;
      }
      const T = this.teren, kr = 0.6;
      let p = 0;
      for (let t = Math.min(kr, max); ; t = Math.min(t + kr, max)) {
        const y = o.y + d.y * t;
        if (y > 14 && d.y > 0) return null;
        if (y < T(o.x + d.x * t, o.z + d.z * t)) {
          let a = p, b = t;
          for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (o.y + d.y * m < T(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
          const x = o.x + d.x * b, z = o.z + d.z * b, e = 0.2;
          let nx = T(x - e, z) - T(x + e, z), nz = T(x, z - e) - T(x, z + e), ny = 2 * e;
          const l = Math.hypot(nx, ny, nz);
          return { t: b, nx: nx / l, ny: ny / l, nz: nz / l, b: null };
        }
        p = t;
        if (t >= max) return null;
      }
    }
    widac(a, b, rodzaj) {
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz);
      if (l < 1e-3) return true;
      return !this.promien(a, { x: dx / l, y: dy / l, z: dz / l }, l - 0.02, rodzaj || 'wzrok');
    }
  }
  GRA.Swiat = Swiat;

  // Jeden krok lotu granatu z odbiciami. Zwraca true, gdy się od czegoś odbił.
  GRA.krokGranatu = (swiat, g, dt) => {
    g.vy -= 12 * dt;
    const l = Math.hypot(g.vx, g.vy, g.vz), dl = l * dt;
    if (dl < 1e-5) return false;
    const d = { x: g.vx / l, y: g.vy / l, z: g.vz / l };
    const h = swiat.promien(g, d, dl + 0.07, 'kule');
    if (!h) { g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; return false; }
    g.dotyk = true; g.norm = { x: h.nx, y: h.ny, z: h.nz };
    const t = Math.max(0, h.t - 0.07);
    g.x += d.x * t; g.y += d.y * t; g.z += d.z * t;
    const vn = g.vx * h.nx + g.vy * h.ny + g.vz * h.nz;
    if (vn < 0) {
      const tar = 0.72, odb = 0.42;
      g.vx = (g.vx - vn * h.nx) * tar - vn * h.nx * odb;
      g.vy = (g.vy - vn * h.ny) * tar - vn * h.ny * odb;
      g.vz = (g.vz - vn * h.nz) * tar - vn * h.nz * odb;
      if (h.ny > 0.7 && Math.abs(vn) < 0.8) g.vy = Math.max(0, g.vy * 0.2);
    }
    return Math.abs(vn) > 1;
  };
})(typeof window !== 'undefined' ? window : globalThis);
