import { requireRole } from "@/lib/auth";
import { listGuests } from "@/lib/reception";
import { parsePage } from "@/lib/paging";
import GuestsManager from "./GuestsManager";

export default async function TamuPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireRole("resepsionis");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const data = await listGuests(q, parsePage(sp.page));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Tamu
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Cari dulu sebelum menambah, supaya data tamu yang sama tidak ganda.
        </p>
      </div>
      <GuestsManager {...data} q={q} />
    </div>
  );
}
