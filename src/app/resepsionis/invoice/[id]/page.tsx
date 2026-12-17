import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getInvoice } from "@/lib/reception";
import { parseId } from "@/lib/api-utils";
import { formatRupiah } from "@/lib/format";
import { formatDateId, formatDateTimeId } from "@/lib/date";
import { PAYMENT_TYPE_LABEL } from "@/lib/labels";
import { methodDetail, signedAmount } from "@/lib/pay-format";
import PrintButton from "@/components/PrintButton";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("resepsionis");

  const id = parseId((await params).id);
  if (!id) notFound();
  const inv = await getInvoice(id);
  if (!inv) notFound();

  const r = inv.reservation;
  const hotel = inv.hotel;
  const paid = r.paid;
  const remaining = Math.max(0, inv.total - paid);
  const lunas = remaining === 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/resepsionis/invoice" className="text-xs underline opacity-70">
          &larr; Kembali ke daftar invoice
        </Link>
        <PrintButton />
      </div>
      <p className="text-xs opacity-60 print:hidden">
        Untuk menyimpan sebagai PDF, klik Cetak lalu pilih &quot;Save as PDF&quot; di dialog printer.
      </p>

      <article className="mx-auto max-w-3xl rounded-xl bg-white p-8 ring-1 ring-black/5 print:max-w-none print:rounded-none print:p-0 print:ring-0">
        <header className="flex items-start justify-between gap-6 border-b border-black/10 pb-5">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
              {hotel.hotelName || "Hotel"}
            </h1>
            {hotel.address && (
              <p className="mt-1 max-w-xs whitespace-pre-line text-xs opacity-70">{hotel.address}</p>
            )}
            <p className="mt-1 text-xs opacity-70">
              {[hotel.phone, hotel.email].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--gold)]">Invoice</p>
            <p className="mt-1 text-lg font-medium">{inv.number}</p>
            <p className="text-xs opacity-70">Terbit {formatDateTimeId(inv.issuedAt)}</p>
            <p
              className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-medium ${
                lunas ? "bg-[var(--forest)] text-white" : "bg-[var(--gold)]/25 text-[#6b5320]"
              }`}
            >
              {lunas ? "LUNAS" : "BELUM LUNAS"}
            </p>
          </div>
        </header>

        <section className="grid gap-6 border-b border-black/10 py-5 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide opacity-60">Tamu</p>
            <p className="mt-1 font-medium">{r.guestName}</p>
            <p className="text-xs opacity-70">{r.guestPhone}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide opacity-60">Reservasi</p>
            <p className="mt-1 font-medium">{r.code}</p>
            <p className="text-xs opacity-70">
              Kamar {r.roomNumber} &middot; {r.typeName}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide opacity-60">Check-in</p>
            <p className="mt-1">{formatDateId(r.checkIn)}</p>
            <p className="text-xs opacity-70">
              {r.checkedInAt ? `Masuk ${formatDateTimeId(r.checkedInAt)}` : "Belum check-in"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide opacity-60">Check-out</p>
            <p className="mt-1">{formatDateId(r.checkOut)}</p>
            <p className="text-xs opacity-70">
              {r.checkedOutAt ? `Keluar ${formatDateTimeId(r.checkedOutAt)}` : "Belum check-out"}
            </p>
          </div>
        </section>

        <section className="border-b border-black/10 py-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/10 text-left opacity-70">
                <th className="py-2 font-medium">Rincian</th>
                <th className="py-2 text-right font-medium">Malam</th>
                <th className="py-2 text-right font-medium">Harga / malam</th>
                <th className="py-2 text-right font-medium">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-2">
                  Kamar {r.roomNumber} ({r.typeName})
                </td>
                <td className="py-2 text-right">{r.nights}</td>
                <td className="py-2 text-right">{formatRupiah(r.pricePerNight)}</td>
                <td className="py-2 text-right">{formatRupiah(r.total)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="border-b border-black/10 py-5">
          <p className="mb-2 text-xs uppercase tracking-wide opacity-60">Pembayaran</p>
          {r.payments.length === 0 ? (
            <p className="text-sm opacity-60">Belum ada pembayaran.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/10 text-left opacity-70">
                  <th className="py-1.5 font-medium">Waktu</th>
                  <th className="py-1.5 font-medium">Jenis</th>
                  <th className="py-1.5 font-medium">Metode</th>
                  <th className="py-1.5 text-right font-medium">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {r.payments.map((p) => {
                  const amt = signedAmount(p);
                  return (
                    <tr key={p.id}>
                      <td className="py-1">{formatDateTimeId(p.paidAt)}</td>
                      <td className="py-1">{PAYMENT_TYPE_LABEL[p.type]}</td>
                      <td className="py-1">{methodDetail(p)}</td>
                      <td className="py-1 text-right">
                        {amt < 0 ? `-${formatRupiah(-amt)}` : formatRupiah(amt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <section className="py-5">
          <dl className="ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="opacity-70">Total tagihan</dt>
              <dd>{formatRupiah(inv.total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="opacity-70">Total pembayaran</dt>
              <dd>{formatRupiah(paid)}</dd>
            </div>
            <div className="flex justify-between border-t border-black/10 pt-1.5 text-base font-medium">
              <dt>Sisa tagihan</dt>
              <dd>{formatRupiah(remaining)}</dd>
            </div>
          </dl>
        </section>

        {hotel.invoiceNote && (
          <footer className="border-t border-black/10 pt-4 text-xs opacity-70">
            <p className="whitespace-pre-line">{hotel.invoiceNote}</p>
          </footer>
        )}
      </article>
    </div>
  );
}
