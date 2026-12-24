// OKRZYKI: kto, co i kiedy krzyczy. Sama decyzja (bez dźwięku), więc sprawdzają to testy w Node. Odtwarza js/glosy.js.
// Boty nie słyszą okrzyków, więc nie zmieniają one trudności gry.
(function (G) {
  'use strict';
  const GRA = G.GRA, odl = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  // odpowiedzi na rozkazy: tekst na ekranie i nagranie muszą mówić to samo, dlatego numer tekstu = numer pliku (zaMna-1, zaMna-2…)
  GRA.MOWI = { zaMna: ['Idę za tobą', 'Jestem tuż za tobą', 'Dobra, prowadź'], pilnuj: ['Pilnuję tego miejsca', 'Zajmuję pozycję', 'Stąd nikt nie przejdzie'], odwolaj: ['Działam dalej po swojemu', 'Przyjęte, ruszam'], droga: ['Nie dojdę tam'], czas: ['Kończy się czas, idę podłożyć!'], bomba: ['Bomba podłożona, lecimy rozbroić!'] };
  // w: ważność (3 = przerywa kolejkę zwykłych), co: przerwa w sekundach, zanim ktoś z tej samej drużyny powie to znowu
  GRA.OKRZYKI = {
    uwaga: { w: 3, co: 5 }, flaga: { w: 3, co: 3 }, naszaflaga: { w: 3, co: 5 }, podkladam: { w: 3, co: 5 }, rozbrajam: { w: 3, co: 5 }, podlozona: { w: 3, co: 9 }, rozbrojona: { w: 3, co: 9 },
    granat: { w: 2, co: 5 }, dostalem: { w: 2, co: 9 }, oslona: { w: 2, co: 16 }, mambombe: { w: 2, co: 9 }, wrocila: { w: 2, co: 6 }, padl: { w: 2, co: 14 },
    wrog: { w: 1, co: 11 }, mamgo: { w: 1, co: 8 }, laduje: { w: 1, co: 11 }, start: { w: 1, co: 20 }, wygrana: { w: 1, co: 5 },
  };
  const PRZERWA = { swoja: 5, wazna: 1.4, miedzy: 1.5, waznaMiedzy: 0.35, czeka: 1.3, zasieg: 30 };
  GRA.PRZERWY = PRZERWA;
  GRA.Okrzyki = class {
    // powiedz(id, klucz, wariant): odtwarza i zwraca długość w sekundach (0 = nie udało się); los: losowość 0..1
    constructor(s, ja, powiedz, los) { this.s = s; this.ja = ja; this.f = powiedz; this.los = los || Math.random; this.kol = []; this.ost = new Map(); this.bylo = new Map(); this.do = new Map(); this.koniec = -9; this.widz = new Map(); this.gr = new Set(); this.t = 0; }
    _sam() { return this.s.tryb === 'kazdy'; }
    // kto z drużyny d powie coś za innych: żywy bot najbliżej punktu, nigdy postać gracza
    _kto(d, p, bez) { let n = null, bd = 1e9; for (const w of this.s.gracze) { if (!w.zywy || w.tarcza || w === this.ja || w.id === bez || w.druzyna !== d) continue; const q = p ? odl(w, p) : 0; if (q < bd) { bd = q; n = w; } } return n; }
    mow(g, k, o) {
      if (!g || !g.zywy || g.tarcza) return; o = o || {}; if (o.szansa !== undefined && this.los() > o.szansa) return; if (g.druzyna !== this.ja.druzyna && odl(g, this.ja) > PRZERWA.zasieg) return; // wrogów słychać tylko z bliska
      const O = GRA.OKRZYKI[k]; if (!o.zawsze && this.t - (this.bylo.has(g.druzyna + k) ? this.bylo.get(g.druzyna + k) : -99) < O.co) return; if (this.kol.some((q) => q.k === k && this.s.gracze[q.id].druzyna === g.druzyna && !o.zawsze)) return;
      this.kol.push({ id: g.id, k, w: o.zawsze ? 4 : O.w, od: this.t + (o.za || 0), do: this.t + (o.za || 0) + (o.zawsze ? 4 : PRZERWA.czeka + (O.w > 2 ? 1.2 : 0)), nr: o.nr });
    }
    // odpowiedź na rozkaz: zawsze, zaraz po tekście na ekranie
    odpowiedz(id, k, nr) { this.mow(this.s.gracze[id], k, { zawsze: true, nr }); }
    zdarzenie(z) {
      const s = this.s, g = z.id >= 0 ? s.gracze[z.id] : null, ja = this.ja, sam = this._sam(), nasz = g && g.druzyna === ja.druzyna; if (s.trening) return;
      switch (z.typ) {
        case 'runda': this.kol.length = 0; this.widz.clear(); this.gr.clear(); break;
        case 'start': if (!sam) this.mow(this._kto(ja.druzyna, ja), 'start', { za: 0.5, szansa: 0.7 }); break;
        case 'rzut': if (!sam && z.rodzaj !== 'molotow') this.mow(g, 'granat', { szansa: 0.75 }); break;
        case 'przeladowanie': if (!sam && !(GRA.BRONIE[z.bron].poJednym && this.t - (this.widz.get('p' + z.id) || -9) < 3)) this.mow(g, 'laduje', { szansa: g === ja ? 0.4 : 0.5 }); this.widz.set('p' + z.id, this.t); break;
        case 'strzal': { const o = this.widz.get(z.id); this.widz.set(z.id, this.t); if (!sam && g !== ja && this.t - (o === undefined ? -99 : o) > 7) this.mow(g, 'wrog', { szansa: 0.6 }); break; }
        case 'trafienie': if (z.smierc || z.kto === z.id || z.ile < 18) break; if (!sam && g.hp < 40 && this._kto(g.druzyna, g, g.id) && this.los() < 0.6) this.mow(g, 'oslona'); else this.mow(g, 'dostalem', { szansa: 0.5 }); break;
        case 'smierc': { const k = z.kto >= 0 ? s.gracze[z.kto] : null; if (k && k !== g && k.druzyna !== g.druzyna) this.mow(k, 'mamgo', { za: 0.35, szansa: k === ja ? 0.35 : 0.5 }); if (!sam) { const w = this._kto(g.druzyna, g, g.id); if (w && odl(w, g) < 22) this.mow(w, 'padl', { za: 0.6, szansa: 0.6 }); } break; }
        case 'robi': this.mow(g, z.co === 'podklada' ? 'podkladam' : 'rozbrajam', { za: 0.15 }); break;
        case 'podlozona': if (nasz) this.mow(g === ja ? this._kto(ja.druzyna, g) || g : g, 'podlozona', { za: 0.6 }); else this.mow(this._kto(ja.druzyna, z), 'podlozona', { za: 0.8 }); break;
        case 'rozbrojona': if (nasz) this.mow(g, 'rozbrojona', { za: 0.3 }); break;
        case 'bombaWzieta': if (nasz && g !== ja) this.mow(g, 'mambombe', { za: 0.2 }); break;
        case 'flagaWzieta': this.mow(g, 'flaga', { za: 0.15 }); if (!nasz) this.mow(this._kto(ja.druzyna, z), 'naszaflaga', { za: 0.7 }); break;
        case 'flagaWrocila': if (z.druzyna === ja.druzyna) this.mow(g && g !== ja ? g : this._kto(ja.druzyna, z), 'wrocila', { za: 0.3 }); break;
        case 'koniecRundy': if (z.kto === ja.druzyna && !z.bomba) this.mow(this._kto(ja.druzyna, ja), 'wygrana', { za: 1.3, szansa: 0.8 }); break;
      }
    }
    // wołane raz na klatkę; dt w sekundach gry
    krok(dt) {
      this.t += dt; const s = this.s, t = this.t;
      if (s.granaty.length && !s.trening) for (const n of s.granaty) { if (n.rodzaj !== 'odlamkowy' || n.t > 1.35 || this.gr.has(n.id)) continue; this.gr.add(n.id); const kto = s.gracze[n.kto]; let b = null, bd = 7.5; for (const w of s.gracze) { if (!w.zywy || w === this.ja || w === kto || w.druzyna === kto.druzyna) continue; const d = odl(w, n); if (d < bd && s.swiat.widac({ x: w.x, y: w.y + 1.5, z: w.z }, { x: n.x, y: n.y + 0.2, z: n.z })) { bd = d; b = w; } } if (b) this.mow(b, 'uwaga', { szansa: 0.85 }); }
      if (!this.kol.length) return; this.kol = this.kol.filter((q) => { const g = s.gracze[q.id]; return q.do > t && g.zywy && (g.druzyna === this.ja.druzyna || odl(g, this.ja) <= PRZERWA.zasieg); }); let naj = null; for (const q of this.kol) if (q.od <= t && (!naj || q.w > naj.w)) naj = q; if (!naj) return;
      const w = naj.w > 2, g = s.gracze[naj.id]; if (t < this.koniec + (w ? PRZERWA.waznaMiedzy : PRZERWA.miedzy) || t < (this.do.get(naj.id) || -9) + (naj.w > 3 ? 0.2 : w ? PRZERWA.wazna : PRZERWA.swoja)) return;
      this.kol.splice(this.kol.indexOf(naj), 1); const dl = this.f(naj.id, naj.k, naj.nr); if (!dl) return; this.koniec = t + dl; this.do.set(naj.id, t + dl); this.bylo.set(g.druzyna + naj.k, t); this.ost.set(naj.id, naj.k);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
