// Trudność na telefonie: node testy/trudnosc-dotyk.js [latwy|normalny|trudny] [bomba|eliminacja] [ziarno]
// W roli człowieka ktoś, kto celuje kciukiem: później reaguje, wolniej obraca, gorzej trafia w cel. Raz sam naciska strzał, raz strzela za niego autostrzał.
// Pomoc w celowaniu (lekkie przyciąganie) tu nie działa, więc prawdziwa gra na telefonie jest odrobinę łatwiejsza.
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja', 'autostrzal']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), f);
const TRYB = process.argv[3] || 'bomba', ZI = +(process.argv[4] || 500), nawig = {}, wyn = {};
for (const poziom of process.argv[2] ? [process.argv[2]] : ['latwy', 'normalny', 'trudny']) for (const auto of [true, false]) {
  let w = 0, p = 0, z = 0, sm = 0, str = 0, traf = 0;
  for (const mapa of ['zamek', 'miasto', 'port', 'las']) for (let i = 0; i < 2; i++) {
    const s = new GRA.Symulacja({ mapa, tryb: TRYB, ziarno: ZI + i * 37, gracze: [0, 1, 2, 3, 4, 5].map((k) => ({ nazwa: 'G' + k, druzyna: k < 3 ? 'A' : 'B', bot: k > 0 })) }), b = new GRA.Boty(s, poziom, nawig[mapa]), g = s.gracze[0], as = new GRA.Autostrzal(); nawig[mapa] = b.naw;
    const kciuk = new GRA.Bot(s, g, b.naw, { reakcja: [0.65, 1.15], blad: 0.13, skup: 1.5, minBlad: 0.04, obrot: 3, glowa: 0.03, granaty: 0.2, przerwa: [0.3, 0.7], zwykly: true }, { meldunki: new Map() });
    while (s.faza !== 'mecz' && s.czas < 1500) {
      b.krok(GRA.KROK); kciuk.krok(GRA.KROK); const B = GRA.BRONIE[g.bron], r = g.rozkaz;
      if (auto && !B.granat) { const py = g.yaw, pp = g.pitch; g.yaw = r.yaw; g.pitch = r.pitch; const a = as.krok(s, g, GRA.KROK); g.yaw = py; g.pitch = pp; r.strzal = a && (B.auto || B.bialy || (!g.spustPop && g.nast <= 0)); }
      s.krok(); const L = s.zdarzenia; s.zdarzenia = []; b.zdarzenia(L); for (const e of L) { if (e.typ === 'runda') kciuk.reset(); else kciuk.slysz(e); if (e.typ === 'strzal' && e.id === 0) { str++; if (e.cel >= 0) traf++; } }
    }
    w += s.wynik.A; p += s.wynik.B; z += g.zabicia; sm += g.smierci;
  }
  wyn[poziom + auto] = { r: w / (w + p), k: z / Math.max(1, sm) }; console.log(`${poziom.padEnd(8)} ${auto ? 'autostrzał' : 'przycisk  '}: rundy ${w}:${p} (${Math.round((100 * w) / (w + p))}%), zabicia/śmierci ${z}/${sm} = ${(z / Math.max(1, sm)).toFixed(2)}, celność ${Math.round((100 * traf) / Math.max(1, str))}%`);
}
const L = wyn.latwytrue; if (L && !(L.r > 0.55 && L.k > 1)) { console.log('ŹLE: na Łatwym kciukiem jest za trudno'); process.exit(1); } if (L) console.log('OK: na Łatwym gracz z telefonem ma przewagę');
