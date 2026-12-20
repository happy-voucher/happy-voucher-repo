import {
  getFirestore,
  connectFirestoreEmulator,
  type Firestore,
} from "firebase/firestore";
import { getFirebaseApp } from "./client.ts";
import { FIRESTORE_DATABASE, USE_EMULATORS } from "./config.ts";

let firestore: Firestore | undefined;
export function getDemoFirestore(): Firestore {
  if (!firestore) {
    firestore = getFirestore(getFirebaseApp(), FIRESTORE_DATABASE);
    if (USE_EMULATORS) connectFirestoreEmulator(firestore, "127.0.0.1", 8080);
  }
  return firestore;
}
