// RDZEŃ: wspólna przestrzeń nazw i drobna matematyka. Bez grafiki - działa też w Node (testy, przyszły serwer).
(function (G) {
  'use strict';
  const GRA = (G.GRA = G.GRA || {});
  GRA.KROK = 1 / 60; // stały krok symulacji
  GRA.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  GRA.lerp = (a, b, t) => a + (b - a) * t;
  // Najkrótsza różnica kątów (-PI..PI)
  GRA.katRoznica = (a, b) => {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  // Generator losowy z ziarnem - ta sama mapa u każdego gracza (ważne dla przyszłej sieci)
  GRA.losowy = (ziarno) => {
    let s = ziarno >>> 0;
    const f = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.zakres = (a, b) => a + (b - a) * f();
    f.int = (a, b) => Math.floor(f.zakres(a, b + 1));
    f.z = (t) => t[Math.floor(f() * t.length)];
    return f;
  };
  // yaw 0 = patrzy w -z; pitch dodatni = w górę
  GRA.kierunek = (yaw, pitch) => {
    const c = Math.cos(pitch);
    return { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c };
  };
  GRA.katy = (dx, dy, dz) => ({ yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) });
})(typeof window !== 'undefined' ? window : globalThis);
