"use client";

import { useState } from "react";
import type { FacilityRow } from "@/lib/catalog";
import { useApi } from "@/components/admin/useApi";
import {
  Modal,
  ErrorBox,
  FormActions,
  inputClass,
  primaryBtn,
  ghostBtn,
  dangerBtn,
} from "@/components/admin/ui";
import { SearchBox, Pagination } from "@/components/admin/TableTools";

type Dialog =
  | { type: "create" }
  | { type: "edit"; item: FacilityRow }
  | { type: "delete"; item: FacilityRow }
  | null;

export default function FacilitiesManager({
  items,
  total,
  page,
  totalPages,
  q,
}: {
  items: FacilityRow[];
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
  async function submit(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown) {
    if (await send(url, method, body)) close();
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox basePath="/admin/fasilitas" q={q} placeholder="Cari fasilitas..." />
        <button className={primaryBtn} onClick={() => open({ type: "create" })}>
          Tambah Fasilitas
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left opacity-70">
              <th className="px-4 py-3 font-medium">Nama fasilitas</th>
              <th className="px-4 py-3 font-medium">Dipakai di</th>
              <th className="px-4 py-3 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center opacity-60">
                  Belum ada fasilitas.
                </td>
              </tr>
            )}
            {items.map((f) => (
              <tr key={f.id} className="border-b border-black/5 last:border-0">
                <td className="px-4 py-3">{f.name}</td>
                <td className="px-4 py-3">{f.usedBy} tipe kamar</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-xs">
                    <button className="underline" onClick={() => open({ type: "edit", item: f })}>
                      Edit
                    </button>
                    <button className="underline" onClick={() => open({ type: "delete", item: f })}>
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        basePath="/admin/fasilitas"
        q={q}
        page={page}
        totalPages={totalPages}
        total={total}
        label="fasilitas"
      />

      {dialog?.type === "create" && (
        <Modal title="Tambah Fasilitas" onClose={close}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              submit("/api/admin/facilities", "POST", { name: f.get("name") });
            }}
          >
            <label className="block text-sm font-medium">
              Nama fasilitas
              <input name="name" className={inputClass} required maxLength={80} autoFocus />
            </label>
            <ErrorBox message={error} />
            <FormActions onCancel={close} loading={loading} />
          </form>
        </Modal>
      )}

      {dialog?.type === "edit" && (
        <Modal title="Edit Fasilitas" onClose={close}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              submit(`/api/admin/facilities/${dialog.item.id}`, "PATCH", { name: f.get("name") });
            }}
          >
            <label className="block text-sm font-medium">
              Nama fasilitas
              <input
                name="name"
                className={inputClass}
                defaultValue={dialog.item.name}
                required
                maxLength={80}
                autoFocus
              />
            </label>
            <ErrorBox message={error} />
            <FormActions onCancel={close} loading={loading} />
          </form>
        </Modal>
      )}

      {dialog?.type === "delete" && (
        <Modal title="Hapus Fasilitas" onClose={close}>
          <div className="space-y-4">
            <p className="text-sm">
              Hapus fasilitas <strong>{dialog.item.name}</strong>?
              {dialog.item.usedBy > 0 &&
                ` Fasilitas ini akan dilepas dari ${dialog.item.usedBy} tipe kamar.`}
            </p>
            <ErrorBox message={error} />
            <div className="flex justify-end gap-2">
              <button className={ghostBtn} onClick={close}>
                Batal
              </button>
              <button
                className={dangerBtn}
                disabled={loading}
                onClick={() => submit(`/api/admin/facilities/${dialog.item.id}`, "DELETE")}
              >
                {loading ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
