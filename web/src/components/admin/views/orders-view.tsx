import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";

export function OrdersView(model: AdminModel) {
  const { v_orders, ot } = model;
  // the view model only exists while this view is open
  if (!ot) return null;
  return (
    <>
      {Boolean(v_orders) && (
        <>
          <div className="flex flex-col [gap:18px]">
            <div>
              <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
                Zamówienia
              </h1>
              <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
                {ot.summary}
              </p>
            </div>
            <div className="flex flex-wrap [gap:10px] items-center justify-between">
              <div
                role="group"
                aria-label="Status płatności"
                className="flex flex-wrap [gap:6px]"
              >
                {(ot.chips || []).map((c, cIndex) => (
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
              <label className="[flex:0_1_320px] [min-width:200px]">
                <span className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                  Szukaj zamówienia
                </span>
                <input
                  type="search"
                  value={ot.q}
                  onChange={ot.onQ}
                  placeholder="Numer lub klient"
                  className="w-full [height:40px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_14px] outline-none focus-visible:[border-color:var(--ink,#1D2A3F)] focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                />
              </label>
            </div>
            <div className="[background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full [min-width:760px] [border-collapse:separate] [border-spacing:0]">
                  <caption className="absolute [width:1px] [height:1px] overflow-hidden [clip:rect(0_0_0_0)]">
                    Lista zamówień
                  </caption>
                  <thead>
                    <tr>
                      {(ot.cols || []).map((c, cIndex) => (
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
                    {(ot.rows || []).map((r, rIndex) => (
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
                              className="border-0 [background:none] [padding:2px_0] [font:600_13px/1.2_'JetBrains_Mono',monospace] [color:var(--ink,#1D2A3F)] cursor-pointer whitespace-nowrap hover:[color:var(--accentText,#B4532F)]"
                            >
                              {r.number}
                            </button>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <div className="font-semibold whitespace-nowrap">
                              {r.customer}
                            </div>
                            <div className="[font-size:12px] [color:var(--ink3,#687080)] [margin-top:2px]">
                              {r.item}
                            </div>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] text-right font-semibold whitespace-nowrap">
                            {r.amount}
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)]">
                            <span
                              className="inline-flex items-center [gap:6px] [padding:4px_10px] rounded-full [font-size:12px] font-semibold whitespace-nowrap"
                              style={{
                                background: r.badge.bg,
                                color: r.badge.fg,
                              }}
                            >
                              <span className="[width:6px] [height:6px] rounded-full [background:currentColor]"></span>
                              {r.badge.label}
                            </span>
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] [color:var(--ink2,#4F5868)]">
                            {r.method}
                          </td>
                          <td className="[padding:12px_16px] [border-bottom:1px_solid_var(--line,#ECE5DA)] whitespace-nowrap [color:var(--ink2,#4F5868)]">
                            {r.date}
                          </td>
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              {Boolean(ot.empty) && (
                <>
                  <div className="[padding:48px_24px] text-center flex flex-col items-center [gap:8px]">
                    <span className="admin-display [font-size:28px]">
                      Brak zamówień
                    </span>
                    <p className="m-0 [color:var(--ink2,#4F5868)]">
                      Nic nie pasuje do wybranego statusu lub wyszukiwania.
                    </p>
                  </div>
                </>
              )}
              <div className="flex flex-wrap items-center justify-between [gap:12px] [padding:12px_16px] [border-top:1px_solid_var(--line,#ECE5DA)]">
                <span className="[font-size:13px] [color:var(--ink2,#4F5868)]">
                  {ot.pager.range}
                </span>
                <nav
                  aria-label="Paginacja zamówień"
                  className="flex [gap:4px] items-center"
                >
                  <button
                    type="button"
                    onClick={ot.pager.prev}
                    disabled={ot.pager.prevDis}
                    aria-label="Poprzednia strona"
                    className="[width:36px] [height:36px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] cursor-pointer"
                    style={{ opacity: ot.pager.prevOp }}
                  >
                    ‹
                  </button>
                  {(ot.pager.pages || []).map((pg, pgIndex) => (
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
                    onClick={ot.pager.next}
                    disabled={ot.pager.nextDis}
                    aria-label="Następna strona"
                    className="[width:36px] [height:36px] [border-radius:6px] [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] cursor-pointer"
                    style={{ opacity: ot.pager.nextOp }}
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
