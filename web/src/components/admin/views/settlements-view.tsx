import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";

export function SettlementsView(model: AdminModel) {
  const { v_settlements, st, partnerOpts } = model;
  // the view model only exists while this view is open
  if (!st) return null;
  return (
    <>
      {Boolean(v_settlements) && (
        <>
          <div className="flex flex-col [gap:18px]">
            <div className="flex flex-wrap items-end justify-between [gap:12px]">
              <div>
                <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
                  Rozliczenia
                </h1>
                <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
                  Wykorzystane usługi do rozliczenia z partnerami. Prowizja
                  serwisu: {st.commission}.
                </p>
              </div>
              <div className="flex flex-wrap [gap:8px]">
                <button
                  type="button"
                  onClick={st.onExport}
                  disabled={st.empty}
                  className="inline-flex items-center [gap:8px] whitespace-nowrap [height:42px] [padding:0_18px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] font-semibold cursor-pointer hover:[border-color:var(--ink,#1D2A3F)]"
                  style={{ opacity: st.emptyOp }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
                  </svg>
                  Eksportuj CSV
                </button>
                <button
                  type="button"
                  onClick={st.onSettle}
                  disabled={st.settleDis}
                  className="inline-flex items-center [gap:8px] whitespace-nowrap [height:42px] [padding:0_18px] rounded-full border-0 text-white font-semibold"
                  style={{ background: st.settleBg, cursor: st.settleCursor }}
                >
                  {st.settleLabel}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap [gap:10px]">
              <label className="flex flex-col [gap:6px] [font-size:12px] font-semibold [color:var(--ink3,#687080)] uppercase [letter-spacing:.05em]">
                Okres
                <select
                  value={st.period || ""}
                  onChange={st.onPeriod}
                  className="[height:40px] [min-width:200px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold [font-size:14px] [text-transform:none] [letter-spacing:0] cursor-pointer"
                >
                  {(st.periods || []).map((o, oIndex) => (
                    <Fragment key={oIndex}>
                      <option value={o.value}>{o.label}</option>
                    </Fragment>
                  ))}
                </select>
              </label>
              <label className="flex flex-col [gap:6px] [font-size:12px] font-semibold [color:var(--ink3,#687080)] uppercase [letter-spacing:.05em]">
                Partner
                <select
                  value={st.partner}
                  onChange={st.onPartner}
                  className="[height:40px] [min-width:220px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold [font-size:14px] [text-transform:none] [letter-spacing:0] cursor-pointer"
                >
                  {(partnerOpts || []).map((o, oIndex) => (
                    <Fragment key={oIndex}>
                      <option value={o.value}>{o.label}</option>
                    </Fragment>
                  ))}
                </select>
              </label>
            </div>
            {Boolean(st.settledNote) && (
              <>
                <div className="flex items-center [gap:10px] [padding:12px_16px] [border-radius:6px] [background:var(--okBg,#E1EEDF)] [color:var(--okFg,#2F5A36)] font-semibold">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5"></path>
                  </svg>
                  {st.settledNote}
                </div>
              </>
            )}
            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))] [gap:12px]">
              {(st.sums || []).map((s, sIndex) => (
                <Fragment key={sIndex}>
                  <div
                    className="[border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [padding:16px_18px] flex flex-col [gap:6px]"
                    style={{ background: s.bg, color: s.fg }}
                  >
                    <span className="[font-size:13px] font-semibold [opacity:.85]">
                      {s.label}
                    </span>
                    <span className="admin-display [font-size:32px] [line-height:1]">
                      {s.value}
                    </span>
                  </div>
                </Fragment>
              ))}
            </div>
            <div className="[background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full [min-width:820px] [border-collapse:separate] [border-spacing:0]">
                  <caption className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                    Wykorzystane usługi w okresie
                  </caption>
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="text-left [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Data
                      </th>
                      <th
                        scope="col"
                        className="text-left [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Voucher
                      </th>
                      <th
                        scope="col"
                        className="text-left [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Usługa
                      </th>
                      <th
                        scope="col"
                        className="text-left [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Partner
                      </th>
                      <th
                        scope="col"
                        className="text-right [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Wartość
                      </th>
                      <th
                        scope="col"
                        className="text-right [padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)]"
                      >
                        Do wypłaty
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(st.rows || []).map((r, rIndex) => (
                      <Fragment key={rIndex}>
                        <tr>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] whitespace-nowrap">
                            {r.date}
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <button
                              type="button"
                              onClick={r.openVoucher}
                              className="p-0 border-0 [background:none] [font:600_13px/1.2_'JetBrains_Mono',monospace] [color:var(--ink,#1D2A3F)] cursor-pointer whitespace-nowrap hover:[color:var(--accentText,#B4532F)]"
                            >
                              {r.code}
                            </button>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] font-semibold">
                            {r.service}
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <span className="inline-flex items-center [gap:8px] whitespace-nowrap">
                              <span
                                className="[width:24px] [height:24px] rounded-full flex items-center justify-center [font-weight:650] [font-size:11px]"
                                style={{ background: r.p.bg, color: r.p.fg }}
                              >
                                {r.p.letter}
                              </span>
                              {r.p.name}
                            </span>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] text-right whitespace-nowrap">
                            {r.amount}
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] text-right [font-weight:650] whitespace-nowrap">
                            {r.payout}
                          </td>
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              {Boolean(st.empty) && (
                <>
                  <div className="[padding:48px_24px] text-center flex flex-col items-center [gap:8px]">
                    <span className="admin-display [font-size:28px]">
                      Brak realizacji w tym okresie
                    </span>
                    <p className="m-0 [color:var(--ink2,#4F5868)]">
                      Wybierz inny miesiąc albo partnera.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
