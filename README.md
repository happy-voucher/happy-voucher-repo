# Happy Voucher: system D

> **Opiekun:** Jakub Sikora (KP), instrukcja uruchomienia: Jakub Barej (DO) · **Ostatnia zmiana:** 2026-10-25 · **Issue:** [D-07 Repozytorium, CI i uruchamianie (#87)](https://github.com/happy-voucher/happy-voucher-repo/issues/87)

System D sprzedaje i obsługuje vouchery na usługi trzech partnerów: gabinetu masażu (A), studia fitness (B) i hotelu (C). Klient kupuje w D voucher na usługę albo pakiet, rezerwuje terminy u partnerów, a partnerzy sprawdzają i realizują vouchery przez API D. D rozlicza się potem z partnerami.

Projekt zespołowy, grupa zajęciowa 2. Pracujemy w uproszczonym Scrumie w dwutygodniowych sprintach ([ADR-001](docs/06-spotkania-i-decyzje/decyzje/ADR-001-sposob-organizacji-pracy.md)).

## Rola D we wspólnym scenariuszu

1. Klient kupuje w D voucher na pakiet: nocleg, masaż i trening.
2. D sprawdza terminy i rezerwuje pobyt w C.
3. C uzgadnia z klientem plan pobytu i rezerwuje masaż w A oraz trening w B.
4. A i B potwierdzają rezerwacje i blokują odpowiednie terminy.
5. Przy realizacji usługi każda firma sprawdza voucher przez API D.
6. Po wykonaniu usługi partner aktualizuje własną rezerwację i potwierdza w D wykorzystanie odpowiedniej części vouchera.
7. D pokazuje klientowi pozostałe usługi i przygotowuje zestawienie rozliczeń z partnerami.

## Z czego składa się system

| Część | Technologia | Dla kogo |
| :- | :- | :- |
| Serwer i API D | Go, trasy i schemat bazy w plikach `.volt` (`volt gen`, `volt check`), baza SQLite | Partnerzy A, B, C, sklep, panel |
| Sklep www | Next.js z Tailwind CSS (`/`), strony renderowane po stronie serwera | Klient i posiadacz vouchera |
| Panel operatora | Next.js (`/panel`), korzysta tylko z API administracyjnego | Operator i administrator D |
| Logowanie | Firebase Authentication: e-mail i hasło albo konto Google | Klienci, operatorzy i administratorzy |
| Symulator partnerów | `cmd/partnersim`, tryby `ok`, `conflict`, `full`, `down`, `slow` | Zespół D, testy |

Szczegóły są w [projekcie rozwiązania](docs/05-projekt-rozwiazania/README.md).

## Jak uruchomić

Kod jest w dwóch katalogach: `api/` (serwer Go, SQLite, API dla partnerów i panelu) oraz `web/` (Next.js: sklep i panel). Wymagania: Windows x64, Node.js 24.12+, Go 1.27.4+ i GCC (sterownik SQLite używa CGO).

```powershell
npm ci --prefix web
.\start.ps1
```

`start.ps1` kompiluje i uruchamia serwer, czeka na `/health`, a potem uruchamia aplikację www. Logi i numery procesów zapisuje w `.logs/`. Sam frontend: `.\start.ps1 -FrontendOnly` albo `npm run dev` w `web/`.

| Co | Adres |
| :- | :- |
| Sklep | http://127.0.0.1:3000/ |
| Panel | http://127.0.0.1:3000/admin |
| API D | http://127.0.0.1:8080/api |
| Stan serwera | http://127.0.0.1:8080/health |

Adres API dla aplikacji www ustawia `NEXT_PUBLIC_API_BASE_URL` w `web/.env.local` (wzór w `web/.env.example`). Logowanie zawsze idzie przez Firebase Authentication. Do panelu wchodzą tylko konta zatwierdzone przez administratora w zakładce **Użytkownicy** (opis w [api/README.md](api/README.md#konta-panelu)).

Sprawdzenie zmian:

```powershell
cd web; npm run typecheck; npm test; npm run build
cd ..\api; go vet ./...; go test ./...
```

Paczkę do przekazania (`HappyVoucher.bat`, jeden plik z projektem i skryptem uruchamiającym) buduje `python scripts/build-launcher.py`. Plik nie jest trzymany w repozytorium.

Symulator partnerów (`cmd/partnersim`) nie jest jeszcze gotowy. Kontrolery API dla partnerów w `api/app/handlers.go` zwracają na razie HTTP 501; panel korzysta z własnego adaptera (`api/app/panel*.go`).

## Linki

- [Tablica „Main” w GitHub Projects](https://github.com/orgs/happy-voucher/projects) (widoczna dla członków organizacji)
- [Dokumentacja: indeks](docs/README.md)
- [Rejestr decyzji zespołu](docs/06-spotkania-i-decyzje/README.md)
- [Opis API D dla partnerów](docs/05-projekt-rozwiazania/api-d.md)
- [Schemat bazy danych w DB diagrams](https://dbdiagram.io/d/Happy-Voucher-6503fd8102bd1c4a5e9f617b)

## Zespół

| Rola | Skrót | Osoba | GitHub |
| :- | :- | :- | :- |
| Koordynator projektu (Product Owner) | KP | Jakub Sikora | [@JSikoraVistula](https://github.com/JSikoraVistula) |
| Analityk | AN | Maciej Rożek | [@kroliktroll123-create](https://github.com/kroliktroll123-create) |
| Backend | BE | Szymon Piechutowski | [@Piechutowski](https://github.com/Piechutowski) |
| Frontend | FE | Krystian Inoch | [@xwolter](https://github.com/xwolter) |
| DevOps | DO | Jakub Barej | [@Ksionk](https://github.com/Ksionk) |
| Tester automatyczny | TA | Alan Lubiński | [@Alanlub01](https://github.com/Alanlub01) |
| Tester manualny | TM | Mikołaj Liszewski | [@Mikson098](https://github.com/Mikson098) |

Role, zastępstwa i zasady pracy opisuje [Zespół i współpraca](docs/02-zespol-i-wspolpraca.md).
