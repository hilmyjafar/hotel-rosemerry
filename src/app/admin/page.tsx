import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  resepsionis: "Resepsionis",
  manager: "Manager",
};

const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="opacity-70">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-black/5">
        <div
          className="h-full rounded-full bg-[var(--forest)]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default async function AdminPage() {
  // Layout tidak dijalankan ulang di setiap navigasi, jadi cek role juga di halaman
  await requireRole("admin");

  const [[s], [perType], [perRole], [logins]] = await Promise.all([
    pool.query<RowDataPacket[]>(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE is_active = 1) AS users,
         (SELECT COUNT(*) FROM users WHERE is_active = 0) AS inactive_users,
         (SELECT COUNT(*) FROM rooms) AS rooms,
         (SELECT COUNT(*) FROM rooms WHERE operational_status = 'available') AS rooms_available,
         (SELECT COUNT(*) FROM rooms WHERE operational_status = 'maintenance') AS rooms_maintenance,
         (SELECT COUNT(*) FROM room_types) AS room_types,
         (SELECT COUNT(*) FROM facilities) AS facilities`
    ),
    pool.query<RowDataPacket[]>(
      `SELECT t.type_name, COUNT(r.id) AS n
       FROM room_types t LEFT JOIN rooms r ON r.room_type_id = t.id
       GROUP BY t.id, t.type_name, t.price_per_night
       ORDER BY t.price_per_night, t.type_name`
    ),
    pool.query<RowDataPacket[]>(
      "SELECT role, COUNT(*) AS n FROM users WHERE is_active = 1 GROUP BY role"
    ),
    pool.query<RowDataPacket[]>(
      `SELECT full_name, username, role, last_login_at FROM users
       ORDER BY last_login_at IS NULL, last_login_at DESC LIMIT 5`
    ),
  ]);
  const st = s[0];

  const stats = [
    { label: "Pengguna aktif", value: st.users },
    { label: "Total kamar", value: st.rooms },
    { label: "Tipe kamar", value: st.room_types },
    { label: "Fasilitas", value: st.facilities },
  ];

  const typeMax = Math.max(1, ...perType.map((r) => Number(r.n)));
  const roleMap = Object.fromEntries(perRole.map((r) => [r.role, Number(r.n)]));
  const roleMax = Math.max(1, ...Object.values(roleMap).map(Number));

  const notices: string[] = [];
  if (Number(st.rooms_maintenance) > 0)
    notices.push(`${st.rooms_maintenance} kamar sedang dalam perawatan.`);
  if (Number(st.inactive_users) > 0)
    notices.push(`${st.inactive_users} akun pengguna nonaktif.`);
  const emptyTypes = perType.filter((r) => Number(r.n) === 0).map((r) => r.type_name);
  if (emptyTypes.length > 0)
    notices.push(`Tipe kamar belum punya kamar: ${emptyTypes.join(", ")}.`);
  if (Number(st.rooms) === 0) notices.push("Belum ada kamar yang terdaftar.");

  return (
    <div className="space-y-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
        Dashboard
      </h1>

      <section className="grid grid-cols-2 divide-black/10 rounded-xl bg-white ring-1 ring-black/5 md:grid-cols-4 md:divide-x">
        {stats.map((item) => (
          <div key={item.label} className="p-5">
            <p className="text-sm opacity-70">{item.label}</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
              {item.value}
            </p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">Kamar per tipe</h2>
            <Link href="/admin/tipe-kamar" className="text-sm text-[var(--forest)] underline">
              Kelola
            </Link>
          </div>
          <div className="space-y-3">
            {perType.length === 0 && <p className="text-sm opacity-60">Belum ada tipe kamar.</p>}
            {perType.map((r) => (
              <Bar key={r.type_name} label={r.type_name} value={Number(r.n)} max={typeMax} />
            ))}
          </div>
          <div className="mt-5 flex gap-6 border-t border-black/5 pt-4 text-sm">
            <p>
              <span className="font-medium text-[var(--forest)]">{st.rooms_available}</span>{" "}
              <span className="opacity-70">tersedia</span>
            </p>
            <p>
              <span className="font-medium text-[var(--gold)]">{st.rooms_maintenance}</span>{" "}
              <span className="opacity-70">perawatan</span>
            </p>
          </div>
        </section>

        <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">Pengguna aktif per role</h2>
            <Link href="/admin/pengguna" className="text-sm text-[var(--forest)] underline">
              Kelola
            </Link>
          </div>
          <div className="space-y-3">
            {(["admin", "resepsionis", "manager"] as const).map((role) => (
              <Bar
                key={role}
                label={ROLE_LABEL[role]}
                value={Number(roleMap[role] ?? 0)}
                max={roleMax}
              />
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h2 className="mb-3 font-medium">Login terakhir</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/10 text-left opacity-70">
                <th className="py-2 font-medium">Pengguna</th>
                <th className="py-2 font-medium">Role</th>
                <th className="py-2 font-medium">Waktu</th>
              </tr>
            </thead>
            <tbody>
              {logins.map((u) => (
                <tr key={u.username} className="border-b border-black/5 last:border-0">
                  <td className="py-2">
                    {u.full_name}
                    <span className="block text-xs opacity-60">{u.username}</span>
                  </td>
                  <td className="py-2">{ROLE_LABEL[u.role] ?? u.role}</td>
                  <td className="py-2">
                    {u.last_login_at ? dateTimeFmt.format(new Date(u.last_login_at)) : "Belum pernah"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-xl bg-white p-5 ring-1 ring-black/5">
          <h2 className="mb-3 font-medium">Perlu diperhatikan</h2>
          {notices.length === 0 ? (
            <p className="text-sm opacity-60">Semua beres, tidak ada yang perlu ditindaklanjuti.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {notices.map((n) => (
                <li key={n} className="rounded-md bg-[var(--gold)]/15 px-3 py-2">
                  {n}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
