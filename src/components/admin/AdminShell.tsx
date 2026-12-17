import LogoutButton from "@/components/LogoutButton";
import Sidebar from "./Sidebar";

export default function AdminShell({
  fullName,
  children,
}: {
  fullName: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-black/10 bg-white px-6 py-3">
          <p className="text-sm opacity-75">
            Selamat datang, <span className="font-medium">{fullName}</span>
          </p>
          <LogoutButton />
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
