import type { LandingModel } from "@/components/experience/view-model";
import { Arrow, Asterisk, Icon } from "./graphics";
import { Reveal } from "./motion";
import { OfferScene } from "./offer-scenes";
import { SortMenu } from "./sort-menu";

export function Catalog(model: LandingModel) {
  const {
    chips,
    query,
    onQuery,
    sort,
    onSort,
    catalogLive,
    catLoading,
    catError,
    retryCatalog,
    catEmpty,
    emptyText,
    clearFilters,
    catReady,
    cards,
  } = model;
  return (
    <Reveal
      as="section"
      id="oferta"
      aria-labelledby="oferta-title"
      className="u-catalog u-wrap u-section"
    >
      <div className="u-section-heading">
        <div>
          <p className="u-mono u-kicker">01 / oferta</p>
          <h2 id="oferta-title">
            Masaż, trening, hotel<span className="u-slash">/</span>
          </h2>
        </div>
        <p>
          Na prezent. Na wspólny weekend.
          <br />
          Albo po prostu dla siebie.
        </p>
      </div>
      <div className="u-catalog-toolbar">
        <div
          role="group"
          aria-label="Filtruj według kategorii"
          className="u-filters"
        >
          {chips.map((chip) => (
            <button
              type="button"
              key={chip.label}
              aria-pressed={chip.active}
              onClick={chip.onClick}
            >
              {chip.label}
              <span>{chip.count}</span>
            </button>
          ))}
        </div>
        <div className="u-catalog-tools">
          <label className="u-search">
            <span className="sr-only">Szukaj vouchera</span>
            <Icon name="search" />
            <input
              type="search"
              placeholder="Szukaj doświadczenia"
              value={query}
              onChange={onQuery}
            />
          </label>
          <SortMenu value={sort} onSort={onSort} />
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {catalogLive}
      </p>
      {catLoading && (
        <div
          className="u-offer-grid"
          aria-busy="true"
          aria-label="Wczytywanie oferty"
        >
          {[1, 2, 3].map((key) => (
            <div className="u-offer-skeleton" key={key}>
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      )}
      {catError && (
        <div className="u-empty" role="alert">
          <h3>Nie udało się wczytać oferty</h3>
          <p>Sprawdź połączenie i spróbuj jeszcze raz.</p>
          <button className="u-button" type="button" onClick={retryCatalog}>
            Spróbuj ponownie <Arrow />
          </button>
        </div>
      )}
      {catEmpty && (
        <div className="u-empty">
          <h3>Nic tu nie znaleźliśmy.</h3>
          <p>{emptyText}</p>
          <button
            className="u-button u-button-outline"
            type="button"
            onClick={clearFilters}
          >
            Wyczyść filtry <Arrow diagonal={false} />
          </button>
        </div>
      )}
      {catReady && (
        <div
          className="u-offer-grid to-grid u-animate-in"
          key={`${chips.find((chip) => chip.active)?.label}|${sort}|${query}`}
        >
          {cards.map((card) => (
            <article className={`to u-offer-${card.kind} u-tilt`} key={card.id}>
              <div className="to-card">
                <div className="to-scene" aria-hidden="true">
                  <OfferScene kind={card.kind} name={card.name} />
                </div>
                <div className="to-tags">
                  <span className="to-badge">
                    <Icon name={card.kind} />
                    {card.badgeLabel}
                  </span>
                  <span className="to-duration">{card.duration}</span>
                </div>
                <div className="to-perf" aria-hidden="true" />
                <div className="to-body">
                  <p className="to-partner">{card.partnerName}</p>
                  <h3>{card.name}</h3>
                  <p className="to-desc">{card.description}</p>
                  <ul className="to-includes">
                    {(card.includes || []).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="to-foot">
                  <div className="to-price">
                    <small>{card.validityLabel}</small>
                    <span>
                      <b>{card.priceLabel}</b>
                      {card.oldPriceLabel && <del>{card.oldPriceLabel}</del>}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="to-buy"
                    onClick={card.onBuy}
                    aria-label={card.buyAria}
                  >
                    <span>Kup voucher</span>
                    <Arrow />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </Reveal>
  );
}

const FAN = [
  ["masaz", "Masaż", "Masaż relaksacyjny"],
  ["hotel", "Hotel", "Noc w hotelu"],
  ["fitness", "Trening", "Trening personalny"],
];

const PACKAGE_FACTS = [
  ["ticket", "Jeden kod", "na wszystkie usługi z pakietu"],
  ["calendar", "Osobne terminy", "każdą usługę rezerwujesz oddzielnie"],
  ["check", "12 miesięcy", "na wykorzystanie całego pakietu"],
];

export function Packages({
  catLoading,
  catError,
  retryCatalog,
  catLoaded,
  packages,
}: Pick<
  LandingModel,
  "catLoading" | "catError" | "retryCatalog" | "catLoaded" | "packages"
>) {
  const hasPackages = catLoaded && packages.length > 0;
  return (
    <Reveal
      as="section"
      id="pakiety"
      aria-labelledby="pakiety-title"
      className="u-packages"
    >
      <div className="u-wrap u-section">
        <div className="u-section-heading">
          <div>
            <p className="u-mono u-kicker">02 / pakiety</p>
            <h2 id="pakiety-title">
              Razem jeszcze lepiej<span className="u-slash">/</span>
            </h2>
          </div>
          <p>
            Kilka usług w jednym voucherze.
            <br />
            Każdą usługę rezerwujesz osobno.
          </p>
        </div>

        <div className="pk">
          <div className="pk-fan" aria-hidden="true">
            {FAN.map(([kind, label, name], index) => (
              <div
                key={kind}
                className={`pk-ticket u-offer-${kind}`}
                style={{ "--i": index }}
              >
                <div className="pk-tcard">
                  <div className="pk-scene">
                    <OfferScene kind={kind} name={name} />
                  </div>
                  <div className="pk-label">
                    <i>
                      <Icon name={kind} />
                    </i>
                    <b>{label}</b>
                  </div>
                </div>
              </div>
            ))}
            <div className="pk-code">
              <Asterisk />
              <span>1 kod</span>
              <code>CHW-••••-••••</code>
            </div>
          </div>
          <div className="pk-copy">
            <h3>Jeden kod, kilka usług</h3>
            <p>
              Pakiet łączy usługi różnych partnerów w jednym prezencie.
              Obdarowana osoba dostaje jeden kod i sama decyduje, kiedy z czego
              skorzysta.
            </p>
            <ul className="pk-facts">
              {PACKAGE_FACTS.map(([icon, title, text]) => (
                <li key={title}>
                  <i aria-hidden="true">
                    <Icon name={icon} />
                  </i>
                  <div>
                    <b>{title}</b>
                    <span>{text}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="pk-actions">
              {hasPackages ? (
                <a className="u-button" href="#pakiety-lista">
                  Zobacz pakiety <Arrow diagonal={false} />
                </a>
              ) : (
                <>
                  <a className="u-button" href="#oferta">
                    Zobacz vouchery <Arrow />
                  </a>
                  {catLoaded && (
                    <span className="pk-soon">
                      Gotowe pakiety pojawią się wkrótce
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {catLoading && (
          <p className="pk-status" role="status">
            Wczytywanie pakietów…
          </p>
        )}
        {catError && (
          <div className="pk-status">
            <p>Pakiety są chwilowo niedostępne.</p>
            <button type="button" className="u-button" onClick={retryCatalog}>
              Spróbuj ponownie
            </button>
          </div>
        )}
        {hasPackages && (
          <div id="pakiety-lista" className="u-offer-grid to-grid pk-list">
            {packages.map((pkg) => (
              <article key={pkg.name} className="to u-offer-package u-tilt">
                <div className="to-card">
                  <div className="to-scene" aria-hidden="true">
                    <OfferScene kind="package" name={pkg.name} />
                  </div>
                  <div className="to-tags">
                    <span className="to-badge">
                      <Icon name="package" />
                      Pakiet
                    </span>
                    <span className="to-duration">
                      {pkg.components.length} usługi
                    </span>
                  </div>
                  <div className="to-perf" aria-hidden="true" />
                  <div className="to-body">
                    <h3>{pkg.name}</h3>
                    <p className="to-desc">{pkg.description}</p>
                    <ul className="pk-parts">
                      {pkg.components.map((component, index) => (
                        <li
                          key={component.partnerId + index}
                          className={`u-tone-${component.partnerId}`}
                        >
                          <i aria-hidden="true">
                            <Icon name={component.partnerId} />
                          </i>
                          <div>
                            <b>{component.service}</b>
                            <span>{component.partnerName}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="to-foot">
                    <div className="to-price">
                      <small className="pk-save">{pkg.saveLabel}</small>
                      <span>
                        <b>{pkg.priceLabel}</b>
                        <del>{pkg.oldPriceLabel}</del>
                      </span>
                    </div>
                    <button
                      type="button"
                      className="to-buy"
                      onClick={pkg.onBuy}
                      aria-label={pkg.buyAria}
                    >
                      <span>Kup pakiet</span>
                      <Arrow />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </Reveal>
  );
}
