import Link from "next/link";
import type { ReservationRow } from "@/lib/reception";
import { formatRupiah } from "@/lib/format";
import { formatDateId, formatTime } from "@/lib/date";
import ReservationBadge from "./ReservationBadge";

export default function ReservationTable({
  rows,
  linkBase,
  empty = "Belum ada reservasi.",
}: {
  rows: ReservationRow[];
  linkBase?: string;
  empty?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-black/10 text-left opacity-70">
            <th className="px-4 py-3 font-medium">Kode</th>
            <th className="px-4 py-3 font-medium">Tamu</th>
            <th className="px-4 py-3 font-medium">Kamar</th>
            <th className="px-4 py-3 font-medium">Check-in</th>
            <th className="px-4 py-3 font-medium">Check-out</th>
            <th className="px-4 py-3 font-medium">Malam</th>
            <th className="px-4 py-3 font-medium">Total</th>
            <th className="px-4 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={8} className="px-4 py-8 text-center opacity-60">
                {empty}
              </td>
            </tr>
          )}
          {rows.map((r) => {
            const sisa = Math.max(0, r.total - r.paid);
            return (
              <tr key={r.id} className="border-b border-black/5 align-top last:border-0">
                <td className="px-4 py-3 font-medium">
                  {linkBase ? (
                    <Link href={`${linkBase}/${r.id}`} className="underline-offset-2 hover:underline">
                      {r.code}
                    </Link>
                  ) : (
                    r.code
                  )}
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
                  {r.checkedInAt && (
                    <span className="block text-xs opacity-60">Masuk {formatTime(r.checkedInAt)}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {formatDateId(r.checkOut)}
                  {r.checkedOutAt && (
                    <span className="block text-xs opacity-60">Keluar {formatTime(r.checkedOutAt)}</span>
                  )}
                </td>
                <td className="px-4 py-3">{r.nights}</td>
                <td className="px-4 py-3">
                  {formatRupiah(r.total)}
                  <span className="block text-xs opacity-60">
                    {r.status === "cancelled"
                      ? `Dibayar ${formatRupiah(r.paid)}`
                      : sisa === 0
                        ? "Lunas"
                        : `Sisa ${formatRupiah(sisa)}`}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <ReservationBadge status={r.status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
