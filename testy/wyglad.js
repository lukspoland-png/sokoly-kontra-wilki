// Czy obraz zgadza się z mapą (bez przeglądarki): node testy/wyglad.js [mapa] [szczegóły]
// 1) żadna widoczna powierzchnia nie zakrywa miejsca, po którym się chodzi (np. trawa nad schodami do lochów),
// 2) nic nie wisi w powietrzu: każdy słupek ma pod sobą oparcie, a każda rzecz styka się (także pośrednio) z podłożem.
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'wybuchowe']) { const p = path.join(__dirname, '../js', f + '.js'); if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), f); }
const WISZACE = ['wisi', 'jarz', 'zyrandol', 'latarenka', 'zarowka', 'autobus', 'kabina', 'pranie']; let zle = 0;
for (const id of process.argv[2] ? [process.argv[2]] : ['zamek', 'las', 'miasto', 'port']) {
  const m = GRA.MAPY[id](), w = new GRA.Swiat(m), T = m.teren || null, D = m.dno || 0, L = [], f = (v) => v.toFixed(2), blad = [];
  // pudełko z tego, co widać; rek i model: punkt zaczepienia
  for (const k of m.ksztalty) {
    const o = { k, t: k.typ + (k.n ? ':' + k.n : '') }, p = (x0, y0, z0, x1, y1, z1) => Object.assign(o, { x0: Math.min(x0, x1), y0: Math.min(y0, y1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), z1: Math.max(z0, z1) });
    if (['lampa', 'pochodnia', 'flaga', 'maszt', 'teren', 'drzewo', 'krzak', 'paproc'].includes(k.typ)) { p(k.x || 0, k.y || 0, k.z || 0, k.x || 0, k.y || 0, k.z || 0); o.pkt = k.typ !== 'teren'; if (k.typ === 'krzak') o.r = 0.5; if (k.typ === 'pochodnia') o.r = k.bez ? 0.6 : 0.12; if (k.typ === 'flaga') o.r = 0.15; if (k.typ === 'teren') continue; }
    else if (k.typ === 'rek' || k.typ === 'model' || k.typ === 'posag' || k.typ === 'woz') { if (k.n === 'kabina') o.r = 2; /* opiera się o szyny suwnicy po bokach */ p(k.x - 0.05, k.y, k.z - 0.05, k.x + 0.05, k.y + (k.h && k.typ === 'model' ? k.h : 0.05), k.z + 0.05); o.pkt = true; }
    else if (k.p) { const X = k.p.map((q) => q[0]), Z = k.p.map((q) => q[1]); p(Math.min(...X), k.y0, Math.min(...Z), Math.max(...X), k.y1, Math.max(...Z)); }
    else if (k.a) { const r = k.szer ? k.szer / 2 : k.r; p(Math.min(k.a[0], k.b[0]) - r, Math.min(k.a[1], k.b[1]), Math.min(k.a[2], k.b[2]) - r, Math.max(k.a[0], k.b[0]) + r, Math.max(k.a[1], k.b[1]), Math.max(k.a[2], k.b[2]) + r); }
    else if (k.typ === 'podloga') p(k.x0, k.y, k.z0, k.x1, k.y, k.z1);
    else if (k.typ === 'dach') p(k.x0, k.y, k.z0, k.x1, k.y + k.h, k.z1);
    else if (k.x0 !== undefined) p(k.x0, k.y0, k.z0, k.x1, k.y1, k.z1);
    else { const r = k.r0 || k.r || k.rx || (k.w || 0.4) / 2, d = k.typ === 'szyld' ? 0.1 : r; p(k.x - (k.os === 'z' && k.typ === 'szyld' ? 0.1 : k.L && k.os === 'x' ? k.L / 2 : r), k.y - (k.typ === 'walec' || k.typ === 'stozek4' ? 0 : k.ry || k.r || (k.h || 0) / 2), k.z - (k.L && k.os !== 'x' ? k.L / 2 : k.typ === 'szyld' && k.os === 'z' ? r : k.rz || d), k.x + (k.os === 'z' && k.typ === 'szyld' ? 0.1 : k.L && k.os === 'x' ? k.L / 2 : r), k.y + (k.typ === 'walec' || k.typ === 'stozek4' ? k.h : k.ry || k.r || (k.h || 0) / 2), k.z + (k.L && k.os !== 'x' ? k.L / 2 : k.typ === 'szyld' && k.os === 'z' ? r : k.rz || d)); }
    L.push(o);
  }
  // pręt ukośny: prawdziwa odległość od odcinka, nie od pudełka
  const odc = (k, x, y, z) => { const d = [k.b[0] - k.a[0], k.b[1] - k.a[1], k.b[2] - k.a[2]], n = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, t = Math.max(0, Math.min(1, ((x - k.a[0]) * d[0] + (y - k.a[1]) * d[1] + (z - k.a[2]) * d[2]) / n)); return Math.hypot(k.a[0] + d[0] * t - x, k.a[1] + d[1] * t - y, k.a[2] + d[2] * t - z) - k.r; };
  const pudl = (o, x, y, z) => Math.hypot(Math.max(o.x0 - x, 0, x - o.x1), Math.max(o.y0 - y, 0, y - o.y1), Math.max(o.z0 - z, 0, z - o.z1)), odl = (o, x, y, z) => (o.k && o.k.typ === 'pret' ? odc(o.k, x, y, z) : pudl(o, x, y, z));
  // ---- 1. zakryte przejścia
  const naw = new GRA.Nawigacja(w, m.granice), W = L.filter((o) => o.k.typ === 'podloga' && o.k.mat !== 'woda' || o.k.typ === 'box' && o.y1 - o.y0 < 0.6 && o.x1 - o.x0 > 1 && o.z1 - o.z0 > 1); let zak = 0, prz = '';
  for (const n of naw.dobre) for (const o of W) { const y = o.y1; if (y > n.y + 0.12 && y < n.y + 1.7 && n.x > o.x0 + 0.1 && n.x < o.x1 - 0.1 && n.z > o.z0 + 0.1 && n.z < o.z1 - 0.1) { zak++; prz = prz || `${o.t} ${o.k.mat} y=${f(y)} nad (${f(n.x)}, ${f(n.y)}, ${f(n.z)})`; break; } }
  if (zak) blad.push(`zakryte przejście w ${zak} miejscach: ${prz}`);
  // ---- 2. wiszące: rozlewamy się od ziemi po stykających się rzeczach
  const B = m.bryly.map((b) => Object.assign({ t: 'bryła' }, b, { k: null })).filter((b) => !(b.mat === 'kamien' && b.y1 > 30)), WSZ = L.concat(B), KR = 4, kosz = new Map(), kl = (o, r, g) => { for (let i = Math.floor((o.x0 - r) / KR); i <= Math.floor((o.x1 + r) / KR); i++) for (let j = Math.floor((o.z0 - r) / KR); j <= Math.floor((o.z1 + r) / KR); j++) g(i * 9973 + j); };
  const gr = (o) => Math.abs(o.x0) < 60 && Math.abs(o.z0) < 60 || Math.abs(o.x1) < 60 && Math.abs(o.z1) < 60; for (const o of WSZ) if (o.x1 - o.x0 < 130) kl(o, 0, (q) => { if (!kosz.has(q)) kosz.set(q, []); kosz.get(q).push(o); });
  const E = 0.07, styk = (a, b) => { const r = Math.max(a.r || (a.pkt ? 0.16 : E), b.r || (b.pkt ? 0.16 : E)); if (a.x0 - r > b.x1 || b.x0 - r > a.x1 || a.y0 - r > b.y1 || b.y0 - r > a.y1 || a.z0 - r > b.z1 || b.z0 - r > a.z1) return false; const p = a.k && a.k.typ === 'pret' ? a : b.k && b.k.typ === 'pret' ? b : null, q = p === a ? b : a; if (!p) return true; for (let i = 0; i <= 12; i++) { const t = i / 12, A = p.k.a, C = p.k.b; if (odl(q, A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t, A[2] + (C[2] - A[2]) * t) < r + p.k.r + 0.02) return true; } return false; };
  const naZiemi = (o) => { if (o.t === 'podloga' || o.k && o.k.typ === 'lampa' || (m.woda && !T && o.y0 <= m.woda.y)) return true; if (o.y0 < 0.12 && L.some((q) => q.k.typ === 'podloga' && Math.abs(q.k.y - o.y0) < 0.12 && o.x0 > q.x0 && o.x1 < q.x1 && o.z0 > q.z0 && o.z1 < q.z1)) return true; for (const x of [o.x0, (o.x0 + o.x1) / 2, o.x1]) for (const z of [o.z0, (o.z0 + o.z1) / 2, o.z1]) if (o.y0 <= (T ? T(x, z) : D) + 0.12) return true; return !T && !gr(o) && o.y0 <= 0.12; };
  const byl = new Set(), st = []; for (const o of WSZ) if (naZiemi(o)) { byl.add(o); st.push(o); }
  while (st.length) { const o = st.pop(); if (o.x1 - o.x0 >= 130) continue; kl(o, 0.8, (q) => { for (const p of kosz.get(q) || []) if (!byl.has(p) && styk(o, p)) { byl.add(p); st.push(p); } }); }
  for (const o of L) { if (byl.has(o) || !gr(o) || o.k.mat === 'woda') continue; blad.push(`wisi: ${o.t} ${o.k.mat || ''} (${f((o.x0 + o.x1) / 2)}, ${f(o.y0)}, ${f((o.z0 + o.z1) / 2)})`); }
  // każdy pionowy słupek z osobna: na czym stoi jego dół (albo z czego zwisa góra)
  const NIEP = WSZ.filter((o) => !(o.k && ['pret', 'stopnie', 'wyciag', 'lampa'].includes(o.k.typ)) && !(o.t === 'bryła' && o.kule === false && o.wzrok === false) && !o.pkt), podp = (x, y, z) => { if (y <= (T ? T(x, z) : D) + 0.12) return true; return NIEP.some((o) => odl(o, x, y, z) < 0.1); };
  for (const o of L) { const k = o.k; if (k.typ !== 'pret' || !gr(o) || Math.abs(k.a[0] - k.b[0]) > 0.05 || Math.abs(k.a[2] - k.b[2]) > 0.05 || k.r > 0.2) continue; const d = k.a[1] < k.b[1] ? k.a : k.b, g = d === k.a ? k.b : k.a; if (podp(...d) || (podp(...g) && k.r < 0.06)) continue; if (L.some((q) => q !== o && q.k.typ === 'pret' && q.k.r >= k.r && odc(q.k, ...d) < 0.05)) continue; blad.push(`słupek bez oparcia (${d.map(f).join(', ')})`); }
  // rekwizyty i modele: punkt zaczepienia musi czegoś dotykać
  for (const o of L) { const k = o.k; if (!o.pkt || !['rek', 'model', 'pochodnia', 'flaga', 'posag'].includes(k.typ) || !gr(o) || ['autobus', 'kabina'].includes(k.n)) continue; if (L.some((q) => q !== o && q.k.typ === 'pret' && odc(q.k, k.x, k.y, k.z) < 0.06)) continue; if (podp(k.x, k.y, k.z)) continue; if (NIEP.some((q) => odl(q, k.x, k.y, k.z) < (WISZACE.includes(k.n) ? 0.12 : k.typ === 'model' ? 0.16 : 0.14))) continue; if (k.typ === 'model' && L.some((q) => q !== o && q.k.typ === 'model' && Math.hypot(q.k.x - k.x, q.k.z - k.z) < 0.5 && Math.abs(q.k.y + (q.k.h || 0) - k.y) < 0.16)) continue; if (['zarowka', 'pranie'].includes(k.n) && L.some((q) => q.k.typ === 'pret' && odc(q.k, k.x, k.y, k.z) < 0.08)) continue; blad.push(`bez oparcia: ${o.t} (${f(k.x)}, ${f(k.y)}, ${f(k.z)})`); }
  // poświata lampy musi mieć przy sobie oprawę: klosz, żarówkę, słup albo świecący klocek
  for (const o of L) { const k = o.k; if (k.typ !== 'lampa' || !gr(o)) continue; if (L.some((q) => q !== o && q.k.typ !== 'podloga' && q.k.typ !== 'lampa' && (q.k.typ === 'rek' && Math.hypot(q.k.x - k.x, q.k.z - k.z) < 0.35 && Math.abs(q.k.y - k.y) < 2.2 || pudl(q, k.x, k.y, k.z) < 0.35))) continue; blad.push(`światło bez lampy (${f(k.x)}, ${f(k.y)}, ${f(k.z)})`); }
  const U = [...new Set(blad)]; console.log(`${id}: rzeczy ${L.length}, miejsc do chodzenia ${naw.dobre.length}, błędów ${U.length}`); for (const b of U.slice(0, process.argv[3] ? 200 : 25)) console.log('  ŹLE:', b); zle += U.length;
}
console.log(zle ? 'BŁĘDY: ' + zle : 'OK'); process.exitCode = zle ? 1 : 0;
