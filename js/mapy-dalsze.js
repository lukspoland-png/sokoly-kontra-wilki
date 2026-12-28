// DALSZE MAPY: na początku znamy tylko ich nazwę i obrazek. Kod mapy i jej modele pobierają się dopiero, gdy ktoś ją wybierze.
(function (G) {
  'use strict';
  const GRA = G.GRA, PLIKI = {}, idzie = {};
  GRA.mapaZPliku = (id, nazwa, opis, pogody, pliki) => { PLIKI[id] = pliki; GRA.POGODA_MAP[id] = pogody; GRA.LISTA_MAP.push({ id, nazwa, opis, obraz: `mapy/${id}.png` }); };
  const skrypt = (n) => idzie[n] || (idzie[n] = new Promise((ok, zle) => { const s = document.createElement('script'); s.src = `js/${n}.js`; s.onload = () => ok(); s.onerror = () => { delete idzie[n]; s.remove(); zle(new Error('Nie udało się wczytać pliku ' + n)); }; document.head.append(s); }));
  GRA.znanaMapa = (id) => !!(GRA.MAPY[id] || PLIKI[id]);
  // zwraca null, gdy wszystko już jest, albo obietnicę
  GRA.doczytajMape = (id) => (GRA.MAPY[id] || !PLIKI[id] ? null : PLIKI[id].reduce((p, n) => p.then(() => skrypt(n)), Promise.resolve()));
  GRA.mapaZPliku('lotnisko', 'Lotnisko', 'Hala odpraw, hangary i samolot, do którego wchodzi się rękawem albo schodami', ['zlota', 'dzien', 'noc'], ['modele-wspolne', 'modele-lotnisko', 'mapa-lotnisko']);
  GRA.mapaZPliku('stacja', 'Stacja', 'Dworzec, perony, przejście podziemne, kładka i pociąg z otwartymi drzwiami', ['zlota', 'dzien', 'deszcz'], ['modele-wspolne', 'modele-stacja', 'mapa-stacja']);
})(typeof window !== 'undefined' ? window : globalThis);
