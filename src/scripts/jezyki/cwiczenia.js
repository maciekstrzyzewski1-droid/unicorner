import { $, $$, h, tasuj, ruch } from './dom.js';
import { norm, bezAkc, porownaj, porownajForme, zaimekZwrotny, wzorPodpowiedzi } from './porownanie.js';
import { jezyk, mow, mowa, mowZKlikniecia, IKONA_GLOSU } from './mowa.js';

const lng = () => jezyk().slice(0, 2);
// nazwa języka w podpowiedziach („Napisz po …”); ustawia ją silnik z KURS.po
let PO = 'hiszpańsku';
export const ustawPo = (po) => { if (po) PO = po; };

const RANGA_FORMY = { ok: 3, akcent: 2, zaimek: 1 };
const BRAK_ZAIMKA = '✗ Brakuje zaimka';

// „Wpisz” z c.forma: najlepszy wynik spośród dopuszczalnych odpowiedzi (ok > akcent > zaimek > null)
function sprawdzForme(i, c) {
  i.readOnly = true;
  let w = null, zaim = null;
  for (const a of c.a) {
    const r = porownajForme(i.value, a, c.forma.os);
    if ((RANGA_FORMY[r] || 0) > (RANGA_FORMY[w] || 0)) { w = r; if (r === 'zaimek') zaim = zaimekZwrotny(a); }
  }
  const ok = w === 'ok' || w === 'akcent';
  i.classList.add(ok ? 'is-ok' : 'is-bad');
  const wynik = { ok, akcent: w === 'akcent', poprawnie: c.a[0], mowic: c.a[0] };
  if (w === 'zaimek') {
    wynik.naglowek = BRAK_ZAIMKA;
    wynik.info = `Czasownik dobrze, ale zabrakło zaimka ${zaim}.`;
  }
  return wynik;
}

const formaPola = (n) => (n === 1 ? '1 polu' : `${n} polach`);

// pole odmiany -> wiersz z wynikiem; tekst ucznia tylko przez textContent
function wierszWyniku(p, wynik, poprawna) {
  const wpis = p.value.trim();
  const sp = h('span', 'jz-odm-wart', '');
  sp.lang = jezyk();
  if (wynik === 'ok') {
    sp.classList.add('is-ok');
    sp.textContent = p.value.trim();
  } else {
    sp.classList.add(wynik === 'akcent' ? 'is-ok' : 'is-bad');
    if (wynik === 'akcent') sp.classList.add('is-akcent');
    const b = document.createElement('b');
    b.textContent = poprawna;
    sp.append(b);
    if (wpis) { const sk = document.createElement('s'); sk.textContent = wpis; sp.append(sk); }
  }
  p.replaceWith(sp);
}

function infoZaimki(zaimkowe, mieszane, f) {
  const lista = zaimkowe.map((i) => zaimekZwrotny(f[i])).join(', ');
  const n = formaPola(zaimkowe.length);
  return mieszane
    ? `W ${n} zabrakło też zaimka: ${lista}.`
    : `Czasowniki dobrze, ale w ${n} zabrakło zaimka: ${lista}. Przy czasownikach na -se zaimek to część odpowiedzi.`;
}

function sprawdzOdmiane(pola, c) {
  const wyniki = pola.map((p, i) => porownajForme(p.value, c.f[i], i));
  pola.forEach((p, i) => { p.readOnly = true; wierszWyniku(p, wyniki[i], c.f[i]); });
  const zle = wyniki.map((w, i) => (w === 'ok' || w === 'akcent' ? -1 : i)).filter((i) => i >= 0);
  const zaimkowe = zle.filter((i) => wyniki[i] === 'zaimek');
  const wynik = { ok: zle.length === 0, akcent: wyniki.includes('akcent'), poprawnie: null, mowic: c.f.join(', ') };
  if (zaimkowe.length) {
    wynik.naglowek = BRAK_ZAIMKA;
    wynik.info = infoZaimki(zaimkowe, zaimkowe.length < zle.length, c.f);
  }
  return wynik;
}

// podpowiedź w typach z opcjami: pierwsza zła opcja (w kolejności DOM) szarzeje i przestaje być klikalna; null, gdy nie ma czego wygasić
function wygasZlaOpcje(el, czyZla) {
  const b = $$('.jz-opcja', el).find((x) => !x.classList.contains('is-wygaszona') && czyZla(x.dataset.v));
  if (!b) return null;
  b.classList.add('is-wygaszona');
  b.disabled = true;
  return b;
}

export const ETYKIETA = { wybor: 'Wybierz', wiele: 'Zaznacz wszystkie', wpisz: 'Wpisz', uloz: 'Ułóż zdanie', pary: 'Połącz w pary', kat: 'Posortuj', odm: 'Odmień', luki: 'Uzupełnij tekst', sluchaj: 'Posłuchaj', pisz: 'Twoja wypowiedź', fiszka: 'Fiszka' };
// pasek znaków w dolnej belce (tylko komputer). „ü” nie występuje w żadnej odpowiedzi kursu, więc go nie ma;
// ¿ i ¡ są, choć porównanie odpowiedzi ignoruje znaki przestankowe
export const ZNAKI = ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'];

export function klawiatura(getPole, znaki = ZNAKI) {
  const bar = h('div', 'jz-znaki');
  bar.setAttribute('aria-label', 'Znaki specjalne');
  for (const z of znaki) {
    const b = h('button', 'jz-znak', z);
    b.type = 'button';
    b.tabIndex = -1;
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => {
      const p = getPole();
      if (!p || p.readOnly) return;
      const a = p.selectionStart ?? p.value.length, bb = p.selectionEnd ?? p.value.length;
      p.value = p.value.slice(0, a) + z + p.value.slice(bb);
      p.setSelectionRange(a + 1, a + 1);
      p.dispatchEvent(new Event('input', { bubbles: true }));
      p.focus();
    });
    bar.append(b);
  }
  return bar;
}
export function pole(placeholder) {
  const i = h('input', 'jz-pole');
  i.type = 'text';
  i.autocomplete = 'off';
  i.autocapitalize = 'off';
  i.spellcheck = false;
  i.setAttribute('autocorrect', 'off');
  i.lang = jezyk();
  i.enterKeyHint = 'done';
  if (placeholder) i.placeholder = placeholder;
  return i;
}

// luki z bankiem słów: luka to przycisk, nie pole, więc na telefonie nie wyskakuje klawiatura i nic się nie przybliża
function lukaPrzycisk(alt, nr) {
  const b = h('button', 'jz-luka');
  b.type = 'button';
  b.lang = jezyk();
  b.setAttribute('aria-label', `Luka ${nr}, pusta`);
  b.setAttribute('aria-pressed', 'false');
  b.style.setProperty('--luka-n', String(Math.max(3, alt[0].length)));
  return b;
}

function bankSlow(slowa, naKlik) {
  const bank = h('div', 'jz-luki-bank');
  bank.append(h('span', 'jz-podp', 'Słowa do wyboru (stuknij lukę, potem słowo):'));
  const chipy = tasuj(slowa).map((s) => {
    const b = h('button', 'jz-chip');
    b.type = 'button';
    b.lang = jezyk();
    b.textContent = s;
    b.addEventListener('click', () => naKlik(b));
    bank.append(b);
    return b;
  });
  return { bank, chipy };
}

// tekst luk z pierwszą dobrą odpowiedzią w każdej luce (do 🔊 i do „Nie wiem”)
const pelnyTekst = (c) => c.tekst.replace(/\[\[(.+?)\]\]/g, (_, x) => x.split('|')[0]);

function lukiZBankiem(c, gotowy) {
  const el = h('div', 'jz-luki');
  const tekst = h('p', 'jz-luki-t');
  tekst.lang = jezyk();
  const dobre = [];
  const luki = [];      // przyciski-luki
  const wstawione = []; // wstawione[i] = chip, który stoi w luce i, albo null
  let wybrana = -1;
  c.tekst.split(/\[\[(.+?)\]\]/).forEach((cz, i) => {
    if (i % 2 === 0) { tekst.append(document.createTextNode(cz)); return; }
    const alt = cz.split('|');
    const b = lukaPrzycisk(alt, luki.length + 1);
    const nr = luki.length;
    dobre.push(alt);
    luki.push(b);
    wstawione.push(null);
    b.addEventListener('click', () => { if (!el.dataset.zablokuj) stukniecieLuki(nr); });
    tekst.append(b);
  });
  const pierwszaPusta = () => wstawione.findIndex((w) => !w);
  const zaznacz = (nr) => {
    wybrana = nr;
    luki.forEach((b, k) => {
      b.classList.toggle('is-wybrana', k === nr);
      b.setAttribute('aria-pressed', String(k === nr));
    });
  };
  // jedno miejsce, w którym luka dostaje słowo (ujawnij i podpowiedź wołają to samo); slowo domyślnie z chipa,
  // „Nie wiem” podaje wzór odpowiedzi (chip może mieć inną wielkość liter albo go nie być)
  const ustawSlowo = (nr, chip, slowo = chip ? chip.textContent : '') => {
    wstawione[nr] = chip;
    luki[nr].textContent = slowo;
    const wzor = luki[nr].dataset.wzor;
    luki[nr].classList.toggle('is-pusta', !slowo);
    luki[nr].classList.toggle('is-wzor', !slowo && Boolean(wzor));   // wzór to tylko ::before z data-wzor, nie tekst luki
    luki[nr].setAttribute('aria-label', slowo ? `Luka ${nr + 1}: ${slowo}` : `Luka ${nr + 1}, pusta${wzor ? `, podpowiedź: ${wzor}` : ''}`);
    if (chip) { chip.classList.add('is-uzyte'); chip.disabled = true; }
  };
  const wyczysc = (nr) => {
    const chip = wstawione[nr];
    if (chip) { chip.classList.remove('is-uzyte'); chip.disabled = false; }
    ustawSlowo(nr, null);
  };
  function stukniecieLuki(nr) {
    if (wstawione[nr]) wyczysc(nr);
    zaznacz(nr);
    gotowy();
  }
  const { bank, chipy } = bankSlow(c.bank, (chip) => {
    if (el.dataset.zablokuj || chip.disabled) return;
    const cel = (wybrana >= 0 && !wstawione[wybrana]) ? wybrana : pierwszaPusta();
    if (cel < 0) return;
    ustawSlowo(cel, chip);
    zaznacz(pierwszaPusta());
    gotowy();
  });
  luki.forEach((b) => b.classList.add('is-pusta'));
  zaznacz(0);
  el.append(tekst, bank);
  const zablokuj = () => {
    el.dataset.zablokuj = '1';
    zaznacz(-1);
    chipy.forEach((b) => { b.disabled = true; });
  };
  return {
    el, aktywnePole: () => null,
    gotowe: () => wstawione.every(Boolean),
    sprawdz() {
      zablokuj();
      return ocenLuki(c, luki, dobre, (b) => b.textContent);
    },
    ujawnij() {
      luki.forEach((_, nr) => wyczysc(nr));
      dobre.forEach((alt, nr) => {
        const chip = chipy.find((b) => !b.disabled && norm(b.textContent) === norm(alt[0]));
        ustawSlowo(nr, chip || null, alt[0]);
        luki[nr].classList.add('is-pokazane');
      });
      zablokuj();
      // tekst z dobrymi słowami widać w lukach: panel daje tylko 🔊 całego tekstu
      return { poprawnie: null, mowic: pelnyTekst(c) };
    },
    podpowiedz() {
      luki.forEach((b, nr) => {
        b.dataset.wzor = wzorPodpowiedzi(dobre[nr][0]);
        if (!wstawione[nr]) ustawSlowo(nr, null);   // odświeża klasę i etykietę pustej luki
      });
      return true;
    },
  };
}

// wspólna ocena luk (z bankiem i bez): klasy is-ok/is-bad, poprawna odpowiedź przy błędzie, wynik ćwiczenia
function ocenLuki(c, elementy, dobre, wartosc) {
  let ok = true, akcent = false;
  const pisownia = [];
  elementy.forEach((e, i) => {
    const wpis = wartosc(e);
    const w = porownaj(wpis, dobre[i]);
    e.classList.add(w ? 'is-ok' : 'is-bad');
    if (!w) ok = false;
    // przy samym akcencie pokazujemy właściwą pisownię tego słowa, przy błędzie — dobrą odpowiedź
    const wzor = w === 'akcent' ? (dobre[i].find((d) => bezAkc(d) === bezAkc(wpis)) || dobre[i][0]) : dobre[i][0];
    if (w === 'akcent') { akcent = true; pisownia.push(wzor); }
    if (w !== 'ok') { const pop = h('span', 'jz-luka-pop'); pop.lang = jezyk(); pop.textContent = wzor; e.after(pop); }
  });
  return { ok, akcent, poprawnie: ok && pisownia.length ? pisownia.join(', ') : null, mowic: pelnyTekst(c) };
}

/**
 * Każdy renderer zwraca { el, gotowe(), sprawdz() → Wynik, natychmiastowy?, ujawnij?() → Wynik, podpowiedz?() → boolean,
 *   pierwszyFokus?, aktywnePole?() → pole | null, klawisz?(n) }.
 * Wynik = { ok, akcent?, neutral?, fiszka?, poprawnie?, mowic?, info? (HTML tylko z danych kursu), naglowek?, lista? (zwykły tekst) }.
 * natychmiastowy: jedno stuknięcie jest odpowiedzią, więc silnik ukrywa „Sprawdź” (jednokrotny wybór, „Posłuchaj”);
 *   pary i fiszka nie mają „Sprawdź” z racji typu i same wołają natychmiast().
 * fiszka (w Wyniku): samoocena fiszki; „Jeszcze nie” gra krótki „pyk” zamiast dźwięku złej odpowiedzi.
 * aktywnePole() zwraca pole tekstowe, do którego silnik podpina pasek znaków w dolnej belce; null (luki z bankiem) = bez paska.
 * ujawnij() („Nie wiem”) blokuje ćwiczenie i pokazuje dobrą odpowiedź w widoku (klasa is-pokazane); w Wyniku zwraca tylko to,
 *   czego w widoku nie widać (luki: samo 🔊, kategorie: nic, pary: lista par). Nie ma go „pisz” ani „fiszka”
 *   (jej „Jeszcze nie” już odsyła ją do powtórki).
 * podpowiedz() (💡, jedna na ćwiczenie) pokazuje wskazówkę w widoku; false = nie było czego pokazać.
 */
export const R = {
  wybor(c, gotowy, natychmiast = () => {}) {
    const el = h('div', 'jz-opcje');
    const dobra = c.o[0];
    let wyb = null;
    tasuj(c.o).forEach((o, i) => {
      const b = h('button', 'jz-opcja', `<kbd>${i + 1}</kbd><span>${o}</span>`);
      b.type = 'button';
      b.dataset.v = o;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        if (el.dataset.zablokuj) return;
        $$('.jz-opcja', el).forEach((x) => { x.classList.remove('is-sel'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('is-sel');
        b.setAttribute('aria-pressed', 'true');
        wyb = o;
        gotowy();
        natychmiast();   // jeden wybór = odpowiedź: silnik od razu sprawdza (bez „Sprawdź”)
      });
      el.append(b);
    });
    return {
      el,
      natychmiastowy: true,
      gotowe: () => wyb !== null,
      klawisz: (k) => { const b = $$('.jz-opcja', el)[k - 1]; if (b) b.click(); },
      sprawdz() {
        el.dataset.zablokuj = '1';
        for (const b of $$('.jz-opcja', el)) { if (b.dataset.v === dobra) b.classList.add('is-ok'); else if (b.dataset.v === wyb) b.classList.add('is-bad'); }
        return { ok: wyb === dobra, poprawnie: dobra, mowic: dobra };
      },
      ujawnij() {
        el.dataset.zablokuj = '1';
        for (const b of $$('.jz-opcja', el)) if (b.dataset.v === dobra) b.classList.add('is-pokazane');
        return { poprawnie: dobra, mowic: dobra };
      },
      podpowiedz: () => Boolean(wygasZlaOpcje(el, (v) => v !== dobra)),
    };
  },
  sluchaj(c, gotowy, natychmiast) {
    const r = R.wybor(c, gotowy, natychmiast);
    const box = h('div', 'jz-sluchaj');
    const b = h('button', 'jz-gloso', `${IKONA_GLOSU} <span>Odtwórz</span>`);
    b.type = 'button';
    b.addEventListener('click', () => mowZKlikniecia(c.mow, b));
    box.append(b);
    if (!mowa) box.append(h('p', 'jz-uwaga', `Twoja przeglądarka nie czyta na głos. Przeczytaj: <b lang="${lng()}">${c.mow}</b>`));
    box.append(r.el);
    setTimeout(() => mow(c.mow, b), 250);
    return { ...r, el: box };
  },
  wiele(c, gotowy) {
    const el = h('div', 'jz-opcje jz-wiele');
    const dobre = new Set(c.d.map((i) => c.o[i]));
    const wyb = new Set();
    tasuj(c.o).forEach((o) => {
      const b = h('button', 'jz-opcja', `<i class="jz-check" aria-hidden="true"></i><span lang="${lng()}">${o}</span>`);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.dataset.v = o;
      b.addEventListener('click', (e) => {
        if (el.dataset.zablokuj) return;
        if (wyb.has(o)) wyb.delete(o); else wyb.add(o);
        b.classList.toggle('is-sel', wyb.has(o));
        b.setAttribute('aria-pressed', String(wyb.has(o)));
        gotowy();
        if (e.detail > 0) b.blur();
      });
      el.append(b);
    });
    return {
      el,
      gotowe: () => wyb.size > 0,
      sprawdz() {
        el.dataset.zablokuj = '1';
        let ok = true;
        for (const b of $$('.jz-opcja', el)) {
          const v = b.dataset.v, d = dobre.has(v), w = wyb.has(v);
          if (d && w) b.classList.add('is-ok');
          else if (d && !w) { b.classList.add('is-brak'); ok = false; }
          else if (!d && w) { b.classList.add('is-bad'); ok = false; }
        }
        return { ok, poprawnie: [...dobre].join(' '), mowic: [...dobre].join(' ') };
      },
      ujawnij() {
        el.dataset.zablokuj = '1';
        // zaznaczenia ucznia znikają: zostają tylko dobre odpowiedzi, oznaczone jako pokazane
        for (const b of $$('.jz-opcja', el)) {
          b.classList.remove('is-sel');
          b.setAttribute('aria-pressed', 'false');
          if (dobre.has(b.dataset.v)) b.classList.add('is-pokazane');
        }
        const t = [...dobre].join(' ');
        return { poprawnie: t, mowic: t };
      },
      podpowiedz() {
        const b = wygasZlaOpcje(el, (v) => !dobre.has(v));
        if (!b) return false;
        // zła opcja, którą uczeń już zaznaczył, przestaje być zaznaczona
        if (wyb.delete(b.dataset.v)) { b.classList.remove('is-sel'); b.setAttribute('aria-pressed', 'false'); gotowy(); }
        return true;
      },
    };
  },
  wpisz(c, gotowy) {
    const el = h('div', 'jz-wpisz');
    const i = pole(c.pod || 'wpisz odpowiedź');
    i.addEventListener('input', gotowy);
    el.append(i);
    return {
      el, pierwszyFokus: i, aktywnePole: () => i,
      gotowe: () => i.value.trim().length > 0,
      sprawdz() {
        i.readOnly = true;
        if (c.forma) return sprawdzForme(i, c);
        const w = porownaj(i.value, c.a);
        i.classList.add(w ? 'is-ok' : 'is-bad');
        return { ok: !!w, akcent: w === 'akcent', poprawnie: c.a[0], mowic: c.a[0] };
      },
      ujawnij() {
        i.value = c.a[0];
        i.readOnly = true;
        i.classList.add('is-pokazane');
        return { poprawnie: c.a[0], mowic: c.a[0] };
      },
      podpowiedz() {
        const wzor = h('p', 'jz-wzor');
        wzor.lang = jezyk();
        wzor.textContent = wzorPodpowiedzi(c.a[0]);
        el.append(wzor);
        return true;
      },
    };
  },
  uloz(c, gotowy) {
    const slowa = (s) => s.replace(/[¿?¡!.,:;„”"]/g, ' ').split(/\s+/).filter(Boolean);
    const cel = slowa(c.a);
    const el = h('div', 'jz-uloz');
    const linia = h('div', 'jz-linia');
    linia.setAttribute('aria-label', 'Twoje zdanie');
    const bank = h('div', 'jz-bank');
    const kafel = (t) => {
      const b = h('button', 'jz-kafel', t);
      b.type = 'button';
      b.lang = jezyk();
      b.addEventListener('click', () => {
        if (el.dataset.zablokuj || b.dataset.staly) return;
        (b.parentElement === bank ? linia : bank).append(b);
        if (b.parentElement === linia && ruch()) b.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1)' }], { duration: 160, easing: 'ease-out' });
        gotowy();
      });
      return b;
    };
    for (const t of tasuj([...cel, ...(c.extra || [])])) bank.append(kafel(t));
    el.append(linia, bank);
    return {
      el,
      gotowe: () => linia.children.length > 0,
      sprawdz() {
        el.dataset.zablokuj = '1';
        const wpis = $$('.jz-kafel', linia).map((k) => k.textContent).join(' ');
        // inne poprawne szyki z tych samych kafelków (pole `alt` w danych)
        const wzory = [c.a, ...(c.alt || [])].map((z) => norm(slowa(z).join(' ')));
        const ok = wzory.includes(norm(wpis));
        linia.classList.add(ok ? 'is-ok' : 'is-bad');
        return { ok, poprawnie: c.a, mowic: c.a };
      },
      ujawnij() {
        el.dataset.zablokuj = '1';
        // słowa zdania po kolei do linii (przy powtórzonych słowach każdy kafelek raz), reszta wraca do banku
        const kafle = $$('.jz-kafel', el);
        const uzyte = new Set();
        for (const t of cel) {
          const k = kafle.find((x) => !uzyte.has(x) && x.textContent === t);
          if (k) { uzyte.add(k); linia.append(k); }
        }
        bank.append(...kafle.filter((k) => !uzyte.has(k)));
        linia.classList.add('is-pokazane');
        return { poprawnie: c.a, mowic: c.a };
      },
      podpowiedz() {
        // pierwszy kafelek zdania (najpierw z banku, potem z linii) stoi na początku linii i nie da się go ruszyć
        const wg = (rodzic) => $$('.jz-kafel', rodzic).find((k) => k.textContent === cel[0]);
        const k = wg(bank) || wg(linia);
        if (!k) return false;
        k.classList.add('is-podpowiedz');
        k.dataset.staly = '1';
        linia.prepend(k);
        gotowy();
        return true;
      },
    };
  },
  pary(c, gotowy, natychmiast) {
    const el = h('div', 'jz-pary');
    const L = h('div', 'jz-pary-k'), P = h('div', 'jz-pary-k');
    let lewy = null, prawy = null, bledy = 0, dopasowane = 0;
    const mapa = new Map(c.p.map(([a, b]) => [a, b]));
    const sprobuj = () => {
      if (!lewy || !prawy) return;
      const ok = mapa.get(lewy.dataset.v) === prawy.dataset.v;
      const [a, b] = [lewy, prawy];
      lewy = prawy = null;
      a.classList.remove('is-sel'); b.classList.remove('is-sel');
      if (ok) {
        a.classList.add('is-ok'); b.classList.add('is-ok'); a.disabled = b.disabled = true;
        dopasowane++;
        if (jezyk() && /[a-záéíóúñ¿¡]/i.test(a.dataset.v)) mow(a.dataset.v);
        if (dopasowane === c.p.length) { gotowy(); natychmiast(); }
      } else {
        bledy++;
        for (const x of [a, b]) { x.classList.add('is-bad'); setTimeout(() => x.classList.remove('is-bad'), 450); }
      }
    };
    const przycisk = (t, strona) => {
      const b = h('button', 'jz-para', t);
      b.type = 'button';
      b.dataset.v = t;
      if (strona === 'L') b.lang = jezyk();
      b.addEventListener('click', () => {
        if (strona === 'L') { if (lewy) lewy.classList.remove('is-sel'); lewy = b; } else { if (prawy) prawy.classList.remove('is-sel'); prawy = b; }
        b.classList.add('is-sel');
        sprobuj();
      });
      return b;
    };
    for (const [a] of tasuj(c.p)) L.append(przycisk(a, 'L'));
    for (const [, b] of tasuj(c.p)) P.append(przycisk(b, 'P'));
    el.append(L, P);
    return {
      el,
      gotowe: () => dopasowane === c.p.length,
      sprawdz: () => ({ ok: bledy === 0, info: bledy ? `Pomyłki przy łączeniu: ${bledy}. Pary są już połączone poprawnie — zapamiętaj je.` : '' }),
      ujawnij() {
        el.dataset.zablokuj = '1';
        lewy = prawy = null;
        // niepołączone przyciski: pokazane i wyłączone; same pary wypisuje panel wyniku
        for (const b of $$('.jz-para', el)) {
          b.classList.remove('is-sel');
          if (!b.disabled) { b.classList.add('is-pokazane'); b.disabled = true; }
        }
        return { poprawnie: null, mowic: null, lista: c.p.map(([a, b]) => `${a} = ${b}`) };
      },
    };
  },
  kat(c, gotowy) {
    const el = h('div', 'jz-kat');
    const pula = h('div', 'jz-kat-pula');
    const kosze = h('div', 'jz-kosze');
    let wybrany = null;
    const dozwolone = (e) => [].concat(e[1]);
    c.k.forEach((nazwa, ki) => {
      const k = h('div', 'jz-kosz', `<b>${nazwa}</b><div class="jz-kosz-in"></div>`);
      k.dataset.k = ki;
      k.setAttribute('role', 'button');
      k.tabIndex = 0;
      const wrzuc = () => {
        if (!wybrany || el.dataset.zablokuj) return;
        $('.jz-kosz-in', k).append(wybrany);
        wybrany.classList.remove('is-sel');
        wybrany = null;
        el.classList.remove('is-wybor');
        gotowy();
      };
      k.addEventListener('click', (e) => { if (e.target.closest('.jz-chip')) return; wrzuc(); });
      k.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (e.key === ' ') e.preventDefault();   // spacja nie przewija strony
        if (!wybrany) return;                     // nic do wrzucenia: Enter idzie dalej i sprawdza
        e.preventDefault();
        e.stopPropagation();                      // wrzucenie słowa nie sprawdza od razu
        wrzuc();
      });
      kosze.append(k);
    });
    for (const e of tasuj(c.e)) {
      const b = h('button', 'jz-chip', e[0]);
      b.type = 'button';
      b.lang = jezyk();
      b.dataset.v = e[0];
      b.addEventListener('click', () => {
        if (el.dataset.zablokuj) return;
        if (wybrany === b) { b.classList.remove('is-sel'); wybrany = null; el.classList.remove('is-wybor'); return; }
        if (b.parentElement !== pula && !wybrany) { pula.append(b); gotowy(); return; }
        if (wybrany) wybrany.classList.remove('is-sel');
        wybrany = b; b.classList.add('is-sel'); el.classList.add('is-wybor');
      });
      pula.append(b);
    }
    const podp = h('p', 'jz-podp', 'Stuknij słowo, potem kategorię. Stuknięcie słowa w kategorii odsyła je z powrotem.');
    el.append(podp, pula, kosze);
    return {
      el,
      gotowe: () => pula.children.length === 0,
      sprawdz() {
        el.dataset.zablokuj = '1';
        const zle = [];
        for (const k of $$('.jz-kosz', el)) for (const ch of $$('.jz-chip', k)) {
          const e = c.e.find((x) => x[0] === ch.dataset.v);
          const ok = dozwolone(e).includes(Number(k.dataset.k));
          ch.classList.add(ok ? 'is-ok' : 'is-bad');
          if (!ok) zle.push(`<b lang="${lng()}">${e[0]}</b> → ${dozwolone(e).map((i) => c.k[i]).join(' / ')}`);
        }
        return { ok: zle.length === 0, info: zle.length ? `Popraw: ${zle.join('; ')}.` : '' };
      },
      ujawnij() {
        el.dataset.zablokuj = '1';
        if (wybrany) { wybrany.classList.remove('is-sel'); wybrany = null; }
        el.classList.remove('is-wybor');
        // każde słowo do pierwszej dozwolonej kategorii (kosze są w kolejności c.k); odpowiedź widać w koszach,
        // więc panel nie wypisuje jej drugi raz
        const wnetrza = $$('.jz-kosz-in', kosze);
        for (const ch of $$('.jz-chip', el)) {
          const e = c.e.find((x) => x[0] === ch.dataset.v);
          wnetrza[dozwolone(e)[0]].append(ch);
          ch.classList.add('is-pokazane');
        }
        return { poprawnie: null, mowic: null };
      },
    };
  },
  odm(c, gotowy) {
    const el = h('div', 'jz-odm');
    const OS = ['yo', 'tú', 'él / ella / usted', 'nosotros / nosotras', 'vosotros / vosotras', 'ellos / ellas / ustedes'];
    let akt = null;
    const pola = c.f.map((_, i) => {
      const w = h('label', 'jz-odm-w');
      w.append(h('span', 'jz-odm-os', OS[i]));
      const p = pole('');
      p.addEventListener('focus', () => { akt = p; });
      p.addEventListener('input', gotowy);
      w.append(p);
      el.append(w);
      return p;
    });
    akt = pola[0];
    pola.forEach((p, k) => { p.enterKeyHint = k < pola.length - 1 ? 'next' : 'done'; });
    return {
      el, pierwszyFokus: pola[0], aktywnePole: () => akt,
      gotowe: () => pola.every((p) => p.value.trim()),
      sprawdz() { return sprawdzOdmiane(pola, c); },
      ujawnij() {
        pola.forEach((p, i) => {
          const sp = h('span', 'jz-odm-wart is-pokazane');
          sp.lang = jezyk();
          sp.textContent = c.f[i];
          p.replaceWith(sp);
        });
        return { poprawnie: null, mowic: c.f.join(', ') };
      },
      podpowiedz() {
        let jest = false;
        pola.forEach((p, i) => {
          if (p.value.trim()) return;
          p.placeholder = wzorPodpowiedzi(c.f[i]);
          p.classList.add('has-wzor');
          jest = true;
        });
        return jest;
      },
    };
  },
  luki(c, gotowy) {
    if (c.bank && c.bank.length) return lukiZBankiem(c, gotowy);
    const el = h('div', 'jz-luki');
    const dobre = [];
    const tekst = h('p', 'jz-luki-t');
    tekst.lang = jezyk();
    const czesci = c.tekst.split(/\[\[(.+?)\]\]/);
    const pola = [];
    let akt = null;
    czesci.forEach((cz, i) => {
      if (i % 2 === 0) { tekst.append(document.createTextNode(cz)); return; }
      const alt = cz.split('|');
      dobre.push(alt);
      const p = pole('');
      p.classList.add('jz-luka');
      p.setAttribute('aria-label', `Luka ${pola.length + 1}`);
      p.size = Math.max(4, alt[0].length + 1);
      p.addEventListener('focus', () => { akt = p; });
      p.addEventListener('input', gotowy);
      pola.push(p);
      tekst.append(p);
    });
    akt = pola[0];
    pola.forEach((p, k) => { p.enterKeyHint = k < pola.length - 1 ? 'next' : 'done'; });
    el.append(tekst);
    return {
      el, pierwszyFokus: pola[0], aktywnePole: () => akt,
      gotowe: () => pola.every((p) => p.value.trim()),
      sprawdz() {
        el.dataset.zablokuj = '1';
        pola.forEach((p) => { p.readOnly = true; });
        return ocenLuki(c, pola, dobre, (p) => p.value);
      },
      ujawnij() {
        el.dataset.zablokuj = '1';
        pola.forEach((p, i) => {
          p.value = dobre[i][0];
          p.readOnly = true;
          p.classList.add('is-pokazane');
        });
        // tekst z dobrymi słowami widać w polach: panel daje tylko 🔊 całego tekstu
        return { poprawnie: null, mowic: pelnyTekst(c) };
      },
      podpowiedz() {
        let jest = false;
        pola.forEach((p, i) => {
          if (p.value.trim()) return;
          const wzor = wzorPodpowiedzi(dobre[i][0]);
          p.placeholder = wzor;
          p.classList.add('has-wzor');
          p.size = Math.max(p.size, wzor.length + 1);
          jest = true;
        });
        return jest;
      },
    };
  },
  // fiszka: przód (słowo w języku kursu) → stuknięcie odwraca → znaczenie i przykład → uczeń sam ocenia.
  // „Jeszcze nie” to uczciwa samoocena, nie błąd: bez czerwieni i bez kary w gwiazdkach (ocena() z wynikiem
  // 'jeszcze'); fiszka wraca na końcu lekcji i trafia do „Powtórz błędy”.
  fiszka(c, gotowy, natychmiast) {
    // c.pl: na przodzie polskie znaczenie, na odwrocie słowo w języku kursu (czytane na głos)
    const lp = c.pl ? 'pl' : lng(), lt = c.pl ? lng() : 'pl';
    const obcy = c.pl ? c.b : c.a;
    const el = h('div', c.pl ? 'jz-fiszka is-pl' : 'jz-fiszka');
    const karta = h('button', 'jz-fk',
      `<span class="jz-fk-in"><span class="jz-fk-p jz-fk-przod"><span class="jz-fk-slowo" lang="${lp}">${c.a}</span>`
      + `<small>stuknij, żeby odwrócić</small></span><span class="jz-fk-p jz-fk-tyl"><span class="jz-fk-slowo-m" lang="${lp}">${c.a}</span>`
      + `<span class="jz-fk-znaczy" lang="${lt}">${c.b}</span>${c.ex ? `<span class="jz-fk-ex" lang="${lng()}">${c.ex}</span>` : ''}</span></span>`);
    karta.type = 'button';
    karta.setAttribute('aria-label', 'Odwróć fiszkę');
    const oceny = h('div', 'jz-fk-oceny');
    oceny.hidden = true;
    const nie = h('button', 'jz-btn jz-fk-nie', '↻ Jeszcze nie');
    const tak = h('button', 'jz-btn jz-btn-glow jz-fk-tak', '✓ Umiem');
    nie.type = tak.type = 'button';
    oceny.append(nie, tak);
    let wynik = null;
    const odwroc = () => {
      if (karta.classList.contains('is-odwr')) return;
      karta.classList.add('is-odwr');
      karta.setAttribute('aria-label', 'Fiszka odwrócona');
      oceny.hidden = false;
      mow(obcy);
      tak.focus({ preventScroll: true });
    };
    karta.addEventListener('click', odwroc);
    const ocen = (w) => () => { if (el.dataset.zablokuj) return; wynik = w; gotowy(); natychmiast(); };
    nie.addEventListener('click', ocen(false));
    tak.addEventListener('click', ocen(true));
    el.append(karta, oceny);
    return {
      el, pierwszyFokus: karta,
      gotowe: () => wynik !== null,
      klawisz: (k) => { if (k === 1) (oceny.hidden ? odwroc() : nie.click()); if (k === 2 && !oceny.hidden) tak.click(); },
      sprawdz() {
        el.dataset.zablokuj = '1';
        nie.disabled = tak.disabled = true;
        return wynik
          ? { ok: true, mowic: obcy, fiszka: true }
          : { ok: false, mowic: obcy, fiszka: true, info: `<b lang="${lp}">${c.a}</b> = <b lang="${lt}">${c.b}</b>` };
      },
    };
  },
  pisz(c, gotowy) {
    const el = h('div', 'jz-pisz');
    const t = h('textarea', 'jz-pole jz-pisz-t');
    t.rows = 4;
    t.lang = jezyk();
    t.placeholder = `Napisz po ${PO} (możesz też powiedzieć na głos i od razu sprawdzić wzór).`;
    t.addEventListener('input', gotowy);
    el.append(t);
    return {
      el, pierwszyFokus: t, aktywnePole: () => t,
      gotowe: () => true,
      sprawdz() {
        t.readOnly = true;
        const lista = (c.punkty || []).map((p) => `<li>${p}</li>`).join('');
        return { ok: true, neutral: true, info: `<b>Wzór:</b> <span lang="${lng()}">${c.wzor}</span>${lista ? `<br><b>Sprawdź u siebie:</b><ul class="jz-lista">${lista}</ul>` : ''}`, mowic: c.wzor };
      },
    };
  },
};
