// Porównanie poziomów trudności: node testy/trudnosc.js [latwy|normalny|trudny] [katalog gry] [ziarno] [bomba|eliminacja] [dzien|zlota|noc|deszcz] (bez argumentu: wszystkie po kolei)
const fs = require('fs'), vm = require('vm'), path = require('path');
const KAT = process.argv[3] || path.join(__dirname, '..'), ZI = +(process.argv[4] || 900), TRYB = process.argv[5] || 'eliminacja', POG = process.argv[6] || 'dzien', MAPY = { dzien: ['zamek', 'miasto'], zlota: ['zamek', 'miasto'], noc: ['zamek', 'miasto'], deszcz: ['miasto', 'port'] }[POG]; // inny katalog = porównanie ze starszą wersją gry
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) if (fs.existsSync(path.join(KAT, 'js', f + '.js'))) vm.runInThisContext(fs.readFileSync(path.join(KAT, 'js', f + '.js'), 'utf8'), f);
const med = (t) => t.sort((a, b) => a - b)[t.length >> 1];
const krok = (s, b, extra) => { b.krok(GRA.KROK); if (extra) extra.krok(GRA.KROK); s.krok(); const z = s.zdarzenia; s.zdarzenia = []; b.zdarzenia(z); if (extra) for (const e of z) e.typ === 'runda' ? extra.reset() : extra.slysz(e); return z; };
const nawig = {}, boty = (s, p) => { const id = s.mapa.id, b = new GRA.Boty(s, p, nawig[id]); nawig[id] = b.naw; return b; }; // siatka liczona raz na mapę
const wynik = {};
for (const poziom of process.argv[2] ? [process.argv[2]] : ['latwy', 'normalny', 'trudny']) {
  // 1) gracz stoi bez ruchu, jeden bot patrzy na niego z odległości d
  const opis = [];
  for (const d of TRYB === 'bomba' ? [] : POG === 'dzien' ? [10, 20, 30] : [10, 20, 28]) {
    const czasy = []; let strz = 0, traf = 0;
    for (let i = 0; i < 15; i++) {
      const s = new GRA.Symulacja({ mapa: 'miasto', pogoda: POG, ziarno: ZI - 850 + i, gracze: [{ nazwa: 'Ja', druzyna: 'A' }, { nazwa: 'Bot', druzyna: 'B', bot: true }] }), b = boty(s, poziom);
      s.faza = 'walka'; s.licznik = 120; if (s.daj) s.daj(s.gracze[1], 'karabin'); // ta sama broń co przed sklepem, żeby wyniki dało się porównać
      Object.assign(s.gracze[0], { x: -d / 2, y: 0, z: 25.5 }); Object.assign(s.gracze[1], { x: d / 2, y: 0, z: 25.5 });
      s.gracze[1].yaw = b.lista[0].yaw = Math.PI / 2; s.zdarzenia = [];
      let t = 0; while (s.gracze[0].zywy && t < 25) { t += GRA.KROK; for (const e of krok(s, b)) if (e.typ === 'strzal') { strz++; if (e.cel === 0) traf++; } }
      czasy.push(t);
    }
    opis.push(`${d} m: ginie po ${med(czasy).toFixed(1)} s, celność bota ${Math.round((100 * traf) / Math.max(1, strz))}%`);
  }
  // 2) całe mecze: w roli człowieka przeciętny początkujący (wolna reakcja, kiepska celność)
  let w = 0, p = 0, z = 0, sm = 0; const rola = { atak: [0, 0], obrona: [0, 0] };
  for (const mapa of MAPY) for (let i = 0; i < (POG === 'dzien' ? 3 : 4); i++) {
    const s = new GRA.Symulacja({ mapa, pogoda: POG, tryb: TRYB, ziarno: ZI + i * 31, gracze: [0, 1, 2, 3, 4, 5].map((k) => ({ nazwa: 'G' + k, druzyna: k < 3 ? 'A' : 'B', bot: k > 0 })) }), b = boty(s, poziom);
    const nowicjusz = new GRA.Bot(s, s.gracze[0], b.naw, { reakcja: [0.5, 0.9], blad: 0.09, skup: 1.1, minBlad: 0.025, obrot: 5, glowa: 0.05, granaty: 0.2, przerwa: [0.3, 0.7], zwykly: true }, { meldunki: new Map() });
    while (s.faza !== 'mecz' && s.czas < 1500) for (const e of krok(s, b, nowicjusz)) if (e.typ === 'koniecRundy' && s.bomba) rola[s.atak === 'A' ? 'atak' : 'obrona'][e.kto === 'A' ? 0 : 1]++;
    w += s.wynik.A; p += s.wynik.B; z += s.gracze[0].zabicia; sm += s.gracze[0].smierci;
  }
  wynik[poziom] = { rundy: w / (w + p), zs: z / sm };
  console.log(poziom.toUpperCase(), '\n  ' + opis.join('\n  '), `\n  początkujący: rundy ${w}:${p}, zabicia/śmierci ${z}/${sm} = ${(z / sm).toFixed(2)}${TRYB === 'bomba' ? `; gdy atakuje ${rola.atak.join(':')}, gdy broni ${rola.obrona.join(':')}` : ''}`);
}
if (wynik.latwy && !(wynik.latwy.rundy > 0.55 && wynik.latwy.zs > 1.5)) { console.log('ŹLE: Łatwy nie daje przewagi'); process.exit(1); }
if (wynik.latwy) console.log('OK: na Łatwym gracz ma przewagę');
