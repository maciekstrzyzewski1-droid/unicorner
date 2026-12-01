#!/usr/bin/env bash
# Test odnow.sh na atrapach API: podmienione `gh` i `curl` (katalog tymczasowy na początku PATH)
# udają GitHub Pages, Cloudflare i stronę. Bez sieci, bez tokenów, bez czekania (SEN=true).
# Uruchamia: CI (.github/workflows/build-pr.yml). Wymaga bash, jq, GNU date.
set -euo pipefail
cd "$(dirname "$0")"
SKRYPT="$PWD/odnow.sh"
BLEDY=0
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/bin"

# --- atrapa gh: GitHub Pages i zgłoszenia ---
# Tokeny: „pages” = PAGES_TOKEN (Administration + Pages: zapis), „x” = wbudowany token Actions (tylko odczyt Pages).
cat > "$TMP/bin/gh" <<'ATRAPA'
#!/usr/bin/env bash
M="$MOCK"
if [ "$1" = api ]; then
  shift; metoda=GET; naglowki=0; sciezka=""
  while [ $# -gt 0 ]; do
    case "$1" in
      -X) metoda="$2"; shift 2 ;;
      -i) naglowki=1; shift ;;
      --input) shift 2 ;;
      *) sciezka="$1"; shift ;;
    esac
  done
  echo "API[$GH_TOKEN] $metoda $sciezka" >> "$M/tokeny"
  # odmowa jak w prawdziwym gh: status w nagłówkach (-i) na stdout, komunikat z kodem na stderr
  odmowa() {
    if [ "$naglowki" = 1 ]; then printf 'HTTP/2.0 %s\r\n\r\n{"message":"odmowa"}' "$1"; fi
    echo "gh: odmowa (HTTP ${1%% *})" >&2; exit 1
  }
  # pat_zly = PAGES_TOKEN wygasł/usunięty (401); pat_bez_admin = token bez uprawnienia Administration
  if [ "$GH_TOKEN" = pages ] && [ -e "$M/pat_zly" ]; then odmowa "401 Unauthorized"; fi
  if [ "$sciezka" = repos/wlasciciel/repo/pages/health ]; then
    if [ -e "$M/health_503" ]; then odmowa "503 Service Unavailable"; fi   # przejściowa awaria GitHuba
    # kontrola DNS Pages wymaga Administration + Pages (zapis), jak zmiana domeny
    if [ "$GH_TOKEN" != pages ] || [ -e "$M/pat_bez_admin" ]; then odmowa "403 Forbidden"; fi
    if [ "$naglowki" = 1 ]; then
      printf 'HTTP/2.0 202 Accepted\r\nContent-Type: application/json\r\nGithub-Authentication-Token-Expiration: %s 00:00:00 UTC\r\n\r\n' "$(cat "$M/pat_do")"
    fi
    echo '{}'; exit 0
  fi
  if [ "$metoda" = GET ]; then
    if [ -e "$M/blad_odczytu" ]; then odmowa "502 Bad Gateway"; fi   # GitHub nie oddaje ustawień Pages
    if [ "$(cat "$M/cert_state")" = new ]; then
      n=$(( $(cat "$M/polls") + 1 )); echo "$n" > "$M/polls"
      if [ "$(cat "$M/scenariusz")" = ok ] && [ "$n" -ge 3 ]; then echo approved > "$M/cert_state"; date -u -d '+90 days' +%F > "$M/cert_expires"; fi
      if [ "$(cat "$M/scenariusz")" = blad ] && [ "$n" -ge 2 ]; then echo bad_authz > "$M/cert_state"; fi
    fi
    jq -n --arg c "$(cat "$M/cname")" --arg s "$(cat "$M/cert_state")" --arg e "$(cat "$M/cert_expires")" --argjson h "$(cat "$M/enforced")" \
      '{cname: (if $c == "" then null else $c end), https_enforced: $h, https_certificate: {state: $s, expires_at: $e}}'
    exit 0
  fi
  # zapis: tylko token z uprawnieniem Administration (PAGES_TOKEN), o ile scenariusz nie odbiera prawa
  if [ "$GH_TOKEN" != pages ] || [ -e "$M/pat_bez_admin" ] || [ "$(cat "$M/zapis_pages")" = nie ]; then
    echo "gh: Resource not accessible by integration (HTTP 403)" >&2; exit 1
  fi
  body=$(cat)
  echo "PAGES $body" >> "$M/dziennik"
  if jq -e 'has("cname")' <<<"$body" >/dev/null; then
    c=$(jq -r '.cname // ""' <<<"$body")
    if [ -z "$c" ]; then echo "" > "$M/cname"; echo new > "$M/cert_state"; echo false > "$M/enforced"
    elif [ "$c" != "$(cat "$M/cname")" ]; then echo "$c" > "$M/cname"; echo new > "$M/cert_state"; echo 0 > "$M/polls"; fi
  fi
  if jq -e 'has("https_enforced")' <<<"$body" >/dev/null; then
    if [ "$(cat "$M/cert_state")" = approved ]; then jq -r .https_enforced <<<"$body" > "$M/enforced"; else echo "HTTP 422" >&2; exit 1; fi
  fi
  exit 0
fi
if [ "$1" = issue ]; then
  # „otwarte” = na GitHubie wisi zgłoszenie #95 (atrapa zwraca je dla każdego tytułu)
  if [ "$2" = list ] && [ -e "$M/otwarte" ]; then echo 95; fi
  case "$2" in create|comment|close) echo "ZGLOSZENIE[$GH_TOKEN] $*" >> "$M/zgloszenia" ;; esac
  exit 0
fi
echo "atrapa gh: nieznane $*" >&2; exit 1
ATRAPA

# --- atrapa curl: Cloudflare API i sama strona ---
cat > "$TMP/bin/curl" <<'ATRAPA'
#!/usr/bin/env bash
M="$MOCK"; metoda=GET; url=""; dane=""
while [ $# -gt 0 ]; do
  case "$1" in
    -X) metoda="$2"; shift 2 ;;
    --data) dane="$2"; shift 2 ;;
    -H|-o|-w|--max-time) shift 2 ;;
    http*) url="$1"; shift ;;
    *) shift ;;
  esac
done
ok() { echo '{"success":true,"result":{}}'; }
blad() { echo '{"success":false,"errors":[{"code":10000,"message":"atrapa: błąd"}]}'; }
case "$url" in
  https://api.cloudflare.com/client/v4/*)
    p="${url#https://api.cloudflare.com/client/v4}"
    case "$metoda $p" in
      "GET /user/tokens/verify") echo '{"success":true,"result":{"status":"active"}}' ;;
      "GET /zones/Z/settings/ssl") jq -n --arg v "$(cat "$M/ssl")" '{success:true,result:{value:$v}}' ;;
      "PATCH /zones/Z/settings/ssl") jq -r .value <<<"$dane" > "$M/ssl"; echo "SSL $(cat "$M/ssl")" >> "$M/dziennik"; ok ;;
      "GET /zones/Z/settings/ssl_automatic_mode") echo '{"success":true,"result":{"value":"custom"}}' ;;
      "GET /zones/Z/dns_records?name=unicorner.pl&per_page=50")
        if [ -e "$M/blad_apex" ]; then blad; exit 0; fi
        jq -n --argjson p "$(cat "$M/proxy_r1")" --arg c "$(cat "$M/content_r1")" \
          '{success:true,result:[{id:"r1",name:"unicorner.pl",type:"A",content:$c,proxied:$p},{id:"t1",name:"unicorner.pl",type:"TXT",content:"v=spf1",proxied:false}]}' ;;
      "GET /zones/Z/dns_records?name=www.unicorner.pl&per_page=50")
        jq -n --argjson p "$(cat "$M/proxy_r2")" '{success:true,result:[{id:"r2",name:"www.unicorner.pl",type:"CNAME",content:"maciekstrzyzewski1-droid.github.io",proxied:$p}]}' ;;
      "PATCH /zones/Z/dns_records/r1"|"PATCH /zones/Z/dns_records/r2")
        if [ -e "$M/blad_proxy_true" ] && [ "$(jq -r .proxied <<<"$dane")" = true ]; then blad; exit 0; fi
        id="${p##*/}"; jq -r .proxied <<<"$dane" > "$M/proxy_$id"; echo "DNS $id $(cat "$M/proxy_$id")" >> "$M/dziennik"; ok ;;
      *) echo "{\"success\":false,\"errors\":[{\"message\":\"atrapa: nieznane $metoda $p\"}]}" ;;
    esac ;;
  https://unicorner.pl/*|https://www.unicorner.pl/*)
    # przy „Full (strict)” strona działa tylko z ważnym certyfikatem
    if [ "$(cat "$M/ssl")" = strict ] && [ "$(cat "$M/cert_state")" != approved ]; then printf 526; else printf 200; fi ;;
  *) echo "atrapa curl: nieznany adres $url" >&2; exit 6 ;;
esac
ATRAPA
chmod +x "$TMP/bin/gh" "$TMP/bin/curl"

przygotuj() { # przygotuj SCENARIUSZ STAN_CERT DATA_CERT SSL [ZAPIS_PAGES] [TRESC_R1]
  M="$TMP/m-$RANDOM$RANDOM"; mkdir -p "$M"
  echo "$1" > "$M/scenariusz"; echo "$2" > "$M/cert_state"; echo "$3" > "$M/cert_expires"; echo "$4" > "$M/ssl"
  echo "${5:-tak}" > "$M/zapis_pages"; echo "${6:-185.199.108.153}" > "$M/content_r1"
  echo unicorner.pl > "$M/cname"; echo true > "$M/enforced"; echo 0 > "$M/polls"
  echo true > "$M/proxy_r1"; echo true > "$M/proxy_r2"; : > "$M/dziennik"; : > "$M/zgloszenia"; : > "$M/tokeny"
  date -u -d '+300 days' +%F > "$M/pat_do"
}
PAT=pages      # wartość PAGES_TOKEN w scenariuszu; pusty = brak sekretu
uruchom() { # uruchom TRYB → kod wyjścia w $KOD
  KOD=0
  PATH="$TMP/bin:$PATH" MOCK="$M" SEN=true CZEKAJ_MIN="${CZEKAJ:-60}" GITHUB_STEP_SUMMARY="" \
    GH_TOKEN=x PAGES_TOKEN="$PAT" REPO=wlasciciel/repo CF_TOKEN=x CF_ZONE=Z bash "$SKRYPT" "$1" > "$M/wyjscie" 2>&1 || KOD=$?
}
oczekuj() { # oczekuj OPIS OCZEKIWANE RZECZYWISTE
  if [ "$2" = "$3" ]; then echo "  ok   $1"; else echo "  BŁĄD $1: oczekiwano «$2», jest «$3»"; BLEDY=$((BLEDY + 1)); fi
}
stan() { cat "$M/$1"; }
liczba() { grep -c -- "$1" "$M/$2" || true; }
niezero() { if [ "$KOD" -ne 0 ]; then echo 1; else echo 0; fi; }

WCZORAJ=$(date -u -d '-1 day' +%F)
ZA_80=$(date -u -d '+80 days' +%F)
ZA_90=$(date -u -d '+90 days' +%F)
ZA_10=$(date -u -d '+10 days' +%F)

echo "1. Wygasły certyfikat (bad_authz) → udane odnowienie"
przygotuj ok bad_authz "$WCZORAJ" full; uruchom odnow
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "Cloudflare na Full (strict)" strict "$(stan ssl)"
oczekuj "proxy domeny przywrócone" true "$(stan proxy_r1)"
oczekuj "proxy www przywrócone" true "$(stan proxy_r2)"
oczekuj "domena w Pages" unicorner.pl "$(stan cname)"
oczekuj "certyfikat" approved "$(stan cert_state)"
oczekuj "wymuszanie HTTPS" true "$(stan enforced)"
oczekuj "domena usunięta i dodana raz" 1 "$(liczba '"cname":null' dziennik)"
oczekuj "brak zgłoszeń" 0 "$(liczba . zgloszenia)"
oczekuj "DNS only przed zmianą domeny" "DNS r1 false" "$(grep -m1 '^DNS' "$M/dziennik")"
oczekuj "zapis Pages wyłącznie tokenem PAGES_TOKEN" 0 "$(liczba 'API\[x\] PUT' tokeny)"
oczekuj "odczyt Pages wbudowanym tokenem" 0 "$(liczba 'API\[pages\] GET .*/pages$' tokeny)"

echo "2. Certyfikat się nie pojawia → bezpiecznik"
CZEKAJ=25; przygotuj blad bad_authz "$WCZORAJ" strict; uruchom odnow; CZEKAJ=60
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "Cloudflare na Full (strona działa)" full "$(stan ssl)"
oczekuj "proxy domeny przywrócone" true "$(stan proxy_r1)"
oczekuj "proxy www przywrócone" true "$(stan proxy_r2)"
oczekuj "domena wróciła do Pages" unicorner.pl "$(stan cname)"
oczekuj "ponowne dodanie domeny po 20 min" 2 "$(liczba '"cname":null' dziennik)"
oczekuj "zgłoszenie założone" 1 "$(liczba 'odnowienie nie powiodło' zgloszenia)"
oczekuj "zgłoszenie: strona działa (bez UWAGA)" 0 "$(liczba 'UWAGA' zgloszenia)"
oczekuj "zgłoszenie podaje przyczynę" 1 "$(liczba 'Przyczyna: GitHub nie wystawił' zgloszenia)"
oczekuj "zgłoszenia wbudowanym tokenem, nie PAGES_TOKEN" 0 "$(liczba 'ZGLOSZENIE\[pages\]' zgloszenia)"

echo "3. Tryb sprawdz → bez zmian i bez ruszania zgłoszeń"
przygotuj ok bad_authz "$WCZORAJ" full; touch "$M/otwarte"; uruchom sprawdz
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "żadnych zapisów" 0 "$(liczba . dziennik)"
oczekuj "zgłoszenia nietknięte" 0 "$(liczba . zgloszenia)"
oczekuj "raport mówi o potrzebie odnowienia" 1 "$(liczba 'Odnowienie potrzebne: tak' wyjscie)"

echo "4. Dobry certyfikat i SSL Full → tylko powrót do Full (strict)"
przygotuj ok approved "$ZA_80" full; uruchom odnow
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "Cloudflare na Full (strict)" strict "$(stan ssl)"
oczekuj "bez zmian DNS i Pages" 0 "$(liczba '^DNS\|^PAGES' dziennik)"

echo "5. Certyfikat ważny jeszcze 10 dni → odnowienie z wyprzedzeniem"
przygotuj ok approved "$ZA_10" strict; uruchom odnow
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "nowy certyfikat dłuższy" 1 "$([[ "$(stan cert_expires)" > "$ZA_10" ]] && echo 1 || echo 0)"
oczekuj "Cloudflare na Full (strict)" strict "$(stan ssl)"

echo "6. Brak prawa zapisu do Pages → przerwane przed zmianą DNS"
przygotuj ok bad_authz "$WCZORAJ" strict nie; uruchom odnow
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "DNS nietknięty" 0 "$(liczba '^DNS' dziennik)"
oczekuj "Cloudflare na Full" full "$(stan ssl)"
oczekuj "zgłoszenie założone" 1 "$(liczba 'odnowienie nie powiodło' zgloszenia)"

echo "7. Rekord DNS nie wskazuje na GitHub → przerwane bez zmian, bez adresu w zgłoszeniu"
przygotuj ok bad_authz "$WCZORAJ" full tak 203.0.113.7; uruchom odnow
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "żadnych zapisów" 0 "$(liczba . dziennik)"
oczekuj "zgłoszenie założone" 1 "$(liczba 'odnowienie nie powiodło' zgloszenia)"
oczekuj "adres rekordu nie trafia do zgłoszenia" 0 "$(liczba '203.0.113.7' zgloszenia)"
oczekuj "adres rekordu nie trafia do raportu" 0 "$(liczba '203.0.113.7' wyjscie)"

echo "8. Przerwany przebieg zostawił Pages bez domeny → domena wraca, certyfikat odnowiony"
przygotuj ok bad_authz "$WCZORAJ" full; echo "" > "$M/cname"; uruchom odnow
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "domena w Pages" unicorner.pl "$(stan cname)"
oczekuj "certyfikat" approved "$(stan cert_state)"
oczekuj "Cloudflare na Full (strict)" strict "$(stan ssl)"

echo "9. Dobry certyfikat, rekordy bez proxy (przerwany przebieg) → proxy włączone"
przygotuj ok approved "$ZA_80" full; echo false > "$M/proxy_r1"; echo false > "$M/proxy_r2"; uruchom odnow
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "proxy domeny" true "$(stan proxy_r1)"
oczekuj "proxy www" true "$(stan proxy_r2)"
oczekuj "Cloudflare na Full (strict)" strict "$(stan ssl)"
oczekuj "Pages nietknięte" 0 "$(liczba '^PAGES' dziennik)"

echo "10. Błąd odczytu rekordów domeny → przerwane bez zmian"
przygotuj ok bad_authz "$WCZORAJ" full; touch "$M/blad_apex"; uruchom odnow
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "żadnych zapisów" 0 "$(liczba . dziennik)"

echo "11. wymus na świeżym certyfikacie → nowy certyfikat przyjęty"
przygotuj ok approved "$ZA_90" strict; uruchom wymus
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "Cloudflare na Full (strict)" strict "$(stan ssl)"
oczekuj "brak zgłoszeń" 0 "$(liczba . zgloszenia)"

echo "12. Przywracanie proxy się nie udaje → zgłoszenie ostrzega"
CZEKAJ=5; przygotuj blad bad_authz "$WCZORAJ" full; touch "$M/blad_proxy_true"; uruchom odnow; CZEKAJ=60
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "zgłoszenie z ostrzeżeniem" 1 "$(liczba 'UWAGA' zgloszenia)"
oczekuj "Cloudflare na Full" full "$(stan ssl)"

echo "13. Brak sekretu PAGES_TOKEN (wbudowany token nie zapisze Pages) → przerwane przed zmianą DNS"
PAT=""; przygotuj ok bad_authz "$WCZORAJ" strict; uruchom odnow; PAT=pages
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "DNS nietknięty" 0 "$(liczba '^DNS' dziennik)"
oczekuj "Pages nietknięte" 0 "$(liczba '^PAGES' dziennik)"
oczekuj "Cloudflare na Full" full "$(stan ssl)"
oczekuj "zgłoszenie o braku dostępu" 1 "$(liczba 'nie ma dostępu do ustawień Pages' zgloszenia)"
oczekuj "zgłoszenie o błędzie z przyczyną" 1 "$(liczba 'Przyczyna: zapis ustawień Pages nie udał' zgloszenia)"

echo "14. Tryb sprawdz bez PAGES_TOKEN → raport z uwagą, bez zmian i zgłoszeń"
PAT=""; przygotuj ok approved "$ZA_80" strict; touch "$M/otwarte"; uruchom sprawdz; PAT=pages
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "żadnych zapisów" 0 "$(liczba . dziennik)"
oczekuj "brak zgłoszeń" 0 "$(liczba . zgloszenia)"
oczekuj "raport wskazuje PAGES_TOKEN" 1 "$(liczba 'brak sekretu .PAGES_TOKEN' wyjscie)"

echo "15. PAGES_TOKEN wygasa za 10 dni → zgłoszenie ostrzegawcze bez daty, reszta bez zmian"
przygotuj ok approved "$ZA_80" strict; echo "$ZA_10" > "$M/pat_do"; uruchom odnow
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "zgłoszenie o wygasającym tokenie" 1 "$(liczba 'Token GitHub dla automatu certyfikatu wygasa' zgloszenia)"
oczekuj "data tokenu nie trafia do zgłoszenia ani raportu" 0 "$(cat "$M/zgloszenia" "$M/wyjscie" | grep -c -- "$ZA_10" || true)"
oczekuj "bez zmian DNS i Pages" 0 "$(liczba '^DNS\|^PAGES' dziennik)"

echo "16. PAGES_TOKEN nieważny (401), certyfikat dobry → zgłoszenie, przebieg czerwony, DNS i Pages nietknięte"
przygotuj ok approved "$ZA_80" full; touch "$M/pat_zly"; uruchom odnow
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "bez zmian DNS i Pages" 0 "$(liczba '^DNS\|^PAGES' dziennik)"
oczekuj "certyfikat dobry → Full (strict)" strict "$(stan ssl)"
oczekuj "zgłoszenie o braku dostępu" 1 "$(liczba 'nie ma dostępu do ustawień Pages (HTTP 401)' zgloszenia)"

echo "17. Udane odnowienie przy otwartych zgłoszeniach → zamknięte z właściwym komentarzem, nowych brak"
przygotuj ok bad_authz "$WCZORAJ" full; touch "$M/otwarte"; uruchom odnow
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "zamknięte zgłoszenie o błędzie (po sukcesie)" 1 "$(liczba 'close 95 .*Rozwiązane: certyfikat' zgloszenia)"
oczekuj "zamknięte zgłoszenie o dostępie (token działa)" 1 "$(liczba 'close 95 .*ma dostęp do ustawień Pages' zgloszenia)"
oczekuj "żadnego nowego zgłoszenia ani komentarza" 0 "$(liczba 'issue create\|issue comment' zgloszenia)"

echo "18. PAGES_TOKEN nieważny, certyfikat wygasły, Full (strict) → bezpiecznik ustawia Full, DNS nietknięty"
przygotuj ok bad_authz "$WCZORAJ" strict; touch "$M/pat_zly"; uruchom odnow
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "Cloudflare na Full (brak 526)" full "$(stan ssl)"
oczekuj "DNS nietknięty" 0 "$(liczba '^DNS' dziennik)"
oczekuj "Pages nietknięte" 0 "$(liczba '^PAGES' dziennik)"
oczekuj "zgłoszenie o braku dostępu" 1 "$(liczba 'nie ma dostępu do ustawień Pages (HTTP 401)' zgloszenia)"
oczekuj "zgłoszenie o błędzie z przyczyną" 1 "$(liczba 'Przyczyna: zapis ustawień Pages nie udał' zgloszenia)"

echo "19. Token bez uprawnienia Administration, certyfikat dobry → zgłoszenie o dostępie zostaje otwarte"
przygotuj ok approved "$ZA_80" strict; touch "$M/pat_bez_admin" "$M/otwarte"; uruchom odnow
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "komentarz w zgłoszeniu o dostępie (HTTP 403)" 1 "$(liczba 'issue comment 95 .*nie ma dostępu do ustawień Pages (HTTP 403)' zgloszenia)"
oczekuj "zgłoszenie o dostępie nie zamknięte" 0 "$(liczba 'close 95 .*ma dostęp do ustawień Pages' zgloszenia)"
oczekuj "bez zmian DNS i Pages" 0 "$(liczba '^DNS\|^PAGES' dziennik)"

echo "20. Nieudane odnowienie przy otwartym zgłoszeniu → komentarz, zgłoszenie o błędzie nie zamknięte"
CZEKAJ=5; przygotuj blad bad_authz "$WCZORAJ" full; touch "$M/otwarte"; uruchom odnow; CZEKAJ=60
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "komentarz w zgłoszeniu o błędzie" 1 "$(liczba 'issue comment 95 .*Automat nie odnowił' zgloszenia)"
oczekuj "zgłoszenie o błędzie nie zamknięte" 0 "$(liczba 'close 95 .*Rozwiązane: certyfikat' zgloszenia)"

echo "21. Pages bez domeny i brak prawa zapisu → przerwane przed zmianą DNS, zgłoszenie ostrzega"
przygotuj ok bad_authz "$WCZORAJ" full nie; echo "" > "$M/cname"; uruchom odnow
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "DNS nietknięty" 0 "$(liczba '^DNS' dziennik)"
oczekuj "Cloudflare na Full" full "$(stan ssl)"
oczekuj "zgłoszenie z ostrzeżeniem (domeny brak)" 1 "$(liczba 'UWAGA.*domena nie wróciła' zgloszenia)"

echo "22. GitHub nie oddaje ustawień Pages (502) przy Full (strict) → Full na wszelki wypadek, zgłoszenie"
przygotuj ok approved "$ZA_80" strict; touch "$M/blad_odczytu"; uruchom odnow
oczekuj "kod wyjścia ≠ 0" 1 "$(niezero)"
oczekuj "Cloudflare na Full" full "$(stan ssl)"
oczekuj "DNS i Pages nietknięte" 0 "$(liczba '^DNS\|^PAGES' dziennik)"
oczekuj "trzy próby odczytu" 3 "$(liczba 'GET repos/wlasciciel/repo/pages$' tokeny)"
oczekuj "zgłoszenie" 1 "$(liczba 'nie mógł odczytać ustawień GitHub Pages' zgloszenia)"

echo "23. Przejściowa awaria przy sprawdzaniu tokenu (503) → nic nie rozstrzygnięte, zgłoszenia nietknięte"
przygotuj ok approved "$ZA_80" strict; touch "$M/health_503" "$M/otwarte"; uruchom odnow
oczekuj "kod wyjścia" 0 "$KOD"
oczekuj "zgłoszenie o dostępie nie zamknięte" 0 "$(liczba 'close 95 .*ma dostęp do ustawień Pages' zgloszenia)"
oczekuj "ostrzeżenie o tokenie nie zamknięte" 0 "$(liczba 'close 95 .*PAGES_TOKEN. ma ponad 30 dni' zgloszenia)"
oczekuj "bez nowych zgłoszeń o tokenie" 0 "$(liczba 'issue create\|issue comment' zgloszenia)"
oczekuj "raport mówi o niesprawdzonym tokenie" 1 "$(liczba 'nie udało się sprawdzić (HTTP 503)' wyjscie)"

if [ "$BLEDY" -gt 0 ]; then echo "Błędów: $BLEDY"; exit 1; fi
echo "Wszystkie scenariusze OK."
