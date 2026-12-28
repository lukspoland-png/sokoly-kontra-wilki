// Zapisuje trójkąty modeli broni dla wypal-bron.py: node narzedzia/bron-siatki.js <plik.json>
const fs = require('fs'), vm = require('vm'), path = require('path'), K = path.join(__dirname, '..');
globalThis.window = globalThis; const czytaj = (f) => fs.readFileSync(path.join(K, f), 'utf8'), sc = czytaj('js/scena.js');
for (const f of ['lib/three.min.js', 'js/rdzen.js']) vm.runInThisContext(czytaj(f), f);
vm.runInThisContext(`(function(){${sc.slice(sc.indexOf('  class Siatka {'), sc.indexOf('  GRA.Siatka = Siatka;'))} GRA.Siatka = Siatka;})()`);
for (const f of ['js/bron.js', 'js/arsenal.js']) vm.runInThisContext(czytaj(f), f);
const o = { mapa: GRA.MAPA_BRONI, bron: {}, odcisk: {} };
for (const n in GRA.MAPA_BRONI.pola) { const q = GRA.modelWlasny(n), t = []; for (const k in q) for (const v of q[k][0].attributes.position.array) t.push(Math.round(v * 1e5) / 1e5); o.bron[n] = t; o.odcisk[n] = GRA.odciskBroni(n); }
fs.writeFileSync(process.argv[2], JSON.stringify(o));
