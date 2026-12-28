// SYMULACJA: zasady gry. Nie wie nic o grafice, klawiaturze ani o tym, kto steruje postacią.
// Wejście:  rozkazy graczy (Rozkaz) - od człowieka, bota, a w przyszłości z sieci.
// Wyjście:  stan graczy + lista zdarzeń (strzały, trafienia, wybuchy...), którą odczytuje grafika/dźwięk/HUD.
(function (G) {
  'use strict';
  const GRA = G.GRA, { R, H_STOI, H_KUCA } = GRA.POSTAC;

  GRA.BRONIE = {
    karabin: { id: 'karabin', nazwa: 'Karabin „Bielik”', slot: 1, glowna: true, magazynek: 30, zapas: 90, obrazenia: 29, glowa: 3.6, nogi: 0.75, odstep: 0.1, auto: true, przeladowanie: 2.3, rozrzut: 0.0035, ruch: 0.05, seria: 0.0045, odrzut: 0.0125, spadek: 0.0045, szybkosc: 4.9, celowanie: 0.55 },
    pistolet: { id: 'pistolet', nazwa: 'Pistolet „Wrona”', slot: 2, magazynek: 12, zapas: 60, obrazenia: 27, glowa: 3.4, nogi: 0.75, odstep: 0.16, auto: false, przeladowanie: 1.6, rozrzut: 0.005, ruch: 0.025, seria: 0.011, odrzut: 0.018, spadek: 0.011, szybkosc: 5.4, celowanie: 0.6 },
    odlamkowy: { id: 'odlamkowy', nazwa: 'Granat odłamkowy', slot: 3, granat: true, ile: 1, zapalnik: 1.9, szybkosc: 5.3 },
    blysk: { id: 'blysk', nazwa: 'Granat oślepiający', slot: 4, granat: true, ile: 2, zapalnik: 1.6, szybkosc: 5.3 },
    molotow: { id: 'molotow', nazwa: 'Koktajl Mołotowa', slot: 5, granat: true, ile: 1, zapalnik: 5, szybkosc: 5.3 },
    // glowna: broń długa. Jedna z zakupów (albo darmowy Kos) i najwyżej jedna znaleziona w skrzynce
    kos: { id: 'kos', nazwa: 'Karabinek „Kos”', slot: 1, glowna: true, magazynek: 15, zapas: 60, obrazenia: 25, glowa: 3.4, nogi: 0.75, odstep: 0.19, auto: false, przeladowanie: 2.1, rozrzut: 0.0035, ruch: 0.035, seria: 0.006, odrzut: 0.0145, spadek: 0.007, szybkosc: 5.1, celowanie: 0.5 },
    snajperka: { id: 'snajperka', nazwa: 'Karabin snajperski „Puszczyk”', slot: 1, glowna: true, luneta: true, magazynek: 5, zapas: 20, obrazenia: 115, glowa: 3, nogi: 0.7, przebija: 0.4, odstep: 1.45, auto: false, przeladowanie: 3, rozrzut: 0.0004, zBiodra: 0.05, ruch: 0.05, seria: 0, odrzut: 0.045, spadek: 0, szybkosc: 4.5, celowanie: 1 },
    tur: { id: 'tur', nazwa: 'Karabin maszynowy „Tur”', slot: 1, glowna: true, magazynek: 75, zapas: 150, obrazenia: 27, glowa: 3.2, nogi: 0.75, odstep: 0.088, auto: true, przeladowanie: 4.2, rozrzut: 0.0065, ruch: 0.075, seria: 0.0032, odrzut: 0.0095, spadek: 0.0045, szybkosc: 4.1, celowanie: 0.6 },
    strzelba: { id: 'strzelba', nazwa: 'Strzelba „Żubr”', slot: 6, glowna: true, magazynek: 6, zapas: 18, obrazenia: 15, srut: 8, stozek: 0.042, glowa: 1.5, nogi: 0.8, odstep: 0.85, auto: false, przeladowanie: 0.55, poJednym: true, rozrzut: 0.004, ruch: 0.012, seria: 0, odrzut: 0.05, spadek: 0.036, szybkosc: 5.1, celowanie: 0.6 },
    pm: { id: 'pm', nazwa: 'Pistolet maszynowy „Osa”', slot: 6, glowna: true, magazynek: 32, zapas: 96, obrazenia: 20, glowa: 2.6, nogi: 0.8, odstep: 0.072, auto: true, przeladowanie: 1.9, rozrzut: 0.006, ruch: 0.026, seria: 0.004, odrzut: 0.0085, spadek: 0.013, szybkosc: 5.4, celowanie: 0.6 },
    noz: { id: 'noz', nazwa: 'Nóż', slot: 7, bialy: true, szybkosc: 5.6 },
  };
  GRA.KOLEJNOSC = ['karabin', 'pistolet', 'odlamkowy', 'blysk', 'molotow', 'strzelba', 'pm', 'kos', 'snajperka', 'tur', 'noz'];
  // co postać ma przy sobie: [klawisz, broń]
  GRA.sloty = (g) => g.tylkoNoz ? [[7, 'noz']] : [[1, g.glowna], [2, 'pistolet'], [3, 'odlamkowy'], [4, 'blysk'], [5, 'molotow'], ...(g.znal ? [[6, g.znal]] : []), [7, 'noz']];
  GRA.maBron = (g, n) => { const B = GRA.BRONIE[n]; return !!B && (!g.tylkoNoz || n === 'noz') && (B.glowna ? g.glowna === n || g.znal === n : !B.granat || g.ammo[n].mag > 0); };
  GRA.ZAPASY = { bron: { nazwa: 'broń' }, amunicja: { nazwa: 'amunicja' }, granaty: { nazwa: 'granaty' }, kamizelka: { nazwa: 'kamizelka' } }; // skrzynki z zaopatrzeniem
  const MAKS = (GRA.MAKS = { odlamkowy: 2, blysk: 3, molotow: 2 }), OGIEN = (GRA.OGIEN = { r: 2.3, czas: 6.5, rany: 15 }), ZASIEG_E = 2;
  GRA.DRUZYNY = { A: { nazwa: 'Sokoły', kolor: '#5aa9ff' }, B: { nazwa: 'Wilki', kolor: '#ff8a4a' } };
  // Rozkaz: jedyny sposób sterowania postacią. Mały i prosty = łatwy do wysłania przez sieć.
  GRA.pustyRozkaz = () => ({ przod: 0, bok: 0, yaw: 0, pitch: 0, skok: false, kuc: false, cicho: false, strzal: false, celuj: false, przeladuj: false, uzyj: false, bron: null, zakup: null, gotow: false, upusc: false, komenda: null, wSklepie: false });

  const RZUT = 15.5, RZUT_LEKKI = 8;
  GRA.predkoscRzutu = (g, lekki) => {
    const d = GRA.kierunek(g.yaw, Math.min(1.45, g.pitch + 0.12)), v = lekki ? RZUT_LEKKI : RZUT;
    return { vx: d.x * v + g.vx * 0.5, vy: d.y * v + Math.max(0, g.vy) * 0.3, vz: d.z * v + g.vz * 0.5 };
  };
  GRA.CZAS = { przygotowanie: 3, zakupy: 20, runda: 120, koniec: 4.5 };

  // napis „HEADSHOT!”: pocisk gracza ja w głowę wroga (z: zdarzenie „trafienie” albo „tarcza”); nóż, granat, ogień i swoi się nie liczą
  GRA.czyHeadshot = (z, ja, cel) => { const B = GRA.BRONIE[z.czym]; return !!(z.glowa && B && !B.granat && !B.bialy && z.kto === ja.id && cel !== ja && cel.druzyna !== ja.druzyna); };

  class Symulacja {
    // opcje: {mapa, pogoda: 'dzien' | 'noc' | 'deszcz', gracze:[{nazwa, druzyna, bot}], doWygranej, ziarno, tryb: klucz z GRA.TRYBY ('bomba', 'eliminacja', 'flaga', 'noze', 'kazdy')}
    constructor(o) {
      this.mapa = GRA.MAPY[o.mapa](); if (GRA.zPogoda) GRA.zPogoda(this.mapa, o.pogoda);
      const tryb = (GRA.TRYBY && GRA.TRYBY[o.tryb]) || (GRA.TRENING && GRA.TRENING[o.tryb]) ? o.tryb : 'eliminacja'; this.doWygranej = o.doWygranej || 5; this.tr = null; if (this._przedMapa) this._przedMapa(tryb, this.mapa); // nowe tryby: js/tryby.js
      this.swiat = new GRA.Swiat(this.mapa);
      this.los = GRA.losowy(o.ziarno || (Date.now() & 0xffffff));
      this.wynik = { A: 0, B: 0 }; this.tryb = tryb; this.strona = { A: 'A', B: 'B' }; this.bomba = null;
      this.runda = 0; this.czas = 0; this.zdarzenia = []; this.granaty = []; this.ognie = []; this.nrG = 0; if (this._zerujWybuchowe) this._zerujWybuchowe();
      this.gracze = o.gracze.map((g, i) => ({
        id: i, nazwa: g.nazwa, druzyna: tryb === 'kazdy' ? 'p' + i : g.druzyna, stroj: g.druzyna, ochrona: 0, bot: !!g.bot, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: H_STOI, yaw: 0, pitch: 0, naZiemi: true,
        zywy: false, hp: 100, pancerz: 0, glowna: 'kos', znal: null, bron: 'kos', ammo: {}, kasa: GRA.KASA.start, zarobil: 0, stos: [], gotow: false, zabicia: 0, smierci: 0, asysty: 0, rozkaz: GRA.pustyRozkaz(), tarcza: g.tarcza || null, schowany: !!g.schowany,
      }));
      this.skrzynki = (this.mapa.zapasy || []).map((z, i) => Object.assign({ id: i, otwarta: false }, z));
      this.ludzie = this.gracze.some((g) => !g.bot); this.pasmoStrat = { A: 0, B: 0 }; if (tryb === 'kazdy') for (const g of this.gracze) this.strona[g.druzyna] = g.stroj;
      this.nowaRunda();
    }
    zd(typ, d) { this.zdarzenia.push(Object.assign({ typ, czas: this.czas }, d)); }
    nowaRunda() {
      this.runda++; this.faza = 'przygotowanie'; this.licznik = this.ludzie ? GRA.CZAS.zakupy : GRA.CZAS.przygotowanie; this.granaty.length = 0; this.ognie.length = 0; if (this._zerujWybuchowe) this._zerujWybuchowe();
      if (this.swiat.odbuduj) this.swiat.odbuduj(); // zburzone ściany i szyby wracają
      const zn = this.los() < 0.5; for (const k of this.skrzynki) { k.otwarta = false; if (k.typ === 'bron') k.bron = (k.nr % 2 === 0) === zn ? 'strzelba' : 'pm'; } // obie połowy mapy dostają to samo
      if (this._strony) this._strony(); if (this._przedRunda) this._przedRunda(); const nr = { A: 0, B: 0 };
      for (const g of this.gracze) {
        const lista = this.mapa.starty[this.strona[g.druzyna]], s = lista[(nr[g.druzyna]++ + this.runda) % lista.length], p = this.tr && this._startTrybu(g); if (p) this._postaw(g, p.x, p.y, p.z, this._gdziePatrzy(p));
        else this._postaw(g, s[0], this.swiat.podloga(s[0], 3, s[1]), s[1], this.strona[g.druzyna] === 'A' ? -Math.PI / 2 : Math.PI / 2);
      }
      if (this.tr) this._poRundzie(); if (this._nowaBomba) this._nowaBomba(); this.zd('runda', { nr: this.runda, zmiana: !!this.zmiana });
    }
    // postać staje w podanym miejscu, zdrowa i z pełną amunicją
    _postaw(g, x, y, z, yaw) {
        // kto przeżył, zachowuje broń, granaty i resztę kamizelki; kto zginął, zaczyna z darmowym Kosem, pistoletem i nożem
        if (!g.zywy && !g.wraca) { g.glowna = 'kos'; g.znal = null; g.pancerz = 0; for (const n in MAKS) g.ammo[n] = { mag: 0, zapas: 0 }; } const gran = {}; for (const n in MAKS) gran[n] = g.ammo[n].mag;
        Object.assign(g, { x, z, y, vx: 0, vy: 0, vz: 0, h: H_STOI, naZiemi: true, yaw, pitch: 0, zywy: true, robi: null, polec: null, upuPop: false, hp: 100, uzyjPop: false, wOgniu: 0, bron: g.glowna, poprz: 'pistolet', cios: null, celT: 0, celuje: false, stos: [], gotow: false, nast: 0, przel: 0, zmiana: 0, seria: 0, punch: 0, oslep: 0, oslepMax: 0, spustPop: false, skokPop: false, rzut: null, krok: 0, zranili: {}, widziany: -99 });
        g.ammo = {};
        for (const k in GRA.BRONIE) { const b = GRA.BRONIE[k]; g.ammo[k] = b.granat ? { mag: gran[k], zapas: 0 } : b.bialy || (b.glowna && k !== g.glowna && k !== g.znal) ? { mag: 0, zapas: 0 } : { mag: b.magazynek, zapas: b.zapas }; }
    }
    // kto rusza się pierwszy, ma drobną przewagę (strzela o ułamek chwili wcześniej): na mapach z „naZmiane” drużyny zamieniają się kolejnością co krok
    poKolei(L) { return this.mapa.naZmiane && this.nrKroku & 1 ? L.slice().reverse() : L; }
    zywi(d) { return this.gracze.filter((g) => g.zywy && g.druzyna === d); }
    oczy(g) { return { x: g.x, y: g.y + g.h - 0.16, z: g.z }; }

    // Jeden krok czasu (GRA.KROK). Rozkazy leżą w gracz.rozkaz.
    krok() {
      const dt = GRA.KROK;
      this.nrKroku = (this.nrKroku || 0) + 1; this.czas += dt; this.licznik -= dt;
      if (this.faza === 'mecz') return;
      for (const g of this.poKolei(this.gracze)) if (g.tarcza) this._tarcza(g, dt); else if (g.zywy) this._gracz(g, dt);
      if (this.faza === 'przygotowanie' && this.ludzie && this.licznik > 1.5 && this.gracze.every((g) => g.bot || g.gotow)) this.licznik = 1.5; // wszyscy ludzie gotowi: zaraz zaczynamy
      this._rozsun(dt);
      this._granaty(dt); this._ognie(dt); if (this._wybuchowe) this._wybuchowe(dt);
      if (this.faza === 'przygotowanie' && this.licznik <= 0) { this.faza = 'walka'; this.licznik = this.dlRundy = this.bomba ? this.BO.runda : this.tr ? this.tr.czas : this.mapa.czasRundy || GRA.CZAS.runda; this.zd('start', {}); }
      else if (this.trening) this._zasadyTreningu(dt); else if (this.faza === 'walka' && this.bomba) this._zasadyBomby(dt); else if (this.faza === 'walka' && this.tr) this._zasadyTrybu(dt);
      else if (this.faza === 'walka') {
        const a = this.zywi('A').length, b = this.zywi('B').length;
        if (!a || !b) this._koniecRundy(a ? 'A' : b ? 'B' : null, a || b ? 'eliminacja' : 'remis');
        else if (this.licznik <= 0) this._koniecRundy(a > b ? 'A' : b > a ? 'B' : null, 'czas');
      } else if (this.faza === 'koniec' && this.licznik <= 0) {
        if (this.odrodzenia) { this.faza = 'mecz'; this.zd('mecz', { kto: this.zwyciezca }); }
        else if (this.tr && this._nozeDosc()) { const r = this.wynik.A - this.wynik.B; this.faza = 'mecz'; this.zd('mecz', { kto: r > 0 ? 'A' : r < 0 ? 'B' : null }); }
        else if (this.wynik.A >= this.doWygranej || this.wynik.B >= this.doWygranej) { this.faza = 'mecz'; this.zd('mecz', { kto: this.wynik.A > this.wynik.B ? 'A' : 'B' }); }
        else this.nowaRunda();
      }
    }
    _koniecRundy(kto, powod) { if (kto) this.wynik[kto]++; this.faza = 'koniec'; this.licznik = GRA.CZAS.koniec; for (const g of this.gracze) g.robi = null; this.zd('koniecRundy', { kto, powod }); this._wyplataRundy(kto); }

    _gracz(g, dt) {
      const r = g.rozkaz, stoi = this.faza === 'przygotowanie', B = GRA.BRONIE[g.bron];
      if (stoi || this.trening) this._zakupy(g); else r.zakup = null;
      g.yaw = r.yaw; g.pitch = GRA.clamp(r.pitch, -1.5, 1.5);
      g.oslep = Math.max(0, g.oslep - dt); g.nast -= dt; g.zmiana = Math.max(0, g.zmiana - dt);
      g.seria = Math.max(0, g.seria - dt * (g.nast > 0 ? 0 : 9)); g.punch *= Math.exp(-dt * (g.nast > 0 ? 3 : 9));
      // kucanie
      if (r.komenda) { if (!stoi && this._komenda) this._komenda(g, r.komenda); r.komenda = null; }
      const przyB = !!this.bomba && this._przyBombie(g, r, dt), cel = r.kuc || g.robi ? H_KUCA : H_STOI; if (this.bomba && r.upusc && !g.upuPop && !stoi) this._upusc(g, true); if (g.flaga && r.upusc && !g.upuPop) this._upuscFlage(g, true); g.upuPop = r.upusc; if (!g.zywy) return;
      if (cel < g.h) g.h = Math.max(cel, g.h - dt * 5);
      else if (cel > g.h) { const n = Math.min(cel, g.h + dt * 5); if (this.swiat.wolne(g.x, g.y, g.z, n)) g.h = n; }
      g.celuje = !!r.celuj && !B.granat && !B.bialy && g.przel <= 0 && g.zmiana <= 0.1 && !(B.luneta && g.nast > 0.12 && g.nast < B.odstep - 0.22); g.celT = g.celuje ? g.celT + dt : 0; // przy przeładowaniu zamka oko odrywa się od lunety
      let v = B.szybkosc * (g.dogania ? 1.14 : 1); if (g.h < 1.6) v *= 0.45; else if (r.cicho) v *= 0.5; if (g.celuje) v *= B.luneta ? 0.4 : 0.6; g.wWodzie = GRA.woda(this.mapa, g.x, g.z) && g.y < this.mapa.woda.y - 0.45; if (g.wWodzie) v *= 0.45;
      let p = GRA.clamp(r.przod, -1, 1), b = GRA.clamp(r.bok, -1, 1); const l = Math.hypot(p, b); if (l > 1) { p /= l; b /= l; }
      if (stoi) { p = 0; b = 0; }
      const s = Math.sin(g.yaw), c = Math.cos(g.yaw), tx = (-s * p + c * b) * v, tz = (-c * p - s * b) * v, a = 1 - Math.exp(-dt * (g.naZiemi ? 12 : 1.6));
      g.vx += (tx - g.vx) * a; g.vz += (tz - g.vz) * a;
      if (r.skok && !g.skokPop && g.naZiemi && !stoi) { g.vy = 6.3; g.naZiemi = false; this.zd('skok', { id: g.id, x: g.x, y: g.y, z: g.z }); }
      g.skokPop = r.skok;
      const byl = g.naZiemi, vyP = g.vy, yP = g.y;
      this.swiat.przesun(g, dt);
      if (!byl && g.naZiemi) {
        const ud = -vyP; if (ud > 4) this.zd('ladowanie', { id: g.id, x: g.x, y: g.y, z: g.z });
        if (ud > 11) this.rana(g, (ud - 11) * 12, null, 'upadek');
      }
      g.vh = Math.hypot(g.vx, g.vz);
      if (g.naZiemi && g.vh > 0.5) {
        g.krok += g.vh * dt;
        if (g.krok > 2.1) { g.krok = 0; this.zd('krok', { id: g.id, x: g.x, y: g.y, z: g.z, cichy: g.vh < 3.2 }); }
      }
      if (r.uzyj && !g.uzyjPop && !stoi && g.zywy && !przyB) { const k = this.skrzynkaObok(g); if (k) this._otworz(g, k); }
      g.uzyjPop = r.uzyj;
      if (g.robi) g.spustPop = true; else if (g.zywy) this._bron(g, r, dt, stoi);
    }
    // zamknięta skrzynka w zasięgu ręki, na którą postać mniej więcej patrzy
    skrzynkaObok(g) {
      let naj = null, bd = ZASIEG_E;
      for (const k of this.skrzynki) { if (k.otwarta || Math.abs(k.y - g.y) > 1.2) continue; const dx = k.x - g.x, dz = k.z - g.z, d = Math.hypot(dx, dz); if (d < bd && (d < 1.1 || (-Math.sin(g.yaw) * dx - Math.cos(g.yaw) * dz) / d > 0.35)) { bd = d; naj = k; } }
      return naj;
    }
    _otworz(g, k) {
      k.otwarta = true; k.kiedy = this.czas; const A = g.ammo; let co = '';
      if (k.typ === 'kamizelka') { g.pancerz = 100; co = 'Kamizelka kuloodporna'; }
      else if (k.typ === 'granaty') { for (const n in MAKS) A[n].mag = Math.min(MAKS[n], A[n].mag + 1); co = 'Po jednym granacie i koktajl Mołotowa'; }
      else if (k.typ === 'amunicja') { for (const n of [g.glowna, 'pistolet', g.znal]) if (n) A[n].zapas = GRA.BRONIE[n].zapas + Math.max(0, GRA.BRONIE[n].magazynek - A[n].mag); co = 'Pełny zapas amunicji'; }
      else if (k.bron === g.glowna) { const B = GRA.BRONIE[k.bron]; A[k.bron] = { mag: B.magazynek, zapas: B.zapas }; co = 'Pełna amunicja: ' + B.nazwa; }
      else { const B = GRA.BRONIE[k.bron]; if (g.znal && g.znal !== k.bron) A[g.znal] = { mag: 0, zapas: 0 }; g.znal = k.bron; A[k.bron] = { mag: B.magazynek, zapas: B.zapas }; if (!g.rzut) this._zmien(g, k.bron); co = B.nazwa; }
      this.zd('skrzynka', { id: g.id, nr: k.id, rodzaj: k.typ, co, x: k.x, y: k.y, z: k.z });
    }
    _zmien(g, n) { g.poprz = g.bron; g.bron = n; g.zmiana = 0.45; g.przel = 0; g.seria = 0; g.cios = null; this.zd('zmiana', { id: g.id }); }
    rozrzut(g) {
      const B = GRA.BRONIE[g.bron]; if (B.granat || B.bialy) return 0.01;
      if (B.luneta) return (g.celuje ? GRA.lerp(B.zBiodra * 0.5, B.rozrzut, GRA.clamp((g.celT - 0.12) / 0.3, 0, 1)) + 0.02 * GRA.clamp((g.vh - 0.6) / 2, 0, 1) : B.zBiodra + B.ruch * GRA.clamp((g.vh - 1.2) / 4, 0, 1)) + (g.naZiemi ? 0 : 0.09);
      let s = B.rozrzut + B.ruch * GRA.clamp((g.vh - 1.2) / 4, 0, 1) + B.seria * Math.min(g.seria, 7);
      if (!g.naZiemi) s += 0.09; if (g.h < 1.6) s *= 0.65; if (g.celuje) s *= B.celowanie;
      return s;
    }
    _bron(g, r, dt, stoi) {
      if (r.bron && r.bron !== g.bron && GRA.BRONIE[r.bron] && !g.rzut) {
        if (GRA.maBron(g, r.bron)) this._zmien(g, r.bron);
      }
      const B = GRA.BRONIE[g.bron], A = g.ammo[g.bron];
      if (g.rzut) {
        g.rzut.t -= dt;
        if (g.rzut.t <= 0) { this._rzuc(g, g.rzut.lekki); g.rzut = null; }
        return;
      }
      if (B.granat) {
        if ((r.strzal || r.celuj) && !g.spustPop && g.zmiana <= 0 && A.mag > 0 && !stoi) { g.rzut = { t: 0.28, lekki: !r.strzal }; this.zd('zamach', { id: g.id, x: g.x, y: g.y, z: g.z }); }
        g.spustPop = r.strzal || r.celuj; return;
      }
      if (B.bialy) return this._noz(g, r, dt, stoi);
      if (g.przel > 0) {
        g.przel -= dt; if (B.poJednym && r.strzal && !g.spustPop && A.mag > 0) { g.przel = 0; g.nast = Math.max(g.nast, 0.15); g.spustPop = true; return; } // strzelbę można odpalić w połowie ładowania
        if (g.przel <= 0) { g.przel = 0; const n = Math.min(B.poJednym ? 1 : B.magazynek - A.mag, A.zapas); A.mag += n; A.zapas -= n; if (B.poJednym && A.mag < B.magazynek && A.zapas > 0) { g.przel = B.przeladowanie; this.zd('przeladowanie', { id: g.id, x: g.x, y: g.y, z: g.z, bron: g.bron }); } }
      } else if (((r.przeladuj && A.mag < B.magazynek) || (r.strzal && A.mag === 0 && !g.spustPop)) && A.zapas > 0 && g.zmiana <= 0) {
        g.przel = B.przeladowanie; this.zd('przeladowanie', { id: g.id, x: g.x, y: g.y, z: g.z, bron: g.bron });
      } else if (r.strzal && (B.auto || !g.spustPop) && g.nast <= 0 && g.zmiana <= 0 && !stoi) {
        if (A.mag > 0) this._strzel(g, B, A); else if (!g.spustPop) { this.zd('pusty', { id: g.id }); }
      }
      g.spustPop = r.strzal;
    }
    _strzel(g, B, A) {
      A.mag--; g.nast = B.odstep; g.ochrona = 0; // kto atakuje, traci ochronę po powrocie
      const o = this.oczy(g), roz = (this.rozrzut(g) + (g.rozrzutPlus || 0)) * Math.sqrt(this.los()), kat = this.los() * Math.PI * 2;
      // odrzut unosi strzały w serii (gracz widzi to jako ruch kamery)
      const d = GRA.kierunek(g.yaw + Math.cos(kat) * roz, g.pitch + g.punch + Math.sin(kat) * roz);
      g.seria++; g.punch = Math.min(0.085, g.punch + B.odrzut);
      if (B.srut) return this._srut(g, B, o, d);
      const sc = this.swiat.promien(o, d, 120, 'kule'); let t = sc ? sc.t : 120, cel = null, strefa = '';
      for (const w of this.gracze) {
        if (!w.zywy || w === g || w.druzyna === g.druzyna) continue; // brak ognia bratobójczego
        const h = this._trafPostac(o, d, w, t, g.pomoc || 0); if (h) { t = h.t; cel = w; strefa = h.strefa; }
      }
      const k = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t };
      g.ostStrzal = this.czas; this.zd('strzal', { id: g.id, bron: g.bron, o, k, mat: !cel && sc && sc.b ? sc.b.mat : null, n: !cel && sc ? { x: sc.nx, y: sc.ny, z: sc.nz } : null, cel: cel ? cel.id : -1 }); this._przezSzyby(o, d, t); if (!cel && sc && this._postrzal) this._postrzal(sc.b, g);
      if (cel) {
        const ob = B.obrazenia * (strefa === 'glowa' ? B.glowa : strefa === 'nogi' ? B.nogi : 1) * Math.max(0.5, 1 - B.spadek * Math.max(0, t - 8));
        this.rana(cel, ob, g, g.bron, strefa === 'glowa', k);
      }
    }
    // strzelba: kilka śrucin w stożku, obrażenia sumowane na postać
    _srut(g, B, o, d0) {
      const K = GRA.katy(d0.x, d0.y, d0.z), slad = [], rany = new Map();
      for (let i = 0; i < B.srut; i++) {
        const a = (i / B.srut) * 6.283 + this.los() * 0.7, q = B.stozek * (g.celuje ? 0.72 : 1) * (i ? 0.35 + 0.65 * Math.sqrt(this.los()) : 0.1), d = GRA.kierunek(K.yaw + Math.cos(a) * q, K.pitch + Math.sin(a) * q), sc = this.swiat.promien(o, d, 60, 'kule'); let t = sc ? sc.t : 60, cel = null, strefa = '';
        for (const w of this.gracze) { if (!w.zywy || w === g || w.druzyna === g.druzyna) continue; const h = this._trafPostac(o, d, w, t, (g.pomoc || 0) * 0.6); if (h) { t = h.t; cel = w; strefa = h.strefa; } }
        const k = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }; slad.push({ k, mat: !cel && sc && sc.b ? sc.b.mat : null, n: !cel && sc ? { x: sc.nx, y: sc.ny, z: sc.nz } : null, cel: cel ? cel.id : -1 }); this._przezSzyby(o, d, t); if (!cel && sc && this._postrzal) this._postrzal(sc.b, g);
        if (cel) { const r = rany.get(cel) || { ob: 0, gl: 0, k }; r.ob += B.obrazenia * (strefa === 'glowa' ? B.glowa : strefa === 'nogi' ? B.nogi : 1) * Math.max(0.2, 1 - B.spadek * Math.max(0, t - 5)); r.gl += strefa === 'glowa'; rany.set(cel, r); }
      }
      const s0 = slad.find((s) => s.cel >= 0) || slad[0]; g.ostStrzal = this.czas; this.zd('strzal', Object.assign({ id: g.id, bron: g.bron, o, srut: slad }, s0));
      for (const [w, r] of rany) this.rana(w, r.ob, g, g.bron, r.gl > (g.bot ? 2 : 0), r.k); // człowiekowi wystarczy jedna śrucina w głowę, botom potrzebne trzy
    }
    _trafPostac(o, d, w, max, pomoc) { // pomoc: o ile metrów powiększyć cel (łatwy poziom)
      // głowa: kula
      const hy = w.y + w.h - 0.17, ox = w.x - o.x, oy = hy - o.y, oz = w.z - o.z, tt = ox * d.x + oy * d.y + oz * d.z;
      let wy = null;
      if (tt > 0) { const q = ox * ox + oy * oy + oz * oz - tt * tt, r2 = (0.17 + pomoc * 0.35) ** 2; if (q < r2) { const t = tt - Math.sqrt(r2 - q); if (t < max && t > 0) { wy = { t, strefa: 'glowa' }; max = t; } } }
      // tułów i nogi: walec pionowy
      const a = d.x * d.x + d.z * d.z; if (a < 1e-6) return wy;
      const bb = -(ox * d.x + oz * d.z), cc = ox * ox + oz * oz - (0.29 + pomoc) ** 2, D = bb * bb - a * cc; if (D < 0) return wy;
      const t = (-bb - Math.sqrt(D)) / a; if (t <= 0 || t >= max) return wy;
      const y = o.y + d.y * t - w.y; if (y < 0 || y > w.h - 0.32) return wy;
      return { t, strefa: y < w.h * 0.4 ? 'nogi' : 'tulow' };
    }
    rana(w, ile, kto, czym, glowa, k, tyl) {
      if (!w.zywy || this.faza === 'mecz' || (this.faza === 'przygotowanie') || (this.odrodzenia && this.faza === 'koniec') || w.ochrona > this.czas) return;
      ile = tyl ? w.hp : Math.max(1, Math.round(ile * (w.odpornosc || 1))); // cios w plecy omija wszystko
      const wrog = kto && kto !== w && kto.druzyna !== w.druzyna; if (glowa && wrog && !kto.bot) ile = w.hp; // strzał człowieka w głowę zawsze zabija; boty zadają zwykłe obrażenia
      // kamizelka przejmuje połowę obrażeń tułowia i wybuchów, aż się zużyje; głowa, ogień i upadek ją omijają
      let pan = 0; if (w.pancerz > 0 && !glowa && !tyl && czym !== 'upadek' && czym !== 'molotow') { pan = Math.min(w.pancerz, Math.round(ile * (w.kamizelka || 0.5) * ((GRA.BRONIE[czym] || {}).przebija || 1))); w.pancerz -= pan; ile = Math.max(1, ile - pan); }
      if (wrog) this._wyplac(kto, Math.min(ile, w.hp), 'trafienie');
      w.hp -= ile;
      if (wrog) w.zranili[kto.id] = (w.zranili[kto.id] || 0) + ile;
      this.zd('trafienie', { id: w.id, kto: kto ? kto.id : -1, ile, pan, czym, glowa: !!glowa, tyl: !!tyl, k: k || { x: w.x, y: w.y + 1, z: w.z }, smierc: w.hp <= 0 });
      if (w.hp > 0) return;
      w.hp = 0; w.zywy = false; w.smierci++; w.smiercCzas = this.czas; if (this.bomba) { w.robi = null; this._upusc(w); } if (w.flaga) this._upuscFlage(w); if (this._rozkazySmierc) this._rozkazySmierc(w);
      if (wrog) { kto.zabicia++; this._wyplac(kto, GRA.KASA.zabojstwo, 'zabojstwo'); if (glowa) this._wyplac(kto, GRA.KASA.glowa, 'glowa'); if (czym === 'noz') this._wyplac(kto, GRA.KASA.noz, 'noz'); }
      for (const i in w.zranili) if ((!kto || +i !== kto.id) && w.zranili[i] >= 40) { this.gracze[i].asysty++; this._wyplac(this.gracze[i], GRA.KASA.asysta, 'asysta'); }
      this.zd('smierc', { id: w.id, kto: kto ? kto.id : -1, czym, glowa: !!glowa, tyl: !!tyl, x: w.x, y: w.y, z: w.z, odX: kto ? kto.x : w.x, odZ: kto ? kto.z : w.z }); if (this.tr) this._poSmierci(w);
    }
    _rzuc(g, lekki) {
      const o = this.oczy(g), v = GRA.predkoscRzutu(g, lekki), B = GRA.BRONIE[g.bron];
      g.ammo[g.bron].mag--; g.ochrona = 0;
      this.granaty.push(Object.assign({ id: ++this.nrG, rodzaj: g.bron, kto: g.id, x: o.x, y: o.y, z: o.z, t: B.zapalnik }, v));
      this.zd('rzut', { id: g.id, rodzaj: g.bron, x: g.x, y: g.y, z: g.z });
      const ma = g.ammo[g.bron].mag > 0;
      if (!ma) { const G1 = g.ammo[g.glowna]; g.bron = G1.mag + G1.zapas > 0 ? g.glowna : 'pistolet'; }
      g.zmiana = 0.5; g.spustPop = true;
    }
    _granaty(dt) {
      for (let i = this.granaty.length - 1; i >= 0; i--) {
        const n = this.granaty[i], px = n.x, py = n.y, pz = n.z; n.t -= dt; const odb = GRA.krokGranatu(this.swiat, n, dt), dr = Math.hypot(n.x - px, n.y - py, n.z - pz); if (dr > 0.01) this._przezSzyby({ x: px, y: py, z: pz }, { x: (n.x - px) / dr, y: (n.y - py) / dr, z: (n.z - pz) / dr }, dr);
        if (n.rodzaj === 'molotow') { if (n.dotyk || n.t <= 0) { this.granaty.splice(i, 1); this._rozbij(n); } continue; }
        if (odb) this.zd('odbicie', { x: n.x, y: n.y, z: n.z });
        if (n.t <= 0) { this.granaty.splice(i, 1); if (n.rodzaj === 'blysk') this._blysk(n); else this._wybuch(n); }
      }
    }
    // co: rodzaj wybuchu, gdy to nie granat (js/wybuchowe.js)
    _wybuch(n, co) {
      const zas = co ? co.r : 8.5, sila = co ? co.sila : 125;
      const kto = this.gracze[n.kto], P = { x: n.x, y: n.y + 0.15, z: n.z };
      this.zd('wybuch', { x: n.x, y: n.y, z: n.z, rodzaj: co ? co.czym : 'odlamkowy', nx: n.nx, nz: n.nz });
      for (const w of this.gracze) {
        if (!w.zywy || (w !== kto && w.druzyna === kto.druzyna)) continue;
        const sr = { x: w.x, y: w.y + w.h * 0.55, z: w.z }, d = Math.hypot(sr.x - P.x, sr.y - P.y, sr.z - P.z); if (d > zas) continue;
        const wid = this.swiat.widac(P, sr, 'kule') || this.swiat.widac(P, this.oczy(w), 'kule'); if (!wid) continue;
        this.rana(w, sila * Math.pow(1 - d / zas, 1.25), kto, co ? co.czym : 'odlamkowy');
      }
      this._niszcz(P, n.kto, co ? co.niszcz : 1);
    }
    // butelka pęka przy pierwszym uderzeniu: ogień rozlewa się na podłodze pod tym miejscem, w wodzie gaśnie
    _rozbij(n) {
      const N = n.norm || { x: 0, y: 1, z: 0 }, p = { x: n.x + N.x * 0.25, y: n.y + Math.max(0, N.y) * 0.1, z: n.z + N.z * 0.25 }, h = this.swiat.promien(p, { x: 0, y: -1, z: 0 }, 12, 'kule'), y = h ? p.y - h.t : p.y, wW = GRA.woda(this.mapa, p.x, p.z) && y < this.mapa.woda.y;
      this.zd('butelka', { x: n.x, y: n.y, z: n.z, kto: n.kto, gasnie: !!wW });
      if (!wW) { const o = { id: n.id, x: p.x, y, z: p.z, r: OGIEN.r, t: OGIEN.czas, kto: n.kto }; this.ognie.push(o); this.zd('ogien', o); }
    }
    wOgniu(x, y, z, zapas) { for (const o of this.ognie) if (y - o.y < 1.3 && y - o.y > -0.6 && Math.hypot(x - o.x, z - o.z) < o.r + (zapas || 0)) return o; return null; }
    _ognie(dt) {
      for (let i = this.ognie.length - 1; i >= 0; i--) { this.ognie[i].t -= dt; if (this.ognie[i].t <= 0) this.ognie.splice(i, 1); }
      if (!this.ognie.length) return;
      for (const g of this.gracze) {
        if (!g.zywy) continue; const o = this.wOgniu(g.x, g.y, g.z, 0.1); if (!o || !this.swiat.widac({ x: o.x, y: o.y + 0.5, z: o.z }, { x: g.x, y: g.y + 0.5, z: g.z }, 'kule')) { g.wOgniu = Math.min(g.wOgniu, 0.12); continue; }
        g.wOgniu -= dt; if (g.wOgniu > 0) continue; g.wOgniu = 0.3; const kto = this.gracze[o.kto]; this.rana(g, OGIEN.rany * 0.3 * (kto !== g && kto.druzyna === g.druzyna ? 0.5 : 1), kto, o.czym || 'molotow');
      }
    }
    _blysk(n) {
      const P = { x: n.x, y: n.y + 0.2, z: n.z };
      this.zd('blysk', { x: n.x, y: n.y, z: n.z });
      for (const w of this.gracze) {
        if (!w.zywy) continue;
        const s = this.silaBlysku(P, w); if (s <= 0.03) continue;
        const t = s * 4.6; if (t > w.oslep) { w.oslep = t; w.oslepMax = Math.max(t, 0.6); }
        this.zd('oslepiony', { id: w.id, kto: n.kto, sila: s });
      }
    }
    // 0..1: zależnie od odległości i od tego, czy postać patrzy w stronę wybuchu
    silaBlysku(P, w) {
      const o = this.oczy(w), dx = P.x - o.x, dy = P.y - o.y, dz = P.z - o.z, l = Math.hypot(dx, dy, dz) || 0.01; if (l > 32) return 0;
      if (!this.swiat.widac(P, o, 'kule')) return 0;
      const d = GRA.kierunek(w.yaw, w.pitch), cos = (d.x * dx + d.y * dy + d.z * dz) / l;
      const kat = cos > 0.6 ? 1 : cos > 0 ? GRA.lerp(0.4, 1, cos / 0.6) : GRA.lerp(0.1, 0.4, cos + 1);
      return GRA.clamp(kat * (1 - Math.pow(l / 32, 1.6)), 0, 1);
    }
    _rozsun() { // postacie nie wchodzą w siebie
      const t = this.gracze;
      for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
        const a = t[i], b = t[j]; if (!a.zywy || !b.zywy || Math.abs(a.y - b.y) > 1.6) continue;
        let dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l >= 0.66) continue; if (l < 0.01) { dx = 1; dz = 0; l = 1; }
        const p = (0.66 - Math.min(l, 0.66)) * 0.25; dx = dx / l * p; dz = dz / l * p;
        // człowieka koledzy nie spychają ani nie blokują: ustępuje zawsze bot
        const lA = !a.bot && b.bot && a.druzyna === b.druzyna, lB = a.bot && !b.bot && a.druzyna === b.druzyna; if (a.robi || b.robi || a.tarcza && b.tarcza) continue;
        if (!lA && !a.tarcza && this.swiat.wolne(a.x - dx, a.y, a.z - dz, a.h) && this.swiat.grunt(a.x - dx, a.z - dz) <= a.y + 0.02) { a.x -= dx; a.z -= dz; }
        if (!lB && !b.tarcza && this.swiat.wolne(b.x + dx, b.y, b.z + dz, b.h) && this.swiat.grunt(b.x + dx, b.z + dz) <= b.y + 0.02) { b.x += dx; b.z += dz; }
      }
    }
    // Zrzut stanu do wysłania przez sieć (przyszły multiplayer: serwer -> klienci)
    migawka() {
      return { czas: this.czas, faza: this.faza, licznik: this.licznik, runda: this.runda, tryb: this.tryb, atak: this.atak || null, bomba: this.bomba && Object.assign({}, this.bomba), flagi: this.flagi && { A: Object.assign({}, this.flagi.A), B: Object.assign({}, this.flagi.B) }, dogrywka: !!this.dogrywka, wynik: Object.assign({}, this.wynik),
        gracze: this.gracze.map((g) => ({ id: g.id, x: g.x, y: g.y, z: g.z, vx: g.vx, vy: g.vy, vz: g.vz, h: g.h, yaw: g.yaw, pitch: g.pitch, hp: g.hp, pancerz: g.pancerz, glowna: g.glowna, znal: g.znal, kasa: g.kasa, zywy: g.zywy, wraca: g.wraca || 0, ochrona: g.ochrona, flaga: !!g.flaga, bron: g.bron, ammo: g.ammo, przel: g.przel, oslep: g.oslep, zabicia: g.zabicia, smierci: g.smierci, robi: g.robi && Object.assign({}, g.robi), polec: g.polec && Object.assign({}, g.polec) })),
        granaty: this.granaty.map((n) => Object.assign({}, n)), ognie: this.ognie.map((n) => Object.assign({}, n)), chmury: (this.chmury || []).map((n) => Object.assign({}, n)), skrzynki: this.skrzynki.map((k) => k.otwarta), zburzone: [...this.swiat.zburzone], stluczone: [...this.swiat.stluczone] };
    }
  }
  GRA.Symulacja = Symulacja;
})(typeof window !== 'undefined' ? window : globalThis);
