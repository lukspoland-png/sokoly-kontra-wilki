// Test bez przeglądarki: node testy/mecz-botow.js [zamek|las|miasto] [latwy|normalny|trudny] [dzien|noc|deszcz] [eliminacja|bomba]
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) if (fs.existsSync(path.join(__dirname, '../js', f + '.js'))) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), f);
const s = new GRA.Symulacja({ mapa: process.argv[2] || 'zamek', pogoda: process.argv[4], tryb: process.argv[5] || 'eliminacja', gracze: [0, 1, 2, 3, 4, 5].map((i) => ({ nazwa: 'Bot' + i, druzyna: i < 3 ? 'A' : 'B', bot: true })) });
const b = new GRA.Boty(s, process.argv[3] || 'normalny'), n = {};
while (s.faza !== 'mecz' && s.czas < 3000) { b.krok(GRA.KROK); s.krok(); const z = s.zdarzenia; s.zdarzenia = []; b.zdarzenia(z); for (const e of z) n[e.typ] = (n[e.typ] || 0) + 1; }
console.log(s.mapa.id, s.mapa.pogoda, s.tryb, 'wynik', s.wynik, 'rund', s.runda, 'czas gry', Math.round(s.czas) + ' s\n', n);
if (s.faza !== 'mecz' || !n.smierc) process.exit(1);
