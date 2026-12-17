import LogoutButton from "@/components/LogoutButton";
import SidebarNav, { type NavItem } from "./SidebarNav";

export default function AppShell({
  panelLabel,
  items,
  rootHref,
  profileHref,
  fullName,
  children,
}: {
  panelLabel: string;
  items: NavItem[];
  rootHref: string;
  profileHref: string;
  fullName: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <SidebarNav
        panelLabel={panelLabel}
        items={items}
        rootHref={rootHref}
        profileHref={profileHref}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-black/10 bg-white px-6 py-3 print:hidden">
          <p className="text-sm opacity-75">
            Selamat datang, <span className="font-medium">{fullName}</span>
          </p>
          <LogoutButton />
        </header>
        <main className="flex-1 p-6 print:p-0">{children}</main>
      </div>
    </div>
  );
}
