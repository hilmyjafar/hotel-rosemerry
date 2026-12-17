"use client";

import { useState } from "react";
import type { RoomRow, RoomTypeOption } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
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

const STATUS_LABEL = { available: "Tersedia", maintenance: "Perawatan" } as const;

type Dialog =
  | { type: "create" }
  | { type: "edit"; item: RoomRow }
  | { type: "delete"; item: RoomRow }
  | null;

function RoomForm({
  initial,
  roomTypes,
  error,
  loading,
  onCancel,
  onSubmit,
}: {
  initial?: RoomRow;
  roomTypes: RoomTypeOption[];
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
          roomNumber: String(f.get("roomNumber") ?? "").trim(),
          roomTypeId: Number(f.get("roomTypeId")),
          status: f.get("status"),
        });
      }}
    >
      <label className="block text-sm font-medium">
        Nomor kamar
        <input
          name="roomNumber"
          className={inputClass}
          defaultValue={initial?.roomNumber}
          required
          maxLength={10}
          autoComplete="off"
        />
      </label>
      <label className="block text-sm font-medium">
        Tipe kamar
        <select
          name="roomTypeId"
          className={inputClass}
          defaultValue={initial?.roomTypeId ?? roomTypes[0]?.id}
          required
        >
          {roomTypes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({formatRupiah(t.price)}/malam)
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Kondisi
        <select
          name="status"
          className={inputClass}
          defaultValue={initial?.status ?? "available"}
        >
          <option value="available">Tersedia</option>
          <option value="maintenance">Perawatan</option>
        </select>
      </label>
      <ErrorBox message={error} />
      <FormActions onCancel={onCancel} loading={loading} />
    </form>
  );
}

export default function RoomsManager({
  items,
  total,
  page,
  totalPages,
  q,
  roomTypes,
}: {
  items: RoomRow[];
  total: number;
  page: number;
  totalPages: number;
  q: string;
  roomTypes: RoomTypeOption[];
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
        <SearchBox basePath="/admin/kamar" q={q} placeholder="Cari nomor atau tipe kamar..." />
        <button
          className={primaryBtn}
          disabled={roomTypes.length === 0}
          title={roomTypes.length === 0 ? "Tambah tipe kamar dulu" : undefined}
          onClick={() => open({ type: "create" })}
        >
          Tambah Kamar
        </button>
      </div>

      {roomTypes.length === 0 && (
        <p className="rounded-md bg-[var(--gold)]/15 px-3 py-2 text-sm">
          Belum ada tipe kamar. Tambahkan dulu di menu Tipe Kamar sebelum membuat kamar.
        </p>
      )}

      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left opacity-70">
              <th className="px-4 py-3 font-medium">Nomor</th>
              <th className="px-4 py-3 font-medium">Tipe</th>
              <th className="px-4 py-3 font-medium">Harga / malam</th>
              <th className="px-4 py-3 font-medium">Kondisi</th>
              <th className="px-4 py-3 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center opacity-60">
                  Belum ada kamar.
                </td>
              </tr>
            )}
            {items.map((r) => (
              <tr key={r.id} className="border-b border-black/5 last:border-0">
                <td className="px-4 py-3 font-medium">{r.roomNumber}</td>
                <td className="px-4 py-3">{r.typeName}</td>
                <td className="px-4 py-3">{formatRupiah(r.pricePerNight)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      r.status === "available"
                        ? "bg-[var(--forest)]/10 text-[var(--forest)]"
                        : "bg-[var(--gold)]/20"
                    }`}
                  >
                    {STATUS_LABEL[r.status]}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-xs">
                    <button className="underline" onClick={() => open({ type: "edit", item: r })}>
                      Edit
                    </button>
                    <button className="underline" onClick={() => open({ type: "delete", item: r })}>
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
        basePath="/admin/kamar"
        q={q}
        page={page}
        totalPages={totalPages}
        total={total}
        label="kamar"
      />

      {dialog?.type === "create" && (
        <Modal title="Tambah Kamar" onClose={close}>
          <RoomForm
            roomTypes={roomTypes}
            error={error}
            loading={loading}
            onCancel={close}
            onSubmit={(body) => submit("/api/admin/rooms", "POST", body)}
          />
        </Modal>
      )}

      {dialog?.type === "edit" && (
        <Modal title="Edit Kamar" onClose={close}>
          <RoomForm
            initial={dialog.item}
            roomTypes={roomTypes}
            error={error}
            loading={loading}
            onCancel={close}
            onSubmit={(body) => submit(`/api/admin/rooms/${dialog.item.id}`, "PATCH", body)}
          />
        </Modal>
      )}

      {dialog?.type === "delete" && (
        <Modal title="Hapus Kamar" onClose={close}>
          <div className="space-y-4">
            <p className="text-sm">
              Hapus kamar <strong>{dialog.item.roomNumber}</strong>? Kalau kamar ini sudah pernah
              dipakai di reservasi, sebaiknya ubah kondisinya ke Perawatan saja.
            </p>
            <ErrorBox message={error} />
            <div className="flex justify-end gap-2">
              <button className={ghostBtn} onClick={close}>
                Batal
              </button>
              <button
                className={dangerBtn}
                disabled={loading}
                onClick={() => submit(`/api/admin/rooms/${dialog.item.id}`, "DELETE")}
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
