import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listInHouse } from "@/lib/reception";
import { formatRupiah } from "@/lib/format";
import { formatDateId, formatDateTimeId, todayJakarta } from "@/lib/date";
import CheckoutButton from "@/components/payment/CheckoutButton";

export default async function CheckOutPage() {
  await requireRole("resepsionis");
  const today = todayJakarta();
  const rows = await listInHouse();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Check-out
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Tamu yang sedang menginap, diurutkan dari jadwal check-out terdekat. Check-out hanya bisa
          setelah lunas. Kalau masih ada sisa, pakai tombol Bayar &amp; Check-out. Jam keluar dan
          invoice dibuat otomatis.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left opacity-70">
              <th className="px-4 py-3 font-medium">Kode</th>
              <th className="px-4 py-3 font-medium">Tamu</th>
              <th className="px-4 py-3 font-medium">Kamar</th>
              <th className="px-4 py-3 font-medium">Masuk</th>
              <th className="px-4 py-3 font-medium">Jadwal check-out</th>
              <th className="px-4 py-3 font-medium">Sisa tagihan</th>
              <th className="px-4 py-3 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center opacity-60">
                  Tidak ada tamu yang sedang menginap.
                </td>
              </tr>
            )}
            {rows.map((r) => {
              const sisa = Math.max(0, r.total - r.paid);
              return (
                <tr key={r.id} className="border-b border-black/5 last:border-0">
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/resepsionis/reservasi/${r.id}`} className="hover:underline">
                      {r.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {r.guestName}
                    <span className="block text-xs opacity-60">{r.guestPhone}</span>
                  </td>
                  <td className="px-4 py-3">
                    {r.roomNumber}
                    <span className="block text-xs opacity-60">{r.typeName}</span>
                  </td>
                  <td className="px-4 py-3">
                    {r.checkedInAt ? formatDateTimeId(r.checkedInAt) : formatDateId(r.checkIn)}
                  </td>
                  <td className="px-4 py-3">
                    {formatDateId(r.checkOut)}
                    {r.checkOut === today && (
                      <span className="block text-xs text-[var(--forest)]">Hari ini</span>
                    )}
                    {r.checkOut < today && (
                      <span className="block text-xs text-red-700">Terlambat</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {sisa === 0 ? (
                      <span className="text-[var(--forest)]">Lunas</span>
                    ) : (
                      formatRupiah(sisa)
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <CheckoutButton
                        small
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
    </div>
  );
}
