import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listPayments, listUnpaid, getCashSummary } from "@/lib/reception";
import { parsePage } from "@/lib/paging";
import { formatRupiah } from "@/lib/format";
import { formatDateId, formatDateLong, formatDateTimeId, todayJakarta } from "@/lib/date";
import { PAYMENT_TYPE_LABEL } from "@/lib/labels";
import { methodDetail, signedAmount } from "@/lib/pay-format";
import { SearchBox } from "@/components/admin/TableTools";
import ListPagination from "@/components/ListPagination";
import ReservationBadge from "@/components/ReservationBadge";
import PayButton from "@/components/payment/PayButton";

export default async function PembayaranPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireRole("resepsionis");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const today = todayJakarta();

  const [data, unpaid, summary] = await Promise.all([
    listPayments(q, parsePage(sp.page)),
    listUnpaid(10),
    getCashSummary(today),
  ]);

  const stats = [
    { label: "Cash", value: formatRupiah(summary.cash) },
    { label: "Transfer", value: formatRupiah(summary.transfer) },
    { label: "Total penerimaan", value: formatRupiah(summary.total) },
    { label: "Jumlah transaksi", value: String(summary.count) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Pembayaran
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Terima pembayaran dari tagihan di bawah, atau dari halaman detail reservasi. Setiap
          pembayaran punya struk.
        </p>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-medium opacity-70">
          Rekap penerimaan hari ini &middot; {formatDateLong(today)}
        </h2>
        <div className="grid grid-cols-2 divide-black/10 rounded-xl bg-white ring-1 ring-black/5 md:grid-cols-4 md:divide-x">
          {stats.map((s) => (
            <div key={s.label} className="p-5">
              <p className="text-sm opacity-70">{s.label}</p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-2xl text-[var(--forest)]">
                {s.value}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-1.5 text-xs opacity-60">
          Dihitung bersih: pengembalian dana mengurangi total. Cocokkan angka Cash dengan uang di
          laci saat tutup kasir.
        </p>
      </section>

      <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
        <h2 className="mb-3 font-medium">Tagihan belum lunas</h2>
        {unpaid.length === 0 ? (
          <p className="text-sm opacity-60">Semua tagihan sudah lunas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/10 text-left opacity-70">
                  <th className="py-2 font-medium">Reservasi</th>
                  <th className="py-2 font-medium">Tamu</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium">Check-out</th>
                  <th className="py-2 text-right font-medium">Total</th>
                  <th className="py-2 text-right font-medium">Sisa</th>
                  <th className="py-2 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {unpaid.map((r) => {
                  const sisa = r.total - r.paid;
                  return (
                    <tr key={r.id} className="border-b border-black/5 last:border-0">
                      <td className="py-2 font-medium">
                        <Link href={`/resepsionis/reservasi/${r.id}`} className="hover:underline">
                          {r.code}
                        </Link>
                      </td>
                      <td className="py-2">{r.guestName}</td>
                      <td className="py-2">
                        <ReservationBadge status={r.status} />
                      </td>
                      <td className="py-2">{formatDateId(r.checkOut)}</td>
                      <td className="py-2 text-right">{formatRupiah(r.total)}</td>
                      <td className="py-2 text-right font-medium">{formatRupiah(sisa)}</td>
                      <td className="py-2">
                        <div className="flex justify-end">
                          <PayButton
                            small
                            variant="primary"
                            reservationId={r.id}
                            guestName={r.guestName}
                            remaining={sisa}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-medium">Riwayat pembayaran</h2>
          <SearchBox
            basePath="/resepsionis/pembayaran"
            q={q}
            placeholder="Cari nomor struk, kode, atau tamu..."
          />
        </div>

        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/10 text-left opacity-70">
                <th className="px-4 py-3 font-medium">Waktu</th>
                <th className="px-4 py-3 font-medium">Struk</th>
                <th className="px-4 py-3 font-medium">Reservasi</th>
                <th className="px-4 py-3 font-medium">Tamu</th>
                <th className="px-4 py-3 font-medium">Jenis</th>
                <th className="px-4 py-3 font-medium">Metode</th>
                <th className="px-4 py-3 text-right font-medium">Jumlah</th>
                <th className="px-4 py-3 font-medium">Kasir</th>
              </tr>
            </thead>
            <tbody>
              {data.items.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center opacity-60">
                    Belum ada pembayaran.
                  </td>
                </tr>
              )}
              {data.items.map((p) => {
                const amt = signedAmount(p);
                return (
                  <tr key={p.id} className="border-b border-black/5 last:border-0">
                    <td className="px-4 py-3">{formatDateTimeId(p.paidAt)}</td>
                    <td className="px-4 py-3">
                      <Link href={`/resepsionis/struk/${p.id}`} className="underline">
                        {p.receiptNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/resepsionis/reservasi/${p.reservationId}`}
                        className="hover:underline"
                      >
                        {p.code}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{p.guestName}</td>
                    <td className="px-4 py-3">{PAYMENT_TYPE_LABEL[p.type]}</td>
                    <td className="px-4 py-3">{methodDetail(p)}</td>
                    <td className={`px-4 py-3 text-right ${amt < 0 ? "text-red-700" : ""}`}>
                      {amt < 0 ? `-${formatRupiah(-amt)}` : formatRupiah(amt)}
                    </td>
                    <td className="px-4 py-3">{p.receivedBy}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <ListPagination
          basePath="/resepsionis/pembayaran"
          params={{ q }}
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          label="pembayaran"
        />
      </section>
    </div>
  );
}
