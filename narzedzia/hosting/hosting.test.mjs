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
