export type DataSource = "firebase" | "api";
export interface ConnectionSettings {
  source: DataSource;
  apiBaseUrl: string;
}
export const CONNECTION_STORAGE_KEY = "happy-voucher:connection:v1";
type ConnectionStorage = Pick<Storage, "getItem" | "setItem">;

export function validateApiUrl(input: string): string {
  const value = input.trim().replace(/\/+$/, "");
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(
      "Podaj pełny adres API, np. https://api.twoja-domena.pl/api.",
    );
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:"))
    throw new Error(
      "Adres API musi używać HTTPS. HTTP jest dozwolone lokalnie.",
    );
  if (url.username || url.password || url.search || url.hash)
    throw new Error("Podaj adres API bez hasła, parametrów i fragmentu po #.");
  return value;
}

export function parseConnectionSettings(
  input: unknown,
): ConnectionSettings | null {
  if (!input || typeof input !== "object") return null;
  const value = input as Record<string, unknown>;
  if (value.source !== "api" && value.source !== "firebase") return null;
  if (typeof value.apiBaseUrl !== "string") return null;
  try {
    const base = value.apiBaseUrl.trim()
      ? validateApiUrl(value.apiBaseUrl)
      : "";
    if (value.source === "api" && !base) return null;
    return { source: value.source, apiBaseUrl: base };
  } catch {
    return null;
  }
}

// Browser storage is read lazily, so SSR never fixes the client to its default.
// The environment supplies a default; an explicit saved choice survives reloads.
export function createConnectionState(
  defaults: ConnectionSettings,
  storage: () => ConnectionStorage | undefined,
  notify: () => void = () => {},
) {
  let current = { ...defaults };
  let hydrated = false;
  let revision = 0;
  function stored(): ConnectionSettings | null {
    try {
      const target = storage();
      if (!target) return null;
      const raw = target.getItem(CONNECTION_STORAGE_KEY);
      return raw ? parseConnectionSettings(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }
  function get(): ConnectionSettings {
    if (!hydrated) {
      try {
        if (storage()) {
          current = stored() || current;
          hydrated = true;
        }
      } catch {
        hydrated = true;
      }
    }
    return { ...current };
  }
  function set(value: ConnectionSettings, persist = true): ConnectionSettings {
    get();
    const next = parseConnectionSettings(value);
    if (!next) throw new Error("Nieprawidłowe ustawienia połączenia.");
    const changed =
      next.source !== current.source || next.apiBaseUrl !== current.apiBaseUrl;
    current = next;
    if (persist) {
      try {
        storage()?.setItem(CONNECTION_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* The active choice still works when storage is unavailable. */
      }
    }
    if (changed) {
      revision += 1;
      notify();
    }
    return { ...current };
  }
  return {
    get,
    set,
    version: () => {
      get();
      return revision;
    },
    refresh: () => set(stored() || defaults, false),
  };
}
