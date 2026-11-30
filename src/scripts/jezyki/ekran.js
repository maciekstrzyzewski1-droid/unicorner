// Lekcja jako osobny ekran. Strona pod oknem lekcji stoi w miejscu: na iOS samo overflow: hidden
// nie wystarcza, więc body dostaje position: fixed. Lekcja ma też własny wpis w historii (#lekcja-<id>),
// dzięki czemu systemowe „wstecz” działa jak ✕. Tu tylko DOM i historia; o tym, co znaczy „wstecz”,
// decyduje silnik w funkcji przekazanej do wejdzDoLekcji().
//
// Przewijanie: póki trwa lekcja, wpis strony i wpis lekcji mają scrollRestoration = 'manual', a miejsce
// strony przywraca odblokujStrone(). Przeglądarka zapamiętałaby pod zablokowanym body pozycję 0
// i przy „wstecz” albo „dalej” przewinęłaby stronę na górę. Wpis lekcji pamięta też miejsce strony (y)
// na wypadek przeładowania.

const ADRES = '#lekcja-';
const STYLE_BLOKADY = ['position', 'top', 'left', 'right', 'width'];

let zablokowana = false;
let zapamietaneY = 0;
/** Lekcja z wpisem w historii: { id, naWstecz } albo null. */
let lekcja = null;
/** Trwa nasze history.back() z wyjdzZLekcji(): jego popstate nie jest „wstecz” ucznia. */
let wracamy = false;
/** Trwa nasze history.forward() po „wstecz” w trakcie lekcji: jego popstate tylko kończy powrót na wpis lekcji. */
let naprzod = false;
let nasluch = false;

const naszWpis = () => typeof history.state?.jzLekcja === 'string';
const wAdresie = () => location.hash.startsWith(ADRES) || naszWpis();
const stan = (id) => ({ jzLekcja: id, y: zablokowana ? zapamietaneY : window.scrollY });
// pushState/replaceState potrafią rzucić (SecurityError przy dziwnym adresie, limit wywołań). Wyjątek nie może
// zostawić zablokowanej strony ani zatrzymać start(): bez wpisu lekcja dalej działa, tylko „wstecz” jej nie zamyka.
const wpisz = (id) => {
  try {
    history.scrollRestoration = 'manual';   // wpis strony
    history.pushState(stan(id), '', ADRES + id);
    history.scrollRestoration = 'manual';   // wpis lekcji (nie każda przeglądarka przenosi tryb na nowy wpis)
  } catch {
    try { history.scrollRestoration = 'auto'; } catch { /* wpis strony zostaje w trybie, jaki miał */ }
  }
};
// pełny adres bez #: ścieżka typu //host/ podana jako względna wskazywałaby inny origin
const zdejmijZAdresu = () => {
  try { history.replaceState(null, '', location.href.split('#')[0]); } catch { /* adres zostaje z #lekcja-… */ }
};
// Po lekcji wpis strony znowu zwykły (przeładowanie, powrót z innej strony). Dopiero w następnym zadaniu,
// bo przeglądarka przywraca przewinięcie w tym samym zadaniu co popstate.
const zwyklyWpis = () => setTimeout(() => { if (!lekcja && !naszWpis()) history.scrollRestoration = 'auto'; }, 0);

/** Zamraża stronę pod lekcją. Przy lekcji otwartej zaraz po poprzedniej strona już stoi i zostaje w tym miejscu. */
export function zablokujStrone() {
  if (zablokowana) return;
  zablokowana = true;
  zapamietaneY = window.scrollY;
  Object.assign(document.body.style, { position: 'fixed', top: `${-zapamietaneY}px`, left: '0', right: '0', width: '100%' });
}

/** Zdejmuje blokadę i wraca w to samo miejsce strony, bez płynnego przewijania. */
export function odblokujStrone() {
  if (!zablokowana) return;
  zablokowana = false;
  for (const p of STYLE_BLOKADY) document.body.style.removeProperty(p);
  window.scrollTo({ top: zapamietaneY, left: 0, behavior: 'instant' });
}

function naPopstate() {
  if (naprzod) {
    naprzod = false;
    // „Przerwij” w czasie powrotu: lekcji już nie ma, więc teraz cofamy jej wpis
    if (!lekcja) { wracamy = true; history.back(); }
    return;
  }
  if (wracamy) {
    wracamy = false;
    // lekcję otwarto, zanim nasze back() się skończyło: wpis dostaje dopiero teraz (tuż po kliknięciu ucznia)
    if (lekcja) wpisz(lekcja.id); else zwyklyWpis();
    return;
  }
  if (!lekcja) {
    // „dalej” na wpis zamkniętej lekcji: lekcji nie otwieramy, strona zostaje w miejscu
    if (wAdresie()) { zdejmijZAdresu(); zwyklyWpis(); }
    return;
  }
  lekcja.naWstecz();
  // Lekcja dalej otwarta (pytanie „Przerwać lekcję?”): wracamy na jej istniejący wpis. forward(), nie pushState:
  // wpis dodany bez gestu ucznia Chrome oznacza do pominięcia i kolejne „wstecz” wyszłoby z kursu.
  if (lekcja && !naszWpis()) { naprzod = true; history.forward(); }
  else if (!lekcja) zwyklyWpis();
}

/**
 * Daje lekcji wpis w historii; „wstecz” woła naWstecz(). Lekcja otwarta zaraz po poprzedniej
 * („Powtórz”, „Następna lekcja”) przejmuje jej wpis przez replaceState, bez cofania historii.
 */
export function wejdzDoLekcji(id, naWstecz) {
  if (!nasluch) { window.addEventListener('popstate', naPopstate); nasluch = true; }
  const przejmuje = lekcja !== null && naszWpis();
  lekcja = { id, naWstecz };
  // forward() z „wstecz” poprzedniej lekcji nie dokończył się przed nową lekcją: jego popstate nie może zjeść
  // pierwszego „wstecz” nowej lekcji
  naprzod = false;
  if (wracamy) return;                 // wpis po popstate z naszego back()
  if (!przejmuje) { wpisz(id); return; }
  try { history.replaceState(stan(id), '', ADRES + id); } catch { /* wpis zostaje z id poprzedniej lekcji */ }
}

/** Lekcja się zamyka: „wstecz” przestaje do niej trafiać, a jej wpis znika z historii. */
export function wyjdzZLekcji() {
  lekcja = null;
  // po „wstecz” ucznia bieżący wpis nie jest już nasz; w czasie naszego back()/forward() cofnie popstate
  if (wracamy || naprzod || !naszWpis()) return;
  wracamy = true;
  history.back();
}

/**
 * Start strony z #lekcja-… w adresie (przeładowanie, link): lekcji nie otwieramy, adres wraca do strony,
 * a po przeładowaniu z otwartą lekcją strona wraca w miejsce sprzed lekcji (y z wpisu).
 */
export function wyczyscAdres() {
  if (!wAdresie()) return;
  const y = history.state?.y;
  zdejmijZAdresu();
  if (Number.isFinite(y) && y > 0) window.scrollTo({ top: y, left: 0, behavior: 'instant' });
  // tryb 'auto' dopiero po załadowaniu: inaczej przeglądarka przewinęłaby na pozycję zapisaną pod lekcją (0)
  if (document.readyState === 'complete') zwyklyWpis();
  else window.addEventListener('load', zwyklyWpis, { once: true });
}
