import type { LandingModel } from "@/components/experience/view-model";
import { Arrow, Icon } from "./graphics";
import { VoucherCard } from "./voucher-card";
import { Reveal } from "./motion";

const DEMO_TONES: Record<string, string> = {
  Aktywny: "ok",
  "Częściowo wykorzystany": "partial",
  Wykorzystany: "used",
  Wygasły: "expired",
  "Nieznany kod": "unknown",
};

const SHORT_STATUS: Record<string, string> = {
  active: "Aktywny",
  partial: "Częściowo użyty",
  used: "Wykorzystany",
  expired: "Wygasły",
  cancelled: "Anulowany",
};

const PERKS = [
  ["check", "Status vouchera"],
  ["offer", "Dostępne usługi"],
  ["calendar", "Data ważności"],
];

export function VoucherChecker(model: LandingModel) {
  const {
    onCheckSubmit,
    checkCode,
    checkDisabled,
    onCheckCode,
    checkInvalid,
    checkBusy,
    checkBtnLabel,
    checkHelp,
    demoCodes,
    chkIdle,
    chkLoading,
    chkNotFound,
    chkErrTitle,
    chkErrText,
    chkResult,
    chk,
  } = model;
  return (
    <Reveal
      as="section"
      id="sprawdz"
      aria-labelledby="sprawdz-title"
      className="u-checker u-wrap u-section"
    >
      <div className="u-section-heading">
        <div>
          <p className="u-mono u-kicker">04 / twój voucher</p>
          <h2 id="sprawdz-title">
            Sprawdź swój voucher<span className="u-slash">/</span>
          </h2>
        </div>
        <p>
          Masz już voucher? Wpisz kod
          <br />i zarezerwuj dogodny termin.
        </p>
      </div>

      <div className="u-checker-grid">
        <div className="u-checker-form">
          <form onSubmit={onCheckSubmit} noValidate>
            <label htmlFor="voucher-code">Kod vouchera</label>
            <div className="u-code-input">
              <span className="u-code-icon" aria-hidden="true">
                <Icon name="ticket" />
              </span>
              <input
                id="voucher-code"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                disabled={checkDisabled}
                value={checkCode}
                onChange={onCheckCode}
                placeholder="CHW-XXXX-XXXX"
                aria-invalid={checkInvalid}
                aria-describedby="voucher-code-help"
              />
              <button
                type="submit"
                className="u-button"
                disabled={checkBusy || checkDisabled}
              >
                {checkBtnLabel}
                <Arrow diagonal={false} />
              </button>
            </div>
            <p
              id="voucher-code-help"
              className={checkInvalid ? "u-field-error" : "u-code-help"}
            >
              {checkHelp}
            </p>
          </form>

          <ul className="u-checker-perks">
            {PERKS.map(([icon, label]) => (
              <li key={label}>
                <span aria-hidden="true">
                  <Icon name={icon} />
                </span>
                {label}
              </li>
            ))}
          </ul>

          <div className="u-demo-codes">
            <p>Wypróbuj kod demonstracyjny</p>
            <div>
              {demoCodes.map((code) => (
                <button
                  key={code.label}
                  type="button"
                  data-tone={DEMO_TONES[code.label] || "unknown"}
                  disabled={checkDisabled}
                  onClick={code.onClick}
                >
                  <i aria-hidden="true" />
                  {code.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          className="u-checker-result"
          aria-live="polite"
          aria-busy={chkLoading}
        >
          {chkIdle && (
            <div className="u-checker-idle">
              <VoucherCard
                live
                code={checkCode}
                state={
                  /^CHW-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(
                    (checkCode || "").toUpperCase(),
                  )
                    ? "ready"
                    : "waiting"
                }
              />
              <h3>Tu pojawi się Twój voucher</h3>
              <p>Wpisz kod, a zobaczysz status, usługi i datę ważności.</p>
            </div>
          )}
          {chkLoading && (
            <div className="u-checker-idle">
              <VoucherCard state="loading" code={checkCode} />
              <h3>Sprawdzamy Twój voucher…</h3>
              <p>To potrwa tylko chwilę.</p>
            </div>
          )}
          {chkNotFound && (
            <div className="u-checker-idle u-checker-missing" role="alert">
              <VoucherCard
                state="missing"
                code={checkCode}
                title="Hmm…"
                subtitle="Tego kodu nie mamy w systemie"
              />
              <h3>{chkErrTitle}</h3>
              <p>{chkErrText}</p>
            </div>
          )}
          {chkResult && chk && (
            <article className="u-voucher-result">
              <VoucherCard
                state={chk.status}
                code={chk.code}
                title={chk.name}
                subtitle=""
                badge={SHORT_STATUS[chk.status] || chk.statusLabel}
                fields={[["Ważny do", chk.validUntil]]}
              />
              <div className="u-result-meta">
                <span>Kupiony {chk.purchasedAt}</span>
                <div className="u-result-progress" aria-hidden="true">
                  <span style={{ width: chk.progressPct }} />
                </div>
                <span>Wykorzystano {chk.usedLabel}</span>
              </div>
              <ul className="u-result-services">
                {chk.services.map((service, index) => (
                  <li key={service.name + index}>
                    <div>
                      <strong>{service.name}</strong>
                      <span>{service.partnerName}</span>
                    </div>
                    <span
                      className="u-status"
                      style={{
                        background: service.badgeBg,
                        color: service.badgeFg,
                      }}
                    >
                      {service.badgeLabel}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="u-result-actions">
                {chk.note && <p>{chk.note}</p>}
                {chk.canBook && (
                  <button
                    type="button"
                    className="u-button"
                    onClick={chk.onBook}
                  >
                    Zarezerwuj termin <Arrow />
                  </button>
                )}
              </div>
            </article>
          )}
        </div>
      </div>
    </Reveal>
  );
}
