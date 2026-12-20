import {
  initializeConnections,
  getConnectionRevision,
  getConnectionSettings,
} from "./connections.ts";
import { readApiResponse } from "./api-response.ts";
import { AppError } from "./errors.ts";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

// Only plain API paths: no traversal, query strings or foreign hosts.
const SAFE_PATH = /^\/(?!.*\.\.)[A-Za-z0-9_\-/]*$/;
const METHODS: readonly HttpMethod[] = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
];

// Responses are `{ data: … }` envelopes; callers name the payload type.
export async function api<T = any>(
  method: HttpMethod,
  path: string,
  body?: unknown,
): Promise<{ data: T }> {
  if (!METHODS.includes(method) || !SAFE_PATH.test(path))
    throw new Error("Nieprawidłowe zapytanie do API.");
  await initializeConnections();
  const settings = getConnectionSettings();
  const revision = getConnectionRevision();
  function ensureCurrent() {
    if (revision !== getConnectionRevision())
      throw new AppError(
        "Źródło danych zostało zmienione. Odświeżono połączenie.",
        { code: "SOURCE_CHANGED" },
      );
  }
  if (settings.source === "firebase") {
    const { firebaseDemoRequest } = await import("./firebase/demo-data.ts");
    ensureCurrent();
    const data = (await firebaseDemoRequest(method, path, body)) as T;
    ensureCurrent();
    return { data };
  }
  const base = settings.apiBaseUrl.replace(/\/$/, "");
  if (!base) throw new Error("Nie podano jeszcze adresu API.");
  // panel and account routes carry the signed-in user's Firebase token
  const admin = path.startsWith("/admin/") || path.startsWith("/me");
  async function request(refresh = false) {
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    };
    if (admin) {
      const { getStaffToken } = await import("./firebase/auth.ts");
      headers.Authorization = `Bearer ${await getStaffToken(refresh)}`;
    }
    ensureCurrent();
    return fetch(`${base}${path}`, {
      method,
      cache: "no-store",
      // Auth is the Firebase ID token only — no cookies to the external API.
      credentials: "omit",
      headers,
      signal: AbortSignal.timeout(15000),
      body: body ? JSON.stringify(body) : undefined,
    });
  }
  let response = await request();
  ensureCurrent();
  if (admin && response.status === 401) response = await request(true);
  const result = await readApiResponse<T>(response);
  ensureCurrent();
  return result;
}
