// TEKSTURY: drobiazgi rysowane kodem na płótnie (okna, drzwi, szyldy, woda). Duże powierzchnie mają tekstury z dane/ (patrz zasoby.js).
(function (G) {
  'use strict';
  const GRA = G.GRA, N = 256;
  const los = GRA.losowy(5);
  const pl = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
  // kafelkowalny szum
  const szum = (k) => { const s = new Float32Array(k * k); for (let i = 0; i < s.length; i++) s[i] = los(); const g = (t) => t * t * (3 - 2 * t);
    return (x, y) => { x = (x / N) * k; y = (y / N) * k; const i = Math.floor(x), j = Math.floor(y), a = g(x - i), b = g(y - j), f = (p, q) => s[(((q % k) + k) % k) * k + (((p % k) + k) % k)]; return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b; }; };
  const n8 = szum(8), n24 = szum(24), n64 = szum(64), fbm = (x, y) => n8(x, y) * 0.5 + n24(x, y) * 0.3 + n64(x, y) * 0.2;
  const ziarno = (c, sila, plamy) => {
    const g = c.getContext('2d'), d = g.getImageData(0, 0, N, N), p = d.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, v = 1 + (fbm(x, y) - 0.5) * plamy + (los() - 0.5) * sila; p[i] *= v; p[i + 1] *= v; p[i + 2] *= v; }
    g.putImageData(d, 0, 0); return c;
  };
  const rgb = (r, g, b, v) => `rgb(${(r * v) | 0},${(g * v) | 0},${(b * v) | 0})`;
  const wyp = (kol) => { const c = pl(), g = c.getContext('2d'); g.fillStyle = kol; g.fillRect(0, 0, N, N); return [c, g]; };
  const deski = (ile, baza, pion) => {
    const [c, g] = wyp(rgb(baza[0], baza[1], baza[2], 0.4)), w = N / ile;
    for (let i = 0; i < ile; i++) { const v = 0.85 + los() * 0.28; g.fillStyle = rgb(baza[0], baza[1], baza[2], v); g.fillRect(0, i * w + 1, N, w - 2.5); g.strokeStyle = 'rgba(40,20,5,.22)'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { const y = i * w + 3 + los() * (w - 7), a = los() * 6; g.beginPath(); for (let x = 0; x <= N; x += 16) g.lineTo(x, y + Math.sin((x / N) * Math.PI * 4 + a) * 1.6); g.stroke(); } const s = los() * N; g.fillStyle = 'rgba(20,10,0,.5)'; g.fillRect(s, i * w, 2, w); }
    if (!pion) return c; const d = pl(), q = d.getContext('2d'); q.translate(N, 0); q.rotate(Math.PI / 2); q.drawImage(c, 0, 0); return d;
  };

  const P = {
    metal: () => { const [c, g] = wyp('#b4b8ba'); for (let i = 0; i < 240; i++) { g.fillStyle = los() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; g.fillRect(los() * N, los() * N, 40 + los() * 80, 1); } return ziarno(c, 0.06, 0.2); },
    lakier: () => ziarno(wyp('#efefef')[0], 0.03, 0.06), guma: () => ziarno(wyp('#bbbbbb')[0], 0.2, 0.1),
    tkanina: () => { const [c, g] = wyp('#e4e4e4'); for (let i = 0; i < N; i += 4) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(i, 0, 2, N); g.fillRect(0, i, N, 1); } return ziarno(c, 0.05, 0.3); },
    drzwi: () => { const c = deski(5, [122, 82, 54], true), g = c.getContext('2d'); g.strokeStyle = 'rgba(20,8,0,.7)'; g.lineWidth = 5; for (const q of [[22, 18, 94, 92], [140, 18, 94, 92], [22, 130, 94, 108], [140, 130, 94, 108]]) g.strokeRect(...q); g.fillStyle = '#e0c060'; g.beginPath(); g.arc(128, 126, 8, 0, 7); g.fill(); return ziarno(c, 0.06, 0.15); },
    szyba: () => { const [c, g] = wyp('#cfe0e8'), gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#8fa9b8'); gr.addColorStop(0.5, '#dcebf2'); gr.addColorStop(1, '#6c8494'); g.fillStyle = gr; g.fillRect(0, 0, N, N); return c; },
    woda: () => { const [c, g] = wyp('#5b7a78'); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(210,240,245,${0.08 + los() * 0.2})`; g.lineWidth = 1.5; const x = los() * N, y = los() * N; for (const dx of [-N, 0]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + 20, y - 6, x + dx + 44, y); g.stroke(); } } return ziarno(c, 0.03, 0.35); },
    okno: () => {
      const [c, g] = wyp('#e9e2d4'), gr = g.createLinearGradient(0, 0, 60, N); gr.addColorStop(0, '#b9cbd8'); gr.addColorStop(0.32, '#6f8798'); gr.addColorStop(0.36, '#33424e'); gr.addColorStop(1, '#141b21');
      const sz = [[20, 18, 100, 70], [136, 18, 100, 70], [20, 104, 100, 136], [136, 104, 100, 136]];
      for (const q of sz) { g.fillStyle = 'rgba(70,58,44,.75)'; g.fillRect(q[0] - 4, q[1] - 4, q[2] + 8, q[3] + 8); g.fillStyle = gr; g.fillRect(...q); }
      g.fillStyle = 'rgba(214,204,184,.55)'; for (const [x, k] of [[20, 1], [236, -1]]) for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x + k * i * 7, 104); g.lineTo(x + k * (i * 7 + 5), 104); g.lineTo(x + k * (i * 5 + 3), 240); g.lineTo(x + k * i * 5, 240); g.fill(); }
      for (const q of sz) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(q[0], q[1], q[2], 5); g.fillRect(q[0], q[1], 4, q[3]); }
      g.strokeStyle = 'rgba(60,48,36,.35)'; g.lineWidth = 2; g.strokeRect(5, 5, N - 10, N - 10); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, N); g.stroke(); return ziarno(c, 0.05, 0.12);
    },
    okiennica: () => { const [c, g] = wyp('#d8d8d8'); for (let y = 16; y < N - 16; y += 12) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(34, y, N - 68, 4); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(34, y + 4, N - 68, 3); } g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 5; g.strokeRect(3, 3, N - 6, N - 6); return ziarno(c, 0.1, 0.25); },
    szyldy: () => {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), L = GRA.SZYLDY, h = 128;
      L.forEach((t, i) => { const x = (i % 2) * 512, y = (i >> 1) * h; g.fillStyle = t[1]; g.fillRect(x, y, 512, h); g.strokeStyle = t[2]; g.lineWidth = 5; g.strokeRect(x + 12, y + 12, 488, h - 24); g.fillStyle = t[2]; g.font = `${i % 3 ? 'bold' : 'italic bold'} 62px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t[0], x + 256, y + h / 2 + 2, 440); });
      g.globalAlpha = 0.16; for (let i = 0; i < 700; i++) { g.fillStyle = los() < 0.5 ? '#000' : '#fff'; g.fillRect(los() * 1024, los() * 1024, 1 + los() * 26, 1 + los() * 3); } return c;
    },
    // napisy, tablice i ikony na jednym obrazie
    grafika: () => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0, 0, 1024, 1024); for (const n in RYS) { const [x, y, w, h, f] = RYS[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(g, w, h); g.restore(); } return c; },
    // krata pomostowa: ażurowa blacha schodów
    krata: () => { const c = pl(), g = c.getContext('2d'); g.clearRect(0, 0, N, N); for (let i = 0; i < 16; i++) { const y = i * 16; g.fillStyle = '#8a8d90'; g.fillRect(0, y + 2, N, 7); g.fillStyle = '#c4c7c9'; g.fillRect(0, y + 2, N, 2); g.fillStyle = '#4c4f53'; g.fillRect(0, y + 8, N, 2); } for (let i = 0; i < 6; i++) { const x = i * 42.67; g.fillStyle = '#9da0a3'; g.fillRect(x + 4, 0, 8, N); g.fillStyle = '#5a5d61'; g.fillRect(x + 11, 0, 2, N); } return c; },
    // źdźbła słomy na brzegach stogu
    slomka: () => { const c = pl(), g = c.getContext('2d'); g.clearRect(0, 0, N, N); for (let i = 0; i < 260; i++) { const x = los() * N, a = (los() - 0.5) * 1.1, L = 60 + los() * 150, v = 0.6 + los() * 0.5; g.strokeStyle = rgb(196, 164, 92, v); g.lineWidth = 1.6 + los() * 1.8; g.beginPath(); g.moveTo(x, N); g.quadraticCurveTo(x + a * L * 0.3, N - L * 0.6, x + a * L, N - L); g.stroke(); } return c; },
    swiatlo: () => wyp('#ffffff')[0],
    flagaA: () => flaga('#1f4f96', '#173b72', '#e8c86a', 'sokol'), flagaB: () => flaga('#a8421c', '#7c2f12', '#f0d49a', 'wilk'), flagaN: () => flaga('#7a1f28', '#5a141c', '#e0c070', 'lilia'),
  };
  // rysunki na wspólnym obrazie: [x, y, szer, wys, funkcja]
  const led = (t) => (g, w, h) => { g.fillStyle = '#0a0b0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb428'; g.font = `bold ${h * 0.74}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h * 0.54, w * 0.95); g.fillStyle = 'rgba(10,11,12,.55)'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); };
  const rej = (t) => (g, w, h) => { g.fillStyle = '#e8e8e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c4aa0'; g.fillRect(0, 0, w * 0.1, h); g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); g.fillStyle = '#15171a'; g.font = `bold ${h * 0.72}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w * 0.55, h * 0.55, w * 0.84); };
  // tabliczka skrzynki z zaopatrzeniem: ciemne tło, biała ikona i napis
  const zap = (t, kol, ik) => (g, w, h) => { g.fillStyle = '#16191b'; g.fillRect(0, 0, w, h); g.strokeStyle = kol; g.lineWidth = 7; g.strokeRect(5, 5, w - 10, h - 10); g.save(); g.translate(w / 2, h * 0.4); g.scale(h / 110, h / 110); g.fillStyle = g.strokeStyle = '#f4f1e6'; g.lineWidth = 5; ik(g); g.restore(); g.fillStyle = kol; g.font = `bold ${h * 0.2}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h * 0.82); };
  const RYS = {
    puste: [2, 300, 256, 256, (g, w, h) => { g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const v = los(); g.strokeStyle = v < 0.6 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.5)'; g.lineWidth = 0.6 + los() * 1.6; const x = los() * w, y = los() * h, a = los() * 6, q = 4 + los() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke(); } for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(40,30,16,.07)'; g.beginPath(); g.arc(los() * w, los() * h, 8 + los() * 30, 0, 7); g.fill(); } }],
    z_bron: [0, 150, 256, 128, zap('BROŃ', '#f0b429', (g) => { g.beginPath(); g.moveTo(-62, -10); g.lineTo(-30, -14); g.lineTo(60, -14); g.lineTo(60, -7); g.lineTo(18, -6); g.lineTo(16, 0); g.lineTo(-8, 0); g.lineTo(-14, 18); g.lineTo(-26, 18); g.lineTo(-22, 0); g.lineTo(-34, 1); g.lineTo(-60, 12); g.fill(); })],
    z_amunicja: [256, 150, 256, 128, zap('AMUNICJA', '#6cc85e', (g) => { for (const x of [-30, 0, 30]) { g.fillRect(x - 8, -8, 16, 28); g.beginPath(); g.moveTo(x - 8, -11); g.quadraticCurveTo(x - 7, -26, x, -32); g.quadraticCurveTo(x + 7, -26, x + 8, -11); g.fill(); } })],
    z_granaty: [512, 150, 256, 128, zap('GRANATY', '#f0614c', (g) => { g.beginPath(); g.ellipse(-22, 4, 15, 19, 0, 0, 7); g.fill(); g.fillRect(-29, -26, 14, 10); g.beginPath(); g.moveTo(-16, -25); g.lineTo(0, -12); g.stroke(); g.fillRect(16, -8, 20, 32); g.fillRect(22, -24, 8, 16); g.beginPath(); g.moveTo(26, -25); g.quadraticCurveTo(38, -38, 44, -28); g.stroke(); })],
    z_kamizelka: [768, 150, 256, 128, zap('KAMIZELKA', '#62aaf2', (g) => { g.beginPath(); g.moveTo(-26, -32); g.lineTo(-13, -32); g.quadraticCurveTo(0, -14, 13, -32); g.lineTo(26, -32); g.lineTo(24, -14); g.lineTo(32, -4); g.lineTo(30, 24); g.lineTo(-30, 24); g.lineTo(-32, -4); g.lineTo(-24, -14); g.fill(); g.fillStyle = '#16191b'; for (const y of [2, 12]) g.fillRect(-24, y, 48, 3); })],
    linia: [0, 0, 512, 64, led('7  RYNEK - DWORZEC')], linia7: [512, 0, 134, 64, led('7')], tablica1: [650, 0, 180, 40, rej('SKW 0715')], tablica2: [834, 0, 180, 40, rej('SKW 0742')],
    bilet: [650, 44, 64, 98, (g, w, h) => { g.fillStyle = '#26282c'; g.fillRect(0, 0, w, h); g.fillStyle = '#58c070'; g.fillRect(8, 10, w - 16, 26); g.fillStyle = '#ddd'; g.fillRect(12, 60, w - 24, 6); }],
    zegary: [718, 44, 220, 98, (g, w, h) => { g.fillStyle = '#15171a'; g.fillRect(0, 0, w, h); for (const [x, r] of [[50, 36], [128, 36], [188, 22]]) { g.strokeStyle = '#d8dcd8'; g.lineWidth = 3; g.beginPath(); g.arc(x, 50, r, 0, 7); g.stroke(); g.strokeStyle = '#e04028'; g.beginPath(); g.moveTo(x, 50); g.lineTo(x - r * 0.6, 50 + r * 0.4); g.stroke(); for (let i = 0; i < 9; i++) { const a = 2.4 + i * 0.56; g.fillStyle = '#d8dcd8'; g.fillRect(x + Math.cos(a) * r * 0.8 - 1, 50 + Math.sin(a) * r * 0.8 - 1, 3, 3); } } }],
  };
  GRA.grafika = (n) => { const r = RYS[n]; return [(r[0] + 1) / 1024, 1 - (r[1] + r[3] - 1) / 1024, (r[0] + r[2] - 1) / 1024, 1 - (r[1] + 1) / 1024]; };
  GRA.RYSUNKI = RYS;
  // chorągiew: płótno z bordiurą, herbem i ząbkowanym dołem
  function flaga(t, c2, zl, herb) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 440); g.lineTo(192, 508); g.lineTo(128, 440); g.lineTo(64, 508); g.lineTo(0, 440); g.closePath(); g.clip(); g.fillStyle = t; g.fillRect(0, 0, 256, 512); g.fillStyle = c2; g.fillRect(0, 0, 128, 512);
    g.strokeStyle = zl; g.lineWidth = 9; g.beginPath(); g.moveTo(13, 13); g.lineTo(243, 13); g.lineTo(243, 434); g.lineTo(192, 486); g.lineTo(128, 420); g.lineTo(64, 486); g.lineTo(13, 434); g.closePath(); g.stroke(); g.lineWidth = 2.5; g.strokeRect(24, 24, 208, 40); g.fillStyle = zl; for (let i = 0; i < 6; i++) { g.save(); g.translate(45 + i * 33, 44); g.rotate(0.785); g.fillRect(-7, -7, 14, 14); g.restore(); }
    g.save(); g.translate(128, 232); const W = (p) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); };
    if (herb === 'sokol') { for (const s of [-1, 1]) { W([[s * 8, -34], [s * 44, -86], [s * 96, -98], [s * 84, -72], [s * 92, -44], [s * 74, -34], [s * 80, -6], [s * 58, -4], [s * 58, 22], [s * 36, 16], [s * 14, 34]]); } W([[-17, -48], [0, -84], [17, -48], [20, 26], [34, 92], [12, 80], [0, 100], [-12, 80], [-34, 92], [-20, 26]]); g.fillStyle = t; g.beginPath(); g.arc(-5, -58, 4, 0, 7); g.arc(5, -58, 4, 0, 7); g.fill(); }
    else if (herb === 'wilk') { W([[-70, -86], [-42, -46], [0, -58], [42, -46], [70, -86], [74, -14], [52, 26], [26, 66], [0, 92], [-26, 66], [-52, 26], [-74, -14]]); g.fillStyle = c2; W([[-46, -8], [-16, 6], [-22, 16], [-44, 6]]); W([[46, -8], [16, 6], [22, 16], [44, 6]]); W([[-15, 52], [15, 52], [0, 72]]); }
    else { W([[0, -96], [22, -46], [12, 18], [-12, 18], [-22, -46]]); for (const s of [-1, 1]) { W([[s * 14, 14], [s * 30, -34], [s * 66, -48], [s * 78, -12], [s * 56, 0], [s * 56, -18], [s * 44, -18], [s * 30, 14]]); W([[s * 6, 34], [s * 26, 78], [s * 8, 66]]); } g.fillRect(-42, 16, 84, 14); W([[-10, 30], [10, 30], [0, 88]]); }
    g.restore(); const d = g.getImageData(0, 0, 256, 512), p = d.data; for (let y = 0; y < 512; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, v = ((x ^ y) & 1 ? 1.05 : 0.93) * (0.94 + n24(x, y) * 0.16) + (los() - 0.5) * 0.05; p[i] *= v; p[i + 1] *= v; p[i + 2] *= v; } g.putImageData(d, 0, 0); return c;
  }
  GRA.SZYLDY = [['Piekarnia', '#5a2f1c', '#f0d9a8'], ['Apteka', '#1f4d3a', '#e8f0dc'], ['Kawiarnia', '#33261e', '#e6c88c'], ['Księgarnia', '#20344f', '#ecdcb4'], ['Zegarmistrz', '#2a2a2c', '#d8b45c'], ['Kwiaty', '#e6dcc4', '#3f6a3c'], ['Fryzjer', '#7a2430', '#f2e6d4'], ['Antyki', '#4a3a20', '#e8cf90'], ['Bar Mleczny', '#dfe6e6', '#2f5a86'], ['Krawiec', '#2f2838', '#d8c4e0'], ['Optyk', '#16424c', '#d8f0ee'], ['Hotel pod Sową', '#40201c', '#f0c878'], ['Sklep Kolonialny', '#3a4a24', '#ecdfae'], ['Winiarnia', '#4c1626', '#ecc8a8'], ['Szewc', '#58401f', '#f4e2b8'], ['Muzyka i Nuty', '#22283a', '#e8c070']];
  // ile metrów przypada na jeden kafel
  GRA.SKALA_TEX = { kontener: 2.6, blacha: 2, stal: 2.4, rdza: 2.4, kamien: 3, bruk: 3.4, chodnik: 3, cegla: 2.2, tynk: 4, beton: 3, asfalt: 6, deski: 2, bale: 1.7, dachowka: 2.6, gont: 2.4, trawa: 5, liscie: 1.8, igly: 2, siano: 1.6, kora: 1.6, skala: 3, metal: 2, lakier: 3, guma: 1, tkanina: 1.5, szyba: 3, woda: 5, krata: 1, slomka: 1 };
  const pam = {};
  GRA.tekstura = (n) => {
    if (pam[n]) return pam[n];
    const t = new THREE.CanvasTexture((P[n] || P.lakier)()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (pam[n] = t);
  };
  GRA.teksturaKropki = () => { // miękka kropka do cząsteczek i cieni pod postaciami
    if (pam._k) return pam._k; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (pam._k = new THREE.CanvasTexture(c));
  };
})(window);
