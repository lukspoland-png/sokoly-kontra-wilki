// Zniszczenia bez przeglądarki: node testy/zniszczenia.js mapa [mecze] [poziom]
// 1) po zburzeniu wszystkiego nikt nie może utknąć ani wypaść, 2) nowa runda odtwarza mapę co do bryły, 3) mecze botów kończą się przy ciągłym ostrzale mapy.
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), f);
const nazwa = process.argv[2] || 'zamek', ile = +(process.argv[3] || 1), poziom = process.argv[4] || 'normalny'; let zle = 0; const blad = (...a) => { zle++; console.log('  ŹLE:', ...a); };
const nowa = (z) => new GRA.Symulacja({ mapa: nazwa, doWygranej: 3, ziarno: z, gracze: ['A', 'A', 'A', 'B', 'B', 'B'].map((d, i) => ({ nazwa: 'g' + i, druzyna: d, bot: true })) });
const s = nowa(5), w = s.swiat, m = s.mapa, naw = new GRA.Nawigacja(w, m.granice), N = m.grupy.length, slad = () => [w.ruch.length, w.kule.length, w.wzrok.length, [...w.kosz.values()].reduce((a, t) => a + t.length, 0), naw.w.length, naw.ile, naw.w.reduce((a, n) => a + n.s.length * (n.i + 1) + n.kara, 0).toFixed(3)].join('/');
const p0 = slad(), licz = {}; for (const g of m.grupy) licz[g.typ] = (licz[g.typ] || 0) + 1;
console.log(`${nazwa}: do zburzenia ${N} (${JSON.stringify(licz)}), szyb ${m.szyby.length}, węzłów ${naw.w.length}, w obiegu ${naw.ile}`);
if (m.szyby.some((q) => q.b.kr !== undefined)) blad('szyba w kruchej grupie');
for (const g of m.grupy) if (!g.b.length) blad('pusta grupa', g.id, g.typ);
for (const k of m.zapasy) for (const g of m.grupy) for (const b of g.b) if (k.x > b.x0 && k.x < b.x1 && k.z > b.z0 && k.z < b.z1 && Math.abs(b.y1 - k.y) < 0.1) blad('skrzynka z zaopatrzeniem stoi na kruchym', k.typ, k.x, k.z);
// uczciwość: tyle samo zniszczalnych rzeczy po obu stronach
const poz = (g) => (g.x0 + g.x1) / 2, L = m.grupy.filter((g) => poz(g) < -5).length, P = m.grupy.filter((g) => poz(g) > 5).length; // środek mapy (wspólny) się nie liczy
 if (L !== P) blad('nierówne połowy', L, P);
// pułapki: miejsca, do których da się dojść (albo spaść), a nie da się wrócić
const pulapki = () => { const v = new Uint8Array(naw.w.length), st = naw.dobre.map((n) => n.i); for (const i of st) v[i] = 1; const zle_ = []; while (st.length) { const n = naw.w[st.pop()]; for (let k = 0; k < n.s.length; k += 2) { const q = n.s[k]; if (!v[q.i]) { v[q.i] = 1; st.push(q.i); if (!naw.ok[q.i]) zle_.push(q); } } } return zle_; };
const klucz = (n) => `${n.x}|${n.z}|${n.y.toFixed(1)}`, przed = new Set(pulapki().map(klucz));
const spr = (co) => { const t = pulapki().filter((n) => !przed.has(klucz(n))); if (t.length) blad(co, 'nowe pułapki', t.length, t.slice(0, 4).map(klucz).join('  ')); for (const q of m.punkty) { const n = naw.najblizszy({ x: q[0], y: q[1], z: q[2] }, 3); if (!n || Math.hypot(n.x - q[0], n.z - q[2]) > 2 || Math.abs(n.y - q[1]) > 1.2) blad(co, 'punkt nieosiągalny', q.map((v) => +v.toFixed(1)).join(' ')); } };
const los = GRA.losowy(9); let maxT = 0, maxS = 0; const burz = (id) => { if (w.zburzone.has(id)) return; w.zburz(id); while (w.zmiany.length) { const t = process.hrtime.bigint(); naw.przebuduj(w.zmiany.shift()); naw.pracuj(1e9); maxT = Math.max(maxT, Number(process.hrtime.bigint() - t) / 1e6); } }, sp = () => { const t = process.hrtime.bigint(); naw._spojne(); maxS = Math.max(maxS, Number(process.hrtime.bigint() - t) / 1e6); }, wroc = () => { w.odbuduj(); w.zmiany.length = 0; naw.odtworz(); };
for (let k = 0; k < 6; k++) { for (let i = 0; i < N; i++) if (k === 0 || los() < 0.35) burz(i); if (k === 0) for (let i = 0; i < m.szyby.length; i++) w.stlucz(i); sp(); spr(k ? 'losowe ' + k : 'wszystko'); if (k === 0) console.log(`  po zburzeniu wszystkiego w obiegu ${naw.ile} węzłów`); wroc(); if (slad() !== p0) blad('reset nie odtworzył mapy', slad(), p0); }
console.log(`  przeliczenie jednego miejsca do ${maxT.toFixed(1)} ms, spójności do ${maxS.toFixed(1)} ms`);
// mecze z dodatkowymi wybuchami w losowych miejscach przy zniszczalnych rzeczach
for (let k = 0; k < ile; k++) {
  const y = nowa(100 + k), b = new GRA.Boty(y, poziom), G = m.granice; let zb = 0, sz = 0, rund = 0, zac = 0, poza = 0, t = 0; const st = y.gracze.map(() => ({ x: 0, z: 0, t: 0 }));
  for (; y.faza !== 'mecz' && t < 60 * 60 * 30; t++) {
    b.krok(GRA.KROK); y.krok(); const z = y.zdarzenia; y.zdarzenia = []; b.zdarzenia(z); for (const q of z) { if (q.typ === 'zniszczenie') zb++; if (q.typ === 'szklo') sz++; if (q.typ === 'runda') { rund++; if (y.swiat.zburzone.size || y.swiat.stluczone.size) blad('runda zaczęta na zburzonej mapie'); } }
    if (y.faza === 'walka' && t % 90 === 0) { const g = y.mapa.grupy[(y.los() * y.mapa.grupy.length) | 0]; y._niszcz({ x: g.x0 - 0.3, y: g.y0 + 0.3, z: (g.z0 + g.z1) / 2 }); }
    if (t % 60 === 0) y.gracze.forEach((g, i) => { if (!g.zywy) return; if (g.y < (y.mapa.dno || 0) - 0.1 || g.x < G.x0 - 3.5 || g.x > G.x1 + 3.5 || g.z < G.z0 - 3.5 || g.z > G.z1 + 3.5) { poza++; } if (Math.hypot(g.x - st[i].x, g.z - st[i].z) < 0.3) { if (++st[i].t === 25) { zac++; console.log('  stoi 25 s:', g.x.toFixed(1), g.y.toFixed(1), g.z.toFixed(1), y.faza); } } else st[i] = { x: g.x, z: g.z, t: 0 }; });
  }
  if (y.faza !== 'mecz') blad('mecz się nie skończył'); if (poza) blad('poza mapą', poza); if (zac) blad('zacięcia', zac);
  console.log(`  mecz ${k + 1}: rund ${rund}, wynik ${y.wynik.A}:${y.wynik.B}, zburzonych rzeczy ${zb}, szyb ${sz}, zacięć ${zac}, poza mapą ${poza}`);
}
console.log(zle ? `  BŁĘDÓW: ${zle}` : '  OK'); process.exitCode = zle ? 1 : 0;
