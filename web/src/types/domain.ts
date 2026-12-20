// Domain model shared by the public site, the admin panel, the Firebase demo
// layer and the partner API. Admin records use partner ids A/B/C; the public
// catalog uses the slugs masaz/fitness/hotel (see lib/catalog-mapper).

export type AdminPartnerId = "A" | "B" | "C";
export type PublicPartnerId = "masaz" | "fitness" | "hotel";
export type VoucherType = "single" | "package";
export type IsoDate = string; // ISO 8601 timestamp

// ─── admin side ───────────────────────────────────────────────────────────
export interface PartnerError {
  code: string;
  msg: string;
  endpoint: string;
  minAgo?: number;
  at?: IsoDate;
}

export interface AdminPartner {
  id: AdminPartnerId;
  name: string;
  type: string;
  address: string;
  apiUrl: string;
  status: "ok" | "slow" | "down" | "unknown";
  latencyMs: number | null;
  lastMinAgo: number;
  lastResponseAt?: IsoDate;
  errors: PartnerError[];
}

export interface CatalogItem {
  id: string;
  sku?: string;
  type: VoucherType;
  partnerId?: AdminPartnerId;
  components?: string[];
  name: string;
  price: number;
  validityMonths: number;
  validityDays?: number;
  includedServices?: {
    partnerId: AdminPartnerId;
    name: string;
    quantity: number;
  }[];
  published: boolean;
  description: string;
  count?: number;
  serviceName?: string;
  regularPrice?: number;
}

export interface Customer {
  name: string;
  email: string;
}

export type ServiceStatus = "available" | "reserved" | "used";

export interface VoucherService {
  id: string;
  catalogId: string;
  partnerId: AdminPartnerId;
  regular: number;
  name: string;
  status: ServiceStatus;
  partnerAmount?: number;
  bookingRef?: string;
  bookingAt?: IsoDate;
  usedAt?: IsoDate;
}

export interface VoucherEvent {
  ts: IsoDate;
  kind: string;
  text: string;
}

export interface Voucher {
  code: string;
  catalogId: string;
  name: string;
  type: VoucherType;
  value: number;
  buyer: Customer;
  recipient?: { name?: string; message?: string };
  createdAt: IsoDate;
  validUntil: IsoDate;
  cancelledAt?: IsoDate;
  cancelReason?: string;
  orderNo?: string;
  manual?: { reason: string; by: string; at?: IsoDate; note?: string };
  partners: AdminPartnerId[];
  services: VoucherService[];
  events: VoucherEvent[];
}

export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";

export interface Order {
  id: string;
  number: string;
  customer: Customer;
  amount: number;
  createdAt: IsoDate;
  method: string;
  txId: string;
  payment: { status: PaymentStatus; log: { ts: IsoDate; text: string }[] };
  items: { catalogId: string; name: string; qty: number; price: number }[];
  voucherCodes: string[];
}

export type BookingStatus =
  "confirmed" | "pending" | "cancelled" | "unavailable" | "used";

export interface Booking {
  ref: string;
  voucherCode: string;
  serviceId: string;
  partnerId: AdminPartnerId;
  service: string;
  at: IsoDate;
  status: BookingStatus;
  localDate?: string;
  localTime?: string;
  conflict?: string;
  notified?: boolean;
  note?: string;
}

export interface PublicContact {
  email: string;
  phone: string;
  hours: string;
}

export interface AdminSettings {
  commission: number;
  email: string;
  notifyApi: boolean;
  contact?: PublicContact;
}

export interface AdminDatabase {
  readOnly?: boolean;
  notice?: string;
  generatedAt?: IsoDate;
  partners: AdminPartner[];
  catalog: CatalogItem[];
  vouchers: Voucher[];
  orders: Order[];
  bookings: Booking[];
  // "YYYY-MM|partner" -> when and by whom the month was settled
  settlements: Record<string, { at: IsoDate; by: string }>;
  settings: AdminSettings;
  processedDemoEvents?: string[];
  demoOrders?: Record<string, unknown>;
}

// ─── public side ──────────────────────────────────────────────────────────
export interface PublicPartner {
  id: PublicPartnerId;
  category?: string;
  name: string;
  tagline?: string;
  address?: string;
  hours?: string;
  status?: string;
}

export interface PackageComponent {
  catalogId?: string;
  partnerId: PublicPartnerId;
  short: string;
  service: string;
}

export interface PublicOffer {
  id: string;
  type: VoucherType;
  name: string;
  description: string;
  price: number;
  validityMonths: number;
  partnerId?: PublicPartnerId;
  duration?: string;
  includes?: string[];
  services?: { partnerId: PublicPartnerId; name: string }[];
  components?: PackageComponent[];
  regularPrice?: number;
  featured?: boolean;
  [extra: string]: unknown;
}

export interface PublicCatalog {
  items: PublicOffer[];
  partners: PublicPartner[];
  contact?: PublicContact;
  mode?: string;
}

export type PublicVoucherStatus =
  "active" | "partial" | "used" | "expired" | "cancelled";

export interface PublicVoucherView {
  code: string;
  name: string;
  voucherId: string;
  purchasedAt: string;
  validUntil: string;
  status: PublicVoucherStatus;
  usedCount: number;
  total: number;
  services: {
    id: string;
    name: string;
    partnerId: PublicPartnerId;
    status: ServiceStatus;
    usedAt?: string;
    reservedFor?: { date: string; time: string };
  }[];
}

export interface SlotDay {
  date: string;
  closed: boolean;
  slots: { time: string; status: "free" | "taken" }[];
}

export interface ApiResult<T> {
  data: T;
}
