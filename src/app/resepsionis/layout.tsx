import { requireRole } from "@/lib/auth";
import AppShell from "@/components/shell/AppShell";
import type { NavItem } from "@/components/shell/SidebarNav";

const MENU: NavItem[] = [
  { href: "/resepsionis", label: "Dashboard", ready: true },
  { href: "/resepsionis/reservasi", label: "Reservasi", ready: true },
  { href: "/resepsionis/tamu", label: "Tamu", ready: true },
  { href: "/resepsionis/status-kamar", label: "Status Kamar", ready: true },
  { href: "/resepsionis/check-in", label: "Check-in", ready: true },
  { href: "/resepsionis/check-out", label: "Check-out", ready: true },
  { href: "/resepsionis/pembayaran", label: "Pembayaran", ready: true },
  { href: "/resepsionis/invoice", label: "Invoice", ready: true },
  { href: "/resepsionis/riwayat", label: "Riwayat", ready: true },
];

export default async function ResepsionisLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("resepsionis");
  return (
    <AppShell
      panelLabel="Front Desk"
      items={MENU}
      rootHref="/resepsionis"
      profileHref="/resepsionis/profil"
      fullName={user.fullName}
    >
      {children}
    </AppShell>
  );
}
