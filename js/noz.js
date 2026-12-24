// NÓŻ: szybki cios, mocny cios i cios w plecy, który zabija od razu. Boty nie słyszą ciosów (patrz Bot.slysz).
(function (G) {
  'use strict';
  const GRA = G.GRA;
  GRA.NOZ = { szybki: { ob: 35, zasieg: 1.75, odstep: 0.48, zamach: 0.1 }, mocny: { ob: 70, zasieg: 1.6, odstep: 1.05, zamach: 0.24 }, plecy: 0.55 };
  Object.assign(GRA.Symulacja.prototype, {
    _noz(g, r, dt, stoi) {
      if (g.cios) { g.cios.t -= dt; if (g.cios.t <= 0 && !g.cios.byl) { g.cios.byl = true; this._ciosTrafia(g, g.cios.mocny); } if (g.nast <= 0) g.cios = null; }
      else if ((r.strzal || r.celuj) && g.nast <= 0 && g.zmiana <= 0 && !stoi) { const m = !r.strzal, N = m ? GRA.NOZ.mocny : GRA.NOZ.szybki; g.nast = N.odstep; g.ochrona = 0; g.cios = { t: N.zamach, mocny: m, byl: false }; this.zd('cios', { id: g.id, mocny: m, x: g.x, y: g.y + 1, z: g.z }); }
      g.spustPop = r.strzal || r.celuj;
    },
    // czy "a" stoi za plecami "w": w patrzy w tę samą stronę, z której przychodzi cios
    zaPlecami(a, w) { const dx = w.x - a.x, dz = w.z - a.z, l = Math.hypot(dx, dz) || 1; return (-Math.sin(w.yaw) * dx - Math.cos(w.yaw) * dz) / l > GRA.NOZ.plecy; },
    _ciosTrafia(g, mocny) {
      const N = mocny ? GRA.NOZ.mocny : GRA.NOZ.szybki, o = this.oczy(g), d = GRA.kierunek(g.yaw, g.pitch); let cel = null, naj = N.zasieg;
      for (const w of this.gracze) {
        if (!w.zywy || w === g || w.druzyna === g.druzyna) continue; const dx = w.x - g.x, dz = w.z - g.z, l = Math.hypot(dx, dz); if (l > naj || Math.abs(w.y - g.y) > 1.3) continue;
        if (l > 0.5 && (-Math.sin(g.yaw) * dx - Math.cos(g.yaw) * dz) / l < 0.72) continue; const sr = { x: w.x, y: w.y + w.h * 0.65, z: w.z }; if (!this.swiat.widac(o, sr, 'kule')) continue; naj = l; cel = w;
      }
      if (cel) { const tyl = g.nozTyl !== false && this.zaPlecami(g, cel), k = { x: cel.x - d.x * 0.25, y: cel.y + cel.h * 0.68, z: cel.z - d.z * 0.25 }; this.zd('ciosTraf', { id: g.id, cel: cel.id, tyl, x: k.x, y: k.y, z: k.z }); this.rana(cel, tyl ? 999 : N.ob, g, 'noz', false, k, tyl); return; }
      const h = this.swiat.promien(o, d, N.zasieg, 'kule'); if (h) { const k = { x: o.x + d.x * h.t, y: o.y + d.y * h.t, z: o.z + d.z * h.t }; this.zd('ciosTraf', { id: g.id, cel: -1, mat: h.b ? h.b.mat : null, n: { x: h.nx, y: h.ny, z: h.nz }, x: k.x, y: k.y, z: k.z }); this._przezSzyby(o, d, N.zasieg); }
      else this._przezSzyby(o, d, N.zasieg);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
