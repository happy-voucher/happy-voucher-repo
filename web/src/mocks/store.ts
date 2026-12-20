import { createAdminDatabase } from "./admin-seed.ts";
import { seed } from "../data/seed.ts";
import { partnerToAdmin } from "../lib/catalog-mapper.ts";
import { addDays, addMonths, today } from "../lib/dates.ts";
import type {
  AdminDatabase,
  PublicPartnerId,
  VoucherService,
} from "../types/domain.ts";

// Example vouchers from the landing mock-up (seed.issued).
interface IssuedSeed {
  code: string;
  voucherId: string;
  services: {
    id: string;
    partnerId: PublicPartnerId;
    name: string;
    status: VoucherService["status"];
    usedAt?: string;
  }[];
}

export const STORAGE_KEY = "happy-voucher:demo:v1";
export const DATA_EVENT = "happy-voucher:data";
let memory: AdminDatabase | undefined;
let storageKey = STORAGE_KEY;

export function setDemoIdentity(uid: string | null | undefined) {
  const next = uid ? `${STORAGE_KEY}:${uid}` : STORAGE_KEY;
  if (next !== storageKey) {
    storageKey = next;
    memory = undefined;
  }
}

export function clearDemoCache(uid: string | undefined) {
  if (typeof window !== "undefined" && uid)
    window.localStorage.removeItem(`${STORAGE_KEY}:${uid}`);
  setDemoIdentity(null);
}

export function createDemoDatabase(): AdminDatabase {
  const database = createAdminDatabase();
  database.demoOrders = {};
  const priceOf = (id: string | undefined) =>
    database.catalog.find((entry) => entry.id === id)?.price || 0;
  for (const original of Object.values(seed.issued) as IssuedSeed[]) {
    const item = database.catalog.find(
      (entry) => entry.id === original.voucherId,
    );
    if (!item) continue;
    const expired = original.code === "CHW-2F7C-ZK1J";
    const createdAt = `${addDays(today(), expired ? -220 : -30)}T12:00:00Z`;
    const services = original.services.map((service): VoucherService => {
      const partnerId = partnerToAdmin[service.partnerId];
      const catalogId =
        item.type === "package"
          ? (item.components || []).find(
              (id) =>
                database.catalog.find((entry) => entry.id === id)?.partnerId ===
                partnerId,
            ) || item.id
          : item.id;
      return {
        ...service,
        partnerId,
        catalogId,
        regular: priceOf(catalogId),
        ...(service.usedAt
          ? { usedAt: `${addDays(today(), expired ? -90 : -7)}T12:00:00Z` }
          : {}),
      };
    });
    database.vouchers.push({
      code: original.code,
      catalogId: item.id,
      name: item.name,
      type: item.type,
      value: item.price,
      createdAt,
      validUntil: `${expired ? addDays(today(), -20) : addMonths(today(), 11)}T23:59:59Z`,
      buyer: { name: "Odbiorca demonstracyjny", email: "demo@example.com" },
      partners: [...new Set(services.map((service) => service.partnerId))],
      services,
      events: [
        {
          ts: createdAt,
          kind: "manual",
          text: "Przykładowy voucher z makiety strony głównej",
        },
      ],
      manual: { reason: "Przykład demonstracyjny", by: "Demo" },
    });
  }
  return database;
}

export function getDemoDatabase(): AdminDatabase {
  if (memory) return memory;
  if (typeof window !== "undefined") {
    try {
      const stored = JSON.parse(
        window.localStorage.getItem(storageKey) || "null",
      );
      if (
        stored?.version === 1 &&
        Array.isArray(stored.database?.catalog) &&
        Array.isArray(stored.database?.vouchers)
      ) {
        const database = stored.database as AdminDatabase;
        memory = database;
        return database;
      }
    } catch {
      /* Blocked browser storage uses an in-memory demo for this tab. */
    }
  }
  const database = createDemoDatabase();
  memory = database;
  return database;
}

export function saveDemoDatabase(database: AdminDatabase) {
  memory = database;
  if (typeof window === "undefined") return;
  // Do not claim a durable save if storage is full or blocked.
  window.localStorage.setItem(
    storageKey,
    JSON.stringify({ version: 1, database }),
  );
  window.dispatchEvent(new CustomEvent(DATA_EVENT));
}

export function invalidateDemoDatabase() {
  memory = undefined;
}

export function subscribeDemoDatabase(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey) {
      invalidateDemoDatabase();
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(DATA_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(DATA_EVENT, callback);
  };
}

export function replaceDemoDatabase(database: AdminDatabase, notify = true) {
  memory = database;
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    storageKey,
    JSON.stringify({ version: 1, database }),
  );
  if (notify) window.dispatchEvent(new CustomEvent(DATA_EVENT));
}
