// Testy zapisu godzin po hiszpańsku (src/scripts/jezyki/godziny.js). Uruchom: node --test "narzedzia/jezyki-check/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { godzina, warianty, wariantyA, pora, liczba, tarcza } from '../../src/scripts/jezyki/godziny.js';
import { porownaj } from '../../src/scripts/jezyki/porownanie.js';

test('pełne godziny: es la una, son las dos', () => {
  assert.equal(godzina(1, 0).jest, 'Es la una');
  assert.equal(godzina(13, 0).jest, 'Es la una');
  assert.equal(godzina(2, 0).jest, 'Son las dos');
  assert.equal(godzina(0, 0).jest, 'Son las doce');
  assert.equal(godzina(12, 0).jest, 'Son las doce');
});

test('y cuarto, y media, y + minuty do 30', () => {
  assert.equal(godzina(3, 15).jest, 'Son las tres y cuarto');
  assert.equal(godzina(3, 30).jest, 'Son las tres y media');
  assert.equal(godzina(3, 25).jest, 'Son las tres y veinticinco');
  assert.equal(godzina(1, 10).jest, 'Es la una y diez');
  assert.equal(godzina(7, 1).jest, 'Son las siete y un minuto');
});

test('od 31 minuty: menos i następna godzina', () => {
  assert.equal(godzina(3, 40).jest, 'Son las cuatro menos veinte');
  assert.equal(godzina(3, 45).jest, 'Son las cuatro menos cuarto');
  assert.equal(godzina(12, 45).jest, 'Es la una menos cuarto');
  assert.equal(godzina(0, 50).jest, 'Es la una menos diez');
  assert.equal(godzina(11, 55).jest, 'Son las doce menos cinco');
  assert.equal(godzina(23, 35).jest, 'Son las doce menos veinticinco');
});

test('a las…, pora dnia, zapis 24 h', () => {
  const g = godzina(18, 15);
  assert.equal(g.a, 'a las seis y cuarto');
  assert.equal(g.pora, 'de la tarde');
  assert.equal(g.formalnie, 'las dieciocho quince');
  assert.equal(godzina(21, 0).formalnie, 'las veintiuna');
  assert.equal(godzina(1, 5).formalnie, 'la una cero cinco');
  assert.equal(pora(8), 'de la mañana');
  assert.equal(pora(23), 'de la noche');
  assert.equal(pora(3), 'de la madrugada');
  assert.equal(liczba(45), 'cuarenta y cinco');
});

test('warianty z tarczy: z „son” i bez, pora dnia z obu połówek doby, bez „y quince”', () => {
  const w = warianty(3, 15);
  for (const ok of ['Son las tres y cuarto.', 'las tres y cuarto', 'son las tres y cuarto de la tarde', 'Son las tres y cuarto de la madrugada']) {
    assert.ok(porownaj(ok, w), ok);
  }
  assert.equal(porownaj('son las tres y quince', w), null);
  assert.equal(porownaj('son las cuatro y cuarto', w), null);
  assert.equal(porownaj('son la una', warianty(1, 0)), null);
  assert.equal(porownaj('es la una en punto', warianty(1, 0)), 'ok');
  assert.equal(porownaj('son las dos menos diez', warianty(1, 50)), 'ok');
});

test('wariantyA: z porą dnia i bez, 24 h, granice pór dnia', () => {
  const w = wariantyA(20, 30);
  for (const ok of ['a las ocho y media', 'A las ocho y media de la tarde', 'a las ocho y media de la noche', 'a las veinte treinta', 'a las veinte y treinta']) {
    assert.ok(porownaj(ok, w), ok);
  }
  assert.equal(porownaj('a las ocho y media de la mañana', w), null);
  assert.equal(porownaj('a las seis y cuarto de la tarde', wariantyA(18, 15)), 'ok');
});

test('tarcza: wskazówki ustawione według godziny', () => {
  const s = tarcza(3, 30);
  assert.match(s, /jz-zg-h" style="transform:rotate\(105deg\)/);
  assert.match(s, /jz-zg-m" style="transform:rotate\(180deg\)/);
});
