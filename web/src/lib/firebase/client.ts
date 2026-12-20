import { getApps, initializeApp } from "firebase/app";
import { firebaseConfig, USE_EMULATORS } from "./config.ts";

export function getFirebaseApp() {
  if (typeof window === "undefined")
    throw new Error("Firebase jest uruchamiany w przeglądarce.");
  if (
    USE_EMULATORS &&
    !["localhost", "127.0.0.1"].includes(window.location.hostname)
  ) {
    throw new Error("Emulatory są dostępne wyłącznie lokalnie.");
  }
  return (
    getApps().find((app) => app.name === "happy-voucher") ||
    initializeApp(firebaseConfig, "happy-voucher")
  );
}
