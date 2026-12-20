import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeSwitch } from "./theme-switch";
import { Asterisk } from "./universe/graphics";

const PAGES = [
  ["regulamin", "/regulamin", "Regulamin"],
  ["prywatnosc", "/polityka-prywatnosci", "Polityka prywatności"],
];

// Subpage shell in the landing's One UI style (and its 90s skin).
export function LegalPage({
  title,
  current,
  children,
}: {
  title: string;
  current: "regulamin" | "prywatnosc";
  children: ReactNode;
}) {
  return (
    <div className="lg">
      <div className="lg-grid" aria-hidden="true" />
      <Asterisk className="lg-star lg-star-a" />
      <Asterisk className="lg-star lg-star-b" />

      <header className="lg-head">
        <div className="lg-capsule">
          <Link
            href="/"
            className="lg-brand"
            aria-label="Happy-Voucher, strona główna"
          >
            Happy<span>-</span>Voucher
            <Asterisk />
          </Link>
          <nav className="lg-nav" aria-label="Informacje">
            {PAGES.map(([id, href, label]) => (
              <Link
                key={id}
                href={href}
                aria-current={current === id ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
          <ThemeSwitch />
          <Link href="/" className="lg-back">
            Strona główna
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 14 14 6M7.5 6H14v6.5" />
            </svg>
          </Link>
        </div>
      </header>

      <main className="lg-main">
        <span className="lg-kicker">Wersja demonstracyjna</span>
        <h1>
          {title}
          <span className="lg-slash">/</span>
        </h1>
        <article className="lg-card">{children}</article>
        <p className="lg-foot">
          © {new Date().getFullYear()} Happy-Voucher ·{" "}
          <Link href="/admin">Panel administratora</Link>
        </p>
      </main>
    </div>
  );
}
