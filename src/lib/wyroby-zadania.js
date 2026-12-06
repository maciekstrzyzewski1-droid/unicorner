// Rachunkowość, moduł 12 „Wyroby gotowe i wynik” — dane z konspektów „Wyroby gotowe i WF”,
// „Wyroby gotowe po rzeczywistym koszcie wytworzenia” (prezentacja) i „Wyroby gotowe w stałym koszcie wytworzenia”.
// Wszystkie kwoty liczone tu; MDX tylko je pokazuje. Obroty sprzed zadania: pole ob konta (wpis „Ob.”).
import { ksieguj, zl } from './konta.js';

const r2 = (x) => Math.round(x * 100) / 100;
const sprawdz = (warunek, co) => { if (!warunek) throw new Error(`wyroby: ${co}`); };

// ——— Konta ———
const ZASADA_RKD = 'To konto porównuje dwie wyceny tych samych wyrobów. Po Ma: wyroby przyjęte do magazynu w koszcie planowanym (Pw). Po Wn: ich rzeczywisty koszt wytworzenia z Produkcji podstawowej. Różnica to odchylenie.';
const ZASADA_ODCH = 'To konto korygujące wyroby gotowe. Po Wn: odchylenia debetowe (wyroby kosztowały więcej, niż zakładał plan). Po Ma: odchylenia kredytowe (kosztowały mniej).';
const KONTA = {
  pp: { id: 'pp', nazwa: 'Produkcja podstawowa', typ: 'K', rodzaj: 'konto kosztów (zespół 5); saldo na koniec = produkcja w toku' },
  kw: { id: 'kw', nazwa: 'Koszty wydziałowe', typ: 'K' },
  kz: { id: 'kz', nazwa: 'Koszty zarządu', typ: 'K' },
  ks: { id: 'ks', nazwa: 'Koszty sprzedaży', typ: 'K' },
  wg: { id: 'wg', nazwa: 'Wyroby gotowe', typ: 'A' },
  rkd: { id: 'rkd', nazwa: 'Rozliczenie kosztów działalności', typ: 'P', dwustronne: true, rodzaj: 'konto rozliczeniowe (saldo Wn albo Ma)', zasada: ZASADA_RKD },
  odch: { id: 'odch', nazwa: 'Odchylenia od cen ewidencyjnych wyrobów gotowych', typ: 'A', dwustronne: true, rodzaj: 'konto korygujące wyroby gotowe (saldo Wn albo Ma)', zasada: ZASADA_ODCH },
  kws: { id: 'kws', nazwa: 'Koszt własny sprzedaży', typ: 'K' },
  prz: { id: 'prz', nazwa: 'Przychody ze sprzedaży produktów', typ: 'R' },
  odb: { id: 'odb', nazwa: 'Rozrachunki z odbiorcami', typ: 'A' },
  vat: { id: 'vat', nazwa: 'Rozrachunki z tytułu VAT', typ: 'P', rodzaj: 'konto rozrachunków (tu: VAT należny)' },
  kasa: { id: 'kasa', nazwa: 'Kasa', typ: 'A' },
  wf: { id: 'wf', nazwa: 'Wynik finansowy', typ: 'P', wynik: true, rodzaj: 'konto wyniku' },
};
const k = (id, extra = {}) => ({ ...KONTA[id], ...extra });
export const NAZWA = Object.fromEntries(Object.entries(KONTA).map(([id, x]) => [id, x.nazwa]));

// Schematy księgowań (tabele: nr, operacja, Wn, Ma)
export const SCHEMAT_RZECZ = [
  ['1', 'Koszty wydziałowe na produkcję (koniec miesiąca)', 'Produkcja podstawowa', 'Koszty wydziałowe'],
  ['2', 'Pw: wyroby gotowe do magazynu (koszt rzeczywisty)', 'Wyroby gotowe', 'Produkcja podstawowa'],
  ['3', 'Wz: wydanie sprzedanych wyrobów', 'Koszt własny sprzedaży', 'Wyroby gotowe'],
  ['4', 'Faktura dla odbiorcy: wartość netto', 'Rozrachunki z odbiorcami', 'Przychody ze sprzedaży produktów'],
  ['4', 'Ta sama faktura: VAT należny', 'Rozrachunki z odbiorcami', 'Rozrachunki z tytułu VAT'],
  ['5', 'Przeksięgowanie kosztów zarządu i sprzedaży', 'Koszt własny sprzedaży', 'Koszty zarządu / Koszty sprzedaży'],
];
export const SCHEMAT_STALY = [
  ['1', 'Pw: wyroby do magazynu w koszcie planowanym', 'Wyroby gotowe', 'Rozliczenie kosztów działalności'],
  ['2', 'Rzeczywisty koszt wytworzenia tych wyrobów', 'Rozliczenie kosztów działalności', 'Produkcja podstawowa'],
  ['3 Dt', 'Odchylenie debetowe (rzeczywisty > planowany)', 'Odchylenia od cen ewidencyjnych WG', 'Rozliczenie kosztów działalności'],
  ['3 Ct', 'Odchylenie kredytowe (rzeczywisty < planowany)', 'Rozliczenie kosztów działalności', 'Odchylenia od cen ewidencyjnych WG'],
  ['4', 'Wz: wydanie sprzedanych wyrobów (koszt planowany)', 'Koszt własny sprzedaży', 'Wyroby gotowe'],
  ['5 Dt', 'Odchylenia Dt przypadające na sprzedane', 'Koszt własny sprzedaży', 'Odchylenia od cen ewidencyjnych WG'],
  ['5 Ct', 'Odchylenia Ct przypadające na sprzedane', 'Odchylenia od cen ewidencyjnych WG', 'Koszt własny sprzedaży'],
];

// ——— Przykład 2: podział kosztów na wyroby gotowe i produkcję w toku (jednostki umowne) ———
export const podzial = ({ bezp, posr, gotowe, wToku, proc }) => {
  const koszt = bezp + posr;
  const juWToku = (wToku * proc) / 100;
  const ju = gotowe + juWToku;
  const jedn = r2(koszt / ju);
  const wg = r2(gotowe * jedn);
  const pwt = r2(koszt - wg);
  return { koszt, juWToku, ju, jedn, wg, pwt };
};
export const P2_DANE = { bezp: 4500, posr: 500, gotowe: 800, wToku: 400, proc: 50 };
export const P2 = podzial(P2_DANE);
sprawdz(P2.koszt === 5000 && P2.ju === 1000 && P2.jedn === 5 && P2.wg === 4000 && P2.pwt === 1000, 'Przykład 2');
export const K2 = [k('pp', { ob: { wn: P2_DANE.bezp } }), k('kw', { ob: { wn: P2_DANE.posr } }), k('wg')];
export const O2 = [
  { nr: 1, kwota: P2_DANE.posr, wn: 'pp', ma: 'kw', opis: 'Pk: przeksięgowanie kosztów wydziałowych na produkcję podstawową.', co: { wn: 'koszty pośrednie dołączają do kosztu wytworzenia', ma: 'koszty wydziałowe się zerują' } },
  { nr: 2, kwota: P2.wg, wn: 'wg', ma: 'pp', opis: `Pw: przyjęcie ${zl(P2_DANE.gotowe)} szt. wyrobów gotowych do magazynu (po ${zl(P2.jedn)} zł).`, co: { wn: 'wyroby leżą w magazynie', ma: 'koszt gotowych wyrobów schodzi z produkcji' } },
];
export const R2 = ksieguj(K2, O2);
sprawdz(R2.zam.pp.saldo === P2.pwt, 'Przykład 2 — saldo produkcji');

// ——— Przykład z prezentacji: rzeczywisty koszt wytworzenia ———
export const PR = { pp: 146000, szt: 500, sprzedane: 250, netto: 100000, kz: 10000, ks: 6000 };
PR.jedn = PR.pp / PR.szt;
PR.wz = PR.jedn * PR.sprzedane;
PR.vat = r2(PR.netto * 0.23);
PR.brutto = PR.netto + PR.vat;
PR.okres = PR.kz + PR.ks;
PR.kws = PR.wz + PR.okres;
PR.wynOp = PR.netto - PR.wz;
PR.wynSp = PR.netto - PR.kws;
PR.wgKon = PR.pp - PR.wz;
PR.rodz = PR.pp + PR.kz + PR.ks; // koszty rodzajowe okresu (wszystko, co przeszło przez RKR)
PR.zmiana = PR.rodz - PR.kws;
sprawdz(PR.jedn === 292 && PR.wz === 73000 && PR.vat === 23000 && PR.kws === 89000 && PR.wynOp === 27000 && PR.wynSp === 11000 && PR.wgKon === 73000 && PR.zmiana === 73000, 'przykład z prezentacji');
export const KR = [k('pp', { ob: { wn: PR.pp } }), k('wg'), k('odb'), k('prz'), k('vat'), k('kws'), k('kz', { ob: { wn: PR.kz } }), k('ks', { ob: { wn: PR.ks } }), k('wf')];
export const OR = [
  { nr: 1, kwota: PR.pp, wn: 'wg', ma: 'pp', opis: `Pw: ${zl(PR.szt)} szt. wyrobów do magazynu po ${zl(PR.jedn)} zł.`, co: { wn: 'wyroby leżą w magazynie', ma: 'koszt wytworzenia schodzi z produkcji' } },
  { nr: 2, kwota: PR.wz, wn: 'kws', ma: 'wg', opis: `Wz: wydanie ${zl(PR.sprzedane)} szt. odbiorcy (${zl(PR.sprzedane)} · ${zl(PR.jedn)}).`, co: { wn: 'sprzedane wyroby stają się kosztem', ma: 'wyroby wychodzą z magazynu' } },
  { nr: '3.1', kwota: PR.netto, wn: 'odb', ma: 'prz', opis: 'Faktura dla odbiorcy: wartość netto.', co: { wn: 'odbiorca jest winien firmie', ma: 'firma zarabia na sprzedaży' } },
  { nr: '3.2', kwota: PR.vat, wn: 'odb', ma: 'vat', opis: 'Ta sama faktura: VAT 23% (należny).', co: { wn: 'odbiorca płaci też VAT', ma: 'ten VAT firma odda urzędowi skarbowemu' } },
  { nr: '4a', kwota: PR.kz, wn: 'kws', ma: 'kz', opis: 'Pk: przeksięgowanie kosztów zarządu.', co: { wn: 'koszty zarządu to koszt okresu: obciążają sprzedaż tego okresu', ma: 'konto kosztów zarządu się zeruje' } },
  { nr: '4b', kwota: PR.ks, wn: 'kws', ma: 'ks', opis: 'Pk: przeksięgowanie kosztów sprzedaży.', co: { wn: 'koszty sprzedaży to koszt okresu', ma: 'konto kosztów sprzedaży się zeruje' } },
  { nr: 'P1', kwota: PR.netto, wn: 'prz', ma: 'wf', opis: 'Przeksięgowanie przychodów na wynik finansowy.' },
  { nr: 'P2', kwota: PR.kws, wn: 'wf', ma: 'kws', opis: 'Przeksięgowanie kosztu własnego sprzedaży na wynik finansowy.' },
];
export const RR = ksieguj(KR, OR);
sprawdz(RR.zam.wf.saldo === PR.wynSp && RR.zam.wf.saldoStrona === 'ma' && RR.zam.wg.saldo === PR.wgKon, 'przykład z prezentacji — konta');

// ——— Stały (planowany) koszt wytworzenia: WNO dla wyrobów ———
// WNO = saldo odchyleń (Sp + bieżące) : wartość wyrobów w koszcie planowanym (Sp + przyjęcia) · 100%
export const wnoWG = ({ odchSaldo, wgWn, wydane }) => {
  const w = odchSaldo / wgWn; // ze znakiem: + Dt, − Ct
  const naSprzedane = r2(Math.abs(w) * wydane);
  return { w, proc: r2(Math.abs(w) * 100), naSprzedane, strona: w >= 0 ? 'Dt' : 'Ct' };
};

// Przykład 3
export const P3 = { pp: 2000, kw: 500, plan: 3000, rzecz: 2500 };
P3.odch = P3.plan - P3.rzecz; // Ct
sprawdz(P3.pp + P3.kw === P3.rzecz && P3.odch === 500, 'Przykład 3');
export const K3 = [k('pp', { ob: { wn: P3.pp } }), k('kw', { ob: { wn: P3.kw } }), k('wg'), k('rkd', { stan: (z) => (z.saldo ? `Saldo ${z.saldoStrona === 'ma' ? 'Ma' : 'Wn'} ${zl(z.saldo)} zł to odchylenie, które trzeba jeszcze przeksięgować.` : 'Obie wyceny się spotkały, odchylenie jest przeksięgowane.') }), k('odch')];
export const O3 = [
  { nr: 1, kwota: P3.kw, wn: 'pp', ma: 'kw', opis: 'Pk: przeksięgowanie kosztów wydziałowych.', co: { wn: 'koszty pośrednie dołączają do kosztu wytworzenia', ma: 'koszty wydziałowe się zerują' } },
  { nr: 2, kwota: P3.plan, wn: 'wg', ma: 'rkd', opis: 'Pw: wyroby gotowe w planowanym koszcie wytworzenia.', co: { wn: 'wyroby leżą w magazynie w cenie z planu', ma: 'to druga strona Pw: wycena planowana' } },
  { nr: 3, kwota: P3.rzecz, wn: 'rkd', ma: 'pp', opis: 'Pk: rzeczywisty koszt wytworzenia tych wyrobów.', co: { wn: 'rzeczywisty koszt staje naprzeciw planowanego', ma: 'koszt wytworzenia schodzi z produkcji' } },
  { nr: 4, kwota: P3.odch, wn: 'rkd', ma: 'odch', opis: 'Pk: odchylenie kredytowe (wyroby kosztowały mniej niż w planie).', co: { wn: 'zamyka konto rozliczeniowe', ma: 'odchylenie kredytowe zmniejsza wartość wyrobów' } },
];
export const R3 = ksieguj(K3, O3);
sprawdz(R3.zam.rkd.saldo === 0 && R3.zam.pp.saldo === 0 && R3.zam.odch.saldoStrona === 'ma', 'Przykład 3 — konta');

// Przykład 4
export const P4 = { pp: 2500, kw: 2000, kz: 1000, ks: 300, plan: 4000, netto: 1500, wz: 1000, rzecz: 4400 };
P4.vat = r2(P4.netto * 0.23);
P4.pwt = P4.pp + P4.kw - P4.rzecz;
P4.odch = P4.rzecz - P4.plan; // Dt
P4.wno = wnoWG({ odchSaldo: P4.odch, wgWn: P4.plan, wydane: P4.wz });
P4.okres = P4.kz + P4.ks;
P4.kwSprz = P4.wz + P4.wno.naSprzedane;
P4.kws = P4.kwSprz + P4.okres;
P4.wynOp = P4.netto - P4.kwSprz;
P4.wynSp = P4.netto - P4.kws;
P4.wgBil = P4.plan - P4.wz + (P4.odch - P4.wno.naSprzedane);
P4.zapasy = P4.wgBil + P4.pwt;
sprawdz(P4.vat === 345 && P4.pwt === 100 && P4.odch === 400 && P4.wno.proc === 10 && P4.wno.naSprzedane === 100 && P4.kws === 2400 && P4.wynOp === 400 && P4.wynSp === -900 && P4.wgBil === 3300 && P4.zapasy === 3400, 'Przykład 4');
export const K4 = [k('pp', { ob: { wn: P4.pp } }), k('kw', { ob: { wn: P4.kw } }), k('kz', { ob: { wn: P4.kz } }), k('ks', { ob: { wn: P4.ks } }), k('wg'), k('rkd'), k('odch'), k('odb'), k('prz'), k('vat'), k('kws')];
export const O4 = [
  { nr: 1, kwota: P4.kw, wn: 'pp', ma: 'kw', opis: 'Pk: przeksięgowanie kosztów wydziałowych.', co: { wn: 'koszty pośrednie dołączają do kosztu wytworzenia', ma: 'koszty wydziałowe się zerują' } },
  { nr: 2, kwota: P4.plan, wn: 'wg', ma: 'rkd', opis: 'Pw: wyroby do magazynu w planowanym koszcie wytworzenia.', co: { wn: 'wyroby leżą w magazynie w cenie z planu', ma: 'wycena planowana' } },
  { nr: '3a.1', kwota: P4.netto, wn: 'odb', ma: 'prz', opis: 'Faktura dla odbiorcy: wartość netto.', co: { wn: 'odbiorca jest winien firmie', ma: 'firma zarabia na sprzedaży' } },
  { nr: '3a.2', kwota: P4.vat, wn: 'odb', ma: 'vat', opis: 'Ta sama faktura: VAT 23%.', co: { ma: 'VAT należny do oddania urzędowi' } },
  { nr: '3b', kwota: P4.wz, wn: 'kws', ma: 'wg', opis: 'Wz: wydanie sprzedanych wyrobów w planowanym koszcie.', co: { wn: 'sprzedane wyroby stają się kosztem', ma: 'wyroby wychodzą z magazynu' } },
  { nr: 4, kwota: P4.rzecz, wn: 'rkd', ma: 'pp', opis: 'Pk: rzeczywisty koszt wytworzenia wyrobów przyjętych w operacji 2.', co: { wn: 'rzeczywisty koszt staje naprzeciw planowanego', ma: 'koszt wytworzenia schodzi z produkcji' } },
  { nr: 5, kwota: P4.odch, wn: 'odch', ma: 'rkd', opis: 'Pk: odchylenie debetowe (wyroby kosztowały więcej niż w planie).', co: { wn: 'odchylenie debetowe zwiększa wartość wyrobów', ma: 'zamyka konto rozliczeniowe' } },
  { nr: 6, kwota: P4.wno.naSprzedane, wn: 'kws', ma: 'odch', opis: `Pk: odchylenia przypadające na sprzedane wyroby (${zl(P4.wno.proc)}% · ${zl(P4.wz)}).`, co: { wn: 'sprzedane wyroby kosztowały naprawdę więcej', ma: 'ta część odchyleń wychodzi razem z wyrobami' } },
  { nr: '7a', kwota: P4.kz, wn: 'kws', ma: 'kz', opis: 'Pk: przeksięgowanie kosztów zarządu (koszt okresu).' },
  { nr: '7b', kwota: P4.ks, wn: 'kws', ma: 'ks', opis: 'Pk: przeksięgowanie kosztów sprzedaży (koszt okresu).' },
];
export const R4 = ksieguj(K4, O4);
sprawdz(R4.zam.kws.saldo === P4.kws && R4.zam.pp.saldo === P4.pwt && R4.zam.rkd.saldo === 0 && r2(R4.zam.wg.saldo + R4.zam.odch.saldo) === P4.wgBil, 'Przykład 4 — konta');

// Przykład 5 (układ kalkulacyjny). Założenie: odchylenia nie były jeszcze rozliczane na sprzedane wyroby
// (konto odchyleń nie ma obrotów Ma), więc narzut liczymy od całego rozchodu wyrobów: 15 000 + 20 000.
export const P5 = { pp: 60000, kz: 20000, ks: 6000, rkdMa: 30000, wgWn: 42000, wgMa: 15000, odchWn: 3000, kws: 15000, kasa: 10000, pw: 18000, wz: 20000, reklama: 500, transport: 1000, zak: 46200, pwt: 13800 };
P5.rkdMaRazem = P5.rkdMa + P5.pw;
P5.odch = P5.rkdMaRazem - P5.zak; // Ct (plan > rzeczywisty)
P5.odchSaldo = P5.odchWn - P5.odch; // saldo Dt po zaksięgowaniu
P5.wgWnRazem = P5.wgWn + P5.pw;
P5.wydane = P5.wgMa + P5.wz;
P5.wno = wnoWG({ odchSaldo: P5.odchSaldo, wgWn: P5.wgWnRazem, wydane: P5.wydane });
P5.ksRazem = P5.ks + P5.reklama + P5.transport;
P5.kwsRazem = P5.kws + P5.wz + P5.wno.naSprzedane + P5.kz + P5.ksRazem;
P5.wgKon = P5.wgWnRazem - P5.wydane;
P5.odchKon = P5.odchSaldo - P5.wno.naSprzedane;
sprawdz(P5.zak + P5.pwt === P5.pp && P5.odch === 1800 && P5.odchSaldo === 1200 && P5.wno.proc === 2 && P5.wno.naSprzedane === 700 && P5.ksRazem === 7500 && P5.kwsRazem === 63200 && P5.wgKon === 25000 && P5.odchKon === 500, 'Przykład 5');
export const K5 = [
  k('pp', { ob: { wn: P5.pp } }), k('kz', { ob: { wn: P5.kz } }), k('ks', { ob: { wn: P5.ks } }), k('rkd', { ob: { ma: P5.rkdMa } }),
  k('wg', { ob: { wn: P5.wgWn, ma: P5.wgMa } }), k('odch', { ob: { wn: P5.odchWn } }), k('kws', { ob: { wn: P5.kws } }), k('kasa', { ob: { wn: P5.kasa } }),
];
export const O5 = [
  { nr: 1, kwota: P5.pw, wn: 'wg', ma: 'rkd', opis: 'Pw: wyroby do magazynu w cenie ewidencyjnej.', co: { wn: 'wyroby leżą w magazynie w cenie z planu', ma: 'wycena planowana' } },
  { nr: 2, kwota: P5.wz, wn: 'kws', ma: 'wg', opis: 'Wz: wydanie wyrobów odbiorcy.', co: { wn: 'sprzedane wyroby stają się kosztem', ma: 'wyroby wychodzą z magazynu' } },
  { nr: 3, kwota: P5.reklama, wn: 'ks', ma: 'kasa', opis: 'Gotówką za reklamę prasową.', co: { wn: 'reklama służy sprzedaży', ma: 'gotówka wychodzi z kasy' } },
  { nr: 4, kwota: P5.transport, wn: 'ks', ma: 'kasa', opis: 'Gotówką za transport wyrobów do odbiorcy.', co: { wn: 'dowiezienie wyrobów do klienta to koszt sprzedaży', ma: 'gotówka wychodzi z kasy' } },
  { nr: 5, kwota: P5.zak, wn: 'rkd', ma: 'pp', opis: 'Pk: rzeczywisty koszt wytworzenia produkcji zakończonej.', co: { wn: 'rzeczywisty koszt staje naprzeciw planowanego', ma: 'koszt gotowych wyrobów schodzi z produkcji; reszta to produkcja w toku' } },
  { nr: '6a', kwota: P5.odch, wn: 'rkd', ma: 'odch', opis: 'Pk: odchylenie kredytowe (plan wyższy niż rzeczywisty koszt).', co: { wn: 'zamyka konto rozliczeniowe', ma: 'odchylenie kredytowe zmniejsza wartość wyrobów' } },
  { nr: '6b', kwota: P5.wno.naSprzedane, wn: 'kws', ma: 'odch', opis: `Pk: odchylenia Dt przypadające na sprzedane wyroby (${zl(P5.wno.proc)}% · ${zl(P5.wydane)}).`, co: { wn: 'sprzedane wyroby kosztowały naprawdę więcej', ma: 'ta część odchyleń wychodzi razem z wyrobami' } },
  { nr: '7a', kwota: P5.kz, wn: 'kws', ma: 'kz', opis: 'Pk: przeksięgowanie kosztów zarządu.' },
  { nr: '7b', kwota: P5.ksRazem, wn: 'kws', ma: 'ks', opis: 'Pk: przeksięgowanie kosztów sprzedaży.' },
];
export const R5 = ksieguj(K5, O5);
sprawdz(R5.zam.kws.saldo === P5.kwsRazem && R5.zam.pp.saldo === P5.pwt && R5.zam.rkd.saldo === 0 && R5.zam.odch.saldo === P5.odchKon && R5.zam.wg.saldo === P5.wgKon && R5.zam.kasa.saldo === 8500, 'Przykład 5 — konta');

// ——— Zadanie „wyroby gotowe w stałym koszcie wytworzenia”: 10 pytań „ustal” ———
export const ZS = { ppWn: 59600, ppMa: 50200, rkdWn: 50200, rkdMa: 47500, wgWn: 60000, wgMa: 18750, odchMa: 300, kws: 18750, kz: 9000, ks: 750, prz: 27000 };
ZS.pwt = ZS.ppWn - ZS.ppMa;
ZS.odchPrzyj = ZS.rkdWn - ZS.rkdMa; // Dt
ZS.odchSaldo = ZS.odchPrzyj - ZS.odchMa;
ZS.wno = wnoWG({ odchSaldo: ZS.odchSaldo, wgWn: ZS.wgWn, wydane: ZS.wgMa });
ZS.kwSprz = ZS.kws + ZS.wno.naSprzedane;
ZS.okres = ZS.kz + ZS.ks;
ZS.kwsRazem = ZS.kwSprz + ZS.okres;
ZS.wynOp = ZS.prz - ZS.kwSprz;
ZS.wynSp = ZS.prz - ZS.kwsRazem;
ZS.wgBil = ZS.wgWn - ZS.wgMa + ZS.odchSaldo - ZS.wno.naSprzedane;
ZS.zapasy = ZS.wgBil + ZS.pwt;
sprawdz(ZS.pwt === 9400 && ZS.odchPrzyj === 2700 && ZS.odchSaldo === 2400 && ZS.wno.proc === 4 && ZS.wno.naSprzedane === 750 && ZS.kwSprz === 19500 && ZS.okres === 9750 && ZS.kwsRazem === 29250 && ZS.wynOp === 7500 && ZS.wynSp === -2250 && ZS.wgBil === 42900 && ZS.zapasy === 52300, 'zadanie stały koszt');
export const KZS = [
  k('pp', { ob: { wn: ZS.ppWn, ma: ZS.ppMa } }), k('rkd', { ob: { wn: ZS.rkdWn, ma: ZS.rkdMa } }), k('wg', { ob: { wn: ZS.wgWn, ma: ZS.wgMa } }), k('odch', { ob: { ma: ZS.odchMa } }),
  k('kws', { ob: { wn: ZS.kws } }), k('kz', { ob: { wn: ZS.kz } }), k('ks', { ob: { wn: ZS.ks } }), k('prz', { ob: { ma: ZS.prz } }),
];
export const OZS = [
  { nr: 1, kwota: ZS.odchPrzyj, wn: 'odch', ma: 'rkd', opis: 'Pk: odchylenie Dt na wyrobach przyjętych do magazynu.', co: { wn: 'wyroby kosztowały więcej niż w planie', ma: 'zamyka konto rozliczeniowe' } },
  { nr: 2, kwota: ZS.wno.naSprzedane, wn: 'kws', ma: 'odch', opis: `Pk: odchylenia na sprzedane wyroby (${zl(ZS.wno.proc)}% · ${zl(ZS.wgMa)}).`, co: { wn: 'sprzedane wyroby kosztowały naprawdę więcej', ma: 'ta część odchyleń wychodzi razem z wyrobami' } },
  { nr: '3a', kwota: ZS.kz, wn: 'kws', ma: 'kz', opis: 'Pk: przeksięgowanie kosztów zarządu.' },
  { nr: '3b', kwota: ZS.ks, wn: 'kws', ma: 'ks', opis: 'Pk: przeksięgowanie kosztów sprzedaży.' },
];
export const RZS = ksieguj(KZS, OZS);
sprawdz(RZS.zam.kws.saldo === ZS.kwsRazem && RZS.zam.rkd.saldo === 0 && r2(RZS.zam.wg.saldo + RZS.zam.odch.saldo) === ZS.wgBil, 'zadanie stały koszt — konta');
export const TAB_ZS = [
  ['1', 'Produkcja w toku', `saldo Produkcji podstawowej: ${zl(ZS.ppWn)} − ${zl(ZS.ppMa)}`, zl(ZS.pwt)],
  ['2', 'Odchylenia na wyrobach przyjętych', `saldo RKD: ${zl(ZS.rkdWn)} − ${zl(ZS.rkdMa)} (Wn > Ma, więc Dt)`, `${zl(ZS.odchPrzyj)} Dt`],
  ['3', 'Odchylenia na wyrobach sprzedanych', `WNO = (${zl(ZS.odchPrzyj)} − ${zl(ZS.odchMa)}) : ${zl(ZS.wgWn)} = ${zl(ZS.wno.proc)}%; ${zl(ZS.wno.proc)}% · ${zl(ZS.wgMa)}`, `${zl(ZS.wno.naSprzedane)} Dt`],
  ['4', 'Koszt wytworzenia sprzedanych', `${zl(ZS.kws)} + ${zl(ZS.wno.naSprzedane)}`, zl(ZS.kwSprz)],
  ['5', 'Koszty okresu', `zarządu ${zl(ZS.kz)} + sprzedaży ${zl(ZS.ks)}`, zl(ZS.okres)],
  ['6', 'Koszt własny sprzedaży (KWS)', `${zl(ZS.kwSprz)} + ${zl(ZS.okres)}`, zl(ZS.kwsRazem)],
  ['7', 'Wynik na operacji sprzedaży', `${zl(ZS.prz)} − ${zl(ZS.kwSprz)}`, zl(ZS.wynOp)],
  ['8', 'Wynik na sprzedaży', `${zl(ZS.prz)} − ${zl(ZS.kwsRazem)}`, `${zl(ZS.wynSp)} (strata)`],
  ['9', 'Wyroby gotowe w bilansie', `(${zl(ZS.wgWn)} − ${zl(ZS.wgMa)}) + (${zl(ZS.odchSaldo)} − ${zl(ZS.wno.naSprzedane)})`, zl(ZS.wgBil)],
  ['10', 'Zapasy w bilansie', `wyroby ${zl(ZS.wgBil)} + produkcja w toku ${zl(ZS.pwt)}`, zl(ZS.zapasy)],
];

// ——— Zmiana stanu produktów ———
// Metoda wynikowa (slajd): KWS przeksięgowany na RKR; różnica RKR to zmiana stanu → WF
export const WYNIKOWA = [
  { kws: 3000, rkr: 4000 },
  { kws: 6000, rkr: 4000 },
].map((x) => ({ ...x, zmiana: x.rkr - x.kws, rodzaj: x.rkr > x.kws ? 'zwiększenie' : 'zmniejszenie', wf: x.rkr > x.kws ? 'Ma' : 'Wn' }));
sprawdz(WYNIKOWA[0].zmiana === 1000 && WYNIKOWA[1].zmiana === -2000, 'metoda wynikowa');
// wpisy do kont teowych ze slajdu (KontoT bez ksieguj: konto wyniku przyjmuje tu saldo RKR)
export const wynikowaKonta = (x) => {
  const zw = x.rkr > x.kws;
  const roz = Math.abs(x.zmiana);
  return {
    kws: [{ nr: 'Ob.', strona: 'wn', kwota: x.kws }, { nr: 1, strona: 'ma', kwota: x.kws }],
    rkr: [{ nr: 1, strona: 'wn', kwota: x.kws }, { nr: 'Ob.', strona: 'ma', kwota: x.rkr }, { nr: 2, strona: zw ? 'wn' : 'ma', kwota: roz }],
    wf: [{ nr: 'Ob.', strona: 'wn', kwota: x.rkr }, { nr: 2, strona: zw ? 'ma' : 'wn', kwota: roz }],
  };
};

// Metoda bilansowa: wartość = saldo konta (odchylenia Wn dodajemy, Ma odejmujemy)
const bil = (wiersze) => {
  const w = wiersze.map((x) => ({ ...x, pocz: x.sp + (x.odchSp ?? 0), kon: x.sk + (x.odchSk ?? 0) })).map((x) => ({ ...x, zm: x.kon - x.pocz }));
  const razem = w.reduce((a, x) => a + x.zm, 0);
  return { w, razem, rodzaj: razem >= 0 ? 'zwiększenie' : 'zmniejszenie' };
};
export const BIL1 = bil([
  { nazwa: 'Wyroby gotowe (z odchyleniami)', sp: 1600, odchSp: 200, sk: 1700, odchSk: -100 },
  { nazwa: 'Produkcja w toku', sp: 500, sk: 550 },
  { nazwa: 'Rozliczenia międzyokresowe kosztów', sp: 400, sk: 700 },
]);
export const BIL2 = bil([
  { nazwa: 'Wyroby gotowe (z odchyleniami)', sp: 0, sk: 2000, odchSk: -200 },
  { nazwa: 'Produkcja w toku', sp: 0, sk: 1280 },
  { nazwa: 'Rozliczenia międzyokresowe kosztów', sp: 3000, sk: 2200 },
]);
sprawdz(BIL1.razem === 150 && BIL2.razem === 2280 && BIL2.w.map((x) => x.zm).join() === '1800,1280,-800', 'metoda bilansowa');
const opisOdch = (o) => (o > 0 ? ` + odchylenia Wn ${zl(o)}` : o < 0 ? ` − odchylenia Ma ${zl(-o)}` : '');
export const tabBil = (b) => [
  ...b.w.map((x) => [x.nazwa, x.odchSp ? `${zl(x.sp)}${opisOdch(x.odchSp)} = ${zl(x.pocz)}` : zl(x.pocz), x.odchSk ? `${zl(x.sk)}${opisOdch(x.odchSk)} = ${zl(x.kon)}` : zl(x.kon), x.zm >= 0 ? `zwiększenie ${zl(x.zm)}` : `zmniejszenie ${zl(-x.zm)}`]),
  ['Zmiana stanu produktów', '', '', `${b.rodzaj} ${zl(Math.abs(b.razem))}`],
];

// ——— Dwa warianty rachunku zysków i strat na przykładzie z prezentacji ———
export const RZIS_KALK = [
  ['Przychody ze sprzedaży produktów', zl(PR.netto)],
  ['− koszt wytworzenia sprzedanych produktów', zl(PR.wz)],
  ['= zysk brutto ze sprzedaży', zl(PR.wynOp)],
  ['− koszty sprzedaży', zl(PR.ks)],
  ['− koszty ogólnego zarządu', zl(PR.kz)],
  ['= zysk ze sprzedaży', zl(PR.wynSp)],
];
export const RZIS_POR = [
  ['Przychody ze sprzedaży produktów', zl(PR.netto)],
  ['+ zmiana stanu produktów (zwiększenie)', zl(PR.zmiana)],
  ['− koszty według rodzajów (zespół 4)', zl(PR.rodz)],
  ['= zysk ze sprzedaży', zl(PR.netto + PR.zmiana - PR.rodz)],
];
sprawdz(PR.netto + PR.zmiana - PR.rodz === PR.wynSp, 'warianty RZiS');

// ——— Ćwiczenia (dane wymyślone) ———
// Stolarnia: rzeczywisty koszt wytworzenia
export const KC1 = [k('pp', { ob: { wn: 18000 } }), k('kw', { ob: { wn: 6000 } }), k('wg'), k('kws'), k('odb'), k('prz'), k('vat'), k('kz', { ob: { wn: 3000 } })];
export const OC1 = [
  { nr: 1, kwota: 6000, wn: 'pp', ma: 'kw', opis: 'Przeksięgowanie kosztów wydziałowych na produkcję.' },
  { nr: 2, kwota: 24000, wn: 'wg', ma: 'pp', opis: 'Pw: 60 stołów do magazynu po 400 zł (koszt rzeczywisty).' },
  { nr: '3.1', kwota: 20000, wn: 'odb', ma: 'prz', opis: 'Faktura dla sklepu meblowego: 40 stołów, wartość netto.' },
  { nr: '3.2', kwota: 4600, wn: 'odb', ma: 'vat', opis: 'Ta sama faktura: VAT 23%.' },
  { nr: 4, kwota: 16000, wn: 'kws', ma: 'wg', opis: 'Wz: wydanie 40 stołów po 400 zł.' },
  { nr: 5, kwota: 3000, wn: 'kws', ma: 'kz', opis: 'Przeksięgowanie kosztów zarządu.' },
];
export const RC1 = ksieguj(KC1, OC1);
sprawdz(RC1.zam.wg.saldo === 8000 && RC1.zam.kws.saldo === 19000 && RC1.zam.pp.saldo === 0, 'ćwiczenie 1');
// Stały koszt: plan 50 zł/szt.
export const KC2 = [k('pp', { ob: { wn: 10500 } }), k('wg'), k('rkd'), k('odch'), k('kws')];
export const OC2 = [
  { nr: 1, kwota: 10000, wn: 'wg', ma: 'rkd', opis: 'Pw: 200 szt. w planowanym koszcie 50 zł/szt.' },
  { nr: 2, kwota: 10500, wn: 'rkd', ma: 'pp', opis: 'Rzeczywisty koszt wytworzenia tych 200 szt.' },
  { nr: 3, kwota: 500, wn: 'odch', ma: 'rkd', opis: 'Odchylenie: rzeczywisty koszt wyższy od planu.' },
  { nr: 4, kwota: 6000, wn: 'kws', ma: 'wg', opis: 'Wz: sprzedano 120 szt. (planowany koszt).' },
  { nr: 5, kwota: 300, wn: 'kws', ma: 'odch', opis: 'Odchylenia na sprzedane: WNO 5% · 6 000.' },
];
export const RC2 = ksieguj(KC2, OC2);
sprawdz(RC2.zam.rkd.saldo === 0 && RC2.zam.kws.saldo === 6300 && RC2.zam.odch.saldo === 200, 'ćwiczenie 2');

// ——— Wynik finansowy: Zadanie 8.4 (slajd) i zadanie z zestawienia obrotów i sald ———
export const Z84 = { kz: 80000, wyn: 110000, zus: 26000, ks: 11000, uo: 40000, am: 16000, pod: 4000, zuz: 90000, poz: 20000, kwsp: 195000, prz: 300000 };
Z84.rodzLista = [Z84.wyn, Z84.zus, Z84.uo, Z84.am, Z84.pod, Z84.zuz, Z84.poz];
Z84.rodz = Z84.rodzLista.reduce((a, b) => a + b, 0);
Z84.kws = Z84.kwsp + Z84.kz + Z84.ks;
Z84.zmiana = Z84.rodz - Z84.kws;
Z84.wynSp = Z84.prz - Z84.kws;
Z84.wynSpPor = Z84.prz + Z84.zmiana - Z84.rodz;
sprawdz(Z84.rodz === 306000 && Z84.kws === 286000 && Z84.zmiana === 20000 && Z84.wynSp === 14000 && Z84.wynSpPor === Z84.wynSp, 'Zadanie 8.4');

export const ZWF = { kwsp: 210000, kfin: 22000, ks: 14000, kz: 96000, ppo: 40000, rodz: 336000, prz: 370000, pko: 60000, pfin: 0 };
ZWF.kws = ZWF.kwsp + ZWF.ks + ZWF.kz;
ZWF.wynSp = ZWF.prz - ZWF.kws;
ZWF.wynOp = ZWF.wynSp + ZWF.ppo - ZWF.pko;
ZWF.brutto = ZWF.wynOp + ZWF.pfin - ZWF.kfin;
ZWF.zmiana = ZWF.rodz - ZWF.kws;
ZWF.wynSpPor = ZWF.prz + ZWF.zmiana - ZWF.rodz;
// podatek dochodowy: na zajęciach zawsze 19% (odpowiedź prowadzącej)
ZWF.stawka = 19;
ZWF.podatek = r2(ZWF.brutto * ZWF.stawka / 100);
ZWF.netto = ZWF.brutto - ZWF.podatek;
sprawdz(ZWF.kws === 320000 && ZWF.wynSp === 50000 && ZWF.wynOp === 30000 && ZWF.brutto === 8000 && ZWF.zmiana === 16000 && ZWF.wynSpPor === ZWF.wynSp && ZWF.podatek === 1520 && ZWF.netto === 6480, 'zadanie WF');

export const TAB_WF = [
  ['Przychody ze sprzedaży produktów', zl(ZWF.prz), zl(ZWF.prz)],
  ['+ zwiększenie stanu produktów', '—', zl(ZWF.zmiana)],
  ['− koszty', `KWS ${zl(ZWF.kws)}`, `rodzajowe ${zl(ZWF.rodz)}`],
  ['= wynik na sprzedaży', zl(ZWF.wynSp), zl(ZWF.wynSpPor)],
  ['+ pozostałe przychody operacyjne', zl(ZWF.ppo), zl(ZWF.ppo)],
  ['− pozostałe koszty operacyjne', zl(ZWF.pko), zl(ZWF.pko)],
  ['= wynik na działalności operacyjnej', zl(ZWF.wynOp), zl(ZWF.wynOp)],
  ['− koszty finansowe', zl(ZWF.kfin), zl(ZWF.kfin)],
  ['= wynik finansowy brutto', zl(ZWF.brutto), zl(ZWF.brutto)],
  [`− podatek dochodowy ${ZWF.stawka}%`, zl(ZWF.podatek), zl(ZWF.podatek)],
  ['= wynik finansowy netto', zl(ZWF.netto), zl(ZWF.netto)],
];
