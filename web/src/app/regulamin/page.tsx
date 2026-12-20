import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Regulamin | Happy-Voucher" };
export default function TermsPage() {
  return (
    <LegalPage title="Regulamin" current="regulamin">
      <p>
        To demonstracyjna wersja serwisu Happy-Voucher. Zamówienia nie pobierają
        pieniędzy, nie wysyłają wiadomości i nie stanowią zakupu usługi u
        partnera.
      </p>
      <p>
        Kody i rezerwacje służą do sprawdzenia działania aplikacji. Dane
        partnerów, kontakt i zasady opisane na stronie pochodzą z dostarczonej
        makiety.
      </p>
      <p>
        Przed uruchomieniem sprzedaży należy tutaj zamieścić regulamin
        zatwierdzony przez właściciela serwisu, uzupełnić dane firmy i podłączyć
        płatności, pocztę oraz systemy partnerów.
      </p>
    </LegalPage>
  );
}
