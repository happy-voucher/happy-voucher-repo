import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CONNECTION_STORAGE_KEY,
  createConnectionState,
  parseConnectionSettings,
  type ConnectionSettings,
} from "../src/lib/connection-state.ts";

const api: ConnectionSettings = {
  source: "api",
  apiBaseUrl: "http://127.0.0.1:8080/api",
};
const firebase: ConnectionSettings = { ...api, source: "firebase" };
function memoryStorage() {
  const entries = new Map<string, string>();
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => {
      entries.set(key, value);
    },
  };
}

test("explicit Firebase choice survives reload with API environment default", () => {
  const storage = memoryStorage();
  const firstPage = createConnectionState(api, () => storage);
  assert.deepEqual(firstPage.get(), api);
  firstPage.set(firebase);
  const reloadedPage = createConnectionState(api, () => storage);
  assert.deepEqual(reloadedPage.get(), firebase);
});

test("API choice and normalized address survive reload from Firebase", () => {
  const storage = memoryStorage();
  const firstPage = createConnectionState(firebase, () => storage);
  firstPage.set({
    source: "api",
    apiBaseUrl: " https://api.example.com/api/// ",
  });
  assert.deepEqual(createConnectionState(firebase, () => storage).get(), {
    source: "api",
    apiBaseUrl: "https://api.example.com/api",
  });
});

test("switches notify once, invalidate old requests even after switching back, and return independent snapshots", () => {
  let notifications = 0;
  const state = createConnectionState(
    api,
    () => memoryStorage(),
    () => {
      notifications += 1;
    },
  );
  const initialVersion = state.version();
  const snapshot = state.get();
  snapshot.source = "firebase";
  assert.deepEqual(state.get(), api);
  state.set(api);
  assert.equal(notifications, 0);
  state.set(firebase);
  state.set(api);
  assert.equal(notifications, 2);
  assert.ok(state.version() > initialVersion);
});

test("another tab's saved switch is applied without writing it back", () => {
  const storage = memoryStorage();
  let writes = 0;
  let notifications = 0;
  const tracked = {
    getItem: storage.getItem,
    setItem: (key: string, value: string) => {
      writes += 1;
      storage.setItem(key, value);
    },
  };
  const tab = createConnectionState(
    api,
    () => tracked,
    () => {
      notifications += 1;
    },
  );
  tab.get();
  storage.setItem(CONNECTION_STORAGE_KEY, JSON.stringify(firebase));
  tab.refresh();
  tab.refresh();
  assert.deepEqual(tab.get(), firebase);
  assert.equal(notifications, 1);
  assert.equal(writes, 0);
});

test("server rendering does not prevent reading the browser's saved choice", () => {
  const storage = memoryStorage();
  storage.setItem(CONNECTION_STORAGE_KEY, JSON.stringify(firebase));
  let browser = false;
  const state = createConnectionState(api, () =>
    browser ? storage : undefined,
  );
  assert.deepEqual(state.get(), api);
  browser = true;
  assert.deepEqual(state.get(), firebase);
});

test("broken or unsafe saved settings fall back to the configured default", () => {
  for (const raw of [
    "not-json",
    "null",
    JSON.stringify({ source: "other", apiBaseUrl: api.apiBaseUrl }),
    JSON.stringify({
      source: "api",
      apiBaseUrl: "http://untrusted.example/api",
    }),
    JSON.stringify({
      source: "api",
      apiBaseUrl: "https://user:password@example.com/api",
    }),
    JSON.stringify({ source: "api", apiBaseUrl: "" }),
  ]) {
    const storage = memoryStorage();
    storage.setItem(CONNECTION_STORAGE_KEY, raw);
    assert.deepEqual(createConnectionState(api, () => storage).get(), api);
  }
  assert.equal(
    parseConnectionSettings({
      source: "api",
      apiBaseUrl: "https://example.com/api?token=secret",
    }),
    null,
  );
});

test("switch works when the browser blocks local storage", () => {
  const state = createConnectionState(api, () => {
    throw new Error("SecurityError");
  });
  state.set(firebase);
  assert.deepEqual(state.get(), firebase);
});
