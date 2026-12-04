import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ocena, tekstPokazane } from '../../src/scripts/jezyki/punktacja.js';
const ZERO = { doBledow: false, usunZBledow: false, powtorz: false, etapZly: false };

test('ocena: dobra bez podpowiedzi', () => {
  assert.deepEqual(ocena({ wynik: 'ok', proba: 0, combo: 4, typ: 'lekcja' }), { ...ZERO, combo: 5, xp: 3, pierwszaDobra: true });
  assert.equal(ocena({ wynik: 'ok', proba: 1, combo: 0, typ: 'lekcja' }).pierwszaDobra, false);
  assert.equal(ocena({ wynik: 'ok', proba: 0, combo: 0, typ: 'bledy' }).usunZBledow, true);
});
test('ocena: dobra z podpowiedzią daje XP, ale nie combo ani „za pierwszym razem”', () => {
  assert.deepEqual(ocena({ wynik: 'ok', zPodpowiedzia: true, proba: 0, combo: 4, typ: 'lekcja' }), { ...ZERO, combo: 4, xp: 1, pierwszaDobra: false });
});
test('ocena: zła odpowiedź i „Nie wiem” liczą się tak samo', () => {
  for (const wynik of ['zle', 'pokazane']) {
    assert.deepEqual(ocena({ wynik, proba: 0, combo: 7, typ: 'lekcja' }), { ...ZERO, combo: 0, xp: 0, pierwszaDobra: false, doBledow: true, powtorz: true });
    assert.equal(ocena({ wynik, proba: 1, combo: 0, typ: 'lekcja' }).powtorz, false);
    assert.deepEqual(ocena({ wynik, proba: 0, combo: 2, typ: 'boss' }), { ...ZERO, combo: 0, xp: 0, pierwszaDobra: false, doBledow: true, etapZly: true });
  }
});
test('ocena: fiszka „Jeszcze nie” nie karze: combo zostaje, fiszka wraca do 3 pokazań i trafia do błędów', () => {
  assert.deepEqual(ocena({ wynik: 'jeszcze', proba: 0, combo: 4, typ: 'lekcja' }), { ...ZERO, combo: 4, xp: 0, pierwszaDobra: false, doBledow: true, powtorz: true });
  assert.equal(ocena({ wynik: 'jeszcze', proba: 1, combo: 0, typ: 'lekcja' }).powtorz, true);
  assert.equal(ocena({ wynik: 'jeszcze', proba: 2, combo: 0, typ: 'lekcja' }).powtorz, false);
  assert.equal(ocena({ wynik: 'jeszcze', proba: 0, combo: 0, typ: 'boss' }).powtorz, false);
  assert.equal(ocena({ wynik: 'jeszcze', proba: 0, combo: 0, typ: 'boss' }).etapZly, true);
  // „Umiem” w kolejnym pokazaniu liczy się do gwiazdek
  assert.equal(ocena({ wynik: 'ok', fiszka: true, proba: 2, combo: 0, typ: 'lekcja' }).pierwszaDobra, true);
});
test('ocena: „Twoja wypowiedź” niczego nie zmienia', () => {
  assert.deepEqual(ocena({ wynik: 'neutral', proba: 0, combo: 3, typ: 'lekcja' }), { ...ZERO, combo: 3, xp: 0, pierwszaDobra: false });
});
test('ocena: nieznany wynik to błąd w kodzie, nie cicha zła odpowiedź', () => {
  assert.throws(() => ocena({ wynik: 'dobrze', proba: 0, combo: 0, typ: 'lekcja' }), TypeError);
});
test('tekstPokazane', () => {
  assert.equal(tekstPokazane({ typ: 'lekcja', powtorz: true }), 'Wróci jeszcze w tej lekcji i trafi do „Powtórz błędy”.');
  assert.equal(tekstPokazane({ typ: 'lekcja', powtorz: false }), 'Trafi do „Powtórz błędy”.');
  assert.equal(tekstPokazane({ typ: 'boss', powtorz: false }), 'W escape roomie liczy się jak błąd etapu.');
  // „Powtórz błędy”: ćwiczenie już jest na liście, więc zostaje na niej
  assert.equal(tekstPokazane({ typ: 'bledy', powtorz: true }), 'Wróci jeszcze w tej lekcji i zostaje w „Powtórz błędy”.');
  assert.equal(tekstPokazane({ typ: 'bledy', powtorz: false }), 'Zostaje w „Powtórz błędy”.');
  // powtórka sekcji liczy się jak zwykła lekcja
  assert.equal(tekstPokazane({ typ: 'powtorka', powtorz: true }), 'Wróci jeszcze w tej lekcji i trafi do „Powtórz błędy”.');
});
