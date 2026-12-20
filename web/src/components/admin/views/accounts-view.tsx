"use client";

import type { AdminModel } from "../chwila-admin";
import { useEffect, useState, type FormEvent } from "react";
import { getConnectionSettings } from "@/lib/connections";
import {
  getAccounts,
  updateAccount,
  type AccountCommand,
  type AccountsSnapshot,
  type StaffRole,
} from "@/lib/panel-access";

const ROLE_LABEL: Record<StaffRole, string> = {
  admin: "Administrator",
  operator: "Operator",
};
const formatDate = (value: string) =>
  value
    ? new Date(value).toLocaleString("pl-PL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const card =
  "[background:var(--surface)] [border:1px_solid_var(--line)] [border-radius:6px] [padding:18px_20px]";
const button =
  "[min-height:36px] [padding:0_14px] [border-radius:999px] [border:1px_solid_var(--line2)] [background:transparent] [color:var(--ink)] cursor-pointer font-semibold [font-size:13px] disabled:opacity-50";
const primary =
  "[min-height:36px] [padding:0_14px] [border-radius:999px] border-0 [background:var(--accent)] text-white cursor-pointer font-semibold [font-size:13px] disabled:opacity-50";
const danger =
  "[min-height:36px] [padding:0_14px] [border-radius:999px] border-0 [background:var(--errBg)] [color:var(--errFg)] cursor-pointer font-semibold [font-size:13px] disabled:opacity-50";
const select =
  "[height:36px] [border-radius:6px] [border:1px_solid_var(--line2)] [background:var(--surface)] [color:var(--ink)] [padding:0_8px] [font-size:13px]";

// Panel accounts: waiting sign-ups, people with access and e-mail invitations.
// Only administrators see this view; the backend enforces the same rule.
export function AccountsView({ v_accounts }: Pick<AdminModel, "v_accounts">) {
  const [data, setData] = useState<AccountsSnapshot | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [roles, setRoles] = useState<Record<string, StaffRole>>({});
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<StaffRole>("operator");
  const apiMode = getConnectionSettings().source === "api";

  useEffect(() => {
    if (!v_accounts || !apiMode) return;
    let active = true;
    getAccounts()
      .then((snapshot) => {
        if (!active) return;
        setData(snapshot);
        setStatus("ready");
      })
      .catch((failure: Error) => {
        if (!active) return;
        setStatus("error");
        setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [v_accounts, apiMode]);

  async function run(key: string, command: AccountCommand) {
    setBusy(key);
    setError("");
    try {
      setData(await updateAccount(command));
      if (command.operation === "invite") setInviteEmail("");
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy("");
    }
  }

  const invite = (event: FormEvent) => {
    event.preventDefault();
    void run("invite", {
      operation: "invite",
      email: inviteEmail.trim(),
      role: inviteRole,
    });
  };

  if (!v_accounts) return null;
  const pending = data?.requests.filter((r) => r.status === "pending") ?? [];
  const rejected = data?.requests.filter((r) => r.status === "rejected") ?? [];

  return (
    <div className="flex flex-col [gap:18px]">
      <div>
        <h1 className="m-0 admin-display font-normal [font-size:clamp(32px,3.2vw,42px)] [line-height:1]">
          Użytkownicy
        </h1>
        <p className="[margin:8px_0_0] [color:var(--ink2,#4F5868)] [font-size:15px]">
          Kto ma dostęp do panelu. Nowe konta czekają tu na Twoje zatwierdzenie.
        </p>
      </div>

      {!apiMode && (
        <p className="m-0 [padding:12px_16px] [border-radius:6px] [background:var(--infBg)] [color:var(--infFg)] [font-size:14px]">
          Konta są przechowywane w backendzie API. W trybie demo (dane w
          Firebase) panel jest dostępny tylko dla właściciela projektu.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="m-0 [padding:12px_16px] [border-radius:6px] [background:var(--errBg)] [color:var(--errFg)] [font-size:14px]"
        >
          {error}
        </p>
      )}
      {apiMode && status === "loading" && (
        <p className="m-0 [color:var(--ink2)]">Wczytywanie kont…</p>
      )}

      {data && (
        <>
          <section className={card} aria-labelledby="acc-pending">
            <h2 id="acc-pending" className="m-0 [font-size:17px]">
              Czekają na zatwierdzenie{" "}
              <span className="[color:var(--ink3)] font-normal">
                ({pending.length})
              </span>
            </h2>
            {pending.length === 0 ? (
              <p className="[margin:10px_0_0] [color:var(--ink2)] [font-size:14px]">
                Brak nowych próśb o dostęp.
              </p>
            ) : (
              <ul className="list-none [margin:12px_0_0] p-0 flex flex-col [gap:10px]">
                {pending.map((r) => (
                  <li
                    key={r.uid}
                    className="flex flex-wrap items-center [gap:10px] [padding:10px_0] [border-top:1px_solid_var(--line)]"
                  >
                    <span className="flex-1 [min-width:200px]">
                      <b className="block">{r.name || r.email}</b>
                      <span className="[font-size:13px] [color:var(--ink3)]">
                        {r.email} · {formatDate(r.requested_at)}
                      </span>
                    </span>
                    <select
                      aria-label={`Rola dla ${r.email}`}
                      className={select}
                      value={roles[r.uid] ?? "operator"}
                      onChange={(e) =>
                        setRoles({
                          ...roles,
                          [r.uid]: e.target.value as StaffRole,
                        })
                      }
                    >
                      <option value="operator">Operator</option>
                      <option value="admin">Administrator</option>
                    </select>
                    <button
                      type="button"
                      className={primary}
                      disabled={busy !== ""}
                      onClick={() =>
                        run(r.uid, {
                          operation: "approve",
                          uid: r.uid,
                          role: roles[r.uid] ?? "operator",
                        })
                      }
                    >
                      Zatwierdź
                    </button>
                    <button
                      type="button"
                      className={danger}
                      disabled={busy !== ""}
                      onClick={() =>
                        run(r.uid, { operation: "reject", uid: r.uid })
                      }
                    >
                      Odrzuć
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={card} aria-labelledby="acc-staff">
            <h2 id="acc-staff" className="m-0 [font-size:17px]">
              Mają dostęp{" "}
              <span className="[color:var(--ink3)] font-normal">
                ({data.staff.length})
              </span>
            </h2>
            <ul className="list-none [margin:12px_0_0] p-0 flex flex-col">
              {data.staff.map((m) => {
                const locked = m.self || m.owner;
                return (
                  <li
                    key={m.uid}
                    className="flex flex-wrap items-center [gap:10px] [padding:10px_0] [border-top:1px_solid_var(--line)]"
                  >
                    <span className="flex-1 [min-width:200px]">
                      <b className="block">
                        {m.name || m.email || m.uid}
                        {m.self && (
                          <span className="[color:var(--ink3)] font-normal">
                            {" "}
                            (Ty)
                          </span>
                        )}
                      </b>
                      <span className="[font-size:13px] [color:var(--ink3)]">
                        {m.email || "adres pojawi się po pierwszym logowaniu"}
                        {m.owner ? " · główny administrator" : ""}
                      </span>
                    </span>
                    {locked ? (
                      <span className="[font-size:13px] font-semibold">
                        {ROLE_LABEL[m.role]}
                      </span>
                    ) : (
                      <>
                        <select
                          aria-label={`Rola dla ${m.email}`}
                          className={select}
                          value={m.role}
                          disabled={busy !== ""}
                          onChange={(e) =>
                            run(m.uid, {
                              operation: "set_role",
                              uid: m.uid,
                              role: e.target.value as StaffRole,
                            })
                          }
                        >
                          <option value="operator">Operator</option>
                          <option value="admin">Administrator</option>
                        </select>
                        <button
                          type="button"
                          className={danger}
                          disabled={busy !== ""}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Odebrać dostęp do panelu dla ${m.email || m.uid}?`,
                              )
                            )
                              void run(m.uid, {
                                operation: "revoke",
                                uid: m.uid,
                              });
                          }}
                        >
                          Odbierz dostęp
                        </button>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={card} aria-labelledby="acc-invite">
            <h2 id="acc-invite" className="m-0 [font-size:17px]">
              Dodaj konto
            </h2>
            <p className="[margin:6px_0_12px] [color:var(--ink2)] [font-size:14px]">
              Ta osoba dostanie dostęp od razu przy pierwszym logowaniu tym
              adresem (po jego potwierdzeniu).
            </p>
            <form className="flex flex-wrap [gap:10px]" onSubmit={invite}>
              <input
                type="email"
                required
                placeholder="adres@firma.pl"
                aria-label="Adres e-mail nowego konta"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className={`${select} flex-1 [min-width:220px] [padding:0_12px]`}
              />
              <select
                aria-label="Rola nowego konta"
                className={select}
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as StaffRole)}
              >
                <option value="operator">Operator</option>
                <option value="admin">Administrator</option>
              </select>
              <button
                type="submit"
                className={primary}
                disabled={busy !== "" || !inviteEmail.trim()}
              >
                Dodaj
              </button>
            </form>
            {data.invites.length > 0 && (
              <ul className="list-none [margin:14px_0_0] p-0 flex flex-col">
                {data.invites.map((i) => (
                  <li
                    key={i.email}
                    className="flex flex-wrap items-center [gap:10px] [padding:8px_0] [border-top:1px_solid_var(--line)] [font-size:14px]"
                  >
                    <span className="flex-1">
                      {i.email}{" "}
                      <span className="[color:var(--ink3)]">
                        · {ROLE_LABEL[i.role]} · czeka na pierwsze logowanie
                      </span>
                    </span>
                    <button
                      type="button"
                      className={button}
                      disabled={busy !== ""}
                      onClick={() =>
                        run(i.email, {
                          operation: "cancel_invite",
                          email: i.email,
                        })
                      }
                    >
                      Anuluj
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {rejected.length > 0 && (
            <section className={card} aria-labelledby="acc-rejected">
              <h2 id="acc-rejected" className="m-0 [font-size:17px]">
                Odrzucone prośby
              </h2>
              <ul className="list-none [margin:12px_0_0] p-0 flex flex-col">
                {rejected.map((r) => (
                  <li
                    key={r.uid}
                    className="flex flex-wrap items-center [gap:10px] [padding:8px_0] [border-top:1px_solid_var(--line)] [font-size:14px]"
                  >
                    <span className="flex-1">{r.email}</span>
                    <button
                      type="button"
                      className={button}
                      disabled={busy !== ""}
                      onClick={() =>
                        run(r.uid, {
                          operation: "approve",
                          uid: r.uid,
                          role: "operator",
                        })
                      }
                    >
                      Jednak zatwierdź jako operatora
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
