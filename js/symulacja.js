// SYMULACJA: zasady gry. Nie wie nic o grafice, klawiaturze ani o tym, kto steruje postacią.
// Wejście:  rozkazy graczy (Rozkaz) - od człowieka, bota, a w przyszłości z sieci.
// Wyjście:  stan graczy + lista zdarzeń (strzały, trafienia, wybuchy...), którą odczytuje grafika/dźwięk/HUD.
(function (G) {
  'use strict';
  const GRA = G.GRA, { R, H_STOI, H_KUCA } = GRA.POSTAC;

  GRA.BRONIE = {
    karabin: { id: 'karabin', nazwa: 'Karabin „Bielik”', slot: 1, magazynek: 30, zapas: 90, obrazenia: 29, glowa: 3.6, nogi: 0.75, odstep: 0.1, auto: true, przeladowanie: 2.3, rozrzut: 0.0035, ruch: 0.05, seria: 0.0045, odrzut: 0.0125, spadek: 0.0045, szybkosc: 4.9, celowanie: 0.55 },
    pistolet: { id: 'pistolet', nazwa: 'Pistolet „Wrona”', slot: 2, magazynek: 12, zapas: 60, obrazenia: 27, glowa: 3.4, nogi: 0.75, odstep: 0.16, auto: false, przeladowanie: 1.6, rozrzut: 0.005, ruch: 0.025, seria: 0.011, odrzut: 0.018, spadek: 0.011, szybkosc: 5.4, celowanie: 0.6 },
    odlamkowy: { id: 'odlamkowy', nazwa: 'Granat odłamkowy', slot: 3, granat: true, ile: 1, zapalnik: 1.9, szybkosc: 5.3 },
    blysk: { id: 'blysk', nazwa: 'Granat oślepiający', slot: 4, granat: true, ile: 2, zapalnik: 1.6, szybkosc: 5.3 },
  };
  GRA.KOLEJNOSC = ['karabin', 'pistolet', 'odlamkowy', 'blysk'];
  GRA.DRUZYNY = { A: { nazwa: 'Sokoły', kolor: '#5aa9ff' }, B: { nazwa: 'Wilki', kolor: '#ff8a4a' } };
  // Rozkaz: jedyny sposób sterowania postacią. Mały i prosty = łatwy do wysłania przez sieć.
  GRA.pustyRozkaz = () => ({ przod: 0, bok: 0, yaw: 0, pitch: 0, skok: false, kuc: false, cicho: false, strzal: false, celuj: false, przeladuj: false, bron: null });

  const RZUT = 15.5, RZUT_LEKKI = 8;
  GRA.predkoscRzutu = (g, lekki) => {
    const d = GRA.kierunek(g.yaw, Math.min(1.45, g.pitch + 0.12)), v = lekki ? RZUT_LEKKI : RZUT;
    return { vx: d.x * v + g.vx * 0.5, vy: d.y * v + Math.max(0, g.vy) * 0.3, vz: d.z * v + g.vz * 0.5 };
  };
  GRA.CZAS = { przygotowanie: 3, runda: 120, koniec: 4.5 };

  class Symulacja {
    // opcje: {mapa, gracze:[{nazwa, druzyna, bot}], doWygranej, ziarno}
    constructor(o) {
      this.mapa = GRA.MAPY[o.mapa]();
      this.swiat = new GRA.Swiat(this.mapa);
      this.los = GRA.losowy(o.ziarno || (Date.now() & 0xffffff));
      this.doWygranej = o.doWygranej || 5;
      this.wynik = { A: 0, B: 0 };
      this.runda = 0; this.czas = 0; this.zdarzenia = []; this.granaty = []; this.nrG = 0;
      this.gracze = o.gracze.map((g, i) => ({
        id: i, nazwa: g.nazwa, druzyna: g.druzyna, bot: !!g.bot, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: H_STOI, yaw: 0, pitch: 0, naZiemi: true,
        zywy: true, hp: 100, bron: 'karabin', ammo: {}, zabicia: 0, smierci: 0, asysty: 0, rozkaz: GRA.pustyRozkaz(),
      }));
      this.nowaRunda();
    }
    zd(typ, d) { this.zdarzenia.push(Object.assign({ typ, czas: this.czas }, d)); }
    nowaRunda() {
      this.runda++; this.faza = 'przygotowanie'; this.licznik = GRA.CZAS.przygotowanie; this.granaty.length = 0;
      const nr = { A: 0, B: 0 };
      for (const g of this.gracze) {
        const lista = this.mapa.starty[g.druzyna], s = lista[(nr[g.druzyna]++ + this.runda) % lista.length];
        Object.assign(g, { x: s[0], z: s[1], y: this.swiat.podloga(s[0], 3, s[1]), vx: 0, vy: 0, vz: 0, h: H_STOI, naZiemi: true, yaw: g.druzyna === 'A' ? -Math.PI / 2 : Math.PI / 2, pitch: 0, zywy: true, hp: 100, bron: 'karabin', nast: 0, przel: 0, zmiana: 0, seria: 0, punch: 0, oslep: 0, oslepMax: 0, spustPop: false, skokPop: false, rzut: null, krok: 0, zranili: {}, widziany: -99 });
        g.ammo = {};
        for (const k in GRA.BRONIE) { const b = GRA.BRONIE[k]; g.ammo[k] = b.granat ? { mag: b.ile, zapas: 0 } : { mag: b.magazynek, zapas: b.zapas }; }
      }
      this.zd('runda', { nr: this.runda });
    }
    zywi(d) { return this.gracze.filter((g) => g.zywy && g.druzyna === d); }
    oczy(g) { return { x: g.x, y: g.y + g.h - 0.16, z: g.z }; }

    // Jeden krok czasu (GRA.KROK). Rozkazy leżą w gracz.rozkaz.
    krok() {
      const dt = GRA.KROK;
      this.czas += dt; this.licznik -= dt;
      if (this.faza === 'mecz') return;
      for (const g of this.gracze) if (g.zywy) this._gracz(g, dt);
      this._rozsun(dt);
      this._granaty(dt);
      if (this.faza === 'przygotowanie' && this.licznik <= 0) { this.faza = 'walka'; this.licznik = this.mapa.czasRundy || GRA.CZAS.runda; this.zd('start', {}); }
      else if (this.faza === 'walka') {
        const a = this.zywi('A').length, b = this.zywi('B').length;
        if (!a || !b) this._koniecRundy(a ? 'A' : b ? 'B' : null, a || b ? 'eliminacja' : 'remis');
        else if (this.licznik <= 0) this._koniecRundy(a > b ? 'A' : b > a ? 'B' : null, 'czas');
      } else if (this.faza === 'koniec' && this.licznik <= 0) {
        if (this.wynik.A >= this.doWygranej || this.wynik.B >= this.doWygranej) { this.faza = 'mecz'; this.zd('mecz', { kto: this.wynik.A > this.wynik.B ? 'A' : 'B' }); }
        else this.nowaRunda();
      }
    }
    _koniecRundy(kto, powod) { if (kto) this.wynik[kto]++; this.faza = 'koniec'; this.licznik = GRA.CZAS.koniec; this.zd('koniecRundy', { kto, powod }); }

    _gracz(g, dt) {
      const r = g.rozkaz, stoi = this.faza === 'przygotowanie', B = GRA.BRONIE[g.bron];
      g.yaw = r.yaw; g.pitch = GRA.clamp(r.pitch, -1.5, 1.5);
      g.oslep = Math.max(0, g.oslep - dt); g.nast -= dt; g.zmiana = Math.max(0, g.zmiana - dt);
      g.seria = Math.max(0, g.seria - dt * (g.nast > 0 ? 0 : 9)); g.punch *= Math.exp(-dt * (g.nast > 0 ? 3 : 9));
      // kucanie
      const cel = r.kuc ? H_KUCA : H_STOI;
      if (cel < g.h) g.h = Math.max(cel, g.h - dt * 5);
      else if (cel > g.h) { const n = Math.min(cel, g.h + dt * 5); if (this.swiat.wolne(g.x, g.y, g.z, n)) g.h = n; }
      g.celuje = !!r.celuj && !B.granat && g.przel <= 0;
      let v = B.szybkosc; if (g.h < 1.6) v *= 0.45; else if (r.cicho) v *= 0.5; if (g.celuje) v *= 0.6; g.wWodzie = !!this.mapa.woda && g.y < this.mapa.woda.y - 0.45; if (g.wWodzie) v *= 0.45;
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
      if (g.zywy) this._bron(g, r, dt, stoi);
    }
    rozrzut(g) {
      const B = GRA.BRONIE[g.bron]; if (B.granat) return 0.01;
      let s = B.rozrzut + B.ruch * GRA.clamp((g.vh - 1.2) / 4, 0, 1) + B.seria * Math.min(g.seria, 7);
      if (!g.naZiemi) s += 0.09; if (g.h < 1.6) s *= 0.65; if (g.celuje) s *= B.celowanie;
      return s;
    }
    _bron(g, r, dt, stoi) {
      if (r.bron && r.bron !== g.bron && GRA.BRONIE[r.bron] && !g.rzut) {
        const n = GRA.BRONIE[r.bron];
        if (!n.granat || g.ammo[r.bron].mag > 0) { g.poprz = g.bron; g.bron = r.bron; g.zmiana = 0.45; g.przel = 0; g.seria = 0; this.zd('zmiana', { id: g.id }); }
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
      if (g.przel > 0) {
        g.przel -= dt;
        if (g.przel <= 0) { g.przel = 0; const n = Math.min(B.magazynek - A.mag, A.zapas); A.mag += n; A.zapas -= n; }
      } else if (((r.przeladuj && A.mag < B.magazynek) || (r.strzal && A.mag === 0 && !g.spustPop)) && A.zapas > 0 && g.zmiana <= 0) {
        g.przel = B.przeladowanie; this.zd('przeladowanie', { id: g.id, x: g.x, y: g.y, z: g.z, bron: g.bron });
      } else if (r.strzal && (B.auto || !g.spustPop) && g.nast <= 0 && g.zmiana <= 0 && !stoi) {
        if (A.mag > 0) this._strzel(g, B, A); else if (!g.spustPop) { this.zd('pusty', { id: g.id }); }
      }
      g.spustPop = r.strzal;
    }
    _strzel(g, B, A) {
      A.mag--; g.nast = B.odstep;
      const o = this.oczy(g), roz = (this.rozrzut(g) + (g.rozrzutPlus || 0)) * Math.sqrt(this.los()), kat = this.los() * Math.PI * 2;
      // odrzut unosi strzały w serii (gracz widzi to jako ruch kamery)
      const d = GRA.kierunek(g.yaw + Math.cos(kat) * roz, g.pitch + g.punch + Math.sin(kat) * roz);
      g.seria++; g.punch = Math.min(0.085, g.punch + B.odrzut);
      const sc = this.swiat.promien(o, d, 120, 'kule'); let t = sc ? sc.t : 120, cel = null, strefa = '';
      for (const w of this.gracze) {
        if (!w.zywy || w === g || w.druzyna === g.druzyna) continue; // brak ognia bratobójczego
        const h = this._trafPostac(o, d, w, t, g.pomoc || 0); if (h) { t = h.t; cel = w; strefa = h.strefa; }
      }
      const k = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t };
      this.zd('strzal', { id: g.id, bron: g.bron, o, k, mat: !cel && sc && sc.b ? sc.b.mat : null, n: !cel && sc ? { x: sc.nx, y: sc.ny, z: sc.nz } : null, cel: cel ? cel.id : -1 });
      if (cel) {
        const ob = B.obrazenia * (strefa === 'glowa' ? B.glowa : strefa === 'nogi' ? B.nogi : 1) * Math.max(0.5, 1 - B.spadek * Math.max(0, t - 8));
        this.rana(cel, ob, g, g.bron, strefa === 'glowa', k);
      }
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
    rana(w, ile, kto, czym, glowa, k) {
      if (!w.zywy || this.faza === 'mecz' || (this.faza === 'przygotowanie')) return;
      ile = Math.max(1, Math.round(ile * (w.odpornosc || 1))); w.hp -= ile;
      if (kto && kto !== w) w.zranili[kto.id] = (w.zranili[kto.id] || 0) + ile;
      this.zd('trafienie', { id: w.id, kto: kto ? kto.id : -1, ile, glowa: !!glowa, k: k || { x: w.x, y: w.y + 1, z: w.z }, smierc: w.hp <= 0 });
      if (w.hp > 0) return;
      w.hp = 0; w.zywy = false; w.smierci++; w.smiercCzas = this.czas;
      if (kto && kto !== w && kto.druzyna !== w.druzyna) kto.zabicia++;
      for (const i in w.zranili) if ((!kto || +i !== kto.id) && w.zranili[i] >= 40) this.gracze[i].asysty++;
      this.zd('smierc', { id: w.id, kto: kto ? kto.id : -1, czym, glowa: !!glowa, x: w.x, y: w.y, z: w.z, odX: kto ? kto.x : w.x, odZ: kto ? kto.z : w.z });
    }
    _rzuc(g, lekki) {
      const o = this.oczy(g), v = GRA.predkoscRzutu(g, lekki), B = GRA.BRONIE[g.bron];
      g.ammo[g.bron].mag--;
      this.granaty.push(Object.assign({ id: ++this.nrG, rodzaj: g.bron, kto: g.id, x: o.x, y: o.y, z: o.z, t: B.zapalnik }, v));
      this.zd('rzut', { id: g.id, rodzaj: g.bron, x: g.x, y: g.y, z: g.z });
      const ma = g.ammo[g.bron].mag > 0;
      if (!ma) { g.bron = g.ammo.karabin.mag + g.ammo.karabin.zapas > 0 ? 'karabin' : 'pistolet'; }
      g.zmiana = 0.5; g.spustPop = true;
    }
    _granaty(dt) {
      for (let i = this.granaty.length - 1; i >= 0; i--) {
        const n = this.granaty[i]; n.t -= dt;
        if (GRA.krokGranatu(this.swiat, n, dt)) this.zd('odbicie', { x: n.x, y: n.y, z: n.z });
        if (n.t <= 0) { this.granaty.splice(i, 1); if (n.rodzaj === 'blysk') this._blysk(n); else this._wybuch(n); }
      }
    }
    _wybuch(n) {
      const kto = this.gracze[n.kto], P = { x: n.x, y: n.y + 0.15, z: n.z };
      this.zd('wybuch', { x: n.x, y: n.y, z: n.z });
      for (const w of this.gracze) {
        if (!w.zywy || (w !== kto && w.druzyna === kto.druzyna)) continue;
        const sr = { x: w.x, y: w.y + w.h * 0.55, z: w.z }, d = Math.hypot(sr.x - P.x, sr.y - P.y, sr.z - P.z); if (d > 8.5) continue;
        const wid = this.swiat.widac(P, sr, 'kule') || this.swiat.widac(P, this.oczy(w), 'kule'); if (!wid) continue;
        this.rana(w, 125 * Math.pow(1 - d / 8.5, 1.25), kto, 'odlamkowy');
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
        if (this.swiat.wolne(a.x - dx, a.y, a.z - dz, a.h) && this.swiat.grunt(a.x - dx, a.z - dz) <= a.y + 0.02) { a.x -= dx; a.z -= dz; }
        if (this.swiat.wolne(b.x + dx, b.y, b.z + dz, b.h) && this.swiat.grunt(b.x + dx, b.z + dz) <= b.y + 0.02) { b.x += dx; b.z += dz; }
      }
    }
    // Zrzut stanu do wysłania przez sieć (przyszły multiplayer: serwer -> klienci)
    migawka() {
      return { czas: this.czas, faza: this.faza, licznik: this.licznik, runda: this.runda, wynik: Object.assign({}, this.wynik),
        gracze: this.gracze.map((g) => ({ id: g.id, x: g.x, y: g.y, z: g.z, vx: g.vx, vy: g.vy, vz: g.vz, h: g.h, yaw: g.yaw, pitch: g.pitch, hp: g.hp, zywy: g.zywy, bron: g.bron, ammo: g.ammo, przel: g.przel, oslep: g.oslep, zabicia: g.zabicia, smierci: g.smierci })),
        granaty: this.granaty.map((n) => Object.assign({}, n)) };
    }
  }
  GRA.Symulacja = Symulacja;
})(typeof window !== 'undefined' ? window : globalThis);
