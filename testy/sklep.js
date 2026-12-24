// Kasa, zakupy, nóż i snajperka: node testy/sklep.js
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['rdzen', 'fizyka', 'nawigacja', 'mapy', 'mapa-zamek', 'mapa-las', 'mapa-miasto', 'mapa-port', 'pogoda', 'mapy-dalsze', 'symulacja', 'boty', 'zniszczenia', 'wyposazenie', 'pojazdy', 'wybuchowe', 'ekonomia', 'noz', 'bomba', 'rozkazy', 'zadania', 'tryby', 'tryby-boty', 'modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko', 'modele-stacja', 'mapa-stacja']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), f);
const G0 = {}, boty = (s, p) => { const b = new GRA.Boty(s, p, G0.n); G0.n = b.naw; return b; }; // siatka dróg liczona raz
let zle = 0; const ok = (w, t) => { if (!w) { zle++; console.log('ŹLE:', t); } else console.log('ok:', t); };
const K = GRA.KASA, C = (n) => GRA.TOWAR[n].cena, nowy = (boty, ziarno) => new GRA.Symulacja({ mapa: 'miasto', ziarno: ziarno || 7, doWygranej: 3, gracze: [{ nazwa: 'Ja', druzyna: 'A' }, { nazwa: 'Swój', druzyna: 'A', bot: true }, { nazwa: 'Wróg', druzyna: 'B', bot: true }, { nazwa: 'Wróg2', druzyna: 'B', bot: true }].slice(0, boty || 4) });
const kroki = (s, n) => { const z = []; for (let i = 0; i < n; i++) { s.krok(); z.push(...s.zdarzenia); s.zdarzenia = []; } return z; };
const doWalki = (s) => { s.gracze[0].rozkaz.gotow = true; const z = kroki(s, 100); s.gracze[0].rozkaz.gotow = false; return z; };
const kup = (s, g, n) => { g.rozkaz.zakup = n; return kroki(s, 1); };
const naRynku = (s, a, w, d, yawA, yawW) => { Object.assign(a, { x: 0, y: 0, z: -32, vx: 0, vz: 0 }); a.rozkaz.yaw = a.yaw = yawA; Object.assign(w, { x: d, y: 0, z: -32, vx: 0, vz: 0 }); w.rozkaz.yaw = w.yaw = yawW; for (const g of s.gracze) if (g !== a && g !== w) Object.assign(g, { x: -40 + g.id, z: -32 }); };
const PRAWO = -Math.PI / 2, LEWO = Math.PI / 2;

{ // --- zakupy
  const s = nowy(), g = s.gracze[0]; ok(g.kasa === K.start && g.glowna === 'kos' && g.bron === 'kos' && g.ammo.kos.mag === 15 && g.ammo.pistolet.mag === 12, 'na start: kasa, darmowy Kos i pistolet');
  ok(s.licznik > 15, 'przed rundą jest czas na zakupy'); kup(s, g, 'karabin'); ok(g.glowna === 'karabin' && g.bron === 'karabin' && g.ammo.karabin.mag === 30 && !g.ammo.kos.mag && g.kasa === K.start - C('karabin'), 'Bielik kupiony, pieniądze zeszły');
  kup(s, g, 'karabin'); ok(g.kasa === K.start - C('karabin'), 'drugi raz tego samego nie kupi'); const z = kup(s, g, 'tur'); ok(g.glowna === 'karabin' && z.some((e) => e.typ === 'zakupNie' && /Brakuje/.test(e.powod)), 'na co nie stać, tego nie kupi');
  kup(s, g, 'blysk'); ok(g.ammo.blysk.mag === 1 && g.kasa === 0, 'granat za resztę'); kup(s, g, 'cofnij'); kup(s, g, 'cofnij'); ok(g.kasa === K.start && g.glowna === 'kos' && g.ammo.kos.mag === 15 && !g.ammo.blysk.mag, 'cofnięcie oddaje wszystko'); kup(s, g, 'cofnij'); ok(g.kasa === K.start, 'puste cofnięcie nic nie daje');
  g.kasa = 9000; for (let i = 0; i < 5; i++) kup(s, g, 'odlamkowy'); ok(g.ammo.odlamkowy.mag === GRA.MAKS.odlamkowy && g.kasa === 9000 - 2 * C('odlamkowy'), 'limit granatów'); kup(s, g, 'kamizelka'); ok(g.pancerz === 100, 'kamizelka');
  const p = s.licznik; doWalki(s); ok(p > 15 && s.faza === 'walka', '„Gotowe” skraca czekanie'); const q = g.kasa; kup(s, g, 'molotow'); ok(g.kasa === q && !g.ammo.molotow.mag, 'w czasie walki sklep zamknięty');
  const t = nowy(); kroki(t, 60 * 21); ok(t.faza === 'walka' && t.gracze[0].glowna === 'kos', 'bez zakupów runda i tak się zaczyna, z Kosem w ręku');
  const u = nowy(); kup(u, u.gracze[0], 'zestaw'); ok(u.gracze[0].glowna === 'karabin' && u.gracze[0].kasa >= 0, 'polecany zestaw mieści się w kasie');
}
{ // --- wypłaty, co zostaje i co przepada
  const s = nowy(), [a, b, w, v] = s.gracze; kup(s, a, 'karabin'); kup(s, a, 'blysk'); doWalki(s); const k0 = a.kasa, kw = w.kasa; a.pancerz = 40;
  s.rana(w, 30, a, 'karabin'); ok(a.kasa === k0 + 30, 'trafienie: 1 zł za punkt'); s.rana(w, 500, a, 'karabin', true); ok(a.kasa === k0 + 100 + K.zabojstwo + K.glowa, 'zabójstwo w głowę'); s.rana(v, 45, a, 'karabin'); s.rana(v, 500, b, 'karabin');
  ok(a.kasa === k0 + 145 + K.zabojstwo + K.glowa + K.asysta, 'asysta'); s.rana(b, 999, null, 'upadek'); const k1 = a.kasa; kroki(s, 2); ok(s.faza === 'koniec' && a.kasa === k1 + K.wygrana && w.kasa === kw + K.przegrana, 'wypłata: wygrani i przegrani');
  kroki(s, 60 * 5); ok(s.runda === 2 && a.glowna === 'karabin' && a.ammo.blysk.mag === 1 && a.pancerz === 40 && a.ammo.karabin.mag === 30, 'kto przeżył, zachowuje sprzęt'); ok(b.glowna === 'kos' && !b.pancerz && b.kasa > 0, 'kto zginął, traci sprzęt, ale nie kasę');
  const p = []; for (let i = 0; i < 6; i++) { w.kasa = 0; s._wyplataRundy('A'); p.push(w.kasa); } ok(p[0] === K.przegrana + K.seria && p[5] === K.przegranaMaks, 'za kolejne porażki coraz więcej, do limitu'); for (let i = 0; i < 9; i++) s._wyplataRundy('A'); ok(a.kasa === K.maks, 'górny limit kasy');
  ok(nowy().gracze[0].kasa === K.start, 'nowy mecz zeruje kasę');
}
{ // --- skrzynka z bronią obok sklepu
  const s = nowy(), g = s.gracze[0]; g.kasa = 9000; kup(s, g, 'strzelba'); doWalki(s); const k = s.skrzynki.find((q) => q.typ === 'bron'); k.bron = 'strzelba'; g.ammo.strzelba.zapas = 0; s._otworz(g, k); ok(!g.znal && g.ammo.strzelba.zapas === GRA.BRONIE.strzelba.zapas, 'skrzynka z bronią, którą już masz, daje amunicję'); k.bron = 'pm'; s._otworz(g, k); ok(g.znal === 'pm' && g.glowna === 'strzelba' && GRA.maBron(g, 'pm') && GRA.maBron(g, 'strzelba'), 'inna broń ze skrzynki to druga broń');
}
const cios = (o) => { // o: {tyl, mocny, poziom}
  const s = nowy(), [a, , w] = s.gracze; if (o.poziom) boty(s, o.poziom); doWalki(s); const at = o.atak === 'bot' ? w : a, ce = o.atak === 'bot' ? a : w; naRynku(s, at, ce, 1.2, PRAWO, o.tyl ? PRAWO : LEWO); ce.pancerz = o.pancerz || 0; at.bron = 'noz'; at.zmiana = 0; at.rozkaz[o.mocny ? 'celuj' : 'strzal'] = true; const z = kroki(s, 24); at.rozkaz.strzal = at.rozkaz.celuj = false; return { hp: ce.hp, z, s, at, ce };
};
{ // --- nóż
  ok(cios({ tyl: false }).hp === 65, 'szybki cios z przodu: 35'); ok(cios({ tyl: false, mocny: true }).hp === 30, 'mocny cios z przodu: 70'); ok(cios({ tyl: true, pancerz: 100 }).hp === 0, 'cios w plecy zabija od razu, także w kamizelce');
  const r = cios({ tyl: true }); ok(r.at.kasa === K.start + 100 + K.zabojstwo + K.noz, 'premia za nóż'); ok(cios({ tyl: true, atak: 'bot', poziom: 'latwy' }).hp > 0, 'na Łatwym bot nie zabija gracza jednym ciosem w plecy'); ok(cios({ tyl: true, atak: 'bot', poziom: 'trudny' }).hp === 0, 'na Trudnym już tak');
}
for (const [ruch, jak, wykryje] of [['cichym chodem', { cicho: true }, false], ['w kucki', { kuc: true }, false], ['biegiem', {}, true]]) { // --- podejście od tyłu do prawdziwego bota
  let wyk = 0, zab = 0; const N = 12; for (let i = 0; i < N; i++) {
    const s = nowy(3, 50 + i), [a, b, w] = s.gracze, B = boty(s, 'normalny'), bot = B.lista.find((q) => q.g === w); doWalki(s); naRynku(s, a, w, 9, PRAWO, PRAWO); b.x = -44; bot.yaw = PRAWO; bot.czekaj = 99; bot.rozgl = PRAWO; bot.droga = null; bot.skrT = 99; a.bron = 'noz'; let wie = false;
    for (let t = 0; t < 60 * 9 && w.zywy && !wie; t++) { bot.czekaj = 99; const D = Math.hypot(w.x - a.x, w.z - a.z), blisko = D < 1.3; Object.assign(a.rozkaz, { przod: blisko ? 0 : 1, yaw: Math.atan2(-(w.x - a.x), -(w.z - a.z)), pitch: 0, cicho: !!jak.cicho, kuc: !!jak.kuc, strzal: blisko && a.nast <= 0 }); bot.krok(GRA.KROK); s.krok(); const z = s.zdarzenia; s.zdarzenia = []; for (const e of z) bot.slysz(e); if (bot.podejrzany || bot.cel) wie = true; }
    wyk += wie; zab += !w.zywy;
  } ok(wykryje ? wyk >= N * 0.75 : wyk === 0 && zab === N, `podejście od tyłu ${ruch}: bot się zorientował ${wyk}/${N}, zabity nożem ${zab}/${N}`);
}
{ // --- kto stoi obok, nie słyszy ciosu
  const s = nowy(), [a, , w, v] = s.gracze, B = boty(s, 'trudny'), bot = B.lista.find((q) => q.g === v); doWalki(s); bot.podejrzany = null; naRynku(s, a, w, 1.2, PRAWO, PRAWO); Object.assign(v, { x: 6, z: -32, yaw: PRAWO }); bot.yaw = PRAWO; a.bron = 'noz'; a.zmiana = 0; a.rozkaz.strzal = true; for (const e of kroki(s, 20)) bot.slysz(e); ok(!w.zywy && !bot.podejrzany, 'kolega ofiary nie słyszy ciosu');
}
{ // --- snajperka
  const s = nowy(), [a, , w] = s.gracze; a.kasa = 9000; kup(s, a, 'snajperka'); doWalki(s); const strzal = (celuj, n) => { let tr = 0, nog = 0; for (let i = 0; i < n; i++) { naRynku(s, a, w, 36, PRAWO, LEWO); w.hp = 100; w.zywy = true; w.pancerz = 0; a.ammo.snajperka.mag = 5; a.nast = 0; a.celT = 0; const o = s.oczy(a), k = GRA.katy(w.x - o.x, w.y + 1.1 - o.y, w.z - o.z); Object.assign(a.rozkaz, { yaw: k.yaw, pitch: k.pitch, celuj, strzal: false }); kroki(s, 60); a.punch = 0; a.rozkaz.strzal = true; for (const e of kroki(s, 2)) if (e.typ === 'trafienie' && e.id === w.id) { tr++; nog += e.ile < 100; } a.rozkaz.strzal = false; } return tr; };
  // cel stoi na odsłoniętym rynku; sprawdzamy, że widok nie jest zasłonięty
  naRynku(s, a, w, 36, PRAWO, LEWO); if (!s.swiat.widac(s.oczy(a), { x: w.x, y: 1.1, z: w.z })) console.log('uwaga: zasłonięte pole ostrzału'); const lun = strzal(true, 20), bio = strzal(false, 20); ok(lun >= 19, `przez lunetę trafia z 36 m: ${lun}/20`); ok(bio <= 6, `bez lunety prawie nie trafia: ${bio}/20`);
  w.hp = 100; w.zywy = true; w.pancerz = 0; s.faza = 'walka'; s.rana(w, GRA.BRONIE.snajperka.obrazenia, a, 'snajperka'); ok(!w.zywy, 'trafienie w tułów powala'); w.hp = 100; w.zywy = true; w.pancerz = 100; w.kamizelka = 0.5; s.rana(w, GRA.BRONIE.snajperka.obrazenia, a, 'snajperka'); ok(w.zywy && w.hp <= 15, `kamizelka ledwo ratuje (zostaje ${w.hp})`);
  a.nast = 0; a.ammo.snajperka.mag = 5; a.rozkaz.celuj = true; let n = 0; for (let i = 0; i < 60 * 6; i++) { a.rozkaz.strzal = i % 2 === 0; w.hp = 100; w.zywy = true; s.licznik = 60; s.faza = 'walka'; n += kroki(s, 1).filter((e) => e.typ === 'strzal' && e.id === a.id).length; } ok(n >= 4 && n <= 5, `powolny strzał: ${n} w 6 s`);
}
{ // --- zakupy botów
  for (const p of ['latwy', 'normalny', 'trudny']) { const n = {}; let sn2 = 0; for (let i = 0; i < 60; i++) { const s = new GRA.Symulacja({ mapa: 'miasto', ziarno: 100 + i, gracze: [0, 1, 2, 3, 4, 5].map((k) => ({ nazwa: 'B' + k, druzyna: k < 3 ? 'A' : 'B', bot: true })) }), b = boty(s, p); for (const g of s.gracze) g.kasa = 700 + ((i * 777) % 6000); for (let t = 0; t < 30; t++) { b.krok(GRA.KROK); s.krok(); } for (const g of s.gracze) { n[g.glowna] = (n[g.glowna] || 0) + 1; if (g.kasa < 0) zle++; } for (const d of ['A', 'B']) if (s.gracze.filter((g) => g.druzyna === d && g.glowna === 'snajperka').length > 1) sn2++; } console.log('  ', p, JSON.stringify(n)); ok(p === 'latwy' ? !n.snajperka : n.snajperka > 0, `${p}: snajperki ${p === 'latwy' ? 'nie ma' : 'się zdarzają'}`); ok(!sn2, `${p}: najwyżej jedna snajperka na drużynę`); }
}
console.log(zle ? `ŹLE: ${zle}` : 'OK: kasa, sklep, nóż i snajperka'); process.exit(zle ? 1 : 0);
