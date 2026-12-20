import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";

export function PartnersView(model: AdminModel) {
  const { v_partners, pt } = model;
  // the view model only exists while this view is open
  if (!pt) return null;
  return (
    <>
      {Boolean(v_partners) && (
        <>
          <div className="flex flex-col [gap:18px]">
            <div>
              <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
                Partnerzy i API
              </h1>
              <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
                Połączenia z systemami rezerwacji partnerów.
              </p>
            </div>
            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))] [gap:16px] items-start">
              {(pt.cards || []).map((c, cIndex) => (
                <Fragment key={cIndex}>
                  <article className="[background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))] overflow-hidden flex flex-col">
                    <div className="[padding:20px] flex flex-col [gap:14px]">
                      <div className="flex items-center [gap:14px]">
                        <span
                          aria-hidden="true"
                          className="flex-none [width:48px] [height:48px] [border-radius:6px] flex items-center justify-center [font-weight:650] [font-size:20px]"
                          style={{ background: c.p.bg, color: c.p.fg }}
                        >
                          {c.p.letter}
                        </span>
                        <div className="flex-1 min-w-0">
                          <h2 className="m-0 [font-size:17px] [font-weight:650]">
                            {c.name}
                          </h2>
                          <div className="[font-size:13px] [color:var(--ink2,#4F5868)] [margin-top:2px]">
                            {c.type} · {c.address}
                          </div>
                        </div>
                        <span
                          className="flex-none inline-flex items-center [gap:6px] [padding:5px_11px] rounded-full [font-size:12px] font-semibold"
                          style={{ background: c.badge.bg, color: c.badge.fg }}
                        >
                          <span className="[width:7px] [height:7px] rounded-full [background:currentColor]"></span>
                          {c.badge.label}
                        </span>
                      </div>
                      <div className="flex flex-col [gap:6px]">
                        <span className="[font-size:11px] font-semibold uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]">
                          Adres API
                        </span>
                        <code className="block [padding:10px_12px] [border-radius:6px] [background:var(--surface2,#F5F1EA)] [font:500_12.5px/1.4_'JetBrains_Mono',monospace] [word-break:break-all]">
                          {c.apiUrl}
                        </code>
                      </div>
                      <dl className="m-0 grid [grid-template-columns:repeat(3,minmax(0,1fr))] [gap:10px]">
                        <div>
                          <dt className="[font-size:11px] font-semibold uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]">
                            Ostatnia odpowiedź
                          </dt>
                          <dd className="[margin:4px_0_0] font-semibold">
                            {c.last}
                          </dd>
                        </div>
                        <div>
                          <dt className="[font-size:11px] font-semibold uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]">
                            Opóźnienie
                          </dt>
                          <dd
                            className="[margin:4px_0_0] font-semibold"
                            style={{ color: c.latColor }}
                          >
                            {c.latency}
                          </dd>
                        </div>
                        <div>
                          <dt className="[font-size:11px] font-semibold uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]">
                            Błędy 24h
                          </dt>
                          <dd className="[margin:4px_0_0] font-semibold">
                            {c.err24}
                          </dd>
                        </div>
                      </dl>
                      <div className="flex flex-wrap items-center [gap:12px]">
                        <button
                          type="button"
                          onClick={c.onTest}
                          disabled={c.busy}
                          className="inline-flex items-center [gap:8px] whitespace-nowrap [height:40px] [padding:0_16px] rounded-full border-0 [background:var(--ink,#1D2A3F)] [color:var(--bg,#FAF7F2)] font-semibold cursor-pointer"
                        >
                          {Boolean(c.busy) && (
                            <>
                              <span
                                aria-hidden="true"
                                className="[width:14px] [height:14px] rounded-full [border:2px_solid_rgba(255,255,255,.35)] [border-top-color:var(--bg,#FAF7F2)] [animation:spin_.8s_linear_infinite]"
                              ></span>
                            </>
                          )}
                          {c.testLabel}
                        </button>
                        {Boolean(c.testResult) && (
                          <>
                            <span
                              role="status"
                              className="[font-size:13px] font-semibold"
                              style={{ color: c.testColor }}
                            >
                              {c.testResult}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="[border-top:1px_solid_var(--line,#ECE5DA)] [padding:14px_20px_18px] flex flex-col [gap:8px] [background:var(--surface2,#F5F1EA)]">
                      <h3 className="m-0 [font-size:13px] [font-weight:650]">
                        Dziennik ostatnich błędów
                      </h3>
                      {Boolean(c.noErrors) && (
                        <>
                          <p className="m-0 [font-size:13px] [color:var(--ink2,#4F5868)]">
                            Brak błędów w ostatnich 7 dniach.
                          </p>
                        </>
                      )}
                      <ul className="list-none m-0 p-0 flex flex-col [gap:6px]">
                        {(c.errors || []).map((e, eIndex) => (
                          <Fragment key={eIndex}>
                            <li className="grid [grid-template-columns:auto_1fr] [gap:2px_10px] [padding:8px_10px] [border-radius:6px] [background:var(--surface,#fff)] [font-size:12px]">
                              <span className="[font:600_12px/1.4_'JetBrains_Mono',monospace] [color:var(--errFg,#8E2B22)]">
                                {e.code}
                              </span>
                              <span className="font-semibold min-w-0">
                                {e.msg}
                              </span>
                              <span className="[color:var(--ink3,#687080)] whitespace-nowrap">
                                {e.when}
                              </span>
                              <span className="[font-family:'JetBrains_Mono',monospace] [color:var(--ink3,#687080)] min-w-0 overflow-hidden [text-overflow:ellipsis] whitespace-nowrap">
                                {e.endpoint}
                              </span>
                            </li>
                          </Fragment>
                        ))}
                      </ul>
                    </div>
                  </article>
                </Fragment>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
