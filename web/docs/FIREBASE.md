# Firebase

- Projekt: **happy-voucher-7c4f2** (Happy-Voucher).
- Web App: 1:809287807478:web:734da2e5392bd8735157d7.
- Firestore: **happy-voucher**, Enterprise Native, **europe-central2**, realtime włączone, MongoDB wyłączone, free tier włączony.
- Administrator: zweryfikowane **krystek7313@gmail.com**.
- Auth: Google, Email/Password i anonimowe tożsamości wyłącznie dla izolacji publicznych sesji demo.
- Logowanie panelu jest zawsze wymagane, również przy wybranym backendzie API.

## Adresy logowania

W rzeczywistych ustawieniach Authentication → Settings → Authorized domains dopuszczone są: `localhost`, `127.0.0.1`, `happy-voucher-7c4f2.firebaseapp.com` i `happy-voucher-7c4f2.web.app`. Lista została odczytana ponownie z API Firebase po zapisaniu zmian.

Pole `auth.authorizedDomains` w firebase.json nie jest obsługiwane przez używaną wersję CLI. Dla Google zastosowano obsługiwane `auth.providers.googleSignIn.authorizedRedirectUris`; adres IP `127.0.0.1` dodano bezpośrednio do Authorized domains. Adresy na tej liście podaje się bez protokołu i portu. Po dodaniu nowej domeny wdrożenia trzeba dopuścić ją w Firebase i odświeżyć stronę logowania.

Publiczna konfiguracja Web SDK jest w src/lib/firebase/config.js. Nie jest kluczem serwerowym. Repozytorium nie zawiera konta serwisowego ani prywatnych kluczy. O dostępie decydują podpisane tożsamości Firebase i reguły serwera.

## Zbiory danych

| Ścieżka                  | Dostęp i zawartość                                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| hvDemoAdmin/state        | prywatny stan panelu; tylko zweryfikowany administrator                                                   |
| hvDemoPublic/catalog     | opublikowana oferta, bez danych klientów i kodów; odczyt podpisanej sesji anonimowej                      |
| hvDemoVoucherViews/:code | odczyt konkretnego znanego kodu; bez listowania, e-maila i danych kupującego                              |
| hvDemoEvents/:uid_event  | niezmienne zdarzenia testowych zakupów i rezerwacji; autor widzi swoje, administrator importuje do panelu |
| hvSettings/connections   | wybór Firebase/API i publiczny adres API; zapis tylko administratora                                      |

Osobna przeglądarka otrzymuje anonimową tożsamość i może zapisywać własne zdarzenia demo bez uzyskania dostępu do panelu. Panel administratora importuje zdarzenia po otwarciu i podczas pracy na żywo. Nowe kody są publikowane jako pozbawione danych osobowych widoki po imporcie; do tego czasu są dostępne w prywatnej sesji, która je wystawiła. Testowe terminy nie są rzeczywistą rezerwacją u partnera ani produkcyjnym mechanizmem blokowania dostępności pomiędzy klientami.

Nowe zdarzenia są walidowane i rekonstruowane przez adapter. Nie mogą nadawać ról ani zmieniać ustawień/katalogu. Zwykły użytkownik nie może czytać obcych zdarzeń, zmienić ich właściciela ani ich nadpisywać. Dane demo nie są przenoszone do backendu API przy przełączeniu.

Użyto onSnapshot, ponieważ wymagane są aktualizacje otwartego panelu i strony na żywo. Snapshoty są przeznaczone dla małego zbioru demo. Większa skala wymaga modelu docelowego backendu.

## Testy i reguły

Prototypowe reguły przeszły sprawdzenie składni oraz testy w emulatorze: brak sesji, obce konta, nieweryfikowany właściciel, podszywanie się pod UID, odczyt obcego klienta, zmiana właściciela, nieprawidłowe typy, brakujące/dodatkowe pola, limity danych, znaczniki czasu, niedozwolone listowanie i eskalacja uprawnień. Zawsze przejrzyj reguły i model danych przed szerokim udostępnieniem aplikacji.

```powershell
npm test
```

Opcjonalne testy reguł wymagają emulatora Firestore i Javy 21+:

```powershell
npx -y firebase-tools@latest emulators:exec --only firestore --project demo-happy-voucher "npm run test:rules"
```

Zmiany reguł dla named database najlepiej sprawdzać po ponownym uruchomieniu emulatora. Konfiguracja emulacji musi mieć projekt z prefiksem demo-, aby nie łączyć testów z produkcją. Flaga NEXT_PUBLIC_USE_FIREBASE_EMULATORS jest domyślnie wyłączona i akceptowana tylko na localhost/127.0.0.1.

Przy wdrażaniu późniejszych zmian reguł najpierw uruchom testy i dry-run. Nie wdrażaj konfiguracji innych projektów ani usług.
