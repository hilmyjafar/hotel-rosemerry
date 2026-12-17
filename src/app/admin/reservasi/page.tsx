import { requireRole } from "@/lib/auth";
import { listReservations } from "@/lib/reception";
import { parsePage } from "@/lib/paging";
import { isValidDate } from "@/lib/date";
import { RESERVATION_LABEL, RESERVATION_STATUSES, parseStatus } from "@/lib/labels";
import ReservationTable from "@/components/ReservationTable";
import ReservationFilters from "@/components/ReservationFilters";
import ListPagination from "@/components/ListPagination";

export default async function AdminReservasiPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; from?: string; to?: string; page?: string }>;
}) {
  await requireRole("admin");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const status = parseStatus(sp.status);
  const from = isValidDate(sp.from) ? sp.from : "";
  const to = isValidDate(sp.to) ? sp.to : "";

  const data = await listReservations({
    q,
    statuses: status ? [status] : undefined,
    from: from || undefined,
    to: to || undefined,
    order: "desc",
    page: parsePage(sp.page),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Reservasi
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Hanya untuk dilihat. Pembuatan reservasi, check-in, dan pembayaran dilakukan oleh resepsionis.
        </p>
      </div>

      <ReservationFilters
        basePath="/admin/reservasi"
        q={q}
        status={status}
        from={from}
        to={to}
        showDates
        statusOptions={RESERVATION_STATUSES.map((s) => ({ value: s, label: RESERVATION_LABEL[s] }))}
      />

      <ReservationTable rows={data.items} empty="Tidak ada data yang cocok." />

      <ListPagination
        basePath="/admin/reservasi"
        params={{ q, status, from, to }}
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
        label="reservasi"
      />
    </div>
  );
}
