import { Asterisk } from "./graphics";

/*
 * Small looping illustrations for offer cards. Flat shapes in the card's
 * tone (--tone / --tone-soft / --tone-ink), animated purely with CSS.
 * Picked by category, refined by keywords in the offer name.
 */

function Lotus() {
  return (
    <svg viewBox="0 0 300 170" className="os os-lotus">
      <g className="os-ripples">
        <ellipse cx="150" cy="128" rx="40" ry="9" />
        <ellipse cx="150" cy="128" rx="40" ry="9" />
        <ellipse cx="150" cy="128" rx="40" ry="9" />
      </g>
      <g className="os-flower">
        <path
          className="os-petal os-p1"
          d="M150 122c-26-6-44-26-46-52 22 4 40 22 46 52Z"
        />
        <path
          className="os-petal os-p2"
          d="M150 122c26-6 44-26 46-52-22 4-40 22-46 52Z"
        />
        <path
          className="os-petal os-p3"
          d="M150 124c-16-16-18-46 0-68 18 22 16 52 0 68Z"
        />
      </g>
      <g className="os-bubbles">
        <circle cx="96" cy="120" r="4" />
        <circle cx="206" cy="112" r="3" />
        <circle cx="120" cy="104" r="2.5" />
        <circle cx="186" cy="124" r="3.5" />
      </g>
    </svg>
  );
}

function Stones() {
  return (
    <svg viewBox="0 0 300 170" className="os os-stones">
      <g className="os-steam">
        <path d="M128 60c-8-10 8-16 0-26s8-16 0-26" />
        <path d="M150 54c-8-10 8-16 0-26s8-16 0-26" />
        <path d="M172 60c-8-10 8-16 0-26s8-16 0-26" />
      </g>
      <ellipse className="os-shadow" cx="150" cy="150" rx="70" ry="7" />
      <g className="os-stack">
        <ellipse className="os-stone os-s1" cx="150" cy="134" rx="58" ry="16" />
        <ellipse className="os-stone os-s2" cx="150" cy="110" rx="44" ry="13" />
        <ellipse className="os-stone os-s3" cx="150" cy="89" rx="31" ry="11" />
        <ellipse className="os-stone os-s4" cx="150" cy="72" rx="18" ry="8" />
      </g>
    </svg>
  );
}

function Candles() {
  return (
    <svg viewBox="0 0 300 170" className="os os-candles">
      <ellipse className="os-shadow" cx="150" cy="150" rx="86" ry="7" />
      {[112, 188].map((x, index) => (
        <g key={x} className={`os-candle os-c${index + 1}`}>
          <circle className="os-glow" cx={x} cy="66" r="26" />
          <rect
            className="os-wax"
            x={x - 18}
            y="84"
            width="36"
            height="62"
            rx="9"
          />
          <rect
            className="os-wick"
            x={x - 1.5}
            y="76"
            width="3"
            height="10"
            rx="1.5"
          />
          <path
            className="os-flame"
            d={`M${x} 50c9 11 9 20 0 28-9-8-9-17 0-28Z`}
          />
        </g>
      ))}
      <path
        className="os-heart"
        d="M150 104c-10-8-16-13-16-20a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 7-6 12-16 20Z"
      />
    </svg>
  );
}

function Workout() {
  return (
    <svg viewBox="0 0 300 170" className="os os-workout">
      <path
        className="os-pulse"
        d="M10 112h70l12-30 16 58 16-74 14 46h20l10-14 10 14h112"
      />
      <ellipse className="os-shadow" cx="150" cy="152" rx="64" ry="6" />
      <g className="os-dumbbell">
        <rect className="os-bar" x="96" y="80" width="108" height="10" rx="5" />
        <rect
          className="os-plate"
          x="84"
          y="58"
          width="20"
          height="54"
          rx="7"
        />
        <rect
          className="os-plate"
          x="196"
          y="58"
          width="20"
          height="54"
          rx="7"
        />
        <rect
          className="os-plate os-plate-s"
          x="70"
          y="68"
          width="14"
          height="34"
          rx="5"
        />
        <rect
          className="os-plate os-plate-s"
          x="216"
          y="68"
          width="14"
          height="34"
          rx="5"
        />
      </g>
    </svg>
  );
}

function Night() {
  return (
    <svg viewBox="0 0 300 170" className="os os-night">
      <path
        className="os-moon"
        d="M226 30a26 26 0 1 0 22 40 22 22 0 1 1-22-40Z"
      />
      <g className="os-twinkle">
        <circle cx="60" cy="34" r="3" />
        <circle cx="104" cy="22" r="2" />
        <circle cx="178" cy="40" r="2.5" />
        <circle cx="270" cy="96" r="2" />
      </g>
      <g className="os-bed">
        <rect
          className="os-frame"
          x="64"
          y="104"
          width="172"
          height="34"
          rx="8"
        />
        <rect className="os-head" x="64" y="74" width="16" height="72" rx="6" />
        <rect
          className="os-pillow"
          x="86"
          y="92"
          width="44"
          height="18"
          rx="9"
        />
        <rect
          className="os-blanket"
          x="120"
          y="96"
          width="116"
          height="20"
          rx="9"
        />
        <rect
          className="os-leg"
          x="226"
          y="134"
          width="10"
          height="14"
          rx="3"
        />
      </g>
      <g className="os-zzz">
        <text x="150" y="80">
          z
        </text>
        <text x="166" y="66">
          z
        </text>
        <text x="184" y="50">
          Z
        </text>
      </g>
    </svg>
  );
}

function Gift() {
  return (
    <div className="os os-gift">
      <svg viewBox="0 0 300 170">
        <ellipse className="os-shadow" cx="150" cy="152" rx="60" ry="6" />
        <rect className="os-box" x="104" y="86" width="92" height="62" rx="9" />
        <rect className="os-ribbon" x="143" y="86" width="14" height="62" />
        <g className="os-lid">
          <rect x="96" y="70" width="108" height="22" rx="8" />
          <rect className="os-ribbon" x="143" y="70" width="14" height="22" />
          <path
            className="os-bow"
            d="M150 70c-14-18-34-12-26-2 6 6 26 2 26 2Zm0 0c14-18 34-12 26-2-6 6-26 2-26 2Z"
          />
        </g>
      </svg>
      <span className="os-pop">
        {[0, 1, 2, 3, 4].map((i) => (
          <Asterisk key={i} style={{ "--i": i }} />
        ))}
      </span>
    </div>
  );
}

export function OfferScene({
  kind,
  name = "",
}: {
  kind?: string;
  name?: string;
}) {
  const n = name.toLowerCase();
  if (kind === "package") return <Gift />;
  if (kind === "hotel") return <Night />;
  if (kind === "fitness") return <Workout />;
  if (n.includes("kamien")) return <Stones />;
  if (n.includes("dwoj") || n.includes("par")) return <Candles />;
  return <Lotus />;
}
