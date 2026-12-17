import { requireRole } from "@/lib/auth";
import { getHotelSettings } from "@/lib/catalog";
import SettingsForm from "./SettingsForm";

export default async function PengaturanPage() {
  await requireRole("admin");
  const settings = await getHotelSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Pengaturan
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Informasi hotel yang akan dipakai pada invoice.
        </p>
      </div>
      <SettingsForm initial={settings} />
    </div>
  );
}
