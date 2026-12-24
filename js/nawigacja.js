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
        const ys = [s.grunt(x, z)]; // „bezBotow”: wierzchy, po których boty nie chodzą (fotele w pociągu)
        for (const b of s.blisko(x, z, 0.35)) if (!b.bezBotow && x + 0.34 > b.x0 && x - 0.34 < b.x1 && z + 0.34 > b.z0 && z - 0.34 < b.z1) ys.push(b.y1);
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
    _spojne() { for (const e of this._etapy()) void e; }
    // to samo na raty: w trakcie gry jeden etap na krok, żeby nie przycinało po wybuchu
    *_etapy() {
      // sąsiedzi w płaskich tablicach (w przód i wstecz): całość trwa ok. 1 ms, więc nie przycina gry
      const W = this.w, N = W.length, Z = this.zyw; let M = 0; for (const a of W) if (!Z || Z[a.i]) M += a.s.length >> 1; // zyw: po zniszczeniach część węzłów już nie istnieje
      const po = new Int32Array(N + 1), pc = new Int32Array(M), wo = new Int32Array(N + 1), wc = new Int32Array(M), pk = new Float64Array(M), X = new Float64Array(N), Y = new Float64Array(N), KA = new Float64Array(N); let q = 0;
      for (let i = 0; i < N; i++) { po[i] = q; X[i] = W[i].x; Y[i] = W[i].z; KA[i] = W[i].kara; if (!Z || Z[i]) { const s = W[i].s; for (let k = 0; k < s.length; k += 2) { const j = s[k].i; pk[q] = s[k + 1]; pc[q++] = j; wo[j + 1]++; } } } po[N] = q; yield 1;
      for (let i = 0; i < N; i++) wo[i + 1] += wo[i]; const ile = wo.slice(); for (let i = 0; i < N; i++) for (let k = po[i]; k < po[i + 1]; k++) wc[ile[pc[k]]++] = i; yield 2;
      const st = new Int32Array(N), zasieg = (start, od, co) => { const v = new Uint8Array(N); let n = 1; st[0] = start; v[start] = 1; while (n) { const i = st[--n]; for (let k = od[i]; k < od[i + 1]; k++) { const j = co[k]; if (!v[j]) { v[j] = 1; st[n++] = j; } } } return v; };
      let naj = null; const byl = new Uint8Array(N), od = Z && this.ok ? Math.max(0, this.ok.findIndex((v, i) => v && Z[i])) : 0;
      for (let k = 0; k < N; k++) {
        const i = (k + od) % N; if (byl[i] || (Z && !Z[i])) continue;
        const v = zasieg(i, po, pc); yield 3; const b = zasieg(i, wo, wc); let c = 0;
        for (let k = 0; k < N; k++) if (v[k] && b[k]) { byl[k] = 1; c++; } else v[k] = 0;
        if (!naj || c > naj.c) naj = { v, c };
        if (naj.c > N * 0.5) break;
      }
      yield 4;
      this.ok = naj ? naj.v : new Uint8Array(N);
      this.ile = naj ? naj.c : 0;
      this.dobre = W.filter((n) => this.ok[n.i]); this._sz = { po, pc, pk, X, Y, KA }; // z tych tablic korzysta szukanie drogi; po zmianie mapy są nieważne do następnego przeliczenia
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
    // skrót tylko tam, gdzie zostaje trochę miejsca po bokach (mapa.luzDrog, w metrach): bez tego boty zahaczały barkiem o futryny, poręcze i drzwi pociągu
    _zLuzem(a, b) {
      if (!this.prosto(a, b)) return false; const L = this.s.mapa.luzDrog; if (!L) return true;
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, x = (-(b.z - a.z) / l) * L, z = ((b.x - a.x) / l) * L, q = (n, s) => ({ x: n.x + x * s, y: n.y, z: n.z + z * s });
      return this.prosto(q(a, 1), q(b, 1)) && this.prosto(q(a, -1), q(b, -1));
    }
    // skąd bot zaczyna trasę: najbliższe miejsce, do którego naprawdę da się stąd dojść, a nie to za ścianą
    _poczatek(p) {
      const n0 = this.najblizszy(p); if (!this.s.mapa.luzDrog || !n0) return n0;
      const q = { x: p.x, y: this.s.podloga(p.x, p.y + 0.01, p.z), z: p.z }, L = [], i0 = Math.floor(p.x - this.g.x0), j0 = Math.floor(p.z - this.g.z0);
      for (let j = Math.max(0, j0 - 2); j <= Math.min(this.nz - 1, j0 + 2); j++) for (let i = Math.max(0, i0 - 2); i <= Math.min(this.nx - 1, i0 + 2); i++) for (const n of this.kol[j * this.nx + i]) if (this.ok[n.i]) L.push([Math.hypot(n.x - q.x, n.z - q.z) + Math.abs(n.y - q.y) * 0.8, n]);
      for (const [, n] of L.sort((a, b) => a[0] - b[0])) { const k = this.przejscie(q, n); if (k && Math.abs(k.y - n.y) < 0.15) return n; }
      return n0;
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
    droga(od, dokad, koszty, omin) { return this.szukaj(od, dokad, koszty, omin, 1e9).next().value; }
    // to samo na raty: po każdej porcji sprawdzonych miejsc oddaje sterowanie, żeby długa trasa nie zatrzymała obrazu
    *szukaj(od, dokad, koszty, omin, porcja) {
      this.licz = (this.licz || 0) + 1; const a = this._poczatek(od), b = this.najblizszy(dokad, 8);
      if (!a || !b) return null;
      const N = this.w.length;
      if (!this._g) { this._g = new Float32Array(N); this._z = new Int32Array(N); this._st = new Int32Array(N); this._zm = new Int32Array(N); this._k = new Float64Array(N); this._nr = 0; }
      const g = this._g, z = this._z, st = this._st, zm = this._zm, K = this._k, ok = this.ok, bx = b.x, bz = b.z, nr = ++this._nr, S = this._sz; // K: koszt wejścia liczony raz na miejsce
      let ile = 0; const H = [], f = []; // kopiec binarny
      const push = (n, v) => { let i = H.length; H.push(n); f.push(v); while (i) { const q = (i - 1) >> 1; if (f[q] <= v) break; H[i] = H[q]; f[i] = f[q]; i = q; } H[i] = n; f[i] = v; };
      const pop = () => {
        const r = H[0], n = H.pop(), v = f.pop(), L = H.length;
        if (L) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && f[c + 1] < f[c]) c++; if (f[c] >= v) break; H[i] = H[c]; f[i] = f[c]; i = c; } H[i] = n; f[i] = v; }
        return r;
      };
      g[a.i] = 0; z[a.i] = -1; st[a.i] = nr; push(a.i, 0);
      while (H.length) {
        if (++ile % porcja === 0) { yield; if (this._g !== g || this._nr !== nr) return yield* this.szukaj(od, dokad, koszty, omin, porcja); } // mapa się w tym czasie zmieniła: od nowa
        const i = pop();
        if (i === b.i) {
          const t = []; for (let k = i; k >= 0; k = z[k]) t.push(this.w[k]);
          return this._wygladz(t.reverse(), omin);
        }
        if (zm[i] === nr) continue; zm[i] = nr;
        if (S) { const gi = g[i]; for (let k = S.po[i], kk = S.po[i + 1]; k < kk; k++) { const j = S.pc[k]; if (!ok[j] || zm[j] === nr) continue; const nowy = st[j] !== nr; if (nowy) K[j] = S.KA[j] + (koszty ? koszty(this.w[j]) : 0); const v = gi + S.pk[k] + K[j]; if (nowy || v < g[j]) { st[j] = nr; g[j] = v; z[j] = i; const dx = S.X[j] - bx, dz = S.Y[j] - bz; push(j, v + Math.sqrt(dx * dx + dz * dz)); } } continue; }
        const s = this.w[i].s, gi = g[i];
        for (let k = 0; k < s.length; k += 2) {
          const m = s[k], j = m.i; if (!ok[j] || zm[j] === nr) continue; const nowy = st[j] !== nr; if (nowy) K[j] = m.kara + (koszty ? koszty(m) : 0);
          const v = gi + s[k + 1] + K[j];
          if (nowy || v < g[j]) { st[j] = nr; g[j] = v; z[j] = i; const dx = m.x - bx, dz = m.z - bz; push(j, v + Math.sqrt(dx * dx + dz * dz)); }
        }
      }
      return null;
    }
    _wygladz(t, omin) {
      const w = [t[0]]; let i = 0; const zle = (a, b) => omin && omin.length && GRA.przezOgien(a, b, omin, 0.5);
      while (i < t.length - 1) {
        let j = Math.min(t.length - 1, i + 7);
        while (j > i + 1 && (!this._zLuzem(t[i], t[j]) || zle(t[i], t[j]))) j--;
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
