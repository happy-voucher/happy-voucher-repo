"use client";

import type { LandingModel } from "@/components/experience/view-model";
import { ThemeSwitch } from "../theme-switch";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Arrow, Asterisk, Icon } from "./graphics";
import { Reveal } from "./motion";

const NAV_META: Record<string, { icon: string; short: string }> = {
  "#oferta": { icon: "offer", short: "Oferta" },
  "#pakiety": { icon: "package", short: "Pakiety" },
  "#jak-to-dziala": { icon: "steps", short: "Jak to działa" },
  "#sprawdz": { icon: "ticket", short: "Sprawdź" },
  "#faq": { icon: "faq", short: "FAQ" },
};

// Highlights the section currently under the floating navbar.
function useActiveSection(links: { href: string }[]) {
  const [active, setActive] = useState<string | null>(null);
  const key = links.map((link) => link.href).join(" ");
  useEffect(() => {
    const hrefs = key.split(" ").filter(Boolean);
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = Math.min(window.innerHeight * 0.38, 260);
      let current: string | null = null;
      for (const href of hrefs) {
        const section = document.querySelector(href);
        if (section && section.getBoundingClientRect().top <= line)
          current = href;
      }
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      if (atBottom && hrefs.length) current = hrefs.at(-1) ?? null;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [key]);
  return active;
}

// Moving pill behind the active item, measured from the real DOM.
function useIndicator(active: string | null) {
  const listRef = useRef<HTMLUListElement>(null);
  const [box, setBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const update = useCallback(() => {
    const list = listRef.current;
    const item = active && list?.querySelector(`[data-href="${active}"]`);
    if (!list || !item) return setBox(null);
    const outer = list.getBoundingClientRect();
    const rect = item.getBoundingClientRect();
    if (!rect.width) return setBox(null);
    setBox({
      x: rect.left - outer.left - list.clientLeft,
      y: rect.top - outer.top - list.clientTop,
      w: rect.width,
      h: rect.height,
    });
  }, [active]);
  useLayoutEffect(() => {
    update();
    window.addEventListener("resize", update);
    document.fonts?.ready.then(update);
    // tab items change size when the bar folds — follow them
    const observer = new ResizeObserver(update);
    listRef.current
      ?.querySelectorAll("a[data-href]")
      .forEach((item) => observer.observe(item));
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [update]);
  const style: CSSProperties = box
    ? {
        width: box.w,
        height: box.h,
        transform: `translate(${box.x}px, ${box.y}px)`,
        opacity: 1,
      }
    : { opacity: 0 };
  return [listRef, style] as const;
}

// Bottom tab bar folds its labels while the visitor scrolls down.
function useScrollDirection() {
  const [down, setDown] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 12) return;
      setDown(y > last && y > 240);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return down;
}

export function Header({
  navLinks,
  scrolled,
}: Pick<LandingModel, "navLinks" | "scrolled">) {
  const active = useActiveSection(navLinks);
  const [deskRef, deskPill] = useIndicator(active);
  const [tabRef, tabPill] = useIndicator(active);
  const compact = useScrollDirection();

  return (
    <>
      <header className="u-header" data-scrolled={Boolean(scrolled)}>
        <div className="u-capsule">
          <a
            href="#top"
            className="u-brand"
            aria-label="Happy-Voucher, strona główna"
          >
            Happy<span className="u-brand-dash">-</span>Voucher
            <Asterisk className="u-brand-star" />
          </a>
          <nav className="u-desktop-nav" aria-label="Główna nawigacja">
            <ul ref={deskRef}>
              <li
                className="u-nav-pill"
                style={deskPill}
                aria-hidden="true"
                role="presentation"
              />
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    data-href={link.href}
                    aria-current={active === link.href ? "location" : undefined}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ThemeSwitch className="u-theme-switch" />
          <a className="u-button u-header-cta u-magnetic" href="#oferta">
            Kup voucher <Arrow />
          </a>
        </div>
      </header>

      <nav
        className="u-tabbar"
        aria-label="Szybka nawigacja"
        data-compact={compact}
      >
        <ul ref={tabRef}>
          <li
            className="u-tab-pill"
            style={tabPill}
            aria-hidden="true"
            role="presentation"
          />
          {navLinks.map((link) => {
            const meta = NAV_META[link.href] || {
              icon: "offer",
              short: link.label,
            };
            return (
              <li key={link.href}>
                <a
                  href={link.href}
                  data-href={link.href}
                  aria-label={link.label}
                  aria-current={active === link.href ? "location" : undefined}
                >
                  <Icon name={meta.icon} />
                  <span>{meta.short}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

const FOOTER_LINKS: [string, [string, string][]][] = [
  [
    "Odkrywaj",
    [
      ["#oferta", "Oferta"],
      ["#pakiety", "Pakiety"],
      ["#jak-to-dziala", "Jak to działa"],
    ],
  ],
  [
    "Pomoc",
    [
      ["#sprawdz", "Sprawdź voucher"],
      ["#faq", "Pytania i odpowiedzi"],
      ["#partnerzy", "Partnerzy"],
      ["#kontakt", "Kontakt"],
    ],
  ],
  [
    "Informacje",
    [
      ["/regulamin", "Regulamin"],
      ["/polityka-prywatnosci", "Polityka prywatności"],
      ["/admin", "Panel administratora"],
    ],
  ],
];
const WORDMARK = [..."Happy-Voucher"];

export function Footer() {
  return (
    <footer className="ft">
      <div className="ft-card">
        <div className="ft-inner">
          <div className="ft-top">
            <p className="ft-claim">
              Kupujesz online,
              <br />
              <span>termin wybiera obdarowany.</span>
            </p>
            <div className="ft-ctas">
              <a className="u-button u-button-light u-button-lg" href="#oferta">
                Wybierz voucher <Arrow />
              </a>
              <a className="u-button ft-ghost u-button-lg" href="#sprawdz">
                Sprawdź voucher <Arrow diagonal={false} />
              </a>
            </div>
          </div>
          <div className="ft-cols">
            {FOOTER_LINKS.map(([title, links]) => (
              <nav key={title} aria-label={title}>
                <b>{title}</b>
                {links.map(([href, label]) => (
                  <a key={href} href={href}>
                    {label}
                  </a>
                ))}
              </nav>
            ))}
            <div className="ft-cats" aria-hidden="true">
              <span className="u-tone-masaz">
                <Icon name="masaz" />
              </span>
              <span className="u-tone-fitness">
                <Icon name="fitness" />
              </span>
              <span className="u-tone-hotel">
                <Icon name="hotel" />
              </span>
              <span className="u-tone-package">
                <Icon name="package" />
              </span>
            </div>
          </div>
          <Reveal className="ft-giant" aria-hidden="true">
            {WORDMARK.map((char, index) => (
              <span key={index} style={{ "--i": index }}>
                {char}
              </span>
            ))}
            <Asterisk className="ft-giant-star" />
          </Reveal>
          <div className="ft-bottom">
            <span>© {new Date().getFullYear()} Happy-Voucher</span>
            <a href="#top">
              Do góry
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 16V4M5 9l5-5 5 5" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
