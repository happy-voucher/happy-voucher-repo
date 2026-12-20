import { createRequire } from "node:module";
import { test } from "node:test";
const require = createRequire(import.meta.url);
const fs = require("node:fs");
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require("@firebase/rules-unit-testing");
const firebase = require("firebase/compat/app");
require("firebase/compat/firestore");
firebase.firestore.setLogLevel("silent");
const timestamp = () => firebase.firestore.FieldValue.serverTimestamp();
let tests = 0;
async function check(name: string, action: () => Promise<unknown>) {
  await action();
  tests++;
  console.log("PASS: " + name);
}
test("Firestore ownership, schema, and privilege boundaries", async () => {
  const environment = await initializeTestEnvironment({
    projectId: "demo-happy-voucher",
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: fs.readFileSync(
        new URL("../firestore.rules", import.meta.url),
        "utf8",
      ),
    },
  });
  const owner = environment
    .authenticatedContext("owner", {
      email: "krystek7313@gmail.com",
      email_verified: true,
    })
    .firestore();
  const unverified = environment
    .authenticatedContext("unverified", {
      email: "krystek7313@gmail.com",
      email_verified: false,
    })
    .firestore();
  const alice = environment
    .authenticatedContext("alice", {
      email: "alice@example.com",
      email_verified: true,
    })
    .firestore();
  const bob = environment.authenticatedContext("bob").firestore();
  const anon = environment.unauthenticatedContext().firestore();
  const admin = () => ({
    version: 1,
    revision: 1,
    payload: "{}",
    updatedAt: timestamp(),
  });
  const event = (
    uid: string,
    patch: Record<string, unknown> = {},
  ): Record<string, unknown> => ({
    version: 1,
    ownerUid: uid,
    kind: "order",
    payload: '{"demo":true}',
    createdAt: timestamp(),
    ...patch,
  });
  try {
    await environment.clearFirestore();
    await check(
      "unauthenticated catalog, settings, private snapshots, and writes denied",
      async () => {
        for (const path of [
          "hvDemoPublic/catalog",
          "hvSettings/connections",
          "hvDemoAdmin/state",
        ])
          await assertFails(anon.doc(path).get());
        await assertFails(
          anon.doc("hvDemoEvents/anonymous").set(event("anonymous")),
        );
      },
    );
    await check(
      "verified owner may seed admin state, public catalog and connections",
      async () => {
        await assertSucceeds(owner.doc("hvDemoAdmin/state").set(admin()));
        await assertSucceeds(
          owner.doc("hvDemoPublic/catalog").set({
            version: 1,
            payload: '{"items":[]}',
            updatedAt: timestamp(),
          }),
        );
        await assertSucceeds(
          owner.doc("hvSettings/connections").set({
            source: "firebase",
            apiBaseUrl: "",
            updatedAt: timestamp(),
          }),
        );
      },
    );
    await check(
      "anonymous identity may read only catalog and connection settings",
      async () => {
        await assertSucceeds(bob.doc("hvDemoPublic/catalog").get());
        await assertSucceeds(bob.doc("hvSettings/connections").get());
        await assertFails(bob.doc("hvDemoAdmin/state").get());
      },
    );
    await check(
      "unverified owner and other verified users cannot obtain admin privileges",
      async () => {
        for (const db of [unverified, alice]) {
          await assertFails(db.doc("hvDemoAdmin/state").get());
          await assertFails(
            db.doc("hvDemoAdmin/state").set({ ...admin(), revision: 2 }),
          );
          await assertFails(
            db.doc("hvSettings/connections").set({
              source: "api",
              apiBaseUrl: "https://example.com",
              updatedAt: timestamp(),
            }),
          );
        }
      },
    );
    await check(
      "admin update requires validator, required keys and exactly next revision",
      async () => {
        await assertSucceeds(
          owner.doc("hvDemoAdmin/state").set({ ...admin(), revision: 2 }),
        );
        for (const value of [
          { version: 1, revision: 3, updatedAt: timestamp() },
          { ...admin(), revision: 3, payload: 3 },
          { ...admin(), revision: 3, extra: "injected" },
          { ...admin(), revision: 9 },
          { ...admin(), revision: 3, payload: "x".repeat(650001) },
        ])
          await assertFails(owner.doc("hvDemoAdmin/state").set(value));
      },
    );
    await check(
      "catalog update is validated, bounded and owner-only",
      async () => {
        await assertFails(
          alice
            .doc("hvDemoPublic/catalog")
            .set({ version: 1, payload: "{}", updatedAt: timestamp() }),
        );
        for (const payload of ["", 4, "x".repeat(150001)])
          await assertFails(
            owner
              .doc("hvDemoPublic/catalog")
              .set({ version: 1, payload, updatedAt: timestamp() }),
          );
        await assertFails(
          owner.doc("hvDemoPublic/catalog").set({
            version: 1,
            payload: "{}",
            updatedAt: timestamp(),
            customers: [],
          }),
        );
      },
    );
    await check(
      "connection source, URL, timestamp, required fields and schema enforced",
      async () => {
        for (const patch of [
          { source: "unknown" },
          { source: "api", apiBaseUrl: "" },
          { apiBaseUrl: "javascript:alert(1)" },
          { apiBaseUrl: "http://remote.example.com" },
          { apiBaseUrl: "https://" + "x".repeat(501) },
          { updatedAt: firebase.firestore.Timestamp.fromMillis(0) },
          { extra: 1 },
        ])
          await assertFails(
            owner.doc("hvSettings/connections").set({
              source: "firebase",
              apiBaseUrl: "",
              updatedAt: timestamp(),
              ...patch,
            }),
          );
        await assertSucceeds(
          owner.doc("hvSettings/connections").set({
            source: "api",
            apiBaseUrl: "http://127.0.0.1:4000/api",
            updatedAt: timestamp(),
          }),
        );
      },
    );
    await check(
      "visitor may create/read own event and query own mailbox",
      async () => {
        await assertSucceeds(
          alice.doc("hvDemoEvents/alice_new-idempotency-key").get(),
        );
        await assertFails(
          bob.doc("hvDemoEvents/alice_new-idempotency-key").get(),
        );
        await assertSucceeds(
          alice.doc("hvDemoEvents/alice_order").set(event("alice")),
        );
        await assertSucceeds(alice.doc("hvDemoEvents/alice_order").get());
        await assertSucceeds(
          alice
            .collection("hvDemoEvents")
            .where("ownerUid", "==", "alice")
            .get(),
        );
      },
    );
    await check(
      "cross-user data reads and public/private list queries denied",
      async () => {
        await assertFails(bob.doc("hvDemoEvents/alice_order").get());
        await assertFails(bob.collection("hvDemoEvents").get());
        await assertFails(alice.collection("hvDemoEvents").get());
        await assertFails(alice.collection("hvDemoAdmin").get());
        await assertSucceeds(owner.collection("hvDemoEvents").get());
      },
    );
    await check(
      "ownership injection, privilege fields, malformed creates and oversized strings denied",
      async () => {
        const inputs = [
          event("bob"),
          event("alice", { isAdmin: true }),
          event("alice", { kind: "admin" }),
          event("alice", { payload: "x".repeat(64001) }),
          event("alice", { ownerUid: "x".repeat(129) }),
          event("alice", {
            createdAt: firebase.firestore.Timestamp.fromMillis(0),
          }),
        ];
        let index = 0;
        for (const input of inputs)
          await assertFails(
            alice.doc("hvDemoEvents/invalid-" + index++).set(input),
          );
        const omitted = event("alice");
        delete omitted.payload;
        await assertFails(alice.doc("hvDemoEvents/omitted").set(omitted));
      },
    );
    await check(
      "immutable events cannot be rewritten, hijacked, oversized or deleted by visitors",
      async () => {
        for (const patch of [
          { payload: "changed" },
          { ownerUid: "bob" },
          { createdAt: timestamp() },
          { payload: "x".repeat(64001) },
          { kind: "booking" },
          { isAdmin: true },
        ])
          await assertFails(
            alice.doc("hvDemoEvents/alice_order").update(patch),
          );
        await assertFails(alice.doc("hvDemoEvents/alice_order").delete());
      },
    );
    await check(
      "unknown fields/paths, orphaned subcollections and privileged profile injection denied",
      async () => {
        for (const db of [alice, owner])
          for (const path of [
            "users/alice",
            "hvDemoAdmin/state/entries/orphan",
            "hvDemoPublic/other",
          ])
            await assertFails(db.doc(path).set({ isAdmin: true }));
      },
    );
    await check(
      "sanitized bearer-code views allow exact get, deny list, and validate all owner writes",
      async () => {
        const code = "CHW-ABCD-EFGH";
        const path = "hvDemoVoucherViews/" + code;
        const view = {
          version: 1,
          code,
          payload: '{"status":"active"}',
          updatedAt: timestamp(),
        };
        await assertSucceeds(owner.doc(path).set(view));
        await assertSucceeds(alice.doc(path).get());
        await assertFails(anon.doc(path).get());
        await assertFails(alice.collection("hvDemoVoucherViews").get());
        await assertFails(alice.doc(path).set(view));
        for (const patch of [
          { code: "CHW-AAAA-BBBB" },
          { payload: "x".repeat(20001) },
          { payload: 3 },
          { email: "private@example.com" },
          { updatedAt: firebase.firestore.Timestamp.fromMillis(0) },
        ])
          await assertFails(owner.doc(path).set({ ...view, ...patch }));
      },
    );
    console.log(`Rules tests passed: ${tests}`);
  } finally {
    await environment.cleanup();
  }
});
