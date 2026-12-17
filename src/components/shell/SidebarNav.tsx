"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HOTEL_NAME } from "@/lib/config";

export type NavItem = { href: string; label: string; ready: boolean };

export default function SidebarNav({
  panelLabel,
  items,
  rootHref,
  profileHref,
}: {
  panelLabel: string;
  items: NavItem[];
  rootHref: string;
  profileHref: string;
}) {
  const pathname = usePathname();

  const linkClass = (active: boolean) =>
    `block rounded-md border-l-2 px-3 py-2 text-sm transition ${
      active
        ? "border-[var(--gold)] bg-[var(--ivory)] font-medium text-[var(--forest)]"
        : "border-transparent hover:bg-[var(--ivory)]"
    }`;

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-black/10 bg-white print:hidden">
      <div className="border-b border-black/10 px-6 py-5">
        <p className="font-[family-name:var(--font-display)] text-xl text-[var(--forest)]">
          {HOTEL_NAME}
        </p>
        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[var(--gold)]">
          {panelLabel}
        </p>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {items.map((item) => {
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
          const active =
            item.href === rootHref ? pathname === rootHref : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={linkClass(active)}>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-black/10 p-3">
        <Link href={profileHref} className={linkClass(pathname.startsWith(profileHref))}>
          Profil Saya
        </Link>
      </div>
    </aside>
  );
}
