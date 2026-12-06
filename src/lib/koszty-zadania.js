// Rachunkowość, moduł 11 „Koszty” — układ rodzajowy i funkcjonalny (konspekt „Układ rodzajowy i układ funkcjonalno-kalkulacyjny”).
// Przykład 1 liczony tu: każdy koszt raz w zespole 4 (rodzaj), raz w zespole 5 (miejsce) z kontem „Rozliczenie kosztów rodzajowych”.
import { ksieguj, zl } from './konta.js';

const r2 = (x) => Math.round(x * 100) / 100;

export const RODZAJE = [
  ['Amortyzacja', 'odpisy amortyzacyjne środków trwałych i wartości niematerialnych'],
  ['Zużycie materiałów i energii', 'materiały z magazynu, materiały biurowe, prąd, gaz, woda, paliwo'],
  ['Usługi obce', 'usługi innych firm: naprawy, transport, telefon, internet, czynsz, sprzątanie'],
  ['Podatki i opłaty', 'podatek od nieruchomości, opłaty skarbowe, akcyza (bez podatku dochodowego i bez VAT-u do odliczenia)'],
  ['Wynagrodzenia', 'płace brutto z list płac, umowy zlecenia'],
  ['Ubezpieczenia społeczne i inne świadczenia', 'składki pracodawcy (narzuty), szkolenia BHP, odzież robocza'],
  ['Pozostałe koszty rodzajowe', 'podróże służbowe, ubezpieczenia majątkowe, reprezentacja'],
];
export const FUNKCJE = [
  ['Koszty działalności podstawowej (produkcja podstawowa)', 'wytwarzanie wyrobów albo świadczenie usług na sprzedaż'],
  ['Koszty wydziałowe', 'koszty wydziału produkcji, których nie da się przypisać jednemu wyrobowi; na koniec miesiąca przechodzą na produkcję podstawową'],
  ['Koszty działalności pomocniczej', 'wydziały, które obsługują inne wydziały: kotłownia, transport, warsztat remontowy'],
  ['Koszty sprzedaży', 'zbyt: reklama, targi, opakowania do wysyłki, załadunek, prowizje, naprawy gwarancyjne'],
  ['Koszty zarządu', 'kierowanie i utrzymanie firmy jako całości: zarząd, księgowość, biuro, ochrona, samochody służbowe'],
];

// ——— Przykład 1 ———
export const NARZUT = 0.1861;
const WYN = { prod: 12000, posr: 4500, zarz: 3500 };
export const NARZ = Object.fromEntries(Object.entries(WYN).map(([k, v]) => [k, r2(v * NARZUT)]));
if (NARZ.prod !== 2233.2 || NARZ.posr !== 837.45 || NARZ.zarz !== 651.35 || r2(NARZ.prod + NARZ.posr + NARZ.zarz) !== 3722) throw new Error('koszty: narzuty');
export const ENERGIA = { netto: 20000, vat: 4600, prod: 16000, zarz: 4000 };
// Każdy koszt: rodzaj (zespół 4) i miejsca (zespół 5)
export const P1 = [
  { nr: 1, opis: 'Rw: materiały bezpośrednie 1 000 szt. · 10 zł', rodzaj: 'zm', kwota: 10000, ma: 'mat', miejsca: { pp: 10000 } },
  { nr: 2, opis: 'Rw: środki czystości', rodzaj: 'zm', kwota: 200, ma: 'mat', miejsca: { kz: 50, kw: 150 } },
  { nr: 3, opis: 'Fa: materiały biurowe zużyte w zarządzie', rodzaj: 'zm', kwota: 550, vat: 126.5, ma: 'dost', miejsca: { kz: 550 } },
  { nr: 4, opis: 'Fa: naprawa windy', rodzaj: 'uo', kwota: 1500, vat: 345, ma: 'dost', miejsca: { kz: 1500 } },
  { nr: 5, opis: 'Fa: usługi telekomunikacyjne', rodzaj: 'uo', kwota: 2000, vat: 460, ma: 'dost', miejsca: { kz: 2000 } },
  { nr: 6, opis: 'Fa: energia elektryczna', rodzaj: 'zm', kwota: ENERGIA.netto, vat: ENERGIA.vat, ma: 'dost', miejsca: { kw: ENERGIA.prod, kz: ENERGIA.zarz } },
  { nr: 7, opis: 'Lista płac: wynagrodzenia brutto', rodzaj: 'wyn', kwota: 20000, ma: 'rzw', miejsca: { pp: WYN.prod, kw: WYN.posr, kz: WYN.zarz } },
  { nr: 9, opis: 'Narzuty pracodawcy 18,61%', rodzaj: 'usw', kwota: 3722, ma: 'rpp', miejsca: { pp: NARZ.prod, kw: NARZ.posr, kz: NARZ.zarz } },
  { nr: 10, opis: 'Pk: amortyzacja za grudzień', rodzaj: 'am', kwota: 1500, ma: 'um', miejsca: { kw: 1000, kz: 500 } },
];
for (const k of P1) {
  const s = r2(Object.values(k.miejsca).reduce((a, b) => a + b, 0));
  if (s !== k.kwota) throw new Error(`koszty: operacja ${k.nr} — miejsca ${s} ≠ ${k.kwota}`);
  if (k.vat && Math.round(k.kwota * 23) / 100 !== k.vat) throw new Error(`koszty: VAT ${k.nr}`);
}
export const POTRACENIA = { zaliczka: 2600, skladki: 4962 };

const NAZWY = {
  mat: 'Materiały', dost: 'Rozrachunki z dostawcami', vat: 'Rozrachunki z tytułu VAT', rzw: 'Rozrachunki z tytułu wynagrodzeń', rpp: 'Rozrachunki publicznoprawne', um: 'Umorzenie środków trwałych',
  am: 'Amortyzacja', zm: 'Zużycie materiałów i energii', uo: 'Usługi obce', wyn: 'Wynagrodzenia', usw: 'Ubezpieczenia społeczne i inne świadczenia',
  pp: 'Produkcja podstawowa', kw: 'Koszty wydziałowe', kz: 'Koszty zarządu',
};
export const NAZWA = NAZWY;
export const KOD_MIEJSCA = { pp: 'Produkcja podstawowa', kw: 'Koszty wydziałowe', kz: 'Koszty zarządu' };

// Układ rodzajowy (zespół 4) + konta bilansowe
export const K1A = [
  { id: 'mat', nazwa: NAZWY.mat, typ: 'A', sp: 90000 },
  { id: 'dost', nazwa: NAZWY.dost, typ: 'P' },
  { id: 'vat', nazwa: NAZWY.vat, typ: 'A', rodzaj: 'tu: VAT naliczony do odliczenia' },
  { id: 'rzw', nazwa: NAZWY.rzw, typ: 'P' },
  { id: 'rpp', nazwa: NAZWY.rpp, typ: 'P' },
  { id: 'um', nazwa: NAZWY.um, typ: 'P', sp: 76000, rodzaj: 'konto korygujące środki trwałe (saldo Ma)' },
  ...['zm', 'uo', 'wyn', 'usw', 'am'].map((id) => ({ id, nazwa: NAZWY[id], typ: 'K', rodzaj: 'konto kosztów rodzajowych (zespół 4)' })),
];
const CO_RODZAJ = { zm: 'zużyty materiał albo energia to koszt', uo: 'usługa innej firmy to koszt', wyn: 'płaca brutto to koszt', usw: 'składki pracodawcy to jego koszt', am: 'zużycie środków trwałych to koszt' };
export const O1A = [];
for (const k of P1) {
  O1A.push({ nr: k.vat ? `${k.nr}.1` : k.nr, kwota: k.kwota, wn: k.rodzaj, ma: k.ma, opis: `${k.opis}.`, co: { wn: CO_RODZAJ[k.rodzaj] } });
  if (k.vat) O1A.push({ nr: `${k.nr}.2`, kwota: k.vat, wn: 'vat', ma: 'dost', opis: 'Ta sama faktura: VAT.' });
  if (k.nr === 7) {
    O1A.push({ nr: '8.1', kwota: POTRACENIA.zaliczka, wn: 'rzw', ma: 'rpp', opis: 'Potrącenie z listy płac: zaliczka na podatek dochodowy.' });
    O1A.push({ nr: '8.2', kwota: POTRACENIA.skladki, wn: 'rzw', ma: 'rpp', opis: 'Potrącenie z listy płac: składki pracownika na ubezpieczenia społeczne i zdrowotne.' });
  }
}
export const R1A = ksieguj(K1A, O1A);
export const SUMA_RODZ = r2(['zm', 'uo', 'wyn', 'usw', 'am'].reduce((a, id) => a + R1A.zam[id].saldo, 0));

// Układ funkcjonalny (zespół 5) + Rozliczenie kosztów rodzajowych
export const ZASADA_RKR = 'To konto techniczne. Po Ma zbiera każdy koszt rodzajowy w chwili, gdy ten sam koszt trafia na konto zespołu 5. Dzięki temu suma po Ma równa się sumie kosztów rodzajowych.';
export const K1B = [
  { id: 'rkr', nazwa: 'Rozliczenie kosztów rodzajowych', typ: 'P', dwustronne: true, rodzaj: 'konto techniczne (saldo Ma = koszty rodzajowe)', zasada: ZASADA_RKR, stan: (z) => `Saldo Ma ${zl(z.saldo)} zł to suma kosztów rodzajowych z zespołu 4. Tyle samo rozeszło się na konta zespołu 5.` },
  { id: 'pp', nazwa: NAZWY.pp, typ: 'K', rodzaj: 'koszty działalności podstawowej (zespół 5)' },
  { id: 'kw', nazwa: NAZWY.kw, typ: 'K', rodzaj: 'koszty pośrednie produkcji (zespół 5)' },
  { id: 'kz', nazwa: NAZWY.kz, typ: 'K', rodzaj: 'koszty zarządu (zespół 5)' },
];
const CO_MIEJSCE = { pp: 'koszt bezpośredni produkcji', kw: 'koszt wydziału produkcji, którego nie da się przypisać jednemu wyrobowi', kz: 'koszt kierowania firmą jako całością' };
export const O1B = [];
for (const k of P1) {
  const m = Object.entries(k.miejsca);
  m.forEach(([gdzie, kw], i) => O1B.push({ nr: m.length > 1 ? `${k.nr}${'abc'[i]}` : k.nr, kwota: kw, wn: gdzie, ma: 'rkr', opis: `${k.opis}: część „${KOD_MIEJSCA[gdzie]}”.`, co: { wn: CO_MIEJSCE[gdzie], ma: 'ten sam koszt jest już w zespole 4' } }));
}
const R1B0 = ksieguj(K1B, O1B);
export const KW_SUMA = r2(R1B0.zam.kw.saldo);
O1B.push({ nr: 11, kwota: KW_SUMA, wn: 'pp', ma: 'kw', opis: 'Pk: przeksięgowanie kosztów wydziałowych na produkcję podstawową.', co: { wn: 'koszty pośrednie wydziału stają się częścią kosztu wytworzenia produktów', ma: 'konto kosztów wydziałowych się zeruje' } });
export const R1B = ksieguj(K1B, O1B);
export const PP_SUMA = r2(R1B.zam.pp.saldo);
export const KZ_SUMA = r2(R1B.zam.kz.saldo);
export const PP_BEZP = r2(10000 + WYN.prod + NARZ.prod);
if (r2(R1B.zam.rkr.saldo) !== SUMA_RODZ || r2(PP_SUMA + KZ_SUMA) !== SUMA_RODZ || r2(PP_BEZP + KW_SUMA) !== PP_SUMA) throw new Error('koszty: układy się nie zgadzają');
if (SUMA_RODZ !== 59472 || KW_SUMA !== 22487.45 || KZ_SUMA !== 12751.35) throw new Error('koszty: inne sumy niż oczekiwane');

// Tabela „jeden koszt, dwa układy”
export const TAB_P1 = P1.map((k) => [String(k.nr), k.opis, NAZWY[k.rodzaj], zl(k.kwota), Object.entries(k.miejsca).map(([g, v]) => `${KOD_MIEJSCA[g]} ${zl(v)}`).join('; ')]);
export const TAB_KW = P1.filter((k) => k.miejsca.kw).map((k) => [String(k.nr), k.opis, zl(k.miejsca.kw)]);

// Rachunek kosztów pełnych ze slajdu: bezpośrednie 3 000, pośrednie 5 000
export const SLAJD = { bezp: 3000, posr: 5000 };

// ——— Ćwiczenie (dane wymyślone) ———
export const KC = [
  { id: 'rkr', nazwa: 'Rozliczenie kosztów rodzajowych', typ: 'P', dwustronne: true, rodzaj: 'konto techniczne', zasada: ZASADA_RKR },
  { id: 'pp', nazwa: NAZWY.pp, typ: 'K' },
  { id: 'kw', nazwa: NAZWY.kw, typ: 'K' },
  { id: 'ks', nazwa: 'Koszty sprzedaży', typ: 'K' },
  { id: 'kz', nazwa: NAZWY.kz, typ: 'K' },
];
export const OC = [
  { nr: 1, kwota: 6000, wn: 'pp', ma: 'rkr', opis: 'Zużycie mąki do wypieku chleba (materiał bezpośredni).' },
  { nr: 2, kwota: 900, wn: 'kw', ma: 'rkr', opis: 'Prąd zużyty w hali piekarni.' },
  { nr: 3, kwota: 1200, wn: 'ks', ma: 'rkr', opis: 'Reklama piekarni w lokalnym radiu.' },
  { nr: 4, kwota: 2500, wn: 'kz', ma: 'rkr', opis: 'Wynagrodzenie księgowej.' },
  { nr: 5, kwota: 4000, wn: 'pp', ma: 'rkr', opis: 'Wynagrodzenia piekarzy (płaca bezpośrednia).' },
  { nr: 6, kwota: 900, wn: 'pp', ma: 'kw', opis: 'Przeksięgowanie kosztów wydziałowych na produkcję podstawową.' },
];
export const RC = ksieguj(KC, OC);
