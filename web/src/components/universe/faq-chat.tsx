"use client";

import type { LandingModel } from "@/components/experience/view-model";
import { useEffect, useRef, useState } from "react";
import { Arrow, Asterisk, Icon } from "./graphics";
import { Reveal } from "./motion";

const TYPING_MS = 900;
const IDLE_MS = 4500; // nobody touched the section for this long → demo starts
const BETWEEN_MS = 5600; // time to read an answer before the next demo click

// FAQ as a help chat: pick a question, it is "sent", the answer is "typed".
// Plain DOM + CSS only — no canvas, so it stays light.
export function Faq({ faqs = [] }: Pick<LandingModel, "faqs">) {
  const [thread, setThread] = useState([0]);
  const [typing, setTyping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const bodyRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [ghost, setGhost] = useState({ x: 0, y: 0, show: false, press: false });
  const [ghostTarget, setGhostTarget] = useState(-1);

  const ask = (index: number, options: { auto?: boolean } = {}) => {
    if (typing) return;
    const instant = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setThread((current) =>
      [...current.filter((i) => i !== index), index].slice(-4),
    );
    // on one-column layouts the chat sits below the list — bring it into view
    // (never during the self-playing demo: it must not hijack the scroll)
    if (!options.auto && window.innerWidth < 960) {
      chatRef.current?.scrollIntoView({
        behavior: instant ? "auto" : "smooth",
        block: "center",
      });
    }
    if (instant) return;
    setTyping(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTyping(false), TYPING_MS);
  };
  const reset = () => {
    clearTimeout(timer.current);
    setTyping(false);
    setThread([]);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  // keep the latest closures for the demo loop below
  const askRef = useRef(ask);
  askRef.current = ask;
  const typingRef = useRef(typing);
  typingRef.current = typing;

  /*
   * Self-playing demo: while the section is on screen and idle, a ghost
   * cursor walks to the next question, presses it and the chat answers.
   * Any hover, click, focus or key press hands control back immediately.
   */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const state: {
      last: number;
      lastAuto: number;
      hover: boolean;
      visible: boolean;
      token: object | null;
      next: number;
    } = {
      last: Date.now(),
      lastAuto: 0,
      hover: false,
      visible: false,
      token: null,
      next: 1,
    };
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = setTimeout(() => {
          timers.delete(id);
          resolve();
        }, ms);
        timers.add(id);
      });

    const stopDemo = () => {
      state.token = null;
      setGhost((g) => (g.show ? { ...g, show: false, press: false } : g));
      setGhostTarget(-1);
    };
    const touch = () => {
      state.last = Date.now();
      state.lastAuto = 0;
      stopDemo();
    };

    const run = async () => {
      const token = {};
      state.token = token;
      const live = () => state.token === token;
      const buttons = root.querySelectorAll<HTMLButtonElement>(
        ".fq-questions button",
      );
      if (!buttons.length) return;
      const index = state.next % buttons.length;
      state.next = index + 1;
      const box = root.getBoundingClientRect();
      const target = buttons[index].getBoundingClientRect();
      const x = target.left - box.left + target.width * 0.6;
      const y = target.top - box.top + target.height * 0.55;

      setGhost((g) =>
        g.show
          ? { ...g, press: false }
          : { x: x + 160, y: y + 120, show: false, press: false },
      );
      await wait(40);
      if (!live()) return;
      setGhost((g) => ({ ...g, show: true }));
      await wait(60);
      if (!live()) return;
      setGhost({ x, y, show: true, press: false });
      await wait(900);
      if (!live()) return;
      setGhostTarget(index);
      await wait(260);
      if (!live()) return;
      setGhost((g) => ({ ...g, press: true }));
      await wait(170);
      if (!live()) return;
      setGhost((g) => ({ ...g, press: false }));
      askRef.current(index, { auto: true });
      await wait(300);
      if (!live()) return;
      setGhostTarget(-1);
      state.lastAuto = Date.now();
      state.token = null;
    };

    const tick = setInterval(() => {
      // on screen = the section covers the middle of the viewport
      const rect = root.getBoundingClientRect();
      const visible =
        rect.top < window.innerHeight * 0.65 &&
        rect.bottom > window.innerHeight * 0.35;
      if (visible !== state.visible) {
        state.visible = visible;
        if (visible) state.last = Date.now();
        else {
          stopDemo();
          state.lastAuto = 0;
        }
      }
      const paused =
        root.closest<HTMLElement>(".universe-page")?.dataset.paused === "true";
      if (paused || reduce.matches || !state.visible || state.hover) return;
      if (state.token || typingRef.current) return;
      const now = Date.now();
      const ready = state.lastAuto
        ? now - state.lastAuto >= BETWEEN_MS
        : now - state.last >= IDLE_MS;
      if (ready) run();
    }, 300);

    const onEnter = () => {
      state.hover = true;
      touch();
    };
    const onLeave = () => {
      state.hover = false;
      state.last = Date.now();
    };
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", touch);
    root.addEventListener("focusin", touch);
    root.addEventListener("keydown", touch);

    return () => {
      clearInterval(tick);
      timers.forEach((id) => clearTimeout(id));
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", touch);
      root.removeEventListener("focusin", touch);
      root.removeEventListener("keydown", touch);
    };
  }, []);
  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTo({ top: body.scrollHeight, behavior: "smooth" });
  }, [thread, typing]);

  const lastIndex = thread.at(-1);

  return (
    <Reveal
      as="section"
      id="faq"
      aria-labelledby="faq-title"
      className="u-wrap u-section"
    >
      <div className="u-section-heading">
        <div>
          <p className="u-mono u-kicker">05 / pytania i odpowiedzi</p>
          <h2 id="faq-title">
            Częste pytania<span className="u-slash">/</span>
          </h2>
        </div>
        <p>
          Kliknij pytanie,
          <br />a odpowiedź pojawi się w czacie.
        </p>
      </div>

      <div className="fq" ref={rootRef} data-demo={ghost.show || undefined}>
        <span
          className="fq-ghost"
          data-show={ghost.show}
          data-press={ghost.press || undefined}
          style={{ transform: `translate(${ghost.x}px, ${ghost.y}px)` }}
          aria-hidden="true"
        >
          <i className="fq-ghost-ring" />
          <svg viewBox="0 0 24 24">
            <path d="M4 2.5 19 13l-6.6 1.3L16 21l-3 1.4-3.5-6.8L4 20Z" />
          </svg>
        </span>
        <div className="fq-questions">
          <p className="fq-hint">Najczęstsze pytania</p>
          <ul>
            {faqs.map((faq, index) => {
              const asked = thread.includes(index);
              return (
                <li key={faq.btnId}>
                  <button
                    type="button"
                    onClick={() => ask(index)}
                    disabled={typing}
                    aria-pressed={index === lastIndex}
                    data-ghost={index === ghostTarget || undefined}
                    aria-controls="fq-log"
                  >
                    <span className="fq-q-icon" aria-hidden="true">
                      <Icon name={asked ? "check" : "faq"} />
                    </span>
                    <span className="fq-q-text">{faq.q}</span>
                    <span className="fq-q-send" aria-hidden="true">
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M4 10h11M11 5l5 5-5 5" />
                      </svg>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <a className="fq-more" href="#sprawdz">
            <span aria-hidden="true">
              <Icon name="ticket" />
            </span>
            <span>
              <b>Masz już voucher?</b>
              <small>Sprawdź jego status i zarezerwuj termin</small>
            </span>
            <Arrow diagonal={false} />
          </a>
        </div>

        <div className="fq-chat" ref={chatRef}>
          <div className="fq-head">
            <span className="fq-avatar" aria-hidden="true">
              <Asterisk />
            </span>
            <div>
              <b>Pomoc Happy-Voucher</b>
              <span>
                <i /> Odpowiedzi na najczęstsze pytania
              </span>
            </div>
            {thread.length > 0 && (
              <button type="button" className="fq-reset" onClick={reset}>
                Wyczyść
              </button>
            )}
          </div>

          <div
            className="fq-body"
            id="fq-log"
            ref={bodyRef}
            role="log"
            aria-live="polite"
            aria-busy={typing}
          >
            <div className="fq-msg fq-bot">
              Cześć! Wybierz pytanie z listy, a od razu odpowiem.
            </div>
            {thread.map((index, position) => {
              const faq = faqs[index];
              if (!faq) return null;
              const pending = typing && position === thread.length - 1;
              return (
                <div className="fq-pair" key={`${index}-${position}`}>
                  <div className="fq-msg fq-me">{faq.q}</div>
                  {pending ? (
                    <div
                      className="fq-msg fq-bot fq-typing"
                      aria-label="Piszę odpowiedź"
                    >
                      <i />
                      <i />
                      <i />
                    </div>
                  ) : (
                    <div className="fq-msg fq-bot">{faq.a}</div>
                  )}
                </div>
              );
            })}
            {thread.length === 0 && (
              <p className="fq-empty">
                Rozmowa wyczyszczona. Wybierz pytanie z listy.
              </p>
            )}
          </div>

          <div className="fq-compose" aria-hidden="true">
            <span>
              {typing
                ? "Piszę odpowiedź…"
                : ghost.show
                  ? "Pokazuję przykładowe pytania — kliknij, aby przejąć"
                  : "Wybierz pytanie z listy obok"}
            </span>
            <i>
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 16V4M5 9l5-5 5 5" />
              </svg>
            </i>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
