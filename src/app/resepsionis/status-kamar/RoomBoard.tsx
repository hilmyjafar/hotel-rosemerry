"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { BoardRoom, RoomState } from "@/lib/reception";
import { formatRupiah } from "@/lib/format";
import { formatDateId } from "@/lib/date";
import RoomPhoto from "@/components/RoomPhoto";
import StatusBadge, { STATE_LABEL } from "@/components/StatusBadge";
import { inputClass, ghostBtn } from "@/components/admin/ui";

type Counts = Record<RoomState, number>;

export default function RoomBoard({
  rooms,
  counts,
  types,
  date,
  today,
  typeId,
  status,
}: {
  rooms: BoardRoom[];
  counts: Counts;
  types: { id: number; name: string }[];
  date: string;
  today: string;
  typeId: number;
  status: RoomState | "";
}) {
  const router = useRouter();

  function go(next: { date?: string; type?: number; status?: string }) {
    const params = new URLSearchParams();
    const d = next.date ?? date;
    const t = next.type ?? typeId;
    const s = next.status ?? status;
    if (d && d !== today) params.set("date", d);
    if (t) params.set("type", String(t));
    if (s) params.set("status", s);
    const qs = params.toString();
    router.push(qs ? `/resepsionis/status-kamar?${qs}` : "/resepsionis/status-kamar");
  }

  const states: RoomState[] = ["available", "booked", "occupied", "maintenance"];

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">
          Tanggal
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && go({ date: e.target.value })}
            className={`${inputClass} w-44`}
          />
        </label>
        <button className={ghostBtn} onClick={() => go({ date: today })} disabled={date === today}>
          Hari ini
        </button>
        <label className="text-sm font-medium">
          Tipe kamar
          <select
            value={typeId}
            onChange={(e) => go({ type: Number(e.target.value) })}
            className={`${inputClass} w-44`}
          >
            <option value={0}>Semua tipe</option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Status
          <select
            value={status}
            onChange={(e) => go({ status: e.target.value })}
            className={`${inputClass} w-44`}
          >
            <option value="">Semua status</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {STATE_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        {states.map((s) => (
          <span key={s} className="flex items-center gap-2 rounded-full bg-white px-3 py-1 ring-1 ring-black/5">
            <StatusBadge state={s} />
            <span className="font-medium">{counts[s]}</span>
          </span>
        ))}
      </div>

      {rooms.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center text-sm opacity-60 ring-1 ring-black/5">
          Tidak ada kamar yang cocok dengan filter ini.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rooms.map((r) => {
            const meta = [
              `${r.capacity} tamu`,
              r.bedType || null,
            ]
              .filter(Boolean)
              .join(" · ");
            const shown = r.facilities.slice(0, 3);
            const more = r.facilities.length - shown.length;

            return (
              <article
                key={r.id}
                className="flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-black/5"
              >
                <div className="relative">
                  <RoomPhoto url={r.photoUrl} alt={r.typeName} className="h-40 w-full" />
                  <span className="absolute left-3 top-3 rounded-md bg-white/90 px-2.5 py-1 font-[family-name:var(--font-display)] text-lg text-[var(--forest)]">
                    {r.roomNumber}
                  </span>
                  <span className="absolute right-3 top-3">
                    <StatusBadge state={r.state} />
                  </span>
                  <span className="absolute bottom-3 left-3 rounded-md bg-black/65 px-2.5 py-1 text-xs text-white">
                    {formatRupiah(r.price)} / malam
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <h3 className="font-medium">{r.typeName}</h3>
                    <p className="mt-0.5 text-xs opacity-70">{meta}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {shown.map((f) => (
                      <span key={f} className="rounded-full bg-[var(--ivory)] px-2.5 py-0.5 text-xs">
                        {f}
                      </span>
                    ))}
                    {more > 0 && (
                      <span className="rounded-full bg-[var(--ivory)] px-2.5 py-0.5 text-xs">
                        +{more}
                      </span>
                    )}
                  </div>

                  {r.guestName && r.checkIn && r.checkOut && (
                    <div className="mt-auto rounded-md bg-[var(--ivory)] px-3 py-2 text-xs">
                      <p className="font-medium">{r.guestName}</p>
                      <p className="opacity-70">
                        {formatDateId(r.checkIn)} - {formatDateId(r.checkOut)}
                      </p>
                    </div>
                  )}

                  {r.state === "available" && date >= today && (
                    <Link
                      href={`/resepsionis/reservasi/baru?room=${r.id}&checkIn=${date}`}
                      className="mt-auto rounded-md bg-[var(--forest)] px-3 py-2 text-center text-sm font-medium text-white transition hover:opacity-90"
                    >
                      Buat Reservasi
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
