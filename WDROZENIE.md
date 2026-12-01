# Wdrożenie

Dwa niezależne tory: **strona** (automatyczny deploy z GitHuba) i **Worker** (ręcznie w panelu Cloudflare).
Stan na 2026-11-21, Worker w wersji 15 (`GET /health` → `version: 15`; konta, kredyty, udostępnianie, powtórki, PDF-y ze skanami, dłuższe odpowiedzi AI, zapis na powiadomienia).

---

## Strona (Astro → GitHub Pages i Cloudflare Workers)

Nic nie trzeba wgrywać ręcznie. Push na `main` uruchamia `.github/workflows/deploy.yml`:
`npm ci` → `npm run build` → test treści (`narzedzia/tresc-check`) → test hostingu (`narzedzia/hosting/sprawdz.mjs`) → publikacja `dist/`. Domena `unicorner.pl` pochodzi z `public/CNAME`.

### Drugi cel publikacji: Cloudflare Workers

Od 1.12.2026 stronę unicorner.pl serwuje Cloudflare Workers: Worker `unicorner-strona` (same pliki statyczne,
`wrangler.jsonc`) jest podpięty trasą `unicorner.pl/*` (Route na rekordach DNS z proxy, bez zmiany DNS), adres zapasowy:
https://unicorner-strona.unicorner.workers.dev. Przekierowania (`_redirects`) generuje integracja Astro przy buildzie,
nagłówki cache są w `public/_headers`, nagłówki bezpieczeństwa dokłada reguła strefy. `www.unicorner.pl` przekierowuje
na `https://unicorner.pl/…` reguła Redirect Rules w strefie.
Do sprzątania `deploy.yml` publikuje `dist/` także na GitHub Pages (job `deploy`) — to cel wycofania.
- Wycofanie (gdyby Worker zawiódł): Cloudflare → Workers → `unicorner-strona` → Domains → trasa `unicorner.pl/*` → usuń.
  Ruch wraca wtedy do GitHub Pages (rekordy A wskazują na GitHub do czasu sprzątania). Trasa ma też tryb „fail open”:
  przy awarii Workera żądania same idą do GitHub Pages.
- Worker `unicorner-strona` utworzono raz ręcznie w panelu Cloudflare (rola Editor nie potrafi tworzyć Workerów).
- Środowisko `cloudflare` (Settings → Environments → cloudflare; wdrożenia tylko z `main`) ma sekret
  `CLOUDFLARE_WORKERS_TOKEN` i zmienną `CLOUDFLARE_ACCOUNT_ID`.
- Token to token **konta** Cloudflare: Workers w zakresie „Specified Workers” = `unicorner-strona`, rola Editor, plus
  Zone · Workers Routes · Edit dla `unicorner.pl`. Ważny rok.
- Gdy token wygaśnie: job `deploy-cloudflare` robi się czerwony, a strona dalej działa na ostatniej wersji. Utwórz nowy token
  konta z tym samym zakresem (Cloudflare → Manage Account → Account API Tokens) i podmień sekret
  `CLOUDFLARE_WORKERS_TOKEN`.
- `wranglerVersion` w `deploy.yml` to zwykły tekst, Dependabot go nie podbija. Aktualizuj ręcznie co jakiś czas (`npm view wrangler version`), osobnym PR-em.
- Pliki w `/fonts/*` (w tym `fonty.css` i `fonty-artykul.css`) mają cache 30 dni. Po zmianie tych plików CSS zmień nazwę pliku
  (i odwołania do niego), inaczej powracający odwiedzający zobaczą starą wersję do 30 dni.
- Narzędzia w `narzedzia/hosting/`: `sprawdz.mjs` (`node narzedzia/hosting/sprawdz.mjs dist`) działa w CI na PR-ach i przy deployu,
  `porownaj.mjs` uruchamia się ręcznie i porównuje odpowiedzi dwóch adresów.

Jednorazowo w ustawieniach repo: **Settings → Pages → Source = „GitHub Actions"**.
Przed pushem uruchom lokalnie `npm run build`, `node narzedzia/tresc-check/sprawdz.mjs dist` i `node narzedzia/hosting/sprawdz.mjs dist`.
Testy jednostkowe mają kurs językowy (`node --test "narzedzia/jezyki-check/*.test.mjs"`) i hosting (`node --test "narzedzia/hosting/*.test.mjs"`).
Na pull requestach CI (`.github/workflows/build-pr.yml`) robi build, test treści, testy jednostkowe hostingu i kontrolę `dist` pod hosting
(`sprawdz.mjs`), kontrolę danych kursów językowych, testy jednostkowe kursu językowego,
test sieciowy i test dymny strony kursu językowego w Chromium. GitHub uruchamia też CodeQL i Dependabota
(akcje i npm co tydzień, zgrupowane).
Treść strony edytuje się w `src/` i `public/`.

### Certyfikat HTTPS (automat)

Automat nie jest używany i zostanie usunięty po przeniesieniu strony na Cloudflare Workers. Poniżej opis na wypadek powrotu.

Domena stoi za proxy Cloudflare, więc GitHub Pages nie odnawia sam certyfikatu `unicorner.pl`. Robi to `.github/workflows/certyfikat.yml` (co poniedziałek
i ręcznie: Actions → „Certyfikat strony” → Run workflow), logika w `narzedzia/certyfikat/odnow.sh`, test na atrapach API
w `narzedzia/certyfikat/test.sh` (uruchamia go CI na PR-ach). Gdy do wygaśnięcia zostaje < 30 dni, automat odnawia certyfikat (kroki w `odnow.sh`). Przy błędzie
powstaje zgłoszenie (issue), które automat sam zamyka po udanym przebiegu; przebieg przerwany w połowie naprawia następny.
Sekrety w środowisku `cloudflare` (Settings → Environments → cloudflare → Environment secrets; środowisko dopuszcza
tylko gałąź `main`):
- `CLOUDFLARE_API_TOKEN`: Zone·DNS·Edit + Zone·Zone Settings·Edit, tylko strefa `unicorner.pl`, bez wygaśnięcia.
- `CLOUDFLARE_ZONE_ID`.
- `PAGES_TOKEN`: token GitHub fine-grained „unicorner-certyfikat-pages”, tylko repo `unicorner`, Repository permissions
  Administration + Pages: Read and write, ważny rok. Zmiana domeny w Pages wymaga Administration, a wbudowany
  `GITHUB_TOKEN` tego uprawnienia nie dostaje (pierwsza próba 1.12.2026: HTTP 403). Każdy przebieg sprawdza dostęp
  tokenu bez zmian (`GET …/pages/health` wymaga tych samych uprawnień); brak dostępu = zgłoszenie i czerwony przebieg.
  30 dni przed wygaśnięciem automat zakłada
  zgłoszenie; wtedy: GitHub → Settings → Developer settings → Fine-grained tokens → Regenerate token i podmiana sekretu.

---

## Worker (`worker.js`, Cloudflare)

`wrangler.jsonc` w katalogu głównym dotyczy wyłącznie Workera strony `unicorner-strona`. Worker API (`worker.js`, `red-queen-3002`) nadal wdraża się ręcznie w panelu (wklejenie kodu), **nie** przez `wrangler deploy` z katalogu repo, bo wrangler wziąłby nazwę i pliki strony z `wrangler.jsonc`:
**Workers → `red-queen-3002` → Edit code → podmień całość na `worker.js` → Deploy.**
Endpointy i pełna lista zmiennych są w komentarzu na górze `worker.js`.

### Wymagane przed wdrożeniem (inaczej Worker zwróci błąd 500)

Bindingi (Workers → `red-queen-3002` → Settings → Bindings):
- `UC_KV`: namespace KV (opinie; awaryjnie limity na IP).
- `DB`: baza D1 `unicorner-db` (konta, sesje, talie, kredyty). Tabele tworzą się same przy pierwszym uruchomieniu.

Zmienne i sekrety (Settings → Variables and Secrets):
- `ANTHROPIC_API_KEY`: klucz do AI.
- `ADMIN_CODE`: długi kod do panelu moderacji opinii (to hasło admina, nie dawaj go nikomu).
- `ALLOWED_ORIGIN`: `https://unicorner.pl` (kilka adresów po przecinku, np. dodatkowo `https://www.unicorner.pl`).
- opcjonalnie `ADMIN_EMAILS`: Twoje maile (po przecinku), konta bez limitu generowań.
- opcjonalnie `FREE_MONTHLY_CREDITS`: darmowe kredyty na konto na miesiąc (domyślnie 30).
- opcjonalnie `IP_SALT` (sekret): osobna, długa losowa wartość do skrótów w licznikach limitów. Bez niej Worker używa `ADMIN_CODE`. Ustawienie lub zmiana zeruje tylko bieżące liczniki.
- `ACCESS_CODE`: stary wspólny kod, od wersji 9 nieużywany. Można usunąć.
- `EO_API_KEY` (sekret) i `EO_LIST_ID`: zapis na powiadomienia o nowych materiałach (EmailOctopus). Bez nich `POST /newsletter` odpowiada 503 „Zapisy jeszcze nie działają”, reszta Workera działa normalnie.

Logowanie używa Google Identity Services. Identyfikator klienta (`GOOGLE_CLIENT_ID`) jest wpisany w `worker.js` i jest publiczny z założenia.

### Po wdrożeniu Workera

- `GET https://red-queen-3002.unicorner.workers.dev/health` powinno zwrócić `{ok, version, db, kv, ai_key}`: `version` 15, reszta na `true`.

### Powiadomienia e-mail (EmailOctopus)

Konfiguracja jednorazowa, **przed** mergem PR z formularzem albo zaraz po nim (bez sekretów formularz pokazuje „Zapisy jeszcze nie działają”):
1. Konto na emailoctopus.com (plan Free). Adres nadawcy na domenie `unicorner.pl` wymaga rekordów DNS w Cloudflare (SPF/DKIM), które EmailOctopus pokaże w panelu.
2. Nowa lista, np. „Unicorner — nowe materiały”. W zakładce **Consent & customisation** włącz **Double opt-in** i przetłumacz mail potwierdzający oraz stronę po potwierdzeniu na polski.
3. Integrations & API → utwórz klucz API. Jeśli na planie Free nie ma API, zatrzymaj się i daj znać (nie potwierdziliśmy tego przed wdrożeniem).
4. W Workerze dodaj `EO_API_KEY` (jako **Secret**) i `EO_LIST_ID` (ID listy z jej ustawień), wklej aktualny `worker.js`, Deploy.
5. Test: zapisz własny adres na stronie kursu. Ma przyjść mail z linkiem potwierdzającym, a kontakt ma mieć status „pending”, po kliknięciu „subscribed” i tagi `zgoda-v1` i `kurs-…`. Brak maila potwierdzającego = double opt-in nie działa, nie wysyłaj nic do tej listy.
6. Raz na kilka miesięcy usuń z listy kontakty, które nie potwierdziły zapisu (obiecuje to polityka prywatności).

---

# Checklista do ręcznego sprawdzenia po większej zmianie

**Opinie**
- [ ] `unicorner.pl/recenzje.html`: wyślij testową opinię (gwiazdki + tekst), ekran „Opinia wysłana".
- [ ] `unicorner.pl/moderacja.html`: wpisz `ADMIN_CODE`, opinia widoczna, Zatwierdź.
- [ ] Strona główna: zatwierdzona opinia pojawia się w pasku (cache do 60 s). Gdy Worker leży, pasek bierze `reviews.json`.
- [ ] Wyślij 6 opinii pod rząd: szósta dostaje komunikat o limicie dziennym (5/dobę/IP).
- [ ] Opinia < 10 znaków: błąd walidacji.

**Generator i konta**
- [ ] Logowanie przez Google działa, widać licznik kredytów.
- [ ] Generowanie z PDF (tekst) oraz z 1–2 zdjęć notatek (JPG z telefonu).
- [ ] Skan-PDF / zdjęcia kartek zapisane jako PDF: generator sam zamienia strony na obrazy (do 12 stron) i robi talię. Długi PDF: pod wynikiem informacja, z których stron powstała talia.
- [ ] `GET /health` zwraca `"version":15` (strona z nowym odczytem PDF wymaga Workera ≥ v10 — stary przyjmie najwyżej 4 obrazy).
- [ ] Zapisana talia widoczna w „Moje talie", udostępnienie linkiem (podgląd w `talia.html`) i zapis kopii na drugie konto.
- [ ] Konto bez kredytów dostaje czytelny komunikat, a nie błąd 500.
- [ ] iPhone: zdjęcie prosto z aparatu (HEIC). Safari zwykle konwertuje do JPG; jeśli poleci błąd odczytu, zgłosić.

**Strona główna**
- [ ] Neonowy napis UNICORNER (WebGL2) zapala się i przy scrollu wlatuje do nawigacji.
- [ ] Siatka 38 px ze światłem kursora; blask ramek kart przy myszy.
- [ ] Sekcja „Opinie” się pokazuje (Worker albo `reviews.json`).
- [ ] Telefon: płynny scroll, przy 390 px bez przewijania w bok.

---

# Ograniczenia, mówię wprost

- **Limit zdjęć: 4 na generowanie, kompresja do ~1400 px.** Powód: limit czasu CPU na darmowym planie Workers. Plan Paid ($5/mies.) zdejmuje limit.
- **Koszt zdjęć w API:** ~1500–2000 tokenów wejścia na zdjęcie. Generowanie ze zdjęć jest ~2–3× droższe niż z tekstu. Trzymają to w ryzach: limit 12 generowań/h na użytkownika, limit na IP (4× limit użytkownika, bo akademik i sieć komórkowa dzielą IP) i miesięczne kredyty.
- **Odczyt pisma ręcznego nie jest nieomylny.** Prompt każe pomijać nieczytelne fragmenty zamiast zgadywać, więc lepszy krótszy, pewny quiz niż zmyślony.
- **`moderacja.html` jest jawna w publicznym repo.** Bezpieczeństwo trzyma `ADMIN_CODE` (sekret w Cloudflare), nie ukrycie strony. Nie linkuj jej nigdzie.
- **Repo jest publiczne.** Nie wpisuj do kodu żadnych sekretów. Klucz Anthropic i `ADMIN_CODE` mają zostać wyłącznie w panelu Cloudflare.
