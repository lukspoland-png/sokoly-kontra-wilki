// Różni żołnierze, te same szanse: node testy/zolnierze.js
// 1) w drużynie każdy wygląda inaczej, 2) wygląd zależy tylko od miejsca w drużynie, więc nie zmienia się w meczu,
// 3) strefy trafień są identyczne dla wszystkich sześciu postaci, 4) każda głowa ma komplet danych (twarz, oczy, miny).
const fs = require('fs'), vm = require('vm'), path = require('path'), K = path.join(__dirname, '..'); let zle = 0;
const ok = (n, w, o) => { if (!w) zle++; console.log(`${w ? 'dobrze' : 'ŹLE   '}  ${n}${o ? ': ' + o : ''}`); };
globalThis.window = globalThis; for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) vm.runInThisContext(fs.readFileSync(path.join(K, 'js', f + '.js'), 'utf8'), f);
GRA.zasoby = { dane: {}, geo() {}, tex() {} }; vm.runInThisContext(fs.readFileSync(path.join(K, 'js/glowy.js'), 'utf8'), 'glowy'); let G = null; globalThis.GRA_DANE = (n, d) => { G = d; }; vm.runInThisContext(fs.readFileSync(path.join(K, 'dane/glowy.js'), 'utf8'), 'dane');
const W = GRA.WYGLAD, wsz = [...W.A, ...W.B], rozne = (L, f) => new Set(L.map((x) => JSON.stringify(f(x)))).size;
ok('sześć różnych twarzy', rozne(wsz, (w) => w.id) === 6 && wsz.every((w) => G.os[w.id]), wsz.map((w) => w.id).join(' '));
for (const d of ['A', 'B']) { ok(`drużyna ${d}: inne nakrycie, wyposażenie, sylwetka i odcień`, rozne(W[d], (w) => w.opis) === 3 && rozne(W[d], (w) => w.grub) === 3 && rozne(W[d], (w) => w.bar) === 3 && rozne(W[d], (w) => w.bez) >= 3); console.log('        ' + W[d].map((w) => w.opis).join(' | ')); }
ok('sylwetki różnią się tylko trochę', wsz.every((w) => Math.abs(w.grub) <= 0.08));
ok('każda głowa: trzy poziomy szczegółów i oczy', wsz.every((w) => { const o = G.os[w.id]; return Object.keys(o.l).length === 3 && o.okL && o.okP; }));
// miejsce w drużynie nie zmienia się przez cały mecz, także po zamianie stron
const s = new GRA.Symulacja({ mapa: 'zamek', tryb: 'bomba', ziarno: 5, doWygranej: 3, gracze: [0, 1, 2, 3, 4, 5].map((i) => ({ nazwa: 'B' + i, druzyna: i < 3 ? 'A' : 'B', bot: true })) }), b = new GRA.Boty(s, 'normalny'), wyg = () => s.gracze.map((g, i) => W[g.druzyna][s.gracze.slice(0, i).filter((q) => q.druzyna === g.druzyna).length].id).join(' '), w0 = wyg(); let stale = true, rund = 0, zmian = 0;
while (s.faza !== 'mecz' && s.czas < 2500) { b.krok(GRA.KROK); s.krok(); const z = s.zdarzenia; s.zdarzenia = []; b.zdarzenia(z); for (const e of z) if (e.typ === 'runda') { rund++; if (e.zmiana) zmian++; if (wyg() !== w0) stale = false; } }
ok('ten sam żołnierz wygląda tak samo cały mecz', stale && rund > 1 && zmian === 1, `${rund} nowych rund, zamian stron ${zmian}, ${w0}`);
// siatka strzałów z trzech odległości w każdą postać: stojącą i kucającą
const strefy = (g, kuc) => { const L = []; Object.assign(g, { x: 0, y: 0, z: 0, h: kuc ? 1.25 : s.gracze[0].h0 || 1.8, zywy: true }); for (const d of [4, 12, 30]) for (let y = 0.05; y < 2.1; y += 0.05) for (let x = -0.5; x <= 0.5; x += 0.05) { const o = { x: 0, y: 1.6, z: d }, v = { x: x, y: y - 1.6, z: -d }, l = Math.hypot(v.x, v.y, v.z), h = s._trafPostac(o, { x: v.x / l, y: v.y / l, z: v.z / l }, g, 120, 0); L.push(h ? h.strefa[0] : '.'); } return L.join(''); };
for (const kuc of [false, true]) { const L = s.gracze.map((g) => strefy(g, kuc)), n = (k) => L[0].split(k).length - 1; ok(`${kuc ? 'kucając' : 'stojąc'}: te same strefy u wszystkich sześciu`, rozne(L, (x) => x) === 1 && n('g') > 0 && n('t') > 0 && n('n') > 0, `z ${L[0].length} strzałów głowa ${n('g')}, tułów ${n('t')}, nogi ${n('n')}`); }
console.log(zle ? `ŹLE: ${zle}` : 'OK'); process.exit(zle ? 1 : 0);
