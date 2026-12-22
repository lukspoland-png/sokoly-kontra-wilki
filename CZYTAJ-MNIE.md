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
- **Średnia** (domyślna) — cienie (także żołnierzy), wypukłe tekstury, kurz w powietrzu, odbicia na wodzie i szybach.
- **Wysoka** — dodatkowo pełny połysk materiałów, poświata jasnych miejsc, ostrzejsze cienie żołnierzy i najwięcej trawy.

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

## Mapy

| Mapa | Co na niej jest | Czas rundy |
|---|---|---|
| Zamek | dziedziniec, chodnik na murach, stołp i baszta, lochy | do 170 s |
| Las | jar, rzeka z mostem i kładkami, chaty, tartak, ambony | do 170 s |
| Miasto | rynek, sklepy z wnętrzami, podwórka, dachy, przejście podziemne | do 170 s |
| Port | labirynt kontenerów, suwnica, magazyn z antresolą, statek z ładownią | do 180 s |

Na każdej mapie jest co najmniej 6 osobnych tras między bazami. W wodzie idzie się wolno; na brzeg wracasz schodami albo łagodnym zejściem.

## Stan gry (22.12.2026)

**Działa i jest sprawdzone:** cztery mapy, ruch, skok, kucanie, dwie bronie, oba granaty, boty na trzech poziomach trudności, rundy, wynik, minimapa, lista zabójstw, pauza, obserwowanie kolegów po śmierci, ekran końca meczu. Testy w Chromium na laptopie z Intel UHD 620: zero błędów w konsoli, na Średniej (1366×768) średnio 60 klatek na sekundę na Zamku, w Mieście i Porcie oraz ok. 58 w Lesie; na Wysokiej 58–60, a w Lesie ok. 51. Gdy w tle działa coś cięższego, jest mniej.

**Czego brakuje:** gry przez internet, sklepu z bronią, noża, wyboru drużyny, sterowania na telefonie i padzie. Koledzy z drużyny nie słuchają poleceń.

**Znane słabości:**

- W Mieście boty prawie zawsze walczą na ulicach. Na dachy, piętra i do przejścia podziemnego wchodzą rzadko. W Porcie rzadko schodzą do ładowni statku.
- Las najmocniej obciąża laptopa. Gra zmniejsza tam ostrość obrazu, żeby utrzymać płynność. Liście są ostre, ale z bliska widać, że gałęzie to płaskie obrazki.
- Bot potrafi się czasem na kilka sekund zablokować (na Zamku raz na 32 rundy testowe), potem sam rusza dalej.
- W Lesie kule przelatują przez krzaki i korony drzew. Skały mają prostokątne kolizje, więc kula może trafić tuż obok widocznej krawędzi.
- Przy pierwszym wczytaniu mapy obraz staje na kilka sekund (w testach 4–6). Pobiera się wtedy kilka MB, więc na wolnym internecie potrwa to dłużej.
- Żołnierze mają nieruchome twarze, a w każdej drużynie wszyscy wyglądają tak samo. Przy szybkim biegu stopy nadal lekko się ślizgają.
- Przy przeładowaniu lewa dłoń trzyma magazynek trochę sztywno. Szkło celownika słabo widać.
- Woda odbija niebo, ale nie odbija statku ani brzegu.
- Dźwięki i wygoda celowania nie były oceniane przez człowieka. Firefoksa i Edge nie testowano.

## Dla programisty

Bez budowania i bez instalacji: zwykłe skrypty, wspólna przestrzeń `GRA`, Three.js r188 w `lib/`. Wszystkie ścieżki są względne, więc folder działa też na GitHub Pages.

- `js/symulacja.js`, `fizyka.js`, `nawigacja.js`, `mapy.js` (klocki do budowania), `mapa-*.js` (mapy), `boty.js` — zasady gry, bez grafiki; działają też w Node.
- `js/zasoby.js` — wczytuje tekstury i modele z `dane/` (skrypty z danymi, żeby działał dwuklik z dysku).
- `js/swiatlo.js` — cienie postaci, ciemniejsze zakamarki, zacieki i mech, mgła, woda, poświata; `js/zolnierz.js` — żołnierze i ich ruch; `js/postacie.js` — broń i ręce gracza.
- `js/scena.js`, `efekty.js`, `tekstury.js`, `hud.js`, `dzwiek.js` — obraz i dźwięk.
- `js/wejscie.js` — klawiatura i mysz; `js/gra.js` — menu i pętla główna.
- `testy/trudnosc.js` — porównanie poziomów trudności na symulowanym początkującym graczu.
- `testy/mapy.js <mapa> [mecze] [poziom]` — czy boty wszędzie dojdą, nie zacinają się i kończą mecze.
- `testy/mecz-botow.js` — pełny mecz botów bez przeglądarki.
- `index.html?auto` — pokaz: Twoją postacią też gra bot.

### Multiplayer w przyszłości

Każda postać jest sterowana wyłącznie przez mały obiekt `gracz.rozkaz`. Człowiek i bot wypełniają go tak samo. Symulacja ma stały krok 1/60 s i zwraca zdarzenia oraz `migawka()` (stan do wysłania). Plan: ta sama `Symulacja` na serwerze w Node, klient wysyła rozkazy, serwer odsyła migawki i zdarzenia. Do zrobienia: serwer, połączenie (WebSocket), przewidywanie ruchu i wyrównanie opóźnień.
