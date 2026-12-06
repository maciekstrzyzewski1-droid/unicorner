// Rachunkowość, moduł 10 „Materiały” — dane przykładów z konspektu „Materiały” i ćwiczeń.
// Wszystkie kwoty liczone tu (wycena rozchodu, odchylenia, WNO, salda); MDX tylko je pokazuje.
import { ksieguj, zl } from './konta.js';

const r2 = (x) => Math.round(x * 100) / 100;

// ——— Konta wspólne ———
const ZASADA_RZM = 'To konto rozliczeniowe. Po Wn zbiera faktury od dostawców (ile kosztują materiały), po Ma przyjęcia do magazynu (Pz). Gdy dotrą i faktura, i materiał, obie kwoty się znoszą.';
const ZASADA_ODCH = 'To konto korygujące materiały. Po Wn: odchylenia debetowe (materiał kosztował więcej, niż wynosi cena ewidencyjna). Po Ma: odchylenia kredytowe (kosztował mniej).';
export const rzm = (extra = {}) => ({ id: 'rzm', nazwa: 'Rozliczenie zakupu materiałów', typ: 'A', dwustronne: true, rodzaj: 'konto rozliczeniowe (saldo Wn albo Ma)', zasada: ZASADA_RZM, ...extra });
export const odch = (extra = {}) => ({ id: 'odch', nazwa: 'Odchylenia od cen ewidencyjnych materiałów', typ: 'A', dwustronne: true, rodzaj: 'konto korygujące materiały (saldo Wn albo Ma)', zasada: ZASADA_ODCH, ...extra });
const mat = (sp) => ({ id: 'mat', nazwa: 'Materiały', typ: 'A', ...(sp ? { sp } : {}) });
const dost = (sp) => ({ id: 'dost', nazwa: 'Rozrachunki z dostawcami', typ: 'P', ...(sp ? { sp } : {}) });
const VAT = { id: 'vat', nazwa: 'Rozrachunki z tytułu VAT', typ: 'A', rodzaj: 'tu: VAT naliczony do odliczenia' };
const ZM = { id: 'zm', nazwa: 'Zużycie materiałów i energii', typ: 'K' };

// Faktura od dostawcy: dwa zapisy (wartość materiałów i VAT), oba Ma Rozrachunki z dostawcami
const fa = (nr, netto, vat, kto, co) => [
  { nr: `${nr}.1`, kwota: netto, wn: 'rzm', ma: 'dost', opis: `Faktura od dostawcy „${kto}”: wartość materiałów.`, co: { wn: co ?? 'faktura przyszła, firma jest winna dostawcy' } },
  { nr: `${nr}.2`, kwota: vat, wn: 'vat', ma: 'dost', opis: `Ta sama faktura: VAT.` },
];

// Rozwinięte saldo konta „Rozliczenie zakupu materiałów”: materiały w drodze (Wn) i dostawy niefakturowane (Ma)
export const rozwiniete = (wDrodze, niefakt) => () => {
  const r = [];
  if (wDrodze) r.push(`materiały w drodze ${zl(wDrodze)} zł (faktura jest, materiału jeszcze nie ma) — część po Wn`);
  if (niefakt) r.push(`dostawy niefakturowane ${zl(niefakt)} zł (materiał jest, faktury jeszcze nie ma) — część po Ma`);
  if (!r.length) return 'Wszystkie faktury i dostawy się spotkały.';
  return `To konto czyta się według dostaw, a nie jednym saldem: ${r.join('; ')}.`;
};

// ——— Schemat z wykładu: ceny rzeczywiste ———
export const SCHEMAT_RZECZ = [
  ['1', 'Faktura od dostawcy (Fa): wartość materiałów', 'Rozliczenie zakupu materiałów', 'Rozrachunki z dostawcami'],
  ['1', 'Ta sama faktura: VAT', 'Rozrachunki z tytułu VAT', 'Rozrachunki z dostawcami'],
  ['2', 'Przyjęcie materiałów do magazynu (Pz)', 'Materiały', 'Rozliczenie zakupu materiałów'],
  ['3', 'Wydanie do zużycia (Rw)', 'Zużycie materiałów i energii', 'Materiały'],
];
export const SCHEMAT_EWID = [
  ['1', 'Faktura (Fa): wartość materiałów w cenie nabycia', 'Rozliczenie zakupu materiałów', 'Rozrachunki z dostawcami'],
  ['1', 'Ta sama faktura: VAT', 'Rozrachunki z tytułu VAT', 'Rozrachunki z dostawcami'],
  ['2', 'Przyjęcie do magazynu (Pz) w cenie ewidencyjnej', 'Materiały', 'Rozliczenie zakupu materiałów'],
  ['3 Dt', 'Odchylenie debetowe (nabycie > ewidencyjna)', 'Odchylenia od cen ewidencyjnych', 'Rozliczenie zakupu materiałów'],
  ['3 Ct', 'Odchylenie kredytowe (nabycie < ewidencyjna)', 'Rozliczenie zakupu materiałów', 'Odchylenia od cen ewidencyjnych'],
  ['4', 'Wydanie do zużycia (Rw) w cenie ewidencyjnej', 'Zużycie materiałów i energii', 'Materiały'],
  ['5 Dt', 'Odchylenia Dt przypadające na zużycie', 'Zużycie materiałów i energii', 'Odchylenia od cen ewidencyjnych'],
  ['5 Ct', 'Odchylenia Ct przypadające na zużycie', 'Odchylenia od cen ewidencyjnych', 'Zużycie materiałów i energii'],
];

// ——— Przykład 1: ceny rzeczywiste (cena zakupu), Sp materiałów 40 000 ———
export const K1 = [mat(40000), rzm({ stan: rozwiniete(3500, 1000) }), dost(), VAT, ZM];
export const O1 = [
  ...fa(1, 2000, 460, 'A'),
  { nr: 2, kwota: 2000, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów od „A”.', co: { wn: 'materiał leży w magazynie', ma: 'dostawa „A” dotarła, więc znosi się z jej fakturą' } },
  ...fa(3, 3500, 805, 'B', 'faktura jest, ale materiału jeszcze nie ma'),
  { nr: 4, kwota: 1000, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów od „C” (bez faktury).', co: { wn: 'materiał leży w magazynie', ma: 'materiał jest, ale faktury „C” jeszcze nie ma' } },
  { nr: 5, kwota: 1500, wn: 'zm', ma: 'mat', opis: 'Rw: pobranie materiałów do zużycia.', co: { wn: 'materiał zużyty w firmie staje się kosztem', ma: 'materiał wychodzi z magazynu' } },
];
export const R1 = ksieguj(K1, O1);

// ——— Przykład 2: ceny nabycia, FIFO; dostawca A 1 000, rachunek 30 000; reklamacja połowy dostawy „D” ———
export const P2_ANAL = { A: 1000, B: 0, C: 0, D: 0 }; // salda analityk dostawców (Ma)
export const K2 = [mat(), rzm({ stan: rozwiniete(1000, 0) }), dost(1000), VAT, { id: 'rb', nazwa: 'Rachunek bieżący', typ: 'A', sp: 30000 }];
export const P2_REKL = { netto: 250, vat: 57.5 };
export const O2 = [
  ...fa(1, 2000, 460, 'B'),
  ...fa(2, 1000, 230, 'C', 'faktura jest, ale materiału jeszcze nie ma'),
  { nr: 3, kwota: 2000, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów od „B”.', co: { wn: 'materiał leży w magazynie', ma: 'dostawa „B” spotyka się z fakturą' } },
  { nr: 4, kwota: 1000, wn: 'dost', ma: 'rb', opis: 'WB: przelew dla dostawcy „A”.', co: { wn: 'dług wobec „A” spłacony', ma: 'pieniądze wychodzą z rachunku' } },
  ...fa(5, 500, 115, 'D'),
  { nr: 6, kwota: 500, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów od „D”.', co: { wn: 'materiał leży w magazynie', ma: 'dostawa „D” spotyka się z fakturą' } },
  { nr: '7.1', kwota: P2_REKL.netto, wn: 'rzm', ma: 'mat', opis: 'Protokół reklamacyjny: połowa dostawy „D” wraca do dostawcy.', co: { wn: 'materiał wraca do dostawcy, więc jego przyjęcie trzeba cofnąć', ma: 'materiał wychodzi z magazynu' } },
  { nr: '7.2', kwota: P2_REKL.netto, wn: 'dost', ma: 'rzm', opis: 'Faktura korygująca od „D”: wartość zwróconych materiałów.', co: { wn: 'dług wobec „D” maleje', ma: 'korekta zdejmuje część faktury „D”' } },
  { nr: '7.3', kwota: P2_REKL.vat, wn: 'dost', ma: 'vat', opis: 'Faktura korygująca: VAT od zwróconych materiałów.', co: { wn: 'dług wobec „D” maleje o VAT', ma: 'VAT do odliczenia maleje' } },
];
export const R2 = ksieguj(K2, O2);
// analityka dostawców po operacjach (Ma = firma winna)
export const P2_DOST = [
  ['A', zl(1000), zl(1000), '0'],
  ['B', '0', zl(2460), zl(2460)],
  ['C', '0', zl(1230), zl(1230)],
  ['D', zl(P2_REKL.netto + P2_REKL.vat), zl(615), zl(r2(615 - P2_REKL.netto - P2_REKL.vat))],
];

// ——— Przykład 3: Sp rozliczenia zakupu w obie strony (w drodze 500, niefakturowane 800), dostawcy 610 ———
export const K3 = [mat(), rzm({ sp: 500, sp2: 800, stan: rozwiniete(900, 300) }), dost(610), VAT];
export const O3 = [
  { nr: 1, kwota: 500, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów zafakturowanych w poprzednim okresie.', co: { wn: 'materiał leży w magazynie', ma: 'materiał w drodze dotarł' } },
  ...fa(2, 1400, 322, 'B'),
  { nr: 3, kwota: 1400, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów od „B”.', co: { wn: 'materiał leży w magazynie', ma: 'dostawa „B” spotyka się z fakturą' } },
  ...fa(4, 800, 184, 'A', 'przyszła faktura za materiał przyjęty w poprzednim okresie'),
  { nr: 5, kwota: 300, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów od „C” (bez faktury).', co: { wn: 'materiał leży w magazynie', ma: 'materiał jest, faktury jeszcze nie ma' } },
  ...fa(6, 900, 207, 'D', 'faktura jest, materiału jeszcze nie ma'),
];
export const R3 = ksieguj(K3, O3);

// ——— Wycena rozchodu: FIFO, LIFO, cena przeciętna ———
// ops: [{ t: 'sp'|'pz'|'rw', nazwa, ilosc, cena? }] → kroki z partiami w magazynie
export function wycena(ops, metoda) {
  let partie = [];
  const kroki = [];
  let suma = 0;
  for (const o of ops) {
    const przed = partie.map((p) => ({ ...p }));
    if (o.t !== 'rw') {
      partie.push({ ilosc: o.ilosc, cena: o.cena });
      if (metoda === 'srednia') {
        const il = partie.reduce((a, p) => a + p.ilosc, 0);
        const wart = r2(partie.reduce((a, p) => a + p.ilosc * p.cena, 0));
        const cena = r2(wart / il);
        if (Math.abs(cena * il - wart) > 0.001) throw new Error(`materialy: cena przeciętna ${wart}/${il} nie jest okrągła`);
        partie = [{ ilosc: il, cena }];
        kroki.push({ o, przed, po: partie.map((p) => ({ ...p })), pobrane: [], wart: o.ilosc * o.cena, srednia: { il, wart, cena } });
      } else kroki.push({ o, przed, po: partie.map((p) => ({ ...p })), pobrane: [], wart: o.ilosc * o.cena });
      continue;
    }
    let reszta = o.ilosc;
    const pobrane = [];
    while (reszta > 0) {
      if (!partie.length) throw new Error('materialy: rozchód większy niż zapas');
      const i = metoda === 'lifo' ? partie.length - 1 : 0;
      const p = partie[i];
      const ile = Math.min(p.ilosc, reszta);
      pobrane.push({ ilosc: ile, cena: p.cena });
      p.ilosc -= ile; reszta -= ile;
      if (!p.ilosc) partie.splice(i, 1);
    }
    const wart = r2(pobrane.reduce((a, p) => a + p.ilosc * p.cena, 0));
    suma = r2(suma + wart);
    kroki.push({ o, przed, po: partie.map((p) => ({ ...p })), pobrane, wart });
  }
  const zapas = r2(partie.reduce((a, p) => a + p.ilosc * p.cena, 0));
  return { kroki, rozchod: suma, zapas, partie };
}
export const METODY = { fifo: 'FIFO', lifo: 'LIFO', srednia: 'cena przeciętna' };

// Przykład 4: Sp 100 × 20, przychód 150 × 22, rozchód 110 (bez dat — przeciętna liczona raz na cały okres)
export const P4_OPS = [
  { t: 'sp', nazwa: 'Sp.', ilosc: 100, cena: 20 },
  { t: 'pz', nazwa: 'Przychód', ilosc: 150, cena: 22 },
  { t: 'rw', nazwa: 'Rozchód', ilosc: 110 },
];
export const P4 = Object.fromEntries(Object.keys(METODY).map((m) => [m, wycena(P4_OPS, m)]));
// Przykład 4.5: z datami
export const P45_OPS = [
  { t: 'pz', nazwa: '1.12 Pz 1', ilosc: 10, cena: 10 },
  { t: 'pz', nazwa: '2.12 Pz 2', ilosc: 10, cena: 12 },
  { t: 'rw', nazwa: '3.12 Rw 1', ilosc: 15 },
  { t: 'pz', nazwa: '4.12 Pz 3', ilosc: 10, cena: 14 },
  { t: 'rw', nazwa: '5.12 Rw 2', ilosc: 5 },
];
export const P45 = Object.fromEntries(Object.keys(METODY).map((m) => [m, wycena(P45_OPS, m)]));
// ćwiczenia: Sp 60 × 10, Pz 40 × 15, Rw 70
export const CW_OPS = [
  { t: 'sp', nazwa: 'Sp.', ilosc: 60, cena: 10 },
  { t: 'pz', nazwa: 'Pz', ilosc: 40, cena: 15 },
  { t: 'rw', nazwa: 'Rw', ilosc: 70 },
];
export const CWW = Object.fromEntries(Object.keys(METODY).map((m) => [m, wycena(CW_OPS, m)]));

// ——— Przykład 5: stałe ceny ewidencyjne (planowane ceny nabycia) ———
// dostawy: cena nabycia z faktury vs cena ewidencyjna z Pz
export const P5_DOST = [
  { kto: 'A', zakup: 80000, transport: 6000, vat: 19780, ewid: 84000 },
  { kto: 'B', zakup: 15000, transport: 5000, vat: 4600, ewid: 17500 },
  { kto: 'G', zakup: 25000, transport: 0, vat: 5750, ewid: null },
  { kto: 'F', zakup: 30000, transport: 0, vat: 6900, ewid: 32000 },
].map((d) => ({ ...d, nabycie: d.zakup + d.transport, odch: d.ewid === null ? null : d.zakup + d.transport - d.ewid }));
for (const d of P5_DOST) if (Math.round(d.nabycie * 0.23) !== d.vat) throw new Error(`materialy: VAT ${d.kto}`);
const D5 = Object.fromEntries(P5_DOST.map((d) => [d.kto, d]));
const opOdch = (nr, d) => (d.odch > 0
  ? { nr, kwota: d.odch, wn: 'odch', ma: 'rzm', opis: `Pk: odchylenie od dostawy „${d.kto}”.`, co: { wn: 'materiał kosztował więcej, niż wynosi cena ewidencyjna: odchylenie debetowe', ma: `zamyka rozliczenie dostawy „${d.kto}”` } }
  : { nr, kwota: -d.odch, wn: 'rzm', ma: 'odch', opis: `Pk: odchylenie od dostawy „${d.kto}”.`, co: { wn: `zamyka rozliczenie dostawy „${d.kto}”`, ma: 'materiał kosztował mniej, niż wynosi cena ewidencyjna: odchylenie kredytowe' } });
export const K5 = [rzm({ stan: rozwiniete(D5.G.nabycie, 0) }), dost(), VAT, mat(), odch()];
export const O5 = [
  ...fa(1, D5.A.nabycie, D5.A.vat, 'A'),
  ...fa(2, D5.B.nabycie, D5.B.vat, 'B'),
  { nr: 3, kwota: D5.A.ewid, wn: 'mat', ma: 'rzm', opis: 'Pz: materiały od „A” w cenie ewidencyjnej.', co: { wn: 'materiał leży w magazynie w cenie ewidencyjnej', ma: 'dostawa „A” dotarła' } },
  opOdch(4, D5.A),
  ...fa(5, D5.G.nabycie, D5.G.vat, 'G', 'faktura jest, materiału jeszcze nie ma'),
  { nr: 6, kwota: D5.B.ewid, wn: 'mat', ma: 'rzm', opis: 'Pz: materiały od „B” w cenie ewidencyjnej.', co: { wn: 'materiał leży w magazynie w cenie ewidencyjnej', ma: 'dostawa „B” dotarła' } },
  opOdch(7, D5.B),
  { nr: 8, kwota: D5.F.ewid, wn: 'mat', ma: 'rzm', opis: 'Pz: materiały od „F” w cenie ewidencyjnej (faktury jeszcze nie ma).', co: { wn: 'materiał leży w magazynie w cenie ewidencyjnej', ma: 'materiał jest, faktury jeszcze nie ma' } },
  ...fa(9, D5.F.nabycie, D5.F.vat, 'F', 'faktura za materiał, który już leży w magazynie'),
  opOdch(10, D5.F),
];
export const R5 = ksieguj(K5, O5);

// ——— WNO: wskaźnik narzutu odchyleń ———
// odchylenia: Dt dodatnie, Ct ujemne
export function wno({ spMat, przychod, spOdch, odchBiez, zuzycie }) {
  const licznik = spOdch + odchBiez;
  const mianownik = spMat + przychod;
  const w = r2((licznik / mianownik) * 100);
  const naZuz = r2((Math.abs(w) / 100) * zuzycie);
  if (Math.abs(r2((licznik / mianownik) * zuzycie)) !== naZuz) throw new Error('materialy: WNO nieokrągłe');
  return { licznik, mianownik, w, naZuz, strona: licznik >= 0 ? 'Dt' : 'Ct', rzecz: licznik >= 0 ? zuzycie + naZuz : zuzycie - naZuz };
}

// ——— Przykład 6: Dt i Ct odchylenia ———
export const P6D = { spMat: 7800, spOdch: 1200, pz: 2200, fa: 2000, vat: 460, rw: 6000 };
export const P6C = { spMat: 7800, spOdch: -1200, pz: 2200, fa: 2400, vat: 552, rw: 6000 };
function przyklad6(d, wariant) {
  const o = d.fa - d.pz;
  const W = wno({ spMat: d.spMat, przychod: d.pz, spOdch: d.spOdch, odchBiez: o, zuzycie: d.rw });
  const K = [mat(d.spMat), odch(d.spOdch > 0 ? { sp: d.spOdch } : { sp: -d.spOdch, spMa: true }), rzm(), dost(), VAT, ZM];
  const O = [
    { nr: 1, kwota: d.pz, wn: 'mat', ma: 'rzm', opis: 'Pz: materiały od „A” w cenie ewidencyjnej.', co: { wn: 'materiał leży w magazynie w cenie ewidencyjnej', ma: 'materiał dotarł przed fakturą' } },
    ...fa(2, d.fa, d.vat, 'A', 'przyszła faktura za materiał z magazynu'),
    opOdch(3, { kto: 'A', odch: o }),
    { nr: 4, kwota: d.rw, wn: 'zm', ma: 'mat', opis: 'Rw: wydanie materiałów do zużycia (w cenie ewidencyjnej).', co: { wn: 'zużyty materiał to koszt', ma: 'materiał wychodzi z magazynu' } },
    W.strona === 'Dt'
      ? { nr: 5, kwota: W.naZuz, wn: 'zm', ma: 'odch', opis: `Odchylenia przypadające na zużycie: ${String(W.w).replace('.', ',')}% · ${zl(d.rw)}.`, co: { wn: 'zużycie w cenie ewidencyjnej było za niskie, więc koszt rośnie', ma: 'ta część odchyleń „wyszła” razem z materiałem' } }
      : { nr: 5, kwota: W.naZuz, wn: 'odch', ma: 'zm', opis: `Odchylenia przypadające na zużycie: ${String(Math.abs(W.w)).replace('.', ',')}% · ${zl(d.rw)}.`, co: { wn: 'ta część odchyleń „wyszła” razem z materiałem', ma: 'zużycie w cenie ewidencyjnej było za wysokie, więc koszt maleje' } },
  ];
  const R = ksieguj(K, O);
  const matSk = R.zam.mat.saldo;
  const odSk = (R.zam.odch.saldoStrona === 'ma' ? -1 : 1) * R.zam.odch.saldo;
  if (Math.abs(odSk) !== r2(Math.abs(W.w) / 100 * matSk)) throw new Error(`materialy: przykład 6 ${wariant} — odchylenia na zapasie`);
  return { d, o, W, K, O, R, matSk, odSk, zapasRzecz: matSk + odSk };
}
export const X6D = przyklad6(P6D, 'Dt');
export const X6C = przyklad6(P6C, 'Ct');

// ——— Zadanie 4.11 ———
export const Z411 = (() => {
  const d = { spMat: 5000, zakupy: 10000, zuz: 4000, sprz: 2000, spOdch: 800, odchZak: -500, wDrodze: 1000, niefakt: 3000 };
  const W = wno({ spMat: d.spMat, przychod: d.zakupy, spOdch: d.spOdch, odchBiez: d.odchZak, zuzycie: d.zuz });
  const naSprz = r2(W.w / 100 * d.sprz);
  const zapasEw = d.spMat + d.zakupy - d.zuz - d.sprz;
  const naZapas = r2(W.w / 100 * zapasEw);
  const A = d.zuz + r2(W.w / 100 * d.zuz), B = d.sprz + naSprz, C = zapasEw + naZapas, D = C + d.wDrodze;
  if (r2(W.licznik - r2(W.w / 100 * d.zuz) - naSprz) !== naZapas) throw new Error('materialy: 4.11 odchylenia się nie sumują');
  return { d, W, naSprz, zapasEw, naZapas, A, B, C, D };
})();

// ——— Przykład 4.8: rodzajowy; Sp rozliczenia zakupu Ct 51 000 = dostawa „A” przyjęta w poprzednim okresie ———
export const P48 = { spMat: 201000, spOdch: -26000, spDost: 135000, spRzm: 51000, A: { zakup: 40000, transport: 9500, vat: 11385 }, pzB: 39000, C: { zakup: 25000, vat: 5750 }, pzD: 10000, rwProd: 58000, rwZarz: 2000 };
export const X48 = (() => {
  const d = P48;
  const nabA = d.A.zakup + d.A.transport;
  if (Math.round(nabA * 0.23) !== d.A.vat || Math.round(d.C.zakup * 0.23) !== d.C.vat) throw new Error('materialy: 4.8 VAT');
  const oA = nabA - d.spRzm; // −1 500 → Ct
  const rw = d.rwProd + d.rwZarz;
  const przychod = d.pzB + d.pzD;
  const W = wno({ spMat: d.spMat, przychod, spOdch: d.spOdch, odchBiez: oA, zuzycie: rw });
  const K = [mat(d.spMat), odch({ sp: -d.spOdch, spMa: true }), dost(d.spDost), rzm({ sp: d.spRzm, spMa: true, stan: rozwiniete(d.C.zakup, d.pzB + d.pzD) }), VAT, ZM];
  const O = [
    ...fa(1, nabA, d.A.vat, 'A', 'przyszła faktura za materiał przyjęty w poprzednim okresie'),
    opOdch(2, { kto: 'A', odch: oA }),
    { nr: 3, kwota: d.pzB, wn: 'mat', ma: 'rzm', opis: 'Pz: materiały od „B” w cenie ewidencyjnej.', co: { wn: 'materiał leży w magazynie', ma: 'materiał jest, faktury jeszcze nie ma' } },
    ...fa(4, d.C.zakup, d.C.vat, 'C', 'faktura jest, materiału jeszcze nie ma'),
    { nr: 5, kwota: d.pzD, wn: 'mat', ma: 'rzm', opis: 'Pz: materiały od „D” w cenie ewidencyjnej.', co: { wn: 'materiał leży w magazynie', ma: 'materiał jest, faktury jeszcze nie ma' } },
    { nr: 6, kwota: rw, wn: 'zm', ma: 'mat', opis: `Rw: wydanie do zużycia (produkcja ${zl(d.rwProd)}, administracja ${zl(d.rwZarz)}).`, co: { wn: 'zużyty materiał to koszt', ma: 'materiał wychodzi z magazynu' } },
    { nr: 7, kwota: W.naZuz, wn: 'odch', ma: 'zm', opis: `Odchylenia Ct przypadające na zużycie: ${Math.abs(W.w)}% · ${zl(rw)}.`, co: { wn: 'ta część odchyleń „wyszła” razem z materiałem', ma: 'zużycie w cenie ewidencyjnej było za wysokie, więc koszt maleje' } },
  ];
  const R = ksieguj(K, O);
  const matSk = R.zam.mat.saldo;
  const odSk = (R.zam.odch.saldoStrona === 'ma' ? -1 : 1) * R.zam.odch.saldo;
  const matRzecz = matSk + odSk;
  const bilans = matRzecz + d.C.zakup;
  const prod = r2(Math.abs(W.w) / 100 * d.rwProd), zarz = r2(Math.abs(W.w) / 100 * d.rwZarz);
  if (prod + zarz !== W.naZuz) throw new Error('materialy: 4.8 podział odchyleń');
  if (matSk !== 190000 || odSk !== -20900 || matRzecz !== 169100 || bilans !== 194100 || W.naZuz !== 6600) throw new Error('materialy: 4.8 inne wyniki niż na slajdzie');
  return { nabA, oA, rw, przychod, W, K, O, R, matSk, odSk, matRzecz, bilans, prod, zarz };
})();

// ——— Ćwiczenia: ceny rzeczywiste i ceny ewidencyjne (dane wymyślone) ———
export const KC1 = [mat(8000), rzm(), dost(), VAT, ZM];
export const OC1 = [
  ...fa(1, 3000, 690, 'X'),
  { nr: 2, kwota: 3000, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów od „X”.' },
  { nr: 3, kwota: 1200, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów od „Y” (faktury jeszcze nie ma).' },
  { nr: 4, kwota: 5000, wn: 'zm', ma: 'mat', opis: 'Rw: wydanie materiałów do produkcji.' },
];
export const RC1 = ksieguj(KC1, OC1);
export const KC2 = [mat(), odch(), rzm(), dost(), VAT];
export const OC2 = [
  ...fa(1, 4600, 1058, 'Z'),
  { nr: 2, kwota: 5000, wn: 'mat', ma: 'rzm', opis: 'Pz: przyjęcie materiałów od „Z” w cenie ewidencyjnej.' },
  { nr: 3, kwota: 400, wn: 'rzm', ma: 'odch', opis: 'Pk: odchylenie od dostawy „Z”.' },
];
export const RC2 = ksieguj(KC2, OC2);
if (R1.zam.mat.saldo !== 41500 || R3.zam.rzm.saldo !== 600 || R5.zam.rzm.saldo !== 25000 || R5.zam.odch.saldo !== 2500) throw new Error('materialy: salda przykładów');
if (P4.fifo.rozchod !== 2220 || P4.lifo.rozchod !== 2420 || P4.srednia.rozchod !== 2332 || P4.srednia.zapas !== 2968) throw new Error('materialy: przykład 4');
if (P45.fifo.rozchod !== 220 || P45.lifo.rozchod !== 240 || P45.srednia.rozchod !== 230) throw new Error('materialy: przykład 4.5');
