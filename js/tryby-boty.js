// BOTY W NOWYCH TRYBACH: atak i obrona flagi, pogoń za niosącym, eskorta, polowanie i walka na noże.
(function (G) {
  'use strict';
  const GRA = G.GRA, odl = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), kat = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
  Object.assign(GRA.Bot.prototype, {
    _zFlaga() {
      const s = this.s, g = this.g, d = this.d, moja = s.flagi[g.druzyna], ich = s._wrogaFlaga(g), B = { x: moja.bx, y: moja.by, z: moja.bz }, c = s.czas;
      const P = !(this.p.flagaLuz && s.ludzie && !s.gracze.some((w) => !w.bot && w.druzyna === g.druzyna)); // Łatwy: przeciwnicy człowieka nie pędzą z flagą ani po flagę, przystają i strzelają
      if (g.flaga) return this._zad('donosi', () => ({ ...B, o: { r: 0.6, pilnie: P, prze: P, podejdz: true } }));
      const wolne = [...d.kto.values()].filter((b) => b.g.zywy && !b.g.polec && !b.g.flaga), najb = (p, bez) => { let n = null, bd = 1e9; for (const b of wolne) { if (b === bez) continue; const q = odl(b.g, p) + Math.abs(b.g.y - p.y) * 2 + (b.cel ? 6 : 0) - (b === d.odz || b === d.podn ? 4 : 0); if (q < bd) { bd = q; n = b; } } return n; };
      d.odz = moja.stan === 'lezy' ? najb(moja) : null; d.podn = ich.stan === 'lezy' ? najb(ich, wolne.length > 1 ? d.odz : null) : null;
      if (d.odz === this) return this._zad('odzyskuje' + moja.odKiedy.toFixed(1), () => ({ x: moja.x, y: moja.y, z: moja.z, o: { r: 0.5, pilnie: true, prze: true, podejdz: true } }));
      if (d.podn === this) return this._zad('podnosiF' + ich.odKiedy.toFixed(1), () => ({ x: ich.x, y: ich.y, z: ich.z, o: { r: 0.5, pilnie: true, prze: true, podejdz: true } }));
      if (moja.stan === 'niesie') { // pogoń: najbliższy; jeśli ma bliżej do bazy wroga niż niosący, zastępuje mu drogę
        const L = wolne.slice().sort((a, b) => odl(a.g, moja) - odl(b.g, moja)).slice(0, 1); if (L.includes(this)) {
          const X = { x: ich.bx, y: ich.by, z: ich.bz }, mj = odl(g, X); if (odl(g, moja) > 16 && mj < odl(moja, X) - 4 && P) return this._zad('odcina', () => Object.assign({}, this._miejsceObok(X, 2, 6), { o: { r: 1, pilnie: true, patrz: kat(X, B), rozgl: 1 } }));
          return this._zad('goni' + Math.floor(c / 1.3 + g.id * 0.3), () => ({ x: moja.x, y: moja.y, z: moja.z, o: { r: 1, pilnie: P, prze: P, podejdz: true } }));
        }
      }
      // jeden z drużyny zostaje przy fladze (przez pierwsze 4 minuty, potem atakują wszyscy); co kilkanaście sekund rolę może przejąć ktoś, kto stoi bliżej
      if (wolne.length > 1 && (!d.obronca || !wolne.includes(d.obronca) || c > d.obrT)) { d.obrT = c + 15; d.obronca = wolne.reduce((a, b) => (odl(b.g, B) - (b === d.obronca ? 10 : 0) < odl(a.g, B) - (a === d.obronca ? 10 : 0) ? b : a)); }
      if (d.obronca === this && wolne.length > 1 && s.licznik > s.dlRundy - GRA.FLAGA.broni) { const e = Math.floor((c + g.id * 5) / 16); return this._zad('strzezeFlagi' + e, () => { const q = this._miejsceObok(B, 3, 10, 1); return Object.assign({}, q, { o: { r: 1, luz: true, rozgl: 1.1, patrz: kat(B, { x: 0, z: this.los.zakres(-14, 14) }) } }); }); }
      if (ich.stan === 'niesie' && s.gracze[ich.kto].druzyna === g.druzyna) return this._zaKims(s.gracze[ich.kto], 'eskorta');
      const da = odl(g, { x: ich.bx, z: ich.bz }), blisko = da < 16; return this._zad('poFlage' + blisko, () => ({ x: ich.bx, y: ich.by, z: ich.bz, o: { r: 0.5, podejdz: true, pilnie: P, prze: P, luz: da > 30 } }));
    },
    // noże i każdy na każdego: idzie mniej więcej tam, gdzie jest najbliższy wróg, żeby mecz się nie ciągnął
    _poluj() {
      const s = this.s, g = this.g, noz = s.tryb === 'noze', t = s.dlRundy - s.licznik; if (noz ? t < 8 : this.los() > 0.6) return false; let naj = null, bd = 1e9;
      for (const w of s.gracze) { if (!w.zywy || w.druzyna === g.druzyna) continue; const d = odl(w, g) + this.los() * (noz ? 6 : 25); if (d < bd) { bd = d; naj = w; } } if (!naj) return false;
      const e = noz ? (t > s.tr.wszyscyWidza ? 1.5 : 6) : 10, p = this.n.najblizszy({ x: naj.x + this.los.zakres(-e, e), y: naj.y, z: naj.z + this.los.zakres(-e, e) }, 6); this.polT = s.czas + 3.5; return !!p && this._idz(p);
    },
    // dojście do widocznego wroga z nożem w ręku, gdy prosto się nie da (barierka, schody, inne piętro)
    _dojdz(w, d) {
      const g = this.g, c = this.s.czas; if (Math.abs(w.y - g.y) < 0.7 && (d < 1.8 || this.n.prosto(g, w))) { this.droga = null; return null; }
      if ((!this.droga || c > (this.dojT || 0)) && !this.licze && !this.n.licz) { this.dojT = c + 0.8; this._idz(w); }
      while (this.droga && this.iDr < this.droga.length) { const q = this.droga[this.iDr], l = Math.hypot(q.x - g.x, q.z - g.z); if (l < 0.45 && Math.abs(q.y - g.y) < 1.2) { this.iDr++; continue; } return [(q.x - g.x) / l, (q.z - g.z) / l]; } return null;
    },
    // po śmierci: ustala zakupy i robi je, zanim wróci
    _zakupyPoSmierci() { const r = this.g.rozkaz; if (!this.koszyk) this.koszyk = this._plan(); if (!r.zakup) r.zakup = this.koszyk.shift() || null; },
    _powrot() { if (this.idePo && this.d.rez.get(this.idePo.id) === this) this.d.rez.delete(this.idePo.id); this.reset(); this.czekaj = this.los() * 0.4; },
  });
})(typeof window !== 'undefined' ? window : globalThis);
