// Równe szanse i zacięcia na większej próbie, na kilku rdzeniach naraz: node testy/szanse.js <mapa> <eliminacja|bomba|flaga|noze|kazdy> [mecze] [poziom] [ziarno] [folder gry] [ile naraz]
// LIMIT=60 (zmienna środowiska): po tylu sekundach nie zaczyna nowych meczów i podsumowuje rozegrane.
// POGODA=zlota|noc|deszcz (zmienna środowiska): mecze w tych warunkach, bez niej w dzień.
// Każdy mecz ma własne ziarno, więc ten sam zestaw da się powtórzyć na starszej wersji gry (folder gry) i porównać: „odcisk” jest taki sam, gdy wszystkie mecze przebiegły identycznie.
const fs = require('fs'), vm = require('vm'), path = require('path'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const PLIKI = ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja'];
if (!isMainThread) {
  const { mapa, tryb, poziom, folder } = workerData; for (const f of PLIKI) vm.runInThisContext(fs.readFileSync(path.join(folder, 'js', f + '.js'), 'utf8'), f);
  parentPort.on('message', (ziarno) => {
    if (ziarno === null) return parentPort.close();
    const s = new GRA.Symulacja({ mapa, tryb, ziarno, pogoda: process.env.POGODA, gracze: [0, 1, 2, 3, 4, 5].map((i) => ({ nazwa: 'Bot' + i, druzyna: i < 3 ? 'A' : 'B', bot: true })) }), b = new GRA.Boty(s, poziom), st = {}, w = { ziarno, rundy: { A: 0, B: 0, '': 0 }, rola: { atak: 0, obrona: 0 }, podl: 0, gdzie: {}, n: {}, zac: [], pow: {} }; let pocz = 0, t0 = 0, od = 0;
    while (s.faza !== 'mecz' && s.czas < 4000) {
      b.krok(GRA.KROK); s.krok(); const z = s.zdarzenia; s.zdarzenia = []; b.zdarzenia(z);
      for (const e of z) {
        w.n[e.typ] = (w.n[e.typ] || 0) + 1; for (const c of e.typ + (e.id ?? '') + Math.round((e.x || 0) * 1000)) od = (od * 31 + c.charCodeAt(0)) | 0;
        if (e.typ === 'start') { pocz = s.czas; if (!t0) t0 = s.czas; } if (e.typ === 'podlozona') { w.podl++; w.gdzie[e.nr] = (w.gdzie[e.nr] || 0) + 1; }
        if (e.typ === 'koniecRundy') { w.rundy[e.kto || '']++; if (s.atak && e.kto) w.rola[e.kto === s.atak ? 'atak' : 'obrona']++; w.pow[e.powod] = (w.pow[e.powod] || 0) + 1; } if (e.typ === 'runda') for (const k in st) delete st[k];
      }
      // zacięcie: bot chce iść, a przez 3 s nie ruszył się o 0,8 m
      if (s.faza === 'walka') for (const B of b.lista) { const g = B.g; if (!g.zywy) { delete st[g.id]; continue; } const q = st[g.id] || (st[g.id] = { x: g.x, y: g.y, z: g.z, t: 0 }), idzie = B.droga && B.czekaj <= 0 && !B.cel && !B.rzutPlan && !g.robi && g.oslep <= 0.7 /* oślepiony cofa się po omacku */ && Math.hypot(g.rozkaz.przod, g.rozkaz.bok) > 0.1; if (Math.hypot(g.x - q.x, g.z - q.z) + Math.abs(g.y - q.y) > 0.8) { if (q.t > 3) w.zac[w.zac.length - 1].t = +q.t.toFixed(1); q.x = g.x; q.y = g.y; q.z = g.z; q.t = 0; } else if (idzie) { const p = q.t; q.t += GRA.KROK; if (p <= 3 && q.t > 3) { const c = B.droga[B.iDr]; w.zac.push({ gdzie: [g.x, g.y, g.z].map((v) => +v.toFixed(1)), do: c && [c.x, +c.y.toFixed(1), c.z], cz: +s.czas.toFixed(1), t: 3 }); } } }
    }
    w.kto = s.faza !== 'mecz' ? null : tryb === 'kazdy' ? 'x' : s.wynik.A > s.wynik.B ? 'A' : s.wynik.B > s.wynik.A ? 'B' : 'remis'; w.wynik = Object.values(s.wynik).join(':'); w.czas = s.czas - t0; w.odcisk = od; parentPort.postMessage(w);
  });
} else {
  const [, , mapa = 'stacja', tryb = 'eliminacja', ILE = '24', poziom = 'normalny', ZI = '100', folder = path.join(__dirname, '..'), NARAZ = '6'] = process.argv, W = [], start = Date.now(), LIMIT = 1000 * (process.env.LIMIT || 1e6); let nast = 0, zyje = 0;
  const raport = () => {
    W.sort((a, b) => a.ziarno - b.ziarno); const su = (f) => W.reduce((a, w) => a + f(w), 0), r = (d) => su((w) => w.rundy[d]), cz = W.map((w) => w.czas).sort((a, b) => a - b), m = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, pr = (a, n) => `${Math.round((100 * a) / Math.max(1, n))}% ±${Math.round(196 * Math.sqrt(Math.max(0.0001, (a / Math.max(1, n)) * (1 - a / Math.max(1, n))) / Math.max(1, n)))}`, A = r('A'), B = r('B'), zl = {}, zac = W.flatMap((w) => w.zac), nies = W.filter((w) => !w.kto).length;
    for (const w of W) for (const k in w.pow) zl[k] = (zl[k] || 0) + w.pow[k]; const mA = W.filter((w) => w.kto === 'A').length, mB = W.filter((w) => w.kto === 'B').length, g = {}; for (const w of W) for (const k in w.gdzie) g[k] = (g[k] || 0) + w.gdzie[k];
    console.log(`${mapa} ${tryb} (${poziom}), mecze ${W.length}: Sokoły ${mA} / Wilki ${mB} (${pr(mA, mA + mB)})${A + B ? `, rundy ${A}/${B} (Sokoły ${pr(A, A + B)})` : ''}${tryb === 'bomba' ? `, atak ${pr(su((w) => w.rola.atak), A + B)}, podłożona ${pr(su((w) => w.podl), A + B)} ${JSON.stringify(g)}` : ''}\n  mecz zwykle ${m(cz[cz.length >> 1])}, co czwarty ponad ${m(cz[Math.floor(cz.length * 0.75)])}${tryb === 'flaga' ? `, pełne 10 minut ${cz.filter((t) => t > 598).length}, wzięte ${su((w) => w.n.flagaWzieta || 0)}, doniesione ${su((w) => w.n.flagaPunkt || 0)} (Sokoły ${su((w) => +w.wynik.split(':')[0])} / Wilki ${su((w) => +w.wynik.split(':')[1])})` : ''}, koniec ${JSON.stringify(zl)}, niedokończone ${nies}`);
    const M = {}; for (const z of zac) { const k = z.gdzie.map((v, i) => (i === 1 ? v : Math.round(v / 2) * 2)).join(','); (M[k] = M[k] || []).push(z); } console.log(`  zacięcia ${zac.length} (dłuższe niż 5 s: ${zac.filter((z) => z.t > 5).length}): ${Object.entries(M).sort((a, b) => b[1].length - a[1].length).slice(0, 12).map(([k, L]) => `${k} ×${L.length}`).join(' | ')}\n  odcisk ${W.reduce((a, w) => (a * 33 + w.odcisk) | 0, 7)}, ${Math.round((Date.now() - start) / 1000)} s`);
    if (process.env.SZCZEGOLY) for (const w of W) for (const z of w.zac) console.log('   ', w.ziarno, JSON.stringify(z)); process.exit(nies ? 1 : 0);
  };
  for (let i = 0; i < Math.min(+NARAZ, +ILE); i++) { zyje++; const p = new Worker(__filename, { workerData: { mapa, tryb, poziom, folder: path.resolve(folder) } }), daj = () => p.postMessage(nast < +ILE && Date.now() - start < LIMIT ? +ZI + nast++ * 17 : null); p.on('message', (w) => { W.push(w); daj(); }); p.on('error', (e) => { console.error(e); process.exit(1); }); p.on('exit', () => { if (!--zyje) raport(); }); daj(); }
}
