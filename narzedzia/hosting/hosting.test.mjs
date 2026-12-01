import { test } from 'node:test';
import assert from 'node:assert/strict';
import { regulyPrzekierowan } from '../../src/lib/hosting-reguly.mjs';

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
