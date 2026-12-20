import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";

export function VouchersView(model: AdminModel) {
  const { v_vouchers, vt, openIssue, partnerOpts } = model;
  // the view model only exists while this view is open
  if (!vt) return null;
  return (
    <>
      {Boolean(v_vouchers) && (
        <>
          <div className="flex flex-col [gap:18px]">
            <div className="flex flex-wrap items-end justify-between [gap:12px]">
              <div>
                <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
                  Vouchery
                </h1>
                <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
                  {vt.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={openIssue}
                className="inline-flex items-center [gap:8px] whitespace-nowrap [height:42px] [padding:0_18px] rounded-full border-0 [background:var(--accent,#B4532F)] text-white font-semibold cursor-pointer [box-shadow:0_6px_16px_-8px_rgba(180,83,47,.7)] hover:[background:var(--accentH,#9A4425)]"
              >
                <span
                  aria-hidden="true"
                  className="[font-size:18px] [line-height:1]"
                >
                  +
                </span>
                Wystaw voucher ręcznie
              </button>
            </div>
            <div className="flex flex-wrap [gap:10px] items-center">
              <label className="relative [flex:1_1_260px] [max-width:380px]">
                <span className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                  Szukaj po kodzie lub nazwisku
                </span>
                <input
                  type="search"
                  value={vt.q}
                  onChange={vt.onQ}
                  placeholder="Kod lub nazwisko kupującego"
                  className="w-full [height:40px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_14px] outline-none focus-visible:[border-color:var(--ink,#1D2A3F)] focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                />
              </label>
              <label className="flex items-center [gap:8px]">
                <span className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                  Status
                </span>
                <select
                  value={vt.status}
                  onChange={vt.onStatus}
                  className="[height:40px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold cursor-pointer"
                >
                  {(vt.statusOpts || []).map((o, oIndex) => (
                    <Fragment key={oIndex}>
                      <option value={o.value}>{o.label}</option>
                    </Fragment>
                  ))}
                </select>
              </label>
              <label className="flex items-center [gap:8px]">
                <span className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                  Partner
                </span>
                <select
                  value={vt.partner}
                  onChange={vt.onPartner}
                  className="[height:40px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] font-semibold cursor-pointer"
                >
                  {(partnerOpts || []).map((o, oIndex) => (
                    <Fragment key={oIndex}>
                      <option value={o.value}>{o.label}</option>
                    </Fragment>
                  ))}
                </select>
              </label>
              {Boolean(vt.hasFilters) && (
                <>
                  <button
                    type="button"
                    onClick={vt.clear}
                    className="[height:40px] [padding:0_14px] [border-radius:6px] border-0 [background:transparent] [color:var(--accentText,#B4532F)] font-semibold cursor-pointer"
                  >
                    Wyczyść filtry
                  </button>
                </>
              )}
            </div>
            <div className="[background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full [min-width:880px] [border-collapse:separate] [border-spacing:0]">
                  <caption className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                    Lista voucherów
                  </caption>
                  <thead>
                    <tr>
                      {(vt.cols || []).map((c, cIndex) => (
                        <Fragment key={cIndex}>
                          <th
                            scope="col"
                            aria-sort={c.ariaSort}
                            className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold [letter-spacing:.04em] uppercase [color:var(--ink3,#687080)] whitespace-nowrap"
                            style={{ textAlign: c.align }}
                          >
                            <button
                              type="button"
                              onClick={c.onSort}
                              className="inline-flex items-center [gap:6px] [padding:4px_0] border-0 [background:none] [font:inherit] [letter-spacing:inherit] [text-transform:inherit] cursor-pointer"
                              style={{ color: c.color }}
                            >
                              {c.label}
                              <span
                                aria-hidden="true"
                                className="[font-size:10px]"
                                style={{ opacity: c.arrowOp }}
                              >
                                {c.arrow}
                              </span>
                            </button>
                          </th>
                        </Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(vt.rows || []).map((r, rIndex) => (
                      <Fragment key={rIndex}>
                        <tr
                          onClick={r.onOpen}
                          className="cursor-pointer [transition:background_.15s] hover:[background:var(--surface2,#F5F1EA)]"
                          style={{ background: r.bg }}
                        >
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <button
                              type="button"
                              onClick={r.onOpen}
                              aria-label={r.aria}
                              className="border-0 [background:none] [padding:2px_0] [font:600_13px/1.2_'JetBrains_Mono',monospace] [letter-spacing:.03em] [color:var(--ink,#1D2A3F)] cursor-pointer whitespace-nowrap hover:[color:var(--accentText,#B4532F)]"
                            >
                              {r.code}
                            </button>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <div className="font-semibold">{r.name}</div>
                            <div className="[font-size:12px] [color:var(--ink3,#687080)] [margin-top:2px]">
                              {r.kind}
                            </div>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <div className="flex [gap:4px]">
                              {(r.partners || []).map((p, pIndex) => (
                                <Fragment key={pIndex}>
                                  <span
                                    title={p.name}
                                    className="[width:26px] [height:26px] rounded-full flex items-center justify-center [font-weight:650] [font-size:12px]"
                                    style={{ background: p.bg, color: p.fg }}
                                  >
                                    {p.letter}
                                  </span>
                                </Fragment>
                              ))}
                            </div>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <div className="font-semibold whitespace-nowrap">
                              {r.buyer}
                            </div>
                            <div className="[font-size:12px] [color:var(--ink3,#687080)] [margin-top:2px]">
                              {r.email}
                            </div>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] text-right font-semibold whitespace-nowrap">
                            {r.value}
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] whitespace-nowrap">
                            <span
                              style={{
                                fontWeight: r.validFw,
                                color: r.validColor,
                              }}
                            >
                              {r.validUntil}
                            </span>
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
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              {Boolean(vt.empty) && (
                <>
                  <div className="[padding:48px_24px] flex flex-col items-center text-center [gap:10px]">
                    <span className="admin-display [font-size:28px]">
                      Brak voucherów
                    </span>
                    <p className="m-0 [color:var(--ink2,#4F5868)] [max-width:380px] [line-height:1.55]">
                      Żaden voucher nie pasuje do wybranych filtrów. Zmień
                      kryteria albo wyczyść wyszukiwanie.
                    </p>
                    <button
                      type="button"
                      onClick={vt.clear}
                      className="[margin-top:6px] [height:40px] [padding:0_18px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] font-semibold cursor-pointer"
                    >
                      Wyczyść filtry
                    </button>
                  </div>
                </>
              )}
              <div className="flex flex-wrap items-center justify-between [gap:12px] [padding:12px_16px] [border-top:1px_solid_var(--line,#ECE5DA)]">
                <span className="[font-size:13px] [color:var(--ink2,#4F5868)]">
                  {vt.pager.range}
                </span>
                <nav
                  aria-label="Paginacja voucherów"
                  className="flex [gap:4px] items-center"
                >
                  <button
                    type="button"
                    onClick={vt.pager.prev}
                    disabled={vt.pager.prevDis}
                    aria-label="Poprzednia strona"
                    className="[width:36px] [height:36px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] cursor-pointer"
                    style={{ opacity: vt.pager.prevOp }}
                  >
                    ‹
                  </button>
                  {(vt.pager.pages || []).map((pg, pgIndex) => (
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
                    onClick={vt.pager.next}
                    disabled={vt.pager.nextDis}
                    aria-label="Następna strona"
                    className="[width:36px] [height:36px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] cursor-pointer"
                    style={{ opacity: vt.pager.nextOp }}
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
