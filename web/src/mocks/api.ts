import { z } from "zod";
import { getDemoDatabase, saveDemoDatabase } from "./store.ts";
import {
  partnerToAdmin,
  partnerToPublic,
  toPublicCatalog,
} from "../lib/catalog-mapper.ts";
import { seed } from "../data/seed.ts";
import {
  addDays,
  addMonths,
  today,
  warsawDateTimeToIso,
} from "../lib/dates.ts";
import { AppError } from "../lib/errors.ts";
import type {
  AdminDatabase,
  CatalogItem,
  Customer,
  PublicPartnerId,
  PublicVoucherView,
  SlotDay,
  Voucher,
} from "../types/domain.ts";

type Schedule = {
  closedWeekdays: number[];
  times: string[];
  byWeekday?: Record<number, string[]>;
};

function fail(status: number, message: string): never {
  throw new AppError(message, { status });
}
const codeSchema = z.string().regex(/^CHW-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
const orderSchema = z
  .object({
    idempotencyKey: z.uuid(),
    itemId: z.string(),
    qty: z.number().int().min(1).max(10),
    buyerName: z.string().trim().min(2).max(120),
    buyerEmail: z.email().max(254),
    gift: z.boolean(),
    recipientName: z.string().max(120),
    recipientEmail: z.union([z.email(), z.literal("")]),
    message: z.string().max(240),
    method: z.enum(["blik", "card", "transfer"]),
  })
  .strict()
  .refine(
    (order) =>
      !order.gift ||
      (order.recipientName.trim().length >= 2 && order.recipientEmail),
    { message: "Uzupełnij dane odbiorcy." },
  );

function generateCode(database: AdminDatabase): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = () =>
    Array.from(
      crypto.getRandomValues(new Uint8Array(4)),
      (value) => chars[value % chars.length],
    ).join("");
  let code: string;
  do {
    code = `CHW-${part()}-${part()}`;
  } while (database.vouchers.some((voucher) => voucher.code === code));
  return code;
}

export function toPublicVoucher(voucher: Voucher): PublicVoucherView {
  const usedCount = voucher.services.filter(
    (service) => service.status === "used",
  ).length;
  const status: PublicVoucherView["status"] = voucher.cancelledAt
    ? "cancelled"
    : usedCount === voucher.services.length
      ? "used"
      : voucher.validUntil.slice(0, 10) < today()
        ? "expired"
        : usedCount
          ? "partial"
          : "active";
  return {
    code: voucher.code,
    name: voucher.name,
    voucherId: voucher.catalogId,
    purchasedAt: voucher.createdAt.slice(0, 10),
    validUntil: voucher.validUntil.slice(0, 10),
    status,
    usedCount,
    total: voucher.services.length,
    services: voucher.services.map((service) => ({
      id: service.id,
      name: service.name,
      partnerId: partnerToPublic[service.partnerId],
      status: service.status,
      usedAt: service.usedAt?.slice(0, 10),
      reservedFor:
        service.status === "reserved" && service.bookingAt
          ? {
              date: service.bookingAt.slice(0, 10),
              time: new Date(service.bookingAt).toLocaleTimeString("pl-PL", {
                timeZone: "Europe/Warsaw",
                hour: "2-digit",
                minute: "2-digit",
              }),
            }
          : undefined,
    })),
  };
}

const hash = (text: string) =>
  [...text].reduce(
    (result, char) => (result * 31 + char.charCodeAt(0)) >>> 0,
    0,
  );
function slots(
  database: AdminDatabase,
  id: string,
): { partnerId: string; days: SlotDay[] } {
  const schedule = (seed.schedules as Record<string, Schedule>)[id];
  if (!schedule) fail(404, "Nie znaleziono partnera.");
  return {
    partnerId: id,
    days: Array.from({ length: 14 }, (_, index) => {
      const date = addDays(today(), index + 1);
      const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
      const closed = schedule.closedWeekdays.includes(weekday);
      const times = closed
        ? []
        : schedule.byWeekday?.[weekday] || schedule.times;
      return {
        date,
        closed,
        slots: times.map((time): SlotDay["slots"][number] => ({
          time,
          status:
            hash(date + time + id) % 3 === 0 ||
            database.bookings.some(
              (booking) =>
                booking.partnerId === partnerToAdmin[id as PublicPartnerId] &&
                booking.status !== "cancelled" &&
                booking.localDate === date &&
                booking.localTime === time,
            )
              ? "taken"
              : "free",
        })),
      };
    }),
  };
}

function makeVoucher(
  database: AdminDatabase,
  item: CatalogItem,
  customer: Customer,
  months = item.validityMonths,
): Voucher {
  const code = generateCode(database);
  const parts =
    item.type === "package"
      ? (item.components || []).map((id) =>
          database.catalog.find((entry) => entry.id === id)!,
        )
      : Array.from({ length: item.count || 1 }, () => item);
  const voucher: Voucher = {
    code,
    catalogId: item.id,
    name: item.name,
    type: item.type,
    value: item.price,
    buyer: customer,
    createdAt: new Date().toISOString(),
    validUntil: `${addMonths(today(), months)}T23:59:59Z`,
    partners: [...new Set(parts.map((part) => part.partnerId!))],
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
    events: [],
  };
  database.vouchers.push(voucher);
  return voucher;
}

export async function mockRequest(
  method: string,
  path: string,
  body?: unknown,
): Promise<unknown> {
  const database = getDemoDatabase();
  if (method === "GET" && path === "/catalog") return toPublicCatalog(database);
  if (method === "GET" && path === "/admin/bootstrap") return database;
  const match = path.match(/^\/vouchers\/(CHW-[A-Z0-9]{4}-[A-Z0-9]{4})$/);
  if (method === "GET" && match) {
    const voucher = database.vouchers.find(
      (voucher) => voucher.code === match[1],
    );
    if (!voucher) fail(404, "Nie znaleźliśmy tego kodu.");
    return toPublicVoucher(voucher);
  }
  const partner = path.match(/^\/partners\/(\w+)\/slots$/);
  if (method === "GET" && partner) return slots(database, partner[1]);
  if (method === "POST" && path === "/orders") {
    const order = orderSchema.parse(body);
    const item = database.catalog.find(
      (item) => item.id === order.itemId && item.published,
    );
    if (!item) fail(404, "Wybrany voucher nie jest dostępny.");
    database.demoOrders ||= {};
    const previous = database.demoOrders[order.idempotencyKey];
    if (previous) return previous;
    const orderId = `DEMO-ZAM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const customer: Customer = {
      name: order.buyerName,
      email: order.buyerEmail,
    };
    const vouchers = Array.from({ length: order.qty }, () => {
      const voucher = makeVoucher(database, item, customer);
      voucher.orderNo = orderId;
      voucher.events.push({
        ts: voucher.createdAt,
        kind: "order",
        text: `Zamówienie demonstracyjne · ${orderId}`,
      });
      return voucher;
    });
    const createdAt = new Date().toISOString();
    database.orders.push({
      id: orderId,
      number: orderId,
      customer,
      amount: item.price * order.qty,
      createdAt,
      method: {
        blik: "BLIK",
        card: "Karta płatnicza",
        transfer: "Szybki przelew",
      }[order.method],
      txId: "DEMO",
      payment: {
        status: "paid",
        log: [
          { ts: createdAt, text: "Płatność symulowana, bez pobrania środków" },
        ],
      },
      items: [
        {
          catalogId: item.id,
          name: item.name,
          qty: order.qty,
          price: item.price,
        },
      ],
      voucherCodes: vouchers.map((voucher) => voucher.code),
    });
    const result = {
      orderId,
      codes: vouchers.map((voucher) => voucher.code),
      amount: item.price * order.qty,
      validUntil: vouchers[0].validUntil.slice(0, 10),
      email: order.gift ? order.recipientEmail : order.buyerEmail,
      mode: "demo",
      emailSent: false,
    };
    database.demoOrders[order.idempotencyKey] = result;
    saveDemoDatabase(database);
    return result;
  }
  if (method === "POST" && path === "/bookings") {
    const input = z
      .object({
        code: codeSchema,
        serviceId: z.string(),
        partnerId: z.enum(["masaz", "fitness", "hotel"]),
        date: z.iso.date(),
        time: z.string().regex(/^\d{2}:\d{2}$/),
      })
      .strict()
      .parse(body);
    const voucher = database.vouchers.find(
      (voucher) => voucher.code === input.code,
    );
    if (!voucher) fail(404, "Nie znaleźliśmy vouchera.");
    if (
      voucher.cancelledAt ||
      voucher.validUntil.slice(0, 10) < input.date ||
      voucher.validUntil.slice(0, 10) < today()
    )
      fail(422, "Voucher jest nieważny dla tego terminu.");
    const service = voucher.services.find(
      (service) =>
        service.id === input.serviceId &&
        service.partnerId === partnerToAdmin[input.partnerId],
    );
    if (!service) fail(422, "Nieprawidłowa usługa.");
    if (service.status !== "available")
      fail(409, "Ta usługa została już wykorzystana lub zarezerwowana.");
    const slot = slots(database, input.partnerId)
      .days.find((day) => day.date === input.date)
      ?.slots.find((slot) => slot.time === input.time);
    if (!slot) fail(422, "Wybierz termin z kalendarza.");
    if (slot.status !== "free")
      fail(409, "Ten termin jest już zajęty. Wybierz inny.");
    const ref = `DEMO-REZ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const at = warsawDateTimeToIso(input.date, input.time);
    database.bookings.push({
      ref,
      voucherCode: input.code,
      serviceId: input.serviceId,
      partnerId: service.partnerId,
      service: service.name,
      at: new Date(at).toISOString(),
      localDate: input.date,
      localTime: input.time,
      status: "confirmed",
    });
    service.status = "reserved";
    service.bookingRef = ref;
    service.bookingAt = new Date(at).toISOString();
    voucher.events.push({
      ts: new Date().toISOString(),
      kind: "booking",
      text: `Rezerwacja demonstracyjna · ${ref}`,
    });
    saveDemoDatabase(database);
    return {
      bookingNumber: ref,
      mode: "demo",
      emailSent: false,
      voucher: toPublicVoucher(voucher),
    };
  }
  return fail(404, "Nieobsługiwane żądanie demonstracyjne.");
}
