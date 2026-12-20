# Backend Happy-Voucher

Tutaj przeniesiono całą zawartość pierwotnego katalogu `api`: `app/`, `db/`, pliki modułu Go, OpenAPI, propozycję kontraktu oraz schemat graficzny. Wygenerowane pliki `volt_*.go` i źródła `.volt` zachowano.

Dodano `cmd/server/main.go`, inicjalizację SQLite (`db/initialize.go`, `db/schema.sql`) oraz adapter odczytu panelu (`app/panel.go`). Schemat tworzy brakujące tabele w transakcji, bez usuwania istniejących rekordów. Baza jest lokalna, domyślnie `data/happy-voucher.db`; nie jest bazą Firestore demo.

## Uruchomienie

Wymagane Go 1.27.4+ i GCC (CGO, `github.com/mattn/go-sqlite3` w wersji już zapisanej w dostarczonym `go.sum`). Na Windows GCC może pochodzić z MSYS2 UCRT64; jego katalog `bin` musi być w PATH.

```powershell
$env:CGO_ENABLED = '1'
go run ./cmd/server
```

Lub z katalogu nadrzędnego: `.\start.ps1` uruchamia obie części. Go pobierze zależności przy pierwszym uruchomieniu, jeżeli nie ma ich w pamięci modułów. Do pobrania potrzebny jest dostęp do sieci.

Go nie wczytuje `.env` automatycznie. `.env.example` jest listą dostępnych zmiennych; ustaw je w środowisku procesu przed startem.

| Zmienna | Domyślnie |
| --- | --- |
| `LISTEN_ADDR` | `127.0.0.1:8080` |
| `WEB_ORIGIN` | `http://127.0.0.1:3000` |
| `DATABASE_PATH` | `data/happy-voucher.db` |
| `FIREBASE_PROJECT_ID` | `happy-voucher-7c4f2` |
| `BOOTSTRAP_ADMIN_EMAIL` | `krystek7313@gmail.com` |

Weryfikacja Firebase korzysta z publicznych certyfikatów Google i wymaga dostępu serwera do sieci. Nie potrzebuje prywatnego klucza konta serwisowego, ponieważ ten serwer nie wykonuje uprzywilejowanych operacji Firebase. `option.WithoutAuthentication()` dotyczy uwierzytelnienia klienta SDK, a nie wyłączenia weryfikacji podpisu tokenów użytkowników.

## Dostęp i odczyt

- `GET /health`: stan serwera i bazy. Pole `business_operations` jawnie informuje o brakujących kontrolerach.
- `GET /api/catalog`: publiczny katalog aktywnych ofert i partnerów, bez kluczy, danych klientów i zamówień.
- `GET /api/admin/bootstrap`: dane panelu w formacie `{ data: ... }`. Wymaga podpisanego tokenu Firebase i roli `admin` lub `operator` w `staff`.

Zweryfikowany token właściciela skonfigurowanego w `BOOTSTRAP_ADMIN_EMAIL` może utworzyć jego wpis `admin` przy pierwszym logowaniu. Pozostałe konta wymagają jawnego wpisu w `staff`. Przy istniejącym UID automatyzacja nie zmienia roli. Nagłówek `X-Api-Key` nie jest częścią uwierzytelnienia panelu w dostarczonym API.

Adapter zwraca dane z jednej transakcji odczytu. Uwzględnia ceny w groszach, pozycje ofert, zamówienia, rezerwacje, aktywne realizacje i historię voucherów. Data końca ważności jest liczona w Europe/Warsaw, z uwzględnieniem czasu letniego. Nie wymyśla pomiarów dostępności partnerów, danych kontaktowych ani metody płatności, których nie ma w schemacie. Panel zapisuje ustawienia oraz oznaczenia zamknięcia rozliczeń w dodatkowych tabelach. Odczyt nie wymyśla wyników zewnętrznych integracji.

## Konta panelu

Logować się może każde konto Firebase, ale panel wymaga wpisu w `staff` (rola `admin` albo `operator`).

| Trasa | Kto | Co robi |
| --- | --- | --- |
| `GET /api/me` | zalogowany | stan konta: `active` (z rolą), `pending`, `rejected` albo `none` |
| `POST /api/me/access-request` | zalogowany, potwierdzony e-mail | dopisuje konto do kolejki próśb |
| `GET /api/admin/accounts` | `admin` | konta z dostępem, prośby i zaproszenia |
| `POST /api/admin/accounts` | `admin` | `approve`, `reject`, `set_role`, `revoke`, `invite`, `cancel_invite` |

Zaproszenie rezerwuje rolę dla adresu e-mail; konto dostaje ją przy pierwszym logowaniu z potwierdzonym adresem. Administrator nie może zmienić ani odebrać dostępu sobie, a w panelu zawsze zostaje co najmniej jeden administrator. Konto z `BOOTSTRAP_ADMIN_EMAIL` jest chronione. Dane trzymają tabele `access_requests`, `staff_invites` i `staff_profiles` (`db/schema.sql`), testy są w `app/accounts_test.go`.

## Zapisy panelu

`POST /api/admin/actions` obsługuje dodanie i edycję usługi, publikację, pakiety, ręczne wystawienie, anulowanie, przedłużenie i realizację vouchera, ustawienia oraz oznaczenie rozliczenia. Wymaga roli z SQLite i podpisanego tokenu Firebase. Operacje zapisuje `app/panel_commands.go`; pełny kontrakt jest w `../web/docs/API.md`. Pole `/health` informuje o częściowej implementacji i dostępności zapisów panelu.

Do `db/schema.sql` dodano tabele ustawień, ręcznych wystawień, oznaczeń rozliczeń i idempotencji poleceń. Nie modyfikowano wygenerowanych modeli Volt. Powtórne wysłanie tego samego polecenia nie tworzy duplikatu. Zapisy są transakcyjne i nie przyjmują całego modelu panelu od klienta. Cena, kwota partnera i usługi vouchera wynikają z zapisanej oferty. Zmiany szablonu nie zmieniają już wystawionych pozycji. Anulowanie aktywnej zewnętrznej rezerwacji nie jest symulowane.

## Pozostałe trasy

Trasy `/api/v1`, `/api/shop` i `/api/admin` pochodzą z oryginalnego routera. Kontrolery w `app/handlers.go` są szkieletem i nadal zwracają HTTP 501. Adapter odczytu nie implementuje ich logiki biznesowej. Wygenerowane `GET /api/admin/services` korzysta z modelu bazy i istniejącego sprawdzania roli.

Opis kontraktu partnerskiego: `openapi.yaml`. Dokumentacja zespołu: `../../docs/`.

## Weryfikacja

```powershell
gofmt -w cmd/server/main.go app/panel.go app/panel_commands.go app/panel_commands_test.go app/loads.go app/middleware.go db/initialize.go
go test ./...
go build ./cmd/server
```

Testy Node w `../web/tests/api-integration.test.ts` sprawdzają także wykonanie tego samego SQL, powtarzalność inicjalizacji i blokady podwójnych rezerwacji/realizacji. Nie zastępują kompilacji Go.
