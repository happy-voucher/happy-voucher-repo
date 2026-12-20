"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { PanelAccess } from "@/lib/panel-access";
import { Asterisk } from "../universe/graphics";
import { ThemeSwitch } from "../theme-switch";

const ChwilaAdmin = dynamic(
  () => import("../admin/chwila-admin").then((module) => module.ChwilaAdmin),
  {
    ssr: false,
    loading: () => (
      <div
        className="admin-login grid min-h-screen place-items-center"
        role="status"
      >
        Otwieranie panelu…
      </div>
    ),
  },
);

type EntryStatus =
  | "loading"
  | "login"
  | "checking"
  | "authenticated"
  | "error"
  | Exclude<PanelAccess["status"], "active">;

export function AdminEntry() {
  const [status, setStatus] = useState<EntryStatus>("loading");
  const [access, setAccess] = useState<PanelAccess | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const checkedUid = useRef<string | null>(null);

  // asks the backend what this account may do
  async function checkAccess(current: User) {
    setStatus("checking");
    setError("");
    try {
      const { resolvePanelAccess } = await import("@/lib/panel-access");
      const result = await resolvePanelAccess(current);
      setAccess(result);
      setStatus(result.status === "active" ? "authenticated" : result.status);
    } catch {
      setStatus("error");
      setError(
        "Nie udało się sprawdzić dostępu. Upewnij się, że serwer API działa, i spróbuj ponownie.",
      );
    }
  }

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let active = true;
    import("@/lib/firebase/auth")
      .then(({ watchAuth }) => {
        if (!active) return;
        unsubscribe = watchAuth(
          (nextUser) => {
            if (!active) return;
            setUser(nextUser);
            if (!nextUser || nextUser.isAnonymous) {
              checkedUid.current = null;
              setStatus("login");
              return;
            }
            // token refreshes fire this too; check each account only once
            if (checkedUid.current === nextUser.uid) return;
            checkedUid.current = nextUser.uid;
            void checkAccess(nextUser);
          },
          () => {
            if (active) {
              setStatus("login");
              setError("Nie udało się sprawdzić sesji. Odśwież stronę.");
            }
          },
        );
      })
      .catch(() => {
        if (active) {
          setStatus("login");
          setError("Nie udało się połączyć z logowaniem. Odśwież stronę.");
        }
      });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  async function login(type: "google" | "password", event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const auth = await import("@/lib/firebase/auth");
      if (type === "google") await auth.loginWithGoogle();
      else await auth.loginWithPassword(email, password);
      setPassword("");
    } catch (failure) {
      const { authErrorMessage } = await import("@/lib/firebase/auth");
      setError(
        authErrorMessage(failure as { code?: string; message?: string }),
      );
    } finally {
      setBusy(false);
    }
  }

  async function register(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (password.length < 8) {
      setError("Hasło musi mieć co najmniej 8 znaków.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { registerWithPassword } = await import("@/lib/firebase/auth");
      await registerWithPassword(name, email, password);
      setPassword("");
    } catch (failure) {
      const { authErrorMessage } = await import("@/lib/firebase/auth");
      setError(
        authErrorMessage(failure as { code?: string; message?: string }),
      );
    } finally {
      setBusy(false);
    }
  }

  async function run(action: () => Promise<void>, done?: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      if (done) setNotice(done);
    } catch (failure) {
      setError(
        (failure as Error).message ||
          "Nie udało się wykonać operacji. Spróbuj ponownie.",
      );
    } finally {
      setBusy(false);
    }
  }

  const recheck = () =>
    run(async () => {
      if (!user) return;
      await user.reload();
      await user.getIdToken(true); // fresh email_verified claim
      await checkAccess(user);
    });
  const askForAccess = () =>
    run(async () => {
      const { requestPanelAccess } = await import("@/lib/panel-access");
      await requestPanelAccess();
      setStatus("pending");
    });
  const resend = () =>
    run(async () => {
      const { resendVerification } = await import("@/lib/firebase/auth");
      await resendVerification();
    }, "Wysłaliśmy nowy link potwierdzający.");
  const signOutNow = () =>
    run(async () => {
      const { logout } = await import("@/lib/firebase/auth");
      checkedUid.current = null;
      await logout();
    });

  async function forgotPassword() {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Wpisz poprawny adres e-mail.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { resetPassword } = await import("@/lib/firebase/auth");
      await resetPassword(email);
      setNotice(
        "Jeśli konto korzysta z hasła, otrzymasz wiadomość z linkiem do jego zmiany.",
      );
    } catch {
      setError("Nie udało się wysłać prośby o zmianę hasła. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "authenticated")
    return (
      <ChwilaAdmin
        user={user}
        role={access?.role ?? "operator"}
        onLogout={async () => {
          const { logout } = await import("@/lib/firebase/auth");
          await logout();
        }}
      />
    );

  return (
    <main className="admin-login">
      <div className="admin-login-top">
        <Link
          href="/"
          className="admin-login-brand"
          aria-label="Happy-Voucher, strona główna"
        >
          Happy-Voucher
          <Asterisk />
        </Link>
        <ThemeSwitch />
      </div>
      <div className="admin-login-container">
        <p className="admin-login-label">Happy-Voucher · administracja</p>
        <div className="admin-login-card">
          <h1>
            {status === "login" && mode === "register"
              ? "Załóż konto"
              : "Panel administratora"}
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-[#526158]">
            {status === "login" && mode === "register"
              ? "Po założeniu konta potwierdź adres e-mail. Dostęp do panelu nada administrator."
              : "Zaloguj się, aby zarządzać voucherami, ofertą i rezerwacjami."}
          </p>
          {status === "loading" || status === "checking" ? (
            <p className="mt-8 text-sm text-[#526158]" role="status">
              {status === "loading"
                ? "Sprawdzanie sesji…"
                : "Sprawdzanie uprawnień…"}
            </p>
          ) : status !== "login" ? (
            <AccessCard
              status={status}
              mode={access?.mode ?? "api"}
              email={user?.email ?? ""}
              busy={busy}
              onRequest={askForAccess}
              onRecheck={recheck}
              onResend={resend}
              onLogout={signOutNow}
            />
          ) : mode === "register" ? (
            <form
              className="mt-8 flex flex-col gap-4"
              onSubmit={register}
              noValidate
            >
              <label className="flex flex-col gap-2 text-sm font-semibold">
                Imię i nazwisko
                <input
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="h-[52px] rounded-[14px] border border-[#C2CEC3] bg-white px-4 text-base font-normal"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-semibold">
                E-mail
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-[52px] rounded-[14px] border border-[#C2CEC3] bg-white px-4 text-base font-normal"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-semibold">
                Hasło (min. 8 znaków)
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-[52px] rounded-[14px] border border-[#C2CEC3] bg-white px-4 text-base font-normal"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[48px] rounded-full bg-ink px-5 text-sm font-bold text-white disabled:opacity-60"
              >
                {busy ? "Zakładanie konta…" : "Załóż konto"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className="min-h-10 self-start text-sm font-semibold text-clay underline"
              >
                Mam już konto, chcę się zalogować
              </button>
            </form>
          ) : (
            <>
              <button
                type="button"
                onClick={() => login("google")}
                disabled={busy}
                className="admin-google-button disabled:opacity-60"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.23c1.89-1.74 2.99-4.3 2.99-7.36ZM12 22c2.7 0 4.96-.9 6.61-2.41l-3.23-2.51c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22ZM6.41 13.92a6 6 0 0 1 0-3.84V7.49H3.07a10 10 0 0 0 0 9.02l3.34-2.59ZM12 5.96c1.47 0 2.79.5 3.83 1.51l2.87-2.87A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.93 5.49l3.34 2.59A6 6 0 0 1 12 5.96Z" />
                </svg>
                {busy ? "Logowanie…" : "Zaloguj przez Google"}
              </button>
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-expanded={showPassword}
                aria-controls="password-login"
                className="admin-login-password-toggle"
              >
                {showPassword
                  ? "Ukryj logowanie hasłem"
                  : "Zaloguj przez e-mail i hasło"}
              </button>
              {showPassword && (
                <form
                  id="password-login"
                  className="mt-6 flex flex-col gap-4 border-t border-[#D4DDD4] pt-6"
                  onSubmit={(event) => login("password", event)}
                >
                  <label className="flex flex-col gap-2 text-sm font-semibold">
                    E-mail
                    <input
                      name="email"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="h-[52px] rounded-[14px] border border-[#C2CEC3] bg-white px-4 text-base font-normal"
                    />
                  </label>
                  <label className="flex flex-col gap-2 text-sm font-semibold">
                    Hasło
                    <input
                      name="password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="h-[52px] rounded-[14px] border border-[#C2CEC3] bg-white px-4 text-base font-normal"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[48px] rounded-full bg-ink px-5 text-sm font-bold text-white disabled:opacity-60"
                  >
                    Zaloguj się
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={forgotPassword}
                    className="min-h-10 self-start text-sm font-semibold text-clay underline"
                  >
                    Nie pamiętam hasła
                  </button>
                </form>
              )}
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className="mt-6 min-h-10 self-start text-sm font-semibold text-clay underline"
              >
                Nie masz konta? Załóż je
              </button>
            </>
          )}
          {error && (
            <p
              role="alert"
              className="mt-5 rounded-[14px] bg-[#F6E0DD] p-4 text-sm leading-relaxed text-[#8E2B22]"
            >
              {error}
            </p>
          )}
          {notice && (
            <p
              role="status"
              className="mt-5 rounded-[14px] bg-[#E1EEDF] p-4 text-sm leading-relaxed text-[#2F5A36]"
            >
              {notice}
            </p>
          )}
          <p className="admin-auth-info">
            Panel jest dostępny dla kont zatwierdzonych przez administratora.
            Logowanie obsługuje Firebase niezależnie od źródła danych.
          </p>
        </div>
        <Link href="/" className="admin-login-back">
          ← Wróć na stronę główną
        </Link>
      </div>
      <p className="admin-login-footer">Happy-Voucher / panel administratora</p>
    </main>
  );
}

// What a signed-in account sees until it can use the panel.
function AccessCard({
  status,
  mode,
  email,
  busy,
  onRequest,
  onRecheck,
  onResend,
  onLogout,
}: {
  status: Exclude<
    EntryStatus,
    "loading" | "login" | "checking" | "authenticated"
  >;
  mode: PanelAccess["mode"];
  email: string;
  busy: boolean;
  onRequest: () => void;
  onRecheck: () => void;
  onResend: () => void;
  onLogout: () => void;
}) {
  const primary =
    "min-h-[48px] rounded-full bg-ink px-5 text-sm font-bold text-white disabled:opacity-60";
  const secondary = "admin-login-password-toggle";
  const texts: Record<typeof status, string> = {
    unverified: `Potwierdź adres ${email} linkiem z wiadomości od Firebase. Potem kliknij „Sprawdź ponownie”.`,
    none:
      mode === "firebase"
        ? "W trybie demo (dane w Firebase) panel jest dostępny tylko dla właściciela projektu."
        : `Konto ${email} nie ma jeszcze dostępu do panelu. Wyślij prośbę, a administrator ją zatwierdzi.`,
    pending: `Prośba o dostęp dla ${email} czeka na zatwierdzenie przez administratora.`,
    rejected: `Administrator odrzucił prośbę o dostęp dla ${email}. Możesz wysłać ją ponownie.`,
    error: "Spróbuj ponownie za chwilę.",
  };
  return (
    <div className="mt-8 flex flex-col gap-3" role="status">
      <p className="m-0 rounded-[14px] bg-[#EEF1F6] p-4 text-sm leading-relaxed text-[#2B2F3D]">
        {texts[status]}
      </p>
      {status === "unverified" && (
        <>
          <button
            type="button"
            className={primary}
            disabled={busy}
            onClick={onRecheck}
          >
            Sprawdź ponownie
          </button>
          <button
            type="button"
            className={secondary}
            disabled={busy}
            onClick={onResend}
          >
            Wyślij link ponownie
          </button>
        </>
      )}
      {(status === "none" || status === "rejected") && mode === "api" && (
        <button
          type="button"
          className={primary}
          disabled={busy}
          onClick={onRequest}
        >
          {status === "rejected" ? "Poproś ponownie" : "Poproś o dostęp"}
        </button>
      )}
      {(status === "pending" || status === "error") && (
        <button
          type="button"
          className={primary}
          disabled={busy}
          onClick={onRecheck}
        >
          Sprawdź ponownie
        </button>
      )}
      <button
        type="button"
        className={secondary}
        disabled={busy}
        onClick={onLogout}
      >
        Wyloguj
      </button>
    </div>
  );
}
