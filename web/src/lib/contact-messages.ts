import {
  collection,
  getDoc,
  writeBatch,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { api } from "./api-client.ts";
import { initializeConnections } from "./connections.ts";
import { ensureDemoIdentity } from "./firebase/auth.ts";
import { getDemoFirestore } from "./firebase/firestore.ts";
import { limiterBump, limiterRef } from "./rate-limit.ts";
import { AppError } from "./errors.ts";

export type ContactTopic = "voucher" | "booking" | "business" | "other";
export type MessageStatus = "new" | "read" | "done";
export interface ContactInput {
  name?: string;
  email?: string;
  topic?: string;
  message?: string;
}
export interface ContactMessageValue {
  name: string;
  email: string;
  topic: string;
  message: string;
}
export interface ContactMessage extends ContactMessageValue {
  id: string;
  status: MessageStatus;
  createdAt: Date | null;
}

// Contact form messages. Firebase mode: hvContactMessages (visitors create,
// only the admin reads). API mode: the backend API gets the same body.
const COLLECTION = "hvContactMessages";
export const CONTACT_TOPICS: readonly (readonly [ContactTopic, string])[] = [
  ["voucher", "Voucher"],
  ["booking", "Rezerwacja"],
  ["business", "Dla firmy"],
  ["other", "Inne"],
];
export const MESSAGE_STATUSES: readonly MessageStatus[] = [
  "new",
  "read",
  "done",
];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactMessage(input: ContactInput): {
  value: ContactMessageValue;
  errors: Record<string, string>;
} {
  const value: ContactMessageValue = {
    name: String(input.name || "").trim(),
    email: String(input.email || "")
      .trim()
      .toLowerCase(),
    topic: String(input.topic || ""),
    message: String(input.message || "").trim(),
  };
  const errors: Record<string, string> = {};
  if (value.name.length < 2 || value.name.length > 80)
    errors.name = "Podaj imię (2–80 znaków).";
  if (!EMAIL.test(value.email) || value.email.length > 120)
    errors.email = "Podaj poprawny adres e-mail.";
  if (!CONTACT_TOPICS.some(([id]) => id === value.topic))
    errors.topic = "Wybierz temat.";
  if (value.message.length < 10 || value.message.length > 2000)
    errors.message = "Wiadomość powinna mieć od 10 do 2000 znaków.";
  return { value, errors };
}

export async function sendContactMessage(input: ContactInput): Promise<void> {
  const { value, errors } = validateContactMessage(input);
  if (Object.keys(errors).length)
    throw new AppError("Popraw zaznaczone pola.", { fields: errors });
  const settings = await initializeConnections();
  if (settings.source === "api") {
    await api("POST", "/contact-messages", value);
    return;
  }
  const user = await ensureDemoIdentity();
  const db = getDemoFirestore();
  const limiter = limiterRef(user.uid);
  const current = await getDoc(limiter);
  const batch = writeBatch(db);
  // the rules accept the message only together with this limiter bump
  batch.set(
    limiter,
    limiterBump("message", current.exists() ? current.data() : undefined),
    { merge: true },
  );
  batch.set(doc(collection(db, COLLECTION)), {
    version: 1,
    ownerUid: user.uid,
    ...value,
    status: "new",
    createdAt: serverTimestamp(),
  });
  await batch.commit();
}

// ─── admin ──────────────────────────────────────────────────────────────────
export function watchContactMessages(
  onChange: (messages: ContactMessage[]) => void,
  onError?: (error: Error) => void,
) {
  return onSnapshot(
    query(
      collection(getDemoFirestore(), COLLECTION),
      orderBy("createdAt", "desc"),
      limit(200),
    ),
    (snapshot) =>
      onChange(
        snapshot.docs.map((entry): ContactMessage => {
          const data = entry.data();
          return {
            id: entry.id,
            name: data.name,
            email: data.email,
            topic: data.topic,
            message: data.message,
            status: data.status,
            createdAt: data.createdAt?.toDate?.() || null,
          };
        }),
      ),
    onError,
  );
}
export async function fetchApiContactMessages(): Promise<
  (ContactMessageValue & {
    id: string;
    status: MessageStatus;
    createdAt?: string;
  })[]
> {
  const result = await api("GET", "/admin/contact-messages");
  return Array.isArray(result.data) ? result.data : [];
}
export function setContactMessageStatus(id: string, status: MessageStatus) {
  if (!MESSAGE_STATUSES.includes(status)) throw new Error("Zły status.");
  return updateDoc(doc(getDemoFirestore(), COLLECTION, id), { status });
}
export function deleteContactMessage(id: string) {
  return deleteDoc(doc(getDemoFirestore(), COLLECTION, id));
}
