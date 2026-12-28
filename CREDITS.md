# Źródła i licencje

Gra nie zawiera żadnych plików z Counter-Strike'a. Wszystkie obce tekstury i modele są na licencji **CC0 1.0** (można używać dowolnie, bez obowiązku podania autora). Pliki zmniejszono i przerobiono na skrypty w `dane/`.

## Poly Haven (https://polyhaven.com, CC0)

- **Tekstury** (`https://polyhaven.com/a/<nazwa>`): castle_brick_01, cobblestone_floor_08, clay_roof_tiles_02, roof_slates_02, roof_slates_03, weathered_brown_planks, wood_trunk_wall, asphalt_02, concrete_pavers, red_brick, painted_plaster_wall, concrete_wall_008, pine_bark, thatch_roof_angled, leafy_grass, forest_ground_04, container_side, blue_metal_plate, metal_plate_02, box_profile_metal_sheet, rusty_metal_02, fabric_leather_02 (rękawice)
- **Nieba**: kloofendal_48d_partly_cloudy_puresky (zamek), kloppenheim_06_puresky (miasto), industrial_sunset_02_puresky (port)
- **Modele**: wine_barrel_01, Barrel_01, street_lamp_01, covered_car, metal_trash_can, old_military_crate, concrete_road_barrier, old_tyre, lifebuoy, utility_box_01, wooden_crate_01, plastic_crate_02, cement_bag, metal_jerrycan, steel_frame_shelves_03

## MakeHuman (https://github.com/makehumancommunity/makehuman, CC0)

Siatka ludzkiego ciała (base mesh), kształty sylwetki i twarzy (targets) oraz wagi szkieletu: podstawa obu żołnierzy. Zasoby graficzne projektu są na CC0 (plik `LICENSE.ASSETS.md`).

Twarze sześciu żołnierzy: kształty głów, miny, zdjęcia skóry i oczy z pakietu „MakeHuman system assets” (CC0, https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), wymieszane i przerobione. Postacie są zmyślone, nie przedstawiają prawdziwych osób.

## Mesh2Motion (https://github.com/scottpetrovic/mesh2motion-app, CC0)

Ruchy postaci: postój, chód, bieg, kucanie, skok i upadki, przeniesione na własny szkielet (plik `LICENSE-CC0.MD`).

## OpenGameArt (https://opengameart.org, CC0)

| Model | Dodał | Adres |
|---|---|---|
| M4A1 Assault Rifle (karabin) | nisu | https://opengameart.org/content/m4a1-assault-rifle |
| FPS arms (dłonie; pozy i rękawice własne) | para | https://opengameart.org/content/fps-arms-rigged-only |

## Głosy żołnierzy

Nagrania w `glosy/` zrobił syntezator mowy, a nie aktor. Potem zmieniono im wysokość, barwę i głośność, więc z dwóch głosów powstały cztery postacie. Nie naśladują nikogo znanego.

| Co | Licencja | Adres |
|---|---|---|
| głos „darkman” (glos1, glos3), nagrania dawcy przekazane do publicznego zbioru | CC0 | https://github.com/OHF-Voice/voice-datasets |
| głos „mc_speech” (glos2, glos4), zbiór The MC Speech Dataset | CC0 | https://www.kaggle.com/datasets/czyzi0/the-mc-speech-dataset |
| modele głosów | MIT | https://huggingface.co/rhasspy/piper-voices |
| Piper, program, który czyta tekst (użyty tylko do zrobienia nagrań, nie ma go w grze) | GPL-3.0 | https://github.com/OHF-Voice/piper1-gpl |

Zapowiedzi na Lotnisku (głos „darkman”) i Stacji (głos „mc_speech”) w `zapowiedzi/` powstały tak samo. Teksty, nazwy miejscowości, stacji i przewoźników są wymyślone.

Rozpoznawanie mowy faster-whisper (MIT) posłużyło tylko do sprawdzenia wymowy.

## Własne, z kodu

Dźwięk do napisu HEADSHOT! (`dzwieki/headshot.mp3`): dostarczony przez właściciela gry, zrobiony przez niego z pomocą Claude.

Muzyka w menu (`muzyka/menu.mp3`): własna kompozycja policzona w `narzedzia/zrob-muzyke.py`, bez cudzych nagrań. Poligon, tarcze i manekiny.

Nocne i deszczowe niebo, krople, kałuże i szum deszczu. Nakrycia głowy, okulary, chusty, słuchawki, zarost i naszywki żołnierzy (bez znaków prawdziwych jednostek). Ciężarówka z kontenerem i wózek widłowy w Porcie (bez prawdziwych marek i logo). Ogień, dym i błysk wybuchów, płonąca plama Mołotowa, leje, wyrwy, osmalenia i odłamki (liczone w całości w kodzie, bez obcych obrazków). Mapy, mundury (symulacja tkaniny w Blenderze), hełmy, kamizelki, plecaki i reszta oporządzenia żołnierzy, kamuflaże, naszywki, celowanie i chwyt broni, liście, igły, paprocie i trawa (atlas z własnej geometrii), pistolet, strzelba „Żubr”, pistolet maszynowy „Osa”, karabinek „Kos”, karabin snajperski „Puszczyk” z lunetą, karabin maszynowy „Tur”, nóż, ikony i okno sklepu, koktajl Mołotowa, kamizelka na żołnierzu, skrzynki z zaopatrzeniem, autobus z wnętrzem i szybami, meble, lampy, plakaty, obrazy i pozostałe drobiazgi (`js/meble.js`), gruz, leje, ruiny, odłamki szkła, kabina suwnicy, schody, wóz z sianem, gonty, kolimator, oba granaty, flagi, kontenery, suwnica, statek, okna, drzwi, szyldy, woda, ogień pochodni, efekty i wszystkie dźwięki.

Mapy Lotnisko i Stacja: wszystkie pojazdy, budynki, wyposażenie, tablice i znaki (samolot, pociąg, lokomotywa, wagony, cysterna, hangary) są własne, z kodu. Linia „latawiec”, przewoźnik „Bursztyn” i stacja „Zalesin Główny” są wymyślone. Reklamy, kawiarnia i kiosk w hali Lotniska („Pod Chmurką”, „Skrzydełko”, „Kukułek”, „Borsuk”, „Góry Sowie”) też są własne, rysowane w kodzie, a nazwy zmyślone.

Złota godzina: niebo, chmury z głębią i ich cienie, snopy światła, rozbłyski w obiektywie i obróbka obrazu są liczone w całości w kodzie gry (`js/zlota.js`, `js/rozblyski.js`, `js/obraz.js`), bez cudzych zdjęć i bibliotek.

## Biblioteka

[Three.js](https://threejs.org) r188 z dodatkami GLTFLoader i SkeletonUtils, licencja MIT (`lib/three-LICENSE.txt`).
