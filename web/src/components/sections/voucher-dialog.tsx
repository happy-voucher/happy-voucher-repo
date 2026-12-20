import type { LandingModel } from "@/components/experience/view-model";
import { Fragment, useRef } from "react";
import { Asterisk } from "../universe/graphics";

const STEP_ORDER: Record<string, number> = {
  p1: 1,
  p2: 2,
  p3: 3,
  p4: 4,
  b1: 1,
  b2: 2,
  b3: 3,
};

function Burst() {
  return (
    <span className="dlg-burst" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <Asterisk key={i} style={{ "--a": `${i * 30}deg`, "--i": i }} />
      ))}
    </span>
  );
}

export function VoucherDialog(model: LandingModel) {
  const {
    modalOpen,
    onOverlayClick,
    modalAlign,
    modalPad,
    panelRef,
    modalMaxH,
    modalRadius,
    mEyebrow,
    titleRef,
    mTitle,
    closeModal,
    mSteps,
    pv,
    bv,
    footerPadBottom,
    footer,
    modalClosing,
    modalSheet,
  } = model;

  // which step is on screen, and whether we moved forward or back
  const stepKey = pv?.step1
    ? "p1"
    : pv?.step2
      ? "p2"
      : pv?.step3
        ? "p3"
        : pv?.success
          ? "p4"
          : bv?.step1
            ? "b1"
            : bv?.step2
              ? "b2"
              : bv?.step3
                ? "b3"
                : "x";
  const previous = useRef({ key: stepKey, dir: "next" });
  if (previous.current.key !== stepKey) {
    const before = previous.current.key;
    previous.current = {
      key: stepKey,
      dir:
        before[0] === stepKey[0] &&
        (STEP_ORDER[stepKey] || 0) < (STEP_ORDER[before] || 0)
          ? "back"
          : "next",
    };
  }
  return (
    <>
      {Boolean(modalOpen) && (
        <>
          <div
            onClick={onOverlayClick}
            className="dlg-overlay fixed [inset:0] [z-index:100] flex justify-center"
            data-closing={modalClosing || undefined}
            style={{ alignItems: modalAlign, padding: modalPad }}
          >
            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-title"
              className="dlg-panel [background:#F7F8FC] w-full [max-width:600px] flex flex-col overflow-hidden [box-shadow:0_30px_80px_-20px_rgba(24,33,48,.5)]"
              data-sheet={modalSheet || undefined}
              data-closing={modalClosing || undefined}
              style={{ maxHeight: modalMaxH, borderRadius: modalRadius }}
            >
              <div className="dlg-head [padding:22px_clamp(20px,4vw,28px)_18px] flex justify-between items-start [gap:16px] [border-bottom:1px_solid_#E2E5EF]">
                <div className="flex flex-col [gap:6px] min-w-0">
                  <span className="[font-size:12px] font-bold [letter-spacing:.1em] uppercase [color:#3E6BFF]">
                    {mEyebrow}
                  </span>
                  <h2
                    id="modal-title"
                    ref={titleRef}
                    tabIndex={-1}
                    className="m-0 font-display font-normal [font-size:clamp(28px,4vw,34px)] [line-height:1.05] outline-none"
                  >
                    {mTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Zamknij"
                  className="flex-none [width:44px] [height:44px] rounded-full [border:1px_solid_#E2E5EF] bg-white [font-size:22px] [line-height:1] [color:#12141C] cursor-pointer flex items-center justify-center [transition:background_.2s] hover:[background:#EEF0F7]"
                >
                  ×
                </button>
              </div>
              {Boolean(mSteps) && (
                <>
                  <ol
                    aria-label="Postęp"
                    className="dlg-steps list-none m-0 [padding:14px_clamp(20px,4vw,28px)_0] grid [grid-template-columns:repeat(3,1fr)] [gap:8px]"
                  >
                    {(mSteps || []).map((st, stIndex) => (
                      <Fragment key={stIndex}>
                        <li
                          aria-current={st.current}
                          className="flex flex-col [gap:7px]"
                        >
                          <span
                            className="dlg-bar [height:4px] rounded-full"
                            data-now={st.current ? "true" : undefined}
                            style={{ background: st.bar }}
                          ></span>
                          <span
                            className="[font-size:12px] font-bold"
                            style={{ color: st.fg }}
                          >
                            {st.num}. {st.label}
                          </span>
                        </li>
                      </Fragment>
                    ))}
                  </ol>
                </>
              )}

              <div
                key={stepKey}
                data-dir={previous.current.dir}
                className="dlg-body flex-1 overflow-y-auto [padding:22px_clamp(20px,4vw,28px)_24px] flex flex-col [gap:18px]"
              >
                {pv?.step1 === true && (
                  <>
                    <div className="flex flex-col [gap:16px]">
                      <div className="[border:1px_solid_#E6E8F0] [border-radius:20px] [padding:18px] flex flex-col [gap:10px] bg-white">
                        <div className="flex justify-between [gap:10px] items-center">
                          <span
                            className="[padding:5px_11px] rounded-full [font-size:12px] font-bold"
                            style={{
                              background: pv.item.badgeBg,
                              color: pv.item.badgeFg,
                            }}
                          >
                            {pv.item.badgeLabel}
                          </span>
                          <span className="[font-size:13px] [color:#5A6373]">
                            {pv.item.validityLabel}
                          </span>
                        </div>
                        <div className="font-display [font-size:28px] [line-height:1.05]">
                          {pv.item.name}
                        </div>
                        <ul className="m-0 [padding-left:18px] [font-size:14px] [color:#4F5868] [line-height:1.7]">
                          {(pv.item.includes || []).map((inc, incIndex) => (
                            <Fragment key={incIndex}>
                              <li>{inc}</li>
                            </Fragment>
                          ))}
                        </ul>
                      </div>
                      <div className="flex justify-between items-center [gap:16px] flex-wrap">
                        <div>
                          <div
                            id="qty-label"
                            className="font-bold [font-size:15px]"
                          >
                            Liczba voucherów
                          </div>
                          <div className="[font-size:13px] [color:#5A6373] [margin-top:2px]">
                            Każda sztuka dostaje osobny kod
                          </div>
                        </div>
                        <div
                          role="group"
                          aria-labelledby="qty-label"
                          className="flex items-center [gap:4px] [border:1px_solid_#E2E5EF] rounded-full [padding:4px] bg-white"
                        >
                          <button
                            type="button"
                            onClick={pv.dec}
                            disabled={pv.decDisabled}
                            aria-label="Zmniejsz liczbę"
                            className="[width:40px] [height:40px] rounded-full border-0 [background:#EEF0F7] [font-size:20px] [color:#12141C] cursor-pointer"
                            style={{ opacity: pv.decOpacity }}
                          >
                            −
                          </button>
                          <output
                            aria-live="polite"
                            className="[min-width:36px] text-center [font-size:18px] font-bold"
                          >
                            {pv.qty}
                          </output>
                          <button
                            type="button"
                            onClick={pv.inc}
                            disabled={pv.incDisabled}
                            aria-label="Zwiększ liczbę"
                            className="[width:40px] [height:40px] rounded-full border-0 [background:#EEF0F7] [font-size:20px] [color:#12141C] cursor-pointer"
                            style={{ opacity: pv.incOpacity }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col [gap:8px] [padding:16px_0_0] [border-top:1px_solid_#E2E5EF] [font-size:15px]">
                        <div className="flex justify-between">
                          <span className="[color:#4F5868]">
                            Cena za sztukę
                          </span>
                          <span>{pv.unitLabel}</span>
                        </div>
                        {Boolean(pv.saveLabel) && (
                          <>
                            <div className="flex justify-between">
                              <span className="[color:#4F5868]">
                                Oszczędzasz w pakiecie
                              </span>
                              <span className="[color:#2F5A36] font-bold">
                                {pv.saveLabel}
                              </span>
                            </div>
                          </>
                        )}
                        <div className="flex justify-between items-baseline [margin-top:4px]">
                          <span className="font-bold">Razem</span>
                          <span className="font-display [font-size:34px] [line-height:1]">
                            {pv.totalLabel}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {pv?.step2 === true && (
                  <>
                    <form
                      onSubmit={pv.next}
                      noValidate={true}
                      className="flex flex-col [gap:16px]"
                    >
                      <fieldset className="border-0 m-0 p-0 flex flex-col [gap:14px]">
                        <legend className="font-bold [font-size:16px] [margin-bottom:12px] p-0">
                          Kupujący
                        </legend>
                        <div className="flex flex-col [gap:6px]">
                          <label
                            htmlFor="f-bname"
                            className="[font-size:14px] font-semibold"
                          >
                            Imię i nazwisko
                          </label>
                          <input
                            id="f-bname"
                            type="text"
                            autoComplete="name"
                            value={pv.buyerName}
                            onChange={pv.onBuyerName}
                            aria-invalid={pv.e.buyerNameBool}
                            aria-describedby="f-bname-err"
                            className="[height:52px] [border-radius:14px] [padding:0_16px] [font-size:16px] bg-white [color:#12141C] outline-none focus-visible:[border-color:#12141C] focus-visible:[box-shadow:0_0_0_4px_rgba(29,42,63,.1)]"
                            style={{
                              border: `1.5px solid ${pv.e.buyerNameBorder}`,
                            }}
                          />
                          {Boolean(pv.e.buyerName) && (
                            <>
                              <span
                                id="f-bname-err"
                                className="[font-size:13px] [color:#A33A2C] font-semibold"
                              >
                                {pv.e.buyerName}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex flex-col [gap:6px]">
                          <label
                            htmlFor="f-bemail"
                            className="[font-size:14px] font-semibold"
                          >
                            E-mail
                          </label>
                          <input
                            id="f-bemail"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            value={pv.buyerEmail}
                            onChange={pv.onBuyerEmail}
                            aria-invalid={pv.e.buyerEmailBool}
                            aria-describedby="f-bemail-err f-bemail-hint"
                            className="[height:52px] [border-radius:14px] [padding:0_16px] [font-size:16px] bg-white [color:#12141C] outline-none focus-visible:[border-color:#12141C] focus-visible:[box-shadow:0_0_0_4px_rgba(29,42,63,.1)]"
                            style={{
                              border: `1.5px solid ${pv.e.buyerEmailBorder}`,
                            }}
                          />
                          <span
                            id="f-bemail-hint"
                            className="[font-size:13px] [color:#5A6373]"
                          >
                            Tu wyślemy potwierdzenie zakupu i kod.
                          </span>
                          {Boolean(pv.e.buyerEmail) && (
                            <>
                              <span
                                id="f-bemail-err"
                                className="[font-size:13px] [color:#A33A2C] font-semibold"
                              >
                                {pv.e.buyerEmail}
                              </span>
                            </>
                          )}
                        </div>
                      </fieldset>
                      <label className="flex [gap:12px] items-start [padding:14px_16px] [border-radius:16px] [background:#EEF0F7] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pv.gift}
                          onChange={pv.onGift}
                          className="[width:20px] [height:20px] [margin:1px_0_0] [accent-color:#3E6BFF] flex-none"
                        />
                        <span>
                          <span className="block font-bold [font-size:15px]">
                            To prezent
                          </span>
                          <span className="block [font-size:13px] [color:#4F5868] [margin-top:2px]">
                            Wyślemy voucher bezpośrednio do odbiorcy, z Twoją
                            wiadomością.
                          </span>
                        </span>
                      </label>
                      {Boolean(pv.gift) && (
                        <>
                          <fieldset className="border-0 m-0 p-0 flex flex-col [gap:14px] [animation:fadeIn_.25s_ease]">
                            <legend className="font-bold [font-size:16px] [margin-bottom:12px] p-0">
                              Odbiorca
                            </legend>
                            <div className="flex flex-col [gap:6px]">
                              <label
                                htmlFor="f-rname"
                                className="[font-size:14px] font-semibold"
                              >
                                Imię odbiorcy
                              </label>
                              <input
                                id="f-rname"
                                type="text"
                                autoComplete="off"
                                value={pv.recipientName}
                                onChange={pv.onRecipientName}
                                aria-invalid={pv.e.recipientNameBool}
                                aria-describedby="f-rname-err"
                                className="[height:52px] [border-radius:14px] [padding:0_16px] [font-size:16px] bg-white [color:#12141C] outline-none focus-visible:[border-color:#12141C] focus-visible:[box-shadow:0_0_0_4px_rgba(29,42,63,.1)]"
                                style={{
                                  border: `1.5px solid ${pv.e.recipientNameBorder}`,
                                }}
                              />
                              {Boolean(pv.e.recipientName) && (
                                <>
                                  <span
                                    id="f-rname-err"
                                    className="[font-size:13px] [color:#A33A2C] font-semibold"
                                  >
                                    {pv.e.recipientName}
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="flex flex-col [gap:6px]">
                              <label
                                htmlFor="f-remail"
                                className="[font-size:14px] font-semibold"
                              >
                                E-mail odbiorcy
                              </label>
                              <input
                                id="f-remail"
                                type="email"
                                inputMode="email"
                                autoComplete="off"
                                value={pv.recipientEmail}
                                onChange={pv.onRecipientEmail}
                                aria-invalid={pv.e.recipientEmailBool}
                                aria-describedby="f-remail-err"
                                className="[height:52px] [border-radius:14px] [padding:0_16px] [font-size:16px] bg-white [color:#12141C] outline-none focus-visible:[border-color:#12141C] focus-visible:[box-shadow:0_0_0_4px_rgba(29,42,63,.1)]"
                                style={{
                                  border: `1.5px solid ${pv.e.recipientEmailBorder}`,
                                }}
                              />
                              {Boolean(pv.e.recipientEmail) && (
                                <>
                                  <span
                                    id="f-remail-err"
                                    className="[font-size:13px] [color:#A33A2C] font-semibold"
                                  >
                                    {pv.e.recipientEmail}
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="flex flex-col [gap:6px]">
                              <label
                                htmlFor="f-msg"
                                className="[font-size:14px] font-semibold"
                              >
                                Wiadomość{" "}
                                <span className="font-medium [color:#5A6373]">
                                  (opcjonalnie)
                                </span>
                              </label>
                              <textarea
                                id="f-msg"
                                rows={3}
                                maxLength={240}
                                value={pv.message}
                                onChange={pv.onMessage}
                                aria-describedby="f-msg-count"
                                placeholder="Wszystkiego najlepszego! Odpocznij."
                                className="[border-radius:14px] [border:1.5px_solid_#E2E5EF] [padding:14px_16px] [font-size:16px] [line-height:1.5] bg-white [color:#12141C] outline-none [resize:vertical] focus-visible:[border-color:#12141C] focus-visible:[box-shadow:0_0_0_4px_rgba(29,42,63,.1)]"
                              ></textarea>
                              <span
                                id="f-msg-count"
                                className="[font-size:12px] [color:#5A6373] [align-self:flex-end]"
                              >
                                {pv.msgCount}
                              </span>
                            </div>
                          </fieldset>
                        </>
                      )}
                      <button
                        type="submit"
                        tabIndex={-1}
                        aria-hidden="true"
                        className="absolute [width:1px] [height:1px] [opacity:0] [pointer-events:none]"
                      >
                        Dalej
                      </button>
                    </form>
                  </>
                )}

                {pv?.step3 === true && (
                  <>
                    <div className="flex flex-col [gap:16px]">
                      <div className="flex justify-between items-center [gap:12px] [padding:16px_18px] [border-radius:18px] [background:#EEF0F7]">
                        <div className="min-w-0">
                          <div className="font-bold [font-size:15px]">
                            {pv.item.name} × {pv.qty}
                          </div>
                          <div className="[font-size:13px] [color:#4F5868] [margin-top:2px]">
                            {pv.sendTo}
                          </div>
                        </div>
                        <span className="font-display [font-size:30px] [line-height:1] flex-none">
                          {pv.totalLabel}
                        </span>
                      </div>
                      <fieldset className="border-0 m-0 p-0 flex flex-col [gap:10px]">
                        <legend className="font-bold [font-size:16px] [margin-bottom:12px] p-0">
                          Metoda płatności
                        </legend>
                        {(pv.methods || []).map((m, mIndex) => (
                          <Fragment key={mIndex}>
                            <label
                              className="flex items-center [gap:14px] [padding:16px] [border-radius:16px] cursor-pointer [transition:border-color_.2s,background_.2s]"
                              style={{
                                border: `1.5px solid ${m.border}`,
                                background: m.bg,
                              }}
                            >
                              <input
                                type="radio"
                                name="pay"
                                value={m.id}
                                checked={m.checked}
                                onChange={m.onSelect}
                                className="[width:20px] [height:20px] m-0 [accent-color:#3E6BFF] flex-none"
                              />
                              <span className="flex-1">
                                <span className="block font-bold [font-size:15px]">
                                  {m.label}
                                </span>
                                <span className="block [font-size:13px] [color:#5A6373] [margin-top:2px]">
                                  {m.hint}
                                </span>
                              </span>
                            </label>
                          </Fragment>
                        ))}
                      </fieldset>
                      <p className="rounded-2xl bg-canvas p-4 text-sm leading-relaxed">
                        Tryb demonstracyjny: wystarczy wybrać metodę płatności i
                        zatwierdzić zamówienie testowe. Nie podawaj kodu BLIK
                        ani danych karty.
                      </p>
                      {Boolean(pv.payError) && (
                        <>
                          <p
                            role="alert"
                            className="m-0 [padding:14px_16px] [border-radius:14px] [background:#F6E0DD] [color:#7E271F] [font-size:14px] font-semibold"
                          >
                            {pv.payError}
                          </p>
                        </>
                      )}
                      <p className="m-0 flex [gap:8px] items-center [font-size:13px] [color:#5A6373]">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          aria-hidden="true"
                        >
                          <rect
                            x="5"
                            y="10.5"
                            width="14"
                            height="10"
                            rx="2.5"
                          ></rect>
                          <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"></path>
                        </svg>
                        Płatność demonstracyjna. Żadne środki nie zostaną
                        pobrane.
                      </p>
                    </div>
                  </>
                )}

                {pv?.success === true && (
                  <>
                    <div className="flex flex-col [gap:18px]">
                      <div className="dlg-success flex [gap:14px] items-center">
                        <span
                          aria-hidden="true"
                          className="dlg-check flex-none [width:52px] [height:52px] rounded-full [background:#E1EEDF] [color:#2F5A36] flex items-center justify-center"
                        >
                          <Burst />
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path
                              className="dlg-check-path"
                              d="M5 12.5l4.5 4.5L19 7.5"
                            ></path>
                          </svg>
                        </span>
                        <p className="m-0 [font-size:15px] [line-height:1.55] [color:#2E3A4E]">
                          Voucher testowy jest gotowy. Wybrany adres:{" "}
                          <strong>{pv.sentEmail}</strong>. Wysyłka e-mail nie
                          jest jeszcze podłączona.
                        </p>
                      </div>
                      {pv.copyError && (
                        <p role="alert" className="text-sm text-clay">
                          {pv.copyError}
                        </p>
                      )}
                      {(pv.codes || []).map((cd, cdIndex) => (
                        <Fragment key={cdIndex}>
                          <div
                            className="dlg-ticket [border-radius:22px] [background:#12141C] text-white [padding:22px] flex flex-col [gap:16px]"
                            style={{ "--i": cdIndex }}
                          >
                            <div className="flex justify-between [gap:10px] [font-size:12px] font-bold [letter-spacing:.1em] uppercase [color:#AEB6D6]">
                              <span>{cd.label}</span>
                              <span>Ważny do {pv.validUntil}</span>
                            </div>
                            <div className="dlg-code [font:600_clamp(26px,6.5vw,36px)/1.1_'JetBrains_Mono',ui-monospace,monospace] [letter-spacing:.08em] [word-break:break-all]">
                              {cd.code}
                            </div>
                            <button
                              type="button"
                              onClick={cd.onCopy}
                              className="[align-self:flex-start] [min-height:44px] [padding:0_18px] rounded-full [border:1px_solid_rgba(255,255,255,.3)] text-white font-bold [font-size:14px] cursor-pointer [transition:background_.2s] hover:[background:rgba(255,255,255,.16)]"
                              style={{ background: cd.btnBg }}
                            >
                              {cd.copyLabel}
                            </button>
                          </div>
                        </Fragment>
                      ))}
                      <p className="m-0 [font-size:14px] [color:#4F5868] [line-height:1.55]">
                        Termin możesz zarezerwować teraz albo później, wpisując
                        kod w sekcji Sprawdź voucher.
                      </p>
                    </div>
                  </>
                )}

                {bv?.step1 === true && (
                  <>
                    <fieldset className="border-0 m-0 p-0 flex flex-col [gap:10px]">
                      <legend className="font-bold [font-size:16px] [margin-bottom:12px] p-0">
                        Którą usługę chcesz zarezerwować?
                      </legend>
                      {(bv.services || []).map((sv, svIndex) => (
                        <Fragment key={svIndex}>
                          <label
                            className="flex items-center [gap:14px] [padding:14px_16px] [border-radius:16px] [transition:border-color_.2s,background_.2s]"
                            style={{
                              border: `1.5px solid ${sv.border}`,
                              background: sv.bg,
                              cursor: sv.cursor,
                              opacity: sv.opacity,
                            }}
                          >
                            <input
                              type="radio"
                              name="svc"
                              checked={sv.checked}
                              disabled={sv.disabled}
                              onChange={sv.onSelect}
                              className="[width:20px] [height:20px] m-0 [accent-color:#3E6BFF] flex-none"
                            />
                            <span className="flex-1 min-w-0">
                              <span className="block font-bold [font-size:15px]">
                                {sv.name}
                              </span>
                              <span className="block [font-size:13px] [color:#5A6373] [margin-top:2px]">
                                {sv.partnerName}
                              </span>
                            </span>
                            <span
                              className="flex-none [padding:5px_10px] rounded-full [font-size:12px] font-bold"
                              style={{
                                background: sv.badgeBg,
                                color: sv.badgeFg,
                              }}
                            >
                              {sv.badgeLabel}
                            </span>
                          </label>
                        </Fragment>
                      ))}
                      {Boolean(bv.noneLeft) && (
                        <>
                          <p className="m-0 [padding:14px_16px] [border-radius:14px] [background:#EEF0F7] [font-size:14px] [color:#4F5868]">
                            Wszystkie usługi z tego vouchera są już
                            zarezerwowane lub wykorzystane.
                          </p>
                        </>
                      )}
                    </fieldset>
                  </>
                )}

                {bv?.step2 === true && (
                  <>
                    <div className="flex flex-col [gap:18px]">
                      <div className="flex [gap:12px] items-center [padding:12px_14px] [border-radius:16px] [background:#EEF0F7]">
                        <span
                          className="flex-none [width:10px] [height:10px] rounded-full"
                          style={{ background: bv.partnerDot }}
                        ></span>
                        <span className="[font-size:14px] [color:#2E3A4E] min-w-0">
                          <strong>{bv.serviceName}</strong> · {bv.partnerName}
                        </span>
                      </div>
                      {Boolean(bv.loading) && (
                        <>
                          <div
                            aria-busy="true"
                            className="flex flex-col [gap:14px] [animation:pulse_1.6s_ease-in-out_infinite]"
                          >
                            <div className="flex [gap:8px] overflow-hidden">
                              <div className="flex-none [width:68px] [height:78px] [border-radius:16px] [background:#EEF0F6]"></div>
                              <div className="flex-none [width:68px] [height:78px] [border-radius:16px] [background:#EEF0F6]"></div>
                              <div className="flex-none [width:68px] [height:78px] [border-radius:16px] [background:#EEF0F6]"></div>
                              <div className="flex-none [width:68px] [height:78px] [border-radius:16px] [background:#EEF0F6]"></div>
                              <div className="flex-none [width:68px] [height:78px] [border-radius:16px] [background:#EEF0F6]"></div>
                            </div>
                            <div className="grid [grid-template-columns:repeat(auto-fill,minmax(92px,1fr))] [gap:8px]">
                              <div className="[height:48px] [border-radius:12px] [background:#EEF0F7]"></div>
                              <div className="[height:48px] [border-radius:12px] [background:#EEF0F7]"></div>
                              <div className="[height:48px] [border-radius:12px] [background:#EEF0F7]"></div>
                              <div className="[height:48px] [border-radius:12px] [background:#EEF0F7]"></div>
                            </div>
                            <span className="[font-size:14px] [color:#5A6373]">
                              Pobieramy wolne terminy od partnera…
                            </span>
                          </div>
                        </>
                      )}
                      {Boolean(bv.outage) && (
                        <>
                          <div
                            role="alert"
                            className="[padding:22px] [border-radius:20px] [background:#FBF1E2] [border:1px_solid_#EED9B8] flex flex-col [gap:10px]"
                          >
                            <div className="font-bold [font-size:16px] [color:#6B430F]">
                              {bv.partnerName} jest chwilowo niedostępny
                            </div>
                            <p className="m-0 [font-size:14px] [line-height:1.6] [color:#5C4A33]">
                              System rezerwacji partnera nie odpowiada. Twój
                              voucher jest bezpieczny i nic nie zostało z niego
                              odjęte. Spróbuj za kilka minut albo zarezerwuj
                              inną usługę z vouchera.
                            </p>
                            <div className="flex [gap:8px] flex-wrap [margin-top:6px]">
                              <button
                                type="button"
                                onClick={bv.retry}
                                className="[min-height:44px] [padding:0_18px] rounded-full border-0 [background:#12141C] text-white font-bold [font-size:14px] cursor-pointer"
                              >
                                Spróbuj ponownie
                              </button>
                              <button
                                type="button"
                                onClick={bv.back}
                                className="[min-height:44px] [padding:0_18px] rounded-full [border:1px_solid_#DDE1EC] bg-white [color:#12141C] font-bold [font-size:14px] cursor-pointer"
                              >
                                Wybierz inną usługę
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                      {Boolean(bv.ready) && (
                        <>
                          <div className="flex flex-col [gap:18px]">
                            <div className="flex flex-col [gap:10px]">
                              <span
                                id="day-label"
                                className="font-bold [font-size:15px]"
                              >
                                {bv.monthLabel}
                              </span>
                              <div
                                role="group"
                                aria-labelledby="day-label"
                                className="flex [gap:8px] overflow-x-auto [padding:4px] [margin:-4px] [scrollbar-width:thin]"
                              >
                                {(bv.days || []).map((d, dIndex) => (
                                  <Fragment key={dIndex}>
                                    <button
                                      type="button"
                                      onClick={d.onClick}
                                      disabled={d.disabled}
                                      aria-pressed={d.selected}
                                      aria-label={d.aria}
                                      className="flex-none [width:66px] [padding:10px_0] [border-radius:16px] flex flex-col items-center [gap:3px] [transition:background_.2s,border-color_.2s]"
                                      style={{
                                        border: `1.5px solid ${d.border}`,
                                        background: d.bg,
                                        color: d.fg,
                                        cursor: d.cursor,
                                      }}
                                    >
                                      <span className="[font-size:12px] font-semibold uppercase [letter-spacing:.04em] [opacity:.8]">
                                        {d.wd}
                                      </span>
                                      <span className="[font-size:22px] font-bold [line-height:1.1]">
                                        {d.num}
                                      </span>
                                      <span className="[font-size:11px] font-semibold [opacity:.8]">
                                        {d.sub}
                                      </span>
                                    </button>
                                  </Fragment>
                                ))}
                              </div>
                            </div>
                            <div className="flex flex-col [gap:10px]">
                              <span
                                id="time-label"
                                className="font-bold [font-size:15px]"
                              >
                                {bv.timeHeading}
                              </span>
                              <div
                                role="group"
                                aria-labelledby="time-label"
                                className="grid [grid-template-columns:repeat(auto-fill,minmax(92px,1fr))] [gap:8px]"
                              >
                                {(bv.times || []).map((t, tIndex) => (
                                  <Fragment key={tIndex}>
                                    <button
                                      type="button"
                                      onClick={t.onClick}
                                      disabled={t.disabled}
                                      aria-pressed={t.selected}
                                      aria-label={t.aria}
                                      className="[height:48px] [border-radius:12px] [font-size:15px] font-bold [transition:background_.2s,border-color_.2s]"
                                      style={{
                                        border: `1.5px solid ${t.border}`,
                                        background: t.bg,
                                        color: t.fg,
                                        cursor: t.cursor,
                                        textDecoration: t.deco,
                                      }}
                                    >
                                      {t.time}
                                    </button>
                                  </Fragment>
                                ))}
                              </div>
                              <span className="[font-size:13px] [color:#5A6373]">
                                {bv.timeHint}
                              </span>
                            </div>
                            {Boolean(bv.conflict) && (
                              <>
                                <div
                                  role="alert"
                                  className="[padding:16px_18px] [border-radius:16px] [background:#F6E0DD] [border:1px_solid_#EBC5BF] flex flex-col [gap:4px]"
                                >
                                  <span className="font-bold [font-size:15px] [color:#7E271F]">
                                    Nie udało się zarezerwować terminu
                                  </span>
                                  <span className="[font-size:14px] [line-height:1.55] [color:#6A2E27]">
                                    {bv.conflict}
                                  </span>
                                </div>
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}

                {bv?.step3 === true && (
                  <>
                    <div className="flex flex-col [gap:18px]">
                      <div className="dlg-success flex [gap:14px] items-center">
                        <span
                          aria-hidden="true"
                          className="dlg-check flex-none [width:52px] [height:52px] rounded-full [background:#E1EEDF] [color:#2F5A36] flex items-center justify-center"
                        >
                          <Burst />
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path
                              className="dlg-check-path"
                              d="M5 12.5l4.5 4.5L19 7.5"
                            ></path>
                          </svg>
                        </span>
                        <p className="m-0 [font-size:15px] [line-height:1.55] [color:#2E3A4E]">
                          Rezerwacja testowa została zapisana. Potwierdzenia od
                          partnerów i e-maile nie są jeszcze podłączone.
                        </p>
                      </div>
                      <div className="dlg-receipt [border-radius:22px] [border:1px_solid_#E6E8F0] bg-white overflow-hidden">
                        <div className="[padding:20px_22px] [border-bottom:1px_dashed_#E2E5EF] flex flex-col [gap:6px]">
                          <span className="[font-size:12px] font-bold [letter-spacing:.1em] uppercase [color:#5A6373]">
                            Numer rezerwacji
                          </span>
                          <span className="[font:600_clamp(24px,6vw,30px)/1.1_'JetBrains_Mono',ui-monospace,monospace] [letter-spacing:.06em]">
                            {bv.result?.bookingNumber}
                          </span>
                        </div>
                        <dl className="m-0 [padding:18px_22px] grid [grid-template-columns:auto_1fr] [gap:10px_18px] [font-size:15px]">
                          <dt className="[color:#5A6373]">Usługa</dt>
                          <dd className="m-0 font-bold">
                            {bv.result?.service}
                          </dd>
                          <dt className="[color:#5A6373]">Termin</dt>
                          <dd className="m-0 font-bold">{bv.result?.when}</dd>
                          <dt className="[color:#5A6373]">Miejsce</dt>
                          <dd className="m-0">
                            {bv.result?.partner}
                            <br />
                            <span className="[color:#5A6373]">
                              {bv.result?.address}
                            </span>
                          </dd>
                          <dt className="[color:#5A6373]">Voucher</dt>
                          <dd className="m-0 font-mono font-semibold">
                            {bv.result?.code}
                          </dd>
                        </dl>
                      </div>
                      <p className="m-0 [font-size:14px] [line-height:1.55] [color:#4F5868]">
                        {bv.result?.policy}
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div
                className="dlg-foot [border-top:1px_solid_#E2E5EF] flex [gap:10px] justify-between items-center [background:#F7F8FC]"
                style={{
                  padding: `16px clamp(20px,4vw,28px) ${footerPadBottom}`,
                }}
              >
                {Boolean(footer.showBack) && (
                  <>
                    <button
                      type="button"
                      onClick={footer.onBack}
                      className="dlg-back whitespace-nowrap [min-height:50px] [padding:0_20px] rounded-full [border:1px_solid_#E2E5EF] bg-white [color:#12141C] font-bold [font-size:15px] cursor-pointer hover:[border-color:#12141C]"
                    >
                      {footer.backLabel}
                    </button>
                  </>
                )}
                <span className="flex-1"></span>
                <button
                  type="button"
                  onClick={footer.onNext}
                  disabled={footer.disabled}
                  className="dlg-next whitespace-nowrap [min-height:50px] [padding:0_26px] rounded-full border-0 text-white font-bold [font-size:15px] inline-flex items-center [gap:10px] [box-shadow:0_8px_20px_-10px_rgba(62,107,255,.6)]"
                  data-busy={footer.busy || undefined}
                  style={{ background: footer.bg, cursor: footer.cursor }}
                >
                  {Boolean(footer.busy) && (
                    <>
                      <span
                        aria-hidden="true"
                        className="[width:16px] [height:16px] rounded-full [border:2px_solid_rgba(255,255,255,.35)] [border-top-color:#fff] [animation:spin_.8s_linear_infinite]"
                      ></span>
                    </>
                  )}
                  {footer.nextLabel}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
