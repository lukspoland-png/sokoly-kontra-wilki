// AUTOSTRZAŁ (tylko sterowanie palcami): broń strzela sama, gdy celownik jest na widocznym, żywym wrogu, i przestaje, gdy z niego zjedzie.
// Czysta logika bez ekranu: sprawdza ten sam promień, którym leci kula, więc działa tylko tam, gdzie strzał naprawdę by trafił.
(function (G) {
  'use strict';
  const GRA = G.GRA, ZASIEG = { strzelba: 15, pistolet: 45, pm: 45, snajperka: 120 };
  GRA.Autostrzal = class {
    constructor() { this.id = -1; this.t = 0; }
    // numer wroga pod celownikiem albo -1
    cel(s, g) {
      const B = GRA.BRONIE[g.bron]; if (!g.zywy || s.faza !== 'walka' || B.granat || g.robi || g.rzut || g.oslep > 0.6) return -1; const o = s.oczy(g);
      if (B.bialy) { // nóż: ten sam zasięg i kąt co prawdziwy cios, odrobinę ostrożniej
        let id = -1, naj = GRA.NOZ.szybki.zasieg - 0.15; for (const w of s.gracze) { if (!w.zywy || w.druzyna === g.druzyna || w.ochrona > s.czas) continue; const dx = w.x - g.x, dz = w.z - g.z, l = Math.hypot(dx, dz); if (l > naj || Math.abs(w.y - g.y) > 1.2 || (l > 0.5 && (-Math.sin(g.yaw) * dx - Math.cos(g.yaw) * dz) / l < 0.78) || !s.swiat.widac(o, { x: w.x, y: w.y + w.h * 0.65, z: w.z }, 'kule')) continue; naj = l; id = w.id; } return id;
      }
      if (B.luneta && (!g.celuje || g.celT < 0.42 || s.rozrzut(g) > 0.012)) return -1; // snajperka: tylko przez lunetę i gdy obraz się uspokoi
      const d = GRA.kierunek(g.yaw, g.pitch + g.punch), zas = ZASIEG[g.bron] || 70, h = s.swiat.promien(o, d, zas, 'kule'); let t = h ? h.t : zas, cel = null, swoj = false;
      for (const w of s.gracze) { if (!w.zywy || w === g) continue; const nasz = w.druzyna === g.druzyna, k = s._trafPostac(o, d, w, t, nasz ? 0 : g.pomoc || 0); if (k) { t = k.t; cel = w; swoj = nasz; } }
      if (!cel || swoj || cel.ochrona > s.czas) return -1; /* świeżo po powrocie: i tak nie dostanie */ const p = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t };
      if (!s.swiat.widac(o, p) || (s.zaslona && s.zaslona(o, p))) return -1; // za liśćmi albo w chmurze proszku
      return t > GRA.zasiegWzroku(s, cel, 120) ? -1 : cel.id; // w nocy i w deszczu nie wyręcza oczu
    }
    // czy w tym kroku trzymać spust; krótka zwłoka, żeby szybkie przejechanie po wrogu nie marnowało naboi
    krok(s, g, dt) { this.id = this.cel(s, g); this.t = this.id < 0 ? Math.max(0, this.t - dt * 2) : Math.min(0.2, this.t + dt); return this.id >= 0 && this.t > (GRA.BRONIE[g.bron].bialy ? 0 : 0.07); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
