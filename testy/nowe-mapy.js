// Lotnisko i Stacja: node testy/nowe-mapy.js
// 1) na starcie gra zna tylko ich nazwy i obrazki, 2) wszystkie pliki są na miejscu, 3) każda mapa działa we wszystkich trybach i pogodach, 4) dwa miejsca na bombę, piętra, szyby, wybuchy, skrzynki, 5) zapowiedzi.
const fs = require('fs'), vm = require('vm'), path = require('path'), K = path.join(__dirname, '..'); let zle = 0;
const ok = (n, w, o) => { if (!w) zle++; console.log(`  ${w ? 'ok ' : 'ŹLE'} ${n}${o !== undefined ? ' (' + o + ')' : ''}`); }, wez = (f) => vm.runInThisContext(fs.readFileSync(path.join(K, 'js', f + '.js'), 'utf8'), f);
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty']) wez(f);
const NOWE = ['lotnisko', 'stacja'], html = fs.readFileSync(path.join(K, 'index.html'), 'utf8'), spis = fs.readFileSync(path.join(K, 'js/mapy-dalsze.js'), 'utf8'), pliki = {};
ok('w menu jest sześć map', GRA.LISTA_MAP.length === 6, GRA.LISTA_MAP.map((m) => m.nazwa).join(', '));
for (const id of NOWE) {
  pliki[id] = spis.match(new RegExp(`mapaZPliku\\('${id}'.*\\[([^\\]]*)\\]\\)`))[1].match(/[\w-]+/g);
  ok(`${id}: znana, ale jeszcze niepobrana`, GRA.znanaMapa(id) && !GRA.MAPY[id]); ok(`${id}: strona nie pobiera jej na starcie`, pliki[id].every((p) => !html.includes(p + '.js') && fs.existsSync(path.join(K, 'js', p + '.js'))), pliki[id].join(', '));
  const o = path.join(K, 'mapy', id + '.png'); ok(`${id}: obrazek do menu`, fs.existsSync(o) && fs.statSync(o).size > 3000 && fs.statSync(o).size < 60000);
}
for (const id of NOWE) for (const p of pliki[id]) wez(p);
const gr = () => [0, 1, 2, 3, 4, 5].map((i) => ({ nazwa: 'B' + i, druzyna: i < 3 ? 'A' : 'B', bot: true }));
for (const id of NOWE) {
  const m = GRA.MAPY[id](), L = GRA.LISTA_MAP.find((x) => x.id === id); ok(`${id}: ta sama nazwa w menu i na mapie`, L.nazwa === m.nazwa); ok(`${id}: szyby, ściany do zburzenia, wybuchające zbiorniki i skrzynki`, m.szyby.length > 60 && m.grupy.length > 100 && m.wybuchowe.length >= 16 && m.zapasy.length >= 8, `${m.szyby.length}, ${m.grupy.length}, ${m.wybuchowe.length}, ${m.zapasy.length}`);
  ok(`${id}: po obu stronach (poza środkiem z rękawem) tyle samo rzeczy do rozbicia i skrzynek`, [m.szyby, m.zapasy].every((T) => T.filter((q) => (q.x ?? (q.x0 + q.x1) / 2) < -10).length === T.filter((q) => (q.x ?? (q.x0 + q.x1) / 2) > 10).length));
  for (const pogoda of GRA.POGODA_MAP[id]) for (const tryb of ['bomba', 'eliminacja', 'flaga', 'noze', 'kazdy']) {
    const s = new GRA.Symulacja({ mapa: id, pogoda, tryb, ziarno: 11, gracze: gr() }), b = new GRA.Boty(s, 'latwy'), p0 = s.gracze.map((g) => [g.x, g.z]); let droga = 0, blad = '', nisko = 0;
    try { for (let i = 0; i < 60 * 25; i++) { b.krok(GRA.KROK); s.krok(); const z = s.zdarzenia; s.zdarzenia = []; b.zdarzenia(z); for (const g of s.gracze) { if (!Number.isFinite(g.x + g.y + g.z)) blad = 'pozycja'; if (g.y < m.dno - 1) nisko++; } } } catch (e) { blad = e.message; }
    s.gracze.forEach((g, i) => (droga += Math.hypot(g.x - p0[i][0], g.z - p0[i][1]))); ok(`${id} ${pogoda} ${tryb}: boty ruszają do gry i nikt nie wypada poza mapę`, !blad && !nisko && droga > 40, blad || Math.round(droga) + ' m');
  }
  const f = path.join(K, 'dane', `zapowiedzi-${id}.js`), kat = path.join(K, 'zapowiedzi', id); let d = null; if (fs.existsSync(f)) vm.runInNewContext(fs.readFileSync(f, 'utf8'), { GRA_DANE: (n, x) => (d = x) });
  const P = fs.existsSync(kat) ? fs.readdirSync(kat).filter((n) => /\.mp3$/.test(n)).sort() : []; ok(`${id}: zapowiedzi w grze są takie same jak pliki`, d && P.length >= 3 && d.l.length === P.length && P.every((n, i) => fs.readFileSync(path.join(kat, n)).toString('base64') === d.l[i]), `${P.length} szt., ${d ? Math.round(fs.statSync(f).size / 1024) : 0} KB`);
}
console.log(zle ? `Błędy: ${zle}` : 'Wszystko w porządku'); process.exit(zle ? 1 : 0);
