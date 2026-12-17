import { requireRole } from "@/lib/auth";
import ChangePasswordForm from "./ChangePasswordForm";

const ROLE_LABEL = {
  admin: "Admin",
  resepsionis: "Resepsionis",
  manager: "Manager",
} as const;

export default async function ProfilPage() {
  const user = await requireRole("admin");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--forest)]">
          Profil Saya
        </h1>
        <p className="mt-1 text-sm opacity-70">Data akun dan pengaturan kata sandi.</p>
      </div>

      <section className="max-w-xl rounded-xl bg-white p-6 ring-1 ring-black/5">
        <dl className="grid grid-cols-3 gap-y-3 text-sm">
          <dt className="opacity-70">Nama</dt>
          <dd className="col-span-2">{user.fullName}</dd>
          <dt className="opacity-70">Nama pengguna</dt>
          <dd className="col-span-2">{user.username}</dd>
          <dt className="opacity-70">Role</dt>
          <dd className="col-span-2">{ROLE_LABEL[user.role]}</dd>
        </dl>
      </section>

      <ChangePasswordForm />
    </div>
  );
}
