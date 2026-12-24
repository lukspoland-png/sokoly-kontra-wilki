// ZADANIA BOTÓW: co bot ma do zrobienia poza zwykłym szukaniem wroga - bomba (js/bomba.js) i rozkazy kolegi (js/rozkazy.js).
// Zadanie = miejsce, do którego bot idzie, i co tam robi: { k, x, y, z, r, patrz, robi, pilnie, luz, uparty }.
//   k: klucz (nowy klucz = nowa trasa), r: z jakiej odległości uznaje, że doszedł, patrz: kierunek pilnowania,
//   robi: 'podklada' | 'rozbraja', pilnie: bez przystanków, luz: po drodze może zajrzeć do skrzynki, uparty: nie przerywa na strzelanie.
(function (G) {
  'use strict';
  const GRA = G.GRA, odl = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), kat = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
  // miejsca do stania w promieniu r na podobnej wysokości
  GRA.Nawigacja.prototype.wokol = function (p, r, dy) {
    const L = [], i0 = Math.max(0, Math.floor(p.x - r - this.g.x0)), i1 = Math.min(this.nx - 1, Math.floor(p.x + r - this.g.x0)), j0 = Math.max(0, Math.floor(p.z - r - this.g.z0)), j1 = Math.min(this.nz - 1, Math.floor(p.z + r - this.g.z0));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const n of this.kol[j * this.nx + i]) if (this.ok[n.i] && Math.abs(n.y - p.y) < (dy || 1.6) && Math.hypot(n.x - p.x, n.z - p.z) <= r) L.push(n);
    return L;
  };
  const luzno = (n) => n.s.length >= 14 && n.kara < 0.3; // wokół wolno z prawie każdej strony: nie drzwi i nie wąskie przejście

  Object.assign(GRA.Bot.prototype, {
    // miejsce między r0 a r1 od punktu, z którego go widać; z dala od innych z drużyny
    _miejsceObok(p, r0, r1, oko) {
      const s = this.s, L = this.n.wokol(p, r1).filter((n) => odl(n, p) >= r0 && luzno(n) && !(s.ognie.length && s.wOgniu(n.x, n.y, n.z, 0.8))), zaj = s.gracze.filter((w) => w !== this.g && w.zywy && w.druzyna === this.g.druzyna).map((w) => { const b = this.d.kto && this.d.kto.get(w.id); return b && b.zad ? b.zad : w; }); let naj = null, bw = -1e9;
      for (let i = 0; i < 14 && L.length; i++) { const n = this.los.z(L); let w = this.los() * 2 + Math.min(4, ...zaj.map((q) => odl(q, n))) - Math.abs(n.y - p.y) * 2; if (!s.swiat.widac({ x: n.x, y: n.y + 1.5, z: n.z }, { x: p.x, y: p.y + (oko || 0.6), z: p.z })) w -= 9; if (w > bw) { bw = w; naj = n; } }
      return naj || this.n.najblizszy(p, 6) || p;
    },
    _zad(k, f) { if (this.zad && this.zad.k === k) return this.zad; const z = f(); return z && Object.assign({ k, r: 0.8, x: z.x, y: z.y, z: z.z }, z.o); },
    // wybierane co 0,2 s; null = bot szuka wroga po swojemu
    _zadanie() {
      const s = this.s, g = this.g, b = s.bomba, atak = b && g.druzyna === s.atak; if (s.faza !== 'walka') return null; if (g.flaga) return this._zFlaga();
      if (b && b.stan === 'podlozona') { const u = this._uciekaj(b, atak); if (u) return u; }
      if (g.polec) { const z = this._zRozkazu(g.polec, b); if (z) return z; }
      return b ? (atak ? this._atak(b) : this._obrona(b)) : s.flagi ? this._zFlaga() : null;
    },
    // przy bombie nie przerywa, gdy nikt go akurat nie trafia i ma obok kogoś do osłony
    _uparcie(z) { if (!z || !z.robi) return; const g = this.g, s = this.s, b = s.bomba; z.uparty = s.coZBomba(g) === z.robi && s.czas - (this.ranny || -9) > 1.2 && (!this.cel || odl(this.cel, g) > 9) && (s.gracze.some((w) => w !== g && w.zywy && w.druzyna === g.druzyna && odl(w, g) < 22) || (z.robi === 'rozbraja' && b.lont < s.BO.rozbrajanie + 5)); },
    _dojscie(b) { return (odl(this.g, b) * 1.35 + Math.abs(this.g.y - b.y) * 2) / 4.7; },
    // przed samym wybuchem wszyscy odbiegają od bomby
    _uciekaj(b, atak) {
      const g = this.g, s = this.s, r = s.BO.wybuch.r + 1, d = odl(g, b), mam = g.robi ? g.robi.ile - g.robi.t : this._dojscie(b) + s.BO.rozbrajanie / (g.wprawa || 1); if (atak ? b.lont > 7 : b.lont > mam + 0.4) return null;
      if (d > r) return this._zad('czeka', () => ({ x: g.x, y: g.y, z: g.z, o: { r: 1.5, patrz: kat(g, b) } }));
      return this._zad('ucieka', () => { let q = null, bw = 1e9; for (const p of s.mapa.punkty) { const o = { x: p[0], y: p[1], z: p[2] }, db = odl(o, b); if (db < r + 1) continue; const w = odl(o, g) * 1.2 - (db - odl(o, g)) * 0.5 + this.los() * 4; if (w < bw) { bw = w; q = o; } } return Object.assign({}, q || g, { o: { r: 1, pilnie: true, uparty: true } }); });
    },
    // ---- atak: niosący idzie podłożyć, reszta go osłania, po podłożeniu pilnują bomby
    _atak(b) {
      const s = this.s, g = this.g, d = this.d; if (!d.miejsce) d.miejsce = this.los.z(s.miejsca);
      if (b.stan === 'niesie' && b.kto === g.id) { const m = d.miejsce; return this._zad('podklada' + m.nr, () => { const L = this.n.wokol(m, m.r - 0.9); return Object.assign({}, L.length ? this.los.z(L) : m, { o: { r: 0.7, robi: 'podklada', pilnie: true, prze: true } }); }); }
      if (b.stan === 'niesie') {
        const n = s.gracze[b.kto]; if (!n.bot || !d.kto.has(n.id)) { // bombę niesie człowiek: boty idą z nim, a gdy zwleka, sprawdzają najbliższe miejsce
          const m = s.miejsca.slice().sort((p, q) => odl(n, p) - odl(n, q))[0]; if (odl(n, m) < 26) d.miejsce = m; else if (s.licznik > s.dlRundy - 40) return this._zaKims(n, 'oslania');
        }
        const m = d.miejsce, e = Math.floor((s.czas + g.id * 7) / 17); return this._zad('oslona' + m.nr + '/' + e, () => { const q = this._miejsceObok(m, 2.5, 8); return Object.assign({}, q, { o: { r: 1, patrz: kat(m, { x: m.x + 10, z: m.z + this.los.zakres(-9, 9) }), pilnie: true } }); }); // osłona idzie razem z niosącym, bez zbaczania po skrzynki
      }
      if (b.stan === 'lezy') { // najbliższy podnosi, reszta osłania
        if (this._najblizszy(b) === this) return this._zad('podnosi' + b.odKiedy.toFixed(1), () => ({ x: b.x, y: b.y, z: b.z, o: { r: 0.5, pilnie: true, podejdz: true } }));
        return this._zad('przyBombie' + b.odKiedy.toFixed(1), () => Object.assign({}, this._miejsceObok(b, 2.5, 7), { o: { r: 1, patrz: kat(b, d.miejsce) } }));
      }
      const e = Math.floor((s.czas + g.id * 7) / 14); return this._zad('pilnujeBomby' + e, () => { const q = this._miejsceObok(b, 5, 12, 0.3); return Object.assign({}, q, { o: { r: 1, patrz: kat(q, b) } }); });
    },
    // ---- obrona: każdy pilnuje swojego miejsca, jeden czasem krąży; po podłożeniu jeden rozbraja, reszta osłania
    _obrona(b) {
      const s = this.s, g = this.g, d = this.d, M = s.miejsca;
      if (b.stan === 'podlozona') {
        const czl = s.gracze.some((w) => w.zywy && w.robi && w !== g && w.druzyna === g.druzyna);
        if (!czl && this._najblizszy(b) === this) return this._zad('rozbraja', () => ({ x: b.x, y: b.y, z: b.z, o: { r: 1.15, robi: 'rozbraja', pilnie: true, podejdz: true, prze: true } }));
        return this._zad('oslaniaSapera', () => { const q = this._miejsceObok(b, 2.5, 7); return Object.assign({}, q, { o: { r: 1.2, patrz: kat(b, q), pilnie: true } }); });
      }
      if (this.miejsceO === undefined) { const i = d.obr = (d.obr === undefined ? Math.floor(this.los() * 2) : d.obr + 1); this.miejsceO = M[i % M.length]; this.krazy = !this.p.zwykly && i % 3 === 2; }
      // obrońców jest mniej niż atakujących: ten, kto został, nie szuka walki, tylko czai się poza zasięgiem wzroku i wraca, gdy bomba już tyka
      const zy = (dr) => s.gracze.filter((w) => w.zywy && w.druzyna === dr).length; if (s.licznik > 25 && zy(g.druzyna) < zy(s.atak)) return this._zad('czaiSie' + this.miejsceO.nr, () => {
        const m = this.miejsceO, L = this.n.wokol(m, 21, 4).filter((n) => odl(n, m) > 12 && luzno(n)); let naj = null, bw = -1e9;
        for (let i = 0; i < 16 && L.length; i++) { const n = this.los.z(L); let w = this.los() * 3 - odl(n, g) * 0.25; if (s.swiat.widac({ x: n.x, y: n.y + 1.5, z: n.z }, { x: m.x, y: m.y + 1, z: m.z })) w -= 8; for (const q of d.meldunki.values()) w -= Math.max(0, 18 - odl(q, n)) * 0.5; if (w > bw) { bw = w; naj = n; } }
        return naj && Object.assign({}, naj, { o: { r: 1, pilnie: true, patrz: kat(naj, m), rozgl: 0.9 } });
      });
      // meldunek o wrogu przy innym miejscu: część obrońców tam idzie
      for (const q of d.meldunki.values()) for (const m of M) if (m !== this.miejsceO && odl(q, m) < 17 && s.czas - q.czas < 3 && !(this.zmianaO > s.czas)) { this.zmianaO = s.czas + 9; if (this.los() < 0.35) { this.miejsceO = m; this.krazy = false; } }
      if (this.krazy && s.licznik > 40) return null; const m = this.miejsceO, e = Math.floor((s.czas + g.id * 5) / 19);
      return this._zad('obrona' + m.nr + '/' + e, () => { const q = this._miejsceObok(m, 2, 9); return Object.assign({}, q, { o: { r: 1, luz: true, rozgl: 1.1, patrz: kat({ x: 0, z: 0 }, { x: -10, z: this.los.zakres(-12, 12) }) } }); });
    },
    // który bot z drużyny ma najbliżej (zajęty strzelaniem liczy się jak dalszy); pilnuje rozkazu = nie idzie
    _najblizszy(p) {
      let naj = null, bd = 1e9; for (const w of this.d.kto.values()) { if (!w.g.zywy || w.g.polec) continue; const d = odl(w.g, p) + Math.abs(w.g.y - p.y) * 2 + (w.cel ? 9 : 0) - (this.d.wybrany === w ? 5 : 0); if (d < bd) { bd = d; naj = w; } }
      return (this.d.wybrany = naj);
    },
    // ---- rozkazy
    _zRozkazu(o, b) {
      const s = this.s, g = this.g, szef = s.gracze[o.kto];
      if (b && b.stan === 'niesie' && b.kto === g.id) { // niosący bombę: podkłada, gdy szef stoi w miejscu podłożenia albo gdy ma tam pilnować; pod koniec czasu idzie sam
        const p = o.co === 'zaMna' ? szef : o, m = s.miejsca.find((q) => odl(q, p) < q.r + 5); if (m) { this.d.miejsce = m; return this._atak(b); }
        if (s.licznik < 38) { s._rozkazPrzepada(g, 'czas'); return null; }
      }
      if (this.nrRozk !== o.nr) { this.nrRozk = o.nr; this.nieDojde = 0; }
      if (o.co === 'zaMna') return szef.zywy ? this._zaKims(szef, 'za') : null;
      const sw = o.kol ? 1 : 0; if (this.zad && this.zad.nr === o.nr && !(this.zad.obok && !s.wOgniu(o.x, o.y, o.z, 0.8)) && !(s.ognie.length && s.wOgniu(this.zad.x, this.zad.y, this.zad.z, 0.5))) return this.zad;
      const q = sw ? this._miejsceObok(o, 1.6, 4.5, 1) : this.n.najblizszy(o, 3); if (!q) { s._rozkazPrzepada(g, 'droga'); return null; }
      const w = s.ognie.length && s.wOgniu(q.x, q.y, q.z, 0.5) ? this._miejsceObok(o, 3, 7, 1) : q; return { k: 'pilnuj' + o.nr + (w === q ? '' : 'o' + s.czas.toFixed(0)), nr: o.nr, obok: w !== q, x: w.x, y: w.y, z: w.z, r: 0.7, patrz: o.yaw, pilnie: true };
    },
    // chodzenie za kimś: po jego własnych śladach, więc tymi samymi drzwiami i schodami; gdy stanie, bot ustawia się obok, nie w przejściu
    _zaKims(w, k) {
      const S = this.d.slad(w), L = S.p, kol = [...this.d.kto.values()].filter((q) => q.g.zywy && q !== this && q.g.id < this.g.id && q.zad && q.zad.za === w.id).length, chce = 2.7 + kol * 1.7, z = this.zad && this.zad.za === w.id ? this.zad : null, stoi = this.s.czas - S.ruch > 0.9;
      if (stoi) {
        if (z && z.stoi === S.nr) return z; const q = this._miejsceObok(w, 1.9, 5.2, 1.2); if (Math.abs(q.y - w.y) < 1.7) return { k: k + S.nr, za: w.id, stoi: S.nr, x: q.x, y: q.y, z: q.z, r: 0.8, patrz: w.yaw + (kol ? 2.4 : -0.9), pilnie: true };
      }
      let i = L.length - 1, d = 0, p = w; while (i > 0 && d < chce) { d += Math.hypot(L[i].x - p.x, L[i].y - p.y, L[i].z - p.z); p = L[i]; if (d < chce) i--; } if (!L.length) return null;
      if (z && !z.stoi && Math.hypot(p.x - z.x, (p.y - z.y) * 2, p.z - z.z) < 1.4) return z;
      return { k: k + 'r' + S.n, za: w.id, x: p.x, y: p.y, z: p.z, r: 0.9, patrz: w.yaw, pilnie: true };
    },
    // bot jest już u celu: stoi, pilnuje albo trzyma klawisz przy bombie. Zwraca null, gdy trzeba jeszcze iść
    _uCelu(z, r, dt) {
      const g = this.g, s = this.s, d = odl(g, z), blisko = Math.abs(g.y - z.y) < 1.3, konc = this.docel === z && this.droga && this.iDr >= this.droga.length;
      if (z.robi) { const moze = s.coZBomba(g) === z.robi; if (moze && (z.robi === 'rozbraja' || d < z.r + 0.6 || konc)) { r.uzyj = true; return { yaw: z.robi === 'rozbraja' && d > 0.35 ? kat(g, z) : this.yaw, pitch: -0.75 }; } if (d < 3 && blisko && (konc || d < z.r) && z.podejdz) return { yaw: kat(g, z), pitch: -0.3, x: (z.x - g.x) / (d || 1), z: (z.z - g.z) / (d || 1) }; return null; }
      if (z.podejdz) return d < 2.2 && blisko && (konc || d < z.r + 0.4) && d > 0.15 ? { yaw: kat(g, z), pitch: -0.4, x: (z.x - g.x) / d, z: (z.z - g.z) / d } : null;
      if (!((d < z.r && blisko) || (konc && d < z.r + 1.6))) return null;
      return { yaw: (z.patrz === undefined ? this.yaw : z.patrz) + Math.sin(s.czas * 0.8 + g.id * 2) * (z.rozgl || 0.55), pitch: 0 };
    },
    // człowiek idzie prosto na bota: krok w bok, żeby zwolnić przejście
    _ustap() {
      const g = this.g, s = this.s; for (const w of s.gracze) {
        if (w.bot || !w.zywy || w.druzyna !== g.druzyna || Math.abs(w.y - g.y) > 1.5) continue; const dx = g.x - w.x, dz = g.z - w.z, d = Math.hypot(dx, dz), v = Math.hypot(w.vx, w.vz); if (d > 1.7 || d < 0.01 || v < 0.8 || (w.vx * dx + w.vz * dz) / (v * d) < 0.55) continue;
        const ux = w.vx / v, uz = w.vz / v, bok = ux * dz - uz * dx >= 0 ? 1 : -1; let naj = null, bw = -1; for (const [a, b] of [[-uz * bok, ux * bok], [uz * bok, -ux * bok], [ux, uz]]) { const h = s.swiat.promien({ x: g.x, y: g.y + 0.7, z: g.z }, { x: a, y: 0, z: b }, 1.6, 'ruch'), t = (h ? h.t : 1.6) - (naj ? 0.3 : 0); if (t > bw && Math.abs(s.swiat.podloga(g.x + a * 0.7, g.y + 0.4, g.z + b * 0.7) - g.y) < 0.6) { bw = t; naj = [a, b]; } } return naj;
      } return null;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
