// Kontrola map bez przeglądarki: node testy/mapy.js [mapa] [liczba meczów] [poziom]
// Sprawdza, czy wszystkie punkty patrolowe są osiągalne, czy boty się nie zacinają, nie wypadają z mapy i czy mecze się kończą.
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) { const p = path.join(__dirname, '../js', f + '.js'); if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), f); }
const nazwa = process.argv[2] || 'zamek', ile = +(process.argv[3] || 4), poziom = process.argv[4] || 'normalny';
const mapa = GRA.MAPY[nazwa](), G = mapa.granice, t0 = Date.now(), naw = new GRA.Nawigacja(new GRA.Swiat(mapa), G); let zle = 0;
console.log(`${nazwa}: brył ${mapa.bryly.length}, kształtów ${mapa.ksztalty.length}, węzłów ${naw.w.length}, połączonych ${naw.ile} (${Math.round((100 * naw.ile) / naw.w.length)}%), nawigacja ${Date.now() - t0} ms`);
for (const q of mapa.punkty) { const n = naw.najblizszy({ x: q[0], y: q[1], z: q[2] }, 3); if (!n || Math.hypot(n.x - q[0], n.z - q[2]) > 1.6 || Math.abs(n.y - q[1]) > 0.7) { zle++; console.log('  PUNKT NIEOSIĄGALNY', q, n && [n.x, +n.y.toFixed(2), n.z]); } }
for (const d of ['A', 'B']) for (const s of mapa.starty[d]) { const n = naw.najblizszy({ x: s[0], y: 0.5, z: s[1] }, 2); if (!n) { zle++; console.log('  START ZŁY', d, s); } }
// ile naprawdę różnych tras między bazami: po każdej trasie jej środek robi się bardzo drogi
{ const a = mapa.starty.A[1], b = mapa.starty.B[1], uz = [], dl = []; for (let i = 0; i < 6; i++) { const t = naw.droga({ x: a[0], y: 0.5, z: a[1] }, { x: b[0], y: 0.5, z: b[1] }, (m) => (uz.some((q) => Math.abs(q.y - m.y) < 1.5 && Math.hypot(q.x - m.x, q.z - m.z) < 3) ? 60 : 0)); if (!t) break; let L = 0, wsp = 0, n = 0; const p = []; for (let k = 1; k < t.length; k++) { const l = Math.hypot(t[k].x - t[k - 1].x, t[k].z - t[k - 1].z); L += l; for (let s = 0; s < l; s += 1) { const f = s / l, q = { x: GRA.lerp(t[k - 1].x, t[k].x, f), y: GRA.lerp(t[k - 1].y, t[k].y, f), z: GRA.lerp(t[k - 1].z, t[k].z, f) }; if (Math.abs(q.x) < Math.abs(a[0]) - 12) { n++; if (uz.some((w) => Math.abs(w.y - q.y) < 1.5 && Math.hypot(w.x - q.x, w.z - q.z) < 2)) wsp++; p.push(q); } } } if (wsp / n > 0.3) break; uz.push(...p); dl.push(Math.round(L)); } console.log(`  rozłączne trasy między bazami: ${dl.length} (długości ${dl.join(', ')} m)`); if (dl.length < 3) zle++; }
let zac = 0, wyp = 0, rundy = 0, czasowe = 0, czas = 0, sm = 0, nieskonczone = 0; const wynik = { A: 0, B: 0 }, pietra = {}, bylo = new Set(), miejsca = {};
for (let nr = 0; nr < ile; nr++) {
  const s = new GRA.Symulacja({ mapa: nazwa, gracze: [0, 1, 2, 3, 4, 5].map((i) => ({ nazwa: 'Bot' + i, druzyna: i < 3 ? 'A' : 'B', bot: true })) }), b = new GRA.Boty(s, poziom, naw), st = {};
  while (s.faza !== 'mecz' && s.czas < 3000) {
    b.krok(GRA.KROK); s.krok(); const z = s.zdarzenia; s.zdarzenia = []; b.zdarzenia(z);
    for (const e of z) { if (e.typ === 'koniecRundy') { rundy++; if (e.powod === 'czas') czasowe++; } if (e.typ === 'smierc') sm++; if (e.typ === 'runda') for (const k in st) delete st[k]; }
    if (s.faza === 'walka') for (const B of b.lista) { const g = B.g; if (!g.zywy) { delete st[g.id]; continue; }
      if (g.y < (mapa.dno || -3) - 1 || g.x < G.x0 - 1 || g.x > G.x1 + 1 || g.z < G.z0 - 1 || g.z > G.z1 + 1) { wyp++; delete st[g.id]; }
      const q = st[g.id] || (st[g.id] = { x: g.x, z: g.z, y: g.y, t: 0 }), idzie = B.droga && B.czekaj <= 0 && !B.cel && !B.rzutPlan; if (Math.hypot(g.x - q.x, g.z - q.z) + Math.abs(g.y - q.y) > 0.8) { q.x = g.x; q.z = g.z; q.y = g.y; q.t = 0; } else if (idzie) { q.t += GRA.KROK; if (q.t > 4) { zac++; q.t = -1e9; const k = `${Math.round(g.x)},${g.y.toFixed(1)},${Math.round(g.z)}`; miejsca[k] = (miejsca[k] || 0) + 1; } }
      const p = Math.round(g.y); pietra[p] = (pietra[p] || 0) + 1; mapa.punkty.forEach((w, i) => { if (Math.hypot(w[0] - g.x, w[2] - g.z) < 3.5 && Math.abs(w[1] - g.y) < 1) bylo.add(i); }); }
  }
  if (s.faza !== 'mecz') nieskonczone++; else wynik[s.wynik.A > s.wynik.B ? 'A' : 'B']++; czas += s.czas;
}
const su = Object.values(pietra).reduce((a, c) => a + c, 0);
console.log(`  mecze ${ile} (${poziom}): wygrane A ${wynik.A} / B ${wynik.B}, niedokończone ${nieskonczone}, rund ${rundy}, na czas ${czasowe}, średnia runda ${Math.round(czas / rundy)} s, zgony ${sm}\n  zacięcia ${zac} ${JSON.stringify(miejsca)}, wypadnięcia ${wyp}\n  czas na wysokościach: ${Object.keys(pietra).sort((a, c) => a - c).map((k) => `${k} m: ${((100 * pietra[k]) / su).toFixed(1)}%`).join(', ')}\n  odwiedzone punkty ${bylo.size}/${mapa.punkty.length}${bylo.size < mapa.punkty.length ? ' brak: ' + mapa.punkty.filter((_, i) => !bylo.has(i)).map((q) => q.join('/')).join(' ') : ''}`);
if (zle || wyp || nieskonczone || zac > rundy * 0.1) { console.log('  NIE PRZESZŁO'); process.exit(1); } console.log('  OK');
