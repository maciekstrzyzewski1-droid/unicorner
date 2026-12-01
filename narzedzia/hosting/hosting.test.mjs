import { test } from 'node:test';
import assert from 'node:assert/strict';
import { regulyPrzekierowan } from '../../src/lib/hosting-reguly.mjs';
import { sprawdzDist } from './sprawdz.mjs';
import { oczekiwania, ocen } from './porownaj.mjs';

test('regulyPrzekierowan: strony, katalogi, wielkie litery', () => {
  const r = regulyPrzekierowan(['index.html', '404.html', 'regulamin.html', 'matematyka/pochodne.html',
    'Statystyka_Navoica_Egzamin.html', 'sitemap.xml', 'reviews.json']).split('\n');
  assert.ok(r.includes('/ /index.html 200'));
  assert.ok(r.includes('/index / 301'));
  assert.ok(r.includes('/regulamin /regulamin.html 301'));
  assert.ok(r.includes('/matematyka/pochodne /matematyka/pochodne.html 301'));
  assert.ok(r.includes('/Statystyka_Navoica_Egzamin /Statystyka_Navoica_Egzamin.html 301'));
  assert.ok(!r.some((l) => l.startsWith('/404 ') || l.startsWith('/sitemap') || l.startsWith('/reviews')));
  assert.ok(!r.some((l) => /[:*]/.test(l.split(' ')[0])));   // bez reguł dynamicznych
});

test('regulyPrzekierowan: kolejność niezależna od wejścia', () => {
  assert.equal(regulyPrzekierowan(['b.html', 'a.html']), regulyPrzekierowan(['a.html', 'b.html']));
});

const ok = () => ({
  pliki: [{ sciezka: 'index.html', rozmiar: 10 }, { sciezka: '404.html', rozmiar: 10 }, { sciezka: 'a.html', rozmiar: 10 }],
  redirects: regulyPrzekierowan(['index.html', '404.html', 'a.html']), headers: '/_astro/*\n',
  wrangler: { name: 'unicorner-strona', assets: { directory: './dist', html_handling: 'none', not_found_handling: '404-page' } },
});
test('sprawdzDist: poprawny dist', () => assert.deepEqual(sprawdzDist(ok()), []));
test('sprawdzDist: brak _redirects albo nieaktualne reguły', () => {
  assert.equal(sprawdzDist({ ...ok(), redirects: null }).length, 1);
  assert.equal(sprawdzDist({ ...ok(), redirects: regulyPrzekierowan(['index.html']) }).length, 1);
});
test('sprawdzDist: znaki spoza ASCII w nazwie strony', () => {
  const d = ok(); d.pliki.push({ sciezka: 'zażółć.html', rozmiar: 1 }); d.redirects = regulyPrzekierowan(d.pliki.map((p) => p.sciezka));
  assert.equal(sprawdzDist(d).length, 1);
});
test('sprawdzDist: plik ponad 25 MiB', () => {
  const d = ok(); d.pliki.push({ sciezka: 'duzy.pdf', rozmiar: 26_214_401 });
  assert.equal(sprawdzDist(d).length, 1);
});
test('sprawdzDist: zła konfiguracja wranglera', () => {
  const d = ok(); d.wrangler.assets.html_handling = 'auto-trailing-slash';
  assert.equal(sprawdzDist(d).length, 1);
});
test('sprawdzDist: ponad 2000 reguł w _redirects', () => {
  const d = ok();
  for (let i = 0; i < 2001; i++) d.pliki.push({ sciezka: `s${i}.html`, rozmiar: 1 });
  d.redirects = regulyPrzekierowan(d.pliki.map((p) => p.sciezka));
  assert.equal(sprawdzDist(d).length, 1);
});

test('oczekiwania: podstawowe przypadki', () => {
  const o = oczekiwania(['/regulamin.html', '/matematyka/pochodne.html'], { domena: false });
  const znajdz = (s) => o.find((x) => x.sciezka === s && !x.baza);
  assert.equal(znajdz('/regulamin.html').status, 200);
  assert.deepEqual([znajdz('/regulamin').status, znajdz('/regulamin').lokalizacja], [301, '/regulamin.html']);
  assert.equal(znajdz('/regulamin?x=1').lokalizacja, '/regulamin.html?x=1');
  assert.equal(znajdz('/regulamin.html/').status, 404);
  assert.equal(znajdz('/index').lokalizacja, '/');
  assert.ok(!o.some((x) => x.baza));                      // bez --domena nie ma www/http
});
test('ocen: względne Location i zdublowany nagłówek', () => {
  const ex = { sciezka: '/regulamin', status: 301, lokalizacja: '/regulamin.html' };
  assert.equal(ocen(ex, { status: 301, location: 'https://x.dev/regulamin.html', headers: {}, body: '' }, 'https://x.dev'), null);
  assert.notEqual(ocen(ex, { status: 307, location: '/regulamin.html', headers: {}, body: '' }, 'https://x.dev'), null);
  const nag = { sciezka: '/', status: 200, naglowki: { 'x-content-type-options': /^nosniff$/ } };
  assert.notEqual(ocen(nag, { status: 200, location: null, headers: { 'x-content-type-options': 'nosniff, nosniff' }, body: '' }, 'https://unicorner.pl'), null);
});

test('oczekiwania: --domena dodaje www, http i nagłówki na /', () => {
  const o = oczekiwania(['/regulamin.html'], { domena: true });
  const www = o.find((x) => x.baza === 'https://www.unicorner.pl');
  assert.deepEqual([www.sciezka, www.status, www.lokalizacja], ['/regulamin.html', 301, 'https://unicorner.pl/regulamin.html']);
  const http = o.find((x) => x.baza === 'http://unicorner.pl');
  assert.deepEqual([http.sciezka, http.status, http.lokalizacja], ['/', 301, 'https://unicorner.pl/']);
  const glowna = o.find((x) => x.sciezka === '/' && x.naglowki);
  assert.deepEqual(Object.keys(glowna.naglowki).sort(),
    ['content-security-policy', 'permissions-policy', 'referrer-policy', 'x-content-type-options']);
});
test('oczekiwania: cache _astro i pdfjs tylko po podaniu zasobów', () => {
  const bez = oczekiwania(['/a.html'], { domena: false });
  assert.ok(!bez.some((x) => x.naglowki?.['cache-control'] && (x.sciezka.startsWith('/_astro/') || x.sciezka.startsWith('/pdfjs/'))));
  const z = oczekiwania(['/a.html'], { domena: false, zasobAstro: '/_astro/x.css', zasobPdfjs: '/pdfjs/1.0.0/wasm/jbig2.wasm' });
  for (const s of ['/_astro/x.css', '/pdfjs/1.0.0/wasm/jbig2.wasm']) {
    const e = z.find((x) => x.sciezka === s);
    assert.ok(e.naglowki['cache-control'].test('public, max-age=31536000, immutable'));
    assert.ok(!e.naglowki['cache-control'].test('max-age=14400'));
    assert.ok(!e.naglowki['cache-control'].test('max-age=315360000, immutable'));
  }
});
test('oczekiwania: strony 404 wymagają treści 404', () => {
  const o = oczekiwania(['/a.html'], { domena: false });
  for (const s of ['/a.html/', '/a/', '/matematyka/', '/matematyka/index.html', '/nie-ma-takiej-strony']) {
    const e = o.find((x) => x.sciezka === s);
    assert.equal(e.status, 404, s);
    assert.ok(e.tresc, s);
  }
});
test('ocen: status, query w Location i treść', () => {
  const odp = (r) => ({ status: 200, location: null, headers: {}, body: '', ...r });
  assert.notEqual(ocen({ sciezka: '/a', status: 200 }, odp({ status: 404 }), 'https://x.dev'), null);
  const ex = { sciezka: '/a?x=1', status: 301, lokalizacja: '/a.html?x=1' };
  assert.equal(ocen(ex, odp({ status: 301, location: '/a.html?x=1' }), 'https://x.dev'), null);
  assert.notEqual(ocen(ex, odp({ status: 301, location: '/a.html?x=2' }), 'https://x.dev'), null);
  const tr = { sciezka: '/z', status: 404, tresc: /Tej strony tu nie ma/ };
  assert.notEqual(ocen(tr, odp({ status: 404, body: 'inna' }), 'https://x.dev'), null);
  assert.equal(ocen(tr, odp({ status: 404, body: 'Tej strony tu nie ma' }), 'https://x.dev'), null);
});

test('sprawdzDist: assets.binding jest zabronione', () => {
  const d = ok(); d.wrangler.assets.binding = 'ASSETS';
  assert.equal(sprawdzDist(d).length, 1);
});
test('sprawdzDist: limit 100 reguł w _headers (komentarze i wcięcia się nie liczą)', () => {
  const zReguly = (n) => '# komentarz\n' + Array.from({ length: n }, (_, i) => `/s${i}/*\n  Cache-Control: x\n`).join('\n');
  const d = ok();
  d.headers = zReguly(101);
  assert.equal(sprawdzDist(d).length, 1);
  d.headers = zReguly(100);
  assert.deepEqual(sprawdzDist(d), []);
});

test('oczekiwania: index.html, 404.html, brakujący _astro, X.html?x=1', () => {
  const o = oczekiwania(['/regulamin.html'], { domena: false });
  const znajdz = (x) => o.find((e) => e.sciezka === x && !e.baza);
  assert.equal(znajdz('/index.html').status, 200);
  assert.equal(znajdz('/404.html').status, 200);
  const brak = znajdz('/_astro/nie-ma-takiego-pliku.js');
  assert.equal(brak.status, 404);
  assert.ok(brak.tresc);
  assert.equal(znajdz('/regulamin.html?x=1').status, 200);
});
test('oczekiwania: wielkość liter tylko gdy sitemapa ma ścieżkę z wielką literą', () => {
  const bez = oczekiwania(['/regulamin.html'], { domena: false });
  assert.ok(!bez.some((e) => e.sciezka === '/regulamin.html'.toLowerCase() && e.status === 404));
  const z = oczekiwania(['/a.html', '/Statystyka_Navoica_Egzamin.html'], { domena: false });
  const e = z.find((x) => x.sciezka === '/statystyka_navoica_egzamin.html');
  assert.equal(e.status, 404);
  assert.ok(e.tresc);
});
test('oczekiwania: --domena sprawdza http://www i nagłówki na 301 i 404', () => {
  const o = oczekiwania(['/regulamin.html'], { domena: true });
  const wwwHttp = o.find((x) => x.baza === 'http://www.unicorner.pl');
  assert.deepEqual([wwwHttp.sciezka, wwwHttp.status, wwwHttp.lokalizacja], ['/regulamin.html', 301, 'https://unicorner.pl/regulamin.html']);
  const klucze = (x) => Object.keys(x.naglowki ?? {}).sort();
  const oczekiwane = ['content-security-policy', 'permissions-policy', 'referrer-policy', 'x-content-type-options'];
  const na301 = o.find((x) => x.sciezka === '/regulamin' && x.naglowki);
  assert.equal(na301.status, 301);
  assert.deepEqual(klucze(na301), oczekiwane);
  const na404 = o.find((x) => x.sciezka === '/nie-ma-takiej-strony' && x.naglowki);
  assert.equal(na404.status, 404);
  assert.deepEqual(klucze(na404), oczekiwane);
});
test('oczekiwania: workers.dev wymaga noindex na /', () => {
  const z = oczekiwania(['/a.html'], { domena: false, workersDev: true });
  const e = z.find((x) => x.sciezka === '/' && x.naglowki);
  assert.ok(e.naglowki['x-robots-tag'].test('noindex'));
  assert.ok(!oczekiwania(['/a.html'], { domena: false }).some((x) => x.naglowki?.['x-robots-tag']));
});
