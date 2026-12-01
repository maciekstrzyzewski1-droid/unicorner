#!/usr/bin/env bash
# Certyfikat HTTPS GitHub Pages dla domeny za proxy Cloudflare: kontrola i odnawianie.
#
# Po co: GitHub Pages wystawia certyfikat Let's Encrypt dla unicorner.pl, ale nie odnawia go,
# gdy DNS wskazuje na proxy Cloudflare (stan „bad_authz”). Wygasły certyfikat przy Cloudflare
# „Full (strict)” to błąd 526 na całej stronie (tak było 29–30.11.2026).
#
# Uruchamia go .github/workflows/certyfikat.yml (co tydzień i ręcznie). Tryby:
#   sprawdz  tylko raport: niczego nie zmienia ani nie zgłasza (zgłoszenia robią odnow i wymus)
#   odnow    odnawia, gdy do wygaśnięcia zostało < PROG_DNI dni albo certyfikat jest w złym stanie;
#            gdy certyfikat jest dobry: włącza proxy rekordom, które go nie mają, i wraca do „Full (strict)”
#   wymus    odnawia od razu
# Odnawianie: Cloudflare „Full” (bezpiecznik) → rekordy DNS domeny i www na „DNS only” → domena
# w GitHub Pages usunięta i dodana ponownie → czekanie na nowy certyfikat → wymuszanie HTTPS →
# proxy z powrotem → „Full (strict)” → sprawdzenie strony. Przy każdym błędzie: domena wraca do Pages,
# proxy wraca, Cloudflare zostaje na „Full” (strona działa), powstaje zgłoszenie (issue) na GitHubie
# z informacją, czy przywracanie się udało. Przebieg przerwany w połowie naprawia następny
# (brak domeny w Pages → dodaje ją; rekordy bez proxy → włącza proxy).
#
# Zmienne: GH_TOKEN (wbudowany token Actions: odczyt Pages i zgłoszenia), PAGES_TOKEN (token GitHub tylko
# do tego repo, Administration + Pages: Read and write; zmiana domeny w Pages wymaga Administration, którego
# wbudowany token nie dostaje; dostęp sprawdzany co przebieg bez zmian przez …/pages/health),
# REPO (właściciel/repo), CF_TOKEN, CF_ZONE.
# Opcjonalne: DOMENA (unicorner.pl), PROG_DNI (30), CZEKAJ_MIN (60), DNS_MIN (5), SEN (sleep; testy podają „true”).
# Tokenów nigdy nie wypisujemy. Repo jest publiczne: do zgłoszeń i podsumowania nie trafia treść obcych
# rekordów DNS ani daty ważności tokenów. Test na atrapach API: narzedzia/certyfikat/test.sh.
set -euo pipefail

TRYB="${1:-sprawdz}"
DOMENA="${DOMENA:-unicorner.pl}"
PROG_DNI="${PROG_DNI:-30}"
CZEKAJ_MIN="${CZEKAJ_MIN:-60}"
DNS_MIN="${DNS_MIN:-5}"
SEN="${SEN:-sleep}"
CF_API="https://api.cloudflare.com/client/v4"
TYTUL_BLEDU="Certyfikat $DOMENA: odnowienie nie powiodło się"
TYTUL_DOSTEPU="Certyfikat $DOMENA: automat nie ma dostępu do ustawień Pages"
TYTUL_TOKEN_CF="Token Cloudflare dla automatu certyfikatu wygasa"
TYTUL_TOKEN_GH="Token GitHub dla automatu certyfikatu wygasa"
INSTRUKCJA_TOKENU="Nowy token: GitHub → Settings → Developer settings → Fine-grained tokens → „unicorner-certyfikat-pages” → Regenerate token (albo nowy: tylko repo \`${REPO:-?}\`, Repository permissions: Administration i Pages — Read and write, ważny rok), potem podmień sekret \`PAGES_TOKEN\` w Settings → Environments → cloudflare."

log() { printf '%s %s\n' "$(date -u +%H:%M:%S)" "$*" >&2; }
podsumuj() {
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then printf '%s\n' "$*" >> "$GITHUB_STEP_SUMMARY"; fi
  log "$*"
}
czekaj() { "$SEN" "$1"; }

# --- Cloudflare -----------------------------------------------------------------------------
# Funkcje zwracają błąd jawnie (return 1): wywołane w „||” albo w trapie nie mają errexit.
cf() { # cf METODA ŚCIEŻKA [JSON] → wypisuje odpowiedź; błąd API = kod 1
  local metoda="$1" sciezka="$2" dane="${3:-}" odp
  if [ -n "$dane" ]; then
    odp=$(curl -sS --max-time 30 -X "$metoda" "$CF_API$sciezka" \
      -H "Authorization: Bearer $CF_TOKEN" -H "Content-Type: application/json" --data "$dane") || { log "Cloudflare $metoda $sciezka: brak połączenia"; return 1; }
  else
    odp=$(curl -sS --max-time 30 -X "$metoda" "$CF_API$sciezka" \
      -H "Authorization: Bearer $CF_TOKEN") || { log "Cloudflare $metoda $sciezka: brak połączenia"; return 1; }
  fi
  if [ "$(jq -r '.success // false' <<<"$odp" 2>/dev/null)" != "true" ]; then
    log "Cloudflare $metoda $sciezka: błąd $(jq -c '.errors // empty' <<<"$odp" 2>/dev/null | head -c 300)"
    return 1
  fi
  printf '%s' "$odp"
}
ssl_teraz() { cf GET "/zones/$CF_ZONE/settings/ssl" | jq -r '.result.value'; }
ssl_ustaw() { # full | strict
  local auto
  auto=$(cf GET "/zones/$CF_ZONE/settings/ssl_automatic_mode" | jq -r '.result.value' 2>/dev/null) || auto="?"
  # w trybie automatycznym Cloudflare sam dobiera tryb; ręczna zmiana wymaga „custom”
  if [ "$auto" = "auto" ]; then cf PATCH "/zones/$CF_ZONE/settings/ssl_automatic_mode" '{"value":"custom"}' >/dev/null || return 1; fi
  cf PATCH "/zones/$CF_ZONE/settings/ssl" "{\"value\":\"$1\"}" >/dev/null || return 1
  log "Cloudflare SSL/TLS ustawione na: $1"
}
rekordy() { # jeden obiekt JSON na linię: id, name, type, content, proxied (A/AAAA/CNAME domeny i www)
  local n
  for n in "$DOMENA" "www.$DOMENA"; do
    cf GET "/zones/$CF_ZONE/dns_records?name=$n&per_page=50" \
      | jq -c '.result[] | select(.type=="A" or .type=="AAAA" or .type=="CNAME") | {id, name, type, content, proxied}' \
      || return 1
  done
}
proxy_ustaw() { # proxy_ustaw true|false "id id ..."; błąd, jeśli choć jeden rekord się nie zmienił
  local wartosc="$1" id n=0 rc=0
  for id in $2; do
    if cf PATCH "/zones/$CF_ZONE/dns_records/$id" "{\"proxied\":$wartosc}" >/dev/null; then n=$((n + 1)); else rc=1; fi
  done
  log "DNS: proxy=$wartosc dla $n rekordów$([ "$rc" = 1 ] && echo ' (część się nie udała)')"
  return "$rc"
}
wskazuje_na_github() { # czy treść rekordu prowadzi do GitHub Pages
  case "$1" in
    185.199.108.153|185.199.109.153|185.199.110.153|185.199.111.153) return 0 ;;
    2606:50c0:8000::153|2606:50c0:8001::153|2606:50c0:8002::153|2606:50c0:8003::153) return 0 ;;
    *.github.io|*.github.io.) return 0 ;;
    "$DOMENA"|"$DOMENA.") return 0 ;;  # www jako CNAME na domenę główną
    *) return 1 ;;
  esac
}

# --- GitHub Pages ---------------------------------------------------------------------------
# Odczyt Pages idzie wbudowanym tokenem (pages: read): działa także przy zepsutym PAGES_TOKEN, więc
# bezpiecznik „Full” zawsze zdąży zadziałać. Zapis idzie tokenem PAGES_TOKEN (wymaga Administration + Pages).
gh_pages() { GH_TOKEN="${PAGES_TOKEN:-$GH_TOKEN}" gh "$@"; }
pages() { gh api "repos/$REPO/pages"; }
pages_ustaw() { # pages_ustaw 'JSON'
  gh_pages api -X PUT "repos/$REPO/pages" --input - <<<"$1" >/dev/null
}
# Kontrola DNS Pages (GET …/pages/health) wymaga tych samych uprawnień co zapis, a niczego nie zmienia:
# sprawdza dostęp PAGES_TOKEN co tydzień. Wypisuje status i nagłówki odpowiedzi (bez tokenu); nie do logu.
dostep_pages() { gh_pages api -i "repos/$REPO/pages/health" 2>&1 || true; }
dni_do() { # dni od dziś do RRRR-MM-DD; brak daty = -1
  if [ -z "$1" ]; then echo -1; return; fi
  echo $(( ($(date -u -d "$1" +%s) - $(date -u +%s)) / 86400 ))
}
dobry_stan() { case "$1" in approved|issued) return 0 ;; *) return 1 ;; esac; }

# --- Strona i zgłoszenia ---------------------------------------------------------------------
strona_dziala() { # domena i www odpowiadają przez Cloudflare (200 albo przekierowanie)
  local u kod i
  for u in "https://$DOMENA/" "https://www.$DOMENA/"; do
    kod=000
    for i in 1 2 3 4 5 6; do
      kod=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$u" || true)
      case "$kod" in 200|301|302|308) break ;; esac
      czekaj 20
    done
    case "$kod" in
      200|301|302|308) log "$u → $kod" ;;
      *) log "$u → $kod"; return 1 ;;
    esac
  done
}
# Zgłoszenia automatu rozpoznajemy po tytule i autorze (bot github-actions): repo jest publiczne,
# więc zgłoszenia o tym samym tytule od innych osób automat pomija.
zgloszenie_nr() { # numer otwartego zgłoszenia automatu o tym tytule albo pusto
  gh issue list -R "$REPO" --state open --limit 50 --json number,title,author \
    --jq "map(select(.title == \"$1\" and .author.login == \"app/github-actions\"))[0].number // empty" 2>/dev/null || true
}
zglos() { # zglos "tytuł" "treść": nowe zgłoszenie albo komentarz w otwartym o tym samym tytule
  local nr
  if [ "$TRYB" = sprawdz ]; then log "(sprawdz: bez zgłoszenia) $1"; return 0; fi
  nr=$(zgloszenie_nr "$1")
  if [ -n "$nr" ]; then
    gh issue comment "$nr" -R "$REPO" --body "$2" >/dev/null 2>&1 || log "Nie udało się dopisać do zgłoszenia #$nr"
  else
    gh issue create -R "$REPO" --title "$1" --body "$2" >/dev/null 2>&1 || log "Nie udało się założyć zgłoszenia"
  fi
  log "Zgłoszenie: $1"
}
zamknij() { # zamknij "tytuł" "komentarz": zamyka otwarte zgłoszenie automatu o tym tytule, jeśli jest
  local nr
  if [ "$TRYB" = sprawdz ]; then return 0; fi
  nr=$(zgloszenie_nr "$1")
  if [ -z "$nr" ]; then return 0; fi
  if gh issue close "$nr" -R "$REPO" --comment "$2" >/dev/null 2>&1; then log "Zamknięte zgłoszenie #$nr: $1"
  else log "Nie udało się zamknąć zgłoszenia #$nr"; fi
}
zamknij_po_sukcesie() { # certyfikat dobry, Cloudflare „Full (strict)”, strona działa: zgłoszenie o błędzie nieaktualne
  zamknij "$TYTUL_BLEDU" "Rozwiązane: certyfikat \`$STAN\`, ważny do ${DO:-?}, Cloudflare „Full (strict)”, strona działa."
}

# --- Start -------------------------------------------------------------------------------------
for v in GH_TOKEN REPO CF_TOKEN CF_ZONE; do
  if [ -z "${!v:-}" ]; then echo "Brak zmiennej $v (sekrety środowiska „cloudflare”: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ZONE_ID)" >&2; exit 2; fi
done
case "$TRYB" in sprawdz|odnow|wymus) ;; *) echo "Nieznany tryb: $TRYB (sprawdz | odnow | wymus)" >&2; exit 2 ;; esac
for p in curl jq gh date; do command -v "$p" >/dev/null || { echo "Brak programu $p" >&2; exit 2; }; done

# token użytkownika da się zweryfikować tym adresem; token konta nie — wtedy status „nieznany”,
# a o tym, czy działa, rozstrzygają kolejne zapytania do strefy (padną, zanim cokolwiek zmienimy)
TOKEN_CF=$(cf GET "/user/tokens/verify") || TOKEN_CF='{}'
TOKEN_STATUS=$(jq -r '.result.status // "nieznany"' <<<"$TOKEN_CF")
TOKEN_DO=$(jq -r '.result.expires_on // ""' <<<"$TOKEN_CF")
TOKEN_GH="brak"; KOD_GH=""; TOKEN_GH_DO=""
if [ -n "${PAGES_TOKEN:-}" ]; then
  ODP_GH=$(dostep_pages | tr -d '\r')
  KOD_GH=$(grep -oE '^HTTP/[0-9.]+ [0-9]{3}|\(HTTP [0-9]{3}\)' <<<"$ODP_GH" | head -n 1 | grep -oE '[0-9]{3}' | tail -n 1 || true)
  TOKEN_GH_DO=$(sed -n 's/^github-authentication-token-expiration: *//Ip' <<<"$ODP_GH" | head -n 1 | cut -c1-10 || true)
  # uprawnienia GitHub sprawdza przed walidacją, więc 400/422 też znaczą „dostęp jest”;
  # 5xx, 429 i brak odpowiedzi to awaria przejściowa: niczego nie rozstrzygamy
  case "$KOD_GH" in
    2??|400|422) TOKEN_GH="działa" ;;
    401|403|404) TOKEN_GH="bez dostępu (HTTP $KOD_GH)" ;;
    *) TOKEN_GH="nie udało się sprawdzić${KOD_GH:+ (HTTP $KOD_GH)}" ;;
  esac
fi
# Odczyt Pages z ponowieniem; gdy się nie da, nie wiemy, czy certyfikat jest ważny: bezpiecznie przechodzimy
# na „Full” (strona działa także z wygasłym certyfikatem), a następny udany przebieg wraca do „Full (strict)”.
P=""
for i in 1 2 3; do
  if P=$(pages); then break; fi
  P=""; if [ "$i" -lt 3 ]; then czekaj 20; fi
done
if [ -z "$P" ]; then
  log "Nie udało się odczytać ustawień GitHub Pages"
  if [ "$TRYB" != sprawdz ]; then
    ssl_ustaw full || true
    zglos "$TYTUL_BLEDU" "Automat nie mógł odczytać ustawień GitHub Pages (przebieg: ${GITHUB_SERVER_URL:-https://github.com}/$REPO/actions/runs/${GITHUB_RUN_ID:-?}). Na wszelki wypadek Cloudflare przestawiony na „Full” (strona działa także z wygasłym certyfikatem); następny udany przebieg wróci do „Full (strict)”."
  fi
  exit 1
fi
CNAME=$(jq -r '.cname // ""' <<<"$P")
STAN=$(jq -r '.https_certificate.state // "brak"' <<<"$P")
DO=$(jq -r '.https_certificate.expires_at // ""' <<<"$P")
DNI=$(dni_do "$DO")
SSL=$(ssl_teraz)
REK=$(rekordy)

podsumuj "## Certyfikat $DOMENA ($TRYB)"
podsumuj "- GitHub Pages: domena \`${CNAME:-(brak)}\`, certyfikat \`$STAN\`, ważny do ${DO:-?} ($DNI dni)"
podsumuj "- Cloudflare SSL/TLS: \`$SSL\`; token: \`$TOKEN_STATUS\`; token GitHub do Pages (\`PAGES_TOKEN\`): $TOKEN_GH"
ZLE_CELE=0
while IFS= read -r r; do
  if [ -z "$r" ]; then continue; fi
  tresc=$(jq -r '.content' <<<"$r")
  if wskazuje_na_github "$tresc"; then cel="$tresc"; else cel="(nie wskazuje na GitHub Pages)"; ZLE_CELE=1; fi
  podsumuj "- DNS: $(jq -r '"\(.type) \(.name)"' <<<"$r") → $cel, proxy: $(jq -r '.proxied' <<<"$r")"
done <<<"$REK"
MA_APEX=$(jq -s --arg d "$DOMENA" 'map(select(.name == $d)) | length' <<<"$REK")
MA_WWW=$(jq -s --arg d "www.$DOMENA" 'map(select(.name == $d)) | length' <<<"$REK")

if [ "$TOKEN_STATUS" != active ] && [ "$TOKEN_STATUS" != nieznany ]; then echo "Token Cloudflare ma status $TOKEN_STATUS" >&2; exit 1; fi
if [ -n "$TOKEN_DO" ] && [ "$(dni_do "${TOKEN_DO:0:10}")" -lt 30 ]; then
  zglos "$TYTUL_TOKEN_CF" \
    "Token z sekretu \`CLOUDFLARE_API_TOKEN\` wygasa w ciągu 30 dni. Utwórz nowy (Zone·DNS·Edit + Zone·Zone Settings·Edit, tylko $DOMENA) i podmień sekret w środowisku „cloudflare”."
elif [ "$TOKEN_STATUS" = active ]; then
  zamknij "$TYTUL_TOKEN_CF" "Rozwiązane: token Cloudflare ma ponad 30 dni ważności albo nie wygasa."
fi
# PAGES_TOKEN: brak albo brak dostępu = zgłoszenie i czerwony przebieg (strona działa dalej: gdy certyfikat
# zbliży się do wygaśnięcia, sprawdzenie zapisu przed zmianami padnie, a bezpiecznik ustawi „Full”)
DO_NAPRAWY=0
case "$TOKEN_GH" in
  brak)
    DO_NAPRAWY=1
    if [ "$TRYB" != sprawdz ]; then
      zglos "$TYTUL_DOSTEPU" "Brak sekretu \`PAGES_TOKEN\` w środowisku „cloudflare”, więc automat nie odnowi certyfikatu (wbudowany token GitHub Actions nie dostaje uprawnienia Administration). $INSTRUKCJA_TOKENU"
    fi ;;
  "bez dostępu"*)
    DO_NAPRAWY=1
    if [ "$TRYB" != sprawdz ]; then
      zglos "$TYTUL_DOSTEPU" "Token z sekretu \`PAGES_TOKEN\` nie ma dostępu do ustawień Pages (HTTP $KOD_GH): wygasł, został usunięty albo nie ma uprawnień Administration i Pages (Read and write). Strona działa; gdy certyfikat zbliży się do wygaśnięcia, automat przełączy Cloudflare na „Full”, żeby nie było błędu 526. $INSTRUKCJA_TOKENU"
    fi ;;
  działa)
    zamknij "$TYTUL_DOSTEPU" "Rozwiązane: token z sekretu \`PAGES_TOKEN\` ma dostęp do ustawień Pages."
    if [[ "$TOKEN_GH_DO" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] && [ "$(dni_do "$TOKEN_GH_DO")" -lt 30 ]; then
      zglos "$TYTUL_TOKEN_GH" "Token z sekretu \`PAGES_TOKEN\` wygasa w ciągu 30 dni. $INSTRUKCJA_TOKENU"
    else
      zamknij "$TYTUL_TOKEN_GH" "Rozwiązane: token \`PAGES_TOKEN\` ma ponad 30 dni ważności albo nie wygasa."
    fi ;;
esac

POTRZEBA=0
if [ "$TRYB" = wymus ] || [ -z "$CNAME" ] || ! dobry_stan "$STAN" || [ "$DNI" -lt "$PROG_DNI" ]; then POTRZEBA=1; fi
podsumuj "- Odnowienie potrzebne: $([ "$POTRZEBA" = 1 ] && echo tak || echo nie) (próg: $PROG_DNI dni)"

if [ "$TRYB" = sprawdz ]; then
  KOD_SPRAWDZ=0
  if [ -z "$CNAME" ] || [ "$ZLE_CELE" = 1 ] || [ "$MA_APEX" = 0 ] || [ "$MA_WWW" = 0 ]; then
    podsumuj "- **Uwaga:** brak domeny w Pages albo rekordów DNS domeny/www, albo rekord nie wskazuje na GitHub Pages."
    KOD_SPRAWDZ=1
  fi
  case "$TOKEN_GH" in
    brak) podsumuj "- **Uwaga:** brak sekretu \`PAGES_TOKEN\` — automat nie odnowi certyfikatu."; KOD_SPRAWDZ=1 ;;
    "bez dostępu"*) podsumuj "- **Uwaga:** \`PAGES_TOKEN\` nie ma dostępu do ustawień Pages — automat nie odnowi certyfikatu."; KOD_SPRAWDZ=1 ;;
  esac
  exit "$KOD_SPRAWDZ"
fi

# --- Zanim cokolwiek zmienimy: rekordy muszą istnieć i prowadzić do GitHuba ------------------------
if [ "$MA_APEX" = 0 ] || [ "$MA_WWW" = 0 ] || [ "$ZLE_CELE" = 1 ]; then
  zglos "$TYTUL_BLEDU" "Rekordy DNS \`$DOMENA\` / \`www.$DOMENA\` nie istnieją albo któryś nie wskazuje na GitHub Pages (szczegóły w logu przebiegu). Automat niczego nie zmienił."
  exit 1
fi
WSZYSTKIE_IDS=$(jq -r '.id' <<<"$REK" | tr '\n' ' ')
BEZ_PROXY_IDS=$(jq -r 'select(.proxied != true) | .id' <<<"$REK" | tr '\n' ' ')

# --- Certyfikat dobry: samonaprawa proxy i powrót do „Full (strict)” ------------------------------
if [ "$POTRZEBA" = 0 ]; then
  if [ -n "${BEZ_PROXY_IDS// /}" ]; then
    proxy_ustaw true "$BEZ_PROXY_IDS" || { zglos "$TYTUL_BLEDU" "Nie udało się włączyć proxy Cloudflare dla rekordów domeny/www. Sprawdź DNS ręcznie."; exit 1; }
    podsumuj "- Włączone proxy dla rekordów, które go nie miały (np. po przerwanym przebiegu)."
    czekaj 60
  fi
  if [ "$SSL" = full ]; then
    ssl_ustaw strict
    czekaj 30
    if strona_dziala; then
      podsumuj "- Cloudflare wrócił na „Full (strict)”, strona działa."
    else
      ssl_ustaw full || true
      zglos "$TYTUL_BLEDU" "Certyfikat Pages jest dobry ($STAN, do $DO), ale strona nie działała przy „Full (strict)”. Cloudflare wrócił na „Full”, strona działa. Sprawdź ręcznie."
      exit 1
    fi
  fi
  if [ "$SSL" = full ] || [ "$SSL" = strict ]; then zamknij_po_sukcesie; fi
  exit "$DO_NAPRAWY"  # 1 = brak dostępu PAGES_TOKEN: przebieg na czerwono, żeby było widać, że trzeba działać
fi

# --- Odnawianie -------------------------------------------------------------------------------
STARY_DO="$DO"
ZMIENIONE_DNS=0
USUNIETA_DOMENA=0
OK=0
POWOD=""  # zdanie o przyczynie do zgłoszenia (bez sekretów i bez treści rekordów DNS)
if [ -z "$CNAME" ]; then
  # przerwany przebieg zostawił Pages bez domeny: wraca przy sprawdzeniu zapisu niżej
  USUNIETA_DOMENA=1
  CNAME="$DOMENA"
  podsumuj "- Pages nie ma domeny (przerwany przebieg?) — zostanie dodana ponownie."
fi
sprzatanie() {
  local kod=$? uwagi="" stan_strony
  if [ "$USUNIETA_DOMENA" = 1 ]; then pages_ustaw "{\"cname\":\"$CNAME\"}" || uwagi="$uwagi domena nie wróciła do ustawień Pages;"; fi
  if [ "$ZMIENIONE_DNS" = 1 ]; then proxy_ustaw true "$WSZYSTKIE_IDS" || uwagi="$uwagi proxy Cloudflare nie wróciło dla wszystkich rekordów;"; fi
  if [ "$OK" != 1 ]; then
    ssl_ustaw full || uwagi="$uwagi tryb SSL nie przestawił się na „Full”;"
    if [ -z "$uwagi" ]; then
      stan_strony="Domena jest w Pages, proxy Cloudflare włączone, tryb SSL „Full”, więc strona działa."
    else
      stan_strony="**UWAGA — sprawdź ręcznie, strona może nie działać:**$uwagi Następny przebieg spróbuje to naprawić."
    fi
    zglos "$TYTUL_BLEDU" "Automat nie odnowił certyfikatu (przebieg: ${GITHUB_SERVER_URL:-https://github.com}/$REPO/actions/runs/${GITHUB_RUN_ID:-?}). ${POWOD:+Przyczyna: $POWOD }$stan_strony Ostatni odczyt certyfikatu: \`$STAN\`, ważny do ${DO:-?}."
    podsumuj "- **Odnowienie nie powiodło się.** ${uwagi:-Strona zostaje na „Full” i działa.} Zgłoszenie założone."
    if [ "$kod" = 0 ]; then kod=1; fi
  fi
  exit "$kod"
}
trap sprzatanie EXIT

# Prawo zapisu do Pages sprawdzamy, zanim cokolwiek zmienimy: zapis tej samej domeny (bez zmian) albo
# przywrócenie domeny, której brakuje po przerwanym przebiegu. Porażka = bezpiecznik „Full” w sprzatanie.
if ! pages_ustaw "{\"cname\":\"$CNAME\"}"; then
  POWOD="zapis ustawień Pages nie udał się przy sprawdzeniu przed zmianami (najczęściej sekret \`PAGES_TOKEN\`: brak, wygasł albo bez uprawnień Administration i Pages — Read and write; szczegóły w logu przebiegu). $INSTRUKCJA_TOKENU"
  log "Zapis ustawień Pages nie udał się (sprawdzenie przed zmianami)"
  exit 1
fi
USUNIETA_DOMENA=0

ssl_ustaw full
ZMIENIONE_DNS=1
proxy_ustaw false "$WSZYSTKIE_IDS"
log "Czekam $DNS_MIN min, aż DNS zacznie wskazywać prosto na GitHub"
czekaj $((DNS_MIN * 60))

USUNIETA_DOMENA=1
pages_ustaw '{"cname":null}'
czekaj 15
pages_ustaw "{\"cname\":\"$CNAME\"}"
USUNIETA_DOMENA=0
log "Domena dodana ponownie w Pages; czekam na certyfikat (do $CZEKAJ_MIN min)"

MINUT=0        # liczone przejściami pętli (każde to ok. minuta), nie zegarem — test na atrapach nie czeka
PONOWIONO=0
WIDZIANO_ZLY=0 # czy po ponownym dodaniu domeny GitHub pokazał stan inny niż gotowy (= wystawia nowy)
while :; do
  czekaj 60
  MINUT=$((MINUT + 1))
  if [ "$MINUT" -gt "$CZEKAJ_MIN" ]; then
    POWOD="GitHub nie wystawił nowego certyfikatu w ciągu $CZEKAJ_MIN min."
    log "Brak nowego certyfikatu po $CZEKAJ_MIN min"
    exit 1
  fi
  P=$(pages) || continue
  STAN=$(jq -r '.https_certificate.state // "brak"' <<<"$P")
  DO=$(jq -r '.https_certificate.expires_at // ""' <<<"$P")
  log "Po $MINUT min: certyfikat $STAN, ważny do ${DO:-?}"
  if ! dobry_stan "$STAN"; then WIDZIANO_ZLY=1; fi
  # gotowe: dobry stan, ważny dłużej niż próg i naprawdę nowy (późniejsza data albo przeszedł przez wystawianie)
  if dobry_stan "$STAN" && [ "$(dni_do "$DO")" -gt "$PROG_DNI" ] \
    && { [ "$WIDZIANO_ZLY" = 1 ] || [ -z "$STARY_DO" ] || [[ "$DO" > "$STARY_DO" ]]; }; then break; fi
  if [ "$PONOWIONO" = 0 ] && [ "$MINUT" -ge 20 ] && { [ "$STAN" = errored ] || [ "$STAN" = bad_authz ]; }; then
    log "Stan $STAN po $MINUT min — dodaję domenę jeszcze raz"
    USUNIETA_DOMENA=1
    pages_ustaw '{"cname":null}'
    czekaj 15
    pages_ustaw "{\"cname\":\"$CNAME\"}"
    USUNIETA_DOMENA=0
    PONOWIONO=1
  fi
done
podsumuj "- Nowy certyfikat: \`$STAN\`, ważny do $DO"

for i in 1 2 3 4 5 6 7 8 9 10; do
  if pages_ustaw '{"https_enforced":true}' 2>/dev/null; then log "Wymuszanie HTTPS w Pages włączone"; break; fi
  if [ "$i" = 10 ]; then log "Uwaga: nie udało się włączyć wymuszania HTTPS w Pages (Cloudflare i tak przekierowuje na HTTPS)"; fi
  czekaj 30
done

proxy_ustaw true "$WSZYSTKIE_IDS"
ZMIENIONE_DNS=0
czekaj 60
ssl_ustaw strict
czekaj 30
if ! strona_dziala; then POWOD="po odnowieniu strona nie odpowiadała przy „Full (strict)”."; exit 1; fi
OK=1
podsumuj "- **Gotowe:** certyfikat odnowiony, proxy włączone, Cloudflare „Full (strict)”, strona działa."
zamknij_po_sukcesie
