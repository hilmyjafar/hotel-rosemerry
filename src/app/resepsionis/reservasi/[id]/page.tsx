import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getReservation } from "@/lib/reception";
import { getHotelSettings } from "@/lib/catalog";
import { parseId } from "@/lib/api-utils";
import { formatRupiah } from "@/lib/format";
import { formatDateId, formatDateTimeId, todayJakarta } from "@/lib/date";
import { PAYMENT_TYPE_LABEL } from "@/lib/labels";
import { methodDetail, signedAmount } from "@/lib/pay-format";
import ReservationBadge from "@/components/ReservationBadge";
import ReservationActions from "./ReservationActions";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide opacity-60">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

const STEPS = ["Dipesan", "Menginap", "Selesai"];

export default async function ReservasiDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("resepsionis");

  const id = parseId((await params).id);
  if (!id) notFound();

  const [r, settings] = await Promise.all([getReservation(id), getHotelSettings()]);
  if (!r) notFound();

  const today = todayJakarta();
  const cancelled = r.status === "cancelled";
  const remaining = cancelled ? 0 : Math.max(0, r.total - r.paid);
  const pct = r.total > 0 ? Math.min(100, Math.round((Math.max(0, r.paid) / r.total) * 100)) : 0;
  const step = r.status === "booked" ? 0 : r.status === "checked_in" ? 1 : 2;

  const payLabel = cancelled
    ? r.paid > 0
      ? "Dibatalkan, uang muka hangus"
      : "Dibatalkan"
    : remaining === 0
      ? "Lunas"
      : r.paid > 0
        ? "Belum lunas"
        : "Belum dibayar";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/resepsionis/reservasi" className="text-xs underline opacity-70">
            &larr; Kembali ke reservasi
          </Link>
          <h1 className="mt-1 flex items-center gap-3 font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
            {r.code}
            <ReservationBadge status={r.status} />
          </h1>
        </div>
        <ReservationActions
          id={r.id}
          status={r.status}
          guestName={r.guestName}
          canCheckIn={r.checkIn <= today}
          checkInDate={formatDateId(r.checkIn)}
          remaining={remaining}
          paid={r.paid}
          invoiceId={r.invoiceId}
        />
      </div>

      {cancelled ? (
        <p className="rounded-lg bg-black/5 px-4 py-3 text-sm">Reservasi ini dibatalkan.</p>
      ) : (
        <ol className="flex items-center gap-2 text-sm" aria-label="Tahap reservasi">
          {STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                  i <= step ? "bg-[var(--forest)] text-white" : "bg-black/10"
                }`}
              >
                {i + 1}
              </span>
              <span className={i <= step ? "font-medium" : "opacity-50"}>{label}</span>
              {i < STEPS.length - 1 && <span className="mx-1 h-px w-8 bg-black/20" />}
            </li>
          ))}
        </ol>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-4 font-medium">Rincian menginap</h2>
            <dl className="grid gap-5 sm:grid-cols-2">
              <Field label="Tamu">
                <Link
                  href={`/resepsionis/tamu/${r.guestId}`}
                  className="font-medium underline-offset-2 hover:underline"
                >
                  {r.guestName}
                </Link>
                <span className="block text-xs opacity-70">{r.guestPhone}</span>
              </Field>
              <Field label="Kamar">
                {r.roomNumber} &middot; {r.typeName}
              </Field>
              <Field label="Check-in">
                {formatDateId(r.checkIn)}
                <span className="block text-xs opacity-70">
                  {r.checkedInAt
                    ? `Masuk aktual: ${formatDateTimeId(r.checkedInAt)}`
                    : `Standar: mulai ${settings.checkInTime.replace(":", ".")}`}
                </span>
              </Field>
              <Field label="Check-out">
                {formatDateId(r.checkOut)}
                <span className="block text-xs opacity-70">
                  {r.checkedOutAt
                    ? `Keluar aktual: ${formatDateTimeId(r.checkedOutAt)}`
                    : `Standar: sebelum ${settings.checkOutTime.replace(":", ".")}`}
                </span>
              </Field>
              <Field label="Lama menginap">{r.nights} malam</Field>
              <Field label="Harga per malam">{formatRupiah(r.pricePerNight)}</Field>
              {r.notes && <Field label="Catatan">{r.notes}</Field>}
            </dl>
          </section>

          <section className="rounded-xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-4 font-medium">Riwayat pembayaran</h2>
            {r.payments.length === 0 ? (
              <p className="text-sm opacity-60">Belum ada pembayaran.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/10 text-left opacity-70">
                      <th className="py-2 font-medium">Waktu</th>
                      <th className="py-2 font-medium">Jenis</th>
                      <th className="py-2 font-medium">Metode</th>
                      <th className="py-2 text-right font-medium">Jumlah</th>
                      <th className="py-2 font-medium">Kasir</th>
                      <th className="py-2 text-right font-medium">Struk</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.payments.map((p) => {
                      const amt = signedAmount(p);
                      return (
                        <tr key={p.id} className="border-b border-black/5 last:border-0">
                          <td className="py-2">{formatDateTimeId(p.paidAt)}</td>
                          <td className="py-2">{PAYMENT_TYPE_LABEL[p.type]}</td>
                          <td className="py-2">{methodDetail(p)}</td>
                          <td className={`py-2 text-right ${amt < 0 ? "text-red-700" : ""}`}>
                            {amt < 0 ? `-${formatRupiah(-amt)}` : formatRupiah(amt)}
                          </td>
                          <td className="py-2">{p.receivedBy}</td>
                          <td className="py-2 text-right">
                            <Link href={`/resepsionis/struk/${p.id}`} className="text-xs underline">
                              {p.receiptNumber}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="lg:col-span-1">
          <section className="space-y-4 rounded-xl bg-white p-6 ring-1 ring-black/5 lg:sticky lg:top-6">
            <h2 className="font-medium">Tagihan</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="opacity-70">Total tagihan</dt>
                <dd>{formatRupiah(r.total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="opacity-70">Total dibayar</dt>
                <dd>{formatRupiah(r.paid)}</dd>
              </div>
              <div className="flex justify-between border-t border-black/10 pt-2 text-base font-medium">
                <dt>Sisa tagihan</dt>
                <dd className={remaining > 0 ? "text-[var(--forest)]" : ""}>
                  {cancelled ? "-" : formatRupiah(remaining)}
                </dd>
              </div>
            </dl>

            {!cancelled && (
              <div>
                <div className="h-2 overflow-hidden rounded-full bg-black/5">
                  <div
                    className="h-full rounded-full bg-[var(--forest)] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs opacity-70">
                  {payLabel} &middot; {pct}% terbayar
                </p>
              </div>
            )}
            {cancelled && <p className="text-xs opacity-70">{payLabel}</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
