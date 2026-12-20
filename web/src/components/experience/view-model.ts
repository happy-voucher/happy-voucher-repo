import { TONE, MONTHS } from "./presentation";
import type { ChwilaLanding } from "../chwila-landing";
import type { ChangeEvent, FormEvent, MouseEvent } from "react";
import type { PublicOffer } from "@/types/domain";
import type { BookingState, PurchaseState } from "./types";

// View models keep display formatting out of the React templates.
export function createViewModel(controller: ChwilaLanding) {
  const s = controller.state;
  const T = TONE;
  const vw = s.vw;
  const isDesktop = vw >= 960;
  const isMobile = vw < 640;

  const items = s.catalog.items || [];
  const kind = (it: PublicOffer): string =>
    it.type === "package" ? "package" : it.partnerId || "package";
  const q = s.query.trim().toLowerCase();
  const filterDefs = [
    ["all", "Wszystkie"],
    ["masaz", "Masaż"],
    ["fitness", "Fitness"],
    ["hotel", "Hotel"],
    ["package", "Pakiety"],
  ];
  const chips = filterDefs.map(([id, label]) => {
    const active = s.filter === id;
    return {
      label,
      active,
      count:
        id === "all"
          ? items.length || ""
          : items.filter((i) => kind(i) === id).length || "",
      bg: active ? "#12141C" : "#fff",
      fg: active ? "#fff" : "#12141C",
      border: active ? "#12141C" : "#E2E5EF",
      onClick: () => controller.setState({ filter: id }),
    };
  });
  let list = items.filter((i) => s.filter === "all" || kind(i) === s.filter);
  if (q)
    list = list.filter((i) =>
      (
        i.name +
        " " +
        i.description +
        " " +
        (i.includes || []).join(" ") +
        " " +
        (i.components || []).map((c) => c.service).join(" ")
      )
        .toLowerCase()
        .includes(q),
    );
  if (s.sort === "asc") list = [...list].sort((a, b) => a.price - b.price);
  if (s.sort === "desc") list = [...list].sort((a, b) => b.price - a.price);
  const cards = list.map((i) => {
    const t = T[kind(i)];
    const isPkg = i.type === "package";
    return {
      id: i.id,
      kind: kind(i),
      name: i.name,
      description: i.description,
      duration: isPkg ? `${(i.components || []).length} usługi` : i.duration,
      badgeLabel: t.label,
      badgeBg: t.bg,
      badgeFg: t.fg,
      partnerName: isPkg
        ? (i.components || [])
            .map((c) => controller.partner(c.partnerId).name)
            .join(" · ")
        : controller.partner(i.partnerId || "").name,
      includes: isPkg ? (i.components || []).map((c) => c.service) : i.includes,
      priceLabel: controller.price(i.price),
      oldPriceLabel: isPkg
        ? controller.price(i.regularPrice ?? i.price)
        : false,
      validityLabel: `Ważny ${i.validityMonths} miesięcy od zakupu`,
      buyAria: `Kup voucher: ${i.name}, ${controller.price(i.price)}`,
      onBuy: () => controller.openPurchase(i.id),
    };
  });
  const packages = items
    .filter((i) => i.type === "package")
    .map((i) => {
      const save = (i.regularPrice ?? i.price) - i.price;
      return {
        name: i.name,
        description: i.description,
        featured: !!i.featured,
        ring: i.featured ? "#3E6BFF" : "transparent",
        components: (i.components || []).map((c, idx) => ({
          ...c,
          notFirst: idx > 0,
          bg: T[c.partnerId].bg,
          fg: T[c.partnerId].fg,
          isHotel: c.partnerId === "hotel",
          isMasaz: c.partnerId === "masaz",
          isFitness: c.partnerId === "fitness",
          partnerName: controller.partner(c.partnerId).name,
        })),
        priceLabel: controller.price(i.price),
        oldPriceLabel: controller.price(i.regularPrice ?? i.price),
        saveLabel: `Oszczędzasz ${controller.price(save)} (${Math.round((save / (i.regularPrice ?? i.price)) * 100)}%)`,
        validityLabel: `Ważny ${i.validityMonths} miesięcy · każdą usługę rezerwujesz osobno`,
        buyAria: `Kup pakiet ${i.name}, ${controller.price(i.price)}`,
        onBuy: () => controller.openPurchase(i.id),
      };
    });
  const cs = s.catalog.status;
  const filterName = filterDefs.find((f) => f[0] === s.filter)?.[1] || "";

  const ck = s.check;
  let chk = null;
  if (ck.result) {
    const r = ck.result;
    const ST = (
      {
        active: ["Aktywny", "#E1EEDF", "#2F5A36"],
        partial: ["Wykorzystany częściowo", "#F7EBCF", "#7A5410"],
        used: ["Wykorzystany", "#ECEEF3", "#4F4B45"],
        expired: ["Wygasły", "#F6E0DD", "#8E2B22"],
        cancelled: ["Anulowany", "#ECEEF3", "#4F4B45"],
      } as Record<string, [string, string, string]>
    )[r.status];
    const expired = r.status === "expired" || r.status === "cancelled";
    const anyAvail = r.services.some((x) => x.status === "available");
    chk = {
      code: r.code,
      status: r.status,
      name: r.name,
      statusLabel: ST[0],
      statusBg: ST[1],
      statusFg: ST[2],
      validUntil: controller.fmtDate(r.validUntil),
      validColor: expired ? "#8E2B22" : "#12141C",
      purchasedAt: controller.fmtDate(r.purchasedAt),
      usedLabel: `${r.usedCount} z ${r.total}`,
      progressPct: Math.round((r.usedCount / r.total) * 100) + "%",
      services: r.services.map((x) => {
        const tone = T[x.partnerId];
        const b =
          expired && x.status === "available"
            ? ["Niewykorzystana", "#ECEEF3", "#4F4B45"]
            : x.status === "used"
              ? [
                  `Wykorzystana ${controller.fmtDate(x.usedAt)}`,
                  "#ECEEF3",
                  "#4F4B45",
                ]
              : x.status === "reserved"
                ? [
                    `Zarezerwowana ${controller.fmtDate(x.reservedFor?.date).slice(0, 5)}, ${x.reservedFor?.time}`,
                    "#E0E6F0",
                    "#2C4366",
                  ]
                : ["Dostępna", "#E1EEDF", "#2F5A36"];
        const dim = x.status === "used" || expired;
        return {
          name: x.name,
          partnerName: controller.partner(x.partnerId).name,
          badgeLabel: b[0],
          badgeBg: b[1],
          badgeFg: b[2],
          rowBg: dim ? "#F7F8FB" : "#fff",
          nameColor: dim ? "#5A6373" : "#12141C",
          iconBg: dim ? "#ECEEF3" : tone.bg,
          iconFg: dim ? "#6A7180" : tone.fg,
          isHotel: x.partnerId === "hotel",
          isMasaz: x.partnerId === "masaz",
          isFitness: x.partnerId === "fitness",
        };
      }),
      canBook: !expired && anyAvail,
      note:
        r.status === "cancelled"
          ? "Ten voucher został anulowany i nie można go zrealizować."
          : expired
            ? `Voucher wygasł ${controller.fmtDate(r.validUntil)}. Niewykorzystane usługi przepadły. Jeśli chcesz przedłużyć ważność, napisz do nas na pomoc@chwila.pl.`
            : r.status === "used"
              ? "Wszystkie usługi z tego vouchera zostały wykorzystane. Dziękujemy, że byłeś z nami."
              : !anyAvail
                ? "Pozostałe usługi są już zarezerwowane. Szczegóły zobaczysz przy usługach poniżej."
                : false,
      onBook: () => controller.startBooking(r.code),
    };
  }
  const demo = [
    ["CHW-7K2P-QX9A", "Aktywny"],
    ["CHW-4M8D-LT3E", "Częściowo wykorzystany"],
    ["CHW-9B5R-WN6H", "Wykorzystany"],
    ["CHW-2F7C-ZK1J", "Wygasły"],
    ["CHW-0000-AAAA", "Nieznany kod"],
  ];
  const checkInvalid = ck.status === "invalid";

  const p = s.purchase;
  // e.g. errField(errors, "buyerName") -> { buyerName, buyerNameBool, buyerNameBorder }
  const errField = <K extends string>(
    e: Record<string, string | undefined>,
    k: K,
  ) =>
    ({
      [k]: e[k] || false,
      [k + "Bool"]: !!e[k],
      [k + "Border"]: e[k] ? "#C0503F" : "#E2E5EF",
    }) as Record<K, string | false> &
      Record<`${K}Bool`, boolean> &
      Record<`${K}Border`, string>;
  const buildPurchase = (p: PurchaseState) => {
    const result = p.result;
    const it = (items.find((i) => i.id === p.itemId) ||
      controller.state.catalog.items.find((i) => i.id === p.itemId))!;
    const t = T[kind(it)];
    const e = p.errors || {};
    const setField =
      (k: "buyerName" | "buyerEmail" | "recipientName" | "recipientEmail") =>
      (ev: ChangeEvent<HTMLInputElement>) => {
        const v = ev.target.value;
        controller.setState((st) => ({
          purchase: {
            ...st.purchase!,
            [k]: v,
            errors: { ...st.purchase!.errors, [k]: undefined },
          },
        }));
      };
    const methods: [PurchaseState["method"], string, string][] = [
      ["blik", "BLIK", "Kod z aplikacji banku"],
      ["card", "Karta płatnicza", "Visa, Mastercard, Apple Pay, Google Pay"],
      ["transfer", "Szybki przelew", "Wszystkie banki w Polsce"],
    ];
    return {
      step1: p.step === 1,
      step2: p.step === 2,
      step3: p.step === 3,
      success: p.step === 4,
      item: {
        name: it.name,
        badgeLabel: t.label,
        badgeBg: t.bg,
        badgeFg: t.fg,
        validityLabel: `Ważny ${it.validityMonths} miesięcy`,
        includes:
          it.type === "package"
            ? (it.components || []).map(
                (c) => `${c.service} · ${controller.partner(c.partnerId).name}`,
              )
            : it.includes,
      },
      qty: p.qty,
      unitLabel: controller.price(it.price),
      totalLabel: controller.price(it.price * p.qty),
      saveLabel:
        it.type === "package"
          ? controller.price(((it.regularPrice ?? it.price) - it.price) * p.qty)
          : false,
      dec: () => controller.setP({ qty: Math.max(1, p.qty - 1) }),
      inc: () => controller.setP({ qty: Math.min(10, p.qty + 1) }),
      decDisabled: p.qty <= 1,
      incDisabled: p.qty >= 10,
      decOpacity: p.qty <= 1 ? 0.4 : 1,
      incOpacity: p.qty >= 10 ? 0.4 : 1,
      buyerName: p.buyerName,
      buyerEmail: p.buyerEmail,
      recipientName: p.recipientName,
      recipientEmail: p.recipientEmail,
      message: p.message,
      gift: p.gift,
      onBuyerName: setField("buyerName"),
      onBuyerEmail: setField("buyerEmail"),
      onRecipientName: setField("recipientName"),
      onRecipientEmail: setField("recipientEmail"),
      onMessage: (ev: ChangeEvent<HTMLTextAreaElement>) =>
        controller.setP({ message: ev.target.value.slice(0, 240) }),
      msgCount: `${p.message.length}/240`,
      onGift: (ev: ChangeEvent<HTMLInputElement>) =>
        controller.setP({ gift: ev.target.checked }),
      e: {
        ...errField(e, "buyerName"),
        ...errField(e, "buyerEmail"),
        ...errField(e, "recipientName"),
        ...errField(e, "recipientEmail"),
        ...errField(e, "blik"),
      },
      next: (ev?: FormEvent) => {
        if (ev && ev.preventDefault) ev.preventDefault();
        controller.purchaseNext();
      },
      sendTo: p.gift
        ? `Prezent dla: ${p.recipientName} · ${p.recipientEmail}`
        : `Wyślemy na: ${p.buyerEmail}`,
      methods: methods.map(([id, label, hint]) => ({
        id,
        label,
        hint,
        checked: p.method === id,
        border: p.method === id ? "#12141C" : "#E2E5EF",
        bg: p.method === id ? "#fff" : "#FBF9F5",
        onSelect: () => controller.setP({ method: id, errors: {} }),
      })),
      isBlik: p.method === "blik",
      blik: p.blik,
      onBlik: (ev: ChangeEvent<HTMLInputElement>) =>
        controller.setP({
          blik: ev.target.value.replace(/\D/g, "").slice(0, 6),
          errors: {},
        }),
      payError: p.payError || false,
      copyError: p.copyError || "",
      sentEmail: result?.email || "",
      validUntil: result ? controller.fmtDate(result.validUntil) : "",
      codes: (result?.codes || []).map((c, i, all) => ({
        code: c,
        label: all.length > 1 ? `Kod ${i + 1} z ${all.length}` : "Twój kod",
        copyLabel: p.copied === c ? "Skopiowano ✓" : "Kopiuj kod",
        btnBg: p.copied === c ? "rgba(143,166,142,.35)" : "transparent",
        onCopy: () => controller.copyCode(c),
      })),
    };
  };
  const pv = s.modal === "purchase" && p ? buildPurchase(p) : null;

  const b = s.booking;
  const buildBooking = (b: BookingState) => {
    const v = controller.issued[b.code];
    const svc = v.services.find((x) => x.id === b.serviceId);
    const pt = svc ? controller.partner(svc.partnerId) : {};
    const sched: { timeLabel?: string } | undefined =
      svc?.partnerId === "hotel"
        ? { timeLabel: "Godzina przyjazdu" }
        : undefined;
    const day = b.dayIdx != null ? b.days[b.dayIdx] : null;
    return {
      step1: b.step === 1,
      step2: b.step === 2,
      step3: b.step === 3,
      services: v.services.map((x) => {
        const ok = x.status === "available";
        const sel = x.id === b.serviceId;
        const lab =
          x.status === "used"
            ? ["Wykorzystana", "#ECEEF3", "#4F4B45"]
            : x.status === "reserved"
              ? ["Zarezerwowana", "#E0E6F0", "#2C4366"]
              : ["Dostępna", "#E1EEDF", "#2F5A36"];
        return {
          name: x.name,
          partnerName: controller.partner(x.partnerId).name,
          checked: sel,
          disabled: !ok,
          border: sel ? "#12141C" : "#E2E5EF",
          bg: sel ? "#fff" : "#FBF9F5",
          cursor: ok ? "pointer" : "not-allowed",
          opacity: ok ? 1 : 0.6,
          badgeLabel: lab[0],
          badgeBg: lab[1],
          badgeFg: lab[2],
          onSelect: () => controller.setB({ serviceId: x.id }),
        };
      }),
      noneLeft: !v.services.some((x) => x.status === "available"),
      serviceName: svc ? svc.name : "",
      partnerName: pt.name || "",
      partnerDot: svc ? T[svc.partnerId].fg : "#ccc",
      loading: b.slots === "loading",
      outage: b.slots === "outage",
      ready: b.slots === "ready",
      retry: () => controller.loadSlots(),
      back: () =>
        controller.setB({ step: 1, slots: "idle" }, () =>
          controller.focusTitle(),
        ),
      monthLabel: day
        ? `Wybierz dzień · ${MONTHS[new Date(day.date + "T12:00").getMonth()]}`
        : "Wybierz dzień",
      days: b.days.map((d, i) => {
        const dt = new Date(d.date + "T12:00:00");
        const free = d.slots.filter((x) => x.status === "free").length;
        const sel = i === b.dayIdx;
        const dis = free === 0;
        return {
          wd: ["nd", "pn", "wt", "śr", "cz", "pt", "sb"][dt.getDay()],
          num: dt.getDate(),
          sub: d.closed ? "zamk." : dis ? "brak" : `${free} wolne`,
          selected: sel,
          disabled: dis,
          aria: `${controller.fmtLong(d.date)}, ${d.closed ? "zamknięte" : dis ? "brak wolnych terminów" : free + " wolnych terminów"}`,
          bg: sel ? "#12141C" : dis ? "#F4F5F9" : "#fff",
          fg: sel ? "#fff" : dis ? "#8A8F98" : "#12141C",
          border: sel ? "#12141C" : dis ? "#ECEEF4" : "#E2E5EF",
          cursor: dis ? "not-allowed" : "pointer",
          onClick: () =>
            controller.setB({ dayIdx: i, time: null, conflict: "" }),
        };
      }),
      timeHeading: day
        ? `${sched?.timeLabel || "Godzina"} · ${controller.fmtLong(day.date)}`
        : "Godzina",
      times: day
        ? day.slots.map((x) => {
            const sel = x.time === b.time;
            const dis = x.status === "taken";
            return {
              time: x.time,
              selected: sel,
              disabled: dis,
              aria: `${x.time}${dis ? ", zajęte" : ""}`,
              deco: dis ? "line-through" : "none",
              bg: sel ? "#3E6BFF" : dis ? "#F4F5F9" : "#fff",
              fg: sel ? "#fff" : dis ? "#8A8F98" : "#12141C",
              border: sel ? "#3E6BFF" : dis ? "#ECEEF4" : "#E2E5EF",
              cursor: dis ? "not-allowed" : "pointer",
              onClick: () => controller.setB({ time: x.time, conflict: "" }),
            };
          })
        : [],
      timeHint:
        svc && svc.partnerId === "hotel"
          ? "Zameldowanie od 14:00. Podaj, o której planujesz przyjazd."
          : "Przekreślone godziny są już zajęte.",
      conflict: b.conflict || false,
      result: b.result,
    };
  };
  const bv = s.modal === "booking" && b ? buildBooking(b) : null;

  const stepsFor = (labels: string[], cur: number) =>
    labels.map((l, i) => ({
      label: l,
      num: i + 1,
      current: (i + 1 === cur ? "step" : "false") as "step" | "false",
      bar: i + 1 <= cur ? "#3E6BFF" : "#E4E7F0",
      fg: i + 1 <= cur ? "#12141C" : "#6A7180",
    }));
  interface Footer {
    showBack: boolean;
    backLabel?: string;
    onBack?: () => void;
    nextLabel?: string;
    onNext?: () => void;
    busy?: boolean;
    disabled?: boolean;
    bg?: string;
    cursor?: string;
  }
  let mEyebrow = "",
    mTitle = "",
    mSteps: ReturnType<typeof stepsFor> | false = false,
    footer: Footer = { showBack: false };
  if (s.modal === "purchase" && p) {
    mEyebrow =
      p.step === 4
        ? "Voucher demonstracyjny"
        : `Zakup vouchera · krok ${p.step} z 3`;
    mTitle = [
      "Podsumowanie zamówienia",
      "Dane kupującego i odbiorcy",
      "Płatność",
      "Voucher jest gotowy",
    ][p.step - 1];
    mSteps =
      p.step <= 3
        ? stepsFor(["Podsumowanie", "Dane", "Płatność"], p.step)
        : false;
    footer = {
      showBack: p.step >= 2,
      backLabel: p.step === 4 ? "Zamknij" : "Wstecz",
      onBack: () =>
        p.step === 4
          ? controller.closeModal()
          : controller.setP(
              { step: (p.step - 1) as PurchaseState["step"], errors: {} },
              () => controller.focusTitle(),
            ),
      nextLabel:
        p.step === 3
          ? p.paying
            ? "Przetwarzanie…"
            : `Zamów testowo · ${pv?.totalLabel}`
          : p.step === 4
            ? "Zarezerwuj termin"
            : "Dalej",
      onNext: () => {
        if (!p.paying) controller.purchaseNext();
      },
      busy: p.paying,
      disabled: p.paying,
    };
  }
  if (s.modal === "booking" && b) {
    mEyebrow =
      b.step === 3 ? "Rezerwacja demonstracyjna" : `Rezerwacja · ${b.code}`;
    mTitle = ["Wybierz usługę", "Wybierz termin", "Do zobaczenia!"][b.step - 1];
    mSteps = stepsFor(["Usługa", "Termin", "Potwierdzenie"], b.step);
    const day = b.dayIdx != null ? b.days[b.dayIdx] : null;
    const canNext =
      b.step === 1
        ? !!b.serviceId && !bv?.noneLeft
        : b.step === 2
          ? b.slots === "ready" && !!b.time && !b.submitting
          : true;
    footer = {
      showBack: b.step === 2,
      backLabel: "Wstecz",
      onBack: () =>
        controller.setB({ step: 1, slots: "idle", conflict: "" }, () =>
          controller.focusTitle(),
        ),
      nextLabel:
        b.step === 1
          ? "Dalej"
          : b.step === 2
            ? b.submitting
              ? "Rezerwujemy…"
              : b.time && day
                ? `Zarezerwuj ${controller.fmtDate(day.date).slice(0, 5)}, ${b.time}`
                : "Wybierz godzinę"
            : "Gotowe",
      onNext: () => {
        if (canNext) controller.bookingNext();
      },
      busy: b.submitting,
      disabled: !canNext,
    };
  }
  footer.bg = footer.disabled && !footer.busy ? "#B8C4F0" : "#3E6BFF";
  footer.cursor = footer.disabled ? "not-allowed" : "pointer";

  return {
    isDesktop,
    isCompact: !isDesktop,
    navOpen: s.navOpen,
    motionPaused: s.motionPaused,
    toggleMotion: () => controller.setState({ motionPaused: !s.motionPaused }),
    retro: s.theme === "retro",
    retroVisits: s.retroVisits,
    showMobileMenu: s.navOpen && !isDesktop,
    navToggleLabel: s.navOpen ? "Zamknij menu" : "Otwórz menu",
    toggleNav: () => controller.setState({ navOpen: !s.navOpen }),
    closeNav: () => controller.setState({ navOpen: false }),
    scrolled: s.scrolled,
    navBorder: s.scrolled || s.navOpen ? "#E6DFD3" : "transparent",
    navLinks: [
      { href: "#oferta", label: "Oferta" },
      { href: "#pakiety", label: "Pakiety" },
      { href: "#jak-to-dziala", label: "Jak to działa" },
      { href: "#sprawdz", label: "Sprawdź voucher" },
      { href: "#faq", label: "FAQ" },
    ],

    chips,
    query: s.query,
    sort: s.sort,
    onQuery: (e: ChangeEvent<HTMLInputElement>) =>
      controller.setState({ query: e.target.value }),
    onSort: (e: { target: { value: string } }) =>
      controller.setState({ sort: e.target.value }),
    catLoading: cs === "loading",
    catError: cs === "error",
    catLoaded: cs === "ready",
    catEmpty: cs === "ready" && cards.length === 0,
    catReady: cs === "ready" && cards.length > 0,
    emptyText: q
      ? `Nie znaleźliśmy voucherów pasujących do „${s.query.trim()}”${s.filter !== "all" ? ` w kategorii ${filterName}` : ""}. Spróbuj innego słowa albo wyczyść filtry.`
      : "W tej kategorii nie ma teraz voucherów.",
    catalogLive:
      cs === "loading"
        ? "Wczytywanie oferty"
        : cs === "error"
          ? "Błąd wczytywania oferty"
          : `Wyświetlono ${cards.length} voucherów`,
    cards,
    partners: s.catalog.partners,
    contact: s.catalog.contact || null,
    packages,
    skeletons: [1, 2, 3, 4, 5, 6],
    pkgSkeletons: [1, 2, 3],
    retryCatalog: () => controller.loadCatalog(),
    clearFilters: () => controller.setState({ filter: "all", query: "" }),

    checkCode: ck.code,
    checkDisabled: !s.hydrated,
    onCheckCode: (e: ChangeEvent<HTMLInputElement>) => {
      ++controller.checkRequest;
      controller.setCheck({
        code: e.target.value.toUpperCase(),
        status: "idle",
        result: null,
        hint: "",
      });
    },
    onCheckSubmit: (e: FormEvent) => {
      e.preventDefault();
      controller.runCheck();
    },
    checkBusy: ck.status === "loading",
    checkBtnLabel: ck.status === "loading" ? "Sprawdzam" : "Sprawdź",
    checkInvalid,
    checkBorder: checkInvalid ? "#C0503F" : "#E2E5EF",
    checkHelp: checkInvalid
      ? ck.hint
      : "Kod znajdziesz na ekranie potwierdzenia zakupu demo.",
    checkHelpColor: checkInvalid ? "#A33A2C" : "#5A6373",
    checkHelpWeight: checkInvalid ? 600 : 400,
    demoCodes: demo.map(([c, l]) => ({
      label: l,
      onClick: () => {
        controller.setCheck({ code: c });
        controller.runCheck(c);
      },
    })),
    chkIdle: ck.status === "idle" || ck.status === "invalid",
    chkLoading: ck.status === "loading",
    chkNotFound: ck.status === "notfound" || ck.status === "error",
    chkResult: ck.status === "result" && !!chk,
    chkErrTitle:
      ck.status === "error"
        ? "Nie możemy teraz sprawdzić kodu"
        : "Nie znaleźliśmy tego kodu",
    chkErrText:
      ck.status === "error"
        ? "Serwer chwilowo nie odpowiada. Twój voucher jest bezpieczny, spróbuj ponownie za kilka minut."
        : `Kod ${ck.code} nie pasuje do żadnego vouchera. Sprawdź, czy został przepisany bez pomyłek.`,
    chk,

    faqs: [
      [
        "Jak długo ważny jest voucher?",
        "Vouchery na masaże, pobyty w hotelu i pakiety są ważne 12 miesięcy od zakupu, a vouchery na treningi personalne 6 miesięcy. Dokładną datę znajdziesz przy zakupie i w sekcji Sprawdź voucher. Wizyta musi się odbyć najpóźniej w ostatnim dniu ważności.",
      ],
      [
        "Czy mogę zwrócić voucher?",
        "Obecnie działamy w trybie demonstracyjnym: nie pobieramy płatności. Docelowe zasady zwrotów zostaną określone w regulaminie przed uruchomieniem sprzedaży.",
      ],
      [
        "Jak zmienić termin rezerwacji?",
        "W wersji demonstracyjnej terminy są przykładowe. Docelowy sposób zmiany lub odwołania rezerwacji oraz zasady partnerów pojawią się po podłączeniu ich systemów.",
      ],
      [
        "Jak zrealizować voucher?",
        "Wpisz kod w sekcji Sprawdź voucher i wybierz Zarezerwuj termin. Wybierasz usługę, dzień i godzinę z listy wolnych terminów, a potwierdzenie zobaczysz na ekranie. Usługi z pakietu możesz realizować w różne dni. To rezerwacja demonstracyjna; nie rezerwuje rzeczywistej wizyty u partnera.",
      ],
    ].map(([qq, a], i) => {
      const open = s.faqOpen === i;
      return {
        q: qq,
        a,
        open,
        btnId: "faq-b-" + i,
        panelId: "faq-p-" + i,
        rows: open ? "1fr" : "0fr",
        vis: open ? "visible" : "hidden",
        rot: open ? "45deg" : "0deg",
        border: open ? "#D9D1C4" : "#E6E8F0",
        shadow: open ? "0 16px 36px -24px rgba(29,42,63,.28)" : "none",
        iconBg: open ? "#12141C" : "#EEF0F7",
        iconFg: open ? "#fff" : "#12141C",
        onToggle: () => controller.setState({ faqOpen: open ? -1 : i }),
      };
    }),

    modalOpen: !!s.modal,
    modalClosing: !!s.modalClosing,
    modalSheet: isMobile,
    panelRef: controller.panelRef,
    titleRef: controller.titleRef,
    onOverlayClick: (e: MouseEvent) => {
      if (e.target === e.currentTarget) controller.closeModal();
    },
    closeModal: () => controller.closeModal(),
    modalAlign: isMobile ? "flex-end" : "center",
    modalPad: isMobile ? "0" : "24px",
    modalMaxH: isMobile ? "94vh" : "min(88vh, 860px)",
    modalRadius: isMobile ? "28px 28px 0 0" : "28px",
    footerPadBottom: isMobile
      ? "max(16px, env(safe-area-inset-bottom))"
      : "16px",
    mEyebrow,
    mTitle,
    mSteps,
    pv,
    bv,
    footer,
  };
}

export type LandingModel = ReturnType<typeof createViewModel>;
