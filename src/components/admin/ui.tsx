"use client";

import { useEffect } from "react";

export const inputClass =
  "mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-[var(--forest)] focus:ring-1 focus:ring-[var(--forest)] disabled:bg-black/5";
export const primaryBtn =
  "rounded-md bg-[var(--forest)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60";
export const ghostBtn =
  "rounded-md border border-black/15 px-4 py-2 text-sm transition hover:bg-black/5";
export const dangerBtn =
  "rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60";

export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {message}
    </p>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 font-[family-name:var(--font-display)] text-xl text-[var(--forest)]">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

export function FormActions({
  onCancel,
  loading,
  submitLabel = "Simpan",
}: {
  onCancel: () => void;
  loading: boolean;
  submitLabel?: string;
}) {
  return (
    <div className="flex justify-end gap-2">
      <button type="button" className={ghostBtn} onClick={onCancel}>
        Batal
      </button>
      <button type="submit" className={primaryBtn} disabled={loading}>
        {loading ? "Menyimpan..." : submitLabel}
      </button>
    </div>
  );
}
