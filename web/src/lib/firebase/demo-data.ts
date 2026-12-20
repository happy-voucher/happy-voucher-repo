import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { z } from "zod";
import { getDemoFirestore } from "./firestore.ts";
import { ensureDemoIdentity, getFirebaseAuth } from "./auth.ts";
import { isAdministrator } from "./config.ts";
import {
  getDemoDatabase,
  replaceDemoDatabase,
  setDemoIdentity,
  DATA_EVENT,
} from "../../mocks/store.ts";
import { mockRequest, toPublicVoucher } from "../../mocks/api.ts";
import { toPublicCatalog, partnerToAdmin } from "../catalog-mapper.ts";
import { warsawDateTimeToIso } from "../dates.ts";
import {
  applyBookingEvent,
  applyOrderEvent,
  eventTime,
} from "../demo-import.ts";
import { limiterBump, limiterRef } from "../rate-limit.ts";
import type { User } from "firebase/auth";
import type { Unsubscribe } from "firebase/firestore";
import type {
  AdminDatabase,
  CatalogItem,
  PublicCatalog,
  PublicVoucherView,
  Voucher,
  VoucherService,
} from "../../types/domain.ts";

// A visitor event document as stored in hvDemoEvents.
interface DemoEventDoc {
  id: string;
  kind?: string;
  payload?: string;
  createdAt?: { toMillis?: () => number; toDate?: () => Date };
}

const ADMIN_PATH = ["hvDemoAdmin", "state"] as const;
const PUBLIC_PATH = ["hvDemoPublic", "catalog"] as const;
let publicCatalog: PublicCatalog | undefined;
let stopPublicWatch: Unsubscribe | undefined;
let hydratedUid: string | undefined;
let saveQueue: Promise<unknown> = Promise.resolve();

function decodeDatabase(payload: string): AdminDatabase {
  const value = JSON.parse(payload);
  if (
    !value ||
    !["catalog", "partners", "vouchers", "orders", "bookings"].every((key) =>
      Array.isArray(value[key]),
    ) ||
    !value.settings
  ) {
    throw new Error(
      "Dane demonstracyjne w Firebase mają nieprawidłowy format.",
    );
  }
  return value;
}
function boundedJson(value: unknown, maximum: number): string {
  const json = JSON.stringify(value);
  if (new TextEncoder().encode(json).length > maximum)
    throw new Error(
      "Zbiór danych demo przekracza limit. Wyeksportuj dane przed dalszym testowaniem.",
    );
  return json;
}
function requireAdmin() {
  if (!isAdministrator(getFirebaseAuth().currentUser))
    throw new Error("Zaloguj się jako administrator.");
}
const union = <T extends object>(
  previous: T[] = [],
  next: T[] = [],
  key: keyof T,
): T[] => [
  ...new Map([...previous, ...next].map((item) => [item[key], item])).values(),
];

export function persistFirebaseAdmin(
  database: AdminDatabase,
): Promise<AdminDatabase> {
  requireAdmin();
  const snapshot: AdminDatabase = JSON.parse(JSON.stringify(database));
  const task = saveQueue.then(() =>
    runTransaction(getDemoFirestore(), async (transaction) => {
      const adminRef = doc(getDemoFirestore(), ...ADMIN_PATH);
      const previous = await transaction.get(adminRef);
      const remote = previous.exists()
        ? decodeDatabase(previous.data().payload)
        : null;
      const merged: AdminDatabase = remote
        ? {
            ...snapshot,
            vouchers: union(remote.vouchers, snapshot.vouchers, "code"),
            orders: union(remote.orders, snapshot.orders, "id"),
            bookings: union(remote.bookings, snapshot.bookings, "ref"),
            processedDemoEvents: [
              ...new Set([
                ...(remote.processedDemoEvents || []),
                ...(snapshot.processedDemoEvents || []),
              ]),
            ],
          }
        : snapshot;
      transaction.set(adminRef, {
        version: 1,
        revision: (previous.data()?.revision || 0) + 1,
        payload: boundedJson(merged, 650000),
        updatedAt: serverTimestamp(),
      });
      transaction.set(doc(getDemoFirestore(), ...PUBLIC_PATH), {
        version: 1,
        payload: boundedJson(toPublicCatalog(merged), 150000),
        updatedAt: serverTimestamp(),
      });
      for (const voucher of merged.vouchers) {
        const publicView = toPublicVoucher(voucher);
        const previousVoucher = remote?.vouchers.find(
          (entry) => entry.code === voucher.code,
        );
        if (
          previousVoucher &&
          JSON.stringify(toPublicVoucher(previousVoucher)) ===
            JSON.stringify(publicView)
        )
          continue;
        transaction.set(
          doc(getDemoFirestore(), "hvDemoVoucherViews", voucher.code),
          {
            version: 1,
            code: voucher.code,
            payload: boundedJson(publicView, 20000),
            updatedAt: serverTimestamp(),
          },
        );
      }
      return merged;
    }),
  );
  saveQueue = task.catch(() => {});
  return task;
}

export async function bootstrapFirebaseAdmin() {
  const user = await ensureDemoIdentity();
  requireAdmin();
  setDemoIdentity(user.uid);
  const snapshot = await getDoc(doc(getDemoFirestore(), ...ADMIN_PATH));
  const database = snapshot.exists()
    ? decodeDatabase(snapshot.data().payload)
    : await persistFirebaseAdmin(getDemoDatabase());
  replaceDemoDatabase(database, false);
  return database;
}

const text = z.string().min(1).max(500);
const code = z.string().regex(/^CHW-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
const iso = z.string().datetime({ offset: true });
const buyer = z.object({
  name: z.string().min(2).max(120),
  email: z.email().max(254),
});
const serviceSchema = z
  .object({
    id: text,
    catalogId: text,
    partnerId: z.enum(["A", "B", "C"]),
    regular: z.number().min(0).max(20000),
    name: text,
    status: z.enum(["available", "reserved", "used"]),
  })
  .passthrough();
const voucherSchema = z
  .object({
    code,
    catalogId: text,
    name: text,
    type: z.enum(["single", "package"]),
    value: z.number().min(1).max(20000),
    buyer,
    createdAt: iso,
    validUntil: iso,
    services: z.array(serviceSchema).min(1).max(20),
  })
  .passthrough();
const orderEvent = z.object({
  order: z.object({
    id: z.string().startsWith("DEMO-ZAM-").max(80),
    number: text,
    customer: buyer,
    amount: z.number().min(1).max(200000),
    createdAt: iso,
    method: text,
    txId: z.literal("DEMO"),
    payment: z.object({
      status: z.literal("paid"),
      log: z.array(z.object({ ts: iso, text })).max(5),
    }),
    items: z
      .array(
        z.object({
          catalogId: text,
          name: text,
          qty: z.number().int().min(1).max(10),
          price: z.number().min(1).max(20000),
        }),
      )
      .length(1),
    voucherCodes: z.array(code).min(1).max(10),
  }),
  vouchers: z.array(voucherSchema).min(1).max(10),
});
const bookingEvent = z.object({
  booking: z.object({
    ref: z.string().startsWith("DEMO-REZ-").max(80),
    voucherCode: code,
    serviceId: text,
    partnerId: z.enum(["A", "B", "C"]),
    service: text,
    at: iso,
    status: z.literal("confirmed"),
    localDate: z.iso.date(),
    localTime: z.string().regex(/^\d{2}:\d{2}$/),
  }),
});

function importEvent(database: AdminDatabase, event: DemoEventDoc): boolean {
  database.processedDemoEvents ||= [];
  if (database.processedDemoEvents.includes(event.id)) return false;
  try {
    const at = eventTime(event);
    const decoded = JSON.parse(event.payload || "null");
    if (event.kind === "order")
      applyOrderEvent(database, orderEvent.parse(decoded), at);
    else applyBookingEvent(database, bookingEvent.parse(decoded), at);
  } catch {
    /* Invalid or manipulated visitor input never becomes an admin record. */
  }
  database.processedDemoEvents.push(event.id);
  // processed either way, so the event is never retried
  return true;
}

export function subscribeFirebaseAdmin(
  onChange: (database: AdminDatabase) => void,
  onError: (error: unknown) => void,
): () => void {
  requireAdmin();
  const stopState = onSnapshot(
    doc(getDemoFirestore(), ...ADMIN_PATH),
    (snapshot) => {
      if (!snapshot.exists() || snapshot.metadata.hasPendingWrites) return;
      try {
        onChange(decodeDatabase(snapshot.data().payload));
      } catch (error) {
        onError(error);
      }
    },
    onError,
  );
  let importQueue: Promise<void> = Promise.resolve();
  // Real-time snapshots are needed to show incoming demo orders while the panel is open.
  const stopEvents = onSnapshot(
    collection(getDemoFirestore(), "hvDemoEvents"),
    (snapshot) => {
      const events = snapshot.docs
        .map((document): DemoEventDoc => ({
          ...document.data(),
          id: document.id,
        }))
        .sort(
          (a, b) =>
            (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0),
        );
      importQueue = importQueue
        .then(async () => {
          const current = await getDoc(doc(getDemoFirestore(), ...ADMIN_PATH));
          if (!current.exists()) return;
          const database = decodeDatabase(current.data().payload);
          let changed = false;
          for (const event of events)
            changed = importEvent(database, event) || changed;
          if (changed) await persistFirebaseAdmin(database);
        })
        .catch(onError);
    },
    onError,
  );
  return () => {
    stopState();
    stopEvents();
  };
}

function syncPublicCatalog(catalog: PublicCatalog) {
  const database = getDemoDatabase();
  const ids = new Set(catalog.items.map((item) => item.id));
  database.catalog.forEach((item) => {
    item.published = ids.has(item.id);
  });
  for (const item of catalog.items) {
    const previous = database.catalog.find((entry) => entry.id === item.id);
    const value: CatalogItem = {
      ...(previous || {}),
      id: item.id,
      type: item.type,
      name: previous?.name || item.name,
      price: item.price,
      validityMonths: item.validityMonths,
      description: item.description,
      published: true,
      ...(item.type === "single"
        ? {
            partnerId: item.partnerId
              ? partnerToAdmin[item.partnerId]
              : undefined,
          }
        : {
            regularPrice: item.regularPrice,
            components: (item.components || [])
              .map(
                (component) =>
                  component.catalogId ||
                  database.catalog.find(
                    (entry) => entry.name === component.service,
                  )?.id,
              )
              .filter((id): id is string => Boolean(id)),
          }),
    };
    if (previous) Object.assign(previous, value);
    else database.catalog.push(value);
  }
  replaceDemoDatabase(database, false);
}
async function hydrateVisitor(user: User) {
  setDemoIdentity(user.uid);
  if (hydratedUid === user.uid) return;
  const snapshot = await getDocs(
    query(
      collection(getDemoFirestore(), "hvDemoEvents"),
      where("ownerUid", "==", user.uid),
    ),
  );
  const database = getDemoDatabase();
  for (const event of snapshot.docs
    .map((document): DemoEventDoc => ({ ...document.data(), id: document.id }))
    .sort(
      (a, b) =>
        (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0),
    ))
    importEvent(database, event);
  replaceDemoDatabase(database, false);
  hydratedUid = user.uid;
}

function applyPublicVoucher(view: PublicVoucherView) {
  const database = getDemoDatabase();
  const previous = database.vouchers.find(
    (voucher) => voucher.code === view.code,
  );
  const item = database.catalog.find((item) => item.id === view.voucherId);
  const next: Voucher = {
    ...(previous || {}),
    partners: [],
    code: view.code,
    catalogId: view.voucherId,
    name: view.name,
    type: item?.type || "single",
    value: previous?.value || item?.price || 0,
    buyer: previous?.buyer || {
      name: "Odbiorca demonstracyjny",
      email: "demo@example.com",
    },
    createdAt: `${view.purchasedAt}T12:00:00Z`,
    validUntil: `${view.validUntil}T23:59:59Z`,
    events: previous?.events || [],
    services: view.services.map((service): VoucherService => {
      const before = previous?.services.find(
        (entry) => entry.id === service.id,
      );
      const partnerId = partnerToAdmin[service.partnerId];
      if (
        service.status === "available" &&
        before?.status === "reserved" &&
        before.bookingRef?.startsWith("DEMO-REZ-")
      )
        return before;
      const catalogId =
        before?.catalogId ||
        (item?.type === "package"
          ? (item.components || []).find(
              (id) =>
                database.catalog.find((entry) => entry.id === id)?.partnerId ===
                partnerId,
            )
          : item?.id) ||
        view.voucherId;
      return {
        ...before,
        id: service.id,
        name: service.name,
        partnerId,
        catalogId,
        regular:
          before?.regular ||
          database.catalog.find((entry) => entry.id === catalogId)?.price ||
          0,
        status: service.status,
        ...(service.usedAt ? { usedAt: `${service.usedAt}T12:00:00Z` } : {}),
        ...(service.reservedFor
          ? {
              bookingAt: warsawDateTimeToIso(
                service.reservedFor.date,
                service.reservedFor.time,
              ),
            }
          : {}),
      };
    }),
  };
  next.partners = [
    ...new Set(next.services.map((service) => service.partnerId)),
  ];
  if (view.status === "cancelled")
    next.cancelledAt ||= new Date().toISOString();
  if (previous) Object.assign(previous, next);
  else database.vouchers.push(next);
  replaceDemoDatabase(database, false);
}
async function recordEvent(
  user: User,
  id: string,
  kind: "order" | "booking",
  payload: unknown,
) {
  const reference = doc(
    getDemoFirestore(),
    "hvDemoEvents",
    `${user.uid}_${id}`,
  );
  const limiter = limiterRef(user.uid);
  await runTransaction(getDemoFirestore(), async (transaction) => {
    const previous = await transaction.get(reference);
    const limit = await transaction.get(limiter);
    if (!previous.exists()) {
      transaction.set(
        limiter,
        limiterBump("event", limit.exists() ? limit.data() : undefined),
        { merge: true },
      );
      transaction.set(reference, {
        version: 1,
        ownerUid: user.uid,
        kind,
        payload: boundedJson(payload, 64000),
        createdAt: serverTimestamp(),
      });
    }
  });
}

export async function firebaseDemoRequest(
  method: string,
  path: string,
  body?: unknown,
): Promise<unknown> {
  const user = await ensureDemoIdentity();
  setDemoIdentity(user.uid);
  if (path === "/admin/bootstrap") return bootstrapFirebaseAdmin();
  await hydrateVisitor(user);
  if (!stopPublicWatch)
    stopPublicWatch = onSnapshot(
      doc(getDemoFirestore(), ...PUBLIC_PATH),
      (snapshot) => {
        if (!snapshot.exists()) return;
        try {
          const parsed = JSON.parse(snapshot.data().payload) as PublicCatalog;
          publicCatalog = parsed;
          syncPublicCatalog(parsed);
          window.dispatchEvent(new CustomEvent(DATA_EVENT));
        } catch {
          /* A malformed public snapshot is not used. */
        }
      },
      () => {},
    );
  if (method === "GET" && path === "/catalog") {
    const snapshot = await getDoc(doc(getDemoFirestore(), ...PUBLIC_PATH));
    if (snapshot.exists()) {
      const parsed = JSON.parse(snapshot.data().payload) as PublicCatalog;
      publicCatalog = parsed;
      syncPublicCatalog(parsed);
      return parsed;
    }
  }
  const code =
    method === "GET" &&
    path.match(/^\/vouchers\/(CHW-[A-Z0-9]{4}-[A-Z0-9]{4})$/)?.[1];
  if (code) {
    const snapshot = await getDoc(
      doc(getDemoFirestore(), "hvDemoVoucherViews", code),
    );
    if (snapshot.exists())
      applyPublicVoucher(JSON.parse(snapshot.data().payload));
  }
  const result = await mockRequest(method, path, body);
  if (method === "POST" && path === "/orders") {
    const database = getDemoDatabase();
    const order = result as { orderId: string; codes: string[] };
    const { idempotencyKey } = body as { idempotencyKey: string };
    await recordEvent(user, idempotencyKey, "order", {
      order: database.orders.find((entry) => entry.id === order.orderId),
      vouchers: database.vouchers.filter((voucher) =>
        order.codes.includes(voucher.code),
      ),
    });
  }
  if (method === "POST" && path === "/bookings") {
    const { bookingNumber } = result as { bookingNumber: string };
    await recordEvent(user, bookingNumber, "booking", {
      booking: getDemoDatabase().bookings.find(
        (booking) => booking.ref === bookingNumber,
      ),
    });
  }
  return result;
}
