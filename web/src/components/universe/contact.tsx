"use client";

import type { LandingModel } from "@/components/experience/view-model";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import type { AppError } from "@/lib/errors";
import Link from "next/link";
import { Reveal } from "./motion";
import { Arrow, Asterisk, Icon } from "./graphics";
import {
  CONTACT_TOPICS,
  sendContactMessage,
  validateContactMessage,
} from "@/lib/contact-messages";

const SEND_MS = 1700; // envelope animation: letter in → flap → fly away
const COOLDOWN_MS = 60_000;
const COOLDOWN_KEY = "hv-contact-last";
type FormValues = {
  name: string;
  email: string;
  topic: string;
  message: string;
  website: string; // honeypot
};
type FormState = "idle" | "typing" | "sending" | "sent" | "error";
const EMPTY: FormValues = {
  name: "",
  email: "",
  topic: "voucher",
  message: "",
  website: "",
};

/*
 * Contact section: a real form on the right, an envelope on the left that
 * follows the form (opens while you type, swallows the letter and flies off
 * when you send). Contact details come from the panel settings, or from the
 * partner API's /catalog in API mode.
 */
export function Contact({ contact }: Pick<LandingModel, "contact">) {
  const text = (value: unknown) =>
    typeof value === "string" ? value.trim() : "";
  const email = text(contact?.email);
  const phone = text(contact?.phone);
  const hours = text(contact?.hours);

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [state, setState] = useState<FormState>("idle");
  const [notice, setNotice] = useState("");
  const firstField = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const update =
    (key: keyof FormValues) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setForm((previous) => ({ ...previous, [key]: value }));
      setErrors((previous) => ({ ...previous, [key]: undefined }));
      if (state === "idle" || state === "error") setState("typing");
    };

  const startWriting = () => {
    firstField.current?.focus({ preventScroll: true });
    firstField.current
      ?.closest(".ct-form-card")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    setState((current) => (current === "idle" ? "typing" : current));
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state === "sending") return;
    const { errors: found } = validateContactMessage(form);
    if (Object.keys(found).length) {
      setErrors(found);
      setState("error");
      setNotice("Popraw zaznaczone pola.");
      document.getElementById(`ct-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    let last = 0;
    try {
      last = Number(localStorage.getItem(COOLDOWN_KEY)) || 0;
    } catch {
      /* storage blocked */
    }
    if (Date.now() - last < COOLDOWN_MS) {
      setState("error");
      setNotice(
        "Wiadomość została już wysłana. Kolejną możesz wysłać za minutę.",
      );
      return;
    }
    setNotice("");
    setState("sending");
    const pause = new Promise((resolve) => setTimeout(resolve, SEND_MS));
    try {
      // Bots fill the hidden "website" field: pretend success, store nothing.
      if (!form.website) await sendContactMessage(form);
      await pause;
      try {
        localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      } catch {
        /* storage blocked */
      }
      setState("sent");
    } catch (error) {
      await pause;
      const failure = error as AppError;
      if (failure.fields) setErrors(failure.fields);
      setState("error");
      setNotice(
        failure.fields
          ? "Popraw zaznaczone pola."
          : failure.code === "rate-limited"
            ? failure.message
            : "Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę.",
      );
    }
  }

  const reset = () => {
    setForm(EMPTY);
    setErrors({});
    setNotice("");
    setState("idle");
    timer.current = setTimeout(() => firstField.current?.focus(), 50);
  };

  const fill = Math.min(form.message.trim().length / 160, 1);
  const lines = [0, 1, 2].map((i) => Math.max(0, Math.min(1, fill * 3 - i)));
  const from = form.name.trim().slice(0, 18);

  return (
    <Reveal
      as="section"
      id="kontakt"
      aria-labelledby="kontakt-title"
      className="u-wrap u-section ct"
    >
      <div className="u-section-heading">
        <div>
          <p className="u-mono u-kicker">07 / kontakt</p>
          <h2 id="kontakt-title">
            Skontaktuj się z nami<span className="u-slash">/</span>
          </h2>
        </div>
        <p>
          Pytanie o voucher, rezerwację
          <br />
          albo zamówienie dla firmy? Napisz.
        </p>
      </div>

      <div className="ct-grid">
        <div className="ct-stage" data-state={state}>
          <EnvelopeScene from={from} lines={lines} topic={form.topic} />
          <div className="ct-stage-copy">
            <p className="ct-stage-title" aria-live="polite">
              {state === "sent" ? (
                <>
                  Dzięki, list
                  <br />
                  już do nas leci.
                </>
              ) : state === "sending" ? (
                <>
                  Pakujemy
                  <br />
                  Twoją wiadomość…
                </>
              ) : (
                <>
                  Masz pytanie?
                  <br />
                  Chętnie pomożemy.
                </>
              )}
            </p>
            {state !== "sent" && (
              <button
                type="button"
                className="u-button u-button-light u-magnetic ct-stage-cta"
                onClick={startWriting}
              >
                Napisz wiadomość <Arrow />
              </button>
            )}
          </div>
          {(email || phone || hours) && (
            <ul className="ct-direct" aria-label="Kontakt bezpośredni">
              {email && (
                <li>
                  <a href={`mailto:${email}`}>
                    <Icon name="mail" />
                    {email}
                  </a>
                </li>
              )}
              {phone && (
                <li>
                  <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>
                    <Icon name="phone" />
                    {phone}
                  </a>
                </li>
              )}
              {hours && (
                <li>
                  <span>
                    <Icon name="clock" />
                    {hours}
                  </span>
                </li>
              )}
            </ul>
          )}
          <Asterisk className="ct-stage-star" />
        </div>

        <div className="ct-form-card" data-state={state}>
          {state === "sent" ? (
            <div className="ct-done" role="status">
              <span className="ct-done-badge" aria-hidden="true">
                <svg viewBox="0 0 52 52">
                  <circle cx="26" cy="26" r="24" />
                  <path d="m15 27 7.5 7.5L38 19" />
                </svg>
              </span>
              <h3>Wiadomość wysłana</h3>
              <p>
                Odpowiemy na adres <b>{form.email.trim()}</b>, zwykle w ciągu
                jednego dnia roboczego.
              </p>
              <button type="button" className="ct-again" onClick={reset}>
                Napisz kolejną
              </button>
            </div>
          ) : (
            <form className="ct-form" onSubmit={submit} noValidate>
              <div className="ct-row">
                <Field id="ct-name" label="Imię" error={errors.name}>
                  <input
                    id="ct-name"
                    ref={firstField}
                    autoComplete="given-name"
                    maxLength={80}
                    value={form.name}
                    onChange={update("name")}
                    onFocus={() => state === "idle" && setState("typing")}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "ct-name-e" : undefined}
                  />
                </Field>
                <Field id="ct-email" label="E-mail" error={errors.email}>
                  <input
                    id="ct-email"
                    type="email"
                    autoComplete="email"
                    maxLength={120}
                    value={form.email}
                    onChange={update("email")}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "ct-email-e" : undefined}
                  />
                </Field>
              </div>

              <fieldset className="ct-topics">
                <legend>Temat</legend>
                <div>
                  {CONTACT_TOPICS.map(([id, label]) => (
                    <label key={id} data-on={form.topic === id || undefined}>
                      <input
                        type="radio"
                        name="ct-topic"
                        value={id}
                        checked={form.topic === id}
                        onChange={update("topic")}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <Field
                id="ct-message"
                label="Wiadomość"
                error={errors.message}
                extra={
                  <span className="ct-count" aria-hidden="true">
                    {form.message.length}/2000
                  </span>
                }
              >
                <textarea
                  id="ct-message"
                  rows={5}
                  maxLength={2000}
                  value={form.message}
                  onChange={update("message")}
                  placeholder="Np. czy mogę przedłużyć ważność vouchera?"
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "ct-message-e" : undefined}
                />
              </Field>

              {/* honeypot: hidden from people, tempting for bots */}
              <div className="ct-hp" aria-hidden="true">
                <label htmlFor="ct-website">Strona www</label>
                <input
                  id="ct-website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={update("website")}
                />
              </div>

              <div className="ct-actions">
                <p className="ct-legal">
                  Dane wykorzystamy tylko do odpowiedzi. Szczegóły w{" "}
                  <Link href="/polityka-prywatnosci">polityce prywatności</Link>
                  .
                </p>
                <button
                  type="submit"
                  className="u-button ct-send"
                  data-busy={state === "sending" || undefined}
                  disabled={state === "sending"}
                >
                  <span>{state === "sending" ? "Wysyłanie" : "Wyślij"}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 12 20 4l-4 16-4-6-8-2Z" />
                    <path d="m12 14 8-10" />
                  </svg>
                </button>
              </div>
              {notice && (
                <p className="ct-notice" role="alert">
                  {notice}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </Reveal>
  );
}

function Field({
  id,
  label,
  error,
  extra,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  extra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="ct-field" data-error={error ? true : undefined}>
      <span className="ct-field-top">
        <label htmlFor={id}>{label}</label>
        {extra}
      </span>
      {children}
      {error && (
        <span id={`${id}-e`} className="ct-error">
          {error}
        </span>
      )}
    </div>
  );
}

// Envelope + letter. The letter shows who writes and fills its lines as the
// message grows; the stage's data-state drives every animation in CSS.
function EnvelopeScene({
  from,
  lines,
  topic,
}: {
  from: string;
  lines: number[];
  topic: string;
}) {
  const topicLabel =
    CONTACT_TOPICS.find(([id]) => id === topic)?.[1] || "Wiadomość";
  return (
    <svg className="ct-scene" viewBox="0 0 320 240" aria-hidden="true">
      <g className="ct-orbit">
        <circle cx="160" cy="132" r="104" />
      </g>
      <g className="ct-dots">
        {[
          [40, 52],
          [282, 66],
          [262, 196],
          [54, 186],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" style={{ "--i": i }} />
        ))}
      </g>
      <g className="ct-trail">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            d={`M${150 - i * 26} ${150 + i * 18} l-26 12`}
            style={{ "--i": i }}
          />
        ))}
      </g>

      <g className="ct-env">
        <g className="ct-float">
          <path
            d="M84 112 H236 Q250 112 250 124 L160 56 L70 124 Q70 112 84 112 Z"
            className="ct-flap ct-flap--back"
          />
          <rect
            x="70"
            y="112"
            width="180"
            height="104"
            rx="14"
            className="ct-env-back"
          />

          <g className="ct-letter">
            <rect
              x="88"
              y="66"
              width="144"
              height="92"
              rx="12"
              className="ct-v-body"
            />
            <text x="102" y="86" className="ct-l-from">
              Od: {from || "…"}
            </text>
            <text x="102" y="100" className="ct-l-topic">
              {topicLabel}
            </text>
            {lines.map((value, i) => (
              <rect
                key={i}
                x="102"
                y={110 + i * 11}
                width={i === 2 ? 64 : 96}
                height="5"
                rx="2.5"
                className="ct-l-line"
                style={{ transform: `scaleX(${0.08 + value * 0.92})` }}
              />
            ))}
            <g transform="translate(212 90)">
              <g className="ct-v-stamp">
                <circle r="11" />
                <path d="M0-6v12M-5.2-3l10.4 6M-5.2 3l10.4-6" />
              </g>
            </g>
          </g>

          <path
            d="M70 126 L160 180 L250 126 V202 a14 14 0 0 1 -14 14 H84 a14 14 0 0 1 -14 -14 Z"
            className="ct-env-front"
          />
          <path
            d="M72 208 L138 164 M248 208 L182 164"
            className="ct-env-fold"
          />
          <path
            d="M84 112 H236 Q250 112 250 124 L160 176 L70 124 Q70 112 84 112 Z"
            className="ct-flap ct-flap--front"
          />
          <g className="ct-seal" transform="translate(160 172)">
            <g className="ct-seal-in">
              <circle r="15" />
              <path d="m-6.5 0.5 4.5 4.5 9-9.5" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
