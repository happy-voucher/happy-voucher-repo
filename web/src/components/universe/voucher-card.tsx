import { Asterisk } from "./graphics";

const CODE_MASK = "CHW-XXXX-XXXX";

// Each situation gets its own colour, badge, stub mark and (optionally) a stamp.
export const CARD_STATES: Record<
  string,
  { badge?: string; stub: string; stamp?: string }
> = {
  waiting: { badge: "Czeka na kod", stub: "Prezent" },
  ready: { badge: "Gotowy do sprawdzenia", stub: "Prezent" },
  loading: { badge: "Sprawdzamy…", stub: "Chwila" },
  missing: { badge: "Nie znaleziono", stub: "Brak", stamp: "Nieznany kod" },
  active: { stub: "Aktywny" },
  partial: { stub: "W użyciu" },
  used: { stub: "Zużyty", stamp: "Wykorzystany" },
  expired: { stub: "Wygasł", stamp: "Wygasły" },
  cancelled: { stub: "Anulowany", stamp: "Anulowany" },
};

function LiveCode({ code }: { code?: string }) {
  const typed = (code || "").toUpperCase();
  return (
    <span className="u-vcard-code u-vcard-live" aria-hidden="true">
      {[...CODE_MASK].map((mask, index) => {
        const char = typed[index];
        return (
          <span key={index} className={char ? "is-filled" : undefined}>
            {char || (mask === "-" ? "-" : "•")}
          </span>
        );
      })}
    </span>
  );
}

// Flat sibling of the hero voucher, used inside the voucher checker.
export function VoucherCard({
  state = "waiting",
  code = "",
  title = "Dobra chwila",
  subtitle = "Masaż · Trening · Hotel",
  badge,
  fields = [],
  live = false,
}: {
  state?: string;
  code?: string;
  title?: string;
  subtitle?: string;
  badge?: string;
  fields?: [string, string][];
  live?: boolean;
}) {
  const look = CARD_STATES[state] || CARD_STATES.waiting;
  return (
    <div className="u-vcard-wrap">
      <div className="u-vcard" data-state={state} key={state}>
        <svg
          className="u-vcard-guilloche"
          viewBox="0 0 380 240"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse
              key={i}
              cx="300"
              cy="20"
              rx={(36 + i * 10) * 1.7}
              ry={36 + i * 10}
              fill="none"
            />
          ))}
        </svg>
        <div className="u-vcard-main">
          <div className="u-vcard-top">
            <span className="u-vcard-brand">
              Happy<span>-</span>Voucher
              <Asterisk />
            </span>
            <span className="u-vcard-badge">
              <i />
              {badge || look.badge}
            </span>
          </div>
          <div className="u-vcard-title">
            <span className="u-vcard-label">Voucher podarunkowy</span>
            <strong className={title.length > 16 ? "is-long" : undefined}>
              {title}
            </strong>
            {subtitle && <span className="u-vcard-sub">{subtitle}</span>}
          </div>
          <div className="u-vcard-fields">
            <div>
              <span className="u-vcard-label">Kod</span>
              {live ? (
                <LiveCode code={code} />
              ) : (
                <span className="u-vcard-code">{code || "CHW-XXXX-XXXX"}</span>
              )}
            </div>
            {fields.map(([label, value]) => (
              <div key={label}>
                <span className="u-vcard-label">{label}</span>
                <span className="u-vcard-value">{value}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="u-vcard-stub">
          <span className="u-vcard-emv" />
          <span className="u-vcard-stub-text">{look.stub}</span>
          <Asterisk className="u-vcard-star" />
        </div>
        {look.stamp && <span className="u-vcard-stamp">{look.stamp}</span>}
        {state === "loading" && <span className="u-vcard-scan" />}
      </div>
    </div>
  );
}
