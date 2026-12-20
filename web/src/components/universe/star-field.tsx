"use client";

import { useEffect, useState } from "react";
import { Asterisk } from "./graphics";

// Spreads brand asterisks over the whole page at random spots.
// Positions are generated on the client only (no hydration mismatch) and
// kept as fractions of the page height, so they survive content changes.
interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  spin: number;
  reverse: boolean;
  float: number;
  delay: number;
  depth: number;
  faint: boolean;
}

function makeStars(pageHeight: number, wide: boolean): Star[] {
  const count = Math.max(8, Math.round(pageHeight / (wide ? 380 : 520)));
  const band = 1 / count;
  return Array.from({ length: count }, (_, i) => {
    // most stars live in the side margins, some wander behind the content
    const roll = Math.random();
    const x =
      roll < 0.4
        ? 1 + Math.random() * 9
        : roll < 0.8
          ? 90 + Math.random() * 8
          : 12 + Math.random() * 76;
    const size = wide ? 14 + Math.random() * 34 : 12 + Math.random() * 20;
    return {
      id: i,
      x,
      y: (i + 0.15 + Math.random() * 0.7) * band,
      size,
      spin: 8 + Math.random() * 22,
      reverse: Math.random() < 0.4,
      float: 4 + Math.random() * 5,
      delay: -Math.random() * 10,
      depth: 0.04 + Math.random() * 0.12,
      faint: Math.random() < 0.35,
    };
  });
}

export function StarField() {
  const [stars, setStars] = useState<Star[]>([]);

  useEffect(() => {
    const page = document.querySelector(".universe-page");
    if (!page) return;
    setStars(makeStars(page.scrollHeight, window.innerWidth >= 960));
  }, []);

  if (!stars.length) return null;
  return (
    <div className="u-starfield" aria-hidden="true">
      {stars.map((star) => (
        <span
          key={star.id}
          className={star.faint ? "is-faint" : undefined}
          style={{
            left: `${star.x}%`,
            top: `${(star.y * 100).toFixed(2)}%`,
            "--size": `${star.size.toFixed(0)}px`,
            "--spin": `${star.spin.toFixed(1)}s`,
            "--float": `${star.float.toFixed(1)}s`,
            "--delay": `${star.delay.toFixed(1)}s`,
            "--depth": star.depth.toFixed(3),
            "--dir": star.reverse ? "reverse" : "normal",
          }}
        >
          <Asterisk />
        </span>
      ))}
    </div>
  );
}
