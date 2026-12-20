import {
  getAuth,
  connectAuthEmulator,
  onIdTokenChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  signInAnonymously,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";
import { getFirebaseApp } from "./client.ts";
import { isAdministrator, USE_EMULATORS } from "./config.ts";

let auth: Auth | undefined;
let anonymousPromise: Promise<User> | undefined;
export function getFirebaseAuth(): Auth {
  if (!auth) {
    auth = getAuth(getFirebaseApp());
    if (USE_EMULATORS)
      connectAuthEmulator(auth, "http://127.0.0.1:9099", {
        disableWarnings: true,
      });
  }
  return auth;
}
export async function ensureDemoIdentity(): Promise<User> {
  const current = getFirebaseAuth();
  await current.authStateReady();
  if (current.currentUser) return current.currentUser;
  anonymousPromise ||= signInAnonymously(current)
    .then((result) => result.user)
    .finally(() => {
      anonymousPromise = undefined;
    });
  return anonymousPromise;
}
export function watchAuth(
  callback: (user: User | null) => void,
  onError?: (error: Error) => void,
) {
  return onIdTokenChanged(getFirebaseAuth(), callback, onError);
}
// Anyone may sign in; whether the account can use the panel is decided
// afterwards (lib/panel-access.ts).
export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  await signInWithPopup(getFirebaseAuth(), provider);
}
export async function loginWithPassword(email: string, password: string) {
  await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
}
// New panel account: Firebase sends a link to confirm the address; access
// still has to be granted by an administrator.
export async function registerWithPassword(
  name: string,
  email: string,
  password: string,
) {
  const result = await createUserWithEmailAndPassword(
    getFirebaseAuth(),
    email.trim(),
    password,
  );
  if (name.trim())
    await updateProfile(result.user, { displayName: name.trim() });
  await sendEmailVerification(result.user);
}
export async function resendVerification() {
  const user = getFirebaseAuth().currentUser;
  if (user && !user.emailVerified) await sendEmailVerification(user);
}
export async function logout() {
  const uid = getFirebaseAuth().currentUser?.uid;
  await signOut(getFirebaseAuth());
  const { clearDemoCache } = await import("../../mocks/store.ts");
  clearDemoCache(uid);
}
export function resetPassword(email: string) {
  return sendPasswordResetEmail(getFirebaseAuth(), email.trim());
}
// Signed Firebase ID token of the current visitor (anonymous if nobody is
// logged in). The partner API verifies it with the Firebase Admin SDK.
export async function getVisitorToken(forceRefresh = false): Promise<string> {
  const user = await ensureDemoIdentity();
  return user.getIdToken(forceRefresh);
}
// Token of the signed-in (non-anonymous) account; the backend checks its role.
export async function getStaffToken(forceRefresh = false): Promise<string> {
  const current = getFirebaseAuth();
  await current.authStateReady();
  const user = current.currentUser;
  if (!user || user.isAnonymous) throw new Error("Zaloguj się do panelu.");
  return user.getIdToken(forceRefresh);
}
export async function getAdminToken(forceRefresh = false): Promise<string> {
  const current = getFirebaseAuth();
  await current.authStateReady();
  if (!isAdministrator(current.currentUser))
    throw new Error("Zaloguj się jako administrator.");
  return current.currentUser!.getIdToken(forceRefresh);
}
export function authErrorMessage(error: {
  code?: string;
  message?: string;
}): string {
  const messages: Record<string, string> = {
    "auth/invalid-credential": "Nieprawidłowy adres e-mail lub hasło.",
    "auth/wrong-password": "Nieprawidłowy adres e-mail lub hasło.",
    "auth/user-not-found": "Nieprawidłowy adres e-mail lub hasło.",
    "auth/popup-closed-by-user":
      "Okno logowania zostało zamknięte. Spróbuj ponownie.",
    "auth/popup-blocked":
      "Przeglądarka zablokowała okno logowania. Zezwól na jego otwarcie.",
    "auth/unauthorized-domain":
      "Ten adres strony nie jest jeszcze dopuszczony w Firebase Auth.",
    "auth/too-many-requests":
      "Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.",
    "auth/email-already-in-use":
      "Konto z tym adresem już istnieje. Zaloguj się albo zresetuj hasło.",
    "auth/weak-password": "Hasło jest za słabe. Użyj co najmniej 8 znaków.",
    "auth/invalid-email": "Nieprawidłowy adres e-mail.",
    "auth/network-request-failed":
      "Nie udało się połączyć z Firebase. Sprawdź połączenie z internetem.",
  };
  return (
    (error.code && messages[error.code]) ||
    (error.code
      ? "Nie udało się zalogować. Spróbuj ponownie."
      : error.message || "Nie udało się zalogować.")
  );
}
