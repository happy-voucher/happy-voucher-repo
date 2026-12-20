import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebaseAuth } from "./firebase/auth.ts";
import { isAdministrator } from "./firebase/config.ts";
import { getDemoFirestore } from "./firebase/firestore.ts";

// Shared key for the partner API. Stored in hvAdminSecrets/api, which the
// Firestore rules let only the verified administrator read or write, so it
// never reaches visitors' browsers. The partner keeps the same value on the
// server and compares it with the X-Api-Key header on /admin/* requests.
const PATH = ["hvAdminSecrets", "api"] as const;
const KEY_FORMAT = /^[A-Za-z0-9_-]{32,128}$/;
let cached: string | undefined;

function requireAdmin() {
  if (!isAdministrator(getFirebaseAuth().currentUser))
    throw new Error("Zaloguj się jako administrator.");
}

export async function getApiKey(): Promise<string> {
  requireAdmin();
  if (cached !== undefined) return cached;
  const snapshot = await getDoc(doc(getDemoFirestore(), ...PATH));
  cached = snapshot.exists() ? String(snapshot.data().apiKey || "") : "";
  return cached;
}

export function generateApiKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function validateApiKey(value: unknown): string {
  const key = String(value || "").trim();
  if (!KEY_FORMAT.test(key))
    throw new Error(
      "Klucz API musi mieć 32–128 znaków (litery, cyfry, - i _). Użyj przycisku „Wygeneruj”.",
    );
  return key;
}

export async function saveApiKey(value: unknown): Promise<string> {
  requireAdmin();
  const apiKey = validateApiKey(value);
  await setDoc(doc(getDemoFirestore(), ...PATH), {
    apiKey,
    updatedAt: serverTimestamp(),
  });
  cached = apiKey;
  return apiKey;
}
