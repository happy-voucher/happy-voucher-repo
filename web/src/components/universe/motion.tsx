"use client";

import {
  useEffect,
  useRef,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
} from "react";

type RevealProps = {
  as?: ElementType;
  children?: ReactNode;
  className?: string;
} & HTMLAttributes<HTMLElement>;

// Content is visible without JavaScript. Only off-screen sections are animated.
export function Reveal({
  as: Tag = "div",
  children,
  className = "",
  ...props
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    if (element.getBoundingClientRect().top < window.innerHeight * 0.96) return;
    element.classList.add("u-reveal-pending");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.classList.remove("u-reveal-pending");
          // children (cards, list rows) cascade in after the section appears
          element.classList.add("u-revealed");
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -60px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`u-reveal ${className}`} {...props}>
      {children}
    </Tag>
  );
}
