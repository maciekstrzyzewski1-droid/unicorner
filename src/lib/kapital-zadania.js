// Rachunkowość, moduł 13 „Kapitał własny” — dane z konspektu „Kapitał własny”.
// Akcje własne: konta jak na slajdzie prowadzącej (plik „Kap wł”, Przykład 1): sprzedaż przez Pozostałe rozrachunki.
// Emisja: materiały nie podają kont, używamy konta technicznego „Rozliczenie emisji akcji” (opisane w module jako założenie).
import { ksieguj, zl } from './konta.js';

const r2 = (x) => Math.round(x * 100) / 100;
const sprawdz = (w, co) => { if (!w) throw new Error(`kapitał: ${co}`); };

// ——— Przykład 1: akcje własne kupione dla pracowników ———
export const A1 = { kz: 800000, akcji: 10000, nominal: 80, kupione: 1000, cenaK: 75, kosztK: 600, cenaS: 82, kosztS: 640 };
A1.zakup = A1.kupione * A1.cenaK;
A1.cenaNab = A1.zakup + A1.kosztK;
A1.sprzedaz = A1.kupione * A1.cenaS;
A1.nadwyzka = A1.sprzedaz - A1.cenaNab - A1.kosztS;
A1.udzial = r2((A1.kupione * A1.nominal) / A1.kz * 100);
sprawdz(A1.zakup === 75000 && A1.cenaNab === 75600 && A1.sprzedaz === 82000 && A1.nadwyzka === 5760 && A1.udzial === 10, 'Przykład 1');
export const K1 = [
  { id: 'aw', nazwa: 'Akcje własne', typ: 'A', rodzaj: 'konto aktywne (w bilansie: aktywa, pozycja D)' },
  { id: 'rb', nazwa: 'Rachunek bankowy', typ: 'A', sp: 100000 },
  { id: 'proz', nazwa: 'Pozostałe rozrachunki', typ: 'P', dwustronne: true, rodzaj: 'konto rozrachunków (tu: ze zbywcą akcji i z pracownikami)', zasada: 'Po Ma: dług spółki wobec zbywcy akcji. Po Wn: należność od pracowników za akcje i zapłacone koszty sprzedaży, które rozliczy sprzedaż.' },
  { id: 'kzap', nazwa: 'Kapitał zapasowy', typ: 'P' },
];
// Operacja 5 na slajdzie prowadzącej to jeden zapis złożony: Wn Pozostałe rozrachunki 82 000;
// Ma Akcje własne 75 600, Ma Pozostałe rozrachunki 640, Ma Kapitał zapasowy 5 760. Tu rozbity na 5a–5c (konta.js zna tylko zapisy proste).
export const O1 = [
  { nr: 1, kwota: A1.zakup, wn: 'aw', ma: 'proz', opis: `Nabyto ${zl(A1.kupione)} akcji własnych po ${zl(A1.cenaK)} zł.`, co: { wn: 'spółka ma własne akcje', ma: 'spółka jest winna zbywcy' } },
  { nr: 2, kwota: A1.kosztK, wn: 'aw', ma: 'rb', opis: 'WB: koszty nabycia akcji.', co: { wn: 'koszty nabycia powiększają wartość akcji własnych', ma: 'pieniądze wychodzą z rachunku' } },
  { nr: 3, kwota: A1.zakup, wn: 'proz', ma: 'rb', opis: 'WB: zapłata za akcje.', co: { wn: 'dług wobec zbywcy spłacony', ma: 'pieniądze wychodzą z rachunku' } },
  { nr: 4, kwota: A1.kosztS, wn: 'proz', ma: 'rb', opis: 'WB: koszty sprzedaży akcji.', co: { wn: 'koszty czekają na rozliczenie przy sprzedaży', ma: 'pieniądze wychodzą z rachunku' } },
  { nr: '5a', kwota: A1.cenaNab, wn: 'proz', ma: 'aw', opis: `Sprzedaż akcji pracownikom po ${zl(A1.cenaS)} zł: część ceny równa wartości akcji w cenie nabycia.`, co: { wn: 'pracownicy są winni spółce', ma: 'akcji własnych już nie ma' } },
  { nr: '5b', kwota: A1.nadwyzka, wn: 'proz', ma: 'kzap', opis: 'Sprzedaż akcji: nadwyżka ceny sprzedaży nad ceną nabycia, po kosztach sprzedaży.', co: { wn: 'pracownicy są winni spółce', ma: 'nadwyżka powiększa kapitał zapasowy' } },
  { nr: '5c', kwota: A1.kosztS, wn: 'proz', ma: 'proz', wewn: true, opis: 'Sprzedaż akcji: część ceny, która pokrywa koszty sprzedaży.',
    h: `<b>Operacja 5c</b> (${zl(A1.kosztS)}): sprzedaż akcji, część ceny, która pokrywa koszty sprzedaży. Pracownicy są winni spółce także te ${zl(A1.kosztS)}, więc „Pozostałe rozrachunki” dostają ${zl(A1.kosztS)} po <b>Wn</b>. Ta sama kwota po <b>Ma</b> tego samego konta rozlicza koszty sprzedaży zapisane po Wn w operacji 4. Razem 5a + 5b + 5c daje po Wn ${zl(A1.cenaNab)} + ${zl(A1.nadwyzka)} + ${zl(A1.kosztS)} = ${zl(A1.sprzedaz)}, czyli całą cenę sprzedaży.` },
  { nr: 6, kwota: A1.sprzedaz, wn: 'rb', ma: 'proz', opis: 'WB: wpływ pieniędzy od pracowników.', co: { wn: 'pieniądze wpływają na rachunek', ma: 'pracownicy już nic nie są winni' } },
];
export const R1 = ksieguj(K1, O1);
sprawdz(R1.zam.aw.saldo === 0 && R1.zam.proz.saldo === 0 && R1.zam.kzap.saldo === A1.nadwyzka && R1.zam.rb.saldo === 100000 - A1.kosztK - A1.zakup - A1.kosztS + A1.sprzedaz, 'Przykład 1 — konta');
sprawdz(A1.cenaNab + A1.nadwyzka + A1.kosztS === A1.sprzedaz, 'Przykład 1 — zapis złożony 5');

// ——— Przykład z konspektu: emisja, podział zysku, dywidenda, sprzedaż przeszacowanego ŚT ———
export const E = { akcji: 100000, nominal: 1, emisyjna: 1.2, oplacone: 0.5, koszty: 21000 };
E.nom = E.akcji * E.nominal;
E.agio = r2(E.akcji * (E.emisyjna - E.nominal));
E.wplataKap = r2(E.nom * E.oplacone);
E.wplyw = r2(E.agio + E.wplataKap);
E.nalezne = r2(E.nom - E.wplataKap);
E.kosztyZap = Math.min(E.koszty, E.agio);
E.kosztyFin = r2(E.koszty - E.kosztyZap);
sprawdz(E.nom === 100000 && E.agio === 20000 && E.wplataKap === 50000 && E.wplyw === 70000 && E.nalezne === 50000 && E.kosztyZap === 20000 && E.kosztyFin === 1000, 'emisja');
export const Z = { wf: 65000, zap: 15000, rez: 10000, dyw: 30000, podatek: 0.19 };
Z.pit = r2(Z.dyw * Z.podatek);
Z.netto = r2(Z.dyw - Z.pit);
Z.reszta = Z.wf - Z.zap - Z.rez - Z.dyw;
Z.min8 = r2(Z.wf * 0.08);
sprawdz(Z.pit === 5700 && Z.netto === 24300 && Z.reszta === 10000 && Z.min8 === 5200, 'podział zysku');
export const S = { wp: 10000, umorz: 0.7, cena: 3500, aktWp: 1000, aktUm: 300 };
S.um = r2(S.wp * S.umorz);
S.netto = r2(S.wp - S.um);
S.vat = r2(S.cena * 0.23);
S.brutto = r2(S.cena + S.vat);
S.kzaw = r2(S.aktWp - S.aktUm);
S.wynik = r2(S.cena - S.netto);
sprawdz(S.um === 7000 && S.netto === 3000 && S.vat === 805 && S.brutto === 4305 && S.kzaw === 700 && S.wynik === 500, 'sprzedaż ŚT');

export const SP = { kz: 500000, zap: 110000, rez: 80000, kzaw: 3000, wf: 65000, st: 100000, um: 40000, rb: 68000 };
const ZASADA_RE = 'To konto techniczne. Po Wn: koszty emisji, nominał przy wpisie do rejestru i nadwyżka przenoszona na kapitał zapasowy. Po Ma: wpłaty od akcjonariuszy, należne wpłaty i rozliczane koszty emisji. Po rozliczeniu ma saldo 0.';
export const K2 = [
  { id: 'kz', nazwa: 'Kapitał zakładowy', typ: 'P', sp: SP.kz },
  { id: 'zap', nazwa: 'Kapitał zapasowy', typ: 'P', sp: SP.zap },
  { id: 'rez', nazwa: 'Kapitał rezerwowy', typ: 'P', sp: SP.rez },
  { id: 'kzaw', nazwa: 'Kapitał z aktualizacji wyceny', typ: 'P', sp: SP.kzaw },
  { id: 'wf', nazwa: 'Wynik finansowy', typ: 'P', sp: SP.wf, rodzaj: 'tu: zysk netto zeszłego roku, przed zatwierdzeniem' },
  { id: 'rwf', nazwa: 'Rozliczenie wyniku finansowego', typ: 'P', rodzaj: 'tu: zysk z lat ubiegłych czekający na podział' },
  { id: 'st', nazwa: 'Środki trwałe', typ: 'A', sp: SP.st },
  { id: 'um', nazwa: 'Umorzenie środków trwałych', typ: 'P', sp: SP.um, rodzaj: 'konto korygujące środki trwałe' },
  { id: 'rb', nazwa: 'Rachunek bieżący', typ: 'A', sp: SP.rb },
  { id: 're', nazwa: 'Rozliczenie emisji akcji', typ: 'A', dwustronne: true, rodzaj: 'konto techniczne (zeruje się po rejestracji)', zasada: ZASADA_RE },
  { id: 'nw', nazwa: 'Należne wpłaty na kapitał podstawowy', typ: 'A', rodzaj: 'w bilansie: aktywa, pozycja C' },
  { id: 'kf', nazwa: 'Koszty finansowe', typ: 'K' },
  { id: 'dyw', nazwa: 'Rozrachunki z tytułu dywidend', typ: 'P', rodzaj: 'konto rozrachunków z akcjonariuszami' },
  { id: 'rpp', nazwa: 'Rozrachunki publicznoprawne', typ: 'P' },
  { id: 'odb', nazwa: 'Rozrachunki z odbiorcami', typ: 'A' },
  { id: 'ppo', nazwa: 'Pozostałe przychody operacyjne', typ: 'R' },
  { id: 'pko', nazwa: 'Pozostałe koszty operacyjne', typ: 'K' },
  { id: 'vat', nazwa: 'Rozrachunki z tytułu VAT', typ: 'P', rodzaj: 'konto rozrachunków (tu: VAT należny)' },
];
export const O2 = [
  { nr: '1a', kwota: E.koszty, wn: 're', ma: 'rb', opis: 'WB: koszty emisji akcji.', co: { wn: 'koszty emisji czekają na rozliczenie', ma: 'pieniądze wychodzą z rachunku' } },
  { nr: '1b', kwota: E.wplyw, wn: 'rb', ma: 're', opis: `WB: wpłaty za akcje: nadwyżka ${zl(E.agio)} + 50% wartości nominalnej ${zl(E.wplataKap)}.`, co: { wn: 'pieniądze wpływają na rachunek', ma: 'wpłaty czekają na rejestrację kapitału' } },
  { nr: '1c.1', kwota: E.nom, wn: 're', ma: 'kz', opis: 'Wpis do rejestru: podwyższenie kapitału zakładowego.', co: { wn: 'cała wartość nominalna nowych akcji', ma: 'kapitał zakładowy rośnie dopiero z dniem wpisu do rejestru' } },
  { nr: '1c.2', kwota: E.nalezne, wn: 'nw', ma: 're', opis: 'Niewpłacona część kapitału: należne wpłaty.', co: { wn: 'akcjonariusze są winni spółce resztę', ma: 'brakująca część wpłat' } },
  { nr: '1d', kwota: E.agio, wn: 're', ma: 'zap', opis: 'Rozliczenie nadwyżki ceny emisyjnej nad nominalną.', co: { wn: 'nadwyżka schodzi z rozliczenia', ma: 'nadwyżka emisyjna powiększa kapitał zapasowy' } },
  { nr: '1e.1', kwota: E.kosztyZap, wn: 'zap', ma: 're', opis: 'Koszty emisji: do wysokości nadwyżki zmniejszają kapitał zapasowy.', co: { wn: 'kapitał zapasowy maleje', ma: 'koszty emisji schodzą z rozliczenia' } },
  { nr: '1e.2', kwota: E.kosztyFin, wn: 'kf', ma: 're', opis: 'Reszta kosztów emisji: koszty finansowe.', co: { wn: 'nadwyżki zabrakło, więc reszta to koszt finansowy', ma: 'rozliczenie emisji się zeruje' } },
  { nr: 2, kwota: Z.wf, wn: 'wf', ma: 'rwf', opis: 'Zatwierdzenie sprawozdania: przeksięgowanie zysku netto.', co: { wn: 'konto wyniku na nowy rok się zeruje', ma: 'zysk czeka na podział' } },
  { nr: '3a', kwota: Z.zap, wn: 'rwf', ma: 'zap', opis: 'Uchwała: odpis na kapitał zapasowy.', co: { wn: 'część zysku rozdzielona', ma: 'kapitał zapasowy rośnie' } },
  { nr: '3b', kwota: Z.rez, wn: 'rwf', ma: 'rez', opis: 'Uchwała: odpis na kapitał rezerwowy.', co: { wn: 'część zysku rozdzielona', ma: 'kapitał rezerwowy rośnie' } },
  { nr: '3c', kwota: Z.dyw, wn: 'rwf', ma: 'dyw', opis: 'Uchwała: dywidenda dla akcjonariuszy.', co: { wn: 'część zysku rozdzielona', ma: 'spółka jest winna akcjonariuszom' } },
  { nr: 4, kwota: Z.pit, wn: 'dyw', ma: 'rpp', opis: 'Zryczałtowany podatek 19% od dywidendy.', co: { wn: 'akcjonariusze dostaną mniej o podatek', ma: 'spółka pobiera podatek i odda go urzędowi' } },
  { nr: '5a.1', kwota: S.cena, wn: 'odb', ma: 'ppo', opis: 'Faktura: sprzedaż środka trwałego, cena netto.', co: { wn: 'nabywca jest winien spółce', ma: 'sprzedaż środka trwałego to pozostały przychód operacyjny' } },
  { nr: '5a.2', kwota: S.vat, wn: 'odb', ma: 'vat', opis: 'Ta sama faktura: VAT 23%.' },
  { nr: '5b.1', kwota: S.um, wn: 'um', ma: 'st', opis: 'Wyksięgowanie umorzenia sprzedanego środka trwałego.', co: { wn: 'umorzenie znika razem ze środkiem', ma: 'środek trwały wychodzi z ksiąg' } },
  { nr: '5b.2', kwota: S.netto, wn: 'pko', ma: 'st', opis: 'Wyksięgowanie wartości netto (niezamortyzowanej).', co: { wn: 'wartość netto to pozostały koszt operacyjny', ma: 'reszta wartości środka trwałego wychodzi z ksiąg' } },
  { nr: '5c', kwota: S.kzaw, wn: 'kzaw', ma: 'zap', opis: 'Przeniesienie kapitału z aktualizacji wyceny sprzedanego środka.', co: { wn: 'przeszacowania tego środka już nie ma', ma: 'różnica przechodzi na kapitał zapasowy' } },
  { nr: '6a', kwota: Z.netto, wn: 'dyw', ma: 'rb', opis: 'WB: wypłata dywidendy (po podatku).', co: { wn: 'dług wobec akcjonariuszy spłacony', ma: 'pieniądze wychodzą z rachunku' } },
  { nr: '6b', kwota: Z.pit, wn: 'rpp', ma: 'rb', opis: 'WB: przelew podatku od dywidendy do urzędu skarbowego.', co: { wn: 'dług wobec urzędu spłacony', ma: 'pieniądze wychodzą z rachunku' } },
];
export const R2 = ksieguj(K2, O2);
export const KON = {
  kz: SP.kz + E.nom,
  zap: SP.zap + E.agio - E.kosztyZap + Z.zap + S.kzaw,
  rez: SP.rez + Z.rez,
  kzaw: SP.kzaw - S.kzaw,
  rb: SP.rb - E.koszty + E.wplyw - Z.netto - Z.pit,
};
sprawdz(R2.zam.re.saldo === 0 && R2.zam.wf.saldo === 0 && R2.zam.dyw.saldo === 0 && R2.zam.rpp.saldo === 0 && R2.zam.rwf.saldo === Z.reszta, 'przykład — konta techniczne');
for (const k of ['kz', 'zap', 'rez', 'kzaw', 'rb']) sprawdz(R2.zam[k].saldo === KON[k], `przykład — saldo ${k}`);
sprawdz(KON.zap === 125700 && KON.rb === 87000 && KON.kz === 600000 && R2.zam.nw.saldo === 50000, 'przykład — sumy');

// Kapitał własny po operacjach (bez wyniku bieżącego roku: wynik ze sprzedaży ŚT 3 500 − 3 000 i koszt finansowy emisji 1 000 trafią do wyniku na koniec roku)
export const KW_TAB = [
  ['Kapitał zakładowy', zl(SP.kz), zl(KON.kz)],
  ['Kapitał zapasowy', zl(SP.zap), zl(KON.zap)],
  ['Kapitał rezerwowy', zl(SP.rez), zl(KON.rez)],
  ['Kapitał z aktualizacji wyceny', zl(SP.kzaw), zl(KON.kzaw)],
  ['Zysk z lat ubiegłych (niepodzielony)', '0', zl(Z.reszta)],
  ['Zysk netto zeszłego roku (konto Wynik finansowy)', zl(SP.wf), '0'],
];
export const KW_SUMA = { przed: SP.kz + SP.zap + SP.rez + SP.kzaw + SP.wf, po: KON.kz + KON.zap + KON.rez + KON.kzaw + Z.reszta };
// zmiana = emisja (nominał + agio − koszty emisji w kapitale) − dywidenda; przeniesienie KzAW → zapasowy nic nie zmienia
sprawdz(KW_SUMA.po - KW_SUMA.przed === E.nom + E.agio - E.kosztyZap - Z.dyw, 'kapitał własny — zmiana');

// ——— Zaliczka na dywidendę: maksymalna kwota (art. 349 § 2 KSH) ———
export const zaliczkaMax = ({ zysk, rezerwowe = 0, straty = 0, wlasne = 0 }) => r2((zysk + rezerwowe - straty - wlasne) / 2);

// ——— Ćwiczenie: emisja w innej spółce (dane wymyślone) ———
export const KC = [
  { id: 'rb', nazwa: 'Rachunek bieżący', typ: 'A', sp: 50000 },
  { id: 're', nazwa: 'Rozliczenie emisji akcji', typ: 'A', dwustronne: true, rodzaj: 'konto techniczne', zasada: ZASADA_RE },
  { id: 'kz', nazwa: 'Kapitał zakładowy', typ: 'P', sp: 200000 },
  { id: 'zap', nazwa: 'Kapitał zapasowy', typ: 'P', sp: 30000 },
  { id: 'kf', nazwa: 'Koszty finansowe', typ: 'K' },
];
export const OC = [
  { nr: 1, kwota: 4000, wn: 're', ma: 'rb', opis: 'WB: koszty emisji (notariusz, sąd, doradca).' },
  { nr: 2, kwota: 60000, wn: 'rb', ma: 're', opis: 'WB: wpłaty za 50 000 akcji po 1,20 zł (nominał 1 zł), w całości.' },
  { nr: 3, kwota: 50000, wn: 're', ma: 'kz', opis: 'Wpis do rejestru: podwyższenie kapitału zakładowego.' },
  { nr: 4, kwota: 10000, wn: 're', ma: 'zap', opis: 'Nadwyżka ceny emisyjnej nad nominalną.' },
  { nr: 5, kwota: 4000, wn: 'zap', ma: 're', opis: 'Koszty emisji (mniejsze niż nadwyżka) zmniejszają kapitał zapasowy.' },
];
export const RC = ksieguj(KC, OC);
sprawdz(RC.zam.re.saldo === 0 && RC.zam.zap.saldo === 36000 && RC.zam.kz.saldo === 250000, 'ćwiczenie');
