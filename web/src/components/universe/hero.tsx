import type { LandingModel } from "@/components/experience/view-model";
import { Arrow, Asterisk, GooButton, GooFilter, Icon } from "./graphics";
import { HeroDevices } from "./hero-devices";

// [column, row, delay in s, shows the brand asterisk]
// [column, row, animation delay, shows an asterisk]
const TILES: [number, number, number, boolean?][] = [
  [2, 1, 0, false],
  [6, 2, 2.4, true],
  [11, 1, 1.2, false],
  [14, 3, 3.6, false],
  [19, 2, 0.8, true],
  [23, 1, 4.2, false],
  [1, 6, 3, false],
  [4, 9, 1.8, false],
  [9, 8, 4.8, true],
  [17, 9, 2.1, false],
  [22, 7, 0.4, false],
  [26, 5, 3.3, true],
  [12, 11, 5.4, false],
  [27, 10, 1.5, false],
];

export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="u-hero">
      <div className="u-hero-fx" aria-hidden="true">
        <div className="u-grid-base" />
        <div className="u-grid-spot" />
        <div className="u-grid-tiles">
          {TILES.map(([col, row, delay, star]) => (
            <span
              key={`${col}-${row}`}
              className={star ? "is-star" : undefined}
              style={{ "--c": col, "--r": row, "--d": `${delay}s` }}
            >
              {star && <Asterisk />}
            </span>
          ))}
        </div>
        <Asterisk className="u-hero-star u-hero-star-a" />
        <Asterisk className="u-hero-star u-hero-star-b" />
      </div>
      <div className="u-wrap u-hero-grid">
        <div className="u-hero-copy">
          <p className="u-hero-category">
            <span className="u-dot u-dot-masaz" />
            masaż
            <span className="u-dot u-dot-fitness" />
            fitness
            <span className="u-dot u-dot-hotel" />
            hotel
          </p>
          <h1 id="hero-title">
            <span className="u-line">
              <span>Dobre chwile</span>
            </span>
            <span className="u-line">
              <span>
                warto{" "}
                <span className="u-gradient-text">
                  podarować.
                  <svg
                    className="u-squiggle"
                    viewBox="0 0 300 24"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M3 17C48 7 92 5 138 11s88 12 159-6" />
                  </svg>
                </span>
              </span>
            </span>
          </h1>
          <p className="u-hero-description">
            Trochę spokoju, nowej energii albo czasu tylko dla siebie. Vouchery
            na doświadczenia, do których chce się wracać.
          </p>
          <div className="u-hero-actions">
            <GooButton href="#oferta">
              Wybierz voucher <Arrow />
            </GooButton>
            <a
              href="#sprawdz"
              className="u-button u-button-tonal u-button-lg u-magnetic"
            >
              Mam już voucher <Arrow diagonal={false} />
            </a>
          </div>
          <ul className="u-hero-perks">
            <li>
              <Icon name="check" /> Ty wybierasz prezent
            </li>
            <li>
              <Icon name="check" /> Obdarowany wybiera termin
            </li>
          </ul>
        </div>
        <HeroDevices />
      </div>
      <GooFilter />
    </section>
  );
}

const RIBBON = [
  ["Chwila spokoju", "masaz"],
  ["Masaż", "masaz"],
  ["Nowa energia", "fitness"],
  ["Fitness", "fitness"],
  ["Czas dla siebie", "hotel"],
  ["Hotel", "hotel"],
  ["Razem lepiej", "package"],
  ["Pakiety", "package"],
];

export function TrustBar({
  motionPaused,
  toggleMotion,
}: Pick<LandingModel, "motionPaused" | "toggleMotion">) {
  return (
    <div className="u-ribbon">
      <div className="u-ribbon-window" aria-hidden="true">
        <div className="u-ribbon-track">
          {[0, 1].map((copy) => (
            <div className="u-ribbon-group" key={copy}>
              {RIBBON.map(([text, kind], index) => (
                <span key={text} className="u-ribbon-item">
                  <span className={`u-ribbon-pill u-tone-${kind}`}>
                    <Icon name={kind} />
                    {text}
                  </span>
                  {index % 2 === 1 && <Asterisk className="u-ribbon-star" />}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="u-motion-toggle"
        onClick={toggleMotion}
        aria-label={motionPaused ? "Wznów animacje" : "Wstrzymaj animacje"}
        aria-pressed={motionPaused}
      >
        <Icon name={motionPaused ? "play" : "pause"} />
      </button>
    </div>
  );
}
