import { requireRole } from "@/lib/auth";
import { listFacilities } from "@/lib/catalog";
import { parsePage } from "@/lib/paging";
import FacilitiesManager from "./FacilitiesManager";

export default async function FasilitasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireRole("admin");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const data = await listFacilities(q, parsePage(sp.page));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Fasilitas
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Daftar fasilitas hotel yang bisa dipasang ke tipe kamar.
        </p>
      </div>
      <FacilitiesManager {...data} q={q} />
    </div>
  );
}
