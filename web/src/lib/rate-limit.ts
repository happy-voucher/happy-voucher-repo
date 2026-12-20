import {
  doc,
  serverTimestamp,
  type DocumentData,
  type FieldValue,
  type Timestamp,
} from "firebase/firestore";
import { AppError } from "./errors.ts";
import { getDemoFirestore } from "./firebase/firestore.ts";

// Per-user limiter enforced by the Firestore rules (hvRateLimits/{uid}).
// Every message / demo event must be written in the same batch or
// transaction as a bump of this document; the rules check the spacing and
// the 24-hour quota and reject the whole write otherwise.
export type LimitKind = "message" | "event";
export const LIMITS: Record<
  LimitKind,
  { prefix: "m" | "e"; gapSeconds: number; perDay: number }
> = {
  message: { prefix: "m", gapSeconds: 60, perDay: 5 },
  event: { prefix: "e", gapSeconds: 10, perDay: 30 },
};
const DAY_MS = 86400000;

export function limiterRef(uid: string) {
  return doc(getDemoFirestore(), "hvRateLimits", uid);
}

// Fields to write, given the limiter document as it is now (or undefined).
export function limiterBump(
  kind: LimitKind,
  current: DocumentData = {},
): Record<string, FieldValue | Timestamp | number> {
  const { prefix, gapSeconds, perDay } = LIMITS[kind];
  const last: number | undefined = current[`${prefix}Last`]?.toMillis?.();
  const windowStart: number | undefined =
    current[`${prefix}Window`]?.toMillis?.();
  const now = Date.now();
  if (last && now - last < gapSeconds * 1000) {
    throw new AppError(
      `Za szybko. Spróbuj ponownie za ${Math.ceil((gapSeconds * 1000 - (now - last)) / 1000)} s.`,
      { code: "rate-limited" },
    );
  }
  const sameWindow = windowStart && now - windowStart < DAY_MS;
  const count = sameWindow ? (current[`${prefix}Count`] || 0) + 1 : 1;
  if (count > perDay) {
    throw new AppError("Osiągnięto dzienny limit. Spróbuj jutro.", {
      code: "rate-limited",
    });
  }
  return {
    [`${prefix}Last`]: serverTimestamp(),
    [`${prefix}Window`]: sameWindow
      ? current[`${prefix}Window`]
      : serverTimestamp(),
    [`${prefix}Count`]: count,
  };
}
