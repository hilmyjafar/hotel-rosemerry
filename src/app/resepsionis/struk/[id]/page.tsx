import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getReceipt } from "@/lib/reception";
import { parseId } from "@/lib/api-utils";
import { formatRupiah } from "@/lib/format";
import { formatDateId, formatDateTimeId } from "@/lib/date";
import { PAYMENT_TYPE_LABEL, METHOD_LABEL } from "@/lib/labels";
import PrintButton from "@/components/PrintButton";

function Line({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${bold ? "font-bold" : ""}`}>
      <span>{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

const Divider = () => <hr className="my-2 border-t border-dashed border-black/50" />;

export default async function StrukPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("resepsionis");

  const id = parseId((await params).id);
  if (!id) notFound();
  const rc = await getReceipt(id);
  if (!rc) notFound();

  const { payment: p, reservation: r, hotel } = rc;
  const refund = p.type === "refund";
  const change =
    p.method === "cash" && p.cashReceived !== null ? p.cashReceived - p.amount : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link href={`/resepsionis/reservasi/${r.id}`} className="text-xs underline opacity-70">
          &larr; Kembali ke reservasi
        </Link>
        <PrintButton />
      </div>

      <style>{`@media print { @page { size: 80mm auto; margin: 3mm; } }`}</style>

      <article className="mx-auto w-[80mm] max-w-full bg-white p-4 font-mono text-[12px] leading-snug ring-1 ring-black/5 print:w-full print:p-0 print:ring-0">
        <header className="text-center">
          <p className="text-sm font-bold uppercase">{hotel.hotelName || "Hotel"}</p>
          {hotel.address && <p className="whitespace-pre-line">{hotel.address}</p>}
          {hotel.phone && <p>Telp. {hotel.phone}</p>}
        </header>

        <Divider />
        <p className="text-center font-bold">
          {refund ? "BUKTI PENGEMBALIAN DANA" : "STRUK PEMBAYARAN"}
        </p>
        <Divider />

        <div className="space-y-0.5">
          <Line label="No. Struk" value={p.receiptNumber} />
          <Line label="Tanggal" value={formatDateTimeId(p.paidAt)} />
          <Line label="Kasir" value={p.receivedBy} />
        </div>

        <Divider />
        <div className="space-y-0.5">
          <Line label="Reservasi" value={r.code} />
          <Line label="Tamu" value={r.guestName} />
          <Line label="Kamar" value={`${r.roomNumber} (${r.typeName})`} />
          <Line
            label="Menginap"
            value={`${formatDateId(r.checkIn)} - ${formatDateId(r.checkOut)}`}
          />
          <Line label="Lama" value={`${r.nights} malam`} />
        </div>

        <Divider />
        <div className="space-y-0.5">
          <Line label="Jenis" value={PAYMENT_TYPE_LABEL[p.type]} />
          <Line label="Metode" value={METHOD_LABEL[p.method]} />
          {p.method === "transfer" && p.bankName && <Line label="Bank" value={p.bankName} />}
          {p.method === "transfer" && p.referenceNo && (
            <Line label="No. Ref" value={p.referenceNo} />
          )}
          <Line label={refund ? "DIKEMBALIKAN" : "DIBAYAR"} value={formatRupiah(p.amount)} bold />
          {!refund && p.method === "cash" && p.cashReceived !== null && (
            <>
              <Line label="Uang diterima" value={formatRupiah(p.cashReceived)} />
              <Line label="Kembalian" value={formatRupiah(change ?? 0)} />
            </>
          )}
        </div>

        <Divider />
        <div className="space-y-0.5">
          <Line label="Total tagihan" value={formatRupiah(r.total)} />
          <Line label="Sisa tagihan" value={formatRupiah(Math.max(0, rc.balanceAfter))} bold />
        </div>
        {!refund && r.status !== "cancelled" && rc.balanceAfter <= 0 && (
          <p className="mt-2 text-center font-bold">*** LUNAS ***</p>
        )}

        <Divider />
        <p className="text-center">Terima kasih atas kunjungan Anda</p>
        <p className="mt-1 text-center text-[10px] opacity-70">
          Simpan struk ini sebagai bukti pembayaran.
        </p>
      </article>
    </div>
  );
}
