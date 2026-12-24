// ROZKAZY dla kolegów z drużyny: „za mną”, „pilnuj tu” i odwołanie. Rozkaz leży na postaci (g.polec), wykonują go boty (js/zadania.js).
// Wydaje się go przez rozkaz.komenda = { co: 'zaMna' | 'pilnuj' | 'odwolaj', kogo: null (wszyscy) albo id }.
// Rozkaz znika: po śmierci wykonującego, „za mną” także po śmierci wydającego, na początku rundy, a u obrońców w chwili podłożenia bomby.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  GRA.ROZKAZY = { zaMna: { nazwa: 'Za mną', stan: 'idzie za tobą' }, pilnuj: { nazwa: 'Pilnuj tu', stan: 'pilnuje' }, odwolaj: { nazwa: 'Odwołuję', stan: 'działa sam' } };
  Object.assign(GRA.Symulacja.prototype, {
    // podłoga w miejscu, na które postać patrzy
    miejsceWzroku(g) {
      const o = this.oczy(g); let d = GRA.kierunek(g.yaw, g.pitch), h = this.swiat.promien(o, d, 70, 'kule');
      if (!h && g.pitch < 0.35) { d = GRA.kierunek(g.yaw, 0); h = this.swiat.promien(o, d, 25, 'kule') || { t: 25, nx: 0, ny: 0, nz: 0 }; } // patrzy w dal: 25 m przed nim
      if (!h) return null;
      const x = o.x + d.x * h.t + h.nx * 0.6, z = o.z + d.z * h.t + h.nz * 0.6, y = o.y + d.y * h.t; return { x, y: this.swiat.podloga(x, y + (h.ny > 0.5 ? 0.3 : 0.05), z), z };
    },
    _komenda(g, k) {
      if (!GRA.ROZKAZY[k.co] || !g.zywy || this.tryb === 'kazdy') return; const L = this.gracze.filter((w) => w.bot && w.zywy && w !== g && w.druzyna === g.druzyna && (k.kogo === null || k.kogo === undefined || k.kogo === w.id));
      if (!L.length) { this.zd('rozkazNie', { id: g.id, powod: 'Nie ma kto wykonać rozkazu' }); return; }
      const p = k.co === 'pilnuj' ? this.miejsceWzroku(g) : null; if (k.co === 'pilnuj' && !p) { this.zd('rozkazNie', { id: g.id, powod: 'Popatrz na ziemię w miejscu, którego mają pilnować' }); return; }
      const nr = (this.nrRozk = (this.nrRozk || 0) + 1); L.forEach((w, i) => { w.polec = k.co === 'odwolaj' ? null : Object.assign({ co: k.co, kto: g.id, nr, kol: i, yaw: g.yaw }, p); });
      this.zd('rozkaz', Object.assign({ id: g.id, co: k.co, komu: L.map((w) => w.id), nr }, p));
    },
    _rozkazPrzepada(w, powod) { if (!w.polec) return; w.polec = null; this.zd('rozkazKoniec', { id: w.id, powod }); },
    _rozkazySmierc(w) { w.polec = null; for (const g of this.gracze) if (g.polec && g.polec.kto === w.id && g.polec.co === 'zaMna') this._rozkazPrzepada(g, 'smierc'); },
    _rozkazyPoPodlozeniu() { for (const g of this.gracze) if (g.druzyna !== this.atak) this._rozkazPrzepada(g, 'bomba'); },
  });
})(typeof window !== 'undefined' ? window : globalThis);
