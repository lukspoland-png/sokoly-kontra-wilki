// Modele broni: node testy/bron.js
// Każda broń buduje się w wersji pełnej i prostej, mieści się w limicie trójkątów, ma czystą linię celowania, a mapa zużycia powstała z obecnych kształtów.
const fs = require('fs'), vm = require('vm'), path = require('path'), K = path.join(__dirname, '..'); let zle = 0;
const ok = (n, w, o) => { if (!w) zle++; console.log(`${w ? 'dobrze' : 'ŹLE   '}  ${n}${o ? ': ' + o : ''}`); }, czytaj = (f) => fs.readFileSync(path.join(K, f), 'utf8');
globalThis.window = globalThis; const sc = czytaj('js/scena.js');
for (const f of ['lib/three.min.js', 'js/rdzen.js']) vm.runInThisContext(czytaj(f), f);
vm.runInThisContext(`(function(){${sc.slice(sc.indexOf('  class Siatka {'), sc.indexOf('  GRA.Siatka = Siatka;'))} GRA.Siatka = Siatka;})()`);
for (const f of ['js/bron.js', 'js/arsenal.js']) vm.runInThisContext(czytaj(f), f);
const PALNE = ['karabin', 'pm', 'strzelba', 'kos', 'snajperka', 'tur', 'pistolet'], CZ = { karabin: ['magazynek', 'zamek'], pm: ['magazynek', 'zamek'], kos: ['magazynek', 'zamek'], snajperka: ['magazynek', 'zamek'], tur: ['magazynek', 'zamek'], pistolet: ['magazynek', 'zamek'], strzelba: ['czolenko'] };
const troj = (q) => Object.values(q).reduce((s, a) => s + a[0].attributes.position.count / 3, 0);
for (const n of [...PALNE, 'noz', 'kolimator']) {
  const a = GRA.modelWlasny(n), b = GRA.modelWlasny(n, true); let dobre = true; for (const m of [a, b]) for (const k in m) for (const at of ['position', 'normal', 'uv', 'lak']) { const t = m[k][0].attributes[at]; if (!t || !t.count || t.count !== m[k][0].attributes.position.count || t.array.some((v) => !Number.isFinite(v))) dobre = false; }
  ok(`${n}: buduje się`, dobre && (CZ[n] || []).every((k) => a[k]), `${troj(a)} trójkątów, prosta ${troj(b)}`); ok(`${n}: limit trójkątów`, troj(a) <= 20000 && troj(b) <= 5500);
}
// promień od oka gracza przez oś celownika: x = 0, wysokość y, w stronę -z od z = 0,23; zwraca, w ilu punktach kratki coś zasłania
function zaslania(lista, y, w, h, z0) {
  let ile = 0; const T = []; for (const g of lista) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) T.push(p.subarray(i, i + 9)); }
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const X = (i / 3) * w, Y = y + (j / 3) * h; if (T.some((t) => { const [ax, ay, az, bx, by, bz, cx, cy, cz] = t, d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(d) < 1e-12) return false; const u = ((X - ax) * (cy - ay) - (cx - ax) * (Y - ay)) / d, v = ((bx - ax) * (Y - ay) - (X - ax) * (by - ay)) / d; return u >= 0 && v >= 0 && u + v <= 1 && az + u * (bz - az) + v * (cz - az) < z0; })) ile++; } return ile;
}
const geo = (n) => Object.values(GRA.modelWlasny(n)).map((q) => q[0]), { OPT, SZ } = GRA.CELOWNIK, kol = GRA.modelWlasny('kolimator').a[0], post = czytaj('js/postacie.js');
for (const n of ['karabin', 'pm', 'tur']) ok(`${n}: okienko celownika puste`, zaslania([...geo(n), kol], OPT, SZ.w * 0.92, SZ.h * 0.92, 0.23) === 0);
for (const n of ['strzelba', 'kos']) { ok(`${n}: muszka widoczna w przezierniku`, zaslania(geo(n), 0.0800, 0.0035, 0.0035, 0.23) > 0 && zaslania(geo(n), 0.0855, 0.0030, 0.0012, 0.23) === 0); }
const poz = (n) => { const m = new RegExp(`\\b${n}: \\{ b: \\[[^\\]]+\\], c: \\[([^\\]]+)\\]`).exec(post); return m[1].split(',').map((v) => (v.includes('OPT') ? -OPT : +v)); };
for (const n of ['karabin', 'pm', 'tur']) ok(`${n}: przy celowaniu kropka na środku ekranu`, poz(n)[0] === 0 && poz(n)[1] === -OPT); for (const n of ['strzelba', 'kos']) ok(`${n}: przy celowaniu przeziernik na środku ekranu`, poz(n)[0] === 0 && poz(n)[1] === -0.08);
// wylot lufy: ogień wychodzi z końca broni, nie ze środka
for (const n of PALNE) { const m = new RegExp(`\\b${n}: \\{ wylot: v3\\(([^)]+)\\)`).exec(post)[1].split(',').map(Number); let z = 9; for (const g of geo(n)) { const p = g.attributes.position.array; for (let i = 2; i < p.length; i += 3) z = Math.min(z, p[i]); } ok(`${n}: ogień przy wylocie`, Math.abs(m[2] - z) < 0.03, `${m[2]} / ${z.toFixed(3)}`); }
for (const f of ['dane/m_lakier.js', 'dane/tel/m_lakier.js']) { let d = null; new Function('GRA_DANE', czytaj(f))((n, q) => { d = q; }); ok(`${f}: mapa z obecnych kształtów (inaczej uruchom narzedzia/wypal-bron.py)`, Object.keys(GRA.MAPA_BRONI.pola).every((n) => { const a = d.odcisk[n], b = GRA.odciskBroni(n); return a && a[0] === b[0] && Math.abs(a[1] - b[1]) < 0.5; }), `${fs.statSync(path.join(K, f)).size >> 10} KB`); }
console.log(zle ? `ŹLE: ${zle}` : 'OK'); process.exit(zle ? 1 : 0);
