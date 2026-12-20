"use client";

import { Component, createRef } from "react";
import { api } from "@/lib/api-client";
import { CONNECTION_EVENT, getConnectionSettings } from "@/lib/connections";
import { createViewModel } from "./experience/view-model";
import {
  formatDate,
  formatLongDate,
  formatPrice,
} from "./experience/presentation";
import { Header, Footer } from "./universe/shell";
import { Hero, TrustBar } from "./universe/hero";
import { Catalog, Packages } from "./universe/catalog";
import { Partners } from "./universe/sections";
import { Contact } from "./universe/contact";
import { getTheme, onThemeChange } from "@/lib/site-theme";
import { HowItWorks } from "./universe/how-it-works";
import { Faq } from "./universe/faq-chat";
import { VoucherChecker } from "./universe/checker";
import { VoucherDialog } from "./sections/voucher-dialog";
import { Effects } from "./universe/effects";
import { StarField } from "./universe/star-field";
import { RetroBanner } from "./universe/retro";
import { GridZone } from "./universe/grid-zone";
import type { AppError } from "@/lib/errors";
import type { SiteTheme } from "@/lib/site-theme";
import type { PublicPartner, PublicVoucherView, SlotDay } from "@/types/domain";
import type {
  BookingState,
  CheckState,
  LandingState,
  ModalKind,
  OrderResult,
  PurchaseField,
  PurchaseState,
} from "./experience/types";

// How long a voucher check may take before the "checking…" card is shown.
const CHECK_LOADING_DELAY_MS = 350;

// Interaction controller retained separately from the page sections and Node API.
export class ChwilaLanding extends Component<object, LandingState> {
  state: LandingState = {
    hydrated: false,
    vw: 1280,
    scrolled: false,
    navOpen: false,
    motionPaused: false,
    catalog: { status: "loading", items: [], partners: [] },
    filter: "all",
    sort: "default",
    query: "",
    check: { code: "", status: "idle", result: null, hint: "" },
    faqOpen: 0,
    modal: null,
    modalClosing: false,
    theme: "light",
    retroVisits: 1,
    purchase: null,
    booking: null,
  };

  issued: Record<string, PublicVoucherView> = {};
  titleRef = createRef<HTMLHeadingElement>();
  panelRef = createRef<HTMLDivElement>();
  mounted = false;
  closingTimer: ReturnType<typeof setTimeout> | null = null;
  focusTimer: ReturnType<typeof setTimeout> | undefined;
  copyTimer: ReturnType<typeof setTimeout> | undefined;
  loadingTimer: ReturnType<typeof setTimeout> | undefined;
  lastFocus: Element | null = null;
  previousOverflow = "";
  stopTheme?: () => void;
  unsubscribe?: () => void;
  checkRequest = 0;
  catalogRequest = 0;
  slotRequest = 0;
  purchasePending = false;
  bookingPending = false;
  api = api;
  fmtDate = formatDate;
  fmtLong = formatLongDate;
  price = formatPrice;
  partner(id: string): Partial<PublicPartner> {
    return (
      this.state.catalog.partners.find((partner) => partner.id === id) || {}
    );
  }

  onResize = () => this.setState({ vw: window.innerWidth });
  onConnectionChange = () => {
    this.checkRequest += 1;
    this.slotRequest += 1;
    this.issued = {};
    clearTimeout(this.loadingTimer);
    this.setState({
      catalog: { status: "loading", items: [], partners: [] },
      check: { code: "", status: "idle", result: null, hint: "" },
    });
    if (this.state.modal) this.closeModal();
    this.loadCatalog();
  };
  onScroll = () => {
    const scrolled = window.scrollY > 8;
    if (scrolled !== this.state.scrolled) this.setState({ scrolled });
  };
  onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape" && this.state.navOpen) {
      this.setState({ navOpen: false });
      document.querySelector<HTMLElement>(".u-menu-toggle")?.focus();
    }
    if (!this.state.modal) return;
    if (event.key === "Escape") {
      event.preventDefault();
      this.closeModal();
    }
    if (event.key !== "Tab" || !this.panelRef.current) return;
    const focusable = [
      ...this.panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]),input:not([disabled]),textarea,select,[href],[tabindex]:not([tabindex="-1"])',
      ),
    ].filter((element) => element.getClientRects().length > 0);
    const first = focusable[0],
      last = focusable.at(-1);
    if (
      event.shiftKey &&
      (!this.panelRef.current.contains(document.activeElement) ||
        document.activeElement === first ||
        document.activeElement === this.titleRef.current)
    ) {
      event.preventDefault();
      last?.focus();
    } else if (
      !event.shiftKey &&
      (!this.panelRef.current.contains(document.activeElement) ||
        document.activeElement === last)
    ) {
      event.preventDefault();
      first?.focus();
    }
  };

  componentDidMount() {
    this.setState({ hydrated: true, theme: getTheme() });
    this.stopTheme = onThemeChange(this.syncTheme);
    // retro mode and a per-browser visit counter for its "hit counter"
    try {
      const visits = Number(localStorage.getItem("hv-visits") || 0) + 1;
      localStorage.setItem("hv-visits", String(visits));
      this.setState({
        retroVisits: visits,
      });
    } catch {
      /* storage unavailable: retro mode simply starts off */
    }
    this.onResize();
    this.onScroll();
    window.addEventListener("resize", this.onResize);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    document.addEventListener("keydown", this.onKey);
    this.mounted = true;
    this.loadCatalog(true);
    window.addEventListener(CONNECTION_EVENT, this.onConnectionChange);
    {
      import("../mocks/store.ts").then(({ subscribeDemoDatabase }) => {
        if (this.mounted)
          this.unsubscribe = subscribeDemoDatabase(() => {
            if (this.mounted && getConnectionSettings().source === "firebase")
              this.loadCatalog(true);
          });
      });
    }
  }

  componentWillUnmount() {
    this.mounted = false;
    this.catalogRequest += 1;
    this.checkRequest += 1;
    this.slotRequest += 1;
    this.stopTheme?.();
    this.unsubscribe?.();
    window.removeEventListener(CONNECTION_EVENT, this.onConnectionChange);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("scroll", this.onScroll);
    document.removeEventListener("keydown", this.onKey);
    clearTimeout(this.focusTimer);
    clearTimeout(this.copyTimer);
    clearTimeout(this.loadingTimer);
    if (this.closingTimer) clearTimeout(this.closingTimer);
    if (this.state.modal)
      document.body.style.overflow = this.previousOverflow || "";
  }

  async loadCatalog(silent = false) {
    const request = ++this.catalogRequest;
    if (!silent)
      this.setState({ catalog: { ...this.state.catalog, status: "loading" } });
    try {
      const response = await api("GET", "/catalog");
      if (!this.mounted || request !== this.catalogRequest) return;
      this.setState({ catalog: { status: "ready", ...response.data } });
    } catch (error) {
      if (!this.mounted || request !== this.catalogRequest) return;
      if (process.env.NODE_ENV === "development")
        console.error("Nie udało się pobrać katalogu:", error);
      this.setState({ catalog: { ...this.state.catalog, status: "error" } });
    }
  }

  setCheck(patch: Partial<CheckState>) {
    this.setState((state) => ({ check: { ...state.check, ...patch } }));
  }
  async runCheck(raw?: string) {
    const request = ++this.checkRequest;
    const code = (raw ?? this.state.check.code)
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    if (!/^CHW-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
      this.setCheck({
        code,
        status: "invalid",
        result: null,
        hint: code
          ? "Kod powinien mieć format CHW-XXXX-XXXX."
          : "Wpisz kod vouchera.",
      });
      document.getElementById("voucher-code")?.focus();
      return;
    }
    // The "checking…" card appears only when the answer is slow. A quick
    // answer goes straight to the result, so the card does not flash and the
    // result animation plays once.
    this.setCheck({ code, hint: "" });
    if (this.loadingTimer) clearTimeout(this.loadingTimer);
    this.loadingTimer = setTimeout(() => {
      if (request === this.checkRequest)
        this.setCheck({ status: "loading", result: null });
    }, CHECK_LOADING_DELAY_MS);
    try {
      const response = await api<PublicVoucherView>(
        "GET",
        `/vouchers/${encodeURIComponent(code)}`,
      );
      if (request !== this.checkRequest) return;
      this.issued[code] = response.data;
      this.setCheck({ status: "result", result: response.data });
    } catch (error) {
      if (request === this.checkRequest)
        this.setCheck({
          status: (error as AppError).status === 404 ? "notfound" : "error",
          result: null,
        });
    } finally {
      if (request === this.checkRequest) clearTimeout(this.loadingTimer);
    }
  }

  syncTheme = (theme: SiteTheme) => {
    if (this.mounted !== false) this.setState({ theme });
  };

  openModal(kind: ModalKind, patch: Partial<LandingState> = {}) {
    // reopening during the exit animation cancels it
    if (this.closingTimer) clearTimeout(this.closingTimer);
    this.closingTimer = null;
    if (!this.state.modal) {
      this.lastFocus = document.activeElement;
      this.previousOverflow = document.body.style.overflow;
    }
    document.body.style.overflow = "hidden";
    this.setState(
      {
        ...patch,
        modal: kind,
        modalClosing: false,
        navOpen: false,
      } as LandingState,
      () => this.focusTitle(),
    );
  }
  // Plays the exit animation first, then removes the dialog.
  closeModal() {
    if (!this.state.modal || this.closingTimer) return;
    const instant =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      this.state.motionPaused;
    if (instant) return this.finishClose();
    this.setState({ modalClosing: true });
    this.closingTimer = setTimeout(() => this.finishClose(), 260);
  }
  finishClose() {
    if (this.closingTimer) clearTimeout(this.closingTimer);
    this.closingTimer = null;
    ++this.slotRequest;
    document.body.style.overflow = this.previousOverflow || "";
    this.setState({ modal: null, modalClosing: false }, () =>
      (this.lastFocus as HTMLElement | null)?.focus?.(),
    );
  }
  focusTitle() {
    clearTimeout(this.focusTimer);
    this.titleRef.current?.focus();
  }

  openPurchase(id: string) {
    this.purchasePending = false;
    this.openModal("purchase", {
      purchase: {
        idempotencyKey: crypto.randomUUID(),
        step: 1,
        itemId: id,
        qty: 1,
        buyerName: "",
        buyerEmail: "",
        gift: false,
        recipientName: "",
        recipientEmail: "",
        message: "",
        method: "blik",
        blik: "",
        errors: {},
        paying: false,
        payError: "",
        result: null,
        copied: null,
        copyError: "",
      },
    });
  }
  setP(patch: Partial<PurchaseState>, callback?: () => void) {
    this.setState(
      (state) => ({ purchase: { ...state.purchase!, ...patch } }),
      callback,
    );
  }
  validateDetails() {
    const purchase = this.state.purchase!,
      errors: PurchaseState["errors"] = {};
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (purchase.buyerName.trim().length < 2)
      errors.buyerName = "Podaj imię i nazwisko.";
    if (!email.test(purchase.buyerEmail.trim()))
      errors.buyerEmail = "Podaj poprawny adres e-mail.";
    if (purchase.gift) {
      if (purchase.recipientName.trim().length < 2)
        errors.recipientName = "Podaj imię odbiorcy.";
      if (!email.test(purchase.recipientEmail.trim()))
        errors.recipientEmail = "Podaj poprawny e-mail odbiorcy.";
    }
    return errors;
  }

  async purchaseNext() {
    const purchase = this.state.purchase!;
    if (purchase.step === 1)
      return this.setP({ step: 2 }, () => this.focusTitle());
    if (purchase.step === 2) {
      const errors = this.validateDetails();
      if (Object.keys(errors).length) {
        const fieldIds: Record<PurchaseField, string> = {
          buyerName: "f-bname",
          buyerEmail: "f-bemail",
          recipientName: "f-rname",
          recipientEmail: "f-remail",
        };
        return this.setP({ errors }, () =>
          document
            .getElementById(fieldIds[Object.keys(errors)[0] as PurchaseField])
            ?.focus(),
        );
      }
      return this.setP({ step: 3, errors: {} }, () => this.focusTitle());
    }
    if (purchase.step === 4)
      return this.startBooking(purchase.result!.codes[0]);
    if (this.purchasePending) return;
    this.purchasePending = true;
    this.setP({ paying: true, payError: "" });
    try {
      const response = await api<OrderResult>("POST", "/orders", {
        idempotencyKey: purchase.idempotencyKey,
        itemId: purchase.itemId,
        qty: purchase.qty,
        buyerName: purchase.buyerName.trim(),
        buyerEmail: purchase.buyerEmail.trim(),
        gift: purchase.gift,
        recipientName: purchase.gift ? purchase.recipientName.trim() : "",
        recipientEmail: purchase.gift ? purchase.recipientEmail.trim() : "",
        message: purchase.message,
        method: purchase.method,
      });
      if (this.state.purchase?.idempotencyKey === purchase.idempotencyKey) {
        this.setP({ paying: false, step: 4, result: response.data }, () =>
          this.focusTitle(),
        );
      }
    } catch (error) {
      if (this.state.purchase?.idempotencyKey === purchase.idempotencyKey)
        this.setP({ paying: false, payError: (error as Error).message });
    } finally {
      this.purchasePending = false;
    }
  }

  async copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      this.setP({ copied: code, copyError: "" });
      clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => this.setP({ copied: null }), 2200);
    } catch {
      this.setP({
        copyError:
          "Nie udało się skopiować kodu. Zaznacz go i skopiuj ręcznie.",
      });
    }
  }

  async startBooking(code: string) {
    try {
      const response = await api<PublicVoucherView>(
        "GET",
        `/vouchers/${encodeURIComponent(code)}`,
      );
      const voucher = response.data;
      this.issued[code] = voucher;
      const first =
        voucher.status !== "expired" &&
        voucher.services.find((service) => service.status === "available");
      if (!first) {
        this.setCheck({ code, status: "result", result: voucher });
        return;
      }
      this.bookingPending = false;
      this.openModal("booking", {
        booking: {
          code,
          step: 1,
          serviceId: first.id,
          slots: "idle",
          days: [],
          dayIdx: null,
          time: null,
          conflict: "",
          submitting: false,
          result: null,
        },
      });
    } catch {
      if (this.state.modal === "purchase")
        this.setP({
          copyError:
            "Nie udało się otworzyć rezerwacji. Sprawdź kod i spróbuj ponownie.",
        });
      else this.setCheck({ code, status: "error", result: null });
    }
  }
  setB(patch: Partial<BookingState>, callback?: () => void) {
    this.setState(
      (state) => ({ booking: { ...state.booking!, ...patch } }),
      callback,
    );
  }
  currentService() {
    const booking = this.state.booking;
    return (
      booking &&
      this.issued[booking.code]?.services.find(
        (service) => service.id === booking.serviceId,
      )
    );
  }
  async loadSlots() {
    const service = this.currentService();
    const request = ++this.slotRequest;
    this.setB({
      slots: "loading",
      days: [],
      dayIdx: null,
      time: null,
      conflict: "",
    });
    try {
      const response = await api<{ days: SlotDay[] }>(
        "GET",
        `/partners/${encodeURIComponent(service!.partnerId)}/slots`,
      );
      if (request !== this.slotRequest) return;
      const validUntil = this.issued[this.state.booking!.code].validUntil;
      const days = response.data.days.map((day): SlotDay =>
        day.date <= validUntil
          ? day
          : {
              ...day,
              slots: day.slots.map((slot) => ({
                ...slot,
                status: "taken" as const,
              })),
            },
      );
      const index = days.findIndex((day) =>
        day.slots.some((slot) => slot.status === "free"),
      );
      this.setB({ slots: "ready", days, dayIdx: index < 0 ? null : index });
    } catch {
      if (request === this.slotRequest) this.setB({ slots: "outage" });
    }
  }
  async bookingNext() {
    const booking = this.state.booking!;
    if (booking.step === 1) {
      if (!booking.serviceId) return;
      return this.setB({ step: 2 }, () => {
        this.focusTitle();
        this.loadSlots();
      });
    }
    if (booking.step === 3) return this.closeModal();
    if (booking.dayIdx == null || !booking.time || this.bookingPending) return;
    const service = this.currentService()!,
      day = booking.days[booking.dayIdx];
    this.bookingPending = true;
    this.setB({ submitting: true, conflict: "" });
    try {
      const response = await api<{
        bookingNumber: string;
        voucher: PublicVoucherView;
      }>("POST", "/bookings", {
        code: booking.code,
        serviceId: service.id,
        partnerId: service.partnerId,
        date: day.date,
        time: booking.time,
      });
      this.issued[booking.code] = response.data.voucher;
      const partner = this.partner(service.partnerId);
      this.setB(
        {
          submitting: false,
          step: 3,
          result: {
            bookingNumber: response.data.bookingNumber,
            service: service.name,
            partner: partner.name,
            address: partner.address,
            code: booking.code,
            when: `${this.fmtLong(day.date)}, ${booking.time}`,
            policy:
              "To rezerwacja demonstracyjna zapisana w wybranym źródle danych. Integracja z kalendarzem partnera i potwierdzeniami e-mail zostanie podłączona później.",
          },
        },
        () => this.focusTitle(),
      );
      if (this.state.check.result?.code === booking.code)
        this.setCheck({ result: response.data.voucher });
    } catch (error) {
      const failure = error as AppError;
      if (failure.status !== 409)
        this.setB({ submitting: false, conflict: failure.message });
      else {
        const days = booking.days.map((current, index) =>
          index !== booking.dayIdx
            ? current
            : {
                ...current,
                slots: current.slots.map((slot) =>
                  slot.time === booking.time
                    ? { ...slot, status: "taken" as const }
                    : slot,
                ),
              },
        );
        this.setB({
          submitting: false,
          days,
          time: null,
          conflict: failure.message,
        });
      }
    } finally {
      this.bookingPending = false;
    }
  }

  render() {
    const model = createViewModel(this);
    return (
      <div
        className="universe-page"
        data-paused={this.state.motionPaused}
        data-retro={this.state.theme === "retro" || undefined}
        data-theme={this.state.theme}
      >
        <StarField />
        <div className="u-page-content" inert={Boolean(this.state.modal)}>
          <a
            href="#tresc"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[200] focus:rounded-xl focus:bg-ink focus:px-5 focus:py-3 focus:text-white"
          >
            Przejdź do treści
          </a>
          <Header {...model} />
          <main id="tresc">
            {this.state.theme === "retro" && (
              <RetroBanner visits={this.state.retroVisits} />
            )}
            <Hero />
            <TrustBar {...model} />
            <Catalog {...model} />
            <Packages {...model} />
            <div className="u-gridzone-host u-dark-band">
              <GridZone
                variant="dark"
                crosses={[
                  [8, 82],
                  [91, 16],
                ]}
              />
              <HowItWorks />
            </div>
            <VoucherChecker {...model} />
            <Faq {...model} />
            <Partners {...model} />
            <Contact {...model} />
          </main>
          <Footer />
        </div>
        <Effects />
        <div className="u-dialog">
          <VoucherDialog {...model} />
        </div>
      </div>
    );
  }
}
