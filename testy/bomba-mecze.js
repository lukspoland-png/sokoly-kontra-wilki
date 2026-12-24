// Mecze botów w trybie z bombą: node testy/bomba-mecze.js [mapa] [liczba meczów] [poziom] [ziarno] [dzien|noc|deszcz]
// Pokazuje, kto wygrywa (drużyna i rola), czym kończą się rundy i czy boty nie utykają.
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), f);
const mapa = process.argv[2] || 'zamek', ile = +(process.argv[3] || 6), poziom = process.argv[4] || 'normalny', ZI = +(process.argv[5] || 100), pogoda = process.argv[6] || 'dzien';
let naw = null, zac = 0, nies = 0, rundy = 0, czas = 0, podl = 0, bez = 0, zm = 0; const dr = { A: 0, B: 0 }, rola = { atak: 0, obrona: 0 }, pow = {}, gdzie = {}, miejsca = {}, tPodl = [], koncowki = {};
for (let nr = 0; nr < ile; nr++) {
  const s = new GRA.Symulacja({ mapa, pogoda, tryb: 'bomba', ziarno: ZI + nr * 17, gracze: [0, 1, 2, 3, 4, 5].map((i) => ({ nazwa: 'Bot' + i, druzyna: i < 3 ? 'A' : 'B', bot: true })) }), b = new GRA.Boty(s, poziom, naw), st = {}; naw = b.naw; let koniec = 0, pocz = 0;
  while (s.faza !== 'mecz' && s.czas < 4000) {
    b.krok(GRA.KROK); s.krok(); const z = s.zdarzenia; s.zdarzenia = []; b.zdarzenia(z);
    for (const e of z) {
      if (e.typ === 'start') pocz = s.czas; if (e.typ === 'podlozona') { podl++; gdzie[e.nr] = (gdzie[e.nr] || 0) + 1; tPodl.push(s.czas - pocz); }
      if (e.typ === 'koniecRundy') { rundy++; if (!e.kto) bez++; else rola[e.kto === s.atak ? 'atak' : 'obrona']++; const k = (e.kto === s.atak ? 'atak: ' : 'obrona: ') + e.powod; pow[k] = (pow[k] || 0) + 1; czas += s.czas - pocz; }
      if (e.typ === 'runda') { if (e.zmiana) zm++; for (const k in st) delete st[k]; }
    }
    if (s.faza === 'walka') for (const B of b.lista) { const g = B.g; if (!g.zywy) { delete st[g.id]; continue; } const q = st[g.id] || (st[g.id] = { x: g.x, z: g.z, y: g.y, t: 0 }), idzie = B.droga && B.czekaj <= 0 && !B.cel && !B.rzutPlan && !g.robi && Math.hypot(g.rozkaz.przod, g.rozkaz.bok) > 0.1; if (Math.hypot(g.x - q.x, g.z - q.z) + Math.abs(g.y - q.y) > 0.8) { q.x = g.x; q.z = g.z; q.y = g.y; q.t = 0; } else if (idzie) { q.t += GRA.KROK; if (q.t > 4) { zac++; q.t = -1e9; const k = `${Math.round(g.x)},${g.y.toFixed(1)},${Math.round(g.z)}`; miejsca[k] = (miejsca[k] || 0) + 1; } } }
  }
  if (s.faza !== 'mecz') nies++; else dr[s.wynik.A > s.wynik.B ? 'A' : 'B']++;
}
const pr = (a, b) => Math.round((100 * a) / Math.max(1, a + b)) + '%'; tPodl.sort((a, b) => a - b);
console.log(`${mapa}${pogoda === 'dzien' ? '' : ' ' + pogoda} (${poziom}), mecze ${ile}: drużyny A ${dr.A} / B ${dr.B}, rundy ${rundy}: atak ${rola.atak} (${pr(rola.atak, rola.obrona)}) / obrona ${rola.obrona}; podłożona w ${podl} (${pr(podl, rundy - podl)}), miejsca ${JSON.stringify(gdzie)}, zwykle po ${Math.round(tPodl[tPodl.length >> 1] || 0)} s\n  ${JSON.stringify(pow)}\n  średnia runda ${Math.round(czas / rundy)} s, zmiany stron ${zm}, zacięcia ${zac} ${JSON.stringify(miejsca)}, niedokończone ${nies}, bez rozstrzygnięcia ${bez}`);
if (nies || bez || zac > rundy * 0.1 || zm < ile) { console.log('  NIE PRZESZŁO'); process.exit(1); } console.log('  OK');
