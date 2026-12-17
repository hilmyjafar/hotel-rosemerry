"use client";

import { useState } from "react";
import type { RoomTypeRow, Option } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
import RoomPhoto from "@/components/RoomPhoto";
import PhotoField, { type PhotoValue } from "@/components/admin/PhotoField";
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
  | { type: "edit"; item: RoomTypeRow }
  | { type: "delete"; item: RoomTypeRow }
  | null;

function TypeForm({
  initial,
  allFacilities,
  error,
  loading,
  onCancel,
  onSubmit,
}: {
  initial?: RoomTypeRow;
  allFacilities: Option[];
  error: string;
  loading: boolean;
  onCancel: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
}) {
  const chosen = new Set((initial?.facilities ?? []).map((f) => f.id));
  const [photo, setPhoto] = useState<PhotoValue>({});

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSubmit({
          typeName: f.get("typeName"),
          pricePerNight: Number(f.get("pricePerNight")),
          capacity: Number(f.get("capacity")),
          bedType: f.get("bedType"),
          photoData: photo.data,
          removePhoto: photo.remove === true,
          description: f.get("description"),
          facilityIds: f.getAll("facilityIds").map(Number),
        });
      }}
    >
      <label className="block text-sm font-medium">
        Nama tipe
        <input
          name="typeName"
          className={inputClass}
          defaultValue={initial?.typeName}
          required
          maxLength={50}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">
          Harga per malam (Rp)
          <input
            name="pricePerNight"
            type="number"
            min={0}
            max={1000000000}
            step={1}
            className={inputClass}
            defaultValue={initial?.pricePerNight}
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Kapasitas (tamu)
          <input
            name="capacity"
            type="number"
            min={1}
            max={20}
            step={1}
            className={inputClass}
            defaultValue={initial?.capacity ?? 2}
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Jenis tempat tidur
          <input
            name="bedType"
            list="bed-types"
            maxLength={30}
            className={inputClass}
            defaultValue={initial?.bedType}
          />
          <datalist id="bed-types">
            <option value="Single" />
            <option value="Twin" />
            <option value="Double" />
            <option value="Queen" />
            <option value="King" />
          </datalist>
        </label>
      </div>

      <PhotoField
        currentUrl={initial?.photoUrl ?? ""}
        alt={initial?.typeName ?? "Foto kamar"}
        onChange={setPhoto}
      />

      <label className="block text-sm font-medium">
        Deskripsi (opsional)
        <textarea
          name="description"
          rows={3}
          maxLength={1000}
          className={inputClass}
          defaultValue={initial?.description}
        />
      </label>

      <fieldset>
        <legend className="text-sm font-medium">Fasilitas</legend>
        {allFacilities.length === 0 ? (
          <p className="mt-1 text-xs opacity-60">
            Belum ada fasilitas. Tambahkan dulu di menu Fasilitas.
          </p>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-2">
            {allFacilities.map((fac) => (
              <label key={fac.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="facilityIds"
                  value={fac.id}
                  defaultChecked={chosen.has(fac.id)}
                />
                {fac.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <ErrorBox message={error} />
      <FormActions onCancel={onCancel} loading={loading} />
    </form>
  );
}

export default function RoomTypesManager({
  items,
  total,
  page,
  totalPages,
  q,
  allFacilities,
}: {
  items: RoomTypeRow[];
  total: number;
  page: number;
  totalPages: number;
  q: string;
  allFacilities: Option[];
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
        <SearchBox basePath="/admin/tipe-kamar" q={q} placeholder="Cari tipe kamar..." />
        <button className={primaryBtn} onClick={() => open({ type: "create" })}>
          Tambah Tipe Kamar
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center text-sm opacity-60 ring-1 ring-black/5">
          Belum ada tipe kamar.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => {
            const meta = [
              `${t.capacity} tamu`,
              t.bedType || null,
            ]
              .filter(Boolean)
              .join(" · ");
            const shown = t.facilities.slice(0, 4);
            const more = t.facilities.length - shown.length;

            return (
              <article
                key={t.id}
                className="flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-black/5"
              >
                <div className="relative">
                  <RoomPhoto url={t.photoUrl} alt={t.typeName} className="h-44 w-full" />
                  <span className="absolute bottom-3 left-3 rounded-md bg-black/65 px-2.5 py-1 text-xs text-white">
                    {formatRupiah(t.pricePerNight)} / malam
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-xl text-[var(--forest)]">
                      {t.typeName}
                    </h3>
                    <p className="mt-0.5 text-xs opacity-70">{meta}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {shown.map((f) => (
                      <span
                        key={f.id}
                        className="rounded-full bg-[var(--ivory)] px-2.5 py-0.5 text-xs"
                      >
                        {f.name}
                      </span>
                    ))}
                    {more > 0 && (
                      <span className="rounded-full bg-[var(--ivory)] px-2.5 py-0.5 text-xs">
                        +{more}
                      </span>
                    )}
                    {t.facilities.length === 0 && (
                      <span className="text-xs opacity-50">Belum ada fasilitas</span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-black/5 pt-3 text-xs">
                    <span className="opacity-70">{t.roomCount} kamar</span>
                    <div className="flex gap-3">
                      <button className="underline" onClick={() => open({ type: "edit", item: t })}>
                        Edit
                      </button>
                      <button className="underline" onClick={() => open({ type: "delete", item: t })}>
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Pagination
        basePath="/admin/tipe-kamar"
        q={q}
        page={page}
        totalPages={totalPages}
        total={total}
        label="tipe kamar"
      />

      {dialog?.type === "create" && (
        <Modal title="Tambah Tipe Kamar" onClose={close}>
          <TypeForm
            allFacilities={allFacilities}
            error={error}
            loading={loading}
            onCancel={close}
            onSubmit={(body) => submit("/api/admin/room-types", "POST", body)}
          />
        </Modal>
      )}

      {dialog?.type === "edit" && (
        <Modal title="Edit Tipe Kamar" onClose={close}>
          <TypeForm
            initial={dialog.item}
            allFacilities={allFacilities}
            error={error}
            loading={loading}
            onCancel={close}
            onSubmit={(body) => submit(`/api/admin/room-types/${dialog.item.id}`, "PATCH", body)}
          />
          <p className="mt-3 text-xs opacity-60">
            Perubahan harga hanya berlaku untuk reservasi baru. Reservasi lama tetap memakai
            harga saat dipesan.
          </p>
        </Modal>
      )}

      {dialog?.type === "delete" && (
        <Modal title="Hapus Tipe Kamar" onClose={close}>
          <div className="space-y-4">
            <p className="text-sm">
              Hapus tipe kamar <strong>{dialog.item.typeName}</strong>?
              {dialog.item.roomCount > 0 &&
                ` Tipe ini masih dipakai ${dialog.item.roomCount} kamar, jadi penghapusan akan ditolak.`}
            </p>
            <ErrorBox message={error} />
            <div className="flex justify-end gap-2">
              <button className={ghostBtn} onClick={close}>
                Batal
              </button>
              <button
                className={dangerBtn}
                disabled={loading}
                onClick={() => submit(`/api/admin/room-types/${dialog.item.id}`, "DELETE")}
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
