import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getGuest, listReservations } from "@/lib/reception";
import { parseId } from "@/lib/api-utils";
import { parsePage } from "@/lib/paging";
import ReservationTable from "@/components/ReservationTable";
import ListPagination from "@/components/ListPagination";

export default async function TamuDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  await requireRole("resepsionis");

  const id = parseId((await params).id);
  if (!id) notFound();
  const guest = await getGuest(id);
  if (!guest) notFound();

  const sp = await searchParams;
  const stays = await listReservations({ guestId: id, order: "desc", page: parsePage(sp.page) });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/resepsionis/tamu" className="text-xs underline opacity-70">
          &larr; Kembali ke daftar tamu
        </Link>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          {guest.fullName}
        </h1>
      </div>

      <section className="rounded-xl bg-white p-6 ring-1 ring-black/5">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase tracking-wide opacity-60">Telepon</dt>
            <dd className="mt-0.5">{guest.phone}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide opacity-60">Email</dt>
            <dd className="mt-0.5">{guest.email || "-"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide opacity-60">Alamat</dt>
            <dd className="mt-0.5">{guest.address || "-"}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Riwayat menginap</h2>
        <ReservationTable rows={stays.items} linkBase="/resepsionis/reservasi" empty="Tamu ini belum pernah menginap." />
        <ListPagination
          basePath={`/resepsionis/tamu/${id}`}
          params={{}}
          page={stays.page}
          totalPages={stays.totalPages}
          total={stays.total}
          label="reservasi"
        />
      </section>
    </div>
  );
}
