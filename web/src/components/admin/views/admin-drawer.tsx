import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";

export function AdminDrawer(model: AdminModel) {
  const {
    drawerOpen,
    onDrawerOverlay,
    drawerRef,
    dr,
    drawerTitleRef,
    closeDrawer,
  } = model;
  return (
    <>
      {Boolean(drawerOpen) && dr && (
        <>
          <div
            onClick={onDrawerOverlay}
            className="fixed [inset:0] [z-index:80] [background:var(--overlay,rgba(24,33,48,.42))] flex justify-end [animation:fadeIn_.15s_ease]"
          >
            <aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="drawer-title"
              className="[width:min(560px,100%)] h-full [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] flex flex-col [box-shadow:-24px_0_60px_-20px_rgba(24,33,48,.4)] [animation:slideIn_.22s_cubic-bezier(.2,.7,.2,1)_both]"
            >
              <div className="[padding:18px_22px] [border-bottom:1px_solid_var(--line,#ECE5DA)] flex items-start [gap:12px]">
                <div className="flex-1 min-w-0 flex flex-col [gap:8px]">
                  <span className="[font-size:12px] font-semibold [letter-spacing:.08em] uppercase [color:var(--ink3,#687080)]">
                    {dr.eyebrow}
                  </span>
                  <h2
                    id="drawer-title"
                    ref={drawerTitleRef}
                    tabIndex={-1}
                    className="m-0 [font:600_22px/1.15_'JetBrains_Mono',monospace] [letter-spacing:.02em] outline-none [word-break:break-all]"
                  >
                    {dr.title}
                  </h2>
                  <div className="flex flex-wrap [gap:8px] items-center">
                    <span
                      className="inline-flex items-center [gap:6px] [padding:4px_10px] rounded-full [font-size:12px] font-semibold"
                      style={{
                        background: dr.badge?.bg,
                        color: dr.badge?.fg,
                        border: `1px solid ${dr.badge?.bd}`,
                      }}
                    >
                      <span className="[width:6px] [height:6px] rounded-full [background:currentColor]"></span>
                      {dr.badge?.label}
                    </span>
                    <span className="[font-size:13px] [color:var(--ink2,#4F5868)]">
                      {dr.sub}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Zamknij szczegóły"
                  className="flex-none [width:40px] [height:40px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [font-size:20px] cursor-pointer"
                >
                  ×
                </button>
              </div>
              <div className="flex-1 overflow-y-auto [padding:20px_22px_28px] flex flex-col [gap:22px]">
                <section aria-labelledby="dr-info">
                  <h3
                    id="dr-info"
                    className="[margin:0_0_10px] [font-size:13px] [font-weight:650] uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]"
                  >
                    {dr.infoTitle}
                  </h3>
                  <dl className="m-0 grid [grid-template-columns:minmax(120px,auto)_1fr] [gap:8px_16px] [font-size:14px]">
                    {(dr.info || []).map((i, iIndex) => (
                      <Fragment key={iIndex}>
                        <dt className="[color:var(--ink2,#4F5868)]">{i.k}</dt>
                        <dd className="m-0 font-semibold min-w-0 [word-break:break-word]">
                          {i.v}
                        </dd>
                      </Fragment>
                    ))}
                  </dl>
                </section>

                {"isVoucher" in dr && (
                  <>
                    <section aria-labelledby="dr-svc">
                      <h3
                        id="dr-svc"
                        className="[margin:0_0_10px] [font-size:13px] [font-weight:650] uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]"
                      >
                        Usługi w voucherze · {dr.usedLabel}
                      </h3>
                      <ul className="list-none m-0 p-0 flex flex-col [gap:8px]">
                        {(dr.services || []).map((s, sIndex) => (
                          <Fragment key={sIndex}>
                            <li
                              className="[border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [padding:14px] flex flex-col [gap:10px]"
                              style={{ background: s.rowBg }}
                            >
                              <div className="flex items-start [gap:12px]">
                                <span
                                  aria-hidden="true"
                                  className="flex-none [width:32px] [height:32px] rounded-full flex items-center justify-center [font-weight:650] [font-size:12px]"
                                  style={{ background: s.p.bg, color: s.p.fg }}
                                >
                                  {s.p.letter}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold">{s.name}</div>
                                  <div className="[font-size:12px] [color:var(--ink3,#687080)] [margin-top:2px]">
                                    {s.p.name}
                                  </div>
                                </div>
                                <span
                                  className="flex-none inline-flex items-center [gap:6px] [padding:4px_10px] rounded-full [font-size:12px] font-semibold whitespace-nowrap"
                                  style={{
                                    background: s.badge.bg,
                                    color: s.badge.fg,
                                  }}
                                >
                                  <span className="[width:6px] [height:6px] rounded-full [background:currentColor]"></span>
                                  {s.badge.label}
                                </span>
                              </div>
                              {Boolean(s.booking) && (
                                <>
                                  <div className="flex flex-wrap [gap:6px_14px] [font-size:12px] [color:var(--ink2,#4F5868)]">
                                    <span>
                                      Rezerwacja u partnera:{" "}
                                      <strong className="[font-family:'JetBrains_Mono',monospace] [color:var(--ink,#1D2A3F)]">
                                        {s.bookingRef}
                                      </strong>
                                    </span>
                                    <span>{s.booking}</span>
                                  </div>
                                </>
                              )}
                              <div className="flex items-center [gap:10px] flex-wrap">
                                <button
                                  type="button"
                                  onClick={s.onMark}
                                  disabled={s.markDisabled}
                                  aria-disabled={s.markDisabled}
                                  aria-describedby={s.lockId}
                                  className="inline-flex items-center [gap:8px] [height:36px] [padding:0_14px] rounded-full font-semibold [font-size:13px] whitespace-nowrap"
                                  style={{
                                    border: `1px solid ${s.markBd}`,
                                    background: s.markBg,
                                    color: s.markFg,
                                    cursor: s.markCursor,
                                  }}
                                >
                                  {Boolean(s.locked) && (
                                    <>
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
                                    </>
                                  )}
                                  {s.markLabel}
                                </button>
                                {Boolean(s.lockText) && (
                                  <>
                                    <span
                                      id={s.lockId}
                                      className="[font-size:12px] [color:var(--ink3,#687080)]"
                                    >
                                      {s.lockText}
                                    </span>
                                  </>
                                )}
                              </div>
                            </li>
                          </Fragment>
                        ))}
                      </ul>
                    </section>
                  </>
                )}

                {"isOrder" in dr && (
                  <>
                    <section aria-labelledby="dr-items">
                      <h3
                        id="dr-items"
                        className="[margin:0_0_10px] [font-size:13px] [font-weight:650] uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]"
                      >
                        Pozycje
                      </h3>
                      <ul className="list-none m-0 p-0 [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] overflow-hidden">
                        {(dr.items || []).map((i, iIndex) => (
                          <Fragment key={iIndex}>
                            <li className="flex justify-between [gap:12px] [padding:12px_14px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                              <span className="font-semibold">
                                {i.name} × {i.qty}
                              </span>
                              <span className="font-semibold">{i.price}</span>
                            </li>
                          </Fragment>
                        ))}
                        <li className="flex justify-between [gap:12px] [padding:12px_14px] [background:var(--surface2,#F5F1EA)]">
                          <span className="[font-weight:650]">Razem</span>
                          <span className="[font-weight:650]">{dr.total}</span>
                        </li>
                      </ul>
                      {Array.isArray(dr.codes) && (
                        <>
                          <div className="flex flex-wrap [gap:8px] [margin-top:12px] items-center">
                            <span className="[font-size:13px] [color:var(--ink2,#4F5868)]">
                              Wystawione vouchery:
                            </span>
                            {dr.codes.map((c, cIndex) => (
                              <Fragment key={cIndex}>
                                <button
                                  type="button"
                                  onClick={c.onOpen}
                                  className="[height:32px] [padding:0_12px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [font:600_12px/1_'JetBrains_Mono',monospace] [color:var(--ink,#1D2A3F)] cursor-pointer hover:[border-color:var(--ink,#1D2A3F)]"
                                >
                                  {c.code}
                                </button>
                              </Fragment>
                            ))}
                          </div>
                        </>
                      )}
                      {Boolean(dr.canRetry) && (
                        <>
                          <div className="[margin-top:14px] [padding:14px] [border-radius:6px] [background:var(--errBg,#F6E0DD)] [color:var(--errFg,#8E2B22)] flex flex-wrap [gap:12px] items-center">
                            <span className="flex-1 [min-width:200px] [font-size:13px] font-semibold [line-height:1.5]">
                              {dr.failReason}
                            </span>
                            <button
                              type="button"
                              onClick={dr.onRetry}
                              disabled={dr.retryBusy}
                              className="inline-flex items-center [gap:8px] [height:38px] [padding:0_16px] rounded-full border-0 [background:var(--accent,#B4532F)] text-white font-semibold cursor-pointer whitespace-nowrap"
                            >
                              {Boolean(dr.retryBusy) && (
                                <>
                                  <span
                                    aria-hidden="true"
                                    className="[width:14px] [height:14px] rounded-full [border:2px_solid_rgba(255,255,255,.35)] [border-top-color:#fff] [animation:spin_.8s_linear_infinite]"
                                  ></span>
                                </>
                              )}
                              {dr.retryLabel}
                            </button>
                          </div>
                        </>
                      )}
                    </section>
                  </>
                )}

                <section aria-labelledby="dr-tl">
                  <h3
                    id="dr-tl"
                    className="[margin:0_0_12px] [font-size:13px] [font-weight:650] uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]"
                  >
                    {dr.tlTitle}
                  </h3>
                  <ol className="list-none m-0 [padding:0_0_0_6px] flex flex-col">
                    {(dr.timeline || []).map((t, tIndex) => (
                      <Fragment key={tIndex}>
                        <li
                          className="relative [padding:0_0_16px_22px]"
                          style={{ borderLeft: `2px solid ${t.line}` }}
                        >
                          <span
                            aria-hidden="true"
                            className="absolute [left:-7px] [top:2px] [width:12px] [height:12px] rounded-full [border:2px_solid_var(--surface,#fff)]"
                            style={{ background: t.dot }}
                          ></span>
                          <div className="[font-size:14px] font-semibold [line-height:1.4]">
                            {t.text}
                          </div>
                          <div className="[font-size:12px] [color:var(--ink3,#687080)] [margin-top:2px]">
                            {t.when}
                          </div>
                        </li>
                      </Fragment>
                    ))}
                  </ol>
                </section>
              </div>
              {"isVoucher" in dr && (
                <>
                  <div className="[padding:14px_22px] [border-top:1px_solid_var(--line,#ECE5DA)] flex flex-wrap [gap:8px] justify-end">
                    <button
                      type="button"
                      onClick={dr.onCancel}
                      disabled={dr.cancelDis}
                      className="[height:42px] [padding:0_18px] rounded-full [border:1px_solid_var(--errFg,#8E2B22)] [background:transparent] [color:var(--errFg,#8E2B22)] font-semibold whitespace-nowrap"
                      style={{ cursor: dr.cancelCursor, opacity: dr.cancelOp }}
                    >
                      Anuluj voucher
                    </button>
                    <button
                      type="button"
                      onClick={dr.onExtend}
                      disabled={dr.extendDis}
                      className="[height:42px] [padding:0_18px] rounded-full border-0 [background:var(--ink,#1D2A3F)] [color:var(--bg,#FAF7F2)] font-semibold whitespace-nowrap"
                      style={{ cursor: dr.extendCursor, opacity: dr.extendOp }}
                    >
                      Przedłuż ważność
                    </button>
                  </div>
                </>
              )}
            </aside>
          </div>
        </>
      )}
    </>
  );
}
