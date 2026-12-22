// TEKSTURY: wszystko rysowane kodem na płótnie (canvas) - żadnych cudzych plików.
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
  const zaokr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  // mur z bloków: rz rzędów, ile w rzędzie
  const mur = (rz, ile, fuga, baza, f, los2, r) => {
    const [c, g] = wyp(fuga), h = N / rz;
    for (let j = 0; j < rz; j++) { const w = N / ile, prz = j % 2 ? w / 2 : 0; for (let i = -1; i <= ile; i++) { const v = 1 - los2 / 2 + los() * los2, x = i * w + prz; if (i === ile && !prz) continue; const vv = i === -1 || i === ile - 1 ? 1 : v; g.fillStyle = rgb(baza[0], baza[1], baza[2], vv); zaokr(g, x + f / 2, j * h + f / 2, w - f, h - f, r); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(x + f / 2 + r, j * h + f / 2, w - f - r * 2, 2); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + f / 2 + r, (j + 1) * h - f / 2 - 3, w - f - r * 2, 3); } }
    return c;
  };
  const deski = (ile, baza, pion) => {
    const [c, g] = wyp(rgb(baza[0], baza[1], baza[2], 0.4)), w = N / ile;
    for (let i = 0; i < ile; i++) { const v = 0.85 + los() * 0.28; g.fillStyle = rgb(baza[0], baza[1], baza[2], v); g.fillRect(0, i * w + 1, N, w - 2.5); g.strokeStyle = 'rgba(40,20,5,.22)'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { const y = i * w + 3 + los() * (w - 7), a = los() * 6; g.beginPath(); for (let x = 0; x <= N; x += 16) g.lineTo(x, y + Math.sin((x / N) * Math.PI * 4 + a) * 1.6); g.stroke(); } const s = los() * N; g.fillStyle = 'rgba(20,10,0,.5)'; g.fillRect(s, i * w, 2, w); }
    if (!pion) return c; const d = pl(), q = d.getContext('2d'); q.translate(N, 0); q.rotate(Math.PI / 2); q.drawImage(c, 0, 0); return d;
  };
  const plamki = (baza, ile, rmin, rmax, jas) => { const [c, g] = wyp(rgb(baza[0], baza[1], baza[2], 0.72)); for (let i = 0; i < ile; i++) { const x = los() * N, y = los() * N, r = rmin + los() * (rmax - rmin), a = los() * 3; g.fillStyle = rgb(baza[0], baza[1], baza[2], 1 - jas + los() * jas * 1.7); for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -rmax || x + dx > N + rmax || y + dy < -rmax || y + dy > N + rmax) continue; g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.45, a, 0, 7); g.fill(); } } return c; };

  const P = {
    kamien: () => ziarno(mur(6, 3, '#6b655c', [176, 168, 154], 5, 0.26, 6), 0.12, 0.35),
    bruk: () => ziarno(mur(10, 9, '#4e4a43', [150, 143, 131], 5, 0.4, 8), 0.12, 0.35),
    chodnik: () => ziarno(mur(4, 4, '#77756f', [178, 175, 168], 3, 0.12, 1), 0.08, 0.2),
    cegla: () => ziarno(mur(12, 5, '#b0a698', [186, 160, 146], 4, 0.26, 1), 0.12, 0.25),
    tynk: () => { const [c, g] = wyp('#dcd8d0'); g.strokeStyle = 'rgba(90,80,70,.18)'; for (let i = 0; i < 4; i++) { let x = los() * N, y = los() * N; g.beginPath(); for (let k = 0; k < 9; k++) { g.lineTo(x, y); x += los.zakres(-10, 10); y += 9; } g.stroke(); } return ziarno(c, 0.07, 0.22); },
    beton: () => ziarno(wyp('#bdbab4')[0], 0.1, 0.25),
    asfalt: () => { const [c, g] = wyp('#6a6c70'); for (let i = 0; i < 1500; i++) { g.fillStyle = los() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.16)'; g.fillRect(los() * N, los() * N, 2, 2); } return ziarno(c, 0.14, 0.3); },
    deski: () => ziarno(deski(6, [196, 158, 112]), 0.08, 0.2),
    bale: () => { const [c, g] = wyp('#3a2a1a'); for (let i = 0; i < 5; i++) { const h = N / 5, gr = g.createLinearGradient(0, i * h, 0, (i + 1) * h); gr.addColorStop(0, '#6a4c30'); gr.addColorStop(0.35, '#c49a68'); gr.addColorStop(0.75, '#936c44'); gr.addColorStop(1, '#33220f'); g.fillStyle = gr; g.fillRect(0, i * h, N, h - 2); } return ziarno(c, 0.12, 0.3); },
    skrzynia: () => { const c = deski(6, [198, 156, 104]), g = c.getContext('2d'); g.fillStyle = '#a87f50'; for (const q of [[0, 0, N, 26], [0, N - 26, N, 26], [0, 0, 26, N], [N - 26, 0, 26, N]]) g.fillRect(...q); g.save(); g.beginPath(); g.rect(26, 26, N - 52, N - 52); g.clip(); g.translate(N / 2, N / 2); g.rotate(Math.PI / 4); g.fillRect(-N, -13, 2 * N, 26); g.strokeStyle = 'rgba(40,20,0,.5)'; g.lineWidth = 3; g.strokeRect(-N, -13, 2 * N, 26); g.restore(); g.strokeStyle = 'rgba(40,20,0,.55)'; g.lineWidth = 3; g.strokeRect(26, 26, N - 52, N - 52); g.strokeRect(1, 1, N - 2, N - 2); g.fillStyle = '#4a4038'; for (const x of [13, N - 13]) for (const y of [13, N - 13]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } return ziarno(c, 0.1, 0.2); },
    dachowka: () => { const [c, g] = wyp('#6a6058'), r = 8, w = N / 8, h = N / r; for (let j = 0; j < r; j++) for (let i = -1; i < 9; i++) { g.fillStyle = rgb(222, 214, 206, 0.8 + los() * 0.25); const x = i * w + (j % 2 ? w / 2 : 0); g.beginPath(); g.moveTo(x + 1, j * h); g.lineTo(x + w - 1, j * h); g.lineTo(x + w - 1, j * h + h * 0.6); g.quadraticCurveTo(x + w / 2, j * h + h * 1.25, x + 1, j * h + h * 0.6); g.fill(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, j * h, w, 6); } return ziarno(c, 0.1, 0.2); },
    gont: () => ziarno(mur(9, 7, '#4e4438', [205, 190, 165], 3, 0.4, 1), 0.12, 0.3),
    trawa: () => ziarno(plamki([128, 150, 82], 2600, 2, 7, 0.3), 0.14, 0.4),
    liscie: () => ziarno(plamki([170, 190, 130], 1100, 5, 13, 0.42), 0.1, 0.35),
    igly: () => ziarno(plamki([165, 195, 150], 2600, 3, 11, 0.42), 0.12, 0.3),
    siano: () => ziarno(plamki([214, 182, 96], 2600, 5, 14, 0.36), 0.12, 0.3),
    kora: () => { const [c, g] = wyp('#7a644c'); for (let i = 0; i < 150; i++) { g.strokeStyle = los() < 0.5 ? 'rgba(30,18,8,.4)' : 'rgba(190,165,130,.26)'; g.lineWidth = 1 + los() * 4; const x = los() * N, y = los() * N; g.beginPath(); g.moveTo(x, y); g.lineTo(x + los.zakres(-5, 5), y + 25 + los() * 60); g.stroke(); } return ziarno(c, 0.14, 0.35); },
    skala: () => { const [c, g] = wyp('#9c9a92'); for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(40,40,38,.3)'; g.lineWidth = 1 + los() * 2; let x = los() * N, y = los() * N; g.beginPath(); for (let k = 0; k < 6; k++) { g.lineTo(x, y); x += los.zakres(-22, 22); y += los.zakres(-6, 22); } g.stroke(); } for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(112,130,70,.22)'; g.beginPath(); g.arc(los() * N, los() * N, 6 + los() * 18, 0, 7); g.fill(); } return ziarno(c, 0.16, 0.6); },
    metal: () => { const [c, g] = wyp('#b4b8ba'); for (let i = 0; i < 240; i++) { g.fillStyle = los() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; g.fillRect(los() * N, los() * N, 40 + los() * 80, 1); } return ziarno(c, 0.06, 0.2); },
    lakier: () => ziarno(wyp('#efefef')[0], 0.03, 0.06), guma: () => ziarno(wyp('#bbbbbb')[0], 0.2, 0.1),
    tkanina: () => { const [c, g] = wyp('#e4e4e4'); for (let i = 0; i < N; i += 4) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(i, 0, 2, N); g.fillRect(0, i, N, 1); } return ziarno(c, 0.05, 0.3); },
    okno: () => { const [c, g] = wyp('#f4efe4'), gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, '#9fbccf'); gr.addColorStop(0.45, '#53697a'); gr.addColorStop(0.5, '#86a2b4'); gr.addColorStop(1, '#2e3d49'); g.fillStyle = gr; for (const q of [[14, 14, 106, 90], [136, 14, 106, 90], [14, 118, 106, 124], [136, 118, 106, 124]]) g.fillRect(...q); g.fillStyle = 'rgba(250,240,220,.35)'; g.fillRect(14, 118, 26, 124); g.fillRect(216, 118, 26, 124); return c; },
    drzwi: () => { const c = deski(5, [122, 82, 54], true), g = c.getContext('2d'); g.strokeStyle = 'rgba(20,8,0,.7)'; g.lineWidth = 5; for (const q of [[22, 18, 94, 92], [140, 18, 94, 92], [22, 130, 94, 108], [140, 130, 94, 108]]) g.strokeRect(...q); g.fillStyle = '#e0c060'; g.beginPath(); g.arc(128, 126, 8, 0, 7); g.fill(); return ziarno(c, 0.06, 0.15); },
    szyba: () => { const [c, g] = wyp('#cfe0e8'), gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#8fa9b8'); gr.addColorStop(0.5, '#dcebf2'); gr.addColorStop(1, '#6c8494'); g.fillStyle = gr; g.fillRect(0, 0, N, N); return c; },
    woda: () => { const [c, g] = wyp('#4f8a96'); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(210,240,245,${0.08 + los() * 0.2})`; g.lineWidth = 1.5; const x = los() * N, y = los() * N; for (const dx of [-N, 0]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + 20, y - 6, x + dx + 44, y); g.stroke(); } } return ziarno(c, 0.03, 0.35); },
    swiatlo: () => wyp('#ffffff')[0],
  };
  // ile metrów przypada na jeden kafel
  GRA.SKALA_TEX = { kamien: 3, bruk: 3.4, chodnik: 3, cegla: 2.2, tynk: 4, beton: 3, asfalt: 6, deski: 2, bale: 1.7, dachowka: 2.6, gont: 2.4, trawa: 5, liscie: 1.8, igly: 2, siano: 1.6, kora: 1.6, skala: 3, metal: 2, lakier: 3, guma: 1, tkanina: 1.5, szyba: 3, woda: 5 };
  const pam = {};
  GRA.tekstura = (n) => {
    if (pam[n]) return pam[n];
    const t = new THREE.CanvasTexture((P[n] || P.beton)()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (pam[n] = t);
  };
  GRA.teksturaKropki = () => { // miękka kropka do cząsteczek i cieni pod postaciami
    if (pam._k) return pam._k; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (pam._k = new THREE.CanvasTexture(c));
  };
  GRA.teksturaNieba = (n) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 270); gr.addColorStop(0, n.gora); gr.addColorStop(1, n.dol); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    const l = GRA.losowy(9), k = GRA.teksturaKropki().image; g.filter = 'none';
    for (let i = 0; i < 34 * n.chmury * 2; i++) { const x = l() * 1024, y = 60 + l() * 150, s = 0.5 + (y / 210) * 0.8; for (let q = 0; q < 14; q++) { const w = l.zakres(30, 90) * s, dx = l.zakres(-90, 90) * s, dy = l.zakres(-9, 9) * s; g.globalAlpha = 0.16; for (const o of [-1024, 0, 1024]) g.drawImage(k, x + dx + o - w, y + dy - w * 0.22, w * 2, w * 0.44); } }
    g.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
})(window);
