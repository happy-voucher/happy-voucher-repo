export const TONE: Record<string, { bg: string; fg: string; label: string }> = {
  masaz: { bg: "#E3ECDF", fg: "#35553B", label: "Masaż" },
  fitness: { bg: "#F5E6CF", fg: "#7A4A12", label: "Fitness" },
  hotel: { bg: "#E0E6F0", fg: "#2C4366", label: "Hotel" },
  package: { bg: "#F6E0D5", fg: "#8C3B1D", label: "Pakiet" },
};

export const MONTHS = [
  "Styczeń",
  "Luty",
  "Marzec",
  "Kwiecień",
  "Maj",
  "Czerwiec",
  "Lipiec",
  "Sierpień",
  "Wrzesień",
  "Październik",
  "Listopad",
  "Grudzień",
];

export function formatDate(date: string | null | undefined): string {
  if (!date) return "—";
  return date.split("-").reverse().join(".");
}

export function formatLongDate(date: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Warsaw",
  }).format(new Date(`${date}T12:00:00Z`));
}

export function formatPrice(amount: number): string {
  return `${amount.toLocaleString("pl-PL").replace(/\u00a0/g, " ")} zł`;
}
