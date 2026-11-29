#!/usr/bin/env node
// Test dymny kursu językowego na zbudowanym dist/.
//
// Otwiera /hiszpanski.html w Chromium (Playwright) i przechodzi krótką drogę ucznia:
//   1. strona ładuje się bez błędów JS (pageerror, console.error) i silnik kursu startuje;
//   2. „Ucz się dalej” ([data-akcja="dalej"]) otwiera okno lekcji .jz-lekcja z adresem #lekcja-…;
//      systemowe „wstecz” (page.goBack) na początku lekcji zamyka ją od razu, zdejmuje #lekcja-… i blokadę strony;
//   3. „Ucz się dalej” otwiera lekcję jeszcze raz: okno .jz-lekcja ma position: fixed, karty „Nowe” przechodzą
//      przyciskiem .jz-spr;
//   4. w ćwiczeniu z jednym wyborem (.jz-opcja) samo stuknięcie opcji daje wynik, bez „Sprawdź”; „Zaznacz wszystkie”
//      (.jz-wiele) wymaga „Sprawdź”, więc je pomijamy; w fiszce (.jz-fk) odwrócenie i „Umiem” (też bez „Sprawdź”);
//      potem wynik (.jz-l-dol.is-ok albo .is-bad) i przycisk „Dalej”;
//   5. „Dalej” prowadzi do drugiego ćwiczenia; „wstecz” w trakcie lekcji pokazuje pytanie „Przerwać lekcję?”
//      (.jz-modal-tlo), lekcja zostaje otwarta i wraca na swój wpis #lekcja-…, a „Zostaję” zamyka pytanie;
//   6. w drugim ćwiczeniu „Nie wiem” (.jz-nie-wiem) pokazuje odpowiedź:
//      wynik ma klasę .jz-l-dol.is-pokazane (nigdy .is-ok ani .is-bad), a .jz-spr staje się aktywnym „Dalej”.
//      Fiszka nie ma „Nie wiem” (jej „Jeszcze nie” już liczy się jak błąd): gdy drugie ćwiczenie to fiszka
//      (lekcje z samych fiszek na początku angielskiego), test otwiera kolejne węzły ścieżki, aż trafi na inne;
//   7. okno lekcji się zamyka.
// Kliknięcia Playwrighta są prawdziwe (isTrusted), więc przed „Dalej” test czeka dłużej niż blokada podwójnego
// stuknięcia w silniku (350 ms).
// Kolejność ćwiczeń jest losowa. Gdy pierwsze ćwiczenie nie ma opcji, test zamyka lekcję i otwiera ją od nowa.
// Żądania do obcych originów są przerywane: test nic nie wysyła do internetu.
//
// Użycie:   node narzedzia/jezyki-check/dymny.cjs dist [strona.html]   (domyślnie hiszpanski.html)
// Wymaga:   pakiet `playwright` z Chromium. W CI instalowany poza projektem jak dla siec-check,
//           NODE_PATH wskazuje jego node_modules (patrz narzedzia/siec-check/README.md).
// Kod wyjścia 1 = test nie przeszedł.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const STRONA = process.argv[3] || 'hiszpanski.html'; // drugi argument: inna strona kursu, np. angielski.html
const MAKS_PROB = 15;        // tyle razy otwieramy lekcję, żeby trafić na ćwiczenie z opcjami
const MAKS_KART_NOWE = 20;   // bezpiecznik pętli kart „Nowe”
const LIMIT_MS = 15000;      // limit czekania na element lub akcję
const BLOKADA_DALEJ_MS = 400; // silnik ignoruje prawdziwe stuknięcia w „Dalej” przez 350 ms po wyniku (silnik.js)
const ADRES_LEKCJI = '#lekcja-';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};

// Błędy strony zbierane przez cały przebieg; wypisujemy je także wtedy, gdy wcześniej zawiedzie inny krok.
const bledyStrony = [];

class Porazka extends Error {}
const porazka = (komunikat) => { throw new Porazka(komunikat); };

// Krok testu: każdy błąd Playwrighta (np. przekroczony czas) zamienia na czytelny komunikat po polsku.
async function krok(opis, dzialanie) {
  try {
    return await dzialanie();
  } catch (e) {
    if (e instanceof Porazka) throw e;
    throw new Porazka(`${opis} (${String(e.message).split('\n')[0]})`);
  }
}

function wczytajPlaywright() {
  try {
    return require('playwright');
  } catch {
    return porazka('brak pakietu playwright; zainstaluj go poza projektem i ustaw NODE_PATH (patrz narzedzia/siec-check/README.md)');
  }
}

function startSerwera(distDir) {
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    if (rel.endsWith('/')) rel += 'index.html';
    const plik = path.join(distDir, rel);
    if (!plik.startsWith(distDir + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(plik, (err, buf) => {
      if (err) { res.writeHead(404).end('nie ma'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(plik).toLowerCase()] || 'application/octet-stream' });
      res.end(buf);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function nowaStrona(browser, origin) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin === origin || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue();
    return route.abort();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(LIMIT_MS);
  page.on('pageerror', (e) => bledyStrony.push(`błąd JS: ${String(e.message).split('\n')[0]}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const zrodlo = m.location().url || '';
    // żądania do obcych originów przerywa sam test, więc to nie jest błąd strony
    if (zrodlo && !zrodlo.startsWith(origin) && m.text().startsWith('Failed to load resource')) return;
    bledyStrony.push(`konsola: ${m.text().split('\n')[0]}`);
  });
  return page;
}

async function otworzLekcje(page) {
  await krok('nie da się kliknąć „Ucz się dalej” ([data-akcja="dalej"])', () => page.locator('[data-akcja="dalej"]').first().click());
  await krok('po kliknięciu „Ucz się dalej” nie pojawiło się okno lekcji .jz-lekcja', () => page.locator('.jz-lekcja').waitFor({ state: 'visible' }));
}

const hash = (page) => page.evaluate(() => location.hash);

// „wstecz” na początku lekcji (karty „Nowe” albo pierwsze ćwiczenie): lekcja zamyka się bez pytania
async function wsteczNaPoczatku(page) {
  await otworzLekcje(page);
  const przed = await hash(page);
  if (!przed.startsWith(ADRES_LEKCJI)) porazka(`otwarta lekcja nie ma adresu ${ADRES_LEKCJI}… (jest: „${przed}”)`);
  await krok('nie da się cofnąć historii (page.goBack)', () => page.goBack());
  await krok('„wstecz” na początku lekcji nie zamknęło okna .jz-lekcja', () => page.locator('.jz-lekcja').waitFor({ state: 'detached' }));
  await krok(`po „wstecz” adres dalej ma ${ADRES_LEKCJI}…`, () => page.waitForFunction((a) => !location.hash.startsWith(a), ADRES_LEKCJI));
  const st = await page.evaluate(() => ({ lock: document.documentElement.classList.contains('jz-lock'), pos: document.body.style.position }));
  if (st.lock || st.pos) porazka(`po „wstecz” strona została zablokowana (jz-lock: ${st.lock}, body position: „${st.pos}”)`);
  return przed;
}

// „wstecz” w trakcie lekcji (po pierwszym „Dalej”): pytanie „Przerwać lekcję?”, lekcja zostaje i wraca na swój wpis
async function wsteczWTrakcie(page) {
  const przed = await hash(page);
  await krok('nie da się cofnąć historii w trakcie lekcji (page.goBack)', () => page.goBack());
  const pytanie = page.locator('.jz-modal-tlo', { hasText: 'Przerwać lekcję?' });
  await krok('„wstecz” w trakcie lekcji nie pokazało pytania „Przerwać lekcję?” (.jz-modal-tlo)', () => pytanie.waitFor({ state: 'visible' }));
  if (!(await page.locator('.jz-lekcja').count())) porazka('„wstecz” w trakcie lekcji zamknęło okno lekcji zamiast zapytać');
  await krok(`po pytaniu lekcja nie wróciła na swój wpis ${przed}`, () => page.waitForFunction((a) => location.hash === a, przed));
  await krok('nie da się kliknąć „Zostaję”', () => pytanie.locator('button', { hasText: 'Zostaję' }).click());
  await krok('pytanie „Przerwać lekcję?” nie zniknęło po „Zostaję”', () => pytanie.waitFor({ state: 'detached' }));
  if (!(await page.locator('.jz-lekcja .jz-cw').isVisible())) porazka('po „Zostaję” nie widać ćwiczenia lekcji');
}

async function sprawdzPozycjeOkna(page) {
  const pozycja = await page.$eval('.jz-lekcja', (el) => getComputedStyle(el).position);
  if (pozycja !== 'fixed') porazka(`okno lekcji .jz-lekcja ma position: ${pozycja}, a powinno mieć fixed (brak stylów kursu?)`);
}

// Zwraca liczbę przejętych kart „Nowe” (przy pierwszym podejściu do lekcji jest co najmniej jedna).
async function przejdzKartyNowe(page) {
  let karty = 0;
  while (karty < MAKS_KART_NOWE && (await page.locator('.jz-lekcja .jz-nowe').count())) {
    await krok('nie da się przejść karty „Nowe” przyciskiem .jz-spr', () => page.locator('.jz-lekcja .jz-spr').click());
    karty++;
  }
  await krok('po kartach „Nowe” nie pojawiło się ćwiczenie (.jz-cw)', () => page.locator('.jz-lekcja .jz-cw').waitFor({ state: 'visible' }));
  return karty;
}

async function zamknijLekcje(page) {
  await krok('nie da się zamknąć lekcji przyciskiem ✕ (.jz-x)', () => page.locator('.jz-lekcja .jz-x').click());
  const przerwij = page.locator('.jz-modal-tlo button', { hasText: 'Przerwij' });
  if (await przerwij.count()) await krok('nie da się potwierdzić „Przerwij”', () => przerwij.click());
  await krok('okno lekcji nie zniknęło po zamknięciu', () => page.locator('.jz-lekcja').waitFor({ state: 'detached' }));
}

async function znajdzCwiczenieZOpcjami(page) {
  let kartyNowe = 0;
  for (let proba = 1; proba <= MAKS_PROB; proba++) {
    await otworzLekcje(page);
    if (proba === 1) await sprawdzPozycjeOkna(page);
    const karty = await przejdzKartyNowe(page);
    if (proba === 1) kartyNowe = karty;
    if (await page.locator('.jz-lekcja .jz-cw .jz-opcje:not(.jz-wiele) .jz-opcja, .jz-lekcja .jz-cw .jz-fk').count()) return { proba, kartyNowe };
    await zamknijLekcje(page);
  }
  return porazka(`w ${MAKS_PROB} otwarciach lekcji nie trafiło się ćwiczenie z opcjami (.jz-opcja) ani fiszka (.jz-fk)`);
}

async function rozwiazCwiczenieZOpcjami(page) {
  const spr = page.locator('.jz-lekcja .jz-spr');
  // jeden wybór i fiszka sprawdzają się same: przed odpowiedzią „Sprawdź” jest ukryty
  if (await spr.isVisible()) porazka('przed odpowiedzią „Sprawdź” (.jz-spr) powinien być ukryty');
  if (await page.locator('.jz-lekcja .jz-cw .jz-fk').count()) {
    // fiszka: stuknięcie odwraca kartę, „Umiem” sprawdza od razu
    await krok('nie da się odwrócić fiszki .jz-fk', () => page.locator('.jz-lekcja .jz-cw .jz-fk').click());
    await krok('po odwróceniu fiszki nie ma przycisku „Umiem” (.jz-fk-tak)', () => page.locator('.jz-lekcja .jz-fk-tak').click());
  } else {
    await krok('nie da się wybrać opcji .jz-opcja', () => page.locator('.jz-lekcja .jz-cw .jz-opcje:not(.jz-wiele) .jz-opcja').first().click());
  }
  await krok('po odpowiedzi nie pojawił się wynik (.jz-l-dol.is-ok albo .jz-l-dol.is-bad)',
    () => page.locator('.jz-lekcja .jz-l-dol.is-ok, .jz-lekcja .jz-l-dol.is-bad').waitFor({ state: 'visible' }));
  const wynik = await page.$eval('.jz-lekcja .jz-l-dol', (el) => (el.classList.contains('is-ok') ? 'dobrze' : 'źle'));
  const tekst = (await spr.textContent()).trim();
  const gotowy = (await spr.getAttribute('data-tryb')) === 'dalej' && (await spr.isVisible()) && (await spr.isEnabled());
  if (!gotowy || !['Dalej', 'Zakończ'].includes(tekst)) porazka(`po sprawdzeniu brak aktywnego przycisku „Dalej” (jest: „${tekst}”)`);
  return { wynik, tekst };
}

// Lekcja z samych fiszek (początek angielskiego): zamyka ją i otwiera kolejne dostępne węzły ścieżki,
// aż pierwsze ćwiczenie nie jest fiszką. Zwraca, gdzie jest ćwiczenie z „Nie wiem”.
async function wezelBezFiszki(page) {
  await zamknijLekcje(page);
  const wezly = page.locator('[data-wezel]:not(.is-locked)');
  const ile = Math.min(await wezly.count(), MAKS_PROB + 1);
  for (let i = 1; i < ile; i++) {
    await krok(`nie da się otworzyć ${i + 1}. węzła ścieżki`, () => wezly.nth(i).click());
    await krok(`po kliknięciu ${i + 1}. węzła nie pojawiło się okno lekcji`, () => page.locator('.jz-lekcja').waitFor({ state: 'visible' }));
    await przejdzKartyNowe(page);
    if (!(await page.locator('.jz-lekcja .jz-cw .jz-fk').count())) return `w pierwszym ćwiczeniu ${i + 1}. węzła`;
    await zamknijLekcje(page);
  }
  return porazka(`w ${ile} pierwszych węzłach ścieżki są same fiszki (bez „Nie wiem”)`);
}

async function nieWiemWDrugimCwiczeniu(page) {
  const spr = page.locator('.jz-lekcja .jz-spr');
  await page.waitForTimeout(BLOKADA_DALEJ_MS);
  await krok('nie da się przejść do drugiego ćwiczenia przyciskiem „Dalej”', () => spr.click());
  await krok('po „Dalej” lekcja nie przeszła do drugiego ćwiczenia (.jz-spr dalej w trybie „Dalej”)',
    () => page.waitForFunction(() => document.querySelector('.jz-lekcja .jz-spr')?.dataset.tryb !== 'dalej'));
  await krok('po „Dalej” nie pojawiło się drugie ćwiczenie (.jz-cw)', () => page.locator('.jz-lekcja .jz-cw').waitFor({ state: 'visible' }));
  await wsteczWTrakcie(page);
  const gdzie = (await page.locator('.jz-lekcja .jz-cw .jz-fk').count()) ? await wezelBezFiszki(page) : 'w drugim ćwiczeniu';
  const nieWiem = page.locator('.jz-lekcja .jz-nie-wiem');
  await krok(`${gdzie} nie ma przycisku „Nie wiem” (.jz-nie-wiem)`, () => nieWiem.waitFor({ state: 'visible' }));
  await krok('nie da się kliknąć „Nie wiem”', () => nieWiem.click());
  await krok('po „Nie wiem” nie pojawił się wynik .jz-l-dol.is-pokazane',
    () => page.locator('.jz-lekcja .jz-l-dol.is-pokazane').waitFor({ state: 'visible' }));
  const klasy = await page.$eval('.jz-lekcja .jz-l-dol', (el) => el.className);
  if (/\bis-(ok|bad)\b/.test(klasy)) porazka(`po „Nie wiem” wynik ma klasę ok/bad zamiast samej is-pokazane („${klasy}”)`);
  const tekst = (await spr.textContent()).trim();
  const gotowy = (await spr.getAttribute('data-tryb')) === 'dalej' && (await spr.isVisible()) && (await spr.isEnabled());
  if (!gotowy || !['Dalej', 'Zakończ'].includes(tekst)) porazka(`po „Nie wiem” brak aktywnego przycisku „Dalej” (jest: „${tekst}”)`);
  if (await nieWiem.isVisible()) porazka('po „Nie wiem” przycisk „Nie wiem” powinien zniknąć');
  return { tekstNieWiem: tekst, gdzie };
}

async function przebieg(page, origin) {
  const odp = await krok(`nie da się otworzyć /${STRONA}`, () => page.goto(`${origin}/${STRONA}`, { waitUntil: 'load' }));
  if (!odp || odp.status() >= 400) porazka(`/${STRONA} zwraca status ${odp ? odp.status() : 'brak odpowiedzi'}`);
  await krok('silnik kursu nie wystartował (brak klasy jz-js na <html>)', () => page.locator('html.jz-js').waitFor({ state: 'attached' }));
  const adres = await wsteczNaPoczatku(page);
  const { proba, kartyNowe } = await znajdzCwiczenieZOpcjami(page);
  const { wynik, tekst } = await rozwiazCwiczenieZOpcjami(page);
  const { tekstNieWiem, gdzie } = await nieWiemWDrugimCwiczeniu(page);
  await zamknijLekcje(page);
  if (bledyStrony.length) porazka(`strona zgłosiła błędy (${bledyStrony.length})`);
  return { adres, proba, kartyNowe, wynik, tekst, tekstNieWiem, gdzie };
}

async function main() {
  const distDir = path.resolve(process.argv[2] || 'dist');
  if (!fs.existsSync(path.join(distDir, STRONA))) porazka(`brak ${STRONA} w ${distDir} (najpierw npm run build)`);
  const { chromium } = wczytajPlaywright();
  const server = await startSerwera(distDir);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await krok('nie da się uruchomić Chromium (zainstaluj: playwright install chromium)', () => chromium.launch());
  try {
    return await przebieg(await nowaStrona(browser, origin), origin);
  } finally {
    await browser.close();
    server.close();
  }
}

main().then((r) => {
  console.log(`OK: ${STRONA}: „wstecz” na początku lekcji (${r.adres}) zamyka ją i zdejmuje adres; `
    + `okno lekcji ma position: fixed, kart „Nowe”: ${r.kartyNowe}, ćwiczenie z jednym wyborem albo fiszka `
    + `w ${r.proba}. otwarciu, odpowiedź od razu (bez „Sprawdź”): ${r.wynik}, przycisk „${r.tekst}”; `
    + `„wstecz” po „Dalej” pyta „Przerwać lekcję?”, a lekcja zostaje; `
    + `${r.gdzie} „Nie wiem” pokazuje odpowiedź (is-pokazane), przycisk „${r.tekstNieWiem}”; lekcja zamknięta. Brak błędów JS.`);
}).catch((e) => {
  console.log(`::error::${STRONA}: test dymny nie przeszedł: ${e.message}`);
  for (const b of bledyStrony) console.log(`::error::${STRONA}: ${b}`);
  process.exit(1);
});
