// BUTLE Z GAZEM I GAŚNICE: rzeczy, które wybuchają od strzału, granatu, a butla także od ognia (działa też w Node).
// Każda jest osobną częścią mapy do zniszczenia (patrz zniszczenia.js), więc w nowej rundzie sama wraca na miejsce.
(function (G) {
  'use strict';
  const GRA = G.GRA, B = GRA.Budowa.prototype, Y = GRA.Symulacja.prototype;
  // sila: obrażenia w środku, r: zasięg [m], niszcz: jak daleko burzy w porównaniu z granatem
  GRA.WYBUCHOWE = {
    butla: { nazwa: 'Wybuch butli z gazem', sila: 125, r: 8.5, niszcz: 1, ogien: { r: 1.5, t: 2.6 } },
    gasnica: { nazwa: 'Wybuch gaśnicy', sila: 60, r: 4.5, niszcz: 0.45, chmura: { r: 3.1, t: 7 } },
  };
  Object.assign(GRA.WYBUCH, { butla: 4.5, gasnica: 3 }); // z jakiej odległości odpala je inny wybuch

  // ---- na mapie: butla stoi na podłodze, gaśnica wisi na ścianie (y = spód, kier jak w wyposazenie.js)
  B.butla = function (x, y, z, o) { return this.kruche('butla', () => { this.b(x - 0.17, y, z - 0.17, x + 0.17, y + 1.35, z + 0.17, 'metal', { widok: false, mapka: false, wzrok: false }); this.k('rek', Object.assign({ n: 'butla', x, y, z, ry: 0, zi: Math.round(Math.abs(x * 31 + z * 17)) }, o)); }); };
  B.gasnica = function (x, y, z, kier) {
    const W = [[-0.14, 0, 0.14, 0.26], [0, -0.14, 0.26, 0.14], [-0.14, -0.26, 0.14, 0], [-0.26, -0.14, 0, 0.14]][kier || 0];
    return this.kruche('gasnica', () => { this.b(x + W[0], y - 0.04, z + W[1], x + W[2], y + 0.68, z + W[3], 'metal', { widok: false, mapka: false, wzrok: false, ruch: false }); this.k('rek', { n: 'gasnica', x, y, z, ry: ((kier || 0) * Math.PI) / 2 }); });
  };
  // spis po zbudowaniu mapy: środek i strona, w którą rzecz jest zwrócona
  const domknij = GRA.domknijMape;
  GRA.domknijMape = (m) => {
    domknij(m); m.wybuchowe = [];
    for (const g of m.grupy) { if (!GRA.WYBUCHOWE[g.typ]) continue; const k = m.ksztalty.find((q) => q.kr === g.id && q.typ === 'rek'), sc = g.typ === 'gasnica'; m.wybuchowe.push({ kr: g.id, typ: g.typ, x: (g.x0 + g.x1) / 2, y: g.y0, z: (g.z0 + g.z1) / 2, wys: g.y1 - g.y0, nx: sc ? Math.round(Math.sin(k.ry)) : 0, nz: sc ? Math.round(Math.cos(k.ry)) : 0 }); }
    return m;
  };

  // ---- w grze
  Y._zerujWybuchowe = function () { this.lonty = []; this.chmury = []; this.grzanie = new Map(); };
  Y.calaButla = function (w) { return !this.swiat.zburzone.has(w.kr); };
  // odpala z opóźnieniem; kto = numer gracza, któremu liczy się skutek
  Y._odpal = function (kr, kto, za) { if (this.swiat.zburzone.has(kr) || this.lonty.some((l) => l.kr === kr)) return; this.lonty.push({ kr, kto: kto || 0, t: za || 0 }); };
  Y._postrzal = function (b, g) { if (!b || b.kr === undefined || !this.mapa.wybuchowe.length) return; const q = this.mapa.grupy[b.kr]; if (q && GRA.WYBUCHOWE[q.typ]) this._odpal(b.kr, g.id, 0.03); };
  Y._wybuchowe = function (dt) {
    const L = this.mapa.wybuchowe; if (!L || !L.length) return;
    for (let i = this.chmury.length - 1; i >= 0; i--) { this.chmury[i].t -= dt; if (this.chmury[i].t <= 0) this.chmury.splice(i, 1); }
    if (this.ognie.length) for (const w of L) { // butla podgrzewana ogniem
      if (w.typ !== 'butla' || !this.calaButla(w)) continue; const o = this.wOgniu(w.x, w.y + 0.05, w.z, 0.15); if (!o) continue; const l = Math.hypot(w.x - o.x, w.z - o.z), h = l > 0.05 && this.swiat.promien({ x: o.x, y: o.y + 0.6, z: o.z }, { x: (w.x - o.x) / l, y: 0, z: (w.z - o.z) / l }, l, 'kule'); if (h && !(h.b && h.b.kr === w.kr)) continue; // ściana między ogniem a butlą
      const t = (this.grzanie.get(w.kr) || 0) + dt; this.grzanie.set(w.kr, t); if (t > 0.7) this._odpal(w.kr, o.kto, 0);
    }
    for (let i = this.lonty.length - 1; i >= 0; i--) { const l = this.lonty[i]; l.t -= dt; if (l.t <= 0) { this.lonty.splice(i, 1); this._rozerwij(l.kr, l.kto); } }
  };
  Y._rozerwij = function (kr, kto) {
    const w = this.mapa.wybuchowe.find((q) => q.kr === kr), T = GRA.WYBUCHOWE[w.typ]; if (!this.calaButla(w)) return;
    const P = { x: w.x + w.nx * 0.25, y: w.typ === 'butla' ? w.y + 0.1 : w.y + 0.2, z: w.z + w.nz * 0.25 };
    for (const z of this.swiat.zburz(kr)) this.zd('zniszczenie', { kr: z.id, rodzaj: z.typ, x: P.x, y: P.y + 0.5, z: P.z, od: P });
    this._wybuch(Object.assign({ kto, nx: w.nx, nz: w.nz }, P), Object.assign({ czym: w.typ }, T));
    if (T.ogien && !this.ognie.some((o) => Math.hypot(o.x - P.x, o.z - P.z) < 2.6 && Math.abs(o.y - w.y) < 1)) { const o = { id: ++this.nrG, x: P.x, y: w.y, z: P.z, r: T.ogien.r, t: T.ogien.t, kto, czym: 'butla' }; this.ognie.push(o); this.zd('ogien', o); }
    if (T.chmura) this.chmury.push({ id: ++this.nrG, x: P.x + w.nx * 1.3, y: P.y + 0.5, z: P.z + w.nz * 1.3, r: T.chmura.r, t: T.chmura.t, t0: T.chmura.t });
  };
  // jak gęsty jest proszek w tym miejscu (0..1)
  GRA.gestosc = (c) => Math.min(1, (c.t0 - c.t) * 3 + 0.2) * Math.min(1, c.t / 1.6);
  // czy chmura proszku zasłania widok między punktami a i b
  Y.zaslona = function (a, b) {
    for (const c of this.chmury) {
      const R = c.r * 0.85 * GRA.gestosc(c), d = [b.x - a.x, b.y - a.y, b.z - a.z], e = [a.x - c.x, a.y - c.y, a.z - c.z], A = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-6, H = e[0] * d[0] + e[1] * d[1] + e[2] * d[2], D = H * H - A * (e[0] * e[0] + e[1] * e[1] + e[2] * e[2] - R * R);
      if (D > 0) { const q = Math.sqrt(D), t0 = Math.max(0, (-H - q) / A), t1 = Math.min(1, (-H + q) / A); if ((t1 - t0) * Math.sqrt(A) > 1.1) return true; } // cienki skrawek chmury jeszcze przepuszcza wzrok
    }
    return false;
  };
  // czy w promieniu r stoi cała butla albo gaśnica (typ: tylko dany rodzaj)
  Y.wybuchowePrzy = function (x, y, z, r, typ) { let naj = null, bd = r; for (const w of this.mapa.wybuchowe || []) { if ((typ && w.typ !== typ) || Math.abs(w.y - y) > 2.5) continue; const d = Math.hypot(w.x - x, w.z - z); if (d < bd && this.calaButla(w)) { bd = d; naj = w; } } return naj; };
})(typeof window !== 'undefined' ? window : globalThis);
