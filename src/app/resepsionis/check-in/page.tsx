import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listCheckInsDue } from "@/lib/reception";
import { formatRupiah } from "@/lib/format";
import { formatDateId, todayJakarta } from "@/lib/date";
import ActionButton from "@/components/ActionButton";

export default async function CheckInPage() {
  await requireRole("resepsionis");
  const today = todayJakarta();
  const rows = await listCheckInsDue(today);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Check-in
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Tamu yang tanggal check-in-nya hari ini atau sudah lewat dan belum masuk. Jam masuk dicatat
          otomatis saat tombol ditekan.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left opacity-70">
              <th className="px-4 py-3 font-medium">Kode</th>
              <th className="px-4 py-3 font-medium">Tamu</th>
              <th className="px-4 py-3 font-medium">Kamar</th>
              <th className="px-4 py-3 font-medium">Check-in</th>
              <th className="px-4 py-3 font-medium">Check-out</th>
              <th className="px-4 py-3 font-medium">Sisa tagihan</th>
              <th className="px-4 py-3 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center opacity-60">
                  Tidak ada tamu yang menunggu check-in.
                </td>
              </tr>
            )}
            {rows.map((r) => (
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
                  {formatDateId(r.checkIn)}
                  {r.checkIn < today && (
                    <span className="block text-xs text-red-700">Terlambat</span>
                  )}
                </td>
                <td className="px-4 py-3">{formatDateId(r.checkOut)}</td>
                <td className="px-4 py-3">{formatRupiah(Math.max(0, r.total - r.paid))}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <ActionButton
                      small
                      label="Check-in"
                      title="Check-in Tamu"
                      message={`Check-in ${r.guestName} ke kamar ${r.roomNumber} sekarang? Jam masuk dicatat otomatis.`}
                      url={`/api/resepsionis/reservations/${r.id}`}
                      body={{ action: "check-in" }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
