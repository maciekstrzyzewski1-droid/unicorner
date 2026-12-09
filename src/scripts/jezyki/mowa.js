import { h, $$, bezTagow } from './dom.js';

let JEZYK = '';
export const ustawJezyk = (kod) => { JEZYK = kod; };
export const jezyk = () => JEZYK;
export const mowa = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
const naIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Ikona głośnika (SVG, kolor z currentColor) zamiast emoji 🔊: emoji na iPhonie rysuje się jako duży kolorowy obrazek.
export const IKONA_GLOSU = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';

/**
 * iPhone (Safari 17+): sesja audio „playback”, żeby przełącznik wyciszenia nie wyciszał strony, tak jak nie wycisza
 * filmu na YouTube. Ustawiane dopiero przy stuknięciu „odsłuchaj”, nie przy wczytaniu, bo „playback” pauzuje muzykę
 * z innych aplikacji. Nie da się tego sprawdzić bez prawdziwego iPhone'a: jeśli WebKit nie przenosi tego na syntezę
 * mowy, przy wyciszonym telefonie dalej będzie cisza (wtedy zostaje wskazówka o przełączniku).
 */
function sesjaOdtwarzania() {
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch { /* starsza przeglądarka */ }
}

/**
 * Głos dla języka kursu. Na iPhonie nie wybieramy głosu ręcznie: lista getVoices() zawiera też głosy, których
 * telefon nie ma pobranych (wersje „rozszerzone”/„premium”), a wypowiedź z takim głosem przechodzi w ciszy.
 * Sam `lang` każe iOS wziąć domyślny, zainstalowany głos dla języka.
 */
function glosDla(lang) {
  if (naIOS()) return null;
  const wszystkie = window.speechSynthesis.getVoices();
  const n = (v) => (v.lang || '').replace('_', '-').toLowerCase();
  const dokladne = wszystkie.filter((v) => n(v) === lang.toLowerCase());
  const pasuje = dokladne.length ? dokladne : wszystkie.filter((v) => n(v).startsWith(lang.slice(0, 2).toLowerCase()));
  // Najpierw głos lokalny: działa bez sieci i od razu. Zdalny (localService: false) wysyła czytany tekst
  // (sam tekst kursu, nie dane ucznia) na serwer dostawcy przeglądarki, więc bierzemy go tylko, gdy lokalnego nie ma.
  return pasuje.find((v) => v.localService === true) || pasuje[0] || null;
}

/** Tekst z polskimi literami (ą, ć, ę, ł, ń, ś, ź, ż) to tłumaczenie, nie zdanie w języku kursu: nie czytamy go obcym głosem.
 *  Heurystyka: polskie słowo bez tych liter (np. „dobry”) przejdzie. */
export const poPolsku = (t) => /[ąćęłńśźż]/i.test(bezTagow(String(t)));

let grajacy = null;   // element, który teraz „mówi” (podświetlenie)
let numer = 0;        // kolejne wywołanie mow() przerywa poprzednie: poprzednie nie zgłasza wtedy błędu
const oznacz = (el, wl) => { if (el) el.classList.toggle('is-mowi', wl); };

/** Czyta tekst na głos. `el` (opcjonalny) dostaje klasę is-mowi na czas czytania.
 *  Obietnica: true = mowa ruszyła, false = nic nie zagrało, null = przerwane kolejnym stuknięciem. */
export function mow(tekst, el = null) {
  if (!mowa) return Promise.resolve(false);
  sesjaOdtwarzania();
  try {
    const ss = window.speechSynthesis;
    if (ss.speaking || ss.pending) ss.cancel();
    if (ss.paused) ss.resume();          // iOS potrafi zostawić syntezę w pauzie po przejściu w tło
    oznacz(grajacy, false);
    grajacy = el;
    const u = new SpeechSynthesisUtterance(bezTagow(tekst).replace(/\s+/g, ' ').trim());
    u.lang = jezyk();
    const glos = glosDla(jezyk());
    if (glos) u.voice = glos;
    u.rate = 0.9;
    const moj = ++numer;
    return new Promise((ok) => {
      let ruszyla = false;
      const koniec = () => { oznacz(el, false); if (grajacy === el) grajacy = null; };
      u.onstart = () => { ruszyla = true; oznacz(el, true); ok(true); };
      u.onend = koniec;
      u.onerror = () => { koniec(); if (!ruszyla) ok(moj === numer ? false : null); };
      ss.speak(u);
      // Bez onstart po 2,5 s: przeglądarka nic nie odtworzyła (brak głosu dla języka, zablokowana synteza).
      setTimeout(() => { if (!ruszyla) { koniec(); ok(moj === numer ? false : null); } }, 2500);
    });
  } catch { return Promise.resolve(false); }
}

// --- wskazówka, gdy nic nie słychać ---
let wskazowkaPokazana = false;
function pokazInfo(tresc) {
  const body = document.querySelector('.jz-lekcja .jz-l-body');
  if (!body) return;
  body.querySelector('.jz-glos-info')?.remove();
  const info = document.createElement('div');
  info.className = 'jz-glos-info';
  info.setAttribute('role', 'status');
  const tekst = document.createElement('span');
  tekst.textContent = tresc;
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'jz-glos-x';
  x.setAttribute('aria-label', 'Zamknij wskazówkę');
  x.textContent = '✕';
  x.addEventListener('click', () => info.remove());
  info.append(tekst, x);
  body.prepend(info);
}
/** Po stuknięciu „odsłuchaj”. Raz na wczytanie strony na iPhonie: przypomnienie o przełączniku wyciszenia.
 *  Zawsze, gdy synteza w ogóle nie ruszyła: wprost, że telefon nie ma głosu, i gdzie go pobrać. */
function poStuknieciu(obietnica) {
  obietnica.then((ruszyla) => {
    if (ruszyla === null) return;
    if (!ruszyla) {
      pokazInfo(naIOS()
        ? `Telefon nie odtworzył głosu. Sprawdź: Ustawienia → Dostępność → Zawartość mówiona → Głosy → ${jezyk().startsWith('es') ? 'hiszpański' : 'angielski'} (pobierz głos).`
        : 'Przeglądarka nie odtworzyła głosu. Sprawdź głośność albo spróbuj w innej przeglądarce.');
      return;
    }
    if (wskazowkaPokazana || !naIOS()) return;
    wskazowkaPokazana = true;
    pokazInfo("Nic nie słychać? Przestaw przełącznik wyciszenia z boku iPhone'a i podgłośnij.");
  });
}
/** Dla wywołań spoza tego pliku (przycisk „Odtwórz” w ćwiczeniu „Posłuchaj”). */
export function mowZKlikniecia(tekst, el = null) { poStuknieciu(mow(tekst, el)); }

/** Mały, płaski przycisk „odsłuchaj” (ikona bez ramki). */
export function przyciskMowy(tekst, cls = 'jz-mow') {
  const b = h('button', cls, IKONA_GLOSU);
  b.type = 'button';
  b.setAttribute('aria-label', 'Odsłuchaj: ' + bezTagow(tekst));
  b.addEventListener('click', (e) => { e.stopPropagation(); mowZKlikniecia(tekst, b); });
  return b;
}

/**
 * Fragmenty w języku kursu (span.es, span.obcy) same stają się „odsłuchaj”: stuknięcie w słowo czyta je na głos.
 * Bez osobnego przycisku przy każdym słowie, który zaśmiecał tekst. Fragmenty wewnątrz innego przycisku
 * (fiszka, opcja odpowiedzi) zostają bez zmian, żeby nie przejmować ich kliknięcia.
 */
export function ozywMowe(el) {
  if (!mowa) return;
  for (const s of $$('span.es, span.obcy', el)) {
    if (s.dataset.mow || s.closest('button, a, label')) continue;
    s.dataset.mow = '1';
    const tekst = s.textContent;
    s.classList.add('jz-mow-tekst');
    s.tabIndex = 0;
    s.setAttribute('role', 'button');
    s.setAttribute('aria-label', 'Odsłuchaj: ' + tekst);
    s.addEventListener('click', (e) => { e.stopPropagation(); mowZKlikniecia(tekst, s); });
    s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mowZKlikniecia(tekst, s); } });
  }
}
