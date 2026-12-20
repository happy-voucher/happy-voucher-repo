import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";

export function BookingsView(model: AdminModel) {
  const { v_bookings, bt } = model;
  // the view model only exists while this view is open
  if (!bt) return null;
  return (
    <>
      {Boolean(v_bookings) && (
        <>
          <div className="flex flex-col [gap:18px]">
            <div>
              <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
                Rezerwacje
              </h1>
              <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
                Terminy u partnerów powiązane z voucherami.
              </p>
            </div>
            {Boolean(bt.alert) && (
              <>
                <div
                  role="alert"
                  className="flex flex-wrap [gap:12px] items-center [padding:14px_18px] [border-radius:6px] [background:var(--warnBg,#F7EBCF)] [color:var(--warnFg,#7A5410)]"
                >
                  <span
                    aria-hidden="true"
                    className="flex-none [width:28px] [height:28px] rounded-full [background:var(--warnFg,#7A5410)] [color:var(--warnBg,#F7EBCF)] flex items-center justify-center [font-weight:650]"
                  >
                    !
                  </span>
                  <span className="flex-1 [min-width:220px] font-semibold [line-height:1.5]">
                    {bt.alert}
                  </span>
                  <button
                    type="button"
                    onClick={bt.showIssues}
                    className="[height:36px] [padding:0_14px] rounded-full [border:1px_solid_currentColor] [background:transparent] [color:inherit] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Pokaż problemy
                  </button>
                </div>
              </>
            )}
            <div className="flex flex-wrap [gap:10px] items-center justify-between">
              <div
                role="group"
                aria-label="Status rezerwacji"
                className="flex flex-wrap [gap:6px]"
              >
                {(bt.chips || []).map((c, cIndex) => (
                  <Fragment key={cIndex}>
                    <button
                      type="button"
                      onClick={c.onClick}
                      aria-pressed={c.active}
                      className="[height:38px] [padding:0_14px] rounded-full font-semibold [font-size:13px] cursor-pointer inline-flex [gap:8px] items-center whitespace-nowrap"
                      style={{
                        border: `1px solid ${c.bd}`,
                        background: c.bg,
                        color: c.fg,
                      }}
                    >
                      {c.label}
                      <span className="[opacity:.7] [font-size:12px]">
                        {c.count}
                      </span>
                    </button>
                  </Fragment>
                ))}
              </div>
              <label className="[flex:0_1_300px] [min-width:200px]">
                <span className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                  Szukaj rezerwacji
                </span>
                <input
                  type="search"
                  value={bt.q}
                  onChange={bt.onQ}
                  placeholder="Numer rezerwacji lub kod"
                  className="w-full [height:40px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_14px] outline-none focus-visible:[border-color:var(--ink,#1D2A3F)] focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                />
              </label>
            </div>
            <div className="[background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full [min-width:940px] [border-collapse:separate] [border-spacing:0]">
                  <caption className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                    Lista rezerwacji
                  </caption>
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="text-left [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Rezerwacja
                      </th>
                      <th
                        scope="col"
                        className="text-left [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Usługa i voucher
                      </th>
                      <th
                        scope="col"
                        className="text-left [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Termin
                      </th>
                      <th
                        scope="col"
                        className="text-left [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Status
                      </th>
                      <th
                        scope="col"
                        className="text-left [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Uwagi
                      </th>
                      <th
                        scope="col"
                        className="text-right [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        <span className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                          Akcje
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(bt.rows || []).map((r, rIndex) => (
                      <Fragment key={rIndex}>
                        <tr style={{ background: r.bg }}>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <div className="flex items-center [gap:10px]">
                              <span
                                title={r.p.name}
                                className="flex-none [width:28px] [height:28px] rounded-full flex items-center justify-center [font-weight:650] [font-size:12px]"
                                style={{ background: r.p.bg, color: r.p.fg }}
                              >
                                {r.p.letter}
                              </span>
                              <span className="[font:600_13px/1.2_'JetBrains_Mono',monospace] whitespace-nowrap">
                                {r.ref}
                              </span>
                            </div>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <div className="font-semibold">{r.service}</div>
                            <button
                              type="button"
                              onClick={r.openVoucher}
                              className="[margin-top:2px] p-0 border-0 [background:none] [font:500_12px/1.4_'JetBrains_Mono',monospace] [color:var(--ink3,#687080)] cursor-pointer underline [text-underline-offset:2px] hover:[color:var(--accentText,#B4532F)]"
                            >
                              {r.code}
                            </button>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] whitespace-nowrap">
                            <div className="font-semibold">{r.date}</div>
                            <div className="[font-size:12px] [color:var(--ink3,#687080)] [margin-top:2px]">
                              {r.time}
                            </div>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <span
                              className="inline-flex items-center [gap:6px] [padding:4px_10px] rounded-full [font-size:12px] font-semibold whitespace-nowrap"
                              style={{
                                background: r.badge.bg,
                                color: r.badge.fg,
                                border: `1px solid ${r.badge.bd}`,
                              }}
                            >
                              <span className="[width:6px] [height:6px] rounded-full [background:currentColor]"></span>
                              {r.badge.label}
                            </span>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [max-width:280px]">
                            {Boolean(r.warn) && (
                              <>
                                <span className="flex [gap:8px] items-start [font-size:13px] font-semibold [color:var(--warnFg,#7A5410)] [line-height:1.4]">
                                  <span
                                    aria-hidden="true"
                                    className="flex-none [width:18px] [height:18px] rounded-full [background:var(--warnBg,#F7EBCF)] flex items-center justify-center [font-size:11px] [font-weight:650]"
                                  >
                                    !
                                  </span>
                                  {r.warn}
                                </span>
                              </>
                            )}
                            {Boolean(r.note) && (
                              <>
                                <span className="[font-size:13px] [color:var(--ink3,#687080)]">
                                  {r.note}
                                </span>
                              </>
                            )}
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] text-right">
                            {Boolean(r.action) && (
                              <>
                                <button
                                  type="button"
                                  onClick={r.onAction}
                                  disabled={r.busy}
                                  className="inline-flex items-center [gap:8px] [height:34px] [padding:0_14px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] font-semibold [font-size:13px] cursor-pointer whitespace-nowrap hover:[border-color:var(--ink,#1D2A3F)]"
                                >
                                  {Boolean(r.busy) && (
                                    <>
                                      <span
                                        aria-hidden="true"
                                        className="[width:12px] [height:12px] rounded-full [border:2px_solid_var(--line2,#DDD5C8)] [border-top-color:var(--ink,#1D2A3F)] [animation:spin_.8s_linear_infinite]"
                                      ></span>
                                    </>
                                  )}
                                  {r.action}
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              {Boolean(bt.empty) && (
                <>
                  <div className="[padding:48px_24px] text-center flex flex-col items-center [gap:8px]">
                    <span className="admin-display [font-size:28px]">
                      Brak rezerwacji
                    </span>
                    <p className="m-0 [color:var(--ink2,#4F5868)]">
                      W tym widoku nie ma żadnych rezerwacji.
                    </p>
                  </div>
                </>
              )}
              <div className="flex flex-wrap items-center justify-between [gap:12px] [padding:12px_16px] [border-top:1px_solid_var(--line,#ECE5DA)]">
                <span className="[font-size:13px] [color:var(--ink2,#4F5868)]">
                  {bt.pager.range}
                </span>
                <nav
                  aria-label="Paginacja rezerwacji"
                  className="flex [gap:4px] items-center"
                >
                  <button
                    type="button"
                    onClick={bt.pager.prev}
                    disabled={bt.pager.prevDis}
                    aria-label="Poprzednia strona"
                    className="[width:36px] [height:36px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] cursor-pointer"
                    style={{ opacity: bt.pager.prevOp }}
                  >
                    ‹
                  </button>
                  {(bt.pager.pages || []).map((pg, pgIndex) => (
                    <Fragment key={pgIndex}>
                      <button
                        type="button"
                        onClick={pg.onClick}
                        aria-current={pg.current}
                        aria-label={pg.aria}
                        className="[min-width:36px] [height:36px] [padding:0_8px] [border-radius:6px] font-semibold cursor-pointer"
                        style={{
                          border: `1px solid ${pg.bd}`,
                          background: pg.bg,
                          color: pg.fg,
                        }}
                      >
                        {pg.n}
                      </button>
                    </Fragment>
                  ))}
                  <button
                    type="button"
                    onClick={bt.pager.next}
                    disabled={bt.pager.nextDis}
                    aria-label="Następna strona"
                    className="[width:36px] [height:36px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] cursor-pointer"
                    style={{ opacity: bt.pager.nextOp }}
                  >
                    ›
                  </button>
                </nav>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
