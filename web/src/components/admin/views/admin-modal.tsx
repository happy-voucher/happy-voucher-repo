import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";

export function AdminModal(model: AdminModel) {
  const {
    modalOpen,
    onModalOverlay,
    modalRef,
    md,
    modalTitleRef,
    closeModal,
    colorScheme,
  } = model;
  return (
    <>
      {Boolean(modalOpen) && md && (
        <>
          <div
            onClick={onModalOverlay}
            className="fixed [inset:0] [z-index:90] [background:var(--overlay,rgba(24,33,48,.42))] flex items-center justify-center [padding:16px] [animation:fadeIn_.15s_ease]"
          >
            <div
              ref={modalRef}
              role={md.role}
              aria-modal="true"
              aria-labelledby="modal-title"
              aria-describedby="modal-desc"
              className="w-full [max-height:calc(100vh_-_32px)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [border-radius:6px] [box-shadow:0_30px_80px_-20px_rgba(24,33,48,.5)] flex flex-col overflow-hidden [animation:popIn_.2s_cubic-bezier(.2,.7,.2,1)_both]"
              style={{ maxWidth: md.maxW }}
            >
              <div className="[padding:20px_24px_14px] flex [gap:12px] items-start">
                <div className="flex-1 min-w-0">
                  <span className="block [font-size:12px] font-semibold [letter-spacing:.08em] uppercase [color:var(--ink3,#687080)] [margin-bottom:6px]">
                    {md.eyebrow}
                  </span>
                  <h2
                    id="modal-title"
                    ref={modalTitleRef}
                    tabIndex={-1}
                    className="m-0 admin-display font-normal [font-size:30px] [line-height:1.05] outline-none"
                  >
                    {md.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Zamknij"
                  className="flex-none [width:38px] [height:38px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [font-size:20px] cursor-pointer"
                >
                  ×
                </button>
              </div>
              <div className="flex-1 overflow-y-auto [padding:0_24px_20px] flex flex-col [gap:14px]">
                <p
                  id="modal-desc"
                  className="m-0 [font-size:14px] [line-height:1.6] [color:var(--ink2,#4F5868)]"
                >
                  {md.desc}
                </p>

                {"isService" in md && (
                  <form
                    onSubmit={md.onSubmit}
                    className="flex flex-col gap-4"
                    noValidate
                  >
                    <label
                      className="flex flex-col gap-2 font-semibold"
                      htmlFor="service-name"
                    >
                      Nazwa usługi
                      <input
                        id="service-name"
                        value={md.f.name}
                        onChange={md.on.name}
                        maxLength={120}
                        disabled={md.busy}
                        className="h-11 rounded-md border border-[var(--line2)] bg-[var(--surface)] px-3 font-normal"
                      />
                      {md.e.name && (
                        <span
                          role="alert"
                          className="text-sm text-[var(--errFg)]"
                        >
                          {md.e.name}
                        </span>
                      )}
                    </label>
                    <label
                      className="flex flex-col gap-2 font-semibold"
                      htmlFor="service-partner"
                    >
                      Partner
                      <select
                        id="service-partner"
                        value={md.f.partnerId}
                        onChange={md.on.partnerId}
                        disabled={md.busy}
                        className="h-11 rounded-md border border-[var(--line2)] bg-[var(--surface)] px-3"
                      >
                        <option value="A">A: masaż</option>
                        <option value="B">B: fitness</option>
                        <option value="C">C: hotel</option>
                      </select>
                    </label>
                    <label
                      className="flex flex-col gap-2 font-semibold"
                      htmlFor="service-price"
                    >
                      Cena (zł)
                      <input
                        id="service-price"
                        type="number"
                        min="1"
                        max="20000"
                        step="1"
                        value={md.f.price}
                        onChange={md.on.price}
                        disabled={md.busy}
                        className="h-11 rounded-md border border-[var(--line2)] bg-[var(--surface)] px-3"
                      />
                      {md.e.price && (
                        <span
                          role="alert"
                          className="text-sm text-[var(--errFg)]"
                        >
                          {md.e.price}
                        </span>
                      )}
                    </label>
                    <label
                      className="flex flex-col gap-2 font-semibold"
                      htmlFor="service-payout"
                    >
                      Kwota dla partnera (zł, opcjonalnie)
                      <input
                        id="service-payout"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={md.f.partnerAmount}
                        onChange={md.on.partnerAmount}
                        disabled={md.busy}
                        placeholder="Domyślnie cena pomniejszona o prowizję z ustawień"
                        className="h-11 rounded-md border border-[var(--line2)] bg-[var(--surface)] px-3"
                      />
                      {md.e.partnerAmount && (
                        <span
                          role="alert"
                          className="text-sm text-[var(--errFg)]"
                        >
                          {md.e.partnerAmount}
                        </span>
                      )}
                    </label>
                    <label
                      className="flex flex-col gap-2 font-semibold"
                      htmlFor="service-months"
                    >
                      Ważność
                      <select
                        id="service-months"
                        value={md.f.months}
                        onChange={md.on.months}
                        disabled={md.busy}
                        className="h-11 rounded-md border border-[var(--line2)] bg-[var(--surface)] px-3"
                      >
                        <option value="3">3 miesiące</option>
                        <option value="6">6 miesięcy</option>
                        <option value="12">12 miesięcy</option>
                        <option value="18">18 miesięcy</option>
                        <option value="24">24 miesiące</option>
                      </select>
                    </label>
                    <label
                      className="flex flex-col gap-2 font-semibold"
                      htmlFor="service-description"
                    >
                      Opis (20–300 znaków)
                      <textarea
                        id="service-description"
                        value={md.f.desc}
                        onChange={md.on.desc}
                        maxLength={300}
                        disabled={md.busy}
                        rows={4}
                        className="rounded-md border border-[var(--line2)] bg-[var(--surface)] p-3 font-normal"
                      />
                      {md.e.desc && (
                        <span
                          role="alert"
                          className="text-sm text-[var(--errFg)]"
                        >
                          {md.e.desc}
                        </span>
                      )}
                    </label>
                  </form>
                )}
                {"isConfirm" in md && (
                  <>
                    {Boolean(md.needReason) && (
                      <>
                        <div className="flex flex-col [gap:6px]">
                          <label htmlFor="m-reason" className="font-semibold">
                            Powód
                          </label>
                          <select
                            id="m-reason"
                            value={md.reason}
                            onChange={md.onReason}
                            aria-invalid={md.errReasonBool}
                            className="[height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold"
                            style={{ border: `1px solid ${md.reasonBd}` }}
                          >
                            {(md.reasons || []).map((o, oIndex) => (
                              <Fragment key={oIndex}>
                                <option value={o.value}>{o.label}</option>
                              </Fragment>
                            ))}
                          </select>
                          {Boolean(md.errReason) && (
                            <>
                              <span className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold">
                                {md.errReason}
                              </span>
                            </>
                          )}
                        </div>
                      </>
                    )}
                    {Boolean(md.irreversible) && (
                      <>
                        <div className="flex [gap:10px] items-start [padding:12px_14px] [border-radius:6px] [background:var(--warnBg,#F7EBCF)] [color:var(--warnFg,#7A5410)] [font-size:13px] font-semibold [line-height:1.5]">
                          <span
                            aria-hidden="true"
                            className="[font-weight:650]"
                          >
                            !
                          </span>
                          Tej operacji nie można cofnąć.
                        </div>
                      </>
                    )}
                  </>
                )}

                {"isExtend" in md && (
                  <>
                    <fieldset className="border-0 m-0 p-0 flex flex-col [gap:8px]">
                      <legend className="font-semibold [margin-bottom:8px] p-0">
                        Przedłuż o
                      </legend>
                      <div className="grid [grid-template-columns:repeat(auto-fit,minmax(110px,1fr))] [gap:8px]">
                        {(md.extOpts || []).map((o, oIndex) => (
                          <Fragment key={oIndex}>
                            <label
                              className="flex items-center [gap:8px] [padding:12px] [border-radius:6px] cursor-pointer font-semibold"
                              style={{
                                border: `1.5px solid ${o.bd}`,
                                background: o.bg,
                              }}
                            >
                              <input
                                type="radio"
                                name="ext"
                                checked={o.checked}
                                onChange={o.onSelect}
                                className="[accent-color:#B4532F] [width:18px] [height:18px] m-0"
                              />
                              {o.label}
                            </label>
                          </Fragment>
                        ))}
                      </div>
                    </fieldset>
                    <div className="flex flex-col [gap:6px]">
                      <label htmlFor="m-date" className="font-semibold">
                        Albo wybierz datę
                      </label>
                      <input
                        id="m-date"
                        type="date"
                        value={md.customDate}
                        onChange={md.onDate}
                        aria-invalid={md.errDateBool}
                        className="[height:44px] [max-width:220px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px]"
                        style={{
                          border: `1px solid ${md.dateBd}`,
                          colorScheme: colorScheme,
                        }}
                      />
                      {Boolean(md.errDate) && (
                        <>
                          <span className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold">
                            {md.errDate}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="[padding:14px] [border-radius:6px] [background:var(--surface2,#F5F1EA)] flex justify-between [gap:12px] flex-wrap [font-size:14px]">
                      <span>
                        Obecnie: <strong>{md.curDate}</strong>
                      </span>
                      <span>
                        Nowa data:{" "}
                        <strong className="[color:var(--okFg,#2F5A36)]">
                          {md.newDate}
                        </strong>
                      </span>
                    </div>
                  </>
                )}

                {"isIssue" in md && (
                  <>
                    <form
                      onSubmit={md.onSubmit}
                      noValidate={true}
                      className="flex flex-col [gap:14px]"
                    >
                      <div className="flex flex-col [gap:6px]">
                        <label htmlFor="i-item" className="font-semibold">
                          Usługa lub pakiet
                        </label>
                        <select
                          id="i-item"
                          value={md.f.item}
                          onChange={md.on.item}
                          aria-invalid={md.e.itemBool}
                          aria-describedby="i-item-e"
                          className="[height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold"
                          style={{ border: `1px solid ${md.e.itemBd}` }}
                        >
                          {(md.itemOpts || []).map((o, oIndex) => (
                            <Fragment key={oIndex}>
                              <option value={o.value}>{o.label}</option>
                            </Fragment>
                          ))}
                        </select>
                        {Boolean(md.e.item) && (
                          <>
                            <span
                              id="i-item-e"
                              className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold"
                            >
                              {md.e.item}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="grid [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))] [gap:14px]">
                        <div className="flex flex-col [gap:6px]">
                          <label htmlFor="i-name" className="font-semibold">
                            Imię i nazwisko odbiorcy
                          </label>
                          <input
                            id="i-name"
                            type="text"
                            value={md.f.name}
                            onChange={md.on.name}
                            aria-invalid={md.e.nameBool}
                            aria-describedby="i-name-e"
                            className="[height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] outline-none focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                            style={{ border: `1px solid ${md.e.nameBd}` }}
                          />
                          {Boolean(md.e.name) && (
                            <>
                              <span
                                id="i-name-e"
                                className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold"
                              >
                                {md.e.name}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex flex-col [gap:6px]">
                          <label htmlFor="i-email" className="font-semibold">
                            E-mail odbiorcy
                          </label>
                          <input
                            id="i-email"
                            type="email"
                            value={md.f.email}
                            onChange={md.on.email}
                            aria-invalid={md.e.emailBool}
                            aria-describedby="i-email-e"
                            className="[height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] outline-none focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                            style={{ border: `1px solid ${md.e.emailBd}` }}
                          />
                          {Boolean(md.e.email) && (
                            <>
                              <span
                                id="i-email-e"
                                className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold"
                              >
                                {md.e.email}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex flex-col [gap:6px]">
                          <label htmlFor="i-months" className="font-semibold">
                            Ważność
                          </label>
                          <select
                            id="i-months"
                            value={md.f.months}
                            onChange={md.on.months}
                            className="[height:44px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold"
                          >
                            <option value="3">3 miesiące</option>
                            <option value="6">6 miesięcy</option>
                            <option value="12">12 miesięcy</option>
                            <option value="24">24 miesiące</option>
                          </select>
                        </div>
                        <div className="flex flex-col [gap:6px]">
                          <label htmlFor="i-reason" className="font-semibold">
                            Powód wystawienia
                          </label>
                          <select
                            id="i-reason"
                            value={md.f.reason}
                            onChange={md.on.reason}
                            aria-invalid={md.e.reasonBool}
                            aria-describedby="i-reason-e"
                            className="[height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold"
                            style={{ border: `1px solid ${md.e.reasonBd}` }}
                          >
                            <option value="">Wybierz…</option>
                            <option value="Reklamacja">Reklamacja</option>
                            <option value="Konkurs">
                              Konkurs lub akcja marketingowa
                            </option>
                            <option value="Współpraca">
                              Współpraca partnerska
                            </option>
                            <option value="Zamówienie telefoniczne">
                              Zamówienie telefoniczne
                            </option>
                          </select>
                          {Boolean(md.e.reason) && (
                            <>
                              <span
                                id="i-reason-e"
                                className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold"
                              >
                                {md.e.reason}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col [gap:6px]">
                        <label htmlFor="i-note" className="font-semibold">
                          Notatka wewnętrzna{" "}
                          <span className="font-medium [color:var(--ink3,#687080)]">
                            (opcjonalnie)
                          </span>
                        </label>
                        <textarea
                          id="i-note"
                          rows={2}
                          value={md.f.note}
                          onChange={md.on.note}
                          className="[border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:10px_12px] [resize:vertical] outline-none [line-height:1.5] focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                        ></textarea>
                      </div>
                      {Boolean(md.issueSummary) && (
                        <>
                          <div className="[padding:12px_14px] [border-radius:6px] [background:var(--surface2,#F5F1EA)] [font-size:13px] [line-height:1.5]">
                            {md.issueSummary}
                          </div>
                        </>
                      )}
                      <button
                        type="submit"
                        tabIndex={-1}
                        aria-hidden="true"
                        className="absolute [width:1px] [height:1px] [opacity:0] [pointer-events:none]"
                      >
                        Wystaw
                      </button>
                    </form>
                  </>
                )}

                {"isEdit" in md && (
                  <>
                    <form
                      onSubmit={md.onSubmit}
                      noValidate={true}
                      className="flex flex-col [gap:14px]"
                    >
                      <div className="grid [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))] [gap:14px]">
                        <div className="flex flex-col [gap:6px]">
                          <label htmlFor="e-price" className="font-semibold">
                            Cena (zł)
                          </label>
                          <input
                            id="e-price"
                            type="number"
                            min="1"
                            step="1"
                            value={md.f.price}
                            onChange={md.on.price}
                            aria-invalid={md.e.priceBool}
                            aria-describedby="e-price-e"
                            className="[height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] outline-none focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                            style={{ border: `1px solid ${md.e.priceBd}` }}
                          />
                          {Boolean(md.e.price) && (
                            <>
                              <span
                                id="e-price-e"
                                className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold"
                              >
                                {md.e.price}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex flex-col [gap:6px]">
                          <label htmlFor="e-months" className="font-semibold">
                            Ważność
                          </label>
                          <select
                            id="e-months"
                            value={md.f.months}
                            onChange={md.on.months}
                            className="[height:44px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold"
                          >
                            <option value="3">3 miesiące</option>
                            <option value="6">6 miesięcy</option>
                            <option value="12">12 miesięcy</option>
                            <option value="18">18 miesięcy</option>
                            <option value="24">24 miesiące</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex flex-col [gap:6px]">
                        <label htmlFor="e-desc" className="font-semibold">
                          Opis w sklepie
                        </label>
                        <textarea
                          id="e-desc"
                          rows={4}
                          value={md.f.desc}
                          onChange={md.on.desc}
                          aria-invalid={md.e.descBool}
                          aria-describedby="e-desc-c"
                          className="[border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:10px_12px] [resize:vertical] outline-none [line-height:1.5] focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                          style={{ border: `1px solid ${md.e.descBd}` }}
                        ></textarea>
                        <span
                          id="e-desc-c"
                          className="[font-size:12px]"
                          style={{
                            color: md.descCountColor,
                            fontWeight: md.descCountFw,
                          }}
                        >
                          {md.descCount}
                        </span>
                      </div>
                      <button
                        type="submit"
                        tabIndex={-1}
                        aria-hidden="true"
                        className="absolute [width:1px] [height:1px] [opacity:0] [pointer-events:none]"
                      >
                        Zapisz
                      </button>
                    </form>
                  </>
                )}

                {"isPkg" in md && (
                  <>
                    <ol
                      aria-label="Kroki kreatora"
                      className="list-none m-0 p-0 grid [grid-template-columns:repeat(3,1fr)] [gap:8px]"
                    >
                      {(md.steps || []).map((s, sIndex) => (
                        <Fragment key={sIndex}>
                          <li
                            aria-current={s.current}
                            className="flex flex-col [gap:6px]"
                          >
                            <span
                              className="[height:4px] rounded-full"
                              style={{ background: s.bar }}
                            ></span>
                            <span
                              className="[font-size:12px] font-semibold"
                              style={{ color: s.fg }}
                            >
                              {s.label}
                            </span>
                          </li>
                        </Fragment>
                      ))}
                    </ol>
                    {Boolean(md.pkStep1) && (
                      <>
                        <fieldset className="border-0 m-0 p-0 flex flex-col [gap:12px]">
                          <legend className="font-semibold [margin-bottom:10px] p-0">
                            Wybierz co najmniej dwie usługi
                          </legend>
                          {(md.groups || []).map((g, gIndex) => (
                            <Fragment key={gIndex}>
                              <div className="flex flex-col [gap:6px]">
                                <span className="flex items-center [gap:8px] [font-size:12px] [font-weight:650] uppercase [letter-spacing:.05em] [color:var(--ink3,#687080)]">
                                  <span
                                    className="[width:20px] [height:20px] rounded-full flex items-center justify-center [font-size:10px]"
                                    style={{
                                      background: g.p.bg,
                                      color: g.p.fg,
                                    }}
                                  >
                                    {g.p.letter}
                                  </span>
                                  {g.p.name}
                                </span>
                                {(g.items || []).map((o, oIndex) => (
                                  <Fragment key={oIndex}>
                                    <label
                                      className="flex items-center [gap:12px] [padding:10px_12px] [border-radius:6px] cursor-pointer"
                                      style={{
                                        border: `1.5px solid ${o.bd}`,
                                        background: o.bg,
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={o.checked}
                                        onChange={o.onToggle}
                                        className="[accent-color:#B4532F] [width:18px] [height:18px] m-0 flex-none"
                                      />
                                      <span className="flex-1 font-semibold">
                                        {o.name}
                                      </span>
                                      <span className="font-semibold whitespace-nowrap">
                                        {o.price}
                                      </span>
                                    </label>
                                  </Fragment>
                                ))}
                              </div>
                            </Fragment>
                          ))}
                          {Boolean(md.e.sel) && (
                            <>
                              <span
                                role="alert"
                                className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold"
                              >
                                {md.e.sel}
                              </span>
                            </>
                          )}
                        </fieldset>
                      </>
                    )}
                    {Boolean(md.pkStep2) && (
                      <>
                        <div className="flex flex-col [gap:14px]">
                          <div className="flex flex-col [gap:6px]">
                            <label htmlFor="p-name" className="font-semibold">
                              Nazwa pakietu
                            </label>
                            <input
                              id="p-name"
                              type="text"
                              value={md.f.name}
                              onChange={md.on.name}
                              aria-invalid={md.e.nameBool}
                              aria-describedby="p-name-e"
                              placeholder="np. Aktywny weekend"
                              className="[height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] outline-none focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                              style={{ border: `1px solid ${md.e.nameBd}` }}
                            />
                            {Boolean(md.e.name) && (
                              <>
                                <span
                                  id="p-name-e"
                                  className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold"
                                >
                                  {md.e.name}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="grid [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))] [gap:14px]">
                            <div className="flex flex-col [gap:6px]">
                              <label
                                htmlFor="p-price"
                                className="font-semibold"
                              >
                                Cena pakietu (zł)
                              </label>
                              <input
                                id="p-price"
                                type="number"
                                min="1"
                                step="1"
                                value={md.f.price}
                                onChange={md.on.price}
                                aria-invalid={md.e.priceBool}
                                aria-describedby="p-price-h"
                                className="[height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] outline-none focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                                style={{ border: `1px solid ${md.e.priceBd}` }}
                              />
                              <span
                                id="p-price-h"
                                className="[font-size:12px]"
                                style={{
                                  color: md.priceHelpColor,
                                  fontWeight: md.priceHelpFw,
                                }}
                              >
                                {md.priceHelp}
                              </span>
                              <button
                                type="button"
                                onClick={md.useSuggested}
                                className="[align-self:flex-start] p-0 border-0 [background:none] [color:var(--accentText,#B4532F)] font-semibold [font-size:13px] cursor-pointer"
                              >
                                {md.suggestLabel}
                              </button>
                            </div>
                            <div className="flex flex-col [gap:6px]">
                              <label
                                htmlFor="p-months"
                                className="font-semibold"
                              >
                                Ważność
                              </label>
                              <select
                                id="p-months"
                                value={md.f.months}
                                onChange={md.on.months}
                                className="[height:44px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold"
                              >
                                <option value="6">6 miesięcy</option>
                                <option value="12">12 miesięcy</option>
                                <option value="18">18 miesięcy</option>
                              </select>
                            </div>
                          </div>
                          <div className="flex flex-col [gap:6px]">
                            <label htmlFor="p-desc" className="font-semibold">
                              Opis
                            </label>
                            <textarea
                              id="p-desc"
                              rows={3}
                              value={md.f.desc}
                              onChange={md.on.desc}
                              aria-invalid={md.e.descBool}
                              aria-describedby="p-desc-e"
                              className="[border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:10px_12px] [resize:vertical] outline-none [line-height:1.5] focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                              style={{ border: `1px solid ${md.e.descBd}` }}
                            ></textarea>
                            {Boolean(md.e.desc) && (
                              <>
                                <span
                                  id="p-desc-e"
                                  className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold"
                                >
                                  {md.e.desc}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                    {Boolean(md.pkStep3) && (
                      <>
                        <div className="[border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] overflow-hidden">
                          <div className="[padding:16px] flex flex-col [gap:6px]">
                            <span className="admin-display [font-size:28px] [line-height:1]">
                              {md.f.name}
                            </span>
                            <span className="[font-size:13px] [color:var(--ink2,#4F5868)] [line-height:1.5]">
                              {md.f.desc}
                            </span>
                          </div>
                          <ul className="list-none m-0 p-0 [border-top:1px_solid_var(--line,#ECE5DA)]">
                            {(md.summary || []).map((s, sIndex) => (
                              <Fragment key={sIndex}>
                                <li className="flex items-center [gap:10px] [padding:10px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [font-size:14px]">
                                  <span
                                    className="[width:22px] [height:22px] rounded-full flex items-center justify-center [font-size:10px] [font-weight:650]"
                                    style={{
                                      background: s.p.bg,
                                      color: s.p.fg,
                                    }}
                                  >
                                    {s.p.letter}
                                  </span>
                                  <span className="flex-1 font-semibold">
                                    {s.name}
                                  </span>
                                  <span className="[color:var(--ink2,#4F5868)]">
                                    {s.price}
                                  </span>
                                </li>
                              </Fragment>
                            ))}
                          </ul>
                          <div className="[padding:14px_16px] flex justify-between items-center [gap:12px] [background:var(--surface2,#F5F1EA)] flex-wrap">
                            <span className="[font-size:13px]">
                              Osobno <s>{md.sumLabel}</s> · ważność{" "}
                              {md.monthsLabel}
                            </span>
                            <span className="flex items-center [gap:10px]">
                              <span className="[padding:4px_10px] rounded-full [background:var(--okBg,#E1EEDF)] [color:var(--okFg,#2F5A36)] [font-size:12px] [font-weight:650]">
                                {md.saveLabel}
                              </span>
                              <span className="admin-display [font-size:28px] [line-height:1]">
                                {md.priceLabel}
                              </span>
                            </span>
                          </div>
                        </div>
                        <p className="m-0 [font-size:13px] [color:var(--ink2,#4F5868)]">
                          Pakiet trafi do katalogu jako nieopublikowany.
                          Opublikujesz go przełącznikiem w zakładce Pakiety.
                        </p>
                      </>
                    )}
                  </>
                )}
              </div>
              <div className="[padding:14px_24px] [border-top:1px_solid_var(--line,#ECE5DA)] flex [gap:8px] justify-end flex-wrap">
                <button
                  type="button"
                  onClick={md.onSecondary}
                  className="[height:44px] [padding:0_18px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] font-semibold cursor-pointer whitespace-nowrap"
                >
                  {md.secondaryLabel}
                </button>
                <button
                  type="button"
                  onClick={md.onPrimary}
                  disabled={md.busy}
                  className="inline-flex items-center [gap:8px] [height:44px] [padding:0_20px] rounded-full border-0 text-white font-semibold cursor-pointer whitespace-nowrap"
                  style={{ background: md.primaryBg }}
                >
                  {Boolean(md.busy) && (
                    <>
                      <span
                        aria-hidden="true"
                        className="[width:14px] [height:14px] rounded-full [border:2px_solid_rgba(255,255,255,.35)] [border-top-color:#fff] [animation:spin_.8s_linear_infinite]"
                      ></span>
                    </>
                  )}
                  {md.primaryLabel}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
