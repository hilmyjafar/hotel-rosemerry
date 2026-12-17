import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listReservations } from "@/lib/reception";
import { parsePage } from "@/lib/paging";
import type { ReservationStatus } from "@/lib/labels";
import ReservationTable from "@/components/ReservationTable";
import ReservationFilters from "@/components/ReservationFilters";
import ListPagination from "@/components/ListPagination";
import { primaryLink } from "@/components/styles";

export default async function ReservasiPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireRole("resepsionis");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const status = sp.status === "booked" || sp.status === "checked_in" ? sp.status : "";
  const statuses: ReservationStatus[] = status ? [status] : ["booked", "checked_in"];

  const data = await listReservations({ q, statuses, order: "asc", page: parsePage(sp.page) });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
            Reservasi
          </h1>
          <p className="mt-1 text-sm opacity-70">
            Reservasi yang masih aktif (dipesan dan sedang menginap), diurutkan dari check-in terdekat.
          </p>
        </div>
        <Link href="/resepsionis/reservasi/baru" className={primaryLink}>
          Buat Reservasi
        </Link>
      </div>

      <ReservationFilters
        basePath="/resepsionis/reservasi"
        q={q}
        status={status}
        statusOptions={[
          { value: "booked", label: "Dipesan" },
          { value: "checked_in", label: "Menginap" },
        ]}
      />

      <ReservationTable
        rows={data.items}
        linkBase="/resepsionis/reservasi"
        empty="Belum ada reservasi aktif."
      />

      <ListPagination
        basePath="/resepsionis/reservasi"
        params={{ q, status }}
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
        label="reservasi"
      />
    </div>
  );
}
