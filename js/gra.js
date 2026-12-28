// GRA: menu, pętla główna, kamera i łączenie symulacji z obrazem i dźwiękiem.
(function (G) {
  'use strict';
  const GRA = G.GRA, $ = (i) => document.getElementById(i), D = GRA.dzwiek, KROK = GRA.KROK;
  const KLUCZ = 'druzyny-3na3-ustawienia', U = Object.assign({ mapa: 'zamek', tryb: 'bomba', trudnosc: 'latwy', pogoda: 'zlota', rundy: 5, czulosc: 1, glos: 0.7, jakosc: '', rozblyski: 'tak', imie: 'Gracz', sterowanie: 'auto', czuloscD: 1, auto: 'tak', przyciag: 'tak', grafikaT: 'auto', muzyka: 0.5, glosy: 'tak' }, (() => { try { return JSON.parse(localStorage.getItem(KLUCZ)) || {}; } catch (e) { return {}; } })());
  const NOWY = (() => { try { return !localStorage.getItem(KLUCZ); } catch (e) { return false; } })(); // pierwszy raz w grze: raz proponujemy samouczek
  if (!(U.wersja >= 2)) U.trudnosc = 'latwy'; if (!(U.wersja >= 3)) { U.wersja = 3; if (U.pogoda === 'dzien') U.pogoda = 'zlota'; /* dzień był dotąd zapisywany sam, bez wybierania: raz zamieniamy go na nową porę domyślną, noc i deszcz zostają */ } // starsze zapisy miały domyślnie Normalny
  const AUTOJ = !U.jakosc; // jakość dobieramy tylko komuś, kto jeszcze jej nie ma
  if (!GRA.TRUDNOSC[U.trudnosc]) U.trudnosc = 'latwy';
  if (!GRA.TRYBY[U.tryb]) U.tryb = 'bomba'; if (!GRA.znanaMapa(U.mapa)) U.mapa = 'zamek';
  const zapisz = () => { try { localStorage.setItem(KLUCZ, JSON.stringify(U)); } catch (e) { /* tryb prywatny */ } };
  const Q = new URLSearchParams(location.search), AUTO = Q.has('auto'); // ?auto = Twoją postacią też gra bot (testy/pokaz)

  const OPISJ = { niska: 'Najpłynniejsza. Dla słabych laptopów: prostsze chmury i cienie.', srednia: 'Zalecana dla zwykłych laptopów: pełne niebo, cienie chmur, snopy światła.', wysoka: 'Dla komputerów z kartą do gier: gładsze krawędzie, połysk i odbicia.', ultra: 'Dla mocnych komputerów: światło widoczne w powietrzu i najdokładniejsze chmury.' };
  const TEL = GRA.TEL, J = () => (TEL ? 'niska' : U.jakosc === 'ultra' ? 'wysoka' : U.jakosc); // Ultra to Wysoka z dodatkami (GRA.ultra), telefon ma jeden, własny zestaw grafiki (js/urzadzenie.js)
  let ren, luneta = false; if (AUTOJ) { U.jakosc = TEL ? 'srednia' : GRA.dobierzJakosc(); U.jakoscSama = TEL ? 0 : 1; } else if (!OPISJ[U.jakosc]) U.jakosc = 'srednia';
  try { ren = new THREE.WebGLRenderer({ canvas: $('gra'), antialias: TEL ? !TEL.oszczedna : false, powerPreference: 'high-performance' }); } catch (e) { $('blad').style.display = 'flex'; return; }
  GRA.wygladzanie = TEL ? ren.getContextAttributes().antialias : U.jakosc !== 'niska'; /* komputer ma własne wygładzanie: js/obraz.js */ if (!TEL) GRA.obraz.start(ren); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.shadowMap.autoUpdate = false; ren.autoClear = false; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; GRA.swiatloMapy && GRA.klebyTekstura(ren);
  if (!TEL) GRA.kafleStart(ren); const ustawUltra = () => (GRA.ultra = !TEL && U.jakosc === 'ultra'); ustawUltra();
  const kam = new THREE.PerspectiveCamera(75, 1, 0.05, 700); kam.rotation.order = 'YXZ';
  const wej = new GRA.Wejscie($('gra')), hud = new GRA.Hud(), sklep = new GRA.Sklep(), rece = new GRA.Rece();
  let deszczLicz = 0, stan = 'menu', scena = null, sym = null, boty = null, efe = null, ja = null, post = [], akum = 0, ost = 0, popP = [], camY = null, fov = 75, obs = -1, zgon = 0, tab = false, klatki = 0, wstrzas = 0, kyaw = 0, zegar = 0, wraca = false, bom = null, wt = null, odp = [], wtr = null, okrz = null, cwicz = null, wynikDo = 0; /* cwicz: null | 'strzelnica' | 'samouczek' */

  let skala = 1, sumaKl = 0, ileKl = 0;
  const rozmiar = () => { // limit pikseli: płynność na zintegrowanej grafice
    const max = TEL ? (TEL.oszczedna ? 0.45e6 : 0.7e6) : { niska: 0.75e6, srednia: 2.1e6, wysoka: 4e6, ultra: 8.3e6 }[U.jakosc] || 2.1e6, w = innerWidth, h = innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio || 1, Math.sqrt(max / Math.max(1, w * h)))); ren.setSize(w, h, false); kam.aspect = w / h; kam.updateProjectionMatrix(); ostrosc();
  };
  // mniejsza ostrość = rysowanie w rogu tego samego płótna i powiększenie go stylem; przebudowa płótna zatrzymywała grę na 30-50 ms
  const ostrosc = () => { GRA.swiatloU.lodB.value = Math.log2(skala) - 0.3; ren.setViewport(0, 0, innerWidth * skala, innerHeight * skala); ren.domElement.style.transform = TEL && skala < 1 ? `scale(${(1 / skala).toFixed(5)})` : 'none'; };
  // gdy komputer nie nadąża, obraz robi się odrobinę mniej ostry zamiast przycinać
  // (pierwsze sekundy meczu się nie liczą: karta graficzna dopiero wczytuje obrazy; gdy jest zapas, ostrość wraca)
  const TK = TEL ? 1.3 : 1, SMIN = TEL ? 0.5 : 0.65; let wolno = 0; // telefon: wystarczy ok. 45 kl./s, za to obraz może zejść niżej
  let rozgrz = 0, spok = 0, proba = 0, blok = 0, sumaN = 0, ileN = 0, cel = 0;
  const pl = TEL ? null : new GRA.Plynnosc(ren, (s) => { skala = s; ostrosc(); });
  function pilnujPlynnosci(dt) {
    if (pl) { pl.krok(dt); return; }
    if (dt > 0.1) return; if (rozgrz > 0) { rozgrz--; return; }
    // nagły tłok (wybuch tuż przed oczami): reakcja po kilku klatkach, a po chwili powrót do poprzedniej ostrości
    sumaN += dt; if (++ileN >= 10) { const s = sumaN / ileN; sumaN = ileN = 0; if (s > 0.0205 * TK && skala > SMIN + 0.01) { cel = Math.max(cel, skala); skala = Math.max(SMIN, skala * GRA.clamp(Math.sqrt((0.0155 * TK) / s), 0.7, 0.9)); ostrosc(); sumaKl = ileKl = 0; return; } }
    sumaKl += dt; if (++ileKl < (cel ? 40 : 75)) return; const sr = sumaKl / ileKl; sumaKl = ileKl = 0; blok = Math.max(0, blok - 1);
    if (TEL && !U.tWolny && skala <= SMIN + 0.01) { wolno = sr > 0.034 ? wolno + 1 : 0; if (wolno > 6) { U.tWolny = true; zapisz(); } } // telefon nie wyrabia nawet przy najmniejszej ostrości: następnym razem dostanie grafikę oszczędną
    if (cel && sr < 0.0173 * TK) { skala = Math.min(cel, skala * 1.14); if (skala >= cel) cel = 0; ostrosc(); return; }
    if (sr > 0.0182 * TK && skala > SMIN + 0.01) { if (proba > 0) blok = 60; proba = spok = 0; skala = Math.max(SMIN, skala * GRA.clamp(Math.sqrt((0.0162 * TK) / sr), 0.82, 0.95)); cel = 0; ostrosc(); } else if (sr < 0.0171 * TK && skala < 1) { proba = Math.max(0, proba - 1); if (++spok > 5 && !blok) { spok = 0; proba = 3; skala = Math.min(1, skala * 1.07); ostrosc(); } } else spok = 0;
  }
  addEventListener('resize', rozmiar);
  let dot = null, wyn = false, pelnyBYL = false; // dot: sterowanie palcami, gdy włączone
  const ekran = (n) => { for (const e of document.querySelectorAll('.ekran')) e.classList.toggle('on', e.id === n); document.body.classList.toggle('wgrze', !n); if (n && dot) dot.oderwij(); };

  // ---- przygotowanie świata
  let sceId = '', prosba = 0;
  const komun = (t) => { $('ladTekst').textContent = t; };
  // Wczytywanie idzie na raty: po każdym kawałku pracy przeglądarka dostaje chwilę na odświeżenie ekranu, a pasek pokazuje prawdziwy postęp.
  let wczytuje = false, ostOdd = 0, czekaSc = false;
  const klatka = () => new Promise((ok) => { const dalej = () => { ostOdd = performance.now(); ok(); }, t = setTimeout(dalej, 30); requestAnimationFrame(() => { clearTimeout(t); setTimeout(dalej, 0); }); });
  const KAN = new MessageChannel(), KOL = []; KAN.port1.onmessage = () => { ostOdd = performance.now(); KOL.shift()(); }; // szybka przerwa: przeglądarka sama wciska w nią rysowanie, gdy jest pora
  const oddech = () => (performance.now() - ostOdd > 60 ? new Promise((ok) => { KOL.push(ok); KAN.port2.postMessage(0); }) : null);
  const pasek = (u, t) => { if (t) komun(t); $('ladPasek').style.transform = `scaleX(${u.toFixed(3)})`; $('ladTor').setAttribute('aria-valuenow', Math.round(u * 100)); };
  // tekstury na kartę po jednej, zamiast wszystkich naraz w pierwszej klatce
  async function tekstury(o, dalej, po) { await GRA.zasoby.naKarte(ren, dalej, po && ((u) => po(u * 0.9))); if (!dalej()) return; const L = new Set(); o.traverse((s) => { for (const m of [].concat(s.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap']) if (m[k] && m[k].image && !m[k].isRenderTargetTexture) L.add(m[k]); }); let i = 0; for (const t of L) { ren.initTexture(t); if (po) po(0.9 + 0.1 * ++i / L.size); await oddech(); if (!dalej()) return; } }
  // Gdy gracz jest w menu, po cichu szykujemy to, co i tak będzie potrzebne: ręce i broń, żołnierzy, shadery i tekstury. Klik w „Graj” przerywa po bieżącym kroku.
  const dogrzane = new Set(); let telRaz = false;
  async function dogrzej(mapa) {
    const nr = prosba, dalej = () => !wczytuje && stan === 'menu' && !sym && nr === prosba, czek = (ms) => new Promise((ok) => setTimeout(ok, ms)); await czek(TEL ? 900 : 500); if (!dalej()) return;
    try {
      if (TEL) { if (telRaz) return; telRaz = true; /* tylko pierwsza wybrana mapa i bez budowania jej w menu: telefon ma mało pamięci */ await GRA.zasoby.laduj([...GRA.zasobyMapy(mapa), ...GRA.ZASOBY_POSTACI]); if (!dalej()) return; rece.ustaw('A'); await klatka(); if (!dalej()) return; rece.otoczenie(ren, mapa.swiatlo); await klatka(); if (!dalej()) return; await ren.compileAsync(rece.sc, rece.kam); if (dalej()) await tekstury(rece.sc, dalej); }
      else if (!dogrzane.has(sceId)) {
        const id = sceId, sc = scena; await tekstury(sc, dalej); if (!dalej()) return; rece.ustaw('A'); await klatka(); if (!dalej()) return; rece.otoczenie(ren, mapa.swiatlo); await klatka();
        const g = new THREE.Group(), P = []; for (const d of ['A', 'B']) for (let i = 0; i < 3; i++) { if (!dalej()) return; P.push(new GRA.Postac(g, d, 'x', d === 'A' && i > 0, J(), i)); await klatka(); }
        if (!dalej()) return; await ren.compileAsync(g, kam, sc); if (dalej()) await ren.compileAsync(rece.sc, rece.kam); if (dalej()) await tekstury(g, dalej); if (dalej()) await tekstury(rece.sc, dalej); for (const p of P) p.usun(g); if (!dalej()) return; dogrzane.add(id);
      }
      if (dalej() && !dogrzej.drogi) { dogrzej.drogi = true; const s = new GRA.Swiat(mapa); await klatka(); await new GRA.Nawigacja(s, mapa.granice).rozgrzej(() => { if (!dalej()) throw 0; return klatka(); }); }
    } catch (e) { if (e) console.warn(e); }
  }
  const bezBomby = () => { if (bom) bom.usun(); if (wt) wt.usun(); if (wtr) wtr.usun(); bom = wt = wtr = null; };
  let budowa = null; // ta sama mapa właśnie się buduje w tle menu: czekamy na nią, zamiast zaczynać od nowa
  async function zaladujScene(mapa, postep) {
    const id = mapa.id + J() + (GRA.ultra ? 'U' : '') + (mapa.pogoda || 'dzien'); if (budowa && budowa.id === id) { budowa.postep = postep; await budowa.p; } else if (!(scena && sceId === id)) { const b = { id, postep }; b.p = nowaScena(mapa, id, (u) => b.postep && b.postep(u)); budowa = b; try { return await b.p; } finally { if (budowa === b) budowa = null; } }
    bezBomby();
    if (!(scena && sceId === id)) return false; { for (const p of post) if (p) p.usun(scena); post = []; scena.userData.ruiny.odbuduj(); efe.koniec(); efe = new GRA.Efekty(scena, sym && sym.swiat); zapasy(mapa); ren.shadowMap.needsUpdate = true; return true; } // ta sama mapa: nie budujemy drugi raz
  }
  async function nowaScena(mapa, id, postep) {
    bezBomby(); const nr = ++prosba, zl = mapa.pogoda === 'zlota', czZ = zl ? [GRA.zlota.szykuj(ren, GRA.zlota.klucz(J())), GRA.rozblyskiSzykuj(ren, J() === 'niska')] : []; await GRA.zasoby.laduj([...GRA.zasobyMapy(mapa), ...GRA.ZASOBY_POSTACI], (u) => postep(u * 0.4)); if (nr !== prosba) return false; /* w międzyczasie wybrano inną mapę */ await Promise.all(czZ); if (nr !== prosba) return false;
    sceId = ''; sprzataj(); const bud = GRA.budujScene(mapa, J(), ren); for (;;) { const w = bud.next(); if (w.done) { scena = w.value; break; } postep(0.4 + w.value * 0.6); await oddech(); if (nr !== prosba) return false; }
    sceId = id; mapaSc = mapa.id; efe = new GRA.Efekty(scena, sym && sym.swiat); zapasy(mapa); ren.shadowMap.needsUpdate = true; return true; }
  let zap = null, mapaSc = ''; const zapasy = (mapa) => { if (zap && zap.sc === scena) zap.usun(); zap = new GRA.Zapasy(scena, mapa.zapasy || [], J()); };
  function sprzataj() { for (const p of post) if (p) p.usun(scena); post = []; if (scena) GRA.usunScene(scena); scena = null; efe = null; }
  function podglad() { const cz = GRA.doczytajMape(U.mapa); if (cz) { const id = U.mapa; if (TEL && scena && mapaSc !== id) return location.reload(); cz.then(() => { if (stan === 'menu' && !sym && !wczytuje && U.mapa === id) podglad(); }, () => {}); /* nie wyszło: spróbujemy znowu po kliknięciu „Graj” */ return; } bezBomby(); D.swiat = null; if (TEL) { if (scena && mapaSc !== U.mapa) location.reload(); else if (!scena) dogrzej(GRA.zPogoda(GRA.MAPY[U.mapa](), U.pogoda)); return; } /* telefon: bez trójwymiarowego tła w menu, a zmiana mapy zaczyna z czystą pamięcią */ const m = GRA.zPogoda(GRA.MAPY[U.mapa](), U.pogoda); czekaSc = true; zaladujScene(m).then(async (ok) => { if (!ok) return; const s = scena; if (!wczytuje) { await ren.compileAsync(s, kam); } if (s === scena) { czekaSc = false; if (!sym) dogrzej(m); } }).catch(bladDanych); }
  function bladDanych(e) { console.error(e); wczytuje = false; $('ladowanie').classList.add('on', 'zle'); komun(`Nie udało się wczytać plików gry. ${GRA.dotyk ? 'Sprawdź internet i odśwież stronę.' : 'Odśwież stronę (F5).'}`); }

  const IMIONA = ['Borsuk', 'Zgrzyt', 'Iskra', 'Żbik', 'Kilof', 'Mgła', 'Pestka', 'Grom', 'Szyszka', 'Łoś', 'Cegła', 'Wicher'];
  function nowyMecz() {
    wczytuje = true; const cw = cwicz, mapaN = GRA.LISTA_MAP.find((m) => m.id === U.mapa); $('ladMapa').textContent = cw ? GRA.TRENING[cw] : mapaN ? mapaN.nazwa : ''; pasek(0.02, 'Wczytuję mapę…'); $('ladowanie').classList.remove('zle'); $('ladowanie').classList.add('on');
    return new Promise((ok) => setTimeout(async () => { try { await klatka();
      if (!cw) await GRA.doczytajMape(U.mapa); const im = IMIONA.slice().sort(() => Math.random() - 0.5);
      // Lista graczy: tu w przyszłości trafią też gracze z sieci (bot: false + rozkazy z serwera)
      sym = cw ? new GRA.Symulacja({ mapa: 'poligon', pogoda: U.pogoda, tryb: cw, gracze: GRA.graczeTreningu(cw, U.imie || 'Gracz', AUTO) }) : new GRA.Symulacja({ mapa: U.mapa, pogoda: U.pogoda, tryb: U.tryb, doWygranej: +U.rundy, gracze: [{ nazwa: U.imie || 'Gracz', druzyna: 'A', bot: AUTO }, { nazwa: im[0], druzyna: 'A', bot: true }, { nazwa: im[1], druzyna: 'A', bot: true }, { nazwa: im[2], druzyna: 'B', bot: true }, { nazwa: im[3], druzyna: 'B', bot: true }, { nazwa: im[4], druzyna: 'B', bot: true }] });
      ja = sym.gracze[0];
      // ręce i broń nie zależą od mapy: ich shadery i wszystkie gotowe już tekstury idą na kartę w czasie, gdy procesor buduje mapę
      await GRA.zasoby.laduj(GRA.ZASOBY_POSTACI, (u) => pasek(0.02 + u * 0.03)); const w = sym.mapa.swiatlo; await oddech(); boty = new GRA.Boty(sym, U.trudnosc); /* siatka dróg przed shaderami, bo te zajmą wszystkie rdzenie */ await oddech(); rece.ustaw(ja.stroj); rece.prosto(TEL ? TEL.oszczedna : J() === 'niska'); await oddech(); rece.otoczenie(ren, w); await oddech(); rece.hemi.color.set(w.gora).lerp(new THREE.Color(0xffffff), 0.6); rece.hemi.groundColor.set(w.dol).lerp(new THREE.Color(0x8c8884), 0.7); const czR = ren.compileAsync(rece.sc, rece.kam); let buduje = true; const zawsze = () => true, pompa = (async () => { while (buduje) { await GRA.zasoby.naKarte(ren, zawsze); await new Promise((d) => setTimeout(d, 25)); } })();
      await zaladujScene(sym.mapa, (u) => pasek(0.05 + u * 0.34)); if (!scena) throw new Error('Brak mapy'); pasek(0.4, 'Ustawiam żołnierzy…'); const czS = ren.compileAsync(scena, kam); await oddech(); D.swiat = sym.swiat; D.tlo(sym.mapa.tlo, sym.mapa.pogoda === 'deszcz');
      await postacie(); for (const k of ['trening', 'strzelnica', 'samouczek']) document.body.classList.toggle('t-' + k, k === cw || (!!cw && k === 'trening')); $('btnMenu').textContent = cw ? (cw === 'samouczek' ? 'Zakończ samouczek i wróć do menu' : 'Wyjdź ze strzelnicy') : 'Zakończ mecz i wróć do menu'; for (const t in GRA.TRYBY) document.body.classList.toggle('t-' + t, t === sym.tryb); odp = []; okrz = new GRA.Okrzyki(sym, ja, krzyk); wej.kogo = hud.kogo = null; hud.nowa(sym.mapa);
      wej.yaw = ja.yaw; wej.pitch = 0; akum = 0; popP = sym.gracze.map((g) => ({ x: g.x, y: g.y, z: g.z })); pasek(0.56, 'Przygotowuję grafikę…'); await oddech(); const cz = Promise.all([ren.compileAsync(scena, kam), czR, czS]); /* w czasie, gdy karta graficzna szykuje shadery, liczymy ścieżki i wysyłamy tekstury */ buduje = false; await pompa; let uT = 0, uD = 0; const po = () => pasek(0.56 + uT * 0.2 + uD * 0.16);
      await Promise.all([tekstury(scena, zawsze, (u) => { uT = u; po(); }).then(() => tekstury(rece.sc, zawsze)), boty.naw.rozgrzej(() => { uD += (0.6 - uD) * 0.06; po(); return oddech(); }).then(() => efe.probne(sym.mapa.grupy, () => { uD += (1 - uD) * 0.15; po(); return oddech(); })), cz, GRA.dzwiekiGotowe(oddech)]);
      pasek(0.92, 'Ostatnie poprawki…'); await oddech(); efe.rozgrzej(rysujKlatke); wszystkoNaKarte(); pasek(0.96); await hud.rozgrzej(); pasek(1); wczytuje = false; czekaSc = false; $('ladowanie').classList.remove('on'); rozgrz = 100; sumaKl = ileKl = 0; if (pl) pl.czekaj = 100; G.__gra.sym = sym; G.__gra.boty = boty; if (U.glosy !== 'nie') setTimeout(() => { D.wczytajGlosy(); if (sym) D.wczytajZapowiedzi(sym.mapa.tlo); }, 1500); /* okrzyki dochodzą już w trakcie gry, więc nie wydłużają wczytywania */ ok(true);
    } catch (e) { bladDanych(e); } }, 40));
  }
  // żołnierze i to, co pokazuje dany tryb (bomba, flagi, tarcze), na gotowej mapie
  async function postacie() { for (const [i, g] of sym.gracze.entries()) { post.push(g.tarcza ? new GRA.Tarcza(scena, g) : new GRA.Postac(scena, g.stroj, g.nazwa, g !== ja && g.druzyna === ja.druzyna, J(), sym.gracze.slice(0, i).filter((q) => q.stroj === g.stroj).length)); pasek(0.42 + i * 0.02); await oddech(); } /* wygląd zależy od miejsca w drużynie, więc jest stały przez cały mecz */ if (sym.bomba || sym.kurs) bom = new GRA.WidokBomby(scena, sym, J()); if (sym.tr) wt = new GRA.WidokTrybow(scena, sym, rece); if (cwicz) wtr = new GRA.WidokTreningu(scena, sym); }
  // zmiana jakości grafiki w trakcie meczu: ta sama walka, świat budowany od nowa; dziury w ścianach i stłuczone szyby zostają
  async function nowaJakosc() {
    ustawUltra(); GRA.wygladzanie = J() !== 'niska'; skala = 1; if (pl) pl.zeruj(1); rozmiar(); if (stan === 'menu') return podglad(); if (!sym || wczytuje) return;
    wczytuje = true; $('ladMapa').textContent = 'Zmieniam grafikę'; pasek(0.02, 'Buduję mapę od nowa, mecz czeka…'); $('ladowanie').classList.remove('zle'); $('ladowanie').classList.add('on'); await klatka();
    try {
      const zawsze = () => true; await zaladujScene(sym.mapa, (u) => pasek(0.05 + u * 0.34)); await postacie(); for (const kr of sym.swiat.zburzone) scena.userData.ruiny.zburz(kr); for (const nr of sym.swiat.stluczone) scena.userData.ruiny.stlucz(nr); scena.userData.ruiny.cienie = true;
      pasek(0.6, 'Przygotowuję grafikę…'); await Promise.all([ren.compileAsync(scena, kam), ren.compileAsync(rece.sc, rece.kam)]); await tekstury(scena, zawsze, (u) => pasek(0.6 + u * 0.3)); efe.rozgrzej(rysujKlatke); wszystkoNaKarte(); rysujMecz(0); wczytuje = czekaSc = false; $('ladowanie').classList.remove('on'); if (pl) pl.czekaj = 100;
    } catch (e) { bladDanych(e); }
  }
  // okrzyk żołnierza: dźwięk z jego miejsca, u kolegów dodatkowo w słuchawce; usta ruszają się do słów
  function krzyk(id, k, nr) { const g = sym.gracze[id], dl = D.mow(id, k, nr, { x: g.x, y: g.y + 1.6, z: g.z }, { moj: g === ja, radio: g !== ja && g.druzyna === ja.druzyna }); if (dl) post[id].glowa.mow(dl); return dl; }
  async function graj(co) { cwicz = GRA.TRENING[co] ? co : null; U.propozycja = 1; zapisz(); $('propozycja').hidden = true; D.muzyka(false); D.start(); D.graj('klik'); D.wczytajHeadshot(); wej.pusc_mysz(); $('gra').focus(); sklep.zamknij(); sklep.gotow = false; pelny(); if (dot) oStudze(); const mysz = AUTO ? Promise.resolve(true) : wej.zlap(); ekran(null); await nowyMecz(); if (dot && document.hidden) { stan = 'pauza'; ekran('pauza'); } else if (await mysz) { stan = 'gra'; if (!cwicz) pokazLekcje(); } else { stan = 'pauza'; ekran('pauza'); } }
  async function wznow() { D.start(); pelny(); $('pauzaInfo').textContent = ''; if (sklep.otwarty) { stan = 'gra'; ekran(null); return; } // wracamy do sklepu: mysz ma zostać wolna
    if (AUTO || (await wej.zlap())) { stan = 'gra'; ekran(null); } else $('pauzaInfo').textContent = 'Przeglądarka jeszcze blokuje mysz — odczekaj sekundę i kliknij ponownie.'; }
  function doMenu() { sklep.zamknij(); wej.pusc_mysz(); D.stopTlo(); D._tlo = null; D.ogien([]); cwicz = null; okrz = null; stan = 'menu'; if (!TEL || !(scena && mapaSc !== U.mapa)) D.muzyka(true); sym = null; boty = null; ekran('menu'); podglad(); }
  const pauza = () => { if (stan === 'gra') { stan = 'pauza'; ekran('pauza'); } };
  // --- telefon: pełny ekran, obrót, pauza po wyjściu z gry, blokada przypadkowego „wstecz”
  const PION = G.matchMedia ? G.matchMedia('(orientation: portrait)') : { matches: false }, EL = document.documentElement, wPelnym = () => document.fullscreenElement || document.webkitFullscreenElement;
  function pelny() { // iPhone nie pozwala stronom na pełny ekran: tam gra się w oknie przeglądarki
    if (!dot || wPelnym()) return; const f = EL.requestFullscreen || EL.webkitRequestFullscreen; if (!f || (navigator.userActivation && !navigator.userActivation.isActive)) return;
    try { Promise.resolve(f.call(EL, { navigationUI: 'hide' })).then(() => { pelnyBYL = true; const o = screen.orientation; return o && o.lock && o.lock('landscape'); }).catch(() => 0); } catch (e) { /* gra w oknie */ }
  }
  const naPelny = () => { if (dot && pelnyBYL && !wPelnym()) { pelnyBYL = false; pauza(); } }; document.addEventListener('fullscreenchange', naPelny); document.addEventListener('webkitfullscreenchange', naPelny);
  const chowa = () => { if (!dot) return; dot.oderwij(); pauza(); D.uspij(true); }; document.addEventListener('visibilitychange', () => { if (document.hidden) chowa(); else if (dot) D.uspij(false); }); addEventListener('pagehide', chowa);
  for (const n of ['touchend', 'click']) addEventListener(n, () => dot && D.start(), { passive: true, capture: true }); // dźwięk rusza (i wraca po rozmowie) od dotknięcia
  for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, (e) => dot && e.preventDefault());
  const oStudze = () => { if (!history.state || !history.state.gra) history.pushState({ gra: 1 }, ''); }; addEventListener('popstate', () => { if (!dot || stan === 'menu') return; history.pushState({ gra: 1 }, ''); pauza(); });
  PION.addEventListener && PION.addEventListener('change', () => { if (dot && !PION.matches && stan === 'gra' && sym && sym.faza !== 'przygotowanie') pauza(); /* pionowo gra stoi i prosi o obrócenie; po obróceniu wraca się przyciskiem, a nie prosto pod kule */ setTimeout(rozmiar, 250); });
  const stoiEkran = () => !!dot && (PION.matches || document.body.classList.contains('lekcja')); // gra czeka: telefon pionowo albo widać ściągę
  function pokazLekcje(zawsze) { if (!dot || AUTO || (U.lekcja && !zawsze)) return; document.body.classList.add('lekcja'); }
  function koniecLekcji() { document.body.classList.remove('lekcja'); U.lekcja = 1; zapisz(); D.start(); }
  // co da się dotknąć w tej chwili; przełącznik działa od razu, bez wczytywania strony od nowa (chyba że zmienia się zestaw grafiki)
  function ustawSterowanie() {
    const p = GRA.jakSterowac(U.sterowanie, GRA.urzadzenie) === 'palce'; if (GRA.lekko(U) !== !!TEL) { location.reload(); return; } GRA.dotyk = p; document.body.classList.toggle('dotyk', p); document.body.classList.toggle('telefon', !!TEL);
    if (p && !dot) { const d = GRA._dot || (GRA._dot = new GRA.Dotyk(wej, { pauza, sklep: otworzSklep, wyniki: (v) => { d.wyniki = tab = v; }, obserwuj: () => wej.naKlik(), trening: dalejTrening })); dot = d; } else if (!p) dot = null; wej.dot = dot; if (dot) { dot.czulosc = +U.czuloscD; dot.auto = U.auto !== 'nie'; dot.pomoc = U.przyciag !== 'nie'; dot.rozmiar(); }
  }
  // trening: pominięcie kroku samouczka albo start próby na czas
  function dalejTrening() { if (!sym || !sym.trening) return; if (sym.kurs) sym.kurs.pomin(); else sym.zacznijProbe(); D.graj('klik'); }
  addEventListener('keydown', (e) => { if (stan === 'gra' && e.code === 'KeyN' && !e.repeat && !e.ctrlKey && sym && sym.kurs) { if (sklep.otwarty) zamknijSklep(); dalejTrening(); } });
  wej.naUtrate = pauza;
  // --- sklep: kursor wraca przy otwarciu, a po zamknięciu mysz znowu steruje postacią
  function otworzSklep() { if (AUTO || !sym || !sym.mozeKupic(ja) || (ja.zywy ? sym.licznik < 2 : sym.ilePowrot(ja) < 0.4) || sklep.otwarty || wraca) return; sklep.gotow = false; sklep.otworz(); wej.pusc_mysz(); document.body.classList.add('kursor'); }
  async function zamknijSklep() { if (!sklep.otwarty || wraca) return; const g = sklep.gotow; if (sklep.kolejka.length) sklep.rozkaz(ja.rozkaz); sklep.zamknij(); sklep.gotow = g; wraca = true; const ok = await wej.zlap(); wraca = false; if (!ok && stan === 'gra') { pauza(); $('pauzaInfo').textContent = 'Kliknij „Wróć do gry”, żeby przejąć mysz.'; } }
  sklep.naZamknij = zamknijSklep;
  addEventListener('keydown', (e) => { if (stan !== 'gra' || e.ctrlKey || e.altKey || e.metaKey) return; if (sklep.otwarty) { if (e.code === 'Escape') { e.preventDefault(); pauza(); } else if (!e.repeat && sklep.klawisz(e.code)) e.preventDefault(); else if (e.code === 'Tab') e.preventDefault(); } else if (e.code === 'KeyB' && !e.repeat) otworzSklep(); });
  addEventListener('blur', () => { if (sklep.otwarty) pauza(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && sklep.otwarty) pauza(); });
  wej.naKlik = () => { if (ja && !ja.zywy) obs++; };
  addEventListener('beforeunload', (e) => { if (stan === 'gra' && !AUTO) { e.preventDefault(); e.returnValue = ''; } }); // ratunek przy przypadkowym Ctrl+W
  addEventListener('keydown', (e) => { if (e.code === 'Tab' && stan === 'gra') tab = true; }); addEventListener('keyup', (e) => { if (e.code === 'Tab') tab = false; });

  // --- rozkazy: komu (wszyscy albo jeden kolega) i odpowiedzi przez radio, każda chwilę po poprzedniej
  wej.naKogo = () => { const L = [null, ...sym.gracze.filter((w) => w.bot && w.zywy && w !== ja && w.druzyna === ja.druzyna).map((w) => w.id)]; wej.kogo = hud.kogo = L[(L.indexOf(wej.kogo) + 1) % L.length]; D.graj('klik'); };
  const MOWI = GRA.MOWI; // te same słowa są nagrane (js/okrzyki.js)
  const powie = (id, co, za) => { const L = MOWI[co]; if (L) { const nr = (Math.random() * L.length) | 0; odp.push({ t: zegar + za, id, co, nr, tekst: L[nr] }); } };
  const rola = () => { const at = ja.druzyna === sym.atak, M = sym.miejsca.map((m) => `${m.nr} (${m.nazwa})`).join(' albo '); return at ? [`Atakujesz`, sym.maBombe(ja) ? `Masz bombę. Zanieś ją na miejsce ${M} i przytrzymaj ${GRA.dotyk ? '„Podłóż”' : 'E'}` : `Idź z kolegami na miejsce ${M}. Bombę niesie ${sym.gracze[sym.bomba.kto] ? sym.gracze[sym.bomba.kto].nazwa : 'kolega'}`] : ['Bronisz', `Pilnuj miejsca ${M}. Gdy podłożą bombę, rozbrój ją ${GRA.dotyk ? 'przyciskiem „Rozbrój”' : 'klawiszem E'}`]; };

  // nowe tryby: tytuł i jedno zdanie o celu
  const OPISY = { flaga: ['Zdobądź flagę', 'Zabierz flagę Wilków i donieś ją do swojej bazy. Wygrywa drużyna, która pierwsza zbierze 3 flagi'], noze: ['Walka na noże', 'Same noże. Cios w plecy zabija od razu'], kazdy: ['Każdy na każdego', 'Wszyscy są wrogami. Wygrywa, kto pierwszy zabije 20 razy'] };
  const kolegaCzyJa = (id) => { const g = sym.gracze[id]; return !!g && g.druzyna === ja.druzyna; }, imie = (id) => hud.esc(sym.gracze[id].nazwa);

  // ---- zdarzenia symulacji -> obraz i dźwięk
  const headshot = () => { hud.headshot(); D.headshot(); };
  function zdarzenie(z) {
    const moj = z.id === ja.id;
    switch (z.typ) {
      case 'runda': obs = -1; camY = null; zgon = 0; odp = []; wej.kogo = hud.kogo = null; $('sklepCel').innerHTML = sym.trening ? (sym.kurs ? 'Kup cokolwiek. Pieniądze w samouczku są na próbę.' : 'Na strzelnicy wszystko jest za darmo. Wybierz, co chcesz wypróbować.') : sym.bomba ? `${z.zmiana ? '<b>Zamiana stron!</b> ' : ''}<b>${rola()[0]}.</b> ${rola()[1]}.` : sym.odrodzenia ? `<b>${OPISY[sym.tryb][0]}.</b> ${OPISY[sym.tryb][1]}. Kupiona broń zostaje po śmierci, kamizelka i granaty przepadają.` : 'Kup sprzęt na tę rundę. Kto przeżyje, zachowa go na następną.'; wej.yaw = ja.yaw; wej.pitch = 0; wej.pusc(); efe.czysc(); scena.userData.ruiny.odbuduj(); hud.odbuduj(); post.forEach((p) => (p.pad = 0)); popP = sym.gracze.map((g) => ({ x: g.x, y: g.y, z: g.z })); hud.bol = 0; sklep.gotow = false; if (sym.trening) break; otworzSklep(); if (z.nr > 1 && !sklep.otwarty) { const w = sym.wynik, r = sym.doWygranej; if (z.zmiana) hud.komunikat('Zamiana stron', ja.druzyna === sym.atak ? 'Teraz atakujecie' : 'Teraz bronicie', '', 2.8); else hud.komunikat(`Runda ${z.nr}`, w.A === r - 1 || w.B === r - 1 ? 'Runda meczowa!' : 'Przygotuj się', '', 2.8); } break;
      case 'kasa': if (moj) hud.wplata(z.ile, z.za); break;
      case 'zakup': case 'zwrot': case 'zakupNie': if (moj) D.graj(z.typ); break;
      case 'cios': if (moj) rece.cios(z.mocny); D.graj('cios', z, moj); break;
      case 'ciosTraf': D.graj('ciosTraf', z, moj); if (z.cel < 0 && z.n) efe.strzal({ x: z.x + z.n.x * 0.3, y: z.y + z.n.y * 0.3, z: z.z + z.n.z * 0.3 }, z, z.n, z.mat, false); else if (z.cel >= 0 && !sym.gracze[z.cel].tarcza) efe.strzal({ x: ja.x, y: z.y, z: ja.z }, z, null, null, true); break;
      case 'start': if (sym.trening) break; if (sklep.otwarty) zamknijSklep(); if (sym.bomba) hud.komunikat(...rola(), 'zadanie', 6); else if (sym.tr && (sym.odrodzenia || sym.runda === 1)) hud.komunikat(...OPISY[sym.tryb], 'zadanie', 5); else hud.komunikat('Do boju!', '', '', 1.1); D.graj('start'); break;
      case 'strzal': {
        const wid = moj && ja.zywy; let od = z.o; if (wid) { rece.strzal(z.bron); const d = GRA.kierunek(ja.yaw, ja.pitch), r = { x: Math.cos(ja.yaw), z: -Math.sin(ja.yaw) }, s = ja.celuje ? 0 : 0.14; od = { x: z.o.x + d.x * 0.8 + r.x * s, y: z.o.y + d.y * 0.8 - 0.1, z: z.o.z + d.z * 0.8 + r.z * s }; }
        else { const g = sym.gracze[z.id], d = GRA.kierunek(g.yaw, g.pitch), w = post[z.id].wylot; od = g.zywy && w ? { x: w.x, y: w.y, z: w.z } : { x: z.o.x + d.x * 0.95, y: z.o.y - 0.16 + d.y * 0.8, z: z.o.z + d.z * 0.95 }; post[z.id].kick = 1; post[z.id].glowa.strzal(); efe.cz(od.x, od.y, od.z, 0, 0, 0, 0.55, 0.3, 0.06, [1, 0.8, 0.4], 1, 0); }
        if (ciemno()) efe.swiec(od.x, od.y, od.z, 9.5, sym.mapa.pogoda === 'noc' ? 2.6 : 1.2, [1, 0.74, 0.42], 0.075); // błysk z lufy oświetla otoczenie
        if (z.srut) for (const s of z.srut) efe.strzal(od, s.k, s.n, s.mat, s.cel >= 0 && !sym.gracze[s.cel].tarcza); else efe.strzal(od, z.k, z.n, z.mat, z.cel >= 0 && !sym.gracze[z.cel].tarcza); D.graj(z.bron, z.o, moj);
        if (!moj && ja.zywy) { const e = kam.position, dx = z.k.x - z.o.x, dy = z.k.y - z.o.y, dz = z.k.z - z.o.z, L = dx * dx + dy * dy + dz * dz || 1, t = GRA.clamp(((e.x - z.o.x) * dx + (e.y - z.o.y) * dy + (e.z - z.o.z) * dz) / L, 0, 1), P = { x: z.o.x + dx * t, y: z.o.y + dy * t, z: z.o.z + dz * t }; if (sym.gracze[z.id].druzyna !== ja.druzyna && Math.hypot(P.x - e.x, P.y - e.y, P.z - e.z) < 2 && t > 0.05) D.graj('swist', P); }
        break;
      }
      case 'trafienie': post[z.id].trafiony(); if (z.kto === ja.id && !moj) { hud.trafienie(z); D.graj(z.glowa ? 'glowa' : 'trafil'); if (GRA.czyHeadshot(z, ja, sym.gracze[z.id])) headshot(); } if (moj) { hud.rana(ja, z.kto >= 0 && z.kto !== ja.id ? sym.gracze[z.kto] : null, z.ile); D.graj('bol'); wstrzas = Math.min(1, wstrzas + 0.25); } break;
      case 'smierc': {
        hud.zabojstwo(sym, z, ja.id); D.graj('padl', z); const g = sym.gracze[z.id], a = Math.atan2(-(z.odX - z.x), -(z.odZ - z.z)); post[z.id].kierPad = Math.cos(GRA.katRoznica(a, g.yaw)) > 0 ? 1 : -1;
        if (moj) { zgon = zegar; obs = -1; const k = sym.gracze[z.kto]; hud.komunikat('Poległeś', k && k !== ja ? `${k.nazwa} · ${(GRA.BRONIE[z.czym] || GRA.WYBUCHOWE[z.czym] || { nazwa: '' }).nazwa}` : z.czym === 'bomba' ? 'wybuch bomby' : 'własna nieuwaga', 'zle', 2.6); } else if (z.kto === ja.id) { D.graj('zabil'); hud.komunikat('', `Wyeliminowano: ${g.nazwa}${z.glowa ? ' — w głowę!' : ''}`, 'male', 1.8); } break;
      }
      case 'wybuch': { if (z.rodzaj === 'gasnica') { efe.kol.push(() => efe.proszek(z)); D.graj('gasnica', z); wstrzas = Math.max(wstrzas, 0.6 * (1 - Math.hypot(z.x - kam.position.x, z.z - kam.position.z) / 14)); break; } if (z.rodzaj === 'bomba') { wielki(z); break; } efe.wybuch(z); efe.kol.push(() => slad(z)); D.graj('wybuch', z); const d = Math.hypot(z.x - kam.position.x, z.z - kam.position.z); wstrzas = Math.max(wstrzas, 1.3 * (1 - d / 26)); break; }
      case 'zniszczenie': { const g = sym.mapa.grupy[z.kr]; /* obraz o klatkę później niż sam wybuch: praca się rozkłada, a błysk i tak zasłania */ efe.kol.push(() => { scena.userData.ruiny.zburz(z.kr); hud.zburz(g); for (const b of g.b) efe.zdejmij(b); }, () => efe.zburz(g, z.od)); if (!GRA.WYBUCHOWE[z.rodzaj]) D.graj(z.rodzaj === 'mur' ? 'sciana' : 'trzask', z); if (GRA.WYBUCHOWE[z.rodzaj]) break; if (z.rodzaj === 'mur') { const d = Math.hypot(z.x - kam.position.x, z.z - kam.position.z); wstrzas = Math.max(wstrzas, 0.9 * (1 - d / 20)); } break; }
      case 'pik': if (bom) bom.pik(); D.graj('pik', z); break;
      case 'robi': D.graj('robi', z, moj); break;
      case 'podlozona': D.graj('podlozona'); if (!sym.trening) hud.komunikat('Bomba podłożona!', ja.druzyna === sym.atak ? `Miejsce ${z.nr}. Pilnuj jej do wybuchu` : `Miejsce ${z.nr}. Masz ${Math.round(sym.bomba.lont)} sekund, żeby ją rozbroić`, ja.druzyna === sym.atak ? 'dobrze' : 'zle', 4); break;
      case 'rozbrojona': D.graj('rozbrojona'); break;
      case 'bombaLezy': D.graj('bombaLezy', z, moj); break;
      case 'bombaWzieta': D.graj('bombaWzieta', z, moj); if (moj) hud.komunikat('Masz bombę', 'Zanieś ją na miejsce podłożenia', 'male', 2.4); break;
      case 'rozkaz': if (moj) { D.graj('rozkaz'); z.komu.forEach((id, i) => powie(id, z.co, 0.35 + i * 0.55)); } break;
      case 'rozkazNie': if (moj) { D.graj('zakupNie'); hud.komunikat('', z.powod, 'male', 2.2); } break;
      case 'rozkazKoniec': if (sym.gracze[z.id].druzyna === ja.druzyna && !odp.some((o) => o.tekst === MOWI[z.powod])) powie(z.id, z.powod, 0.3 + odp.length * 0.4); break;
      case 'szklo': scena.userData.ruiny.stlucz(z.nr); efe.szyba(sym.mapa.szyby[z.nr], z, z.d); D.graj('szklo', z); break;
      case 'skrzynka': D.graj('skrzynka', z, moj); if (moj) hud.komunikat('', `${z.co}${z.rodzaj === 'bron' ? (ja.znal && !dot ? ' · klawisz 6' : '') : ''}`, 'male', 2.2); break;
      case 'butelka': efe.butelka(z); D.graj('butelka', z); if (!z.gasnie) D.graj('zaplon', z); break;
      case 'ogien': D.pozar(z); break;
      case 'blysk': efe.blysk(z); D.graj('blysk', z); break;
      case 'oslepiony': if (moj && z.sila > 0.12) D.graj('dzwon', z); break;
      case 'krok': if (!z.cichy || moj) D.graj('krok', z, moj); break;
      case 'skok': case 'ladowanie': case 'przeladowanie': case 'zamach': D.graj(z.typ, z, moj); break;
      case 'odbicie': D.graj('odbicie', z); break;
      case 'zmiana': case 'pusty': if (moj) D.graj(z.typ); break;
      case 'koniecRundy': { const w = z.kto === ja.druzyna; hud.komunikat(!z.kto ? 'Remis' : w ? 'Runda wygrana!' : 'Runda przegrana', `${GRA.DRUZYNY.A.nazwa} ${sym.wynik.A} : ${sym.wynik.B} ${GRA.DRUZYNY.B.nazwa}${{ czas: sym.bomba ? ' · czas minął, bomby nie podłożono' : ' · koniec czasu', wybuch: ' · bomba wybuchła', rozbrojenie: ' · bomba rozbrojona' }[z.powod] || ''}`, w ? 'dobrze' : z.kto ? 'zle' : '', 4); D.graj(w ? 'wygrana' : 'przegrana'); break; }
      case 'powrot': { const g = sym.gracze[z.id]; Object.assign(popP[z.id], { x: g.x, y: g.y, z: g.z }); if (moj) { if (sklep.otwarty) zamknijSklep(); camY = null; wej.yaw = ja.yaw; wej.pitch = 0; hud.bol = 0; $('komunikat').className = ''; D.graj('powrot'); } break; }
      case 'flagaWzieta': { const sw = kolegaCzyJa(z.id); D.graj('flagaWzieta', { nasza: sw }); if (moj) hud.komunikat('Masz flagę!', 'Zanieś ją do swojej bazy', 'dobrze', 3); else hud.komunikat('', sw ? `${imie(z.id)} niesie flagę Wilków. Osłaniaj!` : `${imie(z.id)} zabiera waszą flagę!`, 'male', 2.8); break; }
      case 'flagaLezy': D.graj('bombaLezy', z, moj); if (!moj) hud.komunikat('', z.druzyna === ja.druzyna ? 'Wasza flaga leży. Wejdź na nią, a wróci do bazy' : 'Flaga Wilków leży na ziemi. Podnieś ją!', 'male', 2.8); break;
      case 'flagaWrocila': D.graj('flagaWrocila'); hud.komunikat('', z.druzyna === ja.druzyna ? (moj ? 'Flaga wróciła do bazy dzięki tobie' : 'Wasza flaga wróciła do bazy') : 'Flaga Wilków wróciła do ich bazy', 'male', 2.4); break;
      case 'flagaPunkt': { const sw = z.druzyna === ja.druzyna; hud.komunikat(sw ? 'Flaga zdobyta!' : 'Wilki zdobyły flagę', `${moj ? 'Twoja robota' : imie(z.id)} · ${GRA.DRUZYNY.A.nazwa} ${sym.wynik.A} : ${sym.wynik.B} ${GRA.DRUZYNY.B.nazwa}`, sw ? 'dobrze' : 'zle', 3.5); D.graj('flagaPunkt', { nasza: sw }); break; }
      case 'dogrywka': hud.komunikat('Dogrywka!', 'Następna doniesiona flaga wygrywa mecz', 'zle', 4); D.graj('start'); break;
      case 'koniecMeczu': { const w = z.kto === ja.druzyna; if (sklep.otwarty) zamknijSklep(); hud.komunikat(!z.kto ? 'Remis' : w ? 'Wygrana!' : sym.tryb === 'kazdy' ? `Wygrywa ${hud.esc(sym.ranking()[0].nazwa)}` : 'Przegrana', { czas: 'koniec czasu', dogrywka: 'flaga w dogrywce', zabojstwa: sym.tryb === 'kazdy' ? 'pierwszy z 20 zabójstwami' : 'równo flag, więc liczą się zabójstwa', flagi: 'komplet 3 flag' }[z.powod] || '', w ? 'dobrze' : z.kto ? 'zle' : '', 3.4); D.graj(w ? 'wygrana' : 'przegrana'); break; }
      case 'mecz': koniec(z.kto); break;
      case 'tarcza': { const m = z.k && z.k.x !== undefined ? z.k : z, man = !!sym.gracze[z.id].tarcza.rodzaj; for (let i = 0; i < 9; i++) efe.cz(m.x, m.y, m.z, (Math.random() - 0.7) * 5, Math.random() * 3, (Math.random() - 0.5) * 5, 0.045, 0.02, 0.35, man ? [0.7, 0.66, 0.55] : [1, 0.85, 0.4], 1, 9); D.graj(man ? 'ciosTraf' : 'tarcza', Object.assign({ cel: 0 }, z), false); if (z.kto !== ja.id) break; hud.trafienie({ glowa: z.glowa, smierc: true }); if (GRA.czyHeadshot(z, ja, sym.gracze[z.id])) headshot(); if (!sym.kurs && zegar > wynikDo) hud.komunikat('', `+${z.pkt}${z.glowa ? ' w głowę!' : z.tyl ? ' w plecy!' : ''} · ${Math.max(1, Math.round(z.odl))} m`, 'male', 1.1); break; }
      case 'probaStart': wynikDo = 0; hud.komunikat('60 sekund!', 'Zbij jak najwięcej tarcz. Dalekie i ruchome są warte więcej', '', 2.2); D.graj('start'); break;
      case 'probaNie': hud.komunikat('', 'Próba przerwana', 'male', 1.6); break;
      case 'probaKoniec': { const nowy = z.pkt > (U.rekord || 0); if (nowy) { U.rekord = z.pkt; zapisz(); } wynikDo = zegar + 5; /* wynik próby ma zostać na ekranie, choć broń strzela dalej */ hud.komunikat(nowy ? 'Nowy rekord!' : 'Koniec próby', `${z.pkt} pkt · celność ${z.celnosc}% · zbite tarcze: ${z.tarcze}${nowy ? '' : ` · rekord: ${U.rekord || 0}`}`, 'dobrze', 6); D.graj(nowy ? 'wygrana' : 'flagaWrocila'); break; }
      case 'krokKursu': if (sklep.otwarty) zamknijSklep(); break;
      case 'krokZaliczony': D.graj('flagaWrocila'); break;
      case 'kursKoniec': stan = 'koniec'; U.samouczek = U.lekcja = 1; zapisz(); sklep.zamknij(); wej.pusc_mysz(); $('cwiczOpis').textContent = z.pominiete ? 'Pominięte kroki możesz zrobić później, samouczek czeka w menu.' : 'Umiesz już wszystko, czego potrzeba. Na początek najlepszy jest poziom Łatwy.'; ekran('cwicz'); D.graj('wygrana'); break;
    }
  }
  // bomba: jeden wielki wybuch i kilka mniejszych dookoła, każdy klatkę-dwie później, żeby obraz nie stanął
  function wielki(z) {
    const w = sym.swiat, d = Math.hypot(z.x - kam.position.x, z.z - kam.position.z); efe.wybuch(Object.assign({ wiel: 2.2 }, z)); D.graj('bomba', z); wstrzas = Math.max(wstrzas, 2.6 * (1 - d / 70)); hud.blask = Math.max(0, 1 - d / 45); efe.kol.push(() => slad(Object.assign({ duzy: true }, z)));
    const o = Math.random() * 6; for (let i = 0; i < 3; i++) { const a = o + i * 2.094, k = { x: Math.cos(a), y: 0.12, z: Math.sin(a) }, h = w.promien({ x: z.x, y: z.y + 0.7, z: z.z }, k, 5, 'kule'), r = (h ? h.t - 0.6 : 5); if (r < 1) continue; const p = { x: z.x + k.x * r, y: w.podloga(z.x + k.x * r, z.y + 1, z.z + k.z * r), z: z.z + k.z * r }; efe.kol.push(() => 0, () => 0, () => efe.wybuch(p)); }
  }
  // lej w podłodze pod wybuchem i wyrwa w najbliższej ścianie (jeśli jeszcze stoi)
  function slad(z) {
    const w = sym.swiat, P = { x: z.x, y: z.y + 0.2, z: z.z }, W = sym.mapa.woda, h = w.promien(P, { x: 0, y: -1, z: 0 }, 0.9, 'kule');
    if (h && !(W && P.y - h.t < W.y)) { const y = P.y - h.t; let r = 1.1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = w.promien({ x: P.x + a * 0.95, y: P.y, z: P.z + b * 0.95 }, { x: 0, y: -1, z: 0 }, 1.2, 'kule'); if (!q || Math.abs(q.t - h.t) > (W ? 0.5 : 0.08)) r = 0.5; } if (z.duzy && r > 1) r = 1.75; const blach = h.b && ['metal', 'stal', 'blacha', 'kontener', 'lakier', 'karoseria', 'rdza', 'szyba'].includes(h.b.mat); /* stal się nie wykopie: tylko osmalenie */ if (blach) efe.plama({ x: P.x, y, z: P.z }, { x: h.nx, y: h.ny, z: h.nz }, r * 4); else if (!h.b || h.b.kr === undefined) efe.lej({ x: P.x, y, z: P.z }, { x: h.nx, y: h.ny, z: h.nz }, h.b ? h.b.mat : 'trawa', r); }
    let n = null; for (let i = 0; i < 8; i++) { const a = i * 0.7854, d = { x: Math.cos(a), y: 0, z: Math.sin(a) }, q = w.promien({ x: P.x, y: P.y + 0.35, z: P.z }, d, 2.3, 'kule'); if (q && q.b && Math.abs(q.ny) < 0.1 && (!n || q.t < n.t)) { n = q; n.p = { x: P.x + d.x * q.t, y: P.y + 0.35, z: P.z + d.z * q.t }; } }
    if (n && n.t > 1.25) efe.plama(n.p, { x: n.nx, y: 0, z: n.nz }, 3.4 - n.t * 0.5); else if (n && n.b.kr === undefined && n.b.y1 - n.b.y0 > 1.2 && Math.max(n.b.x1 - n.b.x0, n.b.z1 - n.b.z0) > 1.4 && !['metal', 'stal', 'kontener', 'blacha', 'lakier', 'karoseria', 'kora'].includes(n.b.mat)) { n.p.y = GRA.clamp(n.p.y, n.b.y0 + 0.6, n.b.y1 - 0.6); efe.lej(n.p, { x: n.nx, y: 0, z: n.nz }, n.b.mat, 0.72); } else if (n) efe.plama(n.p, { x: n.nx, y: 0, z: n.nz }, 2.2);
  }
  function koniec(kto) {
    stan = 'koniec'; sklep.zamknij(); wej.pusc_mysz(); const w = kto === ja.druzyna, L = sym.ranking(), miejsce = L.indexOf(ja) + 1, W = sym.wynik, flg = sym.tryb === 'flaga'; $('koniecTytul').textContent = !kto ? 'Remis' : w ? 'Zwycięstwo!' : sym.tryb === 'kazdy' ? `${miejsce}. miejsce` : 'Porażka'; $('koniecTytul').className = w ? 'dobrze' : kto && (sym.tryb !== 'kazdy' || miejsce > 3) ? 'zle' : '';
    $('koniecOpis').textContent = sym.tryb === 'kazdy' ? (!kto ? 'Czas minął, a na czele jest remis' : `${w ? 'Wygrywasz' : `Wygrywa ${L[0].nazwa}`}. Zabójstwa: ${L[0].zabicia}, na drugim miejscu ${(w ? L[1] : L[1]).nazwa}: ${L[1].zabicia}`) : !kto ? `Mecz bez zwycięzcy, ${W.A} : ${W.B}` : `${GRA.DRUZYNY[kto].nazwa} wygrywają mecz ${flg ? 'na flagi ' : ''}${Math.max(W.A, W.B)} : ${Math.min(W.A, W.B)}${W.A === W.B ? ' dzięki większej liczbie zabójstw' : ''}`;
    const n = sym.gracze.slice().sort((a, b) => b.zabicia - a.zabicia)[0]; const nos = sym.gracze.slice().sort((a, b) => (b.flagi || 0) - (a.flagi || 0))[0]; $('mvp').textContent = sym.tryb === 'kazdy' ? `Twoje zabójstwa: ${ja.zabicia}, śmierci: ${ja.smierci}` : `Najlepszy na planszy: ${n.nazwa} (${n.zabicia} eliminacji)${flg && nos.flagi ? `. Najwięcej flag: ${nos.nazwa} (${nos.flagi})` : ''}`; $('koniecTabela').innerHTML = hud.tabela(sym, ja); ekran('koniec'); D.graj(w ? 'wygrana' : 'przegrana');
  }

  // ---- pętla
  function krokGry(dt) {
    akum += Math.min(dt, 0.1); let n = 0;
    while (akum >= KROK && n < 6) {
      akum -= KROK; n++; sym.gracze.forEach((g, i) => { popP[i].x = g.x; popP[i].y = g.y; popP[i].z = g.z; });
      if (!AUTO) { wej.rozkaz(ja.rozkaz, ja); if (dot) dot.rozkaz(ja.rozkaz, ja, sym, KROK); sklep.rozkaz(ja.rozkaz); ja.rozkaz.wSklepie = sklep.otwarty; if (sklep.otwarty && sym.faza === 'przygotowanie' && sym.licznik < 1) zamknijSklep(); } boty.krok(KROK); sym.krok(); const z = sym.zdarzenia; sym.zdarzenia = []; boty.zdarzenia(z); for (const q of z) { zdarzenie(q); if (okrz) okrz.zdarzenie(q); } if (stan !== 'gra' || !sym) return;
    }
    if (n >= 6) akum = 0;
  }
  // Łatwy poziom: gdy celownik jest tuż przy widocznym wrogu, mysz zwalnia, a celownik robi się czerwony
  function celownikNaWrogu() {
    if (!(dot ? dot.pomoc : ja.pomoc) || GRA.BRONIE[ja.bron].granat || GRA.BRONIE[ja.bron].bialy) return false; const o = sym.oczy(ja);
    return sym.gracze.some((w) => { if (!w.zywy || w.druzyna === ja.druzyna) return false; const c = { x: w.x, y: w.y + w.h * 0.6, z: w.z }, l = Math.hypot(c.x - o.x, c.z - o.z), k = GRA.katy(c.x - o.x, c.y - o.y, c.z - o.z), m = 0.012;
      return Math.abs(GRA.katRoznica(k.yaw, wej.yaw)) < Math.atan(0.45 / l) + m && Math.abs(k.pitch - wej.pitch) < Math.atan(0.9 / l) + m && sym.swiat.widac(o, c) && !sym.zaslona(o, c); });
  }
  function rysujMecz(dt) {
    const a = GRA.clamp(akum / KROK, 0, 1), poz = sym.gracze.map((g, i) => ({ x: GRA.lerp(popP[i].x, g.x, a), y: GRA.lerp(popP[i].y, g.y, a), z: GRA.lerp(popP[i].z, g.z, a) }));
    let patrzy = ja; const zywi = sym.gracze.filter((g) => g.zywy && g.druzyna === ja.druzyna && g !== ja);
    if (!ja.zywy && zegar - zgon > 1.6 && zywi.length && !sym.odrodzenia) { if (obs < 0) obs = 0; patrzy = zywi[obs % zywi.length]; }
    const B = GRA.BRONIE[ja.bron], celF = ja.zywy && ja.celuje ? (B.luneta ? 20 : ja.bron === 'karabin' || ja.bron === 'tur' ? 48 : ja.bron === 'pm' || ja.bron === 'kos' ? 54 : 58) : 75; fov += (celF - fov) * (1 - Math.exp(-dt * (B.luneta ? 20 : 14))); luneta = ja.zywy && B.luneta && ja.celuje && fov < 42; if (hud.luneta !== luneta) { hud.luneta = luneta; $('luneta').className = luneta ? 'on' : ''; } const naCelu = ja.zywy && celownikNaWrogu(); $('celownik').classList.toggle('wrog', naCelu || (!!dot && ja.zywy && dot.as.id >= 0)); wej.zoom = (fov / 75) * (naCelu ? 0.55 : 1); if (Math.abs(kam.fov - fov) > 0.02) { kam.fov = fov; kam.updateProjectionMatrix(); }
    wstrzas = Math.max(0, wstrzas - dt * 2.2); const w = wstrzas * wstrzas * 0.035, sz = () => (Math.random() - 0.5) * 2 * w;
    if (ja.zywy) {
      const p = poz[0]; camY = camY === null || Math.abs(camY - p.y) > 1 || !ja.naZiemi ? p.y : GRA.lerp(camY, p.y, 1 - Math.exp(-dt * 20)); const yaw = AUTO ? ja.yaw : wej.yaw, pit = AUTO ? ja.pitch : wej.pitch; kam.position.set(p.x, camY + ja.h - 0.16, p.z); kam.rotation.set(GRA.clamp(pit + ja.punch, -1.55, 1.55) + sz(), yaw + sz(), sz()); kyaw = yaw;
    } else {
      const i = patrzy.id, p = poz[i], yaw = patrzy === ja ? kyaw : (kyaw += GRA.katRoznica(patrzy.yaw, kyaw) * (1 - Math.exp(-dt * 6))), o = { x: p.x, y: p.y + 1.65, z: p.z }, d = GRA.kierunek(yaw + Math.PI, 0.32), h = sym.swiat.promien(o, d, 3.4, 'kule'), L = Math.max(0.3, (h ? h.t : 3.4) - 0.25); kam.position.set(o.x + d.x * L, o.y + d.y * L, o.z + d.z * L); kam.rotation.set(-0.24 + sz(), yaw + sz(), 0); camY = null;
    }
    D.uszy = { x: kam.position.x, y: kam.position.y, z: kam.position.z, yaw: kyaw };
    GRA.nowaKlatka(); sym.gracze.forEach((g, i) => { post[i].ukryty = g === ja && ja.zywy && !G.__gra.odslon; post[i].aktualizuj(g, poz[i].x, poz[i].y, poz[i].z, dt, kam, sym.swiat); });
    efe.aktualizuj(dt, sym.granaty, (ren.domElement.height * skala) / (2 * Math.tan((kam.fov * Math.PI) / 360)), sym.ognie, kam.position, kam); zap.aktualizuj(sym.skrzynki, dt); if (bom) bom.aktualizuj(post, poz, ja.zywy ? ja : null, dt); if (wt) wt.aktualizuj(post, poz, ja.zywy ? ja : null, dt); if (wtr) wtr.aktualizuj(dt, U); if (okrz && dt) okrz.krok(dt); D.ogien(sym.ognie);
    if (D.pada && --deszczLicz < 0) { deszczLicz = 6; const o = kam.position, k = GRA.podNiebem(o.x, o.y, o.z); D.podDachem = 1 - k; D.deszcz(k, k < 0.05 && o.y < 0.6); }
    const sk = ja.zywy && sym.faza !== 'przygotowanie' && !AUTO ? sym.skrzynkaObok(ja) : null, zB = ja.zywy && !AUTO && !ja.robi && sym.coZBomba ? sym.coZBomba(ja) : null; if (dot) { dot.klatka(sym, ja, dt, { bomba: zB, skrzynka: sk }); dot.luk(scena, sym, ja); } hud.podpowiedz(zB ? `${dot ? '' : '<kbd>E</kbd> '}Przytrzymaj${dot ? (zB === 'podklada' ? ' „Podłóż”' : ' „Rozbrój”') : ''}, żeby ${zB === 'podklada' ? 'podłożyć' : 'rozbroić'} bombę` : sk ? `${dot ? '' : '<kbd>E</kbd> '}${dot ? 'Skrzynka' : 'Otwórz'}: ${sk.typ === 'bron' ? 'broń — ' + GRA.BRONIE[sk.bron].nazwa : GRA.ZAPASY[sk.typ].nazwa}` : '');
    if (ciemno()) { const [la, ni] = GRA.swiatloW(kam.position.x, kam.position.y, kam.position.z), c = sym.mapa.pogoda === 'noc' ? 0.20 + 0.10 * ni + la * 0.7 : 0.28 + 0.34 * ni + la * 0.35; rece.jasno += (Math.min(1, c) - rece.jasno) * (1 - Math.exp(-dt * 6)); } else rece.jasno = 1; if (sym.mapa.pogoda === 'zlota') sloncaRece(dt); else if (rece.zl) { rece.zl = false; rece.zwykleSwiatlo(); rece.mocS = 1; } rece.prosto(TEL ? TEL.oszczedna : J() === 'niska'); rece.hemi.intensity = 0.9 * rece.jasno; rece.sl.intensity = 2.4 * rece.jasno * (rece.mocS === undefined ? 1 : rece.mocS); rece.sc.environmentIntensity = 0.85 * rece.jasno; rece.aktualizuj(ja, dt, wej.mx, wej.my, kam.aspect); wej.mx = wej.my = 0;
    let pr = 0; for (const c of sym.chmury) { const d = Math.hypot(c.x - kam.position.x, c.y - kam.position.y, c.z - kam.position.z) / c.r; if (d < 1.05) pr = Math.max(pr, 0.8 * GRA.gestosc(c) * Math.min(1, (1.05 - d) * 2.5)); } hud.proszek = pr; // głowa w chmurze proszku
    if (luneta) { const o = sym.rozrzut(ja) > 0.006; if (hud.lunN !== o) { hud.lunN = o; $('luneta').classList.toggle('drga', o); } } else hud.lunN = null; sklep.aktualizuj(sym, ja);
    while (odp.length && odp[0].t <= zegar) { const o = odp.shift(), w = sym.gracze[o.id]; if (w.zywy) { hud.radio(w.nazwa, o.tekst); if (D.gl && D.glosyWl) okrz.odpowiedz(o.id, o.co, o.nr); else { post[o.id].glowa.mow(1.1 + o.tekst.length * 0.03); D.graj('odpowiedz'); } } } if (wej.kogo !== null && !sym.gracze[wej.kogo].zywy) wej.kogo = hud.kogo = null; kam.updateMatrixWorld(); hud.znaczniki(sym, ja, kam); hud.aktualizuj(sym, ja, patrzy, dt, kyaw, sym.rozrzut(ja), kam.fov); const t = tab; $('tabela').classList.toggle('on', t); if (t) $('tabela').innerHTML = hud.tabela(sym, ja); void B;
  }
  const ciemno = () => sym.mapa.pogoda === 'noc' || sym.mapa.pogoda === 'deszcz';
  // złota godzina: broń w rękach świeci od prawdziwego słońca i gaśnie, gdy gracz wejdzie w cień ściany albo chmury
  const OKO = { x: 0, y: 0, z: 0 }, DAL = { x: 0, y: 0, z: 0 }, KQ = new THREE.Quaternion(); let nrS = 0, celS = 1, mocS = 1;
  const doSlonca = (dx, dy) => { const s = GRA.swiatloU.slK.value, p = kam.position; OKO.x = p.x; OKO.y = p.y; OKO.z = p.z; DAL.x = p.x + s.x * 110 + dx * s.z; DAL.y = p.y + s.y * 110 + dy; DAL.z = p.z + s.z * 110 - dx * s.x; return sym.swiat.widac(OKO, DAL) ? 1 : 0; };
  function sloncaRece(dt) { rece.zl = true; if (nrS++ % 5 === 0) celS = doSlonca(0, 0) * GRA.zlota.slonce(kam.position.x, kam.position.y, kam.position.z); mocS += (celS - mocS) * (1 - Math.exp(-dt * 7)); rece.sl.color.setRGB(1, 0.70, 0.40); rece.sl.position.copy(GRA.swiatloU.slK.value).applyQuaternion(KQ.copy(kam.quaternion).invert()).multiplyScalar(3); rece.mocS = 0.22 + 1.33 * mocS; }
  const widacSlonce = () => (sym && sym.swiat ? (doSlonca(0, 0) + doSlonca(1.5, 0) + doSlonca(-1.5, 0)) / 3 : 1);
  // po narysowaniu świata: złota godzina ma własne światło i odblaski, inne pory na Wysokiej dawną poświatę
  const blyski = (l) => GRA.rozblyski(ren, kam, { lekko: l, skala, flara: U.rozblyski === 'nie' ? 0 : 1, slab: luneta ? 0.35 : 1, widac: widacSlonce });
  function poSwiecie() { const zl = scena.userData.pogoda === 'zlota'; if (zl && !GRA.obraz.wl) blyski(true); else if (!zl && J() === 'wysoka') { GRA.poswiata(ren, skala); ostrosc(); } }
  // własny bufor obrazu: początek i koniec klatki (Niska i telefon rysują wprost na ekran)
  const obrazOd = () => { if (TEL) return; GRA.obraz.ustaw(J() !== 'niska', (pl.ilePr = pl.probki(U.jakosc))); ostrosc(); };
  const obrazDo = () => { if (!GRA.obraz.wl) return; const b = scena.userData.pogoda === 'zlota' ? blyski(false) : null; GRA.obraz.pokaz(skala, b); };
  const niebo = (dt) => { if (scena.userData.pogoda === 'zlota') { GRA.zlota.cien(scena); GRA.zlota.krok(ren, dt, kam); } };
  // jedna klatka świata z cieniami (używają jej też zdjęcia testowe)
  function noweCienie() { const r = scena.userData.ruiny; if (r.cienie) { r.cienie = false; r.obszar = null; wycinekCieni(scena, null); ren.shadowMap.needsUpdate = true; } else if (r.obszar && --r.zaIle <= 0) { wycinekCieni(scena, r.obszar); r.obszar = null; ren.shadowMap.needsUpdate = true; } }
  const wycinekCieni = GRA.wycinekCieni; // po zburzeniu ściany słońce wpada do środka
  // przy wczytywaniu: jedno rysowanie absolutnie wszystkiego w okienku 8x8, żeby karta miała gotowe shadery, kształty i tekstury, zanim pojawią się w walce
  function wszystkoNaKarte() {
    ren.setViewport(0, 0, 8, 8); for (const [s, k] of [[scena, kam], [rece.sc, rece.kam]]) { const b = []; s.traverse((o) => { b.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); ren.render(s, k); for (const [o, v, f] of b) { o.visible = v; o.frustumCulled = f; } } ostrosc();
  }
  function rysujKlatke(dt, reka) { obrazOd(); noweCienie(); GRA.cieniePostaci(ren, post, J(), kam); niebo(dt === undefined ? KROK : dt); ren.clear(); ren.render(scena, kam); poSwiecie(); if (reka) { ren.clearDepth(); ren.render(rece.sc, rece.kam); } obrazDo(); }
  let nieruch = 0;
  function petla(t) {
    requestAnimationFrame(petla); if (TEL && t - ost < 10.5) return; /* ekrany 120 Hz: 60 klatek wystarczy, a telefon się nie grzeje */ const dt = Math.min(0.25, (t - ost) / 1000 || 0); ost = t; if (!scena || wczytuje || czekaSc) return; if (TEL && (stan === 'menu' || (stan === 'pauza' && sym && nieruch++ > 2))) return; if (stan === 'gra') nieruch = 0; klatki++;
    if (pl) pl.start(); if (stan === 'gra' && !stoiEkran()) { zegar += dt; krokGry(dt); pilnujPlynnosci(dt); }
    if (sym && stan !== 'menu') rysujMecz(stan === 'gra' && !stoiEkran() ? dt : 0);
    else { const T = t * 0.00006, B = scena.userData.granice; kam.position.set(Math.cos(T) * B.x1 * 0.8, 19, Math.sin(T) * B.z1 * 0.95); kam.lookAt(0, scena.userData.pogoda === 'zlota' ? 12 : 0, 0); if (kam.fov !== 60) { kam.fov = 60; kam.updateProjectionMatrix(); } fov = 75; }
    GRA.czasSceny.value = t / 1000; scena.userData.niebo.position.copy(kam.position); GRA.swiatloU.czas.value = (t / 1000) % 3600;
    if (pl) pl.trawa(scena, kam); obrazOd(); noweCienie(); if (sym && stan !== 'menu') GRA.cieniePostaci(ren, post, J(), kam, pl && pl.cienZasieg); else for (const c of GRA.swiatloU.cieS.value) c.w = 0;
    niebo(stan === 'pauza' ? 0 : dt); ren.clear(); const wid = sym && stan !== 'menu' && ja.zywy && !luneta; if (wid && !TEL && J() !== 'wysoka' && GRA.zaslonRekami) GRA.zaslonRekami(ren, rece); ren.render(scena, kam); G.__gra.rysunki = ren.info.render.calls; G.__gra.trojkaty = ren.info.render.triangles; poSwiecie();
    if (wid) { ren.clearDepth(); ren.render(rece.sc, rece.kam); } obrazDo(); if (pl) pl.stop();
  }

  // ---- menu
  function menu() {
    $('mapy').innerHTML = ''; for (const m of GRA.LISTA_MAP) { const b = document.createElement('button'); b.className = 'mapa'; b.dataset.id = m.id; b.title = m.opis; b.append(m.obraz ? Object.assign(new Image(), { src: m.obraz, alt: '' }) : GRA.rysujMape(document.createElement('canvas'), GRA.MAPY[m.id](), 3)); b.insertAdjacentHTML('beforeend', `<b>${m.nazwa}</b><span>${m.opis}</span>`); b.onclick = () => { D.start(); D.graj('klik'); if (U.mapa === m.id) return; U.mapa = m.id; zapisz(); zazn(); pogody(); setTimeout(() => { if (stan === 'menu' && !sym && U.mapa === m.id) podglad(); }, 60); }; $('mapy').append(b); }
    const zazn = () => { for (const b of $('mapy').children) { b.classList.toggle('on', b.dataset.id === U.mapa); b.setAttribute('aria-pressed', b.dataset.id === U.mapa); } $('mapaOpis').textContent = (GRA.LISTA_MAP.find((m) => m.id === U.mapa) || { opis: '' }).opis; }; zazn();
    // pogoda: tylko te odmiany, które ma wybrana mapa; dzień jest zawsze pierwszy
    const pogody = () => { const L = GRA.POGODA_MAP[U.mapa] || ['zlota', 'dzien'], te = GRA.jakaPogoda(U.mapa, U.pogoda), P = $('pogoda'); P.innerHTML = ''; for (const id of ['zlota', 'dzien', 'noc', 'deszcz']) { const p = GRA.POGODY[id], b = document.createElement('button'), jest = L.includes(id); b.dataset.id = id; b.disabled = !jest; b.classList.toggle('on', id === te); b.setAttribute('aria-pressed', id === te); b.innerHTML = `<b>${p.nazwa}</b><span>${jest ? p.opis : 'nie na tej mapie'}</span>`; b.onclick = () => { D.start(); D.graj('klik'); if (U.pogoda === id) return; U.pogoda = id; zapisz(); pogody(); setTimeout(() => { if (stan === 'menu' && !sym) podglad(); }, 60); }; P.append(b); } }; pogody();
    const tryby = () => { for (const b of $('tryby').children) { b.classList.toggle('on', b.dataset.id === U.tryb); b.setAttribute('aria-pressed', b.dataset.id === U.tryb); b.title = b.lastElementChild.textContent; if (b.dataset.id === U.tryb) $('trybOpis').textContent = b.title; } const c = { flaga: '3 flag', kazdy: '20 zabójstw' }[U.tryb]; $('celMeczu').textContent = c || ''; $('celMeczu').previousElementSibling.style.display = c ? 'none' : ''; $('celMeczu').style.display = c ? 'block' : 'none'; }; for (const b of $('tryby').children) b.onclick = () => { D.start(); D.graj('klik'); U.tryb = b.dataset.id; zapisz(); tryby(); }; tryby();
    // gdy menu nie mieści się na ekranie, mały przycisk mówi, że niżej jest więcej
    { const M = $('menu'), N = $('nizej'), O = M.querySelector('section.opcje'), spr = () => { const r = O.getBoundingClientRect(), d = document.querySelector('#menu .start').getBoundingClientRect(), g = document.body.classList.contains('dotyk') ? innerHeight : Math.min(innerHeight, d.top); N.hidden = !M.classList.contains('on') || r.bottom <= g + 6 || M.scrollTop > 40 && r.top < g - 90; }; M.addEventListener('scroll', spr, { passive: true }); addEventListener('resize', spr); new ResizeObserver(spr).observe($('mapy')); new MutationObserver(spr).observe(M, { attributes: true, attributeFilter: ['class'] }); N.onclick = () => O.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(spr, 60); }
    const pole = (id, k, f) => { for (const e of document.querySelectorAll(`[data-u="${k}"]`)) { e.value = U[k]; e.addEventListener('input', () => { U[k] = e.type === 'range' ? +e.value : e.value; for (const q of document.querySelectorAll(`[data-u="${k}"]`)) if (q !== e) q.value = U[k]; zapisz(); if (f) f(); }); } };
    pole(0, 'trudnosc'); pole(0, 'rundy'); pole(0, 'imie'); pole(0, 'czulosc', () => (wej.czulosc = U.czulosc)); pole(0, 'glos', () => D.glosnosc(U.glos)); D.muzGl = U.muzyka; pole(0, 'muzyka', () => { D.glosnoscMuzyki(U.muzyka); }); const gl = () => { D.glosyWl = U.glosy !== 'nie'; if (D.glosyWl && sym) D.wczytajGlosy(); }; gl(); pole(0, 'glosy', gl); const opisJ = () => { for (const e of document.querySelectorAll('.opisJ')) e.textContent = OPISJ[U.jakosc] + (U.jakoscSama ? ' Gra wybrała ją sama po nazwie karty graficznej.' : ''); }; opisJ(); pole(0, 'jakosc', () => { U.jakoscSama = 0; zapisz(); opisJ(); nowaJakosc(); }); pole(0, 'rozblyski');
    wej.czulosc = U.czulosc; D.glosnosc(U.glos); for (const k of ['sterowanie', 'czuloscD', 'auto', 'przyciag']) pole(0, k, ustawSterowanie); pole(0, 'grafikaT', () => { U.tWolny = false; zapisz(); location.reload(); }); ustawSterowanie();
    $('btnLekcja').onclick = () => { wznow(); pokazLekcje(true); }; $('btnRozumiem').onclick = koniecLekcji; ren.domElement.addEventListener('webglcontextlost', (e) => { if (!TEL) return; e.preventDefault(); stan = 'koniec'; $('blad').innerHTML = '<p>Telefonowi zabrakło pamięci na grafikę.<br>Zamknij inne karty i wczytaj grę jeszcze raz.</p><button class="glowny" onclick="location.reload()">Wczytaj ponownie</button>'; $('blad').style.display = 'flex'; });
    $('btnGraj').onclick = () => graj(); $('btnWznow').onclick = wznow; $('btnMenu').onclick = doMenu; $('btnMenu2').onclick = doMenu; $('btnJeszcze').onclick = () => graj();
    for (const [b, c] of [['btnStrzelnica', 'strzelnica'], ['btnSamouczek', 'samouczek'], ['btnPropT', 'samouczek'], ['btnCwStrz', 'strzelnica'], ['btnCwMecz', '']]) $(b).onclick = () => graj(c); $('btnCwMenu').onclick = doMenu; $('btnPropN').onclick = () => { U.propozycja = 1; zapisz(); $('propozycja').hidden = true; D.graj('klik'); }; $('propozycja').hidden = !NOWY || !!U.propozycja; $('rok').textContent = new Date().getFullYear();
    // muzyka: przeglądarka pozwala grać dopiero po pierwszym kliknięciu; plik pobiera się chwilę po nim, więc nie opóźnia wczytania menu ani meczu
    const muz = () => { if (stan !== 'menu' || wczytuje || !(U.muzyka > 0)) return; D.start(); setTimeout(() => { if (stan === 'menu' && !wczytuje && !document.hidden) D.muzyka(true); }, 300); }; for (const n of ['click', 'touchend', 'keydown']) addEventListener(n, muz, { passive: true, capture: true }); document.addEventListener('visibilitychange', () => { if (stan === 'menu' && D.muzMa !== undefined) D.muzyka(!document.hidden && !wczytuje); });
  }
  G.__gra = { U, get stan() { return stan; }, get ja() { return ja; }, get klatki() { return klatki; }, get scena() { return scena; }, get skala() { return skala; }, pl, get post() { return post; }, get bom() { return bom; }, get wt() { return wt; }, get dot() { return dot; }, hud, rece, wej, kam, ren, sklep, rysujKlatke,
    // test: n kroków gry i jedna klatka; wid = [x,y,z,yaw,pitch,fov] albo null (z oczu gracza)
    test(n, wid) { GRA.wszyscyWidoczni = !!wid; for (let i = 0; i < n; i++) { zegar += KROK; krokGry(KROK * 1.0001); rysujMecz(KROK); GRA.swiatloU.czas.value += KROK; } if (skala !== 1) { skala = 1; ostrosc(); } if (wid) { kam.position.set(wid[0], wid[1], wid[2]); kam.rotation.set(wid[4], wid[3], 0); kam.fov = wid[5] || 68; kam.updateProjectionMatrix(); fov = kam.fov; } scena.userData.niebo.position.copy(kam.position); rysujKlatke(undefined, !wid && ja.zywy && !luneta); GRA.wszyscyWidoczni = false; return ren.domElement.toDataURL('image/jpeg', 0.92); },
    graj, wznow, doMenu };
  rozmiar(); menu(); ekran('menu'); podglad(); requestAnimationFrame(petla);
})(window);
