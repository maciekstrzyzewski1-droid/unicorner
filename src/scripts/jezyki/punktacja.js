// Punktacja jednego ćwiczenia, bez DOM: co odpowiedź zmienia w combo, XP, „za pierwszym razem”,
// liście „Powtórz błędy”, powtórce w tej lekcji i etapie escape roomu. Silnik tylko stosuje wynik.

const CO_ILE_BONUS = 5;   // co 5. dobra odpowiedź z rzędu daje bonus
const BONUS_COMBO = 2;
const FISZKA_RAZY = 3;    // „Jeszcze nie”: fiszka wraca w lekcji, aż do 3 pokazań

/**
 * @param {{ wynik: 'ok' | 'zle' | 'pokazane' | 'neutral' | 'jeszcze', zPodpowiedzia?: boolean, fiszka?: boolean,
 *           proba: number, combo: number, typ: 'lekcja' | 'powtorka' | 'bledy' | 'boss' }} we
 *   wynik 'pokazane' = „Nie wiem”: liczy się tak samo jak zła odpowiedź; 'neutral' = „Twoja wypowiedź”.
 *   wynik 'jeszcze' = fiszka „Jeszcze nie”: uczciwa samoocena, nie kara. Combo zostaje, fiszka trafia do
 *   „Powtórz błędy” i wraca w lekcji (do 3 pokazań). fiszka: true przy „Umiem” = zalicza się „za pierwszym razem”
 *   także w kolejnym pokazaniu, więc gwiazdki nie spadają za to, że ktoś przyznał się do niewiedzy.
 * @returns {{ combo: number, xp: number, pierwszaDobra: boolean, doBledow: boolean, usunZBledow: boolean,
 *             powtorz: boolean, etapZly: boolean }}
 */
export function ocena({ wynik, zPodpowiedzia = false, fiszka = false, proba, combo, typ }) {
  const bezZmian = { combo, xp: 0, pierwszaDobra: false, doBledow: false, usunZBledow: false, powtorz: false, etapZly: false };
  if (wynik === 'neutral') return bezZmian;
  if (wynik === 'ok') {
    const usunZBledow = typ === 'bledy';
    // z podpowiedzią: ćwiczenie zaliczone i 1 XP, ale bez combo i bez „za pierwszym razem”
    if (zPodpowiedzia) return { ...bezZmian, xp: 1, usunZBledow };
    const noweCombo = combo + 1;
    const xp = 1 + (noweCombo % CO_ILE_BONUS === 0 ? BONUS_COMBO : 0);
    return { ...bezZmian, combo: noweCombo, xp, pierwszaDobra: proba === 0 || fiszka, usunZBledow };
  }
  if (wynik === 'jeszcze') return { ...bezZmian, doBledow: true, etapZly: typ === 'boss', powtorz: typ !== 'boss' && proba < FISZKA_RAZY - 1 };
  if (wynik !== 'zle' && wynik !== 'pokazane') throw new TypeError(`ocena: nieznany wynik „${wynik}”`);
  const boss = typ === 'boss';
  // escape room nie powtarza ćwiczeń: błąd psuje etap; zwykła lekcja daje jedno powtórzenie na końcu
  return { ...bezZmian, combo: 0, doBledow: true, etapZly: boss, powtorz: !boss && proba < 1 };
}

/**
 * Linijka pod odpowiedzią po „Nie wiem”. Obiecuje powrót w tej lekcji tylko wtedy, gdy ćwiczenie naprawdę wróci
 * (powtorz z ocena()); w drugim podejściu i w escape roomie go nie obiecuje. W „Powtórz błędy” ćwiczenie już jest
 * na tej liście, więc zostaje na niej (nie „trafia”).
 * @param {{ typ: string, powtorz: boolean }} we
 * @returns {string}
 */
export function tekstPokazane({ typ, powtorz }) {
  if (typ === 'boss') return 'W escape roomie liczy się jak błąd etapu.';
  if (typ === 'bledy') return powtorz ? 'Wróci jeszcze w tej lekcji i zostaje w „Powtórz błędy”.' : 'Zostaje w „Powtórz błędy”.';
  return powtorz ? 'Wróci jeszcze w tej lekcji i trafi do „Powtórz błędy”.' : 'Trafi do „Powtórz błędy”.';
}
