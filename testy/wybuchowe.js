// Test butli z gazem i gaśnic w Porcie: node testy/wybuchowe.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-miasto', 'mapa-zamek', 'mapa-port', 'mapa-las', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) { const p = path.join(__dirname, '..', 'js', f + '.js'); if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: f }); }
const GRA = globalThis.GRA; let zle = 0; const spr = (co, ok, ...x) => { console.log(ok ? '  ok ' : '  ŹLE', co, ...x); if (!ok) zle++; };
const nowa = () => { const s = new GRA.Symulacja({ mapa: 'port', doWygranej: 3, ziarno: 3, gracze: ['A', 'A', 'A', 'B', 'B', 'B'].map((d, i) => ({ nazwa: 'g' + i, druzyna: d, bot: true })) }); s.faza = 'walka'; s.licznik = 1e4; s.gracze.forEach((g, i) => { g.x = -48 + i * 0.01; g.z = 30; g.hp = 100; g.kamizelka = 0; }); return s; };
const krok = (s, t) => { const z = []; for (let i = 0; i < t / GRA.KROK; i++) { s.krok(); z.push(...s.zdarzenia); s.zdarzenia = []; } return z; };
const postaw = (s, i, x, y, z) => Object.assign(s.gracze[i], { x, y, z, vx: 0, vy: 0, vz: 0 });
let s = nowa(); const W = s.mapa.wybuchowe, bu = W.filter((w) => w.typ === 'butla'), ga = W.filter((w) => w.typ === 'gasnica');
spr('rozstawione', bu.length >= 16 && ga.length >= 12, `butle ${bu.length}, gaśnice ${ga.length}`);
spr('tyle samo dla obu drużyn', W.every((w) => W.some((q) => q.typ === w.typ && Math.abs(q.x + w.x) < 0.05 && Math.abs(q.z + w.z) < 0.05 || q.typ === w.typ && Math.abs(q.x + w.x) < 0.05 && Math.abs(q.z - w.z) < 0.05)));
const st = Object.values(s.mapa.starty).flat(), odl = Math.min(...W.map((w) => Math.min(...st.map((q) => Math.hypot((q.x ?? q[0]) - w.x, (q.z ?? q[2] ?? q[1]) - w.z))))); spr('daleko od miejsc startu', odl > 8, odl.toFixed(1) + ' m');
// strzał: prawdziwy pocisk gracza 0 w butlę, obok wróg
const q = bu.find((w) => Math.abs(w.x + 17.4) < 0.1), cel = (s, i, w, y) => { const g = s.gracze[i], o = s.oczy(g); Object.assign(g, GRA.katy(w.x - o.x, w.y + y - o.y, w.z - o.z)); };
const strzel = (s, i, w, y) => { cel(s, i, w, y); const g = s.gracze[i], o = s.oczy(g), l = Math.hypot(w.x - o.x, w.y + y - o.y, w.z - o.z), d = { x: (w.x - o.x) / l, y: (w.y + y - o.y) / l, z: (w.z - o.z) / l }, h = s.swiat.promien(o, d, l + 1, 'kule'); s._postrzal(h && h.b, g); return h && h.b && h.b.kr === w.kr; };
postaw(s, 0, q.x - 10, 0, 3); postaw(s, 3, q.x + 1.5, 0, 3); s.gracze[3].hp = 70; spr('pocisk trafia w butlę', strzel(s, 0, q, 0.7)); let z = krok(s, 0.5);
spr('butla wybucha', z.some((e) => e.typ === 'wybuch' && e.rodzaj === 'butla') && z.some((e) => e.typ === 'ogien')); const sm = z.find((e) => e.typ === 'smierc' && e.id === s.gracze[3].id); spr('zabójstwo zaliczone strzelcowi', sm && sm.kto === s.gracze[0].id && sm.czym === 'butla', sm && sm.czym);
// strzał przez zwykłą broń (sterowanie graczem)
s = nowa(); postaw(s, 0, q.x - 10, 0, 3); const g0 = s.gracze[0]; for (let i = 0; i < 90 && !s.swiat.zburzone.has(q.kr); i++) { cel(s, 0, q, 0.7); Object.assign(s.gracze[0].rozkaz, { strzal: i % 20 < 10, yaw: g0.yaw, pitch: g0.pitch }); krok(s, GRA.KROK * 1.01); } spr('zwykły strzał z karabinu odpala butlę', s.swiat.zburzone.has(q.kr));
// łańcuch: sąsiednia butla po chwili
s = nowa(); const p1 = bu.find((a) => bu.some((b) => b !== a && Math.hypot(a.x - b.x, a.z - b.z) < 0.6)); s._odpal(p1.kr, 1, 0); z = []; const cz = []; for (let i = 0; i < 90; i++) for (const e of krok(s, GRA.KROK * 0.99)) if (e.typ === 'wybuch') cz.push((i * GRA.KROK).toFixed(2)); spr('sąsiednia butla po krótkiej chwili', cz.length >= 2 && cz[1] - cz[0] > 0.1 && cz[1] - cz[0] < 0.6, cz.join(' '));
// granat i ogień
s = nowa(); s._wybuch({ x: q.x, y: 0, z: q.z + 2, kto: 2 }); z = krok(s, 1); spr('granat odpala butlę', z.some((e) => e.rodzaj === 'butla' && e.typ === 'wybuch'));
const e1 = ga.find((w) => Math.abs(w.x + 13.6) < 0.1); s = nowa(); s._wybuch({ x: e1.x, y: 0, z: e1.z + 1.6, kto: 2 }); z = krok(s, 1); spr('granat odpala gaśnicę', z.some((e) => e.rodzaj === 'gasnica' && e.typ === 'wybuch'));
s = nowa(); s.ognie.push({ id: 9e5, x: q.x, y: 0, z: q.z + 0.8, r: 2, t: 5, kto: 4 }); z = krok(s, 2); spr('ogień odpala butlę', s.swiat.zburzone.has(q.kr)); s = nowa(); s.ognie.push({ id: 9e5, x: e1.x, y: 0, z: e1.z + 0.8, r: 2, t: 3, kto: 4 }); krok(s, 2); spr('ogień nie odpala gaśnicy', !s.swiat.zburzone.has(e1.kr));
// gaśnica: słabsza, bez ognia, chmura zasłania widok na kilka sekund
s = nowa(); postaw(s, 0, e1.x, 0, e1.z + 9); postaw(s, 3, e1.x, 0, e1.z + 2.2); s._odpal(e1.kr, 0, 0); z = krok(s, 0.6); const w3 = s.gracze[3]; spr('gaśnica rani słabiej i nie podpala', w3.zywy && w3.hp < 100 && !s.ognie.length, 'życie ' + Math.round(w3.hp));
const A = { x: e1.x - 5, y: 1.5, z: e1.z + 1.5 }, C = { x: e1.x + 5, y: 1.5, z: e1.z + 1.5 }; spr('proszek zasłania', s.zaslona(A, C)); let t = 0.6; while (s.zaslona(A, C) && t < 20) { krok(s, 0.1); t += 0.1; } spr('zasłona znika po kilku sekundach', t > 3 && t < 8, t.toFixed(1) + ' s');
// nowa runda
for (const w of W) s._odpal(w.kr, 0, 0); krok(s, 1.5); const ile = W.filter((w) => !s.calaButla(w)).length; s.faza = 'walka'; for (const g of s.gracze) if (g.druzyna === 'B') { g.zywy = false; } krok(s, 12); spr('wracają w nowej rundzie', ile === W.length && W.every((w) => s.calaButla(w)) && !s.lonty.length && !s.chmury.length, `wybuchło ${ile}/${W.length}`);
console.log(zle ? `BŁĘDÓW: ${zle}` : 'OK'); process.exitCode = zle ? 1 : 0;
