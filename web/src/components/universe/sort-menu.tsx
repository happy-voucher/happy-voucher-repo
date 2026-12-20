"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type SortValue = "default" | "asc" | "desc";
import { Asterisk, Icon } from "./graphics";

const OPTIONS: { value: SortValue; label: string; hint: string }[] = [
  { value: "default", label: "Polecane", hint: "Nasz wybór na start" },
  { value: "asc", label: "Cena: od najniższej", hint: "Najpierw tańsze" },
  { value: "desc", label: "Cena: od najwyższej", hint: "Najpierw droższe" },
];

function OptionIcon({ value }: { value: SortValue }) {
  if (value === "default") return <Asterisk />;
  return <Icon name={value === "asc" ? "sortUp" : "sortDown"} />;
}

// One UI–style dropdown replacing the native <select> (listbox pattern).
export function SortMenu({
  value,
  onSort,
}: {
  value: string;
  onSort: (event: { target: { value: string } }) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(
    0,
    OPTIONS.findIndex((option) => option.value === value),
  );
  const [active, setActive] = useState(selectedIndex);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const current = OPTIONS[selectedIndex];

  const show = () => {
    setActive(selectedIndex);
    setOpen(true);
  };
  const hide = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };
  const choose = (index: number) => {
    onSort({ target: { value: OPTIONS[index].value } });
    hide(true);
  };

  // close on outside press
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) hide(false);
    };
    document.addEventListener("pointerdown", onDown);
    listRef.current?.focus({ preventScroll: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const onButtonKey = (event: KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      show();
    }
  };
  const onListKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % OPTIONS.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + OPTIONS.length) % OPTIONS.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(OPTIONS.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(active);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      hide(true);
    } else if (event.key === "Tab") {
      hide(false);
    }
  };

  return (
    <div className="sm" ref={rootRef} data-open={open}>
      <button
        type="button"
        ref={buttonRef}
        className="sm-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`Sortuj: ${current.label}`}
        onClick={() => (open ? hide(false) : show())}
        onKeyDown={onButtonKey}
      >
        <span className="sm-trigger-icon" aria-hidden="true">
          <OptionIcon value={current.value} />
        </span>
        <span className="sm-trigger-label">{current.label}</span>
        <svg
          className="sm-chevron"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m5 8 5 5 5-5" />
        </svg>
      </button>
      <ul
        id={`${id}-list`}
        ref={listRef}
        className="sm-list"
        role="listbox"
        tabIndex={-1}
        aria-label="Sortowanie oferty"
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        onKeyDown={onListKey}
        inert={!open}
      >
        {OPTIONS.map((option, index) => {
          const selected = index === selectedIndex;
          return (
            <li
              key={option.value}
              id={`${id}-opt-${index}`}
              role="option"
              aria-selected={selected}
              data-active={index === active}
              style={{ "--i": index }}
              onPointerEnter={() => setActive(index)}
              onClick={() => choose(index)}
            >
              <span className="sm-icon" aria-hidden="true">
                <OptionIcon value={option.value} />
              </span>
              <span className="sm-text">
                <b>{option.label}</b>
                <small>{option.hint}</small>
              </span>
              <span className="sm-check" aria-hidden="true">
                <Icon name="check" />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
