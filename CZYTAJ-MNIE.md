# Sokoły kontra Wilki — strzelanka 3 na 3

## Jak zagrać

Przez internet: https://lukspoland-png.github.io/sokoly-kontra-wilki/

Z dysku:

1. Otwórz folder `CS` na pulpicie (`Desktop\Cloude\CS`).
2. Kliknij dwa razy **`index.html`**. Gra otworzy się w przeglądarce (najlepiej Chrome albo Edge).
3. Wybierz mapę i jeden z pięciu trybów (**Bomba**, **Wybij wszystkich**, **Flaga**, **Walka na noże**, **Każdy na każdego**), a na niektórych mapach także pogodę, potem kliknij **Graj**. Kursor zniknie — myszą się teraz rozglądasz.
4. **Esc** = pauza i odzyskanie kursora.

Gdyby dwuklik nie zadziałał: kliknij dwa razy `URUCHOM-GRE.bat` i nie zamykaj czarnego okna podczas grania.

**Poziom trudności** wybierasz w menu. Na Łatwym (domyślnym) boty wolniej reagują, krócej widzą i częściej pudłują, dostajesz o 45% mniej obrażeń, a gra pomaga celować: celownik robi się czerwony przy wrogu, mysz zwalnia i łatwiej trafić. Za rundę dostajesz o jedną czwartą więcej pieniędzy, boty nie kupują snajperki i nie zabijają nożem znienacka.

**Strzał w głowę** zabija wroga od razu: z każdej broni palnej, z każdej odległości, na każdym poziomie, także w kamizelce. Ze strzelby wystarczy jedna śrucina. Na ekranie wyskakuje wtedy na sekundę napis **HEADSHOT!** i słychać dźwięk (działa też na tarcze na strzelnicy). To przywilej gracza: boty trafiające w głowę zadają tyle obrażeń co dawniej.

**Grafika** (w menu i w pauzie, zmiana działa od razu, także w środku meczu):

- **Niska** — najpłynniejsza, dla słabego laptopa. Prostsze chmury i światła, bez wypukłych tekstur.
- **Średnia** (domyślna na laptopie) — chmury z głębią, cienie chmur na ziemi, snopy światła, cienie żołnierzy, wypukłe tekstury, odbicia na wodzie i szybach.
- **Wysoka** — dodatkowo pełny połysk materiałów, dokładniejsze chmury, ostrzejsze cienie żołnierzy i gładsze krawędzie. Dla komputera z dobrą kartą graficzną.
- **Ultra** — najdokładniejsze chmury i światło widoczne w powietrzu. Tylko dla mocnego komputera do gier.

Przy pierwszym uruchomieniu gra sama dobiera poziom do karty graficznej. Gdy wybierzesz go sam, zostaje Twój wybór. Obok jest wyłącznik **Rozbłyski słońca** (smugi w obiektywie, gdy patrzysz w słońce). Na telefonie gra ma własne, lżejsze ustawienia.

Gdy komputer nie nadąża, gra oszczędza najpierw na rzeczach mniej widocznych: wygładzaniu krawędzi, trawie w oddali i cieniach dalekich żołnierzy. Ostrość obrazu zmniejsza dopiero na końcu, a gdy to nic nie daje, wraca do pełnej.

**Laptop z dwiema kartami graficznymi:** Chrome zwykle używa słabszej. W Windows wejdź w Ustawienia → System → Ekran → Grafika, wybierz Chrome i ustaw „Wysoka wydajność”, potem uruchom Chrome od nowa. Na sprawdzanym laptopie (NVIDIA MX110) klatka na Średniej rysuje się wtedy o jedną trzecią do połowy krócej, a nawet Ultra trzymała ok. 60 klatek na sekundę.

## Strzelnica i samouczek

Oba są w menu obok przycisku **Graj**.

**Samouczek** trwa około 3 minut i ma 11 kroków: chodzenie, rozglądanie, strzelanie, celowanie, przeładowanie, kucanie, granat, nóż od tyłu, sklep, rozkazy i bomba. Krok zalicza się, gdy go zrobisz. Klawisz **N** (na telefonie „Pomiń”) pomija krok, a pauza pozwala wyjść. Kto uruchamia grę pierwszy raz, dostaje jedną propozycję samouczka i może odmówić.

**Strzelnica** nie ma limitu czasu ani wrogów. Tarcze stoją od 8 do 60 metrów, trzy jeżdżą po szynach, obok są tarcze za murkiem na granaty i dwa manekiny na nóż. Klawisz **B** (albo „Sklep”) daje każdą broń i wszystkie granaty za darmo. Dalekie i ruchome tarcze są warte więcej punktów, głowa podwójnie (ze strzelby wystarczy jedna śrucina w głowę).

Klawisz **E** (na telefonie „Próba”) zaczyna próbę na 60 sekund. Najlepszy wynik zapamiętuje przeglądarka.

## Muzyka i głosy żołnierzy

W menu i w pauzie są osobno: **Głośność gry**, **Muzyka w menu** (suwak do zera wyłącza) i **Głosy żołnierzy**. Muzyka zaczyna się po pierwszym kliknięciu, bo wcześniej przeglądarka nie pozwala na dźwięk, i cichnie przy wejściu do meczu. Muzyki nie ścisza już zwykłe ustawienie **Głośność gry** (0,7); dopiero niższe ją przycisza, a zero wycisza wszystko.

Żołnierze krzyczą po polsku, np. „Granat!”, „Osłaniaj mnie!”, „Mam flagę!”, i odpowiadają na rozkazy. Kolegów słychać z miejsca, gdzie stoją, a z daleka także przez radio. Wrogów słychać tylko z bliska.

### Jak podmienić okrzyki na własne nagrania

1. Nagraj okrzyk telefonem albo komputerem. Może to być plik mp3, m4a, wav albo ogg.
2. Otwórz folder `glosy`. Są w nim cztery foldery: `glos1`, `glos2`, `glos3` i `glos4`. Każdy to inny żołnierz.
3. Nazwij nagranie tak jak plik, który zastępujesz, np. `granat-1.mp3`, i wrzuć je w jego miejsce. Nagranie `granat-1.m4a` albo `.wav` też zadziała, a stary plik mp3 może wtedy zostać.
4. Kliknij dwa razy **`PODMIEN-GLOSY.bat`** w folderze gry. Nic nie instaluje.
5. Otwórz grę od nowa. Żeby zmianę usłyszeli też inni, trzeba jeszcze wysłać ją na stronę.

Ciszę na początku i różną głośność gra wyrównuje sama. Możesz dodać kolejne wersje: `granat-3`, `granat-4`. Możesz też podmienić dźwięk do napisu HEADSHOT!: plik `dzwieki/headshot.mp3`. Możesz też podmienić muzykę: plik `muzyka/menu.mp3`, ale musi mieć pół sekundy zapasu, a po nim pętlę długości 76,8 s.

| Nazwa pliku | Kiedy |
|---|---|
| `granat`, `uwaga` | rzuca granat; granat wroga leży tuż obok |
| `oslona`, `dostalem`, `padl` | ma mało zdrowia; dostał; zginął kolega |
| `laduje`, `wrog`, `mamgo` | przeładowuje; zaczyna strzelać do wroga; trafił go na dobre |
| `podkladam`, `podlozona`, `rozbrajam`, `rozbrojona`, `mambombe` | bomba |
| `flaga`, `naszaflaga`, `wrocila` | ma flagę wroga; wróg zabrał naszą; nasza wróciła |
| `start`, `wygrana` | początek i wygrana runda |
| `zaMna`, `pilnuj`, `odwolaj`, `droga`, `czas`, `bomba` | odpowiedzi na rozkazy. Tekst na ekranie jest stały, więc nagraj te same słowa (są w `js/okrzyki.js`) |

Nagrywaj tylko siebie albo kogoś, kto się na to zgodził.

## Na telefonie i tablecie

Ten sam link. Gra sama rozpoznaje telefon i włącza sterowanie palcami oraz lżejszą grafikę. Laptop z ekranem dotykowym i myszą zostaje przy myszy. Gdyby gra się pomyliła: menu → **Sterowanie** → „Palce na ekranie” albo „Klawiatura i mysz”. Trzymaj telefon poziomo.

- **Lewy kciuk** chodzi: połóż go gdziekolwiek po lewej i przesuń. Lekko wychylony idzie cicho.
- **Prawy kciuk** rozgląda się, także gdy zaczniesz ruch na przycisku.
- **Broń strzela sama**, gdy celownik jest na wrogu, którego widać, i przestaje, gdy z niego zjedzie. Nie strzela do kolegów, przez ściany, krzaki i biały proszek ani po oślepieniu. Snajperka strzela sama tylko przez lunetę, nóż tylko z bliska, strzelba do 15 m. Wyłączysz to w menu albo w pauzie: „Broń strzela sama”.

| Gdzie | Przyciski |
|---|---|
| prawy dół, duże | Strzał (butla, szyba, ściana), Celuj albo Luneta, Skok, Kucnij, Ładuj |
| nad nimi | Granat, Oślep., Mołotow z liczbą sztuk; widać tylko te, które masz |
| obok „Strzał”, gdy jest potrzebny | Podłóż / Rozbrój (przytrzymaj), Otwórz skrzynkę, Sklep |
| dół, środek | broń główna, pistolet, broń ze skrzynki, nóż |
| lewa strona | Cicho oraz Rozkazy: Za mną, Pilnuj tu, Odwołaj, Komu?, Odłóż bombę albo flagę, Wyniki. W trybie Każdy na każdego zamiast Rozkazów są od razu Wyniki |
| prawa góra | Pauza |

**Granat:** przytrzymaj przycisk, wyceluj żółtymi kropkami, puść. Krótkie stuknięcie rzuca od razu. Żeby nie rzucać, przesuń palec na czerwone pole. Potem wraca poprzednia broń.

Gdy telefon obrócisz pionowo albo przejdziesz do innej aplikacji, gra się zatrzymuje. Pierwszy mecz pobiera ok. 3,5 MB, a potem w tle jeszcze 0,6 MB muzyki i 0,7 MB głosów. Następne mapy mniej, bo część plików jest wspólna. Na iPhonie strona nie może sama włączyć pełnego ekranu; pomaga „Udostępnij → Do ekranu początkowego”.

## Sterowanie na komputerze

| Klawisz | Co robi |
|---|---|
| W A S D | ruch |
| Lewy przycisk myszy | strzał / rzut granatem lub koktajlem / szybki cios nożem |
| Prawy przycisk myszy | przybliżenie, luneta / lekki, bliski rzut / mocny cios nożem |
| Spacja, C, Shift | skok, kucanie, cichy chód |
| R | przeładowanie |
| **E** | naciśnij: otwarcie skrzynki z zaopatrzeniem; przytrzymaj: podłożenie albo rozbrojenie bomby |
| **G** | odłożenie bomby albo flagi na ziemię |
| **Z** | rozkaz „Za mną” |
| **X** | rozkaz „Pilnuj tu” (miejsce, na które patrzysz) |
| **T** | odwołanie rozkazu |
| **F** | komu wydajesz rozkaz: wszystkim albo jednemu koledze |
| **B** | sklep (przed rundą, a w trybach Flaga i Każdy na każdego także po śmierci) |
| 1 2 3 4 lub kółko | broń główna, pistolet, granat odłamkowy, granat oślepiający |
| **5** | koktajl Mołotowa |
| **6** | druga broń, znaleziona w skrzynce (strzelba „Żubr” albo pistolet maszynowy „Osa”) |
| **7** lub **V** | nóż |
| Q, Tab, Esc | poprzednia broń, tabela wyników, pauza |

Kucaj klawiszem **C**, nie Ctrl: Ctrl+W zamyka kartę przeglądarki.

## Nowe tryby

Działają na wszystkich mapach, także w nocy i w deszczu, na komputerze i na telefonie.

### Flaga

Każda drużyna ma flagę w kole przed swoją bazą. Zabierz flagę przeciwnika i dobiegnij z nią do swojego koła. Wygrywa drużyna, która pierwsza zbierze **3 flagi**.

- Flagę bierze się przez dotknięcie. Niosącego widać na ekranie i minimapie obu drużyn. Biega normalnie i może strzelać.
- Gdy niosący zginie albo odłoży flagę (**G**), flaga leży na ziemi. Przeciwnik może ją podnieść i nieść dalej. Gdy dotknie jej ktoś z drużyny, do której należy, od razu wraca do bazy. Gdy nikt jej nie ruszy, wraca sama po 20 sekundach, więc nigdy nie utknie.
- Punkt liczy się także wtedy, gdy Twoja flaga jest akurat zabrana.
- Po śmierci wracasz po **7 sekundach** po swojej stronie mapy.
- Mecz trwa najwyżej 10 minut. Przy remisie jest dogrywka: 2 minuty, następna flaga wygrywa. Potem decydują zabójstwa.
- Boty atakują, bronią, gonią niosącego i osłaniają swojego. Rozkazy „Za mną” i „Pilnuj tu” działają.

### Walka na noże

Tylko noże: bez broni palnej, granatów, sklepu, pieniędzy i skrzynek. Gra się **rundami, tak jak w zwykłym meczu**, bo wtedy każde starcie się liczy. Liczbę wygranych rund wybierasz w menu.

- Cios w plecy zabija od razu, z przodu trzeba trafić kilka razy.
- Runda trwa najwyżej 100 sekund. Po 40 sekundach wszystkich widać na minimapie, a boty idą prosto na siebie.
- Gdy czas się skończy, wygrywa drużyna, w której żyje więcej osób, a przy równej liczbie ta, która ma więcej zdrowia.

### Każdy na każdego

Bez drużyn: pięć botów walczy z Tobą i ze sobą nawzajem. Wygrywa ten, kto pierwszy zabije **20 razy**.

- Wracasz po **3 sekundach**, z dala od innych.
- Miejsca w tabeli widać cały czas po lewej, a pełną tabelę pod **Tab** (na telefonie przycisk Wyniki). Na minimapie pojawia się ten, kto strzela w pobliżu.
- Po 10 minutach wygrywa ten, kto ma najwięcej zabójstw, a przy równej liczbie ten, kto rzadziej ginął.
- Rozkazów nie ma, bo nie ma kolegów.

### Powroty do gry i sklep (Flaga, Każdy na każdego)

- Po powrocie przez 2,5–3 sekundy nic Cię nie zrani (niebieska poświata). Ochrona znika, gdy zaatakujesz albo weźmiesz flagę. Broń na telefonie nie strzela sama do chronionych.
- Zaczynasz z 2000 zł i masz 20 sekund na zakupy. Potem sklep otwierasz tylko po śmierci: **B** albo przycisk Sklep. Z otwartym sklepem możesz czekać najwyżej 20 sekund dłużej.
- Główna broń zostaje po śmierci, a naboje wracają. Kamizelka, granaty i broń ze skrzynki przepadają.
- Pieniądze dostajesz za zabójstwa, a we Fladze także za doniesienie (500 zł, koledzy po 200 zł) i odzyskanie flagi (100 zł).
- Skrzynki napełniają się po 45 sekundach. Zburzone ściany zostają zburzone do końca meczu.

### Ile trwa mecz

Zmierzone w meczach samych botów (Normalny) i z udawanym początkującym graczem (Łatwy):

| Tryb | Łatwy | Normalny |
|---|---|---|
| Flaga | zwykle ok. 5 min (1,5–10) | zwykle ok. 5 min (1,5–9) |
| Walka na noże, do 5 rund | zwykle 4–5 min | zwykle 3–4 min |
| Każdy na każdego | zwykle 3–4 min | zwykle ok. 4 min |

## Tryb z bombą

Domyślny. Jedna drużyna podkłada bombę, druga jej w tym przeszkadza. Na początku każdej rundy gra pisze, co masz zrobić i gdzie iść. Zaczynasz w ataku, a role zamieniają się raz w meczu: po 2, 4 albo 7 rundach, zależnie od tego, do ilu wygranych gracie. Na każdej mapie są dwa miejsca podłożenia: żółte koła z numerem na ziemi, słupki z tabliczką, znaczniki na ekranie i na minimapie.

- **Atak:** bombę niesie jeden z was. Wejdź z nią w koło i trzymaj **E** przez 2,6 sekundy. Puszczenie klawisza albo ruch przerywa. Gdy niosący zginie, bomba leży na ziemi i podnosi ją każdy z atakujących, kto na nią wejdzie.
- **Obrona:** pilnujcie obu miejsc. Podłożoną bombę rozbrajasz, trzymając **E** przez 5 sekund.
- Na podłożenie jest 120 sekund (na Łatwym 140). Bomba wybucha po 45 sekundach (na Łatwym po 60). Pika coraz szybciej, a na końcu robi duży wybuch, który rani obie drużyny.

| Co się stało | Kto wygrywa rundę |
|---|---|
| bomba wybuchła | atak |
| bomba rozbrojona | obrona |
| czas minął, a bomby nie podłożono | obrona |
| zginęli wszyscy obrońcy | atak |
| zginęli wszyscy atakujący przed podłożeniem | obrona |
| zginęli wszyscy atakujący po podłożeniu | nikt od razu: obrona musi jeszcze zdążyć rozbroić |

Remisów w tym trybie nie ma. Podkładanie zaczęte przed końcem czasu można dokończyć.

## Rozkazy dla kolegów

**Z** „Za mną”, **X** „Pilnuj tu”, **T** odwołanie. Domyślnie słuchają wszyscy; **F** przełącza na jednego kolegę. Koledzy odpowiadają napisem i krótkim sygnałem, lista po lewej pokazuje, kto co robi, a pilnowane miejsce ma znacznik na ekranie i minimapie. Z rozkazem nadal strzelają, uciekają z ognia i ustępują Ci drogi.

- Rozkaz znika, gdy kolega zginie, i na początku nowej rundy. „Za mną” znika też po Twojej śmierci, „Pilnuj tu” zostaje.
- Gdy wróg podłoży bombę, obrońcy porzucają rozkazy i idą rozbrajać. Możesz wydać im nowe.
- Kolega z bombą idzie za Tobą, ale gdy zostaje mało czasu, sam rusza ją podłożyć.

## Kasa i sklep

Przed każdą rundą masz 20 sekund na zakupy. Sklep otwiera się sam. Kupujesz myszą albo klawiszami 1–9, **F** kupuje polecany zestaw, **Backspace** cofa ostatni zakup, **Enter** lub spacja kończy. **B** zamyka i otwiera sklep, **Esc** to pauza. Możesz nic nie kupić: karabinek „Kos”, pistolet „Wrona” i nóż są zawsze za darmo.

| Klawisz | Towar | Cena |
|---|---|---|
| 1 | pistolet maszynowy „Osa” | 900 zł |
| 2 | strzelba „Żubr” | 1200 zł |
| 3 | karabin „Bielik” | 1800 zł |
| 4 | karabin snajperski „Puszczyk” (luneta) | 2800 zł |
| 5 | karabin maszynowy „Tur” (75 naboi) | 3200 zł |
| 6 | kamizelka | 600 zł |
| 7 | granat odłamkowy (najwyżej 2) | 300 zł |
| 8 | granat oślepiający (najwyżej 3) | 200 zł |
| 9 | koktajl Mołotowa (najwyżej 2) | 350 zł |

| Za co | Ile |
|---|---|
| start meczu | 2000 zł |
| trafienie | 1 zł za każdy punkt obrażeń |
| zabójstwo | 200 zł, strzałem w głowę +50 zł, nożem +300 zł |
| asysta | 100 zł |
| wygrana runda | 1400 zł (na Łatwym Ty: 1750 zł) |
| przegrana runda | 900 zł, za każdą kolejną z rzędu o 300 zł więcej, do 1800 zł (na Łatwym Ty o jedną czwartą więcej) |
| podłożenie bomby | 300 zł |
| rozbrojenie bomby | 400 zł |
| przegrany atak, ale z podłożoną bombą | 250 zł dodatkowo dla każdego w drużynie |
| remis (tylko „Wybij wszystkich”) | 1000 zł (na Łatwym Ty: 1250 zł) |

- **Przeżyjesz rundę** — zostają broń, granaty i to, co zostało z kamizelki. Zdrowie i naboje są uzupełniane za darmo.
- **Zginiesz** — sprzęt przepada, pieniądze zostają. Zaczynasz z „Kosem”, pistoletem i nożem.
- Uzbierasz najwyżej 9000 zł. Nowy mecz zaczyna się znowu od 2000 zł.
- Kupiona broń zastępuje poprzednią, bez zwrotu pieniędzy. Broń ze skrzynki nosisz jako drugą.
- Boty zarabiają i kupują według tych samych zasad i cen. Snajperkę ma najwyżej jeden bot w drużynie, i to dopiero od Normalnego.

**Snajperka:** prawy przycisk to luneta. Odczekaj chwilę, aż czerwona kropka przestanie blednąć, i stój w miejscu. Trafienie w tułów zabija wroga bez kamizelki. Bez lunety prawie nie trafia.

**Nóż:** lewy przycisk to szybki cios (35 obrażeń), prawy mocny (70). Cios w plecy zabija od razu, także w kamizelce. Boty nie słyszą ciosu ani cichego chodu (Shift) i kucania (C), za to bieg słyszą.

## Skrzynki, ogień i zniszczenia

- **Skrzynki z zaopatrzeniem** są zielone, z kolorową tabliczką: broń, amunicja, granaty, kamizelka. Podejdź i naciśnij **E**. Na minimapie to kolorowe kwadraciki. Każda drużyna ma do nich tak samo daleko. Boty też z nich korzystają. Są za darmo, więc ratują, gdy brakuje pieniędzy. Jeśli w skrzynce jest broń, którą już masz, dostajesz do niej pełną amunicję.
- **Kamizelka** bierze na siebie część obrażeń i się zużywa. Niebieski pasek pod zdrowiem pokazuje, ile zostało.
- **Koktajl Mołotowa** rozbija się przy uderzeniu. Ogień pali się kilka sekund i rani każdego, także rzucającego.
- **Wybuch** robi lej w ziemi (inny w bruku, asfalcie, trawie, betonie i deskach) i rozwala drewno (skrzynie, płoty, meble, deski), murki oraz zamurowane lub zabite deskami przejścia. Grube mury, piętra i granice mapy są niezniszczalne.
- **Szyby** w autobusie i budynkach pękają od strzału i wybuchu. Kula leci dalej.
- **Butle z gazem** (tylko Port) są wysokie, pomarańczowe lub czerwone, ze znakiem ognia. Od strzału, granatu albo ognia wybuchają jak granat, zostawiają płomienie i po chwili odpalają butlę obok.
- **Gaśnice** (tylko Port) wiszą na białych tablicach. Od strzału lub granatu robią słabszy wybuch i chmurę białego proszku, która na ok. 6 sekund zasłania widok także botom. Zabójstwo butlą lub gaśnicą liczy się temu, kto ją odpalił, i ma własną ikonę na liście.
- W nowej rundzie wszystko wraca na miejsce.

## Mapy

| Mapa | Co na niej jest | Czas rundy („Wybij wszystkich”) |
|---|---|---|
| Zamek | dziedziniec, chodnik na murach, stołp i baszta, lochy | do 170 s |
| Miasto | rynek, sklepy z wnętrzami, autobus z otwartymi drzwiami, podwórka, dachy, przejście podziemne | do 170 s |
| Port | labirynt kontenerów, suwnica, magazyn z antresolą, statek z ładownią | do 180 s |
| Lotnisko | hala odpraw z taśmą bagażową i bramkami, poczekalnia na piętrze, rękaw, samolot, do którego się wchodzi, dwa hangary, cysterny, wózki i autobusy | do 180 s |
| Stacja | dworzec „Zalesin Główny” z kasami i tablicą odjazdów, perony, przejście podziemne, kładka, pociąg z otwartymi drzwiami, wagony towarowe, nastawnia, lokomotywownie | do 180 s |

Na każdej mapie jest co najmniej 6 osobnych tras między bazami. W wodzie idzie się wolno; na brzeg wracasz schodami albo łagodnym zejściem.

Lotnisko i Stacja pobierają się dopiero po wybraniu (razem z zapowiedziami ok. 0,15 MB każda, reszta plików jest wspólna z innymi mapami). Co pół minuty do minuty słychać tam zapowiedź z megafonu albo samolot czy pociąg w oddali. Zapowiedzi wyłącza ta sama opcja co głosy żołnierzy. Nazwy stacji, miejscowości i przewoźników są wymyślone.

## Pogoda i pora dnia

Wybierasz w menu, pod trybem gry. Domyślna jest **złota godzina**: niskie, ciepłe słońce i wielkie chmury.

| Mapa | Złota godzina | Dzień | Noc | Deszcz |
|---|---|---|---|---|
| Zamek | tak | tak | tak | — |
| Miasto | tak | tak | tak | tak |
| Port | tak | tak | — | tak |
| Lotnisko | tak | tak | tak | — |
| Stacja | tak | tak | — | tak |

- **Złota godzina:** długie cienie, chmury z głębią i ich cienie płynące po ziemi, snopy światła i rozbłyski, gdy patrzysz w słońce. Słońce świeci z boku mapy, więc żadna drużyna nie gra całego meczu pod światło. Boty pod słońce widzą bliżej (najmniej 60% zwykłego zasięgu), nigdy dalej niż w dzień.
- **Lampy:** w dzień i o złotej godzinie na dworze i pod wiatami są zgaszone. Świecą we wnętrzach i pod ziemią, bo byłoby tam ciemno. Palą się też pochodnie, światła pojazdów, semafory i światła ostrzegawcze.
- **Noc:** świecą księżyc, latarnie, pochodnie i okna, a strzał na moment rozjaśnia okolicę. Opaski na ramionach lekko świecą, żeby było widać, kto swój. Latarki nie ma.
- **Deszcz:** mokre nawierzchnie, kałuże, krople i szum. Pod dachem i w podziemiach jest sucho i ciszej.
- **Boty też gorzej widzą.** W nocy zauważają wroga najwyżej z 30 m (w świetle lampy albo zaraz po strzale z dalszej odległości), w deszczu z 42 m. W deszczu kroki słychać z 8 m zamiast 13 m.

## Wygląd broni

Broń jest zniszczona i ciężka: matowy oliwkowo-brązowy lakier z jaśniejszymi przetarciami na krawędziach, długie rysy, brud w zagłębieniach, śruby, płyty, żebrowane wloty i nazwa broni wybita na boku. Na komputerze, na telefonie i w rękach innych żołnierzy to te same modele, tylko w prostszych wersjach. Broń nie zasłania więcej ekranu niż dawniej, a celownik pokazuje to samo miejsce co wcześniej.

| Broń | Po czym ją poznasz |
|---|---|
| „Bielik” | oliwkowo-brązowy, sześć okien w łożu, duży kanciasty celownik, jasna stopka magazynka |
| „Osa” | grafitowa z żółtymi znakami, gruby okrągły tłumik, kolba z prętów |
| „Żubr” | stalowa z brązowym czółenkiem, czerwone naboje na boku |
| „Kos” | drewniane łoże i kolba, okrągły przeziernik |
| „Puszczyk” | zielony, długa lufa, luneta |
| „Tur” | piaskowy, wielka skrzynka z taśmą, uchwyt do przenoszenia |
| „Wrona” | czarny zamek, brązowy chwyt |

Szybkość na Średniej (1366×768, Intel UHD 620, złota godzina), próby bez zakłóceń: Miasto 58–60 kl./s, Zamek 59 kl./s; poprzednia wersja 56–59. Rysowanie samych rąk z bronią na Średniej i Niskiej trwa odrobinę krócej niż dawniej, a w emulacji telefonu o ok. 0,1 ms dłużej; cała klatka na telefonie bez zmian. Na prawdziwym telefonie tego nie sprawdzono.

## Żołnierze

W każdej drużynie są trzy różne postacie: inna twarz, karnacja, sylwetka, nakrycie głowy, wyposażenie i własna naszywka na prawym ramieniu. Wygląd nie zmienia się przez cały mecz. Drużynę poznasz po kolorze munduru i opasce: niebieskie Sokoły, pomarańczowe Wilki. Trafia się wszystkich tak samo łatwo, hełm czy kapelusz niczego nie zmienia. Z bliska żołnierze mrugają, rozglądają się, ruszają ustami przy meldunkach i krzywią się przy strzale i trafieniu.

## Stan gry (28.12.2026)

### Nowa grafika: pomiary z 28.12.2026

Laptop z dwiema kartami, okno 1366×768, przeglądarka bez okna, w tle zwykłe programy właściciela. Przez 25–45 s za gracza grał bot. „Przed” to poprzednia wersja w dzień, „po” to nowa wersja o złotej godzinie. Ostrość 1,00 = pełna.

| Mapa (Średnia, Intel UHD 620) | Klatki na sekundę przed | po | Klatki dłuższe niż 25 ms przed | po | Ostrość po |
|---|---|---|---|---|---|
| Zamek | 59,8 | 60,0 | 0,3% | 0,0% | 1,00 |
| Miasto | 59,3 | 59,8 | 0,9% | 0,1% | 1,00 |
| Port | 57,1–57,8 | 59,0–59,1 | 2,4–3,5% | 1,1–1,5% | 1,00 |
| Lotnisko | 57,4–57,7 | 59,8–60,0 | 3,0–3,8% | 0,0–0,4% | 1,00 |
| Stacja | 55,6–57,4 | 59,7–60,0 | 3,8–5,0% | 0,1–0,5% | 1,00 |

Ile czasu karta graficzna rysuje jedną klatkę, w milisekundach (najlżejsze i najcięższe z 15 miejsc na 5 mapach). Na 60 klatek na sekundę wolno zużyć 16,7 ms:

| Poziom | Założony budżet | Intel UHD 620 przed | Intel po | NVIDIA MX110 po |
|---|---|---|---|---|
| Niska | 10 | 4,3–7,9 | 4,8–10,1 | nie mierzono |
| Średnia | 13 | 8,1–11,3 | 9,0–12,7 | 3,7–8,8 |
| Wysoka | 17 (słaba karta), 12 (lepsza) | 14,4–19,0 | 14,3–19,6 | 5,3–11,7 |
| Ultra | bez limitu na Intelu | nie było | 21,6–39,2 | 13,4–23,7 |

W prawdziwej grze: Niska 60 kl./s (Intel, Miasto i Stacja). Wysoka na Intelu 57–60 (Miasto, Port, Stacja), na NVIDII ok. 60. **Ultra na Intelu to 40–52 kl./s ze zrywami do kilkunastu**, więc nie jest dla tej karty; na NVIDII ok. 60 (Miasto, Port, Stacja), ale z małym zapasem.

Pobieranie do pierwszego meczu, przed → po: komputer 11,9 → 11,5 MB (Zamek), na pozostałych mapach bez zmian (10,5–12,2 MB); telefon 3,4–3,7 MB, bez zmian. Czas wczytywania też bez wyraźnej zmiany.

### Wcześniejsze pomiary (24.12.2026)

**Działa i jest sprawdzone:** tryb z bombą i tryb „Wybij wszystkich”, rozkazy dla kolegów, pięć map, złota godzina, dzień, noc i deszcz, różni żołnierze z ruchomą twarzą, ruch, skok, kucanie, sklep i kasa, siedem broni palnych i nóż, granaty i koktajl Mołotowa, skrzynki z zaopatrzeniem, kamizelki, niszczenie części mapy, boty na trzech poziomach trudności, rundy, wynik, minimapa, lista zabójstw, pauza, obserwowanie kolegów po śmierci, ekran końca meczu. Testy w Chromium na laptopie z Intel UHD 620: zero błędów w konsoli. Klatki na sekundę na Średniej (1366×768), zwykła gra → ciągłe wybuchy co ok. sekundę:

| Mapa | Zwykle | Wybuchy (średnio) | Wybuchy (najgorsza sekunda) | Najdłuższa klatka przy walących się ścianach |
|---|---|---|---|---|
| Zamek | 59–60 | 60 | 59 | 24 ms (było 117) |
| Miasto | 59–60 | 57–58 | 50–52 | 29–42 ms (było 101) |
| Port | 59–60 | 59–60 | 52–56 | 26–39 ms (było 122) |

Zakres to wyniki kilku pomiarów. Poza Zamkiem 1–2 klatki na kilkanaście sekund ostrzału potrafią przekroczyć 35 ms. Gdy w tle działa coś cięższego, jest mniej. Tabela pochodzi sprzed dodania bomby. Potem obie wersje porównano obok siebie w tych samych miejscach map, przy włączonym w tle programie do projektowania, i klatka liczyła się tak samo długo.

Tabela wyżej jest sprzed dodania nowych żołnierzy, pogody i bomby. Po nich gra zwolniła i na komputerze utrzymywała płynność, rozmazując obraz do 65% ostrości. 24.12.2026 to poprawiono. Pomiar: laptop z Intel UHD 620, Średnia, okno 1366×768, prawdziwa gra, stara i nowa wersja na przemian, w tle zwykłe programy. „@” oznacza ostrość (1,00 = pełna):

| Mapa | Przed | Po | Przy ostrości zablokowanej na 1,00: przed → po |
|---|---|---|---|
| Port | 54 @ 0,71 i 45 @ 0,65 | 54 @ 0,93 i 47 @ 0,93 | 49 i 34 → 60 i 49 |
| Port, deszcz | 33 @ 0,65 i 55 @ 0,81 | 46 @ 0,90 i 55 @ 1,00 | 39 i 51 → 34 i 51 |
| Miasto | 56 @ 0,73 i 56 @ 0,73 | 58 @ 1,00 i 55 @ 1,00 | 51 i 46 → 54 i 54 |
| Miasto, noc | 57 @ 0,81 i 59 @ 0,69 | 44 @ 0,94 i 60 @ 1,00 | 51 i 58 → 34 i 60 |
| Zamek | 59 @ 0,89 | 58 @ 1,00 i 59 @ 1,00 | 55 → 56 i 58 |
| Zamek, noc | 46 @ 0,65 i 57 @ 0,96 | 60 @ 0,99 i 56 @ 1,00 | 41 i 56 → 53 i 57 |

Wyniki tego samego miejsca potrafią się różnić o kilkanaście klatek, bo laptop zwalnia, gdy się nagrzeje albo coś działa w tle. W oknie 1920×1080 gra liczy teraz ok. 1,5–1,8 razy więcej punktów obrazu niż przedtem: Port 47 → 48, Miasto nocą 48 → 53 kl./s, z ostrością 0,68–0,75.

Wczytanie mapy od kliknięcia „Graj”, w sekundach:

| Mapa | Zaraz po otwarciu strony | Po 8 s w menu | Kolejna wizyta, po 8 s w menu | Telefon w emulacji |
|---|---|---|---|---|
| Port | 13–15 → 10 | 7,6 → 5,2 | 5,0 → 1,8 | 5,0 → 3,8 |
| Miasto | 13–15 → 10–11 | 6,5 → 4,2 | 4,0 → 1,2 | 4,5 → 3,1 |
| Zamek | 14 → 9 | 6,2 → 3,4 | 3,3 → 1,1 | 4,0 → 2,6 |

Kolejne mapy w tej samej wizycie wczytują się na komputerze w 1–5 s.

Lotnisko i Stacja, ten sam laptop, Średnia 1366×768, pełna ostrość, przeglądarka bez okna:

| Mapa | Klatki na sekundę | Bez ograniczenia do 60 | Od „Graj” do gry |
|---|---|---|---|
| Miasto (dla porównania) | 60 | 89 | 7,7–8,6 s |
| Lotnisko | 59–60 | 89, nocą 86 | 7–9 s, nocą 9–11 s |
| Stacja | 60 | 77, w deszczu 81 | ok. 9 s, w deszczu ok. 11 s |

Równe szanse na nowych mapach, mecze botów na Normalnym:

| Mapa i tryb | Mecze | Sokoły : Wilki | Uwagi |
|---|---|---|---|
| Stacja, Wybij wszystkich | 71 | 36 : 35 | rundy 236 : 246 |
| Stacja, Bomba | 63 | 27 : 36 | rundy 208 : 228, bomba podłożona w 64% rund |
| Lotnisko, Bomba | 85 | 45 : 40 | rundy 293 : 277, bomba podłożona w 44% rund (na starych mapach 35–64%) |
| Lotnisko, Wybij wszystkich | 129 | 57 : 72 | rundy 394 : 444, różnica na granicy przypadku |
| Lotnisko, Flaga | 127 | 70 : 57 | mecz zwykle ok. 5 minut, żaden nie trwał pełnych 10 |

**Czego brakuje:** gry przez internet, wyboru drużyny, sterowania na padzie.

W hali Lotniska po dodaniu wystroju klatka rysuje się o ok. 1,2 ms dłużej (ok. 12 ms zamiast 11), co nadal mieści się w 60 kl./s. W innych miejscach nic się nie zmieniło.

**Znane słabości:**

- Ultra jest za ciężka dla wbudowanej karty Intel. Wysoka działa na niej na granicy możliwości.
- Chmury to obraz nieba odświeżany po kawałku, a nie prawdziwe obiekty: nie da się w nie wlecieć, a przy horyzoncie są trochę bardziej miękkie.
- Słońce o złotej godzinie stoi w miejscu; płyną tylko chmury i ich cienie. Cień chmury jest miękki i łatwiej go zauważyć na otwartym placu niż w wąskiej ulicy.
- Na telefonie i na Niskiej chmury i snopy światła są prostsze. Nowego wyglądu nie sprawdzono na prawdziwym telefonie, tylko w emulacji.
- Na prawdziwym telefonie grała dotąd jedna osoba, na jednym aparacie. Resztę sprawdzono w emulacji (Android 640×360 i 915×412, iPhone 844×390, tablet) i krótko w silniku Safari. Emulacja nie mierzy prędkości telefonu. Przy procesorze sztucznie zwolnionym 4 razy starsza wersja miała w Mieście ok. 28–33 kl./s i wczytywała się 24–29 s; po przyspieszeniu wczytywania tego nie powtórzono.
- Nowe tryby grały dotąd tylko boty i program udający początkującego gracza. Długość meczów i ceny mogą wymagać poprawek po prawdziwej grze.
- Czas meczu na flagi jest nierówny: od półtorej minuty do pełnych 10 minut. Boty nie umawiają się na wspólny atak.
- Na Łatwym w trybie Każdy na każdego i na noże udawany początkujący wygrywa prawie zawsze. Kto chce trudniej, niech wybierze Normalny.
- Na telefonie grafika jest prostsza: mniejsze i gładkie tekstury, nieruchome twarze bez bród, w menu nieruchome tło.
- W trybie z bombą boty na Normalnym podkładają bombę w około połowie rund w Zamku i Mieście, a w 65–70% w Porcie. Sam wybuch bomby widać rzadko, bo rundę zwykle kończy wybicie jednej z drużyn albo rozbrojenie.
- W meczach botów na Normalnym atak wygrywa zwykle 40–55% rund. Role się zamieniają, więc obie drużyny mają to samo. W trybie „Wybij wszystkich” w Mieście Sokoły wygrywają ok. 60% rund, a tam stron się nie zamienia.
- Boty nie udają podkładania, nie rzucają dymu i nie ustalają między sobą planu.
- Ceny i zarobki są dobrane na podstawie meczów botów, nie prawdziwych graczy. Mogą wymagać poprawek.
- Luneta ma jedno przybliżenie. Kółko myszy zmienia wtedy broń, a nie powiększenie.
- Żołnierz ze snajperką nie rusza zamkiem po strzale, gdy patrzysz na niego z boku. Widać to tylko we własnych rękach.
- Boty rzadko używają noża, a strzelbą wolą podejść bliżej, więc na otwartym terenie łatwo je trafić.
- Boty wchodzą na piętra, dachy i do podziemi dużo częściej niż wcześniej, ale do ładowni statku w Porcie nadal rzadko (w co trzeciej–szóstej rundzie).
- Zniszczyć można tylko wybrane miejsca. Rozwalona ściana znika kawałkiem w całości, a nie w dowolnym kształcie.
- Ciężarówka i wózek w Porcie stoją w miejscu: nie da się nimi jeździć ani ich zniszczyć. Pękają tylko szyby ciężarówki, a opony i światła wytrzymują ostrzał. Kabina ciężarówki jest zamknięta także po wybiciu szyb.
- Chmura z gaśnicy przy ścianie lub suficie bywa ucięta prostą krawędzią, a na ziemi widać pod nią prześwit. Słabego wybuchu gaśnicy prawie nigdy nie wystarczy, żeby kogoś zabić.
- Boty rzadko celują w butle: kilka razy na mecz na Normalnym i Trudnym, prawie nigdy na Łatwym. Większość butli wybucha od zabłąkanych kul.
- Leje to złudzenie głębi: nie da się do nich wejść ani w nich schować. Naraz widać najwyżej 12, najstarsze znikają. Z bardzo bliska i pod ostrym kątem widać, że dno jest płaskie.
- Płomienie Mołotowa rysują się na rzeczach stojących w środku ognia, a dym nad nimi to osobne kłęby. Osmalenie potrafi wystawać poza krawędź ściany.
- Światło lamp nie rzuca cieni i nie gaśnie, gdy wybuch zniszczy to, co stało obok.
- Przy pierwszym wczytaniu pobiera się kilka MB, więc na wolnym internecie potrwa to dłużej. Pasek postępu miejscami staje na pół sekundy, a przy pierwszym uruchomieniu czasem na 1–2 s.
- Z bardzo bliska broda ma postrzępiony brzeg, a skóra jest trochę plamista. Dłonie i mundur mają wszyscy w drużynie takie same. Miny widać tylko z kilku metrów, dalej twarz jest nieruchoma.
- W nocy i w deszczu światło lamp jest policzone na stałe: nie miga i nie rzuca cieni postaci. Kałuże odbijają niebo i jasność lamp, ale nie budynki ani żołnierzy.
- Szumu deszczu nikt jeszcze nie słuchał i nie ocenił.
- Przy szybkim biegu stopy nadal lekko się ślizgają.
- Przez lunetę snajperki nie widać broni ani rąk, więc nie widać też ognia z lufy. W chwili puszczania broni palce potrafią na moment zahaczyć o nią o kilka milimetrów. Szkło celownika słabo widać.
- Z biodra bok broni widać pod ostrym kątem, więc rysy i napisy najlepiej wychodzą przy przeładowaniu. Z prawej strony (widać ją tylko u innych żołnierzy) broń ma przetarte krawędzie, ale nie ma rys ani napisów. Nowego wyglądu nie sprawdzono na prawdziwym telefonie.
- Woda odbija niebo, ale nie odbija statku ani brzegu.
- Lotnisko i Stację sprawdzały dotąd tylko boty i zrzuty ekranu, nie prawdziwi gracze. Na telefonie sprawdzono je tylko w emulacji. Pojazdami nie da się jeździć, a pociąg i samolot stoją.
- Na Lotnisku i Stacji boty zacinają się już bardzo rzadko (Stacja: 0 razy w 134 meczach na Normalnym, Lotnisko: 2 krótkie razy w 180 meczach ostatniej wersji; na Łatwym zdarza się to pojedynczo na 3–5 s). Gdy obok płonie Mołotow, bot czeka, aż ogień zgaśnie, i to jest celowe.
- Na Lotnisku boty podkładają bombę częściej w hali (przy odbiorze bagażu) niż w hangarze. Na Łatwym mecz o flagę na Stacji trwa nadal długo, często 8–10 minut.
- Głosy żołnierzy są z syntezatora, więc brzmią trochę sztucznie, a krzyk to głośniejsza mowa. Cztery postacie powstały z dwóch głosów. Sprawdził je program do rozpoznawania mowy, a nie człowiek. Głośność muzyki zmierzył program, a nie człowiek.
- Dźwięki i wygoda celowania nie były oceniane przez człowieka. Firefoksa i Edge nie testowano.

## Dla programisty

Bez budowania i bez instalacji: zwykłe skrypty, wspólna przestrzeń `GRA`, Three.js r188 w `lib/`. Wszystkie ścieżki są względne, więc folder działa też na GitHub Pages.

- `js/symulacja.js`, `fizyka.js`, `nawigacja.js`, `mapy.js` (klocki do budowania), `mapa-*.js` (mapy), `boty.js` — zasady gry, bez grafiki; działają też w Node.
- `js/zniszczenia.js` — co można zburzyć i jak zmieniają się wtedy kolizje oraz drogi botów; `js/wyposazenie.js` — wymiary mebli i lampy; `js/wybuchowe.js` — butle z gazem i gaśnice; `js/ekonomia.js` — kasa, ceny, zarobki, zakupy; `js/noz.js` — nóż; `js/bomba.js` — tryb z bombą, miejsca podłożenia i zasady wygranej; `js/rozkazy.js` — rozkazy; `js/zadania.js` — co boty robią z bombą i rozkazami (wszystkie działają w Node).
- `js/widok-bomby.js` — model bomby, koła na ziemi i tabliczki.
- `js/ruiny.js` — znikające ściany i szyby; `js/meble.js`, `js/rekwizyty.js` — własne modele z kodu; `js/pojazdy.js` — ciężarówka i wózek widłowy w Porcie razem z kolizjami; `js/zapasy.js` — skrzynki z zaopatrzeniem.
- `js/zasoby.js` — wczytuje tekstury i modele z `dane/` (skrypty z danymi, żeby działał dwuklik z dysku) i wysyła tekstury na kartę po jednej.
- `js/kafle.js` — tylko komputer: mapa pocięta na kwadraty 12×12 m, rysują się tylko widoczne. `js/plynnosc.js` — tylko komputer: pilnuje płynności i ostrości.
- `js/lampy.js` — dokąd dociera światło lamp: podłogi, stropy, kładki, ściany i dachy je zatrzymują (działa w Node).
- `js/swiatlo.js` — cienie postaci, ciemniejsze zakamarki, zacieki i mech, mgła, woda, poświata; `js/zolnierz.js` — żołnierze i ich ruch; `js/postacie.js` — broń i ręce gracza. Dłonie to jedna siatka w kilku chwytach (`dane/m_dlonie.js`): `kar_`, `pis_`, `noz_`, `tur_` to trzymanie broni i magazynka, `zam_p` rączka zamka snajperki, `luz` otwarta dłoń w drodze między chwytami.
- `js/zlota.js` — złota godzina: chmury, niebo, cienie chmur i snopy światła; `js/rozblyski.js` — rozbłyski słońca; `js/obraz.js` — tylko komputer: bufor obrazu i wygładzanie krawędzi, które można zmieniać w trakcie gry.
- `js/pogoda.js` — odmiany map: światło, zgaszone lampy, zasięg wzroku i słuchu botów (działa w Node); `js/niepogoda.js` — nocne i deszczowe niebo, krople, rozbryzgi, mapa dachów; `js/glowy.js` — twarze, miny i wygląd sześciu żołnierzy.
- `js/tryby.js` — zasady nowych trybów (działa w Node); `js/tryby-boty.js` — co robią w nich boty; `js/widok-trybow.js` — flagi, koła baz i poświata ochrony.
- `js/poligon.js` — plac treningowy; `js/trening.js` — zasady strzelnicy i kroki samouczka (oba działają w Node); `js/widok-treningu.js` — tarcze, manekiny, karta samouczka i flaga w ręku gracza.
- `js/okrzyki.js` — kto, kiedy i co krzyczy (działa w Node); `js/glosy.js` — odtwarzanie okrzyków i muzyki. `narzedzia/zrob-glosy.py` i `zrob-muzyke.py` zrobiły nagrania, `narzedzia/pakuj-dzwieki.ps1` pakuje je do `dane/`.
- `js/mapy-dalsze.js` — mapy pobierane dopiero po wybraniu (obrazki do menu są w `mapy/`); `js/modele-wspolne.js`, `modele-lotnisko.js`, `modele-stacja.js` — ich modele. `narzedzia/zrob-zapowiedzi.py` zrobił zapowiedzi z folderu `zapowiedzi/`.
- `js/kleby.js` — kłęby ognia i dymu; `js/pozar.js` — płonąca plama po koktajlu Mołotowa; `js/leje.js` — leje i wyrwy (tylko obraz, bez kolizji).
- `js/scena.js`, `efekty.js`, `tekstury.js`, `hud.js`, `dzwiek.js` — obraz i dźwięk.
- `js/bron.js`, `js/arsenal.js` — modele broni liczone z kodu (wersja pełna do rąk gracza i prosta dla botów). Po każdej zmianie ich kształtu albo napisu uruchom `python narzedzia/wypal-bron.py`: maluje przetarcia, rysy, brud i napisy (`dane/m_lakier.js` i kopia dla telefonu). Materiał lakieru, rękawice i rękaw są w `js/postacie.js`; `js/sklep.js` — okno sklepu (zamówienie trafia do `rozkaz.zakup`).
- `js/urzadzenie.js` — czy to telefon; `js/dotyk.js` i `css/dotyk.css` — sterowanie palcami; `js/autostrzal.js` — kiedy broń strzela sama.
- `dane/tel/` — lżejsze tekstury i modele dla telefonu. Po każdej zmianie w `dane/` uruchom `python narzedzia/dane-telefon.py`.
- `js/wejscie.js` — klawiatura i mysz; `js/gra.js` — menu i pętla główna.
- `testy/trudnosc.js [poziom] [katalog] [ziarno] [tryb] [dzien|zlota|noc|deszcz]` — porównanie poziomów trudności na symulowanym początkującym graczu.
- `testy/dotyk.js` — rozpoznawanie urządzenia, kilka palców naraz, autostrzał, granat jednym gestem.
- `testy/trudnosc-dotyk.js [poziom] [tryb] [ziarno]` — trudność dla kogoś, kto celuje kciukiem.
- `testy/headshot.js` — strzał gracza w głowę zabija z każdej broni i odległości, boty trafiają jak dawniej, a napis HEADSHOT! i jego dźwięk pojawiają się tylko wtedy, kiedy mają.
- `testy/bron.js` — każda broń się buduje, celownik jest pusty i w osi, ogień wychodzi z wylotu, mapa zużycia pasuje do kształtów.
- `testy/ogien.js [bronie|jakosc|obcy|telefon|wszystko] [folder gry] [bronie po przecinku]` — ogień z lufy widać przy każdym strzale: prawdziwa gra w przeglądarce, 60, 30 i 20 klatek na sekundę, z biodra i przy celowaniu, liczone na pikselach; także strzały innych żołnierzy. Jako jedyny test potrzebuje pakietu `playwright-core` (ścieżki można podać w `PLAYWRIGHT_CORE` i `CHROME`).
- `testy/tryby.js [mapa]` — zasady trybów Flaga, Walka na noże i Każdy na każdego.
- `testy/tryby-mecze.js <flaga|noze|kazdy> [mapa] [mecze] [poziom] [ziarno] [pogoda] [nowicjusz]` — mecze botów w nowych trybach i czas gry.
- `testy/trening.js` — strzelnica, wszystkie kroki samouczka i to, że zwykłe mecze się nie zmieniły.
- `testy/glosy.js [tryb]` — komplet nagrań, przerwy między okrzykami i co słychać w którym trybie.
- `testy/muzyka.js` — głośność muzyki w menu: suwaki, cisza w meczu, powrót do pełnej mocy.
- `testy/szanse.js <mapa> <tryb> [mecze] [poziom] [ziarno] [folder gry] [ile naraz]` — równe szanse i zacięcia na dużej próbie, na kilku rdzeniach; pozwala porównać mecz po meczu dwie wersje gry.
- `testy/zolnierze.js` — różne wyglądy, stałe w meczu, identyczne strefy trafień.
- `testy/pogoda.js` — te same ściany w każdej pogodzie, krótszy wzrok i słuch botów, boty pod słońce, zgaszone lampy.
- `testy/swiatla.js [mapa] [folder gry]` — czy światło żadnej lampy, pochodni, reflektora ani semafora nie przechodzi przez podłogi, ściany i dachy, nie urywa się prostą krawędzią i nadal oświetla swoje pomieszczenie.
- `testy/ustawienia.js` — zapisane ustawienia gracza: usunięta mapa, pora dnia, wybór jakości.
- `testy/mapy.js <mapa> [mecze] [poziom]` — czy boty wszędzie dojdą, nie zacinają się i kończą mecze.
- `testy/zniszczenia.js <mapa> [mecze] [poziom]` — burzy wszystko, sprawdza drogi botów, reset rundy i mecze.
- `testy/pietra.js <mapa> [mecze] [poziom]` — jak często boty bywają na piętrach, dachach i w podziemiach.
- `testy/nowe-mapy.js` — Lotnisko i Stacja: pobieranie dopiero po wybraniu, wszystkie tryby i pogody, drogi botów z zapasem miejsca, miejsca na bombę i flagi, zapowiedzi.
- `testy/wyglad.js [mapa]` — czy nic nie zasłania zejść i czy żadna rzecz nie wisi w powietrzu.
- `testy/zejscia.js [mapa]` — zwykły gracz schodzi i wchodzi każdymi schodami, także po granacie i po resecie rundy.
- `testy/wybuchowe.js` — butle i gaśnice: strzał, granat, ogień, łańcuch, zaliczenie zabójstwa, zasłona, nowa runda.
- `testy/sklep.js` — kasa, zakupy, wypłaty, nóż od tyłu, snajperka i zakupy botów.
- `testy/bomba.js [mapa]` — każde zakończenie rundy, upuszczenie, przerwanie, zamiana stron, zniszczenia przy bombie.
- `testy/rozkazy.js [mapa]` — chodzenie za graczem po schodach i przez drzwi, pilnowanie, odwołanie.
- `testy/bomba-mecze.js [mapa] [mecze] [poziom] [ziarno] [pogoda]` — mecze botów z bombą: kto wygrywa i czym kończą się rundy.
- `testy/mecz-botow.js` — pełny mecz botów bez przeglądarki.
- `index.html?auto` — pokaz: Twoją postacią też gra bot.

### Multiplayer w przyszłości

Każda postać jest sterowana wyłącznie przez mały obiekt `gracz.rozkaz`. Człowiek i bot wypełniają go tak samo. Symulacja ma stały krok 1/60 s i zwraca zdarzenia oraz `migawka()` (stan do wysłania). Plan: ta sama `Symulacja` na serwerze w Node, klient wysyła rozkazy, serwer odsyła migawki i zdarzenia. Do zrobienia: serwer, połączenie (WebSocket), przewidywanie ruchu i wyrównanie opóźnień.
