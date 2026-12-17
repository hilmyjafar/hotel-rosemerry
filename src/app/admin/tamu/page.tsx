import { requireRole } from "@/lib/auth";
import { listGuests } from "@/lib/reception";
import { parsePage } from "@/lib/paging";
import { formatDateId } from "@/lib/date";
import { SearchBox, Pagination } from "@/components/admin/TableTools";

export default async function DataTamuPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireRole("admin");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const { items, total, page, totalPages } = await listGuests(q, parsePage(sp.page));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Data Tamu
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Hanya untuk dilihat. Penambahan dan perubahan data tamu dilakukan oleh resepsionis.
        </p>
      </div>

      <SearchBox basePath="/admin/tamu" q={q} placeholder="Cari nama, telepon, atau email..." />

      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left opacity-70">
              <th className="px-4 py-3 font-medium">Nama</th>
              <th className="px-4 py-3 font-medium">Telepon</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Alamat</th>
              <th className="px-4 py-3 font-medium">Menginap</th>
              <th className="px-4 py-3 font-medium">Terakhir menginap</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center opacity-60">
                  Belum ada data tamu.
                </td>
              </tr>
            )}
            {items.map((g) => (
              <tr key={g.id} className="border-b border-black/5 last:border-0">
                <td className="px-4 py-3 font-medium">{g.fullName}</td>
                <td className="px-4 py-3">{g.phone}</td>
                <td className="px-4 py-3">{g.email || "-"}</td>
                <td className="max-w-[260px] truncate px-4 py-3" title={g.address}>
                  {g.address || "-"}
                </td>
                <td className="px-4 py-3">{g.stays}x</td>
                <td className="px-4 py-3">{g.lastStay ? formatDateId(g.lastStay) : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        basePath="/admin/tamu"
        q={q}
        page={page}
        totalPages={totalPages}
        total={total}
        label="tamu"
      />
    </div>
  );
}
