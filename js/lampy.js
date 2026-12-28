// LAMPY: dokąd dociera światło lamp, pochodni, reflektorów i sygnałów. Podłogi, stropy, kładki, ściany i dachy zatrzymują je w obie strony.
// Bez grafiki: działa też w Node (testy/swiatla.js). Siatkę czyta shader w js/swiatlo.js, granice poświaty js/scena.js.
(function (G) {
  'use strict';
  const GRA = (G.GRA = G.GRA || {}), ODBITE = 0.2, PRZEZR = new Set(['szyba', 'liscie', 'krata', 'slomka', 'woda', 'swiatlo', 'zielen']);

  // Bryły, przez które światło nie przechodzi: ściany i stropy z kolizją, płyty będące samym wyglądem i dachy. Słupki, pręty i drobiazgi pomijamy.
  GRA.przegrody = (mapa) => {
    const L = [], dod = (b, prog) => { const w = [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0].sort((p, q) => q - p); if (w[1] >= prog) L.push({ x0: b.x0, y0: b.y0, z0: b.z0, x1: b.x1, y1: b.y1, z1: b.z1 }); };
    for (const b of mapa.bryly) if (b.y1 < 30 && b.wzrok !== false && !PRZEZR.has(b.mat)) dod(b, 0.35);
    for (const k of mapa.ksztalty) {
      if (k.typ === 'box' && !PRZEZR.has(k.mat)) dod(k, 0.6);
      else if (k.typ === 'dach') { const zs = (k.z0 + k.z1) / 2, n = Math.max(1, Math.ceil((zs - k.z0) / 0.4)), q = (zs - k.z0) / n; for (let i = 0; i < n; i++) { const a = k.y + (k.h * i) / n, b = k.y + (k.h * (i + 1)) / n; dod({ x0: k.x0, x1: k.x1, y0: a, y1: b, z0: k.z0 + i * q, z1: k.z0 + (i + 1) * q }, 0.3); dod({ x0: k.x0, x1: k.x1, y0: a, y1: b, z0: k.z1 - (i + 1) * q, z1: k.z1 - i * q }, 0.3); } }
    }
    return L;
  };
  const wBryle = (L, x, y, z) => L.find((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1);
  const wZasiegu = (L, x, y, z, r) => L.filter((b) => b.x0 < x + r && b.x1 > x - r && b.y0 < y + r && b.y1 > y - r && b.z0 < z + r && b.z1 > z - r);
  // czy odcinek a-b przecina którąś z brył
  GRA.zaslonieteSwiatlo = (L, ax, ay, az, bx, by, bz) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    for (const b of L) { let t0 = 0, t1 = 1, p, q; if (Math.abs(dx) < 1e-9) { if (ax <= b.x0 || ax >= b.x1) continue; } else { p = (b.x0 - ax) / dx; q = (b.x1 - ax) / dx; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (Math.abs(dy) < 1e-9) { if (ay <= b.y0 || ay >= b.y1) continue; } else { p = (b.y0 - ay) / dy; q = (b.y1 - ay) / dy; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (Math.abs(dz) < 1e-9) { if (az <= b.z0 || az >= b.z1) continue; } else { p = (b.z0 - az) / dz; q = (b.z1 - az) / dz; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t1 - t0 > 1e-6) return true; }
    return false;
  };
  // skąd świeci lampa: tuż pod kloszem; źródło schowane w bryle (reflektor w masce auta) wychodzi na jej najbliższą ściankę
  GRA.zrodloSwiatla = (q, L) => {
    const po = q.typ === 'pochodnia', B = [q.x + (po ? q.nx * 0.35 : 0), q.y + (po ? 0.3 : -0.15), q.z + (po ? q.nz * 0.35 : 0)]; if (!wBryle(L, ...B)) return B; let P = [q.x + (po ? q.nx * 0.3 : 0), q.y + (po ? 0.62 : 0), q.z + (po ? q.nz * 0.3 : 0)];
    for (let i = 0; i < 6; i++) { const b = wBryle(L, ...P); if (!b) return P; const w = [[P[0] - b.x0, 0, b.x0 - 0.06], [b.x1 - P[0], 0, b.x1 + 0.06], [P[1] - b.y0, 1, b.y0 - 0.06], [b.y1 - P[1], 1, b.y1 + 0.06], [P[2] - b.z0, 2, b.z0 - 0.06], [b.z1 - P[2], 2, b.z1 + 0.06]].sort((m, n) => m[0] - n[0]); let zn = false; for (const [, os, v] of w) { const Q = P.slice(); Q[os] = v; if (!wBryle(L, ...Q)) { P = Q; zn = true; break; } } if (!zn) P[w[0][1]] = w[0][2]; }
    return P;
  };

  // Poświata wokół źródła jest płaskim krążkiem, który sam z siebie przeszedłby przez cienki strop. Dostaje więc sześć granic:
  // [-x, -y, -z, +x, +y, +z] = ile metrów do najbliższej przegrody. Do tej odległości miękko gaśnie.
  GRA.graniceBlasku = (x, y, z, r, L) => {
    const g = [99, 99, 99, 99, 99, 99]; for (const b of wZasiegu(L, x, y, z, r)) { const o = [b.x0 - x, b.y0 - y, b.z0 - z, x - b.x1, y - b.y1, z - b.z1]; let n = -1, m = 0; for (let i = 0; i < 6; i++) if (o[i] > m) { m = o[i]; n = i; } if (n >= 0) { const s = n < 3 ? n + 3 : n - 3; g[s] = Math.min(g[s], m); } }
    return g;
  };

  // Siatka światła lamp. S = { x0, y0, z0, nx, ny, nz, k }: róg, liczba i bok oczek. Zwraca la (siła), ci (siła razy ciepło barwy) oraz kra:
  // w bajtach 0-2 każdego oczka stoi, czy między nim a następnym (w x, y, z) jest przegroda i w którym miejscu (0 = wolna droga).
  GRA.siatkaLamp = (mapa, S) => {
    const { x0, y0, z0, nx, ny, nz, k } = S, n = nx * ny * nz, L = GRA.przegrody(mapa), kra = new Uint8Array(n * 4), od = new Uint8Array(n * 3).fill(255), dd = new Uint8Array(n * 3), KR = [1, nx, nx * ny], NN = [nx, ny, nz], P0 = [x0, y0, z0], e = 1e-4;
    for (const b of L) {
      const A = [b.x0, b.y0, b.z0].map((v, i) => (v - P0[i]) / k - 0.5), B = [b.x1, b.y1, b.z1].map((v, i) => (v - P0[i]) / k - 0.5); // liczone od środków oczek
      for (let os = 0; os < 3; os++) { const p = [0, 1, 2].filter((v) => v !== os), a0 = Math.max(0, Math.floor(A[os])), a1 = Math.min(NN[os] - 2, Math.ceil(B[os]) - 1), u0 = Math.max(0, Math.ceil(A[p[0]] - e)), u1 = Math.min(NN[p[0]] - 1, Math.floor(B[p[0]] + e)), v0 = Math.max(0, Math.ceil(A[p[1]] - e)), v1 = Math.min(NN[p[1]] - 1, Math.floor(B[p[1]] + e));
        for (let a = a0; a <= a1; a++) { const s = Math.round(GRA.clamp(A[os] - a, 0, 1) * 254), t = Math.round(GRA.clamp(B[os] - a, 0, 1) * 254); for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const q = (a * KR[os] + u * KR[p[0]] + v * KR[p[1]]) * 3 + os; if (s < od[q]) od[q] = s; if (t > dd[q]) dd[q] = t; } } }
    }
    const wsr = []; for (const b of L) { const q = (v, p, m) => Math.max(0, Math.min(m, Math.ceil((v - p) / k - 0.5))); for (let l = q(b.z0, z0, nz), l1 = q(b.z1, z0, nz); l < l1; l++) for (let j = q(b.y0, y0, ny), j1 = q(b.y1, y0, ny); j < j1; j++) for (let i = q(b.x0, x0, nx), i1 = q(b.x1, x0, nx); i < i1; i++) { const a = (l * ny + j) * nx + i; if (!kra[a * 4 + 3]) { kra[a * 4 + 3] = 1; wsr.push(a); } } } // oczka w środku ścian
    for (let i = 0; i < n; i++) for (let os = 0; os < 3; os++) if (od[i * 3 + os] !== 255) { const s = od[i * 3 + os], t = dd[i * 3 + os]; kra[i * 4 + os] = Math.max(1, s < 1 && t < 254 ? t : t > 253 && s > 0 ? s : (s + t) >> 1); } // granica: lico ściany, a gdy ściana jest cieńsza od oczka, jej środek
    let la = new Float32Array(n), ci = new Float32Array(n), wid = new Float32Array(n), zasieg = new Uint8Array(n);
    const kolej = (p, z, m) => { const w = []; for (let i = Math.max(0, Math.ceil(p - z)); i <= Math.min(m - 1, p + z); i++) w.push(i); return w.sort((a, b) => Math.abs(a - p) - Math.abs(b - p)); };
    for (const q of mapa.ksztalty) {
      if ((q.typ !== 'pochodnia' && q.typ !== 'lampa') || q.zgas || q.sygnal) continue; const po = q.typ === 'pochodnia', kol = po ? 0xffa040 : q.kolor, kr = (kol >> 16) & 255, kg = (kol >> 8) & 255, kb = kol & 255; if (kg < 0x70) continue;
      const zas = q.zas || (po ? 6 : 5), moc = q.moc || 1, cie = GRA.clamp((kr - kb) / 130, 0, 1), Z = GRA.zrodloSwiatla(q, L), bl = wZasiegu(L, Z[0], Z[1], Z[2], 3.5 * k), px = (Z[0] - x0) / k - 0.5, py = (Z[1] - y0) / k - 0.5, pz = (Z[2] - z0) / k - 0.5, z = zas / k;
      // oczka idą od lampy na zewnątrz; każde bierze widoczność od sąsiadów bliższych lampie, o ile nie dzieli ich przegroda
      const X = kolej(px, z, nx), Y = kolej(py, z, ny), W = kolej(pz, z, nz);
      for (const l of W) { const dz = l - pz, az = Math.abs(dz), sz = dz > 0 ? -1 : 1; for (const j of Y) { const dy = j - py, ay = Math.abs(dy), sy = dy > 0 ? -1 : 1; for (const i of X) {
        const dx = i - px, ax = Math.abs(dx), a = (l * ny + j) * nx + i; let v = 0;
        if (ax < 2.5 && ay < 2.5 && az < 2.5) v = GRA.zaslonieteSwiatlo(bl, Z[0], Z[1], Z[2], x0 + (i + 0.5) * k, y0 + (j + 0.5) * k, z0 + (l + 0.5) * k) ? 0 : 1;
        else { let s = 0; if (ax >= 0.5) { const b = a + (dx > 0 ? -1 : 1); s += ax; if (!kra[(dx > 0 ? b : a) * 4]) v += ax * wid[b]; } if (ay >= 0.5) { const b = a + sy * nx; s += ay; if (!kra[(sy < 0 ? b : a) * 4 + 1]) v += ay * wid[b]; } if (az >= 0.5) { const b = a + sz * nx * ny; s += az; if (!kra[(sz < 0 ? b : a) * 4 + 2]) v += az * wid[b]; } v /= s; }
        wid[a] = v; const d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= z) continue; zasieg[a] = 1; if (v < 0.004) continue; let m = 1 - d / z; m = m * m * moc * 1.25 * v; la[a] += m; ci[a] += m * cie;
      } } }
    }
    // zmiękczenie, które nie przechodzi przez przegrody: za ścianą zamiast sąsiada liczy się to samo oczko
    const lista = []; for (let i = 0; i < n; i++) if (zasieg[i] && !kra[i * 4 + 3]) lista.push(i); const LI = Uint32Array.from(lista); const ile = LI.length; // tylko oczka w zasięgu którejś lampy i poza ścianami
    // sąsiedzi raz na zawsze: za przegrodą, w ścianie i poza zasięgiem zamiast sąsiada liczy się to samo oczko
    const PS = KR.map((d, os) => { const A = new Uint32Array(ile), B = new Uint32Array(ile); for (let t = 0; t < ile; t++) { const q = LI[t], c = os === 0 ? q % nx : os === 1 ? ((q / nx) | 0) % ny : (q / (nx * ny)) | 0; A[t] = c > 0 && !kra[(q - d) * 4 + os] && zasieg[q - d] ? q - d : q; B[t] = c < NN[os] - 1 && !kra[q * 4 + os] && zasieg[q + d] ? q + d : q; } return [A, B]; });
    let tym = new Float32Array(n); const miekko = (s) => { for (const [A, B] of PS) { for (let t = 0; t < ile; t++) { const q = LI[t]; tym[q] = (s[A[t]] + s[q] * 1.4 + s[B[t]]) / 3.4; } const w = s; s = tym; tym = w; } return s; };
    la = miekko(la); ci = miekko(ci);
    // światło odbite od ścian: rozlewa się na cienie w tym samym pomieszczeniu, także tylko wolną drogą. Dzięki niemu wnętrza nie są ciemniejsze, choć nic już nie przecieka przez stropy
    let ob = la.slice(), oc = ci.slice(); for (let p = 0; p < 5; p++) { ob = miekko(ob); oc = miekko(oc); } for (const q of LI) { la[q] += ob[q] * ODBITE; ci[q] += oc[q] * ODBITE; }
    // oczko w środku ściany nie może ciągnąć w dół jasności na jej krawędziach: dostaje średnią z otoczenia (z dwóch przeciwnych stron liczy się ciemniejsza, żeby nic nie przeszło na wylot)
    const wl = new Float32Array(wsr.length), wc = new Float32Array(wsr.length); wsr.forEach((a, i) => { let m = 0; for (const d of KR) { const p = a - d >= 0 && !kra[(a - d) * 4 + 3], q = a + d < n && !kra[(a + d) * 4 + 3]; if (!p && !q) continue; const b = p && (!q || la[a - d] < la[a + d]) ? a - d : a + d; m++; wl[i] += la[b]; wc[i] += ci[b]; } if (m) { wl[i] /= m; wc[i] /= m; } }); wsr.forEach((a, i) => { la[a] = wl[i]; ci[a] = wc[i]; });
    // bajt 3 na koniec: czy w ośmiu oczkach od tego w górę jest przegroda, po której dwóch stronach światło się różni (bez niej shader od razu bierze zwykłą średnią)
    const jest = new Uint8Array(n); const J = (a) => Math.min(1, la[a]); for (let i = 0; i < n; i++) for (let os = 0; os < 3; os++) if (kra[i * 4 + os] && Math.abs(J(i) - J(i + KR[os])) > 0.05) jest[i] = 1; for (let i = 0; i < n; i++) { let j = 0; for (let c = 0; c < 8 && !j; c++) { const a = i + (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * nx * ny; if (a < n && jest[a]) j = 255; } kra[i * 4 + 3] = j; }
    return { la, ci, kra };
  };

  // Siatka dla karty graficznej, po cztery liczby 16-bitowe na oczko: 0 = siła i ciepło światła, 1 = przegrody w x, y, z (po 4 bity),
  // 2 = tryb całej ósemki oczek (0 zwykła średnia, 1 proste ściany: wystarczy przesunąć punkt odczytu, 2 narożniki: pełny rachunek) i położenie tych prostych ścian.
  GRA.pakujLampy = (S, la, cieplo, kra) => {
    const { nx, ny, nz } = S, n = nx * ny * nz, w = new Uint16Array(n * 4), KR = [1, nx, nx * ny], RZ = [[0, 2, 4, 6], [0, 1, 4, 5], [0, 1, 2, 3]], J = new Uint8Array(n); for (let i = 0; i < n; i++) J[i] = Math.min(1, la[i]) * 255;
    const e4 = (v) => (v ? Math.max(1, Math.round(v / 17)) : 0), PR = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * nx * ny);
    for (let i = 0; i < n; i++) { const q = i * 4; w[q] = (J[i] << 8) | cieplo(i); w[q + 1] = (e4(kra[q]) << 8) | (e4(kra[q + 1]) << 4) | e4(kra[q + 2]); if (!kra[q + 3]) continue; let tr = 1, zap = 0;
      for (let os = 0; os < 3; os++) { let mn = 99, mx = 0; for (const c of RZ[os]) { const a = i + PR[c], b = a + KR[os]; if (b >= n || !kra[a * 4 + os] || Math.abs(J[a] - J[b]) <= 12) { if (b < n && Math.abs(J[a] - J[b]) > 12) mn = -9; continue; } const e = e4(kra[a * 4 + os]); if (e < mn) mn = e; if (e > mx) mx = e; } if (mx) { if (mx - mn > 1) tr = 2; zap |= mx << (8 - 4 * os); } }
      w[q + 2] = zap ? (tr << 12) | zap : 0; }
    return w;
  };

  // Odczyt siatki w punkcie, tak samo jak robi to shader (lampaS w js/swiatlo.js): średnia z ośmiu oczek dookoła, ale oczko zza przegrody nie ma głosu.
  GRA.czytajLampy = (S, la, kra, x, y, z) => {
    const { nx, ny, nz, k } = S, N = [nx, ny, nz], g = [(x - S.x0) / k - 0.5, (y - S.y0) / k - 0.5, (z - S.z0) / k - 0.5], b = g.map(Math.floor), f = g.map((v, i) => v - b[i]), KR = [1, nx, nx * ny]; for (let i = 0; i < 3; i++) if (b[i] < 0 || b[i] >= N[i] - 1) return 0;
    const q = (b[2] * ny + b[1]) * nx + b[0]; let s = 0, m = 0, bez = 0; const wsz = kra[q * 4 + 3] > 0; for (let i = 0; i < 8; i++) { const c = [i & 1, (i >> 1) & 1, i >> 2], a = q + c[0] + c[1] * KR[1] + c[2] * KR[2]; let w = 1, u = 1; for (let os = 0; os < 3; os++) { const e = wsz ? kra[(a - c[os] * KR[os]) * 4 + os] / 255 : 0, t = e ? GRA.clamp((f[os] - e) * 2.5 + 0.5, 0, 1) : f[os]; w *= c[os] ? t : 1 - t; u *= c[os] ? f[os] : 1 - f[os]; } s += w * la[a]; m += w; bez += u * la[a]; } return m > 0.02 ? s / m : bez;
  };
})(typeof window !== 'undefined' ? window : globalThis);
