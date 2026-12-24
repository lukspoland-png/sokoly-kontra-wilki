// TRENING: zasady strzelnicy i samouczka. Czysta logika bez ekranu (tak jak reszta zasad), więc sprawdzają ją testy w Node.
// Tarcza to zwykły gracz z polem g.tarcza: trafienia, granaty, nóż, celownik i strzelanie palcami działają na nią bez wyjątków.
(function (G) {
  'use strict';
  const GRA = G.GRA, SP = GRA.Symulacja.prototype, odl = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  GRA.TRENING = { strzelnica: 'Strzelnica', samouczek: 'Samouczek' };
  GRA.PROBA = { czas: 60, wstaje: 1.7, glowa: 50, tulow: 25, plecy: 50, ruch: 1.5 };
  Object.assign(GRA.TRYB, { strzelnica: { czas: 1e7, przygotowanie: 0 }, samouczek: { czas: 1e7, przygotowanie: 0 } });
  // lista graczy do new Symulacja({ mapa: 'poligon', tryb, gracze })
  GRA.graczeTreningu = (tryb, imie, bot) => [{ nazwa: imie, druzyna: 'A', bot: !!bot }, ...(tryb === 'samouczek' ? [{ nazwa: 'Borsuk', druzyna: 'A', bot: true, schowany: true }] : []), ...GRA.TARCZE[tryb].map((t, i) => ({ nazwa: 'Tarcza ' + (i + 1), druzyna: 'B', bot: true, tarcza: t }))];
  const nowyStan = () => ({ pkt: 0, strzaly: 0, trafione: 0, seria: 0, najSeria: 0, tarcze: 0 });
  GRA.celnosc = (w) => (w.strzaly ? Math.round((100 * w.trafione) / w.strzaly) : 0);

  const dod = (n, f) => { const st = SP[n]; SP[n] = function (...a) { return f.call(this, st, a); }; };
  dod('_przedMapa', function (st, a) { st.apply(this, a); this.trening = GRA.TRENING[a[0]] ? a[0] : null; if (this.trening) this.dlugo = true; });
  // świat stoi od razu gotowy: bez zakupów i odliczania
  dod('_poRundzie', function (st, a) {
    if (!this.trening) return st.apply(this, a); this.faza = 'walka'; this.licznik = this.dlRundy = 1e7; this.ja = this.gracze[0]; this.kolega = null;
    for (const g of this.gracze) if (g.tarcza) { const t = g.tarcza; g.x = t.x; g.z = t.z; g.y = this.swiat.podloga(t.x, 2, t.z); g.yaw = t.kat === undefined ? Math.PI / 2 : t.kat; g.kier = 1; g.wstaje = 0; g.zywy = this.trening === 'strzelnica'; } else if (g.schowany) { g.zywy = false; this.kolega = g; }
    const g = this.ja; this.daj(g, 'karabin'); g.zmiana = 0; for (const n in GRA.MAKS) g.ammo[n].mag = this.trening === 'strzelnica' ? GRA.MAKS[n] : 0; g.yaw = g.rozkaz.yaw = -Math.PI / 2;
    this.wolne = nowyStan(); this.proba = null; if (this.trening === 'samouczek') this.kurs = new GRA.Kurs(this);
  });
  dod('_wyplac', function (st, a) { if (!this.trening) st.apply(this, a); });
  dod('_koniecRundy', function (st, a) { if (!this.trening) st.apply(this, a); });
  dod('mozeKupic', function (st, a) { return this.trening ? this.trening === 'strzelnica' || !!this.kurs.sklep : st.apply(this, a); });
  // na treningu nic nie boli, a tarcza pada od jednego trafienia
  dod('rana', function (st, a) {
    if (!this.trening) return st.apply(this, a); const [w, , kto, czym, glowa, k, tyl] = a; if (!w.tarcza || !w.zywy || !kto) return; const d = odl(w, kto), P = GRA.PROBA;
    const pkt = Math.round((czym === 'noz' ? (tyl ? P.plecy : P.tulow) : (glowa ? P.glowa : P.tulow) * (GRA.BRONIE[czym] && !GRA.BRONIE[czym].granat ? 1 + Math.max(0, d - 8) / 40 : 1)) * (w.tarcza.do ? P.ruch : 1));
    w.zywy = false; w.wstaje = this.trening === 'strzelnica' ? this.czas + P.wstaje + (w.tarcza.rodzaj ? 0.8 : 0) : 0; w.pada = this.czas; for (const s of [this.wolne, this.proba]) if (s) { s.pkt += pkt; s.tarcze++; }
    this.zd('tarcza', { id: w.id, kto: kto.id, czym, glowa: !!glowa, tyl: !!tyl, pkt, odl: d, x: w.x, y: w.y + 1.1, z: w.z, k });
  });

  Object.assign(SP, {
    _tarcza(g, dt) { const t = g.tarcza; if (!t.do) return; const v = t.v * g.kier, a = Math.min(t.z, t.do), b = Math.max(t.z, t.do); g.z += v * dt; g.vz = v; if (g.z > b) { g.z = b; g.kier = -1; } else if (g.z < a) { g.z = a; g.kier = 1; } },
    // test na 60 sekund: start i przerwanie tym samym klawiszem
    zacznijProbe() { if (this.trening !== 'strzelnica') return; if (this.proba) { this.proba = null; this.zd('probaNie', {}); return; } this.proba = Object.assign(nowyStan(), { t: GRA.PROBA.czas }); for (const g of this.gracze) if (g.tarcza) { g.zywy = true; g.wstaje = 0; } this.zd('probaStart', {}); },
    _zasadyTreningu(dt) {
      const g = this.ja; if (this._zdL !== this.zdarzenia) { this._zdL = this.zdarzenia; this._zdN = 0; } const Z = this.zdarzenia.slice(this._zdN);
      if (this.trening === 'strzelnica') {
        for (const w of this.gracze) if (w.tarcza && !w.zywy && this.czas >= w.wstaje) w.zywy = true;
        if (!g.rzut) for (const n in GRA.MAKS) g.ammo[n].mag = GRA.MAKS[n]; for (const n of [g.glowna, 'pistolet']) g.ammo[n].zapas = GRA.BRONIE[n].zapas; g.kasa = GRA.KASA.maks; if (g.stos.length > 6) g.stos.shift();
        for (const z of Z) if (z.typ === 'strzal' && z.id === g.id) { const t = z.srut ? z.srut.some((s) => s.cel >= 0) : z.cel >= 0; for (const s of [this.wolne, this.proba]) if (s) { s.strzaly++; if (t) { s.trafione++; s.seria++; s.najSeria = Math.max(s.najSeria, s.seria); } else s.seria = 0; } }
        if (g.rozkaz.uzyj && !this.uzP) this.zacznijProbe(); this.uzP = g.rozkaz.uzyj;
        if (this.proba) { this.proba.t -= dt; if (this.proba.t <= 0) { const w = this.proba; this.proba = null; this.zd('probaKoniec', { pkt: w.pkt, celnosc: GRA.celnosc(w), strzaly: w.strzaly, trafione: w.trafione, tarcze: w.tarcze, seria: w.najSeria }); } }
      } else this.kurs.krok(dt, Z);
      this._zdN = this.zdarzenia.length;
    },
  });

  // ---------------------------------------------------------------- samouczek
  // krok: { id, nazwa, mysz, dotyk: treść podpowiedzi; start(s, k), krok(s, k, zd, dt) -> true, gdy zrobione; koniec(s) }
  const postaw = (s, id) => { for (const w of s.gracze) if (w.tarcza) { w.zywy = w.tarcza.krok === id; w.wstaje = 0; } }, lezy = (s, id) => s.gracze.filter((w) => w.tarcza && w.tarcza.krok === id && !w.zywy).length;
  const kogo = (s, id) => s.gracze.filter((w) => w.tarcza && w.tarcza.krok === id), znak = (w, op) => ({ k: 'c' + w.id, x: w.x, y: w.y + 2.15, z: w.z, op }), traf = (zd, f) => zd.filter((z) => z.typ === 'tarcza' && z.kto === 0 && (!f || f(z)));
  const bron = (s, n) => { const g = s.ja; if (g.bron !== n && !g.rzut) s._zmien(g, n); };
  const KROKI = [
    { id: 'ruch', nazwa: 'Chodzenie', mysz: 'Klawiszami <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> dojdź do żółtego koła. Myszą patrzysz, dokąd idziesz.', dotyk: '<b>Lewy kciuk</b> połóż po lewej stronie ekranu i przesuń. Dojdź do żółtego koła.',
      start(s, k) { const p = GRA.PLAC.kolo; k.kolo = p; k.znaki = [{ k: 'kolo', x: p.x, y: 1.1, z: p.z, brzeg: true, op: 'tutaj' }]; }, krok: (s) => odl(s.ja, GRA.PLAC.kolo) < GRA.PLAC.kolo.r },
    { id: 'rozgladanie', nazwa: 'Rozglądanie', mysz: 'Ruszaj <b>myszą</b>. Popatrz prosto na obie tarcze, jedna stoi z przodu, druga z tyłu.', dotyk: '<b>Prawym kciukiem</b> przesuwaj po prawej stronie ekranu. Popatrz na obie tarcze, jedna stoi z przodu, druga z tyłu.',
      start(s, k) { postaw(s, 'rozgladanie'); k.byly = new Set(); }, krok(s, k) { const g = s.ja, o = s.oczy(g); k.znaki = []; for (const w of kogo(s, 'rozgladanie')) { w.zywy = true; const q = GRA.katy(w.x - o.x, w.y + 1.1 - o.y, w.z - o.z); if (Math.abs(GRA.katRoznica(q.yaw, g.yaw)) < 0.16 && Math.abs(q.pitch - g.pitch) < 0.3) k.byly.add(w.id); if (!k.byly.has(w.id)) k.znaki.push(Object.assign(znak(w, 'popatrz'), { brzeg: true })); } return k.byly.size > 1; } },
    { id: 'strzal', nazwa: 'Strzelanie', mysz: 'Najedź celownikiem na tarczę i kliknij <b>lewy przycisk myszy</b>. Zbij trzy tarcze.', dotyk: 'Najedź celownikiem na tarczę i chwilę poczekaj. <b>Broń strzela sama.</b> Zbij trzy tarcze.',
      start(s) { postaw(s, 'strzal'); bron(s, s.ja.glowna); }, krok(s, k) { k.znaki = kogo(s, 'strzal').filter((w) => w.zywy).map((w) => Object.assign(znak(w), { brzeg: true })); k.licznik = `${lezy(s, 'strzal')} z 3`; return lezy(s, 'strzal') >= 3; } },
    { id: 'celowanie', nazwa: 'Celowanie z przybliżeniem', mysz: 'Ta tarcza stoi daleko. Trzymaj <b>prawy przycisk myszy</b>, żeby przybliżyć obraz, i traf ją.', dotyk: 'Ta tarcza stoi daleko. Dotknij <b>„Celuj”</b>, żeby przybliżyć obraz, i traf ją.',
      start(s) { postaw(s, 'celowanie'); bron(s, s.ja.glowna); }, krok(s, k, zd) { const w = kogo(s, 'celowanie')[0]; k.znaki = [Object.assign(znak(w), { brzeg: true })]; if (s.ja.celuje) k.cel = s.czas; if (!traf(zd).length) return false; if (s.czas - (k.cel || -9) < 0.6) return true; w.zywy = true; k.uwaga = 'Trafione, ale bez przybliżenia. Spróbuj jeszcze raz.'; return false; } },
    { id: 'przeladowanie', nazwa: 'Przeładowanie', mysz: 'W magazynku zostało mało naboi (liczba w prawym dolnym rogu). Naciśnij <kbd>R</kbd>.', dotyk: 'W magazynku zostało mało naboi. Dotknij <b>„Ładuj”</b>.',
      start(s) { postaw(s, ''); const g = s.ja; bron(s, g.glowna); const A = g.ammo[g.bron], B = GRA.BRONIE[g.bron]; g.przel = 0; A.mag = Math.min(A.mag, Math.ceil(B.magazynek * 0.2)); A.zapas = B.zapas; }, krok(s, k, zd) { if (zd.some((z) => z.typ === 'przeladowanie' && z.id === 0)) k.byl = true; return !!k.byl && s.ja.przel <= 0 && s.ja.ammo[s.ja.bron].mag > 0; } },
    { id: 'kucanie', nazwa: 'Kucanie', mysz: 'Przytrzymaj <kbd>C</kbd>. Na kucąco trudniej cię trafić i celniej strzelasz.', dotyk: 'Dotknij <b>„Kucnij”</b>. Na kucąco trudniej cię trafić i celniej strzelasz. Drugie dotknięcie wstaje.',
      start(s, k) { postaw(s, ''); k.kuca = 0; }, krok(s, k, zd, dt) { if (s.ja.h < 1.4) k.kuca += dt; return k.kuca > 0.7; } },
    { id: 'granat', nazwa: 'Granat', mysz: 'Tarcze stoją za murkiem. Wyjmij granat klawiszem <kbd>3</kbd>, wyceluj trochę nad murek i rzuć <b>lewym przyciskiem</b>.', dotyk: 'Tarcze stoją za murkiem. <b>Przytrzymaj „Granat”</b>, przesuń palec tak, żeby kropki wpadły za murek, i puść.',
      start(s, k) { postaw(s, 'granat'); k.rzuty = 0; const p = GRA.PLAC.dolek; k.znaki = [{ k: 'dol', x: p.x, y: 1.9, z: p.z, brzeg: true, op: 'tu rzuć' }]; }, krok(s, k, zd) { const g = s.ja; if (!g.rzut) g.ammo.odlamkowy.mag = 2; for (const z of zd) if (z.typ === 'wybuch') { k.rzuty++; k.uwaga = 'Było blisko. Rzuć jeszcze raz, granat dostajesz nowy.'; } return traf(zd, (z) => z.czym === 'odlamkowy').length > 0 || k.rzuty >= 4; }, koniec(s) { const g = s.ja; if (!g.rzut && GRA.BRONIE[g.bron].granat) s._zmien(g, g.glowna); g.ammo.odlamkowy.mag = 0; } },
    { id: 'noz', nazwa: 'Nóż od tyłu', mysz: 'Weź nóż klawiszem <kbd>V</kbd>. Podejdź do manekina <b>od tyłu</b>, tam gdzie ma czerwone kółko, i kliknij. Cios w plecy zabija od razu.', dotyk: 'Dotknij <b>noża</b> na dole ekranu. Podejdź do manekina <b>od tyłu</b>, tam gdzie ma czerwone kółko. Nóż uderzy sam. Cios w plecy zabija od razu.',
      start(s) { postaw(s, 'noz'); }, krok(s, k, zd) { const w = kogo(s, 'noz')[0]; k.znaki = [Object.assign(znak(w), { brzeg: true })]; for (const z of traf(zd)) { if (z.czym === 'noz' && z.tyl) return true; k.uwaga = z.czym === 'noz' ? 'To był przód. Obejdź go i uderz w plecy.' : 'Tym razem użyj noża.'; w.zywy = true; } return false; }, koniec(s) { bron(s, s.ja.glowna); } },
    { id: 'sklep', nazwa: 'Sklep', mysz: 'Przed każdą rundą kupujesz sprzęt za zarobione pieniądze. Otwórz sklep klawiszem <kbd>B</kbd>, kup cokolwiek i kliknij „Gotowe”.', dotyk: 'Przed każdą rundą kupujesz sprzęt za zarobione pieniądze. Dotknij <b>„Sklep”</b>, kup cokolwiek i dotknij „Gotowe”.',
      start(s, k) { postaw(s, ''); k.sklep = true; const g = s.ja; g.kasa = 3000; g.stos = []; g.przel = 0; if (!g.rzut) s.daj(g, 'kos'); }, krok(s, k, zd) { if (zd.some((z) => z.typ === 'zakup')) k.byl = true; return !!k.byl && !s.ja.rozkaz.wSklepie; }, koniec(s, k) { k.sklep = false; } },
    { id: 'rozkazy', nazwa: 'Rozkazy dla kolegi', mysz: 'To Borsuk z twojej drużyny. Naciśnij <kbd>Z</kbd>, a pójdzie za tobą. Potem popatrz na ziemię i naciśnij <kbd>X</kbd>, a będzie pilnował tego miejsca.', dotyk: 'To Borsuk z twojej drużyny. Dotknij <b>„Rozkazy”</b>, a potem <b>„Za mną”</b>. Następnie popatrz na ziemię i wybierz <b>„Pilnuj tu”</b>.',
      start(s, k) { postaw(s, ''); k.pokazKolege(); k.byly = new Set(); }, krok(s, k, zd) { for (const z of zd) if (z.typ === 'rozkaz' && z.id === 0) k.byly.add(z.co); k.licznik = `${(k.byly.has('zaMna') ? '✓' : '–')} za mną, ${(k.byly.has('pilnuj') ? '✓' : '–')} pilnuj tu`; return k.byly.has('zaMna') && k.byly.has('pilnuj'); } },
    { id: 'bomba', nazwa: 'Bomba', mysz: 'Masz bombę. Zanieś ją na miejsce <b>1</b>, stań w kole i <b>przytrzymaj</b> <kbd>E</kbd>.', dotyk: 'Masz bombę. Zanieś ją na miejsce <b>1</b>, stań w kole i <b>przytrzymaj „Podłóż”</b>.', mysz2: 'Teraz druga strona: podejdź do tykającej bomby i <b>przytrzymaj</b> <kbd>E</kbd>, aż ją rozbroisz.', dotyk2: 'Teraz druga strona: podejdź do tykającej bomby i <b>przytrzymaj „Rozbrój”</b>.',
      start(s, k) { postaw(s, ''); k.pokazKolege(); const g = s.ja, w = s.kolega; w.polec = { co: 'pilnuj', kto: 0, nr: 999, kol: 0, yaw: 0, x: w.x, y: w.y, z: w.z }; s.atak = 'A'; s.bomba = { stan: 'niesie', kto: 0, x: g.x, y: g.y, z: g.z, lont: 0, miejsce: null, odKogo: -1, odKiedy: 0 }; },
      krok(s, k, zd) { const b = s.bomba; if (b.stan === 'niesie') { b.x = s.ja.x; b.y = s.ja.y; b.z = s.ja.z; } else if (b.stan === 'lezy') s._podnies(); else if (b.stan === 'podlozona') { if (s.atak === 'A') { s.atak = 'B'; k.czesc = 2; k.licznik = 'podłożona, teraz rozbrój'; } b.lont = s.BO.lont; b.pik -= GRA.KROK; if (b.pik <= 0) { b.pik = 1.1; s.zd('pik', { x: b.x, y: b.y, z: b.z, lont: b.lont }); } } s.licznik = 1e7; return zd.some((z) => z.typ === 'rozbrojona') || b.stan === 'rozbrojona'; }, koniec(s) { s.bomba = null; s.ja.robi = null; } },
  ];
  GRA.KROKI_KURSU = KROKI;
  GRA.Kurs = class {
    constructor(s) {
      this.s = s; this.ile = KROKI.length; s.BO = Object.assign({}, GRA.BOMBA); s.atak = 'A'; s.strona = { A: 'A', B: 'B' }; const m = GRA.PLAC.bomba; s.miejsca = [Object.assign({ nr: 1, r: s.BO.r, y: s.swiat.podloga(m.x, 2, m.z) }, m)]; this.sklep = false; this.i = -1; this._nastepny();
    }
    get teraz() { return KROKI[this.i] || null; }
    _nastepny() {
      this.i++; this.t = 0; this.zrobione = 0; this.znaki = []; this.kolo = null; this.uwaga = this.licznik = ''; this.byl = false; this.czesc = 1; const k = this.teraz; if (!k) { this.koniec = true; this.s.zd('kursKoniec', { pominiete: this.pominiete || 0 }); return; } k.start(this.s, this); this.s.zd('krokKursu', { nr: this.i });
    }
    _zamknij() { const k = this.teraz; if (k && k.koniec) k.koniec(this.s, this); this.znaki = []; this.kolo = null; this.uwaga = ''; }
    pomin() { if (this.koniec || this.zrobione) return; this.pominiete = (this.pominiete || 0) + 1; this._zamknij(); this._nastepny(); }
    // kolega wychodzi na plac dopiero przy rozkazach; wcześniej nikogo nie rozprasza
    pokazKolege() { const w = this.s.kolega; if (w.zywy) return; const p = GRA.PLAC.kolega; w.schowany = false; this.s._postaw(w, p.x, this.s.swiat.podloga(p.x, 2, p.z), p.z, -Math.PI / 2); w.rozkaz.yaw = w.yaw; }
    krok(dt, zd) {
      if (this.koniec) return; this.t += dt; if (this.zrobione) { this.zrobione -= dt; if (this.zrobione <= 0) this._nastepny(); return; }
      if (this.teraz.krok(this.s, this, zd, dt)) { this._zamknij(); this.zrobione = 0.9; this.s.zd('krokZaliczony', { nr: this.i }); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
