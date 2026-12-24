// ZNISZCZENIA: które części mapy może rozwalić wybuch, jak znikają z fizyki i jak boty uczą się nowych przejść.
// Mapa zostaje w pamięci bez zmian; tu notujemy tylko, czego już nie ma. Nowa runda = wszystko wraca na miejsce.
(function (G) {
  'use strict';
  const GRA = G.GRA, SIATKA = 4, B = GRA.Budowa.prototype;
  GRA.WYBUCH = { mur: 2.4, drewno: 3, szklo: 6 }; // z jakiej odległości [m] granat niszczy dany rodzaj

  // ---------------------------------------------------------------- opis mapy
  // Wszystko, co powstanie wewnątrz f, rozpada się razem. typ: 'mur' albo 'drewno'
  B.kruche = function (typ, f) { if (this._kr !== undefined) { f(); return this; } this._kr = this.grupy.length; this.grupy.push({ id: this._kr, typ, b: [] }); f(); this._kr = undefined; return this; };
  B.nrKruche = function () { return this._kr; };
  // Po zbudowaniu mapy: spis brył każdej grupy, a drobiazgi stojące na czymś kruchym dostają ten sam numer
  GRA.domknijMape = (m) => {
    const gr = m.grupy || (m.grupy = []); for (const b of m.bryly) if (b.kr !== undefined) gr[b.kr].b.push(b);
    const stoi = (y, x, z) => { for (const g of gr) for (const b of g.b) if (Math.abs(b.y1 - y) < 0.035 && x > b.x0 - 0.05 && x < b.x1 + 0.05 && z > b.z0 - 0.05 && z < b.z1 + 0.05) return g.id; return undefined; };
    for (const k of m.ksztalty) { if (k.kr !== undefined) continue; const y = k.y0 !== undefined && k.typ === 'box' ? k.y0 : ['model', 'krzak', 'walec', 'stozek4'].includes(k.typ) ? k.y : null; if (y === null || y < (m.dno || 0) + 0.2 && !m.teren) continue; const x = k.x !== undefined ? k.x : (k.x0 + k.x1) / 2, z = k.z !== undefined ? k.z : (k.z0 + k.z1) / 2; if (k.typ === 'box' && (k.x1 - k.x0 > 3.4 || k.z1 - k.z0 > 6 || k.y1 - k.y0 > 1.2)) continue; const id = stoi(y, x, z); if (id !== undefined && !(k.typ === 'box' && m.bryly.some((b) => b.x0 === k.x0 && b.y0 === k.y0 && b.z0 === k.z0 && b.x1 === k.x1))) k.kr = id; }
    for (const g of gr) { g.x0 = g.y0 = g.z0 = 1e9; g.x1 = g.y1 = g.z1 = -1e9; for (const b of g.b) for (const o of ['x', 'y', 'z']) { g[o + '0'] = Math.min(g[o + '0'], b[o + '0']); g[o + '1'] = Math.max(g[o + '1'], b[o + '1']); } }
    return m;
  };

  // ---------------------------------------------------------------- fizyka
  const S = GRA.Swiat.prototype;
  S.zerujZmiany = function () { this.zburzone = new Set(); this.stluczone = new Set(); this.zmiany = []; this.wersja = 0; this._org = null; };
  S._usun = function (lista) {
    if (!lista.length) return; if (!this._org) this._org = { ruch: this.ruch, kule: this.kule, wzrok: this.wzrok, kosz: new Map() };
    const z = new Set(lista), f = (b) => !z.has(b); this.ruch = this.ruch.filter(f); this.kule = this.kule.filter(f); this.wzrok = this.wzrok.filter(f);
    const kl = new Set(); for (const b of lista) for (let i = Math.floor(b.x0 / SIATKA); i <= Math.floor(b.x1 / SIATKA); i++) for (let j = Math.floor(b.z0 / SIATKA); j <= Math.floor(b.z1 / SIATKA); j++) kl.add(i * 4096 + j);
    for (const k of kl) { const t = this.kosz.get(k); if (!t) continue; if (!this._org.kosz.has(k)) this._org.kosz.set(k, t); this.kosz.set(k, t.filter(f)); }
  };
  // burzy grupę i wszystko kruche, co na niej stało; zwraca listę zburzonych grup
  S.zburz = function (id) {
    const wyn = [], st = [id], gr = this.mapa.grupy;
    while (st.length) {
      const g = gr[st.pop()]; if (this.zburzone.has(g.id)) continue; this.zburzone.add(g.id); this._usun(g.b); wyn.push(g); if (g.b.some((b) => b.ruch !== false)) this.zmiany.push({ x0: g.x0, x1: g.x1, z0: g.z0, z1: g.z1 });
      for (const h of gr) if (!this.zburzone.has(h.id) && h.b.some((b) => g.b.some((a) => b.y0 > a.y0 + 0.3 && Math.abs(b.y0 - a.y1) < 0.12 && Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > (b.x1 - b.x0) * 0.25 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > (b.z1 - b.z0) * 0.25))) st.push(h.id);
    }
    if (wyn.length) this.wersja++; return wyn;
  };
  S.stlucz = function (nr) { if (this.stluczone.has(nr)) return false; this.stluczone.add(nr); this._usun([this.mapa.szyby[nr].b]); return true; };
  S.odbuduj = function () {
    if (this._org) { const o = this._org; this.ruch = o.ruch; this.kule = o.kule; this.wzrok = o.wzrok; for (const [k, t] of o.kosz) this.kosz.set(k, t); }
    const byly = this.zburzone.size; this._org = null; this.zburzone.clear(); this.stluczone.clear(); this.zmiany.length = 0; if (byly) { this.wersja++; this.zmiany.push(null); } // null = powrót do stanu początkowego
  };
  // całe szyby na drodze promienia, od najbliższej
  S.szybyNa = function (o, d, max) {
    const L = []; const Z = this.mapa.szyby; if (!Z) return L;
    for (let n = 0; n < Z.length; n++) {
      if (this.stluczone.has(n)) continue; const b = Z[n]; let a = -1e9, c = 1e9;
      for (const q of ['x', 'y', 'z']) { const i = 1 / (d[q] || 1e-9), p = (b[q + '0'] - o[q]) * i, r = (b[q + '1'] - o[q]) * i; a = Math.max(a, Math.min(p, r)); c = Math.min(c, Math.max(p, r)); }
      if (a <= c && c >= 0 && a < max) L.push({ nr: n, t: Math.max(0, a) });
    }
    return L.sort((a, b) => a.t - b.t);
  };
  const blisko = (P, b) => ({ x: GRA.clamp(P.x, b.x0, b.x1), y: GRA.clamp(P.y, b.y0, b.y1), z: GRA.clamp(P.z, b.z0, b.z1) });
  const odl = (P, q) => Math.hypot(P.x - q.x, P.y - q.y, P.z - q.z);

  // ---------------------------------------------------------------- symulacja
  const Y = GRA.Symulacja.prototype;
  // co wybuch w punkcie P niszczy: od najbliższych, bo dopiero rozwalona skrzynia odsłania ścianę za nią
  Y._niszcz = function (P, kto, sila) {
    const w = this.swiat, L = [], M = sila || 1, WY = GRA.WYBUCHOWE || {}; if (!this.mapa.grupy) return;
    for (const g of this.mapa.grupy) { if (w.zburzone.has(g.id) || g.x0 - P.x > 5 || P.x - g.x1 > 5 || g.z0 - P.z > 5 || P.z - g.z1 > 5) continue; let naj = null, bd = GRA.WYBUCH[g.typ] * (WY[g.typ] ? Math.min(1, M + 0.05) : M); for (const b of g.b) { const q = blisko(P, b), d = odl(P, q); if (d <= bd) { bd = d; naj = q; } } if (naj) L.push({ g, q: naj, d: bd }); }
    L.sort((a, b) => a.d - b.d);
    for (const { g, q, d } of L) {
      if (w.zburzone.has(g.id)) continue;
      if (d > 0.05) { const dir = { x: (q.x - P.x) / d, y: (q.y - P.y) / d, z: (q.z - P.z) / d }, h = w.promien(P, dir, d - 0.03, 'kule'); if (h && !(h.b && h.b.kr === g.id)) continue; }
      if (WY[g.typ]) { this._odpal(g.id, kto, 0.18 + 0.09 * d + this.los() * 0.08); continue; } // butla obok wybucha chwilę później
      for (const z of w.zburz(g.id)) this.zd('zniszczenie', { kr: z.id, rodzaj: z.typ, x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2, z: (z.z0 + z.z1) / 2, od: { x: P.x, y: P.y, z: P.z } });
    }
    const Z = this.mapa.szyby || []; for (let n = 0; n < Z.length; n++) { if (w.stluczone.has(n)) continue; const q = blisko(P, Z[n]), d = odl(P, q); if (d > GRA.WYBUCH.szklo * M || (d > 2.5 && !w.widac(P, q, 'kule'))) continue; const k = d || 1; this._szyba(n, q, { x: (q.x - P.x) / k, y: (q.y - P.y) / k, z: (q.z - P.z) / k }); }
  };
  Y._szyba = function (nr, k, d) { if (this.swiat.stlucz(nr)) this.zd('szklo', { nr, x: k.x, y: k.y, z: k.z, d }); };
  // pocisk (albo rzucony granat) przebija wszystkie szyby na swojej drodze
  Y._przezSzyby = function (o, d, t) { if (this.mapa.szyby && this.mapa.szyby.length) for (const s of this.swiat.szybyNa(o, d, t)) this._szyba(s.nr, { x: o.x + d.x * s.t, y: o.y + d.y * s.t, z: o.z + d.z * s.t }, d); };

  // ---------------------------------------------------------------- nawigacja botów
  const N = GRA.Nawigacja.prototype;
  // Przelicza siatkę dróg tylko wokół zmienionego miejsca; stary stan zostaje w dzienniku do odtworzenia
  N.przebuduj = function (r) {
    this._sz = null; if (!this._dz) this._dz = { kol: new Map(), n: new Map(), N: this.w.length, ok: this.ok, ile: this.ile, dobre: this.dobre };
    const D = this._dz, gr = (v, o, n) => GRA.clamp(Math.floor(v - o), 0, n - 1), i0 = gr(r.x0 - 0.9, this.g.x0, this.nx), i1 = gr(r.x1 + 0.9, this.g.x0, this.nx), j0 = gr(r.z0 - 0.9, this.g.z0, this.nz), j1 = gr(r.z1 + 0.9, this.g.z0, this.nz);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const c = j * this.nx + i, stare = this.kol[c]; if (!D.kol.has(c)) D.kol.set(c, stare);
      this.kol[c] = this._wezly(i, j).map((n) => stare.find((q) => Math.abs(q.y - n.y) < 0.02) || (n.i = this.w.length, this.w.push(n), n));
    }
    for (let j = Math.max(0, j0 - 1); j <= Math.min(this.nz - 1, j1 + 1); j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(this.nx - 1, i1 + 1); i++) for (const a of this.kol[j * this.nx + i]) { if (a.i < D.N && !D.n.has(a)) D.n.set(a, [a.s, a.kara]); if (!this._doZr) this._doZr = new Map(); this._doZr.set(a, [i, j]); }
    // węzły, których już nie ma (np. wierzch rozbitej skrzyni), wypadają z obiegu
    const zyw = new Uint8Array(this.w.length); for (const k of this.kol) for (const n of k) zyw[n.i] = 1; this.zyw = zyw; this._g = null;
  };
  // liczy przejścia najwyżej dla n węzłów naraz; true = wszystko gotowe
  N.pracuj = function (n) { const m = this._doZr; if (!m) return true; for (const [a, [i, j]] of m) { if (n-- <= 0) return false; m.delete(a); if (this.zyw[a.i]) this._krawedzie(a, i, j); } this._doZr = null; return true; };
  N.odtworz = function () { this._doZr = null; const D = this._dz; if (!D) return; this._sz = null; this._doOdtw = true; for (const [c, k] of D.kol) this.kol[c] = k; for (const [n, [s, kara]] of D.n) { n.s = s; n.kara = kara; } this.w.length = D.N; this.ok = D.ok; this.ile = D.ile; this.dobre = D.dobre; this.zyw = null; this._g = null; this._dz = null; };

  // przy wczytywaniu: przeglądarka tłumaczy często używane funkcje na szybki kod dopiero po kilku użyciach, więc używa się ich przed meczem
  // próbne szukanie dróg przed meczem: przeglądarka przyspiesza kod, który już działał. Za drugim razem wystarczy krócej.
  let rozgrzane = 0;
  N.rozgrzej = async function (oddech) { const D = this.dobre, l = GRA.losowy(9), los = () => D[Math.floor(l() * D.length)], raz = rozgrzane++ ? 6 : 24; for (let i = 0; i < raz; i++, await oddech()) this.droga(los(), los(), (m) => (Math.sin(m.x) + 1) * 0.3); if (!this.zyw) { for (let i = 0; i < (raz > 8 ? 12 : 4); i++) { const z = this.zyw; this.zyw = i % 4 ? new Uint8Array(this.w.length).fill(1) : null; this._spojne(); this.zyw = z; await oddech(); } this.zyw = null; } };

  // boty: po każdej zmianie najpierw drogi (po kawałku, żeby nie przycinało), potem spójność i nowe trasy
  const O = GRA.Boty && GRA.Boty.prototype; if (!O) return;
  O.odswiezDrogi = function () {
    const w = this.s.swiat, z = w.zmiany; if (this._wer === undefined) this._wer = w.wersja;
    /* chwila oddechu po wybuchu: w tej samej klatce komputer ma już dość pracy z obrazem */
    if (z.length && !z[0]) { while (z.length && !z[0]) z.shift(); this.naw.odtworz(); this._ile = 0; this._trasy = this._et = null; this._got = this._sp = false; this._ruszone = null; return; }
    if (z.length > (this._ile || 0)) this._czek = 5; this._ile = z.length;
    if (z.length) { if (this._czek > 0) { this._czek--; return; } const r = z.shift(); this._ile = z.length; this.naw.przebuduj(r); this._sp = true; this._et = null; (this._ruszone = this._ruszone || []).push(r); return; }
    if (this.naw._doOdtw) { this.naw._doOdtw = false; this.naw._spojne(); return; }
    if (this._trasy) { const b = this._trasy.pop(); if (!this._trasy.length) this._trasy = null; if (b.droga && b.g.zywy && (!b.docel || !b._idz(b.docel))) b.droga = null; return; } // jedna nowa trasa na krok
    if (this._sp && this.naw.pracuj(12)) { if (!this._got) { this._got = true; return; } if (!this._et) this._et = this.naw._etapy(); if (!this._et.next().done) return; this._et = null; this._got = this._sp = false; const R = this._ruszone; this._ruszone = null; const T = this.lista.filter((b) => b.droga && b.droga.some((p) => R.some((r) => p.x > r.x0 - 1.5 && p.x < r.x1 + 1.5 && p.z > r.z0 - 1.5 && p.z < r.z1 + 1.5))); this._trasy = T.length ? T : null; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
