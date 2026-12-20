import type { ReactNode } from "react";
import "./globals.css";
import { THEME_BOOT_SCRIPT } from "@/lib/site-theme";

export const metadata = {
  title: "Happy-Voucher | Vouchery na masaż, trening i hotel",
  description:
    "Vouchery prezentowe na masaż, treningi personalne i pobyt w hotelu. Kupujesz online, a obdarowana osoba sama rezerwuje termin.",
  robots: { index: false, follow: false },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3F4F9" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1015" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
