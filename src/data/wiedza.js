// Sekcja WIEDZA — metadane artykułów.
// Treść każdego artykułu to plik HTML w src/teksty/<slug>.html (wynik skilla „artykuł badawczy”).
// Tytuł, lead i czas czytania są wyciągane z pliku automatycznie (src/lib/wiedza.js).
// Tu ustawiasz: kategorię, serię, kolejność, tytuł pod Google (seoTitle)
// i topic — prosty opis „o czym to jest”, który na kafelku jest głównym nagłówkiem
// (sama nazwa typu „Anatomia litra” nic nie mówi komuś, kto przegląda listę).
//
// Jak dodać nowy artykuł:
//   1. wrzuć plik do src/teksty/<slug>.html (slug: małe litery, myślniki, bez polskich znaków),
//   2. dopisz wpis poniżej,
//   3. commit + push.

export const CATEGORIES = [
  // Kolejność = kolejność działów w czytelni i filtrów (najpierw tematy ogólne, potem polityka i krypto).
  { id: 'swiat',    name: 'Świat i technika', desc: 'Jak działają rzeczy, które mijamy codziennie.' },
  { id: 'zdrowie',  name: 'Zdrowie i umysł', desc: 'Co nauka naprawdę mówi o jedzeniu, mózgu i uwadze.' },
  { id: 'polityka', name: 'Polityka',        desc: 'Polskie afery i spory rozłożone na fakty, zarzuty i mechanizmy.' },
  { id: 'krypto',   name: 'Krypto',          desc: 'Ripple, SEC, giełdy, stablecoiny i ludzie, którzy na tym zarabiają.' },
];

export const SERIES = {
  krypto:   { name: 'Seria krypto' },
  polityka: { name: 'Seria polityczna' },
};

export const ARTICLES = [
  // --- Seria krypto ---
  { slug: 'anatomia-procesu', topic: 'Ripple kontra SEC: o co toczył się proces o XRP i jak się skończył',    category: 'krypto', series: 'krypto', part: 1, seoTitle: 'Anatomia procesu — Ripple kontra SEC, wyjaśnienie sprawy XRP' },
  { slug: 'anatomia-wybranca', topic: 'Historia firmy Ripple i czy jej sukces oznacza zysk dla posiadaczy XRP',   category: 'krypto', series: 'krypto', part: 2, seoTitle: 'Anatomia wybrańca — historia Ripple i fakty o XRP' },
  { slug: 'anatomia-narracji', topic: 'Mit „monet ISO 20022”: skąd się wziął i dlaczego się nie sprawdził',   category: 'krypto', series: 'krypto', part: 3, seoTitle: 'Anatomia narracji — mit „monet ISO 20022” pod lupą' },
  { slug: 'anatomia-wahadla', topic: 'Jak amerykański regulator najpierw ścigał krypto, a potem nagle odpuścił',    category: 'krypto', series: 'krypto', part: 4, seoTitle: 'Anatomia wahadła — SEC za Genslera i zwrot w 2025 roku' },
  { slug: 'anatomia-tlumu', topic: 'Pompy, zrzuty i płatne polecenia: jak w krypto zarabia się na naiwnych',      category: 'krypto', series: 'krypto', part: 5, seoTitle: 'Anatomia tłumu — pump and dump, shilling i oszustwa w krypto' },
  { slug: 'anatomia-zaufania', topic: 'Jak w osiem dni upadła giełda FTX i jej założyciel',   category: 'krypto', series: 'krypto', part: 6, seoTitle: 'Anatomia zaufania — jak upadła giełda FTX' },
  { slug: 'anatomia-konfliktu', topic: 'Memecoin Trumpa i pieniądze, które jego rodzina zarobiła na krypto',  category: 'krypto', series: 'krypto', part: 7, seoTitle: 'Anatomia konfliktu — memecoin Trumpa i pieniądze z krypto' },
  { slug: 'anatomia-wartosci', topic: 'Jak czytać TVL, opłaty i przychody kryptowalut i szukać tokenów z potencjałem',  category: 'krypto', series: 'krypto', part: 8, seoTitle: 'Anatomia wartości — TVL, fees i revenue: jak analizować altcoiny' },
  { slug: 'anatomia-klucza', topic: 'Komputery kwantowe a bitcoin: co naprawdę grozi kryptowalutom i kto mógłby je złamać',  category: 'krypto', series: 'krypto', part: 9, seoTitle: 'Anatomia klucza — komputery kwantowe a bitcoin: co naprawdę grozi kryptowalutom' },
  { slug: 'anatomia-obietnicy', topic: 'Czy stablecoin Tether (USDT) naprawdę jest wart dolara',  category: 'krypto', seoTitle: 'Anatomia obietnicy — czy Tether (USDT) jest wart dolara?' },

  // --- Seria polityczna ---
  { slug: 'anatomia-wladzy', topic: 'Jak działa polska polityka i jak samodzielnie sprawdzać polityków',       category: 'polityka', series: 'polityka', part: 1, seoTitle: 'Anatomia władzy — jak działa polska polityka i jak sprawdzać polityków' },
  { slug: 'anatomia-zaniechania', topic: 'Powódź 2024: co zawalił system, a co konkretni ludzie',  category: 'polityka', series: 'polityka', part: 2, seoTitle: 'Anatomia zaniechania — powódź 2024 i odpowiedzialność państwa' },
  { slug: 'anatomia-podsluchu', topic: 'Afera Pegasusa: podsłuchy, za którymi nikt nie nadzoruje państwa',    category: 'polityka', series: 'polityka', part: 3, seoTitle: 'Anatomia podsłuchu — afera Pegasusa bez partyjnych okularów' },
  { slug: 'anatomia-koncernu', topic: 'Orlen: spółka giełdowa, narzędzie państwa czy łup polityków',     category: 'polityka', series: 'polityka', part: 4, seoTitle: 'Anatomia koncernu — Orlen między giełdą a polityką' },
  { slug: 'anatomia-luki', topic: 'Afera reprywatyzacyjna w Warszawie: jak brak ustawy oddał kamienice w złe ręce',         category: 'polityka', series: 'polityka', part: 5, seoTitle: 'Anatomia luki — afera reprywatyzacyjna w Warszawie' },
  { slug: 'anatomia-liczby', topic: 'Afera wizowa i to, jak liczby stają się bronią w polityce',       category: 'polityka', series: 'polityka', part: 6, seoTitle: 'Anatomia liczby — afera wizowa i liczby jako broń' },
  { slug: 'anatomia-sporu', topic: 'Spór o praworządność: o co naprawdę kłócą się obie strony',        category: 'polityka', series: 'polityka', part: 7, seoTitle: 'Anatomia sporu — o co toczy się spór o praworządność' },
  { slug: 'anatomia-zakladu', topic: 'CPK: na co dokładnie stawia Polska, budując nowe lotnisko',      category: 'polityka', series: 'polityka', part: 8, seoTitle: 'Anatomia zakładu — CPK: na co dokładnie stawia Polska' },
  { slug: 'anatomia-straznika', topic: 'Kto przejął Trybunał Konstytucyjny: spór o TK od 2015 roku do nocy z 30 na 31 października 2026', category: 'polityka', series: 'polityka', part: 9, seoTitle: 'Anatomia strażnika — kto przejął Trybunał Konstytucyjny? Spór o TK od 2015 do 2026' },
  { slug: 'anatomia-weta', topic: 'Karol Nawrocki: fakty, zarzuty i jego prezydenckie weta',         category: 'polityka', seoTitle: 'Anatomia weta — Karol Nawrocki: fakty, zarzuty i weta' },
  { slug: 'anatomia-dymu', topic: 'Protesty 2026: Francja, Hiszpania, Albania, Serbia i to, czemu jedne zamieszki widać, a inne nie', category: 'polityka', series: 'polityka', part: 10, seoTitle: 'Anatomia dymu — protesty we Francji, Hiszpanii, Albanii i Serbii: co jest prawdą' },

  // --- Zdrowie i umysł ---
  { slug: 'anatomia-znikania', topic: 'Narkolepsja z bliska: objawy, badania i codzienne życie z chorobą',  category: 'zdrowie', seoTitle: 'Anatomia znikania — narkolepsja poza sennością' },
  { slug: 'anatomia-odpornosci', topic: 'Jak działają szczepionki, skąd skutki uboczne i dlaczego tylu ludzi się ich boi', category: 'zdrowie', seoTitle: 'Anatomia odporności — jak działają szczepionki i skąd strach przed nimi' },
  { slug: 'anatomia-slodyczy', topic: 'Co cukier naprawdę robi z wątrobą i metabolizmem',  category: 'zdrowie', seoTitle: 'Anatomia słodyczy — cukier, wątroba i zdrowie metaboliczne' },
  { slug: 'trening-umyslu', topic: 'Co badania naprawdę mówią o medytacji',     category: 'zdrowie', seoTitle: 'Trening umysłu — co nauka naprawdę mówi o medytacji' },
  { slug: 'mieso-czy-rosliny', topic: 'Dieta mięsna czy roślinna: zdrowie, klimat i etyka w liczbach',  category: 'zdrowie', seoTitle: 'Mięso czy rośliny — zdrowie, klimat i etyka w liczbach' },

  // --- Świat i technika ---
  { slug: 'anatomia-litra', topic: 'Skąd się wzięły rekordowe ceny paliw w 2026 roku',  category: 'swiat', seoTitle: 'Anatomia litra — kryzys paliwowy 2026 i ceny paliw w Polsce' },
  { slug: 'anatomia-predkosci', topic: 'Jak działa szybki samochód: turbo, oznaczenia, marki i hipersamochody',  category: 'swiat', seoTitle: 'Anatomia prędkości — jak działa samochód i kultura motoryzacji' },
  { slug: 'anatomia-lustra', topic: 'Czy AI coś czuje? Claude o emocjach modeli, głośnych incydentach i granicach własnej wiedzy', category: 'swiat', seoTitle: 'Anatomia lustra — czy sztuczna inteligencja czuje? Claude o emocjach AI' },
  { slug: 'anatomia-pragnienia', topic: 'Czy w Meksyku cola jest tańsza od wody i co naprawdę robią z wodą Coca-Cola i Nestlé', category: 'swiat', seoTitle: 'Anatomia pragnienia — Coca-Cola, Nestlé i woda: fakty kontra mity' },
  { slug: 'anatomia-muszli', topic: 'Czy Shell to najgorszy koncern naftowy? Nigeria, klimat, afery i porównanie z resztą branży', category: 'swiat', seoTitle: 'Anatomia muszli — afery Shella na tle BP, Exxona, Chevronu, Total i Orlenu' },
  { slug: 'anatomia-bariery', topic: 'Concorde: kto nim latał, dlaczego spadł i czemu dziś nikt nie lata szybciej niż dźwięk', category: 'swiat', seoTitle: 'Anatomia bariery — historia Concorde’a, katastrofa z 2000 roku i przyszłość lotów naddźwiękowych' },
  { slug: 'anatomia-glodu', topic: 'Dlaczego świat, który produkuje dość jedzenia, wciąż nie rozwiązał problemu głodu', category: 'swiat', seoTitle: 'Anatomia głodu — dlaczego wciąż jest głód, mimo że jedzenia wystarcza' },
  { slug: 'anatomia-glosu', topic: 'Afery FIFA od Havelange’a do Infantino: łapówki, Katar, FIFAgate i co zostało po nich', category: 'swiat', seoTitle: 'Anatomia głosu — korupcja w FIFA od Havelange’a do Infantino, Katar, FIFAgate i mundial 2026' },
  { slug: 'anatomia-kopii', topic: 'Teleportacja kwantowa: co naprawdę przeniesiono, jak to działa i czy przeniesie kiedyś człowieka', category: 'swiat', seoTitle: 'Anatomia kopii — jak działa teleportacja kwantowa i czy da się teleportować człowieka' },
  { slug: 'anatomia-kubitu', topic: 'Jak działa komputer kwantowy, z czego się go buduje i do czego naprawdę się przyda', category: 'swiat', seoTitle: 'Anatomia kubitu — jak działa komputer kwantowy i do czego się przyda' },
];
