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
| Lewy przycisk myszy | strzał / rzut granatem lub koktajlem |
| Prawy przycisk myszy | przybliżenie / lekki, bliski rzut |
| Spacja, C, Shift | skok, kucanie, cichy chód |
| R | przeładowanie |
| **E** | otwarcie skrzynki z zaopatrzeniem |
| 1 2 3 4 lub kółko | karabin, pistolet, granat odłamkowy, granat oślepiający |
| **5** | koktajl Mołotowa |
| **6** | broń znaleziona w skrzynce (strzelba „Żubr” albo pistolet maszynowy „Osa”) |
| Q, Tab, Esc | poprzednia broń, tabela wyników, pauza |

Kucaj klawiszem **C**, nie Ctrl: Ctrl+W zamyka kartę przeglądarki.

## Skrzynki, ogień i zniszczenia

- **Skrzynki z zaopatrzeniem** są zielone, z kolorową tabliczką: broń, amunicja, granaty, kamizelka. Podejdź i naciśnij **E**. Na minimapie to kolorowe kwadraciki. Każda drużyna ma do nich tak samo daleko. Boty też z nich korzystają.
- **Kamizelka** bierze na siebie część obrażeń i się zużywa. Niebieski pasek pod zdrowiem pokazuje, ile zostało.
- **Koktajl Mołotowa** rozbija się przy uderzeniu. Ogień pali się kilka sekund i rani każdego, także rzucającego.
- **Wybuch** robi lej w ziemi (inny w bruku, asfalcie, trawie, betonie i deskach) i rozwala drewno (skrzynie, płoty, meble, deski), murki oraz zamurowane lub zabite deskami przejścia. Grube mury, piętra i granice mapy są niezniszczalne.
- **Szyby** w autobusie i budynkach pękają od strzału i wybuchu. Kula leci dalej.
- **Butle z gazem** (tylko Port) są wysokie, pomarańczowe lub czerwone, ze znakiem ognia. Od strzału, granatu albo ognia wybuchają jak granat, zostawiają płomienie i po chwili odpalają butlę obok.
- **Gaśnice** (tylko Port) wiszą na białych tablicach. Od strzału lub granatu robią słabszy wybuch i chmurę białego proszku, która na ok. 6 sekund zasłania widok także botom. Zabójstwo butlą lub gaśnicą liczy się temu, kto ją odpalił, i ma własną ikonę na liście.
- W nowej rundzie wszystko wraca na miejsce.

## Mapy

| Mapa | Co na niej jest | Czas rundy |
|---|---|---|
| Zamek | dziedziniec, chodnik na murach, stołp i baszta, lochy | do 170 s |
| Las | jar, rzeka z mostem i kładkami, chaty, tartak, ambony | do 170 s |
| Miasto | rynek, sklepy z wnętrzami, autobus z otwartymi drzwiami, podwórka, dachy, przejście podziemne | do 170 s |
| Port | labirynt kontenerów, suwnica, magazyn z antresolą, statek z ładownią | do 180 s |

Na każdej mapie jest co najmniej 6 osobnych tras między bazami. W wodzie idzie się wolno; na brzeg wracasz schodami albo łagodnym zejściem.

## Stan gry (22.12.2026)

**Działa i jest sprawdzone:** cztery mapy, ruch, skok, kucanie, cztery bronie, granaty i koktajl Mołotowa, skrzynki z zaopatrzeniem, kamizelki, niszczenie części mapy, boty na trzech poziomach trudności, rundy, wynik, minimapa, lista zabójstw, pauza, obserwowanie kolegów po śmierci, ekran końca meczu. Testy w Chromium na laptopie z Intel UHD 620: zero błędów w konsoli. Klatki na sekundę na Średniej (1366×768), zwykła gra → ciągłe wybuchy co ok. sekundę:

| Mapa | Zwykle | Wybuchy (średnio) | Wybuchy (najgorsza sekunda) | Najdłuższa klatka przy walących się ścianach |
|---|---|---|---|---|
| Zamek | 59–60 | 60 | 59 | 24 ms (było 117) |
| Miasto | 59–60 | 57–58 | 50–52 | 29–42 ms (było 101) |
| Port | 59–60 | 59–60 | 52–56 | 26–39 ms (było 122) |
| Las | 56–57 | 52–58 | 48–54 | 29–39 ms (było 76) |

Zakres to wyniki kilku pomiarów. Poza Zamkiem 1–2 klatki na kilkanaście sekund ostrzału potrafią przekroczyć 35 ms. W Lesie na Wysokiej jest ok. 52, a przy wybuchach 45. Gdy w tle działa coś cięższego, jest mniej.

**Czego brakuje:** gry przez internet, sklepu z bronią, noża, wyboru drużyny, sterowania na telefonie i padzie. Koledzy z drużyny nie słuchają poleceń.

**Znane słabości:**

- Boty wchodzą na piętra, dachy i do podziemi dużo częściej niż wcześniej, ale do ładowni statku w Porcie nadal rzadko (w co trzeciej–szóstej rundzie).
- Zniszczyć można tylko wybrane miejsca. Rozwalona ściana znika kawałkiem w całości, a nie w dowolnym kształcie.
- Ciężarówka i wózek w Porcie stoją w miejscu: nie da się nimi jeździć ani ich zniszczyć. Pękają tylko szyby ciężarówki, a opony i światła wytrzymują ostrzał. Kabina ciężarówki jest zamknięta także po wybiciu szyb.
- Chmura z gaśnicy przy ścianie lub suficie bywa ucięta prostą krawędzią, a na ziemi widać pod nią prześwit. Słabego wybuchu gaśnicy prawie nigdy nie wystarczy, żeby kogoś zabić.
- Boty rzadko celują w butle: kilka razy na mecz na Normalnym i Trudnym, prawie nigdy na Łatwym. Większość butli wybucha od zabłąkanych kul.
- Leje to złudzenie głębi: nie da się do nich wejść ani w nich schować. Naraz widać najwyżej 12, najstarsze znikają. Z bardzo bliska i pod ostrym kątem widać, że dno jest płaskie.
- Płomienie Mołotowa rysują się na rzeczach stojących w środku ognia, a dym nad nimi to osobne kłęby. Osmalenie potrafi wystawać poza krawędź ściany.
- Światło lamp nie rzuca cieni i nie gaśnie, gdy wybuch zniszczy to, co stało obok.
- Las najmocniej obciąża laptopa. Gra zmniejsza tam ostrość obrazu, żeby utrzymać płynność. Liście są ostre, ale z bliska widać, że gałęzie to płaskie obrazki.
- W Lesie kule przelatują przez krzaki i korony drzew. Skały mają prostokątne kolizje, więc kula może trafić tuż obok widocznej krawędzi.
- Przy pierwszym wczytaniu mapy obraz staje na kilka sekund (w testach 4–6). Pobiera się wtedy kilka MB, więc na wolnym internecie potrwa to dłużej.
- Żołnierze mają nieruchome twarze, a w każdej drużynie wszyscy wyglądają tak samo. Przy szybkim biegu stopy nadal lekko się ślizgają.
- Przy przeładowaniu lewa dłoń trzyma magazynek trochę sztywno. Szkło celownika słabo widać.
- Woda odbija niebo, ale nie odbija statku ani brzegu.
- Dźwięki i wygoda celowania nie były oceniane przez człowieka. Firefoksa i Edge nie testowano.

## Dla programisty

Bez budowania i bez instalacji: zwykłe skrypty, wspólna przestrzeń `GRA`, Three.js r188 w `lib/`. Wszystkie ścieżki są względne, więc folder działa też na GitHub Pages.

- `js/symulacja.js`, `fizyka.js`, `nawigacja.js`, `mapy.js` (klocki do budowania), `mapa-*.js` (mapy), `boty.js` — zasady gry, bez grafiki; działają też w Node.
- `js/zniszczenia.js` — co można zburzyć i jak zmieniają się wtedy kolizje oraz drogi botów; `js/wyposazenie.js` — wymiary mebli i lampy; `js/wybuchowe.js` — butle z gazem i gaśnice (wszystkie działają w Node).
- `js/ruiny.js` — znikające ściany i szyby; `js/meble.js`, `js/rekwizyty.js` — własne modele z kodu; `js/pojazdy.js` — ciężarówka i wózek widłowy w Porcie razem z kolizjami; `js/zapasy.js` — skrzynki z zaopatrzeniem.
- `js/zasoby.js` — wczytuje tekstury i modele z `dane/` (skrypty z danymi, żeby działał dwuklik z dysku).
- `js/swiatlo.js` — cienie postaci, ciemniejsze zakamarki, zacieki i mech, mgła, woda, poświata; `js/zolnierz.js` — żołnierze i ich ruch; `js/postacie.js` — broń i ręce gracza.
- `js/kleby.js` — kłęby ognia i dymu; `js/pozar.js` — płonąca plama po koktajlu Mołotowa; `js/leje.js` — leje i wyrwy (tylko obraz, bez kolizji).
- `js/scena.js`, `efekty.js`, `tekstury.js`, `hud.js`, `dzwiek.js` — obraz i dźwięk.
- `js/wejscie.js` — klawiatura i mysz; `js/gra.js` — menu i pętla główna.
- `testy/trudnosc.js` — porównanie poziomów trudności na symulowanym początkującym graczu.
- `testy/mapy.js <mapa> [mecze] [poziom]` — czy boty wszędzie dojdą, nie zacinają się i kończą mecze.
- `testy/zniszczenia.js <mapa> [mecze] [poziom]` — burzy wszystko, sprawdza drogi botów, reset rundy i mecze.
- `testy/pietra.js <mapa> [mecze] [poziom]` — jak często boty bywają na piętrach, dachach i w podziemiach.
- `testy/wyglad.js [mapa]` — czy nic nie zasłania zejść i czy żadna rzecz nie wisi w powietrzu.
- `testy/zejscia.js [mapa]` — zwykły gracz schodzi i wchodzi każdymi schodami, także po granacie i po resecie rundy.
- `testy/wybuchowe.js` — butle i gaśnice: strzał, granat, ogień, łańcuch, zaliczenie zabójstwa, zasłona, nowa runda.
- `testy/mecz-botow.js` — pełny mecz botów bez przeglądarki.
- `index.html?auto` — pokaz: Twoją postacią też gra bot.

### Multiplayer w przyszłości

Każda postać jest sterowana wyłącznie przez mały obiekt `gracz.rozkaz`. Człowiek i bot wypełniają go tak samo. Symulacja ma stały krok 1/60 s i zwraca zdarzenia oraz `migawka()` (stan do wysłania). Plan: ta sama `Symulacja` na serwerze w Node, klient wysyła rozkazy, serwer odsyła migawki i zdarzenia. Do zrobienia: serwer, połączenie (WebSocket), przewidywanie ruchu i wyrównanie opóźnień.
