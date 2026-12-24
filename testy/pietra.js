// Jak często boty bywają na piętrach, dachach, w podziemiach i w ładowni: node testy/pietra.js [mapa] [mecze] [poziom] [katalog innej wersji gry]
const fs = require('fs'), vm = require('vm'), path = require('path'), K = process.argv[5] || path.join(__dirname, '..');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) if (fs.existsSync(path.join(K, 'js', f + '.js'))) vm.runInThisContext(fs.readFileSync(path.join(K, 'js', f + '.js'), 'utf8'), f);
const nazwa = process.argv[2] || 'zamek', ile = +(process.argv[3] || 4), poziom = process.argv[4] || 'latwy';
const MIEJSCA = {
  zamek: { 'mury, dachy, taras': (g) => g.y >= 3.5 && g.y < 7, 'szczyt baszty': (g) => g.y >= 7, lochy: (g) => g.y < -2.5 },
  las: { ambony: (g, m) => g.y - m.teren(g.x, g.z) > 2, jar: (g) => g.y < -1 && Math.abs(g.x) > 9 },
  miasto: { piętra: (g) => g.y >= 3 && g.y < 6, dach: (g) => g.y >= 6, 'przejście podziemne': (g) => g.y < -2.5 },
  port: { 'kontenery, antresola, dach biura': (g) => g.y >= 2.3 && g.z > -16, 'pokład i nadbudówki statku': (g) => g.y >= 1.4 && g.z < -17, ładownia: (g) => g.y < -1 && g.y > -1.7 && g.z < -18.3 && Math.abs(g.x) < 14 },
  lotnisko: { 'poczekalnia i dachy': (g) => g.y >= 3.4 && g.z < -10, 'samolot, skrzydła, rękaw': (g) => g.y >= 2 && g.z >= -10 && Math.abs(g.x) < 18, 'piętra hangarów': (g) => g.y >= 2.3 && g.z >= -10 && Math.abs(g.x) >= 18 },
  stacja: { 'piętra i dachy dworca': (g) => g.y >= 3.4 && g.z < -9.5, 'kładka, nastawnia, dachy': (g) => g.y >= 3 && g.z >= -9.5, pociągi: (g) => g.y > 0.8 && g.y < 2 && g.z > -9.5, 'przejście podziemne': (g) => g.y < -2.5 },
}[nazwa];
const st = {}; for (const k in MIEJSCA) st[k] = { t: 0, wej: 0, r: 0 }; let czas = 0, rundy = 0, bot = 0, naw, A = 0, na = 0;
for (let nr = 0; nr < ile; nr++) {
  const s = new GRA.Symulacja({ mapa: nazwa, ziarno: 300 + nr * 17, gracze: [0, 1, 2, 3, 4, 5].map((i) => ({ nazwa: 'B' + i, druzyna: i < 3 ? 'A' : 'B', bot: true })) }), b = new GRA.Boty(s, poziom, s.swiat.kr ? undefined : naw); naw = b.naw; let wR = {}, w = {};
  while (s.faza !== 'mecz' && s.czas < 3000) {
    b.krok(GRA.KROK); s.krok(); const z = s.zdarzenia; s.zdarzenia = []; b.zdarzenia(z);
    for (const e of z) if (e.typ === 'koniecRundy') { rundy++; bot += 6; A += e.kto === 'A'; na += e.powod === 'czas'; for (const k in wR) st[k].r++; wR = {}; w = {}; }
    if (s.faza === 'walka') for (const g of s.gracze) if (g.zywy) { czas++; for (const k in MIEJSCA) { const id = k + g.id; if (MIEJSCA[k](g, s.mapa)) { st[k].t++; w[id] = (w[id] || 0) + 1; if (w[id] === 60) { st[k].wej++; wR[k] = 1; } } else w[id] = 0; } }
  }
}
let raz = 0; for (const k in st) raz += st[k].t;
console.log(`${nazwa} (${poziom}, ${ile} meczów, rund ${rundy}, A wygrało ${A}, na czas ${na}, śr. czas życia w rundzie ${(czas / 60 / bot).toFixed(0)} s): poza parterem ${(100 * raz / czas).toFixed(1)}% czasu`);
for (const k in st) console.log(`  ${k}: ${(100 * st[k].t / czas).toFixed(1)}% czasu, wejścia na bota i rundę ${(st[k].wej / bot).toFixed(2)}, rundy z wizytą ${Math.round((100 * st[k].r) / rundy)}%`);
