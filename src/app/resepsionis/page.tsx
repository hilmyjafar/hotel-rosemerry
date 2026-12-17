import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getReceptionDashboard, type MovementRow } from "@/lib/reception";
import { formatDateId, formatDateLong, formatTime } from "@/lib/date";

function StatusPill({ row, doneLabel }: { row: MovementRow; doneLabel: string }) {
  if (row.done) {
    return (
      <span className="rounded-full bg-[var(--forest)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--forest)]">
        {doneLabel} {row.doneAt ? formatTime(row.doneAt) : ""}
      </span>
    );
  }
  if (row.late) {
    return (
      <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
        Terlambat
      </span>
    );
  }
  return (
    <span className="rounded-full bg-[var(--gold)]/25 px-2.5 py-0.5 text-xs font-medium text-[#6b5320]">
      Menunggu
    </span>
  );
}

function MovementPanel({
  title,
  empty,
  rows,
  doneLabel,
  actionHref,
  actionLabel,
}: {
  title: string;
  empty: string;
  rows: MovementRow[];
  doneLabel: string;
  actionHref: string;
  actionLabel: string;
}) {
  return (
    <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-medium">{title}</h2>
        <Link href={actionHref} className="text-sm text-[var(--forest)] underline">
          {actionLabel}
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm opacity-60">{empty}</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left opacity-70">
              <th className="py-2 font-medium">Tamu</th>
              <th className="py-2 font-medium">Kamar</th>
              <th className="py-2 font-medium">Jadwal</th>
              <th className="py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-black/5 last:border-0">
                <td className="py-2">
                  <Link href={`/resepsionis/reservasi/${r.id}`} className="hover:underline">
                    {r.guestName}
                  </Link>
                </td>
                <td className="py-2">{r.roomNumber}</td>
                <td className="py-2">{formatDateId(r.scheduled)}</td>
                <td className="py-2">
                  <StatusPill row={r} doneLabel={doneLabel} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default async function ResepsionisPage() {
  await requireRole("resepsionis");
  const d = await getReceptionDashboard();

  const arrPending = d.arrivals.filter((r) => !r.done).length;
  const depPending = d.departures.filter((r) => !r.done).length;

  const stats = [
    { label: "Check-in hari ini", value: d.arrivals.length, sub: `${arrPending} menunggu` },
    { label: "Check-out hari ini", value: d.departures.length, sub: `${depPending} belum keluar` },
    { label: "Kamar tersedia", value: d.counts.available, sub: `dari ${d.totalRooms} kamar` },
    { label: "Kamar terisi", value: d.counts.occupied, sub: `${d.counts.booked} dipesan` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Dashboard
        </h1>
        <p className="mt-1 text-sm opacity-70">{formatDateLong(d.today)}</p>
      </div>

      <section className="grid grid-cols-2 divide-black/10 rounded-xl bg-white ring-1 ring-black/5 md:grid-cols-4 md:divide-x">
        {stats.map((s) => (
          <div key={s.label} className="p-5">
            <p className="text-sm opacity-70">{s.label}</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
              {s.value}
            </p>
            <p className="mt-0.5 text-xs opacity-60">{s.sub}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <MovementPanel
          title="Tamu check-in hari ini"
          empty="Belum ada tamu yang dijadwalkan check-in hari ini."
          rows={d.arrivals}
          doneLabel="Masuk"
          actionHref="/resepsionis/check-in"
          actionLabel="Ke halaman check-in"
        />
        <MovementPanel
          title="Tamu check-out hari ini"
          empty="Belum ada tamu yang dijadwalkan check-out hari ini."
          rows={d.departures}
          doneLabel="Keluar"
          actionHref="/resepsionis/check-out"
          actionLabel="Ke halaman check-out"
        />
      </div>

      <p className="text-sm opacity-70">
        <Link href="/resepsionis/status-kamar" className="text-[var(--forest)] underline">
          Lihat status kamar
        </Link>
      </p>
    </div>
  );
}
