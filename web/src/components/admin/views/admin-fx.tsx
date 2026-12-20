"use client";

import { useEffect, useRef, useState } from "react";
import { Asterisk } from "../../universe/graphics";

/*
 * Looping "GIF" for the dashboard greeting: vouchers ride a belt, a stamp
 * with the brand asterisk approves each one, a mini chart keeps growing.
 * Pure SVG + CSS, colours from the panel theme tokens.
 */
export function AdminScene() {
  const tickets = [
    ["var(--aC,#7d68c9)", 0],
    ["var(--bC,#d27a52)", -2],
    ["var(--cC,#4a7fd1)", -4],
  ];
  return (
    <svg className="adm-scene" viewBox="0 0 340 170" aria-hidden="true">
      {/* mini chart */}
      <g className="adm-chart">
        {[18, 30, 24, 40, 52].map((h, i) => (
          <rect
            key={i}
            x={22 + i * 15}
            y={70 - h}
            width="10"
            height={h}
            rx="3"
            style={{ "--i": i }}
          />
        ))}
        <path className="adm-trend" d="M20 52 36 44 52 48 68 32 84 20 100 12" />
      </g>

      {/* stamp */}
      <g className="adm-stamp">
        <rect
          x="160"
          y="0"
          width="8"
          height="60"
          rx="4"
          className="adm-stamp-arm"
        />
        <rect
          x="146"
          y="56"
          width="36"
          height="16"
          rx="6"
          className="adm-stamp-head"
        />
      </g>
      <g className="adm-sparks">
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx="164" cy="104" r="3" style={{ "--i": i }} />
        ))}
      </g>

      {/* belt */}
      <rect x="0" y="134" width="340" height="10" rx="5" className="adm-belt" />
      <g className="adm-rollers">
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={20 + i * 38} cy="139" r="3" />
        ))}
      </g>

      {/* tickets */}
      {tickets.map(([color, delay], index) => (
        <g
          key={index}
          className="adm-ticket"
          style={{ "--c": color, "--d": `${delay}s` }}
        >
          <rect
            x="0"
            y="94"
            width="74"
            height="40"
            rx="8"
            className="adm-ticket-body"
          />
          <line x1="54" y1="98" x2="54" y2="130" className="adm-ticket-perf" />
          <rect
            x="8"
            y="104"
            width="30"
            height="5"
            rx="2.5"
            className="adm-ticket-line"
          />
          <rect
            x="8"
            y="115"
            width="20"
            height="5"
            rx="2.5"
            className="adm-ticket-line"
          />
          <g className="adm-ticket-ok">
            <circle cx="64" cy="114" r="9" />
            <path d="m59.5 114 3 3 5.5-6" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export function SceneStar() {
  return <Asterisk className="adm-hello-star" />;
}

/*
 * Counts a KPI value up from 0 (or from its previous value) — keeps the
 * text that follows the number, e.g. "1080 zł". Non-integer values and
 * reduced motion render as they are.
 */
export function CountUp({ value }: { value: string | number }) {
  const text = String(value ?? "");
  const match = text.match(/^(\d+(?:[\s\u00a0]\d{3})*)(.*)$/);
  const target = match ? Number(match[1].replace(/[\s\u00a0]/g, "")) : NaN;
  const suffix = match ? match[2] : "";
  const [shown, setShown] = useState(Number.isFinite(target) ? 0 : null);
  const from = useRef(0);

  useEffect(() => {
    if (!Number.isFinite(target)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const begin = from.current;
    const duration = 900;
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(begin + (target - begin) * eased));
      if (t < 1) frame = requestAnimationFrame(step);
      else from.current = target;
    };
    frame = requestAnimationFrame(step);
    // if the browser throttles frames, still land on the real number
    const fallback = setTimeout(() => {
      setShown(target);
      from.current = target;
    }, duration + 400);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(fallback);
    };
  }, [target]);

  if (!Number.isFinite(target)) return text;
  const formatted = (shown ?? target)
    .toLocaleString("pl-PL")
    .replace(/\u00a0/g, " ");
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {formatted}
        {suffix}
      </span>
    </>
  );
}
