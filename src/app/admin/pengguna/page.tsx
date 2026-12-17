import { requireRole } from "@/lib/auth";
import { listUsers } from "@/lib/users";
import UsersManager from "./UsersManager";

export default async function PenggunaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  // Layout tidak dijalankan ulang di setiap navigasi, jadi cek role juga di halaman
  const me = await requireRole("admin");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const requestedPage = Number.parseInt(sp.page ?? "1", 10) || 1;

  const data = await listUsers(q, requestedPage);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Kelola Pengguna
        </h1>
        <p className="mt-1 text-sm opacity-70">
          Buat akun, ubah role, nonaktifkan akun, dan atur ulang kata sandi.
        </p>
      </div>

      <UsersManager
        users={data.users}
        total={data.total}
        page={data.page}
        totalPages={data.totalPages}
        q={q}
        currentUserId={me.id}
      />
    </div>
  );
}
