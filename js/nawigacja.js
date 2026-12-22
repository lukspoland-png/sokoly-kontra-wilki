// NAWIGACJA BOTÓW: siatka 1 m z wieloma piętrami, budowana automatycznie z brył mapy + szukanie drogi A*.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  const { H_STOI, STOPIEN } = GRA.POSTAC;

  const KIER = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];

  class Nawigacja {
    constructor(swiat, granice) {
      this.s = swiat; this.g = granice;
      this.nx = Math.floor(granice.x1 - granice.x0); this.nz = Math.floor(granice.z1 - granice.z0);
      this.kol = Array.from({ length: this.nx * this.nz }, () => []);
      this.w = []; // węzły {x,y,z,i, s:[sąsiad,koszt,...]}
      this._buduj();
    }
    // miejsca do stania w kolumnie (i, j), od najniższego
    _wezly(i, j) {
        const s = this.s, wyn = [], x = this.g.x0 + i + 0.5, z = this.g.z0 + j + 0.5;
        const ys = [s.grunt(x, z)];
        for (const b of s.blisko(x, z, 0.35)) if (x + 0.34 > b.x0 && x - 0.34 < b.x1 && z + 0.34 > b.z0 && z - 0.34 < b.z1) ys.push(b.y1);
        ys.sort((a, b) => a - b);
        let pop = -99;
        for (const y of ys) {
          if (y - pop < 0.05 || y > (this.g.maxY || 9)) continue;
          if (Math.abs(s.podloga(x, y + 0.01, z) - y) > 0.03 || !s.wolne(x, y, z, H_STOI)) continue;
          pop = y;
          wyn.push({ x, y, z, i: -1, s: [], kara: 0 });
        }
        return wyn;
    }
    // przejścia z węzła a do sąsiednich kolumn
    _krawedzie(a, i, j) {
          a.s = []; a.kara = GRA.woda(this.s.mapa, a.x, a.z) && a.y < this.s.mapa.woda.y - 0.45 ? 2 : 0;
          for (const [dx, dz] of KIER) {
            const ii = i + dx, jj = j + dz;
            if (ii < 0 || jj < 0 || ii >= this.nx || jj >= this.nz) { a.kara += 0.15; continue; }
            let ok = false;
            for (const b of this.kol[jj * this.nx + ii]) {
              const dy = b.y - a.y;
              if (dy > 1.1 || dy < -3.2) continue;
              const k = this.przejscie(a, b);
              if (k && Math.abs(k.y - b.y) < 0.15) { a.s.push(b, Math.hypot(dx, dz) + Math.abs(dy) * 0.6 + (dy < -1 ? 3 : 0)); ok = true; }
            }
            if (!ok) a.kara += 0.12; // przy ścianach trochę drożej - boty nie szorują po murach
          }
    }
    _buduj() {
      for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) for (const n of this._wezly(i, j)) { n.i = this.w.length; this.kol[j * this.nx + i].push(n); this.w.push(n); }
      for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) for (const a of this.kol[j * this.nx + i]) this._krawedzie(a, i, j);
      // Zostaw tylko największą wzajemnie połączoną część (bez dachów i dziur, z których nie ma wyjścia)
      this._spojne();
    }
    _spojne() {
      const N = this.w.length, Z = this.zyw, odw = Array.from({ length: N }, () => []); // zyw: po zniszczeniach część węzłów już nie istnieje
      for (const a of this.w) if (!Z || Z[a.i]) for (let k = 0; k < a.s.length; k += 2) odw[a.s[k].i].push(a.i);
      const zasieg = (start, sas) => {
        const v = new Uint8Array(N), st = [start]; v[start] = 1; let c = 1;
        while (st.length) { const n = st.pop(); for (const m of sas(n)) if (!v[m]) { v[m] = 1; c++; st.push(m); } }
        return { v, c };
      };
      const wprzod = (n) => { const t = []; const s = this.w[n].s; for (let k = 0; k < s.length; k += 2) t.push(s[k].i); return t; };
      let naj = null; const byl = new Uint8Array(N), od = Z && this.ok ? Math.max(0, this.ok.findIndex((v, i) => v && Z[i])) : 0;
      for (let k = 0; k < N; k++) {
        const i = (k + od) % N; if (byl[i] || (Z && !Z[i])) continue;
        const a = zasieg(i, wprzod), b = zasieg(i, (n) => odw[n]);
        let c = 0; const v = new Uint8Array(N);
        for (let k = 0; k < N; k++) if (a.v[k] && b.v[k]) { v[k] = 1; byl[k] = 1; c++; }
        if (!naj || c > naj.c) naj = { v, c };
        if (naj.c > N * 0.5) break;
      }
      this.ok = naj ? naj.v : new Uint8Array(N);
      this.ile = naj ? naj.c : 0;
      this.dobre = this.w.filter((n) => this.ok[n.i]);
    }
    // Symuluje przejście po prostej; zwraca punkt końcowy albo null
    przejscie(a, b) {
      const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 0.12));
      const p = { x: a.x, y: a.y, z: a.z }, s = this.s;
      for (let k = 0; k < n; k++) {
        if (!s._os(p, (b.x - a.x) / n, 0, H_STOI, true)) return null;
        if (!s._os(p, 0, (b.z - a.z) / n, H_STOI, true)) return null;
        p.y = s.podloga(p.x, p.y + 0.01, p.z);
      }
      return p;
    }
    // Prosta droga bez zeskoków (do wygładzania trasy)
    prosto(a, b) {
      const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 0.2));
      const p = { x: a.x, y: a.y, z: a.z }, s = this.s;
      for (let k = 0; k < n; k++) {
        if (!s._os(p, (b.x - a.x) / n, 0, H_STOI, true)) return false;
        if (!s._os(p, 0, (b.z - a.z) / n, H_STOI, true)) return false;
        const y = s.podloga(p.x, p.y + 0.01, p.z);
        if (p.y - y > STOPIEN) return false;
        p.y = y;
      }
      return Math.abs(p.y - b.y) < 0.6;
    }
    najblizszy(p, promien) {
      const i0 = Math.floor(p.x - this.g.x0), j0 = Math.floor(p.z - this.g.z0);
      let naj = null, bd = 1e9; const r = promien || 4;
      for (let j = Math.max(0, j0 - r); j <= Math.min(this.nz - 1, j0 + r); j++)
        for (let i = Math.max(0, i0 - r); i <= Math.min(this.nx - 1, i0 + r); i++)
          for (const n of this.kol[j * this.nx + i]) {
            if (!this.ok[n.i]) continue;
            const d = Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 2.5;
            if (d < bd) { bd = d; naj = n; }
          }
      return naj;
    }
    // koszty: opcjonalna funkcja (węzeł)->dodatkowy koszt; omin: koła {x,y,z,r}, przez które nie wolno skracać drogi (ogień)
    droga(od, dokad, koszty, omin) {
      const a = this.najblizszy(od), b = this.najblizszy(dokad, 8);
      if (!a || !b) return null;
      const N = this.w.length;
      if (!this._g) { this._g = new Float32Array(N); this._z = new Int32Array(N); this._st = new Int32Array(N); this._nr = 0; }
      const g = this._g, z = this._z, st = this._st, nr = ++this._nr;
      const H = [], f = []; // kopiec binarny
      const push = (n, v) => { let i = H.length; H.push(n); f.push(v); while (i) { const q = (i - 1) >> 1; if (f[q] <= v) break; H[i] = H[q]; f[i] = f[q]; i = q; } H[i] = n; f[i] = v; };
      const pop = () => {
        const r = H[0], n = H.pop(), v = f.pop(), L = H.length;
        if (L) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && f[c + 1] < f[c]) c++; if (f[c] >= v) break; H[i] = H[c]; f[i] = f[c]; i = c; } H[i] = n; f[i] = v; }
        return r;
      };
      g[a.i] = 0; z[a.i] = -1; st[a.i] = nr; push(a.i, 0);
      const zam = new Set();
      while (H.length) {
        const i = pop();
        if (i === b.i) {
          const t = []; for (let k = i; k >= 0; k = z[k]) t.push(this.w[k]);
          return this._wygladz(t.reverse(), omin);
        }
        if (zam.has(i)) continue; zam.add(i);
        const n = this.w[i];
        for (let k = 0; k < n.s.length; k += 2) {
          const m = n.s[k]; if (!this.ok[m.i]) continue;
          const v = g[i] + n.s[k + 1] + m.kara + (koszty ? koszty(m) : 0);
          if (st[m.i] !== nr || v < g[m.i]) { st[m.i] = nr; g[m.i] = v; z[m.i] = i; push(m.i, v + Math.hypot(m.x - b.x, m.z - b.z)); }
        }
      }
      return null;
    }
    _wygladz(t, omin) {
      const w = [t[0]]; let i = 0; const zle = (a, b) => omin && omin.length && GRA.przezOgien(a, b, omin, 0.5);
      while (i < t.length - 1) {
        let j = Math.min(t.length - 1, i + 7);
        while (j > i + 1 && (!this.prosto(t[i], t[j]) || zle(t[i], t[j]))) j--;
        w.push(t[j]); i = j;
      }
      return w;
    }
  }
  GRA.Nawigacja = Nawigacja;
  // czy odcinek a-b przechodzi przez któreś z kół ognia
  GRA.przezOgien = (a, b, ognie, zapas) => {
    for (const o of ognie) { if (Math.min(a.y, b.y) - o.y > 1.3 || Math.max(a.y, b.y) - o.y < -0.6) continue; const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1e-6, t = GRA.clamp(((o.x - a.x) * dx + (o.z - a.z) * dz) / l, 0, 1); if (Math.hypot(a.x + dx * t - o.x, a.z + dz * t - o.z) < o.r + (zapas || 0)) return true; }
    return false;
  };
})(typeof window !== 'undefined' ? window : globalThis);
