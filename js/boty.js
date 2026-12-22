// BOTY: każdy bot tylko wypełnia "rozkaz" (jak człowiek klawiaturą) - nie oszukuje, nie widzi przez ściany.
(function (G) {
  'use strict';
  const GRA = G.GRA, { katRoznica, clamp } = GRA;
  GRA.TRUDNOSC = {
    // Łatwy: boty później zauważają, bliżej widzą, mocno rozrzucają strzały; człowiek jest wytrzymalszy i ma pomoc w celowaniu
    latwy: { nazwa: 'Łatwy', reakcja: [0.75, 1.3], blad: 0.09, skup: 1, minBlad: 0.024, obrot: 4, glowa: 0.03, granaty: 0.2, przerwa: [0.5, 1], wzrok: 45, rozrzut: 0.028, czlowiek: { obrazenia: 0.6, pomoc: 0.1 } },
    normalny: { nazwa: 'Normalny', reakcja: [0.38, 0.7], blad: 0.058, skup: 1.6, minBlad: 0.016, obrot: 6.5, glowa: 0.2, granaty: 0.7, przerwa: [0.25, 0.55] },
    trudny: { nazwa: 'Trudny', reakcja: [0.17, 0.34], blad: 0.036, skup: 3, minBlad: 0.009, obrot: 10, glowa: 0.4, granaty: 1, przerwa: [0.14, 0.35] },
  };
  const nadal = (b) => b.s.licznik > (b.s.mapa.czasRundy || GRA.CZAS.runda) - 75; // po ponad minucie boty przyspieszają
  const POLE = Math.cos((62 * Math.PI) / 180);

  // Wspólna wiedza drużyny (radio): gdzie ostatnio widziano wroga
  class Druzyna { constructor() { this.meldunki = new Map(); } }

  class Bot {
    constructor(sym, gracz, naw, poziom, druz) {
      this.s = sym; this.g = gracz; this.n = naw; this.p = poziom; this.d = druz; this.los = GRA.losowy(sym.los() * 1e9);
      this.reset();
    }
    reset() {
      const g = this.g;
      this.cel = null; this.widzi = new Map(); this.droga = null; this.iDr = 0; this.docel = null; this.podejrzany = null;
      this.mysl = this.los() * 0.1; this.yaw = g.yaw; this.pitch = 0; this.seria = 0; this.przerwa = 0; this.strafe = 0; this.strafeT = 0;
      this.utk = 0; this.utkX = g.x; this.utkZ = g.z; this.utkT = 0; this.czekaj = 0; this.rozgl = 0; this.rzutPlan = this.szuk = null; this.rzutPo = 1.5 + this.los() * 4; this.kuc = 0; this.ucieczka = 0; this.bladX = 0; this.bladY = 0; this.blad = this.p.blad; this.hpPop = 100;
      // losowe upodobanie tras: każda runda wygląda inaczej
      this.pasmo = this.los.zakres(-1, 1); this.ostrozny = this.los.zakres(0.45, 0.85); this.czekaj = this.los.zakres(0, 1.6); this.rozgl = g.yaw;
      if (this.d) this.d.meldunki.clear();
    }
    // Zdarzenia ze świata: słuch i trafienia
    slysz(z) {
      const g = this.g; if (!g.zywy) return;
      if (z.typ === 'trafienie' && z.id === g.id && z.kto >= 0) {
        const w = this.s.gracze[z.kto]; if (w.druzyna !== g.druzyna && !this.cel) { this.podejrz(w.x + this.los.zakres(-2, 2), w.y, w.z + this.los.zakres(-2, 2), true); this.droga = null; }
        return;
      }
      let zas = 0, id = z.id, p = z;
      if (z.typ === 'strzal') { zas = 48; p = z.o; } else if (z.typ === 'krok' && !z.cichy) zas = 13; else if (z.typ === 'ladowanie') zas = 13; else if (z.typ === 'przeladowanie') zas = 9;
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
        const dx = w.x - g.x, dz = w.z - g.z, d = Math.hypot(dx, dz), wPolu = d < 1.5 || (dx * k.x + dz * k.z) / d > POLE;
        let co = null;
        if (g.oslep < 0.7 && d < (this.p.wzrok || 80) && wPolu) {
          if (s.swiat.widac(o, { x: w.x, y: w.y + w.h * 0.62, z: w.z })) co = 'tulow'; else if (s.swiat.widac(o, { x: w.x, y: w.y + w.h - 0.17, z: w.z })) co = 'glowa';
        }
        if (co) {
          if (!v || c - v.ost > 1.2) { this.widzi.set(w.id, { od: c, ost: c, co, reak: this.los.zakres(this.p.reakcja[0], this.p.reakcja[1]) * (1 + d / 90) }); }
          else { v.ost = c; v.co = co; }
          if (d < bd - (this.cel === w ? 4 : 0)) { bd = d - (this.cel === w ? 4 : 0); naj = w; }
          if (c - (v ? v.od : c) > 0.5) { this.d.meldunki.set(w.id, { x: w.x, y: w.y, z: w.z, czas: c }); w.widziany = c; }
        }
      }
      if (naj !== this.cel) {
        if (this.cel && !naj) this.podejrzany = { x: this.cel.x, y: this.cel.y, z: this.cel.z, czas: c, wazne: true };
        this.cel = naj; this.blad = this.p.blad; this.seria = 0; this.wGlowe = this.los() < this.p.glowa;
        if (naj) { this.szuk = null; this.droga = null; this.przerwa = 0; }
      }
      for (const [i, q] of this.d.meldunki) if (c - q.czas > 7 || !s.gracze[i].zywy) this.d.meldunki.delete(i);
    }
    _idz(cel) {
      const pas = this.pasmo, g = this.g;
      this.droga = this.n.droga(g, cel, (m) => (Math.sin(m.x * 0.13 + pas * 9) * Math.cos(m.z * 0.17 + pas * 5) + 1) * 0.8); this.iDr = 1; this.docel = cel;
      return !!this.droga;
    }
    _nowyCel() {
      const g = this.g, P = this.s.mapa.punkty, c = this.s.czas;
      if (this.podejrzany && c - this.podejrzany.czas < 9) { const q = this.podejrzany; this.podejrzany = null; if (this._idz(q)) return; }
      let m = null, bd = 1e9; for (const q of this.d.meldunki.values()) { const d = Math.hypot(q.x - g.x, q.z - g.z); if (d < bd) { bd = d; m = q; } }
      if (m && this.los() < 0.7 && this._idz(m)) return;
      // patrol: chętniej punkty dalsze od własnego startu; im dłużej trwa runda, tym agresywniej
      const zn = g.druzyna === 'A' ? 1 : -1, nap = clamp(((this.s.mapa.czasRundy || GRA.CZAS.runda) - this.s.licznik) / 70, 0, 1);
      let naj = null, nw = -1e9;
      for (const q of P) { const d = Math.hypot(q[0] - g.x, q[2] - g.z); if (d < 5) continue; const w = this.los() * 34 + (Math.abs(q[1]) > 1.5 ? 7 : 0) + zn * q[0] * (nap * 0.85 - 0.32) - Math.abs(d - 23) * 0.5; if (w > nw) { nw = w; naj = q; } }
      if (naj) this._idz({ x: naj[0], y: naj[1], z: naj[2] });
    }
    // Szuka kąta rzutu, symulując lot granatu - jedna próba na krok, żeby nie przycinać obrazu
    _szukajRzutu() {
      const q0 = this.szuk, g = this.g, rodzaj = q0.rodzaj, cel = q0.cel, o = this.s.oczy(g), yaw = Math.atan2(-(cel.x - o.x), -(cel.z - o.z));
      const lekki = q0.i >= 5, pitch = [-0.05, 0.15, 0.35, 0.6, 0.9][q0.i % 5], q = Object.assign({ x: o.x, y: o.y, z: o.z }, GRA.predkoscRzutu({ yaw, pitch, vx: 0, vy: 0, vz: 0 }, lekki));
      for (let t = 0; t < GRA.BRONIE[rodzaj].zapalnik; t += 1 / 30) GRA.krokGranatu(this.s.swiat, q, 1 / 30);
      const d = Math.hypot(q.x - cel.x, (q.y - cel.y) * 0.7, q.z - cel.z), odeMnie = Math.hypot(q.x - g.x, q.z - g.z);
      if (d < q0.bd && odeMnie > (rodzaj === 'blysk' ? 5 : 8.5)) { q0.bd = d; q0.naj = { pitch, lekki }; }
      if (++q0.i < 10) return;
      this.szuk = null; if (q0.naj) { this.rzutPlan = { yaw, pitch: q0.naj.pitch, lekki: q0.naj.lekki, rodzaj, t: 0 }; this.rzutPo = this.los.zakres(4, 9); }
    }

    krok(dt) {
      const g = this.g, s = this.s, r = g.rozkaz, los = this.los, c = s.czas;
      if (!g.zywy) return;
      r.przod = r.bok = 0; r.skok = r.kuc = r.cicho = r.strzal = r.celuj = r.przeladuj = false; r.bron = null;
      if (s.faza === 'przygotowanie') { r.yaw = this.yaw; r.pitch = 0; return; }
      this.mysl -= dt; if (this.mysl <= 0) { this.mysl = 0.08; this._wzrok(0.08); }
      const A = g.ammo, bron = GRA.BRONIE[g.bron];
      let chceYaw = this.yaw, chcePitch = 0, szyb = this.p.obrot, idzX = 0, idzZ = 0;

      // --- broń: karabin, a gdy pusty - pistolet
      const lepsza = A.karabin.mag + A.karabin.zapas > 0 ? 'karabin' : 'pistolet';
      if (!this.rzutPlan && !g.rzut && g.bron !== lepsza) r.bron = lepsza;
      // przy wrogu blisko i pustym karabinie: szybka zmiana na pistolet
      if (this.cel && g.bron === 'karabin' && A.karabin.mag === 0 && A.pistolet.mag > 0) r.bron = 'pistolet';
      else if (this.cel && g.bron === 'pistolet' && A.karabin.mag === 0 && A.pistolet.mag > 0) r.bron = null;

      const oslepiony = g.oslep > 0.7;
      if (oslepiony) { // oślepiony: cofa się na boki i czasem strzela na oślep
        this.cel = null; this.widzi.clear(); this.rzutPlan = null;
        idzX = Math.sin(g.yaw) * 0.7 + Math.cos(g.yaw) * (this.pasmo > 0 ? 1 : -1); idzZ = Math.cos(g.yaw) * 0.7 - Math.sin(g.yaw) * (this.pasmo > 0 ? 1 : -1);
        chceYaw = this.yaw + Math.sin(c * 3 + g.id) * 0.02; r.strzal = this.podejrzany && Math.sin(c * 7 + g.id * 2) > 0.75 && !bron.granat;
      } else if (this.rzutPlan) { // rzut granatem
        const q = this.rzutPlan; q.t += dt; chceYaw = q.yaw; chcePitch = q.pitch; szyb = 12;
        if (g.bron !== q.rodzaj && !q.rzucil) r.bron = q.rodzaj;
        else if (g.zmiana <= 0 && Math.abs(katRoznica(g.yaw, q.yaw)) < 0.04 && Math.abs(g.pitch - q.pitch) < 0.04 && !q.rzucil) { if (q.lekki) r.celuj = true; else r.strzal = true; q.rzucil = q.t; }
        if ((q.rzucil && q.t - q.rzucil > 0.4) || q.t > 2 || (this.cel && !g.rzut && !q.rzucil)) { this.rzutPlan = null; this.droga = null; }
      } else if (this.cel) { // walka
        const w = this.cel, v = this.widzi.get(w.id), o = s.oczy(g), d = Math.hypot(w.x - g.x, w.z - g.z);
        const wys = !v || v.co === 'glowa' || this.wGlowe ? w.y + w.h - 0.18 : w.y + w.h * 0.54, k = GRA.katy(w.x + w.vx * 0.04 - o.x, wys - o.y, w.z + w.vz * 0.04 - o.z);
        const gotowy = v && c - v.od > v.reak;
        this.blad = Math.max(this.p.minBlad + (Math.hypot(w.vx, w.vz) > 3 ? 0.01 : 0) + (v && v.co === 'glowa' ? 0.012 : 0), this.blad * Math.exp(-dt * this.p.skup * (gotowy ? 1 : 0.3)));
        this.bladX += (los.zakres(-1, 1) * 2.2 - this.bladX) * dt * 5; this.bladY += (los.zakres(-1, 1) * 2.2 - this.bladY) * dt * 5;
        chceYaw = k.yaw + this.bladX * this.blad; chcePitch = k.pitch + this.bladY * this.blad * 0.6 - g.punch * 0.95; szyb *= 1.5;
        const celnie = Math.abs(katRoznica(g.yaw, k.yaw)) < Math.max(0.035, 0.5 / Math.max(d, 1)) && Math.abs(g.pitch + g.punch - k.pitch) < Math.max(0.05, 0.7 / Math.max(d, 1));
        this.przerwa -= dt;
        if (gotowy && celnie && this.przerwa <= 0 && g.przel <= 0) {
          if (bron.auto) { r.strzal = true; this.seria += dt; if (this.seria > (d < 10 ? 1 : d < 25 ? 0.45 : 0.24)) { this.seria = 0; this.przerwa = los.zakres(this.p.przerwa[0], this.p.przerwa[1]) * (d < 10 ? 0.5 : 1); } }
          else { r.strzal = !g.spustPop; if (r.strzal) this.przerwa = 0.12 + los() * 0.2; }
        }
        if (A[g.bron].mag === 0) r.przeladuj = true;
        // ruch w walce: krótkie kroki w bok, na dużym dystansie przystaje
        this.strafeT -= dt;
        if (this.strafeT <= 0) { this.strafeT = los.zakres(0.35, 1); const q = los(); this.strafe = d > 22 ? (q < 0.65 ? 0 : q < 0.82 ? 1 : -1) : q < 0.25 ? 0 : q < 0.62 ? 1 : -1; this.kuc = los() < (d > 14 ? 0.3 : 0.12) ? 1 : 0; }
        const bx = Math.cos(k.yaw), bz = -Math.sin(k.yaw), fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), ciag = g.przel > 0 ? -0.8 : d > 30 ? 0.35 : d < 5 ? -0.5 : 0;
        const st = g.przel > 0 && !this.strafe ? (this.pasmo > 0 ? 1 : -1) : this.strafe;
        idzX = bx * st + fx * ciag; idzZ = bz * st + fz * ciag; r.kuc = !!this.kuc && g.przel <= 0;
        // nie spadaj z murów podczas uników
        const pr = s.swiat.podloga(g.x + idzX * 0.6, g.y + 0.4, g.z + idzZ * 0.6); if (g.y - pr > 1) { idzX = idzZ = 0; this.strafe *= -1; }
      } else { // brak wroga na oku: marsz i szukanie
        const maloAmmo = A[g.bron].mag < bron.magazynek * 0.45; if (maloAmmo && !bron.granat && A[g.bron].zapas > 0) r.przeladuj = true;
        const pod = this.podejrzany && c - this.podejrzany.czas < 6 ? this.podejrzany : null;
        // granat na podejrzane miejsce
        this.rzutPo -= dt;
        if (this.rzutPo <= 0 && s.faza === 'walka') {
          this.rzutPo = 0.9; let q = pod; if (!q) for (const m of this.d.meldunki.values()) if (c - m.czas < 4) q = m;
          // czasem rzut "na wyczucie" w miejsce, gdzie wróg może się czaić
          if (!q && los() < 0.3 * this.p.granaty) { const zn = g.druzyna === 'A' ? 1 : -1, L = s.mapa.punkty.filter((m) => { const d = Math.hypot(m[0] - g.x, m[2] - g.z); return d > 11 && d < 26 && (m[0] - g.x) * zn > 4; }); if (L.length) { const m = los.z(L); q = { x: m[0], y: m[1], z: m[2] }; } }
          if (q && g.naZiemi) {
            const d = Math.hypot(q.x - g.x, q.z - g.z), rodz = A.odlamkowy.mag > 0 && (los() < 0.6 || !A.blysk.mag) ? 'odlamkowy' : A.blysk.mag > 0 ? 'blysk' : null;
            if (rodz && d > 8.5 && d < 30 && los() < this.p.granaty) this.szuk = { cel: { x: q.x, y: q.y, z: q.z }, rodzaj: rodz, i: 0, naj: null, bd: rodz === 'blysk' ? 6 : 3.8 };
          }
        }
        if (this.szuk) this._szukajRzutu();
        if (this.podejrzany && this.podejrzany.wazne && !this.podejrzany.uz && c - this.podejrzany.czas < 1) { this.podejrzany.uz = true; if (this.droga && los() < 0.75) this._idz(this.podejrzany); }
        if (this.czekaj > 0) { this.czekaj -= dt; chceYaw = this.rozgl + Math.sin(c * 1.7 + g.id) * 0.7; if (pod) chceYaw = Math.atan2(-(pod.x - g.x), -(pod.z - g.z)); szyb = 3.5; }
        else if (!this.droga || this.iDr >= this.droga.length) {
          if (this.droga && los() < 0.75 && !pod) { this.czekaj = los.zakres(1.2, 4.5); this.rozgl = this.yaw; }
          this.droga = null; this._nowyCel(); if (!this.droga) this.czekaj = 0.4;
        } else {
          const w = this.droga[this.iDr], dx = w.x - g.x, dz = w.z - g.z, d = Math.hypot(dx, dz);
          if (d < 0.45 && Math.abs(w.y - g.y) < 1.2) this.iDr++;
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
            if (Math.hypot(g.x - this.utkX, g.z - this.utkZ) < 0.35) { this.utk++; r.skok = true; if (this.utk > 1) { this.droga = null; this.podejrzany = null; if (this.utk > 2) { this.ucieczka = 0.5; this.uKat = los() * 6.28; this.utk = 0; } } } else this.utk = 0;
            this.utkT = 0; this.utkX = g.x; this.utkZ = g.z;
          }
        }
        if (this.ucieczka > 0) { this.ucieczka -= dt; idzX = Math.cos(this.uKat); idzZ = Math.sin(this.uKat); }
      }
      // płynny obrót głowy (ograniczona prędkość jak u człowieka)
      const dy = katRoznica(chceYaw, this.yaw), dp = chcePitch - this.pitch, mx = szyb * dt, gl = 1 - Math.exp(-dt * szyb * 1.6);
      this.yaw += clamp(dy * gl, -mx, mx); this.pitch += clamp(dp * gl, -mx, mx);
      r.yaw = this.yaw; r.pitch = this.pitch;
      const l = Math.hypot(idzX, idzZ) / (!this.cel && !oslepiony && !this.podejrzany && nadal(this) ? this.ostrozny : 1);
      if (l > 0.05) { const x = idzX / Math.max(1, l), z = idzZ / Math.max(1, l), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); r.przod = -sn * x - cs * z; r.bok = cs * x - sn * z; }
    }
  }
  GRA.Bot = Bot;

  // Zarządza wszystkimi botami meczu
  GRA.Boty = class {
    constructor(sym, trudnosc, nawigacja) {
      this.s = sym; this.naw = nawigacja || new GRA.Nawigacja(sym.swiat, sym.mapa.granice);
      const d = { A: new Druzyna(), B: new Druzyna() }, p = GRA.TRUDNOSC[trudnosc] || GRA.TRUDNOSC.normalny;
      for (const g of sym.gracze) { const c = (!g.bot && p.czlowiek) || {}; g.odpornosc = c.obrazenia || 1; g.pomoc = c.pomoc || 0; g.rozrzutPlus = g.bot ? p.rozrzut || 0 : 0; }
      this.lista = sym.gracze.filter((g) => g.bot).map((g) => new Bot(sym, g, this.naw, p, d[g.druzyna]));
    }
    krok(dt) { for (const b of this.lista) b.krok(dt); }
    zdarzenia(lista) {
      for (const z of lista) { if (z.typ === 'runda') for (const b of this.lista) b.reset(); else for (const b of this.lista) b.slysz(z); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
