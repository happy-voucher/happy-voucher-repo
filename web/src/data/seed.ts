// Oferta i przykładowe vouchery przeniesione z dostarczonego projektu.
export const seed = {
  partners: [
    {
      id: "masaz",
      category: "Masaż",
      name: "Atelier Dotyk",
      tagline: "Gabinet masażu i terapii manualnej",
      address: "ul. Lipowa 12, Kraków",
      hours: "pn–sb 9:00–21:00",
      status: "available",
    },
    {
      id: "fitness",
      category: "Fitness",
      name: "Forma Studio",
      tagline: "Treningi personalne 1:1",
      address: "ul. Karmelicka 40, Kraków",
      hours: "pn–pt 7:00–20:00, sb 8:00–13:00",
      status: "available",
    },
    {
      id: "hotel",
      category: "Hotel",
      name: "Hotel Lipowy Dwór",
      tagline: "Butikowy hotel ze strefą spa",
      address: "ul. Dworska 3, Wieliczka",
      hours: "recepcja 24h",
      status: "available",
    },
  ],
  vouchers: [
    {
      id: "v-relaks",
      type: "single",
      partnerId: "masaz",
      name: "Masaż relaksacyjny",
      duration: "60 min",
      price: 220,
      validityMonths: 12,
      description:
        "Spokojny masaż całego ciała na ciepłych olejach roślinnych. Dobry na pierwszy raz i po intensywnym tygodniu.",
      includes: [
        "Masaż całego ciała, 60 min",
        "Krótka konsultacja przed zabiegiem",
        "Herbata ziołowa po zabiegu",
      ],
      services: [{ partnerId: "masaz", name: "Masaż relaksacyjny 60 min" }],
    },
    {
      id: "v-kamienie",
      type: "single",
      partnerId: "masaz",
      name: "Masaż gorącymi kamieniami",
      duration: "90 min",
      price: 320,
      validityMonths: 12,
      description:
        "Rozgrzane kamienie bazaltowe rozluźniają głębokie warstwy mięśni. Zabieg dla osób, które dużo siedzą.",
      includes: [
        "Masaż kamieniami, 90 min",
        "Peeling dłoni i stóp",
        "Strefa wyciszenia po zabiegu",
      ],
      services: [
        { partnerId: "masaz", name: "Masaż gorącymi kamieniami 90 min" },
      ],
    },
    {
      id: "v-dwoje",
      type: "single",
      partnerId: "masaz",
      name: "Masaż dla dwojga",
      duration: "60 min",
      price: 420,
      validityMonths: 12,
      description:
        "Dwa masaże relaksacyjne w tym samym czasie, w jednym pokoju. Dobry pomysł na rocznicę.",
      includes: [
        "Dwa równoległe masaże, 60 min",
        "Prywatny pokój dla dwóch osób",
        "Lampka prosecco lub herbata",
      ],
      services: [{ partnerId: "masaz", name: "Masaż dla dwojga 60 min" }],
    },
    {
      id: "v-trening",
      type: "single",
      partnerId: "fitness",
      name: "Trening personalny",
      duration: "60 min",
      price: 160,
      validityMonths: 6,
      description:
        "Indywidualny trening z certyfikowanym trenerem, dopasowany do poziomu i celu. Bez karnetu i zobowiązań.",
      includes: [
        "Trening 1:1, 60 min",
        "Krótki wywiad i rozgrzewka",
        "Ręcznik i woda na miejscu",
      ],
      services: [{ partnerId: "fitness", name: "Trening personalny 60 min" }],
    },
    {
      id: "v-karnet",
      type: "single",
      partnerId: "fitness",
      name: "Karnet 5 treningów",
      duration: "5 × 60 min",
      price: 690,
      validityMonths: 6,
      description:
        "Pięć treningów z tym samym trenerem. Wystarczy, żeby zbudować nawyk i zobaczyć pierwsze efekty.",
      includes: [
        "5 treningów personalnych, 60 min",
        "Pomiar składu ciała na start",
        "Plan ćwiczeń do domu",
      ],
      services: [
        { partnerId: "fitness", name: "Trening personalny 60 min", count: 5 },
      ],
    },
    {
      id: "v-plan",
      type: "single",
      partnerId: "fitness",
      name: "Konsultacja i plan treningowy",
      duration: "90 min",
      price: 240,
      validityMonths: 6,
      description:
        "Analiza postawy, test sprawności i rozpisany plan na 8 tygodni do samodzielnej realizacji.",
      includes: [
        "Konsultacja z trenerem, 90 min",
        "Test sprawności i analiza postawy",
        "Plan na 8 tygodni w PDF",
      ],
      services: [
        { partnerId: "fitness", name: "Konsultacja i plan treningowy" },
      ],
    },
    {
      id: "v-nocleg",
      type: "single",
      partnerId: "hotel",
      name: "Nocleg ze śniadaniem",
      duration: "1 noc · 2 os.",
      price: 590,
      validityMonths: 12,
      description:
        "Pokój dwuosobowy z widokiem na ogród, śniadanie regionalne i późne wymeldowanie do 13:00.",
      includes: [
        "Pokój Deluxe dla 2 osób",
        "Śniadanie w restauracji hotelowej",
        "Wymeldowanie do 13:00",
      ],
      services: [
        { partnerId: "hotel", name: "Nocleg ze śniadaniem dla 2 osób" },
      ],
    },
    {
      id: "v-weekend",
      type: "single",
      partnerId: "hotel",
      name: "Weekend w Lipowym Dworze",
      duration: "2 noce · 2 os.",
      price: 1090,
      validityMonths: 12,
      description:
        "Dwie noce ze śniadaniami i kolacją powitalną. Nieograniczony dostęp do strefy spa przez cały pobyt.",
      includes: [
        "2 noce w pokoju Deluxe",
        "Śniadania i kolacja powitalna",
        "Strefa spa bez limitu",
      ],
      services: [{ partnerId: "hotel", name: "Pobyt weekendowy, 2 noce" }],
    },
    {
      id: "v-spa",
      type: "single",
      partnerId: "hotel",
      name: "Dzień w strefie spa",
      duration: "5 godz.",
      price: 180,
      validityMonths: 12,
      description:
        "Basen, sauna fińska i parowa, strefa relaksu z leżakami. Szlafrok i ręczniki czekają na miejscu.",
      includes: [
        "5 godzin w strefie spa",
        "Szlafrok, ręczniki, klapki",
        "Napary i owoce w strefie relaksu",
      ],
      services: [
        { partnerId: "hotel", name: "Wejście do strefy spa, 5 godz." },
      ],
    },
    {
      id: "p-reset",
      type: "package",
      name: "Reset weekendowy",
      price: 829,
      regularPrice: 970,
      validityMonths: 12,
      featured: true,
      description:
        "Przyjazd w piątek, trening w sobotę rano, masaż po południu. Albo w dowolnej innej kolejności.",
      components: [
        {
          partnerId: "hotel",
          short: "Nocleg",
          service: "Nocleg ze śniadaniem",
        },
        {
          partnerId: "masaz",
          short: "Masaż",
          service: "Masaż relaksacyjny 60 min",
        },
        {
          partnerId: "fitness",
          short: "Trening",
          service: "Trening personalny 60 min",
        },
      ],
    },
    {
      id: "p-dzien",
      type: "package",
      name: "Dzień dla siebie",
      price: 559,
      regularPrice: 660,
      validityMonths: 12,
      description:
        "Ruch, ciepło i cisza w jeden dzień. Bez noclegu, za to z długim popołudniem w spa.",
      components: [
        {
          partnerId: "fitness",
          short: "Trening",
          service: "Trening personalny 60 min",
        },
        {
          partnerId: "masaz",
          short: "Masaż",
          service: "Masaż gorącymi kamieniami 90 min",
        },
        { partnerId: "hotel", short: "Spa", service: "Strefa spa, 5 godz." },
      ],
    },
    {
      id: "p-dwoje",
      type: "package",
      name: "Weekend we dwoje",
      price: 1290,
      regularPrice: 1510,
      validityMonths: 12,
      description:
        "Dwie noce w hotelu i wspólny masaż. Na rocznicę, urodziny albo po prostu na odpoczynek razem.",
      components: [
        {
          partnerId: "hotel",
          short: "2 noce",
          service: "Pobyt weekendowy, 2 noce",
        },
        {
          partnerId: "masaz",
          short: "Masaż",
          service: "Masaż dla dwojga 60 min",
        },
      ],
    },
  ],
  schedules: {
    masaz: {
      closedWeekdays: [0],
      times: [
        "09:00",
        "10:30",
        "12:00",
        "13:30",
        "15:00",
        "16:30",
        "18:00",
        "19:30",
      ],
    },
    fitness: {
      closedWeekdays: [0],
      times: ["07:00", "08:00", "12:00", "16:00", "17:00", "18:00", "19:00"],
      byWeekday: { 6: ["08:00", "09:00", "10:00", "11:00"] },
    },
    hotel: {
      closedWeekdays: [],
      times: ["14:00", "16:00", "18:00", "20:00"],
      timeLabel: "Godzina przyjazdu",
    },
  },
  issued: {
    "CHW-7K2P-QX9A": {
      code: "CHW-7K2P-QX9A",
      voucherId: "p-reset",
      purchasedAt: "2026-08-14",
      validUntil: "2027-08-14",
      services: [
        {
          id: "a1",
          partnerId: "hotel",
          name: "Nocleg ze śniadaniem",
          status: "available",
        },
        {
          id: "a2",
          partnerId: "masaz",
          name: "Masaż relaksacyjny 60 min",
          status: "available",
        },
        {
          id: "a3",
          partnerId: "fitness",
          name: "Trening personalny 60 min",
          status: "available",
        },
      ],
    },
    "CHW-4M8D-LT3E": {
      code: "CHW-4M8D-LT3E",
      voucherId: "p-dzien",
      purchasedAt: "2026-06-02",
      validUntil: "2027-06-02",
      services: [
        {
          id: "b1",
          partnerId: "masaz",
          name: "Masaż gorącymi kamieniami 90 min",
          status: "used",
          usedAt: "2026-09-12",
        },
        {
          id: "b2",
          partnerId: "fitness",
          name: "Trening personalny 60 min",
          status: "available",
        },
        {
          id: "b3",
          partnerId: "hotel",
          name: "Strefa spa, 5 godz.",
          status: "available",
        },
      ],
    },
    "CHW-9B5R-WN6H": {
      code: "CHW-9B5R-WN6H",
      voucherId: "v-relaks",
      purchasedAt: "2026-03-20",
      validUntil: "2027-03-20",
      services: [
        {
          id: "c1",
          partnerId: "masaz",
          name: "Masaż relaksacyjny 60 min",
          status: "used",
          usedAt: "2026-07-03",
        },
      ],
    },
    "CHW-2F7C-ZK1J": {
      code: "CHW-2F7C-ZK1J",
      voucherId: "v-karnet",
      purchasedAt: "2025-11-30",
      validUntil: "2026-05-31",
      services: [
        {
          id: "d1",
          partnerId: "fitness",
          name: "Trening personalny (1/5)",
          status: "used",
          usedAt: "2026-01-12",
        },
        {
          id: "d2",
          partnerId: "fitness",
          name: "Trening personalny (2/5)",
          status: "used",
          usedAt: "2026-02-09",
        },
        {
          id: "d3",
          partnerId: "fitness",
          name: "Trening personalny (3/5)",
          status: "used",
          usedAt: "2026-03-16",
        },
        {
          id: "d4",
          partnerId: "fitness",
          name: "Trening personalny (4/5)",
          status: "available",
        },
        {
          id: "d5",
          partnerId: "fitness",
          name: "Trening personalny (5/5)",
          status: "available",
        },
      ],
    },
  },
};
