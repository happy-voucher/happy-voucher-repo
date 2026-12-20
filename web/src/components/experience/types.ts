// State of the landing page controller (ChwilaLanding).
import type { SiteTheme } from "@/lib/site-theme";
import type { PublicCatalog, PublicVoucherView, SlotDay } from "@/types/domain";

export type LoadStatus = "loading" | "ready" | "error";

export interface CatalogState extends PublicCatalog {
  status: LoadStatus;
}

export type CheckStatus =
  "idle" | "invalid" | "loading" | "result" | "notfound" | "error";

export interface CheckState {
  code: string;
  status: CheckStatus;
  result: PublicVoucherView | null;
  hint: string;
}

export interface OrderResult {
  orderId: string;
  codes: string[];
  amount: number;
  validUntil: string;
  email: string;
  mode: string;
  emailSent: boolean;
}

export type PaymentMethod = "blik" | "card" | "transfer";

export interface PurchaseState {
  idempotencyKey: string;
  step: 1 | 2 | 3 | 4;
  itemId: string;
  qty: number;
  buyerName: string;
  buyerEmail: string;
  gift: boolean;
  recipientName: string;
  recipientEmail: string;
  message: string;
  method: PaymentMethod;
  blik: string;
  errors: Partial<Record<PurchaseField, string>>;
  paying: boolean;
  payError: string;
  result: OrderResult | null;
  copied: string | null;
  copyError: string;
}

export type PurchaseField =
  "buyerName" | "buyerEmail" | "recipientName" | "recipientEmail";

export interface BookingResult {
  bookingNumber: string;
  service: string;
  partner?: string;
  address?: string;
  code: string;
  when: string;
  policy: string;
}

export interface BookingState {
  code: string;
  step: 1 | 2 | 3;
  serviceId: string;
  slots: "idle" | "loading" | "ready" | "outage";
  days: SlotDay[];
  dayIdx: number | null;
  time: string | null;
  conflict: string;
  submitting: boolean;
  result: BookingResult | null;
}

export type ModalKind = "purchase" | "booking";

export interface LandingState {
  hydrated: boolean;
  vw: number;
  scrolled: boolean;
  navOpen: boolean;
  motionPaused: boolean;
  catalog: CatalogState;
  filter: string;
  sort: string;
  query: string;
  check: CheckState;
  faqOpen: number;
  modal: ModalKind | null;
  modalClosing: boolean;
  theme: SiteTheme;
  retroVisits: number;
  purchase: PurchaseState | null;
  booking: BookingState | null;
}
