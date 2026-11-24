// Lekcja jako osobny ekran. Strona pod oknem lekcji stoi w miejscu: na iOS samo overflow: hidden
// nie wystarcza, więc body dostaje position: fixed. Lekcja ma też własny wpis w historii (#lekcja-<id>),
// dzięki czemu systemowe „wstecz” działa jak ✕. Tu tylko DOM i historia; o tym, co znaczy „wstecz”,
// decyduje silnik w funkcji przekazanej do wejdzDoLekcji().
//
// Przewijanie: póki trwa lekcja, wpis strony i wpis lekcji mają scrollRestoration = 'manual', a miejsce
// strony przywraca odblokujStrone(). Przeglądarka zapamiętałaby pod zablokowanym body pozycję 0
// i przy „wstecz” albo „dalej” przewinęłaby stronę na górę.

const ADRES = '#lekcja-';
const STYLE_BLOKADY = ['position', 'top', 'left', 'right', 'width'];

let zablokowana = false;
let zapamietaneY = 0;
/** Lekcja z wpisem w historii: { id, naWstecz } albo null. */
let lekcja = null;
/** Trwa nasze history.back() z wyjdzZLekcji(): jego popstate nie jest „wstecz” ucznia. */
let wracamy = false;
let nasluch = false;

const naszWpis = () => typeof history.state?.jzLekcja === 'string';
const wpisz = (id) => {
  history.scrollRestoration = 'manual';   // wpis strony
  history.pushState({ jzLekcja: id }, '', ADRES + id);
  history.scrollRestoration = 'manual';   // wpis lekcji (nie każda przeglądarka przenosi tryb na nowy wpis)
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
  if (wracamy) {
    wracamy = false;
    // lekcję otwarto, zanim nasze back() się skończyło: wpis dostaje dopiero teraz
    if (lekcja) wpisz(lekcja.id); else zwyklyWpis();
    return;
  }
  if (!lekcja) {
    wyczyscAdres();                     // „dalej” na wpis zamkniętej lekcji: lekcji nie otwieramy
    return;
  }
  lekcja.naWstecz();
  // lekcja dalej otwarta (pytanie „Przerwać lekcję?”): wpis wraca, więc kolejne „wstecz” działa tak samo
  if (lekcja && !naszWpis()) wpisz(lekcja.id);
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
  if (wracamy) return;                 // wpis po popstate z naszego back()
  if (przejmuje) history.replaceState({ jzLekcja: id }, '', ADRES + id);
  else wpisz(id);
}

/** Lekcja się zamyka: „wstecz” przestaje do niej trafiać, a jej wpis znika z historii. */
export function wyjdzZLekcji() {
  lekcja = null;
  // po „wstecz” ucznia bieżący wpis nie jest już nasz; drugie back() w trakcie pierwszego wyszłoby ze strony
  if (wracamy || !naszWpis()) return;
  wracamy = true;
  history.back();
}

/** Start strony z #lekcja-… w adresie (przeładowanie, link): lekcji nie otwieramy, adres wraca do strony. */
export function wyczyscAdres() {
  if (!location.hash.startsWith(ADRES) && !naszWpis()) return;
  history.replaceState(null, '', location.pathname + location.search);
  zwyklyWpis();
}
