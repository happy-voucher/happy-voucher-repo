"use client";

import type { AdminModel } from "../chwila-admin";
import { useEffect, useMemo, useState } from "react";
import { getConnectionSettings } from "@/lib/connections";
import {
  CONTACT_TOPICS,
  deleteContactMessage,
  fetchApiContactMessages,
  setContactMessageStatus,
  watchContactMessages,
  type ContactMessage,
} from "@/lib/contact-messages";

const STATUS: Record<string, [string, string, string]> = {
  new: ["Nowa", "var(--infBg)", "var(--infFg)"],
  read: ["Przeczytana", "var(--mutBg)", "var(--mutFg)"],
  done: ["Załatwiona", "var(--okBg)", "var(--okFg)"],
};
const FILTERS = [
  ["open", "Do obsłużenia"],
  ["all", "Wszystkie"],
  ["done", "Załatwione"],
];
const topicLabel = (id: string) =>
  CONTACT_TOPICS.find(([key]) => key === id)?.[1] || "Inne";
const formatDate = (date: Date | null) =>
  date
    ? date.toLocaleString("pl-PL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "przed chwilą";

// Contact form inbox. Firebase mode: live Firestore listener. API mode: the
// partner API serves the list and the actions stay read-only here.
export function MessagesView({ v_messages }: Pick<AdminModel, "v_messages">) {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [filter, setFilter] = useState("open");
  const [busy, setBusy] = useState("");
  const apiMode = getConnectionSettings().source === "api";

  useEffect(() => {
    if (!v_messages) return undefined;
    if (apiMode) {
      let active = true;
      fetchApiContactMessages()
        .then((list) => {
          if (!active) return;
          setMessages(
            list.map((m) => ({
              ...m,
              createdAt: m.createdAt ? new Date(m.createdAt) : null,
            })),
          );
          setStatus("ready");
        })
        .catch(() => active && setStatus("error"));
      return () => {
        active = false;
      };
    }
    return watchContactMessages(
      (list) => {
        setMessages(list);
        setStatus("ready");
      },
      () => setStatus("error"),
    );
  }, [v_messages, apiMode]);

  const visible = useMemo(
    () =>
      messages.filter((m) =>
        filter === "all"
          ? true
          : filter === "done"
            ? m.status === "done"
            : m.status !== "done",
      ),
    [messages, filter],
  );
  const unread = messages.filter((m) => m.status === "new").length;

  async function act(id: string, run: () => Promise<unknown>) {
    setBusy(id);
    try {
      await run();
    } catch {
      setStatus("error");
    } finally {
      setBusy("");
    }
  }

  if (!v_messages) return null;
  return (
    <div className="flex flex-col [gap:18px]">
      <div className="flex flex-wrap items-end justify-between [gap:12px]">
        <div>
          <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
            Wiadomości
          </h1>
          <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
            Formularz kontaktowy ze strony.{" "}
            {unread > 0 && (
              <b className="[color:var(--accentText)]">Nowe: {unread}</b>
            )}
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Filtr wiadomości"
          className="flex [gap:6px] [padding:4px] [border-radius:999px] [background:var(--surface2)]"
        >
          {FILTERS.map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={filter === id}
              onClick={() => setFilter(id)}
              className="[min-height:36px] [padding:0_14px] [border-radius:6px] border-0 cursor-pointer font-semibold [font-size:13px]"
              style={{
                background: filter === id ? "var(--surface)" : "transparent",
                color: filter === id ? "var(--ink)" : "var(--ink2)",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {apiMode && (
        <p className="m-0 [padding:12px_16px] [border-radius:6px] [background:var(--infBg)] [color:var(--infFg)] [font-size:14px]">
          Tryb API: wiadomości pochodzą z backendu API (GET
          /admin/contact-messages). Zmiany statusu wykonuje jego system.
        </p>
      )}
      {status === "error" && (
        <p
          role="alert"
          className="m-0 [padding:12px_16px] [border-radius:6px] [background:var(--errBg)] [color:var(--errFg)] [font-size:14px]"
        >
          Nie udało się wczytać lub zapisać wiadomości. Odśwież panel.
        </p>
      )}
      {status === "loading" && (
        <p className="m-0 [color:var(--ink2)]">Wczytywanie wiadomości…</p>
      )}
      {status === "ready" && visible.length === 0 && (
        <div className="adm-msg-empty [padding:40px_20px] [border-radius:6px] [border:1px_dashed_var(--line2)] text-center [color:var(--ink2)]">
          {filter === "open"
            ? "Wszystko obsłużone. Nowe wiadomości pojawią się tu od razu."
            : "Brak wiadomości."}
        </div>
      )}

      <ul className="list-none m-0 p-0 flex flex-col [gap:12px]">
        {visible.map((m, index) => {
          const [label, bg, fg] = STATUS[m.status] || STATUS.new;
          return (
            <li
              key={m.id}
              className="adm-msg [background:var(--surface)] [border:1px_solid_var(--line)] [border-radius:6px] [padding:18px_20px] flex flex-col [gap:10px]"
              data-new={m.status === "new" || undefined}
              style={{ "--i": index }}
            >
              <div className="flex flex-wrap items-center [gap:10px]">
                <b className="[font-size:16px]">{m.name}</b>
                <a
                  href={`mailto:${m.email}?subject=${encodeURIComponent("Re: wiadomość ze strony Happy-Voucher")}`}
                  className="[color:var(--accentText)] [font-size:14px] break-all"
                >
                  {m.email}
                </a>
                <span className="[font-size:12px] [padding:3px_10px] [border-radius:999px] [background:var(--surface2)] [color:var(--ink2)] font-semibold">
                  {topicLabel(m.topic)}
                </span>
                <span
                  className="[font-size:12px] [padding:3px_10px] [border-radius:999px] font-semibold"
                  style={{ background: bg, color: fg }}
                >
                  {label}
                </span>
                <span className="ml-auto [font-size:13px] [color:var(--ink3)]">
                  {formatDate(m.createdAt)}
                </span>
              </div>
              <p className="m-0 [white-space:pre-wrap] [overflow-wrap:anywhere] [line-height:1.55] [color:var(--ink)]">
                {m.message}
              </p>
              {!apiMode && (
                <div className="flex flex-wrap [gap:8px]">
                  <a
                    href={`mailto:${m.email}?subject=${encodeURIComponent("Re: wiadomość ze strony Happy-Voucher")}`}
                    onClick={() =>
                      m.status === "new" &&
                      act(m.id, () => setContactMessageStatus(m.id, "read"))
                    }
                    className="inline-flex items-center [min-height:36px] [padding:0_14px] [border-radius:999px] [background:var(--accent)] text-white no-underline font-semibold [font-size:13px]"
                  >
                    Odpowiedz
                  </a>
                  {m.status !== "done" ? (
                    <button
                      type="button"
                      disabled={busy === m.id}
                      onClick={() =>
                        act(m.id, () => setContactMessageStatus(m.id, "done"))
                      }
                      className="[min-height:36px] [padding:0_14px] [border-radius:999px] [border:1px_solid_var(--line2)] [background:transparent] [color:var(--ink)] cursor-pointer font-semibold [font-size:13px]"
                    >
                      Oznacz jako załatwioną
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy === m.id}
                      onClick={() =>
                        act(m.id, () => setContactMessageStatus(m.id, "read"))
                      }
                      className="[min-height:36px] [padding:0_14px] [border-radius:999px] [border:1px_solid_var(--line2)] [background:transparent] [color:var(--ink)] cursor-pointer font-semibold [font-size:13px]"
                    >
                      Przywróć
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy === m.id}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Usunąć wiadomość od ${m.name}? Tego nie da się cofnąć.`,
                        )
                      )
                        act(m.id, () => deleteContactMessage(m.id));
                    }}
                    className="[min-height:36px] [padding:0_14px] [border-radius:999px] border-0 [background:var(--errBg)] [color:var(--errFg)] cursor-pointer font-semibold [font-size:13px]"
                  >
                    Usuń
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
