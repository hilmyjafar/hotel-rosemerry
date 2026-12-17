"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { UserRow } from "@/lib/users";
import { ROLES, type Role } from "@/lib/roles";

const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  resepsionis: "Resepsionis",
  manager: "Manager",
};

type Dialog =
  | { type: "create" }
  | { type: "edit"; user: UserRow }
  | { type: "password"; user: UserRow }
  | { type: "toggle"; user: UserRow }
  | null;

type Props = {
  users: UserRow[];
  total: number;
  page: number;
  totalPages: number;
  q: string;
  currentUserId: number;
};

const inputClass =
  "mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-[var(--forest)] focus:ring-1 focus:ring-[var(--forest)] disabled:bg-black/5";
const primaryBtn =
  "rounded-md bg-[var(--forest)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60";
const ghostBtn =
  "rounded-md border border-black/15 px-4 py-2 text-sm transition hover:bg-black/5";

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 font-[family-name:var(--font-display)] text-xl text-[var(--forest)]">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

export default function UsersManager({
  users,
  total,
  page,
  totalPages,
  q,
  currentUserId,
}: Props) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [search, setSearch] = useState(q);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function open(d: Dialog) {
    setError("");
    setDialog(d);
  }
  function close() {
    setDialog(null);
    setError("");
  }

  async function send(url: string, method: "POST" | "PATCH", body: unknown) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Terjadi kesalahan.");
        return;
      }
      close();
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  function pageHref(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    params.set("page", String(p));
    return `/admin/pengguna?${params.toString()}`;
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = search.trim();
    router.push(term ? `/admin/pengguna?q=${encodeURIComponent(term)}` : "/admin/pengguna");
  }

  const errorBox = error ? (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {error}
    </p>
  ) : null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={onSearch} className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau username..."
            className="w-64 rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-[var(--forest)]"
          />
          <button type="submit" className={ghostBtn}>
            Cari
          </button>
        </form>
        <button className={primaryBtn} onClick={() => open({ type: "create" })}>
          Tambah Pengguna
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-black/5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left opacity-70">
              <th className="px-4 py-3 font-medium">Nama</th>
              <th className="px-4 py-3 font-medium">Username</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Dibuat</th>
              <th className="px-4 py-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center opacity-60">
                  Tidak ada pengguna ditemukan.
                </td>
              </tr>
            )}
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              return (
                <tr key={u.id} className="border-b border-black/5 last:border-0">
                  <td className="px-4 py-3">
                    {u.fullName}
                    {isSelf && <span className="ml-2 text-xs opacity-60">(kamu)</span>}
                  </td>
                  <td className="px-4 py-3">{u.username}</td>
                  <td className="px-4 py-3">{ROLE_LABEL[u.role]}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        u.isActive
                          ? "bg-[var(--forest)]/10 text-[var(--forest)]"
                          : "bg-black/10 opacity-70"
                      }`}
                    >
                      {u.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3">{u.createdAt}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3 text-xs">
                      <button
                        className="underline"
                        onClick={() => open({ type: "edit", user: u })}
                      >
                        Edit
                      </button>
                      <button
                        className="underline"
                        onClick={() => open({ type: "password", user: u })}
                      >
                        Reset sandi
                      </button>
                      <button
                        className="underline disabled:no-underline disabled:opacity-40"
                        disabled={isSelf}
                        onClick={() => open({ type: "toggle", user: u })}
                      >
                        {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <p className="opacity-70">
          {total} pengguna &middot; Halaman {page} dari {totalPages}
        </p>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className={ghostBtn}>
              Sebelumnya
            </Link>
          ) : (
            <span className={`${ghostBtn} pointer-events-none opacity-40`}>Sebelumnya</span>
          )}
          {page < totalPages ? (
            <Link href={pageHref(page + 1)} className={ghostBtn}>
              Berikutnya
            </Link>
          ) : (
            <span className={`${ghostBtn} pointer-events-none opacity-40`}>Berikutnya</span>
          )}
        </div>
      </div>

      {dialog?.type === "create" && (
        <Modal title="Tambah Pengguna" onClose={close}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              send("/api/admin/users", "POST", {
                username: String(f.get("username") ?? "").trim(),
                fullName: f.get("fullName"),
                role: f.get("role"),
                password: f.get("password"),
              });
            }}
          >
            <label className="block text-sm font-medium">
              Nama lengkap
              <input name="fullName" className={inputClass} required maxLength={100} />
            </label>
            <label className="block text-sm font-medium">
              Nama pengguna
              <input
                name="username"
                className={inputClass}
                required
                minLength={3}
                maxLength={30}
                autoComplete="off"
              />
            </label>
            <label className="block text-sm font-medium">
              Role
              <select name="role" className={inputClass} defaultValue="resepsionis">
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Kata sandi (8-72 karakter)
              <input
                name="password"
                type="password"
                className={inputClass}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
              />
            </label>
            {errorBox}
            <div className="flex justify-end gap-2">
              <button type="button" className={ghostBtn} onClick={close}>
                Batal
              </button>
              <button type="submit" className={primaryBtn} disabled={loading}>
                {loading ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {dialog?.type === "edit" && (
        <Modal title="Edit Pengguna" onClose={close}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const body: Record<string, unknown> = { fullName: f.get("fullName") };
              if (dialog.user.id !== currentUserId) body.role = f.get("role");
              send(`/api/admin/users/${dialog.user.id}`, "PATCH", body);
            }}
          >
            <p className="text-sm opacity-70">Username: {dialog.user.username}</p>
            <label className="block text-sm font-medium">
              Nama lengkap
              <input
                name="fullName"
                className={inputClass}
                defaultValue={dialog.user.fullName}
                required
                maxLength={100}
              />
            </label>
            <label className="block text-sm font-medium">
              Role
              <select
                name="role"
                className={inputClass}
                defaultValue={dialog.user.role}
                disabled={dialog.user.id === currentUserId}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
            </label>
            {dialog.user.id === currentUserId && (
              <p className="text-xs opacity-60">Role akunmu sendiri tidak bisa diubah.</p>
            )}
            {errorBox}
            <div className="flex justify-end gap-2">
              <button type="button" className={ghostBtn} onClick={close}>
                Batal
              </button>
              <button type="submit" className={primaryBtn} disabled={loading}>
                {loading ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {dialog?.type === "password" && (
        <Modal title="Reset Kata Sandi" onClose={close}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              send(`/api/admin/users/${dialog.user.id}`, "PATCH", {
                password: f.get("password"),
              });
            }}
          >
            <p className="text-sm">
              Atur kata sandi baru untuk <strong>{dialog.user.fullName}</strong> (
              {dialog.user.username}).
            </p>
            <label className="block text-sm font-medium">
              Kata sandi baru (8-72 karakter)
              <input
                name="password"
                type="password"
                className={inputClass}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
              />
            </label>
            {errorBox}
            <div className="flex justify-end gap-2">
              <button type="button" className={ghostBtn} onClick={close}>
                Batal
              </button>
              <button type="submit" className={primaryBtn} disabled={loading}>
                {loading ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {dialog?.type === "toggle" && (
        <Modal
          title={dialog.user.isActive ? "Nonaktifkan Akun" : "Aktifkan Akun"}
          onClose={close}
        >
          <div className="space-y-4">
            <p className="text-sm">
              {dialog.user.isActive
                ? `Nonaktifkan akun ${dialog.user.fullName}? Pengguna ini tidak akan bisa masuk lagi dan langsung keluar dari sesi yang sedang berjalan.`
                : `Aktifkan kembali akun ${dialog.user.fullName}?`}
            </p>
            {errorBox}
            <div className="flex justify-end gap-2">
              <button type="button" className={ghostBtn} onClick={close}>
                Batal
              </button>
              <button
                className={primaryBtn}
                disabled={loading}
                onClick={() =>
                  send(`/api/admin/users/${dialog.user.id}`, "PATCH", {
                    isActive: !dialog.user.isActive,
                  })
                }
              >
                {loading ? "Memproses..." : dialog.user.isActive ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
