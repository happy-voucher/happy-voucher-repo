import type { AdminModel } from "../chwila-admin";
import { Fragment } from "react";

export function AdminToasts(model: AdminModel) {
  const { toasts } = model;
  return (
    <>
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed [right:16px] [bottom:16px] [z-index:120] flex flex-col [gap:8px] items-end [max-width:calc(100vw_-_32px)] [pointer-events:none]"
      >
        {(toasts || []).map((t, tIndex) => (
          <Fragment key={tIndex}>
            <div
              role="status"
              className="[pointer-events:auto] flex items-start [gap:12px] [width:min(400px,calc(100vw_-_32px))] [padding:14px_14px_14px_16px] [border-radius:6px] [background:var(--toast,#1D2A3F)] text-white [box-shadow:0_20px_40px_-16px_rgba(24,33,48,.5)] [animation:popIn_.25s_cubic-bezier(.2,.7,.2,1)_both]"
            >
              <span
                aria-hidden="true"
                className="flex-none [width:22px] [height:22px] rounded-full text-white flex items-center justify-center [font-size:12px] [font-weight:650] [margin-top:1px]"
                style={{ background: t.dot }}
              >
                {t.icon}
              </span>
              <span className="flex-1 min-w-0 [font-size:14px] [line-height:1.45]">
                <strong className="block">{t.title}</strong>
                <span className="[color:#CFD5DE]">{t.text}</span>
              </span>
              {Boolean(t.actionLabel) && (
                <>
                  <button
                    type="button"
                    onClick={t.onAction}
                    className="flex-none [height:30px] [padding:0_12px] rounded-full [border:1px_solid_rgba(255,255,255,.3)] [background:transparent] text-white font-semibold [font-size:12px] cursor-pointer"
                  >
                    {t.actionLabel}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={t.onClose}
                aria-label="Zamknij powiadomienie"
                className="flex-none [width:28px] [height:28px] rounded-full border-0 [background:transparent] [color:#CFD5DE] [font-size:18px] cursor-pointer"
              >
                ×
              </button>
            </div>
          </Fragment>
        ))}
      </div>
    </>
  );
}
