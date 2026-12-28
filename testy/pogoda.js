// Noc i deszcz: node testy/pogoda.js
// 1) dzień jest domyślny i bez zmian, 2) nocą i w deszczu ściany, przejścia i miejsca startu są te same, 3) boty widzą i słyszą gorzej, w świetle lampy i po strzale widać lepiej.
const fs = require('fs'), vm = require('vm'), path = require('path'), K = path.join(__dirname, '..'); let zle = 0;
const ok = (n, w, o) => { if (!w) zle++; console.log(`${w ? 'dobrze' : 'ŹLE   '}  ${n}${o ? ': ' + o : ''}`); };
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) vm.runInThisContext(fs.readFileSync(path.join(K, 'js', f + '.js'), 'utf8'), f);
const gr = [0, 1].map((i) => ({ nazwa: 'B' + i, druzyna: i ? 'B' : 'A', bot: true })), sym = (mapa, pogoda) => new GRA.Symulacja({ mapa, pogoda, ziarno: 3, gracze: gr });
for (const m of ['zamek', 'miasto', 'port', 'lotnisko', 'stacja']) {
  const d = sym(m); ok(`${m}: bez wyboru jest dzień`, d.mapa.pogoda === 'dzien' && GRA.zasiegWzroku(d, d.gracze[1], 80) === 80);
  for (const p of ['noc', 'deszcz']) { if (!GRA.POGODA_MAP[m].includes(p)) { ok(`${m}: ${p} niedostępna, zostaje złota godzina`, sym(m, p).mapa.pogoda === 'zlota'); continue; }
    const s = sym(m, p), br = (q) => q.mapa.bryly.map((b) => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.mat, b.kule, b.wzrok, b.ruch].join()).join(';'), g = s.gracze[1], W = GRA.POGODY[p];
    ok(`${m} ${p}: te same ściany, starty i punkty`, br(s) === br(d) && JSON.stringify(s.mapa.punkty) === JSON.stringify(d.mapa.punkty) && s.gracze.every((q, i) => q.x === d.gracze[i].x && q.z === d.gracze[i].z));
    ok(`${m} ${p}: świeci więcej lamp niż w dzień`, s.mapa.swiatla.length > d.mapa.ksztalty.filter((k) => k.typ === 'lampa' || k.typ === 'pochodnia').length - 1, s.mapa.swiatla.length + '');
    Object.assign(g, { x: 900, y: 0, z: 900, ostStrzal: -99 }); s.czas = 50; const c80 = GRA.zasiegWzroku(s, g, 80), c45 = GRA.zasiegWzroku(s, g, 45); ok(`${m} ${p}: boty widzą krócej`, c80 <= W.daleko && c45 <= 45 * W.wzrok + 1e-9 && c45 > 15, `Normalny ${c80.toFixed(0)} m, Łatwy ${c45.toFixed(0)} m`);
    g.ostStrzal = s.czas - 0.3; ok(`${m} ${p}: strzał zdradza na chwilę`, GRA.zasiegWzroku(s, g, 80) > c80); g.ostStrzal = s.czas - 2; ok(`${m} ${p}: po chwili znowu krócej`, GRA.zasiegWzroku(s, g, 80) === c80);
    if (p === 'noc') { const l = s.mapa.swiatla[0]; Object.assign(g, { x: l.x, y: l.y - 1.5, z: l.z }); const j = GRA.zasiegWzroku(s, g, 80); ok(`${m} noc: pod lampą widać dalej, ale nie jak w dzień`, j > c80 && j < 80, j.toFixed(0) + ' m'); }
    if (p === 'deszcz') ok(`${m} deszcz: kroki słychać z mniejszej odległości`, W.kroki < 1, `${(13 * W.kroki).toFixed(1)} m zamiast 13 m`); }
}
// złota godzina: na każdej mapie, te same ściany i starty, słońce nisko, boty nigdy nie widzą dalej niż w dzień, a pod słońce widzą bliżej
for (const m of ['zamek', 'miasto', 'port', 'lotnisko', 'stacja', 'poligon']) {
  ok(`${m}: złota godzina jest pierwsza na liście`, GRA.POGODA_MAP[m][0] === 'zlota'); if (m === 'poligon') continue; const d = sym(m), s = sym(m, 'zlota'), br = (q) => q.mapa.bryly.map((b) => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.mat, b.kule, b.wzrok, b.ruch].join()).join(';'), q = s.mapa.slonce, L = Math.hypot(q.x, q.y, q.z), wys = (Math.asin(q.y / L) * 180) / Math.PI, g = s.gracze[1];
  ok(`${m} złota: te same ściany i starty`, br(s) === br(d) && s.gracze.every((a, i) => a.x === d.gracze[i].x && a.z === d.gracze[i].z)); ok(`${m} złota: słońce nisko nad ziemią`, wys > 12 && wys < 30, wys.toFixed(0) + '°');
  const o = { x: 0, y: 40, z: 0 }, w = (k) => Object.assign(g, { x: o.x + Math.cos(k) * 30, y: 38.8, z: Math.sin(k) * 30, ostStrzal: -99 }), sl = Math.atan2(q.z, q.x); s.czas = 50; let naj = 0; for (let k = 0; k < 36; k++) for (const po of [80, 45]) naj = Math.max(naj, GRA.zasiegWzroku(s, w((k * Math.PI) / 18), po, o) / po); ok(`${m} złota: bot nie widzi dalej niż w dzień`, naj <= 1);
  s.swiat.widac = () => true; ok(`${m} złota: pod słońce bliżej, w drugą stronę normalnie`, GRA.zasiegWzroku(s, w(sl), 80, o) < 60 && GRA.zasiegWzroku(s, w(sl + Math.PI), 80, o) === 80, GRA.zasiegWzroku(s, w(sl), 80, o).toFixed(0) + ' m zamiast 80 m'); s.swiat.widac = () => false; ok(`${m} złota: w cieniu słońce nie razi`, GRA.zasiegWzroku(s, w(sl), 80, o) === 80);
}
// lampy: w dzień i o złotej godzinie na dworze zgaszone, w środku i pod ziemią świecą; noc i deszcz bez zmian
const ZG = { zamek: 4, miasto: 2, port: 14, lotnisko: 8, stacja: 48 };
for (const m of ['zamek', 'miasto', 'port', 'lotnisko', 'stacja']) for (const p of GRA.POGODA_MAP[m]) {
  const M = sym(m, p).mapa, L = M.ksztalty.filter((k) => k.typ === 'lampa'), z = L.filter((k) => k.zgas); if (process.env.LAMPY) console.log(m, p, z.map((k) => [k.x, k.y, k.z].map((v) => v.toFixed(1)).join('/')).join(' '));
  if (p === 'noc' || p === 'deszcz') ok(`${m} ${p}: żadna lampa nie jest zgaszona`, !M.ksztalty.some((k) => k.zgas)); else ok(`${m} ${p}: lampy na dworze zgaszone, w środku świecą`, z.length === ZG[m] && L.length > z.length && z.every((k) => k.y > 1.5), `zgaszone ${z.length}, świeci ${L.length - z.length}`);
}
// ten sam wróg 35 m przed botem: w dzień zauważony, w ciemności nie
for (const [p, ma] of [['dzien', true], ['noc', false]]) { const s = sym('miasto', p), b = new GRA.Boty(s, 'normalny'), [a, w] = s.gracze; s.faza = 'walka'; s.licznik = 99; s.mapa.swiatla = []; s.swiat.widac = () => true; Object.assign(a, { x: 0, y: 0, z: 25.5, yaw: -Math.PI / 2 }); Object.assign(w, { x: 35, y: 0, z: 25.5 }); const B = b.lista[0]; B.yaw = a.yaw; for (let i = 0; i < 6; i++) B._wzrok(0.08); ok(`Miasto ${p}: wróg 35 m dalej ${ma ? 'zauważony' : 'niewidoczny'}`, !!B.cel === ma); }
console.log(zle ? `ŹLE: ${zle}` : 'OK'); process.exit(zle ? 1 : 0);
