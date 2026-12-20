// Deterministic demo fixture converted from Chwila Admin.dc.html.
import type {
  AdminDatabase,
  AdminPartner,
  AdminPartnerId,
  Booking,
  BookingStatus,
  CatalogItem,
  Order,
  PaymentStatus,
  Voucher,
  VoucherEvent,
  VoucherService,
} from "../types/domain.ts";

type SeedPartner = Omit<AdminPartner, "lastResponseAt">;

class AdminSeed {
  static PARTNERS: SeedPartner[] = [
    {
      id: "A",
      name: "Atelier Dotyk",
      type: "Gabinet masażu",
      address: "ul. Lipowa 12, Kraków",
      apiUrl: "https://api.atelierdotyk.pl/v2/booking",
      status: "ok",
      latencyMs: 184,
      lastMinAgo: 1,
      errors: [],
    },
    {
      id: "B",
      name: "Forma Studio",
      type: "Studio fitness",
      address: "ul. Karmelicka 40, Kraków",
      apiUrl: "https://forma-studio.pl/api/partner/v1",
      status: "slow",
      latencyMs: 2380,
      lastMinAgo: 3,
      errors: [
        {
          code: "504",
          msg: "Gateway Timeout",
          endpoint: "GET /slots?from=2026-10-26",
          minAgo: 38,
        },
        {
          code: "504",
          msg: "Gateway Timeout",
          endpoint: "GET /slots?from=2026-10-27",
          minAgo: 212,
        },
        {
          code: "429",
          msg: "Too Many Requests",
          endpoint: "POST /bookings",
          minAgo: 1460,
        },
      ],
    },
    {
      id: "C",
      name: "Hotel Lipowy Dwór",
      type: "Hotel ze strefą spa",
      address: "ul. Dworska 3, Wieliczka",
      apiUrl: "https://pms.lipowydwor.pl/api/v3/reservations",
      status: "down",
      latencyMs: null,
      lastMinAgo: 47,
      errors: [
        {
          code: "503",
          msg: "Service Unavailable",
          endpoint: "POST /reservations",
          minAgo: 6,
        },
        {
          code: "503",
          msg: "Service Unavailable",
          endpoint: "GET /availability",
          minAgo: 19,
        },
        {
          code: "ECONN",
          msg: "Connection refused",
          endpoint: "GET /health",
          minAgo: 33,
        },
        {
          code: "503",
          msg: "Service Unavailable",
          endpoint: "POST /reservations",
          minAgo: 47,
        },
      ],
    },
  ];
  static CATALOG: CatalogItem[] = [
    {
      id: "v-relaks",
      sku: "AD-REL-60",
      type: "single",
      partnerId: "A",
      name: "Masaż relaksacyjny 60 min",
      price: 220,
      validityMonths: 12,
      published: true,
      description:
        "Spokojny masaż całego ciała na ciepłych olejach roślinnych. Konsultacja przed zabiegiem i herbata ziołowa po.",
    },
    {
      id: "v-kamienie",
      sku: "AD-KAM-90",
      type: "single",
      partnerId: "A",
      name: "Masaż gorącymi kamieniami 90 min",
      price: 320,
      validityMonths: 12,
      published: true,
      description:
        "Rozgrzane kamienie bazaltowe rozluźniają głębokie warstwy mięśni. Peeling dłoni i stóp w cenie.",
    },
    {
      id: "v-dwoje",
      sku: "AD-DUO-60",
      type: "single",
      partnerId: "A",
      name: "Masaż dla dwojga 60 min",
      price: 420,
      validityMonths: 12,
      published: true,
      description:
        "Dwa równoległe masaże relaksacyjne w jednym pokoju, z lampką prosecco lub herbatą.",
    },
    {
      id: "v-trening",
      sku: "FS-PT-60",
      type: "single",
      partnerId: "B",
      name: "Trening personalny 60 min",
      price: 160,
      validityMonths: 6,
      published: true,
      description:
        "Indywidualny trening z certyfikowanym trenerem, dopasowany do poziomu i celu.",
    },
    {
      id: "v-karnet",
      sku: "FS-PT-5X",
      type: "single",
      partnerId: "B",
      name: "Karnet 5 treningów",
      serviceName: "Trening personalny",
      count: 5,
      price: 690,
      validityMonths: 6,
      published: true,
      description:
        "Pięć treningów z tym samym trenerem, pomiar składu ciała na start i plan ćwiczeń do domu.",
    },
    {
      id: "v-plan",
      sku: "FS-PLAN-8",
      type: "single",
      partnerId: "B",
      name: "Konsultacja i plan treningowy",
      price: 240,
      validityMonths: 6,
      published: false,
      description:
        "Analiza postawy, test sprawności i rozpisany plan na 8 tygodni do samodzielnej realizacji.",
    },
    {
      id: "v-nocleg",
      sku: "LD-DLX-1N",
      type: "single",
      partnerId: "C",
      name: "Nocleg ze śniadaniem dla 2 osób",
      price: 590,
      validityMonths: 12,
      published: true,
      description:
        "Pokój Deluxe z widokiem na ogród, śniadanie regionalne i wymeldowanie do 13:00.",
    },
    {
      id: "v-weekend",
      sku: "LD-DLX-2N",
      type: "single",
      partnerId: "C",
      name: "Pobyt weekendowy, 2 noce",
      price: 1090,
      validityMonths: 12,
      published: true,
      description:
        "Dwie noce ze śniadaniami i kolacją powitalną, strefa spa bez limitu przez cały pobyt.",
    },
    {
      id: "v-spa",
      sku: "LD-SPA-5H",
      type: "single",
      partnerId: "C",
      name: "Strefa spa, 5 godz.",
      price: 180,
      validityMonths: 12,
      published: true,
      description:
        "Basen, sauna fińska i parowa, strefa relaksu. Szlafrok i ręczniki na miejscu.",
    },
    {
      id: "p-reset",
      sku: "PKG-RESET",
      type: "package",
      name: "Reset weekendowy",
      price: 829,
      validityMonths: 12,
      published: true,
      components: ["v-nocleg", "v-relaks", "v-trening"],
      description:
        "Nocleg ze śniadaniem, masaż relaksacyjny i trening personalny. Każdą usługę klient rezerwuje osobno.",
    },
    {
      id: "p-dzien",
      sku: "PKG-DZIEN",
      type: "package",
      name: "Dzień dla siebie",
      price: 559,
      validityMonths: 12,
      published: true,
      components: ["v-trening", "v-kamienie", "v-spa"],
      description:
        "Trening, masaż gorącymi kamieniami i popołudnie w strefie spa, bez noclegu.",
    },
    {
      id: "p-dwoje",
      sku: "PKG-DWOJE",
      type: "package",
      name: "Weekend we dwoje",
      price: 1290,
      validityMonths: 12,
      published: true,
      components: ["v-weekend", "v-dwoje"],
      description: "Dwie noce w hotelu i wspólny masaż dla pary.",
    },
  ];
  static NAMES = [
    "Anna Kowalska",
    "Piotr Nowicki",
    "Katarzyna Wójcik",
    "Tomasz Lewandowski",
    "Magdalena Zielińska",
    "Michał Szymański",
    "Agnieszka Woźniak",
    "Paweł Dąbrowski",
    "Joanna Kamińska",
    "Krzysztof Kaczmarek",
    "Monika Piotrowska",
    "Jakub Grabowski",
    "Ewa Pawłowska",
    "Marcin Michalski",
    "Aleksandra Król",
    "Łukasz Wieczorek",
    "Natalia Jabłońska",
    "Kamil Wróbel",
    "Zofia Majewska",
    "Bartosz Olszewski",
    "Karolina Stępień",
    "Adam Malinowski",
    "Weronika Górska",
    "Mateusz Rutkowski",
    "Julia Sikora",
    "Grzegorz Baran",
    "Dorota Duda",
    "Rafał Szewczyk",
    "Iwona Tomaszewska",
    "Szymon Pietrzak",
    "Beata Marciniak",
    "Wojciech Zalewski",
  ];

  static buildMock(): AdminDatabase {
    let seed = 20261025;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
    const DAY = 864e5,
      now = Date.now();
    const iso = (t: number | string) => new Date(t).toISOString();
    const mAdd = (t: number, n: number) => {
      const d = new Date(t);
      d.setMonth(d.getMonth() + n);
      return d.getTime();
    };
    const AL = [..."ABCDEFGHJKLMNPQRSTUVWXYZ23456789"];
    const gen = () =>
      "CHW-" +
      Array.from({ length: 4 }, () => pick(AL)).join("") +
      "-" +
      Array.from({ length: 4 }, () => pick(AL)).join("");
    const mail = (n: string) =>
      n
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/ł/g, "l")
        .replace(" ", ".") +
      "@" +
      pick(["gmail.com", "wp.pl", "onet.pl", "o2.pl", "interia.pl"]);
    const partners: AdminPartner[] = this.PARTNERS.map((p) => ({
      ...p,
      lastResponseAt: iso(now - p.lastMinAgo * 6e4),
      errors: p.errors.map((e) => ({
        ...e,
        at: iso(now - (e.minAgo || 0) * 6e4),
      })),
    }));
    const pName = (id: AdminPartnerId) =>
      partners.find((p) => p.id === id)?.name || id;
    const priceOf = (id: string) =>
      this.CATALOG.find((x) => x.id === id)?.price || 0;
    const catalog: CatalogItem[] = this.CATALOG.map((c) => ({
      ...c,
      regularPrice:
        c.type === "package"
          ? (c.components || []).reduce((s, id) => s + priceOf(id), 0)
          : undefined,
    }));
    const byId = Object.fromEntries(catalog.map((c) => [c.id, c]));
    const singles = catalog.filter((c) => c.type === "single" && c.published),
      pkgs = catalog.filter((c) => c.type === "package");
    const TIMES: Record<AdminPartnerId, string[]> = {
      A: ["09:00", "10:30", "12:00", "15:00", "16:30", "18:00"],
      B: ["07:00", "08:00", "17:00", "18:00", "19:00"],
      C: ["14:00", "16:00", "18:00"],
    };
    const PFX: Record<AdminPartnerId, string> = { A: "AD", B: "FS", C: "LD" };
    let refSeq = 41020;
    const vouchers: Voucher[] = [],
      bookings: Booking[] = [];
    const atTime = (t: number, hhmm: string) => {
      const d = new Date(t);
      const [h, m] = hhmm.split(":");
      d.setHours(+h, +m, 0, 0);
      return d.getTime();
    };
    for (let i = 0; i < 66; i++) {
      const item = rnd() < 0.33 ? pick(pkgs) : pick(singles);
      let created =
        now -
        Math.floor(Math.pow(rnd(), 1.5) * 430) * DAY -
        Math.floor(rnd() * 3.6e7);
      let validUntil = mAdd(created, item.validityMonths);
      if (i % 9 === 4) {
        validUntil = now + (2 + (i % 11)) * DAY;
        created = mAdd(validUntil, -item.validityMonths);
      }
      const code = gen(),
        name = pick(this.NAMES),
        email = mail(name);
      const parts =
        item.type === "package"
          ? (item.components || []).map((id) => byId[id])
          : Array.from({ length: item.count || 1 }, () => item);
      const services: VoucherService[] = parts.map((c, k) => ({
        id: code + "-" + k,
        catalogId: c.id,
        partnerId: c.partnerId!,
        regular: item.type === "package" ? c.price : item.price / parts.length,
        name: item.count
          ? `${item.serviceName} (${k + 1}/${parts.length})`
          : c.name,
        status: "available",
      }));
      const events: VoucherEvent[] = [
        { ts: iso(created), kind: "order", text: "Zamówienie opłacone" },
        {
          ts: iso(created + 6e4),
          kind: "mail",
          text: `Kod wysłany na ${email}`,
        },
      ];
      const cancelled = i % 21 === 10;
      const age = (now - created) / DAY,
        expired = validUntil < now;
      if (!cancelled)
        services.forEach((s) => {
          const r = rnd();
          if (r < Math.min(0.86, age / 210)) {
            const end = Math.min(now - DAY, validUntil);
            let at =
              created +
              2 * DAY +
              rnd() * Math.max(DAY, end - created - 2 * DAY);
            at = atTime(Math.min(at, now - DAY), pick(TIMES[s.partnerId]));
            const ref = `${PFX[s.partnerId]}-${refSeq++}`;
            s.status = "used";
            s.usedAt = iso(at);
            s.bookingRef = ref;
            s.bookingAt = iso(at);
            bookings.push({
              ref,
              voucherCode: code,
              serviceId: s.id,
              partnerId: s.partnerId,
              service: s.name,
              at: iso(at),
              status: "confirmed",
            });
            events.push(
              {
                ts: iso(at - 6 * DAY),
                kind: "booking",
                text: `Rezerwacja ${ref} · ${pName(s.partnerId)}`,
              },
              {
                ts: iso(at + 36e5),
                kind: "used",
                text: `Wykorzystano: ${s.name}`,
              },
            );
          } else if (!expired && rnd() < 0.42) {
            const at = atTime(
              now + (1 + Math.floor(rnd() * 24)) * DAY,
              pick(TIMES[s.partnerId]),
            );
            const ref = `${PFX[s.partnerId]}-${refSeq++}`;
            const st: BookingStatus =
              s.partnerId === "C"
                ? rnd() < 0.5
                  ? "unavailable"
                  : "confirmed"
                : rnd() < 0.22
                  ? "pending"
                  : "confirmed";
            s.status = "reserved";
            s.bookingRef = ref;
            s.bookingAt = iso(at);
            bookings.push({
              ref,
              voucherCode: code,
              serviceId: s.id,
              partnerId: s.partnerId,
              service: s.name,
              at: iso(at),
              status: st,
            });
            events.push({
              ts: iso(now - Math.floor(rnd() * 9) * DAY - 36e5),
              kind: "booking",
              text: `Rezerwacja ${ref} · ${pName(s.partnerId)}`,
            });
          }
        });
      const v: Voucher = {
        code,
        catalogId: item.id,
        name: item.name,
        type: item.type,
        partners: [...new Set(services.map((s) => s.partnerId))],
        buyer: { name, email },
        value: item.price,
        createdAt: iso(created),
        validUntil: iso(validUntil),
        services,
        events,
      };
      if (cancelled) {
        v.cancelledAt = iso(created + 9 * DAY);
        v.cancelReason = "Rezygnacja klienta";
        events.push({
          ts: v.cancelledAt,
          kind: "cancel",
          text: "Voucher anulowany · Rezygnacja klienta",
        });
      }
      if (expired && services.some((s) => s.status !== "used") && !cancelled)
        events.push({
          ts: v.validUntil,
          kind: "expired",
          text: "Voucher wygasł",
        });
      vouchers.push(v);
    }
    vouchers.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    const METHODS = ["BLIK", "Karta płatnicza", "Szybki przelew"];
    const orders: Order[] = vouchers.map((v, i) => {
      const number = `ZAM-${10240 + i}`;
      v.orderNo = number;
      v.events[0].text = `Zamówienie opłacone · ${number}`;
      const t = new Date(v.createdAt).getTime();
      return {
        id: number,
        number,
        customer: v.buyer,
        amount: v.value,
        createdAt: v.createdAt,
        method: pick(METHODS),
        txId: "TX" + Math.floor(1e8 + rnd() * 9e8),
        payment: {
          status: "paid",
          log: [
            { ts: iso(t - 9e4), text: "Utworzono płatność" },
            { ts: v.createdAt, text: "Płatność potwierdzona przez operatora" },
            { ts: iso(t + 6e4), text: `Wystawiono voucher ${v.code}` },
          ],
        },
        items: [
          { catalogId: v.catalogId, name: v.name, qty: 1, price: v.value },
        ],
        voucherCodes: [v.code],
      };
    });
    const extra: [PaymentStatus, string][] = [
      ["failed", "Płatność odrzucona przez bank (kod 05)"],
      ["pending", "Oczekiwanie na potwierdzenie operatora"],
      ["failed", "Przekroczono czas autoryzacji BLIK"],
      ["pending", "Oczekiwanie na potwierdzenie operatora"],
      ["failed", "Karta odrzucona: niewystarczające środki"],
      ["pending", "Przelew zlecony, brak potwierdzenia z banku"],
      ["failed", "Płatność odrzucona przez bank (kod 51)"],
    ];
    extra.forEach(([st, why], k) => {
      const item = pick(catalog.filter((c) => c.published));
      const name = pick(this.NAMES);
      const t = now - Math.floor(rnd() * 4.5 * DAY) - 6e5;
      const number = `ZAM-${10240 + orders.length}`;
      orders.push({
        id: number,
        number,
        customer: { name, email: mail(name) },
        amount: item.price,
        createdAt: iso(t),
        method:
          st === "pending" && k === 5
            ? "Szybki przelew"
            : pick(["BLIK", "Karta płatnicza"]),
        txId: "TX" + Math.floor(1e8 + rnd() * 9e8),
        payment: {
          status: st,
          log: [
            { ts: iso(t), text: "Utworzono płatność" },
            { ts: iso(t + 9e4), text: why },
          ],
        },
        items: [
          { catalogId: item.id, name: item.name, qty: 1, price: item.price },
        ],
        voucherCodes: [],
      });
    });
    const upcoming = bookings.filter(
      (b) => new Date(b.at).getTime() > now && b.status === "confirmed",
    );
    const ab = upcoming.filter((b) => b.partnerId !== "C").slice(0, 2),
      c1 = upcoming.find((b) => b.partnerId === "C");
    ab.forEach((b) => {
      b.conflict = "Partner zgłosił podwójną rezerwację tego terminu";
      b.status = "pending";
    });
    if (c1) {
      c1.conflict = "Brak wolnych pokoi w wybranym terminie";
      c1.status = "pending";
    }
    vouchers
      .filter((v) => !v.cancelledAt && new Date(v.validUntil).getTime() > now)
      .slice(0, 3)
      .forEach((v, k) => {
        const s = v.services.find((x) => x.status === "available");
        if (!s) return;
        const at = atTime(now - (4 + k * 3) * DAY, TIMES[s.partnerId][0]);
        bookings.push({
          ref: `${PFX[s.partnerId]}-${refSeq++}`,
          voucherCode: v.code,
          serviceId: s.id,
          partnerId: s.partnerId,
          service: s.name,
          at: iso(at),
          status: "cancelled",
          note: "Anulowana przez klienta",
        });
      });
    return {
      generatedAt: iso(now),
      partners,
      catalog,
      vouchers,
      orders,
      bookings,
      settlements: {},
      settings: {
        commission: 15,
        email: "operacje@chwila.pl",
        notifyApi: true,
      },
    };
  }
}
export const initialAdminCatalog = AdminSeed.CATALOG;
export const initialAdminPartners = AdminSeed.PARTNERS;
export const createAdminDatabase = () => AdminSeed.buildMock();
