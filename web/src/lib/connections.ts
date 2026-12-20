import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { getDemoFirestore } from "./firebase/firestore.ts";
import {
  ensureDemoIdentity,
  getFirebaseAuth,
  getAdminToken,
} from "./firebase/auth.ts";
import { isAdministrator } from "./firebase/config.ts";
import { readApiResponse } from "./api-response.ts";
import {
  CONNECTION_STORAGE_KEY,
  createConnectionState,
  parseConnectionSettings,
  validateApiUrl,
  type ConnectionSettings,
} from "./connection-state.ts";
export { validateApiUrl } from "./connection-state.ts";
export type { DataSource, ConnectionSettings } from "./connection-state.ts";

export const CONNECTION_EVENT = "happy-voucher:connection";
const configuredApi = process.env.NEXT_PUBLIC_API_BASE_URL || "";
const state = createConnectionState(
  configuredApi
    ? { source: "api", apiBaseUrl: configuredApi }
    : { source: "firebase", apiBaseUrl: "" },
  () => (typeof window === "undefined" ? undefined : window.localStorage),
  () => {
    if (typeof window !== "undefined")
      window.dispatchEvent(new CustomEvent(CONNECTION_EVENT));
  },
);
let initialization: Promise<ConnectionSettings> | undefined;
let watchingStorage = false;

export function getConnectionSettings(): ConnectionSettings {
  return state.get();
}
export function getConnectionRevision(): number {
  return state.version();
}
function accept(settings: Partial<ConnectionSettings> | undefined) {
  const next = parseConnectionSettings(settings);
  if (next) state.set(next);
}
export async function initializeConnections(): Promise<ConnectionSettings> {
  if (!watchingStorage && typeof window !== "undefined") {
    watchingStorage = true;
    window.addEventListener("storage", (event) => {
      if (event.key === CONNECTION_STORAGE_KEY || event.key === null)
        state.refresh();
    });
  }
  // A local backend connection must not depend on Firestore availability or
  // overwrite the shared connection settings of the deployed application.
  if (configuredApi) return state.get();
  initialization ||= (async () => {
    await ensureDemoIdentity();
    const reference = doc(getDemoFirestore(), "hvSettings", "connections");
    const snapshot = await getDoc(reference);
    if (snapshot.exists()) accept(snapshot.data());
    onSnapshot(
      reference,
      (next) => {
        if (next.exists()) accept(next.data());
      },
      () => {},
    );
    return state.get();
  })().catch((error) => {
    initialization = undefined;
    throw error;
  });
  await initialization;
  return state.get();
}
export async function saveConnectionSettings(
  settings: ConnectionSettings,
): Promise<ConnectionSettings> {
  if (!isAdministrator(getFirebaseAuth().currentUser))
    throw new Error("Zaloguj się jako administrator.");
  const value: ConnectionSettings = {
    source: settings.source,
    apiBaseUrl: settings.apiBaseUrl.trim()
      ? validateApiUrl(settings.apiBaseUrl)
      : "",
  };
  if (!["firebase", "api"].includes(value.source))
    throw new Error("Wybierz źródło danych.");
  if (value.source === "api" && !value.apiBaseUrl)
    throw new Error("Najpierw wpisz adres API.");
  if (!configuredApi) {
    await setDoc(doc(getDemoFirestore(), "hvSettings", "connections"), {
      ...value,
      updatedAt: serverTimestamp(),
    });
  }
  accept(value);
  return value;
}
export async function testBackendApi(input: string): Promise<string> {
  const base = validateApiUrl(input);
  const token = await getAdminToken();
  const response = await fetch(`${base}/admin/bootstrap`, {
    method: "GET",
    credentials: "omit",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(10000),
  });
  const result = await readApiResponse<{
    catalog: unknown[];
    vouchers: unknown[];
    readOnly?: boolean;
  }>(response);
  if (
    !result.data ||
    !Array.isArray(result.data.catalog) ||
    !Array.isArray(result.data.vouchers)
  )
    throw new Error(
      "Połączenie działa, ale odpowiedź nie pasuje jeszcze do danych panelu.",
    );
  return result.data.readOnly
    ? "Połączenie z API działa. Odczyt danych jest dostępny; kontrolery operacji zapisu wymagają implementacji."
    : "Połączenie z API działa. Dane panelu mają oczekiwany format.";
}
