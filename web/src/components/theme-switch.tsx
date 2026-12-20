"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  THEMES,
  getTheme,
  onThemeChange,
  setTheme,
  type SiteTheme,
} from "@/lib/site-theme";

const OPTIONS = {
  light: {
    label: "2026, jasny",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
      </svg>
    ),
  },
  dark: {
    label: "2026, ciemny",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1Z" />
      </svg>
    ),
  },
  retro: { label: "Lata 90.", icon: <b aria-hidden="true">90s</b> },
};

/*
 * Three-way theme switch (light 2026 / dark 2026 / 90s) shared by the
 * landing page, the subpages and the admin panel. A sliding pill marks the
 * active option; arrow keys move between options like a radio group.
 */
export function ThemeSwitch({ className = "" }: { className?: string }) {
  const [theme, setCurrent] = useState<SiteTheme | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setCurrent(getTheme());
    return onThemeChange(setCurrent);
  }, []);

  const index = theme ? THEMES.indexOf(theme) : 0;
  const choose = (value: SiteTheme) => {
    setCurrent(value);
    setTheme(value);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const steps: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + THEMES.length) % THEMES.length;
    choose(THEMES[next]);
    refs.current[next]?.focus();
  };

  return (
    <div
      className={`hv-theme-switch ${className}`}
      role="radiogroup"
      aria-label="Motyw strony"
      data-ready={theme ? true : undefined}
      style={{ "--ts-index": index }}
      onKeyDown={onKeyDown}
    >
      <span className="hv-ts-pill" aria-hidden="true" />
      {THEMES.map((value, i) => (
        <button
          key={value}
          ref={(node) => {
            refs.current[i] = node;
          }}
          type="button"
          role="radio"
          aria-checked={theme === value}
          tabIndex={theme === value || (!theme && i === 0) ? 0 : -1}
          title={OPTIONS[value].label}
          data-option={value}
          onClick={() => choose(value)}
        >
          {OPTIONS[value].icon}
          <span className="sr-only">{OPTIONS[value].label}</span>
        </button>
      ))}
    </div>
  );
}
