import type { AdminModel } from "../chwila-admin";
import { Fragment, useState } from "react";
import { AdminScene, CountUp, SceneStar } from "./admin-fx";

export function DashboardView(model: AdminModel) {
  const { greeting, v_dashboard, dash, goOrders, goPartners } = model;
  // linked highlight between donut segments and their legend rows
  // (hooks first: the early return below must not change the hook order)
  const [hot, setHot] = useState(-1);
  // the view model only exists while this view is open
  if (!dash) return null;
  const shareTotalParts = dash.shareTotal?.match(/^(.*?)\s+(tys\. zł|zł)$/);
  const hotRow = hot >= 0 ? dash.shareRows?.[hot] : null;
  const activeRange =
    (dash.ranges || []).find((range) => range.active)?.label || "all";
  return (
    <>
      {Boolean(v_dashboard) && (
        <>
          <div className="flex flex-col [gap:20px]">
            <div className="adm-hello">
              <div className="adm-hello-copy">
                <span className="adm-hello-kicker">
                  <SceneStar /> Pulpit
                </span>
                <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
                  {greeting}
                </h1>
                <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
                  {dash.today}
                </p>
              </div>
              <AdminScene />
            </div>
            <div className="admin-kpis grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))] [gap:16px]">
              {(dash.kpis || []).map((k, kIndex) => (
                <Fragment key={kIndex}>
                  <button
                    type="button"
                    onClick={k.onClick}
                    className="admin-kpi text-left [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [padding:20px] flex flex-col [gap:10px] [color:var(--ink,#1D2A3F)] cursor-pointer [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] [transition:transform_.2s,box-shadow_.2s] hover:[transform:translateY(-2px)] hover:[box-shadow:0_2px_4px_rgba(29,42,63,.05),0_18px_36px_-20px_rgba(29,42,63,.28)]"
                  >
                    <span className="[font-size:13px] font-semibold [color:var(--ink2,#4F5868)]">
                      {k.label}
                    </span>
                    <span className="admin-kpi-value admin-display [line-height:1]">
                      <CountUp value={k.value} />
                    </span>
                    <span
                      className="flex items-center [gap:6px] [font-size:12px] font-semibold"
                      style={{ color: k.deltaColor }}
                    >
                      {k.delta}
                      <span className="font-medium [color:var(--ink3,#687080)]">
                        {k.sub}
                      </span>
                    </span>
                  </button>
                </Fragment>
              ))}
            </div>
            <div className="flex flex-wrap [gap:16px] [align-items:stretch]">
              <section
                aria-labelledby="ch-sales"
                className="admin-chart [flex:2_1_520px] min-w-0 [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [padding:20px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))]"
              >
                <div className="flex flex-wrap justify-between items-center [gap:12px] [margin-bottom:18px]">
                  <div>
                    <h2
                      id="ch-sales"
                      className="m-0 [font-size:16px] [font-weight:650]"
                    >
                      Sprzedaż w czasie
                    </h2>
                    <p className="[margin:4px_0_0] [font-size:13px] [color:var(--ink2,#4F5868)]">
                      Przychód z opłaconych zamówień, z podziałem na partnerów
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label="Zakres"
                    className="admin-chart-range flex [padding:3px] rounded-full [background:var(--surface2,#F5F1EA)]"
                  >
                    {(dash.ranges || []).map((r, rIndex) => (
                      <Fragment key={rIndex}>
                        <button
                          type="button"
                          onClick={r.onClick}
                          aria-pressed={r.active}
                          className="[height:32px] [padding:0_14px] rounded-full border-0 [color:var(--ink,#1D2A3F)] font-semibold [font-size:13px] cursor-pointer"
                          style={{ background: r.bg, boxShadow: r.shadow }}
                        >
                          {r.label}
                        </button>
                      </Fragment>
                    ))}
                  </div>
                </div>
                <div className="flex [gap:10px] [height:240px]">
                  <div
                    aria-hidden="true"
                    className="flex-none flex flex-col justify-between [padding-bottom:26px] [font-size:11px] [color:var(--ink3,#687080)] text-right [min-width:40px]"
                  >
                    {(dash.yTicks || []).map((t, tIndex) => (
                      <Fragment key={tIndex}>
                        <span>{t}</span>
                      </Fragment>
                    ))}
                  </div>
                  <div className="flex-1 min-w-0 relative">
                    <div
                      aria-hidden="true"
                      className="absolute [inset:6px_0_26px_0] flex flex-col justify-between"
                    >
                      {(dash.yTicks || []).map((t, tIndex) => (
                        <Fragment key={tIndex}>
                          <span
                            className="adm-gridline [height:1px] [background:var(--grid,#EFE9DF)]"
                            style={{ "--i": tIndex }}
                          ></span>
                        </Fragment>
                      ))}
                    </div>
                    <ul
                      key={activeRange}
                      aria-label="Przychód miesięczny"
                      className="adm-bars absolute [inset:6px_0_0_0] list-none m-0 p-0 flex [align-items:stretch]"
                      style={{ gap: dash.barGap }}
                    >
                      {(dash.bars || []).map((b, bIndex) => (
                        <Fragment key={bIndex}>
                          <li
                            aria-label={b.title}
                            data-tip={b.title}
                            style={{ "--i": bIndex }}
                            className="adm-bar-col flex-1 min-w-0 flex flex-col [gap:8px]"
                          >
                            <div
                              className="admin-chart-bar flex-1 flex flex-col justify-end [border-radius:8px_8px_3px_3px] overflow-hidden [transition:opacity_.2s] hover:[opacity:1]"
                              style={{ opacity: b.op }}
                            >
                              {(b.segs || []).map((sg, sgIndex) => (
                                <Fragment key={sgIndex}>
                                  <span
                                    className="adm-seg block [transition:height_.5s_cubic-bezier(.2,.7,.2,1)]"
                                    style={{
                                      height: sg.h,
                                      background: sg.c,
                                      "--j": sgIndex,
                                    }}
                                  ></span>
                                </Fragment>
                              ))}
                            </div>
                            <span
                              className="[height:18px] [font-size:11px] text-center [color:var(--ink2,#4F5868)] whitespace-nowrap overflow-hidden"
                              style={{ fontWeight: b.fw }}
                            >
                              {b.label}
                            </span>
                          </li>
                        </Fragment>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="flex flex-wrap [gap:16px] [margin-top:14px] [font-size:12px] [color:var(--ink2,#4F5868)]">
                  {(dash.legend || []).map((l, lIndex) => (
                    <Fragment key={lIndex}>
                      <span className="inline-flex items-center [gap:6px]">
                        <span
                          className="[width:10px] [height:10px] [border-radius:3px]"
                          style={{ background: l.c }}
                        ></span>
                        {l.label}
                      </span>
                    </Fragment>
                  ))}
                </div>
              </section>
              <section
                aria-labelledby="ch-share"
                className="admin-chart [flex:1_1_300px] min-w-0 [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [padding:20px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] flex flex-col [gap:16px]"
              >
                <div>
                  <h2
                    id="ch-share"
                    className="m-0 [font-size:16px] [font-weight:650]"
                  >
                    Udział partnerów
                  </h2>
                  <p className="[margin:4px_0_0] [font-size:13px] [color:var(--ink2,#4F5868)]">
                    {dash.shareSub}
                  </p>
                </div>
                <div
                  className="adm-donut relative [width:180px] [height:180px] [align-self:center]"
                  data-hot={hot >= 0 || undefined}
                  onMouseLeave={() => setHot(-1)}
                >
                  <span className="adm-donut-halo" aria-hidden="true" />
                  <svg
                    width="180"
                    height="180"
                    viewBox="0 0 160 160"
                    aria-hidden="true"
                    className="[transform:rotate(-90deg)]"
                  >
                    <circle
                      cx="80"
                      cy="80"
                      r="60"
                      fill="none"
                      stroke="var(--grid,#EFE9DF)"
                      strokeWidth="18"
                    ></circle>
                    {(dash.donut || []).map((d, dIndex) => (
                      <Fragment key={dIndex}>
                        <circle
                          cx="80"
                          cy="80"
                          r="60"
                          fill="none"
                          stroke={d.c}
                          strokeWidth="18"
                          strokeDasharray={d.dash}
                          strokeDashoffset={d.offset}
                          className="adm-donut-seg"
                          data-hot={hot === dIndex || undefined}
                          onMouseEnter={() => setHot(dIndex)}
                        ></circle>
                      </Fragment>
                    ))}
                  </svg>
                  <div
                    key={hot}
                    className="adm-donut-center absolute [inset:0] flex flex-col items-center justify-center pointer-events-none"
                  >
                    {hotRow ? (
                      <>
                        <span className="admin-donut-total admin-display [font-size:28px] [line-height:1.1]">
                          {hotRow.pct}
                        </span>
                        <span className="[font-size:11px] [color:var(--ink3,#687080)] [margin-top:4px] text-center [max-width:110px]">
                          {hotRow.name}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="admin-donut-total admin-display [font-size:24px] [line-height:1.1]">
                          <CountUp
                            value={shareTotalParts?.[1] || dash.shareTotal}
                          />
                        </span>
                        {shareTotalParts && (
                          <span className="mt-1 text-xs text-[var(--ink2)]">
                            {shareTotalParts[2]}
                          </span>
                        )}
                        <span className="[font-size:11px] [color:var(--ink3,#687080)] [margin-top:4px]">
                          łącznie
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <ul className="list-none m-0 p-0 flex flex-col [gap:10px]">
                  {(dash.shareRows || []).map((s, sIndex) => (
                    <Fragment key={sIndex}>
                      <li
                        className="adm-share-row flex items-center [gap:10px] [font-size:13px]"
                        data-hot={hot === sIndex || undefined}
                        style={{ "--i": sIndex }}
                        onMouseEnter={() => setHot(sIndex)}
                        onMouseLeave={() => setHot(-1)}
                      >
                        <span
                          className="flex-none [width:10px] [height:10px] [border-radius:3px]"
                          style={{ background: s.c }}
                        ></span>
                        <span className="flex-1 min-w-0 font-semibold">
                          {s.name}
                        </span>
                        <span className="[color:var(--ink2,#4F5868)]">
                          {s.amount}
                        </span>
                        <span className="[width:44px] text-right [font-weight:650]">
                          {s.pct}
                        </span>
                      </li>
                    </Fragment>
                  ))}
                </ul>
              </section>
            </div>
            <div className="flex flex-wrap [gap:16px] items-start">
              <section
                aria-labelledby="rec-orders"
                className="[flex:1_1_360px] min-w-0 [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] overflow-hidden"
              >
                <div className="[padding:18px_20px_10px] flex justify-between items-center">
                  <h2
                    id="rec-orders"
                    className="m-0 [font-size:16px] [font-weight:650]"
                  >
                    Ostatnie zamówienia
                  </h2>
                  <button
                    type="button"
                    onClick={goOrders}
                    className="border-0 [background:none] [color:var(--accentText,#B4532F)] font-semibold cursor-pointer [padding:6px]"
                  >
                    Wszystkie
                  </button>
                </div>
                <ul className="list-none m-0 [padding:0_8px_8px]">
                  {(dash.recentOrders || []).map((o, oIndex) => (
                    <Fragment key={oIndex}>
                      <li>
                        <button
                          type="button"
                          onClick={o.onOpen}
                          className="w-full flex items-center [gap:12px] [padding:10px_12px] [border-radius:6px] border-0 [background:transparent] [color:var(--ink,#1D2A3F)] text-left cursor-pointer hover:[background:var(--surface2,#F5F1EA)]"
                        >
                          <span className="flex-1 min-w-0">
                            <span className="block font-semibold whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">
                              {o.customer}
                            </span>
                            <span className="block [font-size:12px] [color:var(--ink3,#687080)] [margin-top:2px]">
                              {o.number} · {o.when}
                            </span>
                          </span>
                          <span className="font-semibold whitespace-nowrap">
                            {o.amount}
                          </span>
                          <span
                            className="flex-none inline-flex items-center [gap:6px] [padding:4px_10px] rounded-full [font-size:12px] font-semibold whitespace-nowrap"
                            style={{
                              background: o.badge.bg,
                              color: o.badge.fg,
                            }}
                          >
                            <span className="[width:6px] [height:6px] rounded-full [background:currentColor]"></span>
                            {o.badge.label}
                          </span>
                        </button>
                      </li>
                    </Fragment>
                  ))}
                </ul>
              </section>
              <section
                aria-labelledby="rec-used"
                className="[flex:1_1_360px] min-w-0 [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] overflow-hidden"
              >
                <div className="[padding:18px_20px_10px]">
                  <h2
                    id="rec-used"
                    className="m-0 [font-size:16px] [font-weight:650]"
                  >
                    Ostatnie realizacje
                  </h2>
                </div>
                <ul className="list-none m-0 [padding:0_8px_8px]">
                  {(dash.recentUsed || []).map((u, uIndex) => (
                    <Fragment key={uIndex}>
                      <li>
                        <button
                          type="button"
                          onClick={u.onOpen}
                          className="w-full flex items-center [gap:12px] [padding:10px_12px] [border-radius:6px] border-0 [background:transparent] [color:var(--ink,#1D2A3F)] text-left cursor-pointer hover:[background:var(--surface2,#F5F1EA)]"
                        >
                          <span
                            aria-hidden="true"
                            className="flex-none [width:30px] [height:30px] rounded-full flex items-center justify-center [font-weight:650] [font-size:12px]"
                            style={{ background: u.p.bg, color: u.p.fg }}
                          >
                            {u.p.letter}
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block font-semibold whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">
                              {u.service}
                            </span>
                            <span className="block [font-size:12px] [color:var(--ink3,#687080)] [margin-top:2px] [font-family:'JetBrains_Mono',monospace]">
                              {u.code}
                            </span>
                          </span>
                          <span className="[font-size:12px] [color:var(--ink2,#4F5868)] whitespace-nowrap">
                            {u.when}
                          </span>
                        </button>
                      </li>
                    </Fragment>
                  ))}
                </ul>
              </section>
              <section
                aria-labelledby="api-status"
                className="[flex:0_1_300px] [min-width:260px] [background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] [padding:18px_20px] flex flex-col [gap:12px]"
              >
                <h2
                  id="api-status"
                  className="m-0 [font-size:16px] [font-weight:650]"
                >
                  Stan partnerów
                </h2>
                <ul className="list-none m-0 p-0 flex flex-col [gap:8px]">
                  {(dash.health || []).map((h, hIndex) => (
                    <Fragment key={hIndex}>
                      <li className="flex items-center [gap:12px] [padding:10px_12px] [border-radius:6px] [background:var(--surface2,#F5F1EA)]">
                        <span
                          aria-hidden="true"
                          className="flex-none [width:34px] [height:34px] rounded-full flex items-center justify-center [font-weight:650]"
                          style={{ background: h.p.bg, color: h.p.fg }}
                        >
                          {h.p.letter}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block font-semibold [font-size:13px] whitespace-nowrap overflow-hidden [text-overflow:ellipsis]">
                            {h.name}
                          </span>
                          <span className="block [font-size:12px] [color:var(--ink3,#687080)] [margin-top:2px]">
                            {h.meta}
                          </span>
                        </span>
                        <span
                          className="flex-none inline-flex items-center [gap:6px] [font-size:12px] font-semibold"
                          style={{ color: h.badge.fg }}
                        >
                          <span
                            className="[width:9px] [height:9px] rounded-full [background:currentColor]"
                            style={{ boxShadow: `0 0 0 3px ${h.badge.bg}` }}
                          ></span>
                          {h.badge.label}
                        </span>
                      </li>
                    </Fragment>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={goPartners}
                  className="[align-self:flex-start] border-0 [background:none] [color:var(--accentText,#B4532F)] font-semibold cursor-pointer [padding:4px_0]"
                >
                  Szczegóły API →
                </button>
              </section>
            </div>
          </div>
        </>
      )}
    </>
  );
}
