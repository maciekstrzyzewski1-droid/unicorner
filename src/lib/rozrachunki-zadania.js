// Dane modułu „Rozrachunki” (kurs Rachunkowość, moduł 8). Wszystkie kwoty na stronie liczą się stąd.
// Źródła: konspekty z wykładu „Rozrachunki krótkoterminowe”, „Rozrachunki z pracownikami”, „Różnice kursowe”.
// Rozwiązań przykładów w konspektach nie ma (poza kartą zarobkową) — księgowania według schematów ze slajdów.
import { ksieguj, zl } from './konta.js';

const gr = (x) => Math.round(x * 100) / 100; // do pełnych groszy
const proc = (podstawa, p) => gr((podstawa * p) / 100);

// ——— Lista płac (karta zarobkowa ze slajdu, stawki „od 2022 r.”) ———
// Składki pracownika: emerytalna 9,76%, rentowa 1,5%, chorobowa 2,45% (od brutto).
// Zdrowotna 9% od (brutto − składki społeczne). Podatek 12% od (brutto − składki społeczne − koszty uzyskania 250 zł),
// minus kwota zmniejszająca 300 zł. Jak na slajdzie: bez zaokrąglania podstawy i zaliczki do pełnych złotych.
export const STAWKI_PRAC = [
  { id: 'em', nazwa: 'Składka emerytalna', p: 9.76 },
  { id: 'ren', nazwa: 'Składka rentowa', p: 1.5 },
  { id: 'chor', nazwa: 'Składka chorobowa', p: 2.45 },
];
export const STAWKI_PRACODAWCY = [
  { id: 'em', nazwa: 'Składka emerytalna', p: 9.76 },
  { id: 'ren', nazwa: 'Składka rentowa', p: 6.5 },
  { id: 'wyp', nazwa: 'Składka wypadkowa', p: 1.67 },
  { id: 'fp', nazwa: 'Fundusz Pracy', p: 2.45 },
  { id: 'fgsp', nazwa: 'FGŚP', p: 0.1 },
];
export const KUP = 250, KWOTA_ZMN = 300, STAWKA_PIT = 12, STAWKA_ZDR = 9;
export function listaPlac(brutto) {
  const skladki = STAWKI_PRAC.map((s) => ({ ...s, kwota: proc(brutto, s.p) }));
  const spol = gr(skladki.reduce((a, s) => a + s.kwota, 0));
  const podstZdr = gr(brutto - spol);
  const zdr = proc(podstZdr, STAWKA_ZDR);
  const podstPit = gr(podstZdr - KUP);
  const podatek = proc(podstPit, STAWKA_PIT);
  const zaliczka = gr(Math.max(0, podatek - KWOTA_ZMN));
  const potracenia = gr(spol + zdr + zaliczka);
  const netto = gr(brutto - potracenia);
  const pracodawca = STAWKI_PRACODAWCY.map((s) => ({ ...s, kwota: proc(brutto, s.p) }));
  const narzuty = gr(pracodawca.reduce((a, s) => a + s.kwota, 0));
  const procNarzutow = gr(STAWKI_PRACODAWCY.reduce((a, s) => a + s.p, 0));
  return { brutto, skladki, spol, podstZdr, zdr, podstPit, podatek, zaliczka, potracenia, netto, pracodawca, narzuty, procNarzutow, koszt: gr(brutto + narzuty) };
}
export const LP = listaPlac(6500);
// Karta zarobkowa jak na slajdzie: [nr, opis, kwota]
export const KARTA = [
  [1, 'Wynagrodzenie brutto', LP.brutto],
  [2, 'Podstawa wymiaru składek na ubezpieczenia społeczne', LP.brutto],
  [3, 'Składka emerytalna (9,76%)', LP.skladki[0].kwota],
  [4, 'Składka rentowa (1,5%)', LP.skladki[1].kwota],
  [5, 'Składka chorobowa (2,45%)', LP.skladki[2].kwota],
  [6, 'Razem składki na ubezpieczenia społeczne', LP.spol],
  [7, 'Podstawa wymiaru składki zdrowotnej', LP.podstZdr],
  [8, 'Składka zdrowotna (9%)', LP.zdr],
  [9, 'Koszty uzyskania przychodu', KUP],
  [10, 'Podstawa opodatkowania', LP.podstPit],
  [11, 'Podatek dochodowy (12%)', LP.podatek],
  [12, 'Kwota zmniejszająca podatek', KWOTA_ZMN],
  [13, 'Zaliczka na podatek', LP.zaliczka],
  [14, 'Razem potrącenia', LP.potracenia],
  [15, 'Wynagrodzenie po potrąceniach', LP.netto],
  [16, 'Przelew na konto', LP.netto],
];

// ——— Schematy księgowań (kolejność i numery jak na slajdach) ———
export const SCHEMAT_NALEZNOSCI = [
  ['1', 'Sprzedaż z odroczoną płatnością', 'Rozrachunki z odbiorcami', 'Przychody ze sprzedaży (netto) i Rozrachunki z tytułu VAT (VAT)'],
  ['2', 'Naliczenie odsetek od należności', 'Rozrachunki z odbiorcami', 'Przychody finansowe'],
  ['3', 'Należność przekazana do sądu', 'Należności dochodzone na drodze sądowej', 'Rozrachunki z odbiorcami'],
  ['4', 'Odpis aktualizujący: kwota główna', 'Pozostałe koszty operacyjne', 'Odpisy aktualizujące należności'],
  ['5', 'Odpis aktualizujący: odsetki', 'Koszty finansowe', 'Odpisy aktualizujące należności'],
  ['6', 'Korekta (rozwiązanie) odpisu: kwota główna', 'Odpisy aktualizujące należności', 'Pozostałe przychody operacyjne'],
  ['7', 'Korekta (rozwiązanie) odpisu: odsetki', 'Odpisy aktualizujące należności', 'Przychody finansowe'],
  ['8', 'Spisanie nieściągalnej należności objętej odpisem', 'Odpisy aktualizujące należności', 'Rozrachunki z odbiorcami'],
  ['9', 'Spisanie nieściągalnej należności bez odpisu', 'Pozostałe koszty operacyjne', 'Rozrachunki z odbiorcami'],
];
export const SCHEMAT_VAT = [
  ['zakup', 'Faktura od dostawcy: VAT naliczony', 'Rozliczenie naliczonego VAT', 'Rozrachunki z dostawcami'],
  ['sprzedaż', 'Faktura dla odbiorcy: VAT należny', 'Rozrachunki z odbiorcami', 'Rozliczenie należnego VAT'],
  ['1', 'Koniec miesiąca: przeksięgowanie VAT naliczonego', 'Rozrachunki z tytułu VAT', 'Rozliczenie naliczonego VAT'],
  ['2', 'Koniec miesiąca: przeksięgowanie VAT należnego', 'Rozliczenie należnego VAT', 'Rozrachunki z tytułu VAT'],
  ['3', 'Do zapłaty urzędowi (należny > naliczony)', 'Rozrachunki z tytułu VAT', 'Rozrachunki publicznoprawne z US'],
  ['4', 'Do zwrotu od urzędu (naliczony > należny)', 'Rozrachunki publicznoprawne z US', 'Rozrachunki z tytułu VAT'],
];
export const SCHEMAT_WYN = [
  ['1', 'Wypłata zaliczki na poczet wynagrodzenia', 'Rozrachunki z tytułu wynagrodzeń', 'Kasa'],
  ['2', 'Wynagrodzenia brutto według listy płac', 'Wynagrodzenia', 'Rozrachunki z tytułu wynagrodzeń'],
  ['3', 'Potrącenia ustawowe (składki, zaliczka na podatek)', 'Rozrachunki z tytułu wynagrodzeń', 'Rozrachunki publicznoprawne'],
  ['4', 'Inne potrącenia według listy płac (np. alimenty)', 'Rozrachunki z tytułu wynagrodzeń', 'Pozostałe rozrachunki'],
  ['5', 'Wypłata wynagrodzeń netto przelewem', 'Rozrachunki z tytułu wynagrodzeń', 'Rachunek bieżący'],
  ['6', 'Składki pracodawcy (narzuty na wynagrodzenia)', 'Ubezpieczenia społeczne i inne świadczenia', 'Rozrachunki publicznoprawne'],
];

// ——— Aktualizacja należności (Przykład z konspektu „Rozrachunki krótkoterminowe”) ———
// Założenie (konspekt nie podaje wprost): należność B, którą B spłacił (4 000 + 200 odsetek), była objęta odpisem w całości.
export const A1 = { stan: 85000, odsetki: 1000, odpisy: 25000, aNom: 8000, aOds: 400, bNom: 4000, bOds: 200, c: 3000 };
export const KA = [
  { id: 'odb', nazwa: 'Rozrachunki z odbiorcami', typ: 'A', sp: A1.stan, stan: 'Firmie należy się jeszcze {k} od odbiorców (w księgach, przed odpisami).' },
  { id: 'oan', nazwa: 'Odpisy aktualizujące należności', typ: 'P', sp: A1.odpisy, rodzaj: 'konto korygujące należności (saldo Ma)', stan: 'Tyle należności firma uważa za wątpliwe: {k}.' },
  { id: 'rb', nazwa: 'Rachunek bieżący', typ: 'A' },
  { id: 'pko', nazwa: 'Pozostałe koszty operacyjne', typ: 'K' },
  { id: 'kf', nazwa: 'Koszty finansowe', typ: 'K' },
  { id: 'ppo', nazwa: 'Pozostałe przychody operacyjne', typ: 'R' },
  { id: 'pf', nazwa: 'Przychody finansowe', typ: 'R' },
];
export const OA = [
  { nr: '1a', kwota: A1.aNom, wn: 'pko', ma: 'oan', opis: 'Pk: odpis aktualizujący należność od kontrahenta A (w likwidacji) — kwota główna.', co: { wn: 'firma uznaje, że te pieniądze raczej nie wpłyną: to koszt', ma: 'rośnie korekta, która pomniejsza należności' } },
  { nr: '1b', kwota: A1.aOds, wn: 'kf', ma: 'oan', opis: 'Pk: odpis aktualizujący należność od A — naliczone odsetki.', co: { wn: 'odsetki to sprawa finansowa, więc koszt finansowy', ma: 'rośnie korekta należności' } },
  { nr: 2, kwota: A1.bNom + A1.bOds, wn: 'rb', ma: 'odb', opis: 'WB: kontrahent B spłacił część należności z odsetkami (4 000 + 200).' },
  { nr: '3a', kwota: A1.bNom, wn: 'oan', ma: 'ppo', opis: 'Rozwiązanie niewykorzystanego odpisu od B — kwota główna.', co: { wn: 'odpis nie jest już potrzebny, korekta maleje', ma: 'wcześniejszy koszt się odwraca: przychód operacyjny' } },
  { nr: '3b', kwota: A1.bOds, wn: 'oan', ma: 'pf', opis: 'Rozwiązanie niewykorzystanego odpisu od B — odsetki.', co: { wn: 'korekta maleje', ma: 'odwraca się koszt finansowy: przychód finansowy' } },
  { nr: 4, kwota: A1.c, wn: 'oan', ma: 'odb', opis: 'Spisanie nieściągalnej należności od C (upadłość), objętej odpisem w 100%.', co: { wn: 'odpis zrobił swoje i znika', ma: 'należność znika z ksiąg' } },
];

// ——— VAT (Przykład z konspektu) ———
export const KV = [
  { id: 'uo', nazwa: 'Usługi obce', typ: 'K' },
  { id: 'rnal', nazwa: 'Rozliczenie naliczonego VAT', typ: 'A', rodzaj: 'VAT z faktur zakupu (saldo Wn)' },
  { id: 'dost', nazwa: 'Rozrachunki z dostawcami', typ: 'P' },
  { id: 'odb', nazwa: 'Rozrachunki z odbiorcami', typ: 'A' },
  { id: 'pst', nazwa: 'Przychody ze sprzedaży towarów', typ: 'R' },
  { id: 'rnaz', nazwa: 'Rozliczenie należnego VAT', typ: 'P', rodzaj: 'VAT z faktur sprzedaży (saldo Ma)' },
  { id: 'wst', nazwa: 'Wartość sprzedanych towarów', typ: 'K' },
  { id: 'tow', nazwa: 'Towary', typ: 'A', sp: 5000 },
  { id: 'rvat', nazwa: 'Rozrachunki z tytułu VAT', typ: 'P', rodzaj: 'konto rozrachunków (tu: zbiera rozliczenie miesiąca)' },
  { id: 'us', nazwa: 'Rozrachunki publicznoprawne z US', typ: 'P', stan: 'Firma jest winna urzędowi skarbowemu {k} VAT-u.' },
];
export const OV = [
  { nr: '1.1', kwota: 1000, wn: 'uo', ma: 'dost', opis: 'Faktura za remont maszyny: wartość netto usługi.' },
  { nr: '1.2', kwota: 230, wn: 'rnal', ma: 'dost', opis: 'Faktura za remont maszyny: VAT 23% (naliczony).' },
  { nr: '2a.1', kwota: 2000, wn: 'odb', ma: 'pst', opis: 'Faktura dla odbiorcy za sprzedane towary: wartość netto.' },
  { nr: '2a.2', kwota: 460, wn: 'odb', ma: 'rnaz', opis: 'Faktura dla odbiorcy: VAT 23% (należny).' },
  { nr: '2b', kwota: 1500, wn: 'wst', ma: 'tow', opis: 'Sprzedane towary w cenie nabycia schodzą z magazynu.' },
  { nr: 'K1', kwota: 230, wn: 'rvat', ma: 'rnal', opis: 'Koniec miesiąca: przeksięgowanie VAT naliczonego.' },
  { nr: 'K2', kwota: 460, wn: 'rnaz', ma: 'rvat', opis: 'Koniec miesiąca: przeksięgowanie VAT należnego.' },
  { nr: 'K3', kwota: 230, wn: 'rvat', ma: 'us', opis: 'Nadwyżka VAT należnego nad naliczonym: zobowiązanie wobec urzędu skarbowego.' },
];

// ——— Wynagrodzenia (Przykład 1) ———
export const KW = [
  { id: 'wyn', nazwa: 'Wynagrodzenia', typ: 'K' },
  { id: 'rzw', nazwa: 'Rozrachunki z tytułu wynagrodzeń', typ: 'P', stan: 'Pracownikowi należy się jeszcze {k}.' },
  { id: 'zus', nazwa: 'Rozrachunki publicznoprawne z ZUS', typ: 'P', stan: 'Firma ma do przelania do ZUS {k}.' },
  { id: 'us', nazwa: 'Rozrachunki publicznoprawne z US', typ: 'P', stan: 'Firma ma do przelania do urzędu skarbowego {k}.' },
  { id: 'rb', nazwa: 'Rachunek bieżący', typ: 'A', sp: 5000 },
  { id: 'usw', nazwa: 'Ubezpieczenia społeczne i inne świadczenia', typ: 'K' },
];
export const OW = [
  { nr: 1, kwota: LP.brutto, wn: 'wyn', ma: 'rzw', opis: 'Wynagrodzenie brutto według listy płac (LP).', co: { wn: 'koszt pracy pracownika', ma: 'firma jest winna pracownikowi pensję' } },
  { nr: '2a', kwota: LP.spol, wn: 'rzw', ma: 'zus', opis: 'Potrącenie z LP: składki emerytalna, rentowa i chorobowa pracownika.', co: { wn: 'pracownik dostanie mniej, więc dług wobec niego maleje', ma: 'tę część firma przeleje do ZUS' } },
  { nr: '2b', kwota: LP.zdr, wn: 'rzw', ma: 'zus', opis: 'Potrącenie z LP: składka zdrowotna.', co: { wn: 'dług wobec pracownika maleje', ma: 'składkę zdrowotną też pobiera ZUS' } },
  { nr: '2c', kwota: LP.zaliczka, wn: 'rzw', ma: 'us', opis: 'Potrącenie z LP: zaliczka na podatek dochodowy od osób fizycznych.', co: { wn: 'dług wobec pracownika maleje', ma: 'tę część firma przeleje do urzędu skarbowego' } },
  { nr: 3, kwota: LP.netto, wn: 'rzw', ma: 'rb', opis: 'Wypłata wynagrodzenia netto przelewem.' },
  { nr: 4, kwota: LP.narzuty, wn: 'usw', ma: 'zus', opis: `Narzuty na wynagrodzenia obciążające pracodawcę (${String(LP.procNarzutow).replace('.', ',')}%).`, co: { wn: 'składki płacone z kieszeni firmy to jej dodatkowy koszt', ma: 'firma przeleje je do ZUS' } },
];

// ——— Pozostałe rozrachunki z pracownikami (Przykład 2) ———
export const KP = [
  { id: 'kasa', nazwa: 'Kasa', typ: 'A', sp: 1200 },
  { id: 'prp', nazwa: 'Pozostałe rozrachunki z pracownikami', typ: 'A', rodzaj: 'konto rozrachunków (tu: pracownicy są winni firmie)', stan: 'Pracownicy są winni firmie {k} (to niedobór pracownika Z).' },
  { id: 'zuz', nazwa: 'Zużycie materiałów i energii', typ: 'K' },
  { id: 'pkr', nazwa: 'Pozostałe koszty rodzajowe', typ: 'K' },
  { id: 'rns', nazwa: 'Rozliczenie niedoborów i szkód', typ: 'A', sp: 300, rodzaj: 'konto rozliczeniowe (niedobory czekające na decyzję)' },
];
export const OP = [
  { nr: 1, kwota: 250, wn: 'prp', ma: 'kasa', opis: 'Wypłata z kasy pracownikowi X zaliczki na zakup materiałów.', co: { wn: 'X jest winien firmie rozliczenie 250 zł', ma: 'gotówka wychodzi z kasy' } },
  { nr: 2, kwota: 600, wn: 'prp', ma: 'kasa', opis: 'Wypłata z kasy pracownikowi Y zaliczki na delegację.', co: { wn: 'Y jest winien firmie rozliczenie 600 zł', ma: 'gotówka wychodzi z kasy' } },
  { nr: 3, kwota: 225, wn: 'zuz', ma: 'prp', opis: 'Materiały kupione przez X przyjęte do bezpośredniego zużycia.', co: { wn: 'materiały od razu idą do zużycia, więc to koszt', ma: 'X rozliczył 225 zł zaliczki' } },
  { nr: 4, kwota: 25, wn: 'kasa', ma: 'prp', opis: 'X wpłaca do kasy niewykorzystaną część zaliczki.' },
  { nr: 5, kwota: 650, wn: 'pkr', ma: 'prp', opis: 'Y rozlicza koszty podróży służbowej.', co: { wn: 'podróż służbowa to koszt (w układzie rodzajowym: pozostałe koszty rodzajowe)', ma: 'Y rozliczył 650 zł' } },
  { nr: 6, kwota: 50, wn: 'prp', ma: 'kasa', opis: 'Wypłata z kasy pracownikowi Y brakujących 50 zł.' },
  { nr: 7, kwota: 300, wn: 'prp', ma: 'rns', opis: 'Obciążenie pracownika Z zawinionym niedoborem.', co: { wn: 'Z jest winien firmie 300 zł', ma: 'niedobór przestaje czekać na rozliczenie' } },
];

// ——— Niedobory (Przykład 3) ———
export const KN = [
  { id: 'mat', nazwa: 'Materiały', typ: 'A', sp: 10000 },
  { id: 'rns', nazwa: 'Rozliczenie niedoborów i szkód', typ: 'A', rodzaj: 'konto rozliczeniowe (niedobory czekające na decyzję)' },
  { id: 'zuz', nazwa: 'Zużycie materiałów i energii', typ: 'K' },
  { id: 'pko', nazwa: 'Pozostałe koszty operacyjne', typ: 'K' },
  { id: 'prp', nazwa: 'Pozostałe rozrachunki z pracownikami', typ: 'A', rodzaj: 'konto rozrachunków (pracownik jest winien firmie)', stan: 'Pracownik spłaci firmie {k} w dwóch ratach.' },
];
export const ON = [
  { nr: 1, kwota: 3000, wn: 'rns', ma: 'mat', opis: 'Spis z natury: niedobór materiałów.', co: { wn: 'niedobór czeka na decyzję, kto go pokryje', ma: 'materiałów w magazynie jest mniej niż w księgach' } },
  { nr: '2a', kwota: 400, wn: 'zuz', ma: 'rns', opis: 'Decyzja: ubytek w granicach norm.', co: { wn: 'normalny ubytek to zwykły koszt zużycia', ma: 'ta część niedoboru jest rozliczona' } },
  { nr: '2b', kwota: 600, wn: 'pko', ma: 'rns', opis: 'Decyzja: ubytek ponad normy, niezawiniony.', co: { wn: 'nikt nie odpowiada, a to nie zwykła działalność: pozostały koszt operacyjny', ma: 'ta część niedoboru jest rozliczona' } },
  { nr: '2c', kwota: 2000, wn: 'prp', ma: 'rns', opis: 'Decyzja: niedobór zawiniony przez pracownika (spłata w dwóch ratach).', co: { wn: 'pracownik jest winien firmie 2 000 zł', ma: 'ta część niedoboru jest rozliczona' } },
];

// ——— Różnice kursowe ———
// Należność: kurs przy zapłacie (kurs kupna banku) albo średni NBP na dzień bilansowy, wobec kursu, w którym należność jest w księgach.
// Dodatnia różnica przy należności: wpłynęło więcej → przychód finansowy. Przy zobowiązaniu: zapłacono więcej → koszt finansowy.
export const roznica = (waluta, kursKsiegi, kursNowy, rodzaj) => {
  const ksiegi = gr(waluta * kursKsiegi), nowa = gr(waluta * kursNowy), r = gr(nowa - ksiegi);
  const zysk = rodzaj === 'nal' ? r > 0 : r < 0;
  return { ksiegi, nowa, r, kwota: Math.abs(r), dodatnia: r !== 0 && zysk, konto: r === 0 ? null : zysk ? 'pf' : 'kf' };
};
const kontaKurs = (rodzaj, sp = {}) => [
  rodzaj === 'nal'
    ? { id: 'odb', nazwa: 'Rozrachunki z odbiorcami', typ: 'A', sp: sp.odb, stan: 'Odbiorca jest jeszcze winien firmie {k} zł (w przeliczeniu).' }
    : { id: 'dost', nazwa: 'Rozrachunki z dostawcami', typ: 'P', sp: sp.dost },
  { id: 'rb', nazwa: 'Rachunek bieżący', typ: 'A', sp: sp.rb },
  ...(rodzaj === 'nal' && !sp.odb ? [{ id: 'pwg', nazwa: 'Przychody ze sprzedaży produktów', typ: 'R' }] : []),
  { id: 'pf', nazwa: 'Przychody finansowe', typ: 'R' },
  { id: 'kf', nazwa: 'Koszty finansowe', typ: 'K' },
];
const opRoznicy = (nr, d, rodzaj, opis) => {
  const r = rodzaj === 'nal' ? 'odb' : 'dost';
  return d.konto === 'pf' ? { nr, kwota: d.kwota, wn: r, ma: 'pf', opis: `${opis}: dodatnia różnica kursowa.` } : { nr, kwota: d.kwota, wn: 'kf', ma: r, opis: `${opis}: ujemna różnica kursowa.` };
};

// Przykład 4: eksport 10 000 EUR (średni NBP 3,63), zapłata po kursie kupna 3,82.
export const R4 = { eur: 10000, sredni: 3.63, kupnoZaplata: 3.82 };
export const D4 = roznica(R4.eur, R4.sredni, R4.kupnoZaplata, 'nal');
export const K4 = kontaKurs('nal');
export const O4 = [
  { nr: 1, kwota: D4.ksiegi, wn: 'odb', ma: 'pwg', opis: 'Październik: sprzedaż wyrobów za 10 000 EUR po kursie średnim NBP 3,63.' },
  { nr: 2, kwota: D4.nowa, wn: 'rb', ma: 'odb', opis: 'Listopad: wpływ 10 000 EUR na rachunek bieżący po kursie kupna banku 3,82.' },
  opRoznicy(3, D4, 'nal', 'Listopad'),
];

// Przykład 5: sprzedaż 10 000 EUR (4,91), dzień bilansowy 30.06 (średni 4,90), zapłata po kursie kupna 4,75.
export const R5 = { eur: 10000, sredni: 4.91, bilansowy: 4.9, kupnoZaplata: 4.75 };
export const D5a = roznica(R5.eur, R5.sredni, R5.bilansowy, 'nal');
export const D5b = roznica(R5.eur, R5.bilansowy, R5.kupnoZaplata, 'nal');
export const K5 = kontaKurs('nal');
export const O5 = [
  { nr: 1, kwota: D5a.ksiegi, wn: 'odb', ma: 'pwg', opis: 'Czerwiec: sprzedaż wyrobów za 10 000 EUR po kursie średnim NBP 4,91.' },
  opRoznicy(2, D5a, 'nal', '30.06, wycena na dzień bilansowy po kursie średnim NBP 4,90'),
  { nr: 3, kwota: D5b.nowa, wn: 'rb', ma: 'odb', opis: 'Lipiec: wpływ 10 000 EUR na rachunek bieżący po kursie kupna banku 4,75.' },
  opRoznicy(4, D5b, 'nal', 'Lipiec, przy zapłacie'),
];

// Przykład 6: sprzedaż 5 000 EUR (3,60), dzień bilansowy (średni 3,67), w styczniu wpływ 2 000 EUR po kursie kupna 4,12.
export const R6 = { eur: 5000, sredni: 3.6, bilansowy: 3.67, wplyw: 2000, kupnoZaplata: 4.12 };
export const D6a = roznica(R6.eur, R6.sredni, R6.bilansowy, 'nal');
export const D6b = roznica(R6.wplyw, R6.bilansowy, R6.kupnoZaplata, 'nal');
export const R6_ZOSTAJE = gr((R6.eur - R6.wplyw) * R6.bilansowy);
export const K6 = kontaKurs('nal');
export const O6 = [
  { nr: 1, kwota: D6a.ksiegi, wn: 'odb', ma: 'pwg', opis: 'Sprzedaż towarów za 5 000 EUR po kursie średnim NBP 3,60.' },
  opRoznicy(2, D6a, 'nal', 'Wycena na dzień bilansowy po kursie średnim NBP 3,67'),
  { nr: 3, kwota: D6b.nowa, wn: 'rb', ma: 'odb', opis: 'Styczeń: wpływ 2 000 EUR na rachunek bieżący po kursie kupna banku 4,12.' },
  opRoznicy(4, D6b, 'nal', 'Styczeń, przy zapłacie 2 000 EUR'),
];
// Uwaga: w Przykładzie 6 sprzedano towary, nie produkty — konto przychodów podpisujemy właściwie.
K6.forEach((k) => { if (k.id === 'pwg') k.nazwa = 'Przychody ze sprzedaży towarów'; });

// Przykład 7: zobowiązanie 10 000 EUR (średni 4,20 = 42 000 zł), zapłata po kursie sprzedaży 4,87.
export const R7 = { eur: 10000, sredni: 4.2, sprzedazZaplata: 4.87 };
export const D7 = roznica(R7.eur, R7.sredni, R7.sprzedazZaplata, 'zob');
export const K7 = kontaKurs('zob', { dost: D7.ksiegi, rb: 60000 });
export const O7 = [
  { nr: 1, kwota: D7.nowa, wn: 'dost', ma: 'rb', opis: 'Zapłata 10 000 EUR dostawcy: bank sprzedaje euro po kursie 4,87.' },
  opRoznicy(2, D7, 'zob', 'Przy zapłacie'),
];

// ——— Ćwiczenia (dane wymyślone) ———
export const LP_CW = listaPlac(5000);
export const KCW = [
  { id: 'wyn', nazwa: 'Wynagrodzenia', typ: 'K' },
  { id: 'rzw', nazwa: 'Rozrachunki z tytułu wynagrodzeń', typ: 'P' },
  { id: 'rpp', nazwa: 'Rozrachunki publicznoprawne', typ: 'P' },
  { id: 'prp', nazwa: 'Pozostałe rozrachunki z pracownikami', typ: 'A' },
  { id: 'rb', nazwa: 'Rachunek bieżący', typ: 'A', sp: 10000 },
  { id: 'kasa', nazwa: 'Kasa', typ: 'A', sp: 2000 },
  { id: 'usw', nazwa: 'Ubezpieczenia społeczne i inne świadczenia', typ: 'K' },
  { id: 'pkr', nazwa: 'Pozostałe koszty rodzajowe', typ: 'K' },
];
export const OCW = [
  { nr: 1, kwota: 800, wn: 'prp', ma: 'kasa', opis: 'Wypłata z kasy zaliczki na delegację.' },
  { nr: 2, kwota: LP_CW.brutto, wn: 'wyn', ma: 'rzw', opis: 'Lista płac: wynagrodzenia brutto.' },
  { nr: 3, kwota: LP_CW.spol, wn: 'rzw', ma: 'rpp', opis: 'Potrącenie z listy płac: składki społeczne pracownika.' },
  { nr: 4, kwota: LP_CW.zdr, wn: 'rzw', ma: 'rpp', opis: 'Potrącenie z listy płac: składka zdrowotna.' },
  { nr: 5, kwota: LP_CW.zaliczka, wn: 'rzw', ma: 'rpp', opis: 'Potrącenie z listy płac: zaliczka na podatek dochodowy.' },
  { nr: 6, kwota: LP_CW.netto, wn: 'rzw', ma: 'rb', opis: 'Wypłata wynagrodzenia netto przelewem z rachunku bieżącego.' },
  { nr: 7, kwota: 760, wn: 'pkr', ma: 'prp', opis: 'Pracownik rozlicza delegację na 760 zł.' },
  { nr: 8, kwota: 40, wn: 'kasa', ma: 'prp', opis: 'Pracownik zwraca do kasy niewykorzystane 40 zł.' },
  { nr: 9, kwota: LP_CW.narzuty, wn: 'usw', ma: 'rpp', opis: 'Narzuty na wynagrodzenia obciążające pracodawcę.' },
];
export const KCK = [
  { id: 'odb', nazwa: 'Rozrachunki z odbiorcami', typ: 'A' },
  { id: 'dost', nazwa: 'Rozrachunki z dostawcami', typ: 'P', sp: 12750 },
  { id: 'rb', nazwa: 'Rachunek bieżący', typ: 'A', sp: 20000 },
  { id: 'pwg', nazwa: 'Przychody ze sprzedaży produktów', typ: 'R' },
  { id: 'pf', nazwa: 'Przychody finansowe', typ: 'R' },
  { id: 'kf', nazwa: 'Koszty finansowe', typ: 'K' },
];
export const CK1 = roznica(2000, 4.3, 4.18, 'nal'); // należność 2 000 EUR: księgi 4,30, zapłata kurs kupna 4,18
export const CK2 = roznica(3000, 4.25, 4.31, 'zob'); // zobowiązanie 3 000 EUR: księgi 4,25, zapłata kurs sprzedaży 4,31
export const CK3 = roznica(1000, 4.1, 4.2, 'nal');  // należność 1 000 EUR: księgi 4,10, dzień bilansowy średni 4,20
export const OCK = [
  { nr: 1, kwota: CK1.ksiegi, wn: 'odb', ma: 'pwg', opis: 'Sprzedaż wyrobów za 2 000 EUR po kursie średnim NBP 4,30.' },
  { nr: 2, kwota: CK1.nowa, wn: 'rb', ma: 'odb', opis: 'Wpływ 2 000 EUR na rachunek bieżący po kursie kupna banku 4,18.' },
  { nr: 3, kwota: CK1.kwota, wn: 'kf', ma: 'odb', opis: 'Różnica kursowa przy zapłacie należności.' },
  { nr: 4, kwota: CK2.nowa, wn: 'dost', ma: 'rb', opis: 'Zapłata dostawcy 3 000 EUR (w księgach po 4,25) po kursie sprzedaży banku 4,31.' },
  { nr: 5, kwota: CK2.kwota, wn: 'kf', ma: 'dost', opis: 'Różnica kursowa przy zapłacie zobowiązania.' },
];

// ——— Kontrola przy buildzie ———
{
  const blad = (t) => { throw new Error(`rozrachunki-zadania.js: ${t}`); };
  const eq = (a, b) => Math.abs(a - b) < 0.005;
  // karta zarobkowa ze slajdu
  const slajd = [6500, 6500, 634.4, 97.5, 159.25, 891.15, 5608.85, 504.8, 250, 5358.85, 643.06, 300, 343.06, 1739.01, 4760.99, 4760.99];
  KARTA.forEach((w, i) => { if (!eq(w[2], slajd[i])) blad(`karta zarobkowa, wiersz ${w[0]}: ${w[2]} ≠ ${slajd[i]}`); });
  if (!eq(LP.narzuty, 1331.2) || !eq(LP.procNarzutow, 20.48)) blad('narzuty pracodawcy (konspekt: 1 331,20 zł, 20,48%)');
  const rw = ksieguj(KW, OW);
  if (!eq(rw.zam.rzw.saldo, 0) || !eq(rw.zam.zus.saldo, 2727.15) || !eq(rw.zam.us.saldo, 343.06) || !eq(rw.zam.rb.saldo, 239.01)) blad('Przykład 1 (wynagrodzenia)');
  const ra = ksieguj(KA, OA);
  if (ra.zam.odb.saldo !== 77800 || ra.zam.oan.saldo !== 26200 || ra.zam.pko.saldo !== 8000 || ra.zam.ppo.saldo !== 4000) blad('aktualizacja należności');
  const rv = ksieguj(KV, OV);
  if (rv.zam.rvat.saldo !== 0 || rv.zam.us.saldo !== 230 || rv.zam.rnal.saldo !== 0 || rv.zam.rnaz.saldo !== 0) blad('VAT');
  const rp = ksieguj(KP, OP);
  if (rp.zam.kasa.saldo !== 325 || rp.zam.prp.saldo !== 300 || rp.zam.rns.saldo !== 0) blad('Przykład 2 (pozostałe rozrachunki)');
  const rn = ksieguj(KN, ON);
  if (rn.zam.rns.saldo !== 0 || rn.zam.mat.saldo !== 7000) blad('Przykład 3 (niedobory)');
  if (!eq(D4.r, 1900) || D4.konto !== 'pf') blad('Przykład 4');
  if (!eq(D5a.r, -100) || !eq(D5b.r, -1500) || D5b.konto !== 'kf') blad('Przykład 5');
  if (!eq(D6a.r, 350) || !eq(D6b.r, 900) || !eq(R6_ZOSTAJE, 11010) || !eq(ksieguj(K6, O6).zam.odb.saldo, 11010)) blad('Przykład 6');
  if (!eq(D7.r, 6700) || D7.konto !== 'kf' || !eq(ksieguj(K7, O7).zam.dost.saldo, 0)) blad('Przykład 7');
  if (!eq(ksieguj(K4, O4).zam.odb.saldo, 0) || !eq(ksieguj(K5, O5).zam.odb.saldo, 0)) blad('Przykłady 4–5: należność rozliczona do zera');
  if (CK1.konto !== 'kf' || !eq(CK1.kwota, 240) || CK2.konto !== 'kf' || !eq(CK2.kwota, 180) || CK3.konto !== 'pf' || !eq(CK3.kwota, 100)) blad('ćwiczenia, różnice kursowe');
  if (!eq(ksieguj(KCK, OCK).zam.odb.saldo, 0) || !eq(ksieguj(KCK, OCK).zam.dost.saldo, 0)) blad('ćwiczenia: rozrachunki walutowe do zera');
  if (zl(LP.netto).replace(/\s/g, ' ') !== '4 760,99') blad('format kwoty z groszami');
}
