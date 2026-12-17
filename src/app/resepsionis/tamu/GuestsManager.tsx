"use client";

import { useState } from "react";
import Link from "next/link";
import { formatDateId } from "@/lib/date";
import type { GuestRow } from "@/lib/reception";
import { useApi } from "@/components/admin/useApi";
import {
  Modal,
  ErrorBox,
  FormActions,
  inputClass,
  primaryBtn,
} from "@/components/admin/ui";
import { SearchBox, Pagination } from "@/components/admin/TableTools";

type Dialog = { type: "create" } | { type: "edit"; item: GuestRow } | null;

function GuestForm({
  initial,
  error,
  loading,
  onCancel,
  onSubmit,
}: {
  initial?: GuestRow;
  error: string;
  loading: boolean;
  onCancel: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
}) {
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSubmit({
          fullName: f.get("fullName"),
          phone: f.get("phone"),
          email: String(f.get("email") ?? "").trim(),
          address: f.get("address"),
        });
      }}
    >
      <label className="block text-sm font-medium">
        Nama lengkap
        <input
          name="fullName"
          className={inputClass}
          defaultValue={initial?.fullName}
          required
          maxLength={100}
          autoFocus
        />
      </label>
      <label className="block text-sm font-medium">
        Nomor telepon
        <input
          name="phone"
          type="tel"
          className={inputClass}
          defaultValue={initial?.phone}
          required
          minLength={6}
          maxLength={30}
        />
      </label>
      <label className="block text-sm font-medium">
        Email (opsional)
        <input
          name="email"
          type="email"
          className={inputClass}
          defaultValue={initial?.email}
          maxLength={100}
        />
      </label>
      <label className="block text-sm font-medium">
        Alamat (opsional)
        <textarea
          name="address"
          rows={3}
          maxLength={500}
          className={inputClass}
          defaultValue={initial?.address}
        />
      </label>
      <ErrorBox message={error} />
      <FormActions onCancel={onCancel} loading={loading} />
    </form>
  );
}

export default function GuestsManager({
  items,
  total,
  page,
  totalPages,
  q,
}: {
  items: GuestRow[];
  total: number;
  page: number;
  totalPages: number;
  q: string;
}) {
  const { send, loading, error, setError } = useApi();
  const [dialog, setDialog] = useState<Dialog>(null);

  function open(d: Dialog) {
    setError("");
    setDialog(d);
  }
  function close() {
    setDialog(null);
    setError("");
  }
  async function submit(url: string, method: "POST" | "PATCH", body: unknown) {
    if (await send(url, method, body)) close();
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox
          basePath="/resepsionis/tamu"
          q={q}
          placeholder="Cari nama, telepon, atau email..."
        />
        <button className={primaryBtn} onClick={() => open({ type: "create" })}>
          Tambah Tamu
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left opacity-70">
              <th className="px-4 py-3 font-medium">Nama</th>
              <th className="px-4 py-3 font-medium">Telepon</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Alamat</th>
              <th className="px-4 py-3 font-medium">Menginap</th>
              <th className="px-4 py-3 font-medium">Terakhir menginap</th>
              <th className="px-4 py-3 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center opacity-60">
                  Belum ada data tamu.
                </td>
              </tr>
            )}
            {items.map((g) => (
              <tr key={g.id} className="border-b border-black/5 last:border-0">
                <td className="px-4 py-3 font-medium">
                  <Link href={`/resepsionis/tamu/${g.id}`} className="underline-offset-2 hover:underline">
                    {g.fullName}
                  </Link>
                </td>
                <td className="px-4 py-3">{g.phone}</td>
                <td className="px-4 py-3">{g.email || "-"}</td>
                <td className="max-w-[220px] truncate px-4 py-3" title={g.address}>
                  {g.address || "-"}
                </td>
                <td className="px-4 py-3">{g.stays}x</td>
                <td className="px-4 py-3">{g.lastStay ? formatDateId(g.lastStay) : "-"}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end text-xs">
                    <button className="underline" onClick={() => open({ type: "edit", item: g })}>
                      Edit
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        basePath="/resepsionis/tamu"
        q={q}
        page={page}
        totalPages={totalPages}
        total={total}
        label="tamu"
      />

      {dialog?.type === "create" && (
        <Modal title="Tambah Tamu" onClose={close}>
          <GuestForm
            error={error}
            loading={loading}
            onCancel={close}
            onSubmit={(body) => submit("/api/resepsionis/guests", "POST", body)}
          />
        </Modal>
      )}

      {dialog?.type === "edit" && (
        <Modal title="Edit Data Tamu" onClose={close}>
          <GuestForm
            initial={dialog.item}
            error={error}
            loading={loading}
            onCancel={close}
            onSubmit={(body) => submit(`/api/resepsionis/guests/${dialog.item.id}`, "PATCH", body)}
          />
        </Modal>
      )}
    </>
  );
}
