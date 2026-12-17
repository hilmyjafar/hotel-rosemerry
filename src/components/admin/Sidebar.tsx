"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HOTEL_NAME } from "@/lib/config";

const MENU = [
  { href: "/admin", label: "Dashboard", ready: true },
  { href: "/admin/pengguna", label: "Kelola Pengguna", ready: true },
  { href: "/admin/kamar", label: "Kelola Kamar", ready: true },
  { href: "/admin/tipe-kamar", label: "Tipe Kamar", ready: true },
  { href: "/admin/fasilitas", label: "Fasilitas", ready: true },
  { href: "/admin/tamu", label: "Data Tamu", ready: true },
  { href: "/admin/reservasi", label: "Reservasi", ready: true },
  { href: "/admin/pengaturan", label: "Pengaturan", ready: true },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-black/10 bg-white">
      <div className="border-b border-black/10 px-6 py-5">
        <p className="font-[family-name:var(--font-display)] text-xl text-[var(--forest)]">
          {HOTEL_NAME}
        </p>
        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[var(--gold)]">
          Panel Admin
        </p>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {MENU.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);

          if (!item.ready) {
            return (
              <div
                key={item.href}
                className="flex items-center justify-between rounded-md px-3 py-2 text-sm opacity-45"
                title="Segera hadir"
              >
                <span>{item.label}</span>
                <span className="text-[10px] uppercase tracking-wide">Segera</span>
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-md border-l-2 px-3 py-2 text-sm transition ${
                active
                  ? "border-[var(--gold)] bg-[var(--ivory)] font-medium text-[var(--forest)]"
                  : "border-transparent hover:bg-[var(--ivory)]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-black/10 p-3">
        <Link
          href="/admin/profil"
          className={`block rounded-md border-l-2 px-3 py-2 text-sm transition ${
            pathname.startsWith("/admin/profil")
              ? "border-[var(--gold)] bg-[var(--ivory)] font-medium text-[var(--forest)]"
              : "border-transparent hover:bg-[var(--ivory)]"
          }`}
        >
          Profil Saya
        </Link>
      </div>
    </aside>
  );
}
