import { requireRole } from "@/lib/auth";
import { listRooms, getRoomTypeOptions } from "@/lib/catalog";
import { parsePage } from "@/lib/paging";
import RoomsManager from "./RoomsManager";

export default async function KamarPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireRole("admin");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const [data, roomTypes] = await Promise.all([
    listRooms(q, parsePage(sp.page)),
    getRoomTypeOptions(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Kelola Kamar
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Tambah kamar dan atur kondisi fisiknya. Status terisi atau dipesan dihitung otomatis
          dari data reservasi.
        </p>
      </div>
      <RoomsManager {...data} q={q} roomTypes={roomTypes} />
    </div>
  );
}
