# Języki obce — kontekst sekcji

Jedno miejsce z tym, jak działa sekcja języków na unicorner.pl, gdzie co leży i jak ją rozwijać.
Stan na 2026-12-08. Decyzje i historia rozmów: `scratchbook/narzedzia/radar/jezyki-roadmapa.md` (prywatne repo).
Przy każdej większej zmianie zaktualizuj sekcje „Stan” i „Co dalej”.

## Stan

| Strona | Co jest | Liczby |
|---|---|---|
| `jezyki.html` | hub: karty kursów, „Jak to działa” | — |
| `hiszpanski.html` | Hiszpański w biznesie, A1. Sekcja 1 (semestr letni), sekcja 2 (kolokwium 1) + escape room „APROBADO”, sekcja 3 „Mi día” (godziny i czasowniki dnia, kartkówka 12.2026) + escape room „RELOJ” | 44 lekcje, 537 ćwiczeń |
| `hiszpanski-zegar.html` | Zegar po hiszpańsku: przeciągane wskazówki, godzina słownie na żywo, tryby „Odczytaj” i „Ustaw” | — |
| `angielski.html` | Słówka z zajęć (fiszki PL→EN), Czasy (4 arkusze z zajęć), Unit 6 „The business of tourism” + escape room „TOURISM” | 48 lekcji, 490 ćwiczeń |

- Na żywo od 21.11 (hiszpański) i 24.11 (angielski). Ekran lekcji przebudowany pod telefon w #91 (30.11), drobiazgi w #92.
- Postęp tylko w przeglądarce (`localStorage`, klucz `uc-jezyki-v1:<slug>`), bez konta. Telefon i komputer mają osobny postęp.
- Głos: synteza mowy urządzenia (`speechSynthesis`). Na iPhonie milknie przy włączonym trybie cichym.
- Angielski ma wszystkie lekcje otwarte od razu (`KURS.otwarte`), hiszpański odblokowuje je po kolei.
- Zakres: z publicznych sylabusów UEP (`25-zar-1-s`), kolejność i akcenty z notatek Maćka, treść i zadania własne. Ćwiczeń z podręcznika nie przepisujemy, podręcznik jest tylko odnośnikiem w polu `zrodlo`.

## Gdzie co leży

| Plik | Rola |
|---|---|
| `src/pages/jezyki.astro` | hub (karty kursów, opisy, liczby z `statystyki()`) |
| `src/pages/{hiszpanski,angielski}.astro` | strona kursu: tylko `<Sciezka kurs="…" />` i stopka |
| `src/components/jezyki/Sciezka.astro` | widok ścieżki: nagłówek, panel postępu, sekcje, jednostki, węzły, ściągi (HTML, więc indeksowane) |
| `src/scripts/jezyki/silnik.js` | silnik: stan i zapis, ścieżka, lekcja, wynik, odznaki, powtórka błędów |
| `src/scripts/jezyki/cwiczenia.js` | rysowanie i sprawdzanie 11 typów ćwiczeń |
| `src/scripts/jezyki/punktacja.js`, `porownanie.js` | ocena odpowiedzi (akcenty, apostrofy, skróty, zaimki) — mają testy jednostkowe |
| `src/scripts/jezyki/godziny.js` | godziny po hiszpańsku: zapis słowny, warianty do sprawdzania (bez „y quince”), pora dnia, tarcza SVG; pole ćwiczenia `zeg: [h, m]` rysuje tarczę nad poleceniem. Testy: `godziny.test.mjs` |
| `src/pages/hiszpanski-zegar.astro`, `src/scripts/jezyki/zegar-strona.js` | interaktywny zegar (Pointer Events, `touch-action:none`; na telefonie tekst nad tarczą ma stałą wysokość, żeby tarcza nie skakała pod palcem) |
| `src/scripts/jezyki/ekran.js` | lekcja jako osobny ekran: blokada strony pod spodem, „wstecz” zamyka lekcję |
| `src/scripts/jezyki/{mowa,dzwiek,awatar,dom}.js` | głos, dźwięki Web Audio z włącznikiem 🔊, postacie do opisu, pomocniki DOM |
| `src/styles/jezyki.css` | wszystkie style sekcji (hub, ścieżka, okno lekcji) |
| `src/data/jezyki/index.js` | rejestr kursów + `statystyki()` |
| `src/data/jezyki/narzedzia.js` | pomocniki do pisania ćwiczeń (`W`, `P`, `LUKI`, `F`, `FPL`, `tab`, `en`, `es`…) i opis typów |
| `src/data/jezyki/hiszpanski.js` | cały kurs hiszpańskiego (112 KB — czytaj fragmentami) |
| `src/data/jezyki/angielski.js` | kurs angielskiego (KURS, Unit 6, escape room, ODZNAKI) |
| `src/data/jezyki/angielski-slowka.js` | sekcja „Słówka z zajęć” (listy `[angielski, polski, przykład]`) |
| `src/data/jezyki/angielski-czasy.js` | sekcja „Czasy” (arkusze I–IV, rozgrzewki) |
| `narzedzia/jezyki-check/` | kontrole: `sprawdz.mjs` (dane), `*.test.mjs` (punktacja), `dymny.cjs` (Chromium), `przejdz.cjs` (każda lekcja na 100%), `zrzut.mjs`, `podglad.mjs` |

## Model danych (skrót)

```
KURS = { slug, jezyk: 'en-GB', po: 'angielsku', znaki: [], otwarte, nazwa, flaga, h1, h1Grad, opis,
         kolokwium: { nazwa, jednostki: [...id], boss }, sekcje: [...] }
sekcja    = { id, nazwa, pl, jednostki: [...], powtorka?: { id, tytul, ile }, boss?: { id, tytul, haslo, retos: [{ pula }] } }
jednostka = { id, tytul, pl, ikona, kolokwium, zrodlo, sciaga?, lekcje: [...] }
lekcja    = { id, tytul, ile, nowe?: [{ h, html }], pula: [ćwiczenia] }   // silnik losuje `ile` z `pula`
ODZNAKI   = [{ id, ikona, nazwa, opis, jednostka? }]
```

Licznik gotowości (`KURS.kolokwium`) pokazuje zawsze najbliższy sprawdzian; jednostka może mieć `kolokwium: 'na kartkówkę'` (napis na plakietce).

Typy ćwiczeń (pole `t`): `wybor`, `wiele`, `wpisz`, `uloz`, `pary`, `kat`, `odm`, `luki`, `sluchaj`, `pisz`, `fiszka`.
Pola każdego typu są opisane na górze `src/data/jezyki/narzedzia.js`. W `wybor` dobra odpowiedź jest zawsze pierwsza (silnik tasuje).
Każde ćwiczenie może mieć `x` (wyjaśnienie po sprawdzeniu, także przy dobrej odpowiedzi).

Identyfikatory lekcji (`u1l2`, `v1l3`…) są kluczami postępu w `localStorage`. Zmiana id = utrata postępu tej lekcji u wszystkich.

## Jak dodać…

**Słówka do angielskiego** (najczęstsze zadanie): dopisz `['angielski', 'polski', 'przykład własny']` do listy w `angielski-slowka.js`
(albo nową listę + `lekcja('v1l6', …)` w `SEKCJA_SLOWKA`). Liczba w opisie sekcji liczy się sama. Nowa jednostka słówek = nowy wpis w `jednostki` + jej id w `KURS.kolokwium.jednostki`, jeśli ma liczyć się do gotowości.

**Lekcję**: nowy obiekt w `lekcje` jednostki, ćwiczenia z pomocników z `narzedzia.js`. `ile` ≤ długość `pula` (inaczej `sprawdz.mjs` da uwagę).

**Jednostkę albo sekcję**: obiekt w `sekcje[].jednostki` / `sekcje`. Odznaka jednostki: wpis w `ODZNAKI` z `jednostka: '<id>'`.

**Nowy język**: plik `src/data/jezyki/<slug>.js` (wzór: `hiszpanski.js`), wpis w `index.js`, strona `src/pages/<slug>.astro` z `<Sciezka kurs="<slug>" />`, karta w `jezyki.astro`. Zasada z roadmapy: tylko gdy jest sylabus i ktoś, kto się z tego uczy.

## Sprawdzanie przed PR

```
npm run build
node narzedzia/tresc-check/sprawdz.mjs dist
node narzedzia/jezyki-check/sprawdz.mjs
node --test "narzedzia/jezyki-check/*.test.mjs"
node narzedzia/jezyki-check/dymny.cjs dist
node narzedzia/jezyki-check/przejdz.cjs dist angielski 1    # i: dist hiszpanski 1
```

CI robi to samo poza `przejdz.cjs`. Podgląd na iPhonie: `npx astro preview --host` w tej samej sieci Wi‑Fi.

## Historia (PR)

#73 platforma + hiszpański · #75 naprawa silnika po Copilot Autofix (nie klikać „Commit fix”) · #77 karta „gotowe” na głównej ·
#87 bez `email-protection` w lekcjach · #89 angielski: czasy + Unit 6 · #90 słówka z zajęć jako fiszki PL→EN ·
#91 ekran lekcji na telefon („Nie wiem”, 💡, stuknięcie = odpowiedź, lekcja jako osobny ekran) · #92 drobiazgi po #91 ·
4.12: spis sekcji, ćwiczenie wyśrodkowane na telefonie, „Jeszcze nie” bez kary, flagi SVG ·
8.12: hiszpański sekcja 3 „Mi día” (godziny z tarczą, 9 czasowników, escape room „RELOJ”) i strona zegara.

## Znane problemy i ograniczenia (audyt 2026-12-02)

Wszystkie lekcje obu kursów przechodzą na 100%, 0 błędów JS, bez przewijania w bok przy 390 px.

- Ścieżka angielskiego ma 49 węzłów i ok. 15,8 tys. px na telefonie. Od 4.12 jest spis sekcji i jednostek nad ścieżką (skok bez wpisu w historii, „↑ Spis” przy każdej sekcji); zwijania ukończonych jednostek dalej nie ma.
- Postęp nie przechodzi między urządzeniami. Nie ma danych, czy ktoś poza Maćkiem korzysta.
- Słówka nie mają powtórek rozłożonych w czasie: fiszka wraca tylko w swojej lekcji, w „Powtórz błędy” i w losowej powtórce sekcji.

## Co dalej (propozycja z audytu 2026-12-02, kolejność = efekt / nakład)

M = Maciek, C = Claude. Nic z tego nie jest jeszcze zatwierdzone.

**Teraz (egzamin z angielskiego w tym semestrze)**
1. M: zakres i data egzaminu z angielskiego (lista tematów na ustny, które unity, forma pisemna). Bez tego nie wiadomo, czego brakuje. Potem C: mapa luk i kolejne sekcje.
2. M → C: słówka z każdych zajęć na bieżąco (zdjęcie listy → wpis w `angielski-slowka.js` → PR). Najtańszy stały dopływ treści.
3. C: „Słówka na dziś” — codzienna powtórka fiszek rozłożona w czasie (pudełka Leitnera w `localStorage`, wszystkie słówka kursu). Jedna sesja pracy, największy wpływ na zapamiętywanie.
4. M: daty kolokwium 2 / egzaminu z hiszpańskiego → C: odliczanie przy liczniku gotowości.

**Wygląd i wygoda (małe, kilka godzin razem)**
5. ~~Spis sekcji~~ (zrobione 4.12); zostaje zwijanie ukończonych jednostek.
6. ~~Ekran ćwiczenia na telefonie: treść wyśrodkowana w pionie~~ (zrobione 4.12).
7. ~~Fiszki: „Jeszcze nie” bez czerwieni i bez kary w gwiazdkach~~ (zrobione 4.12: wynik `jeszcze` w `ocena()`, fiszka wraca do 3 pokazań, „Umiem” w kolejnym pokazaniu liczy się do gwiazdek).
8. ~~Flagi jako SVG~~ (zrobione 4.12: `src/components/jezyki/Flaga.astro`; pole `KURS.flaga` nie jest już nigdzie wyświetlane).
9. Hub: skrót postępu z obu kursów („Kontynuuj: Angielski, seria 3 dni”) zamiast samego opisu.

**Później, gdy jest sygnał**
10. Przeniesienie postępu między urządzeniami bez konta (kod albo QR do skopiowania); konto Google dopiero, gdy ktoś straci postęp.
11. Anonimowe zdarzenie „lekcja ukończona” (wspólne dla całej strony, zgodne z polityką prywatności), żeby wiedzieć, czy ktoś poza Maćkiem korzysta.
12. Link do kursów w grupach z zajęć (M) — najtańszy test przydatności dla innych.
13. Sekcja 3 hiszpańskiego po notatkach z zajęć po kolokwium 1.
14. Mechanika ścieżki (postęp, błędy, próbny egzamin) dla innych kursów — pilot jednego modułu Rachunkowości.

**Nie robić teraz**: nowych języków bez popytu, nowych typów ćwiczeń, oceny wymowy przez rozpoznawanie mowy (zawodna na iPhonie).
