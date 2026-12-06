// Dane modułu „Środki trwałe” (kurs Rachunkowość, moduł 9). Wszystkie kwoty na stronie liczą się stąd.
// Źródła: konspekt „Rzeczowe aktywa trwałe” (Przykłady 1–7, schematy księgowań) i prezentacja „ulepszenie środków trwałych”
// (Przykład 2 z rozwiązaniem). Rozwiązań Przykładów 1–7 w konspekcie nie ma — księgowania według schematów ze slajdów.
import { ksieguj } from './konta.js';

const ST = { id: 'st', nazwa: 'Środki trwałe', typ: 'A' };
const UM = { id: 'um', nazwa: 'Umorzenie środków trwałych', typ: 'P', rodzaj: 'konto korygujące środki trwałe (saldo Ma)' };
const STB = { id: 'stb', nazwa: 'Środki trwałe w budowie', typ: 'A' };
const VAT = { id: 'vat', nazwa: 'Rozrachunki z tytułu VAT', typ: 'A', rodzaj: 'konto rozrachunków (tu: VAT naliczony)' };
const DOST = { id: 'dost', nazwa: 'Rozrachunki z dostawcami', typ: 'P' };
const ODB = { id: 'odb', nazwa: 'Rozrachunki z odbiorcami', typ: 'A' };
const PKO = { id: 'pko', nazwa: 'Pozostałe koszty operacyjne', typ: 'K' };
const PPO = { id: 'ppo', nazwa: 'Pozostałe przychody operacyjne', typ: 'R' };
const KZAW = { id: 'kzaw', nazwa: 'Kapitał z aktualizacji wyceny', typ: 'P' };
const k = (x, extra = {}) => ({ ...x, ...extra });

// ——— Schematy ze slajdów ———
export const SCHEMAT_BUDOWA = [
  ['1', 'Faktura za środek trwały, transport, montaż (netto)', 'Środki trwałe w budowie', 'Rozrachunki z dostawcami'],
  ['1', 'Ta sama faktura: VAT', 'Rozrachunki z tytułu VAT', 'Rozrachunki z dostawcami'],
  ['2', 'Materiały z własnego magazynu na budowę, montaż', 'Środki trwałe w budowie', 'Materiały'],
  ['3', 'Wynagrodzenia własnych pracowników przy budowie, montażu', 'Środki trwałe w budowie', 'Rozrachunki z tytułu wynagrodzeń'],
  ['4', 'Przyjęcie środka trwałego do używania (OT)', 'Środki trwałe', 'Środki trwałe w budowie'],
  ['5', 'Sprzedaż, likwidacja albo nieodpłatne przekazanie środka w budowie', 'Pozostałe koszty operacyjne', 'Środki trwałe w budowie'],
  ['6', 'Odpis z tytułu trwałej utraty wartości środków trwałych w budowie', 'Pozostałe koszty operacyjne', 'Odpisy z tytułu trwałej utraty wartości środków trwałych w budowie'],
];
export const SCHEMAT_SPRZEDAZ = [
  ['1', 'Moment prawno-finansowy: faktura dla nabywcy (cena netto)', 'Rozrachunki z odbiorcami', 'Pozostałe przychody operacyjne'],
  ['1', 'Ta sama faktura: VAT', 'Rozrachunki z odbiorcami', 'Rozrachunki z tytułu VAT'],
  ['2', 'Moment rzeczowy: dotychczasowe umorzenie', 'Umorzenie środków trwałych', 'Środki trwałe'],
  ['2', 'Moment rzeczowy: wartość netto (nieumorzona)', 'Pozostałe koszty operacyjne', 'Środki trwałe'],
];

// ——— Amortyzacja liniowa ———
export const amortyzacja = (wp, stawka) => ({ rocznie: (wp * stawka) / 100, miesiecznie: (wp * stawka) / 100 / 12 });

// ——— Przykład 1: maszyna wymagająca montażu ———
export const K1 = [k(STB), k(VAT), k(DOST), k(ST)];
export const O1 = [
  { nr: '1.1', kwota: 4200, wn: 'stb', ma: 'dost', opis: 'Faktura za maszynę wymagającą montażu: wartość netto.', co: { wn: 'maszyny nie da się jeszcze używać, więc czeka w budowie' } },
  { nr: '1.2', kwota: 966, wn: 'vat', ma: 'dost', opis: 'Ta sama faktura: VAT 23%.' },
  { nr: '2.1', kwota: 1500, wn: 'stb', ma: 'dost', opis: 'Faktura za montaż: wartość netto.', co: { wn: 'montaż to koszt doprowadzenia maszyny do używania, więc wchodzi w jej wartość' } },
  { nr: '2.2', kwota: 345, wn: 'vat', ma: 'dost', opis: 'Faktura za montaż: VAT 23%.' },
  { nr: 3, kwota: 5700, wn: 'st', ma: 'stb', opis: 'OT: przyjęcie maszyny do używania.', co: { wn: 'maszyna jest gotowa i pracuje: to już środek trwały', ma: 'budowa (montaż) się skończyła' } },
];

// ——— Przykład 2: zakup środka trwałego „B” z transportem ———
export const K2 = [k(STB), k(VAT), k(DOST), k(ST)];
export const O2 = [
  { nr: '1.1', kwota: 5300, wn: 'stb', ma: 'dost', opis: 'Faktura za środek trwały „B”: wartość netto (zapłata za 14 dni).' },
  { nr: '1.2', kwota: 1219, wn: 'vat', ma: 'dost', opis: 'Ta sama faktura: VAT 23%.' },
  { nr: '2.1', kwota: 600, wn: 'stb', ma: 'dost', opis: 'Faktura za transport środka trwałego „B”: wartość netto.' },
  { nr: '2.2', kwota: 138, wn: 'vat', ma: 'dost', opis: 'Faktura za transport: VAT 23%.' },
  { nr: 3, kwota: 5900, wn: 'st', ma: 'stb', opis: 'OT: przyjęcie środka trwałego „B” do używania.' },
];

// ——— Przykład z prezentacji: ulepszenie środka trwałego ———
export const U = { wp: 90000, stawka: 20, ulepszenie: 30000, vat: 6900, miesiecy: 12 };
export const U_A1 = amortyzacja(U.wp, U.stawka); // 18 000 rocznie, 1 500 miesięcznie
export const U_UMORZ = U_A1.miesiecznie * U.miesiecy; // 18 000 po 12 miesiącach
export const U_WP2 = U.wp + U.ulepszenie; // 120 000
export const U_A2 = amortyzacja(U_WP2, U.stawka); // 24 000 rocznie, 2 000 miesięcznie
export const U_RESZTA = U_WP2 - U_UMORZ; // 102 000
export const U_ODPISOW = U_RESZTA / U_A2.miesiecznie; // 51
export const KU = [k(ST, { sp: U.wp }), k(UM, { sp: U_UMORZ }), k(STB), k(VAT), k(DOST)];
export const OU = [
  { nr: '1.1', kwota: U.ulepszenie, wn: 'stb', ma: 'dost', opis: 'Faktura za ulepszenie: wartość netto.', co: { wn: 'ulepszenie trwa, więc koszty zbiera konto inwestycji w toku' } },
  { nr: '1.2', kwota: U.vat, wn: 'vat', ma: 'dost', opis: 'Faktura za ulepszenie: VAT 23%.' },
  { nr: 2, kwota: U.ulepszenie, wn: 'st', ma: 'stb', opis: 'OT: przeksięgowanie zakończonego ulepszenia.', co: { wn: 'ulepszenie podnosi wartość początkową maszyny', ma: 'inwestycja w toku jest zakończona' } },
];

// ——— Przykład 3: sprzedaż środka trwałego ———
export const S3 = { netto: 20000, vat: 4600, wp: 30000, umorz: 12000, demontaz: 2000, vatDem: 460 };
export const K3 = [k(ST, { sp: 120000 }), k(UM, { sp: 30000 }), k(ODB), k(PPO), k(VAT, { typ: 'P', rodzaj: 'konto rozrachunków' }), k(PKO), k(DOST)];
export const O3 = [
  { nr: '1.1', kwota: S3.netto, wn: 'odb', ma: 'ppo', opis: 'Faktura za sprzedany środek trwały: cena netto.', co: { wn: 'nabywca jest winien firmie pieniądze', ma: 'sprzedaż środka trwałego to nie zwykły handel: pozostały przychód operacyjny' } },
  { nr: '1.2', kwota: S3.vat, wn: 'odb', ma: 'vat', opis: 'Ta sama faktura: VAT 23% (należny).' },
  { nr: '2.1', kwota: S3.umorz, wn: 'um', ma: 'st', opis: 'Rozchód sprzedanego środka: dotychczasowe umorzenie.', co: { wn: 'umorzenie tego środka znika razem z nim', ma: 'środek trwały schodzi z ksiąg' } },
  { nr: '2.2', kwota: S3.wp - S3.umorz, wn: 'pko', ma: 'st', opis: 'Rozchód sprzedanego środka: wartość netto (nieumorzona).', co: { wn: 'oddana, jeszcze niezamortyzowana część to koszt sprzedaży', ma: 'reszta wartości początkowej schodzi z ksiąg' } },
  { nr: '3.1', kwota: S3.demontaz, wn: 'pko', ma: 'dost', opis: 'Faktura za demontaż sprzedanego środka: netto.' },
  { nr: '3.2', kwota: S3.vatDem, wn: 'vat', ma: 'dost', opis: 'Faktura za demontaż: VAT 23% (naliczony).' },
];

// ——— Przykład 4: likwidacja środka trwałego ———
export const L4 = { wp: 8000, umorz: 6000, demontaz: 1000, vat: 230, odzysk: 200 };
export const L4_KOSZT = L4.wp - L4.umorz + L4.demontaz - L4.odzysk; // 2 800
export const K4 = [k(ST, { sp: 100000 }), k(UM, { sp: 36000 }), { id: 'stl', nazwa: 'Środki trwałe w likwidacji', typ: 'A', rodzaj: 'konto rozliczeniowe (koszty likwidacji w toku)' }, k(VAT), k(DOST), { id: 'mat', nazwa: 'Materiały', typ: 'A' }, k(PKO)];
export const O4 = [
  { nr: '1.1', kwota: L4.umorz, wn: 'um', ma: 'st', opis: 'LT: postawienie środka w stan likwidacji — dotychczasowe umorzenie.' },
  { nr: '1.2', kwota: L4.wp - L4.umorz, wn: 'stl', ma: 'st', opis: 'LT: wartość netto przechodzi na „Środki trwałe w likwidacji”.', co: { wn: 'likwidacja trwa: zbieramy wszystko, co kosztuje', ma: 'reszta wartości początkowej schodzi z ksiąg' } },
  { nr: '2.1', kwota: L4.demontaz, wn: 'stl', ma: 'dost', opis: 'Faktura za demontaż maszyny: netto.' },
  { nr: '2.2', kwota: L4.vat, wn: 'vat', ma: 'dost', opis: 'Faktura za demontaż: VAT 23%.' },
  { nr: 3, kwota: L4.odzysk, wn: 'mat', ma: 'stl', opis: 'Pw: przyjęcie do magazynu odzysków z likwidacji (części, złom).', co: { wn: 'w magazynie przybywa części', ma: 'odzysk zmniejsza koszt likwidacji' } },
  { nr: 4, kwota: L4_KOSZT, wn: 'pko', ma: 'stl', opis: 'LT: zakończenie likwidacji — saldo przechodzi do kosztów.', co: { wn: 'cały koszt likwidacji obciąża wynik jako pozostały koszt operacyjny', ma: 'konto likwidacji się zeruje' } },
];

// ——— Przykład 5: aktualizacja wyceny i sprzedaż zaktualizowanego środka ———
export const A5 = { wp: 10000, umorz: 6000, wsk: 2.4, netto: 10000, vat: 2300 };
export const A5_WP = A5.wp * A5.wsk; // 24 000
export const A5_UM = A5.umorz * A5.wsk; // 14 400
export const A5_DWP = A5_WP - A5.wp; // 14 000
export const A5_DUM = A5_UM - A5.umorz; // 8 400
export const A5_KZAW = A5_DWP - A5_DUM; // 5 600
export const K5 = [k(ST, { sp: A5.wp }), k(UM, { sp: A5.umorz }), k(KZAW), k(ODB), k(PPO), k(VAT, { typ: 'P', rodzaj: 'konto rozrachunków (tu: VAT należny)' }), k(PKO), { id: 'kzap', nazwa: 'Kapitał zapasowy', typ: 'P' }];
export const O5 = [
  { nr: '1a', kwota: A5_DWP, wn: 'st', ma: 'kzaw', opis: 'Przeszacowanie wskaźnikiem 2,4: wzrost wartości początkowej.', co: { wn: 'wartość początkowa rośnie do aktualnych cen', ma: 'różnica idzie na kapitał, nie do wyniku' } },
  { nr: '1b', kwota: A5_DUM, wn: 'kzaw', ma: 'um', opis: 'Przeszacowanie wskaźnikiem 2,4: wzrost umorzenia.', co: { wn: 'większe umorzenie zmniejsza przyrost wartości netto', ma: 'umorzenie rośnie w tej samej proporcji' } },
  { nr: '2a.1', kwota: A5.netto, wn: 'odb', ma: 'ppo', opis: 'Faktura za sprzedany środek trwały: netto.' },
  { nr: '2a.2', kwota: A5.vat, wn: 'odb', ma: 'vat', opis: 'Ta sama faktura: VAT 23%.' },
  { nr: '2b.1', kwota: A5_UM, wn: 'um', ma: 'st', opis: 'Rozchód: dotychczasowe umorzenie (po aktualizacji).' },
  { nr: '2b.2', kwota: A5_WP - A5_UM, wn: 'pko', ma: 'st', opis: 'Rozchód: wartość netto (po aktualizacji).' },
  { nr: 3, kwota: A5_KZAW, wn: 'kzaw', ma: 'kzap', opis: 'Przeksięgowanie kapitału z aktualizacji wyceny sprzedanego środka na kapitał zapasowy.', co: { wn: 'środka już nie ma, więc jego część kapitału z aktualizacji wyceny znika', ma: 'trafia na kapitał zapasowy' } },
];

// ——— Przykład 6: trwała utrata wartości przeszacowanego środka, sprzedaż w następnym okresie ———
// Materiały z zajęć podają VAT 1 980 zł — to 22% od 9 000 (pomyłka potwierdzona przez prowadzącą). Przy stawce 23% VAT wynosi 2 070 zł (tę kwotę używamy).
export const T6 = { wp: 90000, umorz: 45000, kzaw: 20000, csn: 10000, cena: 9000, vat: 2070, vatKonspekt: 1980 };
export const T6_NETTO = T6.wp - T6.umorz; // 45 000
export const T6_ODPIS = T6_NETTO - T6.csn; // 35 000
export const T6_ZKZAW = Math.min(T6.kzaw, T6_ODPIS); // 20 000
export const T6_PKO = T6_ODPIS - T6_ZKZAW; // 15 000
export const ODP = { id: 'odp', nazwa: 'Odpisy z tytułu trwałej utraty wartości środków trwałych', typ: 'P', rodzaj: 'konto korygujące środki trwałe (saldo Ma)' };
export const K6 = [k(ST, { sp: T6.wp }), k(UM, { sp: T6.umorz }), k(KZAW, { sp: T6.kzaw }), ODP, k(PKO), k(ODB), k(PPO), k(VAT, { typ: 'P', rodzaj: 'konto rozrachunków (tu: VAT należny)' })];
export const O6 = [
  { nr: '1a', kwota: T6_ZKZAW, wn: 'kzaw', ma: 'odp', opis: 'Odpis z tytułu trwałej utraty wartości: część pokryta kapitałem z aktualizacji wyceny tego środka.', co: { wn: 'najpierw znika wcześniejszy wzrost z przeszacowania', ma: 'rośnie odpis, który pomniejsza wartość środka' } },
  { nr: '1b', kwota: T6_PKO, wn: 'pko', ma: 'odp', opis: 'Odpis z tytułu trwałej utraty wartości: reszta ponad kapitał z aktualizacji wyceny.', co: { wn: 'reszta spadku to strata, czyli pozostały koszt operacyjny', ma: 'odpis rośnie' } },
  { nr: '2a.1', kwota: T6.cena, wn: 'odb', ma: 'ppo', opis: 'Następny okres: faktura za sprzedany środek trwały, netto.' },
  { nr: '2a.2', kwota: T6.vat, wn: 'odb', ma: 'vat', opis: 'Ta sama faktura: VAT 23%.' },
  { nr: '2b.1', kwota: T6.umorz, wn: 'um', ma: 'st', opis: 'Rozchód: dotychczasowe umorzenie.' },
  { nr: '2b.2', kwota: T6_ODPIS, wn: 'odp', ma: 'st', opis: 'Rozchód: odpis z tytułu trwałej utraty wartości.' },
  { nr: '2b.3', kwota: T6.csn, wn: 'pko', ma: 'st', opis: 'Rozchód: pozostała wartość netto.' },
];

// ——— Przykład 7: zadanie zbiorcze ———
export const K7 = [k(ST, { sp: 30000 }), k(UM, { sp: 10000 }), k(STB, { sp: 4000 }), k(VAT, { rodzaj: 'konto rozrachunków (VAT naliczony > należny)' }), k(DOST), k(ODB), k(PPO), k(PKO), k(KZAW), { id: 'am', nazwa: 'Amortyzacja', typ: 'K' }];
export const O7 = [
  { nr: '1a.1', kwota: 5000, wn: 'stb', ma: 'dost', opis: 'Zakup środka trwałego (termin 21 dni): netto.' },
  { nr: '1a.2', kwota: 1150, wn: 'vat', ma: 'dost', opis: 'Zakup środka trwałego: VAT 23%.' },
  { nr: '1b', kwota: 5000, wn: 'st', ma: 'stb', opis: 'OT: przyjęcie kupionego środka do używania.' },
  { nr: 2, kwota: 4000, wn: 'st', ma: 'stb', opis: 'OT: przyjęcie środka trwałego z budowy.' },
  { nr: '3a.1', kwota: 4000, wn: 'odb', ma: 'ppo', opis: 'Faktura za sprzedany środek trwały: netto.' },
  { nr: '3a.2', kwota: 920, wn: 'odb', ma: 'vat', opis: 'Ta sama faktura: VAT 23%.' },
  { nr: '3b.1', kwota: 1000, wn: 'um', ma: 'st', opis: 'Rozchód sprzedanego środka: umorzenie.' },
  { nr: '3b.2', kwota: 2500, wn: 'pko', ma: 'st', opis: 'Rozchód sprzedanego środka: wartość netto (3 500 − 1 000).' },
  { nr: '4.1', kwota: 3500, wn: 'um', ma: 'st', opis: 'Likwidacja: umorzenie.' },
  { nr: '4.2', kwota: 500, wn: 'pko', ma: 'st', opis: 'Likwidacja: wartość netto (4 000 − 3 500).' },
  { nr: '5a', kwota: 10000, wn: 'st', ma: 'kzaw', opis: 'Aktualizacja wyceny: zwiększenie wartości początkowej.' },
  { nr: '5b', kwota: 2500, wn: 'kzaw', ma: 'um', opis: 'Aktualizacja wyceny: zwiększenie umorzenia.' },
  { nr: 6, kwota: 1000, wn: 'am', ma: 'um', opis: 'Amortyzacja za bieżący miesiąc.', co: { wn: 'zużycie środków trwałych to koszt', ma: 'umorzenie rośnie, wartość netto maleje' } },
];

// ——— Ćwiczenia (dane wymyślone) ———
export const KC = [k(ST, { sp: 80000 }), k(UM, { sp: 20000 }), k(STB), k(VAT), k(DOST), k(ODB), k(PPO), k(PKO), { id: 'am', nazwa: 'Amortyzacja', typ: 'K' }];
export const OC = [
  { nr: '1a', kwota: 12000, wn: 'stb', ma: 'dost', opis: 'Faktura za maszynę wymagającą montażu: netto.' },
  { nr: '1b', kwota: 2760, wn: 'vat', ma: 'dost', opis: 'Ta sama faktura: VAT.' },
  { nr: 2, kwota: 800, wn: 'stb', ma: 'dost', opis: 'Faktura za montaż maszyny: netto (VAT pomijamy).' },
  { nr: 3, kwota: 12800, wn: 'st', ma: 'stb', opis: 'OT: przyjęcie maszyny do używania.' },
  { nr: 4, kwota: 600, wn: 'am', ma: 'um', opis: 'Amortyzacja za miesiąc.' },
  { nr: '5a', kwota: 7000, wn: 'odb', ma: 'ppo', opis: 'Faktura za sprzedany samochód: netto (VAT pomijamy).' },
  { nr: '5b', kwota: 9000, wn: 'um', ma: 'st', opis: 'Rozchód samochodu (wartość początkowa 15 000): umorzenie.' },
  { nr: '5c', kwota: 6000, wn: 'pko', ma: 'st', opis: 'Rozchód samochodu: wartość netto.' },
];

// ——— Kontrola przy buildzie ———
{
  const blad = (t) => { throw new Error(`srodki-trwale-zadania.js: ${t}`); };
  const r1 = ksieguj(K1, O1), r2 = ksieguj(K2, O2), ru = ksieguj(KU, OU);
  if (r1.zam.stb.saldo !== 0 || r1.zam.st.saldo !== 5700 || r1.zam.dost.saldo !== 5166 + 1845) blad('Przykład 1');
  if (r2.zam.stb.saldo !== 0 || r2.zam.st.saldo !== 5900 || r2.zam.dost.saldo !== 6519 + 738) blad('Przykład 2');
  if (U_A1.miesiecznie !== 1500 || U_UMORZ !== 18000 || U_A2.miesiecznie !== 2000 || U_ODPISOW !== 51 || ru.zam.st.saldo !== 120000 || ru.zam.dost.saldo !== 36900) blad('ulepszenie (slajd: 1 500, 18 000, 2 000, 51 odpisów)');
  if (12 * 1500 + 51 * 2000 !== U_WP2) blad('ulepszenie: suma odpisów ≠ wartość początkowa');
  const r3 = ksieguj(K3, O3);
  if (r3.zam.st.saldo !== 90000 || r3.zam.um.saldo !== 18000 || r3.zam.ppo.saldo - r3.zam.pko.saldo !== 0) blad('Przykład 3');
  const r4 = ksieguj(K4, O4);
  if (r4.zam.stl.saldo !== 0 || r4.zam.pko.saldo !== 2800 || r4.zam.st.saldo !== 92000 || r4.zam.um.saldo !== 30000) blad('Przykład 4');
  const r5 = ksieguj(K5, O5);
  if (A5_WP !== 24000 || A5_UM !== 14400 || A5_KZAW !== 5600 || r5.zam.st.saldo !== 0 || r5.zam.um.saldo !== 0 || r5.zam.kzaw.saldo !== 0 || r5.zam.kzap.saldo !== 5600) blad('Przykład 5 (konspekt: 24 000, 14 400, 5 600)');
  const r6 = ksieguj(K6, O6);
  if (T6_ODPIS !== 35000 || T6_PKO !== 15000 || r6.zam.st.saldo !== 0 || r6.zam.odp.saldo !== 0 || r6.zam.kzaw.saldo !== 0 || Math.round(T6.cena * 0.23) !== T6.vat || Math.round(T6.cena * 0.22) !== T6.vatKonspekt) blad('Przykład 6');
  const r7 = ksieguj(K7, O7);
  if (r7.zam.st.saldo !== 41500 || r7.zam.um.saldo !== 9000 || r7.zam.stb.saldo !== 0 || r7.zam.kzaw.saldo !== 7500 || r7.zam.pko.saldo !== 3000) blad('Przykład 7');
  const rc = ksieguj(KC, OC);
  if (rc.zam.st.saldo !== 77800 || rc.zam.um.saldo !== 11600 || rc.zam.stb.saldo !== 0) blad('ćwiczenie');
}
