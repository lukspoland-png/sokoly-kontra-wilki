// EKONOMIA: kasa, ceny i zakupy przed rundą. Czysta logika (bez ekranu), więc zadziała też na serwerze.
// Kupuje się przez rozkaz: rozkaz.zakup = 'karabin' | 'kamizelka' | ... | 'zestaw' | 'cofnij', rozkaz.gotow = true kończy zakupy.
(function (G) {
  'use strict';
  const GRA = G.GRA, B = GRA.BRONIE;
  GRA.KASA = { start: 2000, maks: 9000, zabojstwo: 200, glowa: 50, noz: 300, asysta: 100, wygrana: 1400, remis: 1000, przegrana: 900, seria: 300, przegranaMaks: 1800 }; // trafienia: 1 zł za punkt obrażeń
  GRA.ZA_CO = { trafienie: 'trafienia', zabojstwo: 'zabójstwo', glowa: 'strzał w głowę', noz: 'zabójstwo nożem', asysta: 'asysta', wygrana: 'wygrana runda', przegrana: 'przegrana runda', remis: 'remis' };
  // kolejność = klawisze 1-9 w sklepie
  GRA.TOWARY = [
    { id: 'pm', cena: 900, opis: 'Lekka i bardzo szybka. Najlepsza z bliska.' },
    { id: 'strzelba', cena: 1200, opis: 'Z kilku metrów powala jednym strzałem. Z daleka słaba.' },
    { id: 'karabin', cena: 1800, opis: 'Dobry na każdą odległość. Najpewniejszy wybór.' },
    { id: 'snajperka', cena: 2800, opis: 'Luneta pod prawym przyciskiem. Jeden celny strzał, potem długa przerwa.' },
    { id: 'tur', cena: 3200, opis: '75 naboi bez przerwy. Ciężki: wolno chodzisz i długo ładujesz.' },
    { id: 'kamizelka', cena: 600, opis: 'Przejmuje część obrażeń, dopóki się nie zużyje.', nazwa: 'Kamizelka kuloodporna' },
    { id: 'odlamkowy', cena: 300, opis: 'Wybucha po 2 sekundach. Burzy słabe ściany.' },
    { id: 'blysk', cena: 200, opis: 'Oślepia każdego, kto na niego patrzy.' },
    { id: 'molotow', cena: 350, opis: 'Podpala podłogę na kilka sekund.' },
  ];
  GRA.TOWAR = {}; for (const t of GRA.TOWARY) { t.nazwa = t.nazwa || B[t.id].nazwa; GRA.TOWAR[t.id] = t; }
  const kopia = (g) => ({ glowna: g.glowna, znal: g.znal, pancerz: g.pancerz, bron: g.bron, ammo: JSON.parse(JSON.stringify(g.ammo)) });

  Object.assign(GRA.Symulacja.prototype, {
    _wyplac(g, ile, za) { if (this.tryb === 'noze') return; const n = Math.min(GRA.KASA.maks, g.kasa + Math.round(ile)) - g.kasa; if (n <= 0) return; g.kasa += n; g.zarobil += n; this.zd('kasa', { id: g.id, ile: n, za }); },
    _wyplataRundy(kto) {
      const K = GRA.KASA; for (const d of ['A', 'B']) {
        let ile = K.remis, za = 'remis'; if (kto === d) { ile = K.wygrana; za = 'wygrana'; this.pasmoStrat[d] = 0; } else if (kto) { ile = Math.min(K.przegranaMaks, K.przegrana + K.seria * this.pasmoStrat[d]++); za = 'przegrana'; }
        if (kto && kto !== d && this.bomba && d === this.atak && this.bomba.miejsce) for (const g of this.gracze) if (g.druzyna === d) this._wyplac(g, GRA.KASA.zaBombe, 'zaBombe'); // przegrali, ale bomba była podłożona
        for (const g of this.gracze) if (g.druzyna === d) this._wyplac(g, ile * (g.wyplata || 1), za); // na Łatwym człowiek dostaje za rundę o jedną czwartą więcej
      }
    },
    // przed rundą, a w trybach z powrotami także po śmierci, w oczekiwaniu na powrót; na noże sklepu nie ma
    mozeKupic(g) { return this.tryb !== 'noze' && (this.faza === 'przygotowanie' || (!!this.odrodzenia && this.faza === 'walka' && !g.zywy)); },
    // pusty tekst = można kupić; inaczej powód po polsku
    czemuNie(g, id) {
      const t = GRA.TOWAR[id]; if (!t) return 'Nie ma takiego towaru'; if (!this.mozeKupic(g)) return 'Zakupy tylko przed rundą';
      if (id === 'kamizelka' ? g.pancerz >= 100 : B[id].granat ? g.ammo[id].mag >= GRA.MAKS[id] : g.glowna === id || g.znal === id) return B[id] && B[id].granat ? 'Więcej nie uniesiesz' : 'Już masz';
      return g.kasa < t.cena ? `Brakuje ${t.cena - g.kasa} zł` : '';
    },
    // broń główna do ręki, z pełną amunicją
    daj(g, id) { if (g.glowna !== id) g.ammo[g.glowna] = { mag: 0, zapas: 0 }; g.glowna = id; g.ammo[id] = { mag: B[id].magazynek, zapas: B[id].zapas }; g.bron = id; g.przel = 0; g.zmiana = 0.3; },
    _kup(g, id) {
      if (!this.mozeKupic(g)) return;
      if (id === 'cofnij') { const s = g.stos.pop(); if (!s) return; g.kasa += s.cena; Object.assign(g, s.przed); this.zd('zwrot', { id: g.id, co: s.co, ile: s.cena }); return; }
      if (id === 'zestaw') { for (const n of this.zestaw(g)) this._kup(g, n); return; }
      const nie = this.czemuNie(g, id); if (nie) { this.zd('zakupNie', { id: g.id, co: id, powod: nie }); return; }
      const cena = GRA.TOWAR[id].cena; g.stos.push({ co: id, cena, przed: kopia(g) }); g.kasa -= cena;
      if (id === 'kamizelka') g.pancerz = 100; else if (B[id].granat) g.ammo[id].mag++; else this.daj(g, id);
      this.zd('zakup', { id: g.id, co: id, ile: cena });
    },
    // podpowiedź dla początkującego: broń, potem kamizelka, potem granaty - ile starczy
    zestaw(g) {
      let k = g.kasa; const L = [], bierz = (n) => { if (k >= GRA.TOWAR[n].cena) { k -= GRA.TOWAR[n].cena; L.push(n); return true; } return false; };
      if (g.glowna === 'kos') bierz('karabin') || g.znal === 'pm' || bierz('pm'); if (g.pancerz < 50) bierz('kamizelka'); for (const n of ['odlamkowy', 'blysk', 'molotow']) if (!g.ammo[n].mag) bierz(n); return L;
    },
    _zakupy(g) { const r = g.rozkaz; if (this.tryb === 'noze') r.zakup = null; if (r.zakup) { const z = r.zakup; r.zakup = null; this._kup(g, z); } if (r.gotow) g.gotow = true; },
  });
})(typeof window !== 'undefined' ? window : globalThis);
