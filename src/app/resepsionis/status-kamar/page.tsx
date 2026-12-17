import { requireRole } from "@/lib/auth";
import { getRoomBoard, type RoomState } from "@/lib/reception";
import { isValidDate, todayJakarta } from "@/lib/date";
import RoomBoard from "./RoomBoard";

const STATES: RoomState[] = ["available", "booked", "occupied", "maintenance"];

export default async function StatusKamarPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; type?: string; status?: string }>;
}) {
  await requireRole("resepsionis");

  const sp = await searchParams;
  const today = todayJakarta();
  const date = isValidDate(sp.date) ? sp.date : today;
  const typeId = Number.parseInt(sp.type ?? "", 10) || 0;
  const status = STATES.includes(sp.status as RoomState) ? (sp.status as RoomState) : "";

  const all = await getRoomBoard(date);

  const counts = { available: 0, booked: 0, occupied: 0, maintenance: 0 };
  for (const r of all) counts[r.state]++;

  const types = [...new Map(all.map((r) => [r.typeId, r.typeName])).entries()].map(
    ([id, name]) => ({ id, name })
  );

  const rooms = all.filter(
    (r) => (!typeId || r.typeId === typeId) && (!status || r.state === status)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Status Kamar
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Pilih tanggal untuk melihat kamar mana yang tersedia, dipesan, atau terisi.
        </p>
      </div>
      <RoomBoard
        rooms={rooms}
        counts={counts}
        types={types}
        date={date}
        today={today}
        typeId={typeId}
        status={status}
      />
    </div>
  );
}
