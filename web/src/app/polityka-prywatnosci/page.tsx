import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Polityka prywatności | Happy-Voucher" };
export default function PrivacyPage() {
  return (
    <LegalPage title="Polityka prywatności" current="prywatnosc">
      <p>
        To informacja o działaniu wersji demonstracyjnej. Docelowa polityka
        prywatności wymaga uzupełnienia przez właściciela serwisu przed
        publikacją produkcyjną.
      </p>
      <p>
        W trybie demonstracyjnym dane testowych zamówień, kupujących, voucherów
        i rezerwacji są zapisywane w projekcie Firebase serwisu, w bazie
        zlokalizowanej w Warszawie. Przeglądarka przechowuje też lokalny cache.
        Używaj danych testowych. Wyczyszczenie pamięci przeglądarki usuwa
        lokalny cache, ale nie usuwa danych zapisanych w Firebase.
      </p>
      <p>
        Logowanie do panelu obsługuje Firebase Authentication. Sesje
        demonstracyjne odwiedzających są odseparowane; dane zbiorcze klientów są
        dostępne wyłącznie uprawnionemu administratorowi. Przy wybranym API dane
        biznesowe są przesyłane do skonfigurowanego backendu, a logowanie nadal
        obsługuje Firebase.
      </p>
      <p>
        Aplikacja nie zawiera analityki ani marketingowych plików cookie.
        Czcionki są dostarczane lokalnie. Wysyłka e-mail i zewnętrzny operator
        płatności nie są jeszcze podłączone.
      </p>
    </LegalPage>
  );
}
