import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { mockRequest as rawRequest } from "../src/mocks/api.ts";
import type { AppError } from "../src/lib/errors.ts";
import type { AdminDatabase, SlotDay } from "../src/types/domain.ts";
import {
  getDemoDatabase,
  invalidateDemoDatabase,
  saveDemoDatabase,
  STORAGE_KEY,
} from "../src/mocks/store.ts";
import { toPublicCatalog } from "../src/lib/catalog-mapper.ts";
import {
  addDays,
  addMonths,
  today,
  warsawDateTimeToIso,
} from "../src/lib/dates.ts";

// Responses of the demo API differ per endpoint; the tests read them freely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockRequest = (
  method: string,
  path: string,
  body?: unknown,
): Promise<any> => rawRequest(method, path, body);
const status = (code: number) => (error: unknown) =>
  (error as AppError).status === code;

const values = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (key: string) => values.get(key) || null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  },
  dispatchEvent: () => true,
};
beforeEach(() => {
  values.clear();
  invalidateDemoDatabase();
});
const order = (patch = {}) => ({
  idempotencyKey: crypto.randomUUID(),
  itemId: "v-relaks",
  qty: 1,
  buyerName: "Anna Testowa",
  buyerEmail: "anna@example.com",
  gift: false,
  recipientName: "",
  recipientEmail: "",
  message: "",
  method: "blik",
  ...patch,
});

test("month calculation handles short months and leap years", () => {
  assert.equal(addMonths("2026-08-31", 6), "2027-02-28");
  assert.equal(addMonths("2027-08-31", 6), "2028-02-29");
});

test("booking times use Warsaw timezone across summer and winter", () => {
  assert.equal(
    warsawDateTimeToIso("2026-07-10", "09:00"),
    "2026-07-10T07:00:00.000Z",
  );
  assert.equal(
    warsawDateTimeToIso("2026-12-10", "09:00"),
    "2026-12-10T08:00:00.000Z",
  );
});

test("public catalog respects admin prices, validity, publication and package components", () => {
  const database = getDemoDatabase();
  assert.equal(toPublicCatalog(database).items.length, 11);
  const service = database.catalog.find((item) => item.id === "v-relaks")!;
  service.price = 275;
  service.validityMonths = 9;
  let catalog = toPublicCatalog(database);
  assert.equal(
    catalog.items.find((item) => item.id === "v-relaks")!.price,
    275,
  );
  assert.equal(
    catalog.items.find((item) => item.id === "v-relaks")!.validityMonths,
    9,
  );
  assert.equal(
    catalog.items.find((item) => item.id === "p-reset")!.regularPrice,
    1025,
  );
  service.published = false;
  assert.ok(
    !toPublicCatalog(database).items.some((item) => item.id === "v-relaks"),
  );
});

test("shared demo survives reinitialization from browser storage", () => {
  const database = getDemoDatabase();
  database.catalog[0].price = 285;
  saveDemoDatabase(database);
  assert.equal(
    JSON.parse(values.get(STORAGE_KEY) || "null").database.catalog[0].price,
    285,
  );
  invalidateDemoDatabase();
  assert.equal(getDemoDatabase().catalog[0].price, 285);
});

test("examples cover active, partial, used and expired voucher states", async () => {
  const codes = [
    "CHW-7K2P-QX9A",
    "CHW-4M8D-LT3E",
    "CHW-9B5R-WN6H",
    "CHW-2F7C-ZK1J",
  ];
  assert.deepEqual(
    await Promise.all(
      codes.map(
        async (code) => (await mockRequest("GET", "/vouchers/" + code)).status,
      ),
    ),
    ["active", "partial", "used", "expired"],
  );
  await assert.rejects(
    mockRequest("GET", "/vouchers/CHW-0000-AAAA"),
    status(404),
  );
});

test("demo orders are validated, idempotent, use catalog prices and are visible in admin", async () => {
  for (const patch of [{ qty: 0 }, { qty: 11 }, { price: 1 }, { gift: true }])
    await assert.rejects(mockRequest("POST", "/orders", order(patch)));
  const input = order({ qty: 2 });
  const result = await mockRequest("POST", "/orders", input);
  assert.equal(result.amount, 440);
  assert.equal(result.emailSent, false);
  assert.equal(new Set(result.codes).size, 2);
  assert.deepEqual(await mockRequest("POST", "/orders", input), result);
  const database: AdminDatabase = await mockRequest("GET", "/admin/bootstrap");
  assert.equal(
    database.orders.filter((item) => item.id === result.orderId).length,
    1,
  );
  assert.ok(
    database.vouchers.some((voucher) => voucher.code === result.codes[0]),
  );
  await assert.rejects(
    mockRequest("POST", "/orders", order({ itemId: "v-plan" })),
    status(404),
  );
});

test("admin cancellation and manual changes are visible in the public checker", async () => {
  const database = getDemoDatabase(),
    voucher = database.vouchers.find(
      (voucher) => voucher.code === "CHW-7K2P-QX9A",
    )!;
  voucher.cancelledAt = new Date().toISOString();
  saveDemoDatabase(database);
  assert.equal(
    (await mockRequest("GET", "/vouchers/" + voucher.code)).status,
    "cancelled",
  );
});

test("bookings appear in admin, update vouchers and prevent a duplicate reservation", async () => {
  const result = await mockRequest("POST", "/orders", order());
  const voucher = await mockRequest("GET", "/vouchers/" + result.codes[0]);
  const calendar: { days: SlotDay[] } = await mockRequest(
    "GET",
    "/partners/masaz/slots",
  );
  const day = calendar.days.find((entry) =>
    entry.slots.some((slot) => slot.status === "free"),
  )!;
  const time = day.slots.find((slot) => slot.status === "free")!.time;
  const input = {
    code: voucher.code,
    serviceId: voucher.services[0].id,
    partnerId: "masaz",
    date: day.date,
    time,
  };
  const booking = await mockRequest("POST", "/bookings", input);
  assert.equal(booking.voucher.services[0].status, "reserved");
  assert.ok(
    getDemoDatabase().bookings.some(
      (item) => item.ref === booking.bookingNumber,
    ),
  );
  await assert.rejects(mockRequest("POST", "/bookings", input), status(409));
  const other = await mockRequest("POST", "/orders", order());
  const otherVoucher = await mockRequest("GET", "/vouchers/" + other.codes[0]);
  await assert.rejects(
    mockRequest("POST", "/bookings", {
      ...input,
      code: otherVoucher.code,
      serviceId: otherVoucher.services[0].id,
    }),
    status(409),
  );
});

test("bookings reject expired vouchers, wrong partners and unavailable/past times", async () => {
  const result = await mockRequest("POST", "/orders", order());
  const voucher = await mockRequest("GET", "/vouchers/" + result.codes[0]);
  const input = {
    code: voucher.code,
    serviceId: voucher.services[0].id,
    partnerId: "masaz",
    date: addDays(today(), -1),
    time: "03:42",
  };
  await assert.rejects(mockRequest("POST", "/bookings", input), status(422));
  await assert.rejects(
    mockRequest("POST", "/bookings", { ...input, partnerId: "hotel" }),
    status(422),
  );
  const expired = await mockRequest("GET", "/vouchers/CHW-2F7C-ZK1J");
  await assert.rejects(
    mockRequest("POST", "/bookings", {
      ...input,
      code: expired.code,
      serviceId: expired.services[3].id,
      partnerId: "fitness",
      date: addDays(today(), 1),
    }),
    status(422),
  );
});

test("public catalog exposes only the customer contact from panel settings", () => {
  const database = getDemoDatabase();
  assert.deepEqual(toPublicCatalog(database).contact, {
    email: "",
    phone: "",
    hours: "",
  });
  database.settings.contact = {
    email: " kontakt@example.test ",
    phone: "+48 600 000 000",
    hours: "pon.–pt. 9–17",
  };
  const catalog = toPublicCatalog(database);
  assert.deepEqual(catalog.contact, {
    email: "kontakt@example.test",
    phone: "+48 600 000 000",
    hours: "pon.–pt. 9–17",
  });
  const json = JSON.stringify(catalog);
  assert.ok(!json.includes(database.settings.email));
  assert.ok(!json.includes("commission"));
});

test("contact form validation accepts a proper message and rejects junk", async () => {
  const { validateContactMessage } =
    await import("../src/lib/contact-messages.ts");
  const ok = validateContactMessage({
    name: " Ania ",
    email: "Ania@Example.TEST",
    topic: "voucher",
    message: "Czy mogę przedłużyć ważność vouchera?",
  });
  assert.deepEqual(ok.errors, {});
  assert.equal(ok.value.email, "ania@example.test");
  const bad = validateContactMessage({
    name: "A",
    email: "nope",
    topic: "admin",
    message: "hej",
  });
  assert.deepEqual(Object.keys(bad.errors).sort(), [
    "email",
    "message",
    "name",
    "topic",
  ]);
});

// ── hardened import of visitor demo events (security review findings) ──
const forgedOrder = (database: AdminDatabase) => {
  const item = database.catalog.find((entry) => entry.id === "v-relaks")!;
  return {
    order: {
      id: "DEMO-ZAM-FORGED",
      number: "F-1",
      customer: { name: "Atakujący", email: "a@example.test" },
      amount: 1,
      createdAt: "2020-01-01T00:00:00.000Z",
      method: "blik",
      txId: "DEMO",
      payment: { status: "paid", log: [] },
      items: [{ catalogId: item.id, name: "Cokolwiek", qty: 1, price: 1 }],
      voucherCodes: ["CHW-FAKE-0001"],
    },
    vouchers: [
      {
        code: "CHW-FAKE-0001",
        catalogId: item.id,
        name: "Cokolwiek",
        type: "single",
        value: 1,
        buyer: { name: "Atakujący", email: "a@example.test" },
        createdAt: "2020-01-01T00:00:00.000Z",
        validUntil: "2099-12-31T23:59:59Z",
        services: [
          {
            id: "x",
            catalogId: "p-reset",
            partnerId: "C",
            regular: 1,
            name: "x",
            status: "available",
          },
        ],
      },
    ],
  };
};

test("forged order import gets catalog price, real validity and catalog services", async () => {
  const { applyOrderEvent } = await import("../src/lib/demo-import.ts");
  const database = getDemoDatabase();
  const at = new Date();
  assert.equal(applyOrderEvent(database, forgedOrder(database), at), true);
  const saved = database.orders.find((o) => o.id === "DEMO-ZAM-FORGED")!;
  const voucher = database.vouchers.find((v) => v.code === "CHW-FAKE-0001")!;
  assert.equal(saved.amount, 220);
  assert.equal(saved.items[0].price, 220);
  assert.equal(voucher.value, 220);
  assert.ok(voucher.validUntil.startsWith(addMonths(today(), 12)));
  assert.deepEqual(
    voucher.services.map((s) => s.catalogId),
    ["v-relaks"],
  );
  assert.equal(voucher.createdAt, at.toISOString());
});

test("order import rejects unpublished items and mismatched vouchers", async () => {
  const { applyOrderEvent } = await import("../src/lib/demo-import.ts");
  const database = getDemoDatabase();
  database.catalog.find((e) => e.id === "v-relaks")!.published = false;
  assert.throws(() =>
    applyOrderEvent(database, forgedOrder(database), new Date()),
  );
  database.catalog.find((e) => e.id === "v-relaks")!.published = true;
  const twoCodes = forgedOrder(database);
  twoCodes.order.items[0].qty = 2;
  assert.throws(() => applyOrderEvent(database, twoCodes, new Date()));
});

test("booking import rejects expired vouchers, past and invented slots", async () => {
  const { applyOrderEvent, applyBookingEvent } =
    await import("../src/lib/demo-import.ts");
  const database = getDemoDatabase();
  const now = new Date();
  applyOrderEvent(database, forgedOrder(database), now);
  const voucher = database.vouchers.find((v) => v.code === "CHW-FAKE-0001")!;
  const service = voucher.services[0];
  // first open weekday for the massage partner (closed on Sundays)
  let date = addDays(today(), 2);
  if (new Date(`${date}T12:00:00Z`).getUTCDay() === 0) date = addDays(date, 1);
  const booking = (patch: Record<string, string>) => ({
    booking: {
      ref: `DEMO-REZ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      voucherCode: voucher.code,
      serviceId: service.id,
      partnerId: "A" as const,
      service: "x",
      at: "2020-01-01T00:00:00.000Z",
      status: "confirmed",
      localDate: date,
      localTime: "10:30",
      ...patch,
    },
  });
  assert.throws(
    () =>
      applyBookingEvent(database, booking({ localDate: "2020-01-02" }), now),
    /przeszłości/,
  );
  assert.throws(
    () => applyBookingEvent(database, booking({ localTime: "03:17" }), now),
    /godziny/,
  );
  voucher.validUntil = "2020-01-01T23:59:59Z";
  assert.throws(() => applyBookingEvent(database, booking({}), now), /wygasł/);
  voucher.validUntil = `${addMonths(today(), 12)}T23:59:59Z`;
  assert.equal(applyBookingEvent(database, booking({}), now), true);
  assert.equal(service.status, "reserved");
  assert.equal(
    database.bookings.at(-1)!.at,
    new Date(warsawDateTimeToIso(date, "10:30")).toISOString(),
  );
});
