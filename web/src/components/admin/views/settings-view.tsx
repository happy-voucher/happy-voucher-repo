import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";
import { ConnectionSettings } from "../connection-settings";

export function SettingsView(model: AdminModel) {
  const { v_settings, set } = model;
  // the view model only exists while this view is open
  if (!set) return null;
  return (
    <>
      {Boolean(v_settings) && (
        <>
          <div className="flex flex-col [gap:18px] [max-width:720px]">
            <div>
              <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
                Ustawienia
              </h1>
              <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
                Parametry rozliczeń i powiadomień.
              </p>
            </div>
            <ConnectionSettings />
            <form
              onSubmit={set.onSave}
              noValidate={true}
              className="[background:var(--surface,#fff)] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [padding:24px] flex flex-col [gap:18px] [box-shadow:var(--shadow,0_1px_2px_rgba(29,42,63,.04),0_8px_24px_-16px_rgba(29,42,63,.16))]"
            >
              <div className="flex flex-col [gap:6px]">
                <label htmlFor="s-comm" className="font-semibold">
                  Prowizja serwisu (%)
                </label>
                <input
                  id="s-comm"
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={set.commission}
                  onChange={set.onCommission}
                  aria-invalid={set.commErrBool}
                  aria-describedby="s-comm-h"
                  className="[width:160px] [height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] outline-none focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                  style={{ border: `1px solid ${set.commBd}` }}
                />
                <span
                  id="s-comm-h"
                  className="[font-size:13px]"
                  style={{
                    color: set.commHelpColor,
                    fontWeight: set.commHelpFw,
                  }}
                >
                  {set.commHelp}
                </span>
              </div>
              <div className="flex flex-col [gap:6px]">
                <label htmlFor="s-mail" className="font-semibold">
                  E-mail do powiadomień operacyjnych
                </label>
                <input
                  id="s-mail"
                  type="email"
                  value={set.email}
                  onChange={set.onEmail}
                  aria-invalid={set.mailErrBool}
                  aria-describedby="s-mail-h"
                  className="[max-width:420px] [height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] outline-none focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                  style={{ border: `1px solid ${set.mailBd}` }}
                />
                {Boolean(set.mailErr) && (
                  <>
                    <span
                      id="s-mail-h"
                      className="[font-size:13px] [color:var(--errFg,#8E2B22)] font-semibold"
                    >
                      {set.mailErr}
                    </span>
                  </>
                )}
              </div>
              <label className="flex [gap:12px] items-start cursor-pointer">
                <input
                  type="checkbox"
                  checked={set.notifyApi}
                  onChange={set.onNotify}
                  className="[width:20px] [height:20px] [margin:1px_0_0] [accent-color:#B4532F] flex-none"
                />
                <span>
                  <span className="block font-semibold">
                    Alarmuj o błędach API partnerów
                  </span>
                  <span className="block [font-size:13px] [color:var(--ink2,#4F5868)] [margin-top:2px]">
                    Wyślemy e-mail, gdy partner nie odpowiada dłużej niż 10
                    minut.
                  </span>
                </span>
              </label>
              <fieldset className="adm-contact-set m-0 flex flex-col [gap:14px] [border:1px_solid_var(--line,#ECE5DA)] [border-radius:6px] [padding:18px]">
                <legend className="font-semibold [padding:0_6px]">
                  Kontakt dla klientów (widoczny na stronie)
                </legend>
                <p className="m-0 [font-size:13px] [color:var(--ink2,#4F5868)]">
                  Te dane trafiają do sekcji „Kontakt” na stronie głównej po
                  zapisaniu. Zostaw puste, żeby je ukryć.
                </p>
                {(set.contactFields || []).map((field) => (
                  <div key={field.id} className="flex flex-col [gap:6px]">
                    <label htmlFor={field.id} className="font-semibold">
                      {field.label}
                    </label>
                    <input
                      id={field.id}
                      type={field.type}
                      value={field.value}
                      placeholder={field.placeholder}
                      onChange={field.onChange}
                      maxLength={field.key === "cHours" ? 80 : 120}
                      aria-invalid={Boolean(field.err)}
                      aria-describedby={`${field.id}-h`}
                      className="[max-width:420px] [height:44px] [border-radius:6px] [background:var(--surface,#fff)] [color:var(--ink,#1D2A3F)] [padding:0_12px] outline-none focus-visible:[box-shadow:0_0_0_3px_var(--ring,rgba(29,42,63,.12))]"
                      style={{
                        border: `1px solid ${field.err ? "var(--errFg,#8E2B22)" : "var(--line2,#DDD5C8)"}`,
                      }}
                    />
                    <span
                      id={`${field.id}-h`}
                      className="[font-size:13px]"
                      style={{
                        color: field.err
                          ? "var(--errFg,#8E2B22)"
                          : "var(--ink3,#687080)",
                        fontWeight: field.err ? 700 : 400,
                      }}
                    >
                      {field.err || field.help}
                    </span>
                  </div>
                ))}
              </fieldset>
              <fieldset className="border-0 m-0 p-0 flex flex-col [gap:8px]">
                <legend className="font-semibold [margin-bottom:8px] p-0">
                  Motyw
                </legend>
                <div className="flex [gap:8px] flex-wrap">
                  {(set.themes || []).map((t, tIndex) => (
                    <Fragment key={tIndex}>
                      <label
                        className="flex items-center [gap:10px] [padding:10px_14px] [border-radius:6px] cursor-pointer font-semibold"
                        style={{ border: `1.5px solid ${t.bd}` }}
                      >
                        <input
                          type="radio"
                          name="theme"
                          checked={t.checked}
                          onChange={t.onSelect}
                          className="[accent-color:#B4532F] [width:18px] [height:18px] m-0"
                        />
                        {t.label}
                      </label>
                    </Fragment>
                  ))}
                </div>
              </fieldset>
              <div className="flex justify-end [border-top:1px_solid_var(--line,#ECE5DA)] [padding-top:16px]">
                <button
                  type="submit"
                  className="[height:44px] [padding:0_22px] rounded-full border-0 [background:var(--accent,#B4532F)] text-white font-semibold cursor-pointer whitespace-nowrap"
                >
                  Zapisz zmiany
                </button>
              </div>
            </form>
          </div>
        </>
      )}
    </>
  );
}
