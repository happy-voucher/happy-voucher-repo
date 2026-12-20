import type { User } from "firebase/auth";

// Firebase Web configuration is public. Access is enforced by Auth and Rules.
export const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyA_fs34iZbVKXMRgC68vUnBUEk9YoSXYZM",
  authDomain: "happy-voucher-7c4f2.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "happy-voucher-7c4f2",
  appId: "1:809287807478:web:734da2e5392bd8735157d7",
  messagingSenderId: "809287807478",
};
export const FIRESTORE_DATABASE = "happy-voucher";
export const ADMIN_EMAIL = "krystek7313@gmail.com";
export const USE_EMULATORS =
  process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";

export function isAdministrator(
  user:
    Pick<User, "isAnonymous" | "emailVerified" | "email"> | null | undefined,
): boolean {
  return Boolean(
    user &&
    !user.isAnonymous &&
    user.emailVerified &&
    user.email?.toLowerCase() === ADMIN_EMAIL,
  );
}
