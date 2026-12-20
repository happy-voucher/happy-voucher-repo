# Frontend — Happy-Voucher

Next.js 16.4, React 19.3, Tailwind CSS 4.3, Firebase Web SDK. TypeScript/TSX, App Router. Node.js **24.12+** uruchamia Next.js. Backend Go/SQLite jest w `../api/`; całość uruchamia `../start.ps1`.

Integracja lokalna: ustaw `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8080/api` w `.env.local` (w tej kopii już ustawione). Panel i katalog czytają wtedy SQLite przez API. Zapisy usług, pakietów, voucherów i ustawień obsługuje dedykowany endpoint panelu. Zewnętrzne płatności, e-maile i rezerwacje nadal wymagają integracji. Szczegóły aktualnego połączenia i ograniczenia: [docs/API.md](docs/API.md).

## Uruchomienie i trasy

```powershell
npm ci
npm run dev
```

- / — strona Happy-Voucher na podstawie Chwila Landing.dc(1).html, z odświeżonym wyglądem inspirowanym GitHub Universe.
- /admin — panel z Chwila Admin.dc.html, chroniony Firebase Auth.
- /regulamin i /polityka-prywatnosci — informacje o obecnej demonstracji, do uzupełnienia przed właściwą sprzedażą.

```powershell
npm run build
npm start
npm test
```

## Zakres

Panel zachowuje wygląd oryginalnej makiety. Strona główna ma spokojniejszą wersję stylu GitHub Universe: jasne szarozielone tło, cienkie linie, zielony akcent i autorską ilustrację vouchera. Funkcje z makiety pozostały. Własne znaczniki DC zostały zastąpione komponentami React, Tailwind i wydzielonymi stylami. Nie ma zależności od support.js ani DCLogic.

Animacje obejmują delikatny ruch vouchera, przewijany pasek, wejścia sekcji i stany najechania. Przycisk przy pasku pozwala zatrzymać animacje. Ustawienie systemowe ograniczonego ruchu wyłącza je automatycznie. Grafika jest kodem SVG/CSS; strona nie używa obrazów ani znaków GitHuba.

Strona: filtry, wyszukiwanie, sortowanie, FAQ, sprawdzanie stanów voucherów, zakup/prezent, liczba sztuk i wybór terminu.

Panel: pulpit z wykresami, vouchery, zamówienia, katalog usług, rezerwacje, rozliczenia, partnerzy/API i ustawienia. Przeniesiono szczegóły, filtrowanie, paginację, ręczne wystawianie, oznaczanie realizacji, anulowanie/przedłużanie, publikowanie i edycję ofert, kreator pakietów, CSV i motyw jasny/ciemny.

## Logowanie i źródło danych

**Firebase Auth jest stały i niezależny od źródła danych.** Zalogować się (Google albo e-mail i hasło) i założyć konto może każdy, ale do panelu wchodzą tylko konta zatwierdzone przez administratora:

- Nowe konto potwierdza adres e-mail i wysyła prośbę o dostęp. Do czasu zatwierdzenia widzi tylko ekran oczekiwania.
- Administrator w zakładce **Użytkownicy** zatwierdza lub odrzuca prośby, zmienia role (administrator / operator), odbiera dostęp i może z góry dodać konto po adresie e-mail.
- Operator pracuje w panelu, ale nie widzi zakładki Użytkownicy. Uprawnienia sprawdza backend (`GET /api/me`, tabela `staff`), nie przeglądarka.
- Główny administrator (`BOOTSTRAP_ADMIN_EMAIL` w backendzie) dostaje dostęp przy pierwszym logowaniu i nie można mu go odebrać.

W trybie demo z danymi w Firebase nie ma bazy kont, więc panel jest dostępny tylko dla właściciela projektu. Wylogowanie usuwa dostęp do panelu oraz jego lokalny cache.

W panelu otwórz **Ustawienia → Połączenia** lub przycisk **Połączenia** w menu:

1. **Moje demo w Firebase** — dane testowe zapisują się w wydzielonej bazie i synchronizują z panelem. Zakupy z osobnych przeglądarek trafiają do prywatnej skrzynki zdarzeń, a panel importuje je po otwarciu przez administratora.
2. **Backend API** — wpisz pełny adres API, np. https://api.example.com/api, sprawdź połączenie i zapisz. Wywołania panelu otrzymują aktualny Firebase ID Token. Nie trzeba ponownie się logować. Zapisy ofert, pakietów, ręcznych voucherów i ustawień trafiają do SQLite przez endpoint `/api/admin/actions`. Pozostałe zewnętrzne integracje są opisane osobno w kontrakcie API.

Bez `NEXT_PUBLIC_API_BASE_URL` wybór połączenia jest zapisywany w Firebase i działa także dla strony głównej. Z tą zmienną adres API jest domyślny, a zapisany wybór jest pamiętany w przeglądarce, bez zmiany wspólnych ustawień. Zapis przełącza dane w otwartym panelu, odłącza subskrypcje poprzedniego źródła i odrzuca jego spóźnione odpowiedzi. Przycisk Połączenia jest dostępny również wtedy, gdy zewnętrzne API nie odpowiada. Nie ma automatycznego przechodzenia z niedostępnego API na dane demo ani kopiowania danych między źródłami.

## Struktura

```text
src/
├── app/                  trasy Next.js i globalne style
├── components/
│   ├── universe/         nowa strona: sekcje, ilustracja i ruch
│   ├── sections/         dialog zakupu i rezerwacji
│   ├── experience/       formatowanie i model widoku
│   ├── auth/             ekran logowania i ochrona panelu
│   └── admin/            kontroler, 8 widoków i ustawienia połączeń
├── lib/
│   ├── api-client.js     przełączanie Firebase / zewnętrzne API
│   ├── connections.js    konfiguracja połączeń i test API
│   ├── firebase/         Auth, Firestore i adapter danych demo
│   └── catalog-mapper.js mapowanie katalogu panelu na stronę
├── data/                 treści makiety
└── mocks/                logika demonstracyjna i lokalny cache per użytkownik
docs/                     opis Firebase i kontraktu API
tests/                    testy modeli, uprawnień i reguł
firestore.rules           wdrożone prototypowe reguły bazy demo
firebase.json             tylko Auth, Firestore i emulatory; bez Hostingu
```

Na start w panelu ukryta jest konsultacja i plan treningowy, tak jak w makiecie Admin, dlatego strona pokazuje 11 ofert. Publikacja tej pozycji w panelu udostępnia ją na stronie. Opublikowane nowe pakiety także pojawiają się w ofercie.

Czcionki są lokalnymi zależnościami. Działanie strony nie pobiera ich z Google Fonts.

## Ograniczenia demonstracji

Płatności, rezerwacje u prawdziwych partnerów, operacje rozliczeń i e-maile zakupowe są symulowane. Firebase przechowuje dane demo i logowanie; produkcyjne dane docelowo dostarcza odrębny backend. W trybie demo używaj danych testowych. Dane kontaktowe, firma, partnerzy i polityki biznesowe pochodzą z makiet.

Snapshot panelu ma limit 650 KB, pojedyncze zdarzenie 64 KB. To prototyp do wspólnego rozwijania frontendu, a nie produkcyjny model rozliczeń. Reguły wymagają przeglądu przed szerokim udostępnieniem. Szczegóły i testy: docs/FIREBASE.md.
