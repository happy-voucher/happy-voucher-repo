"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  getConnectionSettings,
  initializeConnections,
  saveConnectionSettings,
  testBackendApi,
  type DataSource,
} from "@/lib/connections";
import { firebaseConfig, ADMIN_EMAIL } from "@/lib/firebase/config";

export function ConnectionSettings({ onSaved }: { onSaved?: () => void }) {
  const [draft, setDraft] = useState(getConnectionSettings);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    initializeConnections()
      .then((value) => {
        if (active) setDraft(value);
      })
      .catch(() => {
        if (active) setError("Nie udało się pobrać ustawień połączenia.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await saveConnectionSettings(draft);
      setMessage("Zapisano połączenie. Logowanie nadal obsługuje Firebase.");
      onSaved?.();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function test() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      setMessage(await testBackendApi(draft.apiBaseUrl));
    } catch (error) {
      const failure = error as Error;
      setError(
        failure.name === "TimeoutError"
          ? "API nie odpowiedziało w ciągu 10 sekund."
          : failure.message ||
              "API nie odpowiada. Sprawdź adres i uruchomienie backendu.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="rounded-md border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)]"
      aria-labelledby="connections-heading"
    >
      <h2 id="connections-heading" className="text-lg font-semibold">
        Połączenia
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink2)]">
        Wybierz dane z API lub demonstracyjne dane Firebase. Logowanie w obu
        przypadkach obsługuje Firebase Auth.
      </p>
      <div className="mt-5 rounded-md bg-[var(--surface2)] p-4 text-sm leading-relaxed">
        <p className="font-semibold">Logowanie: Firebase Auth</p>
        <p className="mt-1 break-all">Projekt: {firebaseConfig.projectId}</p>
        <p className="break-all">Administrator: {ADMIN_EMAIL}</p>
      </div>
      <form onSubmit={save} className="mt-6 flex flex-col gap-5">
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-semibold">Źródło danych</legend>
          {(
            [
              ["api", "Backend API", "Dane z backendu Go i bazy SQLite."],
              [
                "firebase",
                "Demo w Firebase",
                "Demonstracyjne vouchery, zamówienia i rezerwacje.",
              ],
            ] as const
          ).map(([value, label, help]) => (
            <label
              key={value}
              className={`flex cursor-pointer items-start gap-3 rounded-md border p-4 ${draft.source === value ? "border-[var(--ink)] bg-[var(--surface2)]" : "border-[var(--line2)]"}`}
            >
              <input
                type="radio"
                name="data-source"
                value={value}
                checked={draft.source === value}
                onChange={() =>
                  setDraft((previous) => ({
                    ...previous,
                    source: value as DataSource,
                  }))
                }
                className="mt-0.5 size-[18px] shrink-0 accent-[var(--accent)]"
              />
              <span>
                <span className="block text-sm font-semibold">{label}</span>
                <span className="mt-1 block text-[13px] text-[var(--ink2)]">
                  {help}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <label
          className="flex flex-col gap-2 text-sm font-semibold"
          htmlFor="backend-api-url"
        >
          Adres API
          <input
            id="backend-api-url"
            type="url"
            placeholder="http://127.0.0.1:8080/api"
            value={draft.apiBaseUrl}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                apiBaseUrl: event.target.value,
              }))
            }
            className="h-11 w-full rounded-md border border-[var(--line2)] bg-[var(--surface)] px-3 text-sm font-normal"
          />
        </label>
        <p className="text-xs leading-relaxed text-[var(--ink3)]">
          Backend sprawdza token zalogowanego konta i rolę w bazie. Klucze
          partnerów A, B i C służą wyłącznie do ich API. Przełączenie źródła nie
          kopiuje danych. Wybór zastosujesz przyciskiem Zapisz połączenie. Przy
          konfiguracji lokalnej jest zapamiętywany w tej przeglądarce, także po
          odświeżeniu strony.
        </p>
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={test}
            disabled={busy || !draft.apiBaseUrl.trim()}
            className="min-h-11 rounded-full border border-[var(--line2)] px-5 text-sm font-semibold disabled:opacity-50"
          >
            Sprawdź API
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Łączenie…" : "Zapisz połączenie"}
          </button>
        </div>
      </form>
      {message && (
        <p
          role="status"
          className="mt-5 rounded-md bg-[var(--okBg)] p-4 text-sm text-[var(--okFg)]"
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-5 rounded-md bg-[var(--errBg)] p-4 text-sm text-[var(--errFg)]"
        >
          {error}
        </p>
      )}
    </section>
  );
}
