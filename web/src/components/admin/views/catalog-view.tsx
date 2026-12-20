import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";

export function CatalogView(model: AdminModel) {
  const { v_catalog, ct, openPackage, openService } = model;
  // the view model only exists while this view is open
  if (!ct) return null;
  return (
    <>
      {Boolean(v_catalog) && (
        <>
          <div className="flex flex-col [gap:18px]">
            <div className="flex flex-wrap items-end justify-between [gap:12px]">
              <div>
                <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
                  Katalog usług
                </h1>
                <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
                  {ct.canCreateService
                    ? "Katalog zapisany w bazie API. Dodaj usługę, a następnie opublikuj ją w sklepie."
                    : `Oferta pobrana z API partnerów. Ostatnia synchronizacja: ${ct.sync}.`}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                {ct.canCreateService && (
                  <button
                    type="button"
                    onClick={openService}
                    className="h-[42px] rounded-full border border-[var(--line2)] bg-[var(--surface)] px-5 font-semibold"
                  >
                    Dodaj usługę
                  </button>
                )}
                <button
                  type="button"
                  onClick={openPackage}
                  className="inline-flex items-center [gap:8px] whitespace-nowrap [height:42px] [padding:0_18px] rounded-full border-0 [background:var(--accent,#B4532F)] text-white font-semibold cursor-pointer [box-shadow:0_6px_16px_-8px_rgba(180,83,47,.7)] hover:[background:var(--accentH,#9A4425)]"
                >
                  <span
                    aria-hidden="true"
                    className="[font-size:18px] [line-height:1]"
                  >
                    +
                  </span>
                  Utwórz pakiet
                </button>
              </div>
            </div>
            <div
              role="tablist"
              aria-label="Partner"
              className="flex [gap:4px] [border-bottom:1px_solid_var(--line,#ECE5DA)] overflow-x-auto"
            >
              {(ct.tabs || []).map((t, tIndex) => (
                <Fragment key={tIndex}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={t.active}
                    onClick={t.onClick}
                    className="inline-flex items-center [gap:8px] [height:46px] [padding:0_16px] border-0 [background:none] font-semibold cursor-pointer whitespace-nowrap [margin-bottom:-1px]"
                    style={{ borderBottom: `3px solid ${t.bar}`, color: t.fg }}
                  >
                    <span
                      aria-hidden="true"
                      className="[width:24px] [height:24px] rounded-full flex items-center justify-center [font-size:11px] [font-weight:650]"
                      style={{ background: t.p.bg, color: t.p.fg }}
                    >
                      {t.p.letter}
                    </span>
                    {t.label}
                    <span className="[font-size:12px] [opacity:.7]">
                      {t.count}
                    </span>
                  </button>
                </Fragment>
              ))}
            </div>
            <div role="tabpanel" className="flex flex-col [gap:10px]">
              {(ct.items || []).map((it, itIndex) => (
                <Fragment key={itIndex}>
                  <article className="[background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [padding:16px_18px] flex flex-wrap items-center [gap:14px_20px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))]">
                    <div className="[flex:1_1_320px] min-w-0 flex flex-col [gap:6px]">
                      <div className="flex flex-wrap items-center [gap:8px]">
                        <h3 className="m-0 [font-size:16px] [font-weight:650]">
                          {it.name}
                        </h3>
                        <span className="[font-size:12px] [color:var(--ink3,#687080)] [font-family:'JetBrains_Mono',monospace]">
                          {it.sku}
                        </span>
                      </div>
                      <p className="m-0 [font-size:13px] [color:var(--ink2,#4F5868)] [line-height:1.5] [max-width:640px]">
                        {it.desc}
                      </p>
                      {Boolean(it.isPkg) && (
                        <>
                          <div className="flex flex-wrap [gap:6px] [margin-top:2px]">
                            {(it.parts || []).map((pp, ppIndex) => (
                              <Fragment key={ppIndex}>
                                <span className="inline-flex items-center [gap:6px] [padding:3px_10px_3px_3px] rounded-full [background:var(--surface2,#F5F1EA)] [font-size:12px] font-semibold">
                                  <span
                                    className="[width:20px] [height:20px] rounded-full flex items-center justify-center [font-size:10px] [font-weight:650]"
                                    style={{
                                      background: pp.p.bg,
                                      color: pp.p.fg,
                                    }}
                                  >
                                    {pp.p.letter}
                                  </span>
                                  {pp.name}
                                </span>
                              </Fragment>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                    <dl className="m-0 flex [gap:24px] flex-none">
                      <div>
                        <dt className="[font-size:11px] font-semibold uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]">
                          Cena
                        </dt>
                        <dd className="[margin:4px_0_0] [font-weight:650] [font-size:15px] whitespace-nowrap">
                          {it.price}
                        </dd>
                      </div>
                      <div>
                        <dt className="[font-size:11px] font-semibold uppercase [letter-spacing:.06em] [color:var(--ink3,#687080)]">
                          Ważność
                        </dt>
                        <dd className="[margin:4px_0_0] font-semibold whitespace-nowrap">
                          {it.validity}
                        </dd>
                      </div>
                    </dl>
                    <div className="flex items-center [gap:14px] flex-none">
                      <label className="flex items-center [gap:10px] cursor-pointer [font-size:13px] font-semibold [color:var(--ink2,#4F5868)]">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={it.published}
                          aria-label={it.swAria}
                          onClick={it.onToggle}
                          className="relative [width:44px] [height:26px] rounded-full border-0 cursor-pointer [transition:background_.2s] flex-none"
                          style={{ background: it.swBg }}
                        >
                          <span
                            className="absolute [top:3px] [left:3px] [width:20px] [height:20px] rounded-full bg-white [box-shadow:0_1px_3px_rgba(0,0,0,.25)] [transition:transform_.2s]"
                            style={{ transform: `translateX(${it.swX})` }}
                          ></span>
                        </button>
                        <span className="[min-width:84px]">{it.pubLabel}</span>
                      </label>
                      <button
                        type="button"
                        onClick={it.onEdit}
                        aria-label={it.editAria}
                        className="[height:36px] [padding:0_14px] rounded-full [border:1px_solid_var(--line2,#DDD5C8)] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] font-semibold cursor-pointer whitespace-nowrap hover:[border-color:var(--ink,#1D2A3F)]"
                      >
                        Edytuj
                      </button>
                    </div>
                  </article>
                </Fragment>
              ))}
              {Boolean(ct.empty) && (
                <>
                  <div className="[padding:40px] [border:1.5px_dashed_var(--line2,#DDD5C8)] [border-radius:6px] text-center [color:var(--ink2,#4F5868)]">
                    Brak pozycji. Utwórz pierwszy pakiet z usług partnerów.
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
