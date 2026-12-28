// BOTY: każdy bot tylko wypełnia "rozkaz" (jak człowiek klawiaturą) - nie oszukuje, nie widzi przez ściany.
(function (G) {
  'use strict';
  const GRA = G.GRA, { katRoznica, clamp } = GRA;
  GRA.TRUDNOSC = {
    // Łatwy: boty później zauważają, bliżej widzą, mocno rozrzucają strzały; człowiek jest wytrzymalszy, ma pomoc w celowaniu i o jedną czwartą wyższą wypłatę za rundę
    latwy: { nazwa: 'Łatwy', flagaLuz: true, reakcja: [0.75, 1.3], blad: 0.09, skup: 1, minBlad: 0.024, obrot: 4, glowa: 0.03, granaty: 0.2, molotow: 0.25, skrzynki: 0.55, butle: 0.06, kamizelka: 0.3, noz: 0, nozTyl: false, zakupy: { bron: { karabin: 6, pm: 3, strzelba: 1, tur: 0.2 }, oszczedza: 0.4, kamizelka: 0.1, granaty: 0.25 }, przerwa: [0.5, 1], wzrok: 45, rozrzut: 0.028, bomba: { lont: 60, runda: 140 }, zBomba: { reakcja: 1.3, blad: 1.25, obrazenia: 0.8 }, czlowiek: { obrazenia: 0.55, pomoc: 0.1, wyplata: 1.25, wprawa: 1.4 } },
    normalny: { nazwa: 'Normalny', reakcja: [0.38, 0.7], blad: 0.058, skup: 1.6, minBlad: 0.016, obrot: 6.5, glowa: 0.2, granaty: 0.7, molotow: 0.7, skrzynki: 0.75, butle: 0.35, noz: 0.2, zakupy: { bron: { karabin: 6, pm: 2, strzelba: 1.5, tur: 0.6, snajperka: 0.8 }, kamizelka: 0.6, granaty: 0.6 }, przerwa: [0.25, 0.55] },
    trudny: { nazwa: 'Trudny', reakcja: [0.17, 0.34], blad: 0.036, skup: 3, minBlad: 0.009, obrot: 10, glowa: 0.4, granaty: 1, molotow: 1, skrzynki: 0.9, butle: 0.6, noz: 0.4, zakupy: { bron: { karabin: 7, pm: 1.5, strzelba: 1.5, tur: 1, snajperka: 1.6 }, kamizelka: 0.9, granaty: 0.9 }, przerwa: [0.14, 0.35] },
  };
  const ZAKUPY = { bron: { karabin: 6, pm: 2, strzelba: 1 }, kamizelka: 0.5, granaty: 0.3 };
  const nadal = (b) => b.s.licznik > (b.s.dlRundy || GRA.CZAS.runda) - 75; // po ponad minucie boty przyspieszają
  const POLE = Math.cos((62 * Math.PI) / 180);

  // Wspólna wiedza drużyny (radio): gdzie ostatnio widziano wroga
  class Druzyna {
    constructor() { this.meldunki = new Map(); this.rez = new Map(); this.byl = {}; this.kto = new Map(); this.slady = new Map(); }
    // kto: id -> bot; miejsce: gdzie dziś podkładają; slady: którędy szedł człowiek (dla „za mną”)
    nowaRunda() { this.meldunki.clear(); this.rez.clear(); this.kol = 0; this.kto.clear(); this.slady.clear(); this.miejsce = this.wybrany = null; this.obr = undefined; }
    slad(w) { let S = this.slady.get(w.id); if (!S) this.slady.set(w.id, (S = { p: [{ x: w.x, y: w.y, z: w.z }], ruch: -9, nr: 1, n: 0, kto: w })); return S; }
    notuj(c) { for (const S of this.slady.values()) { const w = S.kto, o = S.p[S.p.length - 1]; if (w.zywy && w.naZiemi && Math.hypot(w.x - o.x, w.y - o.y, w.z - o.z) > 0.7) { S.p.push({ x: w.x, y: w.y, z: w.z }); S.n++; if (S.p.length > 30) S.p.shift(); } if (w.vh > 0.8) { if (c - S.ruch > 0.9) S.nr++; S.ruch = c; } } }
    // rez: skrzynka -> bot, który po nią idzie
  }

  class Bot {
    constructor(sym, gracz, naw, poziom, druz) {
      this.s = sym; this.g = gracz; this.n = naw; this.p = poziom; this.d = druz.rez ? druz : Object.assign(new Druzyna(), druz); this.los = GRA.losowy(sym.los() * 1e9);
      this.reset();
    }
    reset() { if (this.licze) this.licze = this.n.toku = null;
      const g = this.g;
      this.cel = null; this.naButle = null; this.butT = 0; this.widzi = new Map(); this.droga = null; this.iDr = 0; this.docel = null; this.podejrzany = null;
      this.mysl = this.los() * 0.1; this.yaw = g.yaw; this.pitch = 0; this.seria = 0; this.przerwa = 0; this.strafe = 0; this.strafeT = 0;
      this.utk = 0; this.utkX = g.x; this.utkZ = g.z; this.utkT = 0; this.czekaj = 0; this.rozgl = 0; this.rzutPlan = this.szuk = null; this.rzutPo = 1.5 + this.los() * 4; this.kuc = 0; this.ucieczka = 0; this.bladX = 0; this.bladY = 0; this.blad = this.p.blad; this.hpPop = 100;
      // losowe upodobanie tras: każda runda wygląda inaczej
      this.pasmo = this.los.zakres(-1, 1); this.ostrozny = this.los.zakres(0.45, 0.85); this.czekaj = this.los.zakres(0, 1.6); this.rozgl = g.yaw;
      // plan na rundę: część botów zaczyna od piętra, dachu albo podziemi; każdy ma też swoją ochotę na skrzynki i znalezioną broń
      this.koszyk = null; this.zNozem = null; this.idePo = null; this.skrT = this.los.zakres(1, 5); this.gora = 0; this.woli = this.los() < 0.6; this.sprO = 0; this.celO = null; this.dluzej = false;
      if (this.d) { if (this.d.runda !== this.s.runda) { this.d.runda = this.s.runda; this.d.nowaRunda(); } this.gora = this.d.kol++ === this.s.runda % 3 || this.los() < 0.45 ? 1 : 0; this.d.kto.set(g.id, this); } this.zad = null; this.zadT = this.los() * 0.2; this.miejsceO = undefined; this.krazy = false; this.zmianaO = 0; this.nieDojde = 0; this.scisle = 0; if (this.p.zwykly) this.gora = 0;
      if (!this.osobne) { this.osobne = {}; const S = this.s.mapa.strefa; if (S) for (const q of this.s.mapa.punkty) { const k = S(q[0], q[1], q[2]); if (k) (this.osobne[k] = this.osobne[k] || []).push(q); } } // piętra, dachy, mury, lochy, ładownia
    }
    // Zdarzenia ze świata: słuch i trafienia
    slysz(z) {
      const g = this.g; if (!g.zywy) return;
      if (z.typ === 'trafienie' && z.id === g.id && z.kto >= 0) { this.ranny = this.s.czas;
        const w = this.s.gracze[z.kto]; if (w.druzyna !== g.druzyna && !this.cel) { this.podejrz(w.x + this.los.zakres(-2, 2), w.y, w.z + this.los.zakres(-2, 2), true); this.droga = null; }
        return;
      }
      let zas = 0, id = z.id, p = z; // ciosu nożem i cichych kroków tu nie ma: bot ich nie słyszy
      if (z.typ === 'strzal') { zas = 48; p = z.o; } else if (z.typ === 'krok' && !z.cichy) zas = 13 * ((this.s.mapa.warunki && this.s.mapa.warunki.kroki) || 1); else if (z.typ === 'ladowanie') zas = 13 * ((this.s.mapa.warunki && this.s.mapa.warunki.kroki) || 1); else if (z.typ === 'przeladowanie') zas = 9;
      if (!zas || id === undefined) return;
      const w = this.s.gracze[id]; if (!w || w.druzyna === g.druzyna) return;
      const d = Math.hypot(p.x - g.x, p.z - g.z); if (d > zas) return;
      const e = d * 0.1; this.podejrz(p.x + this.los.zakres(-e, e), w.y, p.z + this.los.zakres(-e, e), d < 14);
    }
    podejrz(x, y, z, wazne) { const c = this.s.czas; if (!this.podejrzany || wazne || c - this.podejrzany.czas > 2.5) this.podejrzany = { x, y, z, czas: c, wazne }; }

    _wzrok(dt) {
      const g = this.g, s = this.s, o = s.oczy(g), k = GRA.kierunek(g.yaw, 0), c = s.czas;
      let naj = null, bd = 1e9;
      for (const w of s.gracze) {
        if (w.druzyna === g.druzyna) continue;
        const v = this.widzi.get(w.id);
        if (!w.zywy) { this.widzi.delete(w.id); continue; }
        const dx = w.x - g.x, dz = w.z - g.z, d = Math.hypot(dx, dz), wPolu = (d < 1.5 && (w.vh >= 3.2 || this.cel === w)) || (dx * k.x + dz * k.z) / d > POLE;
        let co = null;
        if (g.oslep < 0.7 && wPolu && d < GRA.zasiegWzroku(s, w, this.p.wzrok || 80, o)) {
          if (s.swiat.widac(o, { x: w.x, y: w.y + w.h * 0.62, z: w.z })) co = 'tulow'; else if (s.swiat.widac(o, { x: w.x, y: w.y + w.h - 0.17, z: w.z })) co = 'glowa';
          if (co && s.chmury && s.chmury.length && s.zaslona(o, { x: w.x, y: w.y + w.h * 0.62, z: w.z })) co = null; // nie widzi przez proszek z gaśnicy
        }
        if (co) {
          if (!v || c - v.ost > 1.2) { this.widzi.set(w.id, { od: c, ost: c, co, reak: this.los.zakres(this.p.reakcja[0], this.p.reakcja[1]) * (1 + d / 90) * ((s.mapa.warunki && s.mapa.warunki.refleks) || 1) }); }
          else { v.ost = c; v.co = co; }
          if (d < bd - (this.cel === w ? 4 : 0)) { bd = d - (this.cel === w ? 4 : 0); naj = w; }
          if (c - (v ? v.od : c) > 0.5) { this.d.meldunki.set(w.id, { x: w.x, y: w.y, z: w.z, czas: c }); w.widziany = c; }
        }
      }
      if (naj !== this.cel) {
        if (this.cel && !naj) this.podejrzany = { x: this.cel.x, y: this.cel.y, z: this.cel.z, czas: c, wazne: true };
        this.cel = naj; this.blad = this.p.blad; this.seria = 0; this.wGlowe = this.los() < this.p.glowa;
        if (naj) { this.szuk = null; if (!(this.zad && this.zad.prze)) this.droga = null; this.przerwa = 0; }
      }
      for (const [i, q] of this.d.meldunki) if (c - q.czas > 7 || !s.gracze[i].zywy) this.d.meldunki.delete(i);
    }
    _idz(cel) {
      const pas = this.pasmo, g = this.g, F = this.s.ognie, S = this.s, bu = S.mapa.wybuchowe && S.mapa.wybuchowe.length; // tuż przy butlach z gazem idzie się trochę niechętnie
      if (this.n.toku && this.n.toku !== this) this.n.toku._licz(1e9); this.n.toku = this; this.docel = cel;
      this.licze = this.n.szukaj(g, cel, (m) => (Math.sin(m.x * 0.13 + pas * 9) * Math.cos(m.z * 0.17 + pas * 5) + 1) * 0.8 + (F.length && this.s.wOgniu(m.x, m.y, m.z, 0.7) ? 60 : 0) + (bu ? (m.bu === undefined ? (m.bu = S.wybuchowePrzy(m.x, m.y, m.z, 1.8, 'butla') ? 1 : 0) : m.bu) : 0), F, 1200);
      return this._licz(1);
    }
    // długa trasa liczy się przez kilka kroków (do 0,1 s); bot idzie w tym czasie po staremu
    _licz(k) {
      while (k-- > 0) { const r = this.licze.next(); if (r.done) { this.licze = this.n.toku = null; this.droga = r.value; this.iDr = this.scisle > this.s.czas || (r.value && r.value[1] && this.s.mapa.luzDrog && !this.n.prosto(this.g, r.value[1])) ? 0 : 1; return !!r.value; } }
      return true;
    }
    // trasa do zadania; kilka nieudanych prób z rzędu = rozkazu nie da się wykonać, a zwykłe zadanie zastępuje patrol
    _idzZad(z) {
      if (this._idz(z)) { this.nieDojde = 0; return; } if (++this.nieDojde < 4) return; this.nieDojde = 0; if (this.g.polec) this.s._rozkazPrzepada(this.g, 'droga'); this.zad = null; this.zadT = 3; this._nowyCel();
    }
    _nowyCel() {
      const g = this.g, P = this.s.mapa.punkty, c = this.s.czas, tr = this.s.tr;
      if (this.celO && this.celO.n > 0 && this.los() < 0.65) { this.celO.n--; if (this._idz(this.celO)) { this.dluzej = true; return; } } // przerwana droga na dach czy do ładowni: dokończ
      if (this.podejrzany && c - this.podejrzany.czas < 9) { const q = this.podejrzany; this.podejrzany = null; if (this._idz(q)) return; }
      if (tr && tr.poluje && this._poluj()) return;
      let m = null, bd = 1e9; for (const q of this.d.meldunki.values()) { const d = Math.hypot(q.x - g.x, q.z - g.z); if (d < bd) { bd = d; m = q; } }
      if (m && this.los() < 0.7 && this._idz(m)) return;
      // patrol: chętniej punkty dalsze od własnego startu; im dłużej trwa runda, tym agresywniej
      const zn = this.s.strona[g.druzyna] === 'A' ? 1 : -1, nap = clamp(((this.s.dlRundy || GRA.CZAS.runda) - this.s.licznik) / 70, 0, 1);
      if (this._poSkrzynke(26, this.p.skrzynki)) return;
      this.celO = null;
      // piętra, dachy i podziemia: drużyna pamięta, gdzie dawno nie była, więc zagląda wszędzie
      if (this.gora > 0 || (!this.p.zwykly && this.los() < 0.5)) {
        this.gora = 0; let q0 = null, b0 = -1e9, st = null, bs = -1e9; const B = this.d.byl;
        for (const k in this.osobne) { const w = Math.min(90, c - (B[k] === undefined ? -45 : B[k])) + this.los() * 55 - Math.min(...this.osobne[k].map((q) => Math.hypot(q[0] - g.x, q[2] - g.z))) * 0.35; if (w > bs) { bs = w; st = k; } }
        for (const q of this.osobne[st] || []) { const d = Math.hypot(q[0] - g.x, q[2] - g.z); if (d < 5 || d > 48) continue; const w = this.los() * 26 + Math.min(26, (c - (B[q] === undefined ? -40 : B[q])) * 0.3) + zn * q[0] * (nap * 0.6 - 0.3) - Math.abs(d - 18) * 0.55; if (w > b0) { b0 = w; q0 = q; } }
        if (q0) { B[q0] = B[st] = c; if (this._idz((this.celO = { x: q0[0], y: q0[1], z: q0[2], n: 3 }))) { this.dluzej = true; return; } }
      }
      let naj = null, nw = -1e9;
      for (const q of P) { const d = Math.hypot(q[0] - g.x, q[2] - g.z); if (d < 5) continue; const w = this.los() * 34 + (Math.abs(q[1]) > 1.5 ? 7 : 0) + zn * q[0] * (nap * 0.85 - 0.32) - Math.abs(d - 23) * 0.5; if (w > nw) { nw = w; naj = q; } }
      if (naj) this._idz({ x: naj[0], y: naj[1], z: naj[2] });
    }
    // czego bot potrzebuje z zamkniętych skrzynek w pobliżu; idzie po nią najwyżej jeden z drużyny
    _poSkrzynke(zasieg, szansa) {
      const g = this.g, A = g.ammo; if (this.los() > (szansa || 0)) return false; let naj = null, bw = 0;
      for (const k of this.s.skrzynki) {
        if (k.otwarta) continue; const r = this.d.rez.get(k.id); if (r && r !== this && r.g.zywy) continue; const d = Math.hypot(k.x - g.x, k.z - g.z) + Math.abs(k.y - g.y) * 1.5; if (d > zasieg) continue;
        const po = k.typ === 'kamizelka' ? 1 - g.pancerz / 60 : k.typ === 'bron' ? (g.znal && A[g.znal].mag + A[g.znal].zapas > 10 ? 0 : 0.8) : k.typ === 'amunicja' ? 1.2 * (1 - A[g.glowna].zapas / GRA.BRONIE[g.glowna].zapas) : 0.75 - A.odlamkowy.mag * 0.5 - A.molotow.mag * 0.25, w = po * (1.3 - d / zasieg);
        if (w > bw) { bw = w; naj = k; }
      }
      if (!naj || bw < 0.12 || !this._idz({ x: naj.x, y: naj.y, z: naj.z })) return false;
      this.d.rez.set(naj.id, this); this.idePo = naj; return true;
    }
    // wróg stoi przy butli z gazem, a bot daleko: czasem strzela w butlę zamiast we wroga
    _namierzButle(w, o, dt, gotowy) {
      const s = this.s, g = this.g, B = this.naButle; if (!s.mapa.wybuchowe || !s.mapa.wybuchowe.length) return;
      if (B) { B.t -= dt; if (B.t <= 0 || !s.calaButla(B.w) || Math.hypot(B.w.x - w.x, B.w.z - w.z) > 5) this.naButle = null; return; }
      this.butT -= dt; if (!gotowy || this.butT > 0) return; this.butT = 1.4; if (this.los() > (this.p.butle || 0)) return;
      const q = s.wybuchowePrzy(w.x, w.y, w.z, 3.4, 'butla'); if (!q || Math.hypot(q.x - g.x, q.z - g.z) < 9) return;
      const d = { x: q.x - o.x, y: q.y + 0.75 - o.y, z: q.z - o.z }, l = Math.hypot(d.x, d.y, d.z), h = s.swiat.promien(o, { x: d.x / l, y: d.y / l, z: d.z / l }, l, 'kule'); if (h && h.b && h.b.kr === q.kr) this.naButle = { w: q, t: 1.6 };
    }
    // Szuka kąta rzutu, symulując lot granatu - jedna próba na krok, żeby nie przycinać obrazu
    _szukajRzutu() {
      const q0 = this.szuk, g = this.g, rodzaj = q0.rodzaj, cel = q0.cel, o = this.s.oczy(g), yaw = Math.atan2(-(cel.x - o.x), -(cel.z - o.z));
      const lekki = q0.i >= 5, pitch = [-0.05, 0.15, 0.35, 0.6, 0.9][q0.i % 5], q = Object.assign({ x: o.x, y: o.y, z: o.z }, GRA.predkoscRzutu({ yaw, pitch, vx: 0, vy: 0, vz: 0 }, lekki));
      for (let t = 0; t < GRA.BRONIE[rodzaj].zapalnik; t += 1 / 30) { GRA.krokGranatu(this.s.swiat, q, 1 / 30); if (rodzaj === 'molotow' && q.dotyk) { const h = this.s.swiat.promien(q, { x: 0, y: -1, z: 0 }, 12, 'kule'); if (h) q.y -= h.t; break; } }
      const d = Math.hypot(q.x - cel.x, (q.y - cel.y) * 0.7, q.z - cel.z), odeMnie = Math.hypot(q.x - g.x, q.z - g.z);
      if (d < q0.bd && odeMnie > (rodzaj === 'blysk' ? 5 : rodzaj === 'molotow' ? 6 : 8.5)) { q0.bd = d; q0.naj = { pitch, lekki }; }
      if (++q0.i < 10) return;
      this.szuk = null; if (q0.naj) { this.rzutPlan = { yaw, pitch: q0.naj.pitch, lekki: q0.naj.lekki, rodzaj, t: 0 }; this.rzutPo = this.los.zakres(4, 9); }
    }

    // zakupy: co kupić, bot ustala raz na rundę; potem kupuje po jednej rzeczy, jak człowiek
    _plan() {
      const g = this.g, Z = this.p.zakupy || ZAKUPY, los = this.los, C = (n) => GRA.TOWAR[n].cena, L = []; let k = g.kasa;
      if (g.glowna === 'kos') { // najwyżej jedna snajperka na drużynę
        const w = []; let s = 0; for (const n in Z.bron) if (C(n) <= k && n !== g.znal && !(n === 'snajperka' && this.s.gracze.some((q) => q !== g && q.druzyna === g.druzyna && (q.glowna === n || q.planuje === n)))) w.push([n, (s += Z.bron[n])]);
        const zbiera = k < C('karabin') && k + 1000 >= C('karabin') && los() < 0.35, x = los() * s, q = w.find((o) => x < o[1]); g.planuje = q && !zbiera && !(los() < (Z.oszczedza || 0)) ? q[0] : ''; if (g.planuje) { L.push(g.planuje); k -= C(g.planuje); }
      }
      if (g.pancerz < 40 && k >= C('kamizelka') && los() < Z.kamizelka) { L.push('kamizelka'); k -= C('kamizelka'); }
      for (const n of ['odlamkowy', 'molotow', 'blysk']) if (!g.ammo[n].mag && k >= C(n) && los() < Z.granaty) { L.push(n); k -= C(n); }
      return L;
    }

    krok(dt) {
      const g = this.g, s = this.s, r = g.rozkaz, los = this.los, c = s.czas;
      if (!g.zywy) { if (s.odrodzenia && s.faza === 'walka') this._zakupyPoSmierci(); return; }
      r.przod = r.bok = 0; r.skok = r.kuc = r.cicho = r.strzal = r.celuj = r.przeladuj = r.uzyj = false; r.bron = null;
      if (s.faza === 'przygotowanie') { r.yaw = this.yaw; r.pitch = 0; if (!this.koszyk) this.koszyk = this._plan(); r.zakup = this.koszyk.shift() || null; r.gotow = !r.zakup; return; }
      r.gotow = false;
      this.mysl -= dt; if (this.mysl <= 0) { this.mysl = 0.08; this._wzrok(0.08); }
      if (this._zadanie) { this.zadT -= dt; if (this.zadT <= 0) { this.zadT = 0.2; this.zad = this._zadanie(); this._uparcie(this.zad); } } const zad = this.zad; let ustep = null; g.dogania = !!zad && zad.za !== undefined && !this.cel && Math.hypot(s.gracze[zad.za].x - g.x, s.gracze[zad.za].z - g.z) > 5.5;
      const A = g.ammo, bron = GRA.BRONIE[g.bron];
      let chceYaw = this.yaw, chcePitch = 0, szyb = this.p.obrot, idzX = 0, idzZ = 0;

      // --- broń: główna, a gdy pusta - pistolet, na końcu nóż
      const G1 = g.glowna; let lepsza = A[G1].mag + A[G1].zapas > 0 ? G1 : 'pistolet';
      if (g.znal && A[g.znal].mag + A[g.znal].zapas > 0) { // znaleziona broń: strzelba z bliska, pm chętnie do średniego dystansu
        const d = this.cel ? Math.hypot(this.cel.x - g.x, this.cel.z - g.z) : 99, zn = g.bron === g.znal; if (lepsza === 'pistolet' || (g.znal === 'pm' ? this.woli && (!this.cel || d < (zn ? 30 : 16)) : this.cel ? d < (zn ? 14 : 8) && A.strzelba.mag > 0 : this.woli && Math.abs(g.y) > 2.2)) lepsza = g.znal;
        if (this.cel && zn && lepsza !== g.znal && A[g.znal].mag > 0 && d < 20 && this.p.granaty < 0.5) lepsza = g.znal; // na Łatwym bot nie żongluje bronią
      }
      if (this.cel && G1 === 'snajperka' && lepsza === G1 && A.pistolet.mag > 0 && Math.hypot(this.cel.x - g.x, this.cel.z - g.z) < (g.bron === G1 ? 8 : 13)) lepsza = 'pistolet'; // luneta z bliska przeszkadza
      if (lepsza === 'pistolet' && A.pistolet.mag + A.pistolet.zapas <= 0) lepsza = 'noz';
      // wróg tuż przed botem odwrócony plecami: na wyższych poziomach czasem nóż
      if (this.cel && this.p.noz) { const w = this.cel; if (this.zNozem !== w) { if (Math.hypot(w.x - g.x, w.z - g.z) < 4.5 && s.zaPlecami(g, w)) { this.zNozem = w; this.nozem = los() < this.p.noz; } } else if (this.nozem) { if (Math.hypot(w.x - g.x, w.z - g.z) < 5 && s.zaPlecami(g, w)) lepsza = 'noz'; else this.nozem = false; } }
      if (!this.rzutPlan && !g.rzut && g.bron !== lepsza) r.bron = lepsza;
      // przy wrogu blisko i pustym karabinie: szybka zmiana na pistolet
      if (lepsza !== 'noz' && this.cel && g.bron === G1 && !bron.srut && A[G1].mag === 0 && A.pistolet.mag > 0) r.bron = 'pistolet';
      else if (lepsza !== 'noz' && this.cel && g.bron === 'pistolet' && A[G1].mag === 0 && A.pistolet.mag > 0) r.bron = null;

      const oslepiony = g.oslep > 0.7, plonie = s.ognie.length ? s.wOgniu(g.x, g.y, g.z, 0.35) : null;
      // skrzynka pod ręką: spojrzenie i otwarcie
      const kS = this.idePo; if (kS && (kS.otwarta || this.cel)) { this.idePo = null; if (this.d.rez.get(kS.id) === this) this.d.rez.delete(kS.id); }
      if (oslepiony) { // oślepiony: cofa się na boki i czasem strzela na oślep
        this.cel = null; this.widzi.clear(); this.rzutPlan = null;
        idzX = Math.sin(g.yaw) * 0.7 + Math.cos(g.yaw) * (this.pasmo > 0 ? 1 : -1); idzZ = Math.cos(g.yaw) * 0.7 - Math.sin(g.yaw) * (this.pasmo > 0 ? 1 : -1);
        chceYaw = this.yaw + Math.sin(c * 3 + g.id) * 0.02; r.strzal = this.podejrzany && Math.sin(c * 7 + g.id * 2) > 0.75 && !bron.granat && !bron.bialy;
      } else if (this.rzutPlan) { // rzut granatem
        const q = this.rzutPlan; q.t += dt; chceYaw = q.yaw; chcePitch = q.pitch; szyb = 12;
        if (g.bron !== q.rodzaj && !q.rzucil) r.bron = q.rodzaj;
        else if (g.zmiana <= 0 && Math.abs(katRoznica(g.yaw, q.yaw)) < 0.04 && Math.abs(g.pitch - q.pitch) < 0.04 && !q.rzucil) { if (q.lekki) r.celuj = true; else r.strzal = true; q.rzucil = q.t; }
        if ((q.rzucil && q.t - q.rzucil > 0.4) || q.t > 2 || (this.cel && !g.rzut && !q.rzucil)) { this.rzutPlan = null; this.droga = null; }
      } else if (this.cel && !(zad && (zad.uparty || (g.robi && g.robi.co === 'rozbraja' && g.robi.ile - g.robi.t < 1.6)))) { // walka
        const w = this.cel, v = this.widzi.get(w.id), o = s.oczy(g), d = Math.hypot(w.x - g.x, w.z - g.z);
        const wys = !v || v.co === 'glowa' || this.wGlowe ? w.y + w.h - 0.18 : w.y + w.h * 0.54, k = GRA.katy(w.x + w.vx * 0.04 - o.x, wys - o.y, w.z + w.vz * 0.04 - o.z);
        const gotowy = v && c - v.od > v.reak && !(w.ochrona > c), noze = s.tryb === 'noze'; this._namierzButle(w, o, dt, gotowy); const nb = this.naButle; if (nb) Object.assign(k, GRA.katy(nb.w.x - o.x, nb.w.y + 0.75 - o.y, nb.w.z - o.z));
        this.blad = Math.max(this.p.minBlad + (Math.hypot(w.vx, w.vz) > 3 ? 0.01 : 0) + (v && v.co === 'glowa' ? 0.012 : 0), this.blad * Math.exp(-dt * this.p.skup * (gotowy ? 1 : 0.3)));
        this.bladX += (los.zakres(-1, 1) * 2.2 - this.bladX) * dt * 5; this.bladY += (los.zakres(-1, 1) * 2.2 - this.bladY) * dt * 5;
        chceYaw = k.yaw + this.bladX * this.blad; chcePitch = k.pitch + this.bladY * this.blad * 0.6 - g.punch * 0.95; szyb *= 1.5;
        const celnie = Math.abs(katRoznica(g.yaw, k.yaw)) < Math.max(0.035, 0.5 / Math.max(d, 1)) && Math.abs(g.pitch + g.punch - k.pitch) < Math.max(0.05, 0.7 / Math.max(d, 1));
        this.przerwa -= dt; const lun = !!bron.luneta; if (lun) r.celuj = g.przel <= 0;
        if (bron.bialy) { if (gotowy && d < 1.55 && g.nast <= 0 && !(noze && this.przerwa > 0) && Math.abs(katRoznica(g.yaw, k.yaw)) < 0.5) { if (s.zaPlecami(g, w) || los() < 0.3) r.celuj = true; else r.strzal = true; if (noze) this.przerwa = GRA.NOZ[r.strzal ? 'szybki' : 'mocny'].odstep + los.zakres(...this.p.przerwa); } }
        else if (lun && !(g.celuje && g.celT > this.p.reakcja[1] + 0.35)) { /* najpierw spokojnie przez lunetę */ }
        else if (gotowy && celnie && this.przerwa <= 0 && g.przel <= 0) {
          if (bron.auto) { r.strzal = true; this.seria += dt; if (this.seria > (d < 10 ? 1 : d < 25 ? 0.45 : 0.24)) { this.seria = 0; this.przerwa = los.zakres(this.p.przerwa[0], this.p.przerwa[1]) * (d < 10 ? 0.5 : 1); } }
          else { r.strzal = !g.spustPop; if (r.strzal) this.przerwa = bron.srut ? 0.1 + this.p.przerwa[0] * 0.7 : g.bron === 'kos' ? 0.14 + (0.3 + los()) * this.p.przerwa[0] * 0.8 : 0.12 + los() * 0.2; }
        }
        if (A[g.bron].mag === 0 && !bron.bialy) r.przeladuj = true;
        // ruch w walce: krótkie kroki w bok, na dużym dystansie przystaje
        this.strafeT -= dt;
        if (this.strafeT <= 0) { this.strafeT = los.zakres(0.35, 1); const q = los(); this.strafe = d > 22 ? (q < 0.65 ? 0 : q < 0.82 ? 1 : -1) : q < 0.25 ? 0 : q < 0.62 ? 1 : -1; this.kuc = los() < (d > 14 ? 0.3 : 0.12) ? 1 : 0; }
        const bx = Math.cos(k.yaw), bz = -Math.sin(k.yaw), fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), ciag = bron.bialy ? 1 : g.przel > 0 ? -0.8 : lun ? 0 : bron.srut && d > 13 ? 0.7 : d > 30 ? 0.35 : d < 5 ? -0.5 : 0;
        const st = bron.bialy || (lun && g.przel <= 0) ? 0 : g.przel > 0 && !this.strafe ? (this.pasmo > 0 ? 1 : -1) : this.strafe;
        idzX = bx * st + fx * ciag; idzZ = bz * st + fz * ciag; r.kuc = !!this.kuc && g.przel <= 0;
        if (noze) { r.kuc = false; const q = this._dojdz(w, d); if (q) { idzX = q[0]; idzZ = q[1]; } else if (d < 3.2) { const cof = this.przerwa > 0.25 && d < 1.9 ? -0.7 : d > 1.2 ? 1 : 0.2; idzX = bx * this.strafe * 0.8 + fx * cof; idzZ = bz * this.strafe * 0.8 + fz * cof; } } // po ciosie odskakuje i krąży, zamiast stać w miejscu
        if (zad && zad.prze && this.droga && this.iDr < this.droga.length && d > 7) { const w1 = this.droga[this.iDr], l = Math.hypot(w1.x - g.x, w1.z - g.z); if (l < 0.5) this.iDr++; else { idzX = (w1.x - g.x) / l; idzZ = (w1.z - g.z) / l; r.kuc = false; } } // niosący bombę i saper strzelają w biegu
        if (zad && zad.nr && !plonie && Math.hypot(zad.x - g.x, zad.z - g.z) > 2) { const l = Math.hypot(zad.x - g.x, zad.z - g.z); idzX = (zad.x - g.x) / l; idzZ = (zad.z - g.z) / l; } // „pilnuj tu”: w walce nie oddala się od swojego miejsca
        // nie spadaj z murów podczas uników
        const pr = s.swiat.podloga(g.x + idzX * 0.6, g.y + 0.4, g.z + idzZ * 0.6); if (g.y - pr > 1) { idzX = idzZ = 0; this.strafe *= -1; }
        if (!this.strafe && s.mapa.wybuchowe && s.wybuchowePrzy(g.x, g.y, g.z, 3.2, 'butla')) { this.strafe = los() < 0.5 ? 1 : -1; this.kuc = 0; } // nie stoi przy butli podczas strzelaniny
      } else { // brak wroga na oku: marsz i szukanie
        const maloAmmo = A[g.bron].mag < bron.magazynek * 0.45; if (maloAmmo && !bron.granat && !bron.bialy && A[g.bron].zapas > 0) r.przeladuj = true;
        const pod = this.podejrzany && c - this.podejrzany.czas < 6 ? this.podejrzany : null;
        // granat na podejrzane miejsce
        this.rzutPo -= dt;
        if (this.rzutPo <= 0 && s.faza === 'walka') {
          this.rzutPo = 0.9; let q = pod; if (!q) for (const m of this.d.meldunki.values()) if (c - m.czas < 4) q = m;
          // czasem rzut "na wyczucie" w miejsce, gdzie wróg może się czaić
          if (!q && los() < 0.3 * this.p.granaty) { const zn = s.strona[g.druzyna] === 'A' ? 1 : -1, L = s.mapa.punkty.filter((m) => { const d = Math.hypot(m[0] - g.x, m[2] - g.z); return d > 11 && d < 26 && (m[0] - g.x) * zn > 4; }); if (L.length) { const m = los.z(L); q = { x: m[0], y: m[1], z: m[2] }; } }
          if (q && g.naZiemi) {
            const d = Math.hypot(q.x - g.x, q.z - g.z), wOg = s.gracze.some((w) => w.zywy && w.druzyna === g.druzyna && Math.hypot(w.x - q.x, w.z - q.z) < 4.5), rodz = A.molotow.mag > 0 && !wOg && los() < (this.p.molotow || 0) ? 'molotow' : A.odlamkowy.mag > 0 && (los() < 0.6 || !A.blysk.mag) ? 'odlamkowy' : A.blysk.mag > 0 ? 'blysk' : null;
            if (rodz && d > 8.5 && d < 30 && los() < this.p.granaty) this.szuk = { cel: { x: q.x, y: q.y, z: q.z }, rodzaj: rodz, i: 0, naj: null, bd: rodz === 'blysk' ? 6 : rodz === 'molotow' ? 3 : 3.8 };
          }
        }
        if (this.szuk) this._szukajRzutu();
        if (!zad && this.podejrzany && this.podejrzany.wazne && !this.podejrzany.uz && c - this.podejrzany.czas < 1) { this.podejrzany.uz = true; if (this.droga && los() < (this.dluzej ? 0.2 : 0.75)) { this._idz(this.podejrzany); this.dluzej = false; } }
        this.skrT -= dt; if (this.skrT <= 0) { this.skrT = los.zakres(2.5, 5); if (!this.idePo && !pod && s.skrzynki.length && (!zad || zad.luz)) this._poSkrzynke(11, this.p.skrzynki); }
        if (zad && !zad.luz) this.idePo = null; const wC = zad && !this.idePo ? this._uCelu(zad, r, dt) : null; if (!wC && zad && !this.idePo && this.droga && this.docel !== zad && !this.licze && !this.n.licz) this._idzZad(zad); // nowe zadanie: nowa trasa
        const przyS = this.idePo && Math.hypot(this.idePo.x - g.x, this.idePo.z - g.z) < 1.75 && Math.abs(this.idePo.y - g.y) < 1.1 ? this.idePo : null;
        if (przyS) { chceYaw = Math.atan2(-(przyS.x - g.x), -(przyS.z - g.z)); chcePitch = -0.5; szyb = 7; this.czasS = (this.czasS || 0) + dt; if (this.czasS > 0.45 && Math.abs(katRoznica(chceYaw, g.yaw)) < 0.5) { r.uzyj = !g.uzyjPop; this.droga = null; } if (this.czasS > 2.5) { this.idePo = null; this.czasS = 0; } }
        else if (wC) { this.czekaj = 0; this.utkT = 0; chceYaw = wC.yaw; chcePitch = wC.pitch; szyb = 4; if (wC.x !== undefined) { idzX = wC.x; idzZ = wC.z; } else if (!g.robi && !r.uzyj) { if (pod) chceYaw = Math.atan2(-(pod.x - g.x), -(pod.z - g.z)); ustep = this._ustap(); if (ustep) { idzX = ustep[0]; idzZ = ustep[1]; } } }
        else if (this.czekaj > 0 && !(zad && zad.pilnie)) { this.czasS = 0; this.czekaj -= dt; chceYaw = this.rozgl + Math.sin(c * 1.7 + g.id) * 0.7; if (pod) chceYaw = Math.atan2(-(pod.x - g.x), -(pod.z - g.z)); szyb = 3.5; }
        else if (!this.droga || this.iDr >= this.droga.length || (s.tryb === 'noze' && c > (this.polT || 0) && s.dlRundy - s.licznik > 10 && !this.licze && !this.n.licz && (this.droga = null) === null)) {
          if (this.droga && !zad && (this.dluzej || los() < 0.75) && !pod) { this.czekaj = this.dluzej ? los.zakres(2.5, 7) : los.zakres(1.2, 4.5); this.rozgl = this.yaw; if (s.mapa.wybuchowe && s.wybuchowePrzy(g.x, g.y, g.z, 4.5, 'butla')) this.czekaj = 0.05; if (s.tr && s.tr.poluje) this.czekaj *= s.tryb === 'noze' ? 0.12 : 0.4; }
          if (this.n.licz || this.licze) { /* inny bot właśnie liczył trasę: ten poczeka jeden krok (1/60 s) */ } else {
          if (this.droga && this.dluzej) this.celO = null; this.droga = null; this.dluzej = false; this.idePo = null; if (zad) this._idzZad(zad); else this._nowyCel(); if (!this.droga && !this.licze) this.czekaj = 0.4; }
        } else {
          const w = this.droga[this.iDr], dx = w.x - g.x, dz = w.z - g.z, d = Math.hypot(dx, dz);
          if (d < (this.scisle > c ? 0.17 : s.mapa.luzDrog ? 0.28 : 0.45) && Math.abs(w.y - g.y) < 1.2) this.iDr++;
          else {
            idzX = dx / d; idzZ = dz / d;
            // patrzy przed siebie, a przy podejrzeniu - w stronę hałasu
            const dal = this.droga[Math.min(this.iDr + (d < 2 ? 1 : 0), this.droga.length - 1)];
            chceYaw = Math.hypot(dal.x - g.x, dal.z - g.z) > 0.3 ? Math.atan2(-(dal.x - g.x), -(dal.z - g.z)) + Math.sin(c * 0.9 + g.id * 2) * 0.35 : this.yaw;
            chcePitch = clamp((dal.y - g.y) / Math.max(4, d) * 0.6, -0.4, 0.4);
            if (pod) { const k = GRA.katy(pod.x - g.x, pod.y - g.y, pod.z - g.z); if (Math.hypot(pod.x - g.x, pod.z - g.z) > 2) { chceYaw = k.yaw; chcePitch = clamp(k.pitch, -0.5, 0.5); } }
          }
          // utknięcie
          this.utkT += dt;
          if (this.utkT > 0.8) {
            if (Math.hypot(g.x - this.utkX, g.z - this.utkZ) < 0.35) { this.utk++; r.skok = true; if (this.utk > 1) { this.scisle = c + 4; /* zahaczył o róg: następne kroki dokładnie środkiem przejścia */ this.droga = null; this.podejrzany = null; if (this.utk > 2) { this.ucieczka = 0.5; this.uKat = los() * 6.28; this.utk = 0; } } } else this.utk = 0;
            this.utkT = 0; this.utkX = g.x; this.utkZ = g.z;
          }
        }
        // ogień na drodze: nowa trasa dookoła, a gdy jej nie ma, bot czeka, aż zgaśnie
        if (s.ognie.length && this.droga && !plonie) {
          this.sprO -= dt; const w = this.droga[this.iDr];
          if (w && this.sprO <= 0 && !this.n.licz) { this.sprO = 0.35; let zla = GRA.przezOgien(g, w, s.ognie, 0.35); for (let i = this.iDr; i < this.droga.length - 1 && !zla; i++) zla = GRA.przezOgien(this.droga[i], this.droga[i + 1], s.ognie, 0.2); if (zla) { this.sprO = 0.8; if (!this._idz(this.docel)) this.droga = null; } }
          if (s.wOgniu(g.x + idzX * 0.9, g.y, g.z + idzZ * 0.9, 0.3)) { idzX = idzZ = 0; this.utkT = 0; }
        }
        if (!wC && zad && !zad.uparty) { ustep = this._ustap(); if (ustep) { idzX = ustep[0]; idzZ = ustep[1]; this.utkT = 0; } } if (zad && zad.za !== undefined && !wC) { const w = s.gracze[zad.za]; r.cicho = w.vh > 0.5 && w.vh < 3 && Math.hypot(w.x - g.x, w.z - g.z) < 6; }
        if (this.ucieczka > 0) { this.ucieczka -= dt; idzX = Math.cos(this.uKat); idzZ = Math.sin(this.uKat); }
      }
      if (plonie) { // stoi w ogniu: najkrótszą wolną drogą na zewnątrz, cokolwiek robił
        let bk = 0, bn = 1e9; const a0 = Math.atan2(g.z - plonie.z, g.x - plonie.x); for (let i = 0; i < 8; i++) { const a = a0 + (i % 2 ? 1 : -1) * ((i + 1) >> 1) * 0.785; let d = 0; for (; d < 5 && s.wOgniu(g.x + Math.cos(a) * d, g.y, g.z + Math.sin(a) * d, 0.3); d += 0.5); const h = s.swiat.promien({ x: g.x, y: g.y + 0.9, z: g.z }, { x: Math.cos(a), y: 0, z: Math.sin(a) }, d + 0.5, 'ruch') || (s.mapa.luzDrog && !this.n.prosto(g, { x: g.x + Math.cos(a) * (d + 0.3), y: g.y, z: g.z + Math.sin(a) * (d + 0.3) })), k = d + (h ? 20 : 0) + i * 0.15; if (k < bn) { bn = k; bk = a; } }
        idzX = Math.cos(bk); idzZ = Math.sin(bk); r.kuc = false; this.utkT = 0; this.czekaj = 0; if (this.rzutPlan && !this.rzutPlan.rzucil) this.rzutPlan = null;
      } else if (this.cel && s.ognie.length && s.wOgniu(g.x + idzX * 0.8, g.y, g.z + idzZ * 0.8, 0.25)) { idzX = -idzX * 0.5; idzZ = -idzZ * 0.5; this.strafe *= -1; }
      // płynny obrót głowy (ograniczona prędkość jak u człowieka)
      const dy = katRoznica(chceYaw, this.yaw), dp = chcePitch - this.pitch, mx = szyb * dt, gl = 1 - Math.exp(-dt * szyb * 1.6);
      this.yaw += clamp(dy * gl, -mx, mx); this.pitch += clamp(dp * gl, -mx, mx);
      r.yaw = this.yaw; r.pitch = this.pitch;
      if (r.uzyj && zad && zad.robi && !this.idePo) { idzX = idzZ = 0; r.strzal = r.skok = r.celuj = r.przeladuj = false; r.bron = null; }
      const l = Math.hypot(idzX, idzZ) / (!this.cel && !(zad && zad.pilnie) && !oslepiony && !this.podejrzany && nadal(this) ? (this.dluzej ? Math.max(0.85, this.ostrozny) : this.ostrozny) : 1);
      if (l > 0.05) { const x = idzX / Math.max(1, l), z = idzZ / Math.max(1, l), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); r.przod = -sn * x - cs * z; r.bok = cs * x - sn * z; }
    }
  }
  GRA.Bot = Bot;

  // Zarządza wszystkimi botami meczu
  GRA.Boty = class {
    constructor(sym, trudnosc, nawigacja) {
      this.s = sym; this.naw = nawigacja || new GRA.Nawigacja(sym.swiat, sym.mapa.granice);
      const d = {}, p = GRA.TRUDNOSC[trudnosc] || GRA.TRUDNOSC.normalny; for (const g of sym.gracze) if (!d[g.druzyna]) d[g.druzyna] = new Druzyna();
      for (const g of sym.gracze) { const c = (!g.bot && p.czlowiek) || {}; g.odpornosc = (c.obrazenia || 1) * (!g.bot && sym.bomba && p.zBomba ? p.zBomba.obrazenia : 1); g.kamizelka = g.bot && p.kamizelka ? p.kamizelka : 0.5; g.nozTyl = g.bot ? p.nozTyl !== false : true; g.pomoc = c.pomoc || 0; g.wprawa = c.wprawa || 1; g.wyplata = c.wyplata || 1; g.rozrzutPlus = g.bot ? p.rozrzut || 0 : 0; }
      if (sym.BO) { Object.assign(sym.BO, p.bomba); if (sym.dlRundy && sym.faza === 'walka') sym.dlRundy = sym.BO.runda; }
      // Łatwy z bombą: przeciwnicy człowieka reagują jeszcze wolniej, bo gracz ma na głowie także zadanie
      const q = p.zBomba, lzej = q && Object.assign({}, p, { reakcja: p.reakcja.map((v) => v * q.reakcja), blad: p.blad * q.blad, minBlad: p.minBlad * q.blad });
      this.d = d; this.lista = sym.gracze.filter((g) => g.bot && !g.tarcza).map((g) => new Bot(sym, g, this.naw, sym.bomba && p.zBomba && sym.gracze.some((w) => !w.bot && w.druzyna !== g.druzyna) ? lzej : p, d[g.druzyna]));
    }
    krok(dt) { this.naw.licz = 0; if (this.odswiezDrogi) this.odswiezDrogi(); const t = this.naw.toku; if (t) { if (!t.g.zywy || !(this.lista.includes(t) || (this.s.bomba && t.s === this.s))) t.licze = this.naw.toku = null; else { this.naw.licz = 1; if (!t._licz(1)) t.czekaj = 0.4; } } for (const k in this.d) this.d[k].notuj(this.s.czas); for (const b of this.s.poKolei(this.lista)) b.krok(dt); }
    zdarzenia(lista) {
      for (const z of lista) { if (z.typ === 'runda') for (const b of this.lista) b.reset(); else if (z.typ === 'powrot') { for (const b of this.lista) if (b.g.id === z.id) b._powrot(); } else if (z.typ === 'smierc' && this.s.odrodzenia) { for (const b of this.lista) if (b.g.id === z.id) b.koszyk = null; } else for (const b of this.lista) b.slysz(z); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
