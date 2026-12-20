import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { readApiResponse } from "../src/lib/api-response.ts";
import { AppError } from "../src/lib/errors.ts";

test("Go structured errors retain their real status, code and message", async () => {
  const response = Response.json(
    { error: { code: "NOT_IMPLEMENTED", message: "jeszcze nie zrobione" } },
    { status: 501 },
  );
  await assert.rejects(
    () => readApiResponse(response),
    (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.status, 501);
      assert.equal(error.code, "NOT_IMPLEMENTED");
      assert.equal(error.message, "jeszcze nie zrobione");
      return true;
    },
  );
});

test("adapter accepts panel envelopes and raw generated Go payloads", async () => {
  const partners = [{ id: 1, code: "A" }];
  assert.deepEqual(await readApiResponse(Response.json({ data: partners })), {
    data: partners,
  });
  assert.deepEqual(await readApiResponse(Response.json(partners)), {
    data: partners,
  });
});

test("non-JSON API failures preserve HTTP status", async () => {
  await assert.rejects(
    () => readApiResponse(new Response("not found", { status: 404 })),
    (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.status, 404);
      return true;
    },
  );
});

test("runtime schema is repeatable and prevents overlapping live bookings and redemptions", () => {
  const database = new DatabaseSync(":memory:");
  try {
    database.exec("PRAGMA foreign_keys = ON");
    const schema = readFileSync(
      new URL("../../api/db/schema.sql", import.meta.url),
      "utf8",
    );
    database.exec(schema);
    database.exec(schema);
    database.exec(`
      INSERT INTO partners VALUES (1, 'A', 'Partner A', 'http://localhost', X'AB', 'secret');
      INSERT INTO partner_services VALUES (1, 1, 'massage', 'Masaz', 15000, 1);
      INSERT INTO offers VALUES (1, 'Oferta', '', 'service', 'active', 20000, 90, NULL);
      INSERT INTO offer_items VALUES (1, 1, 1, 1, 15000);
      INSERT INTO orders VALUES (1, 1, 1, 20000, 'test@example.com', NULL, 'paid', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      INSERT INTO vouchers VALUES (1, 'VD-TEST', 1, '2027-07-01', NULL);
      INSERT INTO voucher_items VALUES (1, 1, 1, 1, 15000, 'available');
      INSERT INTO bookings (item_id, by_partner, status) VALUES (1, 1, 'confirmed');
    `);
    assert.throws(
      () =>
        database.exec(
          "INSERT INTO bookings (item_id, by_partner, status) VALUES (1, 1, 'uncertain')",
        ),
      /UNIQUE/,
    );
    database.exec("UPDATE bookings SET status = 'ended'");
    database.exec(
      "INSERT INTO bookings (item_id, by_partner, status) VALUES (1, 1, 'confirmed')",
    );
    database.exec(
      "INSERT INTO redemptions (item_id, partner_id, amount, month, idempotency_key) VALUES (1, 1, 15000, '2026-11', 'one')",
    );
    assert.throws(
      () =>
        database.exec(
          "INSERT INTO redemptions (item_id, partner_id, amount, month, idempotency_key) VALUES (1, 1, 15000, '2026-11', 'two')",
        ),
      /UNIQUE/,
    );
    database.exec("UPDATE redemptions SET reverted_at = CURRENT_TIMESTAMP");
    database.exec(
      "INSERT INTO redemptions (item_id, partner_id, amount, month, idempotency_key) VALUES (1, 1, 15000, '2026-11', 'two')",
    );
    assert.equal(
      database.prepare("SELECT COUNT(*) AS total FROM vouchers").get()?.total,
      1,
    );
  } finally {
    database.close();
  }
});

test("account tables keep sign-ups waiting and accept only known roles", () => {
  const database = new DatabaseSync(":memory:");
  try {
    const schema = readFileSync(
      new URL("../../api/db/schema.sql", import.meta.url),
      "utf8",
    );
    database.exec(schema);
    database.exec(schema);
    const now = new Date().toISOString();
    // the same upsert the backend uses when someone asks for access twice
    const request = database.prepare(
      `INSERT INTO access_requests(uid, email, name, requested_at, status)
       VALUES (?, ?, '', ?, 'pending')
       ON CONFLICT(uid) DO UPDATE SET requested_at = excluded.requested_at, status = 'pending'`,
    );
    request.run("ania", "ania@example.com", now);
    database.exec(
      "UPDATE access_requests SET status = 'rejected' WHERE uid = 'ania'",
    );
    request.run("ania", "ania@example.com", now);
    assert.deepEqual(
      { ...database.prepare("SELECT status FROM access_requests").get() },
      { status: "pending" },
    );
    assert.throws(() =>
      database.exec(
        "INSERT INTO staff_invites VALUES ('x@example.com', 'superuser', 'owner', 'now')",
      ),
    );
    assert.throws(() =>
      database.exec("UPDATE access_requests SET status = 'approved'"),
    );
    database.exec(
      "INSERT INTO staff_invites VALUES ('kasia@example.com', 'operator', 'owner', 'now')",
    );
    database.exec(
      "INSERT INTO staff_invites VALUES ('kasia@example.com', 'admin', 'owner', 'now') ON CONFLICT(email) DO UPDATE SET role = excluded.role",
    );
    assert.equal(
      (
        database.prepare("SELECT role FROM staff_invites").get() as {
          role: string;
        }
      ).role,
      "admin",
    );
  } finally {
    database.close();
  }
});
