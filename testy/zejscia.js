// Zwykły gracz (nie bot) schodzi i wchodzi KAŻDYMI schodami na mapie: na świeżej mapie, po granacie tuż obok i po resecie rundy.
// node testy/zejscia.js [mapa]
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), f);
let zle = 0;
for (const mapa of process.argv[2] ? [process.argv[2]] : ['zamek', 'miasto', 'port', 'las', 'lotnisko', 'stacja']) {
  const s = new GRA.Symulacja({ mapa, doWygranej: 3, ziarno: 5, gracze: ['A', 'B'].map((d, i) => ({ nazwa: 'g' + i, druzyna: d, bot: i > 0 })) }), g = s.gracze[0], naw = new GRA.Nawigacja(s.swiat, s.mapa.granice);
  // schody = spójne grupy węzłów połączonych stromym przejściem
  const sas = new Map(), dod = (a, b) => { if (!sas.has(a)) sas.set(a, []); sas.get(a).push(b); };
  for (const a of naw.dobre) for (let k = 0; k < a.s.length; k += 2) { const b = a.s[k], dy = Math.abs(a.y - b.y); if (dy > 0.35 && dy < 1.1 && Math.hypot(a.x - b.x, a.z - b.z) < 1.1 && b.s.includes(a)) { dod(a, b); dod(b, a); } }
  const byl = new Set(), S = []; for (const a of sas.keys()) { if (byl.has(a)) continue; const L = [a]; byl.add(a); for (const n of L) for (const q of sas.get(n)) if (!byl.has(q)) { byl.add(q); L.push(q); } const g0 = L.reduce((p, q) => (q.y > p.y ? q : p)), d0 = L.reduce((p, q) => (q.y < p.y ? q : p)); if (g0.y - d0.y > 1.2) S.push([g0, d0]); }
  const idz = (cel) => { let dr = naw.droga({ x: g.x, y: g.y, z: g.z }, cel) || []; let i = 0, t = 0; const pop = dr[dr.length - 1]; for (; t < 60 * 14 && Math.hypot(g.x - cel.x, g.z - cel.z) + Math.abs(g.y - cel.y) > 0.6; t++) { while (i < dr.length - 1 && Math.hypot(dr[i].x - g.x, dr[i].z - g.z) < 0.35) i++; const c = dr[i] || cel, l = Math.hypot(c.x - g.x, c.z - g.z) || 1; Object.assign(g.rozkaz, { yaw: GRA.katy(c.x - g.x, 0, c.z - g.z).yaw, pitch: 0, przod: 1, bok: 0 }); g.hp = 100; s.krok(); s.zdarzenia = []; } void pop; return t < 60 * 14; };
  for (const faza of ['świeża', 'po granacie', 'po resecie']) {
    let ok = 0; if (faza === 'po resecie') s.nowaRunda();
    for (const [a, b] of S) {
      s.faza = 'walka'; s.licznik = 1e4; s.gracze[1].x = -300; if (faza === 'po granacie') { s._wybuch({ x: a.x + 0.6, y: a.y + 0.05, z: a.z + 0.6, kto: 0 }); for (let i = 0; i < 240; i++) s.krok(); }
      Object.assign(g, { x: a.x, y: a.y + 0.05, z: a.z, vx: 0, vy: 0, vz: 0, hp: 100, zywy: true }); const d = idz(b), w = d && idz(a); if (d && w) ok++; else { zle++; console.log(`  ŹLE ${mapa} ${faza}: ${d ? 'nie wszedł na górę' : 'nie zszedł'}`, [a, b].map((q) => [q.x, q.y, q.z].map((v) => +v.toFixed(1)).join('/')).join(' -> '), 'stoi', g.x.toFixed(1), g.y.toFixed(1), g.z.toFixed(1)); }
    }
    console.log(`${mapa} ${faza}: schodów ${S.length}, przeszedł w obie strony ${ok}, pod ziemię ${S.filter((q) => q[1].y < -1).length}`);
  }
}
console.log(zle ? 'BŁĘDÓW: ' + zle : 'OK'); process.exitCode = zle ? 1 : 0;
