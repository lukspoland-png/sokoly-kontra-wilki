// Zapisane ustawienia gracza: node testy/ustawienia.js
// Uruchamia prawdziwy początek js/gra.js z podstawioną pamięcią przeglądarki: usunięta mapa, pora dnia, wybór jakości.
const fs = require('fs'), vm = require('vm'), path = require('path'), K = path.join(__dirname, '..', 'js'); let zle = 0;
const ok = (n, w, o) => { if (!w) zle++; console.log(`${w ? 'dobrze' : 'ŹLE   '}  ${n}${o ? ': ' + o : ''}`); };
for (const f of ['rdzen', 'urzadzenie', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'ekonomia', 'noz', 'bomba', 'tryby']) vm.runInThisContext(fs.readFileSync(path.join(K, f + '.js'), 'utf8'), f);
const cale = fs.readFileSync(path.join(K, 'gra.js'), 'utf8'), a = cale.indexOf("  const KLUCZ ="), b = cale.indexOf('  const Q = new URLSearchParams'); if (a < 0 || b < a) throw new Error('zmienił się początek js/gra.js');
const start = (zapis) => { const pam = { v: zapis === null ? null : JSON.stringify(zapis) }; return new Function('GRA', 'localStorage', cale.slice(a, b) + '\n return { U, AUTOJ, NOWY };')(GRA, { getItem: () => pam.v, setItem: (k, v) => { pam.v = v; } }); };
let r = start(null); ok('nowy gracz: Zamek, złota godzina, jakość do dobrania', r.NOWY && r.AUTOJ && r.U.mapa === 'zamek' && r.U.pogoda === 'zlota');
r = start({ wersja: 2, mapa: 'las', pogoda: 'dzien', jakosc: 'niska', trudnosc: 'trudny', imie: 'Ola' }); ok('zapisany Las: gra wybiera istniejącą mapę', !!GRA.MAPY[r.U.mapa], r.U.mapa);
ok('zapisana jakość, trudność i imię zostają', !r.AUTOJ && r.U.jakosc === 'niska' && r.U.trudnosc === 'trudny' && r.U.imie === 'Ola'); ok('stary zapis z dniem: raz przechodzi na złotą godzinę', r.U.pogoda === 'zlota');
ok('kto potem wybierze dzień, ma dzień', start({ wersja: 3, pogoda: 'dzien' }).U.pogoda === 'dzien'); ok('noc zostaje nocą', start({ wersja: 2, pogoda: 'noc' }).U.pogoda === 'noc');
for (const m of ['zamek', 'miasto', 'port', 'lotnisko', 'stacja']) ok(`${m}: zapisana mapa zostaje`, start({ wersja: 3, mapa: m }).U.mapa === m);
ok('na liście jest dokładnie pięć map', GRA.LISTA_MAP.length === 5 && !GRA.LISTA_MAP.some((m) => m.id === 'las'), GRA.LISTA_MAP.map((m) => m.nazwa).join(', '));
const HD = 1366 * 768; for (const [n, p, j] of [['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)', HD, 'srednia'], ['ANGLE (NVIDIA, NVIDIA GeForce MX110 Direct3D11)', HD, 'srednia'], ['Google SwiftShader', HD, 'niska'], ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11)', 1920 * 1080, null]]) { const w = GRA.jakoscKarty(n, p); ok(`karta ${n.replace(/^ANGLE \(|\)$/g, '')}`, j ? w === j : w === 'wysoka' || w === 'ultra', w); }
console.log(zle ? `ŹLE: ${zle}` : 'OK'); process.exit(zle ? 1 : 0);
