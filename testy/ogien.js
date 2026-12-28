// Ogień z lufy: node testy/ogien.js [bronie|jakosc|obcy|telefon|wszystko] [folder gry] [bron,bron...]
// Prawdziwa gra w przeglądarce, zegar podstawiony: klatki co około 1/60, 1/30 i 1/20 s. Po każdym strzale co najmniej jedna narysowana klatka musi mieć widoczny ogień przy wylocie lufy.
// Liczą się piksele: ta sama chwila rysowana jest drugi raz bez ognia i porównujemy okolicę wylotu. Snajperka z lunetą nie rysuje broni, więc sprawdzamy ją tylko z biodra.
// Potrzebuje pakietu playwright-core (albo jego ścieżki w PLAYWRIGHT_CORE) i Chrome'a (ścieżka w CHROME, inaczej zainstalowany w systemie).
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const [co = 'wszystko', kat = path.join(__dirname, '..'), wybor] = process.argv.slice(2), TYP = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg' }; let zle = 0;
const ok = (n, w, o) => { if (!w) zle++; console.log(`${w ? 'dobrze' : 'ŹLE   '}  ${n}${o ? ': ' + o : ''}`); }, PALNE = wybor ? wybor.split(',') : ['karabin', 'pm', 'strzelba', 'kos', 'snajperka', 'tur', 'pistolet'];
const IP = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1' };
const post = fs.readFileSync(path.join(kat, 'js/postacie.js'), 'utf8'), WYLOT = Object.fromEntries(PALNE.map((n) => [n, new RegExp(`\\b${n}: \\{ wylot: v3\\(([^)]+)\\)`).exec(post)[1].split(',').map(Number)]));

// w przeglądarce: podstawiony zegar, zamrożone boty, porównywanie pikseli
function przygotuj() {
  const g = __gra, s = g.sym, ja = g.ja, ren = g.ren, T = (window.__t = {}), pl = document.createElement('canvas'), q = pl.getContext('2d', { willReadFrequently: true }); s.faza = 'walka'; ja.ochrona = 0;
  const gracz = s._gracz.bind(s); s._gracz = (k, dt) => { if (k === ja) gracz(k, dt); }; T.strzaly = 0; const zd = s.zd.bind(s); s.zd = (t, o) => { if (t === 'strzal') T.strzaly++; return zd(t, o); };
  let los = 7; const R = () => ((los = (los * 16807) % 2147483647) / 2147483647); let czas = performance.now() + 1000;
  let y = 0, naj = 0; for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, h = s.swiat.promien({ x: ja.x, y: ja.y + 1.5, z: ja.z }, GRA.kierunek(a, 0), 60, 'kule'), d = h ? h.t : 60; if (d > naj) { naj = d; y = a; } }
  T.klatka = (dt) => { s.licznik = 99; s.dlRundy = 99; ja.hp = 100; g.wej.yaw = y; g.wej.pitch = T.pitch || 0; czas += dt * 1000; window.__petla(czas); };
  const V = new THREE.Vector3(); let x0 = 0, y0 = 0, bok = 0;
  const wytnij = () => { const c = ren.domElement; q.clearRect(0, 0, bok, bok); q.drawImage(c, x0, y0, bok, bok, 0, 0, bok, bok); return q.getImageData(0, 0, bok, bok).data; };
  // ile pikseli przy punkcie p (układ kamery k) zmienia się po zgaszeniu ognia; wynik na ekran o wysokości 360
  T.porownaj = (p, k, prom, zgas) => {
    const c = ren.domElement, sk = GRA.TEL ? g.skala : 1, w = c.width * sk, h = c.height * sk; /* telefon przy słabszej płynności rysuje w lewym dolnym rogu płótna */ V.set(...p).project(k); bok = Math.max(8, Math.round(h * prom * 2)); pl.width !== bok && (pl.width = pl.height = bok); x0 = Math.round((V.x * 0.5 + 0.5) * w - bok / 2); y0 = Math.round(c.height - h + (0.5 - V.y * 0.5) * h - bok / 2);
    const a = wytnij(), oddaj = zgas(); T.jeszczeRaz(); const b = wytnij(); oddaj(); let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] - b[i] + a[i + 1] - b[i + 1] + a[i + 2] - b[i + 2] > 60) n++; return Math.round((n * 360 * 360) / (h * h));
  };
  T.jeszczeRaz = () => { ren.render = ren0; if (GRA.TEL) { ren.clear(); ren.render(g.scena, g.kam); if (ja.zywy) { ren.clearDepth(); ren.render(g.rece.sc, g.rece.kam); } } else window.__petla(czas); }; const ren0 = ren.render; // telefon rysuje prosto na ekran; komputer: ta sama chwila, zero upływu czasu
  T.seria = (n, cel, dt, ile, wylot, zbierz) => {
    const B = GRA.BRONIE[n], A = ja.ammo[n]; ja.bron = n; ja.zmiana = 0; ja.przel = 0; ja.nast = 0; g.wej.lpm = false; g.wej.ppm = cel; for (let i = 0; i < Math.ceil(0.7 / dt); i++) { A.mag = B.magazynek; T.klatka(dt); }
    const wid = [], obraz = []; let czeka = false, naj = 0, bez = 0, klatek = 0;
    while (wid.length < ile && klatek++ < 4000) {
      A.mag = B.magazynek; ja.przel = 0; if (ja.nast > 0.2) ja.nast = 0.2; const byl = T.strzaly; g.wej.lpm = B.auto || klatek % 2 === 0; T.klatka(dt * (0.93 + 0.14 * R()));
      if (T.strzaly > byl) { if (czeka) { wid.push(naj); if (naj < 25) bez++; } czeka = true; naj = 0; if (zbierz) T.foto = ren.domElement.toDataURL('image/jpeg', 0.92); }
      if (czeka && naj < 25) { const m = g.rece.m[n], p = new THREE.Vector3(...wylot).applyMatrix4(m.matrix).toArray(); naj = Math.max(naj, T.porownaj(p, g.rece.kam, 0.10, () => { const o = g.rece.ogien.material; o.opacity = 0; return () => { o.opacity = 1; }; })); }
    }
    g.wej.lpm = false; return { strzalow: wid.length, bez, min: Math.min(...wid), sr: Math.round(wid.reduce((a, b) => a + b, 0) / wid.length) };
  };
  // strzały innego żołnierza widziane z około 15 m
  T.obcy = (dt, ile) => {
    const b = s.gracze.find((k) => k !== ja && k.druzyna !== ja.druzyna), d = GRA.kierunek(y, 0), l = Math.min(15, naj - 2); b.x = ja.x + d.x * l; b.z = ja.z + d.z * l; b.y = ja.y; b.bron = 'karabin'; b.zywy = true; b.hp = 100; b.tarcza = null; b.yaw = y + Math.PI + 0.35; b.pitch = 0; for (const k of s.gracze) if (k !== ja && k !== b) { k.x = ja.x - d.x * 9; k.z = ja.z - d.z * 9; } g.wej.ppm = false; ja.bron = 'pistolet'; if (g.dot) g.dot.auto = false; /* telefon sam strzelałby do wroga na celowniku */ for (let i = 0; i < 20; i++) T.klatka(dt);
    const wid = []; let bez = 0; for (let i = 0; i < ile; i++) {
      let naj = 0; b.ammo.karabin.mag = 30; s._strzel(b, GRA.BRONIE.karabin, b.ammo.karabin); const kon = Math.ceil(0.25 / dt); for (let j = 0; j < kon; j++) { T.klatka(dt * (0.93 + 0.14 * R())); if (naj >= 6) continue; const w = g.post[b.id].wylot, E = window.__efe; naj = Math.max(naj, T.porownaj([w.x, w.y, w.z], g.kam, 0.05, () => { const st = E.d.map((q) => q.a); for (const q of E.d) q.a = 0; if (GRA.TEL) { const k = E.k.slice(); for (let i = 3; i < E.k.length; i += 4) E.k[i] = 0; E.geo.attributes.kolor.needsUpdate = true; return () => { E.k.set(k); E.d.forEach((q, i) => { q.a = st[i]; }); E.geo.attributes.kolor.needsUpdate = true; }; } return () => E.d.forEach((q, i) => { q.a = st[i]; }); })); }
      wid.push(naj); if (naj < 6) bez++; } return { strzalow: wid.length, bez, min: Math.min(...wid), sr: Math.round(wid.reduce((a, b) => a + b, 0) / wid.length) };
  };
}
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(kat, p), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYP[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : d); }); }); await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const prz = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
  const gra = async (jakosc, tel, pogoda) => {
    const k = await prz.newContext(tel ? IP : { viewport: { width: 640, height: 360 } }), p = await k.newPage(); p.bledy = []; p.on('pageerror', (e) => p.bledy.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') p.bledy.push(m.text().slice(0, 300)); });
    await p.addInitScript((u) => { localStorage.setItem('druzyny-3na3-ustawienia', JSON.stringify(u)); const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (f.name === 'petla' ? ((window.__petla = f), window.__stop ? 0 : r(f)) : r(f)); }, { wersja: 3, propozycja: 1, lekcja: 1, samouczek: 1, muzyka: 0, glosy: 'nie', mapa: 'zamek', tryb: 'eliminacja', jakosc, pogoda: pogoda || 'dzien', grafikaT: 'zwykla' });
    await p.goto(`http://127.0.0.1:${srv.address().port}/?x`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__gra); await p.evaluate(() => { const c = GRA.Efekty.prototype.cz; GRA.Efekty.prototype.cz = function (...a) { window.__efe = this; return c.apply(this, a); }; __gra.graj(); });
    await p.waitForFunction(() => __gra.stan === 'gra' && __gra.ja && __gra.klatki > 3, null, { timeout: 60000 }); await p.evaluate(() => { window.__stop = 1; }); await p.waitForTimeout(150); await p.evaluate(przygotuj); return p;
  };
  const wypisz = (n, r, prog) => ok(n, r.strzalow >= 30 && r.bez === 0, `${r.strzalow} strzałów, bez ognia ${r.bez}, pikseli ognia najmniej ${r.min}, średnio ${r.sr}`), KL = [60, 30, 20];
  const seria = async (p, op, n, cel, f) => { const r = await p.evaluate(([n, cel, f, w, z]) => ({ r: __t.seria(n, cel, 1 / f, 30, w, z), foto: __t.foto }), [n, cel, f, WYLOT[n], !!process.env.ZDJECIA]); wypisz(`${op}${n}, ${cel ? 'celowanie' : 'z biodra'}, ${f} kl./s`, r.r); if (process.env.ZDJECIA) { fs.mkdirSync(process.env.ZDJECIA, { recursive: true }); fs.writeFileSync(path.join(process.env.ZDJECIA, `${op.replace(/\W+/g, '')}${n}-${cel ? 'cel' : 'biodro'}-${f}.jpg`), Buffer.from(r.foto.split(',')[1], 'base64')); } };
  const koniec = async (p, n) => { ok(`${n}: gra bez błędów`, !p.bledy.length, [...new Set(p.bledy)].join(' | ').slice(0, 400)); await p.context().close(); };
  if (co === 'bronie' || co === 'wszystko') { const p = await gra('niska'); for (const n of PALNE) for (const cel of n === 'snajperka' ? [false] : [false, true]) for (const f of KL) await seria(p, '', n, cel, f); await koniec(p, 'bronie'); }
  for (const [j, tel, op] of [['srednia', 0, 'Średnia: '], ['wysoka', 0, 'Wysoka: '], ['ultra', 0, 'Ultra: '], ['srednia', 1, 'telefon: ']]) if (co === 'wszystko' || co === (tel ? 'telefon' : 'jakosc')) { const p = await gra(j, tel); for (const n of ['karabin', 'pistolet']) for (const cel of [false, true]) await seria(p, op, n, cel, 20); await koniec(p, op.replace(': ', '')); }
  for (const [tel, pog, op] of [[0, 'dzien', 'dzień'], [0, 'zlota', 'złota godzina'], [1, 'dzien', 'telefon']]) if (co === 'wszystko' || co === (tel ? 'telefon' : 'obcy')) { const p = await gra('niska', tel, pog); for (const f of [...KL, 12]) wypisz(`strzał innego żołnierza, ${op}, ${f} kl./s`, await p.evaluate((f) => __t.obcy(1 / f, 30), f)); await koniec(p, op); }
  await prz.close(); srv.close(); console.log(zle ? `ŹLE: ${zle}` : 'OK'); process.exit(zle ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
