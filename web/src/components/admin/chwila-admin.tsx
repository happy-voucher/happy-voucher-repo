"use client";

import * as React from "react";
import { ADMIN_THEMES } from "./theme";
import { api } from "@/lib/api-client";
import { CONNECTION_EVENT, getConnectionSettings } from "@/lib/connections";
import {
  getTheme as getSiteTheme,
  onThemeChange,
  setTheme as setSiteTheme,
} from "@/lib/site-theme";
import {
  persistFirebaseAdmin,
  subscribeFirebaseAdmin,
} from "@/lib/firebase/demo-data";
import { replaceDemoDatabase } from "@/mocks/store";
import { ConnectionDialog } from "./connection-dialog";
import {
  getDemoDatabase,
  saveDemoDatabase,
  subscribeDemoDatabase,
} from "@/mocks/store";
import { AdminShell } from "./views/admin-shell";
import { AdminDrawer } from "./views/admin-drawer";
import { AdminModal } from "./views/admin-modal";
import { AdminToasts } from "./views/admin-toasts";
import type { User } from "firebase/auth";
import type {
  AdminDatabase,
  AdminPartner,
  AdminSettings,
  Booking,
  CatalogItem,
  Order,
  Voucher,
  VoucherService,
} from "@/types/domain";
import type { SiteTheme } from "@/lib/site-theme";
import type { AdminPartnerId, PublicContact } from "@/types/domain";

type VoucherStatus = "active" | "partial" | "used" | "expired" | "cancelled";

// One used service in the monthly partner settlement.
interface SettleRow {
  at: string;
  code: string;
  service: string;
  partnerId: AdminPartnerId;
  amount: number;
  payout: number;
}
import type {
  AdminModalState,
  AdminState,
  AdminView,
  BookingFilter,
  DrawerState,
  OrderFilter,
  SettingsForm,
  Toast,
  ToastAction,
  VoucherFilter,
  FieldEvent,
} from "./types";

interface AdminProps {
  user?: User | null;
  // "admin" may manage accounts; "operator" works with vouchers only
  role?: "admin" | "operator";
  onLogout?: () => Promise<void> | void;
  paymentRetryFails?: boolean;
  partnerCDown?: boolean;
}

export class ChwilaAdmin extends React.Component<AdminProps, AdminState> {
  static LIGHT = ADMIN_THEMES.light;
  static DARK = ADMIN_THEMES.dark;
  static TONES: Record<string, [string, string]> = {
    ok: ["var(--okBg,#E1EEDF)", "var(--okFg,#2F5A36)"],
    warn: ["var(--warnBg,#F7EBCF)", "var(--warnFg,#7A5410)"],
    err: ["var(--errBg,#F6E0DD)", "var(--errFg,#8E2B22)"],
    mut: ["var(--mutBg,#ECEAE6)", "var(--mutFg,#4F4B45)"],
    inf: ["var(--infBg,#E0E6F0)", "var(--infFg,#2C4366)"],
    out: ["transparent", "var(--ink2,#4F5868)"],
  };
  static VST: Record<string, [string, string]> = {
    active: ["Aktywny", "ok"],
    partial: ["Wykorzystany częściowo", "warn"],
    used: ["Wykorzystany", "mut"],
    expired: ["Wygasły", "err"],
    cancelled: ["Anulowany", "out"],
  };
  static SST: Record<string, [string, string]> = {
    available: ["Niewykorzystana", "mut"],
    reserved: ["Zarezerwowana", "inf"],
    used: ["Wykorzystana", "ok"],
  };
  static PST: Record<string, [string, string]> = {
    paid: ["Opłacone", "ok"],
    pending: ["Oczekuje", "warn"],
    failed: ["Nieudane", "err"],
  };
  static BST: Record<string, [string, string]> = {
    confirmed: ["Potwierdzona", "ok"],
    pending: ["Oczekuje", "warn"],
    unavailable: ["Partner niedostępny", "err"],
    cancelled: ["Anulowana", "out"],
  };
  static AST: Record<string, [string, string]> = {
    unknown: ["Nie sprawdzono", "mut"],
    ok: ["Działa", "ok"],
    slow: ["Opóźnienia", "warn"],
    down: ["Nie działa", "err"],
  };
  static PT: Record<string, [string, string, string]> = {
    A: ["var(--aBg,#E3ECDF)", "var(--aFg,#35553B)", "var(--aC,#7A9A78)"],
    B: ["var(--bBg,#F5E6CF)", "var(--bFg,#7A4A12)", "var(--bC,#CFA062)"],
    C: ["var(--cBg,#E0E6F0)", "var(--cFg,#2C4366)", "var(--cC,#4E6E9C)"],
  };
  static MON = [
    "sty",
    "lut",
    "mar",
    "kwi",
    "maj",
    "cze",
    "lip",
    "sie",
    "wrz",
    "paź",
    "lis",
    "gru",
  ];
  static MONF = [
    "Styczeń",
    "Luty",
    "Marzec",
    "Kwiecień",
    "Maj",
    "Czerwiec",
    "Lipiec",
    "Sierpień",
    "Wrzesień",
    "Październik",
    "Listopad",
    "Grudzień",
  ];
  static ICONS: Record<string, string> = {
    dashboard: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
    vouchers:
      "M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 6v2M15 11v2M15 16v2",
    orders: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
    catalog: "M4 6h4v4H4zM11 7h9M4 14h4v4H4zM11 15h9",
    bookings: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
    settlements: "M5 20V11M11 20V5M17 20v-7M3 20h18",
    partners: "M9 7V3M15 7V3M6 7h12v4a6 6 0 0 1-12 0zM12 17v4",
    settings: "M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4",
    messages: "M4 6h16v12H4zM4 7l8 6 8-6",
    accounts:
      "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11l2 2 4-4",
  };

  state: AdminState = {
    vw: 1280,
    theme: "light",
    collapsed: null,
    mobileNav: false,
    status: "loading",
    view: "dashboard",
    rev: 0,
    dashRange: 12,
    globalQ: "",
    vf: {
      q: "",
      status: "all",
      partner: "all",
      sort: { key: "createdAt", dir: "desc" },
      page: 1,
    },
    of: { q: "", status: "all", sort: { key: "date", dir: "desc" }, page: 1 },
    bf: { q: "", status: "all", page: 1 },
    ctab: "A",
    sf: { period: null, partner: "all" },
    drawer: null,
    modal: null,
    toasts: [],
    notifOpen: false,
    notifSeen: false,
    profileOpen: false,
    connectionsOpen: false,
    cloudStatus: "ready",
    busy: {},
    tests: {},
    sform: null,
  };
  drawerRef = React.createRef<HTMLDivElement>();
  drawerTitleRef = React.createRef<HTMLHeadingElement>();
  modalRef = React.createRef<HTMLDivElement>();
  modalTitleRef = React.createRef<HTMLHeadingElement>();
  // `db` is set by load() before any view renders (status "ready").
  db!: AdminDatabase;
  lastFocus: Element | null = null;
  modalFocus: Element | null = null;
  // newest cloud snapshot, applied once no edit is in progress
  pendingCloud: AdminDatabase | undefined;
  previousOverflow = "";
  stopCloud?: () => void;
  stopTheme?: () => void;
  unsubscribe?: () => void;
  loadGeneration = 0;
  mounted = false;
  onConnectionChange = () => {
    this.pendingCloud = undefined;
    this.pendingApi = undefined;
    this.setState({
      modal: null,
      drawer: null,
      connectionsOpen: false,
      busy: {},
      tests: {},
      cloudStatus: "ready",
    });
    this.load();
  };
  onKey: (event: KeyboardEvent) => void = () => {};
  onResize: () => void = () => {};

  // ─── API layer ─────────────────────────────────────────────────────────────
  async api<T>(path: string): Promise<T> {
    return (await api<T>("GET", path)).data;
  }
  load() {
    const generation = ++this.loadGeneration;
    this.stopCloud?.();
    this.unsubscribe?.();
    this.stopCloud = this.unsubscribe = undefined;
    this.pendingCloud = undefined;
    this.setState({ status: "loading", loadError: "" });
    this.api<AdminDatabase>("/admin/bootstrap")
      .then((db) => {
        if (!this.mounted || generation !== this.loadGeneration) return;
        this.db = db;
        this.startCloudSubscription();
        const d = new Date();
        d.setMonth(d.getMonth() - 1);
        this.setState((s) => ({
          status: "ready",
          sform: ChwilaAdmin.settingsForm(db.settings),
          sf: { ...s.sf, period: this.mkey(d) },
        }));
      })
      .catch((error: Error) => {
        if (this.mounted && generation === this.loadGeneration)
          this.setState({ status: "error", loadError: error.message });
      });
  }
  cloudWrites = 0;
  startCloudSubscription() {
    this.stopCloud?.();
    this.unsubscribe?.();
    if (getConnectionSettings().source !== "firebase") return;
    const generation = this.loadGeneration;
    const active = () =>
      this.mounted &&
      generation === this.loadGeneration &&
      getConnectionSettings().source === "firebase";
    this.unsubscribe = subscribeDemoDatabase(() => {
      if (!active()) return;
      this.db = getDemoDatabase();
      this.setState((state) => ({ rev: state.rev + 1 }));
    });
    this.stopCloud = subscribeFirebaseAdmin(
      (database) => {
        if (!active()) return;
        if (
          this.cloudWrites ||
          this.state.modal ||
          Object.values(this.state.busy).some(Boolean)
        ) {
          this.pendingCloud = database;
          return;
        }
        this.db = database;
        replaceDemoDatabase(database, false);
        this.setState((state) => ({
          rev: state.rev + 1,
          cloudStatus: "ready",
        }));
      },
      () => {
        if (!active()) return;
        this.setState({ cloudStatus: "error" });
        this.toast(
          "err",
          "Synchronizacja Firebase przerwana",
          "Sprawdź połączenie z internetem i spróbuj odświeżyć panel.",
        );
      },
    );
  }
  bump() {
    if (getConnectionSettings().source !== "firebase") return;
    const generation = this.loadGeneration;
    for (const item of this.db.catalog.filter(
      (item) => item.type === "package",
    ))
      item.regularPrice = (item.components || []).reduce(
        (sum, id) =>
          sum + (this.db.catalog.find((entry) => entry.id === id)?.price || 0),
        0,
      );
    saveDemoDatabase(this.db);
    this.cloudWrites += 1;
    this.setState((state) => ({ rev: state.rev + 1, cloudStatus: "saving" }));
    persistFirebaseAdmin(this.db)
      .then((database) => {
        this.cloudWrites -= 1;
        if (!this.mounted || generation !== this.loadGeneration) return;
        this.pendingCloud = undefined;
        if (!this.cloudWrites) {
          this.db = database;
          replaceDemoDatabase(database, false);
          this.setState((state) => ({
            rev: state.rev + 1,
            cloudStatus: "ready",
          }));
        }
      })
      .catch((error) => {
        this.cloudWrites -= 1;
        if (!this.mounted || generation !== this.loadGeneration) return;
        this.setState({ cloudStatus: "error" });
        this.toast("err", "Nie udało się zapisać w Firebase", error.message);
      });
  }

  // ─── helpers ───────────────────────────────────────────────────────────────
  t(x: string | number | Date): number {
    return new Date(x).getTime();
  }
  p2(n: number): string {
    return String(n).padStart(2, "0");
  }
  fd(x: string | number | Date): string {
    const d = new Date(x);
    return `${this.p2(d.getDate())}.${this.p2(d.getMonth() + 1)}.${d.getFullYear()}`;
  }
  fdt(x: string | number | Date): string {
    const d = new Date(x);
    return `${this.fd(x)}, ${this.p2(d.getHours())}:${this.p2(d.getMinutes())}`;
  }
  ftime(x: string | number | Date): string {
    const d = new Date(x);
    return `${this.p2(d.getHours())}:${this.p2(d.getMinutes())}`;
  }
  rel(x: string | number | Date): string {
    const m = Math.round((Date.now() - this.t(x)) / 6e4);
    if (m < 1) return "przed chwilą";
    if (m < 60) return `${m} min temu`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} godz. temu`;
    const d = Math.round(h / 24);
    return d === 1 ? "wczoraj" : `${d} dni temu`;
  }
  pln(n: number): string {
    return (
      Math.round(n)
        .toLocaleString("pl-PL")
        .replace(/\u00a0/g, " ") + " zł"
    );
  }
  pln2(n: number): string {
    return (
      n
        .toLocaleString("pl-PL", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
        .replace(/\u00a0/g, " ") + " zł"
    );
  }
  compact(n: number): string {
    return n >= 1000
      ? (Math.round(n / 100) / 10).toString().replace(".", ",") + " tys."
      : String(Math.round(n));
  }
  norm(s: unknown): string {
    return String(s)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ł/g, "l");
  }
  mkey(d: Date): string {
    return `${d.getFullYear()}-${this.p2(d.getMonth() + 1)}`;
  }
  badge(map: Record<string, [string, string]>, key: string) {
    const [label, tone] = map[key];
    const [bg, fg] = ChwilaAdmin.TONES[tone];
    return {
      label,
      bg,
      fg,
      bd: tone === "out" ? "var(--line2,#DDD5C8)" : "transparent",
    };
  }
  pchip(id: string) {
    const p = this.db.partners.find((x) => x.id === id);
    const [bg, fg, c] = ChwilaAdmin.PT[id];
    return { letter: id, name: p?.name || id, bg, fg, c };
  }
  vStatus(v: Voucher): VoucherStatus {
    if (v.cancelledAt) return "cancelled";
    const used = v.services.filter((s) => s.status === "used").length;
    if (used === v.services.length) return "used";
    if (this.t(v.validUntil) < Date.now()) return "expired";
    return used ? "partial" : "active";
  }
  expiringSoon(v: Voucher): boolean {
    const st = this.vStatus(v);
    const d = this.t(v.validUntil) - Date.now();
    return (st === "active" || st === "partial") && d > 0 && d < 14 * 864e5;
  }
  voucher(code: string): Voucher | undefined {
    return this.db.vouchers.find((v) => v.code === code);
  }
  genCode() {
    const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const r = () =>
      Array.from(
        { length: 4 },
        () => a[Math.floor(Math.random() * a.length)],
      ).join("");
    return `CHW-${r()}-${r()}`;
  }
  sorted<T>(
    arr: T[],
    key: string,
    dir: "asc" | "desc",
    get: Record<string, (item: T) => string | number>,
  ): T[] {
    const g =
      get[key] || ((x: T) => (x as Record<string, string | number>)[key]);
    const m = dir === "asc" ? 1 : -1;
    return [...arr].sort((a, b) => {
      const x = g(a),
        y = g(b);
      return (x > y ? 1 : x < y ? -1 : 0) * m;
    });
  }
  cols(
    defs: [string, string, string?][],
    sort: { key: string; dir: "asc" | "desc" },
    onSort: (key: string) => void,
  ) {
    return defs.map(([key, label, align]) => {
      const act = sort.key === key;
      return {
        label,
        align: (align || "left") as "left" | "right" | "center",
        ariaSort: (act
          ? sort.dir === "asc"
            ? "ascending"
            : "descending"
          : "none") as "ascending" | "descending" | "none",
        arrow: act ? (sort.dir === "asc" ? "▲" : "▼") : "↕",
        arrowOp: act ? 1 : 0.45,
        color: act ? "var(--ink,#1D2A3F)" : "inherit",
        onSort: () => onSort(key),
      };
    });
  }
  pager(
    total: number,
    page: number,
    per: number,
    go: (page: number) => void,
    noun: string,
  ) {
    const pages = Math.max(1, Math.ceil(total / per));
    const cur = Math.min(page, pages);
    let s = Math.max(1, cur - 2),
      e = Math.min(pages, s + 4);
    s = Math.max(1, e - 4);
    const list: {
      n: number;
      current: "page" | "false";
      aria: string;
      bg: string;
      fg: string;
      bd: string;
      onClick: () => void;
    }[] = [];
    for (let i = s; i <= e; i++)
      list.push({
        n: i,
        current: (i === cur ? "page" : "false") as "page" | "false",
        aria: `Strona ${i}`,
        bg: i === cur ? "var(--ink,#1D2A3F)" : "var(--surface,#fff)",
        fg: i === cur ? "var(--bg,#FAF7F2)" : "var(--ink,#1D2A3F)",
        bd: i === cur ? "var(--ink,#1D2A3F)" : "var(--line2,#DDD5C8)",
        onClick: () => go(i),
      });
    return {
      cur,
      range: total
        ? `${(cur - 1) * per + 1}–${Math.min(cur * per, total)} z ${total} ${noun}`
        : `0 ${noun}`,
      pages: list,
      prev: () => go(Math.max(1, cur - 1)),
      next: () => go(Math.min(pages, cur + 1)),
      prevDis: cur <= 1,
      nextDis: cur >= pages,
      prevOp: cur <= 1 ? 0.4 : 1,
      nextOp: cur >= pages ? 0.4 : 1,
    };
  }
  toast(
    kind: Toast["kind"],
    title: string,
    text?: string,
    action?: ToastAction,
  ) {
    const id = Math.random().toString(36).slice(2);
    this.setState((s) => ({
      toasts: [...s.toasts.slice(-3), { id, kind, title, text, action }],
    }));
    setTimeout(() => this.dismiss(id), action ? 7000 : 4500);
  }
  dismiss(id: string) {
    this.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  }
  addEvent(v: Voucher, kind: string, text: string) {
    v.events.push({ ts: new Date().toISOString(), kind, text });
  }

  // ─── theme & lifecycle ─────────────────────────────────────────────────────
  // Panel tokens follow the shared site theme (90s uses the light tokens
  // under the retro skin).
  applyTheme(theme: SiteTheme) {
    const dark = theme === "dark";
    const vars = dark ? ChwilaAdmin.DARK : ChwilaAdmin.LIGHT;
    const st = this.rootRef.current?.style;
    if (!st) return;
    Object.entries(vars).forEach(([k, v]) => st.setProperty(k, v));
    st.colorScheme = dark ? "dark" : "light";
  }
  setTheme(theme: SiteTheme) {
    setSiteTheme(theme);
  }
  componentDidMount() {
    this.mounted = true;
    const th = getSiteTheme();
    this.applyTheme(th);
    this.setState({ theme: th, vw: window.innerWidth });
    this.stopTheme = onThemeChange((next) => {
      this.applyTheme(next);
      this.setState({ theme: next });
    });
    this.onResize = () => this.setState({ vw: window.innerWidth });
    this.onKey = (e) => {
      const s = this.state;
      if (e.key === "Escape") {
        if (s.modal) return this.closeModal();
        if (s.drawer) return this.closeDrawer();
        if (s.notifOpen || s.profileOpen || s.mobileNav)
          return this.setState({
            notifOpen: false,
            profileOpen: false,
            mobileNav: false,
          });
      }
      if (
        e.key === "/" &&
        !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") &&
        !s.modal
      ) {
        e.preventDefault?.();
        const el = document.getElementById("global-search");
        if (el) el.focus();
      }
      if (e.key === "Tab") {
        const box = s.modal
          ? this.modalRef.current
          : s.drawer
            ? this.drawerRef.current
            : null;
        if (!box) return;
        const f = [
          ...box.querySelectorAll<HTMLElement>(
            'button:not([disabled]),input:not([disabled]),select,textarea,[href],[tabindex]:not([tabindex="-1"])',
          ),
        ].filter(
          (el) =>
            el.offsetParent !== null &&
            el.getAttribute("aria-hidden") !== "true",
        );
        if (!f.length) return;
        if (
          e.shiftKey &&
          (document.activeElement === f[0] ||
            document.activeElement === this.modalTitleRef.current ||
            document.activeElement === this.drawerTitleRef.current)
        ) {
          e.preventDefault?.();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault?.();
          f[0].focus();
        }
      }
    };
    window.addEventListener("resize", this.onResize);
    document.addEventListener("keydown", this.onKey);
    window.addEventListener(CONNECTION_EVENT, this.onConnectionChange);
    this.load();
  }
  componentWillUnmount() {
    this.mounted = false;
    this.loadGeneration += 1;
    this.unsubscribe?.();
    this.stopTheme?.();
    this.stopCloud?.();
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener(CONNECTION_EVENT, this.onConnectionChange);
    document.removeEventListener("keydown", this.onKey);
    document.body.style.overflow = this.previousOverflow || "";
  }
  componentDidUpdate(_prevProps: AdminProps, prevState: AdminState) {
    if (
      this.pendingCloud &&
      getConnectionSettings().source === "firebase" &&
      !this.cloudWrites &&
      !this.state.modal &&
      !Object.values(this.state.busy).some(Boolean)
    ) {
      const latest = this.pendingCloud;
      this.pendingCloud = undefined;
      this.db = latest;
      replaceDemoDatabase(latest, false);
      this.setState((state) => ({ rev: state.rev + 1 }));
    }
    const open = Boolean(
      this.state.drawer || this.state.modal || this.state.mobileNav,
    );
    const wasOpen = Boolean(
      prevState.drawer || prevState.modal || prevState.mobileNav,
    );
    if (open && !wasOpen) {
      this.previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    } else if (!open && wasOpen)
      document.body.style.overflow = this.previousOverflow || "";
  }

  // ─── navigation / overlays ─────────────────────────────────────────────────
  go(view: AdminView, patch?: Partial<AdminState>) {
    this.setState((state) => ({
      ...state,
      view,
      mobileNav: false,
      notifOpen: false,
      profileOpen: false,
      drawer: null,
      ...patch,
    }));
    const m = document.getElementById("main");
    if (m) window.scrollTo({ top: 0 });
  }
  openDrawer(d: DrawerState) {
    if (!this.state.drawer) this.lastFocus = document.activeElement;
    this.setState({ drawer: d, notifOpen: false }, () =>
      setTimeout(
        () =>
          this.drawerTitleRef.current && this.drawerTitleRef.current.focus(),
        30,
      ),
    );
  }
  closeDrawer() {
    this.setState({ drawer: null });
    if (this.lastFocus && document.body.contains(this.lastFocus))
      setTimeout(() => (this.lastFocus as HTMLElement | null)?.focus(), 0);
  }
  openModal(m: AdminModalState) {
    this.modalFocus = document.activeElement;
    if (this.apiWriting) return;
    this.setState({ modal: m }, () =>
      setTimeout(
        () => this.modalTitleRef.current && this.modalTitleRef.current.focus(),
        30,
      ),
    );
  }
  closeModal() {
    this.setState({ modal: null });
    if (this.modalFocus && document.body.contains(this.modalFocus))
      setTimeout(() => (this.modalFocus as HTMLElement | null)?.focus(), 0);
  }
  setM(p: Partial<AdminModalState>) {
    this.setState((s) => ({ modal: { ...s.modal!, ...p } }));
  }
  setF(k: string, v: string) {
    if (this.apiWriting) return;
    this.setState((s) => ({
      modal: {
        ...s.modal!,
        f: { ...s.modal!.f, [k]: v },
        e: { ...s.modal!.e, [k]: undefined },
      },
    }));
  }
  setVF(p: Partial<VoucherFilter>) {
    this.setState((s) => ({ vf: { ...s.vf, page: 1, ...p } }));
  }
  setOF(p: Partial<OrderFilter>) {
    this.setState((s) => ({ of: { ...s.of, page: 1, ...p } }));
  }
  setBF(p: Partial<BookingFilter>) {
    this.setState((s) => ({ bf: { ...s.bf, page: 1, ...p } }));
  }

  // ─── voucher actions ───────────────────────────────────────────────────────

  apiWriting = false;
  pendingApi?: { signature: string; requestId: string };
  async writeApi(
    operation: string,
    fields: Record<string, unknown>,
    title: string,
  ): Promise<Record<string, unknown> | undefined> {
    if (this.apiWriting) return;
    const signature = JSON.stringify({ operation, ...fields });
    const requestId =
      this.pendingApi?.signature === signature
        ? this.pendingApi.requestId
        : crypto.randomUUID();
    this.pendingApi = { signature, requestId };
    const connection = getConnectionSettings().apiBaseUrl;
    const generation = this.loadGeneration;
    this.apiWriting = true;
    this.setState((state) => ({
      busy: { ...state.busy, "api-write": true },
      cloudStatus: "saving",
    }));
    try {
      const { data } = await api<{
        result: Record<string, unknown>;
        database: AdminDatabase;
      }>("POST", "/admin/actions", { operation, requestId, ...fields });
      this.pendingApi = undefined;
      this.apiWriting = false;
      if (
        !this.mounted ||
        generation !== this.loadGeneration ||
        getConnectionSettings().source !== "api" ||
        getConnectionSettings().apiBaseUrl !== connection
      )
        return data.result;
      this.db = data.database;
      this.closeModal();
      this.setState((state) => ({
        rev: state.rev + 1,
        sform: ChwilaAdmin.settingsForm(this.db.settings),
        cloudStatus: "ready",
      }));
      this.toast(
        "ok",
        title,
        typeof data.result.code === "string"
          ? data.result.code
          : "Zapisano w bazie API.",
      );
      return data.result;
    } catch (error) {
      if (!this.mounted || generation !== this.loadGeneration) return;
      const failure = error as Error & { status?: number };
      if (failure.status && failure.status < 500) this.pendingApi = undefined;
      this.setState({ cloudStatus: "error" });
      this.toast("err", "Nie udało się zapisać", failure.message);
    } finally {
      this.apiWriting = false;
      if (this.mounted)
        this.setState((state) => ({
          busy: { ...state.busy, "api-write": false },
        }));
    }
  }
  openService() {
    this.openModal({
      type: "service",
      f: {
        name: "",
        partnerId: ["A", "B", "C"].includes(this.state.ctab)
          ? this.state.ctab
          : "A",
        price: "",
        partnerAmount: "",
        months: "12",
        desc: "",
      },
      e: {},
    });
  }
  doCreateService() {
    const f = this.state.modal!.f!;
    const errors: Record<string, string> = {};
    if (f.name.trim().length < 3 || f.name.trim().length > 120)
      errors.name = "Podaj nazwę od 3 do 120 znaków.";
    if (
      !Number.isFinite(+f.price) ||
      +f.price < 1 ||
      +f.price > 20000 ||
      Math.round(+f.price) !== +f.price
    )
      errors.price = "Podaj cenę w pełnych złotych od 1 do 20000.";
    if (
      f.partnerAmount &&
      (!Number.isFinite(+f.partnerAmount) ||
        +f.partnerAmount <= 0 ||
        +f.partnerAmount > +f.price)
    )
      errors.partnerAmount = "Podaj kwotę dodatnią, nie wyższą od ceny.";
    if (f.desc.trim().length < 20 || f.desc.trim().length > 300)
      errors.desc = "Opis musi mieć od 20 do 300 znaków.";
    if (Object.keys(errors).length) {
      this.setM({ e: errors });
      return;
    }
    void this.writeApi(
      "offer.create",
      {
        name: f.name.trim(),
        partnerId: f.partnerId,
        price: Math.round(+f.price * 100),
        partnerAmount: f.partnerAmount ? Math.round(+f.partnerAmount * 100) : 0,
        months: +f.months,
        description: f.desc.trim(),
      },
      "Usługa dodana",
    ).then((result) => {
      if (result) this.setState({ ctab: f.partnerId });
    });
  }

  askMarkUsed(v: Voucher, s: VoucherService) {
    this.openModal({
      type: "confirm",
      eyebrow: v.code,
      title: "Oznaczyć usługę jako wykorzystaną?",
      desc: `${s.name} · ${this.pchip(s.partnerId).name}. Usługa trafi do rozliczenia partnera za bieżący miesiąc.`,
      irreversible: true,
      primaryLabel: "Oznacz jako wykorzystaną",
      onConfirm: () => {
        if (getConnectionSettings().source === "api")
          return void this.writeApi(
            "voucher.redeem",
            { code: v.code, itemId: s.id },
            "Usługa zrealizowana",
          );
        if (s.status === "used") return this.closeModal();
        s.status = "used";
        s.usedAt = new Date().toISOString();
        const b = this.db.bookings.find(
          (x) => x.serviceId === s.id && x.status !== "cancelled",
        );
        if (b) {
          b.status = "confirmed";
          b.conflict = undefined;
        }
        this.addEvent(
          v,
          "used",
          `Wykorzystano: ${s.name} · oznaczono przez administratora`,
        );
        const all = v.services.every((x) => x.status === "used");
        if (all)
          this.addEvent(
            v,
            "auto",
            "Status zmieniony automatycznie na Wykorzystany",
          );
        this.closeModal();
        this.bump();
        this.toast(
          "ok",
          "Usługa oznaczona jako wykorzystana",
          all
            ? "Wszystkie usługi zrealizowane. Voucher ma teraz status Wykorzystany."
            : `${s.name} · ${v.code}`,
        );
      },
    });
  }
  askCancel(v: Voucher) {
    this.openModal({
      type: "confirm",
      danger: true,
      eyebrow: v.code,
      title: "Anulować voucher?",
      desc: `Kod ${v.code} przestanie działać, a rezerwacje u partnerów zostaną odwołane. W trybie demo e-mail nie jest wysyłany.`,
      irreversible: true,
      needReason: true,
      reason: "",
      primaryLabel: "Anuluj voucher",
      reasons: [
        { value: "", label: "Wybierz powód…" },
        { value: "Rezygnacja klienta", label: "Rezygnacja klienta" },
        { value: "Zwrot płatności", label: "Zwrot płatności" },
        { value: "Błąd przy wystawieniu", label: "Błąd przy wystawieniu" },
        { value: "Podejrzenie nadużycia", label: "Podejrzenie nadużycia" },
      ],
      onConfirm: (m) => {
        if (!m.reason)
          return this.setM({ errReason: "Wybierz powód anulowania." });
        if (getConnectionSettings().source === "api")
          return void this.writeApi(
            "voucher.cancel",
            { code: v.code, reason: m.reason },
            "Voucher anulowany",
          );
        v.cancelledAt = new Date().toISOString();
        v.cancelReason = m.reason;
        this.db.bookings
          .filter(
            (b) =>
              b.voucherCode === v.code &&
              b.status !== "cancelled" &&
              this.t(b.at) > Date.now(),
          )
          .forEach((b) => {
            b.status = "cancelled";
            b.note = "Odwołana po anulowaniu vouchera";
          });
        v.services.forEach((s) => {
          if (s.status === "reserved") s.status = "available";
        });
        this.addEvent(v, "cancel", `Voucher anulowany · ${m.reason}`);
        this.closeModal();
        this.bump();
        this.toast("ok", "Voucher anulowany", `${v.code} · ${m.reason}`);
      },
    });
  }
  askExtend(v: Voucher) {
    this.openModal({
      type: "extend",
      code: v.code,
      months: 3,
      customDate: "",
      errDate: "",
    });
  }
  doExtend() {
    const m = this.state.modal!;
    const v = this.voucher(m.code!)!;
    let nd;
    if (m.customDate) {
      nd = new Date(m.customDate + "T23:59:00");
      if (nd.getTime() <= Math.max(Date.now(), this.t(v.validUntil)))
        return this.setM({
          errDate:
            "Nowa data musi być późniejsza niż obecna data ważności i dzisiejsza data.",
        });
    } else {
      nd = new Date(Math.max(Date.now(), this.t(v.validUntil)));
      nd.setMonth(nd.getMonth() + (m.months || 0));
    }
    if (getConnectionSettings().source === "api")
      return void this.writeApi(
        "voucher.extend",
        { code: v.code, months: m.months || 0, validUntil: m.customDate || "" },
        "Ważność przedłużona",
      );
    const wasExpired = this.vStatus(v) === "expired";
    v.validUntil = nd.toISOString();
    this.addEvent(
      v,
      "extend",
      `Ważność przedłużona do ${this.fd(nd)}${wasExpired ? " · voucher ponownie aktywny" : ""}`,
    );
    this.closeModal();
    this.bump();
    this.toast(
      "ok",
      "Ważność przedłużona",
      `${v.code} ważny do ${this.fd(nd)}`,
    );
  }
  openIssue() {
    if (getConnectionSettings().source === "api" && !this.db.catalog.length) {
      this.go("catalog");
      this.toast(
        "info",
        "Dodaj najpierw usługę",
        "W katalogu wybierz Dodaj usługę, a następnie wystaw voucher.",
      );
      return;
    }
    this.openModal({
      type: "issue",
      f: { item: "", name: "", email: "", months: "12", reason: "", note: "" },
      e: {},
    });
  }
  makeVoucher(
    item: CatalogItem,
    buyer: Voucher["buyer"],
    months: number,
    extra: Partial<Voucher> = {},
  ): Voucher {
    const code = this.genCode();
    const cat = this.db.catalog;
    const created = new Date();
    const parts =
      item.type === "package"
        ? (item.components || []).map((id) => cat.find((c) => c.id === id)!)
        : Array.from({ length: item.count || 1 }, () => item);
    const vu = new Date(created);
    vu.setMonth(vu.getMonth() + months);
    const v: Voucher = {
      code,
      partners: [],
      catalogId: item.id,
      name: item.name,
      type: item.type,
      buyer,
      value: item.price,
      createdAt: created.toISOString(),
      validUntil: vu.toISOString(),
      services: parts.map((c, k) => ({
        id: code + "-" + k,
        catalogId: c.id,
        partnerId: c.partnerId!,
        regular: item.type === "package" ? c.price : item.price / parts.length,
        name: item.count
          ? `${item.serviceName} (${k + 1}/${parts.length})`
          : c.name,
        status: "available",
      })),
      events: [],
      ...extra,
    };
    v.partners = [...new Set(v.services.map((s) => s.partnerId))];
    this.db.vouchers.push(v);
    return v;
  }
  doIssue() {
    const f = this.state.modal!.f!;
    const e: Record<string, string> = {};
    if (!f.item) e.item = "Wybierz usługę lub pakiet.";
    if (f.name.trim().length < 3) e.name = "Podaj imię i nazwisko odbiorcy.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim()))
      e.email = f.email.trim()
        ? "Nieprawidłowy adres e-mail."
        : "Podaj adres e-mail.";
    if (!f.reason) e.reason = "Wybierz powód wystawienia.";
    if (Object.keys(e).length) {
      this.setM({ e });
      const id = {
        item: "i-item",
        name: "i-name",
        email: "i-email",
        reason: "i-reason",
      }[Object.keys(e)[0]];
      setTimeout(() => {
        const el = document.getElementById(id || "");
        if (el) el.focus();
      }, 20);
      return;
    }
    const item = this.db.catalog.find((c) => c.id === f.item)!;
    if (getConnectionSettings().source === "api") {
      void this.writeApi(
        "voucher.issue",
        {
          id: item.id,
          recipientName: f.name.trim(),
          email: f.email.trim(),
          months: +f.months,
          reason: f.reason,
          note: f.note || "",
        },
        "Voucher wystawiony",
      ).then((result) => {
        if (result?.code) {
          this.setVF({});
          this.openDrawer({ type: "voucher", code: String(result.code) });
        }
      });
      return;
    }
    const v = this.makeVoucher(
      item,
      { name: f.name.trim(), email: f.email.trim() },
      +f.months,
      {
        manual: {
          reason: f.reason,
          by:
            this.props.user?.displayName ||
            this.props.user?.email ||
            "Administrator",
          note: f.note,
        },
      },
    );
    this.addEvent(
      v,
      "manual",
      `Wystawiony ręcznie · ${f.reason} · ${this.props.user?.displayName || this.props.user?.email || "Administrator"}`,
    );
    this.addEvent(v, "mail", `Kod przygotowany (demo) dla ${v.buyer.email}`);
    this.closeModal();
    this.setVF({});
    this.bump();
    this.toast("ok", "Voucher wystawiony", `${v.code} · ${item.name}`, {
      label: "Pokaż",
      fn: () => this.openDrawer({ type: "voucher", code: v.code }),
    });
  }

  // ─── order actions ─────────────────────────────────────────────────────────
  retryPayment(o: Order) {
    const generation = this.loadGeneration;
    if (getConnectionSettings().source === "api")
      return this.toast(
        "info",
        "Brak integracji płatności",
        "Potwierdzanie płatności przez operatora nie jest jeszcze podłączone. Nie zmieniono statusu zamówienia.",
      );
    this.setState((s) => ({ busy: { ...s.busy, ["pay-" + o.id]: true } }));
    setTimeout(() => {
      if (!this.mounted || generation !== this.loadGeneration) return;
      this.setState((s) => ({ busy: { ...s.busy, ["pay-" + o.id]: false } }));
      const now = new Date().toISOString();
      if (this.props.paymentRetryFails) {
        o.payment.log.push({
          ts: now,
          text: "Ponowne potwierdzenie nieudane: operator odrzucił transakcję",
        });
        this.bump();
        return this.toast(
          "err",
          "Płatność nadal nieudana",
          `${o.number}: operator odrzucił transakcję. Skontaktuj się z klientem.`,
        );
      }
      o.payment.status = "paid";
      o.payment.log.push({
        ts: now,
        text: "Płatność potwierdzona po ponownej próbie",
      });
      const item = this.db.catalog.find((c) => c.id === o.items[0].catalogId)!;
      const v = this.makeVoucher(item, o.customer, item.validityMonths, {
        orderNo: o.number,
      });
      this.addEvent(v, "order", `Zamówienie opłacone · ${o.number}`);
      this.addEvent(
        v,
        "mail",
        `Kod przygotowany (demo) dla ${o.customer.email}`,
      );
      o.voucherCodes.push(v.code);
      o.payment.log.push({ ts: now, text: `Wystawiono voucher ${v.code}` });
      this.bump();
      this.toast(
        "ok",
        "Płatność potwierdzona (demo)",
        `${o.number} · wystawiono ${v.code}`,
        {
          label: "Pokaż voucher",
          fn: () => this.openDrawer({ type: "voucher", code: v.code }),
        },
      );
    }, 1400);
  }

  // ─── catalog actions ───────────────────────────────────────────────────────
  togglePub(c: CatalogItem) {
    if (getConnectionSettings().source === "api")
      return void this.writeApi(
        "offer.publish",
        { id: c.id, published: !c.published },
        c.published ? "Ukryto w sklepie" : "Opublikowano w sklepie",
      );
    c.published = !c.published;
    this.bump();
    this.toast(
      "ok",
      c.published ? "Opublikowano w sklepie" : "Ukryto w sklepie",
      c.name,
    );
  }
  openEdit(c: CatalogItem) {
    this.openModal({
      type: "edit",
      id: c.id,
      f: {
        price: String(c.price),
        months: String(Math.max(1, Math.round(c.validityMonths))),
        desc: c.description,
      },
      e: {},
    });
  }
  doEdit() {
    const m = this.state.modal!;
    const f = m.f!;
    const e: Record<string, string> = {};
    const price = Number(f.price);
    if (
      !f.price ||
      !Number.isFinite(price) ||
      price < 1 ||
      price > 20000 ||
      Math.round(price) !== price
    )
      e.price = "Podaj cenę w pełnych złotych, od 1 do 20 000.";
    const len = f.desc.trim().length;
    if (len < 20 || len > 300) e.desc = "Opis musi mieć od 20 do 300 znaków.";
    if (Object.keys(e).length) return this.setM({ e });
    const c = this.db.catalog.find((x) => x.id === m.id)!;
    if (getConnectionSettings().source === "api")
      return void this.writeApi(
        "offer.edit",
        {
          id: c.id,
          price: Math.round(price * 100),
          months: +f.months,
          description: f.desc.trim(),
        },
        "Zapisano ofertę",
      );
    c.price = price;
    c.validityMonths = +f.months;
    c.description = f.desc.trim();
    this.closeModal();
    this.bump();
    this.toast("ok", "Zapisano zmiany", c.name);
  }
  openPackage() {
    this.openModal({
      type: "pkg",
      step: 1,
      sel: [],
      f: { name: "", price: "", months: "12", desc: "" },
      e: {},
    });
  }
  pkgSum(sel: string[]) {
    return sel.reduce(
      (s, id) => s + (this.db.catalog.find((c) => c.id === id)?.price || 0),
      0,
    );
  }
  pkgNext() {
    const m = this.state.modal!;
    const f = m.f!;
    const e: Record<string, string> = {};
    if (m.step === 1) {
      if ((m.sel || []).length < 2)
        return this.setM({ e: { sel: "Wybierz co najmniej dwie usługi." } });
      return this.setM({ step: 2, e: {} });
    }
    if (m.step === 2) {
      const sum = this.pkgSum(m.sel || []);
      const price = Number(f.price);
      if (f.name.trim().length < 3)
        e.name = "Nazwa musi mieć co najmniej 3 znaki.";
      else if (
        this.db.catalog.some(
          (c) => this.norm(c.name) === this.norm(f.name.trim()),
        )
      )
        e.name = "Pozycja o tej nazwie już istnieje.";
      if (!f.price || !(price > 0) || Math.round(price) !== price)
        e.price = "Podaj cenę w pełnych złotych.";
      else if (price >= sum)
        e.price = `Cena musi być niższa niż suma usług (${this.pln(sum)}).`;
      if (f.desc.trim().length < 20)
        e.desc = "Opis musi mieć co najmniej 20 znaków.";
      if (Object.keys(e).length) return this.setM({ e });
      return this.setM({ step: 3, e: {} });
    }
    const sum = this.pkgSum(m.sel || []);
    if (getConnectionSettings().source === "api") {
      void this.writeApi(
        "package.create",
        {
          name: f.name.trim(),
          price: Math.round(Number(f.price) * 100),
          months: +f.months,
          description: f.desc.trim(),
          components: m.sel || [],
        },
        "Pakiet utworzony",
      ).then((result) => {
        if (result) this.setState({ ctab: "P" });
      });
      return;
    }
    const c: CatalogItem = {
      id: "p-" + Date.now(),
      sku:
        "PKG-" +
        this.norm(f.name)
          .replace(/[^a-z0-9]/g, "")
          .slice(0, 6)
          .toUpperCase(),
      type: "package",
      name: f.name.trim(),
      price: Number(f.price),
      regularPrice: sum,
      validityMonths: +f.months,
      published: false,
      components: [...(m.sel || [])],
      description: f.desc.trim(),
    };
    this.db.catalog.push(c);
    this.closeModal();
    this.setState({ ctab: "P" });
    this.bump();
    this.toast(
      "ok",
      "Pakiet utworzony",
      `${c.name} czeka na publikację w zakładce Pakiety.`,
    );
  }

  // ─── bookings / partners / settlements ─────────────────────────────────────
  retryBooking(b: Booking) {
    const generation = this.loadGeneration;
    if (getConnectionSettings().source === "api")
      return this.toast(
        "info",
        "Brak integracji rezerwacyjnej",
        "Ponawianie rezerwacji wymaga połączenia z systemem partnera. Nie zmieniono rezerwacji.",
      );
    const key = "bk-" + b.ref;
    this.setState((s) => ({ busy: { ...s.busy, [key]: true } }));
    setTimeout(() => {
      if (!this.mounted || generation !== this.loadGeneration) return;
      this.setState((s) => ({ busy: { ...s.busy, [key]: false } }));
      const p = this.db.partners.find((x) => x.id === b.partnerId)!;
      if (b.partnerId === "C" && (this.props.partnerCDown ?? true)) {
        p.errors.unshift({
          code: "503",
          msg: "Service Unavailable",
          endpoint: "POST /reservations",
          at: new Date().toISOString(),
        });
        this.bump();
        return this.toast(
          "err",
          `${p.name} nadal nie odpowiada`,
          `Rezerwacja ${b.ref} pozostaje w kolejce. W trybie demo możesz ponowić próbę ręcznie.`,
        );
      }
      b.status = "confirmed";
      this.bump();
      this.toast("ok", "Rezerwacja potwierdzona", `${b.ref} · ${p.name}`);
    }, 1200);
  }
  notifyClient(b: Booking) {
    if (getConnectionSettings().source === "api")
      return this.toast(
        "info",
        "Wysyłka e-mail nie jest skonfigurowana",
        "Nie wysłano wiadomości. Skontaktuj się z klientem poza panelem.",
      );
    b.notified = true;
    b.status = "pending";
    this.bump();
    this.toast(
      "ok",
      "Symulacja powiadomienia klienta",
      `Klient z vouchera ${b.voucherCode} został oznaczony do kontaktu. Wysyłka e-mail nie jest podłączona.`,
    );
  }
  testPartner(p: AdminPartner) {
    const generation = this.loadGeneration;
    if (getConnectionSettings().source === "api")
      return this.toast(
        "info",
        "Brak konfiguracji API partnera",
        "Testy i synchronizacja z zewnętrznymi partnerami nie są jeszcze podłączone.",
      );
    const key = "test-" + p.id;
    this.setState((s) => ({
      busy: { ...s.busy, [key]: true },
      tests: { ...s.tests, [p.id]: null },
    }));
    const fail = p.id === "C" && (this.props.partnerCDown ?? true);
    const lat =
      p.id === "A"
        ? 140 + Math.round(Math.random() * 120)
        : p.id === "B"
          ? 1900 + Math.round(Math.random() * 900)
          : 210 + Math.round(Math.random() * 90);
    setTimeout(
      () => {
        if (!this.mounted || generation !== this.loadGeneration) return;
        const now = new Date().toISOString();
        if (fail) {
          p.status = "down";
          p.latencyMs = null;
          p.errors.unshift({
            code: "503",
            msg: "Service Unavailable",
            endpoint: "GET /health",
            at: now,
          });
          this.setState((s) => ({
            busy: { ...s.busy, [key]: false },
            tests: {
              ...s.tests,
              [p.id]: { ok: false, text: "Błąd 503 · brak odpowiedzi" },
            },
          }));
          this.toast(
            "err",
            `Test połączenia nieudany`,
            `${p.name}: 503 Service Unavailable`,
          );
        } else {
          p.status = lat > 1500 ? "slow" : "ok";
          p.latencyMs = lat;
          p.lastResponseAt = now;
          this.setState((s) => ({
            busy: { ...s.busy, [key]: false },
            tests: {
              ...s.tests,
              [p.id]: {
                ok: true,
                slow: lat > 1500,
                text: `200 OK · ${lat} ms`,
              },
            },
          }));
          this.toast(
            lat > 1500 ? "warn" : "ok",
            "Połączenie działa",
            `${p.name} odpowiedział w ${lat} ms${lat > 1500 ? ", powyżej progu 1500 ms" : ""}.`,
          );
        }
        this.bump();
      },
      fail ? 2200 : Math.min(lat + 400, 2600),
    );
  }
  settleRows() {
    const { period, partner } = this.state.sf;
    const comm = this.db.settings.commission / 100;
    const rows: SettleRow[] = [];
    this.db.vouchers.forEach((v) => {
      const tot = v.services.reduce((a, s) => a + s.regular, 0);
      v.services.forEach((s) => {
        if (
          s.status !== "used" ||
          !s.usedAt ||
          this.mkey(new Date(s.usedAt)) !== period
        )
          return;
        if (partner !== "all" && s.partnerId !== partner) return;
        const amount = (v.value * s.regular) / tot;
        rows.push({
          at: s.usedAt,
          code: v.code,
          service: s.name,
          partnerId: s.partnerId,
          amount,
          payout:
            getConnectionSettings().source === "api"
              ? (s.partnerAmount ?? amount)
              : amount * (1 - comm),
        });
      });
    });
    return rows.sort((a, b) => (a.at < b.at ? 1 : -1));
  }
  exportCsv() {
    const rows = this.settleRows();
    const { period, partner } = this.state.sf;
    const head = [
      "Data realizacji",
      "Kod vouchera",
      "Usługa",
      "Partner",
      "Wartość brutto",
      "Prowizja",
      "Do wypłaty",
    ];
    const body = rows.map((r) => [
      this.fdt(r.at),
      r.code,
      r.service,
      this.pchip(r.partnerId).name,
      r.amount.toFixed(2).replace(".", ","),
      (r.amount - r.payout).toFixed(2).replace(".", ","),
      r.payout.toFixed(2).replace(".", ","),
    ]);
    const csv =
      "\ufeff" +
      [head, ...body]
        .map((r) =>
          r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"),
        )
        .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = `rozliczenie-${period}-${partner === "all" ? "wszyscy" : partner}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    this.toast(
      "ok",
      "Wyeksportowano CSV",
      `${rows.length} pozycji · ${a.download}`,
    );
  }
  askSettle() {
    const { period, partner } = this.state.sf;
    const rows = this.settleRows();
    const payout = rows.reduce((a, r) => a + r.payout, 0);
    const label = this.periodLabel(period || "");
    this.openModal({
      type: "confirm",
      eyebrow: "Rozliczenia",
      title: "Oznaczyć zestawienie jako rozliczone?",
      desc: `${label} · ${partner === "all" ? "wszyscy partnerzy" : this.pchip(partner).name}. ${rows.length} realizacji, do wypłaty ${this.pln2(payout)}. Po oznaczeniu pozycje zostaną zablokowane do edycji. Oznaczenie nie wykonuje przelewu.`,
      irreversible: true,
      primaryLabel: "Oznacz jako rozliczone",
      onConfirm: () => {
        if (getConnectionSettings().source === "api")
          return void this.writeApi(
            "settlement.close",
            { period, partnerId: partner },
            "Zestawienie oznaczone jako rozliczone",
          );
        const at = new Date().toISOString();
        (partner === "all" ? ["A", "B", "C"] : [partner]).forEach((p) => {
          this.db.settlements[`${period}|${p}`] = {
            at,
            by:
              this.props.user?.displayName ||
              this.props.user?.email ||
              "Administrator",
          };
        });
        this.closeModal();
        this.bump();
        this.toast(
          "ok",
          "Zestawienie rozliczone",
          `${label} · ${this.pln2(payout)}`,
        );
      },
    });
  }
  periodLabel(k: string): string {
    const [y, m] = k.split("-");
    return `${ChwilaAdmin.MONF[+m - 1]} ${y}`;
  }
  static settingsForm(settings: Partial<AdminSettings> = {}): SettingsForm {
    const contact: Partial<PublicContact> = settings.contact || {};
    return {
      email: settings.email || "",
      notifyApi: settings.notifyApi ?? true,
      commission: String(settings.commission ?? ""),
      cEmail: contact.email || "",
      cPhone: contact.phone || "",
      cHours: contact.hours || "",
    };
  }
  saveSettings(e?: { preventDefault?: () => void }) {
    if (e && e.preventDefault) e.preventDefault();
    const f = this.state.sform!;
    const c = Number(f.commission);
    const errs: Record<string, string> = {};
    if (f.commission === "" || !(c >= 0 && c <= 50))
      errs.comm = "Podaj wartość od 0 do 50.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(f.email).trim()))
      errs.mail = "Nieprawidłowy adres e-mail.";
    const cEmail = String(f.cEmail || "").trim();
    const cPhone = String(f.cPhone || "").trim();
    const cHours = String(f.cHours || "").trim();
    if (cEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cEmail))
      errs.cEmail = "Nieprawidłowy adres e-mail.";
    if (cPhone && !/^\+?[\d\s()-]{7,20}$/.test(cPhone))
      errs.cPhone = "Podaj numer w formacie np. +48 600 000 000.";
    if (cHours.length > 80) errs.cHours = "Maksymalnie 80 znaków.";
    if (Object.keys(errs).length) {
      this.setState({ sform: { ...f, errs } });
      const first = ["comm", "mail", "cEmail", "cPhone", "cHours"].find(
        (key) => errs[key],
      );
      const el = document.getElementById(
        (
          {
            comm: "s-comm",
            mail: "s-mail",
            cEmail: "s-cmail",
            cPhone: "s-cphone",
            cHours: "s-chours",
          } as Record<string, string>
        )[first || "comm"],
      );
      if (el) el.focus();
      return;
    }
    if (getConnectionSettings().source === "api") {
      void this.writeApi(
        "settings.save",
        {
          settings: {
            commission: c,
            email: f.email.trim(),
            notifyApi: f.notifyApi,
            contact: { email: cEmail, phone: cPhone, hours: cHours },
          },
        },
        "Ustawienia zapisane",
      );
      return;
    }
    this.db.settings = {
      commission: c,
      email: f.email.trim(),
      notifyApi: f.notifyApi,
      contact: { email: cEmail, phone: cPhone, hours: cHours },
    };
    this.bump();
    this.setState({ sform: { ...f, errs: {} } });
    this.toast(
      "ok",
      "Ustawienia zapisane",
      `Prowizja ${String(c).replace(".", ",")}% obowiązuje od kolejnego zestawienia.`,
    );
  }

  // ─── view models ───────────────────────────────────────────────────────────
  vmDash() {
    const db = this.db;
    const now = new Date();
    const T = ChwilaAdmin;
    const curK = this.mkey(now);
    const pd = new Date(now);
    pd.setDate(1);
    pd.setMonth(pd.getMonth() - 1);
    const prevK = this.mkey(pd);
    const paidOrders = db.orders.filter((o) => o.payment.status === "paid");
    const sumBy = (k: string) =>
      paidOrders
        .filter((o) => this.mkey(new Date(o.createdAt)) === k)
        .reduce((a, o) => a + o.amount, 0);
    const soldBy = (k: string) =>
      db.vouchers.filter(
        (v) => !v.manual && this.mkey(new Date(v.createdAt)) === k,
      ).length;
    const pct = (a: number, b: number) =>
      b ? Math.round(((a - b) / b) * 100) : 0;
    const sold = soldBy(curK),
      soldP = soldBy(prevK),
      rev = sumBy(curK),
      revP = sumBy(prevK);
    const active = db.vouchers.filter((v) =>
      ["active", "partial"].includes(this.vStatus(v)),
    ).length;
    const exp = db.vouchers.filter((v) => this.expiringSoon(v)).length;
    const dl = (d: number) => ({
      delta: `${d >= 0 ? "+" : "−"}${Math.abs(d)}%`,
      deltaColor: d >= 0 ? "var(--okFg,#2F5A36)" : "var(--errFg,#8E2B22)",
    });
    const kpis = [
      {
        label: "Sprzedane vouchery w tym miesiącu",
        value: String(sold),
        ...dl(pct(sold, soldP)),
        sub: `vs ${T.MONF[pd.getMonth()].toLowerCase()}`,
        onClick: () =>
          this.go("vouchers", {
            vf: {
              ...this.state.vf,
              status: "all",
              q: "",
              page: 1,
              sort: { key: "createdAt", dir: "desc" },
            },
          }),
      },
      {
        label: "Przychód w tym miesiącu",
        value: this.pln(rev),
        ...dl(pct(rev, revP)),
        sub: `vs ${this.pln(revP)}`,
        onClick: () => this.go("orders"),
      },
      {
        label: "Aktywne vouchery",
        value: String(active),
        delta: "",
        deltaColor: "inherit",
        sub: `z ${db.vouchers.length} wystawionych`,
        onClick: () =>
          this.go("vouchers", {
            vf: { ...this.state.vf, status: "active", page: 1 },
          }),
      },
      {
        label: "Wygasają w ciągu 14 dni",
        value: String(exp),
        delta: exp ? "Wymaga uwagi" : "Brak",
        deltaColor: exp ? "var(--warnFg,#7A5410)" : "var(--okFg,#2F5A36)",
        sub: "",
        onClick: () =>
          this.go("vouchers", {
            vf: {
              ...this.state.vf,
              status: "expiring",
              page: 1,
              sort: { key: "validUntil", dir: "asc" },
            },
          }),
      },
    ];
    const N = this.state.dashRange;
    const months: ({ k: string; m: number; y: number } & Record<
      AdminPartnerId,
      number
    >)[] = [];
    for (let i = N - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        k: this.mkey(d),
        m: d.getMonth(),
        y: d.getFullYear(),
        A: 0,
        B: 0,
        C: 0,
      });
    }
    const idx = Object.fromEntries(months.map((m, i) => [m.k, i]));
    const tot: Record<AdminPartnerId, number> = { A: 0, B: 0, C: 0 };
    db.vouchers.forEach((v) => {
      const o = v.orderNo && db.orders.find((x) => x.number === v.orderNo);
      if (!o || o.payment.status !== "paid") return;
      const i = idx[this.mkey(new Date(v.createdAt))];
      if (i === undefined) return;
      const r = v.services.reduce((a, s) => a + s.regular, 0);
      v.services.forEach((s) => {
        const val = (v.value * s.regular) / r;
        months[i][s.partnerId] += val;
        tot[s.partnerId] += val;
      });
    });
    const maxV = Math.max(1, ...months.map((m) => m.A + m.B + m.C));
    const step = Math.pow(10, Math.floor(Math.log10(maxV))) / 2;
    const top = Math.ceil(maxV / step) * step;
    const bars = months.map((m) => {
      const t = m.A + m.B + m.C;
      return {
        label:
          N > 6 && this.state.vw < 760 ? T.MON[m.m].slice(0, 1) : T.MON[m.m],
        fw: m.k === curK ? 800 : 500,
        op: m.k === curK ? 1 : 0.88,
        title: `${T.MONF[m.m]} ${m.y}: ${this.pln(t)} (A ${this.pln(m.A)}, B ${this.pln(m.B)}, C ${this.pln(m.C)})`,
        segs: (["C", "B", "A"] as const).map((p) => ({
          h: (m[p] / top) * 100 + "%",
          c: T.PT[p][2],
        })),
      };
    });
    const grand = tot.A + tot.B + tot.C || 1;
    const C = 2 * Math.PI * 60;
    let off = 0;
    const donut = (["A", "B", "C"] as const).map((p) => {
      const len = (tot[p] / grand) * C;
      const d = {
        c: T.PT[p][2],
        dash: `${Math.max(0, len - 2)} ${C}`,
        offset: String(-off),
      };
      off += len;
      return d;
    });
    const recentOrders = [...db.orders]
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 6)
      .map((o) => ({
        customer: o.customer.name,
        number: o.number,
        when: this.rel(o.createdAt),
        amount: this.pln(o.amount),
        badge: this.badge(T.PST, o.payment.status),
        onOpen: () => this.openDrawer({ type: "order", id: o.id }),
      }));
    const used: { v: Voucher; s: VoucherService }[] = [];
    db.vouchers.forEach((v) =>
      v.services.forEach((s) => {
        if (s.status === "used") used.push({ v, s });
      }),
    );
    const recentUsed = used
      .sort((a, b) => ((a.s.usedAt || "") < (b.s.usedAt || "") ? 1 : -1))
      .slice(0, 6)
      .map(({ v, s }) => ({
        service: s.name,
        code: v.code,
        when: this.rel(s.usedAt || ""),
        p: this.pchip(s.partnerId),
        onOpen: () => this.openDrawer({ type: "voucher", code: v.code }),
      }));
    const health = db.partners.map((p) => ({
      p: this.pchip(p.id),
      name: p.name,
      badge: this.badge(T.AST, p.status),
      meta:
        p.status === "unknown"
          ? "Połączenie z partnerem nie zostało sprawdzone"
          : p.status === "down"
            ? `Brak odpowiedzi od ${this.rel(p.lastResponseAt || Date.now()).replace(" temu", "")}`
            : `${p.latencyMs} ms · ${this.rel(p.lastResponseAt || Date.now())}`,
    }));
    const dn = [
      "niedziela",
      "poniedziałek",
      "wtorek",
      "środa",
      "czwartek",
      "piątek",
      "sobota",
    ][now.getDay()];
    const issues = this.vmNotif().items.length;
    return {
      today: `${dn}, ${now.getDate()} ${["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"][now.getMonth()]} ${now.getFullYear()} · ${issues} ${issues === 1 ? "sprawa wymaga" : "sprawy wymagają"} uwagi`,
      kpis,
      bars,
      barGap: N > 6 ? "6px" : "14px",
      yTicks: [top, top * 0.75, top * 0.5, top * 0.25, 0].map((v) =>
        this.compact(v),
      ),
      ranges: [
        [6, "6 mies."],
        [12, "12 mies."],
      ].map(([n, label]) => ({
        label,
        active: N === n,
        bg: N === n ? "var(--surface,#fff)" : "transparent",
        shadow: N === n ? "0 1px 3px rgba(0,0,0,.12)" : "none",
        onClick: () => this.setState({ dashRange: Number(n) }),
      })),
      legend: ["A", "B", "C"].map((p) => ({
        c: T.PT[p][2],
        label: `${p} · ${this.pchip(p).name}`,
      })),
      shareSub: `Ostatnie ${N} miesięcy`,
      donut,
      shareTotal: this.compact(grand) + " zł",
      shareRows: (["A", "B", "C"] as const).map((p) => ({
        c: T.PT[p][2],
        name: `${p} · ${this.pchip(p).name}`,
        amount: this.pln(tot[p]),
        pct: Math.round((tot[p] / grand) * 100) + "%",
      })),
      recentOrders,
      recentUsed,
      health,
    };
  }
  vmNotif() {
    const db = this.db;
    const items = [];
    db.partners
      .filter((p) => p.status === "slow" || p.status === "down")
      .forEach((p) =>
        items.push({
          dot:
            p.status === "down"
              ? "var(--errFg,#8E2B22)"
              : "var(--warnFg,#7A5410)",
          title:
            p.status === "down"
              ? `${p.name} nie odpowiada`
              : `${p.name}: opóźnienia API`,
          text:
            p.status === "down"
              ? `Ostatnia odpowiedź ${this.rel(p.lastResponseAt || Date.now())}. Rezerwacje czekają w kolejce.`
              : `Średni czas odpowiedzi ${p.latencyMs} ms.`,
          onClick: () => this.go("partners"),
        }),
      );
    const failed = db.orders.filter(
      (o) => o.payment.status === "failed",
    ).length;
    if (failed)
      items.push({
        dot: "var(--errFg,#8E2B22)",
        title: `${failed} nieudane płatności`,
        text: "Możesz ponowić potwierdzenie w szczegółach zamówienia.",
        onClick: () =>
          this.go("orders", {
            of: { ...this.state.of, status: "failed", page: 1 },
          }),
      });
    const conf = db.bookings.filter(
      (b) => (b.conflict && !b.notified) || b.status === "unavailable",
    ).length;
    if (conf)
      items.push({
        dot: "var(--warnFg,#7A5410)",
        title: `${conf} rezerwacji wymaga reakcji`,
        text: "Konflikty terminów i niedostępność partnera.",
        onClick: () =>
          this.go("bookings", {
            bf: { ...this.state.bf, status: "issues", page: 1 },
          }),
      });
    const exp = db.vouchers.filter((v) => this.expiringSoon(v)).length;
    if (exp)
      items.push({
        dot: "var(--infFg,#2C4366)",
        title: `${exp} voucherów wygasa w ciągu 14 dni`,
        text: "Warto przypomnieć klientom o rezerwacji.",
        onClick: () =>
          this.go("vouchers", {
            vf: {
              ...this.state.vf,
              status: "expiring",
              page: 1,
              sort: { key: "validUntil", dir: "asc" },
            },
          }),
      });
    return { items };
  }
  vmVouchers() {
    const s = this.state.vf;
    const T = ChwilaAdmin;
    const q = this.norm(s.q.trim());
    const all = this.db.vouchers.map((v) => ({ v, st: this.vStatus(v) }));
    const cnt = (k: string) =>
      k === "all"
        ? all.length
        : k === "expiring"
          ? all.filter((r) => this.expiringSoon(r.v)).length
          : all.filter((r) => r.st === k).length;
    let rows = all.filter(
      (r) =>
        (s.status === "all" ||
          (s.status === "expiring"
            ? this.expiringSoon(r.v)
            : r.st === s.status)) &&
        (s.partner === "all" ||
          (r.v.partners as string[]).includes(s.partner)) &&
        (!q ||
          this.norm(r.v.code).includes(q) ||
          this.norm(r.v.buyer.name).includes(q)),
    );
    const ord = ["active", "partial", "used", "expired", "cancelled"];
    rows = this.sorted(rows, s.sort.key, s.sort.dir, {
      code: (r) => r.v.code,
      name: (r) => r.v.name,
      partner: (r) => r.v.partners.join(""),
      buyer: (r) => this.norm(r.v.buyer.name.split(" ").pop()),
      value: (r) => r.v.value,
      validUntil: (r) => r.v.validUntil,
      status: (r) => ord.indexOf(r.st),
      createdAt: (r) => r.v.createdAt,
    });
    const pg = this.pager(
      rows.length,
      s.page,
      10,
      (p) => this.setState((st) => ({ vf: { ...st.vf, page: p } })),
      "voucherów",
    );
    const dr = this.state.drawer;
    return {
      summary: `${all.length} voucherów · ${cnt("active") + cnt("partial")} aktywnych · ${cnt("expiring")} wygasa w ciągu 14 dni`,
      q: s.q,
      onQ: (e: FieldEvent) => this.setVF({ q: e.target.value }),
      status: s.status,
      onStatus: (e: FieldEvent) => this.setVF({ status: e.target.value }),
      partner: s.partner,
      onPartner: (e: FieldEvent) => this.setVF({ partner: e.target.value }),
      statusOpts: [
        ["all", "Wszystkie statusy"],
        ["active", "Aktywny"],
        ["partial", "Wykorzystany częściowo"],
        ["used", "Wykorzystany"],
        ["expired", "Wygasły"],
        ["cancelled", "Anulowany"],
        ["expiring", "Wygasa w 14 dni"],
      ].map(([value, l]) => ({ value, label: `${l} (${cnt(value)})` })),
      hasFilters: !!(s.q || s.status !== "all" || s.partner !== "all"),
      clear: () => this.setVF({ q: "", status: "all", partner: "all" }),
      cols: this.cols(
        [
          ["code", "Kod"],
          ["name", "Usługa / pakiet"],
          ["partner", "Partner"],
          ["buyer", "Kupujący"],
          ["value", "Wartość", "right"],
          ["validUntil", "Ważny do"],
          ["status", "Status"],
        ],
        s.sort,
        (k) =>
          this.setState((st) => ({
            vf: {
              ...st.vf,
              page: 1,
              sort: {
                key: k,
                dir:
                  st.vf.sort.key === k && st.vf.sort.dir === "asc"
                    ? "desc"
                    : "asc",
              },
            },
          })),
      ),
      rows: rows.slice((pg.cur - 1) * 10, pg.cur * 10).map(({ v, st }) => {
        const soon = this.expiringSoon(v);
        const open = () => this.openDrawer({ type: "voucher", code: v.code });
        return {
          code: v.code,
          aria: `Szczegóły vouchera ${v.code}`,
          name: v.name,
          kind:
            v.type === "package"
              ? `Pakiet · ${v.services.length} usługi`
              : v.manual
                ? "Wystawiony ręcznie"
                : "Pojedyncza usługa",
          partners: v.partners.map((p) => this.pchip(p)),
          buyer: v.buyer.name,
          email: v.buyer.email,
          value: this.pln(v.value),
          validUntil: this.fd(v.validUntil) + (soon ? " · wkrótce" : ""),
          validColor: soon
            ? "var(--warnFg,#7A5410)"
            : st === "expired"
              ? "var(--errFg,#8E2B22)"
              : "inherit",
          validFw: soon ? 700 : 500,
          badge: this.badge(T.VST, st),
          bg:
            dr?.type === "voucher" && dr.code === v.code
              ? "var(--surface2,#F5F1EA)"
              : "transparent",
          onOpen: (e?: React.SyntheticEvent) => {
            if (e && e.stopPropagation) e.stopPropagation();
            open();
          },
        };
      }),
      empty: rows.length === 0,
      pager: pg,
    };
  }
  vmOrders() {
    const s = this.state.of;
    const T = ChwilaAdmin;
    const q = this.norm(s.q.trim());
    const os = this.db.orders;
    let rows = os.filter(
      (o) =>
        (s.status === "all" || o.payment.status === s.status) &&
        (!q ||
          this.norm(o.number).includes(q) ||
          this.norm(o.customer.name).includes(q)),
    );
    rows = this.sorted(rows, s.sort.key, s.sort.dir, {
      number: (o) => o.number,
      customer: (o) => this.norm(o.customer.name),
      amount: (o) => o.amount,
      payment: (o) => o.payment.status,
      method: (o) => o.method,
      date: (o) => o.createdAt,
    });
    const pg = this.pager(
      rows.length,
      s.page,
      10,
      (p) => this.setState((st) => ({ of: { ...st.of, page: p } })),
      "zamówień",
    );
    const dr = this.state.drawer;
    const paidSum = os
      .filter((o) => o.payment.status === "paid")
      .reduce((a, o) => a + o.amount, 0);
    return {
      summary: `${os.length} zamówień · ${this.pln(paidSum)} opłaconych łącznie`,
      chips: [
        ["all", "Wszystkie"],
        ["paid", "Opłacone"],
        ["pending", "Oczekuje"],
        ["failed", "Nieudane"],
      ].map(([k, label]) => {
        const a = s.status === k;
        return {
          label,
          active: a,
          count:
            k === "all"
              ? os.length
              : os.filter((o) => o.payment.status === k).length,
          bg: a ? "var(--ink,#1D2A3F)" : "var(--surface,#fff)",
          fg: a ? "var(--bg,#FAF7F2)" : "var(--ink,#1D2A3F)",
          bd: a ? "var(--ink,#1D2A3F)" : "var(--line2,#DDD5C8)",
          onClick: () => this.setOF({ status: k }),
        };
      }),
      q: s.q,
      onQ: (e: FieldEvent) => this.setOF({ q: e.target.value }),
      cols: this.cols(
        [
          ["number", "Numer"],
          ["customer", "Klient"],
          ["amount", "Kwota", "right"],
          ["payment", "Płatność"],
          ["method", "Metoda"],
          ["date", "Data"],
        ],
        s.sort,
        (k) =>
          this.setState((st) => ({
            of: {
              ...st.of,
              page: 1,
              sort: {
                key: k,
                dir:
                  st.of.sort.key === k && st.of.sort.dir === "asc"
                    ? "desc"
                    : "asc",
              },
            },
          })),
      ),
      rows: rows.slice((pg.cur - 1) * 10, pg.cur * 10).map((o) => ({
        number: o.number,
        customer: o.customer.name,
        item: o.items.map((i) => i.name).join(", "),
        amount: this.pln(o.amount),
        badge: this.badge(T.PST, o.payment.status),
        method: o.method,
        date: this.fdt(o.createdAt),
        bg:
          dr?.type === "order" && dr.id === o.id
            ? "var(--surface2,#F5F1EA)"
            : "transparent",
        onOpen: (e?: React.SyntheticEvent) => {
          if (e && e.stopPropagation) e.stopPropagation();
          this.openDrawer({ type: "order", id: o.id });
        },
      })),
      empty: rows.length === 0,
      pager: pg,
    };
  }
  vmCatalog() {
    const tab = this.state.ctab;
    const cat = this.db.catalog;
    const tabs = (
      [
        ["A", null],
        ["B", null],
        ["C", null],
        ["P", "Pakiety"],
      ] as [string, string | null][]
    ).map(([k, label]) => {
      const a = tab === k;
      const p =
        k === "P"
          ? {
              letter: "+",
              name: "Pakiety",
              bg: "var(--surface2,#F5F1EA)",
              fg: "var(--accent,#B4532F)",
            }
          : this.pchip(k as string);
      return {
        label: label || p.name,
        p,
        active: a,
        count: cat.filter((c) =>
          k === "P" ? c.type === "package" : c.partnerId === k,
        ).length,
        bar: a ? "var(--accent,#B4532F)" : "transparent",
        fg: a ? "var(--ink,#1D2A3F)" : "var(--ink2,#4F5868)",
        onClick: () => this.setState({ ctab: k as string }),
      };
    });
    const items = cat
      .filter((c) => (tab === "P" ? c.type === "package" : c.partnerId === tab))
      .map((c) => ({
        name: c.name,
        sku: c.sku,
        desc: c.description,
        isPkg: c.type === "package",
        parts:
          c.type === "package"
            ? c.includedServices?.map((service) => ({
                name:
                  service.quantity > 1
                    ? `${service.quantity} × ${service.name}`
                    : service.name,
                p: this.pchip(service.partnerId),
              })) ||
              (c.components || []).map((id) => {
                const x = cat.find((y) => y.id === id);
                return {
                  name: x?.name || id,
                  p: this.pchip(x?.partnerId || "A"),
                };
              })
            : [],
        price:
          this.pln(c.price) +
          (c.type === "package"
            ? ` (zamiast ${this.pln(c.regularPrice ?? c.price)})`
            : ""),
        validity: c.validityDays
          ? `${c.validityDays} dni`
          : `${c.validityMonths} mies.`,
        published: c.published,
        pubLabel: c.published ? "Opublikowany" : "Ukryty",
        swBg: c.published ? "var(--okFg,#2F5A36)" : "var(--line2,#DDD5C8)",
        swX: c.published ? "18px" : "0px",
        swAria: `Opublikowany w sklepie: ${c.name}`,
        editAria: `Edytuj ${c.name}`,
        onToggle: (e?: React.SyntheticEvent) => {
          if (e && e.preventDefault) e.preventDefault();
          this.togglePub(c);
        },
        onEdit: () => this.openEdit(c),
      }));
    return {
      sync:
        getConnectionSettings().source === "api"
          ? "brak synchronizacji z partnerami"
          : "12 min temu",
      canCreateService: getConnectionSettings().source === "api",
      tabs,
      items,
      empty: items.length === 0,
    };
  }
  vmBookings() {
    const s = this.state.bf;
    const T = ChwilaAdmin;
    const q = this.norm(s.q.trim());
    const bs = this.db.bookings;
    const isIssue = (b: Booking) =>
      (b.conflict && !b.notified) || b.status === "unavailable";
    const issues = bs.filter(isIssue);
    let rows = bs.filter(
      (b) =>
        (s.status === "all" ||
          (s.status === "issues" ? isIssue(b) : b.status === s.status)) &&
        (!q ||
          this.norm(b.ref).includes(q) ||
          this.norm(b.voucherCode).includes(q)),
    );
    const now = Date.now();
    rows = [...rows].sort((a, b) => {
      const fa = this.t(a.at) > now,
        fb = this.t(b.at) > now;
      if (fa !== fb) return fa ? -1 : 1;
      return fa ? (a.at < b.at ? -1 : 1) : a.at < b.at ? 1 : -1;
    });
    const pg = this.pager(
      rows.length,
      s.page,
      10,
      (p) => this.setState((st) => ({ bf: { ...st.bf, page: p } })),
      "rezerwacji",
    );
    const busy = this.state.busy;
    const una = issues.filter((b) => b.status === "unavailable").length,
      cf = issues.length - una;
    return {
      alert: issues.length
        ? `${cf ? `${cf} ${cf === 1 ? "konflikt terminu" : "konflikty terminów"}` : ""}${cf && una ? " i " : ""}${una ? `${una} ${una === 1 ? "rezerwacja czeka" : "rezerwacje czekają"} na niedostępnego partnera` : ""}.`
        : false,
      showIssues: () => this.setBF({ status: "issues" }),
      chips: [
        ["all", "Wszystkie"],
        ["issues", "Wymaga reakcji"],
        ["confirmed", "Potwierdzone"],
        ["pending", "Oczekuje"],
        ["unavailable", "Partner niedostępny"],
        ["cancelled", "Anulowane"],
      ].map(([k, label]) => {
        const a = s.status === k;
        return {
          label,
          active: a,
          count:
            k === "all"
              ? bs.length
              : k === "issues"
                ? issues.length
                : bs.filter((b) => b.status === k).length,
          bg: a ? "var(--ink,#1D2A3F)" : "var(--surface,#fff)",
          fg: a ? "var(--bg,#FAF7F2)" : "var(--ink,#1D2A3F)",
          bd: a ? "var(--ink,#1D2A3F)" : "var(--line2,#DDD5C8)",
          onClick: () => this.setBF({ status: k }),
        };
      }),
      q: s.q,
      onQ: (e: FieldEvent) => this.setBF({ q: e.target.value }),
      rows: rows.slice((pg.cur - 1) * 10, pg.cur * 10).map((b) => {
        const past = this.t(b.at) < now;
        const c = b.conflict && !b.notified;
        const action =
          b.status === "unavailable"
            ? "Ponów wysyłkę"
            : c
              ? "Powiadom klienta"
              : false;
        return {
          ref: b.ref,
          p: this.pchip(b.partnerId),
          service: b.service,
          code: b.voucherCode,
          openVoucher: () =>
            this.openDrawer({ type: "voucher", code: b.voucherCode }),
          date: this.fd(b.at),
          time:
            (b.partnerId === "C" ? "przyjazd " : "") +
            this.ftime(b.at) +
            (past ? " · minęła" : ""),
          badge: this.badge(T.BST, b.status),
          warn: c
            ? b.conflict
            : b.status === "unavailable"
              ? "Partner nie potwierdził: API nie odpowiada"
              : false,
          note: b.notified
            ? "Klient poproszony o nowy termin"
            : b.note || false,
          action,
          busy: !!busy["bk-" + b.ref],
          onAction: () =>
            b.status === "unavailable"
              ? this.retryBooking(b)
              : this.notifyClient(b),
          bg:
            c || b.status === "unavailable"
              ? "var(--warnRow,transparent)"
              : "transparent",
        };
      }),
      empty: rows.length === 0,
      pager: pg,
    };
  }
  vmSettle() {
    const { period, partner } = this.state.sf;
    const rows = this.settleRows();
    const comm = this.db.settings.commission;
    const sum = rows.reduce((a, r) => a + r.amount, 0),
      pay = rows.reduce((a, r) => a + r.payout, 0);
    const keys = (partner === "all" ? ["A", "B", "C"] : [partner]).map(
      (p) => this.db.settlements[`${period}|${p}`],
    );
    const settled = keys.every(Boolean);
    const periods = [];
    const d = new Date();
    d.setDate(1);
    for (let i = 0; i < 6; i++) {
      const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
      const k = this.mkey(x);
      periods.push({
        value: k,
        label: this.periodLabel(k) + (i === 0 ? " (w toku)" : ""),
      });
    }
    const dis = settled || !rows.length;
    return {
      commission: `${String(comm).replace(".", ",")}%`,
      period,
      partner,
      periods,
      onPeriod: (e: FieldEvent) =>
        this.setState((s) => ({ sf: { ...s.sf, period: e.target.value } })),
      onPartner: (e: FieldEvent) =>
        this.setState((s) => ({ sf: { ...s.sf, partner: e.target.value } })),
      sums: [
        { label: "Realizacje", value: String(rows.length) },
        { label: "Wartość voucherów", value: this.pln(sum) },
        {
          label: `Prowizja serwisu (${String(comm).replace(".", ",")}%)`,
          value: this.pln(sum - pay),
        },
        { label: "Do wypłaty partnerom", value: this.pln(pay), hl: true },
      ].map((x) => ({
        ...x,
        bg: x.hl ? "var(--accent,#087F35)" : "var(--surface,#fff)",
        fg: x.hl ? "#fff" : "var(--ink,#1D2A3F)",
      })),
      rows: rows.map((r) => ({
        date: this.fd(r.at),
        code: r.code,
        service: r.service,
        p: this.pchip(r.partnerId),
        amount: this.pln2(r.amount),
        payout: this.pln2(r.payout),
        openVoucher: () => this.openDrawer({ type: "voucher", code: r.code }),
      })),
      empty: !rows.length,
      emptyOp: rows.length ? 1 : 0.5,
      onExport: () => rows.length && this.exportCsv(),
      settleDis: dis,
      settleBg: dis ? "var(--line2,#DDD5C8)" : "var(--accent,#B4532F)",
      settleCursor: dis ? "not-allowed" : "pointer",
      settleLabel: settled ? "Rozliczone" : "Oznacz jako rozliczone",
      onSettle: () => !dis && this.askSettle(),
      settledNote: settled
        ? `Zestawienie rozliczone ${this.fdt(keys[0].at)} · ${keys[0].by}`
        : false,
    };
  }
  vmPartners() {
    const T = ChwilaAdmin;
    const busy = this.state.busy;
    const tests = this.state.tests;
    const day = Date.now() - 864e5;
    return {
      cards: this.db.partners.map((p) => {
        const tr = tests[p.id];
        return {
          p: this.pchip(p.id),
          name: p.name,
          type: p.type,
          address: p.address,
          apiUrl: p.apiUrl,
          badge: this.badge(T.AST, p.status),
          last: p.lastResponseAt ? this.rel(p.lastResponseAt) : "Brak pomiaru",
          latency: p.latencyMs ? `${p.latencyMs} ms` : "—",
          latColor:
            p.status === "slow"
              ? "var(--warnFg,#7A5410)"
              : p.status === "down"
                ? "var(--errFg,#8E2B22)"
                : "inherit",
          err24: String(p.errors.filter((e) => this.t(e.at || 0) > day).length),
          busy: !!busy["test-" + p.id],
          testLabel: busy["test-" + p.id] ? "Testuję…" : "Testuj połączenie",
          onTest: () => this.testPartner(p),
          testResult: tr ? tr.text : false,
          testColor: tr
            ? tr.ok
              ? tr.slow
                ? "var(--warnFg,#7A5410)"
                : "var(--okFg,#2F5A36)"
              : "var(--errFg,#8E2B22)"
            : "inherit",
          noErrors: !p.errors.length,
          errors: p.errors.slice(0, 5).map((e) => ({
            code: e.code,
            msg: e.msg,
            when: this.rel(e.at || Date.now()),
            endpoint: e.endpoint,
          })),
        };
      }),
    };
  }
  vmSettings() {
    const f = this.state.sform ?? ChwilaAdmin.settingsForm(this.db.settings);
    const er = f.errs || {};
    const setF = (p: Partial<SettingsForm>) =>
      this.setState((s) => ({ sform: { ...f, ...s.sform, ...p, errs: {} } }));
    return {
      commission: f.commission,
      onCommission: (e: FieldEvent) => setF({ commission: e.target.value }),
      commErrBool: !!er.comm,
      commBd: er.comm ? "var(--errFg,#8E2B22)" : "var(--line2,#DDD5C8)",
      commHelp: er.comm || "Potrącana od wartości każdej zrealizowanej usługi.",
      commHelpColor: er.comm ? "var(--errFg,#8E2B22)" : "var(--ink3,#687080)",
      commHelpFw: er.comm ? 700 : 400,
      email: f.email,
      onEmail: (e: FieldEvent) => setF({ email: e.target.value }),
      mailErr: er.mail || false,
      mailErrBool: !!er.mail,
      mailBd: er.mail ? "var(--errFg,#8E2B22)" : "var(--line2,#DDD5C8)",
      notifyApi: !!f.notifyApi,
      onNotify: (e: FieldEvent) =>
        setF({ notifyApi: Boolean(e.target.checked) }),
      contactFields: [
        {
          id: "s-cmail",
          key: "cEmail",
          label: "E-mail dla klientów",
          type: "email",
          placeholder: "np. kontakt@twojadomena.pl",
          help: "Pokazywany w sekcji Kontakt na stronie. Puste pole = ukryte.",
        },
        {
          id: "s-cphone",
          key: "cPhone",
          label: "Telefon",
          type: "tel",
          placeholder: "np. +48 600 000 000",
          help: "Na telefonach od razu otwiera wybieranie numeru.",
        },
        {
          id: "s-chours",
          key: "cHours",
          label: "Godziny kontaktu",
          type: "text",
          placeholder: "np. pon.–pt. 9:00–17:00",
          help: "Krótki opis, maks. 80 znaków.",
        },
      ].map((field) => ({
        ...field,
        value: f[field.key as "cEmail" | "cPhone" | "cHours"] || "",
        err: er[field.key] || "",
        onChange: (e: FieldEvent) => setF({ [field.key]: e.target.value }),
      })),
      themes: [
        ["light", "2026, jasny"],
        ["dark", "2026, ciemny"],
        ["retro", "Lata 90."],
      ].map(([k, label]) => ({
        label,
        checked: this.state.theme === k,
        bd:
          this.state.theme === k
            ? "var(--ink,#1D2A3F)"
            : "var(--line2,#DDD5C8)",
        onSelect: () => this.setTheme(k as SiteTheme),
      })),
      onSave: (e: React.FormEvent) => this.saveSettings(e),
    };
  }
  vmDrawer() {
    const d = this.state.drawer;
    const T = ChwilaAdmin;
    if (!d) return null;
    const dot: Record<string, string> = {
      order: "var(--okFg,#2F5A36)",
      mail: "var(--infFg,#2C4366)",
      booking: "var(--infFg,#2C4366)",
      used: "var(--okFg,#2F5A36)",
      expired: "var(--errFg,#8E2B22)",
      cancel: "var(--errFg,#8E2B22)",
      extend: "var(--warnFg,#7A5410)",
      manual: "var(--accent,#B4532F)",
      auto: "var(--mutFg,#4F4B45)",
    };
    if (d.type === "voucher") {
      const v = this.voucher(d.code);
      if (!v) return {};
      const st = this.vStatus(v);
      const left = Math.ceil((this.t(v.validUntil) - Date.now()) / 864e5);
      const usedN = v.services.filter((s) => s.status === "used").length;
      const blocked = st === "cancelled" || st === "expired";
      const bks = this.db.bookings;
      return {
        isVoucher: true as const,
        eyebrow: v.type === "package" ? "Voucher · pakiet" : "Voucher",
        title: v.code,
        badge: this.badge(T.VST, st),
        sub: v.name,
        infoTitle: "Dane zamówienia",
        info: [
          ["Usługa / pakiet", v.name],
          ["Wartość", this.pln(v.value)],
          ["Kupujący", v.buyer.name],
          ["E-mail", v.buyer.email],
          [
            "Zamówienie",
            v.manual ? `Wystawiony ręcznie · ${v.manual.reason}` : v.orderNo,
          ],
          ["Data zakupu", this.fdt(v.createdAt)],
          [
            "Ważny do",
            this.fd(v.validUntil) +
              (st === "cancelled"
                ? ""
                : left > 0
                  ? ` · zostało ${left} dni`
                  : " · po terminie"),
          ],
        ]
          .concat(v.cancelReason ? [["Powód anulowania", v.cancelReason]] : [])
          .concat(v.manual && v.manual.note ? [["Notatka", v.manual.note]] : [])
          .map(([k, val]) => ({ k, v: val })),
        usedLabel: `wykorzystano ${usedN} z ${v.services.length}`,
        services: v.services.map((s) => {
          const locked = s.status === "used";
          const dis = locked || blocked;
          const b = s.bookingRef && bks.find((x) => x.ref === s.bookingRef);
          return {
            name: s.name,
            p: this.pchip(s.partnerId),
            badge: this.badge(T.SST, s.status),
            rowBg: locked ? "var(--surface2,#F5F1EA)" : "transparent",
            bookingRef: s.bookingRef || "",
            booking: s.bookingRef
              ? `${this.fdt(s.bookingAt || "")}${b ? " · " + T.BST[b.status][0].toLowerCase() : ""}`
              : false,
            locked,
            markDisabled: dis,
            markLabel: locked ? "Wykorzystana" : "Oznacz jako wykorzystaną",
            lockId: "lock-" + s.id,
            lockText: locked
              ? `Oznaczona ${this.fdt(s.usedAt || "")}. Ponowne oznaczenie jest zablokowane.`
              : st === "cancelled"
                ? "Voucher anulowany."
                : st === "expired"
                  ? "Voucher wygasł. Przedłuż ważność, aby zrealizować usługę."
                  : false,
            markBg: dis ? "var(--surface2,#F5F1EA)" : "var(--accent,#B4532F)",
            markFg: dis ? "var(--ink3,#687080)" : "#fff",
            markBd: dis ? "var(--line2,#DDD5C8)" : "var(--accent,#B4532F)",
            markCursor: dis ? "not-allowed" : "pointer",
            onMark: () => {
              if (!dis) this.askMarkUsed(v, s);
            },
          };
        }),
        tlTitle: "Historia zdarzeń",
        timeline: [...v.events]
          .sort((a, b) => (a.ts < b.ts ? 1 : -1))
          .map((e, i, arr) => ({
            text: e.text,
            when: this.fdt(e.ts),
            dot: dot[e.kind] || "var(--ink3,#687080)",
            line: i === arr.length - 1 ? "transparent" : "var(--line,#ECE5DA)",
          })),
        cancelDis: st === "cancelled" || st === "used",
        extendDis: st === "cancelled" || st === "used",
        cancelOp: st === "cancelled" || st === "used" ? 0.45 : 1,
        extendOp: st === "cancelled" || st === "used" ? 0.45 : 1,
        cancelCursor:
          st === "cancelled" || st === "used" ? "not-allowed" : "pointer",
        extendCursor:
          st === "cancelled" || st === "used" ? "not-allowed" : "pointer",
        onCancel: () => {
          if (!(st === "cancelled" || st === "used")) this.askCancel(v);
        },
        onExtend: () => {
          if (!(st === "cancelled" || st === "used")) this.askExtend(v);
        },
      };
    }
    const o = this.db.orders.find((x) => x.id === d.id);
    if (!o) return {};
    const busy = !!this.state.busy["pay-" + o.id];
    return {
      isOrder: true as const,
      eyebrow: "Zamówienie",
      title: o.number,
      badge: this.badge(T.PST, o.payment.status),
      sub: this.fdt(o.createdAt),
      infoTitle: "Klient i płatność",
      info: [
        ["Klient", o.customer.name],
        ["E-mail", o.customer.email],
        ["Metoda", o.method],
        ["Transakcja", o.txId],
        ["Data", this.fdt(o.createdAt)],
      ].map(([k, v]) => ({ k, v })),
      items: o.items.map((i) => ({
        name: i.name,
        qty: i.qty,
        price: this.pln(i.price * i.qty),
      })),
      total: this.pln(o.amount),
      codes: o.voucherCodes.length
        ? o.voucherCodes.map((c) => ({
            code: c,
            onOpen: () => this.openDrawer({ type: "voucher", code: c }),
          }))
        : false,
      canRetry: o.payment.status === "failed",
      failReason: o.payment.log[o.payment.log.length - 1].text,
      retryBusy: busy,
      retryLabel: busy ? "Potwierdzam…" : "Ponów potwierdzenie płatności",
      onRetry: () => !busy && this.retryPayment(o),
      tlTitle: "Dziennik płatności",
      timeline: [...o.payment.log].reverse().map((e, i, arr) => ({
        text: e.text,
        when: this.fdt(e.ts),
        dot: /odrzuc|nieudan|Przekroczono|niewystarcz/i.test(e.text)
          ? "var(--errFg,#8E2B22)"
          : /Oczekiw|zlecony/.test(e.text)
            ? "var(--warnFg,#7A5410)"
            : "var(--okFg,#2F5A36)",
        line: i === arr.length - 1 ? "transparent" : "var(--line,#ECE5DA)",
      })),
    };
  }
  vmModal() {
    if (!this.state.modal) return null;
    const m: AdminModalState &
      Required<Pick<AdminModalState, "f" | "e" | "sel" | "step" | "months">> = {
      f: {},
      e: {},
      sel: [],
      step: 1,
      months: 12,
      ...this.state.modal,
    };
    const bd = (k: string) =>
      m.e && m.e[k] ? "var(--errFg,#8E2B22)" : "var(--line2,#DDD5C8)";
    // per field: error text, an aria flag and the border colour
    const ef = <K extends string>(keys: K[]) =>
      Object.fromEntries(
        keys.flatMap((k) => [
          [k, (m.e && m.e[k]) || false],
          [k + "Bool", !!(m.e && m.e[k])],
          [k + "Bd", bd(k)],
        ]),
      ) as Record<K, string | false> &
        Record<`${K}Bool`, boolean> &
        Record<`${K}Bd`, string>;
    const on = <K extends string>(keys: K[]) =>
      Object.fromEntries(
        keys.map((k) => [k, (e: FieldEvent) => this.setF(k, e.target.value)]),
      ) as Record<K, (e: FieldEvent) => void>;
    const base = {
      role: "dialog",
      maxW: "480px",
      secondaryLabel: "Anuluj",
      onSecondary: () => this.closeModal(),
      primaryBg: "var(--accent,#B4532F)",
      busy: this.apiWriting,
    };
    if (m.type === "service")
      return {
        ...base,
        isService: true,
        title: "Dodaj usługę",
        eyebrow: "Katalog usług",
        desc: "Oferta zostanie zapisana jako nieopublikowana. Możesz ją opublikować po zapisaniu. Dodanie usługi nie konfiguruje połączenia z systemem partnera.",
        f: m.f!,
        e: m.e || {},
        on: on([
          "name",
          "partnerId",
          "price",
          "partnerAmount",
          "months",
          "desc",
        ]),
        primaryLabel: "Dodaj usługę",
        onPrimary: () => this.doCreateService(),
        onSubmit: (event: React.FormEvent) => {
          event.preventDefault();
          this.doCreateService();
        },
      };
    if (m.type === "confirm")
      return {
        ...base,
        role: "alertdialog",
        isConfirm: true,
        eyebrow: m.eyebrow,
        title: m.title,
        desc: m.desc,
        irreversible: m.irreversible,
        needReason: m.needReason,
        reason: m.reason,
        reasons: m.reasons || [],
        onReason: (e: FieldEvent) =>
          this.setM({ reason: e.target.value, errReason: "" }),
        errReason: m.errReason || false,
        errReasonBool: !!m.errReason,
        reasonBd: m.errReason ? "var(--errFg,#8E2B22)" : "var(--line2,#DDD5C8)",
        secondaryLabel: "Wróć",
        primaryLabel: m.primaryLabel,
        primaryBg: m.danger ? "#A3352A" : "var(--accent,#B4532F)",
        onPrimary: () => m.onConfirm?.(m),
      };
    if (m.type === "extend") {
      const v = this.voucher(m.code!)!;
      const base0 = Math.max(Date.now(), this.t(v.validUntil));
      let nd: Date | null = null;
      if (m.customDate) nd = new Date(m.customDate + "T12:00");
      else {
        nd = new Date(base0);
        nd.setMonth(nd.getMonth() + m.months);
      }
      return {
        ...base,
        isExtend: true,
        eyebrow: v.code,
        title: "Przedłuż ważność",
        desc: `Nowa data liczona jest od ${this.t(v.validUntil) < Date.now() ? "dzisiaj, bo voucher już wygasł" : "obecnej daty ważności"}. W trybie demo e-mail nie jest wysyłany.`,
        extOpts: [1, 3, 6, 12].map((n) => {
          const a = !m.customDate && m.months === n;
          return {
            label: `+${n} mies.`,
            checked: a,
            bd: a ? "var(--ink,#1D2A3F)" : "var(--line2,#DDD5C8)",
            bg: a ? "var(--surface2,#F5F1EA)" : "transparent",
            onSelect: () =>
              this.setM({ months: n, customDate: "", errDate: "" }),
          };
        }),
        customDate: m.customDate,
        onDate: (e: FieldEvent) =>
          this.setM({ customDate: e.target.value, errDate: "" }),
        errDate: m.errDate || false,
        errDateBool: !!m.errDate,
        dateBd: m.errDate ? "var(--errFg,#8E2B22)" : "var(--line2,#DDD5C8)",
        curDate: this.fd(v.validUntil),
        newDate: nd && !isNaN(nd.getTime()) ? this.fd(nd) : "—",
        secondaryLabel: "Wróć",
        primaryLabel: "Przedłuż ważność",
        onPrimary: () => this.doExtend(),
      };
    }
    if (m.type === "issue") {
      const item = m.f.item && this.db.catalog.find((c) => c.id === m.f.item);
      const vu = new Date();
      vu.setMonth(vu.getMonth() + +m.f.months);
      const n = item
        ? item.type === "package"
          ? (item.includedServices?.reduce(
              (sum, part) => sum + part.quantity,
              0,
            ) ?? (item.components || []).length)
          : item.count || 1
        : 0;
      return {
        ...base,
        maxW: "640px",
        isIssue: true,
        eyebrow: "Vouchery",
        title: "Wystaw voucher ręcznie",
        desc: "Kod zostanie wygenerowany i zapisany. Wysyłka e-mail nie jest podłączona. Ręcznie wystawione vouchery nie wliczają się do przychodu ze sprzedaży.",
        f: m.f,
        e: ef(["item", "name", "email", "reason"]),
        on: {
          ...on(["name", "email", "reason", "note", "months"]),
          item: (e: FieldEvent) => {
            const id = e.target.value;
            const it = this.db.catalog.find((c) => c.id === id);
            this.setState((s) => {
              const modal = s.modal!;
              return {
                modal: {
                  ...modal,
                  f: {
                    ...modal.f,
                    item: id,
                    months: it
                      ? String(Math.max(1, Math.round(it.validityMonths)))
                      : modal.f?.months || "12",
                  },
                  e: { ...modal.e, item: undefined },
                },
              };
            });
          },
        },
        itemOpts: [{ value: "", label: "Wybierz…" }].concat(
          this.db.catalog.map((c) => ({
            value: c.id,
            label: `${c.type === "package" ? "Pakiet · " : c.partnerId + " · "}${c.name} · ${this.pln(c.price)}`,
          })),
        ),
        issueSummary: item
          ? `Wartość ${this.pln(item.price)} · ${n} ${n === 1 ? "usługa" : n < 5 ? "usługi" : "usług"} · ważny do ${this.fd(vu)}`
          : false,
        onSubmit: (e: React.FormEvent) => {
          e.preventDefault?.();
          this.doIssue();
        },
        primaryLabel: "Wystaw voucher",
        onPrimary: () => this.doIssue(),
      };
    }
    if (m.type === "edit") {
      const c = this.db.catalog.find((x) => x.id === m.id)!;
      const len = m.f.desc.trim().length;
      const bad = len < 20 || len > 300;
      return {
        ...base,
        maxW: "560px",
        isEdit: true,
        eyebrow: `${c.sku} · ${c.type === "package" ? "Pakiet" : this.pchip(c.partnerId || "A").name}`,
        title: c.name,
        desc: "Zmiany są widoczne w sklepie od razu po zapisaniu. Vouchery już sprzedane zachowują dotychczasowe warunki.",
        f: m.f,
        e: ef(["price", "desc"]),
        on: on(["price", "months", "desc"]),
        descCount:
          m.e && m.e.desc ? `${m.e.desc} (${len}/300)` : `${len}/300 znaków`,
        descCountColor: bad ? "var(--errFg,#8E2B22)" : "var(--ink3,#687080)",
        descCountFw: bad ? 700 : 400,
        onSubmit: (e: React.FormEvent) => {
          e.preventDefault?.();
          this.doEdit();
        },
        primaryLabel: "Zapisz zmiany",
        onPrimary: () => this.doEdit(),
      };
    }
    if (m.type === "pkg") {
      const cat = this.db.catalog;
      const sum = this.pkgSum(m.sel || []);
      const sug = Math.max(1, Math.round((sum * 0.86) / 10) * 10 - 1);
      const price = Number(m.f.price);
      return {
        ...base,
        maxW: "640px",
        isPkg: true,
        eyebrow: "Katalog usług",
        title: "Nowy pakiet łączony",
        desc: [
          "Pakiet łączy usługi różnych partnerów w jednym voucherze. Klient rezerwuje każdą z nich osobno.",
          "Ustal nazwę, cenę i ważność. Cena musi być niższa niż suma cen usług.",
          "Sprawdź pakiet przed dodaniem do katalogu.",
        ][m.step - 1],
        steps: ["1. Usługi", "2. Szczegóły", "3. Podsumowanie"].map(
          (label, i) => ({
            label,
            current: (i + 1 === m.step ? "step" : "false") as "step" | "false",
            bar:
              i + 1 <= m.step ? "var(--accent,#B4532F)" : "var(--line,#ECE5DA)",
            fg: i + 1 <= m.step ? "var(--ink,#1D2A3F)" : "var(--ink3,#687080)",
          }),
        ),
        pkStep1: m.step === 1,
        pkStep2: m.step === 2,
        pkStep3: m.step === 3,
        groups: ["A", "B", "C"].map((p) => ({
          p: this.pchip(p),
          items: cat
            .filter((c) => c.type === "single" && c.partnerId === p)
            .map((c) => {
              const ch = m.sel.includes(c.id);
              return {
                name: c.name,
                price: this.pln(c.price),
                checked: ch,
                bd: ch ? "var(--ink,#1D2A3F)" : "var(--line2,#DDD5C8)",
                bg: ch ? "var(--surface2,#F5F1EA)" : "transparent",
                onToggle: () =>
                  this.setM({
                    sel: ch
                      ? m.sel.filter((x) => x !== c.id)
                      : [...m.sel, c.id],
                    e: {},
                  }),
              };
            }),
        })),
        f: m.f,
        e: ef(["sel", "name", "price", "desc"]),
        on: on(["name", "price", "months", "desc"]),
        priceHelp: (m.e && m.e.price) || `Suma usług osobno: ${this.pln(sum)}`,
        priceHelpColor:
          m.e && m.e.price ? "var(--errFg,#8E2B22)" : "var(--ink3,#687080)",
        priceHelpFw: m.e && m.e.price ? 700 : 400,
        suggestLabel: `Użyj sugerowanej ceny: ${this.pln(sug)}`,
        useSuggested: () => this.setF("price", String(sug)),
        summary: m.sel.map((id) => {
          const c = cat.find((x) => x.id === id)!;
          return {
            name: c.name,
            price: this.pln(c.price),
            p: this.pchip(c.partnerId || "A"),
          };
        }),
        sumLabel: this.pln(sum),
        priceLabel: price ? this.pln(price) : "—",
        saveLabel: price
          ? `Oszczędność ${this.pln(sum - price)} (${Math.round(((sum - price) / sum) * 100)}%)`
          : "",
        monthsLabel: `${m.f.months} mies.`,
        secondaryLabel: m.step === 1 ? "Anuluj" : "Wstecz",
        onSecondary: () =>
          m.step === 1
            ? this.closeModal()
            : this.setM({ step: m.step - 1, e: {} }),
        primaryLabel: m.step === 3 ? "Utwórz pakiet" : "Dalej",
        onPrimary: () => this.pkgNext(),
      };
    }
    return null;
  }

  renderVals() {
    const s = this.state;
    const vw = s.vw;
    const ready = s.status === "ready" && this.db;
    const isDrawer = vw < 760;
    const collapsed = isDrawer ? false : (s.collapsed ?? vw < 1100);
    const side = {
      isDrawer,
      pos: (isDrawer ? "fixed" : "sticky") as "fixed" | "sticky",
      w: isDrawer ? "272px" : collapsed ? "76px" : "248px",
      tf: isDrawer && !s.mobileNav ? "translateX(-100%)" : "none",
      labels: !collapsed,
      badgePos: (collapsed ? "absolute" : "static") as "absolute" | "static",
      chevRot: collapsed ? "180deg" : "0deg",
      collapseLabel: isDrawer
        ? "Zamknij menu"
        : collapsed
          ? "Rozwiń menu"
          : "Zwiń menu",
    };
    const notif = ready ? this.vmNotif() : { items: [] };
    const db = this.db;
    const counts = ready
      ? {
          orders: db.orders.filter((o) => o.payment.status === "failed").length,
          bookings: db.bookings.filter(
            (b) => (b.conflict && !b.notified) || b.status === "unavailable",
          ).length,
          partners: db.partners.filter(
            (p) => p.status === "slow" || p.status === "down",
          ).length,
        }
      : {};
    const NAV = [
      ["dashboard", "Pulpit"],
      ["vouchers", "Vouchery"],
      ["orders", "Zamówienia"],
      ["catalog", "Katalog usług"],
      ["bookings", "Rezerwacje"],
      ["settlements", "Rozliczenia"],
      ["partners", "Partnerzy i API"],
      ["messages", "Wiadomości"],
      // account management is for administrators only
      ...(this.props.role === "admin" ? [["accounts", "Użytkownicy"]] : []),
      ["settings", "Ustawienia"],
    ];
    const nav = NAV.map(([id, label]) => {
      const a = s.view === id;
      return {
        label,
        icon: ChwilaAdmin.ICONS[id],
        current: (a ? "page" : "false") as "page" | "false",
        bg: a ? "var(--sideAct,rgba(255,255,255,.09))" : "transparent",
        fg: a ? "var(--sideActiveFg,#096E32)" : "var(--sideInk2,#536659)",
        weight: a ? 650 : 500,
        bar: a ? "var(--accent,#B4532F)" : "transparent",
        badge: (counts as Record<string, number>)[id] || false,
        onClick: () => this.go(id as AdminView),
      };
    });
    const V = (k: AdminView) => ready && s.view === k;
    const dark = s.theme === "dark";
    const toastDot = {
      ok: "#4E8A5A",
      err: "#C2483A",
      warn: "#B98A2E",
      info: "#4E6E9C",
    };
    return {
      side,
      activeView: s.view,
      nav,
      userName:
        this.props.user?.displayName ||
        this.props.user?.email ||
        "Administrator",
      userEmail: this.props.user?.email || "",
      userInitials: (
        this.props.user?.displayName ||
        this.props.user?.email ||
        "A"
      )
        .split(/[ @]/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase(),
      greeting:
        "Dzień dobry" +
        (this.props.user?.displayName
          ? ", " + this.props.user.displayName.split(" ")[0]
          : ""),
      openConnections: () => this.setState({ connectionsOpen: true }),
      dataSourceLabel:
        getConnectionSettings().source === "firebase"
          ? "Firebase · dane demo"
          : "Backend API",
      cloudStatus: this.state.cloudStatus,
      isApiSource: getConnectionSettings().source === "api",
      showSideOverlay: isDrawer && s.mobileNav,
      closeMobileNav: () => this.setState({ mobileNav: false }),
      openMobileNav: () => this.setState({ mobileNav: true }),
      toggleCollapse: () =>
        isDrawer
          ? this.setState({ mobileNav: false })
          : this.setState({ collapsed: !collapsed }),
      isWide: vw >= 900,
      globalQ: s.globalQ,
      onGlobalQ: (e: FieldEvent) => this.setState({ globalQ: e.target.value }),
      onGlobalSearch: (e: React.FormEvent) => {
        e.preventDefault?.();
        if (!ready) return;
        this.go("vouchers", {
          vf: { ...s.vf, q: s.globalQ, status: "all", partner: "all", page: 1 },
        });
      },
      isDark: dark,
      themeLabel: dark ? "Włącz jasny motyw" : "Włącz ciemny motyw",
      toggleTheme: () => this.setTheme(dark ? "light" : "dark"),
      themeIcon: dark
        ? "M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
        : "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
      colorScheme: s.theme,
      notif: {
        open: s.notifOpen,
        items: notif.items,
        unread: s.notifSeen ? false : notif.items.length || false,
        countLabel: notif.items.length
          ? `${notif.items.length} aktywne`
          : "Wszystko w porządku",
        label: `Powiadomienia (${notif.items.length})`,
      },
      toggleNotif: () =>
        this.setState({
          notifOpen: !s.notifOpen,
          notifSeen: true,
          profileOpen: false,
        }),
      profileOpen: s.profileOpen,
      toggleProfile: () =>
        this.setState({ profileOpen: !s.profileOpen, notifOpen: false }),
      goSettings: () => this.go("settings"),
      logout: () => {
        this.setState({ profileOpen: false });
        Promise.resolve(this.props.onLogout?.()).catch(() =>
          this.toast("err", "Nie udało się wylogować", "Spróbuj ponownie."),
        );
      },
      isLoading: s.status === "loading",
      isError: s.status === "error",
      loadError: s.loadError,
      apiNotice: s.status === "ready" ? this.db.notice : undefined,
      reload: () => this.load(),
      v_dashboard: V("dashboard"),
      v_vouchers: V("vouchers"),
      v_orders: V("orders"),
      v_catalog: V("catalog"),
      v_bookings: V("bookings"),
      v_settlements: V("settlements"),
      v_partners: V("partners"),
      v_settings: V("settings"),
      v_messages: V("messages"),
      v_accounts: V("accounts") && this.props.role === "admin",
      dash: V("dashboard") ? this.vmDash() : null,
      vt: V("vouchers") ? this.vmVouchers() : null,
      ot: V("orders") ? this.vmOrders() : null,
      ct: V("catalog") ? this.vmCatalog() : null,
      bt: V("bookings") ? this.vmBookings() : null,
      st: V("settlements") ? this.vmSettle() : null,
      pt: V("partners") ? this.vmPartners() : null,
      set: V("settings") ? this.vmSettings() : null,
      partnerOpts: ready
        ? [{ value: "all", label: "Wszyscy partnerzy" }].concat(
            db.partners.map((p) => ({
              value: p.id,
              label: `${p.id} · ${p.name}`,
            })),
          )
        : [],
      goOrders: () => this.go("orders"),
      goPartners: () => this.go("partners"),
      openIssue: () => this.openIssue(),
      openPackage: () => this.openPackage(),
      openService: () => this.openService(),
      drawerOpen: ready && !!s.drawer,
      dr: ready ? this.vmDrawer() : null,
      drawerRef: this.drawerRef,
      drawerTitleRef: this.drawerTitleRef,
      closeDrawer: () => this.closeDrawer(),
      onDrawerOverlay: (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) this.closeDrawer();
      },
      modalOpen: ready && !!s.modal,
      md: ready ? this.vmModal() : null,
      modalRef: this.modalRef,
      modalTitleRef: this.modalTitleRef,
      closeModal: () => this.closeModal(),
      onModalOverlay: (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) this.closeModal();
      },
      toasts: s.toasts.map((t) => ({
        title: t.title,
        text: t.text,
        dot: toastDot[t.kind] || toastDot.info,
        icon:
          t.kind === "err"
            ? "!"
            : t.kind === "warn"
              ? "!"
              : t.kind === "info"
                ? "i"
                : "✓",
        actionLabel: t.action ? t.action.label : false,
        onAction: () => {
          this.dismiss(t.id);
          t.action && t.action.fn();
        },
        onClose: () => this.dismiss(t.id),
      })),
    };
  }
  rootRef = React.createRef<HTMLDivElement>();
  render() {
    const model = this.renderVals();
    return (
      <div
        ref={this.rootRef}
        className="admin-app text-sm [font-variant-numeric:tabular-nums]"
        data-theme={this.state.theme}
      >
        <div inert={Boolean(this.state.drawer || this.state.modal)}>
          <AdminShell {...model} />
        </div>
        <div inert={Boolean(this.state.modal)}>
          <AdminDrawer {...model} />
        </div>
        {this.state.connectionsOpen && (
          <ConnectionDialog
            onClose={() => this.setState({ connectionsOpen: false })}
          />
        )}
        <AdminModal {...model} />
        <AdminToasts {...model} />
      </div>
    );
  }
}

export type AdminModel = ReturnType<ChwilaAdmin["renderVals"]>;
