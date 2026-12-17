import { requireRole } from "@/lib/auth";
import { listRoomTypes, getFacilityOptions } from "@/lib/catalog";
import { parsePage } from "@/lib/paging";
import RoomTypesManager from "./RoomTypesManager";

export default async function TipeKamarPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireRole("admin");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const [data, facilities] = await Promise.all([
    listRoomTypes(q, parsePage(sp.page)),
    getFacilityOptions(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Tipe Kamar
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Atur tipe kamar, harga per malam, dan fasilitas yang termasuk.
        </p>
      </div>
      <RoomTypesManager {...data} q={q} allFacilities={facilities} />
    </div>
  );
}
