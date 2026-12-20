// Shown only in the 90s retro mode: the classic home-page furniture.
export function RetroBanner({ visits = 1 }: { visits?: number }) {
  const digits = String(visits).padStart(6, "0").split("");
  return (
    <div className="rt u-wrap" aria-label="Tryb retro">
      <p className="rt-title">
        <span>Witaj na stronie Happy-Voucher!!!</span>
      </p>
      <div className="rt-marquee" aria-hidden="true">
        <span>
          *** NAJLEPSZE VOUCHERY W CAŁYM INTERNECIE *** MASAŻ *** TRENING ***
          HOTEL *** PAKIETY *** KUP TERAZ!!! *** Dodaj nas do Ulubionych ***
        </span>
      </div>
      <div className="rt-row">
        <div className="rt-counter">
          <small>Licznik Twoich wizyt</small>
          <span>
            {digits.map((digit, index) => (
              <b key={index}>{digit}</b>
            ))}
          </span>
        </div>
        <div className="rt-construction">
          <span className="rt-blink">⚠</span>
          STRONA W BUDOWIE
          <span className="rt-blink">⚠</span>
        </div>
        <div className="rt-best">
          Najlepiej oglądać w
          <br />
          <b>Netscape Navigator 4.0</b>
          <br />
          przy rozdzielczości 800×600
        </div>
      </div>
      <p className="rt-links">
        <a href="#faq">» Podpisz księgę gości «</a>
        <span className="rt-blink rt-new">NOWOŚĆ!</span>
        <a href="#oferta">» Kliknij tutaj po vouchery «</a>
      </p>
    </div>
  );
}
