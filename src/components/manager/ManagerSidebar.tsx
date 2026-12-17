"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HOTEL_NAME } from "@/lib/config";

const MENU = [
  ["/manager", "Dashboard"],
  ["/manager/pendapatan", "Laporan Pendapatan"],
  ["/manager/reservasi", "Laporan Reservasi"],
  ["/manager/okupansi", "Laporan Okupansi"],
  ["/manager/tamu", "Laporan Tamu"],
  ["/manager/transaksi", "Transaksi"],
] as const;
export default function ManagerSidebar() {
  const pathname = usePathname();
  return <aside className="flex w-60 shrink-0 flex-col border-r border-black/10 bg-white">
    <div className="border-b border-black/10 px-6 py-5">
      <p className="font-[family-name:var(--font-display)] text-xl text-[var(--forest)]">{HOTEL_NAME}</p>
      <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[var(--gold)]">Panel Manager</p>
    </div>
    <nav className="flex-1 space-y-1 p-3">
      {MENU.map(([href,label]) => {
        const active = href === "/manager" ? pathname === href : pathname.startsWith(href);
        return <Link key={href} href={href} className={`block rounded-md border-l-2 px-3 py-2 text-sm transition ${active ? "border-[var(--gold)] bg-[var(--ivory)] font-medium text-[var(--forest)]" : "border-transparent hover:bg-[var(--ivory)]"}`}>{label}</Link>;
      })}
    </nav>
    <div className="border-t border-black/10 p-3"><Link href="/manager/profil" className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--ivory)]">Profil Saya</Link></div>
  </aside>;
}
