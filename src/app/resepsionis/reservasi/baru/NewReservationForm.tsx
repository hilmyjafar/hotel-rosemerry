"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addDays, diffNights, formatDateId } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { ErrorBox, inputClass, primaryBtn, ghostBtn } from "@/components/admin/ui";
import PaymentFields, {
  newDraft,
  draftToInput,
  type PaymentDraft,
} from "@/components/payment/PaymentFields";

type AvailRoom = {
  id: number;
  roomNumber: string;
  typeName: string;
  price: number;
  capacity: number;
  bedType: string;
};
type GuestHit = { id: number; fullName: string; phone: string };

const sectionClass = "rounded-xl bg-white p-5 ring-1 ring-black/5";

export default function NewReservationForm({
  today,
  preRoomId,
  preCheckIn,
  checkInTime,
  checkOutTime,
}: {
  today: string;
  preRoomId: number;
  preCheckIn: string;
  checkInTime: string;
  checkOutTime: string;
}) {
  const router = useRouter();

  const [checkIn, setCheckIn] = useState(preCheckIn);
  const [checkOut, setCheckOut] = useState(addDays(preCheckIn, 1));
  const [rooms, setRooms] = useState<AvailRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [roomId, setRoomId] = useState<number | null>(preRoomId || null);

  const [guest, setGuest] = useState<GuestHit | null>(null);
  const [guestQuery, setGuestQuery] = useState("");
  const [hits, setHits] = useState<GuestHit[]>([]);
  const [newGuestMode, setNewGuestMode] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");

  const [notes, setNotes] = useState("");
  const [depositOn, setDepositOn] = useState(false);
  const [draft, setDraft] = useState<PaymentDraft>(() => newDraft());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const nights = checkOut > checkIn ? diffNights(checkIn, checkOut) : 0;
  const room = rooms.find((r) => r.id === roomId) ?? null;
  const total = room ? room.price * nights : 0;

  // Ambil kamar yang tersedia setiap tanggal berubah
  useEffect(() => {
    if (nights < 1) return;
    const ctrl = new AbortController();
    (async () => {
      setRoomsLoading(true);
      try {
        const res = await fetch(
          `/api/resepsionis/rooms/available?checkIn=${checkIn}&checkOut=${checkOut}`,
          { signal: ctrl.signal }
        );
        const data = await res.json().catch(() => ({}));
        if (ctrl.signal.aborted) return;
        const list: AvailRoom[] = res.ok ? (data.rooms ?? []) : [];
        setRooms(list);
        setRoomId((prev) => (prev && list.some((r) => r.id === prev) ? prev : null));
      } catch {
        // dibatalkan atau gagal: biarkan daftar sebelumnya
      } finally {
        if (!ctrl.signal.aborted) setRoomsLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, [checkIn, checkOut, nights]);

  // Cari tamu (tunda 250 ms setelah berhenti mengetik)
  useEffect(() => {
    const term = guestQuery.trim();
    if (guest || newGuestMode || term.length < 2) return;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/resepsionis/guests/search?q=${encodeURIComponent(term)}`);
        const data = await res.json().catch(() => ({}));
        setHits(res.ok ? (data.guests ?? []) : []);
      } catch {
        setHits([]);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [guestQuery, guest, newGuestMode]);

  function onCheckInChange(v: string) {
    if (!v) return;
    setCheckIn(v);
    if (checkOut <= v) setCheckOut(addDays(v, 1));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (nights < 1) return setError("Tanggal check-out harus setelah check-in.");
    if (!roomId) return setError("Pilih kamar terlebih dahulu.");
    if (depositOn) {
      const amt = Number(draft.amount);
      if (!Number.isInteger(amt) || amt < 1) return setError("Isi jumlah uang muka.");
      if (total > 0 && amt > total) return setError("Uang muka melebihi total tagihan.");
      if (draft.method === "transfer" && draft.bankName.trim().length < 2) {
        return setError("Isi nama bank untuk uang muka lewat transfer.");
      }
      if (draft.method === "cash" && draft.cashReceived.trim() !== "" && Number(draft.cashReceived) < amt) {
        return setError("Uang yang diterima kurang dari jumlah uang muka.");
      }
    }

    setLoading(true);
    try {
      let guestId = guest?.id;

      if (!guestId) {
        if (!newGuestMode) {
          setError("Pilih tamu atau tambah tamu baru.");
          return;
        }
        const gr = await fetch("/api/resepsionis/guests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName: newName, phone: newPhone }),
        });
        const gd = await gr.json().catch(() => ({}));
        if (!gr.ok) {
          setError(gd.error ?? "Gagal menyimpan tamu baru.");
          return;
        }
        guestId = gd.id as number;
        // simpan sebagai tamu terpilih supaya tidak terbuat ganda kalau reservasi gagal
        setGuest({ id: guestId, fullName: newName.trim(), phone: newPhone.trim() });
        setNewGuestMode(false);
      }

      const res = await fetch("/api/resepsionis/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestId,
          roomId,
          checkIn,
          checkOut,
          notes,
          deposit: depositOn ? draftToInput(draft) : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Gagal membuat reservasi.");
        return;
      }
      router.push(`/resepsionis/reservasi/${data.id}`);
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section className={sectionClass}>
          <h2 className="mb-3 font-medium">1. Tanggal menginap</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Check-in
              <input
                type="date"
                min={today}
                value={checkIn}
                onChange={(e) => onCheckInChange(e.target.value)}
                className={inputClass}
                required
              />
            </label>
            <label className="text-sm font-medium">
              Check-out
              <input
                type="date"
                min={addDays(checkIn, 1)}
                value={checkOut}
                onChange={(e) => e.target.value && setCheckOut(e.target.value)}
                className={inputClass}
                required
              />
            </label>
          </div>
          <p className="mt-2 text-xs opacity-70">
            Check-in mulai {checkInTime.replace(":", ".")}, check-out sebelum{" "}
            {checkOutTime.replace(":", ".")}. Check-out dan check-in di hari yang sama pada satu
            kamar diperbolehkan.
          </p>
        </section>

        <section className={sectionClass}>
          <h2 className="mb-3 font-medium">2. Pilih kamar</h2>
          {nights < 1 ? (
            <p className="text-sm opacity-60">Isi tanggal yang benar dulu.</p>
          ) : roomsLoading ? (
            <p className="text-sm opacity-60">Memuat kamar tersedia...</p>
          ) : rooms.length === 0 ? (
            <p className="text-sm opacity-60">Tidak ada kamar tersedia pada tanggal ini.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {rooms.map((r) => (
                <label
                  key={r.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 transition ${
                    roomId === r.id
                      ? "bg-[var(--ivory)] ring-2 ring-[var(--forest)]"
                      : "ring-black/10 hover:bg-[var(--ivory)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="room"
                    checked={roomId === r.id}
                    onChange={() => setRoomId(r.id)}
                    className="mt-1"
                  />
                  <span className="text-sm">
                    <span className="font-[family-name:var(--font-display)] text-lg text-[var(--forest)]">
                      {r.roomNumber}
                    </span>{" "}
                    <span className="font-medium">{r.typeName}</span>
                    <span className="block text-xs opacity-70">
                      {formatRupiah(r.price)} / malam &middot; {r.capacity} tamu
                      {r.bedType ? ` · ${r.bedType}` : ""}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </section>

        <section className={sectionClass}>
          <h2 className="mb-3 font-medium">3. Tamu</h2>

          {guest ? (
            <div className="flex items-center justify-between rounded-lg bg-[var(--ivory)] px-4 py-3 text-sm">
              <span>
                <span className="font-medium">{guest.fullName}</span>
                <span className="block text-xs opacity-70">{guest.phone}</span>
              </span>
              <button
                type="button"
                className="text-xs underline"
                onClick={() => {
                  setGuest(null);
                  setGuestQuery("");
                  setHits([]);
                }}
              >
                Ganti
              </button>
            </div>
          ) : newGuestMode ? (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  Nama lengkap
                  <input
                    className={inputClass}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    maxLength={100}
                  />
                </label>
                <label className="text-sm font-medium">
                  Nomor telepon
                  <input
                    className={inputClass}
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    maxLength={30}
                  />
                </label>
              </div>
              <button type="button" className="text-xs underline" onClick={() => setNewGuestMode(false)}>
                Cari tamu yang sudah ada
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                className={inputClass}
                placeholder="Cari nama atau nomor telepon (minimal 2 huruf)..."
                value={guestQuery}
                onChange={(e) => setGuestQuery(e.target.value)}
              />
              {hits.length > 0 && (
                <ul className="divide-y divide-black/5 rounded-lg ring-1 ring-black/10">
                  {hits.map((h) => (
                    <li key={h.id}>
                      <button
                        type="button"
                        className="w-full px-4 py-2 text-left text-sm hover:bg-[var(--ivory)]"
                        onClick={() => setGuest(h)}
                      >
                        <span className="font-medium">{h.fullName}</span>
                        <span className="ml-2 text-xs opacity-70">{h.phone}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {guestQuery.trim().length >= 2 && hits.length === 0 && (
                <p className="text-xs opacity-60">Tidak ada tamu yang cocok.</p>
              )}
              <button type="button" className="text-xs underline" onClick={() => setNewGuestMode(true)}>
                Tamu baru? Tambahkan di sini
              </button>
            </div>
          )}
        </section>

        <section className={sectionClass}>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={depositOn}
              onChange={(e) => {
                setDepositOn(e.target.checked);
                if (e.target.checked && !draft.amount && total > 0) {
                  setDraft({ ...draft, amount: String(Math.round(total / 2)) });
                }
              }}
            />
            4. Terima uang muka sekarang (opsional)
          </label>
          {depositOn && (
            <div className="mt-4">
              <PaymentFields
                draft={draft}
                onChange={setDraft}
                maxAmount={total > 0 ? total : undefined}
                quick={
                  total > 0
                    ? [
                        { label: "30%", value: Math.round(total * 0.3) },
                        { label: "50%", value: Math.round(total * 0.5) },
                        { label: "Lunas", value: total },
                      ]
                    : []
                }
              />
              {total === 0 && (
                <p className="mt-2 text-xs opacity-60">
                  Pilih kamar dulu supaya total tagihan terhitung.
                </p>
              )}
            </div>
          )}
        </section>

        <section className={sectionClass}>
          <label className="text-sm font-medium">
            Catatan (opsional)
            <textarea
              className={inputClass}
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
        </section>
      </div>

      <aside className="lg:col-span-1">
        <div className={`${sectionClass} space-y-3 lg:sticky lg:top-6`}>
          <h2 className="font-medium">Ringkasan</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="opacity-70">Check-in</dt>
              <dd>{formatDateId(checkIn)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="opacity-70">Check-out</dt>
              <dd>{formatDateId(checkOut)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="opacity-70">Lama menginap</dt>
              <dd>{nights > 0 ? `${nights} malam` : "-"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="opacity-70">Kamar</dt>
              <dd>{room ? `${room.roomNumber} (${room.typeName})` : "-"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="opacity-70">Harga / malam</dt>
              <dd>{room ? formatRupiah(room.price) : "-"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="opacity-70">Tamu</dt>
              <dd>{guest ? guest.fullName : newGuestMode && newName ? newName : "-"}</dd>
            </div>
            {depositOn && Number(draft.amount) > 0 && (
              <>
                <div className="flex justify-between gap-3">
                  <dt className="opacity-70">Uang muka</dt>
                  <dd>{formatRupiah(Number(draft.amount))}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="opacity-70">Sisa tagihan</dt>
                  <dd>{total > 0 ? formatRupiah(Math.max(0, total - Number(draft.amount))) : "-"}</dd>
                </div>
              </>
            )}
          </dl>
          <div className="flex justify-between border-t border-black/10 pt-3">
            <span className="font-medium">Total</span>
            <span className="font-[family-name:var(--font-display)] text-xl text-[var(--forest)]">
              {room && nights > 0 ? formatRupiah(total) : "-"}
            </span>
          </div>
          <ErrorBox message={error} />
          <button type="submit" className={`${primaryBtn} w-full`} disabled={loading}>
            {loading ? "Menyimpan..." : "Simpan Reservasi"}
          </button>
          <button type="button" className={`${ghostBtn} w-full`} onClick={() => router.push("/resepsionis/reservasi")}>
            Batal
          </button>
        </div>
      </aside>
    </form>
  );
}
