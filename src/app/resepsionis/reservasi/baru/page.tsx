import { requireRole } from "@/lib/auth";
import { getHotelSettings } from "@/lib/catalog";
import { isValidDate, todayJakarta } from "@/lib/date";
import NewReservationForm from "./NewReservationForm";

export default async function ReservasiBaruPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string; checkIn?: string }>;
}) {
  await requireRole("resepsionis");

  const sp = await searchParams;
  const today = todayJakarta();
  const settings = await getHotelSettings();
  const preRoomId = Number.parseInt(sp.room ?? "", 10) || 0;
  const preCheckIn = isValidDate(sp.checkIn) && sp.checkIn >= today ? sp.checkIn : today;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Buat Reservasi
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Pilih tanggal dulu, lalu kamar yang tersedia, lalu tamunya.
        </p>
      </div>
      <NewReservationForm
        today={today}
        preRoomId={preRoomId}
        preCheckIn={preCheckIn}
        checkInTime={settings.checkInTime}
        checkOutTime={settings.checkOutTime}
      />
    </div>
  );
}
