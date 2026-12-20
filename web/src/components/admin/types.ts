// State of the admin panel controller (ChwilaAdmin).
import type { SiteTheme } from "@/lib/site-theme";

export type AdminView =
  | "dashboard"
  | "vouchers"
  | "orders"
  | "catalog"
  | "bookings"
  | "settlements"
  | "partners"
  | "messages"
  | "accounts"
  | "settings";

export type SortDir = "asc" | "desc";

export interface VoucherFilter {
  q: string;
  status: string;
  partner: string;
  sort: { key: string; dir: SortDir };
  page: number;
}
export interface OrderFilter {
  q: string;
  status: string;
  sort: { key: string; dir: SortDir };
  page: number;
}
export interface BookingFilter {
  q: string;
  status: string;
  page: number;
}
export interface SettlementFilter {
  period: string | null;
  partner: string;
}

export type DrawerState =
  { type: "voucher"; code: string } | { type: "order"; id: string };

export interface ToastAction {
  label: string;
  fn: () => void;
}
export interface Toast {
  id: string;
  kind: "ok" | "err" | "warn" | "info";
  title: string;
  text?: string;
  action?: ToastAction;
}

// Form values typed into a modal; every field is a text input.
export type ModalForm = Record<string, string>;

// One dialog component renders confirmations and the edit forms, so the
// state is a single bag; `type` says which fields are in use.
export interface AdminModalState {
  type: string;
  eyebrow?: string;
  title?: string;
  desc?: string;
  danger?: boolean;
  irreversible?: boolean;
  needReason?: boolean;
  reason?: string;
  reasons?: { value: string; label: string }[];
  primaryLabel?: string;
  onConfirm?: (modal: AdminModalState) => void;
  errReason?: string | false;
  errDate?: string | false;
  customDate?: string;
  months?: number;
  // modal-specific scratch values (e.g. the selected period key)
  sel?: string[];
  step?: number;
  id?: string;
  code?: string;
  k?: string;
  f?: ModalForm;
  e?: Record<string, string | undefined>;
  [extra: string]: unknown;
}

export interface SettingsForm {
  commission: string;
  email: string;
  notifyApi: boolean;
  cEmail: string;
  cPhone: string;
  cHours: string;
  errs?: Record<string, string | undefined>;
}

export interface AdminState {
  vw: number;
  theme: SiteTheme;
  collapsed: boolean | null;
  mobileNav: boolean;
  status: "loading" | "ready" | "error";
  loadError?: string;
  view: AdminView;
  rev: number;
  dashRange: number;
  globalQ: string;
  vf: VoucherFilter;
  of: OrderFilter;
  bf: BookingFilter;
  ctab: string;
  sf: SettlementFilter;
  drawer: DrawerState | null;
  modal: AdminModalState | null;
  toasts: Toast[];
  notifOpen: boolean;
  notifSeen: boolean;
  profileOpen: boolean;
  connectionsOpen: boolean;
  cloudStatus: "ready" | "saving" | "error";
  busy: Record<string, boolean>;
  tests: Record<string, { ok: boolean; slow?: boolean; text: string } | null>;
  sform: SettingsForm | null;
}

// What the panel's form handlers read from an input/select/checkbox event.
export interface FieldEvent {
  target: { value: string; checked?: boolean };
  preventDefault?: () => void;
  stopPropagation?: () => void;
}
