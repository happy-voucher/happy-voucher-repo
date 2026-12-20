import type { LandingModel } from "@/components/experience/view-model";
import { Reveal } from "./motion";
import { Arrow, Asterisk, Icon } from "./graphics";

const CATEGORY: Record<string, string> = {
  masaz: "Masaż",
  fitness: "Fitness",
  hotel: "Hotel",
};

// Partner cards; "Zobacz vouchery" filters the offer to that category.
export function Partners({
  partners = [],
  chips = [],
}: Pick<LandingModel, "partners" | "chips">) {
  const showOffers = (id: string) => {
    chips.find((chip) => chip.label === CATEGORY[id])?.onClick();
    document.getElementById("oferta")?.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <Reveal
      as="section"
      id="partnerzy"
      aria-labelledby="partnerzy-title"
      className="u-wrap u-section pt"
    >
      <div className="u-section-heading">
        <div>
          <p className="u-mono u-kicker">06 / partnerzy</p>
          <h2 id="partnerzy-title">
            Gdzie zrealizujesz voucher<span className="u-slash">/</span>
          </h2>
        </div>
        <p>
          Sprawdzone miejsca,
          <br />z którymi współpracujemy.
        </p>
      </div>
      <ul className="pt-list">
        {partners.map((partner) => (
          <li key={partner.id} className={`pt-card u-tone-${partner.id}`}>
            <div className="pt-cover" aria-hidden="true">
              <span className="pt-icon">
                <Icon name={partner.id} />
              </span>
              <Asterisk className="pt-star" />
              <span className="pt-chip">
                {CATEGORY[partner.id] || "Partner"}
              </span>
            </div>
            <div className="pt-body">
              <h3>{partner.name}</h3>
              {partner.tagline && <p>{partner.tagline}</p>}
              <dl>
                {partner.address && (
                  <div>
                    <dt>
                      <Icon name="pin" />
                      <span className="sr-only">Adres</span>
                    </dt>
                    <dd>{partner.address}</dd>
                  </div>
                )}
                {partner.hours && (
                  <div>
                    <dt>
                      <Icon name="clock" />
                      <span className="sr-only">Godziny</span>
                    </dt>
                    <dd>{partner.hours}</dd>
                  </div>
                )}
              </dl>
              <button
                type="button"
                className="pt-link"
                onClick={() => showOffers(partner.id)}
              >
                Zobacz vouchery
                <Arrow diagonal={false} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
