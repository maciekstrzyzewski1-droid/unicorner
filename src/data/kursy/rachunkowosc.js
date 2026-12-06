// Kurs „Rachunkowość” (UEP) — opis kursu i lista modułów.
// status: 'live' = strona istnieje w src/pages/rachunkowosc/<slug>.mdx i jest linkowana; 'soon' = kafelek „wkrótce”.
// Kolejność: od podstaw (zasady, bilans, konta) do ewidencji poszczególnych składników.
import { SLOWNICZEK } from './rachunkowosc-slowniczek.js';

export const COURSE = {
  slug: 'rachunkowosc',
  name: 'Rachunkowość',
  h1: 'Rachunkowość',
  h1Grad: '— od bilansu do konta',
  seoTitle: 'Rachunkowość od zera — kurs dla studentów ekonomii i zarządzania',
  desc: 'Bilans, konta teowe, Wn i Ma, podwójny zapis, a potem ewidencja pieniędzy, rozrachunków, środków trwałych i materiałów. Każde pojęcie wyjaśnione, każdy zapis z „dlaczego”.',
  seoDesc: 'Kurs rachunkowości od zera: bilans, operacje gospodarcze, konto teowe, strony Wn i Ma, saldo, podwójny zapis, środki pieniężne, rozrachunki, środki trwałe i materiały. Zadania z zajęć krok po kroku.',
  dlaKogo: 'pierwszy kurs rachunkowości, ekonomia i zarządzanie',
  wymagania: 'nic — zaczynamy od zera',
  slowniczek: { tytul: 'Słowniczek pojęć', url: '/rachunkowosc/pojecia.html', kolumna: 'Skrót' },
};

export const MODULES = [
  { nr: 1, slug: 'istota', title: 'Istota i zasady rachunkowości', short: 'Użytkownicy sprawozdań, cechy użytecznej informacji, zasady, sprawozdanie, księgi, dowody i cena nabycia.', status: 'live', minutes: 60, cwiczenia: 'cwiczenia' },
  { nr: 2, slug: 'bilans', title: 'Bilans', short: 'Aktywa i pasywa, układ bilansu z ustawy, pułapki przy przypisywaniu składników i brakująca pozycja.', status: 'live', minutes: 70, cwiczenia: 'cwiczenia' },
  { nr: 3, slug: 'konta', title: 'Operacje i konta bilansowe', short: 'Zdarzenie a operacja, cztery typy operacji, konto teowe, Wn i Ma, saldo i podwójny zapis.', status: 'live', minutes: 75, cwiczenia: 'cwiczenia' },
  { nr: 4, slug: 'zestawienie', title: 'Zestawienie obrotów i sald', short: 'Pełny cykl: bilans otwarcia, konta, zestawienie obrotów i sald, bilans zamknięcia. Strata na minusie i szukanie błędów.', status: 'live', minutes: 70, cwiczenia: 'cwiczenia' },
  { nr: 5, slug: 'wynik-finansowy', title: 'Konta wynikowe i wynik finansowy', short: 'Przychody i koszty, sprzedaż w dwóch zapisach, PPO i PKO, przeksięgowanie na wynik, podatek dochodowy i zysk netto.', status: 'live', minutes: 75, cwiczenia: 'cwiczenia' },
  { nr: 6, slug: 'srodki-pieniezne', title: 'Środki pieniężne', short: 'Kasa i raport kasowy, rachunek bieżący i wyciąg, środki pieniężne w drodze, akredytywa, czeki, weksle obce i własne, suma wekslowa i dyskonto.', status: 'live', minutes: 75, cwiczenia: 'cwiczenia' },
  { nr: 7, slug: 'inwestycje-krotkoterminowe', title: 'Inwestycje krótkoterminowe', short: 'Podział inwestycji, cena nabycia, zakup i sprzedaż akcji, wycena na dzień bilansowy według cen rynkowych i według ostrożnej wyceny.', status: 'live', minutes: 55, cwiczenia: 'cwiczenia' },
  { nr: 8, slug: 'rozrachunki', title: 'Rozrachunki', short: 'Należności i zobowiązania, odpisy aktualizujące, VAT, lista płac i rozrachunki z pracownikami, różnice kursowe.', status: 'live', minutes: 80, cwiczenia: 'cwiczenia' },
  { nr: 9, slug: 'srodki-trwale', title: 'Środki trwałe', short: 'Zakup przez środki trwałe w budowie, amortyzacja, ulepszenie, sprzedaż, likwidacja, aktualizacja wyceny i trwała utrata wartości.', status: 'live', minutes: 75, cwiczenia: 'cwiczenia' },
  { nr: 10, slug: 'materialy', title: 'Materiały', short: 'Dokumenty, FIFO, LIFO i cena przeciętna, rozliczenie zakupu, stałe ceny ewidencyjne, odchylenia i WNO.', status: 'live', minutes: 75, cwiczenia: 'cwiczenia' },
  { nr: 11, slug: 'koszty', title: 'Koszty', short: 'Układ rodzajowy i funkcjonalny, koszty bezpośrednie i pośrednie, działalność pomocnicza, koszty wydziałowe i koszt wytworzenia.', status: 'live', minutes: 60, cwiczenia: 'cwiczenia' },
  { nr: 12, slug: 'wyroby-gotowe', title: 'Wyroby gotowe i wynik', short: 'Produkcja w toku i jednostki umowne, rzeczywisty i planowany koszt wytworzenia, odchylenia, koszt własny sprzedaży, zmiana stanu produktów.', status: 'live', minutes: 85, cwiczenia: 'cwiczenia' },
  { nr: 13, slug: 'kapital-wlasny', title: 'Kapitał własny', short: 'Pozycje kapitału w bilansie, SA i sp. z o.o., emisja akcji, akcje własne, kapitał zapasowy i rezerwowy, podział zysku, dywidenda i zaliczka.', status: 'live', minutes: 60, cwiczenia: 'cwiczenia' },
];

// Zadania wskazane na zajęciach przed kolokwium (listopad 2026). Strona kursu pokazuje je na górze
// z linkiem prosto do rozwiązania; rozwiązanie w module dostaje znaczek. `id` = kotwica komponentu Rozwiazanie
// (build sprawdza, że istnieje w module).
export const KOLOKWIUM = {
  tytul: 'Przed kolokwium',
  opis: 'Te zadania wskazano na zajęciach jako warte uwagi przed kolokwium. Każdy link otwiera rozwiązanie krok po kroku. Odhaczaj, co już przerobione — zaznaczenia zostają w tej przeglądarce.',
  zadania: [
    { nr: 'Zad. 2.15', nazwa: 'Snow — uproszczony bilans i wynik finansowy', modul: 'bilans', id: 'zad-2-15' },
    { nr: 'Bilans w grupach 1', nazwa: 'FCB Maniac (Zad. 2.16) — bilans i strata netto', modul: 'bilans', id: 'zad-2-16' },
    { nr: 'Bilans w grupach 2', nazwa: 'DerbiTravel (Zad. 2.17) — kapitał podstawowy z procentu', modul: 'bilans', id: 'zad-2-17' },
    { nr: 'Bilans w grupach 3', nazwa: 'Spółka ABC (zadanie dodatkowe 4) — 26 składników', modul: 'bilans', id: 'zad-dod-4' },
    { nr: 'Zad. 4.1', nazwa: 'Zdarzenie czy operacja gospodarcza (grupa a i b)', modul: 'konta', id: 'zad-4-1' },
    { nr: 'Zad. 5.4', nazwa: 'Hurtex — konta, zestawienie, bilans zamknięcia i analiza zmian', modul: 'zestawienie', id: 'zad-5-4' },
    { nr: 'Zad. 5.5', nazwa: 'MIKS — konta, zestawienie obrotów i sald, bilans zamknięcia', modul: 'zestawienie', id: 'zad-5-5' },
  ],
};

export { SLOWNICZEK };
