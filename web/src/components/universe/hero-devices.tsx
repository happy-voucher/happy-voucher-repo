"use client";

import { useEffect, useRef, useState } from "react";
import { Arrow, Asterisk, Icon } from "./graphics";
import { OfferScene } from "./offer-scenes";
import { VoucherCard } from "./voucher-card";

/*
 * Hero illustration: the real site, 1:1, on a laptop and a phone.
 * Both screens render a miniature of the actual page at its native size
 * (1200×750 desktop, 375×796 mobile) and are scaled down to fit, so
 * everything — navbar, tickets, voucher cards — looks exactly like the site.
 *
 * Timeline (s): 1.0 "Wybierz voucher" · 1.3 scroll to offers · 3.0 buy ·
 * 3.2 purchase dialog · 3.6–5.2 typing · 5.4 pay · 5.9 voucher flies ·
 * 6.8 notification · 7.8 code typed · 8.9 check · 9.2 active voucher ·
 * 10.0 book · 10.1 sheet · 10.7/11.1 day+hour · 11.5 confirm · loop 14
 */

const ARTBOARD_W = 660;
const ARTBOARD_H = 460;
const LOOP_MS = 14000;

const NAV = ["Oferta", "Pakiety", "Jak to działa", "Sprawdź voucher", "FAQ"];
interface MiniOffer {
  kind: string;
  name: string;
  partner: string;
  desc: string;
  includes: string[];
  duration: string;
  price: string;
}

const OFFERS: MiniOffer[] = [
  {
    kind: "masaz",
    name: "Masaż relaksacyjny",
    partner: "Atelier Dotyk",
    desc: "Spokojny masaż całego ciała na ciepłych olejach roślinnych.",
    includes: ["Masaż całego ciała, 60 min", "Herbata ziołowa"],
    duration: "60 min",
    price: "220 zł",
  },
  {
    kind: "masaz",
    name: "Masaż gorącymi kamieniami",
    partner: "Atelier Dotyk",
    desc: "Rozgrzane kamienie bazaltowe rozluźniają głębokie warstwy mięśni.",
    includes: ["Masaż kamieniami, 90 min", "Peeling dłoni i stóp"],
    duration: "90 min",
    price: "320 zł",
  },
  {
    kind: "masaz",
    name: "Masaż dla dwojga",
    partner: "Atelier Dotyk",
    desc: "Dwa równoległe masaże relaksacyjne w jednym pokoju.",
    includes: ["Dwa masaże, 60 min", "Prywatny pokój"],
    duration: "60 min",
    price: "420 zł",
  },
];

function Cursor() {
  return (
    <svg className="mk-cursor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 2.5 19 13l-6.6 1.3L16 21l-3 1.4-3.5-6.8L4 20Z" />
    </svg>
  );
}

function Brand() {
  return (
    <span className="mk-brand">
      Happy<span>-</span>Voucher
      <Asterisk />
    </span>
  );
}

function Ticket({ offer, index }: { offer: MiniOffer; index: number }) {
  return (
    <article className={`to u-offer-${offer.kind} mk-t mk-t${index + 1}`}>
      <div className="to-card">
        <div className="to-scene">
          <OfferScene kind={offer.kind} name={offer.name} />
        </div>
        <div className="to-tags">
          <span className="to-badge">
            <Icon name={offer.kind} />
            Masaż
          </span>
          <span className="to-duration">{offer.duration}</span>
        </div>
        <div className="to-perf" />
        <div className="to-body">
          <p className="to-partner">{offer.partner}</p>
          <h3>{offer.name}</h3>
          <p className="to-desc">{offer.desc}</p>
          <ul className="to-includes">
            {offer.includes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="to-foot">
          <div className="to-price">
            <small>Ważny 12 miesięcy od zakupu</small>
            <span>
              <b>{offer.price}</b>
            </span>
          </div>
          <span className="to-buy">
            <span>Kup voucher</span>
            <Arrow />
            {index === 0 && <span className="ph-tap" />}
          </span>
        </div>
      </div>
    </article>
  );
}

/* Buyer: the desktop site. */
function Desktop() {
  return (
    <div className="mk-desk">
      <div className="mk-desk-page">
        <section className="mk-hero">
          <div className="mk-grid" />
          <span className="mk-cat">
            <i className="u-dot u-dot-masaz" /> masaż
            <i className="u-dot u-dot-fitness" /> fitness
            <i className="u-dot u-dot-hotel" /> hotel
          </span>
          <h1 className="mk-h1">
            Dobre chwile
            <br />
            warto{" "}
            <span>
              podarować.
              <svg viewBox="0 0 300 24" preserveAspectRatio="none">
                <path d="M3 17C48 7 92 5 138 11s88 12 159-6" />
              </svg>
            </span>
          </h1>
          <p className="mk-desc">
            Trochę spokoju, nowej energii albo czasu tylko dla siebie. Vouchery
            na doświadczenia, do których chce się wracać.
          </p>
          <div className="mk-actions">
            <span className="mk-btn">
              Wybierz voucher <Arrow />
              <span className="ph-tap" />
            </span>
            <span className="mk-btn mk-btn-tonal">
              Mam już voucher <Arrow diagonal={false} />
            </span>
          </div>
          <div className="mk-perks">
            <span>
              <Icon name="check" /> Ty wybierasz prezent
            </span>
            <span>
              <Icon name="check" /> Obdarowany wybiera termin
            </span>
          </div>
          <div className="mk-hero-card">
            <VoucherCard state="ready" code="CHW-7K2M-9QXP" />
          </div>
          <Asterisk className="mk-star mk-star-a" />
          <Asterisk className="mk-star mk-star-b" />
        </section>
        <section className="mk-offers">
          <span className="mk-kicker">01 / oferta</span>
          <h2 className="mk-h2">
            Masaż, trening, hotel<span>/</span>
          </h2>
          <div className="mk-filters">
            <span className="is-on">
              Wszystkie <i>3</i>
            </span>
            <span>
              Masaż <i>3</i>
            </span>
            <span>Fitness</span>
            <span>Hotel</span>
            <span>Pakiety</span>
          </div>
          <div className="mk-tickets">
            {OFFERS.map((offer, index) => (
              <Ticket key={offer.name} offer={offer} index={index} />
            ))}
          </div>
        </section>
      </div>

      <div className="mk-capsule">
        <Brand />
        <div className="mk-nav">
          <span className="mk-nav-pill" />
          {NAV.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
        <span className="mk-btn mk-cta">
          Kup voucher <Arrow />
        </span>
        <span className="mk-progress" />
      </div>

      <div className="mk-overlay" />
      <div className="mk-dialog">
        <div className="mk-dialog-head">
          <div>
            <small>Zakup vouchera · krok 2 z 3</small>
            <b>Komu dajesz prezent?</b>
          </div>
          <span className="mk-close">×</span>
        </div>
        <div className="mk-steps">
          <i className="is-on" />
          <i className="is-on" />
          <i />
        </div>
        <div className="mk-dialog-body">
          <div className="mk-summary u-offer-masaz">
            <span>
              <Icon name="masaz" />
            </span>
            <div>
              <b>Masaż relaksacyjny</b>
              <small>Atelier Dotyk · voucher na 12 miesięcy</small>
            </div>
            <strong>220 zł</strong>
          </div>
          <label className="mk-input">
            <small>Imię odbiorcy</small>
            <span>
              <span className="ph-type mk-type-1">Ania</span>
            </span>
          </label>
          <label className="mk-input mk-input-tall">
            <small>Wiadomość dla odbiorcy</small>
            <span>
              <span className="ph-type mk-type-2">
                Odpocznij, należy Ci się!
              </span>
            </span>
          </label>
        </div>
        <div className="mk-dialog-foot">
          <span>
            Do zapłaty <b>220 zł</b>
          </span>
          <span className="mk-pay">
            <span className="mk-pay-a">
              Zapłać i wyślij <Arrow diagonal={false} />
            </span>
            <span className="mk-pay-b">
              <Icon name="check" /> Wysłano do Ani
            </span>
            <span className="ph-tap" />
          </span>
        </div>
      </div>
      <Cursor />
    </div>
  );
}

/* Recipient: the mobile site, voucher checker + booking sheet. */
function Mobile() {
  return (
    <div className="mk-phone">
      <div className="mk-phone-page">
        <span className="mk-kicker">04 / twój voucher</span>
        <h2 className="mk-h2">
          Sprawdź swój voucher<span>/</span>
        </h2>
        <div className="mk-shell">
          <div className="mk-form">
            <small>Kod vouchera</small>
            <div className="mk-code">
              <i>
                <Icon name="ticket" />
              </i>
              <span className="ph-type mk-type-code">CHW-7K2M-9QXP</span>
            </div>
            <span className="mk-btn mk-check">
              Sprawdź <Arrow diagonal={false} />
              <span className="ph-tap" />
            </span>
          </div>
          <div className="mk-result">
            <div className="mk-card mk-card-wait">
              <VoucherCard state="waiting" live code="" />
            </div>
            <div className="mk-card mk-card-ready">
              <VoucherCard state="ready" code="CHW-7K2M-9QXP" />
            </div>
            <div className="mk-card mk-card-active">
              <VoucherCard
                state="active"
                code="CHW-7K2M-9QXP"
                title="Masaż relaksacyjny"
                subtitle="od Kasi · „Odpocznij, należy Ci się!”"
                badge="Aktywny"
                fields={[["Ważny do", "06.11.2027"]]}
              />
            </div>
            <p className="mk-idle-text">Tu pojawi się Twój voucher</p>
            <ul className="mk-services">
              <li>
                <div>
                  <b>Masaż relaksacyjny 60 min</b>
                  <small>Atelier Dotyk</small>
                </div>
                <span>Dostępna</span>
              </li>
              <li>
                <div>
                  <b>Herbata ziołowa</b>
                  <small>Atelier Dotyk</small>
                </div>
                <span>Dostępna</span>
              </li>
            </ul>
            <span className="mk-btn mk-book">
              Zarezerwuj termin <Arrow />
              <span className="ph-tap" />
            </span>
          </div>
        </div>
      </div>

      <div className="mk-pcapsule">
        <Brand />
        <span className="mk-btn mk-cta">
          Kup voucher <Arrow />
        </span>
      </div>
      <div className="mk-tabbar">
        {[
          ["offer", "Oferta"],
          ["package", "Pakiety"],
          ["steps", "Jak to działa"],
          ["ticket", "Sprawdź"],
          ["faq", "FAQ"],
        ].map(([icon, label]) => (
          <span key={label} className={icon === "ticket" ? "is-on" : undefined}>
            <Icon name={icon} />
            {label}
          </span>
        ))}
      </div>

      <div className="mk-poverlay" />
      <div className="mk-sheet">
        <small>Rezerwacja · CHW-7K2M-9QXP</small>
        <b>Wybierz termin</b>
        <div className="mk-steps">
          <i className="is-on" />
          <i className="is-on" />
          <i />
        </div>
        <p>Listopad</p>
        <div className="mk-days">
          {[
            ["Pn", "10"],
            ["Wt", "11"],
            ["Śr", "12"],
            ["Cz", "13"],
            ["Pt", "14"],
          ].map(([name, day], index) => (
            <span key={day} className={index === 2 ? "is-picked" : undefined}>
              <small>{name}</small>
              {day}
              {index === 2 && <span className="ph-tap" />}
            </span>
          ))}
        </div>
        <p>Godzina</p>
        <div className="mk-slots">
          {["10:00", "12:00", "14:00", "16:00", "18:00", "19:30"].map(
            (slot, index) => (
              <span
                key={slot}
                className={
                  index === 2
                    ? "is-picked"
                    : index === 4
                      ? "is-taken"
                      : undefined
                }
              >
                {slot}
                {index === 2 && <span className="ph-tap" />}
              </span>
            ),
          )}
        </div>
        <span className="mk-btn mk-confirm">
          Potwierdź rezerwację
          <span className="ph-tap" />
        </span>
        <div className="mk-done">
          <span className="mk-done-check">
            <Icon name="check" />
          </span>
          <b>Zarezerwowane!</b>
          <small>Śr 12.11 · 14:00 · Atelier Dotyk</small>
          <div className="mk-burst">
            {Array.from({ length: 10 }, (_, i) => (
              <Asterisk key={i} style={{ "--a": `${i * 36}deg` }} />
            ))}
          </div>
        </div>
      </div>

      <div className="mk-notif">
        <span className="mk-notif-icon">
          <Asterisk />
        </span>
        <div>
          <small>Happy-Voucher · teraz</small>
          <b>Masz prezent od Kasi!</b>
          <span>Masaż relaksacyjny · dotknij, aby otworzyć</span>
        </div>
        <span className="ph-tap" />
      </div>
      <div className="mk-pstatus">
        <span>9:41</span>
        <i />
        <span className="mk-signal">
          <b />
          <b />
          <b />
        </span>
      </div>
    </div>
  );
}

export function HeroDevices() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.8);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const fit = () => setScale(Math.min(1.05, wrap.clientWidth / ARTBOARD_W));
    const observer = new ResizeObserver(fit);
    observer.observe(wrap);
    fit();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(wrap);
    const timer = setInterval(() => {
      const paused =
        wrap.closest<HTMLElement>(".universe-page")?.dataset.paused === "true";
      if (visible && !paused && !reduce.matches) setCycle((c) => c + 1);
    }, LOOP_MS);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      className="hd"
      ref={wrapRef}
      style={{ height: ARTBOARD_H * scale }}
      aria-hidden="true"
    >
      <div
        className="hd-board"
        key={cycle}
        style={{ transform: `scale(${scale})` }}
      >
        <span className="hd-chip hd-chip-buyer">
          <i>K</i> Ty wybierasz prezent
        </span>
        <span className="hd-chip hd-chip-recipient">
          <i>A</i> Ania wybiera termin
        </span>
        <div className="hd-laptop">
          <div className="hd-lid">
            <div className="hd-screen">
              <Desktop />
            </div>
          </div>
          <div className="hd-base">
            <span />
          </div>
        </div>
        <div className="hd-flight">
          <span>
            <Asterisk />
          </span>
          <b>Masaż relaksacyjny</b>
        </div>
        <div className="hd-trail">
          {[0, 1, 2, 3].map((i) => (
            <Asterisk key={i} style={{ "--i": i }} />
          ))}
        </div>
        <div className="hd-phone">
          <div className="hd-pscreen">
            <Mobile />
          </div>
        </div>
      </div>
    </div>
  );
}
