// Turns a visitor's demo event (already schema-checked) into admin records.
// Nothing that matters is taken from the visitor: prices, validity, services
// and dates come from the admin catalog and the server timestamp of the
// event (Firestore rules force createdAt == request.time). Anything that
// does not add up is rejected.
import { seed } from "../data/seed.ts";
import { partnerToPublic } from "./catalog-mapper.ts";
import { addMonths, warsawDateTimeToIso } from "./dates.ts";
import type {
  AdminDatabase,
  Booking,
  CatalogItem,
  Customer,
  Order,
  VoucherService,
} from "../types/domain.ts";

// Shapes after the zod schemas in firebase/demo-data accepted the payload.
export interface OrderEventPayload {
  order: Pick<Order, "id" | "number" | "customer" | "method"> & {
    items: { catalogId: string; qty: number }[];
    voucherCodes: string[];
  };
  vouchers: { code: string; catalogId: string; buyer: Customer }[];
}
export interface BookingEventPayload {
  booking: Pick<Booking, "ref" | "voucherCode" | "serviceId" | "partnerId"> & {
    localDate: string;
    localTime: string;
  };
}
type Schedule = {
  closedWeekdays: number[];
  times: string[];
  byWeekday?: Record<number, string[]>;
};

const warsawDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Warsaw",
});
const MAX_AHEAD_DAYS = 60;

function reject(reason: string): never {
  throw new Error(reason);
}

export function eventTime(event: { createdAt?: unknown }): Date {
  const value = event.createdAt as { toDate?: () => Date } | Date | undefined;
  const date = value instanceof Date ? value : value?.toDate?.() || null;
  if (!date || Number.isNaN(date.getTime())) reject("Brak czasu serwera");
  return date;
}

function buildServices(
  database: AdminDatabase,
  item: CatalogItem,
  code: string,
): { partners: CatalogItem["partnerId"][]; services: VoucherService[] } {
  const parts =
    item.type === "package"
      ? (item.components || []).map((id) => {
          const part = database.catalog.find((entry) => entry.id === id);
          if (!part) reject("Pakiet zawiera nieznaną usługę");
          return part;
        })
      : Array.from({ length: item.count || 1 }, () => item);
  return {
    partners: [...new Set(parts.map((part) => part.partnerId))],
    services: parts.map((part, index) => ({
      id: `${code}-${index}`,
      catalogId: part.id,
      partnerId: part.partnerId!,
      regular: item.type === "package" ? part.price : item.price / parts.length,
      name: item.count
        ? `${item.serviceName} (${index + 1}/${parts.length})`
        : part.name,
      status: "available" as const,
    })),
  };
}

export function applyOrderEvent(
  database: AdminDatabase,
  payload: OrderEventPayload,
  at: Date,
): boolean {
  const line = payload.order.items[0];
  const item = database.catalog.find((entry) => entry.id === line.catalogId);
  if (!item || !item.published) reject("Usługa niedostępna w sprzedaży");
  const qty = line.qty;
  const codes = payload.order.voucherCodes;
  if (codes.length !== qty || payload.vouchers.length !== qty)
    reject("Liczba voucherów nie zgadza się z zamówieniem");
  if (
    !payload.vouchers.every(
      (voucher, index) =>
        voucher.code === codes[index] && voucher.catalogId === item.id,
    )
  )
    reject("Vouchery nie pasują do zamówienia");
  if (
    database.orders.some((order) => order.id === payload.order.id) ||
    codes.some((code) => database.vouchers.some((v) => v.code === code))
  )
    return false;

  const createdAt = at.toISOString();
  const validUntil = `${addMonths(warsawDay.format(at), item.validityMonths)}T23:59:59Z`;
  database.orders.push({
    id: payload.order.id,
    number: payload.order.number,
    customer: payload.order.customer,
    amount: item.price * qty,
    createdAt,
    method: payload.order.method,
    txId: "DEMO",
    payment: {
      status: "paid",
      log: [
        { ts: createdAt, text: "Płatność symulowana, bez pobrania środków" },
      ],
    },
    items: [{ catalogId: item.id, name: item.name, qty, price: item.price }],
    voucherCodes: [...codes],
  });
  for (const voucher of payload.vouchers) {
    const built = buildServices(database, item, voucher.code);
    database.vouchers.push({
      code: voucher.code,
      catalogId: item.id,
      name: item.name,
      type: item.type,
      value: item.price,
      buyer: voucher.buyer,
      createdAt,
      validUntil,
      orderNo: payload.order.id,
      partners: built.partners.filter((id): id is NonNullable<typeof id> =>
        Boolean(id),
      ),
      services: built.services,
      events: [
        {
          ts: createdAt,
          kind: "order",
          text: `Zamówienie demo zapisane w Firebase · ${payload.order.id}`,
        },
      ],
    });
  }
  return true;
}

export function applyBookingEvent(
  database: AdminDatabase,
  payload: BookingEventPayload,
  at: Date,
): boolean {
  const booking = payload.booking;
  if (database.bookings.some((entry) => entry.ref === booking.ref))
    return false;
  const voucher = database.vouchers.find(
    (entry) => entry.code === booking.voucherCode,
  );
  if (!voucher || voucher.cancelledAt) reject("Voucher nieaktywny");
  if (new Date(voucher.validUntil) < at) reject("Voucher wygasł");
  const service = voucher.services.find(
    (entry) =>
      entry.id === booking.serviceId && entry.partnerId === booking.partnerId,
  );
  if (!service || service.status !== "available")
    reject("Usługa niedostępna na tym voucherze");

  // the visit itself: a real opening slot, in the future, before expiry
  const visit = new Date(
    warsawDateTimeToIso(booking.localDate, booking.localTime),
  );
  if (Number.isNaN(visit.getTime())) reject("Zły termin");
  if (visit <= at) reject("Termin w przeszłości");
  if (visit.getTime() - at.getTime() > MAX_AHEAD_DAYS * 86400000)
    reject("Termin zbyt odległy");
  if (visit > new Date(voucher.validUntil)) reject("Termin po dacie ważności");
  const schedule = (seed.schedules as Record<string, Schedule>)[
    partnerToPublic[booking.partnerId]
  ];
  const weekday = new Date(`${booking.localDate}T12:00:00Z`).getUTCDay();
  const times = schedule?.closedWeekdays.includes(weekday)
    ? []
    : schedule?.byWeekday?.[weekday] || schedule?.times || [];
  if (!times.includes(booking.localTime))
    reject("Partner nie ma takiej godziny");
  if (
    database.bookings.some(
      (entry) =>
        entry.partnerId === booking.partnerId &&
        entry.status !== "cancelled" &&
        entry.localDate === booking.localDate &&
        entry.localTime === booking.localTime,
    )
  )
    reject("Termin zajęty");

  database.bookings.push({
    ...booking,
    service: service!.name,
    at: visit.toISOString(),
    status: "confirmed",
  });
  service!.status = "reserved";
  service!.bookingRef = booking.ref;
  service!.bookingAt = visit.toISOString();
  voucher!.events.push({
    ts: at.toISOString(),
    kind: "booking",
    text: `Rezerwacja demo · ${booking.ref}`,
  });
  return true;
}
