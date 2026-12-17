"use client";

import { useState } from "react";
import type { HotelSettings } from "@/lib/catalog";
import { useApi } from "@/components/admin/useApi";
import { ErrorBox, inputClass, primaryBtn } from "@/components/admin/ui";

export default function SettingsForm({ initial }: { initial: HotelSettings }) {
  const { send, loading, error, setError } = useApi();
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="max-w-xl space-y-4 rounded-xl bg-white p-6 ring-1 ring-black/5"
      onSubmit={async (e) => {
        e.preventDefault();
        setSaved(false);
        setError("");
        const f = new FormData(e.currentTarget);
        const ok = await send("/api/admin/settings", "PATCH", {
          hotelName: f.get("hotelName"),
          address: f.get("address"),
          phone: f.get("phone"),
          email: f.get("email"),
          invoiceNote: f.get("invoiceNote"),
          checkInTime: f.get("checkInTime"),
          checkOutTime: f.get("checkOutTime"),
        });
        if (ok) setSaved(true);
      }}
    >
      <label className="block text-sm font-medium">
        Nama hotel
        <input
          name="hotelName"
          className={inputClass}
          defaultValue={initial.hotelName}
          required
          maxLength={100}
        />
      </label>
      <label className="block text-sm font-medium">
        Alamat
        <textarea
          name="address"
          rows={3}
          maxLength={500}
          className={inputClass}
          defaultValue={initial.address}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Nomor telepon
          <input
            name="phone"
            className={inputClass}
            defaultValue={initial.phone}
            maxLength={30}
          />
        </label>
        <label className="block text-sm font-medium">
          Email
          <input
            name="email"
            type="email"
            className={inputClass}
            defaultValue={initial.email}
            maxLength={100}
          />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Jam check-in standar
          <input
            name="checkInTime"
            type="time"
            className={inputClass}
            defaultValue={initial.checkInTime}
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Jam check-out standar
          <input
            name="checkOutTime"
            type="time"
            className={inputClass}
            defaultValue={initial.checkOutTime}
            required
          />
        </label>
      </div>
      <label className="block text-sm font-medium">
        Catatan di invoice
        <textarea
          name="invoiceNote"
          rows={3}
          maxLength={1000}
          className={inputClass}
          defaultValue={initial.invoiceNote}
        />
      </label>

      <ErrorBox message={error} />
      {saved && (
        <p role="status" className="rounded-md bg-[var(--forest)]/10 px-3 py-2 text-sm text-[var(--forest)]">
          Pengaturan tersimpan.
        </p>
      )}

      <button type="submit" className={primaryBtn} disabled={loading}>
        {loading ? "Menyimpan..." : "Simpan Pengaturan"}
      </button>
    </form>
  );
}
