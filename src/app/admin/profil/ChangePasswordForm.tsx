"use client";

import { useState } from "react";
import { ErrorBox, inputClass, primaryBtn } from "@/components/admin/ui";

export default function ChangePasswordForm() {
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <form
      className="max-w-xl space-y-4 rounded-xl bg-white p-6 ring-1 ring-black/5"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        setSaved(false);
        setError("");

        if (f.get("newPassword") !== f.get("confirmPassword")) {
          setError("Konfirmasi kata sandi tidak sama.");
          return;
        }

        setLoading(true);
        try {
          const res = await fetch("/api/auth/change-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              currentPassword: f.get("currentPassword"),
              newPassword: f.get("newPassword"),
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(data.error ?? "Terjadi kesalahan.");
            return;
          }
          form.reset();
          setSaved(true);
        } catch {
          setError("Tidak dapat terhubung ke server.");
        } finally {
          setLoading(false);
        }
      }}
    >
      <h2 className="font-medium">Ganti kata sandi</h2>

      <label className="block text-sm font-medium">
        Kata sandi saat ini
        <input
          name="currentPassword"
          type="password"
          className={inputClass}
          required
          maxLength={100}
          autoComplete="current-password"
        />
      </label>
      <label className="block text-sm font-medium">
        Kata sandi baru (8-72 karakter)
        <input
          name="newPassword"
          type="password"
          className={inputClass}
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
      </label>
      <label className="block text-sm font-medium">
        Ulangi kata sandi baru
        <input
          name="confirmPassword"
          type="password"
          className={inputClass}
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
      </label>

      <ErrorBox message={error} />
      {saved && (
        <p role="status" className="rounded-md bg-[var(--forest)]/10 px-3 py-2 text-sm text-[var(--forest)]">
          Kata sandi berhasil diganti.
        </p>
      )}

      <button type="submit" className={primaryBtn} disabled={loading}>
        {loading ? "Menyimpan..." : "Simpan Kata Sandi"}
      </button>
    </form>
  );
}
