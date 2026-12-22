# Sokoły kontra Wilki — strzelanka 3 na 3

## Jak zagrać

Przez internet: https://lukspoland-png.github.io/sokoly-kontra-wilki/

Z dysku:

1. Otwórz folder `CS` na pulpicie (`Desktop\Cloude\CS`).
2. Kliknij dwa razy **`index.html`**. Gra otworzy się w przeglądarce (najlepiej Chrome albo Edge).
3. Wybierz mapę i kliknij **Graj**. Kursor zniknie — myszą się teraz rozglądasz.
4. **Esc** = pauza i odzyskanie kursora.

Gdyby dwuklik nie zadziałał: kliknij dwa razy `URUCHOM-GRE.bat` i nie zamykaj czarnego okna podczas grania.

**Poziom trudności** wybierasz w menu. Na Łatwym (domyślnym) boty wolniej reagują, krócej widzą i częściej pudłują, dostajesz o 40% mniej obrażeń, a gra pomaga celować: celownik robi się czerwony przy wrogu, mysz zwalnia i łatwiej trafić.

**Grafika** (w menu):

- **Niska** — bez cieni i wypukłości, mniej trawy. Dla słabego laptopa.
- **Średnia** (domyślna) — cienie i wypukłe tekstury.
- **Wysoka** — dodatkowo połysk materiałów, odbicia nieba, dokładniejsze cienie i najwięcej trawy.

Gdy komputer nie nadąża, gra sama lekko zmniejsza ostrość obrazu, żeby nie przycinać.

## Sterowanie

| Klawisz | Co robi |
|---|---|
| W A S D | ruch |
| Lewy przycisk myszy | strzał / rzut granatem |
| Prawy przycisk myszy | przybliżenie / lekki, bliski rzut |
| Spacja, C, Shift | skok, kucanie, cichy chód |
| R | przeładowanie |
| 1 2 3 4 lub kółko | karabin, pistolet, granat odłamkowy, granat oślepiający |
| Q, Tab, Esc | poprzednia broń, tabela wyników, pauza |

Kucaj klawiszem **C**, nie Ctrl: Ctrl+W zamyka kartę przeglądarki.

## Stan gry (22.12.2026)

**Działa i jest sprawdzone:** trzy mapy, ruch, skok, kucanie, dwie bronie, oba granaty, boty na trzech poziomach trudności, rundy, wynik, minimapa, lista zabójstw, pauza, obserwowanie kolegów po śmierci, ekran końca meczu. Nowa grafika: żołnierze z animacjami, broń w dłoniach, prawdziwe tekstury i nieba. Testy w Chromium na laptopie z Intel UHD 620: zero błędów w konsoli.

**Czego brakuje:** gry przez internet, sklepu z bronią, noża, wyboru drużyny, sterowania na telefonie i padzie. Koledzy z drużyny nie słuchają poleceń.

**Znane słabości:**

- Rundy są krótkie, zwykle 10–40 sekund.
- Boty rzadko zabijają granatem, a w Lesie i w Mieście rzucają nimi mało.
- W Lesie kule przelatują przez krzaki i korony drzew (krzaki tylko zasłaniają widok). Skały mają prostokątne kolizje, więc kula może trafić tuż obok widocznej krawędzi.
- Na laptopie testowym jest zwykle 57–61 klatek na sekundę (1366×768). Przy pierwszym wczytaniu mapy obraz staje na 1–3 sekundy. Pobiera się wtedy kilka MB, więc na wolnym internecie potrwa to dłużej.
- Postacie nie rzucają prawdziwych cieni, mają tylko miękką plamę pod stopami. Trawa i liście z bliska są płaskie.
- Dźwięki i wygoda celowania nie były oceniane przez człowieka. Firefoksa i Edge nie testowano.

## Dla programisty

Bez budowania i bez instalacji: zwykłe skrypty, wspólna przestrzeń `GRA`, Three.js r188 w `lib/`. Wszystkie ścieżki są względne, więc folder działa też na GitHub Pages.

- `js/symulacja.js`, `fizyka.js`, `nawigacja.js`, `mapy.js`, `boty.js` — zasady gry, bez grafiki; działają też w Node.
- `js/zasoby.js` — wczytuje tekstury i modele z `dane/` (skrypty z danymi, żeby działał dwuklik z dysku).
- `js/scena.js`, `postacie.js`, `efekty.js`, `tekstury.js`, `hud.js`, `dzwiek.js` — obraz i dźwięk.
- `js/wejscie.js` — klawiatura i mysz; `js/gra.js` — menu i pętla główna.
- `testy/trudnosc.js` — porównanie poziomów trudności na symulowanym początkującym graczu.
- `testy/mecz-botow.js` — pełny mecz botów bez przeglądarki.
- `index.html?auto` — pokaz: Twoją postacią też gra bot.

### Multiplayer w przyszłości

Każda postać jest sterowana wyłącznie przez mały obiekt `gracz.rozkaz`. Człowiek i bot wypełniają go tak samo. Symulacja ma stały krok 1/60 s i zwraca zdarzenia oraz `migawka()` (stan do wysłania). Plan: ta sama `Symulacja` na serwerze w Node, klient wysyła rozkazy, serwer odsyła migawki i zdarzenia. Do zrobienia: serwer, połączenie (WebSocket), przewidywanie ruchu i wyrównanie opóźnień.
