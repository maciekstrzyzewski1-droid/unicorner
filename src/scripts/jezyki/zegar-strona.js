// Interaktywny zegar po hiszpańsku (/hiszpanski-zegar.html): przeciąganie wskazówek palcem albo myszą,
// godzina słownie na żywo i dwa ćwiczenia: „Odczytaj” (wpisz, co pokazuje tarcza) i „Ustaw” (ustaw wskazówki).
// Zapis słowny i warianty: godziny.js (te same co w lekcjach sekcji 3), porównanie odpowiedzi: porownanie.js.
import { godzina, warianty } from './godziny.js';
import { porownaj } from './porownanie.js';
import { mow, mowa, ustawJezyk } from './mowa.js';

ustawJezyk('es-ES');
const $ = (s) => document.querySelector(s);
const svg = $('#zg .jz-zegar');
const wsH = svg.querySelector('.jz-zg-h');
const wsM = svg.querySelector('.jz-zg-m');
const DOBA = 24 * 60;

let t = 10 * 60 + 10;          // minuty od północy (0–1439)
let krok = 5;                   // skok minutowej: 5 albo 1
let tryb = 'zegar';             // zegar | odczytaj | ustaw
let cel = null;                 // zadana godzina w trybach ćwiczeń
let wynik = { ok: 0, razem: 0 };

const hm = (x) => [Math.floor(x / 60) % 24, x % 60];
const los = () => {
  const ile = DOBA / krok;
  let x;
  do { x = Math.floor(Math.random() * ile) * krok; } while (cel !== null && x % 720 === cel % 720);
  return x;
};

function rysuj() {
  const [h, m] = hm(t);
  wsH.style.transform = `rotate(${((h % 12) + m / 60) * 30}deg)`;
  wsM.style.transform = `rotate(${m * 6}deg)`;
  svg.setAttribute('aria-valuenow', String(t));
  svg.setAttribute('aria-valuetext', tryb === 'odczytaj' ? 'zegar do odczytania' : godzina(h, m).jest);
  if (tryb !== 'zegar') return;
  const g = godzina(h, m);
  $('#zg-jest').textContent = `${g.jest}.`;
  $('#zg-pora').textContent = g.pora;
  $('#zg-cyfr').textContent = g.cyfrowo;
  $('#zg-a').textContent = $('#zg-a2').textContent = `${g.a.charAt(0).toUpperCase()}${g.a.slice(1)} ${g.pora}.`;
  $('#zg-form').textContent = `a ${g.formalnie}`;
}

function ustaw(x) {
  t = ((Math.round(x) % DOBA) + DOBA) % DOBA;
  rysuj();
}

// ── przeciąganie ──
const kat = (e) => {
  const r = svg.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  return { a: (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360, r: Math.hypot(dx, dy) / (r.width / 2) };
};
const roznica = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
let chwyt = null;   // 'h' | 'm'

function przesun(e) {
  const { a } = kat(e);
  const [h, m] = hm(t);
  if (chwyt === 'm') {
    let nowa = Math.round(a / 6 / krok) * krok % 60;
    let d = nowa - m;
    if (d < -30) d += 60;
    if (d > 30) d -= 60;
    if (d) ustaw(t + d);
  } else {
    // godzinowa: pozycja na tarczy 12-godzinnej; przejście przez 12 zmienia połowę doby
    const stara = (h % 12) * 60 + m;
    let nowa = Math.round((a / 30) * 60 / krok) * krok % 720;
    let d = nowa - stara;
    if (d < -360) d += 720;
    if (d > 360) d -= 720;
    if (d) ustaw(t + d);
  }
}

svg.addEventListener('pointerdown', (e) => {
  if (tryb === 'odczytaj') return;
  const { a, r } = kat(e);
  if (r > 1.15) return;
  const [h, m] = hm(t);
  const dH = roznica(a, ((h % 12) + m / 60) * 30), dM = roznica(a, m * 6);
  // bliżej środka i blisko godzinowej → godzinowa; w pozostałych przypadkach minutowa (tę kręci się częściej)
  chwyt = dH + 8 < dM || (r < 0.55 && dH < dM) ? 'h' : 'm';
  svg.classList.add('is-ciagnie', chwyt === 'h' ? 'ciagnie-h' : 'ciagnie-m');
  svg.setPointerCapture(e.pointerId);
  e.preventDefault();
  przesun(e);
});
svg.addEventListener('pointermove', (e) => { if (chwyt) przesun(e); });
const pusc = () => { chwyt = null; svg.classList.remove('is-ciagnie', 'ciagnie-h', 'ciagnie-m'); };
svg.addEventListener('pointerup', pusc);
svg.addEventListener('pointercancel', pusc);
svg.addEventListener('keydown', (e) => {
  if (tryb === 'odczytaj') return;
  const k = { ArrowUp: krok, ArrowRight: krok, ArrowDown: -krok, ArrowLeft: -krok, PageUp: 60, PageDown: -60 }[e.key];
  if (k) { e.preventDefault(); ustaw(t + k); }
});

// ── przyciski ──
// data-krok: ± jeden skok minutowej (5 albo 1 min); data-plus: stała liczba minut (± godzina)
for (const b of document.querySelectorAll('[data-krok]')) b.addEventListener('click', () => ustaw(t + Number(b.dataset.krok) * krok));
for (const b of document.querySelectorAll('[data-plus]')) b.addEventListener('click', () => ustaw(t + Number(b.dataset.plus)));
$('#zg-krok').addEventListener('change', (e) => {
  krok = e.target.checked ? 1 : 5;
  for (const b of document.querySelectorAll('[data-krok]')) b.textContent = `${Number(b.dataset.krok) > 0 ? '+' : '−'}${krok} min`;
  if (tryb === 'zegar') ustaw(Math.round(t / krok) * krok);
});
$('#zg-los').addEventListener('click', () => ustaw(los()));
$('#zg-mow').hidden = !mowa;
$('#zg-mow').addEventListener('click', () => { const [h, m] = hm(t); mow(godzina(h, m).jest); });
$('#zg-cel-mow').hidden = !mowa;
$('#zg-cel-mow').addEventListener('click', () => { if (cel !== null) { const [h, m] = hm(cel); mow(godzina(h, m).jest); } });

// ── tryby ──
function licznik() { $('#zg-wynik').textContent = wynik.razem ? `Dobrze: ${wynik.ok} z ${wynik.razem}` : ''; }
function fb(tekst, ok) {
  const el = $('#zg-fb');
  el.hidden = false;
  el.className = `zg-fb ${ok ? 'is-ok' : 'is-zle'}`;
  el.innerHTML = tekst;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function nowe() {
  $('#zg-fb').hidden = true;
  $('#zg-dalej').hidden = true;
  $('#zg-spr').hidden = false;
  if (tryb === 'odczytaj') {
    cel = los();
    ustaw(cel);
    const pole = $('#zg-pole');
    pole.value = '';
    pole.disabled = false;
    pole.focus({ preventScroll: true });
  } else if (tryb === 'ustaw') {
    cel = los();
    const [h, m] = hm(cel);
    $('#zg-cel').textContent = `${godzina(h, m).jest}.`;
    ustaw(t);
  }
}

function sprawdz() {
  const [h, m] = hm(cel);
  const g = godzina(h, m);
  const h12 = g.cyfrowo.replace(/^(\d+)/, (x) => String(Number(x) % 12 || 12));
  const minuty = m === 0 ? 'pełna godzina' : m <= 30 ? 'do 30 minut → „y”' : 'po 30 minucie → „menos” i następna godzina';
  let ok;
  if (tryb === 'odczytaj') {
    const pole = $('#zg-pole');
    if (!pole.value.trim()) return;
    const w = porownaj(pole.value, warianty(h, m));
    ok = !!w;
    pole.disabled = true;
    fb(ok ? `✓ Dobrze! ${w === 'akcent' ? 'Uważaj na akcenty: ' : ''}<b lang="es">${esc(g.jest)}.</b>`
      : `✗ Zegar pokazuje <b>${h12}</b>: <b lang="es">${esc(g.jest)}.</b> (${minuty})`, ok);
  } else {
    ok = t % 720 === cel % 720;
    const [th, tm] = hm(t);
    fb(ok ? `✓ Dobrze! <b lang="es">${esc(g.jest)}</b> = ${h12}.`
      : `✗ Na zegarze jest <b lang="es">${esc(godzina(th, tm).jest)}</b>. Miało być ${h12} (${minuty}).`, ok);
    if (!ok) ustaw(cel);
  }
  wynik.razem++;
  if (ok) wynik.ok++;
  licznik();
  $('#zg-spr').hidden = true;
  $('#zg-dalej').hidden = false;
  $('#zg-dalej').focus({ preventScroll: true });
}

function przelacz(nowy) {
  tryb = nowy;
  cel = null;
  for (const b of document.querySelectorAll('[data-tryb]')) b.setAttribute('aria-selected', String(b.dataset.tryb === nowy));
  document.body.dataset.zgTryb = nowy;
  $('#zg-p-zegar').hidden = nowy !== 'zegar';
  $('#zg-p-cw').hidden = nowy === 'zegar';
  $('#zg-p-odcz').hidden = nowy !== 'odczytaj';
  $('#zg-p-ust').hidden = nowy !== 'ustaw';
  svg.setAttribute('tabindex', nowy === 'odczytaj' ? '-1' : '0');
  wynik = { ok: 0, razem: 0 };
  licznik();
  if (nowy === 'zegar') rysuj(); else nowe();
}
for (const b of document.querySelectorAll('[data-tryb]')) b.addEventListener('click', () => przelacz(b.dataset.tryb));
$('#zg-spr').addEventListener('click', sprawdz);
$('#zg-dalej').addEventListener('click', nowe);
$('#zg-pole').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!$('#zg-spr').hidden) sprawdz(); else nowe(); } });

przelacz('zegar');
