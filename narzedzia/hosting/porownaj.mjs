// Porównanie zachowania żywej strony z założonym zachowaniem nowego hostingu.
// Użycie (z korzenia repo): node narzedzia/hosting/porownaj.mjs <baza> [--domena]
// Przykład: node narzedzia/hosting/porownaj.mjs https://unicorner-strona.unicorner.workers.dev
import { pathToFileURL } from 'node:url';

const CZAS_ZAPYTANIA_MS = 20_000;
const STRONA_404 = /Tej strony tu nie ma/;
const CACHE_ROK_IMMUTABLE = /^(?=.*(?:^|,\s*)max-age=31536000(?:\s*,|$))(?=.*\bimmutable\b)/;
const CACHE_MIESIAC = /(?:^|,\s*)max-age=2592000(?:\s*,|$)/;
const NAGLOWKI_BEZPIECZENSTWA = {
  'content-security-policy': /^frame-ancestors 'self'$/,
  'x-content-type-options': /^nosniff$/,
  'referrer-policy': /^strict-origin-when-cross-origin$/,
  'permissions-policy': /^geolocation=\(\), microphone=\(\), payment=\(\), usb=\(\)$/,
};

// Pierwsza strona .html z sitemapy, której ścieżka zawiera wielką literę (albo undefined).
export function stronaZWielkaLitera(sciezkiHtml) {
  return sciezkiHtml.find((s) => s.endsWith('.html') && /[A-Z]/.test(s));
}

// sciezkiHtml: ścieżki z sitemapy (bez https://unicorner.pl). Zwraca listę oczekiwań.
export function oczekiwania(sciezkiHtml, { domena, zasobAstro, zasobPdfjs, workersDev } = {}) {
  const o = [];
  const strony = sciezkiHtml.filter((s) => s.endsWith('.html'));
  for (const s of strony) {
    const bez = s.slice(0, -'.html'.length);
    o.push({ sciezka: s, status: 200 });
    o.push({ sciezka: bez, status: 301, lokalizacja: s });
    o.push({ sciezka: `${s}/`, status: 404, tresc: STRONA_404 });
  }
  if (strony.length > 0) {
    const bez = strony[0].slice(0, -'.html'.length);
    o.push({ sciezka: `${bez}/`, status: 404, tresc: STRONA_404 });
    o.push({ sciezka: `${bez}?x=1`, status: 301, lokalizacja: `${strony[0]}?x=1` });
    o.push({ sciezka: `${strony[0]}?x=1`, status: 200 });
  }
  const zWielka = stronaZWielkaLitera(sciezkiHtml);
  if (zWielka) o.push({ sciezka: zWielka.toLowerCase(), status: 404, tresc: STRONA_404 });
  o.push({ sciezka: '/', status: 200, ...(workersDev ? { naglowki: { 'x-robots-tag': /noindex/ } } : {}) });
  o.push({ sciezka: '/index.html', status: 200 });
  o.push({ sciezka: '/404.html', status: 200 });
  o.push({ sciezka: '/index', status: 301, lokalizacja: '/' });
  o.push({ sciezka: '/_astro/nie-ma-takiego-pliku.js', status: 404, tresc: STRONA_404 });
  o.push({ sciezka: '/matematyka/', status: 404, tresc: STRONA_404 });
  o.push({ sciezka: '/matematyka/index.html', status: 404, tresc: STRONA_404 });
  o.push({ sciezka: '/nie-ma-takiej-strony', status: 404, tresc: STRONA_404 });
  o.push({ sciezka: '/sitemap.xml', status: 200 });
  o.push({ sciezka: '/robots.txt', status: 200 });
  if (zasobAstro) {
    o.push({ sciezka: zasobAstro, status: 200, naglowki: { 'cache-control': CACHE_ROK_IMMUTABLE } });
  }
  if (zasobPdfjs) {
    o.push({ sciezka: zasobPdfjs, status: 200, naglowki: { 'cache-control': CACHE_ROK_IMMUTABLE } });
  }
  o.push({ sciezka: '/fonts/fonty.css', status: 200, naglowki: { 'cache-control': CACHE_MIESIAC } });
  if (domena) {
    o.push({ baza: 'https://www.unicorner.pl', sciezka: '/regulamin.html', status: 301, lokalizacja: 'https://unicorner.pl/regulamin.html' });
    o.push({ baza: 'http://unicorner.pl', sciezka: '/', status: 301, lokalizacja: 'https://unicorner.pl/' });
    o.push({ baza: 'http://www.unicorner.pl', sciezka: '/regulamin.html', status: 301, lokalizacja: 'https://unicorner.pl/regulamin.html' });
    o.push({ sciezka: '/', status: 200, naglowki: NAGLOWKI_BEZPIECZENSTWA });
    o.push({ sciezka: '/nie-ma-takiej-strony', status: 404, naglowki: NAGLOWKI_BEZPIECZENSTWA });
    if (strony.length > 0) {
      o.push({
        sciezka: strony[0].slice(0, -'.html'.length), status: 301, lokalizacja: strony[0],
        naglowki: NAGLOWKI_BEZPIECZENSTWA,
      });
    }
  }
  return o;
}

// Zwraca null, gdy odpowiedź jest zgodna z oczekiwaniem, inaczej opis różnicy.
export function ocen(oczekiwanie, odpowiedz, bazaZadania) {
  const adres = new URL(oczekiwanie.sciezka, `${oczekiwanie.baza ?? bazaZadania}/`).href;
  const roznice = [];
  if (odpowiedz.status !== oczekiwanie.status) roznice.push(`status ${odpowiedz.status}, oczekiwano ${oczekiwanie.status}`);
  if (oczekiwanie.lokalizacja !== undefined) {
    const chciano = new URL(oczekiwanie.lokalizacja, adres).href;
    const jest = odpowiedz.location ? new URL(odpowiedz.location, adres).href : null;
    if (jest !== chciano) roznice.push(`Location ${jest ?? 'brak'}, oczekiwano ${chciano}`);
  }
  for (const [nazwa, wzor] of Object.entries(oczekiwanie.naglowki ?? {})) {
    const wartosc = odpowiedz.headers[nazwa];
    if (wartosc === undefined || !wzor.test(wartosc)) roznice.push(`nagłówek ${nazwa}: ${wartosc ?? 'brak'}, oczekiwano ${wzor}`);
  }
  if (oczekiwanie.tresc && !oczekiwanie.tresc.test(odpowiedz.body)) roznice.push(`treść bez ${oczekiwanie.tresc}`);
  return roznice.length ? roznice.join('; ') : null;
}

function opisOczekiwania(o) {
  const czesci = [String(o.status)];
  if (o.lokalizacja !== undefined) czesci.push(`-> ${o.lokalizacja}`);
  for (const [n, w] of Object.entries(o.naglowki ?? {})) czesci.push(`${n} ${w}`);
  if (o.tresc) czesci.push(`treść ${o.tresc}`);
  return czesci.join(' ');
}

async function pobierz(adres, czytajTresc = false) {
  const r = await fetch(adres, { redirect: 'manual', signal: AbortSignal.timeout(CZAS_ZAPYTANIA_MS) });
  const wynik = {
    status: r.status,
    location: r.headers.get('location'),
    headers: Object.fromEntries(r.headers.entries()),
    body: czytajTresc ? await r.text() : '',
  };
  if (!czytajTresc) await r.body?.cancel();
  return wynik;
}

async function main() {
  const argumenty = process.argv.slice(2);
  const domena = argumenty.includes('--domena');
  const baza = argumenty.find((a) => !a.startsWith('--'))?.replace(/\/+$/, '');
  if (!baza) {
    console.error('Użycie: node narzedzia/hosting/porownaj.mjs <baza> [--domena]');
    process.exit(2);
  }

  let sciezki;
  let zasobAstro;
  let zasobPdfjs;
  try {
    const sitemap = await pobierz(`${baza}/sitemap.xml`, true);
    if (sitemap.status !== 200) throw new Error(`${baza}/sitemap.xml zwraca status ${sitemap.status}`);
    sciezki = [...sitemap.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    const glowna = await pobierz(`${baza}/`, true);
    zasobAstro = glowna.body.match(/(?:src|href)=["'](\/_astro\/[^"']+)["']/)?.[1];
    const generator = await pobierz(`${baza}/generator.html`, true);
    const katalogPdfjs = generator.body.match(/\/pdfjs\/[^/"'\s]+\/wasm\//)?.[0];
    if (katalogPdfjs) zasobPdfjs = `${katalogPdfjs}jbig2.wasm`;
  } catch (e) {
    console.log(`porownaj: BŁĄD: nie udało się pobrać danych wyjściowych: ${e.message}`);
    process.exitCode = 1;
    return;
  }
  if (!zasobAstro) console.log('Uwaga: brak odwołania do /_astro/ na stronie głównej, pomijam sprawdzenie cache /_astro/.');
  if (!zasobPdfjs) console.log('Uwaga: brak odwołania do /pdfjs/<wersja>/wasm/ w generator.html, pomijam sprawdzenie cache /pdfjs/.');
  if (!stronaZWielkaLitera(sciezki)) console.log('Uwaga: w sitemapie nie ma ścieżki z wielką literą, pomijam sprawdzenie wielkości liter.');
  const workersDev = new URL(baza).hostname.endsWith('.workers.dev');

  let ok = 0;
  let blad = 0;
  for (const o of oczekiwania(sciezki, { domena, zasobAstro, zasobPdfjs, workersDev })) {
    const bazaZadania = o.baza ?? baza;
    const adres = `${bazaZadania}${o.sciezka}`;
    let wynik;
    let jest;
    try {
      const odpowiedz = await pobierz(adres, Boolean(o.tresc));
      wynik = ocen(o, odpowiedz, baza);
      jest = `${odpowiedz.status}${odpowiedz.location ? ` -> ${odpowiedz.location}` : ''}`;
    } catch (e) {
      wynik = `błąd żądania: ${e.name === 'TimeoutError' ? `przekroczono ${CZAS_ZAPYTANIA_MS} ms` : e.message}`;
      jest = 'brak odpowiedzi';
    }
    if (wynik === null) ok++; else blad++;
    const gdzie = o.baza ? `${o.baza}${o.sciezka}` : o.sciezka;
    console.log(`${gdzie} | ${opisOczekiwania(o)} | ${wynik ?? jest} | ${wynik === null ? 'OK' : 'BŁĄD'}`);
  }
  console.log(`porownaj: ${ok} OK, ${blad} BŁĄD`);
  if (blad > 0) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e); process.exit(2); });
}
