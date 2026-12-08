// Godziny po hiszpańsku: zapis słowny, warianty do sprawdzania i tarcza zegara (SVG jako tekst).
// Bez DOM, więc działa w przeglądarce (silnik, strona /hiszpanski-zegar.html), w danych kursu przy buildzie
// i w testach (narzedzia/jezyki-check/godziny.test.mjs).
// Zasady jak w Hiszpanii i na zajęciach: do 30 minut „y” (son las tres y diez), od 31 „menos” do następnej
// godziny (son las cuatro menos veinte), 15 = cuarto, 30 = media, pierwsza godzina w liczbie pojedynczej (es la una).

const N = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince',
  'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco',
  'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve', 'treinta'];
const DZIESIATKI = { 3: 'treinta', 4: 'cuarenta', 5: 'cincuenta' };

/** Liczba 0–59 słownie (31 = treinta y uno). */
export function liczba(n) {
  if (n <= 30) return N[n];
  const d = Math.floor(n / 10), j = n % 10;
  return j ? `${DZIESIATKI[d]} y ${N[j]}` : DZIESIATKI[d];
}

const nazwaGodziny = (h12) => (h12 === 1 ? 'una' : N[h12]);
const h12 = (h) => (h % 12 === 0 ? 12 : h % 12);

/** Pora dnia do godziny 0–23 (umownie: madrugada 1–5, mañana 6–11, mediodía 12, tarde 13–20, noche 21–24). */
export function pora(h) {
  h = ((h % 24) + 24) % 24;
  if (h >= 1 && h <= 5) return 'de la madrugada';
  if (h >= 6 && h <= 11) return 'de la mañana';
  if (h === 12) return 'del mediodía';
  if (h >= 13 && h <= 20) return 'de la tarde';
  return 'de la noche';
}

// Granice pór dnia są umowne: na styku przyjmujemy obie (20:30 = de la tarde albo de la noche).
const PORA_TEZ = { 0: 'de la madrugada', 6: 'de la madrugada', 13: 'del mediodía', 14: 'del mediodía', 20: 'de la noche', 21: 'de la tarde' };
/** Pory dnia, które przyjmujemy przy godzinie h (0–23). */
export function pory(h) {
  h = ((h % 24) + 24) % 24;
  return PORA_TEZ[h] ? [pora(h), PORA_TEZ[h]] : [pora(h)];
}

/** Rdzeń bez „son/es”: { art: 'la'|'las', rdzen: 'las tres y cuarto' } dla h 0–23, m 0–59. */
function rdzen(h, m) {
  const menos = m > 30;
  const g = h12(menos ? h + 1 : h);
  const art = g === 1 ? 'la' : 'las';
  const mm = menos ? 60 - m : m;
  let min = '';
  if (mm === 15) min = 'cuarto';
  else if (mm === 30) min = 'media';
  else if (mm === 1) min = 'un minuto';
  else if (mm) min = N[mm];
  const rd = `${art} ${nazwaGodziny(g)}${min ? ` ${menos ? 'menos' : 'y'} ${min}` : ''}`;
  return { art, rdzen: rd };
}

/**
 * Wszystko o jednej godzinie.
 * @param {number} h 0–23
 * @param {number} m 0–59
 * @returns {{ jest: string, a: string, rdzen: string, pora: string, cyfrowo: string, formalnie: string }}
 *   jest: „Son las tres y cuarto” · a: „a las tres y cuarto” · formalnie: „las quince quince” (rozkłady, 24 h)
 */
export function godzina(h, m) {
  const { art, rdzen: rd } = rdzen(h, m);
  const jest = `${art === 'la' ? 'Es' : 'Son'} ${rd}`;
  const hh = ((h % 24) + 24) % 24;
  // godziny są rodzaju żeńskiego: la una, las veintiuna; minuty 1–9 jak na rozkładzie: las siete cero cinco
  const g24 = hh === 1 ? 'una' : hh === 21 ? 'veintiuna' : liczba(hh);
  const formalnie = `${hh === 1 ? 'la' : 'las'} ${g24}${m ? ` ${m < 10 ? 'cero ' : ''}${liczba(m)}` : ''}`;
  return { jest, a: `a ${rd}`, rdzen: rd, pora: pora(h), cyfrowo: `${hh}:${String(m).padStart(2, '0')}`, formalnie };
}

/**
 * Akceptowane odpowiedzi na „¿Qué hora es?” (z tarczy: 12 godzin, więc pora dnia jest dowolna, ale niewymagana).
 * Przyjmuje: z „son/es” i bez, „en punto” przy pełnej godzinie, „y uno” przy 1 minucie, porę dnia pasującą
 * do h albo h+12. Celowo NIE przyjmuje „y quince / y treinta / y cuarenta” (Ameryka Łacińska) — na zajęciach
 * obowiązuje cuarto, media i menos.
 */
export function warianty(h, m, { zPora = true } = {}) {
  const { art, rdzen: rd } = rdzen(h, m);
  const czas = art === 'la' ? 'es' : 'son';
  const rdzenie = [rd];
  if (m === 0) rdzenie.push(`${rd} en punto`);
  if (m === 1 || m === 59) rdzenie.push(rd.replace('un minuto', 'uno'));
  const pp = zPora ? [...new Set([...pory(h), ...pory(h + 12)])] : [];
  const out = [];
  for (const r of rdzenie) {
    out.push(`${czas} ${r}`, r);
    for (const p of pp) out.push(`${czas} ${r} ${p}`, `${r} ${p}`);
  }
  return [...new Set(out)];
}

/** Akceptowane odpowiedzi na „¿A qué hora…?” dla godziny 0–23: „a las seis y cuarto (de la tarde)” albo 24 h. */
export function wariantyA(h, m) {
  const g = godzina(h, m);
  const out = [g.a, ...pory(h).map((p) => `${g.a} ${p}`), `a ${g.formalnie}`];
  if (m === 0) out.push(`${g.a} en punto`, ...pory(h).map((p) => `${g.a} en punto ${p}`));
  // „las dieciocho y quince”, „las dieciocho y treinta y cinco” — też spotykane w mowie
  if (m >= 10) out.push(`a ${g.formalnie.replace(/ (\S+(?: y \S+)?)$/, ' y $1')}`);
  return [...new Set(out)];
}

/**
 * Tarcza zegara jako tekst SVG (viewBox 0 0 200 200). Wskazówki mają klasy jz-zg-h / jz-zg-m, żeby strona
 * z interaktywnym zegarem mogła je obracać przez `transform`.
 */
export function tarcza(h, m, { etykieta } = {}) {
  const kreski = [];
  for (let i = 0; i < 60; i++) {
    const duza = i % 5 === 0;
    const a = (i * 6 * Math.PI) / 180;
    const r1 = duza ? 80 : 85, r2 = 90;
    const f = (r, fn) => (100 + r * fn(a)).toFixed(1);
    kreski.push(`<line x1="${f(r1, Math.sin)}" y1="${(100 - r1 * Math.cos(a)).toFixed(1)}" x2="${f(r2, Math.sin)}" y2="${(100 - r2 * Math.cos(a)).toFixed(1)}" class="${duza ? 'jz-zg-k5' : 'jz-zg-k1'}"/>`);
  }
  const cyfry = [];
  for (let i = 1; i <= 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    cyfry.push(`<text x="${(100 + 66 * Math.sin(a)).toFixed(1)}" y="${(100 - 66 * Math.cos(a)).toFixed(1)}" class="jz-zg-c">${i}</text>`);
  }
  const kh = ((h % 12) + m / 60) * 30;
  const km = m * 6;
  const opis = etykieta || `Zegar: wskazówka godzinowa przy ${h12(h)}, minutowa na ${m} minucie`;
  return `<svg class="jz-zegar" viewBox="0 0 200 200" role="img" aria-label="${opis}">`
    + '<circle cx="100" cy="100" r="96" class="jz-zg-tlo"/>'
    + kreski.join('') + cyfry.join('')
    + `<g class="jz-zg-h" style="transform:rotate(${kh}deg)"><line x1="100" y1="112" x2="100" y2="52"/></g>`
    + `<g class="jz-zg-m" style="transform:rotate(${km}deg)"><line x1="100" y1="116" x2="100" y2="22"/></g>`
    + '<circle cx="100" cy="100" r="5" class="jz-zg-os"/></svg>';
}
