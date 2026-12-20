"use client";
import { useEffect, useRef } from "react";
import { ConnectionSettings } from "./connection-settings";

export function ConnectionDialog({ onClose }: { onClose: () => void }) {
  const reference = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    reference.current?.showModal();
  }, []);
  return (
    <dialog
      ref={reference}
      onCancel={onClose}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) reference.current?.close();
      }}
      aria-label="Połączenia i źródło danych"
      className="admin-connection-dialog fixed inset-0 m-auto w-[min(720px,calc(100%_-_32px))] max-h-[90dvh] overflow-auto rounded-[6px] bg-[var(--surface,#fff)] p-0 text-[var(--ink,#111B15)]"
    >
      <div className="flex justify-end px-5 pt-4">
        <button
          type="button"
          aria-label="Zamknij połączenia"
          onClick={() => reference.current?.close()}
          className="grid size-10 place-items-center rounded-full border border-[var(--line2,#DDD5C8)] text-xl"
        >
          ×
        </button>
      </div>
      <div className="p-4 pt-0">
        <ConnectionSettings onSaved={onClose} />
      </div>
    </dialog>
  );
}
