import { Asterisk, Icon } from "./graphics";
import { Reveal } from "./motion";

const STEPS = [
  {
    icon: "offer",
    tone: "hotel",
    who: "Ty",
    title: "Wybierz",
    text: "Masaż, trening, nocleg, a może pakiet? Znajdź doświadczenie dla siebie lub kogoś bliskiego.",
  },
  {
    icon: "package",
    tone: "masaz",
    who: "Ty",
    title: "Podaruj",
    text: "Voucher ma swój indywidualny kod. Możesz dodać imię odbiorcy i kilka słów od siebie.",
  },
  {
    icon: "calendar",
    tone: "fitness",
    who: "Obdarowany",
    title: "Zarezerwuj",
    text: "Wpisuje kod, sprawdza dostępne usługi i wybiera dogodny termin.",
  },
];

// Three steps joined by a dashed route an asterisk travels along.
export function HowItWorks() {
  return (
    <Reveal
      as="section"
      id="jak-to-dziala"
      aria-labelledby="jak-title"
      className="u-wrap u-section"
    >
      <div className="u-section-heading">
        <div>
          <p className="u-mono u-kicker">03 / jak to działa</p>
          <h2 id="jak-title">
            Trzy proste kroki<span className="u-slash">/</span>
          </h2>
        </div>
        <p>
          Ty wybierasz i dajesz prezent.
          <br />
          Obdarowany wybiera termin.
        </p>
      </div>

      <div className="st">
        <span className="st-route" aria-hidden="true">
          <Asterisk />
        </span>
        <div className="st-pins" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <ol className="st-list">
          {STEPS.map((step, index) => (
            <li key={step.title} className={`u-tone-${step.tone}`}>
              <div className="st-top">
                <span className="st-icon" aria-hidden="true">
                  <Icon name={step.icon} />
                </span>
                <span
                  className={`st-who${step.who === "Ty" ? "" : " is-them"}`}
                >
                  {step.who}
                </span>
              </div>
              <span className="st-num" aria-hidden="true">
                0{index + 1}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </Reveal>
  );
}
