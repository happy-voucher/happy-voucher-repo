# Połączenie frontendu z backendem Go

Kod API (backend Go) znajduje się w `../../api/`. Frontend używa adresu bazowego zawierającego `/api`, lokalnie `http://127.0.0.1:8080/api`.

`NEXT_PUBLIC_API_BASE_URL` w `.env.local` ustawia domyślne połączenie lokalne bez zależności od Firestore i bez modyfikacji współdzielonej konfiguracji wdrożonej aplikacji. W tym trybie wybór zapisany w oknie Połączenia jest pamiętany w przeglądarce także po ponownym otwarciu strony. Panel i katalog reagują na zapis oraz zmianę w innej karcie; odpowiedzi poprzedniego źródła są odrzucane, a subskrypcje Firebase odłączane przy przejściu na API. Bez tej zmiennej zachowano dotychczasowy wybór Firebase/API przez wspólne ustawienia Firestore. Przełączanie nie przenosi rekordów między bazami.

## Uwierzytelnienie

Panel zachowuje Firebase Auth. Każde żądanie `/admin/*` zawiera `Authorization: Bearer <Firebase ID Token>`. Backend weryfikuje token i rolę w SQLite. Po 401 frontend odświeża token i ponawia żądanie raz. Nie używa `X-Api-Key` ani kluczy partnerów do dostępu do panelu. Publiczny odczyt katalogu nie wymaga tokenu.

## Działające adaptery odczytu

| Frontend               | Backend                    | Dane                                                                                                                |
| ---------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `GET /catalog`         | `GET /api/catalog`         | `{ data: { items, partners, mode: "api" } }`                                                                        |
| `GET /admin/bootstrap` | `GET /api/admin/bootstrap` | `{ data: { generatedAt, partners, catalog, vouchers, orders, bookings, settlements, settings, readOnly, notice } }` |

Adapter backendu `app/panel.go` czyta SQLite, mapuje identyfikatory na ciągi znaków, partnerów A/B/C na identyfikatory panelu, przelicza grosze na PLN i oblicza koniec ważności w Europe/Warsaw. Czas ważności oferty może być przekazany dokładnie w `validityDays`. Skład pakietu jest przekazany przez `includedServices`, z ilością każdej usługi. Panel nie tworzy sztucznych ofert, by przedstawić skład pakietu.

Klucze partnerów, ich skróty i klucze wywołań wychodzących nie są zwracane w adapterach. Katalog publiczny nie zawiera zamówień ani danych klientów. Nowa baza startuje pusta, bez automatycznego importu demonstracji.

## Błędy

Wspólny adapter `src/lib/api-response.ts` obsługuje zarówno `{ data: ... }`, jak i bezpośrednie wyniki wygenerowanych tras. Zachowuje status HTTP oraz `error.code` i `error.message` z odpowiedzi Go. Panel pokazuje rzeczywisty komunikat błędu zamiast stałego tekstu o HTTP 500. Nie przełącza się automatycznie na dane demo po awarii API.

## Zapisy panelu

`POST /api/admin/actions` przyjmuje dedykowane polecenie, a nie cały snapshot. Wymaga tokenu Firebase, roli serwerowej oraz `requestId` (UUID). Odpowiedź: `{ data: { result, database } }`; panel odświeża widoki dopiero po potwierdzonym zapisie. Ceny w poleceniach są w groszach, odczyty panelu pozostają w PLN.

| operation          | Dane polecenia                                                               | Uprawnienia    |
| ------------------ | ---------------------------------------------------------------------------- | -------------- |
| `offer.create`     | name, partnerId A/B/C, price, partnerAmount opcjonalnie, months, description | admin          |
| `offer.edit`       | id, price, months, description                                               | admin          |
| `offer.publish`    | id, published                                                                | admin          |
| `package.create`   | name, price, months, description, components (ID pojedynczych ofert)         | admin          |
| `voucher.issue`    | id oferty, email, recipientName, months, reason, note                        | admin/operator |
| `voucher.cancel`   | code, reason                                                                 | admin/operator |
| `voucher.extend`   | code oraz months lub validUntil YYYY-MM-DD                                   | admin/operator |
| `voucher.redeem`   | code, itemId                                                                 | admin/operator |
| `settings.save`    | settings: commission, email, notifyApi, contact                              | admin          |
| `settlement.close` | period YYYY-MM, partnerId A/B/C/all                                          | admin          |

Każdy zapis odbywa się w transakcji. Identyczne powtórzenie `requestId` przez tego samego użytkownika zwraca wynik poprzedniego polecenia, bez ponownego wystawienia kodu lub realizacji. Inny użytkownik lub zmienione dane pod tym samym kluczem dostają 409. Backend sam odczytuje cenę i pozycje wystawianej oferty. Ręczne wystawienie wymaga powodu, zapisuje operatora i nie udaje zakupu ani płatności; techniczne zamówienie jest oznaczone w `manual_issues` i pomijane w przychodzie panelu.

Dodanie usługi tworzy lokalny rekord usługi partnera oraz nieopublikowaną ofertę. Nie ustawia adresu ani klucza zewnętrznego systemu. Kwota dla partnera może być podana ręcznie; domyślna to cena pomniejszona o aktualną prowizję. Zmiana ceny skaluje kwoty w szablonie oferty; istniejące vouchery zachowują skopiowane wartości. Pakiet kopiuje usługi i proporcjonalnie rozdziela rabat. W rozliczeniu panel pokazuje kwotę skopiowaną do pozycji vouchera.

Dodatkowe tabele SQL: `panel_settings`, `manual_issues`, `settlement_marks`, `admin_commands`. Inicjalizacja jest addytywna. Zamknięcie zestawienia jest oznaczeniem księgowym bez przelewu; blokuje dopisywanie realizacji do zamkniętego okresu partnera. Anulowanie vouchera z aktywną rezerwacją jest blokowane, dopóki rezerwacja nie zostanie anulowana u partnera; panel nie udaje zewnętrznego anulowania.

## Pozostałe integracje

Oryginalne kontrolery `api/app/handlers.go` nadal zwracają HTTP 501. Zapisy powyżej obsługuje nowy adapter panelu `app/panel_commands.go`. Sprzedaż publiczna, operator płatności, e-maile, synchronizacja i rezerwacje zewnętrzne wymagają osobnych integracji. Ich przyciski nie zmieniają stanu lokalnie w trybie API i pokazują konkretny powód niedostępności. Stan partnera pozostaje `unknown`, dopóki nie ma rzeczywistego pomiaru. Nie ma automatycznego importu demonstracji Firebase.

Backend: `../../api/README.md`. Oryginalny kontrakt partnerów: `../../api/openapi.yaml`.
