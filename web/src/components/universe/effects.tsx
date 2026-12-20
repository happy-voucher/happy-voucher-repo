"use client";

import { useEffect } from "react";

const GLYPHS = "ABCDEFGHJKLMNPRSTUWXYZ0123456789";

// Page-wide micro-interactions. Everything is progressive: without JS (or
// with reduced motion / paused animations) the page simply stays static.
export function Effects() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".universe-page");
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const still = () => reduce.matches || root.dataset.paused === "true";
    const cleanups: (() => void)[] = [];
    const on = <E extends Event>(
      target: EventTarget,
      type: string,
      handler: (event: E) => void,
      options?: AddEventListenerOptions,
    ) => {
      const listener = handler as EventListener;
      target.addEventListener(type, listener, options);
      cleanups.push(() => target.removeEventListener(type, listener, options));
    };

    /* scroll: progress bar in the capsule + hero parallax */
    let scrollFrame = 0;
    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        root.style.setProperty(
          "--progress",
          max > 0 ? (window.scrollY / max).toFixed(4) : "0",
        );
        root.style.setProperty(
          "--scroll",
          still() ? "0" : Math.min(window.scrollY, 1200).toFixed(0),
        );
      });
    };
    onScroll();
    on(window, "scroll", onScroll, { passive: true });
    on(window, "resize", onScroll);

    /* pointer: hero spotlight, card tilt, magnetic buttons */
    let tilted: HTMLElement | null = null;
    let spotHost: HTMLElement | null = null;
    let magnet: HTMLElement | null = null;
    const release = (element: HTMLElement | null, ...props: string[]) => {
      if (!element) return;
      props.forEach((prop) => element.style.removeProperty(prop));
      delete element.dataset.active;
    };
    const onMove = (event: PointerEvent) => {
      if (!fine.matches || still()) return;
      const target = event.target instanceof Element ? event.target : null;

      // grid spotlight: hero and every section wrapped in a grid zone
      const host =
        target?.closest<HTMLElement>(".u-hero, .u-gridzone-host") || null;
      if (spotHost && spotHost !== host) spotHost.removeAttribute("data-spot");
      spotHost = host;
      if (host) {
        const rect = host.getBoundingClientRect();
        host.style.setProperty(
          "--mx",
          `${(event.clientX - rect.left).toFixed(0)}px`,
        );
        host.style.setProperty(
          "--my",
          `${(event.clientY - rect.top).toFixed(0)}px`,
        );
        host.dataset.spot = "on";
      }

      const card = target?.closest<HTMLElement>(".u-tilt") || null;
      if (tilted && tilted !== card) release(tilted, "--rx", "--ry");
      tilted = card;
      if (card) {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
        card.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`);
        card.dataset.active = "true";
      }

      const button = target?.closest<HTMLElement>(".u-magnetic") || null;
      if (magnet && magnet !== button) release(magnet, "--dx", "--dy");
      magnet = button;
      if (button) {
        const rect = button.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        button.style.setProperty("--dx", `${(dx * 0.22).toFixed(1)}px`);
        button.style.setProperty("--dy", `${(dy * 0.32).toFixed(1)}px`);
        button.dataset.active = "true";
      }
    };
    const onLeaveWindow = (event: PointerEvent) => {
      if (event.relatedTarget) return;
      release(tilted, "--rx", "--ry");
      release(magnet, "--dx", "--dy");
      tilted = magnet = null;
      spotHost?.removeAttribute("data-spot");
      spotHost = null;
    };
    const onLeaveHero = () =>
      document.querySelector(".u-hero")?.removeAttribute("data-spot");
    on(document, "pointermove", onMove, { passive: true });
    on(document, "pointerout", onLeaveWindow);
    const hero = document.querySelector(".u-hero");
    if (hero) on(hero, "pointerleave", onLeaveHero);

    /* liquid fill starts (and drains) where the cursor crosses the edge */
    const fillOrigin = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const button = target?.closest<HTMLElement>(".u-button");
      if (!button || button.contains(event.relatedTarget as Node | null))
        return;
      const rect = button.getBoundingClientRect();
      button.style.setProperty(
        "--fx",
        `${(event.clientX - rect.left).toFixed(0)}px`,
      );
      button.style.setProperty(
        "--fy",
        `${(event.clientY - rect.top).toFixed(0)}px`,
      );
    };
    on(document, "pointerover", fillOrigin, { passive: true });
    on(document, "pointerout", fillOrigin, { passive: true });

    /* ripple on press — One UI style touch feedback */
    const onDown = (event: PointerEvent) => {
      if (reduce.matches || event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      const button = target?.closest<HTMLElement>(
        ".u-button, .u-filters button, .u-demo-codes button, .v3d-flip",
      );
      if (!button) return;
      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.2;
      const ripple = document.createElement("span");
      ripple.className = "u-ripple";
      ripple.setAttribute("aria-hidden", "true");
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
      button.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove(), {
        once: true,
      });
    };
    on(document, "pointerdown", onDown);

    /* section labels decode themselves when they scroll into view */
    const timers = new Set<ReturnType<typeof setInterval>>();
    const scramble = (element: Element) => {
      const node = [...element.childNodes].find(
        (child) => child.nodeType === Node.TEXT_NODE,
      );
      if (!node || reduce.matches) return;
      const final = node.nodeValue || "";
      let frame = 0;
      const frames = 16;
      const timer = setInterval(() => {
        frame++;
        const done = Math.floor((frame / frames) * final.length);
        node.nodeValue = [...final]
          .map((char, index) =>
            index < done || char === " " || char === "/"
              ? char
              : GLYPHS[Math.floor(Math.random() * GLYPHS.length)].toLowerCase(),
          )
          .join("");
        if (frame >= frames) {
          node.nodeValue = final;
          clearInterval(timer);
          timers.delete(timer);
        }
      }, 38);
      timers.add(timer);
    };
    const labels = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          labels.unobserve(entry.target);
          scramble(entry.target);
        }),
      { threshold: 1 },
    );
    document
      .querySelectorAll(".u-kicker")
      .forEach((label) => labels.observe(label));

    /* sections far off screen pause their looping animations (see theme.css) */
    const sections = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) =>
          entry.target.toggleAttribute("data-offscreen", !entry.isIntersecting),
        ),
      { rootMargin: "200px 0px" },
    );
    root
      .querySelectorAll(":scope main > *, :scope footer")
      .forEach((section) => sections.observe(section));

    return () => {
      cancelAnimationFrame(scrollFrame);
      labels.disconnect();
      sections.disconnect();
      timers.forEach((timer) => clearInterval(timer));
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  return null;
}
