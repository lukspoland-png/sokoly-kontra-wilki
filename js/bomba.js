// BOMBA: tryb, w którym jedna drużyna podkłada, a druga pilnuje i rozbraja. Czysta logika (bez ekranu), zadziała też na serwerze.
// Klawisz akcji (rozkaz.uzyj) trzymany bez ruchu: podkładanie albo rozbrajanie. rozkaz.upusc: odłożenie bomby.
// Atakujący zawsze startują od zachodu (x < 0), a miejsca podłożenia są po stronie obrońców. W połowie meczu drużyny zamieniają się stronami.
(function (G) {
  'use strict';
  const GRA = G.GRA;
  // czasy w sekundach; poziomy trudności mogą je zmienić (GRA.TRUDNOSC[..].bomba)
  GRA.BOMBA = { podkladanie: 2.6, rozbrajanie: 5, lont: 45, runda: 120, r: 2.8, siega: 1.6, bierze: 1.1, wybuch: { r: 16, sila: 300, niszcz: 2.4 } };
  GRA.TRYBY = { bomba: 'Bomba', eliminacja: 'Wybij wszystkich' };
  // miejsca podłożenia: środek koła i krótka nazwa widoczna na ekranie
  GRA.MIEJSCA = {
    zamek: [{ x: 15, z: -20, nazwa: 'przy studni' }, { x: 23, z: 14.5, nazwa: 'przy wozie z sianem' }],
    las: [{ x: 13, z: -20, nazwa: 'między drzewami' }, { x: 18.5, z: 16.5, nazwa: 'za chatą' }],
    miasto: [{ x: 22.5, z: -28.5, nazwa: 'za kawiarnią' }, { x: 18, z: 12.5, nazwa: 'w sklepie' }],
    port: [{ x: 12.5, z: -11.5, nazwa: 'na nabrzeżu' }, { x: 27, z: 15, nazwa: 'przy biurze portu' }],
  };
  Object.assign(GRA.KASA, { podlozenie: 300, rozbrojenie: 400, zaBombe: 250 });
  Object.assign(GRA.ZA_CO, { podlozenie: 'podłożenie bomby', rozbrojenie: 'rozbrojenie bomby', zaBombe: 'bomba była podłożona' });

  Object.assign(GRA.Symulacja.prototype, {
    // przed rozstawieniem graczy: kto atakuje w tej rundzie i kto skąd startuje
    _strony() {
      if (this.tryb !== 'bomba') return;
      if (!this.BO) { this.BO = Object.assign({}, GRA.BOMBA); this.atak = 'A'; this.miejsca = GRA.MIEJSCA[this.mapa.id].map((m, i) => Object.assign({ nr: i + 1, r: this.BO.r, y: this.swiat.podloga(m.x, 2.4, m.z) }, m)); }
      this.zmianaPo = Math.max(1, this.doWygranej - 1); this.zmiana = this.runda === this.zmianaPo + 1; if (this.zmiana) this.atak = this.atak === 'A' ? 'B' : 'A';
      for (const d of ['A', 'B']) this.strona[d] = d === this.atak ? 'A' : 'B';
    },
    // po rozstawieniu: bombę dostaje co rundę ktoś inny z atakujących
    _nowaBomba() {
      if (this.tryb !== 'bomba') return; const L = this.gracze.filter((g) => g.druzyna === this.atak), g = L[(this.runda - 1) % L.length];
      this.bomba = { stan: 'niesie', kto: g.id, x: g.x, y: g.y, z: g.z, lont: 0, miejsce: null, odKogo: -1, odKiedy: 0 };
    },
    maBombe(g) { return !!this.bomba && this.bomba.stan === 'niesie' && this.bomba.kto === g.id; },
    miejsceTu(x, y, z) { for (const m of this.miejsca || []) if (Math.hypot(x - m.x, z - m.z) < m.r && Math.abs(y - m.y) < 1.3) return m; return null; },
    // co postać może teraz zrobić z bombą, gdy przytrzyma klawisz akcji
    coZBomba(g) {
      const b = this.bomba; if (!b || !g.zywy || this.faza !== 'walka') return null;
      if (this.maBombe(g)) return this.miejsceTu(g.x, g.y, g.z) ? 'podklada' : null;
      return b.stan === 'podlozona' && g.druzyna !== this.atak && Math.hypot(b.x - g.x, b.z - g.z) < this.BO.siega && Math.abs(b.y - g.y) < 1.3 ? 'rozbraja' : null;
    },
    // jeden krok trzymania klawisza; prawda = ręce zajęte bombą (nie strzela, kuca)
    _przyBombie(g, r, dt) {
      const co = this.coZBomba(g), chce = co && r.uzyj && !r.przod && !r.bok && !r.skok && !r.strzal && g.naZiemi && !g.rzut;
      if (!chce) { if (g.robi) { this.zd('przerwane', { id: g.id, co: g.robi.co }); g.robi = null; } return !!co && r.uzyj; }
      if (Math.hypot(g.vx, g.vz) > 1.2 && !g.robi) return true; // najpierw się zatrzymuje
      if (!g.robi) { g.robi = { co, t: 0, ile: co === 'podklada' ? this.BO.podkladanie : this.BO.rozbrajanie }; g.przel = 0; this.zd('robi', { id: g.id, co, x: g.x, y: g.y, z: g.z }); }
      g.robi.t += dt * (g.wprawa || 1); if (g.robi.t < g.robi.ile) return true;
      g.robi = null; if (co === 'podklada') this._podloz(g); else this._rozbroj(g); return true;
    },
    _podloz(g) {
      const b = this.bomba, d = GRA.kierunek(g.yaw, 0); let x = g.x + d.x * 0.6, z = g.z + d.z * 0.6; const y = this.swiat.podloga(x, g.y + 0.3, z);
      if (!this.miejsceTu(x, g.y, z) || !this.swiat.wolne(x, y + 0.05, z, 0.5) || Math.abs(y - g.y) > 0.6) { x = g.x; z = g.z; }
      Object.assign(b, { stan: 'podlozona', kto: g.id, x, z, y: this.swiat.podloga(x, g.y + 0.3, z), lont: this.BO.lont, miejsce: this.miejsceTu(g.x, g.y, g.z).nr, pik: 0 }); this.licznik = b.lont;
      this._wyplac(g, GRA.KASA.podlozenie, 'podlozenie'); this.zd('podlozona', { id: g.id, nr: b.miejsce, x, y: b.y, z }); if (this._rozkazyPoPodlozeniu) this._rozkazyPoPodlozeniu();
    },
    _rozbroj(g) { this.bomba.stan = 'rozbrojona'; this._wyplac(g, GRA.KASA.rozbrojenie, 'rozbrojenie'); this.zd('rozbrojona', { id: g.id, x: this.bomba.x, y: this.bomba.y, z: this.bomba.z }); this._koniecRundy(g.druzyna, 'rozbrojenie'); },
    // bomba ląduje pod nogami (śmierć) albo krok przed postacią (klawisz)
    _upusc(g, sam) {
      if (!this.maBombe(g)) return; let x = g.x, z = g.z; if (sam) { const d = GRA.kierunek(g.yaw, 0), o = { x: g.x, y: g.y + 0.6, z: g.z }; for (const l of [1.5, 0.8]) if (!this.swiat.promien(o, { x: d.x, y: 0, z: d.z }, l + 0.35, 'ruch') && Math.abs(this.swiat.podloga(g.x + d.x * l, g.y + 0.4, g.z + d.z * l) - g.y) < 0.7) { x += d.x * l; z += d.z * l; break; } }
      Object.assign(this.bomba, { stan: 'lezy', kto: -1, x, z, y: this.swiat.podloga(x, g.y + 0.4, z), odKogo: g.id, odKiedy: this.czas }); g.robi = null; this.zd('bombaLezy', { id: g.id, sam: !!sam, x, y: this.bomba.y, z });
    },
    _podnies() {
      const b = this.bomba; b.y = this.swiat.podloga(b.x, b.y + 0.2, b.z); // zburzona podłoga: bomba spada niżej
      for (const g of this.gracze) if (g.zywy && g.druzyna === this.atak && Math.hypot(b.x - g.x, b.z - g.z) < this.BO.bierze && Math.abs(b.y - g.y) < 1.3 && !(g.id === b.odKogo && this.czas - b.odKiedy < 2)) { b.stan = 'niesie'; b.kto = g.id; this.zd('bombaWzieta', { id: g.id, x: b.x, y: b.y, z: b.z }); return; }
    },
    // zasady rundy z bombą. Remisów nie ma: zawsze ktoś wygrywa
    _zasadyBomby(dt) {
      const b = this.bomba, at = this.atak, ob = at === 'A' ? 'B' : 'A', a = this.zywi(at).length, o = this.zywi(ob).length;
      if (b.stan === 'niesie') { const g = this.gracze[b.kto]; b.x = g.x; b.y = g.y; b.z = g.z; } else if (b.stan === 'lezy') this._podnies();
      if (b.stan === 'podlozona') { // po podłożeniu liczy się już tylko bomba albo wybicie obrońców
        b.lont = Math.max(0, b.lont - dt); this.licznik = b.lont; b.pik -= dt;
        if (b.pik <= 0 && b.lont > 0.15) { b.pik = GRA.clamp(b.lont * 0.03, 0.11, 1.1); this.zd('pik', { x: b.x, y: b.y, z: b.z, lont: b.lont }); }
        if (!o) this._koniecRundy(at, 'eliminacja'); else if (b.lont <= 0) this._wybuchBomby(at);
      } else if (!a) this._koniecRundy(ob, 'eliminacja'); else if (!o) this._koniecRundy(at, 'eliminacja');
      else if (this.licznik <= 0 && !this.gracze.some((g) => g.robi)) this._koniecRundy(ob, 'czas'); // zaczęte podkładanie można jeszcze dokończyć
    },
    _wybuchBomby(at) {
      const b = this.bomba, W = this.BO.wybuch, P = { x: b.x, y: b.y + 0.4, z: b.z }; b.stan = 'wybuchla'; this.zd('wybuch', { x: b.x, y: b.y, z: b.z, rodzaj: 'bomba', nx: 0, nz: 0 }); this._koniecRundy(at, 'wybuch');
      for (const w of this.gracze) { // bomba nie wybiera: rani każdego w pobliżu, ściana osłania częściowo
        if (!w.zywy) continue; const sr = { x: w.x, y: w.y + w.h * 0.55, z: w.z }, d = Math.hypot(sr.x - P.x, sr.y - P.y, sr.z - P.z); if (d > W.r) continue;
        this.rana(w, W.sila * Math.pow(1 - d / W.r, 1.2) * (this.swiat.widac(P, sr, 'kule') || this.swiat.widac(P, this.oczy(w), 'kule') ? 1 : 0.35), null, 'bomba');
      }
      this._niszcz(P, b.kto, W.niszcz); for (const k of [[3.2, 0], [-3.2, 0], [0, 3.2], [0, -3.2]]) if (this.swiat.widac(P, { x: P.x + k[0], y: P.y + 0.6, z: P.z + k[1] }, 'kule')) this._niszcz({ x: P.x + k[0], y: P.y + 0.6, z: P.z + k[1] }, b.kto, 1.4);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
