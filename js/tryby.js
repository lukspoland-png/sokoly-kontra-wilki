// NOWE TRYBY: Flaga, Walka na noże i Każdy na każdego. Same zasady, bez ekranu, więc zadziałają też na serwerze.
// this.tr = cechy trybu (null w starych trybach: tam nic się nie zmienia), this.odrodzenia = po śmierci wraca się do gry.
(function (G) {
  'use strict';
  const GRA = G.GRA, SP = GRA.Symulacja.prototype, odl = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  Object.assign(GRA.TRYBY, { flaga: 'Flaga', noze: 'Walka na noże', kazdy: 'Każdy na każdego' });
  // czasy w sekundach. wraca: ile czeka się po śmierci, ochrona: jak długo po powrocie nie dostaje się obrażeń
  GRA.TRYB = {
    flaga: { doWygranej: 3, czas: 600, dogrywka: 120, wraca: 7, ochrona: 3 },
    kazdy: { doWygranej: 20, czas: 600, wraca: 3, ochrona: 2.5, poluje: true },
    noze: { czas: 100, przygotowanie: 5, wszyscyWidza: 40, poluje: true },
  };
  GRA.FLAGA = { bierze: 1.3, baza: 2.2, lezy: 20, broni: 240 }; // lezy: po tylu sekundach upuszczona flaga sama wraca do bazy; broni: jak długo jeden bot zostaje przy fladze, potem atakują wszyscy
  GRA.SKLEP_CZEKA = 20; // z otwartym sklepem po śmierci można zostać najwyżej tyle dłużej
  GRA.ZAPASY_WRACAJA = 45; // w długim meczu bez rund skrzynki po tylu sekundach znów są pełne
  // miejsca flag: otwarty teren przed startem drużyny, tak żeby mecz trwał kilka minut
  GRA.BAZY = { zamek: { A: [-33, -7], B: [33, -7] }, las: { A: [-19, 8.5], B: [19, -8.5] }, miasto: { A: [-16, 3.8], B: [16, -3.8] }, port: { A: [-35, -5], B: [35, 5] } };
  Object.assign(GRA.KASA, { flaga: 500, flagaDruz: 200, flagaPowrot: 100 });
  Object.assign(GRA.ZA_CO, { flaga: 'doniesiona flaga', flagaDruz: 'flaga dla drużyny', flagaPowrot: 'odzyskana flaga' });
  // Każdy na każdego: każdy gracz jest osobną „drużyną”, więc wszystkie zasady swój–wróg działają bez wyjątków. g.stroj = wygląd
  for (let i = 0; i < 12; i++) GRA.DRUZYNY['p' + i] = { nazwa: 'Gracz ' + (i + 1), kolor: i ? '#f2efe8' : '#ffc857' };

  Object.assign(SP, {
    // przed ustawieniem świata: tryb na noże nie ma skrzynek z zaopatrzeniem (ani ich kolizji)
    _przedMapa(tryb, mapa) {
      this.tr = GRA.TRYB[tryb] || null; this.odrodzenia = tryb === 'flaga' || tryb === 'kazdy'; this.flagi = null; this.dogrywka = false; this.zwyciezca = undefined; if (this.tr && this.tr.doWygranej) this.doWygranej = this.tr.doWygranej;
      if (tryb === 'noze') { const Z = mapa.zapasy || []; mapa.bryly = mapa.bryly.filter((b) => !Z.some((k) => b.y0 === k.y && Math.abs((b.x0 + b.x1) / 2 - k.x) < 1e-6 && Math.abs((b.z0 + b.z1) / 2 - k.z) < 1e-6 && Math.abs(b.y1 - b.y0 - 0.58) < 1e-6)); mapa.zapasy = []; }
    },
    _przedRunda() {
      if (!this.tr) return; this.postawieni = []; if (this.tr.przygotowanie) this.licznik = this.ludzie ? this.tr.przygotowanie : GRA.CZAS.przygotowanie;
      if (this.tryb === 'flaga') { this.flagi = {}; for (const d of ['A', 'B']) { const [x, z] = GRA.BAZY[this.mapa.id][d], y = this.swiat.podloga(x, 2, z); this.flagi[d] = { druzyna: d, bx: x, by: y, bz: z, x, y, z, stan: 'baza', kto: -1, t: 0, odKogo: -1, odKiedy: 0 }; } }
    },
    _poRundzie() { if (this.tryb === 'noze') for (const g of this.gracze) { g.tylkoNoz = true; for (const n in g.ammo) g.ammo[n] = { mag: 0, zapas: 0 }; g.bron = g.poprz = 'noz'; g.pancerz = 0; } },

    // ---- powroty do gry
    // punkt daleko od wrogów i poza ich wzrokiem; z flagą tylko w pobliżu własnej bazy
    _gdzieWraca(g) {
      const s = this.swiat, st = this.mapa.starty[this.strona[g.druzyna]], ja = this.flagi && this.flagi[g.druzyna], L = this.mapa.punkty.map((p) => ({ x: p[0], y: p[1], z: p[2] })).filter((p) => !ja || Math.hypot(p.x - st[1][0], p.z - st[1][1]) < 24); if (ja) for (const p of st) L.push({ x: p[0], y: 0, z: p[1], start: 5 });
      const start = this.faza === 'przygotowanie', inni = start ? this.postawieni : this.gracze.filter((w) => w.zywy && w !== g); let naj = null, bw = -1e9;
      for (const p of L) {
        p.y = s.podloga(p.x, p.start ? 3 : p.y + 0.3, p.z); if (!s.wolne(p.x, p.y + 0.02, p.z, GRA.POSTAC.H_STOI) || GRA.woda(this.mapa, p.x, p.z) && p.y < this.mapa.woda.y || (this.ognie.length && this.wOgniu(p.x, p.y, p.z, 1.5))) continue;
        let w = this.los() * 9 + (p.start || 0); for (const q of inni) { const d = odl(p, q) + Math.abs(p.y - q.y); if (d < 1.5) w -= 200; if (q.druzyna === g.druzyna) continue; if (d < 32) w -= (32 - d) * 2; if (d < 70 && s.widac({ x: p.x, y: p.y + 1.6, z: p.z }, this.oczy(q))) w -= 30; }
        if (w > bw) { bw = w; naj = p; }
      }
      return naj || { x: st[0][0], y: s.podloga(st[0][0], 3, st[0][1]), z: st[0][1] };
    },
    // po powrocie patrzy tam, gdzie jest wolna przestrzeń, najchętniej w stronę środka mapy, a nie w ścianę
    _gdziePatrzy(p) {
      const sr = Math.atan2(p.x, p.z); let naj = sr, bw = -1; for (let i = 0; i < 8; i++) { const a = sr + (i * Math.PI) / 4, h = this.swiat.promien({ x: p.x, y: p.y + 1.5, z: p.z }, GRA.kierunek(a, 0), 24, 'kule'), w = (h ? h.t : 24) + 7 * Math.cos(a - sr); if (w > bw) { bw = w; naj = a; } } return naj;
    },
    _startTrybu(g) { if (this.tryb !== 'kazdy') return null; const p = this._gdzieWraca(g); this.postawieni.push({ x: p.x, y: p.y, z: p.z, h: GRA.POSTAC.H_STOI, druzyna: g.druzyna }); return p; },
    // śmierć: broń główna zostaje, reszta sprzętu przepada
    _poSmierci(g) {
      if (!this.odrodzenia) return; g.wraca = this.czas + this.tr.wraca; g.znal = null; g.pancerz = 0; for (const n in GRA.MAKS) g.ammo[n] = { mag: 0, zapas: 0 }; g.stos = []; g.robi = null; g.rzut = null; g.ochrona = 0; g.rozkaz.zakup = null;
      if (this.tryb === 'kazdy' && this.faza === 'walka' && this.gracze.some((w) => w.zabicia >= this.doWygranej)) this._koniecMeczu('zabojstwa');
    },
    _odrodz(g) {
      const p = this._gdzieWraca(g); this._postaw(g, p.x, p.y, p.z, this._gdziePatrzy(p)); g.wraca = 0; g.ochrona = this.czas + this.tr.ochrona; this.zd('powrot', { id: g.id, x: g.x, y: g.y, z: g.z });
    },
    // ile jeszcze do powrotu (dla ekranu)
    ilePowrot(g) { return !g.zywy && g.wraca ? Math.max(0, g.wraca - this.czas) : 0; },

    // ---- przebieg: jeden krok walki w nowym trybie
    _zasadyTrybu(dt) {
      if (this.odrodzenia) {
        for (const g of this.gracze) if (!g.zywy) { this._zakupy(g); if (this.czas >= g.wraca && !(g.rozkaz.wSklepie && this.czas < g.wraca + GRA.SKLEP_CZEKA)) this._odrodz(g); }
        for (const k of this.skrzynki) if (k.otwarta && this.czas - k.kiedy > GRA.ZAPASY_WRACAJA) { k.otwarta = false; if (k.typ === 'bron') k.bron = k.bron === 'pm' ? 'strzelba' : 'pm'; }
      }
      if (this.tryb === 'flaga') { this._flagi(dt); if (this.faza !== 'walka') return; const W = this.wynik; if (this.licznik <= 0 || (this.dogrywka && W.A !== W.B)) { if (W.A !== W.B) this._koniecMeczu(this.dogrywka ? 'dogrywka' : 'czas'); else if (!this.dogrywka) { this.dogrywka = true; this.licznik = this.tr.dogrywka; this.zd('dogrywka', {}); } else this._koniecMeczu('czas'); } }
      else if (this.tryb === 'kazdy') { if (this.licznik <= 0) this._koniecMeczu('czas'); }
      else { // noże: rundy jak w zwykłym meczu; po czasie decyduje liczba żywych, potem suma zdrowia
        const a = this.zywi('A'), b = this.zywi('B'), hp = (L) => L.reduce((q, g) => q + g.hp, 0);
        if (!a.length || !b.length) this._koniecRundy(a.length ? 'A' : b.length ? 'B' : null, a.length || b.length ? 'eliminacja' : 'remis');
        else if (this.licznik <= 0) { const r = a.length - b.length || hp(a) - hp(b); this._koniecRundy(r > 0 ? 'A' : r < 0 ? 'B' : null, 'czas'); }
      }
    },
    // tabela: kto na którym miejscu
    ranking() { return this.gracze.slice().sort((a, b) => b.zabicia - a.zabicia || a.smierci - b.smierci || b.asysty - a.asysty || a.id - b.id); },
    // zwyciezca: 'A' | 'B' | drużyna gracza | null (remis)
    _koniecMeczu(powod) {
      let k = null; const W = this.wynik; if (this.tryb === 'kazdy') { const [a, b] = this.ranking(); k = b && a.zabicia === b.zabicia && a.smierci === b.smierci ? null : a.druzyna; }
      else { const z = (d) => this.gracze.reduce((q, g) => q + (g.druzyna === d ? g.zabicia : 0), 0), r = W.A - W.B || z('A') - z('B'); if (W.A === W.B) powod = 'zabojstwa'; k = r > 0 ? 'A' : r < 0 ? 'B' : null; }
      this.zwyciezca = k; this.faza = 'koniec'; this.licznik = 3.5; this.zd('koniecMeczu', { kto: k, powod });
    },
    // w trybie na noże mecz ma też górny limit rund, gdyby remisy się powtarzały
    _nozeDosc() { return this.tryb === 'noze' && this.runda >= this.doWygranej * 2 + 3; },

    // ---- flaga
    _wrogaFlaga(g) { return this.flagi ? this.flagi[g.druzyna === 'A' ? 'B' : 'A'] : null; },
    _flagi(dt) {
      for (const d of ['A', 'B']) {
        const f = this.flagi[d], F = GRA.FLAGA, blisko = (g, x, y, z, r) => Math.hypot(g.x - x, g.z - z) < r && Math.abs(g.y - y) < 1.5;
        if (f.stan === 'niesie') {
          const g = this.gracze[f.kto], b = this.flagi[g.druzyna]; f.x = g.x; f.y = g.y; f.z = g.z;
          if (blisko(g, b.bx, b.by, b.bz, F.baza)) { // doniesiona. Własna flaga nie musi być w bazie, inaczej mecz mógłby stanąć
            this.wynik[g.druzyna]++; g.flagi = (g.flagi || 0) + 1; g.flaga = false; this._doBazy(f); this._wyplac(g, GRA.KASA.flaga, 'flaga'); for (const w of this.gracze) if (w !== g && w.druzyna === g.druzyna) this._wyplac(w, GRA.KASA.flagaDruz, 'flagaDruz');
            this.zd('flagaPunkt', { id: g.id, druzyna: g.druzyna, x: g.x, y: g.y, z: g.z }); if (this.wynik[g.druzyna] >= this.doWygranej) { this._koniecMeczu('flagi'); return; }
          }
          continue;
        }
        if (f.stan === 'lezy') {
          f.y = this.swiat.podloga(f.x, f.y + 0.2, f.z); f.t -= dt; const swoj = this.gracze.find((g) => g.zywy && g.druzyna === d && blisko(g, f.x, f.y, f.z, F.bierze));
          if (swoj || f.t <= 0) { this._doBazy(f); if (swoj) this._wyplac(swoj, GRA.KASA.flagaPowrot, 'flagaPowrot'); this.zd('flagaWrocila', { id: swoj ? swoj.id : -1, druzyna: d, x: f.x, y: f.y, z: f.z }); continue; }
        }
        for (const g of this.gracze) if (g.zywy && g.druzyna !== d && blisko(g, f.x, f.y, f.z, F.bierze) && !(f.stan === 'lezy' && g.id === f.odKogo && this.czas - f.odKiedy < 2)) { f.stan = 'niesie'; f.kto = g.id; g.flaga = true; g.ochrona = 0; this.zd('flagaWzieta', { id: g.id, druzyna: d, x: f.x, y: f.y, z: f.z }); break; }
      }
    },
    _doBazy(f) { f.stan = 'baza'; f.kto = -1; f.x = f.bx; f.y = f.by; f.z = f.bz; },
    _upuscFlage(g, sam) {
      if (!g.flaga) return; const f = this._wrogaFlaga(g); g.flaga = false; Object.assign(f, { stan: 'lezy', kto: -1, x: g.x, z: g.z, y: this.swiat.podloga(g.x, g.y + 0.4, g.z), t: GRA.FLAGA.lezy, odKogo: g.id, odKiedy: this.czas }); this.zd('flagaLezy', { id: g.id, druzyna: f.druzyna, sam: !!sam, x: f.x, y: f.y, z: f.z });
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
