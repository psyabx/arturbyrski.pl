# Strona River Fly Shop: instrukcja techniczna dla agenta

Dla agenta (Claude Code lub innego), który ma utrzymywać stronę gry River Fly Shop na arturbyrski.pl.
Ogólne zasady repozytorium są w `CLAUDE.md`, opis generatora i pól danych w `README.md` (sekcja
„Gry na PC dla dorosłych”). Ten plik to praktyczny przepis: jak się podłączyć, jak wprowadzić typową
zmianę, jak ją sprawdzić i jak oddać Arturowi do scalenia.

Katalog `_instrukcje/` zaczyna się od podkreślnika, więc GitHub Pages (Jekyll) go nie publikuje.
Repozytorium jest jednak publiczne: nie wpisuj tu niczego prywatnego.

## 1. Jak zbudowana jest strona

- Statyczny HTML na GitHub Pages. Gałąź `main` = produkcja, od razu po scaleniu (domena z `CNAME`).
- Wszystko o River Fly Shop pochodzi z jednego pliku danych: `dane/gry-pc/river-fly-shop.json`
  (+ opcjonalne artykuły w `dane/gry-pc/river-fly-shop/artykuly/*.json`).
- Generator: `narzedzia/gry_pc.py`, wywoływany przez `python3 narzedzia/strona.py zbuduj`
  (sam Python 3, bez bibliotek). Buduje też `sitemap.xml`, `robots.txt`, `llms.txt` i `/gry/`.
- Obrazy i film: `img/gry/river-fly-shop/`. Styl: `styl-pc.css`. Czcionki: `fonty/Alegreya*.woff2`.
- Workflow `.github/workflows/zbuduj.yml` („Zbuduj stronę”) przy każdym PR uruchamia testy formularzy
  i budowanie, a potem **odrzuca PR, jeśli po budowaniu `git status` nie jest czysty** (czyli ktoś
  zmienił dane i nie dołączył przebudowanych plików).

Strony, które powstają z danych (nie edytuj ich ręcznie):

| PL | EN | Co to jest |
| --- | --- | --- |
| `gry/river-fly-shop/` | `en/games/river-fly-shop/` | strona gry |
| `gry/river-fly-shop/testy/` | `en/games/river-fly-shop/playtest/` | zgłoszenie do testów (mailto, noindex) |
| `gry/river-fly-shop/prywatnosc/` | `en/games/river-fly-shop/privacy/` | prywatność |
| `gry/river-fly-shop/feed.xml` | `en/games/river-fly-shop/feed.xml` | dziennik jako RSS |
| `gry/river-fly-shop/z/<źródło>/` | `en/games/river-fly-shop/from/<źródło>/` | kopie dla kampanii (noindex) |
| `gry/river-fly-shop/artykuly/…` | `en/games/river-fly-shop/articles/…` | artykuły (tylko gdy są opublikowane) |

## 2. Podłączenie (sesja Claude Code w chmurze)

1. `add_repo` z `owner: psyabx`, `repo: arturbyrski.pl`, `access: push`.
2. `git clone --depth 1 https://github.com/psyabx/arturbyrski.pl /home/user/arturbyrski.pl`
   (długi limit czasu), potem `register_repo_root` dla tego katalogu.
3. GitHub tylko przez `gh api` (REST). `gh pr create` i GraphQL są w chmurze zablokowane.
4. Domena arturbyrski.pl i `static.cloudflareinsights.com` są zablokowane przez proxy chmury.
   Żywej strony nie da się pobrać z kontenera: sprawdzaj lokalnie (punkt 4) albo poproś Artura
   o zrzut / użyj przeglądarki na jego komputerze, jeśli sesja ma do niej dostęp.
5. W kontenerze są: Python 3 z Pillow, Node 22 z Playwright i Chromium, `ffprobe`.

## 3. Cykl każdej zmiany

```bash
cd /home/user/arturbyrski.pl
git checkout -b claude/<krotki-opis>          # nigdy nie pracuj na main
# ... zmiana w dane/ (albo w styl-pc.css / gry_pc.py, jeśli to zmiana wyglądu lub generatora)
python3 narzedzia/strona.py zbuduj            # błędy danych zatrzymują budowanie z opisem (SystemExit)
node narzedzia/apps-script/test_formularze.js # to samo co w workflow
python3 -m unittest discover -s narzedzia -p "test_*.py"
git add -A && git commit -m "River Fly Shop: <co się zmieniło>"
python3 narzedzia/strona.py zbuduj && git status --short   # ma nic nie wypisać
```

Potem sprawdzenie w przeglądarce (punkt 4), push i pull request (punkt 5).

## 4. Sprawdzenie w przeglądarce

```bash
cd /home/user/arturbyrski.pl && (python3 -m http.server 8000 >/dev/null 2>&1 &)
mkdir -p /tmp/zrzuty && cd /tmp/zrzuty
NODE_PATH=$(npm root -g) node /home/user/arturbyrski.pl/_instrukcje/sprawdz_strone.cjs
```

Skrypt otwiera strony PL i EN (gra, testy, prywatność, `/gry/`) na 1366 px i 390 px, wypisuje
`OK`/`BŁĄD` (status, zasoby 4xx/5xx, poziome przewijanie) i zapisuje zrzuty całych stron w bieżącym
katalogu. Błędy połączenia z `static.cloudflareinsights.com` w logu proxy są normalne. Gdy zmieniasz
artykuł albo stronę kampanii, dopisz jej adres do listy `strony` w skrypcie albo otwórz ją osobno.

**Obejrzyj zrzuty sam** (narzędziem Read), zanim cokolwiek pokażesz Arturowi: ucięte teksty,
nachodzące elementy, brakujące obrazy, zła kolejność. Artur wyłapuje takie rzeczy na zrzutach.

## 5. Pull request

```bash
git -c push.negotiate=true push -u origin claude/<krotki-opis>
gh api repos/psyabx/arturbyrski.pl/pulls -f title="..." -f head=claude/<krotki-opis> -f base=main -f body="..."
gh api -X POST repos/psyabx/arturbyrski.pl/issues/<nr>/assignees -f "assignees[]=psyabx"
gh api -X POST repos/psyabx/arturbyrski.pl/pulls/<nr>/requested_reviewers -f "reviewers[]=psyabx"
```

- Opis PR po polsku: co się zmieni na stronie, dla kogo, jak sprawdzono. Dołącz linie przypisania,
  jeśli sesja ich wymaga. Prześlij Arturowi link do PR i najważniejsze zrzuty.
- **Scala wyłącznie Artur.** Nie scalaj, nie włączaj auto-merge, nie pchaj na `main`.
- Poczekaj, aż workflow „Zbuduj stronę” na PR będzie zielony. Czerwony prawie zawsze znaczy:
  nie przebudowano strony przed commitem. Napraw `zbuduj` + commit.
- Po scaleniu (strona odświeża się w ciągu kilku minut) powiadom wyszukiwarki z komputera, który
  ma dostęp do sieci (z kontenera `api.indexnow.org` może być zablokowane):
  `python3 narzedzia/indexnow.py --proba --od RRRR-MM-DD`, a potem to samo bez `--proba`.

## 6. Typowe zadania

Wszystkie pola tekstowe mają wersję `pl` i `en`. **Zawsze uzupełniaj oba języki**, angielski
naturalny, nie dosłowne tłumaczenie.

### Nowy wpis w dzienniku rozwoju

Dopisz na **początku** listy `dziennik` (najnowszy pierwszy; data pierwszego wpisu to „ostatnia
aktualizacja” na `/gry/`):

```json
{"data": "2026-12-20", "obraz": "nazwa-zrzutu-z-galerii",
 "tytul": {"pl": "…", "en": "…"},
 "tekst": {"pl": "…", "en": "…"}}
```

`obraz` jest opcjonalny i musi być nazwą (`plik`) zrzutu z `galeria`. Piszemy dla gracza: co nowego
można zrobić albo zobaczyć w grze. Bez nazw plików, commitów i szczegółów technicznych. Tylko to,
co już działa w wersji, którą Artur testuje. Wpis trafia też do RSS.

### Nowy zrzut w galerii

1. Źródło: zrzut z gry na PC Artura, pełna grafika, bez interfejsu i samouczka (tryb „Ujęcia”).
   Nie używaj renderów z chmury ani grafik spoza gry.
2. Dwa pliki WebP 16:9: `<nazwa>.webp` 1600×900 i `<nazwa>-maly.webp` 800×450:

   ```bash
   python3 -c "
   import sys; from PIL import Image, ImageOps
   src, nazwa = sys.argv[1], sys.argv[2]
   im = ImageOps.fit(Image.open(src).convert('RGB'), (1600, 900), Image.LANCZOS)
   im.save(f'img/gry/river-fly-shop/{nazwa}.webp', quality=82, method=6)
   im.resize((800, 450), Image.LANCZOS).save(f'img/gry/river-fly-shop/{nazwa}-maly.webp', quality=80, method=6)
   " /sciezka/do/zrzutu.png nazwa-zrzutu
   ```

   `ImageOps.fit` przycina do 16:9 od środka: sprawdź, czy nie ucięło ważnej części kadru.
3. Wpis w `galeria` (kolejność w liście = kolejność na stronie):

   ```json
   {"plik": "nazwa-zrzutu", "ai": true, "data": "2026-12-20",
    "opis": {"pl": "krótki podpis", "en": "short caption"},
    "alt": {"pl": "Zrzut z gry: co dokładnie widać", "en": "Game screenshot: what exactly is visible"}}
   ```

   `"ai": true`, dopóki w kadrze jest tymczasowa grafika z generatora AI (dziś: cała gra). `alt`
   opisuje to, co naprawdę widać na obrazie, nie to, co gra robi.
4. Usuwając zrzut, usuń oba pliki i sprawdź, czy nazwa nie jest używana w `filary`, w `dziennik`
   ani w artykułach (budowanie i tak to wykryje).

Zmiany galerii uzgadniaj z Arturem: w listopadzie wstrzymał wymianę galerii do czasu poprawy
grafiki w grze i nowych zrzutów z PC.

### Teksty strony, SEO, częste pytania, „W pracy”

W `teksty.pl` / `teksty.en`: `seo_tytul` (do ~60 znaków), `seo_opis` (do ~155), `haslo`, `lead`,
`filary` (lista `[tytuł, nazwa-zrzutu, tekst]`), `mechaniki`, `w_pracy` (plany, nie obietnice),
`pytania` (pary pytanie/odpowiedź → sekcja FAQ i dane strukturalne), `etap`, `testy`.
`slowa_kluczowe` tylko takie, które gra naprawdę spełnia. `tworca.opis` zatwierdza Artur.

### Steam

Gdy istnieje strona w sklepie: wpisz numer w `steam_app_id` (liczba) i dodaj adres sklepu do
`profile`. Przycisk z UTM pojawi się sam. Przy `null` nie dodawaj żadnego przycisku ani „wkrótce”.

### Zwiastun

Pole `trailer`: `mp4` (plik w `img/gry/river-fly-shop/`, do 100 MB) albo `youtube` (id filmu),
zawsze lokalny `plakat`. Opcjonalnie `mp4_en`/`plakat_en`, `proporcje` (`"16:9"` lub `"9:16"`),
`ai` (domyślnie znaczek AI). Przy podmianie filmu zmień `data` na dzień publikacji. Długość
generator odczytuje z pliku MP4. Obecnie jest pionowy film 9:16 z wersją angielską.

### Nowe źródło kampanii

Dopisz nazwę (małe litery, bez spacji) do `kampanie` i przebuduj. Powstaną
`/gry/river-fly-shop/z/<nazwa>/` i `/en/games/river-fly-shop/from/<nazwa>/`. Te adresy podaje się
w linkach publikowanych na zewnątrz, bo Cloudflare Web Analytics nie zapisuje UTM.

### Artykuł

Jeden plik = jeden artykuł w jednym języku: `dane/gry-pc/river-fly-shop/artykuly/<nazwa>.json`.
Schemat i pola: `README.md`, sekcja „Artykuły”. `"szkic": true` sprawdza bez publikowania (ale
repo jest publiczne). Treść pisze albo zatwierdza Artur.

### Zmiana wyglądu albo generatora

`styl-pc.css` i `narzedzia/gry_pc.py`. Po zmianie generatora przebuduj i przejrzyj `git diff`
plików wygenerowanych: zmiana ma dotyczyć tylko tego, co zamierzałeś. Strony gier dla dzieci
(`dane/gry/`, `styl.css`, strona główna) to osobna ścieżka: nie dotykaj ich przy pracy nad RFS.

## 7. Zasady treści (skrót, pełna lista w `CLAUDE.md`)

- Tylko to, co działa w wersji testowej. Plany do „W pracy”.
- Nazwa jako „tytuł roboczy” (`tytul_roboczy: true`), dopóki Artur nie potwierdzi sprawdzenia w EUIPO.
- Postacie tylko „inspirowane prawdziwymi wędkarzami”, bez imion i danych osobowych.
- Grafika AI zawsze oznaczona (`ai: true`).
- Zgłoszenia tylko mailto. Bez formularzy do zewnętrznych firm, bez ciasteczek, bez zewnętrznych
  skryptów i czcionek. Jedyna analityka: Cloudflare Web Analytics.
- Nie usuwaj `BingSiteAuth.xml`, pliku klucza IndexNow ani `CNAME`.

## 8. Gdy coś nie działa

| Objaw | Przyczyna i rozwiązanie |
| --- | --- |
| Workflow „Zbuduj stronę” czerwony na kroku „Sprawdź, czy…” | Nie przebudowano strony. `python3 narzedzia/strona.py zbuduj`, commit, push. |
| Budowanie kończy się listą „brak pliku …” | Brak obrazu (np. tylko jedna z dwóch wersji zrzutu) albo literówka w `plik`. |
| „obraz spoza galerii” | `dziennik`, `filary` lub artykuł wskazuje nazwę, której nie ma w `galeria`. |
| Push odrzucony (HTTP 413) z płytkiego klonu | `git fetch --depth=50 origin main`, rebase swoich commitów na `origin/main`, push z `-c push.negotiate=true`. |
| Konflikt w plikach wygenerowanych przy rebase | Weź wersję z `main`, rozwiąż konflikt tylko w `dane/`, przebuduj, commit. |
| Strona po scaleniu wygląda po staremu | GitHub Pages potrzebuje kilku minut; sprawdź zakładkę Actions → „pages build and deployment”. |
