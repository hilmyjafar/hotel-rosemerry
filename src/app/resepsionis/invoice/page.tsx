import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listInvoices } from "@/lib/reception";
import { parsePage } from "@/lib/paging";
import { formatRupiah } from "@/lib/format";
import { formatDateTimeId } from "@/lib/date";
import { SearchBox } from "@/components/admin/TableTools";
import ListPagination from "@/components/ListPagination";

export default async function InvoiceListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireRole("resepsionis");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const data = await listInvoices(q, parsePage(sp.page));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Invoice
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Invoice dibuat dari halaman detail reservasi setelah tamu check-in.
        </p>
      </div>

      <SearchBox basePath="/resepsionis/invoice" q={q} placeholder="Cari nomor invoice, kode, atau tamu..." />

      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left opacity-70">
              <th className="px-4 py-3 font-medium">Nomor invoice</th>
              <th className="px-4 py-3 font-medium">Diterbitkan</th>
              <th className="px-4 py-3 font-medium">Tamu</th>
              <th className="px-4 py-3 font-medium">Reservasi</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center opacity-60">
                  Belum ada invoice.
                </td>
              </tr>
            )}
            {data.items.map((i) => {
              const lunas = i.paid >= i.total;
              return (
                <tr key={i.id} className="border-b border-black/5 last:border-0">
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/resepsionis/invoice/${i.id}`} className="hover:underline">
                      {i.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{formatDateTimeId(i.issuedAt)}</td>
                  <td className="px-4 py-3">{i.guestName}</td>
                  <td className="px-4 py-3">
                    <Link href={`/resepsionis/reservasi/${i.reservationId}`} className="hover:underline">
                      {i.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{formatRupiah(i.total)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        lunas ? "bg-[var(--forest)]/10 text-[var(--forest)]" : "bg-[var(--gold)]/25 text-[#6b5320]"
                      }`}
                    >
                      {lunas ? "Lunas" : "Belum lunas"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ListPagination
        basePath="/resepsionis/invoice"
        params={{ q }}
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
        label="invoice"
      />
    </div>
  );
}
