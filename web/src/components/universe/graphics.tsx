import type { CSSProperties, ReactNode } from "react";

export function Arrow({ diagonal = true }) {
  return (
    <svg
      className={`u-arrow ${diagonal ? "u-arrow-diag" : "u-arrow-right"}`}
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {diagonal ? (
        <path d="M6 14 14 6M7.5 6H14v6.5" />
      ) : (
        <path d="M4 10h12M11 5l5 5-5 5" />
      )}
    </svg>
  );
}

export function Asterisk({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      className={className}
      style={style}
      aria-hidden="true"
      viewBox="0 0 100 100"
      fill="currentColor"
    >
      <path d="M40 0h20v29L81 8l14 14-21 21h26v20H73l21 21-14 14-20-21v23H40V74L19 95 5 81l21-21H0V40h27L6 19 20 5l20 21z" />
    </svg>
  );
}

const ICONS = {
  masaz: (
    <>
      <path d="M12 20c-4.5 0-8-2.6-8-6 2.6 0 5 1 6.4 2.6" />
      <path d="M12 20c4.5 0 8-2.6 8-6-2.6 0-5 1-6.4 2.6" />
      <path d="M12 18c-2-1.6-3-3.8-3-6.2C9 9 10.2 6.6 12 5c1.8 1.6 3 4 3 6.8 0 2.4-1 4.6-3 6.2Z" />
    </>
  ),
  fitness: (
    <>
      <path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11" />
    </>
  ),
  hotel: (
    <>
      <path d="M3 18V7M3 14h18v4M21 14v-2.5A3.5 3.5 0 0 0 17.5 8H11v6" />
      <circle cx="7" cy="11" r="1.8" />
    </>
  ),
  package: (
    <>
      <rect x="4" y="9" width="16" height="11" rx="2.5" />
      <path d="M3 9h18M12 9v11M12 9c-1.5-3.5-5.5-4-5.5-1.5C6.5 9 9.5 9 12 9Zm0 0c1.5-3.5 5.5-4 5.5-1.5C17.5 9 14.5 9 12 9Z" />
    </>
  ),
  offer: (
    <>
      <rect x="3.5" y="4" width="7" height="7" rx="2.2" />
      <rect x="13.5" y="4" width="7" height="7" rx="2.2" />
      <rect x="3.5" y="14" width="7" height="7" rx="2.2" />
      <rect x="13.5" y="14" width="7" height="7" rx="3.5" />
    </>
  ),
  steps: (
    <>
      <path d="M5 19c0-3 2-4 4-4h6c2 0 4-1 4-4" />
      <circle cx="5" cy="19" r="1.6" />
      <circle cx="19" cy="7" r="1.6" />
      <path d="M19 11V8.6" />
    </>
  ),
  ticket: (
    <>
      <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4Z" />
      <path d="M14 6.5v11" strokeDasharray="1.6 2" />
    </>
  ),
  faq: (
    <>
      <path d="M12 20.5a8.5 8.5 0 1 0-7.6-4.7L3.5 20l4.3-.9a8.5 8.5 0 0 0 4.2 1.4Z" />
      <path d="M9.8 9.6a2.3 2.3 0 1 1 3.3 2.1c-.7.3-1.1.9-1.1 1.6v.3M12 16.4v.1" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  sortUp: <path d="M7 18V6M3.5 9.5 7 6l3.5 3.5M13 7h3M13 12h5M13 17h7" />,
  sortDown: <path d="M7 6v12M3.5 14.5 7 18l3.5-3.5M13 7h7M13 12h5M13 17h3" />,
  pin: (
    <>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="3" />
      <path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
    </>
  ),
  phone: (
    <path d="M7.4 3.8 9.6 4.4l1 4-1.9 1.4a11 11 0 0 0 5.5 5.5l1.4-1.9 4 1-.6 2.2c-.3 1.2-1.5 2-2.7 1.8C9.5 17.6 6.4 14.5 5.6 7.7c-.2-1.3.6-2.4 1.8-2.7Z" />
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
      <path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  flip: (
    <>
      <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" />
      <path d="M18.5 3v4h-4M5.5 21v-4h4" />
    </>
  ),
  pause: <path d="M9 6v12M15 6v12" />,
  play: <path d="M8 5.5v13l10-6.5Z" />,
};

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  className = "",
}: {
  name: IconName | (string & {});
  className?: string;
}) {
  return (
    <svg
      className={`u-icon ${className}`}
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {(ICONS as Record<string, ReactNode>)[name]}
    </svg>
  );
}

// SVG "goo" filter: blur + alpha threshold makes nearby shapes melt together.
export function GooFilter() {
  return (
    <svg className="u-goo-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <filter id="u-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}

const GOO_BLOBS = [
  { x: "14%", y: -1, s: 1, d: 0 },
  { x: "34%", y: 1, s: 0.8, d: 0.06 },
  { x: "52%", y: -1, s: 1.15, d: 0.12 },
  { x: "70%", y: 1, s: 0.9, d: 0.04 },
  { x: "86%", y: -1, s: 0.75, d: 0.1 },
];

// Primary CTA whose body turns liquid on hover: blobs bubble out and melt back.
export function GooButton({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} className={`u-goo-btn u-magnetic ${className}`}>
      <span className="u-goo" aria-hidden="true">
        <span className="u-goo-body" />
        {GOO_BLOBS.map((blob, index) => (
          <span
            key={index}
            className="u-goo-blob"
            style={{
              "--x": blob.x,
              "--y": blob.y,
              "--s": blob.s,
              "--d": `${blob.d}s`,
            }}
          />
        ))}
      </span>
      <span className="u-goo-label">{children}</span>
    </a>
  );
}
